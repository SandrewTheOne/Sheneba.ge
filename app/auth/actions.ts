"use server";

import type { AuthError } from "@supabase/supabase-js";
import { accountFromUser, getAuthClient } from "@/lib/supabase/server";
import {
  MAX_NAME_LENGTH,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
  isValidAuthEmail,
  type AuthMode,
  type AuthResult,
} from "@/lib/auth";

const errorMessages: Record<string, string> = {
  email_address_invalid: "invalidEmail",
  email_address_not_authorized: "authEmailUnavailable",
  email_not_confirmed: "emailNotConfirmed",
  invalid_credentials: "invalidCredentials",
  over_email_send_rate_limit: "authRateLimited",
  over_request_rate_limit: "authRateLimited",
  signup_disabled: "signupUnavailable",
  weak_password: "passwordTooWeak",
  same_password: "samePassword",
};

function authFailure(error: AuthError): AuthResult {
  return { error: errorMessages[error.code ?? ""] ?? "authFailed" };
}

function field(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
}

export async function submitAuth(
  mode: AuthMode,
  data: FormData,
): Promise<AuthResult> {
  try {
    const configured = await getAuthClient();
    if (!configured) return { error: "authUnavailable" };
    const { client, site } = configured;
    const callback = new URL("/auth/callback", site);
    const email = field(data, "email").trim().toLowerCase();
    const password = field(data, "password");

    if (mode !== "resetPassword" && !isValidAuthEmail(email)) {
      return { error: "invalidEmail" };
    }
    if (mode === "register" || mode === "resetPassword") {
      if (
        password.length < MIN_PASSWORD_LENGTH ||
        Buffer.byteLength(password) > MAX_PASSWORD_BYTES
      ) {
        return { error: "passwordLength" };
      }
      if (password !== field(data, "confirmPassword"))
        return { error: "passwordMismatch" };
    }

    if (mode === "register") {
      const name = field(data, "name").trim();
      if (!name || name.length > MAX_NAME_LENGTH)
        return { error: "invalidName" };
      const { data: signup, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: callback.toString(),
        },
      });
      if (error && error.code !== "user_already_exists")
        return authFailure(error);
      if (signup.session && signup.user)
        return { account: accountFromUser(signup.user) };
      return { notice: "confirmationSent" };
    }

    if (mode === "resendConfirmation") {
      const { error } = await client.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: callback.toString() },
      });
      if (error && error.code !== "user_not_found") return authFailure(error);
      return { notice: "confirmationSent" };
    }

    if (mode === "forgotPassword") {
      callback.searchParams.set("flow", "recovery");
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: callback.toString(),
      });
      if (error && error.code !== "user_not_found") return authFailure(error);
      return { notice: "recoverySent" };
    }

    if (mode === "resetPassword") {
      const { data } = await client.auth.getUser();
      if (!data.user) return { error: "authLinkInvalid" };
      const { data: updated, error } = await client.auth.updateUser({
        password,
      });
      return error
        ? authFailure(error)
        : { account: accountFromUser(updated.user) };
    }

    if (mode !== "login" || !password) return { error: "required" };
    const { data: login, error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    return error
      ? authFailure(error)
      : { account: accountFromUser(login.user) };
  } catch {
    return { error: "authFailed" };
  }
}

export async function signOut(): Promise<string | null> {
  try {
    const configured = await getAuthClient();
    if (!configured) return "authUnavailable";
    const { error } = await configured.client.auth.signOut({ scope: "local" });
    return error && error.code !== "session_not_found" ? "authFailed" : null;
  } catch {
    return "authFailed";
  }
}
