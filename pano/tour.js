// 鳥瞰圖：生活圈板塊 → 生活圈環繞。每一區的圖和位置資料在 pano/<區>/（tour.json），間數由 tools/build_pages.py 寫在 data-tw。
(function(){
  'use strict';
  var $ = function(q, r){ return (r || document).querySelector(q); }, $$ = function(q, r){ return [].slice.call((r || document).querySelectorAll(q)); };
  var NS = 'http://www.w3.org/2000/svg', el = function(t, c, p){ var e = document.createElement(t); if (c) e.className = c; if (p) p.appendChild(e); return e; }, sv = function(t, a, p){ var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  var W = $('#tw'); if (!W) return;
  var B = JSON.parse(W.dataset.tw), ST = $('.tw-st', W), LB = $$('.tw-lb', W), card = $('.tw-card', W), T = null, got = null, on = -1, svg = null, spr = [], pin = false;
  var phone = matchMedia('(max-width:760px)'), touch = false, S = function(){ return phone.matches ? 'm' : 'd'; }, DIR = B.dir, V = '?v=' + B.v;
  // 找房頁的篩選（house/find.js）：有條件時，每個生活圈的間數和進去看到的物件都只算符合的
  var TW = window.TW || {}, K = function(L){ return TW.f ? L.filter(function(l){ return TW.f.ids[l.u]; }) : L; }, N = function(i){ return TW.f ? TW.f.n[i] : B.p[i].c; }, NT = function(i){ return N(i) ? (TW.f ? '符合條件 ' + N(i) + ' 間' : N(i) + ' 間在售') : TW.f ? '沒有符合條件的物件' : '目前沒有在售物件'; };
  var cnt = function(b, i, u){ var m = $('small', b), n = N(i); if (!n) { if (m) m.remove(); } else (m || el('small', '', b)).textContent = n + u; };
  var data = function(){ return got || (got = fetch(DIR + 'tour.json' + V).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(j){ T = j; draw(); return j; }).catch(function(e){ got = null; throw e; })); };

  // ---- 鳥瞰圖
  (function(){ var m = $('picture img', ST); if (m && !m.complete) { m.style.opacity = 0; m.addEventListener('load', function(){ m.animate([{ opacity:0 }, { opacity:1 }], { duration:700, easing:'ease-out' }); m.style.opacity = ''; }, { once:true }); m.addEventListener('error', function(){ m.style.opacity = ''; }, { once:true }); } })();   // 先看到模糊的底，清楚的圖慢慢浮上來
  function draw(){
    if (svg) svg.remove(); spr.forEach(function(s){ s && s.remove(); }); spr = []; on = -1; W.classList.remove('tw-on'); card.hidden = true;
    svg = sv('svg', { viewBox:'0 0 100 100', preserveAspectRatio:'none', 'aria-hidden':'true' }, ST); svg.setAttribute('class', 'tw-hit');
    T.plates.forEach(function(p, i){
      var d = p[S()].o.map(function(o){ var s = ''; for (var k = 0; k < o.length; k += 2) s += (k ? 'L' : 'M') + o[k] + ' ' + o[k + 1]; return s + 'Z'; }).join('');
      sv('path', { d:d, 'data-i':i }, svg);
    });
    cars();
  }
  var car = [], carSeen = false;
  function cars(){   // 只用位移動畫，交給顯示卡處理，不佔網頁的運算
    car.forEach(function(c){ c.remove(); }); car = []; var w = ST.clientWidth, h = ST.clientHeight; if (!T.hw || !w) return; T.at = w;
    T.hw[S()].forEach(function(a, k){
      var p = [], L = 0, i; for (i = 0; i < a.length; i += 2) { var x = a[i] * w / 100, y = a[i + 1] * h / 100; if (i) L += Math.hypot(x - p[p.length - 1][0], y - p[p.length - 1][1]); p.push([x, y, L]); }
      if (p.length < 3) return; var K = p.map(function(q, i){ var n = p[Math.min(i + 1, p.length - 1)], m = p[Math.max(i - 1, 0)]; return { offset:q[2] / L, transform:'translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px) rotate(' + Math.atan2(n[1] - m[1], n[0] - m[0]).toFixed(3) + 'rad)', opacity:q[2] / L < .04 || q[2] / L > .96 ? 0 : 1 }; });
      for (i = 0; i < 3; i++) { var e = el('i', 'tw-car', ST), D0 = L / (phone.matches ? 26 : 46) * 1000; e.anim = e.animate(K, { duration:D0, iterations:Infinity, delay:-D0 * (i + k * .5) / 3 }); if (!carSeen) e.anim.pause(); car.push(e); }
    });
  }
  new IntersectionObserver(function(en){ carSeen = en[0].isIntersecting; car.forEach(function(c){ carSeen ? c.anim.play() : c.anim.pause(); }); }).observe(ST);
  new ResizeObserver(function(){ if (T && Math.abs(ST.clientWidth - T.at) > 1) cars(); }).observe(ST);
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
    $('h3', card).textContent = q.n + '生活圈'; $('p', card).textContent = q.t; $('.tw-n', card).textContent = NT(i); card.hidden = false; var g2o = $('.tw-go2', card); if (g2o) g2o.hidden = !N(i);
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
    if (e.target.closest('.tw-go2')) { var z = on; rise(-1); return TW.list(z); }
    if (e.target.closest('.tw-go')) return enter(on);
    var i = hit(e); if (i < 0) { if (!e.target.closest('.tw-card')) rise(-1); return; }
    if (touch && on !== i) { data().catch(function(){}); return rise(i); }   // 手機：第一下浮起看介紹，第二下進去
    enter(i);
  });
  LB.forEach(function(b, i){ b.addEventListener('focus', function(){ if (b.matches(':focus-visible')) data().then(function(){ if (document.activeElement === b) rise(i); }, function(){}); }); });
  phone.addEventListener('change', function(){ if (T) draw(); });
  TW.on = function(){ rise(-1); LB.forEach(function(b, i){ cnt(b, i, ' 間'); b.classList.toggle('tw-z', !!TW.f && !N(i)); b.setAttribute('aria-label', B.p[i].n + '生活圈，' + (N(i) ? NT(i) + '，' : '') + '看環繞'); }); };
  if (TW.f) TW.on();
  new IntersectionObserver(function(en, ob){ if (!en[0].isIntersecting) return; ob.disconnect(); data().then(function(){ if (!phone.matches) (window.requestIdleCallback || setTimeout)(function(){ T.plates.forEach(function(_, i){ sprite(i); }); }); }, function(){}); }, { rootMargin:'300px' }).observe(ST);

  // ---- 地標的線條圖示
  var IC = { s:'M8 5.8V2h4l-1 1.3 1 1.3H8M2.5 14V8.5L8 5.8l5.5 2.7V14zM6.6 14v-3h2.8v3', u:'M1.5 6.5 8 3.5l6.5 3L8 9.5zM4 7.8v3.4c2 1.7 6 1.7 8 0V7.8M14.5 6.5v4', h:'M2.5 2.5h11v11h-11zM8 5.3v5.4M5.3 8h5.4', p:'M8 1.8 13 3.6v4c0 3.2-2 5.4-5 6.6-3-1.2-5-3.4-5-6.6v-4zM5.8 8l1.6 1.6 2.9-3.1', m:'M2.5 6.5 3.6 3h8.8l1.1 3.5c0 1.6-2.7 1.6-2.7 0 0 1.6-2.8 1.6-2.8 0 0 1.6-2.8 1.6-2.8 0 0 1.6-2.7 1.6-2.7 0M3.5 8.2v5.3h9V8.2', g:'M2 6l6-3.5L14 6zM3.8 6v6M6.6 6v6M9.4 6v6M12.2 6v6M2 13.5h12', l:'M8 4.2C6.3 3 4.2 2.8 2 3v9.3c2.2-.2 4.3 0 6 1.2 1.7-1.2 3.8-1.4 6-1.2V3c-2.2-.2-4.3 0-6 1.2zM8 4.2v9.3', k:'M8 14V7.2M8 10.4l2.3-1.9M8 2c2.6 0 4.4 1.9 4.4 4.3S10.6 10.8 8 10.8 3.6 8.7 3.6 6.3 5.4 2 8 2z', r:'M4 2.5h8v8.2H4zM4 7h8M6 13.5l1-2.8M10 13.5l-1-2.8', x:'M5.2 2.5 2.5 13.5M10.8 2.5l2.7 11M8 3v2M8 7v2M8 11v2' };

  // ---- 商圈環繞
  var D = null, P = null, lib = null, run = 0, cur = -1, back = false, raf = 0, spinOn = true, from = null, SPIN = -1.5, ov, lay, cv, g2, off, o2, info, nav, load, com = [], lms = [], crs = [], cf = null, g3 = null, moved = 0, hov = -1, sel = -1, last = '';
  function build(){
    D = el('dialog'); D.id = 'pano'; D.setAttribute('aria-label', '生活圈環繞');
    D.innerHTML = '<div class="tw-fly"></div><div id="pvv"></div><div class="tw-ov"></div><p class="pv-load" role="status"></p>'
      + '<div class="pv-ui"><div class="pv-ttl"><b></b><span></span><button type="button" class="tw-lsb" data-act="list">看物件清單</button></div><div class="tw-top"><button type="button" data-act="close">回到' + B.d + '全圖</button></div><p class="pv-hint">按住拖曳，看看四周</p>'
      + '<div class="pv-info" hidden><button type="button" class="pv-ix" data-act="info" aria-label="關閉說明">×</button><h3></h3><p></p><div class="tw-ls"></div></div>'
      + '<nav class="pv-spots" aria-label="切換生活圈"></nav><div class="pv-ctl"><button type="button" data-act="in" aria-label="放大">＋</button><button type="button" data-act="out" aria-label="縮小">－</button><button type="button" data-act="spin" aria-pressed="true">環繞</button></div><p class="pv-cr"></p></div>';
    document.body.appendChild(D); load = $('.pv-load', D); info = $('.pv-info', D); nav = $('.pv-spots', D); ov = $('.tw-ov', D);
    $('.pv-cr', D).textContent = B.cr;
    B.p.forEach(function(q, i){ var b = el('button', '', nav); b.type = 'button'; b.textContent = q.n; b.onclick = function(){ if (i !== cur) go(i); }; });
    D.addEventListener('cancel', function(e){ e.preventDefault(); close(); });
    D.addEventListener('click', function(e){
      var b = e.target.closest('[data-act]'); if (!b) return; var a = b.dataset.act;
      if (a === 'close') close(); else if (a === 'info') pick(-1); else if (a === 'list') menu(); else if (P && a === 'spin') { used(); spin(!spinOn); } else if (P) { used(); P.setHfov(P.getHfov() + (a === 'in' ? -14 : 14), 500); }
    });
  }
  // 全景分兩段：先用很小的模糊版把畫面打開，清楚的那張一進來就開始抓，好了再慢慢換上
  function big(i){
    var g = document.createElement('canvas').getContext('webgl'), m = g ? g.getParameter(g.MAX_TEXTURE_SIZE) : 4096, x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    var u = DIR + 'c' + (i + 1) + '-' + (Math.max(innerWidth, innerHeight) > 1000 && m >= 6144 ? 6144 : 4096), get = function(e){ return fetch(u + e + V).then(function(r){ if (!r.ok) throw 0; return r.blob(); }).then(function(b){ return createImageBitmap(b); }); };
    return get('.avif').catch(function(){ return get('.webp'); });   // 舊手機不支援 avif 就用 webp
  }
  function sharp(b, id, quick){   // 分成一條一條送進顯示卡，環繞和推鏡頭才不會頓
    var c = $('.pnlm-render-container canvas', D), g = c && (c.getContext('webgl') || c.getContext('experimental-webgl')); if (!g) return;
    var p = g.getParameter(g.CURRENT_PROGRAM), t = g.createTexture(), T2 = g.TEXTURE_2D, w = b.width, h = b.height, n = Math.ceil(h / 24), y = 0, u = g.getUniformLocation(p, 'u_mix');
    var on = function(f){ g.activeTexture(g.TEXTURE1); g.bindTexture(T2, t); f(); g.activeTexture(g.TEXTURE0); };
    on(function(){ g.texImage2D(T2, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(function(a){ g.texParameteri(T2, a[0], a[1]); }); });
    g.uniform1i(g.getUniformLocation(p, 'u_image1'), 1);
    var done = function(){ b.close(); mixer = { g:g, u:u, t:0, d:quick ? 1 : 900 }; };
    if (quick) { on(function(){ g.texSubImage2D(T2, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, b); }); return done(); }
    (function next(){
      if (id !== run || !P) return b.close(); if (y >= h) return done(); var k = Math.min(n, h - y);
      createImageBitmap(b, 0, y, w, k).then(function(s){ requestAnimationFrame(function(){ if (id !== run || !P) { s.close(); return b.close(); } on(function(){ g.texSubImage2D(T2, 0, 0, y, g.RGBA, g.UNSIGNED_BYTE, s); }); s.close(); y += k; next(); }); });
    })();
  }
  function getLib(){
    return lib || (lib = new Promise(function(ok, no){
      var c = el('link'); c.rel = 'stylesheet'; c.href = 'pano/pannellum.css'; document.head.insertBefore(c, $('link[href^="pano/pano.css"]'));
      var s = el('script'); s.src = 'pano/pannellum.js?v=2'; s.onload = ok; s.onerror = function(){ lib = null; s.remove(); no(); }; document.head.appendChild(s);
    }));
  }
  var seen = null, mixer = null, used = function(){ D.classList.add('pv-used'); }, wide = function(){ return innerWidth > innerHeight; }, FOV = function(){ return wide() ? 92 : 60; };
  function pit(){ var c = $('.pnlm-render-container canvas', D) || ov, v = Math.atan(Math.tan(P.getHfov() * Math.PI / 360) * c.clientHeight / c.clientWidth) * 180 / Math.PI; return Math.max(-90 + v, Math.min(55 - v, P.getPitch())); }   // 拖到上下極限時，元件要到畫圖那一刻才把角度拉回來；這裡先算好同一個角度，光牆和名字才不會跟底圖錯開
  function turn(){ var f = P.getHfov(); P.startAutoRotate(SPIN, P.getPitch()); P.setHfov(f - .001, 1); }   // 用現在的角度和遠近繼續環繞；元件原本會自己拉回一開始的樣子
  function spin(v){ spinOn = v; $('[data-act=spin]', D).setAttribute('aria-pressed', v); if (P) v ? turn() : P.stopAutoRotate(); }
  // 每個生活圈有自己的網址（#air-shuxiao），可以直接傳給客人；從物件頁回來也靠它回到同一個生活圈
  var HERE = function(){ return location.pathname + location.search; }, AIR = function(i){ return HERE() + '#air-' + B.p[i].s; }, which = function(){ var m = /^#air-([a-z]+)$/.exec(location.hash), k = -1; if (m) B.p.forEach(function(q, i){ if (q.s === m[1]) k = i; }); return k; };
  // 從物件頁的「從空中看」進來：鏡頭對著那間，關掉就回到那間物件
  var home = (function(){ var m = /\/(house\/[0-9a-f]{32}\/)$/i.exec(document.referrer), t = (performance.getEntriesByType('navigation')[0] || {}).type; return m && document.referrer.indexOf(location.origin) === 0 && which() >= 0 && history.length > 1 && !(window.BK && BK.want && t !== 'back_forward') ? m[1] : ''; })();
  var where = function(i){ var c = T.plates[i].cam, has = function(l){ return l.u === home; }, a = null, n; if (!home) return null; for (n in B.c) if (T.com[n] && T.com[n].p === i && B.c[n].some(has)) { var r = T.com[n].b[0].r, k = r.length / 2, x = 0, y = 0; for (var j = 0; j < k; j++) { x += r[2 * j] / k; y += r[2 * j + 1] / k; } a = [x, y]; } for (n in B.p[i].r) if (T.plates[i].rd[n] && B.p[i].r[n].some(has)) a = T.plates[i].rd[n]; return a && Math.atan2(a[0] - c[0], a[1] - c[1]) * 180 / Math.PI; };
  function open(i, st){   // 直接打開，不從鳥瞰圖推進。st 是離開前的鏡頭和選到的社區
    if (!D) build(); if (home) $('[data-act=close]', D).textContent = '回到這間物件'; from = LB[i]; D.className = 'tw-in'; $('.tw-fly', D).replaceChildren(); document.documentElement.classList.add('pv-lock'); W.scrollIntoView({ block:'center', behavior:'instant' }); D.showModal(); $('[data-act=close]', D).focus({ preventScroll:true });
    data().then(function(){ if (D.open) go(i, 0, st); }, fail);
  }
  var src0 = window.BK && BK.src; if (window.BK) BK.src = function(){
    if (!D || !D.open || cur < 0) return src0 ? src0() : null; var q = B.p[cur], nm = {}, L = []; $$('a.cardlink').forEach(function(a){ nm[a.getAttribute('href')] = (a.getAttribute('aria-label') || '').replace('，看詳情', ''); });
    com.forEach(function(o){ o.L.forEach(function(l){ L.push(l); }); }); K(q.l).forEach(function(l){ L.push(l); });
    return { t:q.n + '鳥瞰圖', s:{ y:P && P.getYaw(), p:P && pit(), f:P && P.getHfov(), n:sel >= 0 ? com[sel].n : '', m:sel < 0 && !info.hidden }, l:L.map(function(l){ return [l.u.split('/')[1], nm[l.u] || l.t]; }) };
  };
  function enter(i){
    if (i < 0) return; if (!D) build(); from = LB[i];
    var id = run + 1, r = ST.getBoundingClientRect(), f = $('.tw-fly', D), im = $('img', ST);
    f.replaceChildren(); var g = el('div', '', f), a = el('img', '', g); a.src = im.currentSrc || im.src; a.alt = ''; g.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    D.className = 'tw-in'; document.documentElement.classList.add('pv-lock'); D.showModal(); $('[data-act=close]', D).focus({ preventScroll:true });
    history.pushState({ pano:1 }, '', AIR(i)); back = true;
    data().then(function(){   // 鏡頭從鳥瞰圖推進商圈
      if (!D.open || run >= id) return; var c = T.plates[i][S()].c, x = r.left + r.width * c[0] / 100, y = r.top + r.height * c[1] / 100;
      g.style.transformOrigin = c[0] + '% ' + c[1] + '%'; g.animate([{ transform:'none' }, { transform:'translate(' + (innerWidth / 2 - x) + 'px,' + (innerHeight * .56 - y) + 'px) scale(' + (phone.matches ? 6 : 7) + ')' }], { duration:1900, easing:'cubic-bezier(.6,0,.25,1)', fill:'forwards' });
      go(i, 1250);
    }, fail);
  }
  function fail(){ load.textContent = '沒有打開。請檢查網路，回到全圖再試一次。'; D.classList.add('tw-err'); }
  function clean(){ cancelAnimationFrame(raf); if (P) { var v = P; P = null; if (v.isLoaded()) v.destroy(); else v.on('load', function(){ v.destroy(); }); } var n = el('div'); n.id = 'pvv'; $('#pvv').replaceWith(n); ov.replaceChildren(); com = []; lms = []; crs = []; cf = null; hov = sel = -1; }
  function go(i, wait, st){
    history.replaceState(history.state, '', AIR(i));
    var id = ++run, q = B.p[i], p = T.plates[i], t0 = performance.now(), wh = st ? null : where(i); cur = i; $('.pv-hint', D).textContent = N(i) ? '拖曳看四周，點名字看物件' : '按住拖曳，看看四周';
    D.classList.remove('pv-on', 'tw-err'); pick(-1); load.textContent = ''; $$('button', nav).forEach(function(b, k){ b.classList.toggle('pv-cur', k === i); });
    var b = nav.children[i]; nav.scrollTo({ left:b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior:'smooth' });
    $('.pv-ttl b', D).textContent = q.n + '生活圈'; $('.pv-ttl span', D).textContent = ''; $('.tw-lsb', D).hidden = !N(i); $$('button', nav).forEach(function(b, k){ cnt(b, k, ''); });
    var slow = setTimeout(function(){ if (id === run) load.textContent = '正在打開'; }, 2300);
    wall(i, id); mixer = null; var bmp = null, shown = false; new Image().src = DIR + 'l' + (i + 1) + '.webp' + V;
    big(i).then(function(b){ if (id !== run) return b.close(); if (shown) sharp(b, id); else bmp = b; }, function(){ if (id === run) load.textContent = '畫面還不夠清楚。請檢查網路，回到全圖再試一次。'; });
    getLib().then(function(){
      setTimeout(function(){
        if (id !== run || !D.open) return clearTimeout(slow); clean();
        P = pannellum.viewer('pvv', { type:'equirectangular', panorama:DIR + 'l' + (i + 1) + '.webp' + V, autoLoad:true, ignoreGPanoXMP:true, showControls:false, keyboardZoom:true, yaw:st ? st.y : wh !== null ? wh - 26 : q.y, pitch:st ? st.p : -34, hfov:st ? st.f : FOV() + 14, minHfov:30, maxHfov:112, minPitch:-90, maxPitch:55, friction:.12 });
        P.on('error', function(){ clearTimeout(slow); if (id === run) fail(); });
        var ready = false; P.on('load', function(){
          if (ready || id !== run) return; ready = true; clearTimeout(slow); load.textContent = ''; shown = true; if (bmp) sharp(bmp, id, true); scene(p); D.classList.add('pv-on'); last = ''; tick();
          if (st) { var k = -1; com.forEach(function(o, j){ if (o.n === st.n) k = j; }); used(); spin(false); if (k >= 0) pick(k); else if (st.m) menu(); return; }   // 從物件頁回來：停在離開前的畫面
          if (wh !== null) { com.forEach(function(o, j){ if (o.L.some(function(l){ return l.u === home; })) sel = j; }); tip(); used(); spin(false); return P.lookAt(-20, wh, FOV() - 6, 2600); }
          P.lookAt(-17, q.y, FOV(), 2600, function(){ if (id === run && P && spinOn && !D.classList.contains('pv-used')) turn(); });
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

  function press(g, i){   // 只有名字可以點；滑到名字時先停住環繞，名字才不會跑掉
    var hold = function(v){ if (P && spinOn && !D.classList.contains('pv-used')) v ? P.stopAutoRotate() : turn(); };
    var x = 0, y = 0;
    g.addEventListener('pointerenter', function(e){ if (e.pointerType === 'mouse' && !e.buttons) { hov = i; hold(true); tip(); } }); g.addEventListener('pointerleave', function(){ if (hov === i) { hov = -1; hold(false); tip(); } });
    g.addEventListener('pointerdown', function(e){ x = e.clientX; y = e.clientY; }); g.addEventListener('mousedown', function(e){ used(); if (spinOn) spin(false); $('.pnlm-dragfix', D).dispatchEvent(new MouseEvent('mousedown', e)); });
    g.addEventListener('wheel', function(e){ used(); P.setHfov(P.getHfov() + (e.deltaY > 0 ? 5 : -5), 0); }, { passive:true });
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function(t){ g.addEventListener(t, function(e){ if (t === 'touchstart') { used(); if (spinOn) spin(false); } relay(e, t); }, { passive:true }); });
    g.addEventListener('click', function(e){ if (Math.hypot(e.clientX - x, e.clientY - y) < 9) pick(i); });
  }
  // 有在售物件的社區：用真實樓棟形狀投影，輪廓發微光
  function scene(p){
    var c = p.cam, id = run; cf = el('canvas', '', ov); g3 = cf.getContext('2d'); cv = el('canvas', '', ov); g2 = cv.getContext('2d'); off = document.createElement('canvas'); o2 = off.getContext('2d'); lay = true;
    for (var n in B.c) if (T.com[n] && T.com[n].p === cur) (function(n){
      var o = { n:n, k:0, L:K(B.c[n]), b:T.com[n].b.map(function(b){ var x = 0, y = 0, m = b.r.length / 2, i; for (i = 0; i < m; i++) { x += b.r[2 * i]; y += b.r[2 * i + 1]; } return { x:x / m, y:y / m, z:b.z, h:b.h, r:b.r }; }) };
      if (!o.L.length) return; o.d = Math.hypot(o.b[0].x - c[0], o.b[0].y - c[1]); o.a = 1; com.push(o);
    })(n);
    var R = {}; for (var r0 in B.p[cur].r) R[r0] = K(B.p[cur].r[r0]); for (var r in R) if (p.rd[r] && R[r].length) (function(r){   // 透天和土地：整段路發光，不指出是哪一棟
      var v = p.rd[r], o = { n:r, k:0, L:R[r], b:[], rd:v, u1:R[r].every(function(l){ return l.g; }) ? ' 筆' : ' 間', d:Math.hypot(v[0] - c[0], v[1] - c[1]) };
      o.ln = (v[4] || []).map(function(a){ var q = [], i, j, m; for (i = 1; i < a.length; i += 3) { if (i > 3) for (m = Math.ceil(Math.hypot(a[i] - a[i - 3], a[i + 1] - a[i - 2]) / 24), j = 1; j < m; j++) q.push([0, 1, 2].map(function(k){ return a[i - 3 + k] + (a[i + k] - a[i - 3 + k]) * j / m; })); q.push([a[i], a[i + 1], a[i + 2]]); }
        return { v:a[0], q:q.map(function(e, i){ var s = q[Math.max(0, i - 1)], t = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [e[0], e[1], e[2], -(t[1] - s[1]) / l, (t[0] - s[0]) / l]; }) }; });
      com.push(o);
    })(r);
    com.forEach(function(o){   // 路段名字的位置：挑看得到、又離社區名字最遠的一點
      if (!o.rd) return; var az = function(x, y){ return Math.atan2(x - c[0], y - c[1]); }, N = com.filter(function(k){ return !k.rd; }).map(function(k){ return az(k.b[0].x, k.b[0].y); }), best = -1, v = o.rd;
      o.ln.forEach(function(l){ if (l.v) l.q.forEach(function(e){ var d = Math.hypot(e[0] - c[0], e[1] - c[1]); if (d < 100) return; var g = .22; N.forEach(function(a){ var t = Math.abs(az(e[0], e[1]) - a); g = Math.min(g, t > Math.PI ? 2 * Math.PI - t : t); }); g -= Math.hypot(e[0] - v[0], e[1] - v[1]) / 9e3; if (g > best) { best = g; o.rd = [e[0], e[1], e[2]].concat(v.slice(3)); } }); });
    });
    var h = el('div', 'tw-tip', ov); h.innerHTML = '<b></b><small></small>'; ov.tip = h;
    com.forEach(function(o, i){   // 社區名直排，像從樓頂升起的一道光；路段的名字橫排；都可以點
      var e = el('div', 'tw-lm tw-nm' + (o.rd ? ' tw-sr' : ''), ov), t = el('span', '', e); t.textContent = o.n; if (o.rd) { el('small', '', t).textContent = o.L.length + o.u1; } press(t, i); o.e = e; o.sv = false; });
    p.lm.forEach(function(m){ if (m[4] === 4) return; var e = el('div', 'tw-lm tw-pt' + ({ k:' tw-gn', h:' tw-hs', p:' tw-pc' }[m[6]] || '') + (m[5] ? '' : ' tw-fa'), ov), s = el('span', '', e); if (IC[m[6]]) sv('path', { d:IC[m[6]] }, sv('svg', { viewBox:'0 0 16 16' }, s)); s.appendChild(document.createTextNode(m[0])); lms.push({ e:e, x:m[1] - c[0], y:m[2] - c[1], z:m[3] - c[2], w:0, v:null }); });
    (p.cr || []).forEach(function(q){   // 核心路段：細光線＋流動的光＋順著路寫的路名
      var o = { n:q[0], C:[], A:[], sv:false, at:null, vt:false, t0:0 };
      q[1].forEach(function(ch){ var c2 = [], L = 0;
        ch.forEach(function(a){ for (var i = 1; i < a.length; i += 3) { var x = a[i], y = a[i + 1], z = a[i + 2], b = c2[c2.length - 1]; if (b) { var d = Math.hypot(x - b[0], y - b[1]); if (d < .5) continue; if (i === 1 && d > 25) { if (L > 60) o.C.push({ p:c2, L:L }); c2 = []; L = 0; b = null; } if (b) for (var m = Math.ceil(d / 14), j = 1; j < m; j++) c2.push([b[0] + (x - b[0]) * j / m, b[1] + (y - b[1]) * j / m, b[2] + (z - b[2]) * j / m, a[0], L + d * j / m]); if (b) L += d; } c2.push([x, y, z, a[0], L]); } });
        if (L > 60) o.C.push({ p:c2, L:L }); });
      o.C.forEach(function(k){ for (var i = 3; i < k.p.length - 3; i += 2) { var a = k.p[i], u = k.p[i - 3], v = k.p[i + 3], d = Math.hypot(a[0] - c[0], a[1] - c[1]), l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; if (d > 95 && d < 1100) o.A.push([a[0] - c[0], a[1] - c[1], a[2] - c[2], (v[0] - u[0]) / l, (v[1] - u[1]) / l, d, (3 - a[3] - u[3] - v[3]) * .28]); } });   // 最後一項：被大樓擋住越多，越不優先
      o.lk = com.filter(function(k){ return k.n === o.n; })[0]; if (o.A.length) { o.e = el('div', 'tw-cr', ov); el('span', '', o.e).textContent = o.n; }
      crs.push(o); });
    com.forEach(function(o){ var t = o.e.firstChild; o.sw = t.offsetWidth; o.sh = t.offsetHeight; o.e.style.setProperty('--h', o.sh + 'px'); }); lms.forEach(function(m){ m.w = m.e.firstChild.offsetWidth; }); crs.forEach(function(o){ if (o.e) { o.w = o.e.firstChild.offsetWidth; o.h = o.e.firstChild.offsetHeight; } });
    com.map(function(o){ return [o.e, o.d]; }).concat(lms.map(function(m){ return [m.e, 700 + Math.hypot(m.x, m.y)]; })).sort(function(a, b){ return a[1] - b[1]; }).forEach(function(q, i){ q[0].style.setProperty('--i', Math.min(i, 14)); });
    ov.classList.add('tw-first'); setTimeout(function(){ if (id === run) ov.classList.remove('tw-first'); }, 5200);   // 第一次出現時由近到遠依序亮起
  }
  // 核心路段的光：線固定，光點慢慢流過，被大樓擋住的地方不畫
  function flow(w, h, pj, f, now){
    if (!cf || !crs.length || !D.classList.contains('pv-on')) return; if (!cf.t) cf.t = now; var C = T.plates[cur].cam, dp = Math.min(devicePixelRatio || 1, 1.5), cw = Math.round(w * dp), ch = Math.round(h * dp), s = (now - cf.t) / 1000, k = Math.max(0, Math.min(1, (s - 2) / 1.6));
    if (cf.width !== cw || cf.height !== ch) { cf.width = cw; cf.height = ch; } g3.setTransform(1, 0, 0, 1, 0, 0); g3.clearRect(0, 0, cw, ch); if (!k) return; g3.setTransform(dp, 0, 0, dp, 0, 0); g3.lineCap = 'butt'; g3.lineJoin = 'round'; g3.globalCompositeOperation = 'lighter';
    var line = new Path2D(), any = false;
    crs.forEach(function(o, q){ o.C.forEach(function(c, j){
      var P = c.p, X = c.x || (c.x = new Array(P.length)), i, a, b; for (i = 0; i < P.length; i++) { a = pj(P[i][0] - C[0], P[i][1] - C[1], P[i][2] - C[2]); X[i] = a && a[0] > -300 && a[0] < w + 300 && a[1] > -200 && a[1] < h + 300 ? a : null; }
      for (i = 1; i < P.length; i++) if (X[i] && X[i - 1] && P[i][3] && P[i - 1][3]) { line.moveTo(X[i - 1][0], X[i - 1][1]); line.lineTo(X[i][0], X[i][1]); any = true; }
      var n = Math.max(1, Math.round(c.L / 520)), Z = c.L + 150; for (var u = 0; u < n; u++) {
        var hd = ((s * 46 + (u + q * .37 + j * .21) * Z / n) % Z), e = Math.min(1, hd / 60) * Math.min(1, (Z - hd) / 120);
        for (i = 1; i < P.length; i++) { b = P[i][4]; if (b > hd || b < hd - 130 || !X[i] || !X[i - 1] || !P[i][3]) continue; var g = 1 - (hd - b) / 130, m = X[i][2]; g3.strokeStyle = 'rgba(255,' + Math.round(196 + 46 * g) + ',' + Math.round(112 + 104 * g) + ',' + (g * g * .85 * e * k).toFixed(3) + ')'; g3.lineWidth = Math.max(1.1, Math.min(5, f * 2.6 / m)) * (.4 + .6 * g); g3.beginPath(); g3.moveTo(X[i - 1][0], X[i - 1][1]); g3.lineTo(X[i][0], X[i][1]); g3.stroke(); }
      } }); });
    if (any) { g3.strokeStyle = 'rgba(255,190,104,' + .10 * k + ')'; g3.lineWidth = 7; g3.stroke(line); g3.strokeStyle = 'rgba(255,222,166,' + .34 * k + ')'; g3.lineWidth = 1.3; g3.stroke(line); }
  }
  function tip(){
    var i = hov >= 0 ? hov : sel, h = ov.tip; if (!h || !com.length) return; ov.classList.toggle('tw-hv', hov >= 0); if (i < 0) { h.classList.remove('tw-s'); return; }
    $('b', h).textContent = com[i].n; $('small', h).textContent = com[i].L.length + (com[i].u1 || ' 間') + '在售'; last = '';
  }
  function pick(i){
    sel = i; if (i < 0) { info.hidden = true; if (ov.tip) tip(); return; }
    var n = com[i].n, L = com[i].L, u = $('.tw-ls', info); $('h3', info).textContent = n; $('p', info).textContent = L.length + (com[i].u1 || ' 間') + '在售'; u.replaceChildren();
    L.forEach(function(l){ row(l, u); }); if (com[i].rd) el('p', 'tw-lh', u).textContent = '發光的是路段，不是確切位置'; info.hidden = false; hov = -1; tip(); used(); spin(false);
  }
  function row(l, u){ var a = el('a', '', u); a.href = l.u; el('b', '', a).textContent = l.p; el('span', '', a).textContent = l.t; }
  function menu(){   // 這個商圈的全部物件：有標位置的社區點了會轉過去，透天和土地直接連到物件頁
    if (!info.hidden && sel < 0) return pick(-1); sel = -1; tip(); var q = B.p[cur], u = $('.tw-ls', info); $('h3', info).textContent = q.n + '生活圈'; $('p', info).textContent = NT(cur); u.replaceChildren(); var ql = K(q.l);
    com.forEach(function(o, i){ var b = el('button', 'tw-cb', u); b.type = 'button'; el('b', '', b).textContent = o.n; el('span', '', b).textContent = o.L.length + (o.u1 || ' 間'); b.onclick = function(){ face(i); pick(i); }; b.onmouseenter = b.onfocus = function(){ hov = i; tip(); }; b.onmouseleave = b.onblur = function(){ if (hov === i) { hov = -1; tip(); } }; });
    if (ql.length) { if (com.length) el('p', 'tw-lh', u).textContent = '以下沒有標在圖上'; ql.forEach(function(l){ row(l, u); }); }
    info.hidden = false; used(); spin(false);
  }
  function face(i){ var c = T.plates[cur].cam, b = com[i].b[0] || { x:com[i].rd[0], y:com[i].rd[1], z:com[i].rd[2], h:0 }, x = b.x - c[0], y = b.y - c[1]; P.lookAt(Math.max(-42, Math.atan2(b.z + b.h / 2 - c[2], Math.hypot(x, y)) * 180 / Math.PI + (wide() ? 0 : -9)), Math.atan2(x, y) * 180 / Math.PI + (wide() ? -8 : 0), Math.min(P.getHfov(), FOV() - 16), 1100); }
  function tick(now){
    raf = requestAnimationFrame(tick); if (!P || !lay) return;
    var w = ov.clientWidth, h = ov.clientHeight, yw = P.getYaw() * Math.PI / 180, pt = pit() * Math.PI / 180, hf = P.getHfov(), mv = false; now = now || performance.now();
    if (mixer) { var mx = mixer; if (!mx.t) mx.t = now; var mz = Math.min(1, (now - mx.t) / mx.d); mx.g.uniform1f(mx.u, mz * mz * (3 - 2 * mz)); mx.g.drawArrays(mx.g.TRIANGLES, 0, 6); if (mz === 1) mixer = null; }
    seen = [yw * 180 / Math.PI, pt * 180 / Math.PI, hf]; curtain(w, h, yw, pt, hf, now);
    var f = w / 2 / Math.tan(hf * Math.PI / 360), cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt), C = T.plates[cur].cam;
    var pj = function(x, y, z){ var X = x * cy - y * sy, Y = x * sy + y * cy, F = Y * cp + z * sp, U = -Y * sp + z * cp; return F < 4 ? null : [w / 2 + f * X / F, h / 2 - f * U / F, F]; }, s = function(a){ return a[0].toFixed(1) + ' ' + a[1].toFixed(1); };
    flow(w, h, pj, f, now);
    com.forEach(function(o, i){ var t = i === hov || i === sel ? 1 : 0; if (Math.abs(t - o.k) > .004) { o.k += (t - o.k) * .16; mv = true; } else o.k = t; });
    var key = [w, h, yw.toFixed(5), pt.toFixed(5), hf.toFixed(3)].join(); if (key === last && !mv && !com.some(function(o){ return o.rd && o.out && now - moved < 1200; }) && !crs.some(function(o){ return o.t0 || o.e && !o.at && now - (o.tr || 0) >= 260 && now - moved < 900; })) return; if (key !== last) moved = now; last = key;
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
      o.m = mid[0]; if (!o.on) return;
      g2.setTransform(dp, 0, 0, dp, 0, 0); g2.globalAlpha = 1; g2.lineJoin = 'round';
      if (P0[0]) { var u = new Path2D(P0[0]); g2.lineWidth = 7 * z; g2.strokeStyle = 'rgba(255,200,120,' + (.07 + o.k * .1) + ')'; g2.stroke(u); g2.fillStyle = 'rgba(255,214,150,' + (.26 + o.k * .26) + ')'; g2.fill(u); }
      if (P0[1]) { var q = new Path2D(P0[1]); [[24, '255,190,104', .08], [14, '255,200,120', .14], [6, '255,217,155', .26]].forEach(function(t){ g2.lineWidth = t[0] * z * (1 + o.k * .25); g2.strokeStyle = 'rgba(' + t[1] + ',' + t[2] * (1 + o.k * .9) + ')'; g2.stroke(q); }); g2.fillStyle = 'rgba(255,240,208,' + (.72 + o.k * .28) + ')'; g2.fill(q); }
      g2.setTransform(1, 0, 0, 1, 0, 0);
    };
    com.slice().sort(function(a, b){ return (b.rd ? 1 : 0) - (a.rd ? 1 : 0); }).forEach(function(o){
      if (o.rd) {
        var fit = function(e){ return e && e[0] > o.sw / 2 + 12 && e[0] < w - o.sw / 2 - 12 && e[1] > 140 && e[1] < h - 96; }, e = pj(o.rd[0] - C[0], o.rd[1] - C[1], o.rd[2] - C[2]);
        if (fit(e)) o.out = 0; else if (!o.out) o.out = now; else if (now - o.out > 420) {   // 原本的位置跑出畫面：等名字淡出，再移到同一條路看得見的地方
          var bs = 1e9, bp = null; o.ln.forEach(function(l){ if (l.v) l.q.forEach(function(p){ var a = pj(p[0] - C[0], p[1] - C[1], p[2] - C[2]); if (!fit(a)) return; var m = Math.abs(a[0] - w / 2) + Math.abs(a[1] - h * .55) * .5; if (m < bs) { bs = m; bp = [p, a]; } }); });
          if (bp) { o.rd = bp[0].slice(0, 3).concat(o.rd.slice(3)); e = bp[1]; o.out = 0; } else o.out = now - 200;
        }
        o.t = e && e[0] > -60 && e[0] < w + 60 ? e : null; road(o); return; }
      var fill = '', roof = '', top = null, sc = 1 + o.k * .07, ok = false;
      o.b.forEach(function(b){
        var n = b.r.length / 2, A = [], Z = [], i, j; for (i = 0; i < n; i++) { var x = b.x + (b.r[2 * i] - b.x) * sc - C[0], y = b.y + (b.r[2 * i + 1] - b.y) * sc - C[1], a = pj(x, y, b.z - C[2]), t = pj(x, y, b.z + b.h * sc - C[2]); if (!a || !t) return; A.push(a); Z.push(t); }
        if (Math.max.apply(0, Z.map(function(p){ return p[0]; })) < -60 || Math.min.apply(0, Z.map(function(p){ return p[0]; })) > w + 60) return; ok = true;
        var face = function(q){ var r = 0; for (var i = 0; i < q.length; i++) { var a = q[i], b = q[(i + 1) % q.length]; r += a[0] * b[1] - b[0] * a[1]; } if (r < 0) q = q.slice().reverse(); fill += 'M' + q.map(s).join('L') + 'Z'; return r; };
        var up = face(Z) < 0, fr = []; for (i = 0; i < n; i++) { j = (i + 1) % n; fr.push(face([A[i], A[j], Z[j], Z[i]]) < 0); }
        for (i = 0; i < n; i++) { j = (i + 1) % n; if (up && fr[i]) roof += 'M' + s(Z[i]) + 'L' + s(Z[j]); }
        Z.forEach(function(p){ if (!top || p[1] < top[1]) top = [p[0], p[1]]; }); var m = pj(b.x - C[0], b.y - C[1], b.z + b.h * sc - C[2]); if (m) top[0] = m[0];
      });
      if (!ok) { o.t = null; return; }
      o.t = top; glow(new Path2D(fill), new Path2D(roof), o.a, o.k, Math.max(.5, Math.min(1, 800 / o.d * Math.tan(.8) / Math.tan(hf * Math.PI / 360))));
    });
    var i = hov >= 0 ? hov : sel, tp = i >= 0 && (com[i].t || com[i].m), R = [];
    com.map(function(o, k){ return [o, k]; }).sort(function(a, b){ return (b[1] === i) - (a[1] === i) || a[0].d - b[0].d; }).forEach(function(x){   // 社區名字：正在看的留在原位，其他近的優先
      var o = x[0], a = o.t, v = false, W0 = o.rd ? o.sw / 2 + 5 : 6, W1 = o.rd ? W0 : o.sw + 14; if (a && a[0] > W0 + 4 && a[0] < w - W1 - 4 && a[1] > 120 && a[1] < h - 90) for (var u = x[1] === i && o.sv ? -1 : 0; u < 9 && !v; u++) { var up = u < 0 ? o.u || 0 : u * 26, b = [a[0] - W0, a[1] - 18 - up - o.sh, a[0] + W1, a[1] - 14 - up]; v = b[1] > 62 && !R.some(function(r){ return b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]; }); if (v) { R.push(b); if (o.u !== up) { o.u = up; o.e.style.setProperty('--u', up + 'px'); } } }   // 太擠就往上錯開
      if (a) o.e.style.transform = 'translate(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px)'; if (v !== o.sv) { o.sv = v; o.e.classList.toggle('tw-s', v); }
      var on = x[1] === i; if (on !== o.hi) { o.hi = on; o.e.classList.toggle('tw-on', on); } if (!on) return;
      var tq = ov.tip, show = !!tp && !(v && (o.rd || home && hov < 0 && info.hidden)); tq.classList.toggle('tw-ct', v); tq.classList.toggle('tw-s', show); if (!show) return;   // 名字看得到，就只在上方補間數；看不到才連名字一起寫
      var tw = tq.offsetWidth / 2 + 8, tx = Math.max(tw, Math.min(w - tw, v ? a[0] + o.sw / 2 : tp[0])), ty = v ? Math.max(100, a[1] - 20 - o.u - o.sh) : Math.max(130, tp[1] - 14); tq.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)'; if (!v) R.push([tx - tw, ty - 66, tx + tw, ty]);
    });
    crs.forEach(function(o){   // 路名：順著路的方向寫，字永遠是正的；太陡的路改成直排
      if (!o.e) return; var try1 = function(A){ var a = pj(A[0], A[1], A[2]), b = pj(A[0] + A[3] * 12, A[1] + A[4] * 12, A[2]); if (!a || !b || a[0] < 50 || a[0] > w - 50 || a[1] < 128 || a[1] > h - 150) return null; var g = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; g = g > 90 ? g - 180 : g <= -90 ? g + 180 : g; var vt = Math.abs(g) > (o.vt ? 48 : 58), t = vt ? g > 0 ? g - 90 : g + 90 : g, q = t * Math.PI / 180, W = vt ? o.h : o.w, H = vt ? o.w : o.h, hx = (W * Math.abs(Math.cos(q)) + H * Math.abs(Math.sin(q))) / 2, hy = (W * Math.abs(Math.sin(q)) + H * Math.abs(Math.cos(q))) / 2, r = [a[0] - hx, a[1] - hy, a[0] + hx, a[1] + hy]; return r[0] < 6 || r[2] > w - 6 || r[1] < 84 || r[3] > h - 116 || R.some(function(k){ return r[0] < k[2] && r[2] > k[0] && r[1] < k[3] && r[3] > k[1]; }) ? null : { a:a, t:t, vt:vt, r:r, g:Math.abs(g) }; };
      if (o.lk && o.lk.sv) { if (o.at) { o.at = null; o.t0 = 0; o.e.classList.remove('tw-s'); } return; }   // 有物件的路：可以點的名字在畫面上時，就不重複寫
      if (o.t0) { if (now - o.t0 < 360) return; o.t0 = 0; o.at = null; }
      var c = o.at && try1(o.at); if (o.at && (!c || c.vt !== o.vt)) { o.e.classList.remove('tw-s'); o.t0 = now; return; }   // 要換位置：先淡出，再從新的地方亮起
      if (!c) { if (now - (o.tr || 0) < 260) return; o.tr = now; var best = 1e9, k = null; o.A.forEach(function(A){ var q = Math.abs(A[5] - 330) / 420 + A[6]; if (q > best) return; var n = try1(A); if (n && (q += n.g / 120 + Math.abs(n.a[0] - w / 2) / w * .6) < best) { best = q; k = A; c = n; } }); if (!k) return; o.at = k; if (o.vt !== c.vt) { o.vt = c.vt; o.e.classList.toggle('tw-v', c.vt); } o.e.classList.add('tw-s'); }
      R.push(c.r); o.e.style.transform = 'translate(' + c.a[0].toFixed(1) + 'px,' + c.a[1].toFixed(1) + 'px) rotate(' + c.t.toFixed(2) + 'deg)';
    });
    lms.forEach(function(m){   // 地標：互相重疊時，留比較重要、比較近的
      var a = pj(m.x, m.y, m.z), v = false; if (a && a[0] > m.w / 2 + 4 && a[0] < w - m.w / 2 - 4 && a[1] > 120 && a[1] < h - 90) { var b = [a[0] - m.w / 2 - 7, a[1] - 54, a[0] + m.w / 2 + 7, a[1] - 20]; v = !R.some(function(r){ return b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]; }); if (v) R.push(b); }
      if (a) m.e.style.transform = 'translate(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px)'; if (v !== m.v) { m.v = v; m.e.classList.toggle('tw-s', v); }
    });
    var dd = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'][Math.round(((P.getYaw() % 360) + 360) % 360 / 45) % 8], q = B.p[cur], see = com.reduce(function(a, o){ return a + (o.on || o.t && o.t[0] > 0 && o.t[0] < w && o.t[1] > 0 && o.t[1] < h ? o.L.length : 0); }, 0), tt = N(cur) ? NT(cur) + '，' + (see ? '往' + dd + '看有 ' + see + ' 間' : '物件在其他方向') : (TW.f ? NT(cur) + '，' : '') + '面向' + dd, e = $('.pv-ttl span', D); if (e.textContent !== tt) e.textContent = tt;
  }
  function shut(){ if (!D || !D.open) return; run++; D.close(); clean(); cur = -1; spinOn = true; $('[data-act=spin]', D).setAttribute('aria-pressed', 'true'); document.documentElement.classList.remove('pv-lock'); if (from) from.focus({ preventScroll:true }); rise(-1); }
  function close(){ if (home) return history.back(); if (back) { back = false; history.back(); } else history.replaceState(null, '', HERE()); shut(); }
  addEventListener('popstate', function(){ var i = which(); if (i < 0) { back = false; return shut(); } if (D && D.open) { if (i !== cur) go(i); return; } back = true; open(i); });
  if (which() >= 0) { back = !!(history.state && history.state.pano); var w0 = window.BK && BK.want; open(which(), w0 && w0.s && isFinite(w0.s.y) && w0.s.y !== null ? w0.s : null); }
  window.__tour = { get v(){ return P; }, get seen(){ return seen; }, get mixer(){ return mixer; }, get cam(){ return T.plates[cur].cam; }, get com(){ return com; }, get veil(){ return veil; }, get lms(){ return lms; }, get crs(){ return crs; } };
})();
