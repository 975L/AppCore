/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { storage, stored } from "../testing/stubs/async-storage.ts";
import { play, tell } from "../testing/stubs/expo-in-app-updates.ts";
import { downloaded, latestContext, updates } from "../testing/stubs/expo-updates.ts";
import { appStateListeners, Platform } from "../testing/stubs/react-native.ts";

type AppUpdate = typeof import("../src/app-update.ts");

let launches = 0;

// A launch of the app: the version it is offered is looked for again
const launch = (): Promise<AppUpdate> => import(`../src/app-update.ts?launch=${++launches}`);

// Lets the promises the app left running settle
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// The app coming back to the front
const comeBack = () => appStateListeners.forEach((listener) => listener("active"));

beforeEach(() => {
  stored.clear();
  storage.broken = false;
  Platform.OS = "android";
  appStateListeners.clear();
  play.reset();
  updates.reset();
});

// Google's window opens, its download never restarting the app by itself
test("opens Google's window on Android", async () => {
  play.found = { updateAvailable: true, flexibleAllowed: true, storeVersion: "12" };
  const app = await launch();
  await app.checkForUpdate();
  await app.checkForUpdate();

  assert.deepEqual(play.started, [[false, { autoComplete: false }]]);
  assert.equal(app.useUpdateAsked(), null);
});

// The restart waits for the user to come back to the app
test("asks for the restart once back in the app", async () => {
  play.found = { updateAvailable: true, flexibleAllowed: true, storeVersion: "12" };
  const app = await launch();
  await app.checkForUpdate();
  tell("updateDownloaded");
  assert.equal(app.useUpdateAsked(), null);
  comeBack();
  assert.equal(app.useUpdateAsked(), "restart");

  await app.applyUpdate("restart");
  assert.equal(play.completed, 1);
  assert.equal(updates.reloads, 0);
});

// Downloaded during an earlier launch: the restart is asked at each launch until it is made
test("asks for the restart of a version already downloaded", async () => {
  play.found = { updateAvailable: true, readyToInstall: true, storeVersion: "12" };
  const app = await launch();
  await app.checkForUpdate();
  assert.equal(app.useUpdateAsked(), "restart");
  await app.laterUpdate();
  assert.equal(app.useUpdateAsked(), null);
  assert.equal(stored.size, 0);

  const next = await launch();
  await next.checkForUpdate();
  assert.equal(next.useUpdateAsked(), "restart");
  assert.deepEqual(play.started, []);
});

// A version refused in Google's window stays quiet, the one after it is offered
test("offers a refused version no more on Android", async () => {
  play.found = { updateAvailable: true, flexibleAllowed: true, storeVersion: "12" };
  await (await launch()).checkForUpdate();
  tell("updateCancelled");
  await settle();
  await (await launch()).checkForUpdate();
  assert.equal(play.started.length, 1);

  play.found = { ...play.found, storeVersion: "13" };
  await (await launch()).checkForUpdate();
  assert.equal(play.started.length, 2);
});

// The iPhone has the app's own card, then the App Store's page
test("asks in the app's card on iPhone", async () => {
  Platform.OS = "ios";
  play.found = { updateAvailable: true, storeVersion: "1.2.0" };
  const app = await launch();
  await app.checkForUpdate();
  assert.equal(app.useUpdateAsked(), "store");
  assert.deepEqual(play.started, []);

  app.closeUpdate();
  await app.applyUpdate("store");
  assert.equal(app.useUpdateAsked(), null);
  assert.equal(play.started.length, 1);
  assert.equal(stored.size, 0);
});

// « Later » on iPhone holds for that version only
test("offers a version put off no more on iPhone", async () => {
  Platform.OS = "ios";
  play.found = { updateAvailable: true, storeVersion: "1.2.0" };
  const app = await launch();
  await app.checkForUpdate();
  await app.laterUpdate();

  const next = await launch();
  await next.checkForUpdate();
  assert.equal(next.useUpdateAsked(), null);

  play.found = { updateAvailable: true, storeVersion: "1.3.0" };
  const later = await launch();
  await later.checkForUpdate();
  assert.equal(later.useUpdateAsked(), "store");
});

// A restart put off on iPhone leaves the store's version offered at the next launch
test("keeps the store's version offered when a restart is put off", async () => {
  Platform.OS = "ios";
  play.found = { updateAvailable: true, storeVersion: "1.2.0" };
  const app = await launch();
  await app.checkForUpdate();
  app.closeUpdate();
  downloaded();
  comeBack();
  assert.equal(app.useUpdateAsked(), "restart");
  await app.laterUpdate();
  assert.equal(stored.size, 0);
});

