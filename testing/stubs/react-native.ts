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

// The views, plain names a test renderer shows with their props
export const Modal = "Modal";
export const Pressable = "Pressable";
export const Text = "Text";
export const TextInput = "TextInput";
export const View = "View";

export const StyleSheet = { create: <T>(styles: T): T => styles };
