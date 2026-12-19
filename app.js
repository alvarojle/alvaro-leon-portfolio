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
    group.classList.add('splash-group');
    for (const item of group.querySelectorAll(selector)) {
      const label = document.createElement('span');
      label.className = 'splash-label';
      label.append(...item.childNodes);
      item.append(label);
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'splash-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const padding = 11;
    const duration = 480;
    const contours = [1.01, .93, 1.08, .84, 1.03, .92, 1.11, .89, 1.02, .89, 1.09, .92, 1.03, .86, 1.08, .94];
    let current;
    let pointer;
    let frame = 0;

    function clear() {
      cancelAnimationFrame(frame);
      current = null;
      pointer = null;
      canvas.remove();
    }

    function paint(item, event) {
      cancelAnimationFrame(frame);
      current = item;
      pointer = event;
      const box = item.getBoundingClientRect();
      const width = box.width;
      const height = box.height;
      const ratio = Math.min(devicePixelRatio, 2);
      const viewWidth = width + padding * 2;
      const viewHeight = height + padding * 2;
      canvas.width = Math.ceil(viewWidth * ratio);
      canvas.height = Math.ceil(viewHeight * ratio);
      canvas.style.width = viewWidth + 'px';
      canvas.style.height = viewHeight + 'px';
      item.prepend(canvas);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const endX = padding + width * .5;
      const endY = padding + height * .5;
      const startX = event ? padding + Math.max(0, Math.min(width, event.clientX - box.left)) : endX;
      const startY = event ? padding + Math.max(0, Math.min(height, event.clientY - box.top)) : endY;
      const startTime = performance.now();

      function draw(time) {
        const t = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (time - startTime) / duration));
        const spread = 1 - (1 - t) ** 3;
        const crest = Math.sin(Math.min(1, t * 1.7) * Math.PI);
        const x = startX + (endX - startX) * spread;
        const y = startY + (endY - startY) * spread;
        const dark = item.classList.contains('is-active');
        ctx.clearRect(0, 0, viewWidth, viewHeight);

        // A liquid silhouette expands from the hit, then settles around the lettering.
        const points = contours.map((edge, i) => {
          const angle = i * 2 * Math.PI / contours.length;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const lobe = i % 3 === 1 ? 1 + crest * .26 : 1 - crest * .05;
          return [
            x + Math.sign(cos) * Math.abs(cos) ** .69 * (2 + width * .49 * spread) * edge * lobe,
            y + Math.sign(sin) * Math.abs(sin) ** .77 * (2 + height * .48 * spread) * edge * lobe,
          ];
        });
        const midpoint = (a, b) => [(a[0] + b[0]) * .5, (a[1] + b[1]) * .5];
        const gradient = ctx.createLinearGradient(x, y - height * .45, x, y + height * .5);
        gradient.addColorStop(0, dark ? '#5278ed' : '#bde3ff');
        gradient.addColorStop(.48, dark ? '#2d4ec5' : '#a5c9ff');
        gradient.addColorStop(1, dark ? '#263ea9' : '#91a9fa');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(...midpoint(points.at(-1), points[0]));
        for (const [i, point] of points.entries()) {
          ctx.quadraticCurveTo(...point, ...midpoint(point, points[(i + 1) % points.length]));
        }
        ctx.closePath();
        ctx.fill();

        // Smaller drops separate from the crest and remain as specks at the perimeter.
        ctx.fillStyle = dark ? '#6486ef' : '#93b6f7';
        for (let i = 0; i < 8; i++) {
          const flight = Math.max(0, Math.min(1, (t - .1 - i * .012) / .55));
          if (!flight) continue;
          const angle = i * Math.PI / 4 + .23;
          const dx = Math.cos(angle) * (width * .48 + 5);
          const dy = Math.sin(angle) * (height * .5 + 5);
          const dropX = startX + (endX + dx - startX) * flight;
          const dropY = startY + (endY + dy - startY) * flight - Math.sin(flight * Math.PI) * 6;
          const radius = (1.15 + i % 3 * .35) * Math.min(1, flight * 6);
          ctx.beginPath();
          ctx.ellipse(dropX, dropY, radius * (1.15 + crest * .8), radius, angle, 0, 2 * Math.PI);
          ctx.fill();
        }

        if (t < 1) frame = requestAnimationFrame(draw);
      }
      draw(startTime);
    }

    group.addEventListener('pointerover', (event) => {
      if (event.pointerType === 'touch') return;
      const item = event.target.closest(selector);
      if (item && item !== current) paint(item, event);
    });
    group.addEventListener('pointerout', (event) => {
      if (!current || current.contains(event.relatedTarget)) return;
      if (current.matches(':focus-visible')) paint(current);
      else clear();
    });
    group.addEventListener('focusin', (event) => {
      if (event.target.matches(selector + ':focus-visible')) paint(event.target);
    });
    group.addEventListener('focusout', (event) => {
      if (event.target === current && !current.matches(':hover')) clear();
    });
    if (selector === 'button') {
      group.addEventListener('click', (event) => {
        if (current && current.contains(event.target)) paint(current, pointer);
      });
    }
    window.addEventListener('resize', clear, { passive: true });
    reducedMotion.addEventListener('change', () => {
      if (current) paint(current, pointer);
    });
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
