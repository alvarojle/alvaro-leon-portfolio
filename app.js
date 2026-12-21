(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileLayout = window.matchMedia('(max-width: 800px)');
  const motionButton = document.querySelector('.motion-toggle');
  const motionGuide = document.querySelector('.motion-guide');
  const motionNote = document.getElementById('motion-note');
  const motionKey = 'portfolio-full-motion';
  let motionPreference = null;
  let lenis;
  let sectionArrival;

  try {
    const saved = localStorage.getItem(motionKey);
    if (saved !== null) motionPreference = saved === 'true';
  } catch {
    // The animation preference still works for the current page.
  }

  function shouldReduceMotion() {
    return !(motionPreference ?? !reducedMotion.matches);
  }

  const siteNav = document.getElementById('siteNav');
  const navLinks = [...siteNav.querySelectorAll('a')];
  const compactNavigation = window.matchMedia('(max-width: 920px)');
  const sections = [...document.querySelectorAll('main > section[id]')];
  const hero = document.getElementById('hero');
  const backToTop = document.getElementById('backToTop');
  const introSelector = '.hero-intro > *, .hero-details > *, .projects-heading';
  const revealSelector = `.reveal, .stack-category, .education-item, ${introSelector}`;
  const career = document.querySelector('.experience-list');
  const roles = [...career.querySelectorAll('.experience-item')];
  let navFrame = 0;
  let currentSection;
  let menuSelection;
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
    const scrollLimit = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPosition = window.scrollY;
    const atPageEnd = scrollPosition >= scrollLimit - 2;
    backToTop.inert = hero.getBoundingClientRect().bottom > guide;
    backToTop.toggleAttribute('data-progress-complete', !backToTop.inert && atPageEnd);
    if (!backToTop.inert) {
      const progress = atPageEnd ? 1 : Math.max(0, scrollPosition / Math.max(1, scrollLimit));
      backToTop.style.setProperty('--page-progress', (progress * 100).toFixed(2) + '%');
    }
    const section = atPageEnd
      ? sections.at(-1)
      : sections.findLast((item) => item.getBoundingClientRect().top <= guide);
    syncCareer(guide);
    if (!section || currentSection === section.id) return;
    currentSection = section.id;
    for (const link of navLinks) {
      if (link.hash === '#' + currentSection) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    syncNavHighlight();
  }

  function scheduleNavigation() {
    if (!navFrame) navFrame = requestAnimationFrame(syncNavigation);
  }

  window.addEventListener('scroll', scheduleNavigation, { passive: true });
  window.addEventListener('resize', scheduleNavigation, { passive: true });
  new ResizeObserver(scheduleNavigation).observe(document.body);
  syncNavigation();

  function configureMotion() {
    const enabled = !shouldReduceMotion();
    document.documentElement.toggleAttribute('data-full-motion', enabled);
    motionGuide.hidden = false;
    motionButton.setAttribute('aria-pressed', String(enabled));
    motionButton.querySelector('span').textContent = enabled ? 'activadas' : 'desactivadas';
    motionNote.textContent = enabled
      ? '(Déjalas activadas para ver el recorrido completo.)'
      : '(Actívalas para ver todas las transiciones.)';

    sectionArrival = undefined;
    lenis?.destroy();
    lenis = undefined;
    if (typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({
      autoRaf: true,
      lerp: 0.085,
      wheelMultiplier: 0.94,
      anchors: enabled ? { lerp: 0.1 } : false,
      smoothWheel: enabled,
      syncTouch: false,
      respectReducedMotion: !enabled,
      virtualScroll: ({ deltaX, deltaY }) => {
        if (deltaX || deltaY) sectionArrival = undefined;
      },
    });
  }

  configureMotion();

  let pageIntroTimer;

  function stopPageIntro() {
    clearTimeout(pageIntroTimer);
    document.documentElement.removeAttribute('data-page-intro');
  }

  function playPageIntro() {
    stopPageIntro();
    for (const element of document.querySelectorAll(introSelector)) element.classList.remove('is-visible');
    document.documentElement.setAttribute('data-page-intro', '');
    pageIntroTimer = setTimeout(stopPageIntro, 900);
  }

  if (!shouldReduceMotion() && window.scrollY === 0 && ['', '#hero'].includes(window.location.hash)) {
    playPageIntro();
  }

  function reveal(target, fromAbove) {
    target.classList.toggle('enters-from-top', fromAbove);
    target.classList.add('is-visible');
  }

  if ('IntersectionObserver' in window) {
    const introElements = document.documentElement.hasAttribute('data-page-intro')
      ? new Set(document.querySelectorAll(introSelector))
      : new Set();

    const reentry = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const { target, boundingClientRect, intersectionRect, rootBounds, isIntersecting, intersectionRatio } = entry;
        if (!isIntersecting) {
          introElements.delete(target);
          target.classList.remove('is-visible');
          if (!target.hidden) target.classList.remove('has-filtered');
          continue;
        }
        if (intersectionRatio < .14 || intersectionRect.height < Math.min(20, boundingClientRect.height)) continue;
        if (introElements.has(target) || target.classList.contains('is-visible')) continue;
        if (sectionArrival?.section.contains(target)) continue;
        if (document.documentElement.hasAttribute('data-page-intro') && target.matches(introSelector)) continue;
        reveal(target, boundingClientRect.top < (rootBounds?.top ?? 0));
      }
    }, { rootMargin: '-70px 0px 0px', threshold: [0, .14, .4, .7, 1] });
    document.querySelectorAll(revealSelector).forEach((element) => {
      reentry.observe(element);
    });
  }

  const diagram = document.querySelector('.case-diagram');
  const flowSteps = [...diagram.querySelectorAll('.flow-steps li')];
  const replay = diagram.querySelector('.flow-replay');
  const flowStatus = document.getElementById('flowStatus');
  const flowPhase = document.getElementById('flowPhase');
  const flowLog = document.getElementById('flowLog');
  const scenario = document.getElementById('flowScenario');
  const scenarioTrigger = scenario.querySelector('summary');
  const scenarioValue = document.getElementById('scenarioValue');
  const scenarioOptions = [...scenario.querySelectorAll('[data-scenario]')];
  let selectedScenario = 'approved';
  const checkoutEvents = [
    { step: 0, event: 'Sesión de checkout iniciada' },
    { step: 1, event: 'Confirmación de pago recibida por webhook' },
  ];
  const activated = { step: 3, event: 'Suscripción activada en el ERP' };
  const scenarios = {
    approved: [...checkoutEvents, { step: 2, event: 'Estado del pago sincronizado' }, activated],
    retry: [
      ...checkoutEvents,
      { step: 2, event: 'Sincronización interrumpida. Reintento pendiente', retry: true },
      { step: 2, event: 'Reintento de sincronización completado' },
      activated,
    ],
  };
  let flowTimer;
  let manualFlowRunning = false;

  function showFlowStep(index, retry = false) {
    for (const [position, step] of flowSteps.entries()) {
      step.classList.toggle('is-reached', position <= index);
      step.classList.toggle('is-running', position === index);
    }
    diagram.classList.toggle('is-retrying', retry);
  }

  function playFlow(manual = false) {
    if (shouldReduceMotion() && !manual) return;
    clearTimeout(flowTimer);
    manualFlowRunning = manual;
    const sequence = scenarios[selectedScenario];
    flowLog.replaceChildren();
    flowPhase.textContent = 'En curso';
    diagram.style.setProperty('--flow-progress', 0);
    showFlowStep(-1);

    let index = 0;
    function advance() {
      if (!sequence[index]) {
        showFlowStep(flowSteps.length);
        flowPhase.textContent = 'Completado';
        if (manual) flowStatus.textContent = 'Recorrido completado: la suscripción se ha activado.';
        manualFlowRunning = false;
        return;
      }

      const { step, event, retry } = sequence[index++];
      showFlowStep(step, retry);
      flowPhase.textContent = retry ? 'Reintento pendiente' : 'En curso';
      diagram.style.setProperty('--flow-progress', index / sequence.length);
      const item = document.createElement('li');
      const number = document.createElement('span');
      number.textContent = String(index).padStart(2, '0');
      number.setAttribute('aria-hidden', 'true');
      item.append(number, event);
      if (retry) item.classList.add('flow-warning');
      flowLog.append(item);
      if (flowLog.children.length > 3) flowLog.firstElementChild.remove();
      if (manual) flowStatus.textContent = event;
      flowTimer = setTimeout(advance, retry ? 1150 : 790);
    }
    flowTimer = setTimeout(advance, 110);
  }

  diagram.querySelector('.flow-controls').hidden = false;
  diagram.querySelector('.flow-console').hidden = false;
  replay.addEventListener('click', () => playFlow(true));
  for (const option of scenarioOptions) {
    option.addEventListener('click', () => {
      selectedScenario = option.dataset.scenario;
      scenarioValue.textContent = option.querySelector('strong').textContent;
      for (const item of scenarioOptions) item.setAttribute('aria-pressed', String(item === option));
      scenario.open = false;
      scenarioTrigger.focus();
      playFlow(true);
    });
  }
  scenario.addEventListener('keydown', (event) => {
    if (!scenario.open || event.key !== 'Escape') return;
    scenario.open = false;
    scenarioTrigger.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!scenario.contains(event.target)) scenario.open = false;
  });
  if ('IntersectionObserver' in window) {
    let entered = false;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          entered = false;
          if (!manualFlowRunning) clearTimeout(flowTimer);
        } else if (!entered && entry.intersectionRatio >= .32) {
          entered = true;
          if (!manualFlowRunning) playFlow();
        }
      }
    }, { threshold: [0, .32] });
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
            { translate: `${-direction * 24}px -8px`, opacity: 0 },
          ], { duration: 240, easing: 'cubic-bezier(.4, 0, .7, .2)', fill: 'forwards' }).onfinish = () => {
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
          easing: 'cubic-bezier(.23, 1, .32, 1)',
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
    stopPageIntro();
    clearProjectMotion();
    if (menuExit) setMenu(false, false);
  }

  reducedMotion.addEventListener('change', updateMotionPreference);
  motionButton.addEventListener('click', () => {
    motionPreference = shouldReduceMotion();
    try {
      localStorage.setItem(motionKey, String(motionPreference));
    } catch {
      // Browsers can disable storage in some contexts.
    }
    updateMotionPreference();
  });

  const menuToggle = document.getElementById('menuToggle');

  function syncNavHighlight() {
    const compact = compactNavigation.matches;
    if (compact && (!siteNav.hasAttribute('data-open') || siteNav.inert)) return;

    const link = menuSelection
      ?? siteNav.querySelector(compact ? 'a:focus' : 'a:focus-visible')
      ?? (compact ? null : siteNav.querySelector('a:hover'))
      ?? siteNav.querySelector('a[aria-current="location"]');
    siteNav.toggleAttribute('data-highlight', Boolean(link));
    if (!link) return;

    siteNav.style.setProperty('--nav-highlight-left', link.offsetLeft + 'px');
    siteNav.style.setProperty('--nav-highlight-width', link.offsetWidth + 'px');
    siteNav.style.setProperty('--nav-highlight-top', link.offsetTop + 'px');
    siteNav.style.setProperty('--nav-highlight-height', link.offsetHeight + 'px');
  }

  siteNav.addEventListener('pointerover', syncNavHighlight);
  siteNav.addEventListener('pointerleave', syncNavHighlight);
  siteNav.addEventListener('focusin', syncNavHighlight);
  siteNav.addEventListener('focusout', () => requestAnimationFrame(syncNavHighlight));
  const headerInner = document.querySelector('.header-inner');
  const navigationResize = new ResizeObserver(() => {
    const rootStyle = document.documentElement.style;
    if (compactNavigation.matches) {
      rootStyle.setProperty('--header', headerInner.getBoundingClientRect().height + 'px');
    } else {
      rootStyle.removeProperty('--header');
    }
    syncNavHighlight();
  });
  navigationResize.observe(headerInner);
  navigationResize.observe(siteNav);

  let menuCloseTimer;
  let menuExit;

  function setMenu(open, animate = true) {
    clearTimeout(menuCloseTimer);
    menuToggle.setAttribute('aria-expanded', String(open));

    if (!open && animate && compactNavigation.matches && !shouldReduceMotion() && siteNav.hasAttribute('data-open')) {
      if (menuExit) return;
      const { opacity, clipPath } = getComputedStyle(siteNav);
      siteNav.inert = true;
      const exit = siteNav.animate(
        [{ opacity, clipPath }, { opacity: 0, clipPath: 'inset(0 0 100% 0)' }],
        { duration: 180, easing: 'cubic-bezier(.4, 0, .45, 1)', fill: 'forwards' }
      );
      menuExit = exit;
      exit.onfinish = () => {
        if (menuExit === exit) setMenu(false, false);
      };
      return;
    }

    menuExit?.cancel();
    menuExit = undefined;
    menuSelection = undefined;
    siteNav.inert = false;
    siteNav.toggleAttribute('data-open', open);

    if (open) {
      const active = siteNav.querySelector('a[aria-current="location"]');
      siteNav.scrollTop = active ? Math.max(0, active.offsetTop + active.offsetHeight - siteNav.clientHeight + 8) : 0;
      syncNavHighlight();
    }
  }

  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  function navigateToSection(event) {
    const link = event.currentTarget;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(link.hash.slice(1));
    const smooth = section && lenis && !shouldReduceMotion();
    const returnsHome = section?.id === 'hero';
    const pointerArrival = event.detail > 0;
    if (!smooth) section?.toggleAttribute('data-pointer-arrival', pointerArrival);

    if (compactNavigation.matches && siteNav.contains(link)) {
      if (smooth && siteNav.hasAttribute('data-highlight') && link.getAttribute('aria-current') !== 'location') {
        clearTimeout(menuCloseTimer);
        menuSelection = link;
        syncNavHighlight();
        menuCloseTimer = setTimeout(() => setMenu(false), 110);
      } else {
        setMenu(false);
      }
    }
    if (returnsHome && compactNavigation.matches && siteNav.hasAttribute('data-open')) setMenu(false);
    if (!smooth) return;

    // Use a single Lenis journey so the reveal starts when this anchor reaches its destination.
    event.preventDefault();
    event.stopPropagation();
    stopPageIntro();
    const topInset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const scrollLimit = document.documentElement.scrollHeight - window.innerHeight;
    const destination = returnsHome ? 0 : Math.max(0, Math.min(scrollLimit, window.scrollY + section.getBoundingClientRect().top - topInset));
    const distance = destination - window.scrollY;
    const elements = [...section.querySelectorAll(revealSelector)];
    const arrival = { section };
    sectionArrival = arrival;
    for (const element of elements) element.classList.remove('is-visible');
    if (window.location.hash !== link.hash) history.pushState(null, '', link.hash);

    lenis.scrollTo(destination, {
      duration: Math.min(.95, .48 + Math.abs(distance) / 9000),
      easing: (progress) => 1 - (1 - progress) ** 3,
      onComplete: () => {
        // Let the browser commit the last scroll frame before starting the destination's reveal.
        requestAnimationFrame(() => {
          if (sectionArrival !== arrival) return;
          sectionArrival = undefined;
          section.tabIndex = -1;
          section.toggleAttribute('data-pointer-arrival', pointerArrival);
          section.focus({ preventScroll: true });
          if (returnsHome) {
            playPageIntro();
            return;
          }
          const visible = elements.filter((element) => {
            const { top, bottom, height } = element.getBoundingClientRect();
            return height > 0 && top < window.innerHeight - 10 && bottom > topInset;
          });
          for (const element of visible) {
            element.classList.remove('has-filtered');
            reveal(element, distance < -1);
          }
        });
      },
    });
  }
  const heroLinks = document.querySelectorAll('.hero-actions a[href^="#"], .hero-index a[href^="#"], .brand[href="#hero"]');
  for (const link of [...navLinks, ...heroLinks, backToTop]) {
    link.addEventListener('click', navigateToSection);
  }
  backToTop.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'touch' || shouldReduceMotion()) return;
    backToTop.firstElementChild.animate([
      { transform: 'translateY(1px) scale(.84)' },
      { transform: 'translateY(-3px)', offset: .58 },
      { transform: 'none' },
    ], { duration: 210, easing: 'ease-out' });
  });
  window.addEventListener('popstate', () => {
    if (!sectionArrival) return;
    sectionArrival = undefined;
    lenis?.reset();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !siteNav.hasAttribute('data-open')) return;
    menuToggle.focus({ preventScroll: true });
    setMenu(false);
  });
  compactNavigation.addEventListener('change', () => setMenu(false, false));

  const terminalToggle = document.getElementById('terminalToggle');
  const terminalLabel = document.getElementById('terminalLabel');
  const technicalProfile = document.getElementById('technicalProfile');

  function setProfileOpen(open) {
    technicalProfile.hidden = !open;
    terminalToggle.setAttribute('aria-expanded', String(open));
  }

  function syncProfileLayout() {
    const compact = mobileLayout.matches;
    terminalToggle.hidden = !compact;
    terminalLabel.hidden = compact;
    setProfileOpen(!compact);
  }

  terminalToggle.addEventListener('click', () => setProfileOpen(technicalProfile.hidden));
  mobileLayout.addEventListener('change', syncProfileLayout);
  syncProfileLayout();

  const emailButton = document.getElementById('copyEmail');
  const copyStatus = document.getElementById('copyStatus');
  let copyStatusTimer;
  emailButton.addEventListener('click', async () => {
    const email = 'leonalvaro411@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      copyStatus.textContent = 'Correo copiado';
      clearTimeout(copyStatusTimer);
      copyStatusTimer = setTimeout(() => { copyStatus.textContent = ''; }, 2200);
    } catch {
      window.location.href = 'mailto:' + email;
    }
  });
})();
