export const homeLinks = [
  { label: 'Inicio', href: '#inicio' },
  { label: 'Nichos', href: '#nichos' },
  { label: 'Servicios', href: '#formatos' },
  { label: 'Portfolio', href: '#trabajos' },
  { label: 'Proceso', href: '#valor' },
  { label: 'Experiencia', href: '#experiencia' },
  { label: 'Programas', href: '#programas' },
  { label: 'Innovación', href: '#innovacion' },
  { label: 'Contacto', href: '#contacto' },
];

export async function initToolbar(host, initialConfig) {
  const htmlUrl = new URL('./toolbar.html', import.meta.url);
  const cssUrl = new URL('./toolbar.css', import.meta.url);
  const toolbarVersion = '2';
  htmlUrl.searchParams.set('v', toolbarVersion);
  cssUrl.searchParams.set('v', toolbarVersion);
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = cssUrl.href;
  const stylesheetLoaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener('load', resolve, { once: true });
    stylesheet.addEventListener('error', () => reject(new Error(`No se pudo cargar ${cssUrl.pathname}`)), { once: true });
  });
  document.head.append(stylesheet);
  const [response] = await Promise.all([fetch(htmlUrl), stylesheetLoaded]);
  if (!response.ok) throw new Error(`No se pudo cargar ${htmlUrl.pathname}: ${response.status}`);
  host.innerHTML = await response.text();

  const toolbar = host.querySelector('.top');
  const links = host.querySelector('.links');
  const toggle = host.querySelector('.toggle');
  const brand = host.querySelector('.brand');
  const backdrop = host.querySelector('.toolbar-backdrop');
  const mobile = window.matchMedia('(max-width: 800px)');
  let sections = [];
  let scheduled = false;
  let returningFocus = false;

  function setProjectsState(open) {
    const button = links.querySelector('.toolbar-project-toggle');
    const menu = links.querySelector('.toolbar-project-menu');
    backdrop.classList.toggle('active', open && !mobile.matches);
    if (!button || !menu) return;
    button.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
  }

  function setMenuState(open) {
    links.classList.toggle('open', open);
    toolbar.classList.toggle('menu-open', open);
    document.body.classList.toggle('toolbar-menu-open', open);
    links.inert = mobile.matches && !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (!open) setProjectsState(false);
  }

  function update() {
    scheduled = false;
    const marker = toolbar.getBoundingClientRect().bottom;
    const current = sections.reduce((active, section) =>
      section.getBoundingClientRect().top <= marker ? section : active, sections[0]);
    if (!current) return;
    links.querySelectorAll('a[href^="#"]').forEach((link) => {
      if (link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const styles = getComputedStyle(current);
    for (const property of ['--toolbar-background', '--toolbar-text-color', '--toolbar-logo-color']) {
      const value = styles.getPropertyValue(property).trim();
      if (value) toolbar.style.setProperty(property, value);
      else toolbar.style.removeProperty(property);
    }
  }

  function scheduleUpdate() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }

  toggle.addEventListener('click', () => setMenuState(!links.classList.contains('open')));
  brand.addEventListener('click', () => setMenuState(false));
  links.addEventListener('click', (event) => {
    const projectToggle = event.target.closest('.toolbar-project-toggle');
    if (projectToggle) {
      setProjectsState(projectToggle.getAttribute('aria-expanded') !== 'true');
      return;
    }
    if (event.target.closest('a')) {
      const returnFocus = mobile.matches && links.classList.contains('open');
      setMenuState(false);
      if (returnFocus) toggle.focus({ preventScroll: true });
    }
  });
  links.addEventListener('pointerover', (event) => {
    if (mobile.matches || event.pointerType === 'touch') return;
    const projects = event.target.closest('.toolbar-projects');
    if (projects && !projects.contains(event.relatedTarget)) setProjectsState(true);
  });
  links.addEventListener('pointerout', (event) => {
    if (mobile.matches || event.pointerType === 'touch') return;
    const projects = event.target.closest('.toolbar-projects');
    if (projects && !projects.contains(event.relatedTarget) && !projects.querySelector(':focus-visible')) {
      setProjectsState(false);
    }
  });
  links.addEventListener('focusin', (event) => {
    if (!mobile.matches && !returningFocus && event.target.matches('.toolbar-project-toggle:focus-visible')) {
      setProjectsState(true);
    }
  });
  links.addEventListener('focusout', (event) => {
    const projects = event.target.closest('.toolbar-projects');
    if (!mobile.matches && projects && !projects.contains(event.relatedTarget)) setProjectsState(false);
  });
  backdrop.addEventListener('click', () => setProjectsState(false));
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.toolbar-projects')) setProjectsState(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Tab' && mobile.matches && links.classList.contains('open')) {
      const focusable = [brand, ...links.querySelectorAll('a, button'), toggle]
        .filter((element) => !element.closest('[inert]') && element.getClientRects().length);
      const index = focusable.indexOf(document.activeElement);
      if (event.shiftKey && index <= 0) {
        event.preventDefault();
        focusable[focusable.length - 1].focus();
      } else if (!event.shiftKey && (index === -1 || index === focusable.length - 1)) {
        event.preventDefault();
        focusable[0].focus();
      }
      return;
    }
    if (event.key !== 'Escape') return;
    const projectToggle = links.querySelector('.toolbar-project-toggle[aria-expanded="true"]');
    if (projectToggle) {
      setProjectsState(false);
      returningFocus = true;
      projectToggle.focus();
      returningFocus = false;
    } else if (links.classList.contains('open')) {
      setMenuState(false);
      toggle.focus();
    }
  });
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  mobile.addEventListener('change', () => setMenuState(false));
  window.addEventListener('resize', scheduleUpdate);

  function configure({ links: items, sections: viewSections, brandHref }) {
    sections = Array.from(viewSections);
    brand.href = brandHref;
    let projectMenu;
    const navigationItems = [];
    items.forEach(({ label, href, project }) => {
      const link = document.createElement('a');
      link.textContent = label;
      link.setAttribute('href', href);
      if (!project) {
        navigationItems.push(link);
        return;
      }

      if (!projectMenu) {
        const wrapper = document.createElement('div');
        wrapper.className = 'toolbar-projects';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'toolbar-project-toggle';
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-controls', 'toolbar-project-menu');
        button.textContent = 'Proyectos';
        projectMenu = document.createElement('div');
        projectMenu.className = 'toolbar-project-menu';
        projectMenu.id = 'toolbar-project-menu';
        projectMenu.inert = true;
        wrapper.append(button, projectMenu);
        navigationItems.push(wrapper);
      }
      link.style.setProperty('--menu-index', projectMenu.children.length);
      projectMenu.append(link);
    });
    navigationItems.forEach((item, index) => item.style.setProperty('--menu-index', index));
    links.replaceChildren(...navigationItems);
    setMenuState(false);
    update();
  }

  configure(initialConfig);
  return { configure };
}
