import "server-only";
import { cache } from "react";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

// Short-lived in-memory verified-user cache keyed by exact auth cookie fingerprint (30s TTL).
// Eliminates redundant remote Supabase Auth round-trips during rapid sidebar navigation while
// immediately invalidating if cookies change, expire, or user signs out.
const VERIFIED_USER_TTL_MS = 30_000;
const verifiedUserCache = new Map<string, { user: User; expiresAt: number }>();

/**
 * Memoized per-request Supabase Server Client so layout + page + helpers reuse one client.
 */
export const createClient = cache(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables."
    );
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Ignored when called from a Server Component where cookies are read-only.
        }
      },
    },
  });
});

async function getAuthCookieFingerprint(): Promise<string | null> {
  const cookieStore = await cookies();
  const authCookies = cookieStore
    .getAll()
    .filter((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (authCookies.length === 0) return null;
  return authCookies.map((c) => `${c.name}=${c.value}`).join(";");
}

/**
 * Memoized per-request verified user lookup via Supabase Auth getUser(),
 * accelerated with a 30s token-keyed cache for snappy sidebar transitions.
 */
export const getVerifiedUser = cache(async () => {
  const supabase = await createClient();
  const fingerprint = await getAuthCookieFingerprint();

  if (!fingerprint) {
    return { supabase, user: null };
  }

  const now = Date.now();
  const cached = verifiedUserCache.get(fingerprint);
  if (cached && cached.expiresAt > now) {
    return { supabase, user: cached.user };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    verifiedUserCache.delete(fingerprint);
    return { supabase, user: null };
  }

  const ownerId = process.env.OWNER_USER_ID?.trim();
  if (ownerId && user.id !== ownerId) {
    return { supabase, user: null };
  }

  // Bound cache size for single-user safety
  if (verifiedUserCache.size > 10) {
    verifiedUserCache.clear();
  }
  verifiedUserCache.set(fingerprint, { user, expiresAt: now + VERIFIED_USER_TTL_MS });

  return { supabase, user };
});

/**
 * Verifies the authenticated user via cached getVerifiedUser() and throws if unauthorized.
 */
export async function requireAuthenticatedUser() {
  const { supabase, user } = await getVerifiedUser();

  if (!user) {
    throw new Error("Unauthorized: Please sign in to continue.");
  }

  return { supabase, user };
}
