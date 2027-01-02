import {
  CUSTOM_DOMAIN_TO_CATEGORY,
  CUSTOM_SKILL_PATTERNS,
  CUSTOM_SKILL_TO_CATEGORY,
  FREELANCER_DOMAIN_OPTIONS,
} from '@/data/categories';

export function resolveCustomDomainId(rawDomain = '') {
  const key = String(rawDomain || '').trim().toLowerCase();
  if (!key) return '';
  if (CUSTOM_DOMAIN_TO_CATEGORY[key]) return CUSTOM_DOMAIN_TO_CATEGORY[key];
  if (key.includes('graphic') || key.includes('resume')) return 'graphic-design';
  if (key.includes('ai') || key.includes('ml') || key.includes('machine learning') || key.includes('llm') || key.includes('nlp')) {
    return 'ai-models';
  }
  if (key.includes('web') || key.includes('frontend')) {
    return 'website-design';
  }
  if (key.includes('video')) return 'video-editing';
  return '';
}

export function getFreelancerDomainOption(rawDomain = '') {
  const id = resolveCustomDomainId(rawDomain);
  return FREELANCER_DOMAIN_OPTIONS.find((opt) => opt.id === id) || null;
}

/** Resolve normalized custom template categories & multi-value core skills for any freelancer. */
export function getFreelancerCustomMeta(freelancer) {
  if (!freelancer) return { categories: [], coreSkills: [] };
  const coreSet = new Set(
    Array.isArray(freelancer.customCoreSkills)
      ? freelancer.customCoreSkills.filter(Boolean)
      : []
  );
  const catSet = new Set(
    Array.isArray(freelancer.customCategories)
      ? freelancer.customCategories.filter(Boolean)
      : []
  );

  // Fallback keyword inference only when a stored profile lacks explicit custom tags
  if (coreSet.size === 0 && catSet.size === 0) {
    const searchable = [
      freelancer.domain,
      freelancer.role,
      freelancer.specialistIn,
      ...(Array.isArray(freelancer.skills) ? freelancer.skills : []),
    ]
      .filter(Boolean)
      .join(' ');
    CUSTOM_SKILL_PATTERNS.forEach(([regex, skillLabel]) => {
      if (regex.test(searchable)) {
        coreSet.add(skillLabel);
      }
    });
    if (/graphic|poster|logo|ppt|design/i.test(searchable)) {
      catSet.add('graphic-design');
    }
    if (/web|frontend|portfolio|full[\s-]*stack|mern|pern/i.test(searchable)) {
      catSet.add('website-design');
    }
    if (/video|reel|editor/i.test(searchable)) {
      catSet.add('video-editing');
    }
    if (/\bai\b|\bml\b|machine learning|deep learning|llm|rag|chatbot|neural|nlp|computer vision/i.test(searchable)) {
      catSet.add('ai-models');
    }
  }

  const domainCatId =
    CUSTOM_DOMAIN_TO_CATEGORY[
      String(freelancer.domain || '').trim().toLowerCase()
    ];
  if (domainCatId) catSet.add(domainCatId);

  coreSet.forEach((skillLabel) => {
    const mappedCat = CUSTOM_SKILL_TO_CATEGORY[skillLabel];
    if (mappedCat) catSet.add(mappedCat);
  });

  return {
    categories: Array.from(catSet),
    coreSkills: Array.from(coreSet),
  };
}

/** Split combined university/campus and response-time text into separate display values. */
export function parseHostelInfo(hostelValue = '') {
  const [hall = '', reply = ''] = hostelValue.split('•').map((s) => s.trim());
  const responseTime = reply
    .replace(/^Replies in\s*/i, '')
    .replace(/(\d+)\s*m$/i, '$1 mins');
  return {
    hall: hall || 'University Campus',
    responseTime: responseTime || null,
  };
}

/** Format a raw or email-derived display name into clean title-cased words. */
export function formatStudentName(raw = '') {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
}

/** Normalize user-entered portfolio URLs while blocking unsafe URI schemes. */
export function normalizePortfolioUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return '';
  return `https://${trimmed}`;
}

