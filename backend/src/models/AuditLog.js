'use strict';

const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    performed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    target_report: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CrimeReport',
      default: null,
    },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now },
  },
  { collection: 'audit_logs', versionKey: false }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
