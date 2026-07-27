'use strict';

/**
 * Response shapers - convert Mongoose documents into the JSON contracts
 * the frontend expects (matches the original FastAPI response models).
 */

/**
 * Format a Date (or ISO string) as "YYYY-MM-DD", matching Pydantic's date
 * serialization. Returns null for null/undefined.
 */
function toIsoDate(value) {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function userToResponse(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    phone_number: user.phone_number,
    department: user.department,
    is_active: user.is_active,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

function mediaFileToResponse(mf) {
  return {
    file_name: mf.file_name,
    file_path: mf.file_path,
    file_type: mf.file_type,
    mime_type: mf.mime_type,
    file_size: mf.file_size,
    uploaded_at: mf.uploaded_at,
  };
}

function reportToResponse(r) {
  if (!r) return null;
  return {
    id: String(r._id),
    reporter_id: String(r.reporter_id),
    reporter_email: r.reporter_email,
    reporter_name: r.reporter_name,
    crime_type: r.crime_type,
    description: r.description,
    incident_date: toIsoDate(r.incident_date),
    incident_time: r.incident_time,
    location: r.location,
    latitude: r.latitude,
    longitude: r.longitude,
    status: r.status,
    admin_notes: r.admin_notes,
    judgment_report: r.judgment_report,
    lessons_learned: r.lessons_learned,
    reviewed_by: r.reviewed_by ? String(r.reviewed_by) : null,
    reviewed_by_name: r.reviewed_by_name,
    reviewed_at: r.reviewed_at,
    media_files: (r.media_files || []).map(mediaFileToResponse),
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

function reportToListItem(r) {
  return {
    id: String(r._id),
    crime_type: r.crime_type,
    description: r.description,
    incident_date: toIsoDate(r.incident_date),
    location: r.location,
    status: r.status,
    reporter_name: r.reporter_name,
    created_at: r.created_at,
  };
}

function measureToResponse(m) {
  return {
    id: String(m._id),
    title: m.title,
    description: m.description,
    implemented_date: toIsoDate(m.implemented_date),
    effectiveness_notes: m.effectiveness_notes,
    report_id: m.report_id ? String(m.report_id) : null,
    report_summary: m.report_summary,
    created_by: String(m.created_by),
    created_by_name: m.created_by_name,
    created_at: m.created_at,
  };
}

module.exports = {
  userToResponse,
  mediaFileToResponse,
  reportToResponse,
  reportToListItem,
  measureToResponse,
};
