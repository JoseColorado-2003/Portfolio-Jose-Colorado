import { initLoading } from './components/loading/loading.js';

const revealSelectors = [
  '.wrap > .head',
  '.hero-grid > *',
  '.niche',
  '.format-grid',
  '.work-carousel',
  '.value-item',
  '.experience-card',
  '.price-row',
  '.terms',
  '.cv-heading',
  '.cv-entry',
  '.cv-skills-grid',
  '.software-heading',
  '.software-entry',
  '.software-skills-grid',
  '.project-hero-grid > *',
  '.three-heading',
  '.three-work-grid > *',
  '.contact > .wrap > .eyebrow',
  '.contact-grid > *',
];

export function initScrollReveal(container) {
  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle('scroll-reveal-active', entry.isIntersecting);
    });
  });

  container.querySelectorAll('main > * > section').forEach((section) => {
    const items = section.querySelectorAll(revealSelectors.join(','));
    items.forEach((item, index) => {
      item.classList.add('scroll-reveal-item');
      item.style.setProperty('--reveal-index', index);
      observer.observe(item);
    });
  });
}

async function startApp(loading) {
  const [
    { initToolbar, homeLinks },
    { loadCVComponents, cvLinks },
    { load3DComponents, threeDLinks },
    { loadSoftwareComponents, softwareLinks },
  ] = await Promise.all([
    import('./components/Toolbar/toolbar.js'),
    import('./components/CV/components/components.js'),
    import('./components/3D/components/components.js'),
    import('./components/software/components/components.js'),
  ]);

  const views = document.getElementById('views');
  const status = document.getElementById('view-status');
  const app = document.getElementById('app');
  const loadingPage = document.querySelector('.loading-page');
  const containers = {};
  const loads = {};
  let navigation = 0;
  let toolbar;
  let toolbarPromise;
  let activePage;
  let activeEntry;
  let transition;
  const keyboardOrigins = new WeakMap();

  if (!history.state?.routeReveal) {
    history.replaceState({ ...history.state, routeReveal: { index: 0 } }, '');
  }

  const routes = {
    cv: {
      links: [...cvLinks, { label: 'Edición', href: '?page=edicion', project: true }, { label: '3D', href: '?page=3d', project: true }, { label: 'Software', href: '?page=software', project: true }],
      brandHref: '#cv-perfil',
      async load(container) {
        const response = await fetch(new URL('./components/CV/CV.html', import.meta.url));
        if (!response.ok) throw new Error(`No se pudo cargar el CV: ${response.status}`);
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        container.append(page.querySelector('main'), page.querySelector('site-footer'));
        const stylesheet = document.createElement('link');
        stylesheet.rel = 'stylesheet';
        stylesheet.href = new URL('./components/CV/CV.css', import.meta.url).href;
        await Promise.all([
          new Promise((resolve, reject) => {
            stylesheet.addEventListener('load', resolve, { once: true });
            stylesheet.addEventListener('error', () => reject(new Error('No se pudieron cargar los estilos del CV')), { once: true });
            document.head.append(stylesheet);
          }),
          loadCVComponents(container),
        ]);
      },
    },
    edicion: {
      links: [...homeLinks, { label: 'VOLVER', href: '?page=cv' }],
      brandHref: '#inicio',
      async load(container) {
        const response = await fetch(new URL('./components/Edicion/Edicion.html', import.meta.url));
        if (!response.ok) throw new Error(`No se pudo cargar Edición: ${response.status}`);
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        container.append(page.querySelector('main'), page.querySelector('site-footer'));
        const stylesheet = document.createElement('link');
        stylesheet.rel = 'stylesheet';
        stylesheet.href = new URL('./components/Edicion/Edicion.css', import.meta.url).href;
        await new Promise((resolve, reject) => {
          stylesheet.addEventListener('load', resolve, { once: true });
          stylesheet.addEventListener('error', () => reject(new Error('No se pudieron cargar los estilos de Edición')), { once: true });
          document.head.append(stylesheet);
        });
        await import('./components/Edicion/Components/components.js');
      },
    },
    '3d': {
      links: [...threeDLinks, { label: 'VOLVER', href: '?page=cv' }],
      brandHref: '#3d-inicio',
      async load(container) {
        const response = await fetch(new URL('./components/3D/3D.html', import.meta.url));
        if (!response.ok) throw new Error(`No se pudo cargar 3D: ${response.status}`);
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        container.append(page.querySelector('main'), page.querySelector('site-footer'));
        const stylesheet = document.createElement('link');
        stylesheet.rel = 'stylesheet';
        stylesheet.href = new URL('./components/3D/3D.css', import.meta.url).href;
        await Promise.all([
          new Promise((resolve, reject) => {
            stylesheet.addEventListener('load', resolve, { once: true });
            stylesheet.addEventListener('error', () => reject(new Error('No se pudieron cargar los estilos de 3D')), { once: true });
            document.head.append(stylesheet);
          }),
          load3DComponents(container),
        ]);
      },
    },
    software: {
      links: [...softwareLinks, { label: 'VOLVER', href: '?page=cv' }],
      brandHref: '#software-perfil',
      async load(container) {
        const response = await fetch(new URL('./components/software/software.html', import.meta.url));
        if (!response.ok) throw new Error(`No se pudo cargar Software: ${response.status}`);
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        container.append(page.querySelector('main'), page.querySelector('site-footer'));
        const stylesheet = document.createElement('link');
        stylesheet.rel = 'stylesheet';
        stylesheet.href = new URL('./components/software/software.css', import.meta.url).href;
        await Promise.all([
          new Promise((resolve, reject) => {
            stylesheet.addEventListener('load', resolve, { once: true });
            stylesheet.addEventListener('error', () => reject(new Error('No se pudieron cargar los estilos de Software')), { once: true });
            document.head.append(stylesheet);
          }),
          loadSoftwareComponents(container),
        ]);
      },
    },
  };

  function currentRoute() {
    const page = new URLSearchParams(location.search).get('page')?.toLowerCase() || 'cv';
    return Object.hasOwn(routes, page) ? page : 'cv';
  }

  async function showRoute(reveal = null) {
    const request = ++navigation;
    if (transition) transition.skipTransition();
    const page = currentRoute();
    const route = routes[page];
    status.textContent = 'Cargando contenido…';
    status.hidden = false;

    if (!loads[page]) {
      const container = document.createElement('div');
      container.hidden = true;
      containers[page] = container;
      views.append(container);
      loads[page] = route.load(container).catch((error) => {
        container.remove();
        delete containers[page];
        delete loads[page];
        throw error;
      });
    }

    try {
      await loads[page];
      if (request !== navigation) return;
      const config = {
        links: route.links,
        brandHref: route.brandHref,
        sections: containers[page].querySelectorAll('main > * > section'),
      };
      if (!toolbarPromise) {
        toolbarPromise = initToolbar(document.querySelector('site-header'), config);
      }
      toolbar = await toolbarPromise;
      await loading.finished;
      if (request !== navigation) return;
      const positionView = () => {
        const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (reveal?.restore) window.scrollTo({ top: reveal.restore.y, left: reveal.restore.x, behavior: 'instant' });
        else if (target && containers[page].contains(target)) target.scrollIntoView({ behavior: 'instant' });
        else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      };
      if (!activePage) {
        Object.entries(containers).forEach(([name, container]) => { container.hidden = name !== page; });
        status.hidden = true;
        app.inert = true;
        app.hidden = false;
        toolbar.configure(config);
        positionView();
        await loading.reveal();
      }
      if (request !== navigation) return;
      const entry = history.state?.routeReveal;
      const updateView = () => {
        if (request !== navigation) return;
        Object.entries(containers).forEach(([name, container]) => { container.hidden = name !== page; });
        if (activePage !== page && containers.edicion) {
          containers.edicion.querySelectorAll('video[autoplay]').forEach((video) => {
            if (page !== 'edicion') video.pause();
            else video.play().catch((error) => console.warn('No se pudo reproducir el video:', error));
          });
        }
        activePage = page;
        activeEntry = entry;
        status.hidden = true;
        loading.destroy();
        loadingPage.remove();
        document.documentElement.classList.remove('is-loading');
        document.body.classList.remove('is-loading');
        app.inert = false;
        app.hidden = false;
        toolbar.configure(config);
        positionView();
      };

      if (reveal && activePage && activePage !== page && document.startViewTransition) {
        status.hidden = true;
        const x = Math.max(0, Math.min(innerWidth, reveal.x * innerWidth));
        const y = Math.max(0, Math.min(innerHeight, reveal.y * innerHeight));
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const root = document.documentElement;
        root.style.setProperty('--route-reveal-x', `${x}px`);
        root.style.setProperty('--route-reveal-y', `${y}px`);
        root.style.setProperty('--route-reveal-radius', `${radius}px`);
        root.classList.toggle('route-reveal-back', reveal.back);
        root.classList.add('route-reveal-active');
        const currentTransition = document.startViewTransition(updateView);
        transition = currentTransition;
        await currentTransition.finished;
        if (transition === currentTransition) {
          transition = null;
          root.classList.remove('route-reveal-active', 'route-reveal-back');
        }
      } else {
        updateView();
      }
    } catch (error) {
      if (request !== navigation) return;
      if (!toolbar) toolbarPromise = null;
      console.error(error);
      loading.destroy();
      loadingPage.remove();
      document.documentElement.classList.remove('is-loading');
      document.body.classList.remove('is-loading');
      app.inert = false;
      app.hidden = false;
      status.textContent = 'No se pudo cargar la vista. Recarga la página para volver a intentarlo.';
    }
  }

  document.addEventListener('click', (event) => {
    if (event.detail !== 0) return;
    const link = event.target.closest('a');
    if (!link) return;
    const rect = link.getBoundingClientRect();
    keyboardOrigins.set(event, { x: (rect.left + rect.width / 2) / innerWidth, y: (rect.top + rect.height / 2) / innerHeight });
  }, true);

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    if (link.getAttribute('href')?.startsWith('#')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.searchParams.has('page')) return;
    if (!Object.hasOwn(routes, url.searchParams.get('page'))) return;
    event.preventDefault();
    const origin = event.detail === 0
      ? keyboardOrigins.get(event)
      : { x: event.clientX / innerWidth, y: event.clientY / innerHeight };
    const scroll = { x: window.scrollX, y: window.scrollY };
    const previousEntry = { ...(history.state?.routeReveal || activeEntry), scroll };
    history.replaceState({ ...history.state, routeReveal: previousEntry }, '');
    const entry = { index: (previousEntry.index ?? 0) + 1, origin, returnScroll: scroll };
    const back = url.searchParams.get('page') === 'cv' && activePage !== 'cv';
    const backOrigin = activeEntry?.origin || origin;
    history.pushState({ routeReveal: entry }, '', url);
    showRoute({ ...(back ? backOrigin : origin), back, restore: back ? activeEntry?.returnScroll : null });
  });

  window.addEventListener('popstate', () => {
    const entry = history.state?.routeReveal;
    if (currentRoute() === activePage) {
      navigation++;
      if (transition) transition.skipTransition();
      status.hidden = true;
      activeEntry = entry || activeEntry;
      if (!entry && activeEntry) {
        history.replaceState({ ...history.state, routeReveal: activeEntry }, '');
      }
      return;
    }
    const back = !entry || entry.index < (activeEntry?.index ?? 0);
    const origin = (back ? activeEntry?.origin : entry?.origin) || { x: .5, y: .5 };
    showRoute({ ...origin, back, restore: entry?.scroll });
  });

  showRoute();
}

if (document.getElementById('app')) {
  const loading = initLoading(document.querySelector('.loading-page'));
  startApp(loading).catch((error) => {
    console.error(error);
    loading.destroy();
    document.querySelector('.loading-page').remove();
    document.documentElement.classList.remove('is-loading');
    document.body.classList.remove('is-loading');
    const app = document.getElementById('app');
    app.inert = false;
    app.hidden = false;
    document.getElementById('view-status').textContent = 'No se pudo cargar la vista. Recarga la página para volver a intentarlo.';
  });
}
