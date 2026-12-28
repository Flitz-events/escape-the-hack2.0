// Server-side file catalog. No document data is bundled into the player UI.
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";

const MAX_DOC_BYTES = 64 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 256 * 1024;
const MIME: Record<string, string> = {
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pdf": "application/pdf",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const FILE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,139}$/;
const STATUS = ["Actueel", "Sjabloon", "Historisch", "Te verifiëren"] as const;
type Status = (typeof STATUS)[number];

export type DocEntry = {
  id: string;
  title: string;
  category: string;
  summary: string;
  status: Status;
  file: string;
};
export type Catalog = {
  version: string;
  documents: DocEntry[];
};

export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Pragma": "no-cache",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
};

function boundedText(value: unknown, length: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= length;
}

export function parseCatalog(raw: unknown): Catalog {
  if (!raw || typeof raw !== "object") throw new Error("Ongeldig documentregister.");
  const m = raw as { version?: unknown; documents?: unknown };
  if (!boundedText(m.version, 100) || !Array.isArray(m.documents) || m.documents.length > 200) {
    throw new Error("Ongeldig documentregister.");
  }
  const ids = new Set<string>();
  const files = new Set<string>();
  const documents: DocEntry[] = [];
  for (const rawItem of m.documents) {
    if (!rawItem || typeof rawItem !== "object") throw new Error("Ongeldig document.");
    const d = rawItem as Partial<DocEntry>;
    if (typeof d.id !== "string" || !ID.test(d.id) || ids.has(d.id) ||
        typeof d.file !== "string" || !FILE.test(d.file) || d.file.includes("..") ||
        !Object.hasOwn(MIME, path.extname(d.file).toLowerCase()) ||
        files.has(d.file.toLowerCase()) || !boundedText(d.title, 150) ||
        !boundedText(d.category, 100) || !boundedText(d.summary, 300) ||
        !STATUS.includes(d.status as Status)) throw new Error("Ongeldig document.");
    ids.add(d.id);
    files.add(d.file.toLowerCase());
    documents.push({ id:d.id, file:d.file, title:d.title, category:d.category, summary:d.summary, status:d.status as Status });
  }
  return { version:m.version, documents };
}

export function documentsRoot() {
  return path.resolve(process.env["ESCAPE_DOCS_DIR"] || path.join(process.cwd(), "data", "documenten"));
}

async function safeFile(root: string, name: string, maxSize: number) {
  // Reject symlinks to any path outside the designated private directory.
  const realRoot = await realpath(root);
  const local = path.join(realRoot, name);
  const resolved = await realpath(local);
  if (resolved !== local || path.dirname(resolved) !== realRoot) throw new Error("Ongeldig bestand.");
  const info = await stat(resolved);
  if (!info.isFile() || info.size > maxSize) throw new Error("Ongeldig bestand.");
  return { resolved, size:info.size };
}
export async function readCatalog(root = documentsRoot()): Promise<Catalog> {
  const { resolved } = await safeFile(root, "catalog.json", MAX_MANIFEST_BYTES);
  return parseCatalog(JSON.parse(await readFile(resolved, "utf8")));
}
export async function listDocuments(root = documentsRoot()) {
  const catalog = await readCatalog(root);
  const documents = await Promise.all(catalog.documents.map(async (d) => {
    const mime = MIME[path.extname(d.file).toLowerCase()];
    const format = path.extname(d.file).slice(1).toUpperCase();
    const available = await safeFile(root, d.file, MAX_DOC_BYTES).then(() => true, () => false);
    return { id:d.id, title:d.title, category:d.category, summary:d.summary, status:d.status, format, available, preview:mime.startsWith("text/plain") };
  }));
  return { version:catalog.version, documents };
}
export async function getDocument(id: string, root = documentsRoot()) {
  if (!ID.test(id)) return null;
  const catalog = await readCatalog(root);
  const d = catalog.documents.find((item) => item.id === id);
  if (!d) return null;
  try {
    const { resolved } = await safeFile(root, d.file, MAX_DOC_BYTES);
    const bytes = await readFile(resolved);
    if (bytes.length > MAX_DOC_BYTES) return null;
    return { entry:d, mime:MIME[path.extname(d.file).toLowerCase()], bytes };
  } catch {
    return null;
  }
}
