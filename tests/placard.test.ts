/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import type { ReactTestInstance } from "react-test-renderer";

import { createElement, during, render, texts } from "./render.ts";

const { Placard } = await import("../src/placard.tsx");

const words = { title: "Catalog", tagline: "Every item", pitch: "Read them all.", skip: "Skip" };
const colors = { background: "white", title: "green", tagline: "black", pitch: "grey" };

// The placard as an app shows it, telling when it is done
const placard = (onDone: () => void, more: object = {}) =>
  createElement(Placard, { logo: createElement("Logo"), words, colors, onDone, ...more });

// The touch filling the screen
const touch = (root: ReactTestInstance) => root.find((node) => "Pressable" === (node.type as unknown));

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout"] });
});

test("shows the logo and the words in the colours and fonts of the app", async () => {
  const { root } = await render(placard(() => {}, { fonts: { title: { fontFamily: "Title" } } }));

  assert.deepEqual(texts(root), ["Catalog", "Every item", "Read them all."]);
  assert.equal(root.findAll((node) => "Logo" === (node.type as unknown)).length, 1);
  const [title] = root.findAll((node) => "Text" === (node.type as unknown));
  assert.deepEqual(title.props.style.slice(1), [{ fontFamily: "Title" }, { color: "green" }]);
  assert.equal(touch(root).props.accessibilityLabel, "Catalog, Every item, Read them all.");
  assert.equal(touch(root).props.accessibilityHint, "Skip");
  assert.equal(root.findAll((node) => true === node.props.accessibilityViewIsModal).length, 1);
});

test("leaves by itself once its time is over, or as long as the app wants", async () => {
  for (const [more, wait] of [
    [{}, 4000],
    [{ duration: 1000 }, 1000],
  ] as const) {
    let done = 0;
    const shown = await render(placard(() => done++, more));
    mock.timers.tick(wait - 1);
    assert.equal(done, 0);
    mock.timers.tick(1);
    assert.equal(done, 1);
    await during(() => shown.unmount());
  }
});

test("leaves at a touch, and tells nothing once gone", async () => {
  let done = 0;
  const shown = await render(placard(() => done++));
  await during(() => touch(shown.root).props.onPress());
  assert.equal(done, 1);

  await during(() => shown.unmount());
  mock.timers.tick(4000);
  assert.equal(done, 1);
});

// An app drawing its layout again hands a new function each time
test("keeps its time when the app draws again, and calls the latest function", async () => {
  const told: string[] = [];
  const shown = await render(placard(() => told.push("first")));
  mock.timers.tick(3000);
  await during(() => shown.update(placard(() => told.push("latest"))));
  mock.timers.tick(1000);

  assert.deepEqual(told, ["latest"]);
});
