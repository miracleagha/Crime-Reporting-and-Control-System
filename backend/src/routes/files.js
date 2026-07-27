'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const CrimeReport = require('../models/CrimeReport');
const { asyncHandler } = require('../middleware/errorHandler');
const { getCurrentUserFromToken } = require('../middleware/auth');

const router = express.Router();

const VIDEO_EXTS = new Set(['.mp4', '.mov', '.avi']);

function isVideo(filename) {
  return VIDEO_EXTS.has(path.extname(filename).toLowerCase());
}

/**
 * Resolve the media file for (reportId, fileName) and verify access.
 * Returns { mediaFile, filePath } or throws with .status set.
 */
async function resolveMediaFile(reportId, fileName, user) {
  if (!mongoose.Types.ObjectId.isValid(reportId)) {
    const err = new Error('Invalid report ID');
    err.status = 400;
    throw err;
  }

  const report = await CrimeReport.findById(reportId);
  if (!report || !report.is_active) {
    const err = new Error('Report not found');
    err.status = 404;
    throw err;
  }

  if (user.role !== 'admin' && String(report.reporter_id) !== String(user._id)) {
    const err = new Error('Access denied');
    err.status = 403;
    throw err;
  }

  const media = (report.media_files || []).find((mf) => mf.file_name === fileName);
  if (!media) {
    const err = new Error('File not found');
    err.status = 404;
    throw err;
  }

  if (!fs.existsSync(media.file_path)) {
    const err = new Error('File not found on disk');
    err.status = 404;
    throw err;
  }

  return { mediaFile: media, filePath: media.file_path };
}

/**
 * Parse a single 'bytes=start-end' range header.
 * Returns [start, end] tuple or null if invalid.
 */
function parseRange(header, fileSize) {
  try {
    const range = header.replace('bytes=', '').split(',')[0].trim();
    const [s, e] = range.split('-');
    let start;
    let end;
    if (s === '') {
      // Suffix range e.g. "bytes=-500"
      const suffix = parseInt(e, 10);
      if (Number.isNaN(suffix)) return null;
      start = Math.max(fileSize - suffix, 0);
      end = fileSize - 1;
    } else {
      start = parseInt(s, 10);
      end = e ? parseInt(e, 10) : fileSize - 1;
    }
    if (Number.isNaN(start) || Number.isNaN(end)) return null;
    end = Math.min(end, fileSize - 1);
    if (start < 0 || start >= fileSize || start > end) return null;
    return [start, end];
  } catch (_e) {
    return null;
  }
}

/**
 * HEAD: return headers only (used by video players to probe size & ranges).
 */
router.head(
  '/:reportId/:fileName',
  getCurrentUserFromToken,
  asyncHandler(async (req, res) => {
    const { mediaFile, filePath } = await resolveMediaFile(
      req.params.reportId,
      req.params.fileName,
      req.user
    );
    const size = fs.statSync(filePath).size;
    res.set({
      'Content-Type': mediaFile.mime_type,
      'Content-Length': String(size),
      'Accept-Ranges': 'bytes',
    });
    res.end();
  })
);

/**
 * GET: stream file with range request support (video) or send whole (image).
 */
router.get(
  '/:reportId/:fileName',
  getCurrentUserFromToken,
  asyncHandler(async (req, res) => {
    const { mediaFile, filePath } = await resolveMediaFile(
      req.params.reportId,
      req.params.fileName,
      req.user
    );
    const mime = mediaFile.mime_type;

    if (isVideo(req.params.fileName)) {
      const size = fs.statSync(filePath).size;
      const rangeHeader = req.headers.range;

      if (rangeHeader) {
        const parsed = parseRange(rangeHeader, size);
        if (!parsed) {
          return res
            .status(416)
            .set('Content-Range', `bytes */${size}`)
            .json({ detail: 'Range not satisfiable' });
        }
        const [start, end] = parsed;
        const chunkSize = end - start + 1;
        res.status(206).set({
          'Content-Range': `bytes ${start}-${end}/${size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(chunkSize),
          'Content-Type': mime,
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }

      // No Range header - serve full video with Accept-Ranges advertised
      res.set({
        'Content-Type': mime,
        'Content-Length': String(size),
        'Accept-Ranges': 'bytes',
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // Images (or other): send whole file
    res.set('Content-Type', mime);
    res.sendFile(path.resolve(filePath));
  })
);

module.exports = router;
