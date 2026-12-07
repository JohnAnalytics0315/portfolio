/*
  Section-to-section transitions and HUD.
  - Boot intro (once per session, skipped with reduced motion)
  - Warp shutter for in-page navigation, synced with the 3D scene through `fx:warp`
  - Section rail with live position and scroll meter
  - Scan-line reveal and text decode when a section enters the viewport
  - Holographic tilt on the hero portrait card
*/
(() => {
  const root = document.documentElement;
  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduceQuery.matches;
  const sections = [...document.querySelectorAll('[data-fx-code]')];
  const lastCode = sections.length ? sections[sections.length - 1].dataset.fxCode : '00';
  const GLYPHS = '01<>/\\[]{}#*+=_ABCDEFXZ';
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  /* Text decode: characters scramble, then lock in from left to right. Only used on monospace labels. */
  function decode(element, duration = 650) {
    if (!element || still() || element.dataset.fxDecoding) return;
    const nodes = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeValue.trim()) nodes.push([node, node.nodeValue]);
    }
    if (!nodes.length) return;
    element.dataset.fxDecoding = '1';
    const begin = performance.now();
    const step = now => {
      const progress = Math.min(1, (now - begin) / duration);
      for (const [node, text] of nodes) {
        let out = '';
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          out += ch.trim() === '' || i < text.length * progress ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        node.nodeValue = out;
      }
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        for (const [node, text] of nodes) node.nodeValue = text;
        delete element.dataset.fxDecoding;
      }
    };
    requestAnimationFrame(step);
  }

  /* ---------- Boot intro ---------- */
  const boot = document.querySelector('.fx-boot');
  const hero = document.querySelector('.hero');

  function introHero() {
    if (!hero) return;
    hero.classList.add('fx-hero-live');
    decode(hero.querySelector('.eyebrow'), 800);
  }

  if (boot && root.classList.contains('fx-booting')) {
    const pct = boot.querySelector('[data-boot-pct]');
    const bar = boot.querySelector('[data-boot-bar]');
    const status = boot.querySelector('[data-boot-status]');
    const lines = ['Calibrating priors', 'Loading signal field', 'Estimating uncertainty', 'Ready'];
    const begin = performance.now();
    const MIN = 1050;
    const MAX = 2400;
    let ready = Boolean(window.__fxReady);
    let lineIndex = -1;
    addEventListener('fx:ready', () => { ready = true; }, {once: true});

    const finish = () => {
      try { sessionStorage.setItem('fx-booted', '1'); } catch (error) { /* storage can be blocked */ }
      boot.classList.add('is-leaving');
      setTimeout(introHero, 260);
      setTimeout(() => {
        root.classList.remove('fx-booting');
        boot.remove();
      }, 900);
    };

    const tick = now => {
      const elapsed = now - begin;
      let progress = Math.min(1, elapsed / MIN);
      if (!ready && elapsed < MAX) progress = Math.min(progress, .9);
      const eased = 1 - (1 - progress) ** 3;
      pct.textContent = String(Math.round(eased * 100)).padStart(3, '0');
      bar.style.transform = `scaleX(${eased})`;
      const nextLine = Math.min(lines.length - 1, Math.floor(eased * (lines.length - .01)));
      if (nextLine !== lineIndex) {
        lineIndex = nextLine;
        status.textContent = lines[lineIndex];
      }
      if (progress >= 1 && (ready || elapsed >= MAX)) finish();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else {
    root.classList.remove('fx-booting');
    if (boot) boot.remove();
    requestAnimationFrame(introHero);
  }

  /* ---------- Sector labels and reveal targets ---------- */
  const RISE = [
    '.shead', '.services-head', '.case-text > *', '.case-fig',
    '.toolkit > div', '.method > div', '.footer-top', '.footer-note'
  ].join(',');

  sections.forEach((section, index) => {
    if (index === 0) return;
    const code = section.dataset.fxCode;
    const name = section.dataset.fxName || '';
    const tag = document.createElement('div');
    tag.className = 'fx-sector';
    tag.setAttribute('aria-hidden', 'true');
    tag.innerHTML = `<span class="fx-sector-code">${code}</span><span class="fx-sector-name">${name}</span><span class="fx-sector-line"></span><span class="fx-sector-index">SEC ${code} / ${lastCode}</span>`;
    section.prepend(tag);

    let order = 0;
    section.querySelectorAll(RISE).forEach(element => {
      if (element.closest('.observe')) return;
      element.classList.add('fx-rise');
      element.style.setProperty('--fx-i', String(Math.min(order++, 8)));
    });
    if (!still()) section.classList.add('fx-armed');
  });

  const revealSection = section => {
    section.classList.add('fx-in');
    decode(section.querySelector('.fx-sector-name'), 700);
    section.querySelectorAll('.eyebrow').forEach((eyebrow, i) => setTimeout(() => decode(eyebrow, 700), 120 + i * 90));
  };

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        revealSection(entry.target);
        sectionObserver.unobserve(entry.target);
      }
    }, {rootMargin: '0px 0px -16% 0px', threshold: 0});
    sections.slice(1).forEach(section => sectionObserver.observe(section));
  } else {
    sections.forEach(revealSection);
  }

  /* ---------- Warp shutter ---------- */
  const SLATS = 7;
  const warp = document.createElement('div');
  warp.className = 'fx-warp';
  warp.setAttribute('aria-hidden', 'true');
  warp.innerHTML = `${Array.from({length: SLATS}, (_, i) => `<i class="fx-warp-slat" style="--s:${i}"></i>`).join('')}
    <div class="fx-warp-label"><span class="fx-warp-code"></span><span class="fx-warp-name"></span><span class="fx-warp-bar"></span></div>`;
  document.body.appendChild(warp);
  const slats = [...warp.querySelectorAll('.fx-warp-slat')];
  const warpLabel = warp.querySelector('.fx-warp-label');
  const warpCode = warp.querySelector('.fx-warp-code');
  const warpName = warp.querySelector('.fx-warp-name');
  let travelling = false;

  const sectionOf = target => target.closest('[data-fx-code]') || target;

  function jump(target, hash) {
    if (target.id === 'top') scrollTo({top: 0, behavior: 'instant'});
    else target.scrollIntoView({behavior: 'instant', block: 'start'});
    if (hash && location.hash !== hash) history.pushState(null, '', hash);
    const focusTarget = sectionOf(target);
    if (!focusTarget.hasAttribute('tabindex')) focusTarget.setAttribute('tabindex', '-1');
    focusTarget.focus({preventScroll: true});
  }

  async function travel(target, hash) {
    if (travelling) return;
    if (still() || typeof warp.animate !== 'function') {
      jump(target, hash);
      return;
    }
    travelling = true;
    const section = sectionOf(target);
    warpCode.textContent = section.dataset.fxCode || '';
    warpName.textContent = section.dataset.fxName || '';
    warp.classList.add('is-active');
    dispatchEvent(new CustomEvent('fx:warp', {detail: {on: true}}));

    const easing = 'cubic-bezier(.76,0,.24,1)';
    const closing = slats.map((slat, i) => {
      slat.style.transformOrigin = i % 2 ? 'right center' : 'left center';
      return slat.animate([{transform: 'scaleX(0)'}, {transform: 'scaleX(1)'}],
        {duration: 360, delay: i * 30, easing, fill: 'forwards'});
    });
    const labelIn = warpLabel.animate(
      [{opacity: 0, transform: 'translateY(14px)', filter: 'blur(6px)'}, {opacity: 1, transform: 'none', filter: 'blur(0)'}],
      {duration: 320, delay: 230, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards'});
    setTimeout(() => decode(warpName, 420), 230);

    await Promise.all(closing.map(animation => animation.finished));
    jump(target, hash);
    await wait(260);
    dispatchEvent(new CustomEvent('fx:warp', {detail: {on: false}}));

    const labelOut = warpLabel.animate([{opacity: 1}, {opacity: 0, transform: 'translateY(-10px)'}],
      {duration: 200, easing: 'ease-in', fill: 'forwards'});
    const opening = slats.map((slat, i) => {
      slat.style.transformOrigin = i % 2 ? 'left center' : 'right center';
      return slat.animate([{transform: 'scaleX(1)'}, {transform: 'scaleX(0)'}],
        {duration: 420, delay: 60 + (SLATS - 1 - i) * 30, easing, fill: 'forwards'});
    });
    await Promise.all(opening.map(animation => animation.finished));

    [...closing, ...opening, labelIn, labelOut].forEach(animation => animation.cancel());
    warp.classList.remove('is-active');
    revealSection(section);
    travelling = false;
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.classList.contains('skip')) return;
    const id = decodeURIComponent(link.getAttribute('href').slice(1));
    const target = id && document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    travel(target, `#${id}`);
  });

  /* ---------- Section rail ---------- */
  const rail = document.createElement('nav');
  rail.className = 'fx-rail';
  rail.setAttribute('aria-label', 'Section navigator');
  const railList = document.createElement('ol');
  const railButtons = sections.map(section => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `Go to ${section.dataset.fxName}`);
    button.innerHTML = `<span class="fx-rail-label" aria-hidden="true"><span class="fx-rail-code">${section.dataset.fxCode}</span>${section.dataset.fxName}</span><i aria-hidden="true"></i>`;
    button.addEventListener('click', () => travel(section, `#${section.id}`));
    item.appendChild(button);
    railList.appendChild(item);
    return button;
  });
  rail.appendChild(railList);
  rail.insertAdjacentHTML('beforeend', '<div class="fx-rail-meter" aria-hidden="true"><span></span></div><p class="fx-rail-pct" aria-hidden="true"><span data-rail-pct>000</span>%</p>');
  document.body.appendChild(rail);
  const meter = rail.querySelector('.fx-rail-meter span');
  const pctOut = rail.querySelector('[data-rail-pct]');

  let railFrame = 0;
  let activeIndex = -1;
  const syncRail = () => {
    railFrame = 0;
    const travelHeight = document.documentElement.scrollHeight - innerHeight;
    const progress = travelHeight > 0 ? Math.min(1, Math.max(0, scrollY / travelHeight)) : 0;
    meter.style.transform = `scaleY(${progress})`;
    pctOut.textContent = String(Math.round(progress * 100)).padStart(3, '0');
    let next = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= innerHeight * .45) next = i;
    });
    if (progress > .995) next = sections.length - 1;
    if (next !== activeIndex) {
      railButtons[activeIndex]?.removeAttribute('aria-current');
      railButtons[next].setAttribute('aria-current', 'true');
      activeIndex = next;
      root.dataset.fxSection = sections[next].dataset.fxCode;
    }
  };
  const queueRail = () => { if (!railFrame) railFrame = requestAnimationFrame(syncRail); };
  addEventListener('scroll', queueRail, {passive: true});
  addEventListener('resize', queueRail);
  syncRail();

  /* ---------- Holographic portrait tilt ---------- */
  const holo = document.querySelector('[data-holo] .holo-body');
  if (hero && holo) {
    hero.addEventListener('pointermove', event => {
      if (still() || event.pointerType !== 'mouse') return;
      const rect = holo.getBoundingClientRect();
      const x = (event.clientX - (rect.left + rect.width / 2)) / innerWidth;
      const y = (event.clientY - (rect.top + rect.height / 2)) / innerHeight;
      holo.style.setProperty('--tilt-x', `${(x * 22).toFixed(2)}deg`);
      holo.style.setProperty('--tilt-y', `${(y * -16).toFixed(2)}deg`);
      holo.style.setProperty('--gx', `${(50 + x * 120).toFixed(1)}%`);
      holo.style.setProperty('--gy', `${(50 + y * 120).toFixed(1)}%`);
    }, {passive: true});
    hero.addEventListener('pointerleave', () => {
      for (const property of ['--tilt-x', '--tilt-y', '--gx', '--gy']) holo.style.removeProperty(property);
    });
  }
})();
