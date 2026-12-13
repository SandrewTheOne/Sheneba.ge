"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  FolderOpen,
  LockKeyhole,
  Newspaper,
  Plus,
  UserRound,
} from "lucide-react";
import {
  addCollaboration,
  removeCollaboration,
  saveMemberProfile,
  setWorkVisibility,
  updateWorkText,
} from "@/app/account/actions";
import type {
  Collaboration,
  MemberProfile,
  WorkCard,
  WorkspaceData,
  WorkspaceResult,
  WorkspaceTab,
} from "@/lib/members/types";
import { AccountSignOut } from "./auth-form";
import { BrowserDrafts } from "./browser-drafts";
import { useApp } from "./provider";
import { WORK_CHANGED } from "./work-form";

const tabs = [
  { id: "projects", label: "myProjects", Icon: FolderOpen },
  { id: "posts", label: "myPosts", Icon: Newspaper },
  {
    id: "collaborations",
    label: "collaborationHistory",
    Icon: BriefcaseBusiness,
  },
] as const;

export function MemberDashboard() {
  const { t, account, authAvailable, openModal } = useApp();
  const [tab, setTab] = useState<WorkspaceTab>("projects");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{
    email: string;
    key: string;
    data?: WorkspaceData;
    error?: string;
  } | null>(null);
  const email = account?.email;
  const key = `${tab}/${page}`;
  const refresh = () => setRevision((value) => value + 1);

  useEffect(() => {
    if (!email) return;
    const controller = new AbortController();
    fetch(`/api/account?tab=${tab}&page=${page}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const result = await response.json();
        if (controller.signal.aborted) return;
        setLoaded(
          response.ok
            ? { email, key, data: result }
            : { email, key, error: result.error ?? "workspaceLoadFailed" },
        );
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setLoaded({ email, key, error: "workspaceLoadFailed" });
      });
    return () => controller.abort();
  }, [email, key, tab, page, revision]);

  useEffect(() => {
    const updated = () => {
      setPage(1);
      refresh();
    };
    window.addEventListener(WORK_CHANGED, updated);
    return () => window.removeEventListener(WORK_CHANGED, updated);
  }, []);

  if (!account && authAvailable !== null) {
    return (
      <main className="container page-content">
        <section className="auth-page-panel">
          <h1>{t("account")}</h1>
          <p>{t(authAvailable ? "workspaceSignIn" : "authUnavailable")}</p>
          <div className="workspace-actions">
            <button
              className="button"
              onClick={() => openModal({ type: "login" })}
            >
              {t("login")}
            </button>
            <button
              className="button outline"
              onClick={() => openModal({ type: "register" })}
            >
              {t("register")}
            </button>
          </div>
        </section>
      </main>
    );
  }

  const ownData = loaded?.email === email ? loaded : null;
  const visible = ownData?.key === key ? ownData : null;
  const profile = ownData?.data?.profile;
  const data = visible?.data;
  const displayName = profile?.display_name || account?.name || t("account");
  const activeTab = tabs.find((item) => item.id === tab)!;
  return (
    <main className="container page-content member-workspace">
      <header className="workspace-heading">
        <div className="member-initial">
          <UserRound size={27} aria-hidden="true" />
        </div>
        <div>
          <h1>{displayName}</h1>
          {profile?.headline && <p>{profile.headline}</p>}
        </div>
        {profile?.is_public && (
          <Link className="button outline" href={`/members/${profile.user_id}`}>
            {t("viewPublicProfile")} <ArrowUpRight size={15} />
          </Link>
        )}
      </header>

      <div className="workspace-layout">
        <aside className="workspace-sidebar">
          <section className="workspace-panel">
            <h2>{t("profileSettings")}</h2>
            {account && <p className="workspace-email">{account.email}</p>}
            {profile && (
              <ProfileForm
                key={profile.user_id}
                profile={profile}
                onSaved={refresh}
              />
            )}
            {account && <AccountSignOut />}
          </section>
        </aside>

        <section
          className="workspace-panel workspace-content"
          aria-label={t("account")}
        >
          <nav className="workspace-tabs" aria-label={t("workspaceSections")}>
            {tabs.map(({ id, label, Icon }) => (
              <button
                type="button"
                key={id}
                aria-pressed={tab === id}
                onClick={() => {
                  setTab(id);
                  setPage(1);
                }}
              >
                <Icon size={16} aria-hidden="true" />
                {t(label)}
              </button>
            ))}
          </nav>
          <div className="workspace-section-heading">
            <h2>{t(activeTab.label)}</h2>
            {account && tab !== "collaborations" && (
              <button
                className="button"
                onClick={() =>
                  openModal({ type: tab === "projects" ? "project" : "post" })
                }
              >
                <Plus size={16} aria-hidden="true" />
                {t(tab === "projects" ? "postProject" : "newPost")}
              </button>
            )}
          </div>
          {data && tab === "projects" && <BrowserDrafts />}
          {visible?.error ? (
            <div className="workspace-empty" role="status">
              <p>{t(visible.error)}</p>
              <button className="button outline" onClick={refresh}>
                {t("tryAgain")}
              </button>
            </div>
          ) : !data ? (
            <p role="status" className="workspace-empty">
              {t("authWorking")}
            </p>
          ) : tab === "collaborations" ? (
            <>
              <p className="workspace-private">
                <LockKeyhole size={15} aria-hidden="true" />
                {t("collaborationPrivate")}
              </p>
              <CollaborationForm
                projectChoices={data.projectChoices}
                onSaved={() => {
                  setPage(1);
                  refresh();
                }}
              />
              {data.collaborations.length ? (
                <ul className="collaboration-list">
                  {data.collaborations.map((entry) => (
                    <CollaborationRow
                      key={entry.id}
                      entry={entry}
                      onSaved={refresh}
                    />
                  ))}
                </ul>
              ) : (
                <p className="workspace-empty">{t("noCollaborations")}</p>
              )}
            </>
          ) : data.entries.length ? (
            <div className="workspace-work-grid">
              {data.entries.map((entry) => (
                <OwnedWorkCard key={entry.id} entry={entry} onSaved={refresh} />
              ))}
            </div>
          ) : (
            <p className="workspace-empty">
              {t(tab === "projects" ? "noMemberProjects" : "noMemberPosts")}
            </p>
          )}
          {data && (page > 1 || data.hasMore) && (
            <div className="workspace-pagination">
              <button
                className="button outline"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                {t("previous")}
              </button>
              <span>
                {t("page")} {page}
              </span>
              <button
                className="button outline"
                disabled={!data.hasMore}
                onClick={() => setPage(page + 1)}
              >
                {t("next")}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function MutationForm({
  children,
  action,
  onSaved,
  className,
  reset = false,
}: {
  children: ReactNode;
  action: (data: FormData) => Promise<WorkspaceResult>;
  onSaved: () => void;
  className: string;
  reset?: boolean;
}) {
  const { t } = useApp();
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const saving = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    saving.current = true;
    setState("saving");
    setError(null);
    try {
      const result = await action(data);
      if ("error" in result) {
        setState("idle");
        setError(result.error);
      } else {
        setState("saved");
        if (reset) form.reset();
        onSaved();
      }
    } catch {
      setState("idle");
      setError("workspaceSaveFailed");
    } finally {
      saving.current = false;
    }
  }

  return (
    <form
      className={className}
      onSubmit={submit}
      aria-busy={state === "saving"}
    >
      <fieldset disabled={state === "saving"}>{children}</fieldset>
      {error && (
        <p className="auth-error" role="alert">
          {t(error)}
        </p>
      )}
      {state === "saved" && (
        <p className="workspace-saved" role="status">
          {t("workspaceSaved")}
        </p>
      )}
    </form>
  );
}

function ProfileForm({
  profile,
  onSaved,
}: {
  profile: MemberProfile;
  onSaved: () => void;
}) {
  const { t } = useApp();
  return (
    <MutationForm
      className="modal-form workspace-form"
      action={saveMemberProfile}
      onSaved={onSaved}
    >
      <label>
        {t("displayName")}
        <input
          name="displayName"
          required
          maxLength={80}
          defaultValue={profile.display_name}
        />
      </label>
      <label>
        {t("profileHeadline")}
        <input
          name="headline"
          maxLength={120}
          defaultValue={profile.headline}
        />
      </label>
      <label>
        {t("about")}
        <textarea
          name="bio"
          rows={4}
          maxLength={1600}
          defaultValue={profile.bio}
        />
      </label>
      <label className="workspace-check">
        <input
          name="publicProfile"
          type="checkbox"
          defaultChecked={profile.is_public}
        />
        {t("publicProfile")}
      </label>
      <button className="button">{t("saveMemberProfile")}</button>
    </MutationForm>
  );
}

function CollaborationForm({
  projectChoices,
  onSaved,
}: {
  projectChoices: WorkspaceData["projectChoices"];
  onSaved: () => void;
}) {
  const { t } = useApp();
  return (
    <details className="collaboration-form">
      <summary>{t("addCollaboration")}</summary>
      <MutationForm
        className="modal-form workspace-form"
        action={addCollaboration}
        onSaved={onSaved}
        reset
      >
        <div className="form-row">
          <label>
            {t("collaboratorName")}
            <input name="collaborator" maxLength={120} required />
          </label>
          <label>
            {t("collaborationRole")}
            <input name="role" maxLength={100} />
          </label>
        </div>
        <div className="form-row">
          <label>
            {t("relatedProject")}
            <select name="workId" defaultValue="">
              <option value="">{t("noRelatedProject")}</option>
              {projectChoices.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("collaborationDate")}
            <input type="date" name="workedOn" />
          </label>
        </div>
        <label>
          {t("collaborationNote")}
          <textarea name="note" rows={3} maxLength={500} />
        </label>
        <button className="button">{t("saveCollaboration")}</button>
      </MutationForm>
    </details>
  );
}

function CollaborationRow({
  entry,
  onSaved,
}: {
  entry: Collaboration;
  onSaved: () => void;
}) {
  const { t } = useApp();
  return (
    <li className="collaboration-row">
      <div className="member-initial">
        <UserRound size={18} aria-hidden="true" />
      </div>
      <div>
        <h3>{entry.collaborator_name}</h3>
        {entry.role && <p>{entry.role}</p>}
        {(entry.work || entry.worked_on) && (
          <p className="muted">
            {[entry.work?.title, entry.worked_on].filter(Boolean).join(" · ")}
          </p>
        )}
        {entry.note && <p>{entry.note}</p>}
      </div>
      <MutationForm
        className="workspace-row-action"
        action={() => removeCollaboration(entry.id)}
        onSaved={onSaved}
      >
        <button
          className="button outline"
          aria-label={`${t("removeCollaboration")} ${entry.collaborator_name}`}
        >
          {t("removeCollaboration")}
        </button>
      </MutationForm>
    </li>
  );
}

function OwnedWorkCard({
  entry,
  onSaved,
}: {
  entry: WorkCard;
  onSaved: () => void;
}) {
  const { t } = useApp();
  return (
    <article className="workspace-work-card">
      {entry.imageUrl && (
        <img src={entry.imageUrl} alt="" loading="lazy" decoding="async" />
      )}
      <div>
        <p className="work-status" data-public={entry.is_published}>
          {t(entry.is_published ? "publishedWork" : "privateDraft")}
        </p>
        <h3>{entry.title}</h3>
        <p className="workspace-description">{entry.description}</p>
        <div className="workspace-actions">
          {entry.is_published && (
            <Link className="button outline" href={`/projects/${entry.id}`}>
              {t("viewPublishedWork")} <ArrowUpRight size={14} />
            </Link>
          )}
          <MutationForm
            className="workspace-row-action"
            action={() => setWorkVisibility(entry.id, !entry.is_published)}
            onSaved={onSaved}
          >
            <button className="button outline">
              {t(entry.is_published ? "makeDraft" : "publishWork")}
            </button>
          </MutationForm>
        </div>
        <details className="work-edit">
          <summary>{t("editWork")}</summary>
          <MutationForm
            className="modal-form workspace-form"
            action={(data) => updateWorkText(entry.id, data)}
            onSaved={onSaved}
          >
            <label>
              {t(entry.kind === "project" ? "projectName" : "postTitle")}
              <input
                name="title"
                maxLength={120}
                required
                defaultValue={entry.title}
              />
            </label>
            <label>
              {t("description")}
              <textarea
                name="description"
                rows={4}
                maxLength={4000}
                required
                defaultValue={entry.description}
              />
            </label>
            <button className="button">{t("saveChanges")}</button>
          </MutationForm>
        </details>
      </div>
    </article>
  );
}
