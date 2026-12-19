(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileLayout = window.matchMedia('(max-width: 800px)');

  if (typeof window.Lenis === 'function') {
    new window.Lenis({
      autoRaf: true,
      lerp: 0.085,
      wheelMultiplier: 0.94,
      anchors: { lerp: 0.1 },
      syncTouch: false,
      respectReducedMotion: true,
    });
  }

  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-visible');
        observer.unobserve(target);
      }
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal:not(.project-card)').forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element);
    });
  }

  function addSplash(group, selector) {
    const marker = document.createElement('span');
    const ink = document.createElement('span');
    marker.className = 'splash-marker';
    marker.setAttribute('aria-hidden', 'true');
    ink.className = 'splash-ink';
    marker.append(ink);
    group.prepend(marker);
    group.classList.add('splash-group');

    let current;
    let pulse;
    function mark(item, pointer) {
      const wasVisible = marker.classList.contains('is-present');
      current = item;
      if (!wasVisible) marker.classList.add('is-positioning');

      const box = item.getBoundingClientRect();
      marker.style.setProperty('--x', `${item.offsetLeft}px`);
      marker.style.setProperty('--y', `${item.offsetTop}px`);
      marker.style.setProperty('--sx', box.width / 100);
      marker.style.setProperty('--sy', box.height / 40);
      marker.classList.add('is-present');

      if (!wasVisible) {
        marker.getBoundingClientRect();
        marker.classList.remove('is-positioning');
      }

      pulse?.cancel();
      if (reducedMotion.matches || typeof ink.animate !== 'function') return;
      const fraction = (value, start, size) => Math.max(0, Math.min(100, 100 * (value - start) / size));
      ink.style.setProperty('--ink-x', pointer ? `${fraction(pointer.clientX, box.left, box.width)}%` : '50%');
      ink.style.setProperty('--ink-y', pointer ? `${fraction(pointer.clientY, box.top, box.height)}%` : '50%');
      pulse = ink.animate([
        { transform: 'translate(-50%, -50%) scale(0)', opacity: .95 },
        { transform: 'translate(-50%, -50%) scale(.8)', opacity: .8, offset: .42 },
        { transform: 'translate(-50%, -50%) scale(1.35)', opacity: 0 },
      ], { duration: 490, easing: 'cubic-bezier(.19, .72, .26, 1)' });
    }

    function clear() {
      current = null;
      marker.classList.remove('is-present');
      pulse?.cancel();
    }

    group.addEventListener('pointerover', (event) => {
      if (event.pointerType === 'touch') return;
      const item = event.target.closest(selector);
      if (item && item !== current) mark(item, event);
    });
    group.addEventListener('pointerleave', () => {
      const focused = group.querySelector(`${selector}:focus-visible`);
      if (focused) mark(focused);
      else clear();
    });
    group.addEventListener('focusin', (event) => {
      if (event.target.matches(`${selector}:focus-visible`)) mark(event.target);
    });
    group.addEventListener('focusout', (event) => {
      if (!group.contains(event.relatedTarget) && !group.matches(':hover')) clear();
    });
    window.addEventListener('resize', clear, { passive: true });
    reducedMotion.addEventListener('change', () => pulse?.cancel());
  }

  for (const nav of document.querySelectorAll('.site-nav, .mobile-nav')) addSplash(nav, 'a');
  addSplash(document.querySelector('.filters'), 'button');

  const projectFilters = document.querySelectorAll('[data-filter]');
  const projectCards = document.querySelectorAll('.project-card');
  const projectResults = document.getElementById('projectResults');
  const projectAnimations = new Map();

  for (const button of projectFilters) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const filter = button.dataset.filter;
      const animate = !reducedMotion.matches && typeof Element.prototype.animate === 'function';
      const previous = new Map();
      if (animate) {
        for (const card of projectCards) {
          if (!card.hidden) previous.set(card, card.getBoundingClientRect());
        }
      }
      for (const animation of projectAnimations.values()) animation.cancel();
      projectAnimations.clear();

      for (const option of projectFilters) {
        const active = option === button;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-pressed', String(active));
      }
      const visible = [];
      for (const card of projectCards) {
        const categories = card.dataset.category.split(' ');
        card.hidden = filter !== 'all' && !categories.includes(filter);
        if (!card.hidden) visible.push(card);
      }
      projectResults.textContent = visible.length === 1 ? '1 proyecto visible' : `${visible.length} proyectos visibles`;
      if (!animate) return;

      const destinations = visible.map((card) => card.getBoundingClientRect());
      for (const [index, card] of visible.entries()) {
        const old = previous.get(card);
        const next = destinations[index];
        const x = old ? old.left - next.left : 0;
        const y = old ? old.top - next.top : 28;
        const offsetY = Math.max(-120, Math.min(120, y));
        const offsetX = Math.max(-120, Math.min(120, x));
        const motion = card.animate([
          { translate: `${offsetX}px ${offsetY}px`, opacity: old ? .82 : 0 },
          { translate: '0 0', opacity: 1 },
        ], {
          duration: old ? 360 : 440,
          delay: old ? 0 : Math.min(index * 40, 120),
          easing: 'cubic-bezier(.22, 1, .36, 1)',
          fill: 'backwards',
        });
        projectAnimations.set(card, motion);
        motion.onfinish = () => {
          if (projectAnimations.get(card) === motion) projectAnimations.delete(card);
        };
      }
    });
  }

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    for (const animation of projectAnimations.values()) animation.cancel();
    projectAnimations.clear();
  });

  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');

  function setMenu(open) {
    mobileNav.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
  }

  menuToggle.addEventListener('click', () => setMenu(mobileNav.hidden));
  mobileNav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || mobileNav.hidden) return;
    setMenu(false);
    menuToggle.focus();
  });
  mobileLayout.addEventListener('change', () => setMenu(false));

  const emailButton = document.getElementById('copyEmail');
  const toast = document.getElementById('toast');
  let toastTimer;
  emailButton.addEventListener('click', async () => {
    const email = 'leonalvaro411@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      toast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
    } catch {
      window.location.href = 'mailto:' + email;
    }
  });
})();
