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
  var STEP = .025, uri = [], keep = [];
  function frame(t){
    var i = Math.round(t / STEP);
    if (!uri[i]) uri[i] = 'url("data:image/svg+xml,' + encodeURIComponent(svg(i * STEP)) + '") 6 5,url(' + base + (t < .5 ? 'cur-arrow' : 'cur-link') + '.png) 6 5,' + (t < .5 ? 'default' : 'pointer');
    return uri[i];
  }
  var base = document.currentScript.src.replace(/[^\/]*$/, '');
  var el = null, open = false, now = 0, from = 0, t0 = 0, raf = 0, last = '';
  function clear(){ if (el && last) el.style.removeProperty('cursor'); last = ''; }
  function tick(ts){
    raf = 0;
    if (!t0) t0 = ts;
    var ms = ts - t0, done = open ? ms >= OPEN + SETTLE : ms >= CLOSE;
    now = open ? Math.max(opening(ms), ms < OPEN ? from : 0) : closing(ms, from);
    if (done || !el || !el.isConnected) { now = open ? 1 : 0; clear(); return; }
    var f = frame(now);
    if (f !== last) { el.style.setProperty('cursor', f, 'important'); last = f; }
    raf = requestAnimationFrame(tick);
  }
  addEventListener('pointerover', function(e){
    if (e.pointerType !== 'mouse' || e.target === el || !e.target.style) return;
    clear(); el = e.target;
    var c = getComputedStyle(el).cursor, k = /cur-link/.test(c) ? 1 : /cur-arrow/.test(c) ? 0 : -1;
    if (k < 0) { open = false; now = 0; cancelAnimationFrame(raf); raf = 0; return; }   // 放大鏡、拖動、輸入：直接換
    if (!!k !== open) { open = !!k; from = now; t0 = 0; }
    else if (!raf) return;
    // 很大的區塊不逐格換圖，避免整頁重算
    if (!open && el.getElementsByTagName('*').length > 400) { now = 0; cancelAnimationFrame(raf); raf = 0; return; }
    if (raf) { var f = frame(now); el.style.setProperty('cursor', f, 'important'); last = f; }
    else raf = requestAnimationFrame(tick);
  }, { passive: true });
  // 網頁閒下來才先把每一格備好，第一次碰到就順
  (window.requestIdleCallback || function(f){ setTimeout(f, 1500); })(function(){
    for (var t = 0; t <= 1.5001; t += STEP) { var m = new Image(); m.src = frame(t).slice(5).split('")')[0]; keep.push(m); }
  }, { timeout: 4000 });
})();
