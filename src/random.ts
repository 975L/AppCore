/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import * as Crypto from "expo-crypto";

// Random letters nobody can guess
export const random = (bytes: number) => Array.from(Crypto.getRandomBytes(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
