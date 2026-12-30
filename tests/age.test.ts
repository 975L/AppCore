/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { play } from "../testing/stubs/expo-age-range.ts";
import { Platform } from "../testing/stubs/react-native.ts";

let fresh = 0;

// A module fresh for each test, so the range asked once per launch is asked again
async function load() {
  fresh++;

  return import(`../src/age.ts?fresh=${fresh}`);
}

beforeEach(() => {
  Platform.OS = "android";
  play.asked = 0;
});

// The range Play shares is given as its bounds
test("gives the range Play shares", async () => {
  play.answer = async () => ({ lowerBound: 13, upperBound: 15 });
  const { ageRange } = await load();

  assert.deepEqual(await ageRange(), { lower: 13, upper: 15 });
});

// Play is asked once per launch, however many screens want the range
test("asks Play once", async () => {
  play.answer = async () => ({ lowerBound: 18, upperBound: null });
  const { ageRange } = await load();
  await ageRange();

  assert.deepEqual(await ageRange(), { lower: 18, upper: null });
  assert.equal(play.asked, 1);
});

// No bounds shared means no range
test("gives nothing when Play shares no range", async () => {
  play.answer = async () => ({ lowerBound: null, upperBound: null });
  const { ageRange } = await load();

  assert.equal(await ageRange(), null);
});

// Play out of reach or refusing never stops the app
test("gives nothing when Play fails", async () => {
  play.answer = async () => {
    throw new Error("Play Store missing");
  };
  const { ageRange } = await load();

  assert.equal(await ageRange(), null);
});

// iOS is never asked, as asking there would prompt
test("asks nothing on iOS", async () => {
  Platform.OS = "ios";
  const { ageRange } = await load();

  assert.equal(await ageRange(), null);
  assert.equal(play.asked, 0);
});
