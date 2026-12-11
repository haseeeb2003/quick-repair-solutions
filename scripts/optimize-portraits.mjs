import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const brainDir = 'C:\\Users\\Best Computer\\.gemini\\antigravity\\brain\\90b98371-5767-4eb8-aa5b-cfdba17d0969';

const portraits = [
  { src: 'portrait_ustad_1_1796984971699.jpg', dest: 'public/assets/avatars/ustad-1.webp' },
  { src: 'portrait_ustad_2_1796985032654.jpg', dest: 'public/assets/avatars/ustad-2.webp' },
  { src: 'portrait_ustad_3_1796985046128.jpg', dest: 'public/assets/avatars/ustad-3.webp' },
  { src: 'portrait_ustad_4_1796985055860.jpg', dest: 'public/assets/avatars/ustad-4.webp' },
  { src: 'portrait_ustad_5_1796984972601.jpg', dest: 'public/assets/avatars/ustad-5.webp' },
  { src: 'portrait_ustad_6_1796984982276.jpg', dest: 'public/assets/avatars/ustad-6.webp' },
  { src: 'portrait_ustad_7_1796985079540.jpg', dest: 'public/assets/avatars/ustad-7.webp' },
  { src: 'portrait_ustad_8_1796985043498.jpg', dest: 'public/assets/avatars/ustad-8.webp' }
];

for (const p of portraits) {
  const srcPath = path.join(brainDir, p.src);
  const destPath = path.join(root, p.dest);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (fs.existsSync(srcPath)) {
    await sharp(srcPath)
      .resize(240, 240, { fit: 'cover' })
      .webp({ quality: 82 })
      .toFile(destPath);
    const kb = Math.round((fs.statSync(destPath).size / 1024) * 10) / 10;
    console.log(`Optimized portrait ${p.dest} (${kb} KB)`);
  }
}
