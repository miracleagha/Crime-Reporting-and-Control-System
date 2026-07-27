'use strict';

const express = require('express');
const multer = require('multer');
const CrimeReport = require('../models/CrimeReport');
const { asyncHandler } = require('../middleware/errorHandler');
const { getCurrentUser, requireAdmin } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const {
  reportCreateSchema,
  statusUpdateSchema,
  judgmentUpdateSchema,
} = require('../schemas/reportSchemas');
const {
  getUserReports,
  getReportDetail,
  getAllReports,
  updateReportStatus,
  addJudgment,
  softDeleteReport,
} = require('../services/reportService');
const { validateAndSaveFiles } = require('../utils/fileUpload');
const { reportToResponse } = require('../utils/serializers');
const {
  sendNewReportNotification,
  sendStatusUpdateNotification,
  sendResolutionNotification,
} = require('../utils/email');
const config = require('../config');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.MAX_UPLOAD_SIZE, files: 5 },
});

/**
 * POST /api/v1/reports/
 * Multipart form: report_data (JSON string) + files[]
 */
router.post(
  '/',
  getCurrentUser,
  upload.array('files', 5),
  asyncHandler(async (req, res) => {
    // Parse the JSON report_data field
    let reportDict;
    try {
      reportDict = JSON.parse(req.body.report_data || '{}');
    } catch (_e) {
      return res.status(400).json({ detail: 'Invalid report data: not valid JSON' });
    }

    const parsed = reportCreateSchema.safeParse(reportDict);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((i) => ({
        loc: i.path,
        msg: i.message,
        type: i.code,
      }));
      return res.status(422).json({ detail: errors });
    }

    const data = parsed.data;
    const user = req.user;

    // Persist an empty report first so we get an id for the upload dir
    const report = await CrimeReport.create({
      reporter_id: user._id,
      reporter_email: user.email,
      reporter_name: user.full_name,
      crime_type: data.crime_type,
      description: data.description,
      // Convert "YYYY-MM-DD" to a UTC midnight Date so it stores as BSON Date
      // (matching the shape produced by the original Python/Beanie backend).
      incident_date: new Date(`${data.incident_date}T00:00:00.000Z`),
      incident_time: data.incident_time,
      location: data.location,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
    });

    // Handle file uploads (magic-byte validation + disk write)
    if (req.files && req.files.length > 0) {
      try {
        const media = await validateAndSaveFiles(req.files, String(report._id));
        report.media_files = media;
        await report.save();
      } catch (err) {
        // Roll back the empty report if uploads fail — keeps the DB consistent.
        await CrimeReport.deleteOne({ _id: report._id });
        throw err;
      }
    }

    // Fire-and-forget admin notification
    sendNewReportNotification({
      adminEmail: config.ADMIN_EMAIL,
      reporterName: user.full_name,
      crimeType: data.crime_type,
      location: data.location,
      incidentDate: data.incident_date,
    }).catch(() => {});

    res.status(201).json(reportToResponse(report));
  })
);

/** List current user's reports */
router.get(
  '/my-reports',
  getCurrentUser,
  asyncHandler(async (req, res) => {
    res.json(await getUserReports(req.user._id));
  })
);

/** Admin: list all reports with optional filters */
router.get(
  '/',
  getCurrentUser,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const results = await getAllReports({
      status_filter: req.query.status_filter,
      crime_type: req.query.crime_type,
      date_from: req.query.date_from,
      date_to: req.query.date_to,
      location: req.query.location,
    });
    res.json(results);
  })
);

/** Get one report (reporter or admin) */
router.get(
  '/:reportId',
  getCurrentUser,
  asyncHandler(async (req, res) => {
    const report = await getReportDetail(req.params.reportId, req.user);
    res.json(report);
  })
);

/** Admin: update status (with valid transition rules) */
router.put(
  '/:reportId/status',
  getCurrentUser,
  requireAdmin,
  validateBody(statusUpdateSchema),
  asyncHandler(async (req, res) => {
    const result = await updateReportStatus(req.params.reportId, req.body, req.user);

    sendStatusUpdateNotification({
      reporterEmail: result.reporter_email,
      reporterName: result.reporter_name,
      reportId: result.id,
      newStatus: req.body.status,
      adminNotes: req.body.admin_notes,
    }).catch(() => {});

    if (req.body.status === 'resolved') {
      sendResolutionNotification({
        reporterEmail: result.reporter_email,
        reporterName: result.reporter_name,
        reportId: result.id,
      }).catch(() => {});
    }

    res.json(result);
  })
);

/** Admin: add judgment (status must be resolved) */
router.put(
  '/:reportId/judgment',
  getCurrentUser,
  requireAdmin,
  validateBody(judgmentUpdateSchema),
  asyncHandler(async (req, res) => {
    const result = await addJudgment(req.params.reportId, req.body, req.user);
    res.json(result);
  })
);

/** Admin: soft-delete report */
router.delete(
  '/:reportId',
  getCurrentUser,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const result = await softDeleteReport(req.params.reportId, req.user);
    res.json(result);
  })
);

module.exports = router;
