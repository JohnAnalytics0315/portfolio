(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const films = new Map([...document.querySelectorAll('[data-video-section]')]
    .map(section => [section, section.querySelector('video')]));
  const visibleFilms = new Set();
  const servicesGallery = document.querySelector('[data-services-gallery]');
  const links = [...document.querySelectorAll('.site-nav nav a')];
  const destinations = links.map(link => document.querySelector(link.getAttribute('href')));
  const visibleCharts = new Set();

  let motion = true;
  let scrollFrame = 0;
  let activeLink = null;

  function syncFilms() {
    for (const [section, film] of films) {
      if (!motion || !visibleFilms.has(section) || document.hidden) {
        film.pause();
      } else if (film.paused) {
        film.play().catch(() => { /* The poster is the fallback when playback is unavailable. */ });
      }
    }
  }

  function updateMotion(value) {
    motion = value;
    root.dataset.motion = motion ? 'on' : 'off';
    if (!motion) {
      for (const property of ['--film-x', '--film-y', '--film-scroll']) hero.style.removeProperty(property);
      visibleCharts.forEach(chart => paintChart(chart, 1));
    }
    syncFilms();
    queueScroll();
  }

  function measureScroll() {
    scrollFrame = 0;
    const travel = document.documentElement.scrollHeight - innerHeight;
    root.style.setProperty('--read-progress', String(travel ? Math.min(1, Math.max(0, scrollY / travel)) : 0));

    let next = null;
    for (let index = 0; index < destinations.length; index++) {
      if (destinations[index].getBoundingClientRect().top <= innerHeight * .48) next = links[index];
    }
    if (travel && scrollY >= travel - 2) next = links[links.length - 1];
    if (activeLink !== next) {
      activeLink?.removeAttribute('aria-current');
      next?.setAttribute('aria-current', 'location');
      activeLink = next;
    }

    if (motion && visibleFilms.has(hero)) hero.style.setProperty('--film-scroll', `${Math.min(32, Math.max(0, scrollY * .085))}px`);
  }

  function queueScroll() {
    if (scrollFrame === 0) scrollFrame = requestAnimationFrame(measureScroll);
  }

  function getPointer(event, area) {
    const rect = area.getBoundingClientRect();
    return [(event.clientX - rect.left) / rect.width - .5, (event.clientY - rect.top) / rect.height - .5];
  }

  hero.addEventListener('pointermove', event => {
    if (!motion || event.pointerType !== 'mouse') return;
    const [x, y] = getPointer(event, hero);
    hero.style.setProperty('--film-x', `${x * -19}px`);
    hero.style.setProperty('--film-y', `${y * -13}px`);
  }, {passive: true});
  hero.addEventListener('pointerleave', () => {
    hero.style.removeProperty('--film-x');
    hero.style.removeProperty('--film-y');
  });

  document.querySelectorAll('.work-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      if (!motion || event.pointerType !== 'mouse') return;
      const [x, y] = getPointer(event, card);
      card.style.setProperty('--card-x', `${(x + .5) * 100}%`);
      card.style.setProperty('--card-y', `${(y + .5) * 100}%`);
    }, {passive: true});
  });

  const chartFrames = {
    survival: ctx => {
      const line = [[31,71],[67,71],[67,83],[100,83],[100,99],[144,99],[144,121],[193,121],[193,133],
        [239,133],[239,151],[293,151],[293,161],[345,161],[345,167],[410,167],[410,177],[473,177],[473,184],[586,184]];
      const compare = line.map(([x,y]) => [x, 78 + (y - 71) * .74]);
      linePath(ctx, [...line, [586,208],[31,208]], null, 'rgba(94,246,255,.1)');
      linePath(ctx, compare, 'rgba(139,123,255,.75)');
      ctx.shadowColor = 'rgba(94,246,255,.8)';
      ctx.shadowBlur = 10;
      linePath(ctx, line, '#5ef6ff', null, 2.5);
      ctx.shadowBlur = 0;
      for (const [x,y] of line.filter((_, index) => index % 4 === 1)) {
        linePath(ctx, [[x,y-6],[x,y+6]], '#c9fcff');
      }
    },
    forecast: ctx => {
      const baseline = x => 123 - (x - 280) * .075 + Math.sin(x / 35) * 18 + Math.sin(x / 12) * 5;
      const history = Array.from({length: 63}, (_, index) => [index * 6, baseline(index * 6)]);
      const future = Array.from({length: 44}, (_, index) => [372 + index * 5, baseline(372 + index * 5)]);
      const arc = n => future.map(([x,y]) => [x, y + n * (9 + (x - 372) / 7)]);
      linePath(ctx, [...arc(1), ...arc(-1).reverse()], null, 'rgba(94,246,255,.09)');
      linePath(ctx, [...arc(.52), ...arc(-.52).reverse()], null, 'rgba(94,246,255,.15)');
      linePath(ctx, history, '#b9c8dc', null, 1.8);
      ctx.setLineDash([5,4]);
      linePath(ctx, [[372,50],[372,208]], 'rgba(94,246,255,.35)');
      ctx.shadowColor = 'rgba(94,246,255,.8)';
      ctx.shadowBlur = 10;
      linePath(ctx, future, '#5ef6ff', null, 2);
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
    },
    clusters: ctx => {
      const groups = [[150,105,51,32,'#8b7bff'], [296,146,59,24,'#5ef6ff'], [467,99,55,36,'#ff4d7a']];
      groups.forEach(([cx,cy,rx,ry,color], group) => {
        ctx.beginPath();
        ctx.ellipse(cx,cy,rx * 1.34,ry * 1.25,group * .09,0,Math.PI*2);
        ctx.strokeStyle = color + '94';
        ctx.lineWidth = 1;
        ctx.stroke();
        for (let index = 0; index < 27; index++) {
          const angle = index * 2.39996 + .8 * group;
          const radius = Math.sqrt((index + 1) / 27);
          ctx.fillStyle = color + (index % 3 === 0 ? 'e1' : '8a');
          ctx.beginPath();
          ctx.arc(cx + Math.cos(angle) * rx * radius,cy + Math.sin(angle) * ry * radius,index % 3 === 0 ? 2.5 : 1.7,0,Math.PI*2);
          ctx.fill();
        }
      });
    },
    finance: ctx => {
      for (let index = 3; index >= 0; index--) {
        const curve = Array.from({length: 90}, (_, j) => {
          const x = 31 + j * 6;
          return [x, 176 - 98 * (((x - 318) / 290) ** 2) - index * 19 + Math.sin(j / 15) * (5 + index)];
        });
        const color = index === 0 ? '#5ef6ff' : ['','#8b7bff','#5f6fc8','#3f4f8f'][index];
        ctx.shadowColor = 'rgba(94,246,255,.8)';
        ctx.shadowBlur = index === 0 ? 10 : 0;
        linePath(ctx, curve, color, null, index === 0 ? 2.3 : 1.2);
        ctx.shadowBlur = 0;
        if (index === 0) {
          for (const [x,y] of curve.filter((_, j) => j % 8 === 0)) {
            ctx.fillStyle = '#c9fcff';
            ctx.fillRect(x-1.5,y-1.5,3,3);
          }
        }
      }
    }
  };

  function linePath(context, points, stroke, fill, width = 1) {
    context.beginPath();
    points.forEach(([x,y], index) => {
      if (index === 0) context.moveTo(x,y);
      else context.lineTo(x,y);
    });
    if (fill) {
      context.closePath();
      context.fillStyle = fill;
      context.fill();
    }
    if (stroke) {
      context.strokeStyle = stroke;
      context.lineWidth = width;
      context.stroke();
    }
  }

  function paintChart(canvas, progress) {
    const context = canvas.getContext('2d');
    const background = context.createLinearGradient(0,0,canvas.width,canvas.height);
    background.addColorStop(0,'#04070f');
    background.addColorStop(1,'#0b1426');
    context.fillStyle = background;
    context.fillRect(0,0,canvas.width,canvas.height);
    for (let x = 28; x < canvas.width; x += 31) linePath(context, [[x,48],[x,canvas.height]], 'rgba(94,246,255,.07)');
    for (let y = 49; y < canvas.height; y += 28) linePath(context, [[0,y],[canvas.width,y]], 'rgba(94,246,255,.07)');
    context.save();
    context.beginPath();
    context.rect(0,42,canvas.width * progress,canvas.height-42);
    context.clip();
    chartFrames[canvas.dataset.chart](context);
    context.restore();
  }

  function revealChart(chart) {
    visibleCharts.add(chart);
    if (!motion) {
      paintChart(chart, 1);
      return;
    }
    const start = performance.now();
    function revealFrame(now) {
      const time = motion ? Math.min(1, (now - start) / 920) : 1;
      paintChart(chart, 1 - (1 - time) ** 3);
      if (time < 1) requestAnimationFrame(revealFrame);
    }
    requestAnimationFrame(revealFrame);
  }

  for (const film of films.values()) film.muted = true;
  updateMotion(true);

  const forecastGraph = document.querySelector('#forecastGraph');
  if (forecastGraph) {
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attributes) => {
      const node = document.createElementNS(NS, tag);
      Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
      return node;
    };
    const left=78,right=638,top=34,bottom=250,max=650;
    const x=index=>left+(right-left)*(index/2);
    const y=value=>bottom-(bottom-top)*(value/max);

    const title=make('text',{x:18,y:20,fill:'#e2eefb','font-size':13,'font-weight':600});
    title.textContent='Track error by forecast horizon (km)';forecastGraph.appendChild(title);
    [0,200,400,600].forEach(value=>{
      forecastGraph.appendChild(make('line',{x1:left,x2:right,y1:y(value),y2:y(value),stroke:'rgba(94,246,255,.12)','stroke-width':1}));
      const label=make('text',{x:left-12,y:y(value)+4,fill:'#8d9fb7','font-size':10.5,'text-anchor':'end'});label.textContent=value;forecastGraph.appendChild(label);
    });
    ['24h','48h','72h'].forEach((label,index)=>{const node=make('text',{x:x(index),y:bottom+28,fill:'#c4d4e8','font-size':11.5,'text-anchor':'middle'});node.textContent=label;forecastGraph.appendChild(node)});

    const series=[
      {name:'CLIPER',values:[150,240,607],color:'#6f7f99'},
      {name:'Consensus',values:[125,134,555],color:'#9d8cff'},
      {name:'ERA5 Transformer',values:[127,137,553],color:'#5ef6ff'}
    ];
    const defs=make('defs',{});
    const glow=make('filter',{id:'fx-line-glow',x:'-20%',y:'-20%',width:'140%',height:'140%'});
    glow.appendChild(make('feGaussianBlur',{stdDeviation:3,result:'blur'}));
    const merge=make('feMerge',{});
    merge.appendChild(make('feMergeNode',{in:'blur'}));
    merge.appendChild(make('feMergeNode',{in:'SourceGraphic'}));
    glow.appendChild(merge);defs.appendChild(glow);forecastGraph.appendChild(defs);
    series.forEach(seriesItem=>{
      const lead=seriesItem.name==='ERA5 Transformer';
      let path='';
      seriesItem.values.forEach((value,index)=>{path+=`${index?'L':'M'}${x(index)} ${y(value)} `});
      const attributes={d:path,fill:'none',stroke:seriesItem.color,'stroke-width':lead?3.2:2,'stroke-linecap':'round','stroke-linejoin':'round'};
      if(lead) attributes.filter='url(#fx-line-glow)';
      forecastGraph.appendChild(make('path',attributes));
      seriesItem.values.forEach((value,index)=>{
        forecastGraph.appendChild(make('circle',{cx:x(index),cy:y(value),r:lead?5.5:4,fill:seriesItem.color,stroke:'#060a12','stroke-width':1.5}));
      });
    });
    let legendX=right;
    [...series].reverse().forEach(seriesItem=>{
      const label=make('text',{x:legendX,y:20,fill:seriesItem.color,'font-size':11,'font-weight':600,'text-anchor':'end'});
      label.textContent=seriesItem.name;forecastGraph.appendChild(label);
      const width=seriesItem.name.length*6.3;
      forecastGraph.appendChild(make('line',{x1:legendX-width-20,x2:legendX-width-7,y1:16,y2:16,stroke:seriesItem.color,'stroke-width':seriesItem.name==='ERA5 Transformer'?3:2,'stroke-linecap':'round'}));
      legendX-=width+34;
    });
  }

  const caseSlideshow = document.querySelector('[data-case-slideshow]');
  if (caseSlideshow) {
    const track = caseSlideshow.querySelector('.case-slide-track');
    const slides = [...track.querySelectorAll('.case-slide')];
    const dots = [...caseSlideshow.querySelectorAll('.case-slide-dots span')];

    const goToSlide = index => {
      const current = (index + slides.length) % slides.length;
      slides[current].scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'start'});
      dots.forEach((dot, dotIndex) => dot.classList.toggle('active', dotIndex === current));
    };

    const currentSlide = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    caseSlideshow.querySelector('[data-slide-prev]').addEventListener('click', () => goToSlide(currentSlide() - 1));
    caseSlideshow.querySelector('[data-slide-next]').addEventListener('click', () => goToSlide(currentSlide() + 1));
    track.addEventListener('scroll', () => {
      const current = currentSlide();
      dots.forEach((dot, dotIndex) => dot.classList.toggle('active', dotIndex === current));
    }, {passive: true});
    caseSlideshow.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      goToSlide(currentSlide() + (event.key === 'ArrowRight' ? 1 : -1));
    });
  }

  if (servicesGallery) {
    const progress = document.querySelector('.services-progress span');
    const panels = [...servicesGallery.querySelectorAll('.service-panel')];

    const updateGalleryProgress = () => {
      const max = servicesGallery.scrollWidth - servicesGallery.clientWidth;
      const ratio = max > 0 ? servicesGallery.scrollLeft / max : 0;
      progress.style.transform = `translateX(${ratio * 400}%)`;
    };

    // On wide screens the section pins in place and vertical scrolling drives the gallery sideways.
    const section = servicesGallery.closest('.services-section');
    const masthead = document.querySelector('.masthead');
    const pinQuery = matchMedia('(min-width: 761px)');
    let mastheadHeight = 0;
    let travel = 0;
    let servicesFrame = 0;

    const panelOffset = panel => Math.min(travel, panel.offsetLeft - panels[0].offsetLeft);

    const syncServices = () => {
      servicesFrame = 0;
      if (!pinQuery.matches) return;
      const scrolled = mastheadHeight - section.getBoundingClientRect().top;
      servicesGallery.scrollLeft = Math.min(travel, Math.max(0, scrolled));
      updateGalleryProgress();
    };

    const layoutServices = () => {
      mastheadHeight = masthead ? masthead.offsetHeight : 0;
      root.style.setProperty('--masthead-h', `${mastheadHeight}px`);
      section.classList.toggle('is-pinned', pinQuery.matches);
      if (pinQuery.matches) {
        travel = Math.max(0, servicesGallery.scrollWidth - servicesGallery.clientWidth);
        section.style.height = `${innerHeight - mastheadHeight + travel}px`;
        syncServices();
      } else {
        travel = 0;
        section.style.removeProperty('height');
      }
      updateGalleryProgress();
    };

    servicesGallery.addEventListener('scroll', updateGalleryProgress, {passive: true});
    servicesGallery.addEventListener('keydown', event => {
      if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      const current = Math.round(servicesGallery.scrollLeft / panels[0].getBoundingClientRect().width);
      const target = panels[Math.max(0, Math.min(panels.length - 1, current + direction))];
      if (pinQuery.matches) {
        const sectionTop = section.getBoundingClientRect().top + scrollY - mastheadHeight;
        scrollTo({top: sectionTop + panelOffset(target), behavior: motion ? 'smooth' : 'auto'});
      } else {
        target.scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'start'});
      }
    });

    addEventListener('scroll', () => {
      if (servicesFrame === 0) servicesFrame = requestAnimationFrame(syncServices);
    }, {passive: true});
    addEventListener('resize', layoutServices);
    pinQuery.addEventListener('change', layoutServices);
    layoutServices();
  }

  // Projects slideshow. Wide screens: the section pins and scrolling lifts each card over the last
  // (a stacked deck). Phones: a swipe carousel. Both share the index, arrows, counter and keys.
  const workSection = document.querySelector('[data-work-deck]');
  if (workSection) {
    const stage = workSection.querySelector('.work-stage');
    const cards = [...stage.querySelectorAll('.work-card')];
    const indexButtons = [...workSection.querySelectorAll('[data-work-go]')];
    const counter = workSection.querySelector('[data-work-current]');
    const prevButton = workSection.querySelector('[data-work-prev]');
    const nextButton = workSection.querySelector('[data-work-next]');
    const masthead = document.querySelector('.masthead');
    const deckQuery = matchMedia('(min-width: 761px)');
    const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
    const last = cards.length - 1;
    const snapPoints = [];
    const tilt = {x: 0, y: 0, toX: 0, toY: 0};

    let mode = '';
    let step = 1;
    let headerHeight = 0;
    let target = 0;
    let shown = 0;
    let active = -1;
    let deckFrame = 0;

    const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
    const label = index => String(index + 1).padStart(2, '0');
    const still = () => !motion || reduceQuery.matches;

    cards.forEach((card, index) => {
      card.setAttribute('aria-roledescription', 'slide');
      card.querySelector('.work-art').dataset.num = label(index);
      const chart = card.querySelector('[data-chart]');
      if (chart) paintChart(chart, 1);
    });

    const setActive = index => {
      if (index === active) return;
      active = index;
      cards.forEach((card, cardIndex) => {
        card.classList.toggle('is-active', cardIndex === index);
        card.inert = mode === 'deck' && cardIndex !== index;
      });
      indexButtons.forEach((button, buttonIndex) => button.setAttribute('aria-current', String(buttonIndex === index)));
      counter.textContent = label(index);
      counter.classList.remove('tick');
      void counter.offsetWidth;
      counter.classList.add('tick');
      prevButton.disabled = index === 0;
      nextButton.disabled = index === last;
      const chart = cards[index].querySelector('[data-chart]');
      if (chart) revealChart(chart);
    };

    const renderDeck = () => {
      const reduce = still();
      const front = Math.round(shown);
      cards.forEach((card, index) => {
        const distance = index - shown;
        const parts = [];
        let opacity = 1;
        let dim = 0;
        if (reduce) {
          opacity = index === front ? 1 : 0;
        } else if (distance > 0) {
          // Upcoming: rises from below the stage.
          const rise = Math.min(distance, 1);
          parts.push(`translate3d(0, ${rise * 112}%, 0)`, `rotateX(${rise * -9}deg)`);
          opacity = distance >= 1 ? 0 : 1;
        } else {
          // Behind: recedes, shrinks and darkens; gone once three cards back.
          const depth = Math.min(-distance, 3);
          parts.push(`translate3d(0, ${depth * -3.5}%, ${depth * -70}px)`, `scale(${1 - depth * .055})`);
          dim = Math.min(-distance, 1) * .5 + Math.max(0, depth - 1) * .15;
          opacity = clamp(3 + distance, 0, 1);
        }
        if (!reduce && index === front) parts.push(`rotateX(${tilt.y}deg)`, `rotateY(${tilt.x}deg)`);
        card.style.transform = parts.join(' ') || 'none';
        card.style.opacity = String(opacity);
        card.style.zIndex = String(index + 1);
        card.style.setProperty('--dim', dim.toFixed(3));
      });
      indexButtons.forEach((button, index) => button.style.setProperty('--fill', clamp(shown - index + 1, 0, 1).toFixed(3)));
      setActive(clamp(front, 0, last));
    };

    // Ease the deck toward the scroll position each frame, so wheel steps glide rather than jump.
    const deckTick = () => {
      deckFrame = 0;
      if (mode !== 'deck') return;
      const ease = still() ? 1 : .16;
      shown += (target - shown) * ease;
      tilt.x += (tilt.toX - tilt.x) * .12;
      tilt.y += (tilt.toY - tilt.y) * .12;
      if (Math.abs(target - shown) < .0015) shown = target;
      renderDeck();
      const settling = shown !== target || Math.abs(tilt.toX - tilt.x) > .01 || Math.abs(tilt.toY - tilt.y) > .01;
      if (settling) deckFrame = requestAnimationFrame(deckTick);
    };

    const queueDeck = () => {
      if (deckFrame === 0) deckFrame = requestAnimationFrame(deckTick);
    };

    const readDeckScroll = () => {
      if (mode !== 'deck') return;
      target = clamp((headerHeight - workSection.getBoundingClientRect().top) / step, 0, last);
      queueDeck();
    };

    const carouselIndex = () => {
      let best = 0;
      let bestGap = Infinity;
      cards.forEach((card, index) => {
        const gap = Math.abs(card.offsetLeft - cards[0].offsetLeft - stage.scrollLeft);
        if (gap < bestGap) [best, bestGap] = [index, gap];
      });
      return best;
    };

    const layoutWork = () => {
      headerHeight = masthead ? masthead.offsetHeight : 0;
      root.style.setProperty('--masthead-h', `${headerHeight}px`);
      mode = deckQuery.matches ? 'deck' : 'carousel';
      workSection.classList.toggle('is-deck', mode === 'deck');
      workSection.classList.toggle('is-carousel', mode === 'carousel');
      root.classList.toggle('work-snap', mode === 'deck');
      snapPoints.splice(0).forEach(point => point.remove());
      active = -1;

      if (mode === 'deck') {
        step = Math.max(440, innerHeight * .7);
        workSection.style.height = `${innerHeight - headerHeight + (last + .35) * step}px`;
        // One snap point per card, so the page settles on a card when scrolling stops.
        const scrollPadding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
        for (let index = 0; index <= last; index++) {
          const point = document.createElement('span');
          point.className = 'work-snap-point';
          point.setAttribute('aria-hidden', 'true');
          point.style.top = `${index * step + scrollPadding - headerHeight}px`;
          workSection.appendChild(point);
          snapPoints.push(point);
        }
        readDeckScroll();
        shown = target;
        renderDeck();
      } else {
        workSection.style.removeProperty('height');
        for (const card of cards) {
          for (const property of ['transform', 'opacity', 'z-index', '--dim']) card.style.removeProperty(property);
          card.inert = false;
        }
        setActive(carouselIndex());
      }
    };

    const goTo = index => {
      const next = clamp(index, 0, last);
      const behavior = still() ? 'auto' : 'smooth';
      if (mode === 'deck') {
        const sectionTop = workSection.getBoundingClientRect().top + scrollY - headerHeight;
        scrollTo({top: sectionTop + next * step, behavior});
      } else {
        stage.scrollTo({left: cards[next].offsetLeft - cards[0].offsetLeft, behavior});
      }
    };

    indexButtons.forEach((button, index) => button.addEventListener('click', () => goTo(index)));
    prevButton.addEventListener('click', () => goTo(active - 1));
    nextButton.addEventListener('click', () => goTo(active + 1));
    stage.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      goTo(active + (event.key === 'ArrowRight' ? 1 : -1));
    });

    stage.addEventListener('pointermove', event => {
      if (mode !== 'deck' || still() || event.pointerType !== 'mouse') return;
      const [x, y] = getPointer(event, stage);
      tilt.toX = x * 7;
      tilt.toY = y * -5;
      queueDeck();
    }, {passive: true});
    stage.addEventListener('pointerleave', () => {
      tilt.toX = 0;
      tilt.toY = 0;
      queueDeck();
    });

    stage.addEventListener('scroll', () => {
      if (mode === 'carousel') setActive(carouselIndex());
    }, {passive: true});
    addEventListener('scroll', readDeckScroll, {passive: true});
    addEventListener('resize', layoutWork);
    deckQuery.addEventListener('change', layoutWork);
    reduceQuery.addEventListener('change', layoutWork);
    layoutWork();
  }
  document.addEventListener('visibilitychange', syncFilms);
  addEventListener('scroll', queueScroll, {passive: true});
  addEventListener('resize', queueScroll);

  const filmObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleFilms.add(entry.target);
      else visibleFilms.delete(entry.target);
    }
    syncFilms();
    queueScroll();
  }, {threshold: .04});
  for (const section of films.keys()) filmObserver.observe(section);

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      element.classList.add('revealed');
      const chart = element.querySelector('[data-chart]');
      if (chart) revealChart(chart);
      observer.unobserve(element);
    }
  }, {threshold: .11});
  document.querySelectorAll('.observe').forEach(element => {
    element.classList.add('reveal-ready');
    observer.observe(element);
  });
})();
