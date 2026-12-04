"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AuthForm } from "./auth-form";
import { useApp } from "./provider";

export function AuthPage({
  state,
}: {
  state: "confirmed" | "invalid" | "reset";
}) {
  const { t, openModal } = useApp();
  return (
    <main className="container page-content">
      <section className="auth-page-panel" aria-labelledby="auth-page-title">
        {state === "confirmed" && <CheckCircle2 size={32} aria-hidden="true" />}
        <h1 id="auth-page-title">
          {t(
            state === "confirmed"
              ? "emailConfirmed"
              : state === "reset"
                ? "resetPassword"
                : "authLinkInvalid",
          )}
        </h1>
        {state === "reset" ? (
          <AuthForm mode="resetPassword" />
        ) : state === "confirmed" ? (
          <Link className="button" href="/">
            {t("backHome")}
          </Link>
        ) : (
          <div className="auth-text-actions">
            <button onClick={() => openModal({ type: "resendConfirmation" })}>
              {t("resendConfirmation")}
            </button>
            <button onClick={() => openModal({ type: "forgotPassword" })}>
              {t("forgotPassword")}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
