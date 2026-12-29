import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { getPublicEnv } from "@/lib/env";
import { authCookieOptions } from "./cookie-options";

/**
 * Supabase client for Server Components, Route Handlers and Server Actions.
 * It acts as the signed-in user (via their cookies), so Row Level Security
 * applies. Never use the service-role key here.
 */
export async function createClient() {
  // Establish request context before reading backend settings during prerendering.
  const cookieStore = await cookies();
  const env = getPublicEnv();

  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies can't be written.
          // Safe to ignore if session refresh happens elsewhere (see docs/ARCHITECTURE.md).
        }
      },
    },
  });
}
