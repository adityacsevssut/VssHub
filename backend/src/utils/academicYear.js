const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

/**
 * Dynamically calculates a student's current academic year label from admissionYear & passoutYear.
 * Follows the Indian academic calendar (new session starts in July / month index 6).
 */
export function computeStudentYearLabel({
  admissionYear,
  passoutYear,
  fallbackYear = '',
  now = new Date(),
} = {}) {
  const adm = Number(admissionYear);
  const pass = Number(passoutYear);
  if (!Number.isInteger(adm) || !Number.isInteger(pass) || pass < adm) {
    return String(fallbackYear || '').trim();
  }

  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0 = Jan, 6 = July
  const academicStartYear = currentMonth >= 6 ? currentYear : currentYear - 1;

  if (currentYear > pass || (currentYear === pass && currentMonth >= 6)) {
    return `Graduated (${pass})`;
  }
  if (academicStartYear < adm) {
    return `Incoming (${adm}–${pass})`;
  }

  const totalYears = Math.max(1, pass - adm);
  const yearNumber = Math.min(totalYears, Math.max(1, academicStartYear - adm + 1));
  const ordinal = ORDINALS[yearNumber - 1] || `${yearNumber}th`;
  return `${ordinal} Year`;
}

export function formatExperienceLabel(yearsOfExperience) {
  if (
    yearsOfExperience === null ||
    yearsOfExperience === undefined ||
    yearsOfExperience === ''
  ) {
    return '';
  }
  const num = Number(yearsOfExperience);
  if (!Number.isFinite(num) || num < 0) return '';
  if (num === 0) return 'Fresher';
  const clean = Number.isInteger(num) ? String(num) : num.toFixed(1).replace(/\.0$/, '');
  return `${clean} ${num === 1 ? 'yr' : 'yrs'} exp`;
}

export const DEFAULT_USER_ORGANIZATION = 'Fyvora Technology';
export const GOVT_ID_TYPES = Object.freeze(['Aadhaar', 'Voter ID', 'Driving Licence']);
