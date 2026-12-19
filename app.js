(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileLayout = window.matchMedia('(max-width: 800px)');

  const navLinks = [...document.querySelectorAll('.site-nav a, .mobile-nav a')];
  const sections = [...document.querySelectorAll('main > section[id]')];
  const career = document.querySelector('.experience-list');
  const roles = [...career.querySelectorAll('.experience-item')];
  let navFrame = 0;
  let currentSection;
  let currentRole;
  let careerProgress;

  function syncCareer(guide) {
    const { top, height } = career.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (guide - top - 32) / Math.max(1, height - 56)));
    const active = guide >= top && guide < top + height
      ? roles.findLast((role) => role.getBoundingClientRect().top <= guide)
      : undefined;
    const nextProgress = progress.toFixed(3);
    if (nextProgress !== careerProgress) {
      career.style.setProperty('--career-progress', nextProgress);
      careerProgress = nextProgress;
    }
    if (currentRole === active) return;
    currentRole?.classList.remove('is-current');
    active?.classList.add('is-current');
    currentRole = active;
  }

  function syncNavigation() {
    navFrame = 0;
    const guide = window.innerHeight * .32;
    const section = sections.findLast((item) => item.getBoundingClientRect().top <= guide);
    syncCareer(guide);
    if (!section || currentSection === section.id) return;
    currentSection = section.id;
    for (const link of navLinks) {
      if (link.hash === '#' + currentSection) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function scheduleNavigation() {
    if (!navFrame) navFrame = requestAnimationFrame(syncNavigation);
  }

  window.addEventListener('scroll', scheduleNavigation, { passive: true });
  window.addEventListener('resize', scheduleNavigation, { passive: true });
  syncNavigation();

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

    document.querySelectorAll('.reveal:not(.project-card-featured), .stack-category, .education-item').forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element);
    });
  }

  const diagram = document.querySelector('.case-diagram');
  const flowSteps = [...diagram.querySelectorAll('.flow-steps li')];
  const replay = diagram.querySelector('.flow-replay');
  let flowTimer;

  function showFlowStep(index) {
    for (const [position, step] of flowSteps.entries()) {
      step.classList.toggle('is-reached', position <= index);
      step.classList.toggle('is-running', position === index);
    }
  }

  function playFlow() {
    clearTimeout(flowTimer);
    if (reducedMotion.matches) {
      showFlowStep(flowSteps.length);
      return;
    }
    showFlowStep(-1);
    let step = 0;
    function advance() {
      showFlowStep(step++);
      if (step <= flowSteps.length) flowTimer = setTimeout(advance, 630);
    }
    flowTimer = setTimeout(advance, 140);
  }

  replay.hidden = false;
  replay.addEventListener('click', playFlow);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      clearTimeout(flowTimer);
      showFlowStep(flowSteps.length);
    }
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      playFlow();
    }, { threshold: .4 });
    observer.observe(diagram);
  }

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
        card.classList.add('has-filtered');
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
