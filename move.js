// 舊網址（8rianw.github.io/yuwei-home）自動轉到新網址的同一頁；後台不載入這支，不受影響
(function(){
  var l=window.location;
  if(l.hostname!=='8rianw.github.io')return;
  l.replace('https://8whome.pages.dev'+(l.pathname.replace(/^\/yuwei-home(?=\/|$)/,'')||'/')+l.search+l.hash);
})();
