/// <reference types="vite/client" />

declare module '*.css' {}

interface ImportMetaEnv {
  readonly VITE_TMDB_API_KEY?: string;
  /** Optional API origin (no trailing slash). Leave unset for same-origin `/api`. */
  readonly VITE_API_BASE_URL?: string;
  readonly WATCHLOG_BUNDLER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
