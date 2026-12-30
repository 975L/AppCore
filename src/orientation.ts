/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import * as ScreenOrientation from "expo-screen-orientation";
import { useEffect } from "react";
import { Dimensions } from "react-native";

// The smallest side, in points, from which Android counts a screen as large (tablet, unfolded foldable)
const LARGE_SCREEN = 600;

// How many screens or videos turning with the device are shown, one opening over another
let turning = 0;

// Whether the screen is large: Google Play wants the app to turn freely there, foldables and tablets alike
export function isLargeScreen(width: number, height: number): boolean {
  return Math.min(width, height) >= LARGE_SCREEN;
}

// Upright on a phone, free on a large screen or while a turning screen is shown
export function applyOrientation() {
  const { width, height } = Dimensions.get("screen");
  const change =
    0 < turning || isLargeScreen(width, height)
      ? ScreenOrientation.unlockAsync()
      : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  change.catch(() => {});
}

// The orientation set at launch, then again whenever the screen changes size, a foldable being opened or closed
export function followScreen() {
  applyOrientation();
  Dimensions.addEventListener("change", applyOrientation);
}

// Frees the orientation until the function handed back is called, the app upright again once nothing else holds it
export function holdTurning(): () => void {
  let held = true;
  turning += 1;
  applyOrientation();

  return () => {
    if (held) {
      held = false;
      turning -= 1;
      applyOrientation();
    }
  };
}

// The screen turning with the phone while it is shown, the rest of the app back to its own orientation after
export function useTurningScreen() {
  useEffect(() => holdTurning(), []);
}
