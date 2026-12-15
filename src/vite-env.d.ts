/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend origin; empty means same origin (dev proxy or shared production origin). See .env.example. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
