import * as Crypto from "expo-crypto";

// Random letters nobody can guess
export const random = (bytes: number) =>
  Array.from(Crypto.getRandomBytes(bytes), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
