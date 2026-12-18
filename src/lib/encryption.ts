import "server-only";

const ALGORITHM = "AES-GCM";
const IV_LENGTH = 12; // 96-bit IV recommended for AES-GCM

function getEncryptionKeyBytes(): Uint8Array<ArrayBuffer> {
  const hexKey = process.env.VAULT_ENCRYPTION_KEY?.trim();
  if (!hexKey || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw new Error(
      "VAULT_ENCRYPTION_KEY must be a 64-character hex string (32 bytes for AES-256-GCM)."
    );
  }
  const buffer = new ArrayBuffer(32);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(hexKey.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function toArrayBufferView(buf: Buffer): Uint8Array<ArrayBuffer> {
  const arrayBuffer = new ArrayBuffer(buf.byteLength);
  const view = new Uint8Array(arrayBuffer);
  view.set(buf);
  return view;
}

async function getCryptoKey(usages: KeyUsage[]): Promise<CryptoKey> {
  const rawKey = getEncryptionKeyBytes();
  return crypto.subtle.importKey("raw", rawKey, { name: ALGORITHM }, false, usages);
}

/**
 * Encrypts a plaintext secret using AES-256-GCM with a unique random 96-bit IV.
 * Returns base64-encoded ciphertext (includes GCM authentication tag) and IV.
 */
export async function encryptSecret(
  plaintext: string
): Promise<{ ciphertext: string; iv: string; keyVersion: number }> {
  const key = await getCryptoKey(["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(IV_LENGTH)));
  const data = new TextEncoder().encode(plaintext);

  const encrypted = await crypto.subtle.encrypt({ name: ALGORITHM, iv }, key, data);

  return {
    ciphertext: Buffer.from(encrypted).toString("base64"),
    iv: Buffer.from(iv).toString("base64"),
    keyVersion: 1,
  };
}

/**
 * Decrypts an AES-256-GCM base64 ciphertext using its associated base64 IV.
 */
export async function decryptSecret(ciphertext: string, iv: string): Promise<string> {
  const key = await getCryptoKey(["decrypt"]);
  const ivBytes = toArrayBufferView(Buffer.from(iv, "base64"));
  const cipherBytes = toArrayBufferView(Buffer.from(ciphertext, "base64"));

  const decrypted = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv: ivBytes },
    key,
    cipherBytes
  );

  return new TextDecoder().decode(decrypted);
}
