// The "Menu" button on phones. Small screens hide some header links, so this opens a list with all of them.
// aria-expanded tells screen readers whether the list is open.

function menuLink(href, text, iconName) {
  const a = document.createElement('a');
  a.href = href;
  a.className = 'phone-menu-link';
  if (iconName) {
    const icon = document.createElement('span');
    icon.className = `icon icon--${iconName}`;
    icon.setAttribute('aria-hidden', 'true');
    a.append(icon);
  }
  a.append(document.createTextNode(text));
  return a;
}

// `items` are links, plus a button for "Log out" when logged in.
export function setUpPhoneMenu(header, items) {
  const panel = document.createElement('nav');
  panel.id = 'phone-menu';
  panel.className = 'phone-menu';
  panel.setAttribute('aria-label', 'Menu');
  panel.hidden = true;
  panel.append(...items);
  header.append(panel);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'menu-button';
  const icon = document.createElement('span');
  icon.className = 'icon icon--menu';
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);
  button.setAttribute('aria-label', 'Open menu');
  button.setAttribute('aria-controls', 'phone-menu');
  button.setAttribute('aria-expanded', 'false');
  header.querySelector('.logo').before(button);

  let closeTimer;

  function setOpen(open) {
    window.clearTimeout(closeTimer);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');

    if (open) {
      panel.hidden = false;
      window.requestAnimationFrame(() => {
        if (button.getAttribute('aria-expanded') === 'true') panel.classList.add('is-open');
      });
    } else {
      panel.classList.remove('is-open');
      closeTimer = window.setTimeout(() => {
        if (button.getAttribute('aria-expanded') === 'false') panel.hidden = true;
      }, 220);
    }
  }

  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  // Escape, or a tap anywhere outside the header, closes it.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target)) setOpen(false);
  });
}

export { menuLink };
