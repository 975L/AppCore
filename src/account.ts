import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { AppState, Platform } from "react-native";

import { random } from "./random.ts";
import type { Account, SessionOf } from "./session.ts";

// How a connection through the site's page ended
export type Connection = "connected" | "cancelled" | "failed";

export type AccountOptions<S extends Account> = {
  session: SessionOf<S>;
  // Where the site sends the member back once they agreed, a screen of the app: its scheme is one the site lists in "app-connect-schemes"
  redirect: string;
  // The app's name, which the site shows among the account's connected apps
  name: string;
  // The account as the app keeps it, from what the site says of it; its address alone without it
  read?: (answer: S & Record<string, unknown>) => S;
  // Opens the account on this phone: openSession and what the app does around it
  accept?: (account: S) => Promise<void>;
  // What the app does before the site forgets the phone's token, then once the phone forgot the account, disconnected or deleted
  beforeDisconnect?: () => Promise<unknown>;
  afterDisconnect?: () => Promise<unknown>;
};

// The digest of the secret, in the letters an address takes (PKCE, S256)
async function challengeOf(verifier: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  });

  return digest.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Resolves when the app comes back to the front
function comeBack(): Promise<void> {
  return new Promise((resolve) => {
    const watch = AppState.addEventListener("change", (state) => {
      if ("active" === state) {
        watch.remove();
        resolve();
      }
    });
  });
}

// Connects and disconnects the phone. Created once, by the app's own account module
export function createAccount<S extends Account = Account>(options: AccountOptions<S>) {
  const { session, redirect, name } = options;
  const { call, closeSession, currentSession, openSession, siteUrl } = session;
  const accept = options.accept ?? openSession;
  const read = options.read ?? (({ token, identifier }) => ({ token, identifier }) as S);

  // The name the site gives this phone among the account's connected apps
  const phoneLabel = `${name} (${Platform.OS})`;

  // The one-time code traded for the app's token, then whose account it opens; null when the site refuses or cannot be reached
  async function trade(code: string, verifier: string): Promise<S | null> {
    try {
      const traded = await call("/token", "POST", { code, verifier }, { asAccount: true });
      if (!traded.ok) {
        return null;
      }
      const { token } = (await traded.json()) as { token?: unknown };
      if ("string" !== typeof token) {
        return null;
      }
      const me = await call("/me", "GET", undefined, { token, asAccount: true });

      return me.ok ? read({ ...((await me.json()) as S & Record<string, unknown>), token }) : null;
    } catch {
      return null;
    }
  }

  // Connects the phone through the site's page, in the browser, a provider being named to go straight to it. The site hands back a one-time code, traded for the app's token with a secret only this app holds (PKCE, see ConfigBundle's AppTokenManager), so a code read on its way is of no use to anyone else
  async function connect(provider?: string): Promise<Connection> {
    const verifier = random(32);
    const state = random(16);
    const query = new URLSearchParams({ redirect, challenge: await challengeOf(verifier), state, label: phoneLabel });
    const page = `/app/connect?${query}`;
    const result = await WebBrowser.openAuthSessionAsync(
      siteUrl + (undefined === provider ? page : `/connect/${provider}?redirect=${encodeURIComponent(page)}`),
      redirect,
    ).catch(() => null);
    if (null === result) {
      return "failed";
    }
    if ("success" !== result.type) {
      return "cancelled";
    }

    // The answer is only trusted when it carries the state this very request made up
    const { code, state: answered } = Linking.parse(result.url).queryParams ?? {};
    if ("string" !== typeof code) {
      return "cancelled";
    }
    const next = answered === state ? await trade(code, verifier) : null;
    if (null === next) {
      return "failed";
    }
    try {
      await accept(next);
    } catch {
      return "failed";
    }

    return "connected";
  }

  // The account forgotten by the phone, and what the app does then
  async function forget(): Promise<void> {
    await closeSession();
    await options.afterDisconnect?.();
  }

  // Disconnects the phone: the site forgets its token, the phone forgets the account. Neither the app's own step failing nor a site that cannot be reached changes anything to that, the token then being of no use to this phone any more
  async function disconnect(): Promise<void> {
    if (null !== (await currentSession())) {
      await options.beforeDisconnect?.().catch(() => {});
      await call("/token", "DELETE", undefined, { asAccount: true }).catch(() => {});
    }
    await forget();
  }

  // Forgets the account once the site no longer knows its token, as after its deletion on the site; a site that cannot be reached changes nothing, nor does an answer about an account replaced since
  async function checkAccount(): Promise<void> {
    const asked = await currentSession();
    if (null === asked) {
      return;
    }
    const response = await call("/me", "GET", undefined, { asAccount: true }).catch(() => null);
    if (401 === response?.status && asked.token === session.account()?.token) {
      await forget();
    }
  }

  // Opens the account's deletion on the site, in the browser, as Apple and Google want it reachable from the app, then asks whether the account still exists: on Android, whose browser hands back as soon as it opens, once the app comes back to the front
  async function deleteAccount(): Promise<void> {
    const page = await WebBrowser.openBrowserAsync(`${siteUrl}/account/delete`).catch(() => null);
    if (null !== page && "android" === Platform.OS) {
      await comeBack();
    }
    await checkAccount();
  }

  return { accept, call, checkAccount, connect, deleteAccount, disconnect, phoneLabel, read };
}

export type AccountOf<S extends Account = Account> = ReturnType<typeof createAccount<S>>;
