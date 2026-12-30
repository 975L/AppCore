/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// The last orientation the app asked for, read by a test
export const asked: { last: "free" | "portrait" | null } = { last: null };

export const OrientationLock = { PORTRAIT_UP: 2 };

export async function unlockAsync() {
  asked.last = "free";
}

export async function lockAsync(_lock: number) {
  asked.last = "portrait";
}
