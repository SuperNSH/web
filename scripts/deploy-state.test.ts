import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { deployState, librariesFingerprint } from "../.github/scripts/deploy-state";

interface Workflow {
  jobs: Record<string, { steps: { id?: string; run?: string }[] }>;
}

const root = path.resolve(import.meta.dirname, "..");
const site = "a".repeat(40);
const commits = { "org/one@master": "1".repeat(40), "org/two@master": "2".repeat(40) };
const state = deployState(site, librariesFingerprint(commits));
const recorded = `deploy-state-${state}-42-1`;

async function rebuilds(event: string, now: string, last: string): Promise<boolean> {
  const workflow = Bun.YAML.parse(
    await readFile(path.join(root, ".github/workflows/rebuild.yml"), "utf-8"),
  ) as Workflow;
  const script = workflow.jobs.changed?.steps.find((step) => step.id === "compare")?.run;
  if (!script) throw new Error("rebuild.yml has no compare step");
  const output = path.join(tmpdir(), `deploy-state-${crypto.randomUUID()}`);
  await Bun.write(output, "");
  const child = Bun.spawn(["bash", "-eo", "pipefail", "-c", script], {
    env: { EVENT: event, NOW: now, LAST: last, GITHUB_OUTPUT: output },
    stdout: "ignore",
  });
  expect(await child.exited).toBe(0);
  const written = await Bun.file(output).text();
  await Bun.file(output).delete();
  return written.includes("changed=true");
}

describe("deploy state", () => {
  test("does not depend on the order the libraries were read in", () => {
    const reversed = { "org/two@master": commits["org/two@master"], "org/one@master": commits["org/one@master"] };
    expect(librariesFingerprint(reversed)).toBe(librariesFingerprint(commits));
  });

  test("needs a full site commit", () => {
    expect(() => deployState("", "abc")).toThrow("site commit");
  });

  test("a schedule skips what is already deployed", async () => {
    expect(await rebuilds("schedule", state, recorded)).toBe(false);
  });

  test("a schedule rebuilds after a site or a library commit", async () => {
    const newSite = deployState("b".repeat(40), librariesFingerprint(commits));
    const newLibrary = deployState(site, librariesFingerprint({ ...commits, "org/two@master": "3".repeat(40) }));
    expect(await rebuilds("schedule", newSite, recorded)).toBe(true);
    expect(await rebuilds("schedule", newLibrary, recorded)).toBe(true);
    expect(await rebuilds("schedule", state, "")).toBe(true);
  });

  test("a run by hand always rebuilds", async () => {
    expect(await rebuilds("workflow_dispatch", state, recorded)).toBe(true);
  });
});
