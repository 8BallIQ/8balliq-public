'use strict';
const menu = document.querySelector('.menu');
const nav = document.getElementById('sections');
function toggleMenu(open) {
  nav.classList.toggle('opened', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => {
  toggleMenu(!nav.classList.contains('opened'));
  if (nav.classList.contains('opened')) nav.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('opened')) {
    toggleMenu(false);
    menu.focus();
  }
});
const viewer = document.querySelector('dialog');
const enlarged = viewer.querySelector('img');
document.querySelectorAll('.rig button').forEach(button => {
  button.addEventListener('click', () => {
    const source = button.querySelector('img');
    enlarged.src = source.src;
    enlarged.alt = source.alt;
    viewer.showModal();
  });
});
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});

const demo = document.getElementById('tennis');
if (demo) {
  const replay = document.getElementById('replay');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let manualPause = false;
  let pausedByPage = false;
  const start = () => demo.play().catch(() => { /* Native controls remain available. */ });
  function syncPlayback() {
    if (!inView || document.hidden || motion.matches || navigator.connection?.saveData) {
      if (!demo.paused) {
        pausedByPage = true;
        demo.pause();
      }
    } else if (!manualPause && demo.paused) start();
  }
  demo.addEventListener('pause', () => {
    if (!pausedByPage) manualPause = true;
    pausedByPage = false;
  });
  demo.addEventListener('play', () => { manualPause = false; });
  replay.hidden = false;
  replay.addEventListener('click', () => {
    demo.currentTime = 0;
    start();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.4;
      syncPlayback();
    }, { threshold: 0.4 }).observe(demo);
    document.addEventListener('visibilitychange', syncPlayback);
    motion.addEventListener('change', syncPlayback);
  }
}
