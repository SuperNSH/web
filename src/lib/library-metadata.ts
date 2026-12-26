export interface PackageFacts {
  name?: string;
  version?: string;
  description?: string;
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
  const facts = mergeFacts(sources);
  if (facts.name && facts.version) return facts;
  const npm = await read("package.json");
  if (!npm) return facts;
  return mergeFacts([facts, parseJsonFacts(npm, `${repo}/package.json`)]);
}
