// 太平鳥瞰圖：商圈板塊 → 商圈環繞。位置資料在 pano/taiping/tour.json，間數由 tools/build_pages.py 寫在 data-tw。
(function(){
  'use strict';
  var $ = function(q, r){ return (r || document).querySelector(q); }, $$ = function(q, r){ return [].slice.call((r || document).querySelectorAll(q)); };
  var NS = 'http://www.w3.org/2000/svg', el = function(t, c, p){ var e = document.createElement(t); if (c) e.className = c; if (p) p.appendChild(e); return e; }, sv = function(t, a, p){ var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  var W = $('#tw'); if (!W) return;
  var B = JSON.parse(W.dataset.tw), ST = $('.tw-st', W), LB = $$('.tw-lb', W), card = $('.tw-card', W), T = null, got = null, on = -1, svg = null, spr = [], pin = false;
  var phone = matchMedia('(max-width:760px)'), touch = false, S = function(){ return phone.matches ? 'm' : 'd'; }, DIR = B.dir, V = '?v=' + B.v;
  var data = function(){ return got || (got = fetch(DIR + 'tour.json' + V).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(j){ T = j; draw(); return j; }).catch(function(e){ got = null; throw e; })); };

  // ---- 鳥瞰圖
  function draw(){
    if (svg) svg.remove(); spr.forEach(function(s){ s && s.remove(); }); spr = []; on = -1; W.classList.remove('tw-on'); card.hidden = true;
    svg = sv('svg', { viewBox:'0 0 100 100', preserveAspectRatio:'none', 'aria-hidden':'true' }, ST); svg.setAttribute('class', 'tw-hit');
    T.plates.forEach(function(p, i){
      var d = p[S()].o.map(function(o){ var s = ''; for (var k = 0; k < o.length; k += 2) s += (k ? 'L' : 'M') + o[k] + ' ' + o[k + 1]; return s + 'Z'; }).join('');
      sv('path', { d:d, 'data-i':i }, svg);
    });
  }
  function sprite(i){
    if (spr[i] || !T) return spr[i];
    var b = T.plates[i][S()].s, m = el('img', 'tw-sp'); m.alt = ''; m.decoding = 'async'; m.src = DIR + S() + (i + 1) + '.webp' + V;
    m.style.cssText = 'left:' + b[0] + '%;top:' + b[1] + '%;width:' + b[2] + '%;height:' + b[3] + '%'; ST.insertBefore(m, svg); return spr[i] = m;
  }
  function rise(i){
    if (i === on) return; on = i;
    LB.forEach(function(b, k){ b.classList.toggle('tw-cur', k === i); });
    spr.forEach(function(s, k){ s && s.classList.toggle('tw-up', k === i); });
    W.classList.toggle('tw-on', i >= 0); if (i < 0) { card.hidden = true; return; }
    var s = sprite(i), q = B.p[i]; if (s) { var up = function(){ if (on === i) { s.getBoundingClientRect(); s.classList.add('tw-up'); } }; s.complete ? up() : s.addEventListener('load', up, { once:true }); }
    $('h3', card).textContent = q.n + '生活圈'; $('p', card).textContent = q.t; $('.tw-n', card).textContent = q.c ? q.c + ' 間在售' : '目前沒有在售物件'; card.hidden = false;
    if (phone.matches) { card.style.cssText = ''; var pb = T && T.plates[i].m.s; card.classList.toggle('tw-tp', !!pb && pb[1] + pb[3] / 2 > 50); } else {   // 說明卡放在板塊旁邊，不蓋住板塊
      var b = T ? T.plates[i].d.s : [40, 40, 10, 10], r = b[0] + b[2] / 2 < 50, w = ST.clientWidth, h = ST.clientHeight, x = r ? (b[0] + b[2]) / 100 * w + 22 : b[0] / 100 * w - card.offsetWidth - 22, y = (b[1] + b[3] / 2) / 100 * h - card.offsetHeight / 2;
      card.style.left = Math.max(12, Math.min(w - card.offsetWidth - 12, x)) + 'px'; card.style.top = Math.max(12, Math.min(h - card.offsetHeight - 12, y)) + 'px';
    }
  }
  var hit = function(e){ var t = e.target.closest && e.target.closest('[data-i]'); return t && ST.contains(t) ? +t.dataset.i : -1; };
  ST.addEventListener('pointerdown', function(e){ touch = e.pointerType !== 'mouse'; W.classList.toggle('tw-tch', touch); });
  ST.addEventListener('pointermove', function(e){ if (e.pointerType === 'mouse' && !e.target.closest('.tw-card')) { data().catch(function(){}); rise(hit(e)); } });
  ST.addEventListener('pointerleave', function(e){ if (e.pointerType === 'mouse') rise(-1); });
  ST.addEventListener('click', function(e){
    if (e.target.closest('.tw-go')) return enter(on);
    var i = hit(e); if (i < 0) { if (!e.target.closest('.tw-card')) rise(-1); return; }
    if (touch && on !== i) { data().catch(function(){}); return rise(i); }   // 手機：第一下浮起看介紹，第二下進去
    enter(i);
  });
  LB.forEach(function(b, i){ b.addEventListener('focus', function(){ if (b.matches(':focus-visible')) data().then(function(){ if (document.activeElement === b) rise(i); }, function(){}); }); });
  phone.addEventListener('change', function(){ if (T) draw(); });
  new IntersectionObserver(function(en, ob){ if (!en[0].isIntersecting) return; ob.disconnect(); data().then(function(){ if (!phone.matches) (window.requestIdleCallback || setTimeout)(function(){ T.plates.forEach(function(_, i){ sprite(i); }); }); }, function(){}); }, { rootMargin:'300px' }).observe(ST);

  // ---- 商圈環繞
  var D = null, P = null, lib = null, run = 0, cur = -1, back = false, raf = 0, spinOn = true, from = null, SPIN = -1.5, ov, lay, cv, g2, off, o2, info, nav, load, com = [], lms = [], hov = -1, sel = -1, last = '';
  function build(){
    D = el('dialog'); D.id = 'pano'; D.setAttribute('aria-label', '生活圈環繞');
    D.innerHTML = '<div class="tw-fly"></div><div id="pvv"></div><div class="tw-ov"></div><p class="pv-load" role="status"></p>'
      + '<div class="pv-ui"><div class="pv-ttl"><b></b><span></span><button type="button" class="tw-lsb" data-act="list">看物件清單</button></div><div class="tw-top"><button type="button" data-act="close">回到太平全圖</button></div><p class="pv-hint">按住拖曳，看看四周</p>'
      + '<div class="pv-info" hidden><button type="button" class="pv-ix" data-act="info" aria-label="關閉說明">×</button><h3></h3><p></p><div class="tw-ls"></div></div>'
      + '<nav class="pv-spots" aria-label="切換生活圈"></nav><div class="pv-ctl"><button type="button" data-act="in" aria-label="放大">＋</button><button type="button" data-act="out" aria-label="縮小">－</button><button type="button" data-act="spin" aria-pressed="true">環繞</button></div><p class="pv-cr"></p></div>';
    document.body.appendChild(D); load = $('.pv-load', D); info = $('.pv-info', D); nav = $('.pv-spots', D); ov = $('.tw-ov', D);
    $('.pv-cr', D).textContent = B.cr;
    B.p.forEach(function(q, i){ var b = el('button', '', nav); b.type = 'button'; b.textContent = q.n; if (q.c) el('small', '', b).textContent = q.c; b.onclick = function(){ if (i !== cur) go(i); }; });
    D.addEventListener('cancel', function(e){ e.preventDefault(); close(); });
    D.addEventListener('click', function(e){
      var b = e.target.closest('[data-act]'); if (!b) return; var a = b.dataset.act;
      if (a === 'close') close(); else if (a === 'info') pick(-1); else if (a === 'list') menu(); else if (P && a === 'spin') { used(); spin(!spinOn); } else if (P) { used(); P.setHfov(P.getHfov() + (a === 'in' ? -14 : 14), 500); }
    });
  }
  function getLib(){
    return lib || (lib = new Promise(function(ok, no){
      var c = el('link'); c.rel = 'stylesheet'; c.href = 'pano/pannellum.css'; document.head.insertBefore(c, $('link[href^="pano/pano.css"]'));
      var s = el('script'); s.src = 'pano/pannellum.js'; s.onload = ok; s.onerror = function(){ lib = null; s.remove(); no(); }; document.head.appendChild(s);
    }));
  }
  var used = function(){ D.classList.add('pv-used'); }, wide = function(){ return innerWidth > innerHeight; }, FOV = function(){ return wide() ? 92 : 60; };
  function spin(v){ spinOn = v; $('[data-act=spin]', D).setAttribute('aria-pressed', v); if (P) v ? P.startAutoRotate(SPIN) : P.stopAutoRotate(); }
  function enter(i){
    if (i < 0) return; if (!D) build(); from = LB[i];
    var id = run + 1, r = ST.getBoundingClientRect(), f = $('.tw-fly', D), im = $('img', ST);
    f.replaceChildren(); var g = el('div', '', f), a = el('img', '', g); a.src = im.currentSrc || im.src; a.alt = ''; g.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    D.className = 'tw-in'; document.documentElement.classList.add('pv-lock'); D.showModal(); $('[data-act=close]', D).focus({ preventScroll:true });
    history.pushState({ pano:1 }, ''); back = true;
    data().then(function(){   // 鏡頭從鳥瞰圖推進商圈
      if (!D.open || run >= id) return; var c = T.plates[i][S()].c, x = r.left + r.width * c[0] / 100, y = r.top + r.height * c[1] / 100;
      g.style.transformOrigin = c[0] + '% ' + c[1] + '%'; g.animate([{ transform:'none' }, { transform:'translate(' + (innerWidth / 2 - x) + 'px,' + (innerHeight * .56 - y) + 'px) scale(' + (phone.matches ? 6 : 7) + ')' }], { duration:1900, easing:'cubic-bezier(.6,0,.25,1)', fill:'forwards' });
      go(i, 1250);
    }, fail);
  }
  function fail(){ load.textContent = '沒有打開。請檢查網路，回到全圖再試一次。'; D.classList.add('tw-err'); }
  function clean(){ cancelAnimationFrame(raf); if (P) { var v = P; P = null; if (v.isLoaded()) v.destroy(); else v.on('load', function(){ v.destroy(); }); } var n = el('div'); n.id = 'pvv'; $('#pvv').replaceWith(n); ov.replaceChildren(); com = []; lms = []; hov = sel = -1; }
  function go(i, wait){
    var id = ++run, q = B.p[i], p = T.plates[i], t0 = performance.now(); cur = i;
    D.classList.remove('pv-on', 'tw-err'); pick(-1); load.textContent = ''; $$('button', nav).forEach(function(b, k){ b.classList.toggle('pv-cur', k === i); });
    var b = nav.children[i]; nav.scrollTo({ left:b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior:'smooth' });
    $('.pv-ttl b', D).textContent = q.n + '生活圈'; $('.pv-ttl span', D).textContent = ''; $('.tw-lsb', D).hidden = !q.c;
    var slow = setTimeout(function(){ if (id === run) load.textContent = '正在打開'; }, 2300);
    wall(i, id);
    getLib().then(function(){
      setTimeout(function(){
        if (id !== run || !D.open) return clearTimeout(slow); clean();
        P = pannellum.viewer('pvv', { type:'equirectangular', panorama:DIR + 'c' + (i + 1) + '-' + (Math.max(innerWidth, innerHeight) > 1000 ? 6144 : 4096) + '.webp' + V, autoLoad:true, ignoreGPanoXMP:true, showControls:false, keyboardZoom:true, yaw:q.y, pitch:-34, hfov:FOV() + 14, minHfov:30, maxHfov:112, minPitch:-90, maxPitch:55, friction:.12 });
        P.on('error', function(){ clearTimeout(slow); if (id === run) fail(); });
        var ready = false; P.on('load', function(){
          if (ready || id !== run) return; ready = true; clearTimeout(slow); load.textContent = ''; scene(p); D.classList.add('pv-on'); last = ''; tick();
          P.lookAt(-17, q.y, FOV(), 2600, function(){ if (id === run && P && spinOn && !D.classList.contains('pv-used')) P.startAutoRotate(SPIN); });
        });
        ['mousedown', 'touchstart', 'wheel'].forEach(function(e){ $('#pvv').addEventListener(e, function(){ used(); if (spinOn) spin(false); }, { passive:true, capture:true }); });
        ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function(t){ [$('#pvv')].forEach(function(o){ o.addEventListener(t, function(e){ relay(e, t); }, { passive:true, capture:true }); }); });
      }, Math.max(0, (wait || 0) - (performance.now() - t0)));
    }).catch(fail);
  }
  function relay(e, t){ if (!e.isTrusted) return; e.stopPropagation(); var f = $('.pnlm-dragfix', D); if (!f) return; var n = new Event(t === 'touchcancel' ? 'touchend' : t, { cancelable:true }); n.targetTouches = e.touches; f.dispatchEvent(n); }

  // 範圍外變暗＋呼吸光牆：w{n}.webp 上半是光牆、下半是要變暗的程度，和全景同一個鏡頭算出來，所以會被大樓正確擋住
  var VL = null, veil = { on:0 };
  function glx(){
    if (VL !== null) return VL; var c = document.createElement('canvas'), g = c.getContext('webgl2', { premultipliedAlpha:true, antialias:false, alpha:true }); if (!g) return VL = false; c.className = 'tw-gl';
    var sh = function(t, s){ var o = g.createShader(t); g.shaderSource(o, '#version 300 es\nprecision highp float;' + s); g.compileShader(o); return o; }, p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'out vec2 q;void main(){vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;q=a;gl_Position=vec4(a,0,1);}'));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, 'in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 f,y,p;uniform float r,k,b;void main(){vec2 u=q*f;float X=u.x,Y=p.x-u.y*p.y,z=p.y+u.y*p.x;vec2 g=vec2(X*y.x+Y*y.y,-X*y.y+Y*y.x);'
      + 'float s=atan(g.x,g.y)/6.2831853+.5,v=clamp((degrees(atan(z,length(g)))+90.)/110.,.001,.998);float w=texture(t,vec2(s,.5-v*.5)).r,d=texture(t,vec2(s,1.-v*.5)).r;'
      + 'float e=1.-r*1.25;w*=smoothstep(e,e+.25,w);float a=pow(w,mix(2.0,1.25,b))*mix(.60,1.,b);a=min(a,.96);vec3 c=mix(vec3(1.,.66,.32),vec3(1.,.93,.79),pow(w,4.));'
      + 'float m=d*.74*k;float n=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c*a+vec3(.030,.043,.040)*m*(1.-a)+n*a,1.-(1.-m)*(1.-a));}'));
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return VL = false; g.useProgram(p); g.bindVertexArray(g.createVertexArray()); var U = {}; ['f', 'y', 'p', 'r', 'k', 'b'].forEach(function(n){ U[n] = g.getUniformLocation(p, n); });
    var tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function(a){ g.texParameteri(g.TEXTURE_2D, a[0], a[1]); });
    c.addEventListener('webglcontextlost', function(){ VL = null; veil.on = 0; });
    return VL = { c:c, g:g, U:U };
  }
  function wall(i, id){   // 圖先抓好，畫面打開後才開始變暗、升起
    veil.on = 0; var m = new Image(); m.src = DIR + 'w' + (i + 1) + '.webp' + V; m.decode().then(function(){ if (id !== run || !D.open) return; var x = glx(); if (!x) return; x.g.texImage2D(x.g.TEXTURE_2D, 0, x.g.R8, x.g.RED, x.g.UNSIGNED_BYTE, m); veil.on = 1; veil.t = 0; }, function(){});
  }
  function curtain(w, h, yw, pt, hf, now){
    var x = VL; if (!veil.on || !x || !D.classList.contains('pv-on')) return; if (!veil.t) veil.t = now; if (x.c.parentNode !== ov) ov.insertBefore(x.c, ov.firstChild);
    var g = x.g, U = x.U, dp = Math.min(devicePixelRatio || 1, 1.5), cw = Math.round(w * dp), ch = Math.round(h * dp), s = (now - veil.t) / 1000, ez = function(a, d){ var t = Math.max(0, Math.min(1, (s - a) / d)); return t * t * (3 - 2 * t); }, th = Math.tan(hf * Math.PI / 360);
    if (x.c.width !== cw || x.c.height !== ch) { x.c.width = cw; x.c.height = ch; g.viewport(0, 0, cw, ch); }
    g.uniform2f(U.f, th, th * h / w); g.uniform2f(U.y, Math.cos(yw), Math.sin(yw)); g.uniform2f(U.p, Math.cos(pt), Math.sin(pt)); g.uniform1f(U.k, ez(.7, 1.9)); g.uniform1f(U.r, ez(1.3, 2.1)); g.uniform1f(U.b, .5 - .5 * Math.cos(Math.max(0, s - 2.4) * 2 * Math.PI / 5.6 + Math.PI)); g.drawArrays(g.TRIANGLES, 0, 3);
  }

  function press(g, i){
    var x = 0, y = 0;
    g.addEventListener('pointerenter', function(e){ if (e.pointerType === 'mouse' && !e.buttons) { hov = i; tip(); } }); g.addEventListener('pointerleave', function(){ if (hov === i) { hov = -1; tip(); } });
    g.addEventListener('pointerdown', function(e){ x = e.clientX; y = e.clientY; }); g.addEventListener('mousedown', function(e){ used(); if (spinOn) spin(false); $('.pnlm-dragfix', D).dispatchEvent(new MouseEvent('mousedown', e)); });
    g.addEventListener('wheel', function(e){ used(); P.setHfov(P.getHfov() + (e.deltaY > 0 ? 5 : -5), 0); }, { passive:true });
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function(t){ g.addEventListener(t, function(e){ if (t === 'touchstart') { used(); if (spinOn) spin(false); } relay(e, t); }, { passive:true }); });
    g.addEventListener('click', function(e){ if (Math.hypot(e.clientX - x, e.clientY - y) < 9) pick(i); });
  }
  // 有在售物件的社區：用真實樓棟形狀投影，輪廓發微光
  function scene(p){
    var c = p.cam; cv = el('canvas', '', ov); g2 = cv.getContext('2d'); off = document.createElement('canvas'); o2 = off.getContext('2d'); lay = sv('svg', { 'aria-hidden':'true' }, ov);
    for (var n in B.c) if (T.com[n] && T.com[n].p === cur) (function(n){
      var g = sv('g', { 'data-c':n }, lay), o = { n:n, g:g, k:0, L:B.c[n], b:T.com[n].b.map(function(b){ var x = 0, y = 0, m = b.r.length / 2, i; for (i = 0; i < m; i++) { x += b.r[2 * i]; y += b.r[2 * i + 1]; } return { x:x / m, y:y / m, z:b.z, h:b.h, r:b.r }; }) };
      o.w = sv('path', { 'class':'tw-w' }, g); o.d = Math.hypot(o.b[0].x - c[0], o.b[0].y - c[1]); o.a = 1;
      press(g, com.push(o) - 1);
    })(n);
    var R = B.p[cur].r; for (var r in R) if (p.rd[r]) (function(r){   // 透天和土地：整段路發光，不指出是哪一棟
      var v = p.rd[r], g = sv('g', { 'data-r':r }), o = { n:r, g:g, k:0, L:R[r], b:[], rd:v, u1:R[r].every(function(l){ return l.g; }) ? ' 筆' : ' 間', d:Math.hypot(v[0] - c[0], v[1] - c[1]) };
      lay.insertBefore(g, lay.firstChild); o.w = sv('path', { 'class':'tw-w tw-wr' }, g); o.ln = (v[4] || []).map(function(a){ var q = [], i, j, m; for (i = 1; i < a.length; i += 3) { if (i > 3) for (m = Math.ceil(Math.hypot(a[i] - a[i - 3], a[i + 1] - a[i - 2]) / 24), j = 1; j < m; j++) q.push([0, 1, 2].map(function(k){ return a[i - 3 + k] + (a[i + k] - a[i - 3 + k]) * j / m; })); q.push([a[i], a[i + 1], a[i + 2]]); }
        return { v:a[0], q:q.map(function(e, i){ var s = q[Math.max(0, i - 1)], t = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [e[0], e[1], e[2], -(t[1] - s[1]) / l, (t[0] - s[0]) / l]; }) }; });
      press(g, com.push(o) - 1);
    })(r);
    var h = el('div', 'tw-tip', ov); h.innerHTML = '<b></b><small></small>'; ov.tip = h;
    com.forEach(function(o, i){ var e = el('div', 'tw-lm tw-nm' + (o.rd ? ' tw-sr' : ''), ov), t = el('span', '', e); t.textContent = o.n; if (o.rd) { el('small', '', t).textContent = o.L.length + o.u1; press(t, i); } o.e = e; o.sv = false; }); com.forEach(function(o){ o.sw = o.e.firstChild.offsetWidth; });
    p.lm.forEach(function(m){ if (m[4] === 4 && com.some(function(o){ return o.n === m[0]; })) return; var e = el('div', 'tw-lm' + (m[4] === 4 ? ' tw-rd' : '') + (m[5] ? '' : ' tw-fa'), ov), s = el('span', '', e); s.textContent = m[0]; lms.push({ e:e, x:m[1] - c[0], y:m[2] - c[1], z:m[3] - c[2], w:0, v:null }); });
    lms.forEach(function(m){ m.w = m.e.firstChild.offsetWidth; });
  }
  function tip(){
    var i = hov >= 0 ? hov : sel, h = ov.tip; if (!h || !com.length) return; ov.classList.toggle('tw-hv', hov >= 0); if (i < 0) { h.classList.remove('tw-s'); return; }
    $('b', h).textContent = com[i].n; $('small', h).textContent = com[i].L.length + (com[i].u1 || ' 間') + '在售'; h.classList.add('tw-s'); last = '';
  }
  function pick(i){
    sel = i; if (i < 0) { info.hidden = true; if (ov.tip) tip(); return; }
    var n = com[i].n, L = com[i].L, u = $('.tw-ls', info); $('h3', info).textContent = n; $('p', info).textContent = L.length + (com[i].u1 || ' 間') + '在售'; u.replaceChildren();
    L.forEach(function(l){ row(l, u); }); if (com[i].rd) el('p', 'tw-lh', u).textContent = '發光的是路段，不是確切位置'; info.hidden = false; hov = -1; tip(); used(); spin(false);
  }
  function row(l, u){ var a = el('a', '', u); a.href = l.u; el('b', '', a).textContent = l.p; el('span', '', a).textContent = l.t; }
  function menu(){   // 這個商圈的全部物件：有標位置的社區點了會轉過去，透天和土地直接連到物件頁
    if (!info.hidden && sel < 0) return pick(-1); sel = -1; tip(); var q = B.p[cur], u = $('.tw-ls', info); $('h3', info).textContent = q.n + '生活圈'; $('p', info).textContent = q.c + ' 間在售'; u.replaceChildren();
    com.forEach(function(o, i){ var b = el('button', 'tw-cb', u); b.type = 'button'; el('b', '', b).textContent = o.n; el('span', '', b).textContent = o.L.length + (o.u1 || ' 間'); b.onclick = function(){ face(i); pick(i); }; b.onmouseenter = b.onfocus = function(){ hov = i; tip(); }; b.onmouseleave = b.onblur = function(){ if (hov === i) { hov = -1; tip(); } }; });
    if (q.l.length) { if (com.length) el('p', 'tw-lh', u).textContent = '以下沒有標在圖上'; q.l.forEach(function(l){ row(l, u); }); }
    info.hidden = false; used(); spin(false);
  }
  function face(i){ var c = T.plates[cur].cam, b = com[i].b[0] || { x:com[i].rd[0], y:com[i].rd[1], z:com[i].rd[2], h:0 }, x = b.x - c[0], y = b.y - c[1]; P.lookAt(Math.max(-42, Math.atan2(b.z + b.h / 2 - c[2], Math.hypot(x, y)) * 180 / Math.PI + (wide() ? 0 : -9)), Math.atan2(x, y) * 180 / Math.PI + (wide() ? -8 : 0), Math.min(P.getHfov(), FOV() - 16), 1100); }
  function tick(now){
    raf = requestAnimationFrame(tick); if (!P || !lay) return;
    var w = ov.clientWidth, h = ov.clientHeight, yw = P.getYaw() * Math.PI / 180, pt = P.getPitch() * Math.PI / 180, hf = P.getHfov(), mv = false; curtain(w, h, yw, pt, hf, now || performance.now());
    com.forEach(function(o, i){ var t = i === hov || i === sel ? 1 : 0; if (Math.abs(t - o.k) > .004) { o.k += (t - o.k) * .16; mv = true; } else o.k = t; });
    var key = [w, h, yw.toFixed(5), pt.toFixed(5), hf.toFixed(3)].join(); if (key === last && !mv) return; last = key;
    var f = w / 2 / Math.tan(hf * Math.PI / 360), cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt), C = T.plates[cur].cam;
    var pj = function(x, y, z){ var X = x * cy - y * sy, Y = x * sy + y * cy, F = Y * cp + z * sp, U = -Y * sp + z * cp; return F < 4 ? null : [w / 2 + f * X / F, h / 2 - f * U / F]; }, s = function(a){ return a[0].toFixed(1) + ' ' + a[1].toFixed(1); };
    var dp = Math.min(devicePixelRatio || 1, 2), cw = Math.round(w * dp), ch = Math.round(h * dp); [cv, off].forEach(function(c){ if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } });
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, cw, ch); o2.lineJoin = 'round';
    var glow = function(f, r, a, k, z){
      o2.setTransform(1, 0, 0, 1, 0, 0); o2.globalCompositeOperation = 'source-over'; o2.clearRect(0, 0, cw, ch); o2.setTransform(dp, 0, 0, dp, 0, 0);
      [[22, '255,190,104', .07], [14, '255,200,120', .12], [7, '255,217,155', .28], [3.4, '255,244,220', 1]].forEach(function(q){ o2.lineWidth = q[0] * z * (1 + k * .25); o2.strokeStyle = 'rgba(' + q[1] + ',' + q[2] * (q[2] === 1 ? 1 : 1 + k * .9) + ')'; o2.stroke(f); });
      o2.globalCompositeOperation = 'destination-out'; o2.fillStyle = '#000'; o2.fill(f); o2.globalCompositeOperation = 'source-over';
      o2.fillStyle = 'rgba(255,207,134,' + (.13 + k * .27) + ')'; o2.fill(f); o2.lineWidth = 1; o2.strokeStyle = 'rgba(255,236,200,' + (.34 + k * .3) + ')'; o2.stroke(r);
      g2.globalAlpha = a * (.86 + k * .14); g2.drawImage(off, 0, 0);
    };
    var road = function(o){   // 路面依透視畫成一條光帶；被大樓擋住的部分只留淡淡的光
      var hw = o.rd[3] / 2 * (1 + o.k * .25) + .6, P0 = ['', ''], mid = [null, 1e9], z = Math.max(.45, Math.min(1, 700 / o.d * Math.tan(.8) / Math.tan(hf * Math.PI / 360))); o.on = false;
      o.ln.forEach(function(l){
        var A = [], Z = [], end = function(){ if (A.length > 1) P0[l.v] += 'M' + A.map(s).join('L') + 'L' + Z.reverse().map(s).join('L') + 'Z'; A = []; Z = []; };
        l.q.forEach(function(p){ var x = p[0] - C[0], y = p[1] - C[1], a = pj(x + p[3] * hw, y + p[4] * hw, p[2] - C[2]), b = pj(x - p[3] * hw, y - p[4] * hw, p[2] - C[2]); if (!a || !b || Math.abs(a[0]) > 4e3 || Math.abs(a[1]) > 4e3 || Math.abs(b[0]) > 4e3 || Math.abs(b[1]) > 4e3) return end(); A.push(a); Z.push(b);
          if (a[0] > 0 && a[0] < w && a[1] > 0 && a[1] < h) { o.on = true; var m = Math.hypot(a[0] - w / 2, a[1] - h / 2) + (l.v ? 0 : 300); if (m < mid[1]) mid = [a, m]; } }); end();
      });
      if (o.v !== o.on) { o.v = o.on; o.g.style.display = o.on ? '' : 'none'; } o.m = mid[0]; if (!o.on) return;
      o.w.setAttribute('d', P0[0] + P0[1]); g2.setTransform(dp, 0, 0, dp, 0, 0); g2.globalAlpha = 1; g2.lineJoin = 'round';
      if (P0[0]) { var u = new Path2D(P0[0]); g2.lineWidth = 7 * z; g2.strokeStyle = 'rgba(255,200,120,' + (.07 + o.k * .1) + ')'; g2.stroke(u); g2.fillStyle = 'rgba(255,214,150,' + (.26 + o.k * .26) + ')'; g2.fill(u); }
      if (P0[1]) { var q = new Path2D(P0[1]); [[24, '255,190,104', .08], [14, '255,200,120', .14], [6, '255,217,155', .26]].forEach(function(t){ g2.lineWidth = t[0] * z * (1 + o.k * .25); g2.strokeStyle = 'rgba(' + t[1] + ',' + t[2] * (1 + o.k * .9) + ')'; g2.stroke(q); }); g2.fillStyle = 'rgba(255,240,208,' + (.72 + o.k * .28) + ')'; g2.fill(q); }
      g2.setTransform(1, 0, 0, 1, 0, 0);
    };
    com.slice().sort(function(a, b){ return (b.rd ? 1 : 0) - (a.rd ? 1 : 0); }).forEach(function(o){
      if (o.rd) { var e = pj(o.rd[0] - C[0], o.rd[1] - C[1], o.rd[2] - C[2]); o.t = e && e[0] > -60 && e[0] < w + 60 ? e : null; road(o); return; }
      var fill = '', roof = '', top = null, sc = 1 + o.k * .07, ok = false;
      o.b.forEach(function(b){
        var n = b.r.length / 2, A = [], Z = [], i, j; for (i = 0; i < n; i++) { var x = b.x + (b.r[2 * i] - b.x) * sc - C[0], y = b.y + (b.r[2 * i + 1] - b.y) * sc - C[1], a = pj(x, y, b.z - C[2]), t = pj(x, y, b.z + b.h * sc - C[2]); if (!a || !t) return; A.push(a); Z.push(t); }
        if (Math.max.apply(0, Z.map(function(p){ return p[0]; })) < -60 || Math.min.apply(0, Z.map(function(p){ return p[0]; })) > w + 60) return; ok = true;
        var face = function(q){ var r = 0; for (var i = 0; i < q.length; i++) { var a = q[i], b = q[(i + 1) % q.length]; r += a[0] * b[1] - b[0] * a[1]; } if (r < 0) q = q.slice().reverse(); fill += 'M' + q.map(s).join('L') + 'Z'; return r; };
        var up = face(Z) < 0, fr = []; for (i = 0; i < n; i++) { j = (i + 1) % n; fr.push(face([A[i], A[j], Z[j], Z[i]]) < 0); }
        for (i = 0; i < n; i++) { j = (i + 1) % n; if (up && fr[i]) roof += 'M' + s(Z[i]) + 'L' + s(Z[j]); }
        Z.forEach(function(p){ if (!top || p[1] < top[1]) top = [p[0], p[1]]; }); var m = pj(b.x - C[0], b.y - C[1], b.z + b.h * sc - C[2]); if (m) top[0] = m[0];
      });
      if (o.v !== ok) { o.v = ok; o.g.style.display = ok ? '' : 'none'; } if (!ok) { o.t = null; return; }
      o.t = top; o.w.setAttribute('d', fill); glow(new Path2D(fill), new Path2D(roof), o.a, o.k, Math.max(.5, Math.min(1, 800 / o.d * Math.tan(.8) / Math.tan(hf * Math.PI / 360))));
    });
    var i = hov >= 0 ? hov : sel, tp = i >= 0 && (com[i].t || com[i].m), R = []; if (i >= 0) ov.tip.style.visibility = tp ? '' : 'hidden'; if (tp) { var tw = ov.tip.offsetWidth / 2 + 8, tx = Math.max(tw, Math.min(w - tw, tp[0])), ty = Math.max(130, tp[1] - 14); ov.tip.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)'; R.push([tx - tw, ty - 66, tx + tw, ty]); }
    com.map(function(o, k){ return [o, k]; }).sort(function(a, b){ return a[0].d - b[0].d; }).forEach(function(x){   // 社區名字：近的優先
      var o = x[0], a = o.t, v = false; if (a && x[1] !== i && a[0] > o.sw / 2 + 4 && a[0] < w - o.sw / 2 - 4 && a[1] > 120 && a[1] < h - 90) for (var u = 0; u < 3 && !v; u++) { var up = u * 36, b = [a[0] - o.sw / 2 - 5, a[1] - 52 - up, a[0] + o.sw / 2 + 5, a[1] - 16 - up]; v = b[1] > 66 && !R.some(function(r){ return b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]; }); if (v) { R.push(b); if (o.u !== up) { o.u = up; o.e.style.setProperty('--u', up + 'px'); } } }   // 太擠就往上錯開
      if (a) o.e.style.transform = 'translate(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px)'; if (v !== o.sv) { o.sv = v; o.e.classList.toggle('tw-s', v); }
    });
    lms.forEach(function(m){   // 地標：互相重疊時，留比較重要、比較近的
      var a = pj(m.x, m.y, m.z), v = false; if (a && a[0] > m.w / 2 + 4 && a[0] < w - m.w / 2 - 4 && a[1] > 120 && a[1] < h - 90) { var b = [a[0] - m.w / 2 - 7, a[1] - 54, a[0] + m.w / 2 + 7, a[1] - 20]; v = !R.some(function(r){ return b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]; }); if (v) R.push(b); }
      if (a) m.e.style.transform = 'translate(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px)'; if (v !== m.v) { m.v = v; m.e.classList.toggle('tw-s', v); }
    });
    var dd = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'][Math.round(((P.getYaw() % 360) + 360) % 360 / 45) % 8], q = B.p[cur], see = com.reduce(function(a, o){ return a + (o.on || o.t && o.t[0] > 0 && o.t[0] < w && o.t[1] > 0 && o.t[1] < h ? o.L.length : 0); }, 0), tt = (q.c ? q.c + ' 間在售，' : '') + '面向' + dd + (q.c ? see ? '，這個方向有 ' + see + ' 間' : '，物件在其他方向' : ''), e = $('.pv-ttl span', D); if (e.textContent !== tt) e.textContent = tt;
  }
  function shut(){ if (!D || !D.open) return; run++; D.close(); clean(); cur = -1; spinOn = true; $('[data-act=spin]', D).setAttribute('aria-pressed', 'true'); document.documentElement.classList.remove('pv-lock'); if (from) from.focus({ preventScroll:true }); rise(-1); }
  function close(){ if (back) { back = false; history.back(); } shut(); }
  addEventListener('popstate', function(){ back = false; shut(); });
  window.__tour = { get v(){ return P; }, get com(){ return com; }, get veil(){ return veil; }, get lms(){ return lms; } };
})();
