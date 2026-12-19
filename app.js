(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileLayout = window.matchMedia('(max-width: 800px)');
  const motionButton = document.querySelector('.motion-toggle');
  const motionKey = 'portfolio-full-motion';
  let motionOptIn = false;
  let lenis;

  try {
    motionOptIn = localStorage.getItem(motionKey) === 'true';
  } catch {
    // The animation preference still works for the current page.
  }

  function shouldReduceMotion() {
    return reducedMotion.matches && !motionOptIn;
  }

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

  function configureMotion() {
    const override = reducedMotion.matches && motionOptIn;
    document.documentElement.toggleAttribute('data-full-motion', override);
    motionButton.hidden = !reducedMotion.matches;
    motionButton.setAttribute('aria-pressed', String(override));
    motionButton.querySelector('span').textContent = override ? 'activadas' : 'desactivadas';

    lenis?.destroy();
    if (typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({
      autoRaf: true,
      lerp: 0.085,
      wheelMultiplier: 0.94,
      anchors: { lerp: 0.1 },
      syncTouch: false,
      respectReducedMotion: !override,
    });
  }

  configureMotion();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-visible');
        observer.unobserve(target);
      }
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal:not(.project-card, .experience-item), .stack-category, .education-item').forEach((element) => {
      if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element);
    });

    const reentry = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const { target, boundingClientRect, rootBounds, isIntersecting, intersectionRatio } = entry;
        if (!isIntersecting) {
          target.classList.remove('is-visible');
          if (!target.hidden) target.classList.remove('has-filtered');
          continue;
        }
        if (intersectionRatio < .14 || target.classList.contains('is-visible')) continue;
        const fromAbove = boundingClientRect.top < (rootBounds?.top ?? 0);
        target.classList.toggle('enters-from-top', fromAbove);
        target.classList.add('is-visible');
      }
    }, { rootMargin: '-70px 0px 0px', threshold: [0, .14] });
    document.querySelectorAll('.experience-item, .project-card:not(.project-card-featured)').forEach((element) => {
      reentry.observe(element);
    });
  }

  const diagram = document.querySelector('.case-diagram');
  const flowSteps = [...diagram.querySelectorAll('.flow-steps li')];
  const replay = diagram.querySelector('.flow-replay');
  const flowStatus = document.getElementById('flowStatus');
  let flowTimer;
  let manualFlowRunning = false;

  function showFlowStep(index) {
    for (const [position, step] of flowSteps.entries()) {
      step.classList.toggle('is-reached', position <= index);
      step.classList.toggle('is-running', position === index);
    }
  }

  function playFlow(manual = false) {
    clearTimeout(flowTimer);
    manualFlowRunning = manual;
    if (shouldReduceMotion() && !manual) {
      showFlowStep(flowSteps.length);
      return;
    }
    showFlowStep(-1);
    let step = 0;
    function advance() {
      showFlowStep(step);
      if (manual) {
        flowStatus.textContent = step < flowSteps.length
          ? `Paso ${step + 1} de ${flowSteps.length}: ${flowSteps[step].querySelector('strong').textContent}`
          : 'Recorrido completado: la suscripción se ha activado.';
      }
      step++;
      if (step <= flowSteps.length) flowTimer = setTimeout(advance, 630);
      else manualFlowRunning = false;
    }
    flowTimer = setTimeout(advance, 140);
  }

  replay.hidden = false;
  replay.addEventListener('click', () => playFlow(true));
  if ('IntersectionObserver' in window) {
    let entered = false;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          entered = false;
          if (!manualFlowRunning) clearTimeout(flowTimer);
        } else if (!entered && entry.intersectionRatio >= .4) {
          entered = true;
          if (!manualFlowRunning) playFlow();
        }
      }
    }, { threshold: [0, .4] });
    observer.observe(diagram);
  }

  const projectFilters = [...document.querySelectorAll('[data-filter]')];
  const projectCards = document.querySelectorAll('.project-card');
  const projectResults = document.getElementById('projectResults');
  const projectAnimations = new Map();
  const outgoingCards = new Set();

  function clearProjectMotion() {
    for (const animation of projectAnimations.values()) animation.cancel();
    projectAnimations.clear();
    for (const card of outgoingCards) card.remove();
    outgoingCards.clear();
  }

  for (const [buttonIndex, button] of projectFilters.entries()) {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      const previousIndex = projectFilters.findIndex((option) => option.getAttribute('aria-pressed') === 'true');
      const direction = buttonIndex >= previousIndex ? 1 : -1;
      const animate = !shouldReduceMotion() && typeof Element.prototype.animate === 'function';
      const previous = new Map();
      if (animate) {
        for (const card of projectCards) {
          if (!card.hidden) previous.set(card, card.getBoundingClientRect());
        }
      }
      clearProjectMotion();

      for (const option of projectFilters) {
        const active = option === button;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-pressed', String(active));
      }
      const visible = [];
      for (const card of projectCards) {
        const categories = card.dataset.category.split(' ');
        const matches = filter === 'all' || categories.includes(filter);
        const old = previous.get(card);
        if (!matches && old && old.bottom > 70 && old.top < innerHeight) {
          const outgoing = card.cloneNode(true);
          outgoing.classList.remove('is-visible');
          outgoing.classList.add('filter-exit');
          outgoing.setAttribute('aria-hidden', 'true');
          outgoing.inert = true;
          outgoing.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
          Object.assign(outgoing.style, {
            top: `${old.top + scrollY}px`,
            left: `${old.left + scrollX}px`,
            width: `${old.width}px`,
            height: `${old.height}px`,
          });
          document.body.append(outgoing);
          outgoingCards.add(outgoing);
          outgoing.animate([
            { translate: '0 0', opacity: 1 },
            { translate: `${-direction * 32}px -12px`, opacity: 0 },
          ], { duration: 240, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
            outgoing.remove();
            outgoingCards.delete(outgoing);
          };
        }
        card.classList.toggle('has-filtered', animate);
        card.hidden = !matches;
        if (!card.hidden) visible.push(card);
      }
      projectResults.textContent = visible.length === 1 ? '1 proyecto visible' : `${visible.length} proyectos visibles`;
      if (!animate) return;

      const destinations = visible.map((card) => card.getBoundingClientRect());
      for (const [index, card] of visible.entries()) {
        const old = previous.get(card);
        const next = destinations[index];
        if (next.bottom <= 70 || next.top >= window.innerHeight) {
          card.classList.remove('has-filtered');
          continue;
        }
        const x = old ? old.left - next.left : 0;
        const y = old ? old.top - next.top : 34;
        const stayed = old && Math.abs(x) + Math.abs(y) < 3;
        const offsetY = Math.max(-120, Math.min(120, y));
        const offsetX = Math.max(-120, Math.min(120, x));
        const motion = card.animate([
          { translate: `${stayed ? 0 : offsetX}px ${stayed ? direction * 28 : offsetY}px`, opacity: old && !stayed ? .84 : .35 },
          { translate: '0 0', opacity: 1 },
        ], {
          duration: stayed ? 520 : old ? 400 : 490,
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

  function updateMotionPreference() {
    configureMotion();
    if (!shouldReduceMotion()) return;
    clearTimeout(flowTimer);
    manualFlowRunning = false;
    showFlowStep(flowSteps.length);
    clearProjectMotion();
  }

  reducedMotion.addEventListener('change', updateMotionPreference);
  motionButton.addEventListener('click', () => {
    motionOptIn = !motionOptIn;
    try {
      localStorage.setItem(motionKey, String(motionOptIn));
    } catch {
      // Browsers can disable storage in some contexts.
    }
    updateMotionPreference();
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
