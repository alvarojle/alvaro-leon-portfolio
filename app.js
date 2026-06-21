/* ═══════════════════════════════════════════════════
   Álvaro León Estrella — Portfolio JS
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
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) {
    // Immediately reveal all if user prefers reduced motion
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Stagger siblings slightly
            const el = entry.target;
            const parent = el.parentElement;
            const siblings = parent ? Array.from(parent.querySelectorAll(':scope > .reveal')) : [el];
            const idx = siblings.indexOf(el);
            const delay = Math.min(idx * 80, 400);

            setTimeout(() => {
              el.classList.add('is-visible');
            }, delay);

            revealObserver.unobserve(el);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  // ══════════════════════════════
  // 3. CURSOR SPOTLIGHT (desktop)
  // ══════════════════════════════
  if (spotlight && !prefersReducedMotion && window.innerWidth > 768) {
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
  // 7. SMOOTH SCROLL FOR ANCHOR LINKS
  // ══════════════════════════════
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Update URL without jumping
        history.pushState(null, '', href);
      }
    });
  });

})();
