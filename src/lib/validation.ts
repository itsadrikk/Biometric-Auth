import { z } from 'zod';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?\d{10,15}$/;

/** Emails are lower-cased; phone numbers lose spaces and dashes. Used as the account key. */
export function normalizeIdentifier(value: string) {
  const v = value.trim();
  return EMAIL.test(v) ? v.toLowerCase() : v.replace(/[\s-]/g, '');
}

function ageOn(dob: string) {
  const d = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const beforeBirthday =
    now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

const identifier = z
  .string()
  .trim()
  .min(1, 'Enter your email or phone number')
  .refine((v) => {
    const n = normalizeIdentifier(v);
    return EMAIL.test(n) || PHONE.test(n);
  }, 'Enter a valid email or phone number (10-15 digits)');

const dob = z
  .string()
  .min(1, 'Enter your date of birth')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date')
  .refine((v) => new Date(v) <= new Date(), 'Date of birth cannot be in the future')
  .refine((v) => ageOn(v) >= 13, 'You must be at least 13 years old');

const surname = z
  .string()
  .trim()
  .min(2, 'Full Name must be at least 2 characters')
  .regex(/^[\p{L}][\p{L}' -]*$/u, 'Use letters only');

export const pin = z.string().regex(/^\d{6}$/, 'PIN must be exactly 6 digits');

// Fields the server needs
export const signupBase = z.object({ identifier, surname, dob, pin });

// Form adds a confirm field that must match
export const signupSchema = signupBase
  .extend({ confirmPin: z.string() })
  .refine((d) => d.pin === d.confirmPin, { path: ['confirmPin'], message: 'PINs do not match' });

export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({ identifier, pin });
