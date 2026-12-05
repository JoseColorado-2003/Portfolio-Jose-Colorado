import { loadSharedContact } from '../../Contact/contact.js';
import { initScrollReveal } from '../../../server.js';
import { initMarquees } from '../../marquee.js';

const componentFolders = {
  'software-perfil-section': 'perfil',
  'software-experiencia-section': 'experiencia',
  'software-habilidades-section': 'habilidades',
};

export const softwareLinks = [
  { label: 'Perfil', href: '#software-perfil' },
  { label: 'Experiencia', href: '#software-experiencia' },
  { label: 'Habilidades', href: '#software-habilidades' },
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

export async function loadSoftwareComponents(container) {
  const components = container.querySelectorAll(Object.keys(componentFolders).join(','));
  await Promise.all([...Array.from(components, (component) => component.loadPromise), loadSharedContact(container)]);
  initMarquees(container);
  initScrollReveal(container);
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
