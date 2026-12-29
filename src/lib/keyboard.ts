/**
 * Phone keyboard help. When a field gets focus on a touch screen, scroll it to the middle once the
 * keyboard is up, so it is never hidden. Also publishes --kb (keyboard height) and html[data-kb-open],
 * which hides the bottom dock while typing.
 */
const FIELD = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]), textarea, select';

export function initKeyboardAware(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (typeof matchMedia !== 'function' || !matchMedia('(pointer: coarse)').matches) return;

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('focusin', (event) => {
    const el = event.target;
    if (!(el instanceof HTMLElement) || !el.matches(FIELD)) return;
    window.setTimeout(() => {
      if (document.activeElement === el) el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    }, 320);
  });

  const vv = window.visualViewport;
  if (!vv) return;
  const update = () => {
    const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    root.style.setProperty('--kb', `${kb}px`);
    if (kb > 120) root.setAttribute('data-kb-open', '');
    else root.removeAttribute('data-kb-open');
  };
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
  update();
}
