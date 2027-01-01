# Changelog

## v1.7.3

English for a phone whose language the app does not speak

- `language`: a phone speaking none of the app's languages given English, when the app has it, no longer the app's first language (01/01/2027)
- CI action bumped: codeql-action v4.39.7 (01/01/2027)

## v1.7.2

Norwegian phones given the app's Norwegian

- `language`: a phone in Bokmål (`nb`) or Nynorsk (`nn`) given the app's `no` (31/12/2026)

## v1.7.1

Parental gate before the site's pages on the children's sign-in

- `sign-in-form`: `Gate` prop, a parental gate before the site's pages linked on the children's side (30/12/2026)
- License header on every source file (30/12/2026)
- Comments: shortened, one line each, in English (30/12/2026)
- Development dependencies: patched versions forced on those `npm audit` reported (30/12/2026)

## v1.7.0

Videos of a site played in the app, in landscape in full screen

- `video`: `Video`, a file played with the phone's own controls, in landscape in full screen even on a phone kept upright (28/12/2026)
- `video`: `VideoCard`, a poster under a play mark, giving way to its video once touched (28/12/2026)
- `video`: `paused` prop, a video paused once its screen is covered by another one (28/12/2026)
- `orientation`: `holdTurning()`, the orientation freed until the last one holding it lets go (28/12/2026)
- `testing`: stub of `expo-video`, its players read by the tests (28/12/2026)

## v1.6.1

CI no longer failing on an outage of Codacy

- CI: upload of the coverage to Codacy no longer blocking (26/12/2026)

## v1.6.0

Pages of the site opened over the app, no longer outside it

- `page`: `openPage()`, a web page opened in the browser built in the system, any other address left to the phone (26/12/2026)
- `sign-in-form`: account creation and forgotten password opened over the app (26/12/2026)

## v1.5.1

Cards answering their buttons on an iPad

- `welcome-card` and `update-card`: drawn in the app on iOS instead of a native window, which got no touch when opened with a question of iOS (26/12/2026)
- `update-card`: the App Store opened as soon as the card is accepted (26/12/2026)
- `card`: `CardOver`, the layer shared by both cards (26/12/2026)

## v1.5.0

Restart of an update offered on the home of the app

- `update-card`: `home` prop, the restart asked for as soon as the download is over when the home is on screen, or once back on it (25/12/2026)
- `app-update`: `showHome()`, and a restart on screen no longer replaced by the store's card (25/12/2026)
- `update-card`: the App Store accepted opens even when a download ends while the card closes (25/12/2026)

## v1.4.1

Ways to support the package in the README

- README: star, issue and sponsor, as in the README of the bundles (25/12/2026)

## v1.4.0

Opening placard shared by the apps

- `placard`: logo, name, tagline and pitch of the app shown at its opening, in its own colours and fonts, left at a touch or once its time is over (25/12/2026)
- `testing`: stub of Reanimated, switches and phone settings played by a test (25/12/2026)

## v1.3.2

Publication on npm once the CI of main is green

- Publication waiting for the CI of `main` on the same commit instead of testing on its own (25/12/2026)

## v1.3.1

Agent skill shipped, typed lint and stricter answers of the site

- Skill for the coding agents of the apps, shipped in the package and checked by a test (25/12/2026)
- `account` and `sign-in`: an answer of the site without its token, nonce or message ends as a failure (25/12/2026)
- `sign-in`: an incomplete offer of the site leaves the browser alone (25/12/2026)
- `language`: an empty list of languages refused at once (25/12/2026)
- Lint with the types, Prettier and check of the published archive added to `npm run qa` and to the CI (25/12/2026)
- README in the shape of the bundles', with a quick start, a table of contents and its AI agents section (25/12/2026)

## v1.3.0

Sign-in form, language, confetti and bottom space shared by the apps

- `sign-in-form`: ways in the site offers, drawn in the colours, words and fonts of the app, a child and a member each behind their own button (25/12/2026)
- `language`: phone's language among those of the app, choice kept on the phone, words with their names filled in (25/12/2026)
- `confetti`: burst thrown once, left out on a phone asked for less motion (25/12/2026)
- `bottom-space`: room left under a scrolling screen, above the phone's navigation bar or the app's own (25/12/2026)
- `testing`: stubs of the languages, drawings, safe area, animations and links (25/12/2026)

## v1.2.1

Logo of its own, a phone

- Banner showing a phone instead of the brick of the bundles (25/12/2026)

## v1.2.0

Parental gate, site and phone played by the tests

- `gate-form` and `gate`: sum a parent solves before what a child may not open, in the colours, words and size of the app (25/12/2026)
- `testing/site`: site answering the calls of a test, phone emptied or connected, app loaded afresh (25/12/2026)

## v1.1.0

Session, account and sign-in shared by the apps

- `session`: account kept in the keystore, calls to the site made as that account, and an optional scope sent in a header (25/12/2026)
- `account`: connection through the site's page (PKCE), account forgotten once the site no longer knows it, deletion opened on the site (25/12/2026)
- `sign-in`: passkey, password, child's pseudo, provider's own window or site's page, as the site offers them (25/12/2026)
- `apple-window` and `google-window`: each its own module, an app for children never loading Google's (25/12/2026)
- `welcome-card`: notice of the site and fingerprint offered once after a sign-in (25/12/2026)
- `testing`: stubs of the keystore, links, browser, passkeys, Apple and Google modules (25/12/2026)
- Lowest versions of the native modules stated, React 19.3 and React Native 0.88 included (25/12/2026)
- `npm run qa`: dependencies, lint, types, tests with coverage and build, run by GitHub on each push (25/12/2026)
- Quality and coverage followed on Codacy (25/12/2026)

## v1.0.0

Base shared by the c975L mobile apps

- `app-update` and `update-card`: a newer version offered from the stores or downloaded in the background, the restart asked once per launch (25/12/2026)
- `update-card`: fonts of the app and parental gate before the App Store, both optional (25/12/2026)
- `card`: look and question of the cards shown over an app (25/12/2026)
- `age`: age range shared by Google Play (25/12/2026)
- `orientation`: upright on a phone, free on a large screen or while a turning screen is shown (25/12/2026)
- `store` and `random`: state shared by the screens, letters nobody can guess (25/12/2026)
- `testing`: stubs of the native modules, to run an app's logic with `node --test` (25/12/2026)
