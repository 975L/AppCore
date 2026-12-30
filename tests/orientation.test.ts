/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { asked } from "../testing/stubs/expo-screen-orientation.ts";
import { effects } from "../testing/stubs/react.ts";
import { dimensionsListeners, screen } from "../testing/stubs/react-native.ts";
import { applyOrientation, followScreen, holdTurning, isLargeScreen, useTurningScreen } from "../src/orientation.ts";

beforeEach(() => {
  asked.last = null;
  screen.width = 400;
  screen.height = 800;
  dimensionsListeners.clear();
  effects.length = 0;
});

// The turning screen's effect run, its cleanup handed back for the test to leave the screen
function useShownTurningScreen(): () => void {
  useTurningScreen();
  const cleanup = effects.pop()?.();
  assert.ok(cleanup);

  return cleanup;
}

// A large screen is one whose smallest side reaches 600 points, whichever way it is held
test("tells a large screen by its smallest side", () => {
  assert.equal(isLargeScreen(400, 800), false);
  assert.equal(isLargeScreen(802, 802), true);
  assert.equal(isLargeScreen(1024, 768), true);
  assert.equal(isLargeScreen(800, 599), false);
});

// A phone stays upright
test("keeps a phone upright", () => {
  applyOrientation();

  assert.equal(asked.last, "portrait");
});

// A tablet or an unfolded foldable turns freely
test("frees a large screen", () => {
  screen.width = 1024;
  screen.height = 768;
  applyOrientation();

  assert.equal(asked.last, "free");
});

// A foldable opened then closed is freed, then set upright again
test("follows a foldable opened and closed", () => {
  followScreen();
  assert.equal(asked.last, "portrait");

  screen.width = 802;
  screen.height = 802;
  for (const listener of dimensionsListeners) listener();
  assert.equal(asked.last, "free");

  screen.width = 480;
  screen.height = 768;
  for (const listener of dimensionsListeners) listener();
  assert.equal(asked.last, "portrait");
});

// A drawing to colour turns on a phone, which is set upright again once it is left
test("frees a phone while a turning screen is shown", () => {
  const leave = useShownTurningScreen();
  assert.equal(asked.last, "free");

  leave();
  assert.equal(asked.last, "portrait");
});

// Leaving a turning screen on a large screen keeps it free
test("keeps a large screen free once a turning screen is left", () => {
  screen.width = 1024;
  screen.height = 768;
  const leave = useShownTurningScreen();
  leave();

  assert.equal(asked.last, "free");
});

// A video in full screen inside a turning screen leaves that screen free once closed, and gives its hold back once only
test("stays free until the last one holding it lets go", () => {
  const leave = useShownTurningScreen();
  const release = holdTurning();
  release();
  release();
  assert.equal(asked.last, "free");

  leave();
  assert.equal(asked.last, "portrait");
});
