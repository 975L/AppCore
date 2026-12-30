/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { Platform } from "react-native";

import type { Outcome, Welcome } from "../src/sign-in.ts";
import { button, createElement, during, render, texts } from "./render.ts";

const { WelcomeCard } = await import("../src/welcome-card.tsx");

const colors = { surface: "white", text: "black", main: "green", onMain: "yellow" };
const words = { title: "Title", text: "Text", yes: "Yes", later: "Later", close: "Close", done: "Done", failed: "Failed" };

// The card over a sign-in whose welcome and answer a test chooses
async function open(welcome: Welcome | null, answer: () => Promise<Outcome> = async () => ({ status: "connected" })) {
  const calls: string[] = [];
  const signIn = {
    useWelcome: () => welcome,
    addPasskey: (grant: string) => {
      calls.push(grant);

      return answer();
    },
    closeWelcome: async () => void calls.push("closed"),
  };
  const { root } = await render(createElement(WelcomeCard, { signIn, colors, words }));

  return { root, calls, press: (name: string) => during(() => void button(root, name).props.onPress()) };
}

afterEach(() => {
  Platform.OS = "android";
});

test("shows nothing without a welcome", async () => {
  assert.deepEqual(texts((await open(null)).root), []);
});

test("says what the site had to say", async () => {
  const { root, calls, press } = await open({ notice: "Notice", grant: null });
  assert.deepEqual(texts(root), ["Notice", "Close"]);
  await press("Close");
  assert.deepEqual(calls, ["closed"]);
});

// Said on the card, which the member then closes
test("adds the phone and says how it went", async () => {
  for (const [status, said] of [
    ["connected", "Done"],
    ["failed", "Failed"],
  ] as const) {
    const { root, calls, press } = await open({ notice: null, grant: "grant-1" }, async () => ({ status }));
    assert.deepEqual(texts(root), ["Title", "Text", "Yes", "Later"]);
    await press("Yes");
    assert.deepEqual(calls, ["grant-1"]);
    assert.deepEqual(texts(root), [said, "Close"]);
  }
});

test("closes with the lock turned away", async () => {
  const { calls, press } = await open({ notice: null, grant: "grant-1" }, async () => ({ status: "cancelled" }));
  await press("Yes");
  assert.deepEqual(calls, ["grant-1", "closed"]);
});

// Its answer would land on a card gone
test("stays while the phone is being added", async () => {
  let answer = (_outcome: Outcome) => {};
  const { root, calls, press } = await open({ notice: null, grant: "grant-1" }, () => new Promise((resolve) => (answer = resolve)));
  const back = () => during(() => root.find((node) => "Modal" === (node.type as unknown)).props.onRequestClose());
  await press("Yes");
  await back();
  assert.deepEqual(calls, ["grant-1"]);
  await during(() => answer({ status: "connected" }));
  await back();
  assert.deepEqual(calls, ["grant-1", "closed"]);
});

// A window opened while iOS asks something of its own gets no touch
test("is drawn in the app on an iPhone, its buttons working", async () => {
  Platform.OS = "ios";
  const { root, calls, press } = await open({ notice: null, grant: "grant-1" });
  assert.equal(root.findAll((node) => "Modal" === (node.type as unknown)).length, 0);
  const [over] = root.findAll((node) => "View" === (node.type as unknown));
  assert.equal(over?.props.accessibilityViewIsModal, true);
  assert.deepEqual(texts(root), ["Title", "Text", "Yes", "Later"]);
  await press("Later");
  assert.deepEqual(calls, ["closed"]);
});
