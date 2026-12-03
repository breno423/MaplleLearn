/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_ASSETS_BASE_URL?: string;
  readonly VITE_AWS_RUM_APP_ID?: string;
  readonly VITE_AWS_RUM_IDENTITY_POOL_ID?: string;
  readonly VITE_AWS_RUM_REGION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
