// Knows who is logged in, and updates the header links to match.

import { getMe, getMyNotifications } from './api.js';
import { menuLink, setUpPhoneMenu } from './menu.js';

function link(href, text, className = 'nav-link') {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  a.className = className;
  return a;
}

function markActiveNavLink(nav) {
  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';
  for (const item of nav.querySelectorAll('a')) {
    const itemPath = new URL(item.href, window.location.origin).pathname.replace(/\/$/, '') || '/';
    if (itemPath === currentPath) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
}

function showLoggedInNav(nav, user) {
  // Links start with / so they work from any address, even the 404 page at /some/missing/page.
  nav.replaceChildren(
    link('/feed.html', 'Feed', 'nav-link'),
    link('/rules.html', 'Rules', 'nav-link'),
    link(`/profile.html?handle=${user.handle}`, `@${user.handle}`, 'nav-link nav-link--extra'),
    link('/write.html', 'Write', 'button button--primary button--small'),
  );
}

// Everything the header has on a laptop, for the phone menu.
function phoneMenuItems(user) {
  const items = [menuLink('/feed.html', 'Feed', 'feed'), menuLink('/rules.html', 'Rules', 'rules')];
  if (user) {
    items.push(
      menuLink('/saved.html', 'Saved', 'bookmark'),
      menuLink(`/profile.html?handle=${user.handle}`, `My profile (@${user.handle})`, 'user'),
      menuLink('/settings.html', 'Settings', 'settings'),
    );
  } else {
    items.push(menuLink('/login.html', 'Log in', 'login'), menuLink('/signup.html', 'Sign up', 'signup'));
  }
  return items;
}

function currentScheme() {
  const saved = document.documentElement.dataset.colorScheme;
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function updateThemeButton(button, icon, scheme) {
  const isDark = scheme === 'dark';
  icon.className = `icon ${isDark ? 'icon--sun' : 'icon--moon'}`;
  button.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
}

function setUpThemeToggle(nav) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'theme-toggle';
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);

  updateThemeButton(button, icon, currentScheme());

  button.addEventListener('click', () => {
    const next = currentScheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.colorScheme = next;
    localStorage.setItem('color-scheme', next);
    updateThemeButton(button, icon, next);
  });

  const cta = nav.querySelector('.button--primary');
  if (cta) {
    cta.before(button);
  } else {
    nav.append(button);
  }
}

async function setUpBell(nav) {
  const bell = document.createElement('a');
  bell.href = '/notifications.html';
  bell.className = 'bell-link';
  bell.setAttribute('aria-label', 'Notifications');

  const icon = document.createElement('span');
  icon.className = 'icon icon--bell';
  icon.setAttribute('aria-hidden', 'true');
  bell.append(icon);

  const cta = nav.querySelector('.button--primary');
  if (cta) {
    cta.before(bell);
  } else {
    nav.append(bell);
  }

  try {
    const { unreadCount } = await getMyNotifications();
    if (unreadCount > 0) {
      const badge = document.createElement('span');
      badge.className = 'bell-badge';
      badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      bell.append(badge);
    }
  } catch {
    // Ignore unread count fetch errors in header.
  }
}

function setUpAccountIcon(nav, user) {
  const account = document.createElement('a');
  account.href = user ? `/profile.html?handle=${user.handle}` : '/login.html';
  account.className = 'account-link';
  account.setAttribute('aria-label', user ? `Account (@${user.handle})` : 'Log in');

  const icon = document.createElement('span');
  icon.className = 'icon icon--user';
  icon.setAttribute('aria-hidden', 'true');
  account.append(icon);

  const cta = nav.querySelector('.button--primary');
  if (cta) {
    cta.before(account);
  } else {
    nav.append(account);
  }
}

// Call this on every page. Returns the logged-in user, or null.
export async function loadSession() {
  const user = await getMe();
  const nav = document.querySelector('.site-nav');
  if (user && nav) {
    showLoggedInNav(nav, user);
  }
  if (nav) {
    markActiveNavLink(nav);
    setUpPhoneMenu(nav.closest('.site-header'), phoneMenuItems(user));
    setUpThemeToggle(nav);
    setUpAccountIcon(nav, user);
    if (user) {
      setUpBell(nav);
    }
  }
  return user;
}

// Sends someone to the login page, and back to this page afterwards.
export function goToLogin() {
  const page = window.location.pathname.split('/').pop() + window.location.search;
  window.location.href = `login.html?next=${encodeURIComponent(page)}`;
}

// Authors can delete their own posts and comments; moderators and the admin can delete anything.
export function canDelete(authorHandle, user) {
  if (!user) return false;
  return authorHandle === user.handle || user.role === 'MODERATOR' || user.role === 'ADMIN';
}
