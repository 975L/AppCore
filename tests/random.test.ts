/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { random } from "../src/random.ts";

// Two hex letters a byte, never twice the same
test("makes up hex letters, a fresh draw each time", () => {
  assert.match(random(16), /^[0-9a-f]{32}$/);
  assert.match(random(32), /^[0-9a-f]{64}$/);
  assert.notEqual(random(16), random(16));
});
