/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { insets } from "../testing/stubs/react-native-safe-area-context.ts";
import { createElement, render } from "./render.ts";

const { BarShown, useBottomSpace } = await import("../src/bottom-space.ts");

// A screen leaving 24 under its last element
const Screen = () => createElement("ScrollView", { style: useBottomSpace(24) } as object);

test("leaves the phone's navigation bar its room, unless the app's own bar covers it", async () => {
  insets.bottom = 30;
  const alone = await render(createElement(Screen));
  assert.deepEqual(alone.root.findByType("ScrollView" as never).props.style, { paddingBottom: 54 });

  const barred = await render(createElement(BarShown.Provider, { value: true }, createElement(Screen)));
  assert.deepEqual(barred.root.findByType("ScrollView" as never).props.style, { paddingBottom: 24 });
});
