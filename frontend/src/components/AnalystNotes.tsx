"use client";

import { FormEvent, useState } from "react";
import { api } from "@/lib/api";
import { AnalystNote } from "@/types";

interface AnalystNotesProps {
  transactionId: string;
  notes: AnalystNote[];
  onSaved: () => void;
}

export function AnalystNotes({
  transactionId,
  notes,
  onSaved,
}: AnalystNotesProps) {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedContent = content.trim();
    if (!trimmedContent) {
      setError("Write a short note before saving.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await api.addAnalystNote(transactionId, trimmedContent);
      setContent("");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save note");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="glass-card p-4">
      <div className="mb-4">
        <h2 className="text-sm font-black uppercase tracking-[0.18em] text-cyan-200">
          Analyst Notes
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Capture human context that automated scoring cannot infer.
        </p>
      </div>

      <form className="space-y-3" onSubmit={handleSubmit}>
        <textarea
          className="min-h-24 w-full resize-none rounded-lg border border-white/10 bg-slate-950/80 p-3 text-sm text-slate-100 outline-none transition focus:border-cyan-300/70"
          placeholder="Add investigation context, customer response, or next step..."
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={1000}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">{content.length}/1000</span>
          <button
            className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-black text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={saving}
            type="submit"
          >
            {saving ? "Saving..." : "Save note"}
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="mt-4 space-y-3">
        {notes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-white/10 p-3 text-xs text-slate-500">
            No analyst notes yet.
          </div>
        ) : (
          notes.map((note) => (
            <article
              className="rounded-lg border border-white/10 bg-white/[0.03] p-3"
              key={note.note_id}
            >
              <p className="text-sm text-slate-200">{note.content}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                <span>{note.author}</span>
                <span>{new Date(note.created_at).toLocaleString()}</span>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
