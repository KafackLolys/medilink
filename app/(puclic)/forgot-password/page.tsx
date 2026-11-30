"use client";

import { AuthShell } from "@/components/custum/auth-shell";
import { Button } from "@/components/custum/button";
import { TextField } from "@/components/custum/field";
import { requestPasswordReset } from "@/services/google-auth";
import { ArrowLeft, Mail } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Entrez une adresse e-mail valide.");
      return;
    }
    setBusy(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Envoi impossible. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell compact>
      <Link href="/login" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-primary">
        <ArrowLeft className="size-4" aria-hidden /> Retour à la connexion
      </Link>
      <h1 className="text-3xl font-extrabold tracking-tight text-night">Mot de passe oublié ?</h1>
      <p className="mt-2 text-base text-muted">Saisissez l’adresse e-mail associée à votre compte. Nous vous enverrons un lien sécurisé.</p>

      {sent ? (
        <div role="status" className="mt-7 rounded-2xl border border-success/20 bg-success/5 p-5 text-sm leading-6 text-ink">
          Si un compte MediLink est associé à cette adresse, un e-mail de réinitialisation vient d’être envoyé. Ouvrez le lien depuis votre navigateur pour choisir un nouveau mot de passe.
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-7 space-y-5">
          {error && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
          <TextField label="Adresse e-mail" type="email" autoComplete="email" icon={<Mail />} placeholder="vous@exemple.com" value={email} onChange={(event) => setEmail(event.target.value)} error={error?.includes("valide") ? error : undefined} />
          <Button type="submit" loading={busy}>Envoyer le lien</Button>
        </form>
      )}
      <p className="mt-7 text-center text-sm text-muted">Vous vous souvenez de votre mot de passe ? <Link href="/login" className="font-semibold text-primary hover:underline">Se connecter</Link></p>
    </AuthShell>
  );
}
