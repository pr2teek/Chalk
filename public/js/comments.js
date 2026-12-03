// Comments: simple inline editing and one level of replies.

import { addComment, deleteComment, editComment, getComments } from './api.js';
import { onSubmit } from './forms.js';
import { el, renderComment } from './render.js';
import { canDelete } from './session.js';

const section = document.querySelector('#comments');
const list = document.querySelector('#comment-list');
const form = document.querySelector('#comment-form');
const commentBody = document.querySelector('#comment-body');
const commentCounter = document.querySelector('#comment-counter');
const loginNote = document.querySelector('#comment-login');
let commentCount = 0;

if (commentBody && commentCounter) {
  commentBody.addEventListener('input', () => {
    commentCounter.textContent = `${commentBody.value.length} / 1000`;
  });
}

function showEmptyNote() {
  if (commentCount === 0) list.replaceChildren(el('p', 'field-hint', 'No comments yet. Say something nice!'));
}

function addToList(comment, user, onCountChange, parent = list) {
  if (commentCount === 0 && parent === list) list.replaceChildren();
  const item = renderComment(comment);
  const meta = item.querySelector('.post-meta');
  const authorCanEdit = user && comment.author.handle === user.handle;

  if (authorCanEdit) {
    const editButton = el('button', 'action-button comment-edit', 'Edit');
    editButton.type = 'button';
    editButton.addEventListener('click', () => beginEdit(item, comment, editButton));
    meta.append(editButton);
  }
  if (canDelete(comment.author.handle, user)) {
    const deleteButton = el('button', 'action-button action-button--danger comment-delete', 'Delete');
    deleteButton.type = 'button';
    deleteButton.addEventListener('click', async () => {
      if (!confirm('Delete this comment?')) return;
      deleteButton.disabled = true;
      try {
        const result = await deleteComment(comment.id);
        item.remove();
        commentCount = Math.max(0, commentCount - (result.deletedCount || 1));
        onCountChange(commentCount);
        showEmptyNote();
      } catch (error) {
        alert(error.message);
        deleteButton.disabled = false;
      }
    });
    meta.append(deleteButton);
  }

  const replies = el('div', 'comment-replies');
  if (!comment.parentId && user) {
    const replyButton = el('button', 'action-button comment-reply', 'Reply');
    replyButton.type = 'button';
    replyButton.addEventListener('click', () => {
      const existing = item.querySelector('.reply-form');
      if (existing) { existing.remove(); return; }
      const replyForm = makeReplyForm(comment, user, onCountChange, replies);
      item.append(replyForm);
      replyForm.querySelector('textarea').focus();
    });
    meta.append(replyButton);
  }
  item.append(replies);
  parent.append(item);
  commentCount += 1;
  for (const reply of comment.replies || []) addToList(reply, user, onCountChange, replies);
  return item;
}

function beginEdit(item, comment, editButton) {
  const body = item.querySelector('.comment-body');
  const textarea = el('textarea', 'field-input comment-edit-input');
  textarea.maxLength = 1000;
  textarea.value = comment.body;
  const controls = el('div', 'comment-edit-controls');
  const save = el('button', 'button button--primary', 'Save');
  save.type = 'button';
  const cancel = el('button', 'action-button', 'Cancel');
  cancel.type = 'button';
  controls.append(save, cancel);
  body.replaceWith(textarea);
  editButton.hidden = true;
  textarea.after(controls);
  cancel.addEventListener('click', () => { textarea.replaceWith(body); controls.remove(); editButton.hidden = false; });
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const { comment: updated } = await editComment(comment.id, textarea.value);
      comment.body = updated.body;
      comment.editedAt = updated.editedAt;
      body.textContent = updated.body;
      textarea.replaceWith(body);
      controls.remove();
      const meta = item.querySelector('.post-meta');
      if (!meta.querySelector('.comment-edited')) meta.insertBefore(el('span', 'comment-edited', '(edited)'), editButton);
      editButton.hidden = false;
    } catch (error) {
      alert(error.message);
      save.disabled = false;
    }
  });
}

function makeReplyForm(parentComment, user, onCountChange, replies) {
  const replyForm = el('form', 'reply-form');
  const textarea = el('textarea', 'field-input');
  textarea.name = 'body';
  textarea.maxLength = 1000;
  textarea.required = true;
  textarea.placeholder = 'Write a reply…';
  const message = el('p', 'form-message');
  const controls = el('div', 'reply-form-controls');
  const submit = el('button', 'button button--primary', 'Reply');
  submit.type = 'submit';
  const cancel = el('button', 'action-button', 'Cancel');
  cancel.type = 'button';
  controls.append(submit, cancel);
  replyForm.append(textarea, message, controls);
  cancel.addEventListener('click', () => replyForm.remove());
  onSubmit(replyForm, async ({ body }) => {
    const { comment } = await addComment(parentComment.postId, body, parentComment.id);
    replyForm.remove();
    addToList(comment, user, onCountChange, replies);
    onCountChange(commentCount);
  });
  return replyForm;
}

// onCountChange keeps the post card's comment number current.
export async function setUpComments(postId, user, onCountChange) {
  section.hidden = false;
  try {
    const { comments } = await getComments(postId);
    for (const comment of comments) addToList(comment, user, onCountChange);
    showEmptyNote();
  } catch (error) {
    list.replaceChildren(el('p', 'form-message form-message--error', error.message));
    return;
  }
  onCountChange(commentCount);

  if (user) {
    form.hidden = false;
    onSubmit(form, async ({ body }) => {
      const { comment } = await addComment(postId, body);
      form.reset();
      if (commentCounter) commentCounter.textContent = '0 / 1000';
      addToList(comment, user, onCountChange);
      onCountChange(commentCount);
    });
  } else {
    loginNote.hidden = false;
    loginNote.querySelector('a').href = `login.html?next=${encodeURIComponent(`post.html?id=${postId}`)}`;
  }
}
