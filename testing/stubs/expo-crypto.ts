import { createHash, randomBytes } from "node:crypto";

export const CryptoDigestAlgorithm = { SHA256: "SHA-256" } as const;
export const CryptoEncoding = { BASE64: "base64" } as const;

// Node's own randomness and digest, so a PKCE challenge can be checked against its verifier
export function getRandomBytes(count: number): Uint8Array {
  return new Uint8Array(randomBytes(count));
}

export async function digestStringAsync(
  _algorithm: string,
  data: string,
): Promise<string> {
  return createHash("sha256").update(data).digest("base64");
}
