"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { consumeGoogleCallback } from "@/services/google-auth";

/**
 * Page de callback dédiée pour l'authentification Google OAuth.
 * Après que Google a redirigé l'utilisateur, cette page consomme la session Supabase
 * et redirige vers le tableau de bord approprié ou vers l'écran de choix de rôle.
 */
export default function GoogleCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    void consumeGoogleCallback()
      .then((outcome) => {
        if (!active || !outcome) return;

        if (outcome.needsRole) {
          // Aucun compte MediLink associé : proposer le choix du rôle sur la page de login
          router.replace("/login?google_auth=1&needsRole=1");
          return;
        }

        if (outcome.redirect) {
          router.replace(outcome.redirect);
        }
      })
      .catch((cause) => {
        if (active) {
          router.replace(
            "/login?error=" +
              encodeURIComponent(
                cause instanceof Error ? cause.message : "Échec du callback Google."
              )
          );
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  return null;
}
