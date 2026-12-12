import { loadSharedContact } from '../../Contact/contact.js';
import { initMarquees, initScrollReveal } from '../../../server.js';

const componentFolders = {
  'software-perfil-section': 'perfil',
  'software-experiencia-section': 'experiencia',
  'software-habilidades-section': 'habilidades',
  'software-programas-section': 'programas',
  'software-innovacion-section': 'innovacion',
};

export const softwareLinks = [
  { label: 'Perfil', href: '#software-perfil' },
  { label: 'Experiencia', href: '#software-experiencia' },
  { label: 'Habilidades', href: '#software-habilidades' },
  { label: 'Programas', href: '#software-programas' },
  { label: 'Innovación', href: '#software-innovacion' },
  { label: 'Contacto', href: '#software-contacto' },
];

class SoftwareComponent extends HTMLElement {
  connectedCallback() {
    if (this.loadPromise) return;

    const name = componentFolders[this.localName];
    const htmlUrl = new URL(`./${name}/${name}.html`, import.meta.url);
    const cssUrl = new URL(`./${name}/${name}.css`, import.meta.url);
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = cssUrl.href;
    const stylesheetLoaded = new Promise((resolve, reject) => {
      stylesheet.addEventListener('load', resolve, { once: true });
      stylesheet.addEventListener('error', () => reject(new Error(`No se pudo cargar ${cssUrl.pathname}`)), { once: true });
    });
    document.head.append(stylesheet);
    this.loadPromise = Promise.all([
      fetch(htmlUrl).then((response) => {
        if (!response.ok) throw new Error(`No se pudo cargar ${htmlUrl.pathname}: ${response.status}`);
        return response.text();
      }),
      stylesheetLoaded,
    ]).then(([markup]) => {
      this.innerHTML = markup;
      this.querySelectorAll('[src]').forEach((element) => {
        element.setAttribute('src', new URL(element.getAttribute('src'), new URL('../../', import.meta.url)).href);
      });
    });
  }
}

Object.keys(componentFolders).forEach((tagName) => {
  customElements.define(tagName, class extends SoftwareComponent {});
});

function initSoftwareTitle(container) {
  const title = container.querySelector('#software-perfil .project-hero-title');
  if (!title) return;

  const parts = Array.from(title.querySelectorAll('[data-scramble-part]'), (element) => ({
    element,
    characters: Array.from(element.textContent),
  }));
  const letters = parts.reduce((count, part) => count + part.characters.filter((character) => /\p{L}/u.test(character)).length, 0);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches || !letters) return;

  const start = () => {
    if (reducedMotion.matches) return;
    const alphabet = 'abcdefghijklmnopqrstuvwxyz';
    const started = performance.now();
    let timer;
    const finish = () => {
      clearInterval(timer);
      parts.forEach(({ element, characters }) => { element.textContent = characters.join(''); });
      reducedMotion.removeEventListener('change', onMotionChange);
    };
    const onMotionChange = () => {
      if (reducedMotion.matches) finish();
    };
    const update = () => {
      const locked = Math.floor(Math.max(0, performance.now() - started - 150) / 80);
      if (locked >= letters) {
        finish();
        return;
      }
      let index = 0;
      parts.forEach(({ element, characters }) => {
        element.textContent = characters.map((character) => {
          if (!/\p{L}/u.test(character)) return character;
          if (index++ < locked) return character;
          const choices = alphabet.replace(character.toLowerCase(), '');
          const randomLetter = choices[Math.floor(Math.random() * choices.length)];
          return character === character.toUpperCase() ? randomLetter.toUpperCase() : randomLetter;
        }).join('');
      });
    };
    reducedMotion.addEventListener('change', onMotionChange);
    update();
    timer = setInterval(update, 65);
  };

  if (!('IntersectionObserver' in window)) {
    start();
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    start();
  });
  observer.observe(title);
}

export async function loadSoftwareComponents(container) {
  const components = container.querySelectorAll(Object.keys(componentFolders).join(','));
  await Promise.all([...Array.from(components, (component) => component.loadPromise), loadSharedContact(container)]);
  initMarquees(container);
  initScrollReveal(container);
  initSoftwareTitle(container);
}

if (document.body.dataset.view === 'software') {
  try {
    await loadSoftwareComponents(document);
    const { initToolbar } = await import('../../Toolbar/toolbar.js');
    await initToolbar(document.querySelector('site-header'), {
      links: [...softwareLinks, { label: 'VOLVER', href: '../CV/CV.html' }],
      sections: document.querySelectorAll('main > * > section'),
      brandHref: '#software-perfil',
    });
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  } catch (error) {
    console.error(error);
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = 'No se pudo cargar Software. Recarga la página para volver a intentarlo.';
    document.body.prepend(message);
  }
}
