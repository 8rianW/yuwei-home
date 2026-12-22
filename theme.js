// 前台質感細節：LOGO、跑馬燈、區塊外框字、捲動淡入。只做畫面，不動資料。
(function(){
  var LOGO = 'logo.png?v=20261222';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 頁首 LOGO
  var brand = document.querySelector('.top .brand');
  if (LOGO && brand && !brand.querySelector('.mark')) {
    var img = new Image(); img.src = LOGO; img.alt = ''; img.className = 'mark';
    var tx = document.createElement('span'); tx.className = 'tx';
    while (brand.firstChild) tx.appendChild(brand.firstChild);
    brand.appendChild(img); brand.appendChild(tx);
  }
  // 區域跑馬燈：內容由物件資料決定（index.html 載入資料後呼叫 window.fillRibbon）
  var hero = document.getElementById('hero');
  if (hero && !document.querySelector('.ribbon')) {
    var r = document.createElement('nav'); r.className = 'ribbon'; r.setAttribute('aria-label', '依行政區看物件');
    hero.appendChild(r);
  }
  window.fillRibbon = function(list, pick){
    var r = document.querySelector('.ribbon'); if (!r || !list.length) return;
    var src = list.slice(); while (src.length && src.length < 12) src = src.concat(list);
    var line = src.map(function(d){ return '<button type="button" data-d="' + d[0] + '">' + d[0] + '<small>' + d[1] + '</small></button><i aria-hidden="true">◆</i>'; }).join('');
    r.innerHTML = '<div class="rt">' + line + '</div><div class="rt" aria-hidden="true">' + line.replace(/<button /g, '<button tabindex="-1" ') + '</div>';
    r.onclick = function(e){ var b = e.target.closest('button[data-d]'); if (b) pick(b.getAttribute('data-d')); };
  };
  // 區塊標題外框英文字
  var map = { home: 'Collection', tools: 'Calculator', contact: 'Contact' };
  document.querySelectorAll('main>section').forEach(function(s){
    var h = s.querySelector('.h2row'); if (h && map[s.id]) h.setAttribute('data-en', map[s.id]);
  });
  // 頁尾 LOGO
  var foot = document.getElementById('foot');
  if (foot && !foot.querySelector('.fmark')) {
    var f = document.createElement('div'); f.className = 'fmark';
    f.innerHTML = (LOGO ? '<img src="' + LOGO + '" alt="">' : '') + '<span>8W HOME　昱韋嚴選好宅</span>';
    foot.insertBefore(f, foot.firstChild);
  }
  // 景深：每個區塊放一個前景大編號、一道金線，捲動時跟內容用不同速度移動
  var nums = { home: '01', tools: '02', contact: '03' };
  document.querySelectorAll('main>section').forEach(function(s){
    if (!nums[s.id] || s.querySelector('.dnum')) return;
    var n = document.createElement('span'); n.className = 'dlayer dnum'; n.setAttribute('aria-hidden','true'); n.dataset.depth = '.16'; n.textContent = nums[s.id];
    var l = document.createElement('span'); l.className = 'dlayer dline'; l.setAttribute('aria-hidden','true'); l.dataset.depth = '.32'; l.style.top = '120px';
    s.insertBefore(l, s.firstChild); s.insertBefore(n, s.firstChild);
  });
  if (!reduce) {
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
  if (reduce || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  var seen = new WeakSet();
  function scan(){
    document.querySelectorAll('.stage-head>div, .promise>*, .h2row, .card, .grid .lead, .det>div, .pickhead>div, .contact>div, .tool, .tnav').forEach(function(el, i){
      if (seen.has(el)) return; seen.add(el);
      el.classList.add('rv'); el.style.transitionDelay = (el.classList.contains('card') ? (i % 3) * 90 : 0) + 'ms';
      io.observe(el);
    });
  }
  scan();
  new MutationObserver(scan).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
})();
