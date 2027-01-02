import { describe, expect, it } from "vitest";
import {
  STACKS,
  apiEnvironment,
  assertLocalEnvironment,
  frontEnvironment,
  isLocalUrl,
  resolveApiDir,
} from "./localStack.mjs";

describe("isLocalUrl", () => {
  it.each(["http://localhost:4410", "http://127.0.0.1:3000", "http://[::1]:1"])(
    "accepts %s",
    (url) => expect(isLocalUrl(url)).toBe(true)
  );

  it.each([
    "https://api.example.com",
    "http://localhost.example.com",
    "http://localhost@example.com",
    "localhost",
    "",
  ])("rejects %s", (url) => expect(isLocalUrl(url)).toBe(false));
});

describe("assertLocalEnvironment", () => {
  it("accepts an empty or local environment", () => {
    expect(() => assertLocalEnvironment({})).not.toThrow();
    expect(() =>
      assertLocalEnvironment({
        DB_HOST: "localhost",
        NEXT_PUBLIC_API_URL: "http://localhost:3000",
      })
    ).not.toThrow();
  });

  it.each([
    ["DB_HOST", "db.example.com"],
    ["SUPABASE_DB_URL", "postgres://db.example.com/app"],
    ["NEXT_PUBLIC_API_URL", "https://api.example.com"],
    ["NEXT_PUBLIC_API_BASE_URL", "https://api.example.com"],
  ])("rejects a remote %s without printing it", (name, value) => {
    const run = () => assertLocalEnvironment({ [name]: value });
    expect(run).toThrow(name);
    expect(run).not.toThrow(value);
  });
});

describe("stacks", () => {
  it("never share a database, port or build folder", () => {
    for (const key of ["database", "distDir"]) {
      expect(STACKS.staging[key]).not.toBe(STACKS.e2e[key]);
    }
    const ports = Object.values(STACKS).flatMap((s) => [
      s.apiPort,
      s.frontPort,
    ]);
    expect(new Set(ports).size).toBe(4);
  });

  it.each(Object.entries(STACKS))("%s stays local", (_name, stack) => {
    expect(stack.database).toMatch(/^bookandsign_(staging|e2e)$/);
    const api = apiEnvironment(stack);
    expect(api).toMatchObject({
      DB_HOST: "localhost",
      DB_NAME: stack.database,
      SUPABASE_DB_URL: "",
      SUPABASE_URL: "",
    });
    const front = frontEnvironment(stack);
    expect(isLocalUrl(front.NEXT_PUBLIC_API_URL)).toBe(true);
    expect(front.NEXT_PUBLIC_API_BASE_URL).toBe(front.NEXT_PUBLIC_API_URL);
  });
});

it("explains how to point to the API when it is missing", () => {
  expect(() =>
    resolveApiDir("/nowhere", { BOOKANDSIGN_API_DIR: "api" })
  ).toThrow("BOOKANDSIGN_API_DIR");
});
