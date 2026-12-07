// Page motion that plain CSS cannot do: reveal on scroll, the top bar state,
// the tilt of the demo window, and the light that follows the pointer on cards.
export function startEffects() {
  const root = document.documentElement;
  root.classList.add('js');

  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        reveal.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  for (const node of document.querySelectorAll('[data-reveal]')) {
    reveal.observe(node);
  }

  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const stage = document.querySelector<HTMLElement>('[data-stage]');
  let queued = false;
  const update = () => {
    queued = false;
    const view = window.innerHeight;
    const scroll = window.scrollY;
    nav?.classList.toggle('scrolled', scroll > 24);
    root.style.setProperty(
      '--hero',
      Math.min(1, scroll / (view * 0.7)).toFixed(3),
    );
    if (stage) {
      const top = stage.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, (view - top) / (view * 0.8)));
      stage.style.setProperty('--p', (p * p * (3 - 2 * p)).toFixed(3));
    }
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  const onPointer = (event: PointerEvent) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-spot]',
    );
    if (!card) return;
    const box = card.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    card.style.setProperty('--mx', `${x.toFixed(1)}px`);
    card.style.setProperty('--my', `${y.toFixed(1)}px`);
    if (card.dataset.spot === 'tilt' && event.pointerType === 'mouse') {
      card.style.setProperty('--ry', ((x / box.width - 0.5) * 5).toFixed(2));
      card.style.setProperty('--rx', ((0.5 - y / box.height) * 5).toFixed(2));
    }
  };
  const onPointerOut = (event: PointerEvent) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-spot]',
    );
    if (!card || card.contains(event.relatedTarget as Node | null)) return;
    card.style.setProperty('--rx', '0');
    card.style.setProperty('--ry', '0');
  };
  document.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('pointerout', onPointerOut, { passive: true });

  // the small copy button beside the email: icon turns into a check for a moment
  const copyTimers = new WeakMap<HTMLElement, number>();
  const onCopy = async (event: MouseEvent) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-copy]',
    );
    if (!button) return;
    const text = button.dataset.copy ?? '';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const field = document.createElement('textarea');
      field.value = text;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    const note = button.querySelector('[data-copy-status]');
    if (note) note.textContent = 'Copied';
    button.classList.add('copied');
    window.clearTimeout(copyTimers.get(button));
    copyTimers.set(
      button,
      window.setTimeout(() => {
        button.classList.remove('copied');
        if (note) note.textContent = '';
      }, 1800),
    );
  };
  document.addEventListener('click', onCopy);

  return () => {
    reveal.disconnect();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    document.removeEventListener('pointermove', onPointer);
    document.removeEventListener('pointerout', onPointerOut);
    document.removeEventListener('click', onCopy);
  };
}
