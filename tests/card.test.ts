/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import { button, createElement, during, render, texts } from "./render.ts";

const { CardQuestion, cardStyles, systemFonts } = await import("../src/card.tsx");

const colors = { surface: "white", text: "black", main: "green", onMain: "yellow" };
const words = { title: "Title", text: "Text", yes: "Yes" };

// The words, in the colours of the app and the phone's own font
test("asks its question", async () => {
  let accepted = 0;
  const { root } = await render(createElement(CardQuestion, { words, colors, onYes: () => (accepted += 1) }));
  assert.deepEqual(texts(root), ["Title", "Text", "Yes"]);

  const yes = button(root, "Yes");
  assert.equal(yes.props.disabled, false);
  assert.ok(!yes.props.style.includes(cardStyles.dim));
  assert.ok(yes.props.style.some((style: object) => "backgroundColor" in style && "green" === style.backgroundColor));
  assert.ok(root.findByProps({ accessibilityRole: "header" }).props.style.includes(systemFonts.title));

  await during(() => yes.props.onPress());
  assert.equal(accepted, 1);
});

// A second press while the first is at work would do it twice
test("dims its button while busy", async () => {
  const { root } = await render(createElement(CardQuestion, { words, colors, busy: true, onYes: () => {} }));
  const yes = button(root, "Yes");
  assert.equal(yes.props.disabled, true);
  assert.ok(yes.props.style.includes(cardStyles.dim));
});

test("takes the fonts of the app", async () => {
  const fonts = { title: { fontFamily: "A" }, text: { fontFamily: "B" }, button: { fontFamily: "C" } };
  const { root } = await render(createElement(CardQuestion, { words, colors, fonts, onYes: () => {} }));
  const styles = root.findAll((node) => "Text" === (node.type as unknown)).map((node) => node.props.style);
  assert.deepEqual(
    styles.map((style) => style[1]),
    [fonts.title, fonts.text, fonts.button],
  );
});
