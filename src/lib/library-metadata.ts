export interface PackageFacts {
  name?: string;
  version?: string;
  description?: string;
}

export function siteCasing(text: string): string {
  return text.replace(/\bSuperNSH\b(?!\/)/g, "supernsh");
}

function tableLines(toml: string, table: string): string[] {
  const lines: string[] = [];
  let inside = false;
  for (const line of toml.split(/\r?\n/)) {
    const header = line.match(/^\s*\[+([^\]]+)\]+/);
    if (header) inside = header[1].trim() === table;
    else if (inside) lines.push(line);
  }
  return lines;
}

function tomlString(lines: readonly string[], key: string): string | undefined {
  const pattern = new RegExp(`^\\s*${key}\\s*=\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|'([^']*)')`);
  for (const line of lines) {
    const match = line.match(pattern);
    if (!match) continue;
    const value = match[1] === undefined ? match[2] : (JSON.parse(`"${match[1]}"`) as string);
    return value || undefined;
  }
  return undefined;
}

function inheritsWorkspace(lines: readonly string[], key: string): boolean {
  const pattern = new RegExp(
    `^\\s*${key}(\\.workspace\\s*=\\s*true|\\s*=\\s*\\{\\s*workspace\\s*=\\s*true)`,
  );
  return lines.some((line) => pattern.test(line));
}

export function parseCargoFacts(toml: string): PackageFacts {
  const pkg = tableLines(toml, "package");
  const workspace = tableLines(toml, "workspace.package");
  const read = (key: string): string | undefined =>
    tomlString(pkg, key) ??
    (pkg.length === 0 || inheritsWorkspace(pkg, key) ? tomlString(workspace, key) : undefined);
  return { name: tomlString(pkg, "name"), version: read("version"), description: read("description") };
}

export function parseJsonFacts(raw: string, label: string): PackageFacts {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label}: ${String(error)}`);
  }
  const record = (json ?? {}) as Record<string, unknown>;
  const text = (key: string) => {
    const value = record[key];
    return typeof value === "string" && value ? value : undefined;
  };
  return { name: text("name"), version: text("version"), description: text("description") };
}

export function mergeFacts(sources: readonly PackageFacts[]): PackageFacts {
  const first = (key: keyof PackageFacts) => sources.find((source) => source[key])?.[key];
  return { name: first("name"), version: first("version"), description: first("description") };
}

export async function readPackageFacts(
  read: (file: string) => Promise<string | null>,
  repo: string,
): Promise<PackageFacts> {
  const [cargo, nsh] = await Promise.all([read("Cargo.toml"), read("nsh.json")]);
  const sources: PackageFacts[] = [];
  if (cargo) sources.push(parseCargoFacts(cargo));
  if (nsh) sources.push(parseJsonFacts(nsh, `${repo}/nsh.json`));
  let facts = mergeFacts(sources);
  if (!facts.name || !facts.version) {
    const npm = await read("package.json");
    if (npm) facts = mergeFacts([facts, parseJsonFacts(npm, `${repo}/package.json`)]);
  }
  return { ...facts, description: facts.description && siteCasing(facts.description) };
}

export interface CrateFacts {
  name: string;
  description: string;
}

export interface PackageList {
  crates: CrateFacts[];
  imports: string[];
}

export interface PackageSource {
  read: (file: string) => Promise<string | null>;
  list: (directory: string) => Promise<string[]>;
}

const INTERNAL_DIRECTORIES = new Set([
  "benches",
  "e2e",
  "examples",
  "ext",
  "fixtures",
  "test",
  "tests",
  "tools",
]);

export function parseWorkspaceMembers(toml: string): string[] {
  const body = tableLines(toml, "workspace").join("\n");
  const members = body.match(/^\s*members\s*=\s*\[([^\]]*)\]/m)?.[1] ?? "";
  return [...members.matchAll(/"([^"]+)"|'([^']+)'/g)].map((match) => match[1] ?? match[2]);
}

export function parsePublishedCrate(toml: string, workspaceToml = toml): CrateFacts | null {
  const pkg = tableLines(toml, "package");
  const name = tomlString(pkg, "name");
  if (!name) return null;
  const workspace = tableLines(workspaceToml, "workspace.package");
  const publish = inheritsWorkspace(pkg, "publish") ? workspace : pkg;
  if (publish.some((line) => /^\s*publish\s*=\s*(false|\[\s*\])/.test(line))) return null;
  const description =
    tomlString(pkg, "description") ??
    (inheritsWorkspace(pkg, "description") ? tomlString(workspace, "description") : undefined);
  return { name, description: siteCasing(description ?? "") };
}

async function expandMember(source: PackageSource, member: string): Promise<string[]> {
  if (!member.endsWith("/*")) return [member];
  const parent = member.slice(0, -2);
  return (await source.list(parent)).map((directory) => `${parent}/${directory}`);
}

function exportNames(raw: string | null, label: string): string[] {
  if (raw === null) return [];
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label}: ${String(error)}`);
  }
  return Object.keys((json as { exports?: Record<string, unknown> }).exports ?? {});
}

export async function readPackageList(source: PackageSource, repo: string): Promise<PackageList> {
  const root = await source.read("Cargo.toml");
  const expanded = await Promise.all(
    parseWorkspaceMembers(root ?? "").map((member) => expandMember(source, member)),
  );
  const members = expanded
    .flat()
    .filter((member) => member !== ".")
    .filter((member) => !member.split("/").some((part) => INTERNAL_DIRECTORIES.has(part)))
    .sort();
  const found = await Promise.all(
    members.map(async (member) => {
      const [cargo, nsh] = await Promise.all([
        source.read(`${member}/Cargo.toml`),
        source.read(`${member}/nsh.json`),
      ]);
      const crate = cargo === null ? null : parsePublishedCrate(cargo, root ?? "");
      return { crate, imports: crate ? exportNames(nsh, `${repo}/${member}/nsh.json`) : [] };
    }),
  );
  const rootCrate = root === null ? null : parsePublishedCrate(root);
  const rootImports = exportNames(await source.read("nsh.json"), `${repo}/nsh.json`);
  return {
    crates: [rootCrate, ...found.map((entry) => entry.crate)].filter(
      (crate): crate is CrateFacts => crate !== null,
    ),
    imports: [...new Set([...rootImports, ...found.flatMap((entry) => entry.imports)])],
  };
}

export function demoUrl(repo: string, workflow: string | null, readme: string | null): string | undefined {
  const [owner, name] = repo.split("/");
  const url = `https://${owner.toLowerCase()}.github.io/${name}/`;
  const deploys = workflow?.includes("actions/deploy-pages@") ?? false;
  return deploys || readme?.includes(url) ? url : undefined;
}
