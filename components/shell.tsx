"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  House,
  Search,
  Heart,
  Globe,
  Menu,
  X,
  ArrowRight,
  Instagram,
  Facebook,
  Linkedin,
  Youtube,
} from "lucide-react";
import { useApp } from "./provider";
export function Logo({ inHeader = false }: { inHeader?: boolean }) {
  const { t } = useApp();
  return (
    <Link href="/" className={inHeader ? "logo header-brand glass-panel" : "logo"}>
      <House size={35} strokeWidth={1.7} />
      <span>
        <strong>Sheneba.ge</strong>
        {!inHeader && <small>{t("brandTagline")}</small>}
      </span>
    </Link>
  );
}
export function Header() {
  const { t, locale, setLocale, favorites, openModal } = useApp();
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchForm = useRef<HTMLFormElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const searchToggle = useRef<HTMLButtonElement>(null);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function updateHeader() {
      setScrolled(window.scrollY > 24);
    }

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    searchInput.current?.focus();

    function closeOnOutsidePress(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !searchForm.current?.contains(event.target) &&
        !searchToggle.current?.contains(event.target)
      ) {
        setSearchOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [searchOpen]);

  const nav = [
    ["home", "/"],
    ["professionals", "/search"],
    ["projects", "/#projects"],
    ["services", "/#services"],
  ];
  return (
    <header className="header container" data-scrolled={scrolled}>
      <Logo inHeader />
      <div className="header-inner glass-panel">
        <form
          id="header-search"
          role="search"
          ref={searchForm}
          className="header-search"
          data-expanded={searchOpen}
          action="/search"
          onKeyDown={(e) => {
            if (
              e.key === "Escape" &&
              searchOpen &&
              searchToggle.current?.getClientRects().length
            ) {
              e.preventDefault();
              setSearchOpen(false);
              searchToggle.current.focus();
            }
          }}
          onSubmit={(e) => {
            e.preventDefault();
            const query = q.trim();
            setSearchOpen(false);
            setMenu(false);
            router.push(
              query ? `/search?q=${encodeURIComponent(query)}` : "/search",
            );
          }}
        >
          <Search size={16} aria-hidden="true" />
          <input
            ref={searchInput}
            type="search"
            name="q"
            aria-label={t("search")}
            placeholder={t("searchPlaceholder")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button type="submit" aria-label={t("search")}>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </form>
        <nav
          id="site-navigation"
          aria-label={t("menu")}
          className={menu ? "nav nav-open" : "nav"}
        >
          {nav.map(([label, url]) => (
            <Link
              key={label}
              href={url}
              onClick={() => setMenu(false)}
              className={
                url === path ||
                (url === "/search" && path.startsWith("/professional"))
                  ? "active"
                  : ""
              }
            >
              {t(label)}
            </Link>
          ))}
          <div className="nav-account">
            {(["login", "register"] as const).map((action) => (
              <button
                key={action}
                type="button"
                className={action === "login" ? "button outline" : "button"}
                onClick={() => {
                  setMenu(false);
                  openModal({ type: action });
                }}
              >
                {t(action)}
              </button>
            ))}
          </div>
        </nav>
        <div className="header-actions">
          <button
            ref={searchToggle}
            type="button"
            className="icon-button header-search-toggle"
            aria-label={t("search")}
            aria-controls="header-search"
            aria-expanded={searchOpen}
            onClick={() => {
              setMenu(false);
              setSearchOpen(!searchOpen);
            }}
          >
            {searchOpen ? <X size={18} /> : <Search size={18} />}
          </button>
          <Link
            className="icon-button favorite-nav"
            href="/search?favorites=1"
            aria-label={t("favorites")}
            onClick={() => setMenu(false)}
          >
            <Heart size={18} />
            {favorites.length > 0 && <span>{favorites.length}</span>}
          </Link>
          <button
            type="button"
            className="icon-button"
            aria-label={t("language")}
            title={t("language")}
            onClick={() => setLocale(locale === "ka" ? "en" : "ka")}
          >
            <Globe size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button mobile-menu"
            aria-label={t("menu")}
            aria-controls="site-navigation"
            aria-expanded={menu}
            onClick={() => {
              setSearchOpen(false);
              setMenu(!menu);
            }}
          >
            {menu ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function Footer() {
  const { t, openModal } = useApp();
  const groups = [
    { title: "company", links: ["aboutUs", "terms", "privacy"] },
    { title: "professionals", links: ["professionals", "services", "pricing"] },
    { title: "help", links: ["faq", "contactUs", "postProject"] },
  ];
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div>
          <Logo />
          <div className="socials">
            {[Facebook, Instagram, Linkedin, Youtube].map((Icon, i) => (
              <button
                key={i}
                aria-label={["Facebook", "Instagram", "LinkedIn", "YouTube"][i]}
                onClick={() =>
                  openModal({
                    type: "info",
                    title: "Sheneba.ge",
                    text: t("socialNotice"),
                  })
                }
              >
                <Icon size={17} />
              </button>
            ))}
          </div>
        </div>
        {groups.map((g) => (
          <div key={g.title}>
            <h3>{t(g.title)}</h3>
            {g.links.map((l) =>
              ["professionals", "services", "pricing"].includes(l) ? (
                <Link
                  key={l}
                  href={
                    l === "professionals"
                      ? "/search"
                      : l === "services"
                        ? "/#services"
                        : "/pricing"
                  }
                >
                  {t(l)}
                </Link>
              ) : (
                <button
                  key={l}
                  onClick={() =>
                    l === "postProject"
                      ? openModal({ type: "project" })
                      : openModal({
                          type: "info",
                          title: t(l),
                          text: t(
                            l === "faq"
                              ? "faqText"
                              : l === "contactUs"
                                ? "contactNotice"
                                : l === "aboutUs"
                                  ? "aboutText"
                                  : "policyText",
                          ),
                        })
                  }
                >
                  {t(l)}
                </button>
              ),
            )}
          </div>
        ))}
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} Sheneba.ge. {t("rights")}
        </span>
        <span>{t("demo")}</span>
      </div>
    </footer>
  );
}
