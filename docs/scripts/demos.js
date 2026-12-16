// Local, synthetic illustrations of two concepts. No model files or server calls.
window.portfolioDemos = (() => {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const resetButton = (t, icon) => `<button type="button" class="icon-button reset"
    aria-label="${t(['重置', 'Reset'])}" title="${t(['重置', 'Reset'])}">${icon('reset')}</button>`;

  function drag(element, handle) {
    element.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      element.setPointerCapture(e.pointerId);
      handle(e, 0, 0);
      let x = e.clientX, y = e.clientY;
      element.onpointermove = next => {
        if (!element.hasPointerCapture(next.pointerId)) return;
        handle(next, next.clientX - x, next.clientY - y);
        x = next.clientX;
        y = next.clientY;
      };
    };
    element.onlostpointercapture = () => { element.onpointermove = null; };
  }

// Perspective projection of the same points in object-color or depth mode.
  function cloud(body, t, icon) {
    body.insertAdjacentHTML('beforeend', `
      <p class="lead">${t(['拖动或按方向键旋转视角，切换颜色模式观察远近。', 'Drag or use the arrow keys to rotate. Switch color modes to inspect depth.'])}</p>
      <div class="stage depth">
        <canvas width="1104" height="600" tabindex="0" aria-label="${t(['模拟室内点云，方向键旋转', 'Synthetic room point cloud. Arrow keys to rotate.'])}"></canvas>
        ${resetButton(t, icon)}
      </div>
      <div class="demo-controls">
        <div class="switcher" role="group" aria-label="${t(['点云着色', 'Point colors'])}">
          <button type="button" aria-pressed="true">${t(['物体色', 'Objects'])}</button>
          <button type="button" aria-pressed="false">${t(['深度', 'Depth'])}</button>
        </div>
        <label>${t(['密度', 'Density'])}<input id="density" type="range" min="5" max="100" value="70" step="5"><output for="density"></output></label>
      </div>
      <p class="reading" role="status"></p>
      <p class="explain">${t([
        '这是由几何表面采样生成的模拟房间。切到深度模式后，近处偏橙，远处偏蓝。转动视角时，同一张桌子也会变色，因为它相对相机的深度变了。',
        'This synthetic room is sampled from geometric surfaces. In depth mode near points are orange and far points are blue. As the camera moves, even the same table changes color with its depth.'
      ])}</p>`);

    const canvas = body.querySelector('canvas');
    const context = canvas.getContext('2d');
    const density = body.querySelector('#density');
    const modes = body.querySelectorAll('.switcher button');
    const points = room();
    const palette = ['#4781ff','#458aff','#44baff','#31daff','#3eede0','#71e4c9','#ffe098','#ffbb70','#ff975b','#ff6747'];
    const {width, height} = canvas;
    const reading = body.querySelector('.reading');
    let yaw, pitch, depth, frame;
    function draw() {
      frame = 0;
      const cos = Math.cos(yaw), sin = Math.sin(yaw), tilt = Math.sin(pitch), lift = Math.cos(pitch);
      const fraction = density.value / 100;
      const size = 4.8 - 2.3 * fraction;
      let count = 0;
      context.clearRect(0, 0, width, height);
      for (const [x,y,z,color,rank] of points) {
        if (rank > fraction) continue;
        const side = cos*x - sin*z;
        const forward = sin*x + cos*z;
        const up = (y-1.4)*lift - forward*tilt;
        const near = (y-1.4)*tilt + forward*lift;
        const scale = 1200 / (14 - near);
        const r = size*scale/90;
        context.fillStyle = depth ? palette[clamp(Math.floor(near*1.25 + 5), 0, 9)] : color;
        context.fillRect(width*.5 + side*scale, height*.49 - up*scale, r, r);
        count++;
      }
      const caption = [count.toLocaleString(document.documentElement.lang) + t([' 个采样点', ' samples']),
        depth ? t(['橙色近，蓝色远', 'Near orange, far blue']) : t(['按物体着色', 'Colored by object'])].join('　·　');
      if (reading.textContent !== caption) reading.textContent = caption;
    }
    function requestDraw() { if (!frame) frame = requestAnimationFrame(draw); }
    function rotate(x, y) {
      yaw += x;
      pitch = clamp(pitch + y, -.05, 1.35);
      requestDraw();
    }
    function paint(useDepth) {
      depth = useDepth;
      modes.forEach((button, i) => button.setAttribute('aria-pressed', !!i === depth));
      requestDraw();
    }
    function reset() {
      yaw = .49; pitch = .36;
      density.value = density.defaultValue;
      density.oninput();
      paint(false);
    }
    density.oninput = () => { density.nextElementSibling.value = density.value + '%'; requestDraw(); };
    modes[0].onclick = () => paint(false);
    modes[1].onclick = () => paint(true);
    body.querySelector('.reset').onclick = reset;
    drag(canvas, (_, dx, dy) => rotate(-dx * 5 / canvas.clientWidth, dy * 3 / canvas.clientWidth));
    canvas.onkeydown = event => {
      const delta = {ArrowLeft: [.1,0], ArrowRight: [-.1,0], ArrowUp: [0,.08], ArrowDown: [0,-.08]}[event.key];
      if (!delta) return;
      event.preventDefault();
      rotate(...delta);
    };
    reset();
    return () => cancelAnimationFrame(frame);
  }

  // Two 30 cm links, elbow up. Project unreachable targets onto the reach circle.
  function solveArm(x, y) {
    const length = 30;
    const distance = Math.hypot(x, y);
    const half = Math.acos(Math.min(1, distance / (2 * length)));
    const shoulder = Math.atan2(y, x) + half;
    const elbow = -2 * half;
    const jointX = length * Math.cos(shoulder);
    const jointY = length * Math.sin(shoulder);
    return {
      shoulder, elbow, jointX, jointY,
      tipX: jointX + length * Math.cos(shoulder + elbow),
      tipY: jointY + length * Math.sin(shoulder + elbow),
      gap: Math.max(0, distance - 2 * length)
    };
  }

  function arm(body, t, icon) {
    body.insertAdjacentHTML('beforeend', `
      <p class="lead">${t(['拖动橙色目标点或调整坐标，看看机械臂能否够到它。', 'Drag the orange target or adjust the coordinates to test the arm’s reach.'])}</p>
      <div class="stage">
        <svg viewBox="0 0 552 300" role="img" aria-label="${t(['两连杆平面机械臂', 'Planar two-link robot arm'])}">
          <defs>
            <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse" x="10" y="10">
              <circle cx="1" cy="1" r="1" fill="#acbed3"/>
            </pattern>
            <linearGradient id="joint" x2="0" y2="1">
              <stop stop-color="#fff"/><stop offset="1" stop-color="#ccdcf1"/>
            </linearGradient>
          </defs>
          <rect width="552" height="300" fill="url(#dots)"/>
          <path d="M170 270v-240a240 240 0 0 1 240 240Z" fill="#2c82fc0e" stroke="#84aee8" stroke-width="2" stroke-dasharray="5 6"/>
          <path d="M20 270h514" stroke="#acbed3" stroke-width="2"/>
          <g font-size="13" fill="#507299"><text x="389" y="289">60 cm</text><text x="123" y="34">60 cm</text></g>
          <path d="M135 270l13-22h44l13 22Z" fill="#324563"/>
          <g transform="translate(170 270) scale(4 -4)">
            <path id="arm-shadow" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="#324563"/>
            <path id="arm-bar" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="#fafdff"/>
            <circle r="5.4" fill="#30476c"/><circle r="3.4" fill="url(#joint)"/>
            <g id="joint-two">
              <circle r="5" fill="#30476c"/><circle r="3" fill="#478ff7"/><circle r="1.45" fill="#e8f8ff"/>
            </g>
            <path id="offset" stroke="#f77c25" stroke-width=".6" stroke-dasharray="1.2 1.2"/>
            <circle id="end" r="3.9" fill="#297df5" stroke="#fff" stroke-width=".8"/>
            <g id="target"><circle r="5.2" fill="#ff9f2f40" stroke="#eb8014" stroke-width=".55"/><circle r="2.1" fill="#ff9422" stroke="white" stroke-width=".55"/></g>
          </g>
        </svg>
        ${resetButton(t, icon)}
      </div>
      <div class="demo-controls">
        <label>X <input id="x" type="range" min="0" max="75" value="40"><output for="x"></output></label>
        <label>Y <input id="y" type="range" min="0" max="60" value="23"><output for="y"></output></label>
      </div>
      <p class="reading" role="status"></p>
      <p class="explain">${t([
        '这是一个二维几何模型。两段连杆各长 30 cm，虚线圆弧表示最远可达位置。把目标移到弧线外，连杆会伸直，橙色虚线表示还差的距离。',
        'In this planar model each link is 30 cm long. The arc marks the limit of reach. Move the target beyond it to see the arm straighten and an orange line show the remaining distance.'
      ])}</p>`);
    const $ = selector => body.querySelector(selector);
    const x = $('#x'), y = $('#y');
    const degrees = a => (a * 180 / Math.PI).toFixed(1) + '°';
    function draw() {
      const result = solveArm(+x.value, +y.value);
      const { jointX, jointY, tipX, tipY, shoulder, elbow, gap } = result;
      for (const slider of [x, y]) slider.nextElementSibling.value = slider.value + ' cm';
      const path = `M0 0 L${jointX} ${jointY} L${tipX} ${tipY}`;
      $('#arm-shadow').setAttribute('d', path);
      $('#arm-bar').setAttribute('d', path);
      $('#joint-two').setAttribute('transform', `translate(${jointX} ${jointY})`);
      $('#end').setAttribute('cx', tipX);
      $('#end').setAttribute('cy', tipY);
      $('#target').setAttribute('transform', `translate(${x.value} ${y.value})`);
      $('#offset').setAttribute('d', `M${tipX} ${tipY}L${x.value} ${y.value}`);
      const status = gap > 0 ? t([`超出 ${gap.toFixed(1)} cm`, `${gap.toFixed(1)} cm out of reach`]) : t(['可达', 'In reach']);
      $('.reading').textContent = `θ₁ = ${degrees(shoulder)}　 θ₂ = ${degrees(elbow)}　 ·　 ${status}`;
    }
    const svg = $('.stage > svg');
    drag(svg, event => {
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      x.value = Math.round((p.x - 170) / 4);
      y.value = Math.round((270 - p.y) / 4);
      draw();
    });
    x.oninput = y.oninput = draw;
    $('.reset').onclick = () => { x.value = x.defaultValue; y.value = y.defaultValue; draw(); };
    draw();
  }

  // A deterministic, open-sided room. Units are metres, with Y up.
  function room() {
    let seed = 244;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const points = [];
    function surface(width, height, color, at, step = .05) {
      const uCount = Math.ceil(width / step), vCount = Math.ceil(height / step);
      for (let i = 0; i <= uCount; i++) {
        for (let j = 0; j <= vCount; j++) {
          const u = i / uCount, v = j / vCount;
          points.push([...at(u, v), color, random()]);
        }
      }
    }
    function box(x, y, z, w, h, d, color, step) {
      for (const face of [-.5, .5]) {
        surface(w, h, color, (u,v) => [x+w*(u-.5), y+h*v, z+d*face], step);
        surface(d, h, color, (u,v) => [x+w*face, y+h*v, z+d*(u-.5)], step);
        surface(w, d, color, (u,v) => [x+w*(u-.5), y+h*(face+.5), z+d*(v-.5)], step);
      }
    }
    function cylinder(x, y, z, r, h, color) {
      const xy = (u, offset, v) => [x+offset*Math.cos(u*2*Math.PI), y+v*h, z+offset*Math.sin(u*2*Math.PI)];
      surface(2*Math.PI*r, h, color, (u,v) => xy(u, r, v), .035);
      surface(2*Math.PI*r, r, color, (u,v) => xy(u, v*r, 1), .038);
    }
    const blue = '#4689ff', sky = '#79c7ff', teal = '#39e3da', orange = '#ff9864', cream = '#ffdc9b';
    // Floor, rear wall and window frames
    surface(7, 5, '#496396', (u,v) => [7*u-3.5, 0, 5*v-2.5], .067);
    surface(7, 3.2, '#284573', (u,v) => [7*u-3.5, v*3.2, -2.5], .075);
    for (const z of [-2.5,-1.5,-.5,.5,1.5,2.5]) box(-3.5, 0, z, .05, 3.2, .06, sky);
    for (const y of [0,.35,2.55,3.15]) box(-3.5, y, 0, .08, .06, 5, blue);
    // Shelves and books
    for (const x of [1.66, 2.51, 3.36]) box(x, 0, -2.15, .065, 2.7, .6, blue);
    for (let y = 0; y < 2.71; y += .54) {
      box(2.51, y, -2.15, 1.76, .04, .6, sky);
      if (y > 2.6) break;
      for (let x = 1.8; x < 3.35; x += .14) {
        if (random() < .5) box(x, y+.04, -2.08, .09, .22+random()*.22, .3, random() < .4 ? cream : teal, .065);
      }
    }
    // Sofa, coffee table, rug, pendant and potted plant
    box(-.8, .13, -1.62, 3.45, .26, 1.2, '#3196b2');
    box(-.8, .36, -2.1, 3.45, .74, .26, teal);
    for (const x of [-1.8,-.8,.2]) box(x, .39, -1.5, .96, .18, .86, teal, .04);
    for (const x of [-2.42,.82]) box(x, .15, -1.57, .25, .65, 1.08, teal);
    for (const x of [-1.85,.14]) box(x, .58, -1.84, .56, .47, .23, cream);
    surface(3.8, 2, '#6386db', (u,v) => [u*3.8-2.5, .025, v*2-.8]);
    cylinder(-.72, .07, .15, .2, .43, orange);
    cylinder(-.72, .5, .15, .66, .07, orange);
    cylinder(-.6, 2.48, -.1, .024, .72, sky);
    cylinder(-.6, 2.2, -.1, .36, .28, cream);
    cylinder(2.1, 0, .94, .32, .55, orange);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4, h = .35+random()*1.2;
      surface(.16, h, '#59d6b6', (u,v) => {
        const w = (u-.5) * Math.sin(v*Math.PI) * .21, radius = v * (.8 - .3*h);
        return [2.1+radius*Math.cos(a)-w*Math.sin(a), .51+h*v, .94+radius*Math.sin(a)+w*Math.cos(a)];
      }, .032);
    }
    return points;
  }

  return { arm, cloud };
})();
