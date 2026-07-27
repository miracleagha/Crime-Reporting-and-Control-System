'use strict';

const { z } = require('zod');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const isoDate = z
  .string()
  .regex(DATE_RE, 'Date must be in YYYY-MM-DD format')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date');

const reportCreateSchema = z.object({
  crime_type: z.enum(['violence', 'non_violence']),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description too long'),
  incident_date: isoDate.refine((v) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return new Date(v) <= today;
  }, 'Incident date cannot be in the future'),
  incident_time: z.string().regex(TIME_RE, 'Time must be in HH:MM (24-hour) format'),
  location: z.string().min(2).max(500),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
});

const statusUpdateSchema = z.object({
  status: z.enum(['unseen', 'viewed', 'under_review', 'resolved']),
  admin_notes: z.string().max(2000).optional().nullable(),
});

const judgmentUpdateSchema = z.object({
  judgment_report: z.string().min(10).max(5000),
  lessons_learned: z.string().max(5000).optional().nullable(),
});

module.exports = {
  reportCreateSchema,
  statusUpdateSchema,
  judgmentUpdateSchema,
};
