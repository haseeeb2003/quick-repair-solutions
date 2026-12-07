const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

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

router.post('/image', uploadImage.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }
  return res.status(201).json({
    url: `/uploads/images/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size
  });
});

router.post('/audio', uploadAudio.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio recording provided' });
  }
  return res.status(201).json({
    url: `/uploads/audio/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size
  });
});

module.exports = router;
