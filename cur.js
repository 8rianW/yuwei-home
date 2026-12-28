// 專屬游標：移到可以點的地方，光縫像門一樣推開、透出光；離開時再合上。
// 只在用滑鼠的裝置執行；播完就交還給 theme.css 的靜態游標圖。
(function(){
  if (!matchMedia('(hover:hover) and (pointer:fine) and (forced-colors:none)').matches) return;
  /*畫面開始*/
  var T = [6, 4.5], A = 22.5;
  function pt(a, r){ a *= Math.PI / 180; return (T[0] + r * Math.sin(a)).toFixed(2) + ',' + (T[1] + r * Math.cos(a)).toFixed(2); }
  function mix(a, b, t){ var o = '#'; for (var i = 1; i < 7; i += 2) o += ('0' + Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16)).slice(-2); return o; }
  // t：0 合上、1 打開；超過 1 是門剛推開時多溢出來的光
  function svg(t){
    var k = Math.min(t, 1), x = Math.max(t - 1, 0), op = 1.5 + 3.7 * k, hl = A - 22.5 - 2.2 * k, hr = A + 22.5 + 2.2 * k, w = 23.2, n = 17.2, o = '6,4.5 ',
      Lw = pt(hl, w), Rw = pt(hr, w), Ln = pt(A - op, n), Rn = pt(A + op, n), out = o + [Lw, Ln, Rn, Rw].join(' '),
      st = function(p, a, b){ return '<stop offset="' + p + '" stop-color="' + mix(a, b, k) + '"/>'; };
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><defs>'
      + '<linearGradient id="l" x1="0" y1="0" x2=".6" y2="1">' + st(0, '#f3cf93', '#ffe9bd') + st(.5, '#c98d50', '#eab570') + st(1, '#9a6031', '#c07a3c') + '</linearGradient>'
      + '<linearGradient id="r" x1="0" y1="0" x2="1" y2="1">' + st(0, '#b9793f', '#dc9a56') + st(1, '#6b3f1f', '#8f5629') + '</linearGradient>'
      + '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' + st(0, '#ffe2a8', '#fffdf3') + st(1, '#ffe2a8', '#ffd993') + '</linearGradient>'
      + '<filter id="b" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="' + (1.7 + 1.6 * x).toFixed(2) + '"/></filter>'
      + '<filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".9"/></filter></defs>'
      + '<polygon points="' + out + '" transform="translate(.7 1.1)" opacity=".55" filter="url(#s)"/>'
      + '<polygon points="' + o + [pt(A - 14 - 9 * x, 19.5 + 3 * x), pt(A, 21 + 5 * x), pt(A + 14 + 9 * x, 19.5 + 3 * x)].join(' ') + '" fill="#ffca74" opacity="' + Math.min(1, .85 * k + .3 * x).toFixed(2) + '" filter="url(#b)"/>'
      + '<polygon points="' + out + '" fill="#0a0d0b" stroke="#0a0d0b" stroke-width="2.6" stroke-linejoin="round"/>'
      + '<polygon points="' + o + Lw + ' ' + Ln + '" fill="url(#l)"/><polygon points="' + o + Rn + ' ' + Rw + '" fill="url(#r)"/>'
      + '<polygon points="' + o + Ln + ' ' + pt(A, n + .2 + 2.4 * k + 2 * x) + ' ' + Rn + '" fill="url(#g)"/></svg>';
  }
  // 開門放慢：一碰到就透光，再慢慢推開，光多溢出一點，最後收回穩定（毫秒）
  var OPEN = 800, SETTLE = 900, CLOSE = 650;
  function soft(p){ return 1 - Math.pow(1 - Math.pow(p, 1.25), 2.4); }
  function ease(p){ return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function opening(ms){ return ms < OPEN ? 1.5 * soft(ms / OPEN) : ms < OPEN + SETTLE ? 1.5 - .5 * ease((ms - OPEN) / SETTLE) : 1; }
  function closing(ms, from){ return ms < CLOSE ? from * (1 - soft(ms / CLOSE)) : 0; }
  /*畫面結束*/
  var STEP = .025, uri = [];
  // 備用的游標只用關鍵字：另外指定圖檔會在下載完成前閃出系統箭頭
  function hand(t){ return t < .5 ? 'default' : 'pointer'; }
  function frame(t){
    var i = Math.round(t / STEP);
    if (!uri[i]) uri[i] = 'url("data:image/svg+xml,' + encodeURIComponent(svg(i * STEP)) + '") 6 5,' + hand(i * STEP);
    return uri[i];
  }
  var el = null, open = false, now = 0, from = 0, t0 = 0, raf = 0, last = '', slow = false, tk = 0;
  function put(f){ if (f !== last) { el.style.setProperty('cursor', f, 'important'); last = f; } }
  function clear(){ if (el && last) el.style.removeProperty('cursor'); last = ''; }
  function stop(){ cancelAnimationFrame(raf); raf = 0; }
  function tick(ts){
    raf = 0;
    if (!t0) t0 = ts;
    var ms = ts - t0, done = open ? ms >= OPEN + SETTLE : ms >= CLOSE;
    now = open ? Math.max(opening(ms), ms < OPEN ? from : 0) : closing(ms, from);
    if (done || !el || !el.isConnected) { now = open ? 1 : 0; clear(); return; }
    if (!slow || ++tk % 2) put(frame(now));   // 大區塊減半換圖次數
    raf = requestAnimationFrame(tick);
  }
  addEventListener('pointerover', function(e){
    if (e.pointerType !== 'mouse' || e.target === el || !e.target.style) return;
    unpush(); clear(); el = e.target;
    var c = getComputedStyle(el).cursor, k = /cur-link/.test(c) ? 1 : /cur-arrow/.test(c) ? 0 : -1;
    if (k < 0) { open = false; now = 0; stop(); return; }   // 放大鏡、拖動、輸入：直接換
    if (!!k !== open) { open = !!k; from = now; t0 = 0; }
    else if (!raf) return;
    // 換圖會讓裡面的元素跟著重算：大區塊換少一點，非常大的才不播
    var n = open ? 0 : el.getElementsByTagName('*').length;
    if (n > 4000) { now = 0; stop(); return; }
    slow = n > 400; tk = 0;
    put(frame(now));   // 當下就接上，不讓「已打開」的靜態圖先閃一下
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  // 有些瀏覽器（例如 Dia）一按下去就把游標換回系統箭頭，而且不會自己換回來。
  // 按下時把定位點移 1px 再還原，瀏覽器才會當成新游標重新送出。
  var np = null, nt = 0;
  function unpush(){ clearTimeout(nt); if (np) np.style.removeProperty('cursor'); np = null; }
  function shift(c){ return c.replace(/\) (\d+) (\d+),/, function(_, x, y){ return ') ' + (+x + 1) + ' ' + y + ','; }); }
  addEventListener('pointerdown', function(e){
    var t = e.target;
    if (e.pointerType !== 'mouse' || !t.style) return;
    unpush();
    if (raf && t === el) { put(shift(frame(now))); return; }   // 動畫中：下一格會自己接上
    var c = getComputedStyle(t).cursor, d = shift(c);
    if (d === c) return;
    np = t; t.style.setProperty('cursor', d, 'important'); nt = setTimeout(unpush, 60);
  }, { passive: true, capture: true });
  // 滑鼠離開網頁（例如移到瀏覽器工具列）就歸零，回來時重新開門
  document.documentElement.addEventListener('pointerleave', function(){ stop(); clear(); el = null; open = false; now = 0; });
  // 網頁閒下來才把每一格畫成高解析圖備好：第一次碰到就順，不支援向量游標的 Safari 也能播
  var idle = window.requestIdleCallback || function(f){ setTimeout(f, 60); }, N = Math.round(1.5 / STEP), cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  function prep(i){
    if (i > N) return;
    var m = new Image(), next = function(){ idle(function(){ prep(i + 1); }, { timeout: 500 }); };
    m.onload = function(){
      try {
        var g = cv.getContext('2d'); g.clearRect(0, 0, 64, 64); g.drawImage(m, 0, 0, 64, 64);
        var c = 'image-set(url("' + cv.toDataURL() + '") 2x) 6 5,' + hand(i * STEP);
        if (CSS.supports('cursor', c)) uri[i] = c;
      } catch (e) {}
      next();
    };
    m.onerror = next;
    m.src = 'data:image/svg+xml,' + encodeURIComponent(svg(i * STEP).replace('width="32" height="32"', 'width="64" height="64"'));
  }
  idle(function(){ prep(0); }, { timeout: 1500 });
})();
