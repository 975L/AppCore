import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

import type { AccountOf } from "./account.ts";
import type { Account } from "./session.ts";
import { createStore } from "./store.ts";

// A way to sign in the site offers through someone else's account, and where its own window opens in the app
export type Provider = { key: string; name: string; clientId: string | null; iosClientId: string | null; android: boolean };

// What the site offers to its app (ConfigBundle, AppLoginOffer): "children" is null, or missing, where no child signs in with a pseudo
export type Offer = {
  passkeys: boolean;
  providers: Provider[];
  register: string;
  forgotten: string;
  children?: { forgotten: string; register: string } | null;
};

// How a sign-in ended, a refusal carrying the site's own words
export type Outcome = { status: "connected" | "cancelled" | "failed" | "unknown" } | { status: "refused"; message: string };

// What is said over the app once signed in: a password the site replaced on the way, and the right to add this phone's fingerprint
export type Welcome = { notice: string | null; grant: string | null };

// A provider's own window: whether it opens on this phone, and what it hands the site to check, null when closed. Each is a module of its own (apple-window, google-window), so an app only builds in those it imports
export type ProviderWindow = {
  opens: (provider: Provider) => boolean;
  ask: (provider: Provider, nonce: string) => Promise<string | null>;
};

// Kept once the question of the fingerprint was answered: it is asked once on a phone
const askedKey = "passkey-asked";
const rememberAsked = (): Promise<void> => AsyncStorage.setItem(askedKey, "1").catch(() => {});

// Whether this phone can hold a key for the site, the module missing in Expo Go
export async function hasPasskeys(): Promise<boolean> {
  try {
    return (await import("react-native-passkeys")).isSupported();
  } catch {
    return false;
  }
}

// The name the site gives this phone among the account's devices
const phoneName = (): string => ("ios" !== Platform.OS ? "Android" : Platform.isPad ? "iPad" : "iPhone");

// Each module says in its own words that its window was closed: Apple's and Google's by a code, the passkeys' in their message
function isCancel(error: unknown): boolean {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };

  return /cancel/i.test(`${code ?? ""} ${message ?? ""}`);
}

// Android's word for a phone holding no key of the site
const isWithoutKey = (error: unknown): boolean => /NoCredentials/.test(String((error as { message?: unknown })?.message));

// What every way in goes through: the site's answer opening the account, and the welcome that follows
function createEntry<S extends Account>({ accept, call, connect, phoneLabel, read }: AccountOf<S>) {
  const welcome = createStore<Welcome | null>(null);
  let underWay = 0;

  // The site's page in the browser, its outcome said as the app's own screens say theirs
  const inBrowser = async (provider?: string): Promise<Outcome> => ({ status: await connect(provider) });

  // One sign-in, whatever goes wrong in it ending as an outcome: a window closed is nobody's failure
  async function attempt(run: () => Promise<Outcome>): Promise<Outcome> {
    underWay += 1;
    try {
      return await run();
    } catch (error) {
      return { status: isCancel(error) ? "cancelled" : "failed" };
    } finally {
      underWay -= 1;
    }
  }

  // The welcome shown when there is something to say: the fingerprint only where the phone has one and was never asked
  async function greet(notice: string | null, passkey: string | null): Promise<void> {
    const asked = await AsyncStorage.getItem(askedKey).catch(() => null);
    const grant = null !== passkey && null === asked && (await hasPasskeys()) ? passkey : null;
    if (null !== notice || null !== grant) {
      welcome.set({ notice, grant });
    }
  }

  // The sign-in sent to the site, its answer opening the account on this phone, or sending to the browser for what only a page can ask
  async function enter(path: string, body: object, provider?: string): Promise<Outcome> {
    const response = await call(`/login/${path}`, "POST", { ...body, label: phoneLabel });
    if (409 === response.status) {
      return inBrowser(provider);
    }
    if (422 === response.status) {
      return { status: "refused", message: (await response.json()).message };
    }
    if (!response.ok) {
      return { status: "failed" };
    }
    const answer = await response.json();
    await accept(read(answer));
    await greet(answer.notice ?? null, answer.passkey ?? null);

    return { status: "connected" };
  }

  return { attempt, call, enter, inBrowser, isSigningIn: (): boolean => 0 < underWay, welcome };
}