// Nothing newer, a window Google does not allow, a store or a storage that fails: the app opens as usual
test("stays quiet when there is nothing to offer", async () => {
  const app = await launch();
  await app.checkForUpdate();
  play.found = { updateAvailable: true, flexibleAllowed: false, storeVersion: "12" };
  await (await launch()).checkForUpdate();
  play.found = { updateAvailable: true, updateInProgress: true };
  await (await launch()).checkForUpdate();
  play.broken = true;
  const failing = await launch();
  await failing.checkForUpdate();
  await failing.applyUpdate("store");
  play.broken = false;
  storage.broken = true;
  play.found = { updateAvailable: true, flexibleAllowed: true, storeVersion: "12" };
  await (await launch()).checkForUpdate();

  assert.equal(app.useUpdateAsked(), null);
  assert.equal(failing.useUpdateAsked(), null);
  assert.deepEqual(play.started, []);
});

// The code downloaded in the background: the restart is asked once back in the app, and reloads it
test("asks for the restart of the code downloaded in the background", async () => {
  const app = await launch();
  await app.checkForUpdate();
  downloaded();
  assert.equal(app.useUpdateAsked(), null);
  comeBack();
  assert.equal(app.useUpdateAsked(), "restart");

  app.closeUpdate();
  await app.applyUpdate("restart");
  assert.equal(updates.reloads, 1);
  assert.equal(play.completed, 0);
});

// Downloaded before the card was mounted, on iPhone too: the restart is still asked
test("asks for the restart of code downloaded during the launch", async () => {
  Platform.OS = "ios";
  latestContext.isUpdatePending = true;
  const app = await launch();
  await app.checkForUpdate();
  comeBack();
  assert.equal(app.useUpdateAsked(), "restart");
  await app.laterUpdate();
  assert.equal(stored.size, 0);
});

// A version Google Play downloaded comes first: the restart installs it, not the code alone
test("installs the store's version before the code downloaded", async () => {
  play.found = { updateAvailable: true, readyToInstall: true, storeVersion: "12" };
  const app = await launch();
  await app.checkForUpdate();
  downloaded();
  await app.applyUpdate("restart");
  assert.equal(play.completed, 1);
  assert.equal(updates.reloads, 0);
});

// Both downloaded, by Google Play and in the background: the restart put off is not asked again before the next launch
test("asks for the restart once when both downloads wait", async () => {
  play.found = { updateAvailable: true, flexibleAllowed: true, storeVersion: "12" };
  const app = await launch();
  await app.checkForUpdate();
  tell("updateDownloaded");
  downloaded();
  comeBack();
  assert.equal(app.useUpdateAsked(), "restart");
  await app.laterUpdate();
  comeBack();
  assert.equal(app.useUpdateAsked(), null);
});

// The code downloaded while the App Store's version is offered waits for that card to be closed
test("never replaces the store's card by the restart", async () => {
  Platform.OS = "ios";
  play.found = { updateAvailable: true, storeVersion: "1.2.0" };
  const app = await launch();
  await app.checkForUpdate();
  downloaded();
  comeBack();
  assert.equal(app.useUpdateAsked(), "store");
  await app.laterUpdate();
  comeBack();
  assert.equal(app.useUpdateAsked(), "restart");
});

// The home on screen interrupts nothing: the restart is asked as soon as the download is over
test("asks for the restart at once on the home", async () => {
  const app = await launch();
  app.showHome(true);
  await app.checkForUpdate();
  assert.equal(app.useUpdateAsked(), null);
  downloaded();
  assert.equal(app.useUpdateAsked(), "restart");
});

// Downloaded while another screen is read: the restart waits for the home, and once put off is not asked again there
test("asks for the restart once back on the home", async () => {
  const app = await launch();
  app.showHome(true);
  await app.checkForUpdate();
  app.showHome(false);
  downloaded();
  assert.equal(app.useUpdateAsked(), null);
  app.showHome(true);
  assert.equal(app.useUpdateAsked(), "restart");

  await app.laterUpdate();
  app.showHome(false);
  app.showHome(true);
  comeBack();
  assert.equal(app.useUpdateAsked(), null);
});

// A store answering after the restart is asked: the card does not change under the finger, its version is offered at the next launch
test("never replaces the restart by the store's card", async () => {
  Platform.OS = "ios";
  play.found = { updateAvailable: true, storeVersion: "1.2.0" };
  latestContext.isUpdatePending = true;
  const app = await launch();
  app.showHome(true);
  await app.checkForUpdate();
  assert.equal(app.useUpdateAsked(), "restart");
  await app.laterUpdate();
  assert.equal(stored.size, 0);

  latestContext.isUpdatePending = false;
  const next = await launch();
  next.showHome(true);
  await next.checkForUpdate();
  assert.equal(next.useUpdateAsked(), "store");
});
