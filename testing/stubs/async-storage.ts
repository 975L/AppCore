/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// The phone's plain storage, held in memory: a test reads what the app stored, or makes the phone refuse
export const stored = new Map<string, string>();
export const storage = { broken: false };

// Throws when the test made the phone refuse
function check() {
  if (storage.broken) {
    throw new Error("Storage refused");
  }
}

export default {
  async getItem(key: string): Promise<string | null> {
    check();

    return stored.get(key) ?? null;
  },
  async setItem(key: string, value: string): Promise<void> {
    check();
    stored.set(key, value);
  },
  async removeItem(key: string): Promise<void> {
    check();
    stored.delete(key);
  },
  async getAllKeys(): Promise<string[]> {
    check();

    return [...stored.keys()];
  },
  async multiGet(keys: string[]): Promise<[string, string | null][]> {
    check();

    return keys.map((key) => [key, stored.get(key) ?? null]);
  },
};
