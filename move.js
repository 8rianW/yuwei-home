// 舊網址（8rianw.github.io/yuwei-home、8whome.pages.dev）自動轉到 8whome.com 的同一頁；後台不載入這支，不受影響
(function(){
  var l=window.location,p=l.pathname;
  if(l.hostname==='8rianw.github.io')p=p.replace(/^\/yuwei-home(?=\/|$)/,'')||'/';
  else if(l.hostname!=='8whome.pages.dev')return;
  l.replace('https://8whome.com'+p+l.search+l.hash);
})();
