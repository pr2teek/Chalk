// Reading, writing and deleting comments on a post.

import { readId } from '../middleware/validate.js';
import { findPostAuthorId, postExists } from '../models/posts.js';
import { createComment, deleteComment, findCommentAuthorId, findReplyParent, listComments, updateComment } from '../models/comments.js';
import { createNotification } from '../models/notifications.js';
import { canModerate } from '../models/users.js';

const POST_NOT_FOUND = { error: 'That post does not exist (or was deleted).' };

// The post id from the address, but only if that post exists. Otherwise null.
async function existingPostId(req) {
  const id = readId(req.params.id);
  if (!id || !(await postExists(id))) return null;
  return id;
}

export async function getComments(req, res) {
  const postId = await existingPostId(req);
  if (!postId) {
    return res.status(404).json(POST_NOT_FOUND);
  }
  res.json({ comments: await listComments(postId) });
}

export async function writeComment(req, res) {
  const postId = await existingPostId(req);
  if (!postId) {
    return res.status(404).json(POST_NOT_FOUND);
  }
  const parentId = req.body.parentId ?? null;
  if (parentId && !(await findReplyParent(postId, parentId))) {
    return res.status(400).json({ error: 'Replies must be to a top-level comment on this post.' });
  }
  const comment = await createComment({ postId, authorId: req.user.id, body: req.body.body, parentId });
  const author = await findPostAuthorId(postId);
  if (author) {
    await createNotification({ userId: author.authorId, actorId: req.user.id, type: 'COMMENT', postId });
  }
  res.status(201).json({ comment });
}

export async function editComment(req, res) {
  const id = readId(req.params.id);
  const comment = id ? await findCommentAuthorId(id) : null;
  if (!comment) {
    return res.status(404).json({ error: 'That comment does not exist (or was deleted).' });
  }
  if (comment.authorId !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit your own comments.' });
  }
  res.json({ comment: await updateComment(id, req.body.body) });
}

export async function removeComment(req, res) {
  const id = readId(req.params.id);
  const comment = id ? await findCommentAuthorId(id) : null;
  if (!comment) {
    return res.status(404).json({ error: 'That comment does not exist (or was deleted).' });
  }

  const isAuthor = comment.authorId === req.user.id;
  if (!isAuthor && !canModerate(req.user)) {
    return res.status(403).json({ error: 'You can only delete your own comments.' });
  }

  const deletedCount = await deleteComment(id);
  res.json({ message: 'Comment deleted.', deletedCount });
}
