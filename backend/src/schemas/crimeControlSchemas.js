'use strict';

const { z } = require('zod');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const crimeControlCreateSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(5000),
  implemented_date: z.string().regex(DATE_RE, 'Date must be in YYYY-MM-DD format'),
  effectiveness_notes: z.string().max(2000).optional().nullable(),
  report_id: z.string().optional().nullable(),
});

const crimeControlUpdateSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().min(10).max(5000).optional(),
  implemented_date: z.string().regex(DATE_RE).optional(),
  effectiveness_notes: z.string().max(2000).optional().nullable(),
  // Empty string clears the reference; undefined leaves it unchanged.
  report_id: z.string().optional().nullable(),
});

module.exports = {
  crimeControlCreateSchema,
  crimeControlUpdateSchema,
};
