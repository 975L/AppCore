/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// The app coming back to the front, played by a test
export const appStateListeners = new Set<(state: string) => void>();

export const AppState = {
  addEventListener(_type: "change", listener: (state: string) => void) {
    appStateListeners.add(listener);

    return { remove: () => appStateListeners.delete(listener) };
  },
};

export const Platform = { OS: "android" };

// The screen size, set by a test, and the listeners told when it changes
export const screen = { width: 400, height: 800 };
export const dimensionsListeners = new Set<() => void>();

export const Dimensions = {
  get(_dimension: "screen" | "window") {
    return { ...screen };
  },
  addEventListener(_type: "change", listener: () => void) {
    dimensionsListeners.add(listener);

    return { remove: () => dimensionsListeners.delete(listener) };
  },
};

export function useWindowDimensions() {
  return { width: 400, height: 800 };
}

// The pages opened outside the app
export const openedUrls: string[] = [];

export const Linking = {
  async openURL(url: string) {
    openedUrls.push(url);
  },
  async openSettings() {
    openedUrls.push("settings:");
  },
};

// Whether the phone was asked for less motion, set by a test
export const motion = { reduced: false };

export const AccessibilityInfo = { isReduceMotionEnabled: async () => motion.reduced };

export const Easing = { out: (easing: unknown) => easing, quad: "quad" };

// The animations under way, each ended by a test calling it
export const animations = new Set<() => void>();

// A value whose place between two others is kept as asked, for a test to read it
class AnimatedValue {
  interpolate(range: object) {
    return range;
  }
}

export const Animated = {
  Value: AnimatedValue,
  View: "Animated.View",
  timing(_value: AnimatedValue, _options: object) {
    let end = () => {};

    return {
      start(done?: () => void) {
        end = () => {
          animations.delete(end);
          done?.();
        };
        animations.add(end);
      },
      stop: () => end(),
    };
  },
};

// The views, plain names a test renderer shows with their props
export const ActivityIndicator = "ActivityIndicator";
export const Modal = "Modal";
export const Pressable = "Pressable";
export const Switch = "Switch";
export const Text = "Text";
export const TextInput = "TextInput";
export const View = "View";

export const StyleSheet = { absoluteFill: {}, create: <T>(styles: T): T => styles };