type Entry = ReturnType<typeof createEntry>;

// The key a phone holds for the site, behind its own lock: signing in with it, and adding it to an account
const createPasskeys = ({ attempt, call, enter }: Entry) => ({
  // A window closed and a phone never added look the same: the form says how to add it, and the next sign-in offers it again
  signInWithPasskey: (): Promise<Outcome> =>
    attempt(async () => {
      const { get } = await import("react-native-passkeys");
      const asked = await call("/login/passkey/options", "POST", {});
      if (!asked.ok) {
        return { status: "failed" };
      }
      const credential = await get(await asked.json()).catch((error: unknown) => {
        if (isCancel(error) || isWithoutKey(error)) {
          return null;
        }
        throw error;
      });
      if (null === credential) {
        await AsyncStorage.removeItem(askedKey).catch(() => {});

        return { status: "unknown" };
      }

      return enter("passkey", { credential });
    }),

  // This phone added to the account just signed in. The question is over whatever comes of it, a member adding a device from the site too; a phone whose owner closed its window is not asked again either
  async addPasskey(grant: string): Promise<Outcome> {
    const outcome = await attempt(async () => {
      const { create } = await import("react-native-passkeys");
      const asked = await call("/passkey/options", "POST", { grant });
      if (!asked.ok) {
        return { status: "failed" };
      }
      const credential = await create(await asked.json());
      if (null === credential) {
        return { status: "cancelled" };
      }
      const added = await call("/passkey", "POST", { grant, credential, device: phoneName() });

      return { status: added.ok ? "connected" : "failed" };
    });
    await rememberAsked();

    return outcome;
  },
});

// The ways into an account from the app's own screens, the browser standing in for what they cannot do. Created once, by the app's own sign-in module, with the windows of the providers it builds in, by their key
export function createSignIn<S extends Account = Account>(account: AccountOf<S>, windows: Record<string, ProviderWindow> = {}) {
  const entry = createEntry(account);
  const { attempt, call, enter, inBrowser, isSigningIn, welcome } = entry;

  // Whether the provider's own window opens on this phone, the browser standing in otherwise
  const isNative = (provider: Provider): boolean => windows[provider.key]?.opens(provider) ?? false;

  return {
    ...createPasskeys(entry),
    hasPasskeys,
    isNative,

    // Whether a window of the site, of a provider or of the phone's lock is open over the app, which the app then leaves for a moment
    isSigningIn,

    // What follows a sign-in, for the app to show it over any screen
    useWelcome: welcome.use,
    currentWelcome: welcome.get,

    // The ways in, null when the site cannot be reached or does not know its app's own screens yet: the browser is then the only one
    async fetchOffer(): Promise<Offer | null> {
      try {
        const response = await call("/login", "GET");

        return response.ok ? await response.json() : null;
      } catch {
        return null;
      }
    },

    // An account's address and password
    signInWithPassword: (email: string, password: string): Promise<Outcome> =>
      attempt(() => enter("password", { email: email.trim(), password })),

    // A child's pseudo and password
    signInAsChild: (pseudo: string, password: string): Promise<Outcome> =>
      attempt(() => enter("child", { pseudo: pseudo.trim(), password })),

    // The site's own page, in the browser
    signInOnSite: (): Promise<Outcome> => attempt(() => inBrowser()),

    // A provider: its window in the app, whose answer the site checks, or the site's page for it in the browser
    signInWith: (provider: Provider): Promise<Outcome> =>
      attempt(async () => {
        if (!isNative(provider)) {
          return inBrowser(provider.key);
        }
        const asked = await call("/login/nonce", "POST", {});
        if (!asked.ok) {
          return { status: "failed" };
        }
        const token = await windows[provider.key].ask(provider, (await asked.json()).nonce);

        return null === token ? { status: "cancelled" } : enter(`provider/${provider.key}`, { token }, provider.key);
      }),

    // The welcome read or turned down, this phone not asked for its fingerprint again when it just was
    async closeWelcome(): Promise<void> {
      const asked = null !== (welcome.get()?.grant ?? null);
      welcome.set(null);
      if (asked) {
        await rememberAsked();
      }
    },
  };
}

export type SignInOf<S extends Account = Account> = ReturnType<typeof createSignIn<S>>;
