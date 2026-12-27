/* 坐向圖。網頁裡是 <div class="ori" data-w="6" data-d="2"><div class="ori-ot">文字</div></div>（由 tools/build_pages.py 產生）
   0=北，順時針每 45 度一格；data-d 可省略。這裡只負責畫圖和早上／中午／下午的切換。
   只有 data-d（沒有落地窗）時改畫大門：門打開，屋裡的燈光照向門朝的方向 */
(() => {
const N = ['北','東北','東','東南','南','西南','西','西北'];
const BEST = [1,0,0,0,1,2,2,2], AZ = [108,180,252], TM = ['早上','中午','下午'];
const R = Math.PI / 180, C = 260, f = v => v.toFixed(1);
const P = (a, r) => [C + r * Math.sin(a * R), C - r * Math.cos(a * R)];
let uid = 0;
// 刻度盤
let tick = '';
for (let a = 0; a < 360; a += 5) {
  const big = a % 45 === 0;
  const p = P(a, a % 90 === 0 ? 200 : big ? 192 : 200), q = P(a, 206);
  tick += `<path d="M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}" stroke-width="${big ? 1.6 : .8}" opacity="${big ? .95 : a > 90 && a < 270 ? .6 : .3}"/>`;
}
const lab = [0,2,4,6].map(i => { const p = P(i * 45, 184); return `<text x="${f(p[0])}" y="${f(p[1] + 8)}">${N[i]}</text>`; }).join('');
const metal = id => `<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4f28"/><stop offset=".3" stop-color="#e8bf82"/><stop offset=".52" stop-color="#9a6635"/><stop offset=".78" stop-color="#dcae70"/><stop offset="1" stop-color="#6b4422"/></linearGradient>
<linearGradient id="${id}w" gradientUnits="userSpaceOnUse" x1="-90" y1="-90" x2="90" y2="90"><stop offset="0" stop-color="#8a5a2e"/><stop offset=".35" stop-color="#dfb479"/><stop offset=".6" stop-color="#96622f"/><stop offset="1" stop-color="#c8955a"/></linearGradient>`;
const ring = id => `<circle cx="${C}" cy="${C}" r="206" fill="none" stroke="url(#${id}b)" stroke-width="1.2" opacity=".75"/>
<circle cx="${C}" cy="${C}" r="214" fill="none" stroke="url(#${id}b)" stroke-width="2.6"/>
<g stroke="#d9ab6c" fill="none">${tick}</g>`;
// 只有大門
function doorOnly(el) {
  const d = +el.dataset.d, id = 'o' + (++uid), wa = d * 45, H = 80, W = 21, far = H + 116;
  const wall = [0,1,2,3].map(s => `<path d="M${-H - 4.5} ${-H}H${s ? H + 4.5 : `${-W}M${W} ${-H}H${H + 4.5}`}" transform="rotate(${s * 90})"/>`).join('');
  const p = P(wa - 7, 206), q = P(wa + 7, 206), fan = `M${-W} ${-H}L${-W - 40} ${-far}H${W + 40}L${W} ${-H}z`, T = `translate(${C} ${C}) rotate(${wa})`;
  el.querySelector('.ori-ot').insertAdjacentHTML('beforebegin', `<svg viewBox="36 36 448 448" role="img" aria-label="大門朝${N[d]}，坐${N[(d + 4) % 8]}朝${N[d]}。"><defs>
${metal(id)}
<linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="0" y1="${-H}" x2="0" y2="${-far}"><stop offset="0" stop-color="#ffe9c0" stop-opacity=".85"/><stop offset=".4" stop-color="#f3c988" stop-opacity=".4"/><stop offset="1" stop-color="#e2a558" stop-opacity="0"/></linearGradient>
<radialGradient id="${id}n" gradientUnits="userSpaceOnUse" cx="0" cy="-14" r="104"><stop offset="0" stop-color="#ffe2ab" stop-opacity=".62"/><stop offset=".45" stop-color="#d99a50" stop-opacity=".3"/><stop offset="1" stop-color="#8a5a2e" stop-opacity=".05"/></radialGradient>
<radialGradient id="${id}h"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter id="${id}q" filterUnits="userSpaceOnUse" x="-220" y="-220" width="440" height="440"><feGaussianBlur stdDeviation="3.2"/></filter>
<mask id="${id}m" maskUnits="userSpaceOnUse" x="-120" y="-120" width="760" height="760"><circle cx="${f(P(wa, 140)[0])}" cy="${f(P(wa, 140)[1])}" r="150" fill="url(#${id}h)"/></mask></defs>
<g class="ori-lg"><image href="wall-lit.jpg" x="-120" y="-120" width="760" height="760" mask="url(#${id}m)" class="ori-hl"/></g>
${ring(id)}
<path class="ori-lg" d="M${f(p[0])} ${f(p[1])}A206 206 0 0 1 ${f(q[0])} ${f(q[1])}" fill="none" stroke="#ffe2ab" stroke-width="5"/>
<g transform="${T}"><rect x="${-H}" y="${-H}" width="${2 * H}" height="${2 * H}" fill="#070a08" opacity=".62"/><rect x="${-H}" y="${-H}" width="${2 * H}" height="${2 * H}" fill="url(#${id}n)"/><path class="ori-lg" d="${fan}" fill="url(#${id}f)" filter="url(#${id}q)"/></g>
<g class="ori-nm">${lab}</g>
<g transform="${T}" fill="none"><g stroke="url(#${id}w)" stroke-width="9">${wall}</g><g stroke="#f6ead0"><path class="ori-dl" stroke-width="3"/><path class="ori-da" stroke-width="1" opacity=".75"/><path d="M${-W} ${-H - 4.5}v9M${W} ${-H - 4.5}v9" stroke-width="1.4"/></g></g></svg>`);
  const lg = el.querySelectorAll('.ori-lg'), dl = el.querySelector('.ori-dl'), da = el.querySelector('.ori-da');
  const at = o => {
    const x = -W + 2 * W * Math.cos(o * 90 * R), y = -H + 2 * W * Math.sin(o * 90 * R);
    dl.setAttribute('d', `M${-W} ${-H}L${f(x)} ${f(y)}`); da.setAttribute('d', `M${f(x)} ${f(y)}A${2 * W} ${2 * W} 0 0 0 ${W} ${-H}`);
    lg.forEach(g => g.style.opacity = o);
  };
  if (el.dataset.still != null || matchMedia('(prefers-reduced-motion:reduce)').matches) { at(1); return; }
  at(0);
  const io = new IntersectionObserver(x => { if (!x.some(y => y.isIntersecting)) return; io.disconnect();
    const t0 = performance.now() + 350;
    (function step(n) { const k = Math.min(1, Math.max(0, (n - t0) / 1300)); at(k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2); if (k < 1) requestAnimationFrame(step); })(0);
  }, { threshold: .5 });
  io.observe(el.querySelector('svg'));
}
function ori(el) {
  const w = +el.dataset.w, d = el.dataset.d == null || el.dataset.d === '' ? -1 : +el.dataset.d, id = 'o' + (++uid), wa = w * 45, H = 80;
  // 平面圖：以落地窗那一面朝上畫，再整個轉過去
  const same = d === w, dif = d < 0 ? -1 : (d - w + 8) % 8;
  const wx = same ? -26 : 0, ww = same ? 44 : 56;
  const ds = [0,1,1,1,2,3,3,3][dif], dx = [58,-40,0,40,0,-40,0,40][dif], dw = 17;
  let wall = '';
  for (let s = 0; s < 4; s++) {
    const gaps = []; if (s === 0) gaps.push([wx - ww, wx + ww]); if (d >= 0 && s === ds) gaps.push([dx - dw, dx + dw]);
    gaps.sort((a, b) => a[0] - b[0]); let x = -H - 4.5, seg = '';
    for (const g of gaps) { seg += `M${x} ${-H}H${g[0]}`; x = g[1]; }
    seg += `M${x} ${-H}H${H + 4.5}`;
    wall += `<path d="${seg}" transform="rotate(${s * 90})"/>`;
  }
  const mul = [-ww, -ww / 2, 0, ww / 2, ww].map(x => `<path d="M${wx + x} ${-H - 4.5}V${-H + 4.5}" stroke-width="${Math.abs(x) === ww ? 2 : 1.4}"/>`).join('');
  const win = `<g stroke="#f3d9a8" fill="none"><path d="M${wx - ww} ${-H - 4.5}H${wx + ww}M${wx - ww} ${-H + 4.5}H${wx + ww}" stroke-width="1.2"/><path d="M${wx - ww} ${-H}H${wx + ww}" stroke-width=".8" opacity=".7"/>${mul}</g>`;
  const door = d < 0 ? '' : `<g transform="rotate(${ds * 90})" fill="none" stroke="#e9e2d0"><path d="M${dx - dw} ${-H}V${-H + 2 * dw}" stroke-width="2.4"/><path d="M${dx - dw} ${-H + 2 * dw}A${2 * dw} ${2 * dw} 0 0 0 ${dx + dw} ${-H}" stroke-width=".9" opacity=".75"/><path d="M${dx - dw} ${-H - 4.5}v9M${dx + dw} ${-H - 4.5}v9" stroke-width="1.4"/></g>`;
  el.querySelector('.ori-ot').insertAdjacentHTML('beforebegin', `<svg viewBox="36 36 448 448" role="img"><defs>
${metal(id)}
<linearGradient id="${id}a" gradientUnits="userSpaceOnUse" x1="466" y1="0" x2="54" y2="0"><stop offset="0" stop-color="#e2b77b" stop-opacity=".15"/><stop offset=".5" stop-color="#f3d9a8"/><stop offset="1" stop-color="#e2b77b" stop-opacity=".15"/></linearGradient>
<radialGradient id="${id}s"><stop offset="0" stop-color="#fff6df"/><stop offset=".16" stop-color="#ffe2ab"/><stop offset=".3" stop-color="#f0b667" stop-opacity=".55"/><stop offset="1" stop-color="#e09a48" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}h"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".28" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}f" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".72"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="${id}y"><stop offset="0" stop-color="#f6e6c4" stop-opacity=".9"/><stop offset=".4" stop-color="#d9b98a" stop-opacity=".42"/><stop offset="1" stop-color="#b98a55" stop-opacity="0"/></radialGradient>
<filter id="${id}q" filterUnits="userSpaceOnUse" x="60" y="60" width="400" height="400"><feGaussianBlur stdDeviation="1.1"/></filter>
<filter id="${id}g" filterUnits="userSpaceOnUse" x="60" y="60" width="400" height="400"><feGaussianBlur stdDeviation="13"/></filter>
<mask id="${id}m" maskUnits="userSpaceOnUse" x="-120" y="-120" width="760" height="760"><circle class="ori-hm" r="170" fill="url(#${id}h)"/></mask>
<mask id="${id}l" maskUnits="userSpaceOnUse" x="0" y="0" width="520" height="520"><g class="ori-lm" fill="url(#${id}f)"></g></mask>
<linearGradient id="${id}c" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe9c0" stop-opacity=".78"/><stop offset=".45" stop-color="#f3c988" stop-opacity=".4"/><stop offset="1" stop-color="#e2a558" stop-opacity="0"/></linearGradient>
<clipPath id="${id}r"><rect x="${C - H + 4.5}" y="${C - H + 4.5}" width="${2 * H - 9}" height="${2 * H - 9}" transform="rotate(${wa} ${C} ${C})"/></clipPath></defs>
<image href="wall-lit.jpg" x="-120" y="-120" width="760" height="760" mask="url(#${id}m)" class="ori-hl"/>
${ring(id)}
<path d="M${C + 146} ${C}A146 146 0 0 1 ${C - 146} ${C}" fill="none" stroke="url(#${id}a)" stroke-width="1.2" stroke-dasharray="1 7" stroke-linecap="round"/>
<g class="ori-nm">${lab}</g>
<g transform="translate(${C} ${C}) rotate(${wa})"><rect x="${-H}" y="${-H}" width="${2 * H}" height="${2 * H}" fill="#070a08" opacity=".62"/></g>
<g clip-path="url(#${id}r)"><g transform="translate(${C} ${C}) rotate(${wa})"><ellipse cx="${wx}" cy="${-H}" rx="${ww * 1.5}" ry="${w === 0 ? 112 : 84}" fill="url(#${id}y)" opacity="${w === 0 ? .62 : .26}"/></g><g class="ori-lg"><g class="ori-lb" fill="#e09a48" opacity=".34" filter="url(#${id}g)"></g><g filter="url(#${id}q)"><image href="wall-lit.jpg" x="60" y="60" width="400" height="400" opacity=".62" mask="url(#${id}l)"/><g class="ori-lc" fill="url(#${id}c)"></g></g></g></g>
<g transform="translate(${C} ${C}) rotate(${wa})"><g fill="none" stroke="url(#${id}w)" stroke-width="9">${wall}</g>${win}${door}</g>
<circle class="ori-sg" r="46" fill="url(#${id}s)"/></svg>`);
  el.querySelector('.ori-od').insertAdjacentHTML('afterend', `<div class="ori-om" role="group" aria-label="看不同時間的光線">${TM.map((x, i) => `<button type="button" data-t="${i}">${x}</button>`).join('')}</div>`);
  const $ = s => el.querySelector(s), svg = $('svg'), G = [$('#' + id + 'f'), $('#' + id + 'c')];
  const loc = (x, y) => { const r = wa * R; return [C + x * Math.cos(r) - y * Math.sin(r), C + x * Math.sin(r) + y * Math.cos(r)]; };
  function at(az) {
    const hi = Math.max(0, Math.sin((az - 90) * R)), k = Math.cos((wa - az) * R), s = P(az, 146), L = 215 - 95 * hi;
    const ux = -Math.sin(az * R), uy = Math.cos(az * R), o = Math.max(0, Math.min(1, (k - .04) / .45));
    $('.ori-sg').setAttribute('cx', f(s[0])); $('.ori-sg').setAttribute('cy', f(s[1])); $('.ori-hm').setAttribute('cx', f(s[0])); $('.ori-hm').setAttribute('cy', f(s[1]));
    let pane = '';
    for (let i = 0; i < 4; i++) {
      const a = loc(wx - ww + i * ww / 2 + 2.6, -H), b = loc(wx - ww + (i + 1) * ww / 2 - 2.6, -H);
      pane += `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}L${f(b[0] + ux * L)} ${f(b[1] + uy * L)}L${f(a[0] + ux * L)} ${f(a[1] + uy * L)}z"/>`;
    }
    $('.ori-lm').innerHTML = pane; $('.ori-lb').innerHTML = pane; $('.ori-lc').innerHTML = pane; $('.ori-lg').style.opacity = o;
    const m = loc(wx, -H); [['x1', m[0]], ['y1', m[1]], ['x2', m[0] + ux * L], ['y2', m[1] + uy * L]].forEach(([n, v]) => G.forEach(g => g.setAttribute(n, f(v))));
  }
  let cur = AZ[0], raf;
  function go(t, quick) {
    el.querySelectorAll('.ori-om button').forEach((b, i) => b.setAttribute('aria-pressed', i === t));
    const lit = Math.cos((wa - AZ[t]) * R) > .1;
    svg.setAttribute('aria-label', `落地窗朝${N[w]}${d < 0 ? '' : `，大門朝${N[d]}`}。${TM[t]}${lit ? '陽光照進屋裡' : '沒有直射陽光'}。`);
    cancelAnimationFrame(raf); const a = cur, b = AZ[t];
    if (quick || matchMedia('(prefers-reduced-motion:reduce)').matches || a === b) { cur = b; at(b); return; }
    const t0 = performance.now(), D = 700 + Math.abs(b - a) * 7;
    (function step(n) { const p = Math.min(1, Math.max(0, (n - t0) / D)), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; cur = a + (b - a) * e; at(cur); if (p < 1) raf = requestAnimationFrame(step); })(t0);
  }
  el.querySelectorAll('.ori-om button').forEach(b => b.onclick = () => go(+b.dataset.t));
  if (el.dataset.still != null) { go(el.dataset.still === '' ? BEST[w] : +el.dataset.still, true); return; }
  go(BEST[w] === 0 ? 2 : 0, true);
  const io = new IntersectionObserver(x => { if (x.some(y => y.isIntersecting)) { io.disconnect(); setTimeout(() => go(BEST[w]), 350); } }, { threshold: .5 });
  io.observe(svg);
}
// 首頁切換物件時會再呼叫一次，已經畫過的跳過
window.drawOri = () => document.querySelectorAll('.ori').forEach(e => e.querySelector('svg') || (e.dataset.w == null ? doorOnly(e) : ori(e)));
window.drawOri();
})();
