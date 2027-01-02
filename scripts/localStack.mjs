import { existsSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

// Own ports and build folders, so both run next to `yarn dev`.
export const STACKS = {
  staging: {
    database: "bookandsign_staging",
    apiPort: 4310,
    frontPort: 4300,
    distDir: ".next-staging",
  },
  e2e: {
    database: "bookandsign_e2e",
    apiPort: 4410,
    frontPort: 4400,
    distDir: ".next-e2e",
  },
};

export const isLocalUrl = (value) => {
  try {
    return LOCAL_HOSTS.has(new URL(value).hostname);
  } catch {
    return false;
  }
};

/** Stops when the shell already points somewhere else. */
export const assertLocalEnvironment = (env) => {
  if (env.DB_HOST && !LOCAL_HOSTS.has(env.DB_HOST)) {
    throw new Error("DB_HOST is not local. Unset it and try again.");
  }
  if (env.SUPABASE_DB_URL) {
    throw new Error("SUPABASE_DB_URL is set. Unset it and try again.");
  }
  for (const name of ["NEXT_PUBLIC_API_BASE_URL", "NEXT_PUBLIC_API_URL"]) {
    if (env[name] && !isLocalUrl(env[name])) {
      throw new Error(`${name} is not local. Unset it and try again.`);
    }
  }
};

export const resolveApiDir = (root, env) => {
  const configured = env.BOOKANDSIGN_API_DIR || "../bookandsign-api";
  const apiDir = isAbsolute(configured)
    ? configured
    : resolve(root, configured);
  if (!existsSync(resolve(apiDir, "src/database/seeds/prepare-demo.ts"))) {
    throw new Error(
      `No API with demo data in ${apiDir}. Set BOOKANDSIGN_API_DIR to its folder.`
    );
  }
  return apiDir;
};

// Every value is set, even when empty: a defined variable wins over the
// API's own .env files, so nothing here can reach a real service.
export const apiEnvironment = (stack) => ({
  NODE_ENV: "local",
  STAGE: "local",
  PORT: String(stack.apiPort),
  JWT_SECRET: "local-demo-secret",
  CORS_ORIGIN: "",
  DB_HOST: "localhost",
  DB_NAME: stack.database,
  SUPABASE_DB_URL: "",
  SUPABASE_URL: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  MEDIA_STORAGE_PROVIDER: "r2",
  MEDIA_STORAGE_ENDPOINT: "http://localhost:9",
  MEDIA_STORAGE_ACCESS_KEY_ID: "local",
  MEDIA_STORAGE_SECRET_ACCESS_KEY: "local",
  MEDIA_STORAGE_PUBLIC_URL: "http://localhost:9",
  MEDIA_STORAGE_LIVE_ORIGIN: "http://localhost:9",
  MEDIA_STORAGE_ASSETS_BUCKET: "local",
  MEDIA_STORAGE_EVENTS_BUCKET: "local",
  MEDIA_STORAGE_PRIVATE_BUCKET: "local",
});

export const frontEnvironment = (stack) => {
  const apiUrl = `http://localhost:${stack.apiPort}`;
  return {
    NEXT_DIST_DIR: stack.distDir,
    NEXT_PUBLIC_API_BASE_URL: apiUrl,
    NEXT_PUBLIC_API_URL: apiUrl,
  };
};
