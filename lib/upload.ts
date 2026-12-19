import { mkdir, writeFile } from "fs/promises";
import path from "path";

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);
const MATERIAL_EXTS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".txt",
  ".mp3",
  ".m4a",
  ".wav",
  ".zip",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_MATERIAL_BYTES = 30 * 1024 * 1024; // 30 MB

export type UploadKind = "image" | "material";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export async function saveUpload(
  file: File,
  kind: UploadKind = "image"
): Promise<{ url: string; sizeLabel: string; ext: string }> {
  const maxBytes = kind === "image" ? MAX_IMAGE_BYTES : MAX_MATERIAL_BYTES;
  if (file.size <= 0) throw new Error("Пустой файл");
  if (file.size > maxBytes) {
    throw new Error(`Файл слишком большой (максимум ${Math.round(maxBytes / 1024 / 1024)} МБ)`);
  }

  const rawExt = path.extname(file.name).toLowerCase();
  const allowed = kind === "image" ? IMAGE_EXTS : MATERIAL_EXTS;
  if (!rawExt || !allowed.has(rawExt)) {
    throw new Error(`Неподдерживаемый формат файла: ${rawExt || "без расширения"}`);
  }

  const base = path
    .basename(file.name, rawExt)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 60);
  const filename = `${Date.now()}-${base || "file"}${rawExt}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });

  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, filename), bytes);

  return {
    url: `/uploads/${filename}`,
    sizeLabel: formatBytes(file.size),
    ext: rawExt.replace(".", "").toUpperCase(),
  };
}
