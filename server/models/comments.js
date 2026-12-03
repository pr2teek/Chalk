// Everything Chalk reads from or writes to the Comment table.

import prisma from '../db.js';

const withAuthor = { author: { select: { handle: true, avatarUrl: true } } };

function toPublicComment(comment) {
  return {
    id: comment.id,
    postId: comment.postId,
    parentId: comment.parentId,
    body: comment.body,
    createdAt: comment.createdAt,
    editedAt: comment.editedAt,
    author: comment.author,
  };
}

// Oldest first, grouped one level deep so replies stay with their parent.
export async function listComments(postId) {
  const comments = await prisma.comment.findMany({
    where: { postId },
    orderBy: { id: 'asc' },
    include: withAuthor,
  });
  const publicComments = comments.map(toPublicComment);
  const byId = new Map(publicComments.map((comment) => [comment.id, { ...comment, replies: [] }]));
  const roots = [];
  for (const comment of publicComments) {
    const entry = byId.get(comment.id);
    if (comment.parentId) byId.get(comment.parentId)?.replies.push(entry);
    else roots.push(entry);
  }
  return roots;
}

export async function findReplyParent(postId, parentId) {
  return prisma.comment.findFirst({
    where: { id: parentId, postId, parentId: null },
    select: { id: true },
  });
}

export async function createComment({ postId, authorId, body, parentId = null }) {
  const comment = await prisma.comment.create({
    data: { postId, authorId, body, parentId },
    include: withAuthor,
  });
  return { ...toPublicComment(comment), replies: [] };
}

// Author id is enough to decide who may edit or delete a comment.
export function findCommentAuthorId(id) {
  return prisma.comment.findUnique({ where: { id }, select: { authorId: true } });
}

export async function updateComment(id, body) {
  const comment = await prisma.comment.update({
    where: { id },
    data: { body, editedAt: new Date() },
    include: withAuthor,
  });
  return { ...toPublicComment(comment), replies: [] };
}

export async function deleteComment(id) {
  const replies = await prisma.comment.count({ where: { parentId: id } });
  await prisma.comment.delete({ where: { id } });
  return replies + 1;
}
