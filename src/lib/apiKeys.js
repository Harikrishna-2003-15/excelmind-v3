/**
 * API key generation & verification.
 *
 * Format: exm_<32-char-hex>
 * We store the SHA-256 hash; the raw key is shown to the user once on creation.
 * Lookups compare hashes — never the raw key.
 */

import crypto from "crypto";
import { prisma } from "./prisma";

const KEY_PREFIX = "exm";

export function generateApiKey() {
  const random = crypto.randomBytes(32).toString("hex"); // 64 chars
  const raw = `${KEY_PREFIX}_${random}`;
  const hash = sha256(raw);
  const prefix = `${KEY_PREFIX}_${random.slice(0, 6)}`; // e.g. "exm_a1b2c3" (shown in UI)
  return { raw, hash, prefix };
}

export function sha256(s) {
  return crypto.createHash("sha256").update(s).digest("hex");
}

/**
 * Verify a bearer token. Returns the user record + scopes, or null if invalid.
 */
export async function authenticateApiKey(rawKey) {
  if (!rawKey || !rawKey.startsWith(`${KEY_PREFIX}_`)) return null;
  const hash = sha256(rawKey);

  const apiKey = await prisma.apiKey.findUnique({
    where: { keyHash: hash },
    include: { user: true },
  });

  if (!apiKey) return null;
  if (apiKey.revokedAt) return null;
  if (apiKey.expiresAt && apiKey.expiresAt < new Date()) return null;

  // Update lastUsedAt (don't await — best-effort)
  prisma.apiKey.update({
    where: { id: apiKey.id },
    data: { lastUsedAt: new Date() },
  }).catch(() => {});

  return { user: apiKey.user, scopes: apiKey.scopes, apiKeyId: apiKey.id };
}

/**
 * Extract bearer token from request headers.
 */
export function extractBearer(req) {
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  return auth.slice(7).trim();
}

/**
 * Combined helper for v1 API routes — checks API key OR Clerk session.
 * Returns { user, source: "api" | "session" } or throws 401.
 */
export async function authenticateRequest(req) {
  const bearer = extractBearer(req);
  if (bearer) {
    const result = await authenticateApiKey(bearer);
    if (!result) {
      const err = new Error("Invalid API key");
      err.status = 401;
      throw err;
    }
    return { user: result.user, scopes: result.scopes, source: "api" };
  }
  // Fall back to Clerk session
  const { requireUser } = await import("./auth");
  const user = await requireUser();
  return { user, scopes: ["read", "write", "admin"], source: "session" };
}
