import { NextResponse, type NextRequest } from "next/server";

/**
 * Fast zero-latency middleware auth gate.
 * Checks for the presence of a Supabase auth cookie locally (avoiding supabase.auth.getSession()
 * console warning spam and avoiding redundant remote Auth calls in middleware).
 * Full cryptographic verification via supabase.auth.getUser() is enforced in every
 * Server Component, Server Action, and API route via getVerifiedUser().
 */
function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some(
    (cookie) =>
      cookie.name.startsWith("sb-") &&
      cookie.name.includes("-auth-token") &&
      cookie.value.length > 0
  );
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const hasAuthCookie = hasSupabaseAuthCookie(request);

  // Protect dashboard routes immediately if not signed in
  if (pathname.startsWith("/dashboard") && !hasAuthCookie) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/auth/login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Protect media API routes immediately if not signed in
  if (pathname.startsWith("/api/media") && !hasAuthCookie) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.next({ request });
}
