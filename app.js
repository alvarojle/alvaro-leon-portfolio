(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileLayout = window.matchMedia('(max-width: 800px)');

  if (typeof window.Lenis === 'function') {
    new window.Lenis({
      autoRaf: true,
      lerp: 0.13,
      wheelMultiplier: 0.94,
      anchors: true,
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

    document.querySelectorAll('.reveal').forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element);
    });
  }

  const projectFilters = document.querySelectorAll('[data-filter]');
  const projectCards = document.querySelectorAll('.project-card');
  for (const button of projectFilters) {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      for (const option of projectFilters) {
        const active = option === button;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-pressed', String(active));
      }
      for (const card of projectCards) {
        const categories = card.dataset.category.split(' ');
        card.hidden = filter !== 'all' && !categories.includes(filter);
      }
    });
  }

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
