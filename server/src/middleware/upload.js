const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { isCloudinaryConfigured, uploadBufferToCloudinary } = require('../config/cloudinary');
const { ApiError } = require('../utils/helpers');

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPG, PNG, WebP, and GIF images are allowed.'));
    }
    return cb(null, true);
  },
});

async function persistUploadedImage(file, req) {
  if (!file) {
    throw new ApiError(400, 'No image file provided.');
  }

  // Preferred production path: Cloudinary
  if (isCloudinaryConfigured()) {
    const result = await uploadBufferToCloudinary(file.buffer);
    return {
      url: result.secure_url,
      publicId: result.public_id,
      storage: 'cloudinary',
    };
  }

  // Vercel serverless filesystem is read-only/ephemeral
  if (process.env.VERCEL) {
    throw new ApiError(
      400,
      'Cloudinary is not configured in this serverless environment. Please set CLOUDINARY_* env vars or paste a direct image URL.'
    );
  }

  // Local fallback: store in server/uploads/
  const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
  const filename = `nkd-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`;
  const targetPath = path.join(uploadsDir, filename);
  await fs.promises.writeFile(targetPath, file.buffer);

  const baseUrl = process.env.SERVER_URL || `${req.protocol}://${req.get('host')}`;
  return {
    url: `${baseUrl}/uploads/${filename}`,
    publicId: filename,
    storage: 'local',
  };
}

module.exports = {
  upload,
  persistUploadedImage,
};
