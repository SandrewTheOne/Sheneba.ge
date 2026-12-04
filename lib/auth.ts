export type Account = { email: string; name: string };

export type AuthMode =
  | "login"
  | "register"
  | "forgotPassword"
  | "resendConfirmation"
  | "resetPassword";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_BYTES = 72;
export const MAX_NAME_LENGTH = 80;

export type AuthResult =
  | { error: string }
  | { notice: "confirmationSent" | "recoverySent" }
  | { account: Account };
