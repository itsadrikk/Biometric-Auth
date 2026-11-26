// WebAuthn relying-party settings. Change these when you deploy (RP_ID = your domain, ORIGIN = your https URL).
export const RP_NAME = 'Secure access demo';
export const RP_ID = process.env.RP_ID ?? 'localhost';
export const ORIGIN = process.env.ORIGIN ?? 'http://localhost:3000';
