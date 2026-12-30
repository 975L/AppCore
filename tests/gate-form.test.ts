/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReactTestInstance } from "react-test-renderer";

import { button, createElement, during, render, texts } from "./render.ts";

const { GateForm } = await import("../src/gate-form.tsx");

const colors = { text: "black", field: "white", border: "grey", onField: "navy", main: "green", onMain: "yellow", error: "red" };
const words = { title: "Parents only", question: (sum: string) => `What is ${sum}?`, submit: "Confirm", wrong: "Not quite" };

// The field a parent types in
const field = (root: ReactTestInstance) => root.find((node) => "TextInput" === (node.type as unknown));

// The sum asked, read from the screen as a parent does
const answerTo = (root: ReactTestInstance) =>
  String(
    String(texts(root)[1])
      .match(/\d+/g)
      ?.reduce((sum, part) => sum + Number(part), 0),
  );

test("opens on the right answer, by the button or the keyboard", async () => {
  for (const send of [
    (root: ReactTestInstance) => button(root, "Confirm").props.onPress(),
    (root: ReactTestInstance) => field(root).props.onSubmitEditing(),
  ]) {
    let passed = 0;
    const { root } = await render(createElement(GateForm, { colors, words, onPass: () => (passed += 1) }));
    await during(() => field(root).props.onChangeText(answerTo(root)));
    await during(() => send(root));
    assert.equal(passed, 1);
    assert.ok(!texts(root).includes("Not quite"));
  }
});

// The same sum kept, answers could be tried one after the other
test("asks another sum after a wrong answer", async (context) => {
  const picks = [0, 0, 0.99, 0.99];
  context.mock.method(Math, "random", () => picks.shift() ?? 0);
  let passed = 0;
  const { root } = await render(createElement(GateForm, { colors, words, onPass: () => (passed += 1) }));
  assert.deepEqual(texts(root), ["Parents only", "What is 13 + 9?", "Confirm"]);

  await during(() => field(root).props.onChangeText("21"));
  await during(() => button(root, "Confirm").props.onPress());
  assert.equal(passed, 0);
  assert.deepEqual(texts(root), ["Parents only", "What is 19 + 7?", "Not quite", "Confirm"]);
  assert.equal(field(root).props.value, "");
  assert.equal(field(root).props.accessibilityLabel, "What is 19 + 7?");
});

test("takes the size of the app's own buttons", async () => {
  const { root } = await render(createElement(GateForm, { colors, words, touchTarget: 64, onPass: () => {} }));
  assert.ok(button(root, "Confirm").props.style.some((style: object) => "minHeight" in style && 64 === style.minHeight));
});
