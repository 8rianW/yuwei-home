// 物件介紹分段：認得 AI 常用的各種標題寫法（【】、##、**、標題：、數字編號、表情符號），分成網站要的段落
// 前台 index.html 與後台共用；tools/build_pages.py 有同一套規則（parse_intro），改這裡也要改那裡
(function(){
  var K=[['一句話重點',['一句話重點','一句話介紹','一句話總結','一句話','本案重點','物件重點','重點摘要','重點']],
    ['物件特色',['物件特色','物件亮點','房屋特色','本案特色','本案亮點','特色亮點','屋況特色','物件介紹','房屋介紹','特色','亮點']],
    ['生活機能',['周邊生活機能','交通與生活機能','生活機能與交通','生活與交通','生活機能','周邊機能','周邊環境','環境機能','交通機能','地段機能','地段與生活機能','生活圈','周邊配套']],
    ['適合誰',['適合什麼樣的人','適合哪些人','適合誰住','適合誰','誰適合','適合對象','適合族群','適合客群','適合的人','推薦給誰','推薦給','推薦對象']],
    ['昱韋說真話',['昱韋說真話','昱韋的真心話','昱韋真心話','昱韋老實說','昱韋提醒','說真話','真心話','老實說','需要留意的地方','需要注意的地方','要注意的地方','需要留意','注意事項','貼心提醒','優缺點分析','缺點']]];
  var M={},A=[];K.forEach(function(k){k[1].forEach(function(n){M[n]=k[0];A.push(n)})});A.sort(function(a,b){return b.length-a.length});
  var EMO=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{E0020}-\u{E007F}\u{FE0F}\u{20E3}\u{200D}]/gu;
  var INL=new RegExp('^(?:[【\\[［〔《](' + A.join('|') + ')[】\\]］〕》]\\s*[：:｜|]?|(' + A.join('|') + ')\\s*[：:｜|])\\s*(.+)$');
  function parse(t){
    var secs=[[null,[]]],last=function(){return secs[secs.length-1]};
    var open=function(h){var s=secs.filter(function(x){return x[0]===h})[0];if(s){secs.splice(secs.indexOf(s),1);secs.push(s)}else secs.push([h,[]])};
    String(t||'').replace(/\r/g,'').split('\n').forEach(function(raw){
      var emo=raw.search(EMO)===0;EMO.lastIndex=0;
      var s=raw.replace(/([0-9])\uFE0F?\u20E3/g,'$1.').replace(EMO,'').trim(),md=/^#{1,6}\s+/.test(s),bold=/^(\*\*|__).+(\*\*|__)[：:]?$/.test(s);
      s=s.replace(/^#{1,6}\s+/,'').replace(/^>\s*/,'').replace(/\*\*|__|`/g,'').trim();
      if(!s||/^[\s\-—–─━═_=~＝*•·・.。]+$/.test(s)||/^(#[^\s#]+\s*)+$/.test(s))return;
      var li=/^(?:[・·•‧▪■□●○◆◇►▶→]\s*|[-*+–]\s+)/.exec(s);if(li)s=s.slice(li[0].length).trim();
      var num=!li&&/^(?:\d{1,2}|[一二三四五六七八九十]{1,2})\s*[、.．)）]\s*(?=\D)/.exec(s),bare=num?s.slice(num[0].length):s;
      var box=/^[【\[［〔《]\s*([^】\]］〕》]{1,12})\s*[】\]］〕》][：:]?$/.exec(bare),name=(box?box[1]:bare).replace(/[：:]$/,'').trim();
      if(!li||box){
        if(M[name]){open(M[name]);return}
        if(box||((md||bold)&&name.length<=12&&!/[，。！？,]/.test(name))){open(name);return}
        var m=INL.exec(bare);if(m){open(M[m[1]||m[2]]);last()[1].push(m[3].trim());return}
      }
      if(!last()[0]&&/^(好的|當然|沒問題)[，,！!]|^以下(是|為).*(文案|介紹|內容|版本)/.test(s))return;
      if(num)s=bare;
      last()[1].push((li||num||(emo&&(last()[0]?last()[0]!=='一句話重點':last()[1].length))?'・':'')+s);
    });
    // 沒寫標題的開頭：第一句短的當重點，其餘歸到「物件特色」
    var h=secs.shift()[1],has=function(n){return secs.some(function(x){return x[0]===n})};
    if(h.length){var add=[];
      if(!has('一句話重點')&&h[0][0]!=='・'&&h[0].length<=60&&(h.length>1||secs.length))add.push(['一句話重點',[h.shift()]]);
      if(h.length){var f=secs.filter(function(x){return x[0]==='物件特色'})[0];if(f)f[1]=h.concat(f[1]);else add.push(['物件特色',h])}
      secs=add.concat(secs)}
    return secs.filter(function(x){return x[1].length});
  }
  window.INTRO={parse:parse,names:K.map(function(k){return k[0]}),text:function(t){return parse(t).map(function(s){return'【'+s[0]+'】\n'+s[1].join('\n')}).join('\n')}};
})();
