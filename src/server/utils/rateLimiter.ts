import type { Request, Response, NextFunction } from "express";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}

/**
 * In-memory sliding window rate limiter compatible with both Express & Vercel Serverless.
 * Protects AI/TTS/Upload endpoints against quota exhaustion and abuse (ISS-02).
 */
export function createRateLimiter(options: { windowMs: number; maxRequests: number; bucket: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (rateLimitStore.size > 2000) {
      for (const [k, v] of rateLimitStore.entries()) {
        if (v.resetAt <= now) rateLimitStore.delete(k);
      }
    }

    const clientIp = getClientIp(req);
    const key = `${options.bucket}:${clientIp}`;
    const existing = rateLimitStore.get(key);

    if (!existing || existing.resetAt <= now) {
      rateLimitStore.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: `Bạn đang thao tác quá nhanh. Vui lòng thử lại sau ${retryAfterSec} giây.`,
      });
    }

    existing.count += 1;
    return next();
  };
}
