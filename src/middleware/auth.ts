import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

export async function verifyFirebaseBearerToken(authHeader?: string): Promise<DecodedIdToken | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    return null;
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      code: 'UNAUTHORIZED',
      message: 'Authentication is required for this protected request.'
    });
  }

  const decoded = await verifyFirebaseBearerToken(authHeader);
  if (!decoded) {
    return res.status(401).json({
      code: 'UNAUTHORIZED',
      message: 'Authentication token is invalid or expired.'
    });
  }

  req.user = decoded;
  return next();
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const decoded = await verifyFirebaseBearerToken(req.headers.authorization);
  if (decoded) {
    req.user = decoded;
  }
  return next();
};
