// The articles remain usable as a normal list without JavaScript.
const atlas = document.querySelector('.atlas');
const stage = atlas.querySelector('.stage');
const viewport = stage.querySelector('.viewport');
const plane = stage.querySelector('.plane');
const wires = stage.querySelector('.wires');
const neighbors = atlas.querySelector('.neighbors');
const landscape = matchMedia('(min-width:568px) and (max-width:1024px) and (max-height:500px)');
const panels = [...atlas.querySelectorAll('[data-topic]')];
const paths = {all: [], ai: ['study', 'ai', 'work', 'review', 'notes'], pm: ['pm', 'work', 'review', 'notes']};
const layout = {home:[50,50], study:[17,27], ai:[50,13], work:[83,27],
                pm:[83,73], review:[50,87], notes:[17,73]};
const icons = {
  home: 'M2 8 12 3 22 8 12 13Z M2 12 12 17 22 12 M2 16 12 21 22 16',
  study: 'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3 M7 14h10',
  ai: 'M10 4 12.5 11 19 13.5 12.5 16 10 23 7.5 16 1 13.5 7.5 11Z M19 1v7M15.5 4.5h7',
  work: 'M3 6.5 12 2l9 4.5V17l-9 5-9-5Z M3 6.5l9 5 9-5M12 11.5V22',
  pm: 'M3 4h14v11H9l-5 4v-4H3Z M20 9h2v11h-2v3l-4-3h-5',
  review: 'M3 10a9 9 0 1 1 1 7 M3 4v6h6 M12 7v6l4 2',
  notes: 'M5 3h14v18H5zM9 3v18M12 8h4M12 12h3'
};
const svg = (tag, attrs) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
};
const nodes = {};
let mode = 'all', selected = 'home', scale = 1, dx = 0, dy = 0;
let positions = structuredClone(layout);
function questionButton(container) {
  const button = document.createElement('button');
  button.className = 'questions';
  button.textContent = '질문 목록';
  button.onclick = () => {
    const topic = selected;
    choosePath('all', false);
    const question = topic === 'home' ? neighbors.querySelector('.related')
      : neighbors.querySelector('[data-target="'+topic+'"]');
    if (topic !== 'home') {
      const mark = document.createElement('span');
      mark.className = 'last-question';
      mark.textContent = '방금 본 질문';
      question.querySelector('strong').before(mark);
    }
    question.focus({preventScroll:true});
    atlas.querySelector('.inspector').scrollIntoView({block:'start'});
    question.scrollIntoView({block:'nearest'});
  };
  container.append(button);
}
questionButton(atlas.querySelector('.actions'));
for (const panel of panels) {
  const key = panel.dataset.topic;
  if (key !== 'home') {
    questionButton(panel);
    panel.querySelector('a').addEventListener('click', e => {
      if (!e.detail && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        history.replaceState({...history.state, atlas:{mode, key, resume:true}}, '');
      }
    });
  }
  const label = panel.querySelector('small').textContent;
  const button = document.createElement('button');
  button.className = 'point';
  button.dataset.key = key;
  const icon = svg('svg', {viewBox:'0 0 24 24', 'aria-hidden':'true'});
  icon.append(svg('path', {d:icons[key]}));
  button.append(icon, label);
  button.onclick = () => select(key, true);
  button.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const route = paths[mode].includes(key) ? paths[mode] : ['home', ...ring];
    const target = route[route.indexOf(key) + (e.key === 'ArrowRight' ? 1 : -1)];
    if (target) {
      nodes[target].button.focus({preventScroll:true});
      select(target, true);
    }
  };
  button.onfocus = () => { if (!drag) showPoint(button); };
  plane.append(button);
  nodes[key] = {button, label, panel};
}

const routes = atlas.querySelectorAll('[data-path]');
for (const tab of routes) {
  const route = paths[tab.dataset.path];
  if (!route.length) continue;
  const count = document.createElement('span');
  count.textContent = route.length+'단계';
  tab.append(count);
  tab.setAttribute('aria-label', tab.firstChild.textContent+' '+count.textContent+', '+nodes[route[0]].label+'부터 시작');
}

const ring = ['study','ai','work','pm','review','notes'];
const links = [...ring.map(k => ['home', k]), ...ring.map((a,i) => [a,ring[(i+1)%6]]), ['work','review']]
  .map(([a,b]) => {
    const group = svg('g', {});
    const line = svg('path', {class:'line'});
    const beacon = svg('circle', {r:3});
    const arrow = svg('path', {class:'direction'});
    const hit = svg('path', {class:'hit'});
    const title = svg('title', {});
    title.textContent = nodes[a].label + ' ↔ ' + nodes[b].label;
    hit.append(title);
    hit.addEventListener('click', () => {
      const reverse = selected === b || (selected !== a && group.matches('.active.reverse') && mode !== 'all');
      const [from,to] = reverse ? [b,a] : [a,b];
      select(to, true, from);
    });
    group.append(line, beacon, arrow, hit);
    wires.append(group);
    return {a,b,group,line,beacon,arrow,hit};
  });

