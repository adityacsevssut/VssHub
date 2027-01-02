import crypto from 'node:crypto';
import { withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import {
  PasswordResetOtpModel,
  RefreshTokenModel,
  UserModel,
} from '../models/index.js';
import AppError from '../utils/AppError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import {
  generateOpaqueRefreshToken,
  generateOtpCode,
  generateResetToken,
  hashOpaqueToken,
  hashOtpCode,
  signAccessToken,
  timingSafeEqualStrings,
} from '../utils/tokens.js';
import {
  isEmailProviderConfigured,
  sendPasswordResetOtpEmail,
} from './email.service.js';
import { isDeveloperEmail } from '../middlewares/auth.middleware.js';
import { verifySupabaseGoogleToken } from './supabaseAuth.service.js';
import {
  DEFAULT_USER_ORGANIZATION,
  computeStudentYearLabel,
  formatExperienceLabel,
} from '../utils/academicYear.js';

const LOCK_AFTER_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const RESET_TOKEN_TTL_MINUTES = 10;

const GENERIC_OTP_SENT_MESSAGE =
  'If an account exists for this email, a 6-digit OTP has been sent.';

function cleanIp(ipAddress) {
  if (!ipAddress || typeof ipAddress !== 'string') return null;
  const trimmed = ipAddress.trim();
  return trimmed ? trimmed.slice(0, 64) : null;
}

export function serializeUser(row) {
  if (!row) return null;
  const isStudentFlag =
    row.is_student === true
      ? true
      : row.is_student === false
        ? false
        : null;
  const admissionYear =
    row.admission_year !== null && row.admission_year !== undefined
      ? Number(row.admission_year)
      : null;
  const passoutYear =
    row.passout_year !== null && row.passout_year !== undefined
      ? Number(row.passout_year)
      : null;
  const year = isStudentFlag === false
    ? ''
    : computeStudentYearLabel({
        admissionYear,
        passoutYear,
        fallbackYear: row.year_of_study || '',
      });
  const branch = row.branch || '';
  const yearBranch = isStudentFlag === false
    ? ''
    : [year, branch].filter(Boolean).join(' ');
  const organizationName =
    isStudentFlag === false
      ? String(row.organization_name || '').trim() || DEFAULT_USER_ORGANIZATION
      : '';
  const yearsOfExperience =
    isStudentFlag === false &&
    row.years_of_experience !== null &&
    row.years_of_experience !== undefined
      ? Number(row.years_of_experience)
      : null;
  const experienceLabel =
    isStudentFlag === false ? formatExperienceLabel(yearsOfExperience) : '';

  return {
    id: row.id,
    email: row.email,
    name: row.full_name,
    fullName: row.full_name,
    role: row.role,
    ambassadorCollege: row.ambassador_college || '',
    isStudent: isStudentFlag,
    hasStudentId: Boolean(row.has_student_id),
    govtIdType: row.govt_id_type || '',
    isDeveloper: isDeveloperEmail(row.email),
    stream: row.stream || '',
    college: row.college || '',
    branch,
    year,
    yearOfStudy: year,
    admissionYear,
    passoutYear,
    yearBranch,
    organizationName,
    yearsOfExperience,
    experienceLabel,
    avatar: row.avatar_url || '',
    avatarUrl: row.avatar_url || '',
    authProvider: row.auth_provider || 'google',
    hasPassword: Boolean(row.has_password),
    isEmailVerified: Boolean(row.is_email_verified),
    studentCompleted: Boolean(row.student_completed),
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

async function issueSession({ user, userAgent = null, ipAddress = null, familyId = null, client = null }) {
  const accessToken = signAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
    tokenVersion: user.token_version ?? 0,
  });

  const refresh = generateOpaqueRefreshToken();
  const activeFamilyId = familyId || crypto.randomUUID();
  const tokenRecord = await RefreshTokenModel.create(
    {
      userId: user.id,
      tokenHash: refresh.tokenHash,
      familyId: activeFamilyId,
      userAgent: userAgent ? String(userAgent).slice(0, 500) : null,
      ipAddress: cleanIp(ipAddress),
      expiresAt: refresh.expiresAt,
    },
    client
  );

  return {
    accessToken,
    refreshToken: refresh.rawToken,
    refreshRecord: tokenRecord,
  };
}

