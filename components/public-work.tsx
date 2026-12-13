"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  FolderOpen,
  Plus,
  UserRound,
} from "lucide-react";
import { categories, locations, projectTypes } from "@/data/categories";
import { projects } from "@/data/projects";
import type { MemberProfile, WorkCard } from "@/lib/members/types";
import { useApp } from "./provider";

type WorkList = {
  entries: WorkCard[];
  page: number;
  hasMore: boolean;
  unavailable: boolean;
};

export function WorkGallery({ entries, page, hasMore, unavailable }: WorkList) {
  const { t, locale, openModal } = useApp();
  return (
    <main className="container page-content public-work-page">
      <header className="workspace-section-heading">
        <h1 className="page-title">{t("projects")}</h1>
        <button
          className="button"
          onClick={() => openModal({ type: "project" })}
        >
          <Plus size={16} />
          {t("postProject")}
        </button>
      </header>
      <section
        className="public-work-section"
        aria-labelledby="member-projects-heading"
      >
        <h2 id="member-projects-heading">{t("memberProjects")}</h2>
        <PublicWorkList
          entries={entries}
          page={page}
          hasMore={hasMore}
          unavailable={unavailable}
          path="/projects"
        />
      </section>
      {page === 1 && (
        <section
          className="public-work-section"
          aria-labelledby="example-projects-heading"
        >
          <h2 id="example-projects-heading">{t("portfolioExamples")}</h2>
          <div className="portfolio-grid projects-page">
            {projects.map((project) => (
              <button
                key={project.id}
                className="portfolio-item"
                onClick={() =>
                  openModal({
                    type: "projectDetail",
                    title: project.name[locale],
                    image: project.image,
                    id: project.professionalId,
                  })
                }
              >
                <img
                  src={project.image}
                  alt={project.name[locale]}
                  loading="lazy"
                  decoding="async"
                />
                <strong>{project.name[locale]}</strong>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export function PublicMember({
  profile,
  ...work
}: WorkList & { profile: MemberProfile }) {
  const { t } = useApp();
  return (
    <main className="container page-content public-work-page">
      <section className="workspace-panel public-member-header">
        <div className="member-initial">
          <UserRound size={27} aria-hidden="true" />
        </div>
        <div>
          <h1>{profile.display_name}</h1>
          {profile.headline && <p>{profile.headline}</p>}
          {profile.bio && <p className="work-body">{profile.bio}</p>}
        </div>
      </section>
      <section
        className="public-work-section"
        aria-labelledby="published-work-heading"
      >
        <h2 id="published-work-heading">{t("publishedProjectsAndPosts")}</h2>
        <PublicWorkList {...work} path={`/members/${profile.user_id}`} />
      </section>
    </main>
  );
}

function PublicWorkList({
  entries,
  page,
  hasMore,
  path,
  unavailable,
}: WorkList & { path: string }) {
  const { t } = useApp();
  return (
    <>
      {entries.length ? (
        <div className="public-work-grid">
          {entries.map((entry) => (
            <Link
              className="workspace-work-card public-work-card"
              href={`/projects/${entry.id}`}
              key={entry.id}
            >
              {entry.imageUrl ? (
                <img
                  src={entry.imageUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="work-cover-placeholder">
                  <FolderOpen size={29} aria-hidden="true" />
                </div>
              )}
              <div>
                <p className="work-status" data-public="true">
                  {t(entry.kind === "project" ? "project" : "communityPost")}
                </p>
                <h3>
                  {entry.title} <ArrowUpRight size={15} aria-hidden="true" />
                </h3>
                <p className="workspace-description">{entry.description}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="workspace-empty">
          {t(unavailable ? "memberProjectsUnavailable" : "noPublishedWork")}
        </p>
      )}
      {(page > 1 || hasMore) && (
        <nav className="workspace-pagination" aria-label={t("page")}>
          {page > 1 && (
            <Link className="button outline" href={`${path}?page=${page - 1}`}>
              {t("previous")}
            </Link>
          )}
          <span>
            {t("page")} {page}
          </span>
          {hasMore && (
            <Link className="button outline" href={`${path}?page=${page + 1}`}>
              {t("next")}
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export function WorkDetail({
  entry,
  author,
}: {
  entry: WorkCard;
  author: MemberProfile | null;
}) {
  const { t, locale } = useApp();
  const category = categories.find((item) => item.id === entry.category)
    ?.profession[locale];
  const type = projectTypes.find((item) => item.id === entry.project_type)
    ?.name[locale];
  const location = locations.find((item) => item.id === entry.location)?.name[
    locale
  ];
  return (
    <main className="container page-content public-work-page">
      <Link className="work-back" href="/projects">
        <ArrowLeft size={16} aria-hidden="true" />
        {t("allProjects")}
      </Link>
      <article className="workspace-panel work-detail">
        <header>
          <p className="work-status" data-public="true">
            {t(entry.kind === "project" ? "project" : "communityPost")}
          </p>
          <h1>{entry.title}</h1>
          {author && (
            <Link className="work-author" href={`/members/${author.user_id}`}>
              {author.display_name}{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
          {(category || type || location || entry.budget !== null) && (
            <dl className="work-facts">
              {category && (
                <div>
                  <dt>{t("profession")}</dt>
                  <dd>{category}</dd>
                </div>
              )}
              {type && (
                <div>
                  <dt>{t("projectType")}</dt>
                  <dd>{type}</dd>
                </div>
              )}
              {location && (
                <div>
                  <dt>{t("location")}</dt>
                  <dd>{location}</dd>
                </div>
              )}
              {entry.budget !== null && (
                <div>
                  <dt>{t("budget")}</dt>
                  <dd>${entry.budget}</dd>
                </div>
              )}
            </dl>
          )}
        </header>
        {entry.imageUrl && (
          <img src={entry.imageUrl} alt={entry.title} decoding="async" />
        )}
        <p className="work-body">{entry.description}</p>
      </article>
    </main>
  );
}
