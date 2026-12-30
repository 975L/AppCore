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

import { stored } from "../testing/stubs/async-storage.ts";
import { play } from "../testing/stubs/expo-in-app-updates.ts";
import { downloaded, latestContext, updates } from "../testing/stubs/expo-updates.ts";
import { appStateListeners, Platform } from "../testing/stubs/react-native.ts";
import { button, createElement, during, render, texts } from "./render.ts";

type Module = typeof import("../src/update-card.tsx");
type Gate = NonNullable<Parameters<Module["UpdateCard"]>[0]["Gate"]>;

const colors = { surface: "white", text: "black", main: "green", onMain: "yellow" };
const words = (kind: string) => ({ title: `${kind} title`, text: `${kind} text`, yes: "Yes", later: "Later" });

let launches = 0;

// The card of a new launch of the app
async function open(Gate?: Gate, home?: boolean): Promise<ReactTestInstance> {
  const { UpdateCard }: Module = await import(`../src/update-card.tsx?launch=${++launches}`);

  return (await render(createElement(UpdateCard, { colors, words, Gate, home }))).root;
}

// Android's window
const modal = (root: ReactTestInstance) => root.find((node) => "Modal" === (node.type as unknown));

// Whether the card is on screen: drawn in the app on an iPhone, in a window on Android
const isShown = (root: ReactTestInstance) =>
  "ios" === Platform.OS
    ? 0 < root.findAll((node) => "View" === (node.type as unknown) && true === node.props.accessibilityViewIsModal).length
    : modal(root).props.visible;
const press = (root: ReactTestInstance, name: string) => during(() => button(root, name).props.onPress());

beforeEach(() => {
  stored.clear();
  Platform.OS = "ios";
  appStateListeners.clear();
  play.reset();
  updates.reset();
});

test("stays hidden with nothing to offer", async () => {
  assert.equal(isShown(await open()), false);
});

// No window is left for the App Store's sheet to leave with
test("opens the App Store as soon as the card is accepted", async () => {
  play.found = { updateAvailable: true, storeVersion: "2.0.0" };
  const root = await open();
  assert.equal(isShown(root), true);
  assert.equal(root.findAll((node) => "Modal" === (node.type as unknown)).length, 0);
  assert.deepEqual(texts(root), ["store title", "store text", "Yes", "Later"]);

  await press(root, "Yes");
  assert.equal(isShown(root), false);
  assert.equal(play.started.length, 1);
});

test("puts the version off", async () => {
  play.found = { updateAvailable: true, storeVersion: "2.0.0" };
  const root = await open();
  await press(root, "Later");

  assert.equal(isShown(root), false);
  assert.equal(stored.get("update-later"), "2.0.0");
  assert.equal(play.started.length, 0);
});

test("puts the restart off by the back button of Android", async () => {
  Platform.OS = "android";
  latestContext.isUpdatePending = true;
  const root = await open(undefined, true);
  assert.equal(isShown(root), true);

  await during(() => modal(root).props.onRequestClose());
  assert.equal(isShown(root), false);
  assert.equal(updates.reloads, 0);
});

// Its words are kept while it fades out
test("restarts at once on what was downloaded", async () => {
  Platform.OS = "android";
  latestContext.isUpdatePending = true;
  const root = await open();
  await during(() => appStateListeners.forEach((listener) => listener("active")));
  assert.equal(isShown(root), true);

  await press(root, "Yes");
  assert.equal(updates.reloads, 1);
  assert.equal(isShown(root), false);
  assert.deepEqual(texts(root), ["restart title", "restart text", "Yes", "Later"]);
});

// An app for children puts an adult before the store, never before a restart
test("puts the gate before the App Store alone", async () => {
  const Gate: Gate = ({ onPass }) => createElement("Gate", { onPass });
  const gates = (root: ReactTestInstance) => root.findAll((node) => "Gate" === (node.type as unknown));

  play.found = { updateAvailable: true, storeVersion: "2.0.0" };
  const store = await open(Gate);
  await press(store, "Yes");
  assert.equal(isShown(store), true);
  assert.equal(gates(store).length, 1);

  await during(() => gates(store)[0].props.onPass());
  assert.equal(play.started.length, 1);

  play.reset();
  play.found = { updateAvailable: true, readyToInstall: true };
  Platform.OS = "android";
  const restart = await open(Gate);
  await press(restart, "Yes");
  assert.equal(gates(restart).length, 0);
  assert.equal(play.completed, 1);
});

// On the home, nobody has to leave the app and come back to see it
test("asks for the restart by itself on the home", async () => {
  latestContext.isUpdatePending = true;
  assert.equal(isShown(await open()), false);

  const root = await open(undefined, true);
  assert.equal(isShown(root), true);
  assert.equal(texts(root)[0], "restart title");
});

// A download over right after the store was accepted never turns it into a restart
test("opens the App Store accepted even when a restart comes meanwhile", async () => {
  play.found = { updateAvailable: true, storeVersion: "2.0.0" };
  const root = await open(undefined, true);
  await press(root, "Yes");
  await during(() => downloaded());
  assert.equal(texts(root)[0], "restart title");
  assert.equal(play.started.length, 1);
  assert.equal(updates.reloads, 0);
});

// The card follows the screens: a download over elsewhere waits for the home, and a card taken away leaves it
test("asks for the restart once the home is shown", async () => {
  const { UpdateCard }: Module = await import(`../src/update-card.tsx?launch=${++launches}`);
  const card = (home: boolean) => createElement(UpdateCard, { colors, words, home });
  const shown = await render(card(true));
  await during(() => shown.update(card(false)));
  await during(() => downloaded());
  assert.equal(isShown(shown.root), false);

  await during(() => shown.update(card(true)));
  assert.equal(isShown(shown.root), true);
  await during(() => shown.unmount());
});
