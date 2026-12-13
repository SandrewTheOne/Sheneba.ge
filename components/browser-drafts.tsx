"use client";

import { useEffect, useRef, useState } from "react";
import { isWorkId } from "@/lib/members/types";
import { useApp } from "./provider";
import { WORK_CHANGED } from "./work-form";

const storageKey = "sheneba-projects";
type BrowserDraft = { id: string; title: string; description: string } & Record<
  string,
  string
>;

function isBrowserDraft(value: unknown): value is BrowserDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;
  return (
    typeof draft.id === "string" &&
    isWorkId(draft.id) &&
    typeof draft.title === "string" &&
    typeof draft.description === "string"
  );
}

function readDrafts(): unknown[] {
  const entries: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
  return Array.isArray(entries) ? entries : [];
}

export function BrowserDrafts() {
  const { t } = useApp();
  const [drafts, setDrafts] = useState<BrowserDraft[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const saving = useRef(false);

  useEffect(() => {
    try {
      setDrafts(readDrafts().filter(isBrowserDraft));
    } catch {}
  }, []);

  async function importDraft(draft: BrowserDraft) {
    if (saving.current) return;
    saving.current = true;
    setPending(draft.id);
    setError(null);
    const body = new FormData();
    for (const key of [
      "id",
      "title",
      "description",
      "category",
      "type",
      "location",
      "budget",
    ]) {
      if (typeof draft[key] === "string") body.set(key, draft[key]);
    }
    body.set("kind", "project");
    body.set("visibility", "private");
    try {
      const response = await fetch("/api/work", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "workspaceSaveFailed");
        return;
      }
      try {
        const remaining = readDrafts().filter(
          (entry) => !isBrowserDraft(entry) || entry.id !== draft.id,
        );
        localStorage.setItem(storageKey, JSON.stringify(remaining));
      } catch {}
      setDrafts((current) => current.filter((entry) => entry.id !== draft.id));
      window.dispatchEvent(new Event(WORK_CHANGED));
    } catch {
      setError("workspaceSaveFailed");
    } finally {
      saving.current = false;
      setPending(null);
    }
  }

  if (!drafts.length) return null;
  return (
    <details className="collaboration-form">
      <summary>{t("browserDrafts")}</summary>
      <ul className="collaboration-list">
        {drafts.map((draft) => (
          <li key={draft.id} className="workspace-actions">
            <span>{draft.title}</span>
            <button
              className="button outline"
              disabled={!!pending}
              onClick={() => importDraft(draft)}
            >
              {t(pending === draft.id ? "authWorking" : "importDraft")}
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p className="auth-error" role="alert">
          {t(error)}
        </p>
      )}
    </details>
  );
}
