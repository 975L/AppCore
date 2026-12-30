---
name: c975l-app-core
description: "Use this skill when working in an Expo / React Native app that installs @c975l/app-core. Covers its modules imported by path: the update card, the session and the calls to the site, the account and the sign-in with their form and welcome card, the web pages opened over the app, the parental gate, the opening placard, the language, the confetti, the bottom space, the videos of the site and their full screen, the orientation, the age range, the shared store, and the stubs running the app's tests with Node alone. Trigger on any import of @c975l/app-core, or before writing one of these in the app."
---

# c975L AppCore

> The base of the c975L mobile apps: the mechanics every app needs, each in a module imported by its own path. The app keeps its words, its colours, its addresses and its rules.

**Package:** `@c975l/app-core` · **Site side:** the app routes of [ConfigBundle](https://github.com/975L/ConfigBundle), under `/app/api`

**Key source paths** (relative to the root of the repository; the package ships them compiled, in `dist/`, with their types):
`src/account.ts`, `src/session.ts`, `src/sign-in.ts`, `src/sign-in-form.tsx`, `src/page.ts`, `src/update-card.tsx`, `src/language.ts`, `src/video.tsx`, `testing/index.ts`, `testing/site.ts`, `testing/stubs/`

**Related documentation:** this package's `README.md` is the reference, with the table of the modules and the native module each one needs.

**Related skills:** `c975l-app-payment` in `@c975l/app-payment`, for the purchases; `c975l-app-film` in `@c975l/app-film`, for the films made on the phone; `c975l-app-map` in `@c975l/app-map`, for the maps.

## What the app does, what the package does

- The app builds each tool once, in a module of its own, and its screens import that module, never the package's factory:

```ts
import { createAccount } from "@c975l/app-core/account";
import { createSession } from "@c975l/app-core/session";
import { createSignIn } from "@c975l/app-core/sign-in";

export const session = createSession({ siteUrl: "https://example.com" });
export const account = createAccount({ session, redirect: "example://account", name: "Example" });
export const signIn = createSignIn(account);
```

- The components (`UpdateCard`, `SignInForm`, `WelcomeCard`, `GateForm`, `Placard`, `VideoCard`) receive the colours, the words and the fonts of the app. A missing look is a parameter to pass, never a copy of the component in the app.
- `UpdateCard` and `WelcomeCard` are placed once, in the root layout, after the screens (on iOS they are drawn in place, over what comes before them): they show themselves when they have something to say.
- `UpdateCard` takes `home`, whether the home of the app is on screen (`"/" === usePathname()`): without it, a restart is asked for only when the user comes back to the app.

## Rules an agent must keep

- Import each module by its path: there is no general index, and `@c975l/app-core` alone resolves to nothing.
- Installing a module means installing its native modules with `npx expo install`, then building the app again: an update over the air does not carry them.
- Call the site through `session.call()`, never with a `fetch` of your own: it adds the token, the scope, the language and the timeout. It throws when the site cannot be reached.
- Never copy the token into AsyncStorage, a log or a URL: `openSession()` keeps it in the phone's keystore.
- Never load `@c975l/app-core/google-window` in an app made for children: Google Play forbids it. Without a window, `signInWith()` goes through the site's page in the browser.
- Show only the ways in that `fetchOffer()` gives; `null` leaves the browser alone.
- Open a web page with `openPage()` of `@c975l/app-core/page`, never `Linking.openURL()`, which leaves the app; keep `Linking` for a store, the maps or the settings. Close a `Modal` after it, never before.
- Every sign-in ends with an outcome and never throws: read its `status`, and show `message` when it is `refused`.
- Apple refuses an app offering a purchase or the App Store to children without a gate: give the parental gate as the `Gate` of the update card, and of `SignInForm` where children sign in, before the site's pages linked on their side.
- `Placard` is shown and taken away by the app: hold that in the state of the root layout, above any component given a `key` that changes, or it would open again.
- A video file of the site is played by `VideoCard` (poster, then the video once touched) or `Video` (the player at once), never by a `VideoView` of your own: they also free the iPhone for a full screen in landscape. Give them `paused={!useIsFocused()}` in a screen another one can cover. A YouTube address is not a file.
- Freeing the orientation outside `useTurningScreen()` goes through `holdTurning()`, whose returned function must be called: never `expo-screen-orientation` directly, which would undo what another screen asked for.
- `createLanguageChoice()` reads the earlier choice in the background: wait for `loaded` before showing words that would change under the reader.
- The age range given by `ageRange()` stays in memory: never store it nor send it to the site.
- A value shared by several screens is a `createStore()`, not a new state library.

## Tests

- The app's logic runs with `node --test`: call `installStubs()` once, in the file given to `--import`, with the stubs of the app's other modules. Never add Jest for it.
- Steer a stub by importing it from `@c975l/app-core/testing/stubs/react-native` and its neighbours, never by writing a second stub of the same module.
- Play the site with `siteAt()`, empty the phone with `resetPhone()` before each test, load a fresh start of the app with `freshApp()`.

## Never do

- Edit `node_modules/@c975l/app-core/`: correct the package, publish it, then update the app.
- Name in the app's `package.json` a version npm does not serve yet.
