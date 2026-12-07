import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const brainDir = 'C:\\Users\\Best Computer\\.gemini\\antigravity\\brain\\90b98371-5767-4eb8-aa5b-cfdba17d0969';

const mappings = [
  { src: 'hero_craftsmen_1796625275193.jpg', dest: 'public/assets/hero/hero-craftsmen.webp', width: 1200, quality: 78 },
  { src: 'trade_electrical_1796624954468.jpg', dest: 'public/assets/trades/electrical.webp', width: 720, quality: 76 },
  { src: 'trade_plumbing_1796624962680.jpg', dest: 'public/assets/trades/plumbing.webp', width: 720, quality: 76 },
  { src: 'trade_ac_hvac_1796624971981.jpg', dest: 'public/assets/trades/ac_hvac.webp', width: 720, quality: 76 },
  { src: 'trade_carpentry_1796624980816.jpg', dest: 'public/assets/trades/carpentry.webp', width: 720, quality: 76 },
  { src: 'trade_masonry_1796624951998.jpg', dest: 'public/assets/trades/masonry.webp', width: 720, quality: 76 },
  { src: 'trade_painting_1796624960627.jpg', dest: 'public/assets/trades/painting.webp', width: 720, quality: 76 },
  { src: 'trade_welding_1796624970094.jpg', dest: 'public/assets/trades/welding.webp', width: 720, quality: 76 },
  { src: 'trade_appliances_1796624979220.jpg', dest: 'public/assets/trades/appliances.webp', width: 720, quality: 76 }
];

// Check if trade_cleaning_*.jpg exists in brainDir
const filesInBrain = fs.existsSync(brainDir) ? fs.readdirSync(brainDir) : [];
const cleaningFile = filesInBrain.find((f) => f.startsWith('trade_cleaning_') && f.endsWith('.jpg'));
if (cleaningFile) {
  mappings.push({
    src: cleaningFile,
    dest: 'public/assets/trades/cleaning.webp',
    width: 720,
    quality: 76
  });
}

for (const item of mappings) {
  const srcPath = path.join(brainDir, item.src);
  const destPath = path.join(root, item.dest);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (fs.existsSync(srcPath)) {
    await sharp(srcPath)
      .resize({ width: item.width, withoutEnlargement: true })
      .webp({ quality: item.quality })
      .toFile(destPath);
    const kb = Math.round((fs.statSync(destPath).size / 1024) * 10) / 10;
    console.log(`Optimized ${item.dest} (${kb} KB)`);
  }
}

// Create clean vector-rendered WebP fallback for cleaning.webp if not yet generated
const cleaningDest = path.join(root, 'public/assets/trades/cleaning.webp');
if (!fs.existsSync(cleaningDest)) {
  const cleaningSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="405" viewBox="0 0 720 405">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E9F7E7"/>
        <stop offset="100%" stop-color="#C8ECC3"/>
      </linearGradient>
    </defs>
    <rect width="720" height="405" fill="url(#g)"/>
    <circle cx="580" cy="90" r="130" fill="#14A800" fill-opacity="0.1"/>
    <rect x="190" y="135" width="160" height="175" rx="22" fill="#001E00"/>
    <rect x="215" y="105" width="110" height="35" rx="10" fill="#14A800"/>
    <path d="M350 185 C420 185, 430 250, 490 250" stroke="#14A800" stroke-width="14" fill="none" stroke-linecap="round"/>
    <rect x="485" y="232" width="75" height="34" rx="10" fill="#001E00"/>
    <circle cx="585" cy="220" r="10" fill="#14A800"/>
    <circle cx="610" cy="248" r="14" fill="#14A800" fill-opacity="0.7"/>
    <circle cx="590" cy="278" r="8" fill="#14A800"/>
  </svg>`);
  await sharp(cleaningSvg).webp({ quality: 82 }).toFile(cleaningDest);
  console.log('Created crisp cleaning.webp fallback');
}

// Generate 12 distinct crisp SVG Ustad avatars so every profile card has a sharp, fast portrait badge
const avatarDir = path.join(root, 'public/assets/avatars');
fs.mkdirSync(avatarDir, { recursive: true });
const palettes = [
  ['#E9F7E7', '#14A800', '#001E00'],
  ['#E6F4F1', '#0F766E', '#042F2E'],
  ['#FEF3C7', '#B45309', '#451A03'],
  ['#E0F2FE', '#0369A1', '#082F49'],
  ['#FCE7F3', '#BE185D', '#500724'],
  ['#EDE9FE', '#6D28D9', '#2E1065']
];
const initialsList = ['AK', 'AJ', 'WA', 'AM', 'MR', 'SI', 'BH', 'NK', 'ZA', 'TM', 'FA', 'KM'];

for (let i = 0; i < initialsList.length; i++) {
  const [bg, accent, dark] = palettes[i % palettes.length];
  const init = initialsList[i];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <rect width="120" height="120" rx="60" fill="${bg}"/>
    <circle cx="60" cy="60" r="56" stroke="${accent}" stroke-opacity="0.25" stroke-width="4" fill="none"/>
    <text x="60" y="71" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="34" fill="${dark}">${init}</text>
  </svg>`;
  fs.writeFileSync(path.join(avatarDir, `ustad-${i + 1}.svg`), svg);
}
console.log('Generated 12 crisp SVG Ustad avatar badges');
