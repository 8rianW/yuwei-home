// 找房頁：篩選、排序、和鳥瞰圖連動。條件都寫在網址，返回、分享、重新整理都會保留。清單的原始內容仍在網頁裡，搜尋引擎看得到
(function(){
  'use strict';
  var $ = function(i){ return document.getElementById(i); }, $$ = function(q, r){ return [].slice.call((r || document).querySelectorAll(q)); };
  var F = $('fdb'); if (!F) return;
  var N = $('fmin'), P = $('fmax'), S = $('fso'), L = $('fdl'), flat = $('flt'), Z = JSON.parse(F.dataset.z), ALL = $$('.card', L), SEC = $$('.rel', L).filter(function(s){ return s !== flat; });
  var bt = $$('.fd-row button', F), pn = $$('.fd-pan', F), ph = matchMedia('(max-width:760px)'), KEEP = 4, open = {}, V = { room:'', type:'', park:'', dist:'' }, A = bt.length - 4, Y = $('fage'), YL = $('fylo'), YH = $('fyhi');   // A：全部物件多一個「行政區」
  try { open = JSON.parse(sessionStorage.getItem('fdopen') || '{}'); } catch (e) {}
  ALL.forEach(function(c, i){ c.home = c.parentNode; c.no = +c.dataset.o; });
  var DEF = S.value, PATH = location.pathname, one = SEC.length < 2, STEP = ph.matches ? 12 : 24;   // 一整列時分批看
  var TW = window.TW = { f:null, on:null };   // 鳥瞰圖（pano/tour.js）從這裡拿篩選後的結果
  var fmt = function(n){ return (+n).toLocaleString('zh-Hant'); };

  // ---- 網址 ⇄ 條件
  var u = new URLSearchParams(location.search), has = function(s, v){ return [].some.call(s.options, function(o){ return o.value === v; }); };
  [[N, 'min', ' 萬以上'], [P, 'max', ' 萬以內']].forEach(function(x){ var v = u.get(x[1]); if (/^[1-9]\d{0,5}$/.test(v || '') && !has(x[0], v)) x[0].insertBefore(new Option(fmt(v) + x[2], v), [].filter.call(x[0].options, function(o){ return +o.value > +v; })[0] || null); });
  if (has(N, u.get('min'))) N.value = u.get('min'); if (has(P, u.get('max'))) P.value = u.get('max'); if (+N.value && +P.value && +N.value >= +P.value) N.value = '';
  if (has(S, u.get('sort'))) S.value = u.get('sort');
  ['room', 'type', 'park', 'dist'].forEach(function(k){ var v = u.get(k) || ''; if ($$('[data-k="' + k + '"]', F).some(function(b){ return b.dataset.v === v; })) V[k] = v; });
  // 屋齡：選一個級距，或自己輸入幾年到幾年（網址寫成 age=11-20）
  var num = function(e){ return /^\d{1,2}$/.test(e.value) ? +e.value : ''; }, age = function(){ return YL.value === '' && YH.value === '' ? '' : num(YL) + '-' + num(YH); };
  function setAge(v){ var m = /^(\d{0,2})-(\d{0,2})$/.exec(v || ''); if (!m || v === '-') m = ['', '', '']; YL.value = m[1]; YH.value = m[2]; pickAge(); }
  function pickAge(){ var a = age().replace(/^-/, '0-'); Y.value = !a ? '' : has(Y, a) ? a : 'x'; }
  setAge(u.get('age'));
  function qs(all){ var q = []; if (all && V.dist) q.push('dist=' + encodeURIComponent(V.dist)); if (N.value) q.push('min=' + N.value); if (P.value) q.push('max=' + P.value); if (V.room) q.push('room=' + V.room); if (V.park) q.push('park=' + V.park); if (age()) q.push('age=' + age());
    if (V.type) q.push('type=' + encodeURIComponent(V.type)); if (all ? S.value !== DEF : /new|lo|hi/.test(S.value)) q.push('sort=' + S.value); return q.length ? '?' + q.join('&') : ''; }

  function more(s, x, n, step){   // 只露出前 n 間，其他按了再看
    var b = s.querySelector('.lmore'), left = x.length - n; x.slice(n).forEach(function(c){ c.hidden = true; }); if (left <= 0) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'btn lmore'; s.appendChild(b); }
    b.textContent = step ? '再看 ' + Math.min(left, step) + ' 間（還有 ' + left + ' 間）' : '看其他 ' + left + ' 間';
    b.onclick = function(){ open[PATH + s.id] = step ? n + step : 1; keep(); draw(); x[n].querySelector('a').focus({ preventScroll:true }); };
  }
  var keep = function(){ try { sessionStorage.setItem('fdopen', JSON.stringify(open)); } catch (e) {} };
  function draw(){
    var m = +N.value, p = +P.value, r = +V.room, k = V.park, y0 = num(YL), y1 = num(YH), yx = y0 !== '' && y1 !== '' && y0 > y1 ? y0 : null, y = !!age(), on = !!(m || p || r || k || y || V.type || V.dist), zone = S.value === 'zone', n = Z.map(function(){ return 0; }), ids = {}, hit = [];
    if (yx !== null) { y0 = y1; y1 = yx; }
    [].forEach.call(N.options, function(o){ o.disabled = !!(p && +o.value >= p); }); [].forEach.call(P.options, function(o){ o.disabled = !!(m && o.value && +o.value <= m); });
    ALL.forEach(function(c){ var d = c.dataset, ok = (!m || d.p && +d.p >= m) && (!p || d.p && +d.p <= p) && (!r || d.r && +d.r >= r) && (!k || d.k === k || k === 'any' && (d.k === 'flat' || d.k === 'mech')) && (!y || d.y && Math.floor(d.y) >= +y0 && (y1 === '' || Math.floor(d.y) <= y1)) && (!V.type || d.t === V.type) && (!V.dist || d.d === V.dist);
      c.hidden = !(c.ok = ok); if (ok) { hit.push(c); ids[c.querySelector('a').getAttribute('href')] = 1; if (d.z) n[+d.z]++; } });
    // 依生活圈：放回各組。依價格、更新：全部排成一列，才比得出高低
    if (zone) ALL.forEach(function(c){ c.home.appendChild(c); });
    else { var v = function(c){ return S.value === 'rec' ? 0 : S.value === 'new' ? +c.dataset.u : c.dataset.p ? (S.value === 'hi' ? -c.dataset.p : +c.dataset.p) : 1e9; }, g = flat.querySelector('.grid'); ALL.slice().sort(function(a, b){ return v(a) - v(b) || a.no - b.no; }).forEach(function(c){ g.appendChild(c); }); }
    flat.hidden = zone || !hit.length;
    if (!zone) more(flat, $$('.card', flat).filter(function(c){ return c.ok; }), open[PATH + 'flt'] || STEP, STEP);
    SEC.forEach(function(s){
      var x = zone ? $$('.card', s).filter(function(c){ return !c.hidden; }) : [], b = s.querySelector('.lmore'), t = s.querySelector('h2 span'); s.hidden = !x.length;
      if (s.dataset.m && x.length) t.textContent = x.map(function(c){ return Z[+c.dataset.z]; }).filter(function(q, i, a){ return a.indexOf(q) === i; }).join('、') + '生活圈';
      more(s, x, ph.matches && !one && !V.dist && x.length > KEEP + 2 && !open[PATH + s.id] ? KEEP : x.length);   // 手機：一組太多間時先看幾間
    });
    // 按鈕直接寫出選了什麼，不用打開也知道
    var say = [m && p ? fmt(m) + '–' + fmt(p) + ' 萬' : p ? fmt(p) + ' 萬以內' : m ? fmt(m) + ' 萬以上' : '價格', r ? r + ' 房以上' : '房數', !y ? '屋齡' : y1 === '' ? y0 + ' 年以上' : +y0 ? y0 === y1 ? y0 + ' 年' : y0 + '–' + y1 + ' 年' : y1 + ' 年內', V.type || k ? [V.type, k && $$('[data-k=park]', F).filter(function(b){ return b.dataset.v === k; })[0].textContent].filter(Boolean).join('、') : '更多'], act = [m || p, r, y, V.type || k]; if (A) { if (ph.matches && r) say[1] = r + ' 房+'; say.unshift((ph.matches ? V.dist.replace(/^.{2}[縣市]/, '') : V.dist) || '行政區'); act.unshift(V.dist); }
    if (ph.matches && act.filter(Boolean).length > 2) say = say.map(function(t){ return t.replace(/,/g, '').replace(/ /g, '').replace('房以上', '房+').replace('車位', ''); });   // 手機同時選很多：字縮短才放得下
    bt.forEach(function(b, i){ b.firstChild.textContent = say[i]; b.classList.toggle('fd-set', !!act[i]); });
    $$('[data-k]', F).forEach(function(b){ b.setAttribute('aria-pressed', V[b.dataset.k] === b.dataset.v); });
    $('fdn').textContent = (on ? '符合 ' : '') + hit.length + ' 間'; $('fdx').hidden = !on; $('fd0').hidden = !!hit.length;
    $$('.fd-ar a').forEach(function(a){ a.href = a.getAttribute('href').replace(/\?.*/, '') + (a.hasAttribute('aria-current') ? '' : qs()); });   // 換行政區時帶著條件走
    $$('.fd-see', F).forEach(function(b){ b.textContent = hit.length ? '看 ' + hit.length + ' 間' : '沒有符合的，換個條件'; b.disabled = !hit.length; });
    TW.f = on ? { ids:ids, n:n } : null; if (TW.on) TW.on();
  }
  var so = S.closest('.fd-so'), row = F.querySelector('.fd-row'), put = function(){ (ph.matches ? document.querySelector('.fd-st') : row).appendChild(so); }; put();   // 手機：排序放在「幾間」那一行，篩選按鈕才放得下
  function shut(b){ bt.forEach(function(x, i){ if (x !== b) { x.setAttribute('aria-expanded', 'false'); pn[i].hidden = true; } }); }
  function seat(how, up){ var y = F.parentNode.getBoundingClientRect().top - (parseFloat(getComputedStyle(F).top) || 0); if (up ? y < -2 : Math.abs(y) > 1) scrollBy({ top:y, behavior:how }); }   // 篩選列剛好貼齊上緣
  function save(){
    history.replaceState(history.state, '', PATH + qs(1)); delete open[PATH + 'flt']; keep(); draw();
    seat('instant', 1);   // 已經往下滑時換條件：回到清單開頭，「符合幾間」要看得到
  }
  bt.forEach(function(b, i){ b.onclick = function(){ var o = pn[i].hidden; shut(b); pn[i].hidden = !o; b.setAttribute('aria-expanded', o); }; });
  F.addEventListener('click', function(e){ var b = e.target.closest('[data-k]'); if (!b) return; V[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'room' || b.dataset.k === 'dist') { var i = pn.indexOf(b.closest('.fd-pan')); shut(); bt[i].focus({ preventScroll:true }); } save(); });
  $$('.fd-see', F).forEach(function(b){ b.onclick = function(){ var i = pn.indexOf(b.closest('.fd-pan')); shut(); bt[i].focus({ preventScroll:true }); seat('smooth'); }; });
  F.addEventListener('submit', function(e){ e.preventDefault(); });
  document.addEventListener('pointerdown', function(e){ if (!F.contains(e.target)) shut(); });
  F.addEventListener('keydown', function(e){ if (e.key !== 'Escape') return; var i = pn.findIndex(function(p){ return !p.hidden; }); if (i >= 0) { shut(); bt[i].focus(); } });
  N.onchange = P.onchange = S.onchange = save;
  Y.onchange = function(){ if (Y.value === 'x') return YL.focus(); setAge(Y.value); save(); };
  [YL, YH].forEach(function(e){
    e.oninput = function(){ var v = e.value.replace(/[０-９]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 65248); }).replace(/\D/g, ''); if (v !== e.value) e.value = v; pickAge(); draw(); };
    e.onchange = save;
    e.addEventListener('focusout', function(v){ var a = num(YL), b = num(YH); if (v.relatedTarget === YL || v.relatedTarget === YH || a === '' || b === '' || a <= b) return; YL.value = b; YH.value = a; pickAge(); save(); });   // 大小打反：兩格都離開後才對調
  });
  var clear = function(){ setAge(''); N.value = P.value = V.room = V.type = V.park = V.dist = ''; shut(); save(); var n = $('fdn'); n.tabIndex = -1; n.focus({ preventScroll:true }); };
  $('fdx').onclick = $('fd1').onclick = clear;
  // 從鳥瞰圖回到清單，直接看那個生活圈的物件
  TW.list = function(i){ if (S.value !== 'zone') { S.value = 'zone'; save(); } var s = SEC.filter(function(s){ return !s.hidden && $$('.card', s).some(function(c){ return +c.dataset.z === i && !c.hidden; }); })[0]; if (!s) return; var h = s.querySelector('h2'); s.scrollIntoView({ behavior:'smooth', block:'start' }); h.tabIndex = -1; h.focus({ preventScroll:true }); };
  L.addEventListener('click', function(e){ var a = e.target.closest('[data-air]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); location.hash = 'air-' + a.dataset.air; });
  if (window.BK) BK.src = function(){ return { t:TW.f ? '篩選結果' : document.body.dataset.bk, l:$$('.card', L).filter(function(c){ return c.ok; }).map(function(c){ var a = c.querySelector('a'); return [a.getAttribute('href').split('/')[1], (a.getAttribute('aria-label') || '').replace('，看詳情', '')]; }) }; };   // 上一間／下一間照整份清單，沒展開的也算
  if (ph.addEventListener) ph.addEventListener('change', function(){ put(); draw(); });
  draw();
})();
