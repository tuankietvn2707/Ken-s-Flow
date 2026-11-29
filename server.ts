import express from "express";
import os from "os";
import path from "path";
import dotenv from "dotenv";
import { registerApiRoutes } from "./src/server/apiRoutes.js";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));

registerApiRoutes(app);

function getLanUrls(port: number): string[] {
  const interfaces = os.networkInterfaces();
  const urls: string[] = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === "IPv4" && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = process.env.HOST || "0.0.0.0";

  if (!process.env.VERCEL) {
    if (process.env.NODE_ENV !== "production") {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true, host: HOST },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.use((req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        return res.sendFile(path.join(distPath, "index.html"));
      });
    }

    app.listen(PORT, HOST, () => {
      console.log(`Server running:`);
      console.log(`  Local:   http://localhost:${PORT}`);
      for (const lanUrl of getLanUrls(PORT)) {
        console.log(`  Network: ${lanUrl}`);
      }
    });
  }
}

startServer();

export default app;

