import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { AuthRequest } from '../types/express';
import { jsonError } from '../utils/httpJson';
import logger from '../logger';
import { jwtVerifyOptions } from '../auth/jwtClaims';
import { isUserBlocked } from './blockedUserCache';

const auth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      jsonError(res, req, 401, 'No token, authorization denied');
      return;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string, jwtVerifyOptions()) as {
      userId: number;
    };

    if (await isUserBlocked(decoded.userId)) {
      jsonError(res, req, 403, 'Обліковий запис заблоковано');
      return;
    }

    req.userId = decoded.userId;
    next();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.debug(`Auth verification failed: ${message}`);
    jsonError(res, req, 401, 'Token is not valid');
  }
};

export default auth;
