'use strict';

const mongoose = require('mongoose');

const crimeControlMeasureSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    // Stored as BSON Date; the API always exposes it as "YYYY-MM-DD".
    implemented_date: { type: Date, required: true, index: true },
    effectiveness_notes: { type: String, default: null },
    report_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CrimeReport',
      default: null,
      index: true,
    },
    report_summary: { type: String, default: null },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    created_by_name: { type: String, required: true },
    created_at: { type: Date, default: Date.now },
  },
  { collection: 'crime_control_measures', versionKey: false }
);

module.exports = mongoose.model('CrimeControlMeasure', crimeControlMeasureSchema);
