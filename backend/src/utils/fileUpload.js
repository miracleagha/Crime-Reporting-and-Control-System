'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { fromBuffer } = require('file-type');
const config = require('../config');

const ALLOWED_IMAGE_MIME = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const ALLOWED_VIDEO_MIME = {
  'video/mp4': ['.mp4'],
  'video/quicktime': ['.mov'],
  'video/x-msvideo': ['.avi'],
};

const ALL_ALLOWED = { ...ALLOWED_IMAGE_MIME, ...ALLOWED_VIDEO_MIME };
const ALLOWED_EXTENSIONS = new Set(
  Object.values(ALL_ALLOWED).flat()
);

function getFileType(mimeType) {
  if (mimeType in ALLOWED_IMAGE_MIME) return 'image';
  if (mimeType in ALLOWED_VIDEO_MIME) return 'video';
  throw new Error(`Unsupported MIME type: ${mimeType}`);
}

function validateExtension(filename) {
  const ext = path.extname(filename || '').toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext);
}

function sanitizeFilename(filename) {
  const ext = path.extname(filename || '').toLowerCase();
  const uuid = crypto.randomBytes(16).toString('hex');
  return `${uuid}${ext}`;
}

/**
 * Validate uploaded files and persist them to disk under uploads/reports/<reportId>/.
 * Each file entry is expected to be a multer in-memory file:
 *   { originalname, buffer, size, mimetype }
 *
 * Returns an array of MediaFile shapes ready to embed in a CrimeReport.
 */
async function validateAndSaveFiles(files, reportId) {
  if (!files || files.length === 0) return [];

  if (files.length > 5) {
    const err = new Error('Maximum 5 files per report');
    err.status = 400;
    throw err;
  }

  const uploadDir = path.join(config.UPLOAD_DIR, 'reports', String(reportId));
  fs.mkdirSync(uploadDir, { recursive: true });

  let totalSize = 0;
  const mediaFiles = [];

  for (const file of files) {
    // Extension check by original filename
    if (!validateExtension(file.originalname)) {
      const err = new Error(
        `File type not allowed: ${file.originalname}. ` +
          'Allowed: jpg, jpeg, png, webp, mp4, mov, avi'
      );
      err.status = 400;
      throw err;
    }

    totalSize += file.size;
    if (totalSize > config.MAX_UPLOAD_SIZE) {
      const mb = Math.floor(config.MAX_UPLOAD_SIZE / (1024 * 1024));
      const err = new Error(`Total file size exceeds ${mb}MB limit`);
      err.status = 400;
      throw err;
    }

    // Magic-bytes MIME detection
    const detected = await fromBuffer(file.buffer);
    const detectedMime = detected ? detected.mime : null;

    if (!detectedMime || !(detectedMime in ALL_ALLOWED)) {
      const err = new Error(
        `File content type not allowed: ${detectedMime || 'unknown'} for ${file.originalname}`
      );
      err.status = 400;
      throw err;
    }

    const safeName = sanitizeFilename(file.originalname);
    const filePath = path.join(uploadDir, safeName);
    fs.writeFileSync(filePath, file.buffer);

    mediaFiles.push({
      file_name: safeName,
      file_path: filePath,
      file_type: getFileType(detectedMime),
      mime_type: detectedMime,
      file_size: file.size,
      uploaded_at: new Date(),
    });
  }

  return mediaFiles;
}

module.exports = {
  ALL_ALLOWED_MIME: ALL_ALLOWED,
  validateAndSaveFiles,
  sanitizeFilename,
  validateExtension,
  getFileType,
};
