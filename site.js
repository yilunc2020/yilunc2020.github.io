const root = document.documentElement;
root.classList.add('js');
const theme = document.querySelector('.theme');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
let chosenTheme = root.dataset.theme;

function syncTheme() {
  const current = chosenTheme || (systemDark.matches ? 'dark' : 'light');
  root.dataset.theme = current;
  theme.setAttribute('aria-label', current === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
syncTheme();
theme.addEventListener('click', () => {
  chosenTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  syncTheme();
  try { localStorage.setItem('yc-theme', chosenTheme); } catch {}
});
systemDark.addEventListener('change', syncTheme);
document.getElementById('year').textContent = new Date().getFullYear();

// Reveal the actual ratings once, without counting through fictitious scores.
const ratings = document.querySelector('.tennis-ratings');
if (ratings && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealRatings = new IntersectionObserver(([entry], observer) => {
    if (entry.intersectionRatio < 0.5) return;
    ratings.classList.add('reveal');
    observer.disconnect();
  }, { threshold: 0.5 });
  revealRatings.observe(ratings);
}

// The thumbnails stay ordinary links if the browser lacks modal dialogs.
const photoViewer = document.getElementById('tennis-viewer');
if (photoViewer?.showModal) {
  const photos = [...document.querySelectorAll('.tennis-photos a')];
  const photo = photoViewer.querySelector('img');
  const count = photoViewer.querySelector('.photo-count');
  const previous = photoViewer.querySelector('.photo-prev');
  const next = photoViewer.querySelector('.photo-next');
  let current = 0;

  function showPhoto(index) {
    if (!photos[index]) return;
    current = index;
    const link = photos[index];
    photo.alt = link.querySelector('img').alt;
    photo.src = link.href;
    count.textContent = (index + 1) + ' / ' + photos.length;
    // Keep the focused arrow available for keyboard navigation at both ends.
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === photos.length - 1));
  }

  photos.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', photoViewer.id);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      showPhoto(index);
      photoViewer.showModal();
    });
  });
  previous.addEventListener('click', () => showPhoto(current - 1));
  next.addEventListener('click', () => showPhoto(current + 1));
  photoViewer.querySelector('.photo-close').addEventListener('click', () => photoViewer.close());
  photoViewer.addEventListener('click', event => {
    if (event.target === photoViewer) photoViewer.close();
  });
  photoViewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showPhoto(current - 1);
    if (event.key === 'ArrowRight') showPhoto(current + 1);
  });

  let touchStart;
  photo.addEventListener('pointerdown', event => {
    touchStart = event.pointerType === 'touch' && event.isPrimary ? event : null;
  });
  photo.addEventListener('pointercancel', () => { touchStart = null; });
  photo.addEventListener('pointerup', event => {
    if (touchStart?.pointerId !== event.pointerId) return;
    const dx = event.clientX - touchStart.clientX;
    const dy = event.clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) > Math.max(42, Math.abs(dy))) showPhoto(current + (dx < 0 ? 1 : -1));
  });
}

// WeChat handles the account link directly. Other browsers can show the
// association's QR code without requiring the visitor to leave the page.
const alumniWeChat = document.getElementById('alumni-wechat');
const wechatDialog = document.getElementById('wechat-account');
if (wechatDialog.showModal && !/MicroMessenger/i.test(navigator.userAgent)) {
  alumniWeChat.setAttribute('aria-haspopup', 'dialog');
  alumniWeChat.setAttribute('aria-controls', wechatDialog.id);
  alumniWeChat.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    wechatDialog.showModal();
  });
  wechatDialog.addEventListener('click', event => {
    if (event.target !== wechatDialog) return;
    const bounds = wechatDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) wechatDialog.close();
  });
}

const masthead = document.querySelector('.masthead');
const takesToggle = document.querySelector('.takes-toggle');
const extraTake = document.getElementById(takesToggle.getAttribute('aria-controls'));

// If this script cannot load, all five posts remain readable.
extraTake.hidden = true;
takesToggle.parentElement.hidden = false;

takesToggle.addEventListener('click', () => {
  const expanding = extraTake.hidden;
  extraTake.hidden = !expanding;
  takesToggle.setAttribute('aria-expanded', String(expanding));
  takesToggle.textContent = expanding ? 'Show fewer' : 'Show more';

  // Keep the new post in view, and return to the control when it is closed.
  if (expanding) {
    extraTake.focus({ preventScroll: true });
    extraTake.scrollIntoView({ block: 'start' });
  } else {
    takesToggle.focus({ preventScroll: true });
    takesToggle.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
});

const links = [...document.querySelectorAll('nav a')];
const sections = links.map(link => document.getElementById(link.hash.slice(1)));
let active = -1;

function indicate(index) {
  if (index === active) return;
  if (active !== -1) {
    links[active].removeAttribute('aria-current');
    sections[active].classList.remove('is-current');
  }
  links[index].setAttribute('aria-current', 'location');
  sections[index].classList.add('is-current');
  active = index;
}

function syncNavigation() {
  const top = masthead.getBoundingClientRect().bottom;
  const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 2;
  const target = links.findIndex(link => link.hash === location.hash);
  // Several short sections can share the same final scroll position.
  if (atEnd && target > 0 && sections[target].getBoundingClientRect().top >= top - 2) {
    indicate(target);
    return;
  }
  let current = 0;
  for (let i = 1; i < sections.length; i++) {
    if (sections[i].getBoundingClientRect().top > top + 24) break;
    current = i;
  }
  indicate(atEnd && window.scrollY > 0 ? sections.length - 1 : current);
}

function onLocationChange() {
  // Keep old Media bookmarks working. Tennis now has its own anchor.
  if (location.hash === '#media-coverage') {
    history.replaceState(null, '', '#media');
    document.getElementById('media').scrollIntoView({ behavior: 'instant' });
  }
  syncNavigation();
}

new ResizeObserver(() => {
  root.style.setProperty('--header-space', masthead.offsetHeight + 'px');
  syncNavigation();
}).observe(masthead);
window.addEventListener('hashchange', onLocationChange);
window.addEventListener('scroll', syncNavigation, {passive:true});
window.addEventListener('resize', syncNavigation);
onLocationChange();
