// 前台質感細節：LOGO、捲動淡入。只做畫面，不動資料。
(function(){
  // 專屬游標的開門動畫，只有用滑鼠的裝置才下載
  if (document.currentScript && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var cj = document.createElement('script'); cj.src = document.currentScript.src.replace(/theme\.js.*$/, 'cur.js?v=2'); document.head.appendChild(cj);
  }
  var LOGO = 'logo.png?v=20261222';
  // 依站主需求：動畫一律完整播放
  // 頁首 LOGO
  var brand = document.querySelector('.top .brand');
  if (LOGO && brand && !brand.querySelector('.mark')) {
    var img = new Image(); img.src = LOGO; img.alt = ''; img.className = 'mark';
    var tx = document.createElement('span'); tx.className = 'tx';
    while (brand.firstChild) tx.appendChild(brand.firstChild);
    brand.appendChild(img); brand.appendChild(tx);
  }
  // 頁尾 LOGO
  var foot = document.getElementById('foot');
  if (foot && !foot.querySelector('.fmark')) {
    var f = document.createElement('div'); f.className = 'fmark';
    f.innerHTML = (LOGO ? '<img src="' + LOGO + '" alt="">' : '') + '<span>8W HOME　昱韋嚴選好宅</span>';
    foot.insertBefore(f, foot.firstChild);
  }
  // 景深：每個區塊放一道金線，捲動時跟內容用不同速度移動
  var secs = { home: 1, tools: 1, contact: 1 };
  document.querySelectorAll('main>section').forEach(function(s){
    if (!secs[s.id] || s.querySelector('.dline')) return;
    var l = document.createElement('span'); l.className = 'dlayer dline'; l.setAttribute('aria-hidden','true'); l.dataset.depth = '.32'; l.style.top = '120px';
    s.insertBefore(l, s.firstChild);
  });
  {
    var ticking = false, small = matchMedia('(max-width: 760px)');
    var layers = function(){ return document.querySelectorAll('[data-depth]'); };
    var paint = function(){
      ticking = false; var vh = innerHeight, k = small.matches ? .5 : 1;
      layers().forEach(function(el){
        var host = el.parentElement; if (!host || !host.offsetParent) return;
        var r = host.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        var off = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.depth) * k;
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
    };
    addEventListener('scroll', function(){ if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
    addEventListener('resize', paint); addEventListener('hashchange', function(){ setTimeout(paint, 60); }); paint();
  }
  // 捲動淡入
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  var seen = new WeakSet();
  function scan(){
    document.querySelectorAll('.promise>*, .h2row, .card, .grid .lead, .det>div, .pickhead>div, .contact>div, .tool, .tnav').forEach(function(el, i){
      if (seen.has(el)) return; seen.add(el);
      el.classList.add('rv'); el.style.transitionDelay = (el.classList.contains('card') ? (i % 3) * 90 : 0) + 'ms';
      io.observe(el);
    });
  }
  scan();
  new MutationObserver(scan).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
})();
