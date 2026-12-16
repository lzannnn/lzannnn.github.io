// One vector shape travels between the hero and the two chapter headings.
// Position, shape and palette share the same scroll progress. No frame loop at rest.
window.portfolioMotion = (() => {
  const root = document.documentElement;
  const landing = document.querySelector('#landing');
  const hero = document.querySelector('#home');
  const origin = document.querySelector('#origin');
  const button = document.querySelector('#motion');
  const motif = document.querySelector('#motif');
  const bloom = document.querySelector('#bloom');
  const number = document.querySelector('#chapter-number');
  const nav = document.querySelectorAll('#nav a');
  const sections = [...document.querySelectorAll('.part')];
  const chapters = sections.map(section => section.querySelector('.chapter'));
  const compact = matchMedia('(max-width: 800px), (max-height: 560px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduce.matches;
  let pending = 0;
  let lastShape = '';

  const mix = (a,b,p) => a + (b-a)*p;
  function ease(n) {
    const v = Math.min(1, Math.max(0, n));
    return v*v*(3-2*v);
  }

  // Radial profiles of a nine-lobed flower, a soft eight-point star and a cloud.
  const samples = Array.from({length: 144}, (_, i) => {
    const a = i * Math.PI / 72 - Math.PI/2;
    return {
      x: Math.cos(a), y: Math.sin(a),
      flower: 94.1 + 3.6 * Math.cos(9*a + Math.PI/2),
      star: 92 + 5.6 * Math.cos(8*a) + .7 * Math.cos(16*a),
      cloud: 93 + 5.2 * Math.cos(8*a + .5) - 1.1 * Math.cos(16*a + 1)
    };
  });
  function drawShape(a,b) {
    const key = a.toFixed(3) + ',' + b.toFixed(3);
    if (key === lastShape) return;
    lastShape = key;
    const points = samples.map(s => {
      const r = mix(mix(s.flower, s.star, a), s.cloud, b);
      return [100 + r*s.x, 100 + r*s.y];
    });
    const midpoint = (p,q) => `${((p[0]+q[0])/2).toFixed(2)} ${((p[1]+q[1])/2).toFixed(2)}`;
    let d = 'M' + midpoint(points.at(-1), points[0]);
    points.forEach((p,i) => {
      d += `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${midpoint(p, points[(i+1)%points.length])}`;
    });
    bloom.setAttribute('d', d + 'Z');
  }
  function updateButton() {
    const en = root.lang === 'en';
    const label = paused ? (en ? 'Play animation' : '播放动画') : (en ? 'Pause animation' : '暂停动画');
    motif.classList.toggle('paused', paused);
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  button.onclick = () => { paused = !paused; updateButton(); };
  reduce.addEventListener('change', () => { paused = reduce.matches; updateButton(); refresh(); });

  function update() {
    pending = 0;
    const isDetail = landing.hidden;
    const mobile = compact.matches;
    const follow = !mobile && !reduce.matches;
    const height = window.innerHeight;
    const start = origin.getBoundingClientRect();
    const page = hero.getBoundingClientRect();
    const about = sections[1].getBoundingClientRect();
    const first = isDetail ? 1 : ease((1 - page.bottom / page.height - .06) / .74);
    const second = isDetail ? 0 : follow ? ease((height * .73 - about.top) / (height * .36))
      : ease((Math.min(height * .4, sections[0].offsetHeight * .72) - about.top) / (height * .27));
    const current = second > .5 ? 2 : first > .55 ? 1 : 0;
    root.style.setProperty('--blue', (first * 100).toFixed(2) + '%');
    root.style.setProperty('--purple', (second * 100).toFixed(2) + '%');
    nav.forEach((link,i) => {
      if (i+1 === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (isDetail) return;

    const showProject = ease((first-.67)/.33) * (1 - ease(second * 2));
    const showAbout = ease((second - .5)*2);
    chapters.forEach((chapter,i) => {
      const amount = follow ? (i ? showAbout : showProject) : 1;
      chapter.style.opacity = amount;
      chapter.style.visibility = amount > .01 ? 'visible' : 'hidden';
    });
    hero.style.setProperty('--copy-opacity', follow ? 1 - ease(first / .47) : 1);
    hero.inert = follow && first >= .47;
    button.disabled = follow && first > .35;

    if (!follow) {
      // Small viewports and reduced motion use normal document flow.
      button.style.transform = '';
      motif.style.transform = `translate3d(${start.left}px, ${start.top + scrollY}px, 0) scale(${start.width/200})`;
      number.style.opacity = 0;
      motif.querySelector('.center-icon').style.opacity = 1;
      drawShape(0,0);
      return;
    }

    const left = chapters[0].querySelector('.anchor').getBoundingClientRect();
    const end = chapters[1].querySelector('.anchor').getBoundingClientRect();
    const x = mix(start.left, left.left, first);
    const y = mix(start.top - page.top, mix(left.top, end.top, second), first);
    const width = mix(start.width, left.width, first);
    button.style.transform = button.disabled ? '' :
      `translate(${x-start.left}px, ${y-start.top}px) scale(${width/start.width})`;
    motif.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${width/200})`;
    motif.querySelector('.center-icon').style.opacity = 1 - ease((first-.37)/.17);
    number.style.opacity = ease((first-.4)/.18)*ease(Math.abs(second-.5)*5.5);
    number.textContent = second < .5 ? '01' : '02';
    drawShape(first,second);
  }
  function refresh() {
    if (!pending) pending = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', refresh, {passive: true});
  window.addEventListener('resize', refresh);
  new ResizeObserver(refresh).observe(landing);
  document.fonts.ready.then(refresh);
  return () => { updateButton(); refresh(); };
})();
