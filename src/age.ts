import { Platform } from "react-native";

// The age range Google Play shares for the user, its upper bound null for the top band (18 and over)
export type AgeRange = { lower: number | null; upper: number | null };

let asked: Promise<AgeRange | null> | null = null;

// The age range Play shares, asked once per launch and kept in memory only: Android alone, where reading it shows nothing (iOS would prompt), null when Play shares none or cannot be reached, or when the native module is missing (Expo Go)
export function ageRange(): Promise<AgeRange | null> {
  asked ??=
    "android" === Platform.OS
      ? import("expo-age-range")
          .then(({ requestAgeRangeAsync }) =>
            requestAgeRangeAsync({ threshold1: 18 }),
          )
          .then(
            ({ lowerBound, upperBound }) =>
              null === lowerBound && null === upperBound
                ? null
                : { lower: lowerBound, upper: upperBound },
            () => null,
          )
      : Promise.resolve(null);

  return asked;
}
