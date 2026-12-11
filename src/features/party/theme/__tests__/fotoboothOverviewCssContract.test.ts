import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const cssPath = join(
  process.cwd(),
  "src/assets/css/fotobooth-overview.module.css"
);
const css = readFileSync(cssPath, "utf8");

// Isolates the top-level `.btnSecondary { ... }` rule (not the
// `.mirrorActions .btnSecondary` or `.btnSecondary:active` variants).
const extractRule = (source: string, selector: string) => {
  const pattern = new RegExp(
    `(?:^|\\n)${selector.replace(/[.[\]]/g, "\\$&")}\\s*\\{([^}]*)\\}`
  );
  const match = pattern.exec(source);
  if (!match) {
    throw new Error(`Rule ${selector} not found in ${cssPath}`);
  }
  return match[1];
};

// The button has a transparent fill, so its text sits on the page background.
// `--ep-secondary-btn-text` is the foreground for a *filled* secondary button
// (often white) and is unreadable here; `--ep-text` is validated against the
// page background by the backend.
test("the 'Compartir enlace' outline button (.btnSecondary) uses the page text role", () => {
  const rule = extractRule(css, ".btnSecondary");
  assert.match(rule, /background:\s*transparent/);
  assert.match(rule, /(?:^|\n)\s*color:\s*var\(--ep-text,/);
  assert.doesNotMatch(rule, /color:\s*var\(--ep-secondary-btn-text/);
});

test("welcome headings stay on one line and event names wrap only between words", () => {
  const mirrorName = extractRule(css, ".mirrorName");
  const emptyEventName = extractRule(css, ".emptyEventName");
  const mirrorWelcome = extractRule(css, ".mirrorWelcome");
  const emptyEventWelcome = extractRule(css, ".emptyEventWelcome");

  assert.match(mirrorWelcome, /white-space:\s*nowrap/);
  assert.match(mirrorWelcome, /font-size:\s*clamp\(/);
  assert.match(mirrorWelcome, /max-width:\s*min\(800px,\s*92vw\)/);
  assert.match(emptyEventWelcome, /white-space:\s*nowrap/);
  assert.match(emptyEventWelcome, /font-size:\s*clamp\(/);
  for (const rule of [mirrorName, emptyEventName]) {
    assert.match(rule, /overflow-wrap:\s*normal/);
    assert.match(rule, /width:\s*100%/);
    assert.doesNotMatch(
      rule,
      /(?:line-clamp|text-overflow|white-space:\s*nowrap)/
    );
  }
});

test("session cards keep the overall fade compact and give timestamps their own readable backing", () => {
  const gradient = extractRule(css, ".sessionGradient");
  const time = extractRule(css, ".sessionTime");

  assert.match(gradient, /height:\s*30px/);
  assert.match(gradient, /0\.32\)\s*0%/);
  assert.match(time, /color:\s*#fff/);
  assert.match(time, /background:\s*rgba\(11,\s*11,\s*21,\s*0\.78\)/);
  assert.match(time, /border-radius:/);
  assert.doesNotMatch(time, /text-shadow|box-shadow/);
});
