'use strict';

const mongoose = require('mongoose');
const CrimeReport = require('../models/CrimeReport');
const AuditLog = require('../models/AuditLog');
const { reportToResponse, reportToListItem } = require('../utils/serializers');

const VALID_TRANSITIONS = {
  unseen: 'viewed',
  viewed: 'under_review',
  under_review: 'resolved',
};

function badId(msg = 'Invalid report ID') {
  const err = new Error(msg);
  err.status = 400;
  return err;
}
function notFound(msg = 'Report not found') {
  const err = new Error(msg);
  err.status = 404;
  return err;
}

async function getUserReports(userId) {
  const reports = await CrimeReport.find({
    reporter_id: userId,
    is_active: true,
  })
    .sort({ created_at: -1 })
    .lean();
  return reports.map(reportToListItem);
}

async function getReportDetail(reportId, user) {
  if (!mongoose.Types.ObjectId.isValid(reportId)) throw badId();
  const report = await CrimeReport.findById(reportId);
  if (!report || !report.is_active) throw notFound();
  if (user.role !== 'admin' && String(report.reporter_id) !== String(user._id)) {
    const err = new Error('Access denied');
    err.status = 403;
    throw err;
  }
  return reportToResponse(report);
}

function parseDateOnly(v) {
  if (!v) return null;
  if (v instanceof Date) return v;
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function getAllReports({ status_filter, crime_type, date_from, date_to, location } = {}) {
  const query = { is_active: true };
  if (status_filter) query.status = status_filter;
  if (crime_type) query.crime_type = crime_type;
  const from = parseDateOnly(date_from);
  const to = parseDateOnly(date_to);
  if (from || to) {
    query.incident_date = {};
    if (from) query.incident_date.$gte = from;
    if (to) query.incident_date.$lte = to;
  }
  if (location) {
    query.$text = { $search: String(location) };
  }
  const reports = await CrimeReport.find(query).sort({ created_at: -1 }).lean();
  return reports.map(reportToListItem);
}

async function updateReportStatus(reportId, data, admin) {
  if (!mongoose.Types.ObjectId.isValid(reportId)) throw badId();

  const report = await CrimeReport.findById(reportId);
  if (!report || !report.is_active) throw notFound();

  const expectedNext = VALID_TRANSITIONS[report.status];
  if (data.status !== expectedNext) {
    const err = new Error(
      `Invalid status transition from '${report.status}' to '${data.status}'. ` +
        `Expected: '${expectedNext}'`
    );
    err.status = 400;
    throw err;
  }

  const oldStatus = report.status;
  report.status = data.status;
  if (data.admin_notes !== undefined && data.admin_notes !== null) {
    report.admin_notes = data.admin_notes;
  }
  report.reviewed_by = admin._id;
  report.reviewed_by_name = admin.full_name;
  report.reviewed_at = new Date();
  await report.save();

  await AuditLog.create({
    action: `status_update:${data.status}`,
    performed_by: admin._id,
    target_report: report._id,
    details: {
      old_status: oldStatus,
      new_status: data.status,
      admin_notes: data.admin_notes || null,
    },
  });

  return reportToResponse(report);
}

async function addJudgment(reportId, data, admin) {
  if (!mongoose.Types.ObjectId.isValid(reportId)) throw badId();

  const report = await CrimeReport.findById(reportId);
  if (!report || !report.is_active) throw notFound();

  if (report.status !== 'resolved') {
    const err = new Error('Report must be resolved before adding judgment');
    err.status = 400;
    throw err;
  }

  report.judgment_report = data.judgment_report;
  report.lessons_learned = data.lessons_learned || null;
  report.reviewed_by = admin._id;
  report.reviewed_by_name = admin.full_name;
  report.reviewed_at = new Date();
  await report.save();

  await AuditLog.create({
    action: 'judgment_added',
    performed_by: admin._id,
    target_report: report._id,
    details: { judgment_report: data.judgment_report },
  });

  return reportToResponse(report);
}

async function softDeleteReport(reportId, admin) {
  if (!mongoose.Types.ObjectId.isValid(reportId)) throw badId();

  const report = await CrimeReport.findById(reportId);
  if (!report || !report.is_active) throw notFound();

  report.is_active = false;
  await report.save();

  await AuditLog.create({
    action: 'report_deleted',
    performed_by: admin._id,
    target_report: report._id,
    details: { soft_delete: true },
  });

  return { message: 'Report deleted successfully' };
}

module.exports = {
  getUserReports,
  getReportDetail,
  getAllReports,
  updateReportStatus,
  addJudgment,
  softDeleteReport,
};
