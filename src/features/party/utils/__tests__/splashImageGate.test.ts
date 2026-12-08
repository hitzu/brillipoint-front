import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createSplashImageGate } from "../splashImageGate";

test("waits for theme and critical images but not beyond the page deadline", async () => {
  let deadline!: () => void;
  let loaded!: () => void;
  let visible = 0;
  const gate = createSplashImageGate(() => visible++, () => new Promise<void>((resolve) => { loaded = resolve; }), (fn) => { deadline = fn; return () => {}; });
  gate.setTheme(["cover"]);
  assert.equal(visible, 0);
  loaded();
  await Promise.resolve();
  assert.equal(visible, 1);
  deadline();
  assert.equal(visible, 1);
  gate.dispose();
});

test("deadline cannot reveal an unsettled theme and a late theme does not wait for images", () => {
  let deadline!: () => void;
  let visible = 0;
  const gate = createSplashImageGate(() => visible++, () => new Promise<void>(() => {}), (fn) => { deadline = fn; return () => {}; });
  deadline();
  assert.equal(visible, 0);
  gate.setTheme(["background"]);
  assert.equal(visible, 1);
  gate.dispose();
});

test("disposed or superseded image requests cannot reveal a stale theme", async () => {
  const resolves: Array<() => void> = [];
  let visible = 0;
  const gate = createSplashImageGate(() => visible++, () => new Promise<void>((resolve) => resolves.push(resolve)), () => () => {});
  gate.setTheme(["first"]);
  gate.setTheme(["second"]);
  resolves[0]();
  await Promise.resolve();
  assert.equal(visible, 0);
  gate.dispose();
  resolves[1]();
  await Promise.resolve();
  assert.equal(visible, 0);
});

test("reveals a settled theme at the deadline even if images are still pending", () => {
  let deadline!: () => void;
  let visible = 0;
  const gate = createSplashImageGate(() => visible++, () => new Promise<void>(() => {}), (fn) => { deadline = fn; return () => {}; });
  gate.setTheme(["cover", "background", "emblem"]);
  assert.equal(visible, 0);
  deadline();
  assert.equal(visible, 1);
  gate.dispose();
});

test("a settled theme without images reveals immediately", () => {
  let visible = 0;
  const gate = createSplashImageGate(() => visible++, () => { throw new Error("unexpected preload"); }, () => () => {});
  gate.setTheme([]);
  assert.equal(visible, 1);
  gate.dispose();
});
