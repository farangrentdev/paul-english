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

/** Проверка magic bytes для изображений и защита от подмены HTML/SVG. */
function verifySignature(buf: Buffer, ext: string): boolean {
  if (buf.length < 4) return false;

  // Запрещаем HTML/SVG/XML под видом других форматов (кроме явного .txt)
  if (ext !== ".txt") {
    const head = buf.subarray(0, 64).toString("utf8").trimStart().toLowerCase();
    if (
      head.startsWith("<!doctype") ||
      head.startsWith("<html") ||
      head.startsWith("<svg") ||
      head.startsWith("<script")
    ) {
      return false;
    }
  }

  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case ".png":
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47
      );
    case ".gif":
      return buf.subarray(0, 4).toString("ascii") === "GIF8";
    case ".webp":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case ".avif":
      return buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp";
    case ".pdf":
      return buf.subarray(0, 5).toString("ascii") === "%PDF-";
    case ".zip":
    case ".docx":
    case ".pptx":
    case ".xlsx":
      return buf[0] === 0x50 && buf[1] === 0x4b; // PK..
    default:
      return true;
  }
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

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!verifySignature(bytes, rawExt)) {
    throw new Error(`Содержимое файла не соответствует формату ${rawExt}`);
  }

  const base = path
    .basename(file.name, rawExt)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 60);
  const filename = `${Date.now()}-${base || "file"}${rawExt}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });

  await writeFile(path.join(dir, filename), bytes);

  return {
    url: `/uploads/${filename}`,
    sizeLabel: formatBytes(file.size),
    ext: rawExt.replace(".", "").toUpperCase(),
  };
}
