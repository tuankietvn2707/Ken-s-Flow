import type { Express, Request, Response } from "express";
import path from "path";
import multer from "multer";
import fs from "fs";
import { createRateLimiter } from "../utils/rateLimiter.js";
import { sanitizeChunkFileId } from "../utils/uploadSecurity.js";

const upload = multer({
  dest: "/tmp/",
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB max per chunk
  },
});

const VIETQR_BIN_MAP: Record<string, string> = {
  icb: "970415",
  vietinbank: "970415",
  vtb: "970415",
  vcb: "970436",
  vietcombank: "970436",
  bidv: "970418",
  vba: "970405",
  agribank: "970405",
  ocb: "970448",
  mb: "970422",
  mbbank: "970422",
  tcb: "970407",
  techcombank: "970407",
  acb: "970416",
  vpb: "970432",
  vpbank: "970432",
  tpb: "970423",
  tpbank: "970423",
  stb: "970403",
  sacombank: "970403",
  hdb: "970437",
  hdbank: "970437",
  vccb: "970454",
  vietcapitalbank: "970454",
  scb: "970429",
  vib: "970441",
  shb: "970443",
  eib: "970431",
  eximbank: "970431",
  msb: "970426",
  seab: "970440",
  seabank: "970440",
  lpb: "970449",
  lpbank: "970449",
  klb: "970452",
  kienlongbank: "970452",
  abb: "970425",
  abbank: "970425",
  nab: "970428",
  namabank: "970428",
  ncb: "970419",
  pvcb: "970412",
  pvcombank: "970412",
  bab: "970409",
  bacabank: "970409",
};

export function registerUtilityRoutes(app: Express): void {
  const qrRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 60,
    bucket: "vietqr",
  });
  const uploadRateLimit = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 120,
    bucket: "upload_chunk",
  });

  // Trusted Server Time Endpoint for Booking Window Enforcement (ISS-08)
  app.get("/api/server-time", (_req: Request, res: Response) => {
    const now = Date.now();
    res.json({
      epochMs: now,
      serverTimeMs: now,
      isoTime: new Date(now).toISOString(),
      timezone: "Asia/Ho_Chi_Minh",
    });
  });

  // VietQR Proxy with strict URL validation & SSRF protection (ISS-02)
  app.get("/api/vietqr-data-url", qrRateLimit, async (req: Request, res: Response) => {
    try {
      const targetUrl = String(req.query.url || "").trim();
      if (!targetUrl) {
        return res.status(400).json({ error: "URL VietQR không hợp lệ" });
      }

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(targetUrl);
      } catch {
        return res.status(400).json({ error: "Định dạng URL VietQR không hợp lệ" });
      }

      if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "img.vietqr.io") {
        return res.status(400).json({ error: "Chỉ cho phép tên miền chính thức img.vietqr.io" });
      }

      try {
        const pathMatch = parsedUrl.pathname.match(/\/image\/([^-]+)-([^-]+)-([^.]+)\./i);
        if (pathMatch) {
          const rawBank = pathMatch[1].toLowerCase();
          const accountNo = pathMatch[2];
          const template = pathMatch[3] || "compact2";
          const rawAmount = parsedUrl.searchParams.get("amount");
          const amount = rawAmount !== null ? Number(rawAmount) : 0;
          const addInfo = parsedUrl.searchParams.get("addInfo") || "";
          const accountName = parsedUrl.searchParams.get("accountName") || "";

          const acqId = /^\d{6}$/.test(rawBank) ? rawBank : VIETQR_BIN_MAP[rawBank];
          if (acqId) {
            const payload: Record<string, string | number> = {
              accountNo,
              accountName: accountName || "CHU TAI KHOAN",
              acqId,
              addInfo,
              format: "text",
              template,
            };
            if (amount > 0) {
              payload.amount = amount;
            }
            const genRes = await fetch("https://api.vietqr.io/v2/generate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            if (genRes.ok) {
              const genData: any = await genRes.json();
              if (genData?.code === "00" && genData?.data?.qrDataURL) {
                return res.json({ dataUrl: genData.data.qrDataURL });
              }
            }
          }
        }
      } catch (genErr) {
        console.warn("VietQR v2/generate fallback to img.vietqr.io:", genErr);
      }

      const response = await fetch(parsedUrl.toString(), {
        redirect: "follow",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      });

      if (!response.ok) {
        return res.status(response.status).json({ error: `VietQR status ${response.status}` });
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("svg") || contentType.includes("xml")) {
        const svgText = await response.text();
        const base64Svg = Buffer.from(svgText).toString("base64");
        return res.json({ dataUrl: `data:image/svg+xml;base64,${base64Svg}` });
      } else {
        const arrayBuffer = await response.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        const mime = contentType.split(";")[0] || "image/png";
        return res.json({ dataUrl: `data:${mime};base64,${base64}` });
      }
    } catch (error: any) {
      console.error("VietQR proxy error:", error);
      res.status(500).json({ error: error.message || "Lỗi tải ảnh VietQR" });
    }
  });

  // Chunked file upload with path-traversal protection and guaranteed temp file cleanup (ISS-02)
  app.post(
    "/api/upload-chunk",
    uploadRateLimit,
    upload.single("chunk"),
    (req: Request, res: Response) => {
      const chunk = req.file;
      try {
        const { fileId, chunkIndex, totalChunks } = req.body || {};
        const safeFileId = sanitizeChunkFileId(fileId);

        if (!chunk || !safeFileId || chunkIndex === undefined || totalChunks === undefined) {
          return res.status(400).json({ error: "Thiếu dữ liệu chunk hoặc fileId không hợp lệ." });
        }

        const chunkDir = path.resolve("/tmp/chunk_uploads");
        if (!fs.existsSync(chunkDir)) {
          fs.mkdirSync(chunkDir, { recursive: true });
        }

        const targetFilePath = path.join(chunkDir, safeFileId);
        if (!targetFilePath.startsWith(chunkDir + path.sep)) {
          return res.status(400).json({ error: "Đường dẫn tệp tải lên không hợp lệ." });
        }

        const chunkData = fs.readFileSync(chunk.path);
        fs.appendFileSync(targetFilePath, chunkData);

        const isComplete = Number(chunkIndex) === Number(totalChunks) - 1;
        res.json({
          success: true,
          complete: isComplete,
          filePath: isComplete ? targetFilePath : undefined,
        });
      } catch (error: any) {
        console.error("Chunk upload error:", error);
        res.status(500).json({ error: error.message || "Lỗi khi upload chunk" });
      } finally {
        if (chunk?.path && fs.existsSync(chunk.path)) {
          try {
            fs.unlinkSync(chunk.path);
          } catch {}
        }
      }
    }
  );
}
