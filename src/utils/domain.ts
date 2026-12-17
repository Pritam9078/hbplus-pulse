import { ALLOWED_EMAIL_DOMAIN } from '../constants/app';

export function extractEmailDomain(email?: string | null): string | null {
  if (!email) return null;
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex === -1 || atIndex === trimmed.length - 1) return null;
  return trimmed.slice(atIndex + 1);
}

export function isAllowedCompanyEmail(email?: string | null): boolean {
  const domain = extractEmailDomain(email);
  return domain === ALLOWED_EMAIL_DOMAIN;
}
