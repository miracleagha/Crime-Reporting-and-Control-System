'use strict';

const express = require('express');
const mongoose = require('mongoose');
const CrimeReport = require('../models/CrimeReport');
const CrimeControlMeasure = require('../models/CrimeControlMeasure');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { getCurrentUser, requireAdmin } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const {
  crimeControlCreateSchema,
  crimeControlUpdateSchema,
} = require('../schemas/crimeControlSchemas');
const { reportToListItem, measureToResponse } = require('../utils/serializers');

// Convert a "YYYY-MM-DD" query string into a Date, or null if invalid.
function parseDateOnly(v) {
  if (!v || typeof v !== 'string') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const router = express.Router();

// All admin routes require an authenticated admin.
router.use(getCurrentUser, requireAdmin);

/** Resolve a report reference and build a display summary. */
async function resolveReportReference(reportId) {
  if (!mongoose.Types.ObjectId.isValid(reportId)) {
    const err = new Error('Invalid report_id');
    err.status = 400;
    throw err;
  }
  const report = await CrimeReport.findById(reportId);
  if (!report || !report.is_active) {
    const err = new Error('Referenced report not found');
    err.status = 404;
    throw err;
  }
  const crimeTypeDisplay = report.crime_type.replace(/_/g, '-');
  const dateStr = report.incident_date instanceof Date
    ? report.incident_date.toISOString().slice(0, 10)
    : String(report.incident_date).slice(0, 10);
  const summary = `${crimeTypeDisplay} · ${report.location} · ${dateStr}`;
  return { report_oid: report._id, summary };
}

/** Dashboard aggregation stats */
router.get(
  '/dashboard-stats',
  asyncHandler(async (_req, res) => {
    const [total_reports, unseen, viewed, under_review, resolved, total_users] = await Promise.all([
      CrimeReport.countDocuments({ is_active: true }),
      CrimeReport.countDocuments({ is_active: true, status: 'unseen' }),
      CrimeReport.countDocuments({ is_active: true, status: 'viewed' }),
      CrimeReport.countDocuments({ is_active: true, status: 'under_review' }),
      CrimeReport.countDocuments({ is_active: true, status: 'resolved' }),
      User.countDocuments({ is_active: true }),
    ]);

    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const reports_this_month = await CrimeReport.countDocuments({
      is_active: true,
      created_at: { $gte: firstOfMonth },
    });

    res.json({
      total_reports,
      unseen_reports: unseen,
      viewed_reports: viewed,
      under_review_reports: under_review,
      resolved_reports: resolved,
      total_users,
      reports_this_month,
    });
  })
);

/** Paginated user list */
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.page_size || '20', 10), 1), 100);
    const skip = (page - 1) * pageSize;

    const [total, users] = await Promise.all([
      User.countDocuments(),
      User.find().sort({ created_at: -1 }).skip(skip).limit(pageSize).lean(),
    ]);

    res.json({
      total,
      page,
      page_size: pageSize,
      users: users.map((u) => ({
        id: String(u._id),
        email: u.email,
        full_name: u.full_name,
        role: u.role,
        phone_number: u.phone_number,
        department: u.department,
        is_active: u.is_active,
        created_at: u.created_at,
        updated_at: u.updated_at,
      })),
    });
  })
);

/** Advanced report filter (also matches frontend adminService.getAllReports) */
router.get(
  '/reports/filter',
  asyncHandler(async (req, res) => {
    const q = { is_active: true };
    const { status_filter, crime_type, date_from, date_to, location, reporter_name } = req.query;
    if (status_filter) q.status = status_filter;
    if (crime_type) q.crime_type = crime_type;
    const from = parseDateOnly(date_from);
    const to = parseDateOnly(date_to);
    if (from || to) {
      q.incident_date = {};
      if (from) q.incident_date.$gte = from;
      if (to) q.incident_date.$lte = to;
    }
    if (location) q.$text = { $search: String(location) };
    if (reporter_name) q.reporter_name = { $regex: String(reporter_name), $options: 'i' };

    const reports = await CrimeReport.find(q).sort({ created_at: -1 }).lean();
    res.json(reports.map(reportToListItem));
  })
);

/** Crime control measures CRUD */
router.get(
  '/crime-control',
  asyncHandler(async (_req, res) => {
    const measures = await CrimeControlMeasure.find().sort({ implemented_date: -1 }).lean();
    res.json(measures.map(measureToResponse));
  })
);

router.post(
  '/crime-control',
  validateBody(crimeControlCreateSchema),
  asyncHandler(async (req, res) => {
    const data = req.body;
    let report_id = null;
    let report_summary = null;
    if (data.report_id) {
      const ref = await resolveReportReference(data.report_id);
      report_id = ref.report_oid;
      report_summary = ref.summary;
    }

    const measure = await CrimeControlMeasure.create({
      title: data.title,
      description: data.description,
      implemented_date: new Date(`${data.implemented_date}T00:00:00.000Z`),
      effectiveness_notes: data.effectiveness_notes || null,
      report_id,
      report_summary,
      created_by: req.user._id,
      created_by_name: req.user.full_name,
    });

    res.status(201).json(measureToResponse(measure));
  })
);

router.put(
  '/crime-control/:measureId',
  validateBody(crimeControlUpdateSchema),
  asyncHandler(async (req, res) => {
    const { measureId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(measureId)) {
      return res.status(400).json({ detail: 'Invalid measure ID' });
    }
    const measure = await CrimeControlMeasure.findById(measureId);
    if (!measure) return res.status(404).json({ detail: 'Measure not found' });

    const data = req.body;
    if (data.title !== undefined) measure.title = data.title;
    if (data.description !== undefined) measure.description = data.description;
    if (data.implemented_date !== undefined) {
      measure.implemented_date = new Date(`${data.implemented_date}T00:00:00.000Z`);
    }
    if (data.effectiveness_notes !== undefined) measure.effectiveness_notes = data.effectiveness_notes;

    // report_id semantics: undefined → unchanged, '' or null → clear, non-empty → replace.
    if (data.report_id !== undefined) {
      if (data.report_id === '' || data.report_id === null) {
        measure.report_id = null;
        measure.report_summary = null;
      } else {
        const ref = await resolveReportReference(data.report_id);
        measure.report_id = ref.report_oid;
        measure.report_summary = ref.summary;
      }
    }

    await measure.save();
    res.json(measureToResponse(measure));
  })
);

router.delete(
  '/crime-control/:measureId',
  asyncHandler(async (req, res) => {
    const { measureId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(measureId)) {
      return res.status(400).json({ detail: 'Invalid measure ID' });
    }
    const measure = await CrimeControlMeasure.findById(measureId);
    if (!measure) return res.status(404).json({ detail: 'Measure not found' });
    await measure.deleteOne();
    res.json({ message: 'Measure deleted successfully' });
  })
);

module.exports = router;
