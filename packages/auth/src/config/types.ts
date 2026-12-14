export type AuthConfig = {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  CORS_ORIGIN: string;
  /** E-mail of the single author; the only account that may sign up (ADR 0020). */
  AUTHOR_EMAIL: string;
  /** "true" opens sign-up temporarily to bootstrap the author account (ADR 0020). */
  ALLOW_SIGNUP?: string;
};
