/**
 * Starts the API and the front against a local demo database.
 *   node scripts/stack.mjs staging [--reset]
 *   node scripts/stack.mjs e2e [playwright arguments]
 * See docs/pruebas-e2e.md.
 */
import { spawn } from "node:child_process";
import { createConnection } from "node:net";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  STACKS,
  apiEnvironment,
  assertLocalEnvironment,
  frontEnvironment,
  resolveApiDir,
} from "./localStack.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const READY_TIMEOUT_MS = 120_000;
const STOP_TIMEOUT_MS = 5_000;
const SEED_SCRIPT = ["-s", "run", "db:seed:demo"];
const API_COMMAND = [
  "exec",
  "ts-node",
  "--transpile-only",
  "-r",
  "tsconfig-paths/register",
  "src/main.ts",
];

const children = new Set();

// Each command leads its own process group, so stopping it reaches the
// processes it started.
const start = (command, args, cwd, env, stdio = "inherit") => {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio,
    detached: true,
  });
  children.add(child);
  child.done = new Promise((done) => {
    child.on("error", (error) => {
      console.error(`${command}: ${error.message}`);
      children.delete(child);
      done(1);
    });
    child.on("exit", (code) => {
      children.delete(child);
      done(code ?? 1);
    });
  });
  return child;
};

const signalAll = (signal) => {
  for (const { pid } of children) {
    try {
      process.kill(-pid, signal);
    } catch {
      // Already gone.
    }
  }
};

const stopAll = async () => {
  const pending = [...children].map((child) => child.done);
  signalAll("SIGTERM");
  const force = setTimeout(() => signalAll("SIGKILL"), STOP_TIMEOUT_MS);
  await Promise.all(pending);
  clearTimeout(force);
};

const isPortBusy = (port) =>
  new Promise((done) => {
    const socket = createConnection({ port, host: "localhost" });
    socket.once("connect", () => {
      socket.destroy();
      done(true);
    });
    socket.once("error", () => done(false));
  });

const waitFor = async (name, url, child) => {
  let exited = false;
  child.done.then(() => {
    exited = true;
  });
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (exited) throw new Error(`The ${name} stopped before it was ready.`);
    const ready = await fetch(url).then(
      (response) => response.ok,
      () => false
    );
    if (ready) return;
    await new Promise((next) => setTimeout(next, 500));
  }
  throw new Error(`The ${name} did not answer at ${url}.`);
};

const run = async (mode, args) => {
  const stack = STACKS[mode];
  if (!stack) throw new Error("Use: stack.mjs staging [--reset] | e2e");
  assertLocalEnvironment(process.env);
  const apiDir = resolveApiDir(ROOT, process.env);

  for (const port of [stack.apiPort, stack.frontPort]) {
    if (await isPortBusy(port)) {
      throw new Error(`Port ${port} is in use. Stop that process first.`);
    }
  }

  const apiEnv = apiEnvironment(stack);
  const reset = mode === "e2e" || args.includes("--reset");
  const seed = start(
    "pnpm",
    reset ? [...SEED_SCRIPT, "--reset"] : SEED_SCRIPT,
    apiDir,
    apiEnv
  );
  if ((await seed.done) !== 0) throw new Error("The demo data is not ready.");

  // The e2e report is easier to read without the server logs.
  const stdio = mode === "e2e" ? ["ignore", "ignore", "inherit"] : "inherit";
  const api = start("pnpm", API_COMMAND, apiDir, apiEnv, stdio);
  const front = start(
    process.execPath,
    ["node_modules/next/dist/bin/next", "dev", "-p", String(stack.frontPort)],
    ROOT,
    frontEnvironment(stack),
    stdio
  );
  const frontUrl = `http://localhost:${stack.frontPort}`;
  await Promise.all([
    waitFor("API", `http://localhost:${stack.apiPort}/health`, api),
    waitFor("front", `${frontUrl}/login`, front),
  ]);

  if (mode === "e2e") {
    const tests = start(
      process.execPath,
      ["node_modules/@playwright/test/cli.js", "test", ...args],
      ROOT,
      { E2E_BASE_URL: frontUrl }
    );
    return tests.done;
  }

  console.log(`\nStaging ready at ${frontUrl}/login. Ctrl+C stops it.\n`);
  await Promise.race([api.done, front.done]);
  throw new Error("A server stopped.");
};

let stopping = false;
const finish = async (code) => {
  if (stopping) return;
  stopping = true;
  await stopAll();
  process.exit(code);
};
process.on("SIGINT", () => finish(130));
process.on("SIGTERM", () => finish(143));
process.on("SIGHUP", () => finish(129));

const [mode, ...args] = process.argv.slice(2);
run(mode, args).then(finish, (error) => {
  if (!stopping) console.error(error.message);
  return finish(1);
});
