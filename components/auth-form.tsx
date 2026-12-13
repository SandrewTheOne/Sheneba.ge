"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, MailCheck } from "lucide-react";
import { signOut, submitAuth } from "@/app/auth/actions";
import {
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
  isValidAuthEmail,
  type AuthMode,
  type AuthResult,
} from "@/lib/auth";
import { useApp } from "./provider";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const { t, closeModal, openModal, setAccount, authAvailable } = useApp();
  const [result, setResult] = useState<AuthResult | null>(null);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const active = useRef(true);
  const passwordHint = useId();
  const errorId = useId();
  const newPassword = mode === "register" || mode === "resetPassword";
  const needsPassword = mode === "login" || newPassword;

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const data = new FormData(event.currentTarget);
    if (
      mode !== "resetPassword" &&
      !isValidAuthEmail(String(data.get("email") ?? "").trim())
    ) {
      setResult({ error: "invalidEmail" });
      return;
    }
    inFlight.current = true;
    setPending(true);
    setResult(null);
    try {
      const response = await submitAuth(mode, data);
      if ("account" in response) {
        setAccount(response.account);
        if (mode !== "resetPassword" && active.current) closeModal();
      }
      setResult(response);
    } catch {
      setResult({ error: "authFailed" });
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  if (result && "notice" in result) {
    return (
      <div className="auth-confirmation" role="status">
        <MailCheck size={32} aria-hidden="true" />
        <h3>{t("checkEmail")}</h3>
        <p>{t(result.notice)}</p>
        <button
          className="button outline"
          onClick={() => openModal({ type: "login" })}
        >
          {t("login")}
        </button>
      </div>
    );
  }

  if (result && "account" in result && mode === "resetPassword") {
    return (
      <div className="auth-confirmation" role="status">
        <CheckCircle2 size={32} aria-hidden="true" />
        <h3>{t("passwordUpdated")}</h3>
        <Link className="button" href="/">
          {t("backHome")}
        </Link>
      </div>
    );
  }

  const alternative = mode === "login" ? "register" : "login";
  const error = result && "error" in result ? result.error : null;
  return (
    <form
      className="modal-form auth-form"
      onSubmit={submit}
      aria-busy={pending}
    >
      {mode === "register" && (
        <label>
          {t("reviewer")}
          <input
            name="name"
            required
            maxLength={MAX_NAME_LENGTH}
            autoComplete="name"
          />
        </label>
      )}
      {mode !== "resetPassword" && (
        <label>
          {t("email")}
          <input
            name="email"
            type="email"
            required
            maxLength={MAX_EMAIL_LENGTH}
            autoComplete="email"
            placeholder="name@gmail.com"
            aria-invalid={error === "invalidEmail" || undefined}
            aria-describedby={error === "invalidEmail" ? errorId : undefined}
            onInvalid={() => setResult({ error: "invalidEmail" })}
            onChange={() => {
              if (error === "invalidEmail") setResult(null);
            }}
          />
        </label>
      )}
      {needsPassword && (
        <div className="auth-password-field">
          <label>
            {t("password")}
            <input
              name="password"
              type="password"
              required
              minLength={newPassword ? MIN_PASSWORD_LENGTH : undefined}
              maxLength={newPassword ? MAX_PASSWORD_BYTES : undefined}
              autoComplete={newPassword ? "new-password" : "current-password"}
              aria-describedby={newPassword ? passwordHint : undefined}
            />
          </label>
          {newPassword && <small id={passwordHint}>{t("passwordHint")}</small>}
        </div>
      )}
      {newPassword && (
        <label>
          {t("confirmPassword")}
          <input
            name="confirmPassword"
            type="password"
            required
            maxLength={MAX_PASSWORD_BYTES}
            autoComplete="new-password"
          />
        </label>
      )}
      {(error || authAvailable === false) && (
        <p id={errorId} className="auth-error" role="alert">
          {t(error ?? "authUnavailable")}
        </p>
      )}
      <button className="button" disabled={pending || authAvailable === false}>
        {t(
          pending
            ? "authWorking"
            : mode === "forgotPassword" || mode === "resendConfirmation"
              ? "sendEmail"
              : mode,
        )}
      </button>
      {mode === "login" && (
        <div className="auth-text-actions">
          <button
            type="button"
            onClick={() => openModal({ type: "forgotPassword" })}
          >
            {t("forgotPassword")}
          </button>
          <button
            type="button"
            onClick={() => openModal({ type: "resendConfirmation" })}
          >
            {t("resendConfirmation")}
          </button>
        </div>
      )}
      {mode !== "resetPassword" && (
        <p className="switch-auth">
          {mode === "register"
            ? t("haveAccount")
            : mode === "login"
              ? t("noAccount")
              : ""}{" "}
          <button
            type="button"
            onClick={() => openModal({ type: alternative })}
          >
            {t(alternative)}
          </button>
        </p>
      )}
    </form>
  );
}

export function AccountPanel() {
  const { t, account, closeModal, setAccount } = useApp();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!account) return null;

  return (
    <div className="modal-form">
      {account.name && <h3>{account.name}</h3>}
      <p>{account.email}</p>
      {error && (
        <p className="auth-error" role="alert">
          {t(error)}
        </p>
      )}
      <button
        className="button outline"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          try {
            const failure = await signOut();
            if (failure) setError(failure);
            else {
              setAccount(null);
              closeModal();
            }
          } catch {
            setError("authFailed");
          } finally {
            setPending(false);
          }
        }}
      >
        {t(pending ? "authWorking" : "logout")}
      </button>
    </div>
  );
}
