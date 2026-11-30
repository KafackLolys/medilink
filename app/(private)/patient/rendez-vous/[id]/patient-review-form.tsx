"use client";

import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/services/http";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";

type Review = { id: string; rating: number; comment: string | null };

export function PatientReviewForm({
  appointmentId,
}: {
  appointmentId: string;
}) {
  const [review, setReview] = useState<Review | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const url = `${API}/appointments/v2/${encodeURIComponent(appointmentId)}/review`;

  useEffect(() => {
    let active = true;
    apiRequest<Review | null>(url)
      .then((result) => {
        if (!active) return;
        setReview(result);
        if (result) {
          setRating(result.rating);
          setComment(result.comment ?? "");
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : "Avis indisponible.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [url]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      const updated = await apiRequest<Review>(url, {
        method: review ? "PATCH" : "POST",
        body: JSON.stringify({ rating, comment: comment.trim() || null }),
      });
      setReview(updated);
      setRating(updated.rating);
      setComment(updated.comment ?? "");
      setEditing(false);
      setSavedMessage(
        review ? "Votre avis a été modifié." : "Votre avis a bien été publié.",
      );
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible d’enregistrer l’avis.",
      );
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    if (review) {
      setRating(review.rating);
      setComment(review.comment ?? "");
      setEditing(false);
    }
    setError(null);
    setSavedMessage(null);
  }

  return (
    <section
      id="avis"
      className="scroll-mt-24 rounded-3xl bg-white p-6 shadow-sm"
      aria-label="Mon avis après consultation"
    >
      <h2 className="text-lg font-extrabold text-night">
        {review ? "Votre avis" : "Évaluez votre médecin"}
      </h2>
      <p className="mt-1 text-sm text-muted">
        Votre retour aide les autres patients à choisir leur médecin. Ne
        partagez aucune information médicale personnelle dans le commentaire.
      </p>
      {loading ? (
        <p role="status" className="mt-3 text-muted">
          Chargement de votre avis…
        </p>
      ) : review && !editing ? (
        <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">Note : {review.rating}/5</p>
          <p className="mt-1 whitespace-pre-wrap">
            {review.comment || "Aucun commentaire."}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setSavedMessage(null);
            }}
            className="mt-4 rounded-xl border border-emerald-700/20 bg-white px-4 py-2 font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            Modifier mon avis
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <label className="block text-sm font-semibold text-ink">
            Votre note
            <select
              value={rating}
              onChange={(event) => setRating(Number(event.target.value))}
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3"
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value}/5{" "}
                  {value === 5
                    ? "- Excellent"
                    : value === 4
                      ? "- Très bien"
                      : value === 3
                        ? "- Bien"
                        : value === 2
                          ? "- Moyen"
                          : "- Décevant"}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-ink">
            Votre commentaire{" "}
            <span className="font-normal text-muted">(facultatif)</span>
            <textarea
              maxLength={2000}
              rows={4}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Décrivez votre expérience avec ce médecin…"
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 font-normal"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-primary px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {saving
                ? "Enregistrement…"
                : review
                  ? "Enregistrer les modifications"
                  : "Publier mon avis"}
            </button>
            {review && (
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-ink disabled:opacity-50"
              >
                Annuler
              </button>
            )}
          </div>
        </form>
      )}
      {savedMessage && (
        <p role="status" className="mt-3 text-sm text-emerald-700">
          {savedMessage}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-rose-700">
          {error}
        </p>
      )}
    </section>
  );
}