function draw() {
  const w = plane.clientWidth, h = plane.clientHeight;
  const coords = {};
  for (const [key, {button}] of Object.entries(nodes)) {
    const [u,v] = positions[key];
    const margin = button.offsetWidth/2 + 9;
    const x = Math.max(margin, Math.min(w-margin, w*u/100));
    const top = button.offsetHeight/2 + 14;
    const y = Math.max(top, Math.min(h-top, h*v/100));
    button.style.left = x + 'px';
    button.style.top = y + 'px';
    coords[key] = [x,y];
  }
  for (const {a,b,line,beacon,arrow,hit} of links) {
    const [x,y] = coords[a], [ex,ey] = coords[b];
    const bend = a === 'home' ? .08 : .11;
    const cx = (x+ex)/2 + (ey-y)*bend, cy = (y+ey)/2 - (ex-x)*bend;
    const curve = 'M'+x+' '+y+' Q'+cx+' '+cy+' '+ex+' '+ey;
    line.setAttribute('d', curve);
    hit.setAttribute('d', curve);
    const mx = (x+2*cx+ex)/4, my = (y+2*cy+ey)/4;
    beacon.setAttribute('cx', mx);
    beacon.setAttribute('cy', my);
    arrow.setAttribute('transform', 'translate('+mx+' '+my+') rotate('+Math.atan2(ey-y,ex-x)*180/Math.PI+')');
  }
}

// Preview connections without changing the selected article or the route.
function preview(key, route = []) {
  const routePreview = route.length > 0 && mode === 'all';
  if (routePreview) stage.querySelector('.map-help').dataset.start =
    nodes[route[0]].label+'에서 시작 · '+route.length+'단계';
  atlas.classList.toggle('tracing', routePreview);
  for (const [k, {button}] of Object.entries(nodes)) {
    button.classList.toggle('on-route', routePreview && route.includes(k));
    button.classList.toggle('preview', routePreview ? k === route[0] : k === key && k !== selected);
  }
  for (const {a,b,group} of links) {
    group.classList.toggle('preview', routePreview
      ? route.includes(a) && route.includes(b) && Math.abs(route.indexOf(a)-route.indexOf(b)) === 1
      : (a === key && b === selected) || (b === key && a === selected));
  }
}
for (const event of ['pointerover','focusin']) {
  atlas.addEventListener(event, e => {
    if (e.pointerType === 'touch' || drag) return;
    const item = e.target.closest('.point, [data-target]');
    const tab = e.target.closest('[data-path]');
    preview(item?.dataset.key || item?.dataset.target, tab ? paths[tab.dataset.path] : []);
  });
}
atlas.addEventListener('pointerleave', () => preview());
atlas.addEventListener('focusout', () => preview());

function select(key, reveal = false, from = null) {
  preview();
  if (mode !== 'all' && !paths[mode].includes(key)) mode = 'all';
  selected = key;
  const path = paths[mode], step = path.indexOf(key);
  const near = [];
  atlas.classList.toggle('overview', key === 'home');
  atlas.classList.toggle('guided', !!path.length);
  for (const {a,b,group,arrow} of links) {
    const joins = a === key || b === key;
    const start = path.indexOf(a), end = path.indexOf(b);
    const active = path.length
      ? start >= 0 && end >= 0 && Math.abs(end-start) === 1
      : joins && (!from || a === from || b === from);
    group.classList.toggle('active', active);
    group.classList.toggle('reverse', path.length ? end < start : (from || key) === b);
    group.classList.toggle('passed', active && Math.max(start,end) <= step && step >= 0);
    group.classList.toggle('upcoming', active && Math.min(start,end) === step && step >= 0);
    arrow.setAttribute('d', end < start ? 'M4 -5 -2 0 4 5' : 'M-4 -5 2 0 -4 5');
    if (joins) near.push(a === key ? b : a);
  }
  for (const [k,{button,panel}] of Object.entries(nodes)) {
    button.setAttribute('aria-pressed', k === key);
    const index = path.indexOf(k);
    button.classList.toggle('muted', !!path.length && index < 0);
    button.classList.toggle('passed', index >= 0 && index < step);
    if (index < 0) delete button.dataset.step;
    else button.dataset.step = index+1;
    panel.hidden = k !== key;
    if (k === key) panel.querySelector('small').textContent = (from ? nodes[from].label+' → ' : '') + nodes[k].label;
  }
  for (const b of routes) b.setAttribute('aria-pressed', b.dataset.path === mode);
  navigation(path, step, near);
  const previous = history.state?.atlas;
  if ((reveal || previous) && (previous?.mode !== mode || previous?.key !== key)) {
    history.replaceState({...history.state, atlas:{mode, key}}, '');
  }
  if (!reveal) return;
  showPoint(nodes[key].button);
  revealSelection();
}

