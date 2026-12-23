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
  if (key.includes('web') || key.includes('frontend') || key.includes('ai & data')) {
    return 'website-design';
  }
  if (key.includes('video')) return 'video-editing';
  if (key.includes('mentor') || key.includes('placement')) {
    return 'placement-mentorship';
  }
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
    if (/mentor|placement|career|guidance/i.test(searchable)) {
      catSet.add('placement-mentorship');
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

const SEED_PORTRAIT_MAP = {
  'f-aarav-behera': '/images/freelancers/aarav-behera.jpg',
  'f-ananya-panda': '/images/freelancers/ananya-panda.jpg',
  'f-rohan-das': '/images/freelancers/rohan-das.jpg',
  'f-sneha-nair': '/images/freelancers/sneha-nair.jpg',
  'f-karan-malhotra': '/images/freelancers/karan-malhotra.jpg',
  'f-priya-sharma': '/images/freelancers/priya-sharma.jpg',
  'f-vikram-joshi': '/images/freelancers/vikram-joshi.jpg',
};

const DOMAIN_PORTRAIT_MAP = {
  'website-design': '/images/freelancers/aarav-behera.jpg',
  'graphic-design': '/images/freelancers/ananya-panda.jpg',
  'video-editing': '/images/freelancers/karan-malhotra.jpg',
  'placement-mentorship': '/images/freelancers/priya-sharma.jpg',
};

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
  if (freelancer?.id && SEED_PORTRAIT_MAP[freelancer.id]) {
    return SEED_PORTRAIT_MAP[freelancer.id];
  }
  const domainKey = resolveCustomDomainId(freelancer?.domain || '');
  if (domainKey && DOMAIN_PORTRAIT_MAP[domainKey]) {
    return DOMAIN_PORTRAIT_MAP[domainKey];
  }
  return '/images/freelancers/rohan-das.jpg';
}

/** Resize an uploaded portrait image file cleanly into a compact Data URL for card & profile preview. */
export function resizeProfileImageFile(
  file,
  { maxWidth = 600, maxHeight = 750, quality = 0.84 } = {}
) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpe?g|webp)$/i.test(file.type || '')) {
      reject(new Error('Please choose a JPG, PNG, or WebP image file.'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Image must be smaller than 10 MB.'));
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
        const scale = Math.min(
          1,
          maxWidth / (img.naturalWidth || maxWidth),
          maxHeight / (img.naturalHeight || maxHeight)
        );
        const w = Math.max(1, Math.round((img.naturalWidth || maxWidth) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || maxHeight) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/** Build a normalized freelancer card entry from registration details (Rank & Completed remain system-managed). */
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
  status = 'On Campus',
  responseTime = '~15m',
  startingPrice = '99',
  bio,
  skills = [],
  achievements = [],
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
  const cleanAchievements = achievements
    .map((a) => a.trim())
    .filter(Boolean)
    .slice(0, 5);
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
    achievements: cleanAchievements,
    bio:
      bio?.trim() ||
      `Student creator from ${branchLabel} at ${collegeLabel}.`,
    avatar: resolveFreelancerPortrait({
      id,
      domain: domainLabel,
      avatar,
    }),
  };
}
