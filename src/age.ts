/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { Platform } from "react-native";

// The age range Google Play shares for the user, its upper bound null for the top band (18 and over)
export type AgeRange = { lower: number | null; upper: number | null };

let asked: Promise<AgeRange | null> | null = null;

// Play's age range, asked once per launch, Android only since iOS would prompt, null when unavailable or the native module is missing
export function ageRange(): Promise<AgeRange | null> {
  asked ??=
    "android" === Platform.OS
      ? import("expo-age-range")
          .then(({ requestAgeRangeAsync }) => requestAgeRangeAsync({ threshold1: 18 }))
          .then(
            ({ lowerBound, upperBound }) => (null === lowerBound && null === upperBound ? null : { lower: lowerBound, upper: upperBound }),
            () => null,
          )
      : Promise.resolve(null);

  return asked;
}
