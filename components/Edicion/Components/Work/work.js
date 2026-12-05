const workCards = document.querySelectorAll('.tarjeta-trabajo');
const filterButtons = document.querySelectorAll('.work-filter');
const touchLayout = window.matchMedia('(hover: none), (max-width: 800px)');
const nicheStorageKey = 'portfolio-selected-nicho';
const carousel = document.querySelector('.work-carousel');
const scene = carousel.querySelector('.work-carousel-scene');
const ring = carousel.querySelector('.work-grid');
const previousButton = carousel.querySelector('.work-carousel-prev');
const nextButton = carousel.querySelector('.work-carousel-next');
const position = carousel.querySelector('.work-carousel-position');
const emptyMessage = carousel.querySelector('.work-carousel-empty');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const cardBacks = new Map([...workCards].map((card) => {
  const back = document.createElement('div');
  back.className = 'tarjeta-reverso';
  back.setAttribute('aria-hidden', 'true');
  card.after(back);
  return [card, back];
}));
let visibleCards = [];
let angle = 0;
let currentIndex = -1;
let animationFrame = 0;
let drag = null;
let suppressClick = false;
let isVisible = false;
let resumeAt = 0;

const stepAngle = () => 360 / visibleCards.length;
const wrapIndex = (index) => ((index % visibleCards.length) + visibleCards.length) % visibleCards.length;

const updateCurrentCard = () => {
  const index = visibleCards.length ? wrapIndex(Math.round(-angle / stepAngle())) : -1;
  if (index === currentIndex) return;
  currentIndex = index;
  visibleCards.forEach((card, cardIndex) => {
    const active = cardIndex === index;
    card.classList.toggle('is-current', active);
    card.inert = !active;
    card.setAttribute('aria-hidden', active ? 'false' : 'true');
  });
  position.textContent = index < 0 ? '0 / 0' : `${index + 1} / ${visibleCards.length}`;
};

const renderAngle = () => {
  ring.style.transform = `rotateY(${angle}deg)`;
  updateCurrentCard();
};

const stopAnimation = () => {
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
};

const animateTo = (target) => {
  stopAnimation();
  resumeAt = performance.now() + 3000;
  if (reducedMotion.matches) {
    angle = target;
    renderAngle();
    return;
  }
  const start = angle;
  const startedAt = performance.now();
  const tick = (now) => {
    const progress = Math.min((now - startedAt) / 450, 1);
    angle = start + (target - start) * (1 - Math.pow(1 - progress, 3));
    renderAngle();
    if (progress < 1) animationFrame = requestAnimationFrame(tick);
    else animationFrame = 0;
  };
  animationFrame = requestAnimationFrame(tick);
};

const snapToNearest = () => {
  if (visibleCards.length) animateTo(Math.round(angle / stepAngle()) * stepAngle());
};

const moveBy = (direction) => {
  if (visibleCards.length < 2) return;
  animateTo((Math.round(angle / stepAngle()) - direction) * stepAngle());
};

const layoutCarousel = () => {
  const count = visibleCards.length;
  const width = ring.offsetWidth;
  const gap = scene.clientWidth < 400 ? 12 : 20;
  const radius = count > 1 ? Math.max(width * .6, (width + gap) / (2 * Math.tan(Math.PI / count))) : 0;
  visibleCards.forEach((card, index) => {
    const placement = `rotateY(${index * 360 / count}deg) translateZ(${radius}px)`;
    card.style.transform = placement;
    cardBacks.get(card).style.transform = `${placement} rotateY(180deg)`;
  });
};

const resetCarousel = () => {
  stopAnimation();
  visibleCards = [...workCards].filter((card) => !card.hidden);
  carousel.classList.toggle('is-single', visibleCards.length <= 1);
  carousel.classList.toggle('is-pair', visibleCards.length === 2);
  angle = 0;
  currentIndex = null;
  layoutCarousel();
  renderAngle();
  previousButton.disabled = visibleCards.length < 2;
  nextButton.disabled = visibleCards.length < 2;
  emptyMessage.hidden = visibleCards.length > 0;
  resumeAt = performance.now() + 3000;
};

