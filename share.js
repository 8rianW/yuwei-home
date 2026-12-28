// 分享選單：物件頁與名片共用（Instagram 限時動態圖、Threads、LINE、Facebook、複製連結）
(function(){
  var FIRM='凱安不動產開發有限公司',SHOP='住商不動產 台中屯區加盟店',LIC=['中市地價二字第1110027908號','（107）中市經紀字第01220號','（115）登字第505876號'];
  // 廣告依法要寫經紀業名稱、標明加盟店（經紀業管理條例第 21 條、施行細則第 22 條）；每一種分享文字都帶這一段
  var LAW='【不動產經紀資訊】\n經紀業：'+FIRM+'\n'+SHOP+'\n'+LIC[0]+'\n經紀人：'+LIC[1]+'\n營業員：王昱韋'+LIC[2]+'\n電話：0970-819815';
  var d,cur,files={},busy=0;
  var phone=window.matchMedia('(pointer:coarse)').matches,ua=navigator.userAgent;
  var inapp=/ Line\/|FBAN|FBAV|Instagram|Barcelona/i.test(ua); // 在這些 App 裡開網頁時，不能直接下載檔案
  var q=function(s){return d.querySelector(s)};
  // 先用當下就完成的複製：接著開新分頁時也不會失敗
  var copy=function(s){var t=document.createElement('textarea'),a=document.activeElement,ok=false;t.value=s;t.readOnly=true;t.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';(d||document.body).appendChild(t);t.focus({preventScroll:true});t.select();t.setSelectionRange(0,s.length);try{ok=document.execCommand('copy')}catch(e){}t.remove();if(a&&a.focus)a.focus({preventScroll:true});
    if(ok)return Promise.resolve();try{return navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()}catch(e){return Promise.reject(e)}};
  var txt=function(e){return e?e.textContent.replace(/\s+/g,' ').trim():''};

  function item(b){
    var r=b.closest('section')||document,sp={},t=txt(r.querySelector('.head h1,.head h2,.head h3')),k=txt(r.querySelector('.head .kick')).split(' · ');
    r.querySelectorAll('.specs>div').forEach(function(x){sp[txt(x.querySelector('span'))]=txt(x.querySelector('b'))});
    // 標題像「太平區｜協勝詠心｜2房2廳1衛」時，只留中間的名稱當大標
    var seg=t.split('｜').map(function(x){return x.trim()}).filter(Boolean),main=seg.filter(function(x){return !/[區市鄉鎮]$/.test(x)&&!/\d+\s*房/.test(x)});
    var ping=Object.keys(sp).filter(function(x){return /坪數/.test(x)})[0];
    var pr=/^([\d,.]+)\s*萬/.exec(txt(r.querySelector('.head .price')));
    return{url:b.dataset.url,name:seg.length>1&&main.length?main.join(' '):t,place:[k[0],k[k.length-1]].filter(function(x,i,a){return x&&a.indexOf(x)===i}).join('・'),price:sp['總價']||(pr?pr[1]+' 萬':''),
      specs:[sp['格局'],ping&&sp[ping],sp['屋齡']&&'屋齡 '+sp['屋齡']].filter(Boolean),
      photos:[].map.call(r.querySelectorAll('#gal img'),function(x){return x.dataset.o||x.src}),at:Math.max(0,(+txt(r.querySelector('#gcur'))||1)-1)};
  }
  var card=function(b){return{card:1,url:b.dataset.url||new URL('card.html?p=2',document.baseURI).href,name:'王昱韋',place:'不動產顧問｜'+SHOP,photos:[new URL('me.jpg',document.baseURI).href],at:0}};
  var words=function(c){return (c.card?'王昱韋｜不動產顧問\n聊房市、聊生活、說真話。':[c.name,[c.place].concat(c.specs).filter(Boolean).join('・'),c.price&&'總價 '+c.price].filter(Boolean).join('\n'))+'\n\n'+LAW};
  var full=function(c){return words(c)+'\n\n'+c.url};

  // ---- 限時動態圖（1080×1920）：照片整張放、不裁切，浮水印會完整保留 ----
  function load(u){
    // 用另一個網址重新讀一次照片，避免拿到瀏覽器先前存的、不能合成的版本
    return new Promise(function(ok,no){var i=new Image();if(new URL(u).origin!==location.origin){i.crossOrigin='anonymous';u+=(u.indexOf('?')<0?'?':'&')+'share=1'}i.onload=function(){ok(i)};i.onerror=no;i.src=u});
  }
  function lines(x,s,w){var o=[],l='';(s.match(/[\w.,'\/-]+\s*|./g)||[]).forEach(function(c){if(l&&x.measureText(l+c).width>w){o.push(l.trim());l=c}else l+=c});if(l.trim())o.push(l.trim());return o}
  function draw(c,k){
    var W=1080,H=1920,M=84,SE='"Noto Serif TC","Songti TC",serif',SA='"PingFang TC","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif',NU='"Playfair Display","Cormorant Garamond",serif';
    var fonts=document.fonts?Promise.all([document.fonts.load('400 80px "Noto Serif TC"',c.name+'昱韋嚴選好宅聊房市、生活說真話。萬'),document.fonts.load('400 80px "Playfair Display"','0123456789')]).catch(function(){}):0;
    return Promise.all([load(new URL('bg.jpg?v=20261222b',document.baseURI).href),load(c.photos[k]),load(new URL('logo.png?v=20261222',document.baseURI).href),load(new URL('logo-glow.webp',document.baseURI).href),fonts]).then(function(r){
      var cv=document.createElement('canvas'),x=cv.getContext('2d'),bg=r[0],p=r[1],lg=r[2];cv.width=W;cv.height=H;
      var s=Math.max(W/bg.width,H/bg.height);x.drawImage(bg,(W-bg.width*s)/2,(H-bg.height*s)/2,bg.width*s,bg.height*s);x.fillStyle='rgba(13,18,15,.62)';x.fillRect(0,0,W,H);
      var put=function(t,y,f,col,sp){x.font=f;x.fillStyle=col;try{x.letterSpacing=(sp||0)+'px'}catch(e){}x.fillText(t,M,y)};
      // 標誌和背後的間接光（和開場動畫同一道光）
      var mark=function(X,Y,w){var h=w*lg.height/lg.width,gw=w*2.198,gh=w*2.349;x.drawImage(r[3],X-(gw-w)/2,Y-(gh-h)/2,gw,gh);x.drawImage(lg,X,Y,w,h)};
      var GO='#e3c38f',INK='#ece7dc',MU='#cfcdb9',y;
      if(c.card){
        var sw=p.width,sh=Math.min(p.height,sw*1.08);x.drawImage(p,0,0,sw,sh,0,0,W,W*sh/sw);y=W*sh/sw;
        mark(W-M-92,y+72,92);
        put('王昱韋',y+172,'400 116px '+SE,INK,18);put('不動產顧問',y+252,'400 38px '+SA,MU,2);put('住商不動產 台中屯區加盟店',y+308,'400 38px '+SA,MU,2);
        put('聊房市、聊生活、說真話。',y+410,'400 48px '+SE,GO,4);
        put('0970-819815',y+508,'400 54px '+NU,INK,1);x.font='400 34px '+SA;put('LINE　brian541',y+568,'400 36px '+SA,INK,1);
        put(FIRM+'　'+LIC[0],y+636,'400 26px '+SA,MU,0);put('經紀人'+LIC[1]+'　營業員'+LIC[2],y+676,'400 26px '+SA,MU,0);return cv;
      }
      mark(M,190,64);x.font='400 38px '+SE;x.fillStyle=INK;try{x.letterSpacing='6px'}catch(e){}x.fillText('昱韋嚴選好宅',M+88,244);
      var a=p.width/p.height,w=W,h=W/a;if(h>820){h=820;w=h*a}
      x.drawImage(p,w<W?M:0,320,w,h);y=320+h;
      put(c.place,y+88,'400 34px '+SA,GO,2);
      x.font='400 76px '+SE;try{x.letterSpacing='4px'}catch(e){}var ls=lines(x,c.name,W-M*2);if(ls.length>2){ls=ls.slice(0,2);ls[1]=ls[1].slice(0,-1)+'…'}
      y+=190;ls.forEach(function(l,i){put(l,y+i*98,'400 76px '+SE,INK,4)});y+=(ls.length-1)*98;
      if(c.price){var m=/^([\d,.]+)\s*(.*)$/.exec(c.price);y+=128;if(m){put(m[1],y,'400 100px '+NU,GO,0);var nx=M+x.measureText(m[1]).width+18;x.font='400 42px '+SA;x.fillText(m[2],nx,y)}else put(c.price,y,'400 64px '+SE,GO,2)}
      if(c.specs.length){x.font='400 38px '+SA;try{x.letterSpacing='1px'}catch(e){}lines(x,c.specs.join('　'),W-M*2).slice(0,2).forEach(function(l,i){put(l,y+=i?54:82,'400 38px '+SA,INK,1)})}
      y=Math.max(y+72,1660);put('王昱韋｜'+SHOP+'　'+FIRM,y,'400 28px '+SA,MU,0);put('經紀業 '+LIC[0]+'　營業員'+LIC[2],y+40,'400 24px '+SA,MU,0);put('經紀人'+LIC[1],y+76,'400 24px '+SA,MU,0);
      return cv;
    });
  }

  // ---- 選單 ----
  function build(){
    d=document.createElement('dialog');d.className='askd shd';d.setAttribute('aria-labelledby','shT');
    d.innerHTML='<h2 id="shT"></h2><div class="shm"><button type="button" data-to="ig">Instagram 限時動態</button><button type="button" data-to="th">Threads</button><button type="button" data-to="line">LINE</button><button type="button" data-to="fb">Facebook</button><button type="button" data-to="copy">複製文字與連結</button>'+(navigator.share?'<button type="button" data-to="more">其他 App</button>':'')+'</div>'
      +'<div class="shi" hidden><div class="shp"><img alt="要分享的限時動態圖片"></div><div class="sht"><p class="shs" role="status"></p><p class="small shh"></p><div class="askact"><button class="btn pri" type="button" data-to="go"></button><button class="btn" type="button" data-to="next">換一張照片</button></div><button class="linkbtn" type="button" data-to="back">← 其他分享方式</button></div></div>'
      +'<div class="shf" hidden><p class="askst">Facebook 不能自動帶入文字，請複製後貼上。</p><textarea rows="9" readonly aria-label="要貼上的文字"></textarea><p class="small">打開後，在貼文框貼上再發布。</p><div class="askact"><button class="btn pri" type="button" data-to="fbgo">複製文字，打開 Facebook</button></div><button class="linkbtn" type="button" data-to="back">← 其他分享方式</button></div>'
      +'<button class="askx" type="button" data-to="x" aria-label="關閉">✕</button>';
    document.body.appendChild(d);
    d.addEventListener('click',function(e){if(e.target===d){d.close();return}var b=e.target.closest('[data-to]');if(b)act(b.dataset.to,b)});
  }
  var win=function(u){window.open(u,'_blank','noopener')};
  function view(m){q('.shm').hidden=!!m;q('.shi').hidden=m!=='ig';q('.shf').hidden=m!=='fb';q('#shT').textContent=m==='ig'?'傳到 Instagram':m==='fb'?'傳到 Facebook':cur.card?'分享我的名片':'分享這間'}
  function make(){
    var me=++busy,key=cur.url+'|'+cur.at,go=q('[data-to=go]'),im=q('.shp img');
    go.disabled=true;im.removeAttribute('src');q('.shp').classList.add('wait');q('.shs').textContent='圖片準備中…';q('.shh').textContent='';go.hidden=inapp&&!canFile();go.textContent=canFile()?'選擇 Instagram':'下載圖片';
    q('[data-to=next]').hidden=cur.photos.length<2;
    (files[key]?Promise.resolve(files[key]):draw(cur,cur.at).then(function(cv){return new Promise(function(ok,no){cv.toBlob(function(b){if(!b)return no();files[key]={src:cv.toDataURL('image/jpeg',.9),file:new File([b],'8whome-story.jpg',{type:'image/jpeg'})};ok(files[key])},'image/jpeg',.92)})})).then(function(f){
      if(me!==busy)return;im.src=f.src;q('.shp').classList.remove('wait');go.disabled=false;cur.file=f.file;
      if(canFile()){q('.shs').textContent='按下按鈕，選 Instagram 的限時動態。';q('.shh').textContent='網址會一起複製好。在限時動態加上「連結」貼紙、貼上網址，看的人就能點進來。'}
      else if(inapp){q('.shs').textContent='長按圖片存到手機，再到 Instagram 發限時動態。';q('.shh').textContent='用 Safari 或 Chrome 打開這個網頁，就能直接傳過去。'}
      else{q('.shs').textContent='下載圖片，再到 Instagram 發布。';q('.shh').textContent='網址會一起複製好，可以貼在限時動態的「連結」貼紙。用手機打開這一頁，能直接傳到 Instagram。'}
    }).catch(function(){if(me!==busy)return;q('.shp').classList.remove('wait');q('.shs').textContent='圖片沒有做出來，請檢查網路後再試一次。';go.disabled=true});
  }
  var canFile=function(){try{return phone&&!!navigator.canShare&&navigator.canShare({files:[new File([''],'a.jpg',{type:'image/jpeg'})]})}catch(e){return false}};
  function act(to,b){
    var u=cur.url,E=encodeURIComponent;
    if(to==='x')return d.close();
    if(to==='ig'){view('ig');make();return}
    if(to==='back'){busy++;view(false);return}
    if(to==='next'){cur.at=(cur.at+1)%cur.photos.length;make();return}
    if(to==='th')win('https://www.threads.com/intent/post?text='+E(words(cur))+'&url='+E(u));
    if(to==='line')win(phone?'https://line.me/R/share?text='+E(full(cur)):'https://social-plugins.line.me/lineit/share?url='+E(u)+'&text='+E(words(cur)));
    if(to==='fb'){q('.shf textarea').value=words(cur);view('fb');return}
    if(to==='fbgo'){copy(words(cur)).catch(function(){});win('https://www.facebook.com/sharer/sharer.php?u='+E(u))}
    if(to==='more')navigator.share({title:cur.name,text:words(cur),url:u}).catch(function(){});
    if(to==='copy')copy(full(cur)).then(function(){b.textContent='已複製';setTimeout(function(){b.textContent='複製文字與連結'},1800)},function(){window.prompt('長按複製下面的文字',full(cur))});
    if(to==='go'&&cur.file){copy(u).catch(function(){});
      if(canFile())navigator.share({files:[cur.file]}).catch(function(){});
      else{var a=document.createElement('a'),o=URL.createObjectURL(cur.file);a.href=o;a.download=cur.file.name;a.click();setTimeout(function(){URL.revokeObjectURL(o)},9000);q('.shs').textContent='圖片已下載，網址也複製好了。'}}
  }
  document.addEventListener('click',function(e){var b=e.target.closest('[data-share]');if(!b)return;if(!d)build();cur=b.dataset.share==='card'?card(b):item(b);view(false);d.showModal()});
})();
