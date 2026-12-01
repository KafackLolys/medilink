"use client";
import { Suspense } from "react";
import { AuthShell, GoogleButton, OrDivider } from "@/components/custum/auth-shell";
import { Button } from "@/components/custum/button";
import { PasswordField, TextField } from "@/components/custum/field";
import { Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/hooks/use-auth";
import { authStore } from "@/store/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const { login, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

  useEffect(() => {
    void Promise.resolve().then(() => {
      setRememberMe(authStore.getState().rememberMe);
    });
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Entrez une adresse e-mail valide.";
    if (password.length < 8) next.password = "Le mot de passe contient au moins 8 caractères.";
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      const { user } = await login({ email: email.trim(), password }, rememberMe);
      router.replace(
        user.role === "admin"
          ? "/admin"
          : user.role === "doctor"
            ? "/medecin"
            : "/patient",
      );
    } catch (cause) {
      setErrors({ form: cause instanceof Error ? cause.message : "Connexion impossible. Réessayez." });
    }
  }

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight text-night">Bon retour parmi nous</h1>
      <p className="mt-2 text-base text-muted">Connectez-vous pour retrouver vos rendez-vous et vos demandes.</p>

      <div className="mt-8"><Suspense fallback={null}><GoogleButton label="Continuer avec Google" /></Suspense></div>
      <OrDivider>ou avec votre e-mail</OrDivider>

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {errors.form && (
          <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{errors.form}</p>
        )}
        <TextField label="Adresse e-mail" type="email" autoComplete="email" icon={<Mail />}
          placeholder="vous@exemple.com" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <PasswordField label="Mot de passe" autoComplete="current-password" icon={<Lock />}
          placeholder="Votre mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />

        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2.5 font-medium">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="size-5 rounded border-slate-300 accent-primary" /> Rester connecté
          </label>
          <Link href="/forgot-password" className="font-semibold text-primary hover:underline">Mot de passe oublié ?</Link>
        </div>

        <Button type="submit" loading={loading}>Se connecter</Button>
      </form>

      <p className="mt-8 text-center text-base text-muted">
        Pas encore de compte ?{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">Créer un compte</Link>
      </p>
    </AuthShell>
  );
}
