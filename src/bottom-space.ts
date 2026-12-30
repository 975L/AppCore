/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { createContext, useContext } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Whether a bottom bar of the app sits under the screens, taking the phone's navigation bar on itself
export const BarShown = createContext(false);

// The room a scrolling screen leaves under its last element: its own space, above the phone's navigation bar unless the app's bar already covers it
export function useBottomSpace(space: number): { paddingBottom: number } {
  const { bottom } = useSafeAreaInsets();

  return { paddingBottom: (useContext(BarShown) ? 0 : bottom) + space };
}
