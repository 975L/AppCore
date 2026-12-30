/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// The phone's keystore, held in memory
export const secured = new Map<string, string>();

export async function getItemAsync(key: string): Promise<string | null> {
  return secured.get(key) ?? null;
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  secured.set(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  secured.delete(key);
}
