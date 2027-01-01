# AppCore

[![GitHub](https://img.shields.io/github/license/975L/AppCore)](https://github.com/975L/AppCore/blob/main/LICENSE)
[![npm version](https://img.shields.io/npm/v/@c975l/app-core)](https://www.npmjs.com/package/@c975l/app-core)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/975L/AppCore/badge)](https://scorecard.dev/viewer/?uri=github.com/975L/AppCore)
[![Codacy Grade](https://app.codacy.com/project/badge/Grade/ed446e4562ec4f4db135a8ee03e91710)](https://app.codacy.com/gh/975L/AppCore/dashboard)
[![Codacy Coverage](https://app.codacy.com/project/badge/Coverage/ed446e4562ec4f4db135a8ee03e91710)](https://app.codacy.com/gh/975L/AppCore/dashboard)

<p align="center"><img src="https://raw.githubusercontent.com/975L/AppCore/main/.github/images/AppCore.png" alt="AppCore" width="640"></p>

**The base of the c975L mobile apps, built with Expo and React Native.**

> **TL;DR** — AppCore holds what every app needs whatever it does: telling of a new version, connecting an account of the site, speaking the phone's language, turning with a large screen, reading the age range of Google Play, sharing a state between screens, and testing all of it with Node alone. Each module is imported by its own path, so an app installs only the native modules of those it uses.

## What you get

- A new version offered inside the app, from the stores or over the air
- An account of the site connected, disconnected and deleted from the app
- Sign-in by password, fingerprint, Apple or Google, with its form ready to dress
- The pages of the site opened over the app, closed to come back to it
- A parental gate for the apps made for children
- The phone's language, or the one the user chose
- Screens upright on a phone, free on a tablet
- An opening placard telling what the app is
- The videos of the site played in the app, in landscape in full screen
- The small things every app draws: confetti, cards, room under the bar
- An app's logic tested with Node alone, the site and the phone played by the test
- Only the native modules of what you import

## Quick start

```bash
npm install @c975l/app-core
```

Then follow the full [installation](#installation) section below.

## For AI agents

- **Skills**, read straight from `node_modules/@c975l/app-core/skills/` by a coding agent (see [AI agent skills](#ai-agent-skills)):
  - [c975l-app-core](skills/c975l-app-core/SKILL.md) — the modules and their factories, as named in the sources, and the mistakes an agent makes about the session, the sign-in and the stubs

## Reference

> **For developers** — each module is imported by its own path, and an app builds its tools once: `createSession()` holds the account and calls the site, `createAccount()` connects it, `createSignIn()` gives the ways in, `createLanguageChoice()` the language, `createStore()` a value shared by the screens. The components take the app's colours, words and fonts. `installStubs()` runs the app's tests without its native modules.

### Contents

- **Setup** — [modules](#modules) · [installation](#installation)
- **Using it** — [update card](#update-card) · [account and sign-in](#account-and-sign-in) · [web pages](#web-pages) · [parental gate](#parental-gate) · [opening placard](#opening-placard) · [language](#language) · [bottom space and confetti](#bottom-space-and-confetti) · [videos](#videos) · [orientation](#orientation) · [shared state](#shared-state)
- **Quality** — [tests](#tests) · [AI agent skills](#ai-agent-skills) · [development](#development) · [license](#license)

> [!TIP]
> If this package **helps you save development time**:
>
> - [**star** it on GitHub](https://github.com/975L/AppCore) — helps others find it
> - [**open an issue**](https://github.com/975L/AppCore/issues/new) to share how you use it — genuinely useful feedback
>
> And if you'd like to support the work directly, the **Sponsor** button at the top of the GitHub page is there for that. Thank you!

---

## Modules

| Module | Role | Native module to install |
| --- | --- | --- |
| `@c975l/app-core/app-update` | Looks for a newer version in the stores, or downloaded in the background | `expo-in-app-updates`, `expo-updates`, `@react-native-async-storage/async-storage` |
| `@c975l/app-core/update-card` | The card offering that version, over any screen | those of `app-update` |
| `@c975l/app-core/card` | The look, the question and the layer of a card shown over the app | none |
| `@c975l/app-core/session` | The account connected, and the calls to the site made as it | `expo-secure-store` |
| `@c975l/app-core/account` | Connecting, disconnecting and deleting that account | those of `session`, `expo-crypto`, `expo-linking`, `expo-web-browser` |
| `@c975l/app-core/sign-in` | The ways in the site offers, inside the app | those of `account`, `react-native-passkeys`, `@react-native-async-storage/async-storage` |
| `@c975l/app-core/sign-in-form` | The form showing those ways in | those of `sign-in`, `react-native-svg` |
| `@c975l/app-core/page` | A web page opened over the app | `expo-web-browser` |
| `@c975l/app-core/apple-window` | Apple's own window, on an iPhone | `expo-apple-authentication` |
| `@c975l/app-core/google-window` | Google's own window, never in an app made for children | `react-native-nitro-google-signin` |
| `@c975l/app-core/welcome-card` | The card shown after a sign-in, offering the fingerprint once | those of `sign-in` |
| `@c975l/app-core/gate-form` | The sum a parent solves, in an app made for children | none |
| `@c975l/app-core/gate` | That sum and its answer, for a screen of your own | none |
| `@c975l/app-core/language` | The language of the app, and its words with their names filled in | `expo-localization`, `@react-native-async-storage/async-storage` |
| `@c975l/app-core/placard` | The logo and the words shown when the app opens | `react-native-reanimated` |
| `@c975l/app-core/confetti` | A burst of confetti, for a success | none |
| `@c975l/app-core/bottom-space` | The room left under a scrolling screen | `react-native-safe-area-context` |
| `@c975l/app-core/video` | A video of the site, behind its poster or on its own, in landscape in full screen | those of `orientation`, `expo-video`, `react-native-svg` |
| `@c975l/app-core/orientation` | Upright on a phone, free on a large screen or while a screen asks to turn | `expo-screen-orientation` |
| `@c975l/app-core/age` | The age range Google Play shares, kept in memory only | `expo-age-range` |
| `@c975l/app-core/store` | A value held outside the screens, which they all follow | none |
| `@c975l/app-core/random` | Random letters nobody can guess | `expo-crypto` |
| `@c975l/app-core/testing` | Stubs of these native modules, for `node --test` | none |
| `@c975l/app-core/testing/site` | The site and the phone, played by a test | none |

## Installation

```bash
npm install @c975l/app-core
npx expo install expo-updates expo-in-app-updates @react-native-async-storage/async-storage
```

The native modules are optional peer dependencies: install those of the modules you import, from the table above.

## Update card

Place it once, in the root layout, after the screens: on an iPhone or iPad it is drawn there, over what comes before it. It looks for a version by itself and stays hidden until there is one.

```tsx
import { UpdateCard } from "@c975l/app-core/update-card";

<UpdateCard
  colors={{ surface: "#fff", text: "#222", main: "#1f4d3a", onMain: "#fff" }}
  words={(kind) => ("store" === kind ? storeWords : restartWords)}
/>;
```

- `words` receives `store` (a version waiting in the App Store) or `restart` (a version already downloaded) and returns `title`, `text`, `yes` and `later`
- `fonts` takes the text styles of the `title`, the `text` and the `button`; without it, the phone's own font is used
- `home` says whether the home of the app is on screen, `"/" === usePathname()` with Expo Router: the restart is then asked for as soon as the download is over; without it, only when the user comes back to the app
- `Gate` takes a component shown before the App Store opens, for an app made for children: it calls its `onPass` prop once the parent has passed

## Account and sign-in

They talk to the app routes of a site running [ConfigBundle](https://github.com/975L/ConfigBundle). Each app builds its own, once:

```ts
import { createAccount } from "@c975l/app-core/account";
import { appleWindow } from "@c975l/app-core/apple-window";
import { createSession } from "@c975l/app-core/session";
import { createSignIn } from "@c975l/app-core/sign-in";

export const session = createSession({ siteUrl: "https://example.com" });
export const account = createAccount({ session, redirect: "example://account", name: "Example" });
export const signIn = createSignIn(account, { apple: appleWindow });
```

- `createSession` also takes `language` (what the site answers in) and `scope` (a choice kept with the account and sent in a header, such as the item being read)
- `createAccount` also takes `read` (what the site says of the account), `accept` (what the app does once connected), `beforeDisconnect` and `afterDisconnect`
- `session.call("/items", "GET")` calls `/app/api/items` as the account connected; its last argument takes `token`, `asAccount`, `scope` and `timeout`
- `createSignIn` takes the windows opening in the app: a provider without one goes through the site's page. `googleWindow(() => iosClientId)` comes from its own module, so an app made for children never loads it, as Google Play requires

What they give the screens:

- `account`: `connect()` through the site's page, answering `connected`, `cancelled` or `failed`; `disconnect()`; `deleteAccount()`, which opens the deletion on the site; `checkAccount()`, which forgets an account the site no longer knows
- `signIn`: `fetchOffer()` for the ways in to show, `null` leaving the browser alone; `signInWithPasskey()`, `signInWithPassword()`, `signInAsChild()`, `signInWith(provider)` and `signInOnSite()`, each answering a `status`, with the site's `message` when `refused`

The form shows those ways in, and nothing the site does not offer:

```tsx
import { SignInForm } from "@c975l/app-core/sign-in-form";

<SignInForm signIn={signIn} session={session} colors={formColors} words={formWords} childWords={childWords} Gate={Gate} />;
```

- `colors` takes `main` and `onMain` (the buttons), `ink` (the words on the screen), `field` and `fieldInk` (the fields), and `error`
- `words` takes the types of `FormWords`. Its `onSite` is optional: once given, a provider without a window in the app is left to a link to the site's page, as an app made for children needs
- `childWords` (`ChildWords`) offers a child to sign in with a pseudo where the site has children's profiles; leave it out on a screen for adults
- `Gate` takes a component shown before the site's pages linked on the children's side, for an app made for children: it calls its `onPass` prop once the parent has passed. The member's side is not gated
- `Door` replaces the button of each side, receiving `DoorProps`; `fonts` works as in the update card

Place the card following a sign-in once, in the root layout, after the screens: on an iPhone or iPad it is drawn there, over what comes before it.

```tsx
import { WelcomeCard } from "@c975l/app-core/welcome-card";

<WelcomeCard signIn={signIn} colors={colors} words={welcomeWords} />;
```

## Web pages

A page of the site is read over the app, in the browser built in the phone's system, and closed to come back where one was. The form opens its own links that way.

```tsx
import { openPage } from "@c975l/app-core/page";

<Button label={t("terms")} onPress={() => void openPage("https://example.com/terms")} />;
```

- An address that is no web page (`mailto:`, `tel:`), or a phone without that browser, goes to the app the phone has for it
- It never throws. On iOS it settles once the page is closed, on Android as soon as it is opened
- On iOS, a `Modal` closed at the same moment takes the page away with it: close it after `openPage()`

## Parental gate

```tsx
import { GateForm } from "@c975l/app-core/gate-form";

<GateForm colors={gateColors} words={gateWords} onPass={() => setOpen(true)} touchTarget={64} />;
```

- `colors` takes `text`, `field`, `border` and `onField` (the field, its edge and what is typed in it), `main` and `onMain` (the button), and `error`
- `words` takes `title`, `question` (a function receiving the sum, `13 + 9` for instance), `submit` and `wrong`
- A wrong answer asks another sum, so answers cannot be tried one after the other
- `fonts` works as in the update card; `touchTarget` is the height of the field and of the button, 52 by default
- Wrapped in a component of the app giving it its colours and words, it is the `Gate` of the update card and of the sign-in form

## Opening placard

Laid over the first screen while it loads, in the root layout, which holds whether it is still there:

```tsx
import { Placard } from "@c975l/app-core/placard";

{placard ? (
  <Placard
    logo={<Image source={logo} style={{ width: 180, height: 180 }} accessibilityIgnoresInvertColors />}
    words={{ title: "Example", tagline: t("placard.tagline"), pitch: t("placard.pitch"), skip: t("placard.skip") }}
    colors={{ background: "#fff", title: "#1f4d3a", tagline: "#222", pitch: "#666" }}
    onDone={() => setPlacard(false)}
  />
) : null}
```

- It leaves after `duration`, 4000 milliseconds by default, or at a touch
- A screen reader says the `title`, the `tagline` and the `pitch`, then `skip` as the hint of that touch
- `fonts` takes the text styles of the `title`, the `tagline` and the `pitch`; without it, the phone's own font is used
- On a phone asked for less motion, it appears and leaves without moving

## Language

```ts
import { createLanguageChoice, createTranslator } from "@c975l/app-core/language";

const choice = createLanguageChoice(["fr", "en"]);
export const t = createTranslator(words, "fr", choice.get);

t("greeting", { name: "Ada" }); // "Hello {name}" gives "Hello Ada"
```

- `createLanguageChoice(languages, storageKey)` starts in the phone's language, English when the app does not speak it, or the first of the list for an app without English, then keeps the one chosen: `get()`, `use()` in a component, `choose(language)`, and `loaded`, settled once the earlier choice was read
- A Norwegian phone answers `nb` or `nn`: both are given an app's `no`
- An app without a choice of its own takes `phoneLanguage(languages)` alone
- `createTranslator(words, fallback, language)` gives the fallback's word for a missing one; a third argument of `t` says a word in another language

## Bottom space and confetti

```tsx
import { useBottomSpace } from "@c975l/app-core/bottom-space";
import { Confetti } from "@c975l/app-core/confetti";

const bottom = useBottomSpace(24); // { paddingBottom }, for contentContainerStyle
```

- An app with a bottom bar of its own wraps its screens in `<BarShown.Provider value>`, the bar then covering the phone's
- `<Confetti colors={[...]} />` plays once when it shows, over its parent; its colours are optional, and a phone asked for less motion shows none

## Videos

```tsx
import { Video, VideoCard } from "@c975l/app-core/video";

<VideoCard source="https://example.com/item-1.mp4" poster={<Image source={poster} style={StyleSheet.absoluteFill} contentFit="cover" />} label="Watch item-1" style={{ borderRadius: 16 }} />

<Video source="https://example.com/item-1.mp4" />
```

- `VideoCard` shows the app's `poster` under a play mark, or that mark on black without one; touched, it gives way to the video, which starts. Nothing is loaded from the site before
- `Video` shows the player at once and waits, unless given `autoPlay`
- `paused` pauses either of them: give it `!useIsFocused()`, or a video goes on being heard under a screen opened over its own. It stays paused on the way back, for the reader to start it again
- Both are 16:9 on black, `style` added to their frame, with the phone's own controls. The full screen is in landscape, on a phone the app keeps upright too
- Give them a file, never a YouTube page. An MP4 in H.264 and AAC, its index ahead of its pictures (`-movflags +faststart`), starts at once on every phone

## Orientation

```ts
import { followScreen, useTurningScreen } from "@c975l/app-core/orientation";

// Once, at launch
followScreen();
```

In `app.json`, `orientation` stays at `default`: at `portrait`, an iPhone would refuse to turn, a video in full screen included.

Call `useTurningScreen()` in a screen that turns with the phone while it is shown. Outside a screen, `holdTurning()` frees the orientation and returns the function giving it back; the app is upright again once nothing holds it.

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

`testing/site` plays the site and the phone. The app names its address and its folder of sources, once:

```ts
import { freshApp as freshFrom, siteAt } from "@c975l/app-core/testing/site";

export const serve = siteAt("https://example.com");
export const freshApp = () => freshFrom(new URL("../src/", import.meta.url));
```

- `serve(handler)` answers every call with the `status`, `json` or `text` the handler returns, and gives back the list of the calls made
- `resetPhone()` empties the phone's storage and cuts the network, `connectPhone(token, identifier)` puts an account in it, a member's by default, `offline` is the handler of a network down
- `freshApp()` loads the modules of one start, `settle()` and `waitFor(done)` let the background work finish

## AI agent skills

The package ships a skill of its own, `skills/c975l-app-core/SKILL.md`, written for the coding agent of the app installing this package rather than for someone modifying it. Point your agent at it:

```text
node_modules/@c975l/app-core/skills/
```

It holds what an agent gets wrong when left to its own habits — that a module is imported by its path, that the site is called through the session and never by a `fetch` of the app, that the token stays in the keystore, that Google's window never enters an app made for children, and that a look is a parameter rather than a copied component.

Nothing is copied into your project: the file follows the package at each `npm update`. A user of Claude Code wanting it to load by itself symlinks it into their own skills directory:

```bash
ln -s ../../node_modules/@c975l/app-core/skills/c975l-app-core .claude/skills/c975l-app-core
```

`tests/skills.test.ts` keeps the file and this README honest: every module, export, function and path they quote is checked against the sources.

## Development

```bash
npm install
npm run qa
```

`qa` runs, in order, as GitHub does on each push:

| Script | Checks |
| --- | --- |
| `audit-deps` | Known vulnerabilities of the dependencies |
| `format` | Prettier; `format-fix` rewrites the files |
| `lint` | ESLint: Yoda conditions, complexity, length of the functions |
| `lint-types` | ESLint with the types: unsafe values, forgotten promises, conditions that never change |
| `types` | TypeScript, in strict mode |
| `coverage` | The tests, with their coverage thresholds |
| `build` | The compiled package, in `dist/` |
| `pack-check` | publint: the published archive and its exports |

The package ships compiled JavaScript with its types, as Node does not run TypeScript from `node_modules`. To try a version in an app before it is published, run `npm pack`, then `npm install --no-save` with the archive in the app.

## License

[MIT](LICENSE)
