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
export const MAX_EMAIL_LENGTH = 254;

const EMAIL_LOCAL_PART =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i;
const EMAIL_DOMAIN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i;

export function isValidAuthEmail(email: string) {
  if (email.length > MAX_EMAIL_LENGTH) return false;
  const [localPart, domain, extra] = email.split("@");
  return (
    extra === undefined &&
    domain !== undefined &&
    localPart.length <= 64 &&
    EMAIL_LOCAL_PART.test(localPart) &&
    EMAIL_DOMAIN.test(domain)
  );
}

export type AuthResult =
  | { error: string }
  | { notice: "confirmationSent" | "recoverySent" }
  | { account: Account };