previousButton.addEventListener('click', () => moveBy(-1));
nextButton.addEventListener('click', () => moveBy(1));
carousel.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  if (event.target.closest('.tarjeta-trabajo')) carousel.focus({ preventScroll: true });
  moveBy(event.key === 'ArrowRight' ? 1 : -1);
});
carousel.addEventListener('pointerdown', () => {
  resumeAt = performance.now() + 3000;
});

scene.addEventListener('pointerdown', (event) => {
  if (visibleCards.length < 2 || event.button !== 0 || event.target.closest('button, a')) return;
  stopAnimation();
  drag = { id: event.pointerId, startX: event.clientX, x: event.clientX, time: performance.now(), velocity: 0, moved: false };
  scene.setPointerCapture(event.pointerId);
});
scene.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const now = performance.now();
  const delta = event.clientX - drag.x;
  if (Math.abs(event.clientX - drag.startX) > 5) drag.moved = true;
  drag.velocity = delta / Math.max(now - drag.time, 1);
  drag.x = event.clientX;
  drag.time = now;
  if (drag.moved) scene.classList.add('is-dragging');
  if (!reducedMotion.matches && drag.moved) {
    angle += delta * .35;
    renderAngle();
  }
});
const endDrag = (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const finishedDrag = drag;
  drag = null;
  resumeAt = performance.now() + 3000;
  scene.classList.remove('is-dragging');
  if (!finishedDrag.moved) {
    snapToNearest();
    return;
  }
  suppressClick = event.type === 'pointerup';
  if (suppressClick) window.setTimeout(() => { suppressClick = false; }, 400);
  if (reducedMotion.matches) {
    moveBy(event.clientX < finishedDrag.startX ? 1 : -1);
  } else {
    const velocity = performance.now() - finishedDrag.time < 100 ? finishedDrag.velocity : 0;
    const momentum = Math.max(-stepAngle(), Math.min(stepAngle(), velocity * 55));
    animateTo(Math.round((angle + momentum) / stepAngle()) * stepAngle());
  }
};
scene.addEventListener('pointerup', endDrag);
scene.addEventListener('pointercancel', endDrag);
scene.addEventListener('click', (event) => {
  if (!suppressClick) return;
  suppressClick = false;
  event.preventDefault();
  event.stopPropagation();
}, true);
carousel.addEventListener('focusin', (event) => {
  if (event.target.matches(':focus-visible') && !drag && visibleCards.length > 1) snapToNearest();
});
carousel.addEventListener('focusout', () => { resumeAt = performance.now() + 3000; });
reducedMotion.addEventListener('change', () => {
  stopAnimation();
  snapToNearest();
});
window.addEventListener('resize', layoutCarousel);
if ('IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
    if (isVisible) layoutCarousel();
  }, { threshold: .15 }).observe(carousel);
} else {
  isVisible = true;
}

let lastFrame = 0;
const autoRotate = (now) => {
  const elapsed = lastFrame ? Math.min(now - lastFrame, 50) : 0;
  lastFrame = now;
  const keyboardFocus = carousel.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
  const isAutoRotating = isVisible && !document.hidden && !reducedMotion.matches && !drag && !animationFrame &&
    !keyboardFocus && visibleCards.length > 1 && now >= resumeAt;
  carousel.classList.toggle('is-auto-rotating', isAutoRotating);
  if (isAutoRotating) {
    angle -= elapsed * .005;
    renderAngle();
  }
  requestAnimationFrame(autoRotate);
};
requestAnimationFrame(autoRotate);

const readSavedNicheFilter = () => {
  try {
    return sessionStorage.getItem(nicheStorageKey);
  } catch (error) {
    return null;
  }
};

const persistNicheFilter = (filter) => {
  try {
    if (!filter || filter === 'all') {
      sessionStorage.removeItem(nicheStorageKey);
      return;
    }

    sessionStorage.setItem(nicheStorageKey, filter);
  } catch (error) {
    // Ignore storage restrictions in privacy-mode browsers.
  }
};

const applyWorkFilter = (filter) => {
  const nextFilter = filter || 'all';

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === nextFilter;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  workCards.forEach((card) => {
    const matches = nextFilter === 'all' || card.dataset.nicho === nextFilter;
    card.classList.toggle('is-hidden', !matches);
    if (!matches) card.classList.remove('is-current');
    card.hidden = !matches;
    cardBacks.get(card).hidden = !matches;
    card.setAttribute('aria-hidden', matches ? 'false' : 'true');
    if (!matches) card.inert = true;
  });

  resetCarousel();
  persistNicheFilter(nextFilter);
};

const syncFilterFromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  const filterFromUrl = params.get('nicho');
  const savedNiche = readSavedNicheFilter();
  const selected = filterFromUrl || savedNiche || 'all';
  const validFilter = [...filterButtons].some((button) => button.dataset.filter === selected)
    ? selected
    : 'all';

  applyWorkFilter(validFilter);
};

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const nextFilter = button.dataset.filter;
    applyWorkFilter(nextFilter);

    const url = new URL(window.location.href);
    url.hash = 'trabajos';
    if (nextFilter && nextFilter !== 'all') {
      url.searchParams.set('nicho', nextFilter);
    } else {
      url.searchParams.delete('nicho');
    }
    window.history.replaceState(window.history.state, '', url);
  });
});

document.addEventListener('click', (event) => {
  const nicheButton = event.target.closest('.niche-button');
  if (!nicheButton) {
    return;
  }

  const filter = nicheButton.dataset.nicho;
  if (!filter) {
    return;
  }

  event.preventDefault();
  applyWorkFilter(filter);

  const url = new URL(window.location.href);
  url.hash = 'trabajos';
  url.searchParams.set('nicho', filter);
  window.history.replaceState(window.history.state, '', url);

  const workSection = document.getElementById('trabajos');
  if (workSection) {
    workSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});

window.addEventListener('hashchange', () => {
  const isWorkSection = window.location.hash.includes('trabajos');
  if (!isWorkSection) {
    return;
  }

  const filterFromUrl = new URLSearchParams(window.location.search).get('nicho');
  if (filterFromUrl) {
    const validFilter = [...filterButtons].some((button) => button.dataset.filter === filterFromUrl)
      ? filterFromUrl
      : 'all';
    applyWorkFilter(validFilter);
  }
});

syncFilterFromUrl();

const toggleWorkCard = (card) => {
  const shouldOpen = !card.classList.contains('is-open');
  workCards.forEach((workCard) => {
    workCard.classList.remove('is-open');
    workCard.setAttribute('aria-expanded', 'false');
    const toggleButton = workCard.querySelector('.tarjeta-detalles-toggle');
    toggleButton.setAttribute('aria-expanded', 'false');
    toggleButton.textContent = 'Ver detalles';
  });

  if (shouldOpen) {
    card.classList.add('is-open');
    card.setAttribute('aria-expanded', 'true');
    const toggleButton = card.querySelector('.tarjeta-detalles-toggle');
    toggleButton.setAttribute('aria-expanded', 'true');
    toggleButton.textContent = 'Cerrar detalles';
  }
};

workCards.forEach((card) => {
  const details = card.querySelector('.detalles-video');
  const toggleButton = document.createElement('button');
  toggleButton.className = 'tarjeta-detalles-toggle';
  toggleButton.type = 'button';
  toggleButton.textContent = 'Ver detalles';
  toggleButton.setAttribute('aria-expanded', 'false');
  toggleButton.setAttribute('aria-controls', `detalles-${Array.from(workCards).indexOf(card) + 1}`);
  details.id = toggleButton.getAttribute('aria-controls');
  card.prepend(toggleButton);

  card.setAttribute('tabindex', '0');
  card.setAttribute('aria-expanded', 'false');
  card.setAttribute(
    'aria-label',
    details.querySelector('h3').textContent.trim()
  );
  toggleButton.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleWorkCard(card);
  });

  card.addEventListener('click', (event) => {
    if (!touchLayout.matches || event.target.closest('a, button, video, audio')) {
      return;
    }

    toggleWorkCard(card);
  });

  card.addEventListener('keydown', (event) => {
    if (event.target !== card || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }

    event.preventDefault();
    toggleWorkCard(card);
  });

  const fullscreenBtn = card.querySelector('.btn-fullscreen');
  if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const video = card.querySelector('video');
      if (video && video.requestFullscreen) {
        video.requestFullscreen().catch((err) => {
          console.warn('No se pudo abrir pantalla completa:', err);
        });
      }
    });
  }

});
