import { store } from '../config/store.js';
import { hashAccessToken, verifyAdminToken } from '../utils/security.js';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export async function requireAdmin(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Administrator authentication is required.',
      });
    }

    let payload;
    try {
      payload = verifyAdminToken(token);
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired administrator session. Please sign in again.',
      });
    }

    if (!payload?.sub || !['admin', 'super_admin'].includes(payload.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient privileges for administrator access.',
      });
    }

    const admin = await store.findAdminById(payload.sub);
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Administrator account no longer exists.',
      });
    }

    req.admin = {
      id: String(admin._id),
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.admin || !allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.',
      });
    }
    next();
  };
}

export async function requireParticipant(req, res, next) {
  try {
    const rawToken = extractBearerToken(req);
    if (!rawToken) {
      return res.status(401).json({
        success: false,
        message: 'Participant session token is required.',
      });
    }

    const tokenHash = hashAccessToken(rawToken);
    const participant = await store.findParticipantByTokenHash(tokenHash);
    if (!participant) {
      return res.status(401).json({
        success: false,
        message: 'Invalid participant session token. Please restore your session.',
      });
    }

    req.participant = participant;
    next();
  } catch (err) {
    next(err);
  }
}

export function errorHandler(err, _req, res, _next) {
  console.error('[API Error]', err);
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: err.message || 'A duplicate record already exists.',
    });
  }
  const status = err?.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: status < 500 ? err.message : 'An internal server error occurred. Please try again.',
  });
}
