import * as ScreenOrientation from "expo-screen-orientation";
import { useEffect } from "react";
import { Dimensions } from "react-native";

// The smallest side, in points, from which Android counts a screen as large (tablet, unfolded foldable)
const LARGE_SCREEN = 600;

// Whether a screen turning with the device is shown, a drawing to colour or a pair of pictures
let turning = false;

// Whether the screen is large: Google Play wants the app to turn freely there, foldables and tablets alike
export function isLargeScreen(width: number, height: number): boolean {
  return Math.min(width, height) >= LARGE_SCREEN;
}

// Upright on a phone, free on a large screen or while a turning screen is shown
export function applyOrientation() {
  const { width, height } = Dimensions.get("screen");
  const change =
    turning || isLargeScreen(width, height)
      ? ScreenOrientation.unlockAsync()
      : ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.PORTRAIT_UP,
        );
  change.catch(() => {});
}

// The orientation set at launch, then again whenever the screen changes size, a foldable being opened or closed
export function followScreen() {
  applyOrientation();
  Dimensions.addEventListener("change", applyOrientation);
}

// The screen turning with the phone while it is shown, the rest of the app back to its own orientation after
export function useTurningScreen() {
  useEffect(() => {
    turning = true;
    applyOrientation();

    return () => {
      turning = false;
      applyOrientation();
    };
  }, []);
}
