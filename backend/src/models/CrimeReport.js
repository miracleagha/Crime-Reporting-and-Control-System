'use strict';

const mongoose = require('mongoose');

const mediaFileSchema = new mongoose.Schema(
  {
    file_name: { type: String, required: true },
    file_path: { type: String, required: true },
    file_type: { type: String, enum: ['image', 'video'], required: true },
    mime_type: { type: String, required: true },
    file_size: { type: Number, required: true },
    uploaded_at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const crimeReportSchema = new mongoose.Schema(
  {
    reporter_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reporter_email: { type: String, required: true },
    reporter_name: { type: String, required: true },
    crime_type: {
      type: String,
      enum: ['violence', 'non_violence'],
      required: true,
      index: true,
    },
    description: { type: String, required: true },
    // Stored as BSON Date at midnight UTC; the API always exposes it as "YYYY-MM-DD".
    incident_date: { type: Date, required: true, index: true },
    incident_time: { type: String, required: true },
    location: { type: String, required: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    status: {
      type: String,
      enum: ['unseen', 'viewed', 'under_review', 'resolved'],
      default: 'unseen',
      index: true,
    },
    admin_notes: { type: String, default: null },
    judgment_report: { type: String, default: null },
    lessons_learned: { type: String, default: null },
    reviewed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewed_by_name: { type: String, default: null },
    reviewed_at: { type: Date, default: null },
    media_files: { type: [mediaFileSchema], default: [] },
    is_active: { type: Boolean, default: true },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
  },
  { collection: 'crime_reports', versionKey: false }
);

// Text index on location for search-by-location.
crimeReportSchema.index({ location: 'text' });

crimeReportSchema.pre('save', function (next) {
  this.updated_at = new Date();
  next();
});

module.exports = mongoose.model('CrimeReport', crimeReportSchema);
