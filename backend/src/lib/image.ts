import sharp from "sharp";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";

const UPLOADS_DIR = process.env.UPLOADS_DIR ?? path.join(process.cwd(), "data", "uploads");

export async function saveImage(buffer: Buffer, mimeType: string): Promise<string> {
  // YYYY/MM 서브디렉토리
  const now  = new Date();
  const yyyy = now.getFullYear().toString();
  const mm   = String(now.getMonth() + 1).padStart(2, "0");
  const subDir = path.join(UPLOADS_DIR, yyyy, mm);
  if (!fs.existsSync(subDir)) fs.mkdirSync(subDir, { recursive: true });

  const filename = `${uuidv4()}.webp`;
  const filepath = path.join(subDir, filename);

  // sharp로 WebP 변환 + 최대 1200px
  await sharp(buffer)
    .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(filepath);

  return `/uploads/${yyyy}/${mm}/${filename}`;
}

export function deleteImage(url: string): void {
  if (!url.startsWith("/uploads/")) return;
  // 경로 traversal 방지: 해석된 경로가 UPLOADS_DIR 내부인지 검증
  const baseDir = path.resolve(UPLOADS_DIR);
  const filepath = path.resolve(baseDir, url.slice("/uploads/".length));
  if (filepath !== baseDir && !filepath.startsWith(baseDir + path.sep)) return;
  if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
}

export function isValidImageType(mimeType: string): boolean {
  return ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mimeType);
}
