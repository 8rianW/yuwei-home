// 網站作品頁：前後對照的光縫可以拖動；第一次看到時由右往左照過一次
(function(){
  var c = document.getElementById('wcmp'); if (!c) return;
  var f = c.querySelector('.wcmp-f'), r = c.querySelector('input'), touched = false, drag = false;
  var set = function(v){ touched = true; c.classList.remove('pre'); c.classList.add('live'); c.style.setProperty('--p', v); };
  r.addEventListener('input', function(){ set(r.value); }); // 鍵盤左右鍵
  var move = function(e){ var b = f.getBoundingClientRect(), v = Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100)); r.value = v; set(v.toFixed(2)); };
  f.addEventListener('pointerdown', function(e){ if (e.button) return; drag = true; try { f.setPointerCapture(e.pointerId); } catch (x) {} if (e.pointerType === 'mouse') move(e); });
  f.addEventListener('pointermove', function(e){ if (drag) move(e); });
  ['pointerup', 'pointercancel'].forEach(function(n){ f.addEventListener(n, function(){ drag = false; }); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  c.classList.add('live', 'pre'); // 先停在第一版
  var imgs = [].slice.call(c.querySelectorAll('img')).map(function(i){ return i.decode ? i.decode().catch(function(){}) : 0; });
  var io = new IntersectionObserver(function(es){
    if (!es.some(function(e){ return e.isIntersecting; })) return;
    io.disconnect();
    Promise.all(imgs).then(function(){ setTimeout(function(){ if (!touched) { c.classList.remove('live'); void c.offsetWidth; c.classList.remove('pre'); } }, 700); });
  }, { threshold: .15 });
  io.observe(c);
})();
