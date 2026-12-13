"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { CheckCircle2, ImagePlus } from "lucide-react";
import { categories, locations, projectTypes } from "@/data/categories";
import { MAX_IMAGE_SIZE, type WorkKind } from "@/lib/members/types";
import { useApp } from "./provider";

export const WORK_CHANGED = "sheneba-work-changed";

export function WorkForm({ kind }: { kind: WorkKind }) {
  const { account, authAvailable, locale, t, openModal, closeModal } = useApp();
  const router = useRouter();
  const [result, setResult] = useState<{
    id: string;
    published: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const requestId = useRef<string | null>(null);
  const submitting = useRef(false);
  const project = kind === "project";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const data = new FormData(event.currentTarget);
    const image = data.get("image");
    if (image instanceof File && image.size > MAX_IMAGE_SIZE) {
      setError("invalidWorkImage");
      return;
    }

    requestId.current ??= crypto.randomUUID();
    data.set("id", requestId.current);
    data.set("kind", kind);
    submitting.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/work", { method: "POST", body: data });
      const saved = await response.json();
      if (!response.ok) setError(saved.error ?? "workspaceSaveFailed");
      else {
        setResult(saved);
        window.dispatchEvent(new Event(WORK_CHANGED));
        if (saved.published) router.refresh();
      }
    } catch {
      setError("workspaceSaveFailed");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  if (!account) {
    return (
      <div className="workspace-empty">
        <p>
          {t(authAvailable === false ? "authUnavailable" : "workspaceSignIn")}
        </p>
        <div className="workspace-actions">
          <button
            className="button"
            onClick={() => openModal({ type: "login", resume: kind })}
          >
            {t("login")}
          </button>
          <button
            className="button outline"
            onClick={() => openModal({ type: "register", resume: kind })}
          >
            {t("register")}
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="auth-confirmation" role="status">
        <CheckCircle2 size={34} aria-hidden="true" />
        <h3>{t(result.published ? "workPublished" : "draftSaved")}</h3>
        <div className="workspace-actions">
          <Link className="button" href="/account" onClick={closeModal}>
            {t("account")}
          </Link>
          {result.published && (
            <Link
              className="button outline"
              href={`/projects/${result.id}`}
              onClick={closeModal}
            >
              {t("viewPublishedWork")}
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      className="modal-form work-form"
      onSubmit={submit}
      aria-busy={pending}
    >
      <label>
        {t(project ? "projectName" : "postTitle")}
        <input name="title" maxLength={120} required />
      </label>
      {project && (
        <>
          <div className="form-row">
            <label>
              {t("need")}
              <select name="category">
                {categories.map(({ id, profession }) => (
                  <option value={id} key={id}>
                    {profession[locale]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("projectType")}
              <select name="type">
                {projectTypes.map(({ id, name }) => (
                  <option value={id} key={id}>
                    {name[locale]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              {t("location")}
              <select name="location">
                {locations.map(({ id, name }) => (
                  <option value={id} key={id}>
                    {name[locale]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("budget")}
              <input
                name="budget"
                type="number"
                min={0}
                max={9999999999.99}
                step="0.01"
              />
            </label>
          </div>
        </>
      )}
      <label>
        {t("description")}
        <textarea name="description" rows={4} maxLength={4000} required />
      </label>
      <label className="work-image-input">
        <span>
          <ImagePlus size={16} aria-hidden="true" /> {t("coverImage")}
        </span>
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        />
        <small>{t("workImageHint")}</small>
      </label>
      <label>
        {t("visibility")}
        <select name="visibility" defaultValue="private">
          <option value="private">{t("privateDraft")}</option>
          <option value="public">
            {t(project ? "publishToProjects" : "publicPost")}
          </option>
        </select>
      </label>
      {error && (
        <p className="auth-error" role="alert">
          {t(error)}
        </p>
      )}
      <button className="button" disabled={pending}>
        {t(pending ? "authWorking" : project ? "sendProject" : "savePost")}
      </button>
    </form>
  );
}
