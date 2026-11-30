"use client";

import { AuthShell } from "@/components/custum/auth-shell";
import { Button } from "@/components/custum/button";
import { PasswordField } from "@/components/custum/field";
import { formatPasswordRecoveryError, getSupabaseClient, updateRecoveryPassword } from "@/services/google-auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);

  useEffect(() => {
    const client = getSupabaseClient();
    const url = new URL(window.location.href);
    const hasRecoveryCallback = url.searchParams.has("code") || url.hash.includes("type=recovery") || url.hash.includes("access_token=");
    const callbackError = url.searchParams.get("error_code") ?? url.searchParams.get("error");
    const callbackMessage = url.searchParams.get("error_description");
    const { data: { subscription } } = client.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void client.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      if (callbackError || callbackMessage) {
        setError(formatPasswordRecoveryError({ code: callbackError, message: callbackMessage }));
      }
      if (hasRecoveryCallback && data.session) setReady(true);
      if (url.searchParams.has("code") && data.session) window.history.replaceState({}, "", url.pathname);
    }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Lien de récupération invalide."));
    return () => subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    if (password.length < 8) return setError("Le mot de passe doit contenir au moins 8 caractères.");
    if (password !== confirmation) return setError("Les mots de passe ne correspondent pas.");
    setBusy(true);
    try {
      await updateRecoveryPassword(password);
      setDone(true);
    } catch (cause) {
      setError(formatPasswordRecoveryError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell compact>
      <h1 className="text-3xl font-extrabold tracking-tight text-night">Nouveau mot de passe</h1>
      <p className="mt-2 text-base text-muted">Choisissez un nouveau mot de passe pour sécuriser votre compte MediLink.</p>
      {done ? (
        <div className="mt-7 space-y-4">
          <p role="status" className="rounded-2xl border border-success/20 bg-success/5 p-5 text-sm leading-6 text-ink">Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter avec ce nouveau mot de passe.</p>
          <Button type="button" onClick={() => router.replace("/login")}>Retour à la connexion</Button>
        </div>
      ) : ready ? (
        <form onSubmit={submit} className="mt-7 space-y-5">
          {error && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
          <PasswordField label="Nouveau mot de passe" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          <PasswordField label="Confirmer le mot de passe" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          <Button type="submit" loading={busy}>Enregistrer le nouveau mot de passe</Button>
        </form>
      ) : (
        <div className="mt-7 space-y-4">
          {error && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
          <p className="text-sm leading-6 text-muted">{error ? "Le lien est expiré ou invalide. Vous pouvez demander un nouvel e-mail." : "Vérification du lien de réinitialisation…"}</p>
          {error && <Button type="button" variant="outline" onClick={() => router.replace("/forgot-password")}>Demander un nouveau lien</Button>}
        </div>
      )}
    </AuthShell>
  );
}
