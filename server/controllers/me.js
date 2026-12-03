// The logged-in user's own account: reading it, changing the bio and theme, and the profile photo.

import { setPinnedPost, toMyAccount, updateAvatar, updatePassword, updateProfile } from '../models/users.js';
import { findPostAuthorId } from '../models/posts.js';
import { deletePhoto, savePhoto } from '../services/photos.js';
import { checkPassword, hashPassword } from '../services/passwords.js';
import {
  countUnreadNotifications,
  listNotifications,
  markNotificationsRead,
} from '../models/notifications.js';
import { readId } from '../middleware/validate.js';

export function getMe(req, res) {
  res.json({ user: toMyAccount(req.user) });
}

export async function updateMe(req, res) {
  const { bio, theme } = req.body;
  const user = await updateProfile(req.user.id, { bio, theme });
  res.json({ user: toMyAccount(user) });
}

export async function changeAvatar(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'Choose a photo first.' });
  }

  const photo = await savePhoto(req.file, req.user.id);
  const user = await updateAvatar(req.user.id, { avatarUrl: photo.url, avatarId: photo.id });
  // Only after the new one is saved, so you're never left with a broken photo.
  await deleteOldPhoto(req.user.avatarId);

  res.json({ user: toMyAccount(user) });
}

export async function removeAvatar(req, res) {
  const user = await updateAvatar(req.user.id, { avatarUrl: null, avatarId: null });
  await deleteOldPhoto(req.user.avatarId);
  res.json({ user: toMyAccount(user) });
}

// If deleting the old file fails, the change still worked; a leftover file is harmless.
async function deleteOldPhoto(photoId) {
  if (!photoId) return;
  try {
    await deletePhoto(photoId);
  } catch (error) {
    console.error('Could not delete old photo:', error);
  }
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const ok = await checkPassword(currentPassword, req.user.passwordHash);
  if (!ok) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  await updatePassword(req.user.id, await hashPassword(newPassword));
  res.json({ message: 'Password updated.' });
}

export async function getMyNotifications(req, res) {
  const before = readId(req.query.before) ?? undefined;
  const [notifications, unreadCount] = await Promise.all([
    listNotifications({ userId: req.user.id, before }),
    countUnreadNotifications(req.user.id),
  ]);
  res.json({ notifications, unreadCount });
}

export async function readMyNotifications(req, res) {
  await markNotificationsRead(req.user.id);
  res.json({ unreadCount: 0 });
}

export async function pinPost(req, res) {
  const postId = readId(req.body?.postId);
  const post = postId ? await findPostAuthorId(postId) : null;
  if (!post) {
    return res.status(404).json({ error: 'That post does not exist (or was deleted).' });
  }
  if (post.authorId !== req.user.id) {
    return res.status(403).json({ error: 'You can only pin your own posts.' });
  }
  await setPinnedPost(req.user.id, postId);
  res.json({ pinnedPostId: postId });
}

export async function unpinPost(req, res) {
  await setPinnedPost(req.user.id, null);
  res.json({ pinnedPostId: null });
}
