if (typeof window !== "undefined") {
  throw new Error("quran-foundation-server must only be imported in server-side code.");
}

export type QuranFoundationEnv = "production" | "prelive";
export type ContentScopeMode = "granular" | "legacy";

export type GranularContentScope =
  | "content.quran.read"
  | "content.tafsirs.read"
  | "content.translations.read"
  | "content.audio.read"
  | "content.metadata.read";

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

const tokenCache = new Map<string, CachedToken>();

const ENDPOINTS: Record<QuranFoundationEnv, { authBaseUrl: string; apiBaseUrl: string }> = {
  production: {
    authBaseUrl: "https://oauth2.quran.foundation",
    apiBaseUrl: "https://apis.quran.foundation",
  },
  prelive: {
    authBaseUrl: "https://prelive-oauth2.quran.foundation",
    apiBaseUrl: "https://apis-prelive.quran.foundation",
  },
};

export function getQuranFoundationConfig() {
  const rawEnv = (process.env.QF_ENV ?? "production").trim().toLowerCase();
  const env: QuranFoundationEnv = rawEnv === "prelive" ? "prelive" : "production";
  const rawMode = (process.env.QF_CONTENT_SCOPE_MODE ?? "granular").trim().toLowerCase();
  const scopeMode: ContentScopeMode = rawMode === "legacy" ? "legacy" : "granular";
  const clientId = (process.env.QF_CLIENT_ID ?? "").trim();
  const clientSecret = (process.env.QF_CLIENT_SECRET ?? "").trim();
  const configured = Boolean(clientId && clientSecret);

  return {
    env,
    scopeMode,
    clientId,
    clientSecret,
    configured,
    ...ENDPOINTS[env],
  };
}

export function isQuranFoundationConfigured(): boolean {
  return getQuranFoundationConfig().configured;
}

function resolveScope(scope: GranularContentScope, mode: ContentScopeMode): string {
  return mode === "legacy" ? "content" : scope;
}

async function fetchAccessToken(scope: string, forceRefresh = false): Promise<string> {
  const cfg = getQuranFoundationConfig();
  if (!cfg.configured) {
    throw new Error("Quran Foundation OAuth2 credentials (QF_CLIENT_ID / QF_CLIENT_SECRET) are not configured.");
  }

  const cacheKey = `${cfg.env}:${cfg.clientId}:${scope}`;
  if (!forceRefresh) {
    const cached = tokenCache.get(cacheKey);
    if (cached && cached.expiresAtMs > Date.now() + 60_000) {
      return cached.accessToken;
    }
  } else {
    tokenCache.delete(cacheKey);
  }

  const basicAuth = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    scope,
  });

  const response = await fetch(`${cfg.authBaseUrl}/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Quran Foundation OAuth2 token request failed with HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!payload.access_token) {
    throw new Error("Quran Foundation OAuth2 token response missing access_token");
  }

  const expiresInSec = typeof payload.expires_in === "number" && payload.expires_in > 0 ? payload.expires_in : 3600;
  tokenCache.set(cacheKey, {
    accessToken: payload.access_token,
    expiresAtMs: Date.now() + expiresInSec * 1000,
  });

  return payload.access_token;
}

/**
 * Calls an official Quran Foundation Content API v4 path (e.g. "/tafsirs/14/by_ayah/2:30")
 * using backend-only OAuth2 Client Credentials (`x-auth-token` + `x-client-id`),
 * with in-memory token caching and a single automatic 401 refresh-and-retry.
 *
 * When QF_CLIENT_ID / QF_CLIENT_SECRET are not yet configured in the environment,
 * falls back gracefully to the public legacy endpoint so local dev and previews stay functional.
 */
export async function fetchQuranFoundationContent<T>(
  contentPath: string,
  requiredScope: GranularContentScope
): Promise<{ data: T; provider: "quran-foundation" | "quran-com-fallback" }> {
  const normalizedPath = contentPath.startsWith("/") ? contentPath : `/${contentPath}`;
  const cfg = getQuranFoundationConfig();

  if (!cfg.configured) {
    const fallbackUrl = `https://api.quran.com/api/v4${normalizedPath}`;
    const res = await fetch(fallbackUrl, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
    });
    if (!res.ok) {
      throw new Error(`Quran fallback API error HTTP ${res.status}`);
    }
    return {
      data: (await res.json()) as T,
      provider: "quran-com-fallback",
    };
  }

  const scope = resolveScope(requiredScope, cfg.scopeMode);
  const url = `${cfg.apiBaseUrl}/content/api/v4${normalizedPath}`;

  const doRequest = async (forceRefresh: boolean) => {
    const token = await fetchAccessToken(scope, forceRefresh);
    return fetch(url, {
      headers: {
        Accept: "application/json",
        "x-auth-token": token,
        "x-client-id": cfg.clientId,
      },
      next: { revalidate: 86400 },
    });
  };

  let res = await doRequest(false);
  if (res.status === 401) {
    // Per Quran Foundation Quickstart: clear cached token and retry once on 401
    res = await doRequest(true);
  }

  if (!res.ok) {
    throw new Error(`Quran Foundation Content API error HTTP ${res.status}`);
  }

  return {
    data: (await res.json()) as T,
    provider: "quran-foundation",
  };
}
