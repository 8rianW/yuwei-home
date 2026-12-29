// 從哪裡進物件頁，就回哪裡。首頁、清單、行政區、鳥瞰圖都用這一份
// 進物件前記住：網址、名稱、捲到哪裡、當時的物件順序；物件頁的返回鍵和「上一間／下一間」照這份走
(function(){
  'use strict';
  var KEY = 'bk', ITEM = /\/house\/([0-9a-f]{32})\/$/i, L = location, D = document;
  var old = /^#l-([0-9a-f]{32})$/i, moved = function(){ var m = old.exec(L.hash); if (m && !ITEM.test(L.pathname)) L.replace(new URL('house/' + m[1] + '/', D.baseURI)); };
  moved(); addEventListener('hashchange', moved);   // 以前分享出去的 #l- 連結，轉到物件頁
  var get = function(){ try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }, put = function(v){ try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  var here = function(){ return L.pathname + L.search + L.hash; }, item = ITEM.exec(L.pathname), nav = (performance.getEntriesByType('navigation')[0] || {}).type, b = get();
  var BK = window.BK = { src:null, want:null };
  // 這一頁是「回來」的：頁面沒有被瀏覽器留著時，靠這份資料回到原來的樣子
  if (!item && b && b.u === here() && (b.r || nav === 'back_forward')) BK.want = b;
  if (b && b.r) { b.r = 0; put(b); }

  var top = function(e){ var y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; };   // 版面上的位置，不受進場動畫影響
  // 回到原位：認剛才點的那張卡片在畫面上的高度，不只認捲動數字，字型晚到也不會偏。客人自己開始捲就不再動
  BK.seat = function(){
    var w = BK.want, off = false, stop = function(){ off = true; }, go = function(){
      if (off) return; var c = w.c && [].filter.call(D.querySelectorAll('a.cardlink[href$="house/' + w.c + '/"]'), function(a){ return a.offsetParent; })[0];
      scrollTo({ top:c ? top(c) - w.o : w.y, behavior:'instant' }); };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function(t){ addEventListener(t, stop, { passive:true, once:true }); });
    go(); requestAnimationFrame(go); addEventListener('load', go); if (D.fonts) D.fonts.ready.then(go); setTimeout(stop, 2500);
  };

  // ---- 進物件前記下來
  var link = function(e){ var a = e.target.closest && e.target.closest('a[href]'); return a && a.origin === L.origin && ITEM.exec(a.pathname) ? a : null; };
  var cards = function(){ return [].filter.call(D.querySelectorAll('a.cardlink'), function(a){ return a.offsetParent; }).map(function(a){ return [ITEM.exec(a.pathname)[1], (a.getAttribute('aria-label') || '').replace('，看詳情', '')]; }); };
  addEventListener('click', function(e){
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || item || !link(e)) return;
    var s = BK.src && BK.src(e) || {}, t = s.t || (L.search ? '篩選結果' : D.body.dataset.bk) || '上一頁';
    var a = link(e), c = a.classList.contains('cardlink') ? a : null;
    put({ u:here(), t:t, y:Math.round(scrollY), c:c && ITEM.exec(a.pathname)[1], o:c && Math.round(top(c) - scrollY), s:s.s || null, l:(s.l || cards()).slice(0, 120) });
  });
  // 滑到或按下連結就先把下一頁抓好
  var had = {}, warm = function(e){ var a = link(e), c = navigator.connection; if (!a || had[a.pathname] || c && c.saveData) return; had[a.pathname] = 1; var p = D.createElement('link'); p.rel = 'prefetch'; p.href = a.href; D.head.appendChild(p); };
  addEventListener('pointerover', warm, { passive:true }); addEventListener('touchstart', warm, { passive:true });

  D.addEventListener('DOMContentLoaded', function(){
    // 筆記文章：從太平頁或試算點進來的，返回就回到剛才那裡；其他情況回筆記目錄
    var up = D.querySelector('a.back[data-up]'), rf = D.referrer && new URL(D.referrer), nm = rf && rf.origin === L.origin && ({ '/house/taiping/':'太平區物件', '/':'試算' })[rf.pathname];
    if (up && nm && history.length > 1) {
      up.textContent = '← 回到' + nm; up.href = rf.pathname === '/' ? './#tools' : rf.href;
      up.addEventListener('click', function(e){ if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); history.back(); });
    }
    if (!item) {   // 清單頁：網頁內容是固定的，直接捲回原位。首頁和鳥瞰圖等自己的資料好了再處理
      if (BK.want && !BK.want.s) BK.seat();
      return;
    }
    if (!b || D.querySelector('meta[name=robots]')) return;
    var a = D.querySelector('a.back'), timer = 0;
    if (a) {
      a.href = L.origin + b.u; a.textContent = '← 回到' + b.t;
      a.addEventListener('click', function(e){
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault();
        b.r = 1; put(b); var go = function(){ L.href = L.origin + b.u; }, r = D.referrer && new URL(D.referrer);
        // 上一頁剛好就是原來那頁：直接退回去，畫面原封不動；不是的話才重新打開
        if (r && r.origin === L.origin && r.pathname + r.search === b.u.replace(/#.*/, '') && history.length > 1) { history.back(); timer = setTimeout(go, 900); } else go();
      });
      addEventListener('pagehide', function(){ clearTimeout(timer); });
    }
    // 上一間／下一間：照客人剛才看的那份清單
    var n = D.querySelector('.pnav'), k = -1; (b.l || []).forEach(function(x, i){ if (x[0] === item[1]) k = i; });
    if (n && k >= 0) n.replaceChildren.apply(n, [[b.l[k - 1], '← 上一間'], [b.l[k + 1], '下一間 →']].map(function(q){
      if (!q[0]) return D.createElement('span'); var c = D.createElement('a'), s = D.createElement('small'), t = D.createElement('span');
      c.className = 'pn'; c.href = 'house/' + q[0][0] + '/'; s.textContent = q[1]; t.textContent = q[0][1]; c.append(s, t); return c; }));
  });
  addEventListener('pageshow', function(e){ if (e.persisted) { var x = get(); if (x && x.r) { x.r = 0; put(x); } } });
})();
