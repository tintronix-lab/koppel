// The menu closes on a tap on a link or outside it, and on Escape.
const navmenu = document.querySelector('.navmenu');
if (navmenu) {
  const shut = () => { navmenu.open = false; };
  document.addEventListener('click', (e) => { if (navmenu.open && (!navmenu.contains(e.target) || e.target.closest('.menu a'))) shut(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && navmenu.open) { shut(); navmenu.querySelector('summary').focus(); } });
}
