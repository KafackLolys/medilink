"use client";

import { createClient, type Session } from "@supabase/supabase-js";
import type { LoginResponse, RegisterableRole, AuthenticatedUser } from "@/services/auth-service";
import { publicApiRequest } from "@/services/http";
import { authStore } from "@/store/auth-store";
import { setBrowserRoleCookie } from "@/lib/client-auth-session";

const API = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const OAUTH_KEY = "medilink:supabase-google-oauth";
const ROLE_SESSION_KEY = "medilink:supabase-google-session";
/** Chemin unique de callback OAuth. Doit être déclaré dans Google Cloud Console et Supabase Dashboard. */
const GOOGLE_CALLBACK_PATH = "/auth/callback";
let client: ReturnType<typeof createClient> | null = null;

export function formatPasswordRecoveryError(error: unknown): string {
  const record = typeof error === "object" && error !== null
    ? error as { code?: unknown; message?: unknown; status?: unknown; statusCode?: unknown }
    : undefined;
  const code = typeof record?.code === "string" ? record.code.toLowerCase() : "";
  const message = typeof record?.message === "string" ? record.message.toLowerCase() : String(error).toLowerCase();
  const status = String(record?.statusCode ?? record?.status ?? "");

  if (code === "over_email_send_rate_limit" ||
      message.includes("email rate limit exceeded") ||
      (status === "429" && (message.includes("email") || message.includes("rate limit")))) {
    return "Trop de demandes ont été envoyées récemment. Attendez quelques minutes avant de réessayer.";
  }
  if (code === "weak_password" || message.includes("password should be")) {
    return "Ce mot de passe est trop facile à deviner. Choisissez-en un plus long et plus difficile à deviner.";
  }
  if (["otp_expired", "flow_state_expired", "invalid_token"].includes(code) ||
      message.includes("expired") || message.includes("invalid")) {
    return "Ce lien de réinitialisation n’est plus valide ou a expiré. Demandez un nouvel e-mail.";
  }
  if (status === "429") {
    return "Trop de tentatives ont été effectuées. Patientez un moment avant de réessayer.";
  }
  if (["500", "502", "503"].includes(status) ||
      message.includes("failed to fetch") || message.includes("network")) {
    return "Le service de récupération est momentanément indisponible. Vérifiez votre connexion puis réessayez.";
  }
  return "Une erreur est survenue. Réessayez dans quelques instants.";
}

export function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Configurez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  return client ??= createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (typeof window === "undefined") throw new Error("Cette action est disponible dans le navigateur.");
  const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw error;
}

export async function updateRecoveryPassword(password: string): Promise<void> {
  const { error } = await getSupabaseClient().auth.updateUser({ password });
  if (error) throw new Error(formatPasswordRecoveryError(error));
}

function redirectFor(role: string) {
  return role === "admin" ? "/admin" : role === "doctor" ? "/medecin" : "/patient";
}

function saveSession(session: Session, profile: AuthenticatedUser) {
  const response: LoginResponse = {
    user: profile,
    idToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresIn: Math.max(1, session.expires_in ?? 3600),
    tokenType: "Bearer",
  };
  authStore.getState().setSession(response, true);
  setBrowserRoleCookie(profile.role, true);
  return redirectFor(profile.role);
}

async function resolveGoogleSession(session: Session) {
  const status = await publicApiRequest<{registered:false}|{registered:true;user:AuthenticatedUser}>(`${API}/auth/v2/google/status`, {
    method: "POST", body: JSON.stringify({ idToken: session.access_token }),
  });
  if (!status.registered) {
    sessionStorage.setItem(ROLE_SESSION_KEY, JSON.stringify({ accessToken: session.access_token, refreshToken: session.refresh_token, expiresIn: session.expires_in }));
    return { needsRole: true as const };
  }
  return { redirect: saveSession(session, status.user) };
}

export async function startGoogleAuth(): Promise<{ redirect?: string; needsRole?: true }> {
  if (typeof window === "undefined") throw new Error("La connexion Google est indisponible.");
  sessionStorage.setItem(OAUTH_KEY, "1");
  const { error } = await getSupabaseClient().auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}${GOOGLE_CALLBACK_PATH}?google_auth=1`,
      scopes: "email profile",
    },
  });
  if (error) {
    sessionStorage.removeItem(OAUTH_KEY);
    throw new Error(error.message);
  }
  return {};
}

export async function consumeGoogleCallback(): Promise<{ redirect?: string; needsRole?: true } | null> {
  if (typeof window === "undefined" || !sessionStorage.getItem(OAUTH_KEY)) return null;
  const url = new URL(window.location.href);
  const authError = url.searchParams.get("error_description") ?? url.searchParams.get("error");
  if (authError) {
    sessionStorage.removeItem(OAUTH_KEY);
    window.history.replaceState({}, "", `${url.pathname}${url.hash}`);
    throw new Error(decodeURIComponent(authError.replaceAll("+", " ")));
  }
  if (!url.searchParams.has("google_auth") && !url.hash.includes("access_token=")) return null;
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw new Error(error.message);
  if (!data.session) return null;
  sessionStorage.removeItem(OAUTH_KEY);
  window.history.replaceState({}, "", url.pathname);
  return resolveGoogleSession(data.session);
}

export async function finishGoogleRegistration(role: RegisterableRole): Promise<string> {
  if (role !== "patient" && role !== "doctor") throw new Error("Profil invalide.");
  const session = await getSupabaseClient().auth.getSession().then(({ data, error }) => {
    if (error) throw new Error(error.message);
    return data.session;
  });
  if (!session) throw new Error("Session Google expirée. Recommencez la connexion.");
  const response = await publicApiRequest<{ user: AuthenticatedUser }>(`${API}/auth/v2/google/complete`, {
    method: "POST", body: JSON.stringify({ idToken: session.access_token, role }),
  });
  sessionStorage.removeItem(ROLE_SESSION_KEY);
  return saveSession(session, response.user);
}

export async function cancelGoogleRegistration(): Promise<void> {
  sessionStorage.removeItem(ROLE_SESSION_KEY);
  sessionStorage.removeItem(OAUTH_KEY);
  await getSupabaseClient().auth.signOut({ scope: "local" });
}

/** Clears the separately persisted Supabase OAuth session on app logout. */
export async function signOutGoogleSession(): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    sessionStorage.removeItem(ROLE_SESSION_KEY);
    sessionStorage.removeItem(OAUTH_KEY);
  } catch {
    // OAuth bookkeeping is best effort when browser storage is unavailable.
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return;

  const { error } = await getSupabaseClient().auth.signOut({ scope: "local" });
  if (error) throw error;

  // Réinitialise le client Supabase pour qu'aucun état résiduel de la session
  // Google ne subsiste pour une prochaine connexion email/password.
  client = null;
}
