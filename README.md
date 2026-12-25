# AppCore

[![GitHub](https://img.shields.io/github/license/975L/AppCore)](https://github.com/975L/AppCore/blob/main/LICENSE)
[![npm version](https://img.shields.io/npm/v/@c975l/app-core)](https://www.npmjs.com/package/@c975l/app-core)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/975L/AppCore/badge)](https://scorecard.dev/viewer/?uri=github.com/975L/AppCore)

<p align="center"><img src="https://raw.githubusercontent.com/975L/AppCore/main/.github/images/AppCore.png" alt="AppCore" width="640"></p>

**The base of the c975L mobile apps, built with Expo and React Native.**

> **TL;DR** — AppCore holds what every app needs whatever it does: telling of a new version, turning with a large screen, reading the age range of Google Play, sharing a state between screens, and testing all of it with Node alone. Each module is imported by its own path, so an app installs only the native modules of those it uses.

## What you get

| Module | Role | Native module to install |
| --- | --- | --- |
| `@c975l/app-core/app-update` | Looks for a newer version in the stores, or downloaded in the background | `expo-in-app-updates`, `expo-updates`, `@react-native-async-storage/async-storage` |
| `@c975l/app-core/update-card` | The card offering that version, over any screen | those of `app-update` |
| `@c975l/app-core/card` | The look and the question of a card shown over the app | none |
| `@c975l/app-core/orientation` | Upright on a phone, free on a large screen or while a screen asks to turn | `expo-screen-orientation` |
| `@c975l/app-core/age` | The age range Google Play shares, kept in memory only | `expo-age-range` |
| `@c975l/app-core/store` | A value held outside the screens, which they all follow | none |
| `@c975l/app-core/random` | Random letters nobody can guess | `expo-crypto` |
| `@c975l/app-core/testing` | Stubs of these native modules, for `node --test` | none |

## Installation

```bash
npm install @c975l/app-core
npx expo install expo-updates expo-in-app-updates @react-native-async-storage/async-storage
```

The native modules are optional peer dependencies: install those of the modules you import, from the table above.

## Update card

Place it once, in the root layout. It looks for a version by itself and stays hidden until there is one.

```tsx
import { UpdateCard } from "@c975l/app-core/update-card";

<UpdateCard
  colors={{ surface: "#fff", text: "#222", main: "#1f4d3a", onMain: "#fff" }}
  words={(kind) => ("store" === kind ? storeWords : restartWords)}
/>;
```

- `words` receives `store` (a version waiting in the App Store) or `restart` (a version already downloaded) and returns `title`, `text`, `yes` and `later`
- `fonts` takes the text styles of the `title`, the `text` and the `button`; without it, the phone's own font is used
- `Gate` takes a component shown before the App Store opens, for an app made for children: it calls its `onPass` prop once the parent has passed

## Orientation

```ts
import { followScreen, useTurningScreen } from "@c975l/app-core/orientation";

// Once, at launch
followScreen();
```

Call `useTurningScreen()` in a screen that turns with the phone while it is shown.

## Shared state

```ts
import { createStore } from "@c975l/app-core/store";

const basket = createStore<string[]>([]);
basket.set(["item-1"]);

// In a component
const items = basket.use();
```

## Tests

`installStubs()` replaces the native modules, so an app's logic runs with Node alone. Call it from the file given to `--import`, with the stubs of the app's other modules:

```ts
import { installStubs } from "@c975l/app-core/testing";

installStubs({
  "expo-router": new URL("./stubs/expo-router.ts", import.meta.url).href,
});
```

```bash
node --import ./test/setup.ts --test src/*.test.ts
```

A test steers a stub by importing it, `@c975l/app-core/testing/stubs/react-native` for instance. A query string on a module of the app (`./session.ts?test=1`) loads it afresh with every module of the app it imports; the modules of this package stay shared.

## Development

```bash
npm install
npm run lint
npx tsc --noEmit
npm test
npm run build
```

The package ships compiled JavaScript with its types, as Node does not run TypeScript from `node_modules`. To try a version in an app before it is published, run `npm pack`, then `npm install --no-save` with the archive in the app.

## License

[MIT](LICENSE)
