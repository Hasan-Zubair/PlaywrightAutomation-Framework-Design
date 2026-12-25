#!/usr/bin/env node
// House-rules audit for this repository. No dependencies, no network, read-only.
// Usage (from the repo root): node .claude/skills/qa-automation-pro/scripts/audit.mjs [--json]
// Exit code 1 when any Blocker or Major finding exists.

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const asJson = process.argv.includes("--json");
const findings = [];

const add = (severity, rule, file, line, message) =>
  findings.push({ severity, rule, file: path.relative(root, file).replaceAll("\\", "/"), line, message });

function listTs(dir) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return listTs(rel);
    return entry.name.endsWith(".ts") ? [path.join(root, rel)] : [];
  });
}

if (!fs.existsSync(path.join(root, "playwright.config.ts"))) {
  console.error("Run this from the repo root (playwright.config.ts not found).");
  process.exit(2);
}

// Line-based rules: [severity, rule, applies to (relative path test), regex, message]
const lineRules = [
  ["Blocker", "no-only", (f) => f.startsWith("tests/"), /\b(test|describe)(\.\w+)*\.only\s*\(/, "`.only` left in a spec: the rest of the suite stops running (forbidOnly fails CI)"],
  ["Major", "no-hard-wait", () => true, /\bwaitForTimeout\s*\(/, "Hard wait: use web-first assertions or expect.poll"],
  ["Major", "no-force", () => true, /force\s*:\s*true/, "`force: true` hides real actionability problems"],
  ["Major", "no-networkidle-call", (f) => f !== "src/pages/BasePage.ts", /["']networkidle["']/, "`networkidle` is unreliable: wait for a concrete element or response"],
  ["Minor", "no-positional-locator", (f) => f.startsWith("src/pages/"), /\)\[\d+\]|nth-child|\.nth\(\d+\)/, "Positional locator: anchor on data-test or id instead"],
  ["Minor", "skip-needs-reason", (f) => f.startsWith("tests/"), /\btest\.(skip|fixme)\s*\(/, "Skipped test: add a reason or ticket, or remove it"],
  ["Major", "no-test-fail", (f) => f.startsWith("tests/"), /\btest\.fail\s*\(/, "`test.fail()` passes on ANY failure: assert the actual behaviour instead"],
  ["Minor", "no-test-tags", (f) => f.startsWith("tests/"), /["'`][^"'`]*\s@[A-Za-z][\w-]*["'`]|tag\s*:/, "Test tags are not used in this project: CI runs the whole suite"],
];

const files = [...listTs("src"), ...listTs("tests")];

for (const file of files) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  const text = lines.join("\n");

  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, "");
    for (const [severity, rule, applies, regex, message] of lineRules) {
      if (applies(rel) && regex.test(code)) add(severity, rule, file, i + 1, message);
    }
  });

  // Layering: services and flows must not assert
  const importsExpect = /import\s*\{[^}]*\bexpect\b[^}]*\}\s*from\s*["']@playwright\/test["']/.test(text);
  if (rel.startsWith("src/api/services/") && importsExpect) {
    add("Blocker", "service-no-expect", file, 1, "Service imports `expect`: services only return { response, body }");
  }
  if (rel.startsWith("src/api/flows/") && importsExpect) {
    add("Major", "flow-no-expect", file, 1, "Flow imports `expect`: move the check into an Assertions method");
  }

  // Flows import their assertions under the alias `Assertions`
  if (rel.startsWith("src/api/flows/")) {
    const m = text.match(/import\s*\{\s*(\w+Assertions)(\s+as\s+(\w+))?\s*\}\s*from/);
    if (!m) add("Minor", "flow-assertions-alias", file, 1, "Flow does not import an *Assertions class");
    else if (m[3] !== "Assertions") add("Minor", "flow-assertions-alias", file, 1, `Import ${m[1]} as Assertions (house convention)`);
  }

  // Specs reach pages and flows through AppPage
  if (rel.startsWith("tests/") && !/new AppPage\(/.test(text)) {
    add("Minor", "spec-uses-apppage", file, 1, "Spec does not create AppPage in beforeEach");
  }
}

// Data rows: every case row has id + case, ids unique across apiData.json
const dataFile = path.join(root, "src/fixtures/factories/apiData.json");
if (fs.existsSync(dataFile)) {
  const raw = fs.readFileSync(dataFile, "utf8");
  const lineOf = (needle) => Math.max(1, raw.split(/\r?\n/).findIndex((l) => l.includes(needle)) + 1);
  const seen = new Map();
  (function walk(node, trail) {
    if (Array.isArray(node)) {
      node.forEach((row, i) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) return;
        if (!("id" in row) || !("case" in row)) {
          add("Major", "data-row-id-case", dataFile, 1, `${trail}[${i}] has no "id" and/or "case"`);
          return;
        }
        if (seen.has(row.id)) {
          add("Major", "data-duplicate-id", dataFile, lineOf(`"${row.id}"`), `${row.id} used in ${seen.get(row.id)} and ${trail}`);
        } else seen.set(row.id, trail);
      });
    } else if (node && typeof node === "object") {
      for (const key of Object.keys(node)) walk(node[key], trail ? `${trail}.${key}` : key);
    }
  })(JSON.parse(raw), "");
}

// Secrets: .env must never be tracked
try {
  const tracked = execSync("git ls-files .env", { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  if (tracked) add("Blocker", "env-not-tracked", path.join(root, ".env"), 1, ".env is tracked by git: remove it and rotate the secrets");
} catch {
  /* not a git checkout: skip */
}

// Report
const order = { Blocker: 0, Major: 1, Minor: 2 };
findings.sort((a, b) => order[a.severity] - order[b.severity] || a.file.localeCompare(b.file) || a.line - b.line);
const count = (s) => findings.filter((f) => f.severity === s).length;
const summary = { files: files.length, blocker: count("Blocker"), major: count("Major"), minor: count("Minor") };

if (asJson) {
  console.log(JSON.stringify({ summary, findings }, null, 2));
} else {
  console.log(`House-rules audit: ${summary.files} files scanned`);
  if (findings.length === 0) console.log("No findings.");
  for (const f of findings) console.log(`[${f.severity}] ${f.rule}  ${f.file}:${f.line}  ${f.message}`);
  console.log(`\n${summary.blocker} blocker, ${summary.major} major, ${summary.minor} minor`);
}

process.exit(summary.blocker + summary.major > 0 ? 1 : 0);
