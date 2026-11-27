import type { Request } from 'express';
import type { UserProfile } from './user-profile.interface.js';

export interface AuthenticatedRequest extends Request {
  authUser: UserProfile;
}
