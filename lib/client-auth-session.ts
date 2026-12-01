import { authStore } from "@/store/auth-store";

const COOKIE_NAME = "medilink-role";
/** Clés de stockage réservées au flux OAuth Google. Nettoyées à chaque déconnexion. */
const GOOGLE_STORAGE_KEYS = ["medilink:supabase-google-oauth", "medilink:supabase-google-session"];

export function setBrowserRoleCookie(role: "patient" | "doctor" | "admin", rememberMe: boolean) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const persistence = rememberMe ? "; Max-Age=604800" : "";
  document.cookie = `${COOKIE_NAME}=${role}; Path=/; SameSite=Lax${persistence}${secure}`;
}

export function clearBrowserSession() {
  if (typeof window === "undefined") return;
  authStore.getState().clearSession();

  // Nettoie aussi les clés liées à l'OAuth Google pour éviter tout résidu
  // qui perturberait une prochaine connexion email/password.
  for (const key of GOOGLE_STORAGE_KEYS) {
    try {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    } catch {
      // Ignorer si le stockage est indisponible.
    }
  }

  document.cookie = `${COOKIE_NAME}=; Path=/; SameSite=Lax; Max-Age=0`;
}
