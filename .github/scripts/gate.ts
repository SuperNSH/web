import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

type Counts = Record<string, number>;
type Tool = "lint" | "check";

interface Report {
  diagnostics?: { filename: string; code: string; message: string; labels?: { span: { line: number } }[] }[];
  findings?: { file: string; rule: string; line: number; message: string; level: string }[];
  notes?: string[];
}

const BASELINE = path.resolve(import.meta.dirname, "../baseline.json");
const COMMANDS: Record<Tool, string[]> = {
  lint: ["run", "--silent", "lint", "--format", "json"],
  check: ["x", "hmziq-brand", "check", "--format", "json", "--errors-only"],
};

function findings(tool: Tool) {
  if (tool === "check" && !existsSync("dist")) throw new Error("dist/ is missing: build before the brand check");
  const result = spawnSync("bun", COMMANDS[tool], { encoding: "utf-8", maxBuffer: 64 * 1024 * 1024 });
  const start = result.stdout.indexOf("{");
  if (start === -1) throw new Error(`${tool} printed no report:\n${result.stdout}${result.stderr}`);
  const report = JSON.parse(result.stdout.slice(start)) as Report;
  const list = tool === "lint" ? report.diagnostics : report.findings;
  if (!list) throw new Error(`${tool} report has no findings list`);
  if (report.notes?.some((note) => note.includes("did not run"))) throw new Error(report.notes.join("\n"));

  const found = [
    ...(report.diagnostics ?? []).map((item) => ({
      key: `${item.filename} ${item.code}`,
      text: `${item.filename}:${item.labels?.[0]?.span.line ?? 0} ${item.code} ${item.message}`,
    })),
    ...(report.findings ?? [])
      .filter((item) => item.level === "error")
      .map((item) => ({ key: `${item.file} ${item.rule}`, text: `${item.file}:${item.line} ${item.rule} ${item.message}` })),
  ];
  if (result.status !== 0 && found.length === 0) {
    throw new Error(`${tool} failed without findings:\n${result.stdout}${result.stderr}`);
  }
  return found;
}

function count(keys: readonly string[]): Counts {
  const counts: Counts = {};
  for (const key of keys.toSorted()) counts[key] = (counts[key] ?? 0) + 1;
  return counts;
}

const [tool, flag] = process.argv.slice(2);
if (tool !== "lint" && tool !== "check") throw new Error("Usage: bun .github/scripts/gate.ts lint|check [--write]");

const found = findings(tool);
const current = count(found.map((item) => item.key));
const baseline = JSON.parse(readFileSync(BASELINE, "utf-8")) as Record<Tool, Counts>;

if (flag === "--write") {
  writeFileSync(BASELINE, `${JSON.stringify({ ...baseline, [tool]: current }, null, 2)}\n`);
} else {
  const added = Object.keys(current).filter((key) => current[key] > (baseline[tool][key] ?? 0));
  const fixed = Object.keys(baseline[tool]).filter((key) => (current[key] ?? 0) < baseline[tool][key]);
  const known = Object.values(baseline[tool]).reduce((sum, value) => sum + value, 0);
  console.log(`${tool}: ${found.length} findings, ${known} in the baseline`);
  for (const key of fixed) console.log(`lower in .github/baseline.json: ${key}`);
  if (added.length > 0) {
    for (const item of found.filter((entry) => added.includes(entry.key))) console.error(item.text);
    console.error(`${tool}: new findings beyond the baseline in ${added.length} file and rule pairs`);
    process.exit(1);
  }
}