const AuthService = {
  async loginWithGoogle({ supabaseAccessToken, accountType, userAgent, ipAddress }) {
    const googleProfile = await verifySupabaseGoogleToken(supabaseAccessToken);

    const user = await UserModel.upsertGoogleUser({
      ...googleProfile,
      accountType: accountType || null,
    });
    if (!user.is_active) {
      throw new AppError(
        'Your account has been deactivated. Contact support for help.',
        403,
        'ACCOUNT_INACTIVE'
      );
    }

    const session = await issueSession({ user, userAgent, ipAddress });
    return {
      user: serializeUser(user),
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    };
  },

  async loginWithPassword({ email, password, accountType, userAgent, ipAddress }) {
    const user = await UserModel.findByEmail(email);

    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.is_active) {
      throw new AppError(
        'Your account has been deactivated. Contact support for help.',
        403,
        'ACCOUNT_INACTIVE'
      );
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      throw new AppError(
        'Account is temporarily locked after too many failed attempts. Please try again later or reset your password.',
        423,
        'ACCOUNT_LOCKED'
      );
    }

    if (!user.password_hash) {
      throw new AppError(
        'Password login is not set up for this account yet. Use Login with Google or click Forgot Password to set one via email OTP.',
        401,
        'PASSWORD_NOT_SET'
      );
    }

    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) {
      await UserModel.recordLoginFailure(user.id, {
        lockAfterAttempts: LOCK_AFTER_ATTEMPTS,
        lockMinutes: LOCK_MINUTES,
      });
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    let updatedUser = await UserModel.recordLoginSuccess(user.id);
    if (
      !updatedUser.student_completed &&
      updatedUser.role !== 'ambassador' &&
      updatedUser.role !== 'co_developer' &&
      updatedUser.role !== 'manager' &&
      (accountType === 'student' || accountType === 'user')
    ) {
      const patched = await UserModel.setIsStudentIfIncomplete(
        updatedUser.id,
        accountType === 'student'
      );
      if (patched) updatedUser = patched;
    }
    const session = await issueSession({ user: updatedUser, userAgent, ipAddress });

    return {
      user: serializeUser(updatedUser),
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    };
  },

  async refreshSession({ rawRefreshToken, userAgent, ipAddress }) {
    if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
      throw new AppError('Refresh token missing. Please log in again.', 401, 'REFRESH_MISSING');
    }

    const incomingHash = hashOpaqueToken(rawRefreshToken);

    const outcome = await withTransaction(async (client) => {
      const existing = await RefreshTokenModel.findByHashForUpdate(incomingHash, client);
      if (!existing) {
        return { error: new AppError('Invalid session. Please log in again.', 401, 'REFRESH_INVALID') };
      }

      if (existing.revoked_at) {
        // Reuse detection: revoke the entire token family immediately
        await RefreshTokenModel.revokeFamily(existing.family_id, client);
        return {
          error: new AppError(
            'Session expired for security reasons. Please log in again.',
            401,
            'REFRESH_REUSED'
          ),
        };
      }

      if (new Date(existing.expires_at) <= new Date()) {
        await RefreshTokenModel.revokeFamily(existing.family_id, client);
        return { error: new AppError('Session expired. Please log in again.', 401, 'REFRESH_EXPIRED') };
      }

      const { rows } = await client.query(
        `SELECT id, email, full_name, role, ambassador_college, is_student,
                (student_id_storage_path IS NOT NULL) AS has_student_id,
                govt_id_type,
                stream, college, branch, year_of_study, admission_year, passout_year,
                organization_name, years_of_experience,
                auth_provider, avatar_url, student_completed,
                (password_hash IS NOT NULL) AS has_password,
                is_email_verified, is_active, token_version,
                last_login_at, created_at, updated_at
         FROM users
         WHERE id = $1
         LIMIT 1`,
        [existing.user_id]
      );
      const user = rows[0];
      if (!user || !user.is_active) {
        await RefreshTokenModel.revokeFamily(existing.family_id, client);
        return { error: new AppError('Account is inactive or unavailable.', 401, 'AUTH_INVALID') };
      }

      const session = await issueSession({
        user,
        userAgent,
        ipAddress,
        familyId: existing.family_id,
        client,
      });

      await RefreshTokenModel.markReplaced(
        { id: existing.id, replacedBy: session.refreshRecord.id },
        client
      );

      return {
        user: serializeUser(user),
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      };
    });

    if (outcome.error) {
      throw outcome.error;
    }
    return outcome;
  },

  async logout({ rawRefreshToken }) {
    if (!rawRefreshToken) return;
    await RefreshTokenModel.revokeByHash(hashOpaqueToken(rawRefreshToken));
  },

  async logoutAll({ userId }) {
    await withTransaction(async (client) => {
      await UserModel.incrementTokenVersion(userId, client);
      await RefreshTokenModel.revokeAllForUser(userId, client);
    });
  },

  async requestPasswordResetOtp({ email, ipAddress }) {
    if (!isEmailProviderConfigured()) {
      throw new AppError(
        'Password reset is temporarily under maintenance. Please try again shortly.',
        503,
        'EMAIL_NOT_CONFIGURED'
      );
    }

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const responsePayload = {
      message: GENERIC_OTP_SENT_MESSAGE,
      expiresInMinutes: env.OTP_EXPIRES_MINUTES,
      resendCooldownSeconds: env.OTP_RESEND_COOLDOWN_SECONDS,
    };

    const user = await UserModel.findByEmail(normalizedEmail);
    // No separate sign-up: unknown emails never create an account and never leak existence
    if (!user || !user.is_active) {
      return responsePayload;
    }

    const inCooldown = await PasswordResetOtpModel.findLatestResendWindow(normalizedEmail);
    if (inCooldown) {
      return responsePayload;
    }

    const otp = generateOtpCode();
    const otpHash = hashOtpCode(normalizedEmail, otp);
    const expiresAt = new Date(Date.now() + env.OTP_EXPIRES_MINUTES * 60 * 1000);
    const resendAvailableAt = new Date(
      Date.now() + env.OTP_RESEND_COOLDOWN_SECONDS * 1000
    );

    const otpRow = await withTransaction(async (client) => {
      await PasswordResetOtpModel.invalidateOpenForUser(user.id, client);
      return PasswordResetOtpModel.create(
        {
          userId: user.id,
          email: normalizedEmail,
          otpHash,
          expiresAt,
          resendAvailableAt,
          requestedIp: cleanIp(ipAddress),
        },
        client
      );
    });

    try {
      await sendPasswordResetOtpEmail({
        to: user.email,
        fullName: user.full_name,
        otp,
        expiresMinutes: env.OTP_EXPIRES_MINUTES,
      });
    } catch (err) {
      // Consume failed row so user can retry without hitting the resend cooldown
      await PasswordResetOtpModel.markConsumed(otpRow.id);
      throw err;
    }

    return responsePayload;
  },

  async verifyPasswordResetOtp({ email, otp }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const candidateHash = hashOtpCode(normalizedEmail, otp);

    const outcome = await withTransaction(async (client) => {
      const otpRow = await PasswordResetOtpModel.findLatestOpenByEmail(normalizedEmail, client);
      if (!otpRow) {
        return {
          error: new AppError(
            'OTP is invalid or has expired. Please request a new code.',
            400,
            'INVALID_OTP'
          ),
        };
      }

      if (new Date(otpRow.expires_at) <= new Date()) {
        await PasswordResetOtpModel.markConsumed(otpRow.id, client);
        return {
          error: new AppError(
            'OTP has expired. Please request a new code.',
            400,
            'OTP_EXPIRED'
          ),
        };
      }

      if (otpRow.attempts >= otpRow.max_attempts) {
        await PasswordResetOtpModel.markConsumed(otpRow.id, client);
        return {
          error: new AppError(
            'Too many invalid attempts. Please request a new OTP.',
            429,
            'OTP_MAX_ATTEMPTS'
          ),
        };
      }

      if (!timingSafeEqualStrings(otpRow.otp_hash, candidateHash)) {
        const updated = await PasswordResetOtpModel.incrementAttempts(otpRow.id, client);
        if (updated && updated.attempts >= updated.max_attempts) {
          await PasswordResetOtpModel.markConsumed(otpRow.id, client);
          return {
            error: new AppError(
              'Too many invalid attempts. Please request a new OTP.',
              429,
              'OTP_MAX_ATTEMPTS'
            ),
          };
        }
        const remaining = updated ? updated.max_attempts - updated.attempts : 0;
        return {
          error: new AppError(
            `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
            400,
            'INVALID_OTP'
          ),
        };
      }

      const reset = generateResetToken(RESET_TOKEN_TTL_MINUTES);
      await PasswordResetOtpModel.markVerifiedWithResetToken(
        {
          id: otpRow.id,
          resetTokenHash: reset.tokenHash,
          resetTokenExpiresAt: reset.expiresAt,
        },
        client
      );

      return {
        resetToken: reset.rawToken,
        expiresInMinutes: RESET_TOKEN_TTL_MINUTES,
      };
    });

    if (outcome.error) {
      throw outcome.error;
    }
    return outcome;
  },

  async resetPasswordWithToken({ email, resetToken, newPassword }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const tokenHash = hashOpaqueToken(resetToken);
    const passwordHash = await hashPassword(newPassword);

    const outcome = await withTransaction(async (client) => {
      const otpRow = await PasswordResetOtpModel.findValidByResetTokenHash(
        normalizedEmail,
        tokenHash,
        client
      );
      if (!otpRow) {
        return {
          error: new AppError(
            'Reset session is invalid or expired. Please verify a new OTP.',
            400,
            'INVALID_RESET_TOKEN'
          ),
        };
      }

      const updatedUser = await UserModel.updatePasswordAndRevokeSessions(
        client,
        otpRow.user_id,
        passwordHash
      );
      await RefreshTokenModel.revokeAllForUser(otpRow.user_id, client);
      await PasswordResetOtpModel.markConsumed(otpRow.id, client);

      return { user: serializeUser(updatedUser) };
    });

    if (outcome.error) {
      throw outcome.error;
    }
    return outcome;
  },

  async setInitialPassword({ userId, newPassword }) {
    const existing = await UserModel.findById(userId);
    if (!existing || !existing.is_active) {
      throw new AppError('Account not found.', 404, 'USER_NOT_FOUND');
    }
    if (existing.has_password) {
      throw new AppError(
        'A password is already set for this account. Use Forgot Password if you need to change it.',
        409,
        'PASSWORD_ALREADY_SET'
      );
    }

    const passwordHash = await hashPassword(newPassword);
    const updated = await UserModel.setInitialPassword(userId, passwordHash);
    if (!updated) {
      throw new AppError(
        'A password is already set for this account. Use Forgot Password if you need to change it.',
        409,
        'PASSWORD_ALREADY_SET'
      );
    }
    return serializeUser(updated);
  },

  async getCurrentUser(userId) {
    const user = await UserModel.findById(userId);
    if (!user || !user.is_active) {
      throw new AppError('Account not found.', 404, 'USER_NOT_FOUND');
    }
    return serializeUser(user);
  },

  async updateCurrentUserProfile(userId, payload) {
    const existing = await UserModel.findById(userId);
    if (!existing || !existing.is_active) {
      throw new AppError('Account not found.', 404, 'USER_NOT_FOUND');
    }

    const nextIsStudent =
      payload.isStudent !== undefined ? Boolean(payload.isStudent) : existing.is_student;

    if (nextIsStudent === false) {
      const nextName = String(payload.name ?? existing.full_name ?? '').trim();
      if (nextName.length < 2) {
        throw new AppError('Please enter your full name.', 400, 'NAME_REQUIRED');
      }
      const nextOrg =
        String(payload.organizationName ?? existing.organization_name ?? '').trim() ||
        DEFAULT_USER_ORGANIZATION;
      const rawExp =
        payload.yearsOfExperience !== undefined
          ? payload.yearsOfExperience
          : existing.years_of_experience ?? 0;
      const nextExp = Number(rawExp);
      if (!Number.isFinite(nextExp) || nextExp < 0 || nextExp > 60) {
        throw new AppError(
          'Years of experience must be between 0 and 60.',
          400,
          'INVALID_EXPERIENCE'
        );
      }
      const updated = await UserModel.updateProfile(userId, {
        fullName: nextName,
        isStudent: false,
        organizationName: nextOrg,
        yearsOfExperience: nextExp,
        studentCompleted: true,
      });
      return serializeUser(updated);
    }

    if (nextIsStudent === true) {
      const nextStream = String(payload.stream ?? existing.stream ?? '').trim();
      const nextCollege = String(payload.college ?? existing.college ?? '').trim();
      const nextBranch = String(payload.branch ?? existing.branch ?? '').trim();
      const nextAdm =
        payload.admissionYear !== undefined
          ? Number(payload.admissionYear)
          : existing.admission_year !== null && existing.admission_year !== undefined
            ? Number(existing.admission_year)
            : null;
      const nextPass =
        payload.passoutYear !== undefined
          ? Number(payload.passoutYear)
          : existing.passout_year !== null && existing.passout_year !== undefined
            ? Number(existing.passout_year)
            : null;

      if (nextAdm !== null && nextPass !== null && nextPass < nextAdm) {
        throw new AppError(
          'Passout year must be equal to or after admission year.',
          400,
          'INVALID_YEAR_RANGE'
        );
      }

      const computedYear =
        nextAdm !== null && nextPass !== null
          ? computeStudentYearLabel({ admissionYear: nextAdm, passoutYear: nextPass })
          : '';
      const nextYear = computedYear || String(payload.year ?? existing.year_of_study ?? '').trim();

      if (!nextStream || !nextCollege || !nextBranch || !nextYear) {
        throw new AppError(
          'Please complete Stream, College Name, Branch, Admission Year, and Passout Year.',
          400,
          'STUDENT_DETAILS_REQUIRED'
        );
      }
      const updated = await UserModel.updateProfile(userId, {
        fullName: payload.name,
        isStudent: true,
        stream: nextStream,
        college: nextCollege,
        branch: nextBranch,
        yearOfStudy: nextYear,
        admissionYear: nextAdm,
        passoutYear: nextPass,
        studentCompleted: true,
      });
      return serializeUser(updated);
    }

    const updated = await UserModel.updateProfile(userId, {
      fullName: payload.name,
      stream: payload.stream,
      college: payload.college,
      branch: payload.branch,
      yearOfStudy: payload.year,
      studentCompleted: payload.studentCompleted,
    });
    return serializeUser(updated);
  },
};

export default AuthService;
