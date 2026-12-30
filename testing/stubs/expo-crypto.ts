/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { createHash, randomBytes } from "node:crypto";

export const CryptoDigestAlgorithm = { SHA256: "SHA-256" } as const;
export const CryptoEncoding = { BASE64: "base64" } as const;

// Node's own randomness and digest, so a PKCE challenge can be checked against its verifier
export function getRandomBytes(count: number): Uint8Array {
  return new Uint8Array(randomBytes(count));
}

export async function digestStringAsync(_algorithm: string, data: string): Promise<string> {
  return createHash("sha256").update(data).digest("base64");
}
