// The Share button: opens the phone's share sheet, or copies the link on a laptop.

function postLink(post) {
  return new URL(`post.html?id=${post.id}`, window.location.href).href;
}

// Announces copy feedback without adding a text label beside the share icon.
function flash(button, message) {
  button.setAttribute('aria-label', message);
  setTimeout(() => button.setAttribute('aria-label', 'Share post'), 2000);
}

export function setUpShareButton(button, post) {
  button.addEventListener('click', async () => {
    const url = postLink(post);

    // navigator.share exists on most phones; it opens WhatsApp, Instagram and friends.
    if (navigator.share) {
      try {
        await navigator.share({ title: post.title || `A #${post.label} on Chalk`, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return; // the person closed the share sheet
        // Anything else: fall back to copying the link below.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      flash(button, 'Link copied!');
    } catch {
      prompt('Copy this link:', url);
    }
  });
}