function revealSelection() {
  if (landscape.matches) {
    atlas.querySelector('.map-tools').scrollIntoView({block:'start'});
    return;
  }
  if (selected === 'home' || matchMedia('(min-width:861px)').matches) {
    atlas.querySelector('.map-tools').scrollIntoView({block:'nearest'});
    return;
  }
  scrollToDetails();
}

function scrollToDetails() {
  const details = atlas.querySelector('.inspector');
  const rect = details.getBoundingClientRect();
  const focus = atlas.querySelector(':focus-visible');
  const limit = focus ? focus.getBoundingClientRect().top-6 : rect.top;
  const toolsTop = atlas.querySelector('.map-tools').getBoundingClientRect().top;
  const delta = Math.min(limit, Math.max(rect.bottom-innerHeight, Math.min(0, toolsTop)));
  if (delta) window.scrollBy({top:delta, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
}

function navigation(path, step, near) {
  const heading = document.createElement('div');
  heading.className = 'caption';
  heading.textContent = path.length ? (mode === 'ai' ? 'AI 적용' : 'PM 협업') + '  ·  ' + (step+1) + ' / ' + path.length : '연결된 주제';
  stage.querySelector('.map-help').dataset.progress = heading.textContent;
  neighbors.replaceChildren(heading);
  function jump(target, kind, text) {
    const btn = document.createElement('button');
    btn.className = kind;
    btn.dataset.target = target;
    btn.textContent = text;
    if (kind === 'previous' || kind === 'next') {
      btn.setAttribute('aria-label', (kind === 'previous' ? '이전 단계 ' : '다음 단계 ') + nodes[target].label);
    }
    btn.onclick = () => {
      select(target, true);
      const focus = kind === 'related' ? nodes[target].button :
        kind === 'step' ? neighbors.querySelector('[aria-current]') :
        neighbors.querySelector('.'+kind) || neighbors.querySelector('.previous, .next');
      focus.focus({preventScroll:true});
    };
    return btn;
  }
  if (!path.length) {
    for (const k of near) {
      const btn = jump(k, 'related', k === 'home' ? '전체 주제' : nodes[k].label);
      if (selected === 'home') {
        const title = document.createElement('strong');
        title.textContent = nodes[k].panel.querySelector('h2').textContent;
        const label = document.createElement('span');
        label.append(btn.firstChild, title);
        btn.append(label);
      }
      btn.prepend(nodes[k].button.querySelector('svg').cloneNode(true));
      neighbors.append(btn);
    }
    return;
  }
  const steps = document.createElement('div');
  steps.className = 'steps';
  steps.setAttribute('role', 'group');
  steps.setAttribute('aria-label', heading.textContent);
  steps.style.setProperty('--progress', step*100/(path.length-1)+'%');
  path.forEach((k,i) => {
    const btn = jump(k, 'step', i+1);
    btn.classList.toggle('passed', i < step);
    btn.title = nodes[k].label;
    btn.setAttribute('aria-label', (i+1)+'단계 '+nodes[k].label);
    if (i === step) btn.setAttribute('aria-current','step');
    steps.append(btn);
  });
  neighbors.append(steps);
  if (step > 0) neighbors.append(jump(path[step-1], 'previous', '← '+nodes[path[step-1]].label));
  if (step+1 < path.length) neighbors.append(jump(path[step+1], 'next', nodes[path[step+1]].label+' →'));
  else {
    const finish = document.createElement('button');
    finish.className = 'finish';
    finish.textContent = '전체 주제 보기';
    finish.onclick = () => {
      const all = atlas.querySelector('[data-path="all"]');
      choosePath('all', false);
      all.focus({preventScroll:true});
      atlas.querySelector('.map-tools').scrollIntoView({block:'nearest'});
    };
    neighbors.append(finish);
  }
}

function showPoint(button, center = true) {
  const r = button.getBoundingClientRect(), box = viewport.getBoundingClientRect();
  const pad = button.dataset.step ? 13*scale : 5;
  const x = Math.max(0,box.left+8*scale-r.left) + Math.min(0,box.right-8*scale-r.right);
  const y = Math.max(0,box.top+pad-r.top) + Math.min(0,box.bottom-5-r.bottom);
  if (!x && !y) return;
  dx += center ? box.left + box.width/2 - r.left - r.width/2 : x;
  dy += center ? box.top + box.height/2 - r.top - r.height/2 : y;
  transform();
}

function transform() {
  const clamp = (v,m) => Math.min(m,Math.max(-m,v));
  dx = clamp(dx, viewport.clientWidth*scale*.43);
  dy = clamp(dy, viewport.clientHeight*scale*.43);
  plane.style.transform = 'translate('+dx+'px,'+dy+'px) scale('+scale+')';
  zoom[1].textContent = Math.round(scale*100)+'%';
  zoom[0].disabled = scale <= .7;
  zoom[2].disabled = scale >= 1.8;
}
function fit() {
  scale = 1;
  dx = dy = 0;
  transform();
}
function magnify(amount, x=0, y=0) {
  const old = scale;
  scale = Math.min(1.8,Math.max(.7,Math.round((scale+amount)*10)/10));
  dx = x-(x-dx)*scale/old;
  dy = y-(y-dy)*scale/old;
  transform();
}
const zoom = stage.querySelectorAll('.zoom button');
zoom[0].onclick = () => { magnify(-.1); showPoint(nodes[selected].button, false); };
zoom[1].onclick = fit;
zoom[2].onclick = () => { magnify(.1); showPoint(nodes[selected].button, false); };
stage.addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const box = viewport.getBoundingClientRect();
  magnify(e.deltaY < 0 ? .1 : -.1, e.clientX-box.left-box.width/2, e.clientY-box.top-box.height/2);
}, {passive:false});

