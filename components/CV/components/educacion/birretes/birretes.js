export async function initBirretes(container) {
  const section = container.querySelector('#cv-educacion');
  if (!section) return;

  const htmlUrl = new URL('./birretes.html', import.meta.url);
  const cssUrl = new URL('./birretes.css', import.meta.url);
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = cssUrl.href;
  const stylesheetLoaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener('load', resolve, { once: true });
    stylesheet.addEventListener('error', () => reject(new Error(`No se pudo cargar ${cssUrl.pathname}`)), { once: true });
  });
  document.head.append(stylesheet);
  const [markup] = await Promise.all([
    fetch(htmlUrl).then((response) => {
      if (!response.ok) throw new Error(`No se pudo cargar ${htmlUrl.pathname}: ${response.status}`);
      return response.text();
    }),
    stylesheetLoaded,
  ]);
  section.querySelector('[data-birretes]').innerHTML = markup;

  if (!('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const caps = section.querySelector('.cv-graduation-caps');
  const template = caps.querySelector('.cv-graduation-cap');
  const extraCaps = document.createDocumentFragment();
  for (let index = 0; index < 54; index++) {
    const cap = template.cloneNode(true);
    cap.classList.remove('cv-graduation-cap-1');
    cap.style.left = `${(index * 37 + 3) % 93}%`;
    cap.style.setProperty('--cap-drift', `${(index * 29 % 91) - 45}px`);
    cap.style.setProperty('--cap-delay', `${(index * 19 % 71) / 100}s`);
    cap.style.setProperty('--cap-duration', `${1.8 + (index * 13 % 9) / 10}s`);
    cap.style.setProperty('--cap-scale', `${.65 + (index * 7 % 56) / 100}`);
    cap.style.setProperty('--cap-angle', `${(index * 37 % 181) - 90}deg`);
    extraCaps.append(cap);
  }
  caps.append(extraCaps);

  section.classList.add('education-pending');
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    section.classList.remove('education-pending');
    section.classList.add('education-celebrating');
  }, { rootMargin: '0px 0px -15% 0px' });
  observer.observe(section);
}