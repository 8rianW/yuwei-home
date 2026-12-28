// 物件獨立網頁的互動：照片瀏覽與放大、帶這間問我、複製連結
(function(){
  var $=function(i){return document.getElementById(i)},tt;
  var toast=function(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2400)};
  var copy=function(s){return navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()};
  // 剛上架、網頁還沒產生的物件：轉到首頁顯示重點，網頁好了會自動換過去
  var m=/\/house\/([0-9a-f]{32})\/?$/i.exec(location.pathname);
  if(m&&document.querySelector('meta[name=robots]')){location.replace(document.baseURI+'#n-'+m[1]);return}
  var h=document.querySelector('header.top'),setH=function(){document.documentElement.style.setProperty('--hh',h.offsetHeight+'px')};setH();addEventListener('resize',setH);
  // 縮圖還沒產生時改用原圖
  var fb=function(im){var o=im.dataset.o;if(o){im.dataset.o='';im.src=o}};
  // 照片快取拿不到時，改用資料庫原址
  addEventListener('error',function(e){var t=e.target,k='/photo/',i;if(!t||t.tagName!=='IMG'||t.dataset.o||(i=t.src.indexOf(location.origin+k)))return;var s=t.parentNode.querySelector('source');if(s)s.remove();t.src='https://anpmgrnbrrjxvvizpnon.supabase.co/storage/v1/object/public/listing-photos/'+t.src.slice(location.origin.length+k.length)},true);
  document.querySelectorAll('.ph img').forEach(function(im){im.addEventListener('error',function(){fb(im)});if(im.complete&&im.src&&!im.naturalWidth&&im.loading!=='lazy')fb(im)});
  // 手機：介紹先看重點和說真話，其他段落點了再展開
  if(window.matchMedia('(max-width:760px)').matches)document.querySelectorAll('.intro .fold').forEach(function(x){x.open=false});
  // 照片
  var g=$('gal');
  if(g){var its=[].slice.call(g.children),n=its.length,cur=0,lb=$('lb'),back=null;
    var idx=function(){var x=g.scrollLeft+4,k=0;its.forEach(function(e,i){if(e.offsetLeft-g.offsetLeft<=x)k=i});return k};
    var to=function(k){k=Math.max(0,Math.min(n-1,k));g.scrollTo({left:its[k].offsetLeft-g.offsetLeft,behavior:'smooth'})};
    if($('gn')){$('gn').onclick=function(){to(idx()+1)};$('gp').onclick=function(){to(idx()-1)}}
    // 只先載看得到的照片，前後各多備一張；其他的滑到才載
    var near=function(){var k=idx(),m=Math.ceil(g.clientWidth/(its[0].offsetWidth||1));its.slice(Math.max(0,k-1),k+m+1).forEach(function(e){e.querySelector('img').loading='eager'})};
    g.addEventListener('scroll',function(){$('gcur').textContent=idx()+1;near()},{passive:true});
    // 手機先顯示封面小圖，原圖載好後在原位換上；小圖不存在就直接用原圖
    var f0=its[0].querySelector('img'),sm=its[0].querySelector('source');
    var up=function(){if(!sm||!window.matchMedia(sm.media).matches)return near();var b=new Image();b.onload=function(){var go=function(){sm.remove();near()};b.decode?b.decode().then(go,go):go()};b.onerror=near;b.src=f0.src};
    f0.addEventListener('error',function(){if(sm)sm.remove()},{once:true});if(sm&&f0.complete&&!f0.naturalWidth)sm.remove();if(f0.complete&&f0.naturalWidth)up();else f0.addEventListener('load',up,{once:true});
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
  // 全部物件：依價格上下限、房數、車位篩選。條件寫在網址，按上一頁或把連結傳給別人都會保留
  var lf=$('lf');
  if(lf){var N=$('lfm'),P=$('lfp'),R=$('lfr'),K=$('lfk'),secs=[].slice.call(document.querySelectorAll('#all .rel')),nav=[].slice.call(document.querySelectorAll('.dnav a')),
      phone=window.matchMedia('(max-width:760px)'),open={},KEEP=6;
    try{open=JSON.parse(sessionStorage.getItem('lfopen')||'{}')}catch(e){}
    var draw=function(){
      var m=+N.value,p=+P.value,r=+R.value,k=K.value,on=!!(m||p||r||k),sum=0;
      // 下限要低於上限：會互相矛盾的選項先鎖起來
      [].forEach.call(N.options,function(o){o.disabled=!!(p&&+o.value>=p)});[].forEach.call(P.options,function(o){o.disabled=!!(m&&o.value&&+o.value<=m)});
      secs.forEach(function(s,i){
        var hit=[].filter.call(s.querySelectorAll('.card'),function(c){var ok=(!m||(c.dataset.p&&+c.dataset.p>=m))&&(!p||(c.dataset.p&&+c.dataset.p<=p))&&(!r||(c.dataset.r&&+c.dataset.r>=r))&&(!k||c.dataset.k===k||(k==='any'&&(c.dataset.k==='flat'||c.dataset.k==='mech')));c.hidden=!ok;return ok}),n=hit.length;
        sum+=n;s.hidden=!n;
        nav[i].hidden=!n;
        // 手機上一區超過 8 間時先放 6 間，其餘按了再展開
        var b=s.querySelector('.lmore'),fold=phone.matches&&n>KEEP+2&&!open[s.id];
        if(fold){hit.slice(KEEP).forEach(function(c){c.hidden=true});
          if(!b){b=document.createElement('button');b.type='button';b.className='btn lmore';s.appendChild(b);
            b.onclick=function(){open[s.id]=1;try{sessionStorage.setItem('lfopen',JSON.stringify(open))}catch(e){}
              var first=[].filter.call(s.querySelectorAll('.card'),function(c){return !c.hidden}).length;draw();
              var v=[].filter.call(s.querySelectorAll('.card'),function(c){return !c.hidden})[first];if(v)v.querySelector('a').focus({preventScroll:true})}}
          b.textContent='看'+s.dataset.g.replace('台中市','')+'其他 '+(n-KEEP)+' 間'}
        else if(b)b.remove();
      });
      $('lfn').textContent=on?'符合 '+sum+' 間':'';$('lfx').hidden=!on;$('lf0').hidden=!!sum;
    };
    var save=function(){var q=[];if(N.value)q.push('min='+N.value);if(P.value)q.push('max='+P.value);if(R.value)q.push('room='+R.value);if(K.value)q.push('park='+K.value);
      history.replaceState(null,'',location.pathname+(q.length?'?'+q.join('&'):''));draw()};
    var u=new URLSearchParams(location.search);[[N,'min'],[P,'max'],[R,'room'],[K,'park']].forEach(function(x){x[0].value=u.get(x[1])||'';if(!x[0].value)x[0].value=''});if(+N.value&&+P.value&&+N.value>=+P.value)N.value='';
    N.onchange=P.onchange=R.onchange=K.onchange=save;lf.onsubmit=function(e){e.preventDefault()};
    $('lfx').onclick=function(){N.value=P.value=R.value=K.value='';save();var t=document.querySelector('.allh');t.tabIndex=-1;t.focus({preventScroll:true})};
    // 有篩選條件時，行政區按鈕只捲動，不重新載入
    nav.forEach(function(a,i){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();var h=secs[i].querySelector('h2');secs[i].scrollIntoView();h.tabIndex=-1;h.focus({preventScroll:true})})});
    if(phone.addEventListener)phone.addEventListener('change',draw);
    addEventListener('pageshow',function(e){if(e.persisted)draw()});
    draw();
  }
})();
