const svgNamespace = 'http://www.w3.org/2000/svg';
const logoDuration = 3800;
const lineDuration = 750;
const expandDuration = 650;

export function initLoading(section) {
  const logo = section.querySelector('.loading-logo');
  const status = section.querySelector('.loading-status');
  const wipe = section.querySelector('.loading-wipe');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const abort = new AbortController();
  let resolveFinished;
  const finished = new Promise((resolve) => { resolveFinished = resolve; });
  let destroyed = false;
  let ready = false;
  let visible = !('IntersectionObserver' in window);
  let pageHidden = false;
  let elapsed = 0;
  let wipeElapsed = 0;
  let logoFinished = false;
  let revealPending = false;
  let revealing = false;
  let revealPromise;
  let resolveReveal;
  let previousTime = null;
  let frame = 0;
  let outline;
  let fill;
  let group;
  let paths = [];

  const ease = (value) => .5 - .5 * Math.cos(Math.PI * Math.max(0, Math.min(1, value)));

  function paint() {
    if (!ready) return;
    if (reducedMotion.matches) {
      outline.style.opacity = '0';
      fill.style.opacity = '1';
      group.style.opacity = '1';
      return;
    }

    const time = Math.min(elapsed, logoDuration);
    paths.forEach(({ element, length }, index) => {
      const delay = paths.length > 1 ? index * 360 / (paths.length - 1) : 0;
      element.style.strokeDashoffset = String(length * (1 - ease((time - delay) / 2650)));
    });
    const fillProgress = ease((time - 3100) / 700);
    fill.style.opacity = String(fillProgress);
    outline.style.opacity = String(1 - fillProgress);
    group.style.opacity = '1';
  }

  function paintWipe() {
    if (wipeElapsed < lineDuration) {
      const right = 100 * (1 - ease(wipeElapsed / lineDuration));
      wipe.style.clipPath = `inset(calc(50% - 1.5px) ${right}% calc(50% - 1.5px) 0)`;
    } else {
      const remaining = 1 - ease((wipeElapsed - lineDuration) / expandDuration);
      const edge = `calc(${50 * remaining}% - ${1.5 * remaining}px)`;
      wipe.hidden = true;
      section.style.clipPath = `polygon(0 0, 100% 0, 100% ${edge}, 0 ${edge}, 0 calc(100% - ${edge}), 100% calc(100% - ${edge}), 100% 100%, 0 100%)`;
    }
  }

  function finishReveal() {
    section.style.clipPath = 'inset(50% 0)';
    revealing = false;
    revealPending = false;
    cancelAnimationFrame(frame);
    frame = 0;
    resolveReveal();
  }

  function beginReveal() {
    revealPending = false;
    revealing = true;
    wipeElapsed = 0;
    if (ready) {
      outline.style.opacity = '0';
      fill.style.opacity = '1';
      group.style.opacity = '1';
    }
    if (reducedMotion.matches) {
      finishReveal();
    } else {
      paintWipe();
      sync();
    }
  }

  function tick(time) {
    frame = 0;
    const delta = previousTime === null ? 0 : time - previousTime;
    previousTime = time;
    if (revealing) {
      wipeElapsed += delta;
      if (wipeElapsed >= lineDuration + expandDuration) {
        finishReveal();
        return;
      }
      paintWipe();
      frame = requestAnimationFrame(tick);
      return;
    }
    elapsed += delta;
    paint();
    if (elapsed >= logoDuration) {
      logoFinished = true;
      resolveFinished();
      if (revealPending) {
        beginReveal();
      }
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
    if ((revealing || (ready && !logoFinished)) && visible && !document.hidden && !pageHidden && !reducedMotion.matches && !destroyed) {
      frame = requestAnimationFrame(tick);
    }
  }

  function onMotionChange() {
    if (ready && reducedMotion.matches) {
      elapsed = logoDuration;
      logoFinished = true;
      resolveFinished();
    }
    if (revealing && reducedMotion.matches) {
      finishReveal();
    } else {
      paint();
    }
    if (revealPending && reducedMotion.matches) beginReveal();
    sync();
  }

  function onPageHide() {
    pageHidden = true;
    sync();
  }

  function onPageShow() {
    pageHidden = false;
    sync();
  }

  reducedMotion.addEventListener('change', onMotionChange);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    sync();
  }) : null;
  if (observer) observer.observe(section);

  async function loadLogo() {
    try {
      const url = new URL('../../Assets/Images/SVGs/Logo.svg', import.meta.url);
      const response = await fetch(url, { signal: abort.signal });
      if (!response.ok) throw new Error(`No se pudo cargar ${url.pathname}: ${response.status}`);
      const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
      const sourcePaths = source.querySelectorAll('svg > path');
      const viewBox = source.documentElement.getAttribute('viewBox');
      if (source.querySelector('parsererror') || !viewBox || !sourcePaths.length) {
        throw new Error('El logotipo no contiene contornos SVG válidos');
      }
      if (destroyed) return;

      const svg = document.createElementNS(svgNamespace, 'svg');
      svg.setAttribute('viewBox', viewBox);
      svg.setAttribute('aria-hidden', 'true');
      group = document.createElementNS(svgNamespace, 'g');
      fill = document.createElementNS(svgNamespace, 'g');
      fill.classList.add('loading-logo-fill');
      outline = document.createElementNS(svgNamespace, 'g');
      outline.classList.add('loading-logo-outline');
      sourcePaths.forEach((sourcePath) => {
        fill.append(document.importNode(sourcePath, true));
        outline.append(document.importNode(sourcePath, true));
      });
      group.append(fill, outline);
      svg.append(group);
      logo.replaceChildren(svg);
      paths = Array.from(outline.children, (element) => {
        const length = element.getTotalLength();
        element.style.strokeDasharray = String(length);
        return { element, length };
      });
      ready = true;
      if (reducedMotion.matches) {
        elapsed = logoDuration;
        logoFinished = true;
        resolveFinished();
      }
      paint();
      logo.classList.add('is-ready');
      sync();
    } catch (error) {
      if (destroyed && error.name === 'AbortError') return;
      console.error('No se pudo preparar la animación del logotipo:', error);
      status.textContent = 'No se pudo cargar la animación del logotipo.';
      status.classList.add('loading-error');
      resolveFinished();
    }
  }

  loadLogo();

  return {
    finished,
    reveal() {
      if (!revealPromise) {
        revealPromise = new Promise((resolve) => { resolveReveal = resolve; });
        if (!ready || logoFinished || reducedMotion.matches) beginReveal();
        else revealPending = true;
      }
      return revealPromise;
    },
    destroy() {
      destroyed = true;
      abort.abort();
      cancelAnimationFrame(frame);
      if (observer) observer.disconnect();
      reducedMotion.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      if (resolveReveal) resolveReveal();
    },
  };
}
