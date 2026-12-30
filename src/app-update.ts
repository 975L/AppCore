/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { addUpdatesStateChangeListener, latestContext, reloadAsync } from "expo-updates";
import { AppState, Platform } from "react-native";

import { createStore } from "./store.ts";

// The store version the user put off, which is not offered again
const laterKey = "update-later";

// What the app's own card offers: on iPhone a newer version in the App Store, or a restart for the version Google Play downloaded or the code downloaded in the background
export type UpdateKind = "store" | "restart";

// The card shown, none until there is something to offer
const asking = createStore<UpdateKind | null>(null);
export const useUpdateAsked = asking.use;

// The store's version being offered
let offered: string | null = null;

// Whether Google Play downloaded a version, which the restart installs before any code downloaded in the background
let storeReady = false;

// Whether a download waits for its restart, and whether the app's home is on screen, where asking for it interrupts nothing
let restartReady = false;
let atHome = false;

// Whether the restart was asked this launch, never again before the next one
let restartAsked = false;
let checked: Promise<void> | null = null;

// The native module, missing in Expo Go and in a build made before it
const loadUpdates = () => import("expo-in-app-updates").catch(() => null);

// Looks for a newer version in the store, once per launch: an app that did not come from the store, or a store out of reach, offers nothing
export function checkForUpdate(): Promise<void> {
  checked ??= offerUpdate().catch(() => {});

  return checked;
}

// Offers the version found: in Google's own window on Android, in the app's card on iPhone
async function offerUpdate(): Promise<void> {
  watchCodeUpdate();
  const updates = await loadUpdates();
  const found = await updates?.checkForUpdate();
  if (!updates || !found?.updateAvailable) {
    return;
  }

  // Downloaded during an earlier launch, only the restart is left
  if (found.readyToInstall) {
    storeReady = true;
    askWhenFree();
    offerRestart();

    return;
  }

  const version = found.storeVersion ?? null;
  if (null === version || version === (await AsyncStorage.getItem(laterKey))) {
    return;
  }

  // A restart already on screen is never replaced under the finger: this version is offered at the next launch
  if (null !== asking.get()) {
    return;
  }
  offered = version;
  if ("ios" === Platform.OS) {
    asking.set("store");

    return;
  }

  // Google's window refused is the « later » of Android
  if (found.flexibleAllowed) {
    updates.addUpdateListener("updateCancelled", () => void putOff());
    updates.addUpdateListener("updateDownloaded", () => {
      storeReady = true;
      askWhenFree();
    });
    await updates.startUpdate(false, { autoComplete: false });
  }
}

// The code downloaded in the background by expo-updates, which only a restart applies: offered the same way, the next launch applying it otherwise
function watchCodeUpdate() {
  if (latestContext.isUpdatePending) {
    askWhenFree();

    return;
  }
  const subscription = addUpdatesStateChangeListener(({ context }) => {
    if (context.isUpdatePending) {
      subscription.remove();
      askWhenFree();
    }
  });
}

// Told by the card whether the app's home is on screen: a restart waiting is asked for there
export function showHome(shown: boolean) {
  atHome = shown;
  if (atHome) {
    offerRestart();
  }
}

// The restart is asked on the home of the app or when the user comes back to it, never in the middle of what they are doing; the next launch asks it otherwise
function askWhenFree() {
  if (restartReady) {
    return;
  }
  restartReady = true;
  AppState.addEventListener("change", (state) => {
    if ("active" === state) {
      offerRestart();
    }
  });
  if (atHome) {
    offerRestart();
  }
}

// Shows the restart card, once per launch whatever was downloaded, and never over the store's one
function offerRestart() {
  if (!restartReady || restartAsked || null !== asking.get()) {
    return;
  }
  restartAsked = true;
  asking.set("restart");
}

// Remembers the version put off, the next one being offered again
async function putOff(): Promise<void> {
  if (null !== offered) {
    await AsyncStorage.setItem(laterKey, offered).catch(() => {});
  }
}

// Closes the card, the choice being made
export function closeUpdate() {
  asking.set(null);
}

// « Later »: a version to fetch is not offered again, one already downloaded is at the next launch; a restart put off leaves the store's version offered
export async function laterUpdate(): Promise<void> {
  const kind = asking.get();
  closeUpdate();
  if ("store" === kind) {
    await putOff();
  }
}

// Opens the app's page in the App Store over the app, or restarts on the version Google Play downloaded or on the code downloaded in the background
export async function applyUpdate(kind: UpdateKind): Promise<void> {
  if ("restart" === kind && !storeReady) {
    await reloadAsync().catch(() => {});

    return;
  }
  const updates = await loadUpdates();
  await ("ios" === Platform.OS ? updates?.startUpdate() : updates?.completeUpdate())?.catch(() => false);
}
