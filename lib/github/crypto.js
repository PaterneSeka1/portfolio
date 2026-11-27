/**
 * Encryption of the GitHub tokens stored in the database (AES-256-GCM).
 *
 * Keys come from GITHUB_TOKEN_ENCRYPTION_KEYS: a comma separated key ring
 * "keyId:base64Key[,olderId:base64Key]". The first key encrypts; every key of
 * the ring can decrypt, which allows a rotation without downtime:
 *   1. prepend a new key, deploy;  2. run "Rechiffrer les jetons" (admin);
 *   3. remove the old key, deploy.
 * Ciphertext format: "v1:<keyId>:<iv b64>:<tag b64>:<data b64>".
 */
import crypto from "node:crypto";

const VERSION = "v1";

/** @returns {{ id: string, key: Buffer }[]} */
export function parseKeyRing(raw = process.env.GITHUB_TOKEN_ENCRYPTION_KEYS) {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const separator = entry.indexOf(":");
      if (separator < 1) throw new Error("GITHUB_TOKEN_ENCRYPTION_KEYS : format attendu « id:cléBase64 ».");
      const id = entry.slice(0, separator);
      const key = Buffer.from(entry.slice(separator + 1), "base64");
      if (!/^[A-Za-z0-9_-]{1,16}$/.test(id)) throw new Error("Identifiant de clé invalide (lettres, chiffres, - ou _).");
      if (key.length !== 32) throw new Error(`La clé « ${id} » doit faire 32 octets (openssl rand -base64 32).`);
      return { id, key };
    });
}

export function hasEncryptionKey(raw) {
  try {
    return parseKeyRing(raw).length > 0;
  } catch {
    return false;
  }
}

export function encryptSecret(plain, ring = parseKeyRing()) {
  if (plain === null || plain === undefined || plain === "") return null;
  const current = ring[0];
  if (!current) throw new Error("GITHUB_TOKEN_ENCRYPTION_KEYS n'est pas défini : impossible de stocker un jeton.");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", current.key, iv);
  const data = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, current.id, iv.toString("base64"), tag.toString("base64"), data.toString("base64")].join(":");
}

export function decryptSecret(payload, ring = parseKeyRing()) {
  if (!payload) return null;
  const parts = String(payload).split(":");
  if (parts.length !== 5 || parts[0] !== VERSION) throw new Error("Jeton chiffré illisible (format inconnu).");
  const [, keyId, iv, tag, data] = parts;
  const entry = ring.find((candidate) => candidate.id === keyId);
  if (!entry) throw new Error(`Clé de chiffrement « ${keyId} » absente du trousseau : reconnectez le compte GitHub.`);
  const decipher = crypto.createDecipheriv("aes-256-gcm", entry.key, Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}

/** Key id used by a ciphertext (to know whether it must be re-encrypted). */
export function secretKeyId(payload) {
  const parts = String(payload ?? "").split(":");
  return parts.length === 5 ? parts[1] : null;
}

/** Constant-time comparison of two strings (signatures, secrets). */
export function safeEqual(a, b) {
  const left = Buffer.from(String(a ?? ""), "utf8");
  const right = Buffer.from(String(b ?? ""), "utf8");
  if (left.length !== right.length) {
    // Still spend comparable time, then fail.
    crypto.timingSafeEqual(left, left);
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

/** X-Hub-Signature-256 check, computed on the raw request body. */
export function verifyWebhookSignature(rawBody, signatureHeader, secret) {
  if (!secret || !signatureHeader || !String(signatureHeader).startsWith("sha256=")) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signatureHeader);
}

/** PKCE (RFC 7636) verifier and S256 challenge, plus a random OAuth state. */
export function createPkcePair() {
  const verifier = crypto.randomBytes(48).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function randomToken(bytes = 24) {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** Short-lived HMAC signature, used for preview URLs of private media. */
export function signValue(value, secret, ttlSeconds, now = Date.now()) {
  const expires = Math.floor(now / 1000) + ttlSeconds;
  const mac = crypto.createHmac("sha256", secret).update(`${value}.${expires}`).digest("base64url");
  return `${expires}.${mac}`;
}

export function verifySignedValue(value, token, secret, now = Date.now()) {
  if (!token || !secret) return false;
  const [expires, mac] = String(token).split(".");
  if (!expires || !mac || Number(expires) * 1000 < now) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${value}.${expires}`).digest("base64url");
  return safeEqual(expected, mac);
}