let drag;
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.isPrimary || !e.target.closest('.viewport')) return;
  const key = e.target.closest('.point')?.dataset.key;
  drag = {id:e.pointerId, key, x:e.clientX, y:e.clientY, dx, dy, start:positions[key]};
});
stage.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  const x = e.clientX-drag.x, y = e.clientY-drag.y;
  if (!drag.moved && Math.hypot(x,y) < 5) return;
  if (!drag.moved) {
    preview();
    drag.moved = true;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
  }
  if (drag.key) {
    const [u,v] = drag.start;
    const limit = n => Math.max(11,Math.min(89,n));
    positions[drag.key] = [limit(u+x*100/scale/plane.clientWidth),limit(v+y*100/scale/plane.clientHeight)];
    draw();
  } else {
    dx = drag.dx+x;
    dy = drag.dy+y;
    transform();
  }
});
function overlaps(box, other) {
  const r = other.getBoundingClientRect();
  return box.right > r.left && box.left < r.right && box.top < r.bottom && box.bottom > r.top;
}
function release(e) {
  if (drag?.id !== e.pointerId) return;
  if (drag.moved && drag.key) {
    const point = nodes[drag.key].button;
    const box = point.getBoundingClientRect();
    const collision = [...plane.querySelectorAll('.point')].some(other => other !== point && overlaps(box, other));
    const frame = viewport.getBoundingClientRect();
    if (collision || e.type !== 'pointerup' || box.left < frame.left || box.top < frame.top ||
        box.right > frame.right || box.bottom > frame.bottom) {
      positions[drag.key] = drag.start;
      draw();
    }
  }
  drag = null;
  stage.classList.remove('dragging');
}
for (const evt of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(evt,release);
function choosePath(path, reveal) {
  mode = path;
  fit();
  select(paths[mode][0] || 'home', reveal);
}
for (const b of routes) b.onclick = () => choosePath(b.dataset.path, true);
function reset() {
  drag = null;
  stage.classList.remove('dragging');
  mode = 'all';
  positions = structuredClone(layout);
  fit();
  select('home');
  draw();
}
atlas.querySelector('.reset').onclick = reset;
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const inside = atlas.contains(document.activeElement);
  reset();
  if (inside) nodes[selected].button.focus();
});
for (const el of [stage,neighbors,atlas.querySelector('.map-tools')]) el.hidden = false;
atlas.classList.add('ready');
const saved = history.state?.atlas;
if (saved && Object.hasOwn(paths,saved.mode) && Object.hasOwn(nodes,saved.key)) {
  mode = saved.mode;
  select(saved.key);
} else reset();
window.addEventListener('pageshow', e => {
  if (!history.state?.atlas?.resume) return;
  history.replaceState({...history.state, atlas:{mode, key:selected}}, '');
  if (e.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    nodes[selected].panel.querySelector('a').focus({preventScroll:true});
  }
});
new ResizeObserver(() => { fit(); draw(); }).observe(viewport);
// Reframe an active reading session on rotation without pulling readers back from below the map.
let mapInView = false;
new IntersectionObserver(([entry]) => {
  mapInView = entry.intersectionRatio >= .5;
}, {threshold:.5}).observe(stage);
landscape.addEventListener('change', () => {
  if (mapInView && selected !== 'home') revealSelection();
});
