/**
 * File: routes/uploadRoutes.js
 * Purpose: Admin-only image/video upload compatibility routes with optional Cloudinary.
 * Security: Limits size/type and resolves deletion only to a direct upload-directory child.
 */
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { requireAdmin, requireAuth } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiters');
const AppError = require('../utils/AppError');

let cloudinary = null;
try {
  // Optional dependency: falls back to local /uploads if not configured.
  // eslint-disable-next-line global-require
  cloudinary = require('cloudinary').v2;
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  } else {
    cloudinary = null;
  }
} catch {
  cloudinary = null;
}

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp|mp4|webm/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype);
  if (ext && mime) cb(null, true);
  else cb(new Error('Only images (jpg, png, gif, webp) and videos (mp4, webm) are allowed'));
};

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter
});

const imageUpload = multer({ storage: multer.memoryStorage(), limits: { files: 1, fileSize: 5 * 1024 * 1024, fields: 0 } });

function requireMediaStorage(req, res, next) {
  if (!cloudinary) return next(new AppError(503, 'Image uploads require configured media storage. Use an HTTPS image URL.'));
  next();
}

function supportedImage(buffer) {
  return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff ||
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
    ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6)) ||
    buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
}

function storeImage(folder) {
  return async (req, res) => {
    if (!req.file || !supportedImage(req.file.buffer)) throw new AppError(400, 'Upload a JPEG, PNG, GIF or WebP image.');
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({
        resource_type: 'image', folder, allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'], timeout: 25000,
      }, (error, value) => {
        if (error || !value?.secure_url) reject(new AppError(502, 'Image storage did not accept this file.'));
        else resolve(value);
      });
      stream.on('error', () => reject(new AppError(502, 'Image upload failed.')));
      stream.end(req.file.buffer);
    });
    res.status(201).json({ url: result.secure_url });
  };
}

router.post('/image', requireAdmin, requireMediaStorage, imageUpload.single('file'), storeImage(process.env.CLOUDINARY_FOLDER || 'travai/cities'));
router.post('/avatar', requireAuth, authLimiter, requireMediaStorage, imageUpload.single('file'), storeImage('travai/avatars'));

// Upload single file (admin only)
router.post('/', requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const localPath = req.file.path;
    const ext = path.extname(req.file.originalname).toLowerCase();
    const isVideo = ['.mp4', '.webm'].includes(ext) || String(req.file.mimetype || '').startsWith('video/');

    if (cloudinary) {
      const resourceType = isVideo ? 'video' : 'image';
      const result = await cloudinary.uploader.upload(localPath, {
        resource_type: resourceType,
        folder: process.env.CLOUDINARY_FOLDER || 'travai/cities',
      });
      // Cleanup temp local file
      try { fs.unlinkSync(localPath); } catch { /* ignore */ }
      return res.json({ url: result.secure_url, filename: req.file.filename, size: req.file.size });
    }

    const url = `/uploads/${req.file.filename}`;
    return res.json({ url, filename: req.file.filename, size: req.file.size });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Upload multiple files (admin only) — max 10
router.post('/multiple', requireAdmin, upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) return res.status(400).json({ message: 'No files uploaded' });

    if (cloudinary) {
      const uploaded = [];
      for (const f of req.files) {
        const ext = path.extname(f.originalname).toLowerCase();
        const isVideo = ['.mp4', '.webm'].includes(ext) || String(f.mimetype || '').startsWith('video/');
        const resourceType = isVideo ? 'video' : 'image';
        const result = await cloudinary.uploader.upload(f.path, {
          resource_type: resourceType,
          folder: process.env.CLOUDINARY_FOLDER || 'travai/cities',
        });
        try { fs.unlinkSync(f.path); } catch { /* ignore */ }
        uploaded.push({ url: result.secure_url, filename: f.filename, size: f.size });
      }
      return res.json({ files: uploaded });
    }

    const urls = req.files.map(f => ({
      url: `/uploads/${f.filename}`,
      filename: f.filename,
      size: f.size,
    }));
    return res.json({ files: urls });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete a file (admin only)
router.delete('/:filename', requireAdmin, (req, res) => {
  const filename = path.basename(req.params.filename);
  if (filename !== req.params.filename) return res.status(400).json({ message: 'Invalid filename' });
  const filePath = path.join(uploadDir, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    res.json({ message: 'File deleted' });
  } else {
    res.status(404).json({ message: 'File not found' });
  }
});

module.exports = router;
