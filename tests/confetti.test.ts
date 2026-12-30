/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { ReactTestInstance } from "react-test-renderer";

import { animations, motion } from "../testing/stubs/react-native.ts";
import { createElement, during, render } from "./render.ts";

const { Confetti } = await import("../src/confetti.tsx");

// The pieces in the air
const pieces = (root: ReactTestInstance) => root.findAll((node) => "Animated.View" === (node.type as unknown));

beforeEach(() => {
  animations.clear();
  motion.reduced = false;
});

test("throws its pieces once, in the colours given, then clears the screen", async () => {
  const { root } = await render(createElement(Confetti, { colors: ["red", "blue"] }));
  assert.equal(pieces(root).length, 70);
  assert.deepEqual(new Set(pieces(root).map((piece) => piece.props.style.backgroundColor)), new Set(["red", "blue"]));

  await during(() => animations.forEach((end) => end()));
  assert.equal(pieces(root).length, 0);
});

test("has colours of its own", async () => {
  const { root } = await render(createElement(Confetti));
  assert.equal(new Set(pieces(root).map((piece) => piece.props.style.backgroundColor)).size, 5);
});

test("throws nothing on a phone asked for less motion", async () => {
  motion.reduced = true;
  const { root } = await render(createElement(Confetti));
  assert.equal(pieces(root).length, 0);
  assert.equal(animations.size, 0);
});

test("stops with the screen", async () => {
  const shown = await render(createElement(Confetti));
  assert.equal(animations.size, 1);
  await during(() => shown.unmount());
  assert.equal(animations.size, 0);
});
