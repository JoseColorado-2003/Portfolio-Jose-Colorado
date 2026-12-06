export function initExperience(container) {
  const projects = container.querySelector('[data-projects]');
  if (!projects || projects.dataset.initialized) return;

  const toggle = projects.querySelector('.cv-project-toggle');
  const closeButton = projects.querySelector('.cv-project-close');
  const grid = projects.querySelector('.cv-project-grid');
  const cards = Array.from(grid.querySelectorAll('.cv-entry'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 800px)');
  const angles = [0, -8, 8];
  let animations = [];
  let open = false;
  let timeout;

  function setOpen(nextOpen) {
    const previousOpen = open;
    const previousRects = cards.map((card) => card.getBoundingClientRect());
    const previousSizes = cards.map((card) => ({ width: card.offsetWidth, height: card.offsetHeight }));
    animations.forEach((animation) => animation.cancel());
    animations = [];
    open = nextOpen;
    projects.classList.toggle('is-open', open);
    projects.classList.toggle('is-returning', !open);
    grid.inert = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.hidden = open;

    if (!reducedMotion.matches) {
      animations = cards.map((card, index) => {
        const from = previousRects[index];
        const to = card.getBoundingClientRect();
        const x = from.left + from.width / 2 - to.left - to.width / 2;
        const y = from.top + from.height / 2 - to.top - to.height / 2;
        const startAngle = previousOpen ? 0 : angles[index];
        const endAngle = open ? 0 : angles[index];
        return card.animate([
          { transform: `translate(${x}px, ${y}px) rotate(${startAngle}deg) scale(${previousSizes[index].width / card.offsetWidth}, ${previousSizes[index].height / card.offsetHeight})` },
          { transform: `rotate(${endAngle}deg)` },
        ], { duration: 650, easing: 'cubic-bezier(.22, .61, .36, 1)' });
      });
    }
  }

  function close() {
    clearTimeout(timeout);
    const restoreFocus = grid.contains(document.activeElement) || document.activeElement === closeButton;
    setOpen(false);
    if (restoreFocus) toggle.focus();
  }

  function scheduleClose() {
    clearTimeout(timeout);
    if (!open || mobile.matches || grid.contains(document.activeElement)) return;
    timeout = setTimeout(close, 3000);
  }

  toggle.addEventListener('click', (event) => {
    setOpen(true);
    if (event.detail === 0) grid.querySelector('a').focus();
    scheduleClose();
  });
  closeButton.addEventListener('click', close);
  mobile.addEventListener('change', scheduleClose);
  grid.addEventListener('focusin', () => clearTimeout(timeout));
  grid.addEventListener('focusout', () => setTimeout(scheduleClose, 0));
  projects.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !open) return;
    close();
    toggle.focus();
  });

  projects.dataset.initialized = 'true';
  projects.classList.add('is-ready');
  grid.inert = true;
  toggle.hidden = false;
}