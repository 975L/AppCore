/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { isSolved, makeChallenge } from "../src/gate.ts";

test("asks a sum and knows its answer", () => {
  assert.deepEqual(
    makeChallenge(() => 0),
    { question: "13 + 9", answer: 22 },
  );
  assert.deepEqual(
    makeChallenge(() => 0.99),
    { question: "19 + 7", answer: 26 },
  );
});

// A sum without a carry is one a young child may solve
test("always carries over the ten", () => {
  for (let first = 0; 1 > first; first += 0.05) {
    for (let second = 0; 1 > second; second += 0.05) {
      const picks = [first, second];
      const { question } = makeChallenge(() => picks.shift() ?? 0);
      const [a, b] = question.split(" + ").map(Number);
      assert.ok(10 <= (a % 10) + b, question);
    }
  }
});

test("opens on the right answer alone", () => {
  const challenge = makeChallenge(() => 0);
  for (const right of ["22", " 22 "]) {
    assert.equal(isSolved(challenge, right), true, right);
  }
  for (const wrong of ["21", "", " ", "22abc", "2 2"]) {
    assert.equal(isSolved(challenge, wrong), false, wrong);
  }
});
