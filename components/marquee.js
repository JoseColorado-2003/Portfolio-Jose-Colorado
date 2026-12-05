export function initMarquees(container) {
  container.querySelectorAll('.cv-skills-grid, .format-grid, .software-skills-grid').forEach((marquee) => {
    if (marquee.classList.contains('marquee-ready')) return;

    const articles = Array.from(marquee.children);
    const midpoint = Math.ceil(articles.length / 2);
    const rows = [articles.slice(0, midpoint), articles.slice(midpoint)];

    rows.forEach((items, index) => {
      const row = document.createElement('div');
      row.className = 'marquee-row';
      row.tabIndex = 0;
      row.setAttribute('role', 'region');
      row.setAttribute('aria-label', `Fila ${index + 1} de tarjetas. Enfoca o toca para pausar el desplazamiento.`);
      const track = document.createElement('div');
      track.className = 'marquee-track';
      const copy = document.createElement('div');
      copy.className = 'marquee-copy';
      copy.append(...items);
      const duplicate = copy.cloneNode(true);
      duplicate.setAttribute('aria-hidden', 'true');
      duplicate.inert = true;
      track.append(copy, duplicate);

      let touchStart;
      row.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch') touchStart = { x: event.clientX, y: event.clientY };
      });
      row.addEventListener('pointerup', (event) => {
        if (event.pointerType !== 'touch' || !touchStart) return;
        const distance = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y);
        touchStart = null;
        if (distance < 10) row.classList.toggle('marquee-paused');
      });
      row.addEventListener('pointercancel', () => { touchStart = null; });

      row.append(track);
      marquee.append(row);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      let repetitions = 1;
      const updateCopies = () => {
        if (reducedMotion.matches || !row.clientWidth || !items.length) return;
        const gap = parseFloat(getComputedStyle(copy).columnGap);
        const cycleWidth = items.reduce((width, item) => width + item.getBoundingClientRect().width + gap, 0);
        if (!cycleWidth) return;
        const required = Math.max(1, Math.ceil(row.clientWidth / cycleWidth));
        if (required !== repetitions) {
          const repeats = [];
          for (let i = 1; i < required; i++) {
            items.forEach((item) => {
              const repeat = item.cloneNode(true);
              repeat.dataset.marqueeRepeat = '';
              repeat.setAttribute('aria-hidden', 'true');
              repeat.inert = true;
              repeats.push(repeat);
            });
          }
          copy.replaceChildren(...items, ...repeats);
          duplicate.replaceChildren(...Array.from(copy.children, (item) => item.cloneNode(true)));
          repetitions = required;
        }
        track.style.setProperty('--marquee-duration', `${copy.getBoundingClientRect().width / 40}s`);
      };
      reducedMotion.addEventListener('change', () => requestAnimationFrame(updateCopies));
      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(updateCopies);
        observer.observe(row);
        if (items[0]) observer.observe(items[0]);
      } else {
        window.addEventListener('resize', updateCopies);
        if ('IntersectionObserver' in window) new IntersectionObserver(updateCopies).observe(row);
        requestAnimationFrame(updateCopies);
      }
    });
    marquee.classList.add('marquee-ready');
  });
}
