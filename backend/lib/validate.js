// Request validation. Every route states exactly which fields it accepts;
// anything else is dropped, and objects where a string is expected (the usual
// NoSQL-injection trick, e.g. {"email": {"$ne": null}}) are rejected.
const { z } = require('zod');

const text = (max, label = 'This field') =>
  z.string({ error: `${label} is required` }).trim().max(max, `${label} is too long (max ${max} characters)`);
const required = (max, label) => text(max, label).min(1, `${label} is required`);
const optional = (max, label) => text(max, label).optional().or(z.literal('').transform(() => undefined));

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
const email = z.string({ error: 'Email is required' }).trim().toLowerCase().max(254).email('Enter a valid email address');
const phone = z.string({ error: 'Phone number is required' }).trim().regex(/^\+?[0-9][0-9\s()-]{6,18}$/, 'Enter a valid phone number');
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2026-01-31');
const password = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .refine((p) => /[a-z]/i.test(p) && /\d/.test(p), 'Password needs at least one letter and one number');

const schemas = {
  register: z.object({
    name: required(80, 'Name'),
    email,
    password,
    childName: optional(80, "Child's name"),
    phone: phone.optional().or(z.literal('').transform(() => undefined)),
  }),
  login: z.object({ email, password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(128) }),
  changePassword: z.object({ currentPassword: z.string().min(1).max(128), newPassword: password }),
  createUser: z.object({
    name: required(80, 'Name'),
    email,
    password,
    role: z.enum(['parent', 'teacher', 'admin']),
    childName: optional(80, "Child's name"),
    classroom: optional(40, 'Classroom'),
    phone: phone.optional().or(z.literal('').transform(() => undefined)),
  }),
  role: z.object({ role: z.enum(['parent', 'teacher', 'admin']) }),
  id: z.object({ id: objectId }),
  inquiry: z.object({
    name: required(80, 'Name'),
    phone,
    email: email.optional().or(z.literal('').transform(() => undefined)),
    message: optional(1000, 'Message'),
    childName: optional(80, "Child's name"),
    childAge: z.union([z.string(), z.number()]).transform(String).pipe(z.string().trim().max(10)).optional(),
    program: optional(40, 'Programme'),
    campus: optional(40, 'Campus'),
    intent: z.enum(['enquiry', 'visit']).optional(),
    source: z.enum(['contact', 'admissions']).optional(),
    website: z.string().max(200).optional(), // honeypot: hidden from people, so only bots fill it
  }),
  visit: z.object({
    name: required(80, 'Name'),
    phone,
    preferredDate: required(40, 'Preferred date'),
    preferredTime: optional(20, 'Time'),
    branch: z.enum(['Chintalkunta', 'Vanasthalipuram'], { error: 'Choose a campus' }),
    childName: optional(80, "Child's name"),
    notes: optional(500, 'Notes'),
    website: z.string().max(200).optional(),
  }),
  newsletter: z.object({ email }),
  announcement: z.object({
    title: required(120, 'Title'),
    body: required(2000, 'Message'),
    audience: z.enum(['all', 'parents', 'teachers']).default('all'),
  }),
  attendance: z.object({
    studentId: objectId,
    date: day,
    status: z.enum(['present', 'absent', 'late']).default('present'),
    classroom: optional(40, 'Classroom'),
    note: optional(300, 'Note'),
  }),
  attendanceQuery: z.object({ studentId: objectId.optional(), classroom: text(40).optional() }),
  activityQuery: z.object({
    teacherId: objectId.optional(),
    days: z.coerce.number().int().min(1).max(365).default(30),
  }),
  report: z.object({
    studentId: objectId,
    term: required(40, 'Term'),
    summary: optional(2000, 'Summary'),
    skills: z.record(z.string().regex(/^[a-z]{2,20}$/i), z.number().min(0).max(5)).optional(),
  }),
  reportQuery: z.object({ studentId: objectId.optional() }),
};

/** validate(schemas.login) or validate(schemas.id, 'params'): parsed data lands in req.valid[source]. */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const issue = result.error.issues[0];
      return res.status(400).json({ message: issue.message, field: issue.path.join('.') || undefined });
    }
    req.valid = { ...req.valid, [source]: result.data };
    next();
  };
}

/** Express 4 does not catch rejected promises; this passes them to the error handler. */
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { schemas, validate, wrap };
