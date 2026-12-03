// What a new comment must look like. New to Zod? See docs/help/validation.md

import { z } from 'zod';

const bodySchema = z
  .string()
  .trim()
  .min(1, 'Write a comment first.')
  .max(1000, 'Comments can be at most 1000 characters.');

export const createCommentSchema = z.object({
  body: bodySchema,
  parentId: z.number().int().positive().optional(),
});

export const updateCommentSchema = z.object({ body: bodySchema });
