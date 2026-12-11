const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const router = express.Router();

const imagesDir = path.join(__dirname, '..', 'uploads', 'images');
const audioDir = path.join(__dirname, '..', 'uploads', 'audio');
fs.mkdirSync(imagesDir, { recursive: true });
fs.mkdirSync(audioDir, { recursive: true });

const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, imagesDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.webp').toLowerCase() || '.webp';
    cb(null, `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
  }
});

const audioStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, audioDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.webm').toLowerCase() || '.webm';
    cb(null, `voice_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
  }
});

const uploadImage = multer({
  storage: imageStorage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|jpg|png|webp|gif|svg\+xml)$/i.test(file.mimetype)) {
      return cb(null, true);
    }
    cb(new Error('Only image files (JPG, PNG, WebP, SVG) are allowed'));
  }
});

const uploadAudio = multer({
  storage: audioStorage,
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (
      /^audio\//i.test(file.mimetype) ||
      file.mimetype === 'video/webm' ||
      file.mimetype === 'application/octet-stream'
    ) {
      return cb(null, true);
    }
    cb(new Error('Only audio recordings (WebM, MP4, OGG, MP3, WAV) are allowed'));
  }
});

// Optional zero-dependency Cloudinary Free-Tier uploader for ephemeral cloud hosts (e.g. Render Free)
async function maybeUploadToCloudinary(localFilePath, resourceType = 'image') {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'quickrepair';
    const sigBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(sigBase).digest('hex');

    const fileBuffer = fs.readFileSync(localFilePath);
    const form = new FormData();
    form.append('file', new Blob([fileBuffer]), path.basename(localFilePath));
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', folder);
    form.append('signature', signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
    const resp = await fetch(endpoint, { method: 'POST', body: form });
    if (!resp.ok) return null;
    const data = await resp.json();
    if (data.secure_url) {
      fs.unlink(localFilePath, () => {});
      return data.secure_url;
    }
  } catch (_err) {
    // Gracefully fall back to local /uploads path
  }
  return null;
}

router.post('/image', uploadImage.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }
  const cloudUrl = await maybeUploadToCloudinary(req.file.path, 'image');
  return res.status(201).json({
    url: cloudUrl || `/uploads/images/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size
  });
});

router.post('/audio', uploadAudio.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio recording provided' });
  }
  // Cloudinary uses 'video' resource_type for audio files (.webm / .wav / .mp3)
  const cloudUrl = await maybeUploadToCloudinary(req.file.path, 'video');
  return res.status(201).json({
    url: cloudUrl || `/uploads/audio/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size
  });
});

module.exports = router;
