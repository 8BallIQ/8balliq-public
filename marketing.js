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
