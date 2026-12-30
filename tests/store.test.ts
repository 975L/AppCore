/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { createStore } from "../src/store.ts";

// A store hands the value it was last given, to the code and to the screens alike
test("holds the value last set", () => {
  const store = createStore<string | null>(null);
  assert.equal(store.get(), null);
  assert.equal(store.use(), null);

  store.set("held");
  assert.equal(store.get(), "held");
  assert.equal(store.use(), "held");
});

// Every screen reading the store shows the new value, one that left is told nothing more
test("updates the screens reading it", async () => {
  const { createElement, during, render } = await import("./render.ts");

  // Loaded afresh, so it takes the real React rather than the stub the first test got
  const fresh: typeof import("../src/store.ts") = await import(`../src/store.ts?${"real-react"}`);
  const store = fresh.createStore("first");
  let renders = 0;
  const Screen = () => {
    renders += 1;

    return createElement("Text", null, store.use());
  };

  const shown = await render(createElement(Screen));
  await during(() => store.set("second"));
  assert.deepEqual(shown.root.findByType("Text" as never).children, ["second"]);

  await during(() => shown.unmount());
  const before = renders;
  await during(() => store.set("third"));
  assert.equal(renders, before);
});
