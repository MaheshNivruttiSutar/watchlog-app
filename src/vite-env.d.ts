/// <reference types="vite/client" />

declare module '*.css' {}

interface ImportMetaEnv {
  readonly VITE_TMDB_API_KEY?: string;
  readonly WATCHLOG_BUNDLER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
