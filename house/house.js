// 物件獨立網頁的互動：照片瀏覽與放大、帶這間問我、複製連結
(function(){
  var $=function(i){return document.getElementById(i)},tt;
  var toast=function(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2400)};
  var copy=function(s){return navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()};
  // 剛上架、網頁還沒產生的物件：轉到首頁的物件畫面
  var m=/\/house\/([0-9a-f]{32})\/?$/i.exec(location.pathname);
  if(m&&document.querySelector('meta[name=robots]')){location.replace(document.baseURI+'#l-'+m[1]);return}
  var h=document.querySelector('header.top'),setH=function(){document.documentElement.style.setProperty('--hh',h.offsetHeight+'px')};setH();addEventListener('resize',setH);
  // 縮圖還沒產生時改用原圖
  var fb=function(im){var o=im.dataset.o;if(o){im.dataset.o='';im.src=o}};
  document.querySelectorAll('.ph img').forEach(function(im){im.addEventListener('error',function(){fb(im)});if(im.complete&&im.src&&!im.naturalWidth&&im.loading!=='lazy')fb(im)});
  // 照片
  var g=$('gal');
  if(g){var its=[].slice.call(g.children),n=its.length,cur=0,lb=$('lb'),back=null;
    var idx=function(){var x=g.scrollLeft+4,k=0;its.forEach(function(e,i){if(e.offsetLeft-g.offsetLeft<=x)k=i});return k};
    var to=function(k){k=Math.max(0,Math.min(n-1,k));g.scrollTo({left:its[k].offsetLeft-g.offsetLeft,behavior:'smooth'})};
    if($('gn')){$('gn').onclick=function(){to(idx()+1)};$('gp').onclick=function(){to(idx()-1)}}
    g.addEventListener('scroll',function(){$('gcur').textContent=idx()+1},{passive:true});
    var show=function(){cur=(cur+n)%n;var im=its[cur].querySelector('img');$('lbi').src=im.src;$('lbi').alt=im.alt;$('lbc').textContent=(cur+1)+' / '+n};
    var close=function(){lb.hidden=true;document.body.style.overflow='';if(back)back.focus()};
    g.onclick=function(e){var b=e.target.closest('.gi');if(!b)return;back=b;cur=+b.dataset.i;lb.hidden=false;document.body.style.overflow='hidden';show();$('lbx').focus()};
    $('lbx').onclick=close;$('lbn').onclick=function(){cur++;show()};$('lbp').onclick=function(){cur--;show()};
    lb.addEventListener('click',function(e){if(e.target===lb||e.target.className==='lbstage')close()});
    addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')close();if(e.key==='ArrowRight'){cur++;show()}if(e.key==='ArrowLeft'){cur--;show()}});
    var x0=null;lb.addEventListener('pointerdown',function(e){x0=e.clientX});lb.addEventListener('pointerup',function(e){if(x0==null)return;var d=e.clientX-x0;x0=null;if(Math.abs(d)>50){cur+=d<0?1:-1;show()}});
  }
  // 帶這間問我
  var d=$('askd');
  if(d){var ask=function(){var t=$('askM');return copy(t.value).then(function(){$('askS').textContent='已經幫你複製好，打開 LINE 後貼上送出就可以。'},function(){t.focus();t.select();$('askS').textContent='請長按下面的文字複製，再到 LINE 貼上。'})};
    document.addEventListener('click',function(e){var b=e.target.closest('[data-ask]');if(!b)return;$('askM').value='你好，我想問這間：\n'+b.dataset.ask+'\n'+b.dataset.url;d.showModal();ask()});
    $('askC').onclick=ask;$('askX').onclick=function(){d.close()};d.addEventListener('click',function(e){if(e.target===d)d.close()});
  }
  if($('share'))$('share').onclick=function(){copy(this.dataset.url).then(function(){toast('連結已複製')},function(){toast('請從網址列複製連結')})};
})();
