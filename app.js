/* ═══════════════════════════════════════════════════
   Alvaro Leon Estrella — Portfolio JS
   Scroll spy, reveal animations, cursor spotlight,
   project filters, mobile menu, copy email
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ── DOM references ──
  const sidebarLinks = document.querySelectorAll('.sidebar-nav a[data-section]');
  const sections = document.querySelectorAll('.section[id]');
  const revealEls = document.querySelectorAll('.reveal');
  const filterBtns = document.querySelectorAll('[data-filter]');
  const projectCards = document.querySelectorAll('.project-card');
  const copyBtn = document.getElementById('copyEmail');
  const toast = document.getElementById('toast');
  const spotlight = document.getElementById('spotlight');
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  const mobileLinks = mobileNav ? mobileNav.querySelectorAll('a') : [];

  // ══════════════════════════════
  // 1. SCROLL SPY
  // ══════════════════════════════
  function updateScrollSpy() {
    const scrollY = window.scrollY + 160;

    let currentSection = '';
    sections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      if (scrollY >= top && scrollY < top + height) {
        currentSection = section.id;
      }
    });

    sidebarLinks.forEach((link) => {
      const isActive = link.dataset.section === currentSection;
      link.classList.toggle('is-active', isActive);
    });
  }

  window.addEventListener('scroll', updateScrollSpy, { passive: true });
  updateScrollSpy();

  // ══════════════════════════════
  // 2. REVEAL ON SCROLL
  // ══════════════════════════════
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.add('is-visible');
        revealObserver.unobserve(target);
      });
    }, { threshold: 0.1 });
    revealEls.forEach((el) => {
      if (el.getBoundingClientRect().top >= window.innerHeight) revealObserver.observe(el);
    });
  }

  // ══════════════════════════════
  // 3. CURSOR SPOTLIGHT (desktop)
  // ══════════════════════════════
  if (spotlight && !reducedMotion.matches && window.innerWidth > 768) {
    document.addEventListener('mousemove', (e) => {
      spotlight.style.background =
        `radial-gradient(600px at ${e.clientX}px ${e.clientY}px, rgba(29, 78, 216, 0.07), transparent 80%)`;
    });
  }

  // ══════════════════════════════
  // 4. PROJECT FILTERS
  // ══════════════════════════════
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;

    const target = btn.dataset.filter;

    filterBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    projectCards.forEach((card) => {
      const categories = card.dataset.category ? card.dataset.category.split(' ') : [];
      const show = target === 'all' || categories.includes(target);
      card.classList.toggle('is-hidden', !show);
    });
  });

  // ══════════════════════════════
  // 5. COPY EMAIL
  // ══════════════════════════════
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = 'leonalvaro411@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
        showToast();
      } catch {
        window.location.href = 'mailto:' + email;
      }
    });
  }

  function showToast() {
    if (!toast) return;
    toast.classList.add('is-visible');
    setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  // ══════════════════════════════
  // 6. MOBILE MENU
  // ══════════════════════════════
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('is-open');
      menuToggle.classList.toggle('is-open', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    mobileLinks.forEach((link) => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('is-open');
        menuToggle.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  // ══════════════════════════════
  // 7. SMOOTH MOUSE-WHEEL SCROLL
  // ══════════════════════════════
  const finePointer = window.matchMedia('(pointer: fine)');
  let wheelFrame = 0;
  let wheelPosition = 0;
  let wheelTarget = 0;
  let previousFrameTime = 0;

  function stopWheelScroll() {
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
    previousFrameTime = 0;
  }

  function animateWheel(time) {
    const elapsed = previousFrameTime ? Math.min(time - previousFrameTime, 50) : 16;
    previousFrameTime = time;
    wheelPosition += (wheelTarget - wheelPosition) * (1 - Math.exp(-elapsed / 65));
    if (Math.abs(wheelTarget - wheelPosition) < 1) {
      window.scrollTo({ top: wheelTarget, behavior: 'instant' });
      stopWheelScroll();
      return;
    }
    window.scrollTo({ top: wheelPosition, behavior: 'instant' });
    wheelFrame = requestAnimationFrame(animateWheel);
  }

  window.addEventListener('wheel', (event) => {
    const { deltaMode, deltaX, deltaY } = event;
    const preciseGesture = deltaMode === 0 && (Math.abs(deltaY) < 50 || !Number.isInteger(deltaY));
    if (
      !event.cancelable || event.defaultPrevented || reducedMotion.matches || !finePointer.matches ||
      event.ctrlKey || event.shiftKey || Math.abs(deltaX) >= Math.abs(deltaY) || preciseGesture ||
      mobileNav?.classList.contains('is-open') || event.target.closest?.('input, textarea, select')
    ) {
      stopWheelScroll();
      return;
    }

    if (!wheelFrame) wheelPosition = wheelTarget = window.scrollY;

    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let distance = deltaY;
    if (deltaMode === 1) distance *= 32;
    if (deltaMode === 2) distance *= window.innerHeight;

    if ((wheelTarget - wheelPosition) * distance < 0) wheelTarget = wheelPosition;
    wheelTarget = Math.max(0, Math.min(max, wheelTarget + distance));
    event.preventDefault();
    if (!wheelFrame) wheelFrame = requestAnimationFrame(animateWheel);
  }, { passive: false });

  window.addEventListener('keydown', stopWheelScroll);
  window.addEventListener('pointerdown', stopWheelScroll);
  window.addEventListener('hashchange', stopWheelScroll);
  window.addEventListener('resize', stopWheelScroll);
  reducedMotion.addEventListener('change', stopWheelScroll);

})();
