// Addresses under /api/comments. (Reading and writing comments lives under /api/posts/:id/comments.)

import { Router } from 'express';
import { requireSignIn } from '../middleware/requireSignIn.js';
import { editComment, removeComment } from '../controllers/comments.js';
import { validate } from '../middleware/validate.js';
import { updateCommentSchema } from '../schemas/comments.js';

const router = Router();

router.patch('/:id', requireSignIn, validate(updateCommentSchema), editComment);
router.delete('/:id', requireSignIn, removeComment);

export default router;
