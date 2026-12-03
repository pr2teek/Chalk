// Addresses under /api/me: the logged-in user's own account.

import { Router } from 'express';
import { requireSignIn } from '../middleware/requireSignIn.js';
import { authLimiter } from '../middleware/rateLimits.js';
import { uploadPhoto } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema } from '../schemas/auth.js';
import { updateMeSchema } from '../schemas/users.js';
import {
  changeAvatar,
  changePassword,
  getMe,
  getMyNotifications,
  pinPost,
  readMyNotifications,
  removeAvatar,
  unpinPost,
  updateMe,
} from '../controllers/me.js';
import { getMyBookmarks } from '../controllers/posts.js';

const router = Router();

router.get('/', requireSignIn, getMe);
router.patch('/', requireSignIn, validate(updateMeSchema), updateMe);
router.put('/avatar', requireSignIn, uploadPhoto, changeAvatar);
router.delete('/avatar', requireSignIn, removeAvatar);
router.put('/password', requireSignIn, authLimiter, validate(changePasswordSchema), changePassword);
router.get('/bookmarks', requireSignIn, getMyBookmarks);
router.get('/notifications', requireSignIn, getMyNotifications);
router.put('/notifications/read', requireSignIn, readMyNotifications);
router.put('/pinned-post', requireSignIn, pinPost);
router.delete('/pinned-post', requireSignIn, unpinPost);

export default router;
