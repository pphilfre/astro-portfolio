const menu = document.querySelector<HTMLDetailsElement>('.mobile-menu');
const colour = document.querySelector<HTMLMetaElement>(
  'meta[name="theme-color"]',
);
const root = document.documentElement;
function tint() {
  if (!colour) return;
  const styles = getComputedStyle(document.body);
  const next = menu?.open
    ? '#101010'
    : root.classList.contains('landing-root')
      ? styles.getPropertyValue('--scene-base').trim()
      : window.scrollY < 10
        ? '#101010'
        : styles.getPropertyValue('--background').trim();
  if (colour.content !== next) colour.content = next;
}
if (menu) {
  const summary = menu.querySelector('summary')!;
  const behind = document.querySelectorAll<HTMLElement>(
    'main,.site-footer,.site-header .brand,.theme-menu,.skip-link',
  );
  const sync = () => {
    summary.setAttribute(
      'aria-label',
      menu.open ? 'Close navigation' : 'Open navigation',
    );
    behind.forEach((node) => (node.inert = menu.open));
    if (menu.open) menu.querySelector('.menu-scroll')!.scrollTop = 0;
    tint();
  };
  menu.addEventListener('toggle', sync);
  document.addEventListener('keydown', (event) => {
    if (!menu.open) return;
    if (event.key === 'Escape') {
      menu.open = false;
      summary.focus();
    }
    if (event.key === 'Tab') {
      const last = menu.querySelector<HTMLElement>('.menu-contact')!;
      if (event.shiftKey && document.activeElement === summary) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        summary.focus();
      }
    }
  });
  matchMedia('(max-width:950px)').addEventListener('change', (e) => {
    if (!e.matches) menu.open = false;
  });
  window.addEventListener('pagehide', () => {
    menu.open = false;
    sync();
  });
  sync();
}
new MutationObserver(tint).observe(root, {
  attributes: true,
  attributeFilter: ['class'],
});
window.addEventListener('scroll', tint, { passive: true });
window.addEventListener('pageshow', tint);
export {};
