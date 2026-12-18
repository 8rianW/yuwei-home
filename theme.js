// 前台質感細節：LOGO、跑馬燈、區塊外框字、捲動淡入。只做畫面，不動資料。
(function(){
  var LOGO = 'logo.svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 頁首 LOGO
  var brand = document.querySelector('.top .brand');
  if (LOGO && brand && !brand.querySelector('.mark')) {
    var img = new Image(); img.src = LOGO; img.alt = ''; img.className = 'mark';
    var tx = document.createElement('span'); tx.className = 'tx';
    while (brand.firstChild) tx.appendChild(brand.firstChild);
    brand.appendChild(img); brand.appendChild(tx);
  }
  // 區域跑馬燈
  var hero = document.getElementById('hero');
  if (hero && !document.querySelector('.ribbon')) {
    var words = ['Taichung', '太平', '東區', '北屯', '北區', '大里', '霧峰', '南屯', '西屯', 'Selected Homes'];
    var line = words.map(function(w){ return '<span>' + w + '</span><i>·</i>'; }).join('');
    var r = document.createElement('div'); r.className = 'ribbon'; r.setAttribute('aria-hidden', 'true');
    r.innerHTML = '<div class="rt">' + line + '</div><div class="rt">' + line + '</div>';
    hero.appendChild(r);
  }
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
  // 捲動淡入
  if (reduce || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  var seen = new WeakSet();
  function scan(){
    document.querySelectorAll('.hero>div, .h2row, .card, .grid .lead, .det>div, .pickhead>div, .contact>div, .tool, .tnav').forEach(function(el, i){
      if (seen.has(el)) return; seen.add(el);
      el.classList.add('rv'); el.style.transitionDelay = (el.classList.contains('card') ? (i % 3) * 90 : 0) + 'ms';
      io.observe(el);
    });
  }
  scan();
  new MutationObserver(scan).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
})();