/** Normalize Telegram handle or link cleanly while blocking unsafe URI schemes. */
export function normalizeTelegramUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('@')) {
    return `https://t.me/${trimmed.slice(1)}`;
  }
  return normalizePortfolioUrl(trimmed);
}

/** Validate a LinkedIn personal profile URL (e.g. https://www.linkedin.com/in/aditya). */
export function isValidLinkedInUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return true;
  try {
    const candidate = /^https?:\/\//i.test(val) ? val : `https://${val}`;
    const parsed = new URL(candidate);
    if (!['https:', 'http:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'linkedin.com' && host !== 'www.linkedin.com') return false;
    return /^\/in\/[a-zA-Z0-9][a-zA-Z0-9._-]{1,99}\/?$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

/** Validate a Telegram profile URL or @handle (e.g. https://t.me/aditya123 or @aditya123). */
export function isValidTelegramUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return true;
  try {
    const normalized = val.startsWith('@')
      ? `https://t.me/${val.slice(1)}`
      : /^https?:\/\//i.test(val)
        ? val
        : `https://${val}`;
    const parsed = new URL(normalized);
    if (!['https:', 'http:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (host !== 't.me' && host !== 'www.t.me' && host !== 'telegram.me') {
      return false;
    }
    return /^\/[a-zA-Z0-9_]{3,32}\/?$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

const DOMAIN_PORTRAIT_MAP = {
  'website-design': '/images/freelancers/aarav-behera.jpg',
  'graphic-design': '/images/freelancers/ananya-panda.jpg',
  'video-editing': '/images/freelancers/karan-malhotra.jpg',
  'ai-models': '/images/freelancers/priya-sharma.jpg',
};

const DOMAIN_THUMBNAIL_MAP = {
  'website-design': '/images/categories/cat-custom-web.jpg',
  'graphic-design': '/images/categories/cat-custom-gd.jpg',
  'video-editing': '/images/categories/cat-custom-video.jpg',
  'ai-models': '/images/categories/cat-custom-ai.jpg',
};

/** Resolve a 16:10 service card thumbnail image path (custom upload or domain showcase fallback). */
export function resolveFreelancerThumbnail(freelancer = {}) {
  const explicit = String(freelancer?.thumbnailUrl || freelancer?.thumbnail || '').trim();
  if (
    explicit &&
    (explicit.startsWith('/') ||
      /^https?:\/\//i.test(explicit) ||
      /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(explicit))
  ) {
    return explicit;
  }
  const domainKey = resolveCustomDomainId(freelancer?.domain || '');
  if (domainKey && DOMAIN_THUMBNAIL_MAP[domainKey]) {
    return DOMAIN_THUMBNAIL_MAP[domainKey];
  }
  return '/images/categories/cat-custom-gd.jpg';
}

/** Resolve a portrait image path for any seeded or newly registered freelancer. */
export function resolveFreelancerPortrait(freelancer = {}) {
  const explicit = String(freelancer?.avatar || '').trim();
  if (
    explicit &&
    (explicit.startsWith('/') ||
      /^https?:\/\//i.test(explicit) ||
      /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(explicit))
  ) {
    return explicit;
  }
  const domainKey = resolveCustomDomainId(freelancer?.domain || '');
  if (domainKey && DOMAIN_PORTRAIT_MAP[domainKey]) {
    return DOMAIN_PORTRAIT_MAP[domainKey];
  }
  return '/images/freelancers/rohan-das.jpg';
}

/**
 * Compress an uploaded portrait, banner, ID card, or thumbnail into a minimal yet crisp
 * WebP (or JPEG fallback) sized for sharp 2x Retina display on cards and details pages.
 */
export function compressProfileImageFile(
  file,
  {
    maxWidth = 720,
    maxHeight = 900,
    targetBytes = 110 * 1024,
    maxHardBytes = 150 * 1024,
  } = {}
) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpe?g|webp)$/i.test(file.type || '')) {
      reject(new Error('Please choose a JPG, PNG, or WebP image file.'));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error('Image must be smaller than 15 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Could not read image contents.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const iw = img.naturalWidth || maxWidth;
        const ih = img.naturalHeight || maxHeight;

        const estimateBytes = (dataUrl) => {
          const base64 = dataUrl.split(',')[1] || '';
          return Math.round((base64.length * 3) / 4);
        };

        const renderAt = (w, h, mimeType, quality) => {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return src;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          return canvas.toDataURL(mimeType, quality);
        };

        // Prefer WebP for dramatically smaller crisp images; fall back to JPEG if unsupported
        const probeCanvas = document.createElement('canvas');
        probeCanvas.width = 4;
        probeCanvas.height = 4;
        const supportsWebp = probeCanvas
          .toDataURL('image/webp', 0.85)
          .startsWith('data:image/webp');
        const mimeType = supportsWebp ? 'image/webp' : 'image/jpeg';
        const format = supportsWebp ? 'WebP' : 'JPEG';

        const baseScale = Math.min(1, maxWidth / iw, maxHeight / ih);
        let best = {
          dataUrl: '',
          sizeBytes: Infinity,
          width: Math.max(1, Math.round(iw * baseScale)),
          height: Math.max(1, Math.round(ih * baseScale)),
        };

        // Prioritize crisp resolution & clean visual quality before trimming slightly
        const dimensionsPass = [baseScale, baseScale * 0.9, baseScale * 0.8];
        const qualities = [0.86, 0.82, 0.78, 0.74, 0.70, 0.66];

        for (const s of dimensionsPass) {
          const w = Math.max(1, Math.round(iw * s));
          const h = Math.max(1, Math.round(ih * s));
          for (const q of qualities) {
            const candidate = renderAt(w, h, mimeType, q);
            const bytes = estimateBytes(candidate);
            if (bytes < best.sizeBytes) {
              best = { dataUrl: candidate, sizeBytes: bytes, width: w, height: h };
            }
            if (bytes <= targetBytes) {
              resolve({ dataUrl: candidate, sizeBytes: bytes, format, mimeType, width: w, height: h });
              return;
            }
          }
        }

        // Gentle fallback passes that preserve visual sharpness on busy photos
        if (best.sizeBytes > maxHardBytes) {
          const fallbackPasses = [
            { s: baseScale * 0.76, q: 0.64 },
            { s: baseScale * 0.72, q: 0.6 },
          ];
          for (const step of fallbackPasses) {
            const w = Math.max(1, Math.round(iw * step.s));
            const h = Math.max(1, Math.round(ih * step.s));
            const candidate = renderAt(w, h, mimeType, step.q);
            const bytes = estimateBytes(candidate);
            if (bytes < best.sizeBytes) {
              best = { dataUrl: candidate, sizeBytes: bytes, width: w, height: h };
            }
            if (bytes <= maxHardBytes) break;
          }
        }

        if (best.sizeBytes > maxHardBytes) {
          const limitKB = Math.round(maxHardBytes / 1024);
          reject(
            new Error(
              `Image could not stay clear under ${limitKB} KB. Please choose a simpler JPG or WebP image.`
            )
          );
          return;
        }

        resolve({ ...best, format, mimeType });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export async function resizeProfileImageFile(file, options = {}) {
  const result = await compressProfileImageFile(file, options);
  return result.dataUrl;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatMonthYear(value) {
  const m = String(value || '').match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (!m) return String(value || '');
  return `${MONTH_NAMES[Number(m[2]) - 1]} ${m[1]}`;
}

export function formatWorkExperiencePeriod(exp) {
  if (!exp || !exp.startDate) return '';
  const start = formatMonthYear(exp.startDate);
  if (exp.isCurrent) return `${start} – Present`;
  if (exp.endDate) return `${start} – ${formatMonthYear(exp.endDate)}`;
  return start;
}

/** Build a normalized freelancer card entry from registration details (Completed count & ratings remain system-managed). */
export function buildFreelancerProfile({
  id,
  ownerEmail = '',
  name,
  college,
  branch,
  role,
  domain = '',
  specialistIn = '',
  customCoreSkills = [],
  customCategories = [],
  portfolioUrl = '',
  telegramUrl = '',
  linkedinUrl = '',
  avatar = '',
  thumbnail = '',
  status = 'On Campus',
  responseTime = '~15m',
  startingPrice = '99',
  bio,
  skills = [],
  workExperiences = [],
  projects = 0,
  rating = 5.0,
  kudos = 0,
}) {
  const collegeLabel = college?.trim() || 'University Campus';
  const roleLabel = role?.trim() || 'Student Freelancer';
  const branchLabel = branch || '3rd Year CSE';
  const cleanSkills = skills.map((s) => s.trim()).filter(Boolean).slice(0, 5);
  const cleanCoreSkills = Array.from(
    new Set((customCoreSkills || []).map((s) => String(s).trim()).filter(Boolean))
  );
  const derivedCategories = new Set(customCategories || []);
  const explicitDomainCatId =
    CUSTOM_DOMAIN_TO_CATEGORY[String(domain || '').trim().toLowerCase()];
  if (explicitDomainCatId) derivedCategories.add(explicitDomainCatId);
  cleanCoreSkills.forEach((s) => {
    const mappedCat = CUSTOM_SKILL_TO_CATEGORY[s];
    if (mappedCat) derivedCategories.add(mappedCat);
  });
  const cleanWorkExperiences = Array.isArray(workExperiences)
    ? workExperiences
        .filter((w) => w && String(w.role || '').trim())
        .map((w) => ({
          positionType: w.positionType === 'Job' ? 'Job' : 'Internship',
          role: String(w.role).trim(),
          company: String(w.company || '').trim(),
          startDate: String(w.startDate || '').trim(),
          isCurrent: Boolean(w.isCurrent),
          endDate: w.isCurrent ? null : w.endDate ? String(w.endDate).trim() : null,
        }))
    : [];
  const costDigits = String(startingPrice || '99').replace(/\D/g, '') || '99';
  const domainLabel = domain?.trim() || roleLabel;
  const specialistLabel =
    specialistIn?.trim() ||
    (cleanCoreSkills.length > 0
      ? cleanCoreSkills.slice(0, 3).join(', ')
      : cleanSkills.slice(0, 2).join(', ')) ||
    roleLabel;
  return {
    id: id || `f-${Date.now()}`,
    ownerEmail: ownerEmail.trim().toLowerCase(),
    name: name?.trim() || 'University Student',
    role: roleLabel,
    domain: domainLabel,
    specialistIn: specialistLabel,
    customCategories: Array.from(derivedCategories),
    customCoreSkills: cleanCoreSkills,
    portfolioUrl: normalizePortfolioUrl(portfolioUrl),
    telegramUrl: normalizeTelegramUrl(telegramUrl),
    linkedinUrl: normalizePortfolioUrl(linkedinUrl),
    branch: branchLabel,
    college: collegeLabel,
    hostel: `${collegeLabel} • Replies in ${responseTime || '~15m'}`,
    status: status || 'On Campus',
    price: `₹${costDigits}`,
    lowestProjectCost: Number(costDigits),
    rating,
    projects,
    kudos,
    skills: cleanSkills.length > 0 ? cleanSkills : [roleLabel],
    workExperiences: cleanWorkExperiences,
    bio:
      bio?.trim() ||
      `Student creator from ${branchLabel} at ${collegeLabel}.`,
    avatar: resolveFreelancerPortrait({
      id,
      domain: domainLabel,
      avatar,
    }),
    thumbnail: resolveFreelancerThumbnail({
      domain: domainLabel,
      thumbnail,
    }),
    thumbnailUrl: resolveFreelancerThumbnail({
      domain: domainLabel,
      thumbnail,
    }),
  };
}

export const DEFAULT_USER_ORGANIZATION = 'Fyvora Technology';
export const GOVT_ID_TYPES = ['Aadhaar', 'Voter ID', 'Driving Licence'];

const ACADEMIC_ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

/**
 * Dynamically calculates a student's current academic year from admissionYear & passoutYear.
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
  const currentMonth = now.getMonth();
  const academicStartYear = currentMonth >= 6 ? currentYear : currentYear - 1;

  if (currentYear > pass || (currentYear === pass && currentMonth >= 6)) {
    return `Graduated (${pass})`;
  }
  if (academicStartYear < adm) {
    return `Incoming (${adm}–${pass})`;
  }

  const totalYears = Math.max(1, pass - adm);
  const yearNumber = Math.min(totalYears, Math.max(1, academicStartYear - adm + 1));
  const ordinal = ACADEMIC_ORDINALS[yearNumber - 1] || `${yearNumber}th`;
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
