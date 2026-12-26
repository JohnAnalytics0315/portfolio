/*
  Arjohn M. Calig-onan · Portfolio motion engine
  - Preloader with counter, then a staged hero entrance
  - Inertial wheel scrolling (native scroll position, so sticky/anchors/keyboard still work)
  - One rAF loop drives every scroll-linked effect: hero break-apart, parallax, velocity marquee,
    pinned horizontal Power BI gallery, research clip reveal and the stair climb
  - Split-word heading reveals, staggered element reveals, counters
  - Cursor follower, magnetic buttons, card glow and tilt, floating chart previews
  - Red wipe transition for in-page navigation
  - Power BI report viewer
  Everything falls back to static content with prefers-reduced-motion.
*/
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const fineQuery = matchMedia('(hover: hover) and (pointer: fine)');
  const desktopQuery = matchMedia('(min-width: 901px)');
  let still = reduceQuery.matches;
  const fine = () => fineQuery.matches;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const pad = n => String(n).padStart(2, '0');
  const absTop = el => el.getBoundingClientRect().top + scrollY;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* =========================================================
     Power BI project data
     ========================================================= */
  const PROJECTS = {
    airline: {
      num: '10', title: 'U.S. Airline Delays', domain: 'Aviation · Operations',
      span: 'BTS arrivals, Jun 2003 – Jan 2025',
      summary: 'Two decades of U.S. Bureau of Transportation Statistics arrival data, cleaned in Python and SQL, then modelled in Power BI to show where on-time performance slips: by year, delay cause, airport and carrier.',
      highlights: ['7.55M arrivals in 2024, 78.1% of them on time', 'October was the best month to fly at 86% on time; July was the worst at 68%', 'Late-arriving aircraft cause 41% of the 110.5M minutes lost'],
      pages: ['Overview', 'Cover', 'Delay causes', 'Carriers'], reportPages: 5, measures: 30,
      tools: 'Python · SQL (SQLite) · Power BI · DAX'
    },
    dataco: {
      num: '09', title: 'DataCo Supply Chain', domain: 'Supply chain · Logistics',
      span: 'Jan 2015 – Jan 2018 · 180,519 order lines',
      summary: 'A six-page supply chain report on a star schema built from 180,519 order lines and 469,977 web page views. The headline: revenue holds at about $11M a year while late deliveries run above half of shipments.',
      highlights: ['$33.05M net sales, $3.97M profit and 65,752 orders', '57.3% of shipped order lines arrive late; First Class ships late every time', '1,488 suspected-fraud orders flagged, all paid by bank transfer'],
      pages: ['Executive overview', 'Sales & products', 'Customers & markets', 'Delivery performance', 'Order risk', 'Web engagement'], reportPages: 6, measures: 119,
      tools: 'Power BI · DAX · Power Query · star schema'
    },
    finance: {
      num: '08', title: 'Big Tech Financial Statements', domain: 'Corporate finance',
      span: '11 listed companies · 2009–2022',
      summary: 'Income statements for 11 listed companies, including Apple, Microsoft, Amazon and Nvidia, drawn as a Sankey from revenue to net income, with margin trends and company drill-downs.',
      highlights: ['$1.64T combined revenue in 2022, up 8.7%', 'Net income fell 14.1% to $274B, and Amazon accounts for most of the drop', 'Combined market value down 36% on 2021'],
      pages: ['Overview', 'Performance', 'Company'], reportPages: 4, measures: 37,
      tools: 'Power BI · DAX'
    },
    hr: {
      num: '07', title: 'IBM HR Attrition', domain: 'People analytics',
      span: '1,470 employees · IBM HR sample',
      summary: 'An attrition study on the IBM HR dataset: who leaves, when they leave, and how pay, overtime and satisfaction differ for the people who stay.',
      highlights: ['16.1% attrition: 237 of 1,470 employees left', 'Ages 18–24 leave at 39.2%; sales representatives at 39.8%', '28.3% of employees work overtime'],
      pages: ['Overview', 'Attrition', 'People & pay', 'Satisfaction'], reportPages: 4, measures: 48,
      tools: 'Power BI · DAX'
    },
    olist: {
      num: '06', title: 'Olist E-commerce', domain: 'Retail · Marketplace',
      span: 'Sep 2016 – Oct 2018 · 9 linked tables',
      summary: 'Brazilian marketplace data from nine linked tables (orders, items, payments, reviews, sellers and geolocation), presented in a dark gold theme I designed and exported as a reusable theme file.',
      highlights: ['R$13.59M revenue across 99,441 orders', '93.2% on-time delivery and an average review of 4.09 / 5', 'Only 3.1% of 96,096 customers ordered more than once'],
      pages: ['Overview', 'Sales & products', 'Customers & regions', 'Delivery & reviews'], reportPages: 4, measures: 62,
      tools: 'Power BI · DAX · custom theme JSON'
    },
    procurement: {
      num: '05', title: 'UK Public Procurement', domain: 'Public sector · Spend',
      span: 'Contracts Finder, 2014–2025 · 695 MB',
      summary: 'A 695 MB Contracts Finder extract of UK government contract awards, turned into a four-page view of buyers, suppliers, regional supply flows and how competitive each award was.',
      highlights: ['60.6K contracts awarded in 2024 by 2,534 public buyers', '13.6% of awards made directly, with no competition', '65% of awards go to a supplier in another region'],
      pages: ['Overview', 'Supply network', 'Suppliers', 'Competition'], reportPages: 4, measures: 83,
      tools: 'Power BI · DAX · Power Query'
    },
    realestate: {
      num: '04', title: 'USA Housing Market', domain: 'Real estate',
      span: '2,226,382 listings · 54 states & territories',
      summary: 'Realtor listings across the United States, with pages for pricing, locations, individual listings and market trends.',
      highlights: ['$1.16T in listed value; median price $325,000', '36% sell-through: 812,009 of 2,226,382 listings sold', 'State medians run from $140K in Alaska to $669K in California'],
      pages: ['Overview', 'Pricing', 'Locations', 'Listings', 'Trends'], reportPages: 5, measures: 97,
      tools: 'Power BI · DAX'
    },
    nba: {
      num: '03', title: 'NBA Playoff Forecast', domain: 'Sports analytics',
      span: 'ESPN results to 23 Dec 2026 · 25 seasons',
      summary: 'A forecast of which teams will make the NBA playoffs. Python rates every team, allows for missing players and plays the rest of the season 20,000 times; GitHub Actions repeats it daily and Power BI shows the result.',
      highlights: ['78.2% of calls correct after 10 games, against 69.7% for picking the current top 8', 'Tested on 11 past seasons using only what was known at the time', 'From about 40 games the standings are just as accurate, and the report says so'],
      pages: ['Playoff picture', 'Season in context', 'Team trend', 'Model'], reportPages: 4, measures: 77,
      tools: 'Python · scikit-learn · GitHub Actions · Power BI · DAX',
      repo: 'https://github.com/JohnAnalytics0315/NBA-Playoff-Forecast'
    },
    crypto: {
      num: '02', title: 'Crypto Market Risk Tracker', domain: 'Crypto · Market risk',
      span: '10 coins · 12 months to 24 Dec 2026',
      summary: 'A daily pipeline, a tested forecasting model and a four-page report on ten large cryptocurrencies, built around one question: did taking more risk pay off?',
      highlights: ['Eight of ten coins lost value; their combined worth fell 44% to $1.39T', 'LSTM volatility forecast with 15.8% lower error than a simple guess on unseen data', 'No model beat “same price as today”, so the report shows a tested price range instead'],
      pages: ['Overview', 'Coin', 'Risk', 'Forecast'], reportPages: 4, measures: 46,
      tools: 'Python · SQLite · PyTorch · Power BI · DAX · Deneb',
      repo: 'https://github.com/JohnAnalytics0315/crypto-market-risk-tracker'
    },
    marketing: {
      num: '01', title: 'Customer & Marketing Intelligence', domain: 'Retail · Marketing',
      span: 'UCI Online Retail II · Dec 2009 – Dec 2011',
      summary: 'More than a million online retail transactions, cleaned and segmented in Python, then presented as five pages on sales, markets, customer segments, retention and who to focus on next.',
      highlights: ['Champions are 20.2% of customers and bring in 73.6% of revenue', '72.4% of customers order again, after a median of 57 days', '1,447 At Risk customers, who spent £2.67M over two years, ranked for win-back'],
      pages: ['Overview', 'Markets', 'Customers', 'Retention', 'Next year'], reportPages: 5, measures: 47,
      tools: 'Python · scikit-learn · Power BI · DAX · Power Query',
      repo: 'https://github.com/JohnAnalytics0315/E-Commerce-Customer-Intelligence-Marketing-Performance-Analysis'
    }
  };

  /* =========================================================
     Text splitting
     ========================================================= */
  function splitWords(el) {
    let index = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.nodeValue.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const outer = document.createElement('span');
            const inner = document.createElement('span');
            outer.className = 'w';
            inner.textContent = part;
            inner.style.setProperty('--i', index++);
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
    el.classList.add('split');
  }
  $$('[data-split]').forEach(splitWords);

  const mega = $('[data-hero-mega]');
  const megaWraps = [];
  if (mega) {
    // "|" separates lines; every character gets its own wrapper for the entrance and the scroll break-apart
    const lines = mega.textContent.trim().split('|');
    mega.textContent = '';
    let i = 0;
    lines.forEach(text => {
      const line = document.createElement('span');
      line.className = 'mega-line';
      [...text.trim()].forEach(char => {
        const wrap = document.createElement('span');
        const ch = document.createElement('span');
        wrap.style.display = 'inline-block';
        ch.className = 'ch';
        ch.textContent = char === ' ' ? '\u00A0' : char;
        ch.style.setProperty('--i', i++);
        wrap.appendChild(ch);
        line.appendChild(wrap);
        megaWraps.push(wrap);
      });
      mega.appendChild(line);
    });
  }

  /* =========================================================
     Preloader → hero entrance
     ========================================================= */
  const heroVideo = $('.hero-video');
  function ready() {
    root.classList.add('is-ready');
    if (heroVideo) { heroVideo.muted = true; heroVideo.play().catch(() => {}); }
  }

  (function runLoader() {
    const loader = $('.loader');
    if (!loader || !root.classList.contains('is-loading')) {
      if (loader) loader.remove();
      requestAnimationFrame(ready);
      return;
    }
    const count = $('[data-loader-count]', loader);
    const bar = $('[data-loader-bar]', loader);
    const status = $('[data-loader-status]', loader);
    const lines = ['Loading signal', 'Fitting models', 'Rendering dashboards', 'Ready'];
    const MIN = root.classList.contains('is-return') ? 700 : 1700;
    const MAX = 4500;
    let loaded = document.readyState === 'complete';
    addEventListener('load', () => { loaded = true; }, {once: true});
    const start = performance.now();
    let shown = 0;
    let line = -1;
    const tick = now => {
      const elapsed = now - start;
      let goal = Math.min(1, elapsed / MIN);
      if (!loaded && elapsed < MAX) goal = Math.min(goal, .86);
      shown = lerp(shown, goal, .14);
      if (goal === 1 && shown > .995) shown = 1;
      const e = easeOut(shown);
      count.textContent = String(Math.round(shown * 100)).padStart(3, '0');
      bar.style.transform = `scaleX(${e})`;
      const next = Math.min(lines.length - 1, Math.floor(shown * (lines.length - .01)));
      if (next !== line) { line = next; status.textContent = lines[line]; }
      if (shown >= 1) {
        try { sessionStorage.setItem('zx-seen', '1'); } catch (error) { /* storage blocked */ }
        loader.classList.add('is-leaving');
        root.classList.remove('is-loading');
        setTimeout(ready, 380);
        setTimeout(() => loader.remove(), 1400);
      } else {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  })();

  /* =========================================================
     Inertial wheel scrolling
     ========================================================= */
  const smooth = {on: false, target: 0, current: 0};
  const maxScroll = () => root.scrollHeight - innerHeight;

  addEventListener('wheel', event => {
    if (still || event.ctrlKey || root.classList.contains('is-locked') || root.classList.contains('is-loading')) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.target.closest && event.target.closest('[data-native-scroll]')) return;
    event.preventDefault();
    let delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 36;
    else if (event.deltaMode === 2) delta *= innerHeight;
    if (!smooth.on) { smooth.current = scrollY; smooth.target = scrollY; smooth.on = true; }
    smooth.target = clamp(smooth.target + delta, 0, maxScroll());
  }, {passive: false});
  const stopSmooth = () => { smooth.on = false; };
  addEventListener('keydown', stopSmooth);
  addEventListener('pointerdown', stopSmooth);
  addEventListener('touchstart', stopSmooth, {passive: true});

  function stepSmooth(dt) {
    if (!smooth.on) return;
    const t = 1 - Math.pow(1 - .1, dt / 16.67);
    smooth.current = lerp(smooth.current, smooth.target, t);
    if (Math.abs(smooth.target - smooth.current) < .5) { smooth.current = smooth.target; smooth.on = false; }
    scrollTo(0, smooth.current);
  }

  function jumpTo(y) {
    smooth.on = false;
    scrollTo({top: y, behavior: 'instant'});
  }

  /* =========================================================
     Layout cache (recomputed on resize / content changes)
     ========================================================= */
  const L = {};
  const hero = $('.hero');
  const heroPerson = $('[data-hero-person]');
  const heroBg = $('[data-hero-bg]');
  const heroCopy = $('[data-hero-copy]');
  const nav = $('[data-nav]');
  const navLinks = $$('.nav-links a').map(a => ({a, el: $(a.getAttribute('href'))})).filter(x => x.el);
  const parallax = $$('[data-speed]').map(el => ({el, speed: parseFloat(el.dataset.speed) || 0, top: 0, h: 0}));
  const marquee = $('[data-marquee]');
  const marqueeTrack = marquee && $('.marquee-track', marquee);
  const pbi = $('[data-pbi]');
  const pbiTrack = $('[data-pbi-track]');
  const pbiCards = pbiTrack ? $$('.pbi-card', pbiTrack) : [];
  const pbiImgs = pbiCards.map(card => $('img', card));
  const pbiBar = $('[data-pbi-bar]');
  const pbiCurrent = $('[data-pbi-current]');
  const pbiWord = $('[data-pbi-word]');
  const pbiViewport = $('.pbi-viewport');
  const researchStage = $('[data-research-stage]');
  const researchMedia = $('[data-research-media]');
  const researchVideo = $('.research-video');
  const cta = $('[data-cta]');

  if (marqueeTrack) {
    // Duplicate the run so the loop is seamless.
    [...marqueeTrack.children].forEach(node => marqueeTrack.appendChild(node.cloneNode(true)));
  }

  function layout() {
    L.vh = innerHeight;
    L.vw = innerWidth;
    L.heroH = hero ? hero.offsetHeight : L.vh;
    parallax.forEach(p => { p.el.style.transform = ''; p.top = absTop(p.el); p.h = p.el.offsetHeight; });
    navLinks.forEach(link => { link.top = absTop(link.el); });
    if (marquee) { L.marqueeTop = absTop(marquee); L.marqueeH = marquee.offsetHeight; L.marqueeHalf = marqueeTrack.scrollWidth / 2; }

    if (pbi && pbiTrack) {
      L.pbiPinned = desktopQuery.matches;
      if (L.pbiPinned) {
        pbiTrack.style.transform = 'none';
        L.pbiTravel = Math.max(0, pbiTrack.scrollWidth - L.vw);
        pbi.style.height = `${L.vh + L.pbiTravel + L.vh * .35}px`;
        L.pbiTop = absTop(pbi);
        L.pbiRange = pbi.offsetHeight - L.vh;
        L.cardLefts = pbiCards.map(card => card.offsetLeft);
        L.cardW = pbiCards[0] ? pbiCards[0].offsetWidth : 0;
      } else {
        pbi.style.removeProperty('height');
        pbiTrack.style.transform = '';
        pbiImgs.forEach(img => img && img.style.removeProperty('--px'));
      }
    }
    if (researchStage) { L.resTop = absTop(researchStage); L.resH = researchStage.offsetHeight; }
    if (cta) { L.ctaTop = absTop(cta); L.ctaH = cta.offsetHeight; }
    L.max = maxScroll();
    force = true;
  }

  let layoutTimer = 0;
  const queueLayout = () => { clearTimeout(layoutTimer); layoutTimer = setTimeout(layout, 120); };
  addEventListener('resize', queueLayout);
  addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  if ('ResizeObserver' in window) {
    let lastH = 0;
    new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - lastH) > 4) { lastH = h; queueLayout(); }
    }).observe(document.body);
  }

  /* =========================================================
     Scroll-linked effects
     ========================================================= */
  let force = true;
  let navLastY = 0;
  let activeNav = null;

  function updateNav(y) {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', y > 40);
    const delta = y - navLastY;
    if (Math.abs(delta) > 6) {
      nav.classList.toggle('is-hidden', delta > 0 && y > L.vh * .8 && !root.classList.contains('is-locked'));
      navLastY = y;
    }
    nav.style.setProperty('--progress', L.max > 0 ? clamp(y / L.max, 0, 1).toFixed(4) : 0);
    let next = null;
    navLinks.forEach(link => { if (link.top <= y + L.vh * .4) next = link.a; });
    if (next !== activeNav) {
      if (activeNav) activeNav.removeAttribute('aria-current');
      if (next) next.setAttribute('aria-current', 'true');
      activeNav = next;
    }
  }

  function updateHero(y) {
    if (!hero || still) return;
    if (y > L.heroH * 1.3 && !force) return;
    const p = clamp(y / L.heroH, 0, 1);
    // Depth separation: background drifts slowest, the portrait sinks.
    if (heroBg) heroBg.style.transform = `translate3d(0, ${(p * 30).toFixed(1)}%, 0)`;
    if (heroPerson) heroPerson.style.transform = `translate3d(-50%, ${(p * 12).toFixed(2)}%, 0) scale(${(1 - p * .06).toFixed(4)})`;
    if (heroCopy) {
      heroCopy.style.transform = `translate3d(0, ${(p * -110).toFixed(1)}px, 0)`;
      heroCopy.style.opacity = clamp(1 - p * 1.7, 0, 1).toFixed(3);
    }
    if (mega && megaWraps.length) {
      const mid = (megaWraps.length - 1) / 2;
      megaWraps.forEach((wrap, i) => {
        const c = i - mid;
        const lift = 60 + (i % 3) * 45;
        wrap.style.transform = `translate3d(${(c * p * 34).toFixed(1)}px, ${(-p * lift).toFixed(1)}px, 0) rotate(${(c * p * 2.4).toFixed(2)}deg)`;
      });
      mega.style.opacity = clamp(1 - p * 1.25, 0, 1).toFixed(3);
    }
  }

  function updateParallax(y) {
    if (still) return;
    parallax.forEach(p => {
      const offset = (p.top + p.h / 2) - (y + L.vh / 2);
      if (Math.abs(offset) > L.vh * 1.6) return;
      p.el.style.transform = `translate3d(0, ${(offset * p.speed).toFixed(1)}px, 0)`;
    });
  }

  const marqueeState = {x: 0, dir: 1};
  function updateMarquee(y, vel, dt) {
    if (!marqueeTrack || still) return;
    if (y + L.vh < L.marqueeTop - 200 || y > L.marqueeTop + L.marqueeH + 200) return;
    if (Math.abs(vel) > .6) marqueeState.dir = vel > 0 ? 1 : -1;
    const speed = (.7 + Math.min(Math.abs(vel) * .3, 16)) * (dt / 16.67);
    marqueeState.x -= speed * marqueeState.dir;
    const half = L.marqueeHalf || 1;
    if (marqueeState.x <= -half) marqueeState.x += half;
    if (marqueeState.x > 0) marqueeState.x -= half;
    const skew = clamp(-vel * .22, -9, 9);
    marqueeTrack.style.transform = `translate3d(${marqueeState.x.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
  }

  const pbiState = {skew: 0, active: -1};
  function setPbiActive(index) {
    if (index === pbiState.active || !pbiCurrent) return;
    pbiState.active = index;
    pbiCurrent.textContent = pad(index + 1);
    pbiCurrent.classList.remove('tick');
    void pbiCurrent.offsetWidth;
    pbiCurrent.classList.add('tick');
  }

  function updatePbi(y, vel) {
    if (!pbi || !L.pbiPinned) return;
    const raw = L.pbiRange > 0 ? clamp((y - L.pbiTop) / L.pbiRange, 0, 1) : 0;
    const q = clamp((raw - .04) / .86, 0, 1);
    const x = -q * L.pbiTravel;
    pbiState.skew = lerp(pbiState.skew, still ? 0 : clamp(-vel * .14, -7, 7), .2);
    pbiTrack.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) skewX(${pbiState.skew.toFixed(2)}deg)`;
    if (pbiBar) pbiBar.style.setProperty('--p', q.toFixed(4));
    if (pbiWord && !still) pbiWord.style.transform = `translate3d(${(-q * 30).toFixed(2)}%, 0, 0)`;
    if (!still) {
      L.cardLefts.forEach((left, i) => {
        const rel = (left + x + L.cardW / 2 - L.vw / 2) / L.vw;
        if (pbiImgs[i]) pbiImgs[i].style.setProperty('--px', `${(rel * -26).toFixed(1)}px`);
      });
    }
    setPbiActive(Math.round(q * (pbiCards.length - 1)));
  }

  if (pbiViewport) {
    pbiViewport.addEventListener('scroll', () => {
      if (L.pbiPinned) return;
      const center = pbiViewport.scrollLeft + pbiViewport.clientWidth / 2;
      let best = 0;
      let gap = Infinity;
      pbiCards.forEach((card, i) => {
        const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
        if (d < gap) { gap = d; best = i; }
      });
      setPbiActive(best);
    }, {passive: true});
  }

  function updateResearch(y) {
    if (!researchMedia) return;
    if (still) { researchMedia.style.clipPath = 'none'; return; }
    const p = clamp((y + L.vh - L.resTop) / (L.vh * 1.05), 0, 1);
    if ((p === 0 || p === 1) && !force && researchMedia.dataset.p === String(p)) return;
    researchMedia.dataset.p = String(p);
    const e = easeOut(p);
    const side = (1 - e) * 20;
    const vert = (1 - e) * 14;
    researchMedia.style.clipPath = `inset(${vert.toFixed(2)}% ${side.toFixed(2)}% ${vert.toFixed(2)}% ${side.toFixed(2)}% round ${((1 - e) * 22).toFixed(1)}px)`;
    if (researchVideo) researchVideo.style.setProperty('--vs', (1.28 - e * .28).toFixed(4));
  }

  /* ---------- Stairway (CTA) ---------- */
  const stairs = (() => {
    const svg = $('[data-stairs]');
    if (!svg) return null;
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs, parent) => {
      const node = document.createElementNS(NS, tag);
      for (const k in attrs) node.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(node);
      return node;
    };
    const VX = 300, HY = 430, F = 620, CAM = .42, RISE = .075, DEPTH = .3, HALF = .52, N = 22, Z0 = 1;
    const vanishY = HY - F * (RISE / DEPTH);
    const sy = (h, z) => HY + F * (CAM - h) / z;
    const sx = z => F * HALF / z;

    const defs = make('defs', {}, svg);
    defs.innerHTML = `
      <linearGradient id="st-beam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ff3a41" stop-opacity="0"/>
        <stop offset=".35" stop-color="#ff3a41" stop-opacity=".95"/>
        <stop offset="1" stop-color="#ff3a41" stop-opacity=".0"/>
      </linearGradient>
      <radialGradient id="st-glow" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#ff2a31" stop-opacity=".85"/>
        <stop offset=".45" stop-color="#b10d14" stop-opacity=".3"/>
        <stop offset="1" stop-color="#5a0004" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="st-wall" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#0d0d0f"/><stop offset="1" stop-color="#1a1a1d"/>
      </linearGradient>
      <linearGradient id="st-wall-r" x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stop-color="#0d0d0f"/><stop offset="1" stop-color="#1a1a1d"/>
      </linearGradient>
      <filter id="st-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>`;

    make('rect', {x: -200, y: -200, width: 1000, height: 1100, fill: '#050505'}, svg);
    const world = make('g', {}, svg);
    world.style.transformOrigin = `${VX}px ${vanishY}px`;
    world.style.transformBox = 'view-box';

    const glow = make('ellipse', {cx: VX, cy: vanishY, rx: 190, ry: 230, fill: 'url(#st-glow)'}, world);
    const beam = make('rect', {x: VX - 34, y: -260, width: 68, height: vanishY + 300, fill: 'url(#st-beam)', filter: 'url(#st-blur)'}, world);
    make('rect', {x: VX - 3, y: -260, width: 6, height: vanishY + 290, fill: 'url(#st-beam)'}, world);

    // Corridor walls converging on the light.
    const farZ = Z0 + N * DEPTH;
    const farHalf = sx(farZ);
    const farTop = vanishY - 150;
    make('polygon', {points: `-200,-200 ${VX - farHalf - 6},${farTop} ${VX - farHalf - 6},${sy(N * RISE, farZ)} -200,900`, fill: 'url(#st-wall)'}, world);
    make('polygon', {points: `800,-200 ${VX + farHalf + 6},${farTop} ${VX + farHalf + 6},${sy(N * RISE, farZ)} 800,900`, fill: 'url(#st-wall-r)'}, world);
    make('line', {x1: -200, y1: 900, x2: VX - farHalf - 6, y2: sy(N * RISE, farZ), stroke: 'rgba(227,20,28,.35)', 'stroke-width': 1.2}, world);
    make('line', {x1: 800, y1: 900, x2: VX + farHalf + 6, y2: sy(N * RISE, farZ), stroke: 'rgba(227,20,28,.35)', 'stroke-width': 1.2}, world);
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      make('line', {x1: -200, y1: lerp(-200, 900, t), x2: VX - farHalf - 6, y2: lerp(farTop, sy(N * RISE, farZ), t), stroke: 'rgba(255,255,255,.035)'}, world);
      make('line', {x1: 800, y1: lerp(-200, 900, t), x2: VX + farHalf + 6, y2: lerp(farTop, sy(N * RISE, farZ), t), stroke: 'rgba(255,255,255,.035)'}, world);
    }

    // Steps, far to near so nearer steps paint on top.
    const edges = [];
    for (let i = N - 1; i >= 0; i--) {
      const z = Z0 + i * DEPTH;
      const zb = z + DEPTH;
      const hBot = i * RISE;
      const hTop = (i + 1) * RISE;
      const near = 1 - i / N;
      const yRiserBot = sy(hBot, z);
      const yRiserTop = sy(hTop, z);
      const yBack = sy(hTop, zb);
      if (yRiserTop > yBack) {
        const c = Math.round(16 + near * 12);
        make('polygon', {points: `${VX - sx(zb)},${yBack} ${VX + sx(zb)},${yBack} ${VX + sx(z)},${yRiserTop} ${VX - sx(z)},${yRiserTop}`, fill: `rgb(${c},${c},${c + 2})`}, world);
      }
      make('polygon', {points: `${VX - sx(z)},${yRiserTop} ${VX + sx(z)},${yRiserTop} ${VX + sx(z)},${yRiserBot} ${VX - sx(z)},${yRiserBot}`, fill: '#09090b'}, world);
      const edge = make('line', {x1: VX - sx(z), y1: yRiserTop, x2: VX + sx(z), y2: yRiserTop, stroke: '#ff3a41', 'stroke-width': Math.max(.6, 2.2 / z), opacity: .15}, world);
      edges[i] = edge;
    }

    const figure = make('g', {}, world);
    make('ellipse', {cx: 0, cy: 0, rx: 26, ry: 4, fill: 'rgba(0,0,0,.6)'}, figure);
    make('path', {d: 'M-14,-112 C-10,-118 10,-118 14,-112 L23,-62 L17,-59 L14,-22 L9,0 L2,0 L0,-38 L-2,0 L-9,0 L-14,-22 L-17,-59 L-23,-62 Z', fill: '#060606', stroke: 'rgba(255,70,76,.55)', 'stroke-width': 1.3}, figure);
    make('circle', {cx: 0, cy: -127, r: 10.5, fill: '#060606', stroke: 'rgba(255,70,76,.55)', 'stroke-width': 1.3}, figure);

    let lastP = -1;
    return function update(p) {
      if (Math.abs(p - lastP) < .0005 && !force) return;
      lastP = p;
      const e = still ? .35 : p;
      world.style.transform = `scale(${(1 + e * .55).toFixed(4)})`;
      beam.setAttribute('opacity', (.55 + e * .45).toFixed(3));
      glow.setAttribute('rx', (170 + e * 90).toFixed(1));
      glow.setAttribute('ry', (210 + e * 110).toFixed(1));
      const climb = lerp(3, 12, e);
      const z = Z0 + climb * DEPTH + DEPTH * .5;
      const h = (climb + 1) * RISE;
      const scale = (F * .55 / z) / 140;
      figure.setAttribute('transform', `translate(${VX} ${sy(h, z).toFixed(1)}) scale(${scale.toFixed(4)})`);
      const head = climb + 1.5;
      edges.forEach((edge, i) => {
        const o = clamp(1 - Math.abs(i - head) / 4, .12, 1);
        edge.setAttribute('opacity', o.toFixed(3));
      });
    };
  })();

  function updateCta(y) {
    if (!stairs || !cta) return;
    const p = clamp((y + L.vh - L.ctaTop) / (L.ctaH + L.vh * .2), 0, 1);
    stairs(p);
  }

  /* ---------- Cursor & floating previews (need every frame) ---------- */
  const cursor = $('.cursor');
  const ring = cursor && $('.cursor-ring', cursor);
  const pointer = {x: -200, y: -200, rx: -200, ry: -200, seen: false};
  const preview = $('[data-work-preview]');
  const pv = {x: 0, y: 0, on: false};

  function updatePointer() {
    if (!ring || !root.classList.contains('has-cursor')) return;
    pointer.rx = lerp(pointer.rx, pointer.x, .2);
    pointer.ry = lerp(pointer.ry, pointer.y, .2);
    ring.style.setProperty('--cx', `${pointer.rx.toFixed(1)}px`);
    ring.style.setProperty('--cy', `${pointer.ry.toFixed(1)}px`);
    if (preview && pv.on) {
      const w = preview.offsetWidth;
      const h = preview.offsetHeight;
      const targetX = pointer.x + 70 + w > L.vw ? pointer.x - 70 - w : pointer.x + 70;
      const targetY = clamp(pointer.y - h / 2, 12, L.vh - h - 12);
      const prevX = pv.x;
      pv.x = lerp(pv.x, targetX, .12);
      pv.y = lerp(pv.y, targetY, .12);
      preview.style.setProperty('--x', `${pv.x.toFixed(1)}px`);
      preview.style.setProperty('--y', `${pv.y.toFixed(1)}px`);
      preview.style.setProperty('--r', `${clamp((pv.x - prevX) * .35, -8, 8).toFixed(2)}deg`);
    }
  }

  /* ---------- Main loop ---------- */
  let lastY = scrollY;
  let vel = 0;
  let lastT = performance.now();

  function frame(now) {
    const dt = Math.min(64, now - lastT || 16.67);
    lastT = now;
    stepSmooth(dt);
    const y = scrollY;
    const delta = y - lastY;
    lastY = y;
    vel = lerp(vel, delta * (16.67 / dt), .2);
    const moving = force || Math.abs(delta) > .05 || Math.abs(vel) > .05;
    if (moving) {
      updateNav(y);
      updateHero(y);
      updateParallax(y);
      updatePbi(y, vel);
      updateResearch(y);
      updateCta(y);
      force = false;
    }
    updateMarquee(y, vel, dt);
    updatePointer();
    requestAnimationFrame(frame);
  }

  layout();
  requestAnimationFrame(frame);

  /* =========================================================
     Reveals & counters
     ========================================================= */
  function runCount(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const sep = el.hasAttribute('data-sep');
    const format = v => {
      const text = sep
        ? v.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})
        : v.toFixed(decimals);
      return text + suffix;
    };
    if (still) { el.textContent = format(target); return; }
    const start = performance.now();
    const duration = 1700;
    const step = now => {
      const p = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = format(decimals ? target * e : Math.round(target * e));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = format(0);
    requestAnimationFrame(step);
  }

  const revealTargets = $$('[data-reveal], .split');
  if ('IntersectionObserver' in window && !still) {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        el.classList.add('is-in');
        $$('[data-count]', el).forEach(runCount);
        if (el.matches('[data-count]')) runCount(el);
        setTimeout(() => el.classList.add('is-done'), 1500);
        io.unobserve(el);
      }
    }, {rootMargin: '0px 0px -10% 0px', threshold: 0});
    revealTargets.forEach(el => io.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add('is-in', 'is-done'));
  }

  /* Videos only play while visible */
  if ('IntersectionObserver' in window) {
    const vio = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting && !still) {
          if (video.preload === 'none') video.preload = 'auto';
          video.muted = true;
          if (video !== heroVideo || root.classList.contains('is-ready')) video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    }, {threshold: .05});
    $$('video').forEach(v => vio.observe(v));
  }

  /* =========================================================
     Charts (canvas)
     ========================================================= */
  const RED = '#ff3a41';
  const LABELS = {
    survival: 'S(t) · Kaplan–Meier vs Cox',
    forecast: 'SARIMA + VECM · 12-month forecast',
    clusters: 'k-means · RFM segments',
    finance: 'Implied volatility · SVI',
    typhoon: 'Track forecast · 72 h cone',
    mri: 'SegResNet · tumour regions'
  };

  function linePath(ctx, pts, stroke, fill, width = 1) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }

  const glowOn = ctx => { ctx.shadowColor = 'rgba(255,58,65,.85)'; ctx.shadowBlur = 12; };
  const glowOff = ctx => { ctx.shadowBlur = 0; };

  const chartFrames = {
    survival: ctx => {
      const line = [[31,71],[67,71],[67,83],[100,83],[100,99],[144,99],[144,121],[193,121],[193,133],[239,133],[239,151],[293,151],[293,161],[345,161],[345,167],[410,167],[410,177],[473,177],[473,184],[586,184]];
      const compare = line.map(([x, y]) => [x, 78 + (y - 71) * .74]);
      linePath(ctx, [...line, [586, 214], [31, 214]], null, 'rgba(227,20,28,.12)');
      linePath(ctx, compare, 'rgba(255,255,255,.55)', null, 1.4);
      glowOn(ctx); linePath(ctx, line, RED, null, 2.6); glowOff(ctx);
      line.filter((_, i) => i % 4 === 1).forEach(([x, y]) => linePath(ctx, [[x, y - 6], [x, y + 6]], '#ffd0d2'));
    },
    forecast: ctx => {
      const base = x => 128 - (x - 280) * .075 + Math.sin(x / 35) * 18 + Math.sin(x / 12) * 5;
      const hist = Array.from({length: 63}, (_, i) => [i * 6, base(i * 6)]);
      const fut = Array.from({length: 44}, (_, i) => [372 + i * 5, base(372 + i * 5)]);
      // The two models either side of their average, which is the final forecast
      const model = n => fut.map(([x, y]) => [x, y + n * Math.min(16, (x - 372) / 5)]);
      linePath(ctx, model(-1), 'rgba(255,255,255,.4)', null, 1.2);
      linePath(ctx, model(1), 'rgba(255,255,255,.4)', null, 1.2);
      linePath(ctx, hist, 'rgba(255,255,255,.7)', null, 1.6);
      ctx.setLineDash([5, 4]);
      linePath(ctx, [[372, 50], [372, 214]], 'rgba(255,58,65,.4)');
      glowOn(ctx); linePath(ctx, fut, RED, null, 2.2); glowOff(ctx);
      ctx.setLineDash([]);
    },
    clusters: ctx => {
      [[150, 115, 51, 32, RED], [296, 156, 59, 24, '#ffffff'], [467, 109, 55, 36, '#8f8f96']].forEach(([cx, cy, rx, ry, color], g) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * 1.34, ry * 1.25, g * .09, 0, Math.PI * 2);
        ctx.strokeStyle = color; ctx.globalAlpha = .5; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
        for (let i = 0; i < 27; i++) {
          const a = i * 2.39996 + .8 * g;
          const r = Math.sqrt((i + 1) / 27);
          ctx.fillStyle = color;
          ctx.globalAlpha = i % 3 === 0 ? .95 : .55;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, i % 3 === 0 ? 2.6 : 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
    },
    finance: ctx => {
      for (let k = 3; k >= 0; k--) {
        const curve = Array.from({length: 90}, (_, j) => {
          const x = 31 + j * 6;
          return [x, 186 - 98 * (((x - 318) / 290) ** 2) - k * 19 + Math.sin(j / 15) * (5 + k)];
        });
        const color = k === 0 ? RED : ['', 'rgba(255,255,255,.6)', 'rgba(255,255,255,.35)', 'rgba(255,255,255,.18)'][k];
        if (k === 0) glowOn(ctx);
        linePath(ctx, curve, color, null, k === 0 ? 2.3 : 1.2);
        glowOff(ctx);
        if (k === 0) curve.filter((_, j) => j % 8 === 0).forEach(([x, y]) => { ctx.fillStyle = '#ffd0d2'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); });
      }
    },
    typhoon: ctx => {
      const pt = t => [560 - 470 * t, 196 - 128 * t + 26 * Math.sin(t * 3.4)];
      const obs = Array.from({length: 23}, (_, i) => pt(i / 40));
      const fc = Array.from({length: 19}, (_, i) => pt((22 + i) / 40));
      const cone = side => fc.map(([x, y], i) => [x, y + side * (2 + i * 2.6)]);
      linePath(ctx, [...cone(1), ...cone(-1).reverse()], null, 'rgba(227,20,28,.16)');
      linePath(ctx, obs, 'rgba(255,255,255,.75)', null, 1.8);
      obs.filter((_, i) => i % 4 === 0).forEach(([x, y]) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill(); });
      ctx.setLineDash([6, 5]);
      glowOn(ctx); linePath(ctx, fc, RED, null, 2.2); glowOff(ctx);
      ctx.setLineDash([]);
      const [ex, ey] = fc[fc.length - 1];
      ctx.strokeStyle = RED; ctx.lineWidth = 1.5;
      for (let r = 6; r <= 14; r += 8) { ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.stroke(); }
    },
    mri: ctx => {
      // Three slices through a brain, with nested whole-tumour, core and enhancing outlines
      const blob = (cx, cy, rx, ry, wobble, phase) => Array.from({length: 73}, (_, i) => {
        const a = i / 72 * Math.PI * 2;
        const r = 1 + wobble * (Math.sin(a * 3 + phase) + .6 * Math.sin(a * 5 - phase));
        return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
      });
      [[118, .82], [306, 1], [494, .7]].forEach(([cx, size], k) => {
        const cy = 134;
        linePath(ctx, blob(cx, cy, 84, 76, .008, k), 'rgba(255,255,255,.55)', 'rgba(255,255,255,.04)', 1.6);
        linePath(ctx, blob(cx, cy, 74, 66, .028, k + 1), 'rgba(255,255,255,.22)', 'rgba(255,255,255,.04)', 1.1);
        linePath(ctx, [[cx, cy - 64], [cx - 2, cy - 20], [cx + 2, cy + 20], [cx, cy + 64]], 'rgba(255,255,255,.25)');
        [-1, 1].forEach(s => linePath(ctx, blob(cx + s * 13, cy, 6, 21, .06, s), 'rgba(255,255,255,.3)', 'rgba(0,0,0,.5)'));
        const tx = cx + 38, ty = cy - 16;
        linePath(ctx, blob(tx, ty, 28 * size, 25 * size, .07, k), 'rgba(255,255,255,.8)', 'rgba(227,20,28,.2)', 1.2);
        linePath(ctx, blob(tx, ty, 18 * size, 16 * size, .08, k + 2), 'rgba(255,208,210,.8)', 'rgba(227,20,28,.35)', 1.1);
        glowOn(ctx); linePath(ctx, blob(tx, ty, 10 * size, 9 * size, .1, k + 4), RED, null, 2.2); glowOff(ctx);
      });
    }
  };

  function paintChart(canvas, progress = 1) {
    const ctx = canvas.getContext('2d');
    const {width: W, height: H} = canvas;
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070707');
    bg.addColorStop(1, '#140607');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    for (let x = 28; x < W; x += 31) linePath(ctx, [[x, 46], [x, H]], 'rgba(255,255,255,.045)');
    for (let y = 49; y < H; y += 28) linePath(ctx, [[0, y], [W, y]], 'rgba(255,255,255,.045)');
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fillText((LABELS[canvas.dataset.chart] || '').toUpperCase(), 22, 28);
    ctx.fillStyle = RED;
    ctx.fillRect(W - 34, 20, 12, 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 40, W * progress, H - 40);
    ctx.clip();
    chartFrames[canvas.dataset.chart](ctx);
    ctx.restore();
  }

  function animateChart(canvas, duration = 900) {
    if (still) { paintChart(canvas, 1); return; }
    const token = (canvas._token || 0) + 1;
    canvas._token = token;
    const start = performance.now();
    const step = now => {
      if (canvas._token !== token) return;
      const p = Math.min(1, (now - start) / duration);
      paintChart(canvas, easeOut(p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  $$('canvas[data-chart]').forEach(c => paintChart(c, 1));
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { animateChart(entry.target, 1100); cio.unobserve(entry.target); } });
    }, {threshold: .3});
    $$('.work-inline').forEach(c => cio.observe(c));
  }

  /* ---------- Work list hover preview ---------- */
  const workList = $('[data-work-list]');
  if (workList && preview) {
    const canvases = $$('canvas', preview);
    $$('.work-row', workList).forEach(row => {
      row.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse') return;
        workList.classList.add('is-hovering');
        row.classList.add('is-hover');
        if (!fine() || still) return;
        const key = row.dataset.chartKey;
        canvases.forEach(c => {
          const on = c.dataset.key === key;
          if (on && !c.classList.contains('is-active')) animateChart(c, 700);
          c.classList.toggle('is-active', on);
        });
        if (!pv.on) { pv.x = pointer.x + 70; pv.y = pointer.y - 70; }
        pv.on = true;
        preview.classList.add('is-on');
      });
      row.addEventListener('pointerleave', () => row.classList.remove('is-hover'));
    });
    workList.addEventListener('pointerleave', () => {
      workList.classList.remove('is-hovering');
      pv.on = false;
      preview.classList.remove('is-on');
    });
  }

  /* =========================================================
     Research chart (SVG)
     ========================================================= */
  (function buildForecastGraph() {
    const svg = $('#forecastGraph');
    if (!svg) return;
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs) => {
      const node = document.createElementNS(NS, tag);
      for (const k in attrs) node.setAttribute(k, attrs[k]);
      svg.appendChild(node);
      return node;
    };
    const left = 70, right = 650, top = 40, bottom = 250, max = 650;
    const x = i => left + (right - left) * (i / 2);
    const y = v => bottom - (bottom - top) * (v / max);
    const font = 'IBM Plex Mono, monospace';
    const title = make('text', {x: 0, y: 14, fill: '#ececee', 'font-size': 13, 'font-family': font, 'letter-spacing': '.06em'});
    title.textContent = 'TRACK ERROR BY HORIZON (KM)';
    [0, 200, 400, 600].forEach(v => {
      make('line', {x1: left, x2: right, y1: y(v), y2: y(v), stroke: 'rgba(255,255,255,.07)'});
      const t = make('text', {x: left - 14, y: y(v) + 4, fill: '#8f8f96', 'font-size': 11, 'text-anchor': 'end', 'font-family': font});
      t.textContent = v;
    });
    ['24 h', '48 h', '72 h'].forEach((label, i) => {
      const t = make('text', {x: x(i), y: bottom + 30, fill: '#cfcfd3', 'font-size': 11.5, 'text-anchor': 'middle', 'font-family': font});
      t.textContent = label;
    });
    const series = [
      {name: 'CLIPER', values: [150, 240, 607], color: '#5d5d64', w: 2},
      {name: 'Consensus', values: [125, 134, 555], color: 'rgba(255,255,255,.78)', w: 2},
      {name: 'ERA5 Transformer', values: [127, 137, 553], color: RED, w: 3.4}
    ];
    const defs = make('defs', {});
    defs.innerHTML = '<filter id="fg-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    series.forEach((s, si) => {
      const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ');
      const path = make('path', {d, fill: 'none', stroke: s.color, 'stroke-width': s.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'chart-line'});
      if (s.color === RED) path.setAttribute('filter', 'url(#fg-glow)');
      path.style.setProperty('--len', path.getTotalLength() + 1);
      path.style.transitionDelay = `${300 + si * 220}ms`;
      s.values.forEach((v, i) => {
        const dot = make('circle', {cx: x(i), cy: y(v), r: s.color === RED ? 5.5 : 4, fill: s.color, stroke: '#0a0a0b', 'stroke-width': 1.5, class: 'chart-dot'});
        dot.style.transitionDelay = `${700 + si * 220 + i * 160}ms`;
      });
    });
    let lx = right;
    [...series].reverse().forEach(s => {
      const t = make('text', {x: lx, y: 14, fill: s.color, 'font-size': 11, 'font-weight': 600, 'text-anchor': 'end', 'font-family': font});
      t.textContent = s.name;
      const w = s.name.length * 6.7;
      make('line', {x1: lx - w - 20, x2: lx - w - 7, y1: 10, y2: 10, stroke: s.color, 'stroke-width': s.w, 'stroke-linecap': 'round'});
      lx -= w + 36;
    });
  })();

  /* =========================================================
     Pointer interactions
     ========================================================= */
  function enableCursor() {
    if (!cursor || still || !fine()) { root.classList.remove('has-cursor'); return; }
    root.classList.add('has-cursor');
  }
  enableCursor();
  fineQuery.addEventListener('change', enableCursor);

  addEventListener('pointermove', event => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (!pointer.seen) { pointer.seen = true; pointer.rx = pointer.x; pointer.ry = pointer.y; }
  }, {passive: true});

  if (cursor) {
    document.addEventListener('pointerover', event => {
      const target = event.target;
      const view = target.closest && target.closest('[data-cursor="view"]');
      const link = target.closest && target.closest('a, button, [role="button"]');
      cursor.classList.toggle('is-view', Boolean(view) && !root.classList.contains('is-locked'));
      cursor.classList.toggle('is-link', !view && Boolean(link));
    });
    document.addEventListener('pointerout', event => { if (!event.relatedTarget) cursor.classList.add('is-hidden'); });
    document.addEventListener('pointerover', () => cursor.classList.remove('is-hidden'));
  }

  /* =========================================================
     Face x-ray: where the pointer touches the portrait's face, a lens
     reveals the android face beneath (aligned to the eyes and mouth).
     The lens springs open with a glitch, trails the pointer, and closes
     when the pointer leaves the face. Once after the entrance it sweeps
     across the eyes by itself, so visitors discover it.
     ========================================================= */
  (() => {
    const layer = heroPerson && $('[data-xray]', heroPerson);
    if (!layer) return;
    // Face ellipse as fractions of the portrait box (from the landmark pass: eyes y≈.36, chin y≈.58)
    const FACE = {x: .557, y: .37, rx: .23, ry: .31};
    const s = {x: FACE.x, y: .36, tx: FACE.x, ty: .36, r: 0, tr: 0, v: 0, on: false, running: false, demo: false, used: false};
    const radius = () => heroPerson.offsetWidth * (desktopQuery.matches ? .085 : .11);
    const inFace = (fx, fy) => ((fx - FACE.x) / FACE.rx) ** 2 + ((fy - FACE.y) / FACE.ry) ** 2 < 1;
    const local = (cx, cy) => {
      const rect = heroPerson.getBoundingClientRect();
      return [(cx - rect.left) / rect.width, (cy - rect.top) / rect.height];
    };

    function paint() {
      heroPerson.style.setProperty('--mx', (s.x * 100).toFixed(2) + '%');
      heroPerson.style.setProperty('--my', (s.y * 100).toFixed(2) + '%');
      heroPerson.style.setProperty('--r', Math.max(0, s.r).toFixed(1) + 'px');
      const open = s.r > 1;
      layer.classList.toggle('is-on', open);
      root.classList.toggle('is-xray', open);
    }
    function tick() {
      const k = still ? 1 : .2;
      s.x = lerp(s.x, s.tx, k);
      s.y = lerp(s.y, s.ty, k);
      if (still) { s.r = s.tr; s.v = 0; }
      else { s.v = (s.v + (s.tr - s.r) * .15) * .72; s.r += s.v; }    // springy open, soft close
      if (s.tr === 0 && s.r < .6) { s.r = 0; s.v = 0; }
      paint();
      const settled = Math.abs(s.tr - s.r) < .3 && Math.abs(s.v) < .05 &&
                      Math.abs(s.tx - s.x) < .0005 && Math.abs(s.ty - s.y) < .0005;
      if (settled) { s.running = false; return; }
      requestAnimationFrame(tick);
    }
    const kick = () => { if (!s.running) { s.running = true; requestAnimationFrame(tick); } };
    function glitch() {
      if (still) return;
      layer.classList.remove('is-glitch');
      void layer.offsetWidth;
      layer.classList.add('is-glitch');
    }
    function open(fx, fy) {
      if (!s.on) { s.on = true; glitch(); if (s.r < 1) { s.x = fx; s.y = fy; } }
      s.tx = fx; s.ty = fy; s.tr = radius();
      kick();
    }
    function close() {
      if (!s.on) return;
      s.on = false; s.tr = 0;
      kick();
    }

    addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !root.classList.contains('is-ready')) return;
      const [fx, fy] = local(event.clientX, event.clientY);
      if (inFace(fx, fy)) { s.used = true; s.demo = false; open(fx, fy); }
      else if (!s.demo) close();
    }, {passive: true});
    document.addEventListener('pointerleave', () => { if (!s.demo) close(); });
    addEventListener('scroll', () => { if (s.on && !s.demo && scrollY > L.heroH * .5) close(); }, {passive: true});

    // Touch: tap or drag on the face reveals it; lifting the finger closes it a moment later
    let touchTimer = 0;
    const touch = event => {
      if (event.pointerType === 'mouse') return;
      const [fx, fy] = local(event.clientX, event.clientY);
      if (!inFace(fx, fy)) return;
      s.used = true; s.demo = false;
      clearTimeout(touchTimer);
      open(fx, fy);
    };
    addEventListener('pointerdown', touch, {passive: true});
    addEventListener('pointermove', touch, {passive: true});
    addEventListener('pointerup', event => {
      if (event.pointerType === 'mouse') return;
      clearTimeout(touchTimer);
      touchTimer = setTimeout(close, 1100);
    }, {passive: true});

    // One self-guided sweep after the entrance: left eye, right eye, mouth
    async function demo() {
      if (still || s.used || scrollY > L.heroH * .3) return;
      s.demo = true;
      const path = [[.488, .364], [.624, .362], [.559, .505]];
      s.x = s.tx = path[0][0];
      s.y = s.ty = path[0][1];
      open(path[0][0], path[0][1]);
      for (const [x, y] of path.slice(1)) {
        await wait(1000);
        if (!s.demo) return;
        s.tx = x; s.ty = y;
        kick();
      }
      await wait(1100);
      if (!s.demo) return;
      s.demo = false;
      close();
    }
    const startDemo = () => setTimeout(demo, 2800);
    if (root.classList.contains('is-ready')) startDemo();
    else new MutationObserver((_, obs) => {
      if (root.classList.contains('is-ready')) { obs.disconnect(); startDemo(); }
    }).observe(root, {attributes: true, attributeFilter: ['class']});
    addEventListener('resize', () => { if (s.on) { s.tr = radius(); kick(); } });
  })();

  $$('[data-magnetic]').forEach(el => {
    el.addEventListener('pointermove', event => {
      if (still || !fine()) return;
      const r = el.getBoundingClientRect();
      const dx = event.clientX - (r.left + r.width / 2);
      const dy = event.clientY - (r.top + r.height / 2);
      el.style.transition = 'transform .25s cubic-bezier(.16,1,.3,1), color .45s, box-shadow .45s, border-color .45s';
      el.style.transform = `translate(${(dx * .28).toFixed(1)}px, ${(dy * .38).toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transition = 'transform .8s cubic-bezier(.16,1,.3,1), color .45s, box-shadow .45s, border-color .45s';
      el.style.transform = '';
    });
  });

  $$('[data-glow]').forEach(el => {
    el.addEventListener('pointermove', event => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${event.clientX - r.left}px`);
      el.style.setProperty('--my', `${event.clientY - r.top}px`);
    }, {passive: true});
  });

  $$('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', event => {
      if (still || !fine()) return;
      const r = el.getBoundingClientRect();
      const px = (event.clientX - r.left) / r.width - .5;
      const py = (event.clientY - r.top) / r.height - .5;
      el.style.setProperty('--rx', `${(py * -7).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(px * 9).toFixed(2)}deg`);
    }, {passive: true});
    el.addEventListener('pointerleave', () => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
  });

  /* =========================================================
     Red wipe for in-page navigation
     ========================================================= */
  const wipePanel = $('.wipe-panel');
  const wipeLabel = $('.wipe-label');
  const NAMES = {top: 'Home', about: 'About', toolkit: 'Toolkit', powerbi: 'Power BI', work: 'Work', services: 'Services', contact: 'Contact', main: 'Home'};
  let travelling = false;

  function focusSection(target) {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({preventScroll: true});
  }

  async function travel(target, hash) {
    if (travelling) return;
    const y = target.id === 'top' ? 0 : absTop(target);
    if (still || !wipePanel || typeof wipePanel.animate !== 'function') {
      jumpTo(y);
      history.pushState(null, '', hash);
      focusSection(target);
      return;
    }
    travelling = true;
    wipeLabel.textContent = NAMES[target.id] || '';
    const easing = 'cubic-bezier(.76,0,.24,1)';
    const cover = wipePanel.animate([{transform: 'translateY(101%)'}, {transform: 'translateY(0%)'}], {duration: 620, easing, fill: 'forwards'});
    const labelIn = wipeLabel.animate([{transform: 'translateY(60%)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 520, delay: 260, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards'});
    await cover.finished;
    jumpTo(y);
    history.pushState(null, '', hash);
    force = true;
    await wait(180);
    const labelOut = wipeLabel.animate([{opacity: 1}, {transform: 'translateY(-40%)', opacity: 0}], {duration: 300, easing: 'ease-in', fill: 'forwards'});
    const reveal = wipePanel.animate([{transform: 'translateY(0%)'}, {transform: 'translateY(-101%)'}], {duration: 700, delay: 80, easing, fill: 'forwards'});
    await reveal.finished;
    [cover, labelIn, labelOut, reveal].forEach(a => a.cancel());
    focusSection(target);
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

  /* =========================================================
     Power BI report viewer
     ========================================================= */
  const viewer = $('[data-viewer]');
  if (viewer) {
    const v = {
      num: $('[data-v-num]', viewer), domain: $('[data-v-domain]', viewer), title: $('[data-v-title]', viewer),
      summary: $('[data-v-summary]', viewer), highlights: $('[data-v-highlights]', viewer),
      pages: $('[data-v-pages]', viewer), measures: $('[data-v-measures]', viewer), span: $('[data-v-span]', viewer),
      tools: $('[data-v-tools]', viewer), repo: $('[data-v-repo]', viewer), image: $('[data-v-image]', viewer), tabs: $('[data-v-tabs]', viewer),
      prev: $('[data-v-prev]', viewer), next: $('[data-v-next]', viewer), frame: $('.viewer-frame', viewer),
      close: $('.viewer-close', viewer)
    };
    let current = null;
    let key = '';
    let page = 0;
    let swapToken = 0;
    let lastFocus = null;
    const src = (k, i, small) => `media/powerbi/${k}/${pad(i + 1)}${small ? '-sm' : ''}.webp`;

    function showPage(index, dir = 1, instant = false) {
      if (!current) return;
      page = clamp(index, 0, current.pages.length - 1);
      $$('button', v.tabs).forEach((b, i) => b.setAttribute('aria-current', String(i === page)));
      const activeTab = $$('button', v.tabs)[page];
      if (activeTab) activeTab.scrollIntoView({block: 'nearest', inline: 'center', behavior: instant || still ? 'auto' : 'smooth'});
      v.prev.disabled = page === 0;
      v.next.disabled = page === current.pages.length - 1;
      const url = src(key, page);
      const alt = `${current.title}: ${current.pages[page]} page`;
      if (page + 1 < current.pages.length) { const pre = new Image(); pre.src = src(key, page + 1); }
      if (instant || still) { v.image.src = url; v.image.alt = alt; return; }
      const token = ++swapToken;
      v.image.style.setProperty('--dir', dir);
      v.image.classList.add('is-swapping');
      v.frame.classList.add('is-loading');
      const img = new Image();
      img.src = url;
      const swap = () => setTimeout(() => {
        if (token !== swapToken) return;
        v.image.src = url;
        v.image.alt = alt;
        v.frame.classList.remove('is-loading');
        v.image.style.setProperty('--dir', -dir);
        requestAnimationFrame(() => requestAnimationFrame(() => v.image.classList.remove('is-swapping')));
      }, 260);
      (img.decode ? img.decode() : Promise.resolve()).then(swap, swap);
    }

    function openViewer(projectKey, origin) {
      const project = PROJECTS[projectKey];
      if (!project) return;
      current = project;
      key = projectKey;
      lastFocus = document.activeElement;
      v.num.textContent = project.num;
      v.domain.textContent = project.domain;
      v.title.textContent = project.title;
      v.summary.textContent = project.summary;
      v.highlights.innerHTML = '';
      project.highlights.forEach(text => { const li = document.createElement('li'); li.textContent = text; v.highlights.appendChild(li); });
      v.pages.textContent = String(project.reportPages);
      v.measures.textContent = String(project.measures);
      v.span.textContent = project.span;
      v.tools.textContent = project.tools;
      v.repo.hidden = !project.repo;
      if (project.repo) v.repo.href = project.repo;
      else v.repo.removeAttribute('href');
      v.tabs.innerHTML = '';
      project.pages.forEach((label, i) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `<img src="${src(projectKey, i, true)}" alt="" loading="lazy" width="128" height="72"><span></span>`;
        b.querySelector('span').textContent = label;
        b.setAttribute('aria-label', `Page ${i + 1}: ${label}`);
        b.addEventListener('click', () => showPage(i, i > page ? 1 : -1));
        li.appendChild(b);
        v.tabs.appendChild(li);
      });
      v.image.classList.remove('is-swapping');
      showPage(0, 1, true);

      if (origin) {
        const r = origin.getBoundingClientRect();
        viewer.style.setProperty('--ox', `${r.left + r.width / 2}px`);
        viewer.style.setProperty('--oy', `${r.top + r.height / 2}px`);
      }
      smooth.on = false;
      root.classList.add('is-locked');
      if (cursor) cursor.classList.remove('is-view');
      viewer.hidden = false;
      void viewer.offsetWidth;
      viewer.classList.add('is-open');
      setTimeout(() => v.close.focus({preventScroll: true}), still ? 0 : 350);
    }

    function closeViewer() {
      if (viewer.hidden) return;
      viewer.classList.remove('is-open');
      const done = () => {
        viewer.hidden = true;
        root.classList.remove('is-locked');
        if (lastFocus) lastFocus.focus({preventScroll: true});
      };
      setTimeout(done, still ? 0 : 860);
    }

    $$('[data-open]').forEach(button => button.addEventListener('click', () => openViewer(button.dataset.open, button)));
    $$('[data-viewer-close]', viewer).forEach(el => el.addEventListener('click', closeViewer));
    v.prev.addEventListener('click', () => showPage(page - 1, -1));
    v.next.addEventListener('click', () => showPage(page + 1, 1));

    viewer.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); closeViewer(); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); showPage(page + 1, 1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); showPage(page - 1, -1); }
      else if (event.key === 'Tab') {
        const focusables = $$('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])', viewer).filter(el => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });

    // Swipe between pages on touch screens.
    let touchX = null;
    v.frame.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, {passive: true});
    v.frame.addEventListener('touchend', e => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) showPage(page + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      touchX = null;
    }, {passive: true});
  }

  /* Reduced-motion preference can change live. */
  reduceQuery.addEventListener('change', event => {
    still = event.matches;
    root.classList.toggle('still', still);
    enableCursor();
    layout();
  });
})();
