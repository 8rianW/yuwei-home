#!/usr/bin/env python3
"""讀取後台公開的物件資料，產生每間物件的獨立網頁、全部物件清單、網站地圖與 404 頁。
用法：在網站根目錄執行  python3 tools/build_pages.py
換網址時要改：下面的 SITE、index.html 與 card.html 裡的網址、move.js（舊網址轉址）、robots.txt。
404.html 用 /yuwei-home/move.js 載入轉址程式，新網址靠 _redirects 對應過去。"""
import datetime, html, json, math, re, sys, urllib.parse, urllib.request
from pathlib import Path

SITE = 'https://8whome.com/'
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'house'
VER = '19'
HJS = '19'   # house.js 改了內容就加一（看過的人會留 30 天）
FIRST, LAZY = 'loading="eager" fetchpriority="high"', 'loading="lazy"'  # 物件照片：第一張優先載，其餘滑到才載
esc = lambda v: html.escape(str('' if v is None else v), quote=True)
idx = (ROOT / 'index.html').read_text(encoding='utf-8')
cfg = (ROOT / 'config.js').read_text(encoding='utf-8')
API = re.search(r"url:\s*'([^']+)'", cfg).group(1)
KEY = re.search(r"anonKey:\s*'([^']+)'", cfg).group(1)
JS = lambda name: re.search(r"const %s='((?:[^'\\]|\\.)*)'" % name, idx).group(1).replace('\\n', '\n')
LINE_URL, NOTE = JS('LINE_URL'), JS('NOTE')
THEME = re.search(r'theme\.css\?v=\w+', idx).group(0)
THEMEJS = re.search(r'theme\.js\?v=\w+', idx).group(0)
BACK = (re.search(r'back\.js\?v=\w+', idx) or ['back.js?v=1'])[0]
SHARE = re.search(r'share\.js\?v=\w+', idx).group(0)
FONTS = '\n'.join(re.findall(r'<link (?:rel="preconnect"[^>]*|href="https://fonts[^>]*)>', idx))


HAVE = set(urllib.parse.unquote(re.search(r'Noto\+Serif\+TC[^"]*?text=([^"&]+)', FONTS).group(1)))


def glyphs(body):
    """標題字型只含常用字；這一頁的標題若有沒準備的字，另外補抓"""
    t = ''.join(re.findall(r'<(?:h[1-3]|b|strong|span class="(?:seg|ld(?: pl)?)")(?: [^>]*)?>([^<]+)', body))
    m = ''.join(sorted({c for c in html.unescape(t) if '\u2fff' < c < '\ud800' and c not in HAVE}))
    return f'\n<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap&text={m}" rel="stylesheet">' if m else ''


def cut(a, b):
    i = idx.index(a)
    return idx[i:idx.index(b, i) + len(b)]


def fetch(table):
    r = urllib.request.Request(f'{API}/rest/v1/{table}?select=*', headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
    with urllib.request.urlopen(r, timeout=30) as f:
        return json.load(f)


# ---- 與 index.html 相同的顯示規則 ----
EMO = re.compile('[\U0001F300-\U0001FAFF\u2600-\u27BF]')


def nf(x, d=1):
    x = math.floor(x * 10 ** d + .5) / 10 ** d
    s = f'{x:,.{d}f}'
    return s.rstrip('0').rstrip('.') if '.' in s else s


DD = lambda d: d if d and d != '其他' else ''
INAREA = lambda l: not re.search('[縣市]', l['district'] or '') or bool(re.match('[台臺]中', l['district'] or ''))
LAND = lambda l: l['type'] == '土地'
LP = lambda l: l['landPing'] or l['ping']
AREAS = lambda l: [re.sub('商圈$', '', x.strip()) for x in re.split('[、,，/／;；]+', l.get('area') or '') if x.strip()]


def disp(l):
    t = (l['title'] or '').strip()
    if EMO.search(t) or len(t) > 34:
        return '｜'.join(x for x in [DD(l['district']), l['community'] or l['type'], l['layout']] if x) or EMO.sub('', t)[:30]
    a = t.split('｜')
    for i in range(1, len(a)):
        m = re.match(r'(\S{1,3}?[市區鄉鎮])', a[i])
        if m and m.group(1) in a[0] and len(a[i]) > len(m.group(1)):
            a[i] = a[i][len(m.group(1)):]
    return '｜'.join(x for x in a if x and x != '其他')


def place(l):
    d = DD(l['district'])
    if not d or re.search('[縣市]', d):
        return d
    return '台中市' + (d if re.search('[區鄉鎮]$', d) else d + '區')


# 地區買房頁：網址固定，不可改名。物件滿 4 間才產生；產生過的就一直保留，搜尋引擎記住的網址才不會失效
SLUG = {'中區': 'central', '東區': 'east', '南區': 'south', '西區': 'west', '北區': 'north', '西屯區': 'xitun', '南屯區': 'nantun', '北屯區': 'beitun', '太平區': 'taiping', '大里區': 'dali',
        '霧峰區': 'wufeng', '烏日區': 'wuri', '豐原區': 'fengyuan', '潭子區': 'tanzi', '大雅區': 'daya', '神岡區': 'shengang', '沙鹿區': 'shalu', '龍井區': 'longjing', '大肚區': 'dadu', '清水區': 'qingshui', '梧棲區': 'wuqi'}
AREAP = {}
# 有寫介紹的商圈
GUIDE = {('台中市太平區', '樹孝'): 'house/shuxiao/'}


def pkok(l):
    """車位價和坪數都有才一起扣；缺一個就用含車位單價"""
    return (l['parkPrice'] or 0) > 0 and (l['ping'] or 0) > (l['parkPing'] or 0) > 0


def uinc(l):
    return not LAND(l) and bool(l['parking']) and l['parking'] != '無車位' and not pkok(l)


def pkt(l):
    """車位條件，和 index.html 的 PKT 相同"""
    p = l['parking']
    return '' if LAND(l) or not p else 'no' if p == '無車位' else 'mech' if '機械' in p else 'flat'


def unit(l):
    if LAND(l):
        return l['price'] / LP(l) if l['price'] and LP(l) else None
    if not (l['price'] and l['ping']):
        return None
    return (l['price'] - l['parkPrice']) / (l['ping'] - l['parkPing']) if pkok(l) else l['price'] / l['ping']


price = lambda l: nf(l['price'], 2) + ' 萬' if l['price'] is not None else '價格洽詢'

def pchg(l, big=False):
    """降價／漲價。was 是後台的委託價（原開價），和現在開價不同時資料庫才會給。和 index.html 的 pchg 相同。"""
    w = l.get('was') or 0
    d = round(l['price'] - w, 2) if l['price'] is not None and w else 0
    if not d:
        return ''
    dn = d < 0
    s, k = f'{"降" if dn else "漲"} {nf(abs(d), 2)} 萬', 'dn' if dn else 'up'
    if big:
        return (f'<p class="pc pcl {k}"><span>原開價 <i>{nf(w, 2)}</i> 萬</span><svg viewBox="0 0 96 36" preserveAspectRatio="none" aria-hidden="true">'
                f'<path pathLength="1" d="{"M0 2H32V18H64V34H96" if dn else "M0 34H32V18H64V2H96"}"/></svg><b>{s[0]} <i>{nf(abs(d), 2)}</i> 萬</b></p>')
    return f'<span class="pc {k}"><svg viewBox="0 0 26 18" aria-hidden="true"><path d="{"M1 2H9V9H17V16H25" if dn else "M1 16H9V9H17V2H25"}"/></svg>{s}</span>'


price_html = lambda l: nf(l['price'], 2) + '<small>萬</small>' if l['price'] is not None else '價格洽詢'
seg = lambda t: ''.join(f'<span class="seg">{esc(x)}{"<i>｜</i>" if i < t.count("｜") else ""}</span>' for i, x in enumerate(t.split('｜')))
photo = lambda p: 'photo/' + '/'.join(urllib.parse.quote(x, safe='') for x in p.split('/'))
thumb = lambda p: photo(re.sub(r'([^/]+)$', r't_\1', p))
url = lambda l: f'house/{l["id"]}/'
road = lambda l: l['road'] if l.get('road') and l['road'] not in disp(l) else ''


TP = ' class="tp"'


# 欄位長字串指定換行處，與 index.html 的 brk 同一套
def brk(v):
    v = esc(v)
    if '＋' in v:
        return re.sub('＋[^＋]+', r'<em>\g<0></em>', v)
    if len(v) > 10:
        v = re.sub(r'(衛)([0-9]+陽台)$', r'\1<em>\2</em>', v)
        v = re.sub(r'([^0-9.,/])([0-9]+/[0-9]+)$', r'\1<em>\2</em>', v)
    return v


def specs(l):
    u = unit(l)
    if LAND(l):
        r = [('總價', price(l)), ('土地單價', u and nf(u) + ' 萬/坪'), ('地坪', LP(l) and nf(LP(l)) + ' 坪'), ('路段', l.get('road')), ('商圈', '、'.join(AREAS(l))),
             ('使用分區', l['zoning']), ('臨路寬度', l['roadWidth'] and nf(l['roadWidth']) + ' 米'), ('面寬', l['frontage'] and nf(l['frontage']) + ' 米')]
    else:
        r = [('總價', price(l)), ('類型', l['type']), ('單價（含車位）' if uinc(l) else '單價（扣車位）' if pkok(l) else '單價', u and nf(u) + ' 萬/坪'), ('權狀坪數', l['ping'] and nf(l['ping']) + ' 坪'),
             ('主建物', l['mainPing'] and nf(l['mainPing']) + ' 坪'), ('路段', l.get('road')), ('商圈', '、'.join(AREAS(l))), ('格局', l['layout']), ('樓層', l['floorLabel']),
             ('屋齡', l['age'] is not None and nf(l['age']) + ' 年'), ('車位', l['parking']), ('管理費', l['fee'] and nf(l['fee'], 0) + ' 元/月'), ('社區戶數', l['units'] and nf(l['units'], 0) + ' 戶')]
    return ''.join(f'<div{TP if k == "總價" else ""}><span>{esc(k)}</span><b>{brk(v)}</b></div>' for k, v in r if v)


# 介紹分段：與 intro.js 同一套規則，認得 AI 常用的各種標題寫法；改這裡也要改那裡
SECN = [['一句話重點',['一句話重點','一句話介紹','一句話總結','一句話','本案重點','物件重點','重點摘要','重點']],
     ['物件特色',['物件特色','物件亮點','房屋特色','本案特色','本案亮點','特色亮點','屋況特色','物件介紹','房屋介紹','特色','亮點']],
     ['生活機能',['周邊生活機能','交通與生活機能','生活機能與交通','生活與交通','生活機能','周邊機能','周邊環境','環境機能','交通機能','地段機能','地段與生活機能','生活圈','周邊配套']],
     ['適合誰',['適合什麼樣的人','適合哪些人','適合誰住','適合誰','誰適合','適合對象','適合族群','適合客群','適合的人','推薦給誰','推薦給','推薦對象']],
     ['昱韋說真話',['昱韋說真話','昱韋的真心話','昱韋真心話','昱韋老實說','昱韋提醒','說真話','真心話','老實說','需要留意的地方','需要注意的地方','要注意的地方','需要留意','注意事項','貼心提醒','優缺點分析','缺點']]]
SECM = {n: k for k, ns in SECN for n in ns}
_ALT = '|'.join(sorted(SECM, key=len, reverse=True))
EMO2 = re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\U000E0020-\U000E007F\uFE0F\u20E3\u200D]')
INL = re.compile(rf'^(?:[【\[［〔《]({_ALT})[】\]］〕》]\s*[：:｜|]?|({_ALT})\s*[：:｜|])\s*(.+)$')


def parse_intro(t):
    secs = [[None, []]]

    def start(h):
        s = next((x for x in secs if x[0] == h), None)
        if s:
            secs.remove(s)
        secs.append(s or [h, []])
    for raw in str(t or '').replace('\r', '').split('\n'):
        emo = bool(EMO2.match(raw))
        s = EMO2.sub('', re.sub('([0-9])\uFE0F?\u20E3', r'\1.', raw)).strip()
        md, bold = re.match(r'#{1,6}\s+', s), re.fullmatch(r'(\*\*|__).+(\*\*|__)[：:]?', s)
        s = re.sub(r'\*\*|__|`', '', re.sub(r'^>\s*', '', re.sub(r'^#{1,6}\s+', '', s))).strip()
        if not s or re.fullmatch(r'[\s\-—–─━═_=~＝*•·・.。]+', s) or re.fullmatch(r'(#[^\s#]+\s*)+', s):
            continue
        li = re.match(r'(?:[・·•‧▪■□●○◆◇►▶→]\s*|[-*+–]\s+)', s)
        if li:
            s = s[li.end():].strip()
        num = None if li else re.match(r'(?:[0-9]{1,2}|[一二三四五六七八九十]{1,2})\s*[、.．)）]\s*(?=[^0-9])', s)
        bare = s[num.end():] if num else s
        box = re.fullmatch(r'[【\[［〔《]\s*([^】\]］〕》]{1,12})\s*[】\]］〕》][：:]?', bare)
        name = re.sub('[：:]$', '', box.group(1) if box else bare).strip()
        if not li or box:
            if name in SECM:
                start(SECM[name])
                continue
            if box or ((md or bold) and len(name) <= 12 and not re.search('[，。！？,]', name)):
                start(name)
                continue
            m = INL.match(bare)
            if m:
                start(SECM[m.group(1) or m.group(2)])
                secs[-1][1].append(m.group(3).strip())
                continue
        if not secs[-1][0] and re.search('^(好的|當然|沒問題)[，,！!]|^以下(是|為).*(文案|介紹|內容|版本)', s):
            continue
        if num:
            s = bare
        secs[-1][1].append(('・' if li or num or (emo and (secs[-1][0] != '一句話重點' if secs[-1][0] else secs[-1][1])) else '') + s)
    h = secs.pop(0)[1]
    if h:
        add = []
        if not any(x[0] == '一句話重點' for x in secs) and h[0][0] != '・' and len(h[0]) <= 60 and (len(h) > 1 or secs):
            add.append(['一句話重點', [h.pop(0)]])
        if h:
            f = next((x for x in secs if x[0] == '物件特色'), None)
            if f:
                f[1] = h + f[1]
            else:
                add.append(['物件特色', h])
        secs = add + secs
    return [x for x in secs if x[1]]


def intro(t):
    """每個段落包成一段；手機上重點和說真話直接看到，其他段落由 house.js 收合"""
    line = lambda h, x: f'<span{LI if x[0] == "・" else (LDP if re.match("原開價.*現降至", x) else LD) if "重點" in h else ""}>{esc(x)}</span>'
    return ''.join(f'<details class="is{" tr" if "真話" in h else " fold" if "重點" not in h else ""}" open><summary><h2 class="ih">{esc(h)}</h2></summary>{"".join(line(h, x) for x in b)}</details>' for h, b in parse_intro(t))


def summary(l):
    a = [f'{place(l)}{l["type"] or "物件"}出售']
    if l['community'] and l['community'] not in a[0]:
        a.append(l['community'])
    tr = AREAS(l)[:1]
    a += [x for x in [road(l), tr and tr[0] + '商圈' not in (l['intro'] or '')[:60] and tr[0] + '商圈', l['layout'], LAND(l) and LP(l) and f'地坪{nf(LP(l))}坪' or l['ping'] and f'權狀{nf(l["ping"])}坪',
                      l['age'] is not None and f'屋齡{nf(l["age"])}年', l['parking'] and l['parking'] != '無車位' and l['parking']] if x]
    s = '，'.join(a) + '，' + ('總價' + price(l).replace(' ', '') if l['price'] is not None else '價格洽詢') + '。'
    ps = parse_intro(l['intro'])
    body = [x.strip('・ ') for x in next((b for h, b in ps if '重點' in h), ps[0][1] if ps else [])]
    return (s + (body[0] if body else ''))[:150]


def rest_layout(l):
    """標題已寫「3房2廳2衛」時，卡片只補上沒寫到的部分（例如 2陽台）"""
    t, x = re.sub(r'\s', '', disp(l)), re.sub(r'\s', '', l['layout'] or '')
    m = re.match(r'\d+房(\d+廳)?(\d+衛)?', x)
    if not m or m.group(0) not in t:
        return l['layout']
    return '、'.join(y for y in re.split('[＋+、]', x[m.end():]) if y and y not in t)


PG, AG, LI, LD, LDP = ' class="pg"', ' class="ag"', ' class="li"', ' class="ld"', ' class="ld pl"'


# 專簽：物件名稱旁邊加一個「專」，和 index.html 的 exN 相同
EX = '<b class="zhuan" title="專任委託" aria-label="專任委託">專</b>'


def exn(h, l):
    if not l.get('excl'):
        return h
    p = h.split('</span>')
    p[1 if len(p) > 2 else 0] += EX
    return '</span>'.join(p)


def card(l, n):
    cv = (l['photos'] or [None])[0]
    facts = [LP(l) and '地坪 ' + nf(LP(l)) + ' 坪', l['zoning']] if LAND(l) else [rest_layout(l), l['ping'] and nf(l['ping']) + ' 坪', l['floorLabel'], l['age'] is not None and '屋齡 ' + nf(l['age']) + ' 年', l['parking']]
    said = re.sub(r'\s', '', disp(l))
    facts = [x for x in facts if x and re.sub(r'\s', '', x) not in said]
    ph = f'<div class="ph"><img src="{esc(thumb(cv))}" data-o="{esc(photo(cv))}" alt="{esc(disp(l))}" loading="lazy" decoding="async"></div>' if cv else '<div class="ph none" aria-hidden="true"></div>'
    body = ''.join('<span' + (PG if re.fullmatch('(地坪 )?[0-9.,]+ 坪', x) else AG if x.startswith('屋齡') else '') + f'>{esc(x)}</span>' for x in facts)
    pk = f' data-k="{pkt(l)}"' if pkt(l) else ''
    num = lambda k, v: f' data-{k}="{v:g}"' if v is not None else ''
    return (f'<article class="card"{num("p", l["price"])}{num("r", l["rooms"])}{pk}><a class="cardlink" href="{url(l)}" aria-label="{esc(disp(l))}，看詳情"></a>{ph}<div class="band"><div class="dist">{esc(" · ".join(x for x in [place(l), l["type"]] if x))}</div>'
            f'<div class="nm">{exn(seg(disp(l)), l)}</div><div class="price">{price_html(l)}{pchg(l)}</div></div><div class="body">{body}</div><div class="cardact"><span class="go">看詳情 →</span></div></article>')


FOOT = re.search(r"\$\('foot'\)\.innerHTML=`([\s\S]*?)`;", idx).group(1)
FOOT = FOOT.replace('${esc(NOTE)}', esc(NOTE)).replace('${new Date().getFullYear()}', str(datetime.date.today().year))
# 網站規劃設計的署名只放首頁；物件頁只留房子與聯絡方式
FOOT, _n = re.subn(r'<span><a class="fx-by"[^>]*>[^<]*</a></span>', '', FOOT)
assert _n == 1, '首頁頁尾找不到署名'
assert '${' not in FOOT, '頁尾有無法處理的內容'
DIALOG = cut('<dialog class="askd"', '</dialog>').replace('id="askL" href="#"', f'id="askL" href="{LINE_URL}"')
LB = '''<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="照片放大檢視" hidden><div class="lbstage"><img id="lbi" alt=""></div>
 <button class="lbb" id="lbx" type="button" aria-label="關閉">✕</button><button class="lbb" id="lbp" type="button" aria-label="上一張">←</button><button class="lbb" id="lbn" type="button" aria-label="下一張">→</button><span class="lbc" id="lbc"></span></div>'''
CSP = f"default-src 'self'; script-src 'self' https://static.cloudflareinsights.com/beacon.min.js/; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: {API}; connect-src 'self' {API}; object-src 'none'; base-uri 'self'; form-action 'none'"


# 分享到 LINE、Facebook 時的預覽文字：廣告要寫經紀業名稱並標明加盟店，放最前面才不會被截掉
LAWP = '住商不動產台中屯區加盟店・凱安不動產開發有限公司｜'


# 筆記：以後新增文章，在這裡加一行，再執行 tools/build_notes.py，目錄頁和網站地圖就會有
# (分類, 網址, 標題, 一句話, 小字, 圖)；分類照這裡出現的順序排，沒有文章的分類不會出現
NOTES = [
    ('買房', 'qingan/', '新青安，先看六項資格', '年齡、所得、台中房價上限，還有每個月要繳多少。', '依 2026 年 12 月 23 日的規定', 'stairs'),
    ('認識地區', 'house/shuxiao/', '太平樹孝商圈，適合住嗎？', '每天會用到的、看屋要注意的，還有適合誰。', '', 'pano/taiping/d2.webp?v=11'),
]
UPN = '<a class="back" href="notes/" data-up>← 筆記</a>'


def page(base, sec, path, title, desc, body, img=None, ld=None, robots=None, extra='', bk=''):   # bk：從這一頁進物件後，返回鍵寫「回到＿＿」
    img = (img if img.startswith('http') else SITE + img) if img else SITE + 'og.jpg?v=20261227'
    canon = '' if robots else f'<link rel="canonical" href="{SITE}{path}">\n<meta property="og:url" content="{SITE}{path}">\n'
    # 選單上亮起來的那一項：物件和找房頁是「找房」，NOTES 裡的文章是「筆記」
    at = '筆記' if path == 'notes/' or path in [n[1] for n in NOTES] else '找房' if path.startswith('house/') else ''
    on = lambda k: ' aria-current="true"' if k == at else ''
    ldj = ''.join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False).replace('<', '\\u003c') + '</script>\n' for x in ld or [])
    return f'''<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<base href="{base}">
<script src="{'/yuwei-home/' if robots else ''}move.js?v=2"></script>
<script src="{'/yuwei-home/' if robots else ''}{BACK}"></script>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
{f'<meta name="robots" content="{robots}">' if robots else ''}{canon}<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc if robots else LAWP + re.sub("王昱韋｜住商不動產台中屯區加盟店[^。]*。", "", desc))}">
<meta property="og:site_name" content="昱韋嚴選好宅">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_TW">
<meta property="og:image" content="{esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#232724">
<link rel="icon" href="favicon-96.png" sizes="96x96" type="image/png">
<link rel="icon" href="favicon-192.png" sizes="192x192" type="image/png">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
{FONTS}{glyphs(body)}
<link rel="stylesheet" href="house/site.css?v={VER}">
<link rel="stylesheet" href="{THEME}">
{ldj}</head>
<body data-sec="{sec}"{f' data-bk="{esc(bk)}"' if bk else ""}>
<header class="top">
 <div class="wrap bar"><a class="brand" href="./">昱韋嚴選好宅<small>8W Home</small></a>
  <nav aria-label="網站導覽"><a href="house/"{on("找房")}>找房</a><a href="./#tools">試算</a><a href="notes/"{on("筆記")}>筆記</a><a href="./#contact">聯絡</a><a class="navtel" href="tel:0970819815">0970-819815</a></nav></div>
</header>
<main><section id="{sec}" class="on"><div class="wrap">
{body}
</div></section></main>
<footer><div class="wrap" id="foot">{FOOT}</div></footer>
{extra}<div class="toast" id="toast" role="status"></div>
<script src="house/house.js?v={HJS}"></script>
<script src="{THEMEJS}"></script>
{f'<script src="{SHARE}"></script>' if sec == "detail" else ""}
</body>
</html>
'''


# 坐向：後台填了落地窗才有圖；只填大門就列在規格裡
DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北']
DSAY = ['光線柔和，|整天都穩定。', '早上有光，|下午不曬。', '早上最亮，|下午不曬。', '從早上|亮到中午。', '中午前後|最亮。', '從中午|亮到傍晚。', '下午最亮，|夏天留意西曬。', '傍晚有斜光，|夏天會曬。']
ORIV = '2'
ORIFONT = '<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap&text=' + urllib.parse.quote(''.join(sorted(set(''.join(DIRS + DSAY) + '坐朝') - {'|'}))) + '" rel="stylesheet">\n'


def orient(l):
    w, d = l.get('window_dir'), l.get('door_dir')
    if LAND(l) or (w not in DIRS and d not in DIRS):
        return ''
    if w not in DIRS:  # 只有大門：講坐向，不講採光
        k = DIRS.index(d)
        return (f'<div class="ori" data-d="{k}"><div class="ori-ot"><h2><span>坐{DIRS[(k + 4) % 8]}，</span><span>朝{d}。</span></h2>'
                f'<p class="ori-od"><span>大門朝<b>{d}</b></span></p><p class="ori-on">坐向以大門方向為準。採光看屋時一起確認。</p></div></div>')
    k = DIRS.index(w)
    dd = f' data-d="{DIRS.index(d)}"' if d in DIRS else ''
    return (f'<div class="ori" data-w="{k}"{dd}><div class="ori-ot"><h2>{"".join(f"<span>{x}</span>" for x in DSAY[k].split("|"))}</h2>'
            f'<p class="ori-od"><span>落地窗朝<b>{w}</b></span>{f"<span>大門朝<b>{d}</b></span>" if dd else ""}</p><p class="ori-on">示意圖。實際採光受樓層和鄰棟影響，看屋時確認。</p></div></div>')


def detail(l, order):
    t, ph = disp(l), l['photos'] or []
    T = TOURS.get(place(l))
    zn = zone(l) if T else None
    if place(l) in AREAP:   # 上一間／下一間：同一個行政區，和清單同順序
        order = [x for _, g in parts(place(l), [x for x in order if place(x) == place(l)]) for x in g]
    k = order.index(l)
    pn = lambda x, s: f'<a class="pn" href="{url(x)}"><small>{s}</small><span>{seg(disp(x))}</span></a>' if x else '<span></span>'
    others = [x for x in order if x is not l]
    same = [x for x in others if DD(x['district']) and x['district'] == l['district']]
    near = [x for x in others if x not in same and l['price'] and x['price'] and abs(x['price'] - l['price']) / l['price'] < .3 and INAREA(x)]
    if zn is not None:
        same.sort(key=lambda x: zone(x) != zn)
    pick = (same + near)[:4]
    znm = T['plates'][zn]['n'] + '生活圈' if zn is not None else ''
    rh = (znm if znm and pick and all(zone(x) == zn for x in pick) else place(l)) + '的其他物件' if same else '價位相近的物件'
    say = intro(l['intro']) if l['intro'] else ''
    # 重點和真話先講，再看採光、從空中看位置，其他說明放後面
    ds = re.findall(r'<details[\s\S]*?</details>', say)
    t1, t2 = [''.join(x for x in ds if ('class="is fold"' in x) == q) for q in (False, True)]
    air = (f'<a class="airl" href="{AREAP[place(l)]}#air-{T["plates"][zn]["slug"]}"><img src="{T["dir"]}d{zn + 1}.webp?v={T["v"]}" alt="" {LAZY} decoding="async"><span><b>從空中看{esc(znm)}</b><small>{"圖上標的是路段，不是確切位置" if l["community"] not in T["com"] else "看社區位置，和附近的學校、公園"}</small></span></a>') if zn is not None else ''
    box = lambda c, h: f'<div class="intro {c}">{h}</div>' if h else ''
    mid = box('i1', t1) + orient(l) + air + box('i2', t2)
    shr = f'<button class="linkbtn" type="button" id="share" data-share="item" data-url="{SITE}{url(l)}" aria-haspopup="dialog">分享這間</button>'
    ask = f'data-ask="{esc(t + ("，" + price(l) if l["price"] is not None else ""))}" data-url="{SITE}{url(l)}"'
    gal = ''
    if ph:
        small = f'<picture><source media="(max-width:760px)" srcset="{esc(thumb(ph[0]))}">'  # 手機先看小圖，原圖由 house.js 換上
        gal = ('<div class="galw"><div class="gal" id="gal">' + ''.join(f'<button class="gi" type="button" data-i="{i}" aria-label="放大看第 {i+1} 張">{small if not i else ""}<img src="{esc(photo(p))}" alt="{esc(t)} 照片 {i+1}" {FIRST if not i else LAZY} decoding="async">{"</picture>" if not i else ""}</button>' for i, p in enumerate(ph))
               + f'</div><p class="galcount small"><span id="gcur">1</span> / {len(ph)}・點照片可放大</p>'
               + ('<div class="galnav"><button class="btn" type="button" id="gp" aria-label="上一張">←</button><button class="btn" type="button" id="gn" aria-label="下一張">→</button></div>' if len(ph) > 1 else '') + '</div>')
    kick = ' · '.join(x for x in [place(l), l['community'] if l['community'] and l['community'] not in t else '', l['type']] if x)
    loan = f'./?p={nf(l["price"], 2).replace(",", "")}#tools' if l['price'] is not None else './#tools'
    body = f'''<a class="back" href="{AREAP.get(place(l), "house/")}">← {place(l).replace("台中市", "") if place(l) in AREAP else ""}全部{"" if place(l) in AREAP else "在售"}物件</a>{gal}<div class="det"><div><div class="head"><div class="kick">{esc(kick)}</div><h1>{seg(t)}</h1><div class="price">{price_html(l)}{EX if l.get("excl") else ""}</div>{pchg(l, True)}</div>
 <div class="specs">{specs(l)}</div>{mid}<p class="note">{esc(NOTE)}</p></div>
 <div class="side"><div class="box ask"><h3>想看這間？</h3><p>名稱和連結會自動複製好，到 LINE 貼上就能問。</p><div class="askbtn"><button class="btn pri" type="button" {ask}>用 LINE 問這間</button><a class="btn" href="tel:0970819815">撥電話</a></div></div>
 <div class="box two"><a class="tl" href="{loan}">算這間每月要繳多少</a>{shr}</div></div></div>
<nav class="pnav" aria-label="上一間／下一間">{pn(order[k-1] if k else None, '← 上一間')}{pn(order[k+1] if k + 1 < len(order) else None, '下一間 →')}</nav>
{f'<section class="rel"><h2>{esc(rh)}</h2><div class="grid">{"".join(card(x, i) for i, x in enumerate(pick))}</div>{f"""<p class="armore"><a class="btn" href="{AREAP[place(l)]}">看{esc(place(l).replace("台中市", ""))}全部物件</a>{"".join(f"<a class=btn href={GUIDE[(place(l), a)]}>{esc(a)}商圈適合住嗎？</a>" for a in AREAS(l) if (place(l), a) in GUIDE)}</p>""" if place(l) in AREAP else ""}</section>' if pick else ''}
<div class="mbar"><button class="btn pri" type="button" {ask}>帶這間問我</button><a class="btn" href="tel:0970819815">撥電話</a></div>'''
    offer = {'@type': 'Offer', 'availability': 'https://schema.org/InStock', 'priceCurrency': 'TWD', 'price': round(l['price'] * 10000)} if l['price'] is not None else None
    ld = [{'@context': 'https://schema.org', '@type': 'RealEstateListing', 'name': t, 'url': SITE + url(l), 'description': summary(l), 'image': [SITE + photo(p) for p in ph[:5]],
           'dateModified': l['updated_at'], 'provider': {'@id': SITE + '#agent'}, **({'offers': offer} if offer else {})},
          {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
              {'@type': 'ListItem', 'position': 1, 'name': '昱韋嚴選好宅', 'item': SITE}, {'@type': 'ListItem', 'position': 2, 'name': '台中' + place(l).replace('台中市', '') + '買房' if place(l) in AREAP else '全部物件', 'item': SITE + AREAP.get(place(l), 'house/')}, {'@type': 'ListItem', 'position': 3, 'name': t}]}]
    short = place(l).replace('台中市', '')
    head = t if short in t or not INAREA(l) else short + '｜' + t
    p = page('../../', 'detail', url(l), f'{"台中" if INAREA(l) else ""}{head}｜{price(l).replace(" ", "")}｜昱韋嚴選好宅', summary(l), body, photo(ph[0]) if ph else None, ld, extra=DIALOG + '\n' + LB + '\n')
    if 'class="ori"' in p:
        p = p.replace('</head>', f'{ORIFONT}<link rel="stylesheet" href="house/orient.css?v={ORIV}">\n</head>', 1).replace('</body>', f'<script src="house/orient.js?v={ORIV}"></script>\n</body>', 1)
    return p


def rng(xs, u=' 萬'):
    xs = sorted(x for x in xs if x is not None)
    return '' if not xs else nf(xs[0]) + u if xs[0] == xs[-1] else f'{nf(xs[0])}–{nf(xs[-1])}{u}'


def guide(g, h):
    p = GUIDE.get((g, re.sub('(商圈|生活圈)$', '', h)))
    return f'<small><a href="{p}">適合住嗎？</a></small>' if p else ''


# 鳥瞰圖：每一區一個設定檔，圖也放好了才會出現；沒有就完全不影響網頁。圖或 tour.json 換了，設定檔的 v 要加一；tour.js、pano.css 改了，TOURV 要加一
TOURS = {}
for _g, _f in (('台中市太平區', 'tour.json'), ('台中市北屯區', 'tour-beitun.json')):
    if (ROOT / 'tools' / _f).exists():
        _t = json.loads((ROOT / 'tools' / _f).read_text(encoding='utf-8'))
        if all((ROOT / _t['dir'] / f).exists() for f in ('ov.webp', 'ovm.webp', 'tour.json')):
            TOURS[_g] = _t
TOURV = '12'
TOURUI = '點一個從空中符合條件的這回到看物件清單以下沒標在圖上不是發光的路段確切位置筆這個方向其他生活圈面向東南西北土地透天別墅正在打開沒有打開請檢查網路回到全圖再試一次目前沒有在售物件間商圈太平北屯進去環繞看切換按住拖曳看看四周放大縮小面向北東南西，。0123456789'


def zone(l):
    """物件屬於哪個生活圈：社區看樓棟實際位置，其他看後台填的商圈。鳥瞰圖、清單、分組都用這一個"""
    t = TOURS.get(place(l))
    if not t:
        return None
    i = t['com'].get(l['community'])
    return i if i is not None else next((i for a in AREAS(l) for i, q in enumerate(t['plates']) if a in q['tags']), None)


HILLR = {'台中市太平區': '長龍路|北田路|山田路|竹村路|竹正路', '台中市北屯區': '濁水巷|北坑巷|清水巷|橫坑巷|光西巷|連坑巷|東山路二段'}
HILL = lambda l: zone(l) is None and (re.match(HILLR.get(place(l), '(?!)'), l.get('road') or '') or any(re.search('山區|頭汴|車籠埔山|大坑', a) for a in AREAS(l)))


def tour(g, ls, fd=False):
    """商圈間數每次用最新物件算。社區看樓棟實際位置，透天和土地只讓整段路發光，不標確切位置"""
    c = TOURS.get(g)
    if not c:
        return ''
    n, com, etc, rd = [0] * len(c['plates']), {}, [[] for _ in c['plates']], [{} for _ in c['plates']]
    J = json.loads((ROOT / c['dir'] / 'tour.json').read_text(encoding='utf-8'))
    has = [p['rd'] for p in J['plates']]
    for l in ls:
        i = zone(l)
        if l['community'] in c['com']:
            com.setdefault(l['community'], []).append({'u': url(l), 'p': price(l), 't': '，'.join(x for x in (l['layout'], f"{nf(l['ping'], 2)} 坪" if l['ping'] else '') if x)})
        if i is not None:
            n[i] += 1
            if l['community'] not in com:
                w = l.get('road') or c.get('road', {}).get(l['id'].replace('-', ''))
                (rd[i].setdefault(w, []) if w in has[i] else etc[i]).append({**({'g': 1} if l['type'] == '土地' else {}), 'u': url(l), 'p': price(l), 't': '，'.join(x for x in (l['community'] or l['type'], l['layout'], f"{nf(l['ping'], 2)} 坪" if l['ping'] else '') if x)})

    def look(i):   # 一進去先面向看得到最多物件的方向；有指定（face）就照指定
        if 'face' in c['plates'][i]:
            return c['plates'][i]['face']
        cx, cy = J['plates'][i]['cam'][:2]
        at = [(sum(b['r'][::2]) / len(b['r'][::2]), sum(b['r'][1::2]) / len(b['r'][1::2]), len(com[k])) for k in com if c['com'][k] == i for b in J['com'][k]['b'][:1]] + [(*has[i][r][:2], len(v)) for r, v in rd[i].items()]
        an = [(math.degrees(math.atan2(x - cx, y - cy)), w) for x, y, w in at]
        return max(range(-180, 180, 4), key=lambda y: sum(w * math.exp(-(((a - y + 180) % 360 - 180) / 26) ** 2 / 2) for a, w in an)) if an else c['plates'][i]['yaw']
    d = {'dir': c['dir'], 'v': c['v'], 'd': g[3:-1], 'cr': '地圖資料 © ' + (c.get('cr') or '、'.join(a for a, _ in c['credit'])), 'c': com, 'p': [{'n': q['n'], 's': q['slug'], 't': q['t'], 'y': look(i), 'c': n[i], 'l': etc[i], 'r': rd[i]} for i, q in enumerate(c['plates'])]}
    lb = ''.join(f'<button class="tw-lb" type="button" data-i="{i}" aria-label="{esc(q["n"])}生活圈，{f"{n[i]} 間在售，" if n[i] else ""}看環繞" style="--x:{q["at"][0][0]}%;--y:{q["at"][0][1]}%;--mx:{q["at"][1][0]}%;--my:{q["at"][1][1]}%">{esc(q["n"])}{f"<small>{n[i]} 間</small>" if n[i] else ""}</button>' for i, q in enumerate(c['plates']))
    src = '、'.join(f'<a href="{esc(h)}" target="_blank" rel="noopener">{esc(a)}</a>' for a, h in c['credit'])
    h = (f'<section class="tw" id="tw" data-tw="{esc(json.dumps(d, ensure_ascii=False))}"><div class="tw-hd"><h2>{esc(c["title"])}</h2><p>選一個生活圈，進去環繞一圈。</p></div><div class="tw-st" style="--ld:url({c["blur"][0]});--lm:url({c["blur"][1]})"><picture><source media="(max-width:760px)" type="image/avif" srcset="{c["dir"]}ovm.avif?v={c["v"]}" width="1200" height="1600"><source media="(max-width:760px)" srcset="{c["dir"]}ovm.webp?v={c["v"]}" width="1200" height="1600"><source type="image/avif" srcset="{c["dir"]}ov.avif?v={c["v"]}" width="2400" height="1232"><img src="{c["dir"]}ov.webp?v={c["v"]}" width="2400" height="1232" loading="lazy" decoding="async" alt="{esc(c["alt"])}"></picture>{lb}'
            f'<div class="tw-card" hidden><h3></h3><p></p><p class="tw-n"></p><button type="button" class="tw-go">進去環繞看看</button></div></div><p class="pv-src">{esc(c["note"])}。地圖資料 © {src}</p></section>')
    if fd:   # 找房頁：標題在外面，圖上只留一句話；圖的說明移到最下面
        h = h.replace(f'<div class="tw-hd"><h2>{esc(c["title"])}</h2><p>選一個生活圈，進去環繞一圈。</p></div>', f'<h2 class="fd-sr">{esc(c["title"])}</h2><div class="tw-crop"><p class="tw-say">點一個生活圈，從空中看</p>')
        h = h.replace('<button type="button" class="tw-go">進去環繞看看</button></div></div>', '<div class="tw-gos"><button type="button" class="tw-go">從空中看</button><button type="button" class="tw-go tw-go2">看物件</button></div></div></div></div>').replace(f'{esc(c["note"])}。', '')
    return h


def tourhead(p, T):
    """有鳥瞰圖的頁面才載入它的樣式和程式"""
    if 'id="tw"' not in p:
        return p
    t = TOURUI + T['title'] + ''.join(q['n'] for q in T['plates']) + ''.join(T['com']) + '萬'
    m = ''.join(sorted({c for c in t if '\u2fff' < c < '\ud800' and c not in HAVE}))
    f = f'<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap&text={urllib.parse.quote(m)}" rel="stylesheet">\n' if m else ''
    return (p.replace("img-src 'self' data:", "img-src 'self' data: blob:", 1).replace('</head>', f'{f}<link rel="stylesheet" href="pano/pano.css?v={TOURV}">\n</head>', 1)
            .replace('</body>', f'<script src="pano/tour.js?v={TOURV}"></script>\n</body>', 1))


FDV = '4'   # house/find.css、find.js 改了就加一
PRS = (800, 1000, 1200, 1500, 2000, 3000, 5000)


def find(g, ls, others):
    """找房頁：行政區 → 鳥瞰圖 → 篩選 → 清單 → 這一區的價格"""
    al = g is None   # 全部物件：每個行政區一組，篩選列多一個「行政區」
    d = '' if al else g.replace('台中市', '')
    path, tp = 'house/' if al else f'house/{SLUG[d]}/', TOURS.get(g)
    NM = [q['n'] for q in tp['plates']] if tp else []
    zs, secs = parts(g, ls), []
    dn = lambda l: place(l).replace('台中市', '')
    solo = len(zs) == 1 and not tp
    new = {l['id']: i for i, l in enumerate(sorted(ls, key=lambda l: l['updated_at'] or '', reverse=True))}

    rec = {l['id']: i for i, l in enumerate(ls)}

    def cd(l):
        z = zone(l) if tp else None
        return card(l, 0).replace('<article class="card"', f'<article class="card" data-t="{esc(l["type"] or "")}" data-u="{new[l["id"]]}" data-o="{rec[l["id"]]}"' + (f' data-y="{l["age"]:g}"' if l['age'] is not None and not LAND(l) else '') + (f' data-d="{esc(dn(l))}"' if al else '') + (f' data-z="{z}"' if z is not None else ''), 1)
    for k, (z, x) in enumerate(zs):
        one = isinstance(z, int)
        h = NM[z] + '生活圈' if one else '、'.join(dict.fromkeys(NM[zone(l)] for l in x)) + '生活圈' if z == 'one' else z or (d + ('其他地段' if len(zs) > 1 else '在售物件'))
        lk = ''.join([f'<a href="{path}#air-{tp["plates"][z]["slug"]}" data-air="{tp["plates"][z]["slug"]}">從空中看</a>', f'<a href="{GUIDE[(g, NM[z])]}">適合住嗎？</a>' if (g, NM[z]) in GUIDE else '']) if one else ''
        if al:
            h = dn(x[0])
            lk = f'<a href="{AREAP[z]}">{"看鳥瞰圖" if z in TOURS else "只看" + h}</a>' if z in AREAP else ''
        hc = ' class="fd-sr"' if solo else ''
        hw = esc(h).replace('生活圈', '<wbr>生活圈')
        secs.append(f'<section class="rel{" solo" if solo else ""}" id="z{k}"{" data-m=1" if z == "one" else ""}><h2{hc}><span>{hw}</span>{f"<small>{lk}</small>" if lk else ""}</h2><div class="grid">{"".join(cd(l) for l in x)}</div></section>')
    if al:   # 只有一間的行政區：電腦上並排，不要一區佔一整排
        m = sum(len(x) > 1 for _, x in zs)
        secs = secs[:m] + (['<div class="fd-un">'] + secs[m:] + ['</div>'] if secs[m:] else [])
    order = [l for _, x in zs for l in x]
    types = sorted(((len([1 for l in ls if l['type'] == t]), t, rng([l['price'] for l in ls if l['type'] == t])) for t in dict.fromkeys(l['type'] for l in ls if l['type'])), key=lambda x: -x[0])
    facts = ''.join(f'<div><dt>{esc(t)}</dt><dd>{esc(r)}</dd></div>' for _, t, r in types if r)
    cnt = {}
    for l in ls:
        for a in ([NM[zone(l)]] if tp and zone(l) is not None else [] if tp else AREAS(l)):
            cnt[a] = cnt.get(a, 0) + 1
    tops, sf = sorted(cnt, key=lambda a: -cnt[a]), '生活圈' if tp else '商圈'
    near = '、'.join(tops[:5])
    opt = lambda t: '<option value="">不限</option>' + ''.join(f'<option value="{v}">{v:,} 萬{t}</option>' for v in PRS)
    ch = lambda k, xs: '<div class="fd-op">' + ''.join(f'<button type="button" data-k="{k}" data-v="{esc(str(v))}" aria-pressed="{"false" if v else "true"}">{esc(t)}</button>' for v, t in xs) + '</div>'
    srt = '<option value="zone">依行政區</option><option value="rec">推薦</option>' if al else f'<option value="zone">{"依生活圈" if tp else "推薦" if solo else "依商圈"}</option>'
    ages = ''.join(f'<option value="{v}">{t}</option>' for v, t in (('0-10', '10 年以內'), ('11-20', '11–20 年'), ('21-30', '21–30 年'), ('31-40', '31–40 年'), ('41-', '41 年以上')))   # 屋齡：每十年一級
    see = f'<button class="btn pri fd-see" type="button">看 {len(ls)} 間</button>'
    bar = (f'<form class="fd-bar" id="fdb" role="search" aria-label="篩選和排序" data-z="{esc(json.dumps(NM, ensure_ascii=False))}"><div class="fd-row">'
           + ''.join(f'<button type="button" aria-expanded="false" aria-controls="fp{i}"><span>{t}</span></button>' for i, t in enumerate(['行政區'] * al + ['價格', '房數', '屋齡', '更多']))
           + f'<label class="fd-so"><i style="font-style:normal">排序</i><select id="fso">{srt}<option value="new">最近更新</option><option value="lo">總價低到高</option><option value="hi">總價高到低</option></select></label></div>'
           + (f'<div class="fd-pan" id="fp0" hidden><fieldset class="fd-ds"><legend>行政區</legend>{ch("dist", [("", "不限")] + [(dn(x[0]), dn(x[0])) for _, x in zs])}</fieldset></div>' if al else '')
           + f'<div class="fd-pan" id="fp{al + 0}" hidden><div class="fd-two"><label>最低價格<select id="fmin">{opt("以上")}</select></label><label>最高價格<select id="fmax">{opt("以內")}</select></label></div>{see}</div>'
           f'<div class="fd-pan" id="fp{al + 1}" hidden><fieldset><legend>房數</legend>{ch("room", [("", "不限")] + [(n, f"{n} 房以上") for n in (2, 3, 4, 5)])}</fieldset></div>'
           f'<div class="fd-pan" id="fp{al + 2}" hidden><label>屋齡<select id="fage"><option value="">不限</option>{ages}<option value="x">自己輸入</option></select></label>'
           '<fieldset class="fd-yr"><legend>或填幾年到幾年</legend><div><input id="fylo" type="text" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="0" aria-label="屋齡最少幾年"><span>到</span><input id="fyhi" type="text" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="不限" aria-label="屋齡最多幾年"><span>年</span></div></fieldset>'
           f'{see}</div>'
           f'<div class="fd-pan" id="fp{al + 3}" hidden><fieldset><legend>類型</legend>{ch("type", [("", "不限")] + [(t, t) for _, t, _ in types])}</fieldset><fieldset><legend>車位</legend>{ch("park", (("", "不限"), ("any", "有車位"), ("flat", "平面車位"), ("mech", "機械車位"), ("no", "無車位")))}</fieldset>{see}</div></form>'
           '<noscript><style>.fd-bar{display:none!important}</style></noscript>')
    body = (f'<div class="fd{" fd-all" if al else ""}"><nav class="dnav fd-ar" aria-label="選行政區"><a href="house/"' + (' aria-current="page"' if al else '') + '>全部</a>' + ''.join(f'<a href="{p}"{" aria-current=page" if o == g else ""}>{esc(re.sub("台中市|區$", "", o) if len(o) > 5 else o.replace("台中市", ""))}</a>' for o, p in others) + '</nav>'
            f'<div class="fd-hd"><h1 class="allh">{"全部在售物件" if al else f"台中{esc(d)}買房"}</h1><p>{len(ls)} 間在售</p></div>' + tour(g, ls, True)
            + f'<div class="fd-l" id="fdl0">{bar}<p class="fd-st" role="status"><span id="fdn">{len(ls)} 間</span><button class="linkbtn" type="button" id="fdx" hidden>清除</button></p>'
            f'<div class="fd0" id="fd0" hidden><p>目前沒有同時符合的物件。放寬一點條件，或告訴我，我幫你找。</p><div><button class="btn" type="button" id="fd1">清除條件</button><a class="btn pri" href="{LINE_URL}" target="_blank" rel="noopener">加 LINE 告訴我</a></div></div>'
            f'<div id="fdl"><section class="rel" id="flt" hidden><h2 class="fd-sr">依條件排序的物件</h2><div class="grid"></div></section>{"".join(secs)}</div></div>'
            + ('' if al else f'<section class="fd-ab"><h2>{esc(d)}現在的價格</h2><div class="arl">{f"<dl>{facts}</dl>" if facts else ""}</div><div><p>依我手上的在售物件整理，資料逐筆查核後才上架。</p>{f"""<p class="fd-nt">{esc(tp["note"])}。</p>""" if tp else ""}</div></section>')
            + f'<div class="arend"><h2>沒看到喜歡的？</h2><p>{"告訴我預算、房數和想住的地區，我幫你找" if al else f"告訴我預算、房數和想住的路段，我去{esc(d)}幫你找"}。</p><p class="aract"><a class="btn pri" href="{LINE_URL}" target="_blank" rel="noopener">加 LINE 告訴我</a><a class="btn" href="./#tools">先算每月要繳多少</a></p></div></div>')
    add = lambda p: p.replace('</head>', f'<link rel="stylesheet" href="house/find.css?v={FDV}">\n</head>', 1).replace('</body>', f'<script src="house/find.js?v={FDV}"></script>\n</body>', 1)
    if al:
        names = '、'.join(str(k).replace('台中市', '') for k, _ in zs[:5])
        return add(page('../', 'all', path, f'台中買房｜{names}在售物件一覽｜昱韋嚴選好宅', f'{names}等地區在售物件共 {len(ls)} 間，附總價、坪數、格局、屋齡與實拍照片，資料逐筆查核後才上架。王昱韋｜住商不動產台中屯區加盟店。', body, bk='全部物件'))
    ld = [{'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': f'台中{d}買房', 'url': SITE + path, 'inLanguage': 'zh-Hant', 'isPartOf': {'@id': SITE + '#site'}, 'about': {'@type': 'Place', 'name': g},
           'mainEntity': {'@type': 'ItemList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': SITE + url(l), 'name': disp(l)} for i, l in enumerate(order)]}},
          {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': '昱韋嚴選好宅', 'item': SITE}, {'@type': 'ListItem', 'position': 2, 'name': '全部物件', 'item': SITE + 'house/'}, {'@type': 'ListItem', 'position': 3, 'name': f'台中{d}買房'}]}]
    cv = next((l['photos'][0] for l in ls if l['photos']), None)
    p = page('../../', 'all', path, f'台中{d}買房｜{"、".join(tops[:3]) + sf if tops else ""}在售物件｜昱韋嚴選好宅', f'台中市{d}{"、".join(t for _, t, _ in types[:3])}在售物件，總價{rng([l["price"] for l in ls], "萬")}，{"涵蓋" + near + sf + "，" if near else ""}附坪數、格局、屋齡與實拍照片。王昱韋｜住商不動產台中屯區加盟店，0970-819815。', body, photo(cv) if cv else None, ld, bk=d + '物件')
    return tourhead(add(p), tp)


def parts(g, ls):
    """清單的分組：有鳥瞰圖的區依生活圈，其他區依商圈；全部物件（g 是 None）每個行政區一組"""
    if g in TOURS:
        return zorder(g, ls)
    if g is None:
        by = {}
        for l in ls:
            by.setdefault(place(l), []).append(l)
        return sorted(by.items(), key=lambda x: (len(x[1]) < 2, not INAREA(x[1][0]), -len(x[1]), x[0]))
    cnt = {}
    for l in ls:
        for a in AREAS(l):
            cnt[a] = cnt.get(a, 0) + 1
    out, used = [], set()
    for a in sorted(cnt, key=lambda a: -cnt[a]):
        x = [l for l in ls if l['id'] not in used and AREAS(l)[:1] == [a]]
        if len(x) > 1:
            out.append((a + '商圈', x))
            used |= {l['id'] for l in x}
    rest = [l for l in ls if l['id'] not in used]
    return out + ([(None, rest)] if rest else [])


def zorder(g, ls):
    """依生活圈分組：間數多的在前；只有一間的生活圈合成一組；山區和其他放最後。清單和「上一間／下一間」用同一個順序"""
    by = {}
    for l in ls:
        by.setdefault(zone(l), []).append(l)
    zs = sorted((k for k in by if k is not None), key=lambda k: -len(by[k]))
    out = [(k, by[k]) for k in zs if len(by[k]) > 1]
    one = [l for k in zs if len(by[k]) == 1 for l in by[k]]
    hill = [l for l in by.get(None, []) if HILL(l)]
    rest = [l for l in by.get(None, []) if l not in hill]
    return out + ([('one', one)] if one else []) + ([(TOURS[g]['hill'], hill)] if hill else []) + ([(None, rest)] if rest else [])


def empty(g, others):
    """行政區的物件都賣完了：網址留著，不讓搜尋過來的人看到找不到"""
    d = g.replace('台中市', '')
    body = ('<div class="fd"><nav class="dnav fd-ar" aria-label="選行政區"><a href="house/">全部</a>' + ''.join(f'<a href="{p}"{" aria-current=page" if o == g else ""}>{esc(o.replace("台中市", "").replace("區", "") if len(o) > 5 else o.replace("台中市", ""))}</a>' for o, p in others)
            + f'</nav><div class="fd-hd"><h1 class="allh">台中{esc(d)}買房</h1></div><div class="arend"><h2>目前沒有在售物件。</h2><p>告訴我預算和房數，有合適的我先通知你。</p><p class="aract"><a class="btn pri" href="{LINE_URL}" target="_blank" rel="noopener">加 LINE 告訴我</a><a class="btn" href="house/">看其他地區</a></p></div></div>')
    p = page('../../', 'all', f'house/{SLUG[d]}/', f'台中{d}買房｜找房｜昱韋嚴選好宅', f'想在台中市{d}買房，可以先說預算與房數。王昱韋｜住商不動產台中屯區加盟店，0970-819815。', body, bk=d + '物件')
    return p.replace('</head>', f'<link rel="stylesheet" href="house/find.css?v={FDV}">\n</head>', 1)


def shuxiao(ls):
    """樹孝商圈介紹頁：文字在 tools/shuxiao.html；價錢對照和物件清單每次用最新資料產生"""
    up, path = AREAP.get('台中市太平區', 'house/'), 'house/shuxiao/'
    by = lambda x: sorted(x, key=lambda l: l['price'] or 0)
    old = by([l for l in ls if (l['age'] or 0) >= 15])
    new = by([l for l in ls if l['age'] is not None and l['age'] <= 5])
    rest = by([l for l in ls if l not in old and l not in new])
    # 對照：一間三房以上的老社區、一間新大樓，總價差在一成以內；找不到就不放這一段
    ok = lambda l: l['price'] and l['ping'] and l['rooms'] and l['photos'] and l['community'] and l['type'] != '土地'
    pairs = sorted(((abs(a['price'] - c['price']), -a['ping'], a['id'], a, c) for a in old for c in new if ok(a) and ok(c) and a['rooms'] >= 3 and a['parking'] == c['parking']
                    and abs(a['price'] - c['price']) <= .1 * c['price'] and a['ping'] > c['ping'] and a['rooms'] > c['rooms']), key=lambda x: x[:3])
    pair = ''
    if pairs:
        a, c = pairs[0][3:]
        one = lambda l, h: (f'<a href="{url(l)}"><span class="im"><img src="{esc(photo(l["photos"][0]))}" alt="{esc(disp(l))}" loading="lazy" decoding="async"></span><h3>{h}</h3><dl>'
                            + ''.join(f'<div><dt>{k}</dt><dd>{esc(v)}</dd></div>' for k, v in (('總價', price(l)), ('房間', f'{l["rooms"]:g} 房'), ('權狀', nf(l['ping'], 0) + ' 坪'), ('屋齡', nf(l['age'], 0) + ' 年')))
                            + f'</dl><span class="go">看{esc(l["community"])}</span></a>')
        pair = f'<section class="sx-pair" aria-labelledby="s0"><h2 id="s0">差不多的價錢，<br>兩種房子</h2><p>要大一點，還是新一點？先想好這件事，看屋會快很多。</p><div>{one(a, "老社區")}{one(c, "新大樓")}</div></section>'
    secs = [(h, x) for h, x in (('新大樓', new), ('老社區', old), ('屋齡 15 年以內' if all(l['age'] is not None for l in rest) else '其他', rest)) if x]
    lst = '<div class="sx-list">' + ''.join(f'<section class="rel"><h2>{h if len(secs) > 1 else "在售物件"}</h2><div class="grid">{"".join(card(l, 0) for l in x)}</div></section>' for h, x in secs) + '</div>' if ls else ''
    body = UPN + (ROOT / 'tools/shuxiao.html').read_text(encoding='utf-8').strip().replace('{PAIR}', pair).replace('{LIST}', lst).replace('{LINE}', LINE_URL).replace('{UP}', up)
    ld = [{'@context': 'https://schema.org', '@type': 'Article', 'headline': '太平樹孝商圈，適合住嗎？', 'url': SITE + path, 'inLanguage': 'zh-Hant', 'datePublished': '2026-12-27', 'author': {'@type': 'Person', 'name': '王昱韋', 'url': SITE}, 'publisher': {'@id': SITE + '#agent'}, 'about': {'@type': 'Place', 'name': '台中市太平區樹孝商圈'}},
          {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': '昱韋嚴選好宅', 'item': SITE}, {'@type': 'ListItem', 'position': 2, 'name': '筆記', 'item': SITE + 'notes/'}, {'@type': 'ListItem', 'position': 3, 'name': '樹孝商圈'}]}]
    cv = next((l['photos'][0] for l in new + old if l['photos']), None)
    p = page('../../', 'all', path, '太平樹孝商圈適合住嗎？生活機能、缺點與在售物件｜昱韋嚴選好宅', f'樹孝商圈生活方便嗎、缺點是什麼、適合誰？房仲王昱韋說真話，附新平國小、全聯、74 線等生活機能{f"，以及 {len(ls)} 間在售物件，總價" + rng([l["price"] for l in ls], "萬") if ls else ""}。', body, photo(cv) if cv else None, ld, bk='樹孝商圈')
    # 標題裡有分段的字，glyphs() 抓不到，另外補抓
    hs = ''.join(re.sub('<[^>]+>', '', x) for _, x in re.findall(r'<(h[1-3])\b[^>]*>([\s\S]*?)</\1>', body))
    miss = ''.join(sorted({c for c in hs if '\u2fff' < c < '\ud800' and c not in HAVE}))
    font = f'<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap&text={miss}" rel="stylesheet">\n' if miss else ''
    return p.replace(glyphs(body) or '\0', '', 1).replace('</head>', font + '<link rel="stylesheet" href="house/area.css?v=1">\n</head>', 1)


def main():
    ls = fetch('public_listings')
    pl = {str(x['id']).replace('-', ''): x for x in fetch('public_places')}
    ls = [l for l in ls if re.fullmatch('[0-9a-fA-F]+', l['id'] or '') and l['title']]
    if not ls:
        sys.exit('沒有讀到任何物件，為了安全不更動網頁')
    for l in ls:
        x = pl.get(l['id'].replace('-', ''), {})
        l['parking'] = l['parking'] and l['parking'].replace('室內車庫平面車位', '室內車庫')   # 透天一樓自家車庫，不必再寫平面車位
        l['road'], l['area'] = x.get('road') or '', x.get('trade_area') or ''
        l['window_dir'], l['door_dir'], l['was'], l['excl'] = x.get('window_dir'), x.get('door_dir'), x.get('was_price'), x.get('exclusive')
    ls.sort(key=lambda l: l['id'])
    ls.sort(key=lambda l: l['updated_at'] or '', reverse=True)
    ls.sort(key=lambda l: (not INAREA(l), not l['featured'], not l['photos']))
    groups = {}
    for l in ls:
        groups.setdefault(place(l) or '其他', []).append(l)
    for d, s in SLUG.items():
        g = '台中市' + d
        if len(groups.get(g, [])) >= 4 or (OUT / s / 'index.html').exists():
            AREAP[g] = f'house/{s}/'
    areas = sorted(AREAP.items(), key=lambda x: -len(groups.get(x[0], [])))
    pages = {f'house/{l["id"]}/index.html': detail(l, ls) for l in ls}
    pages.update({p + 'index.html': find(g, groups[g], areas) if groups.get(g) else empty(g, areas) for g, p in areas})
    pages['house/shuxiao/index.html'] = shuxiao([l for l in groups.get('台中市太平區', []) if zone(l) is not None and TOURS['台中市太平區']['plates'][zone(l)]['n'] == '樹孝'])
    pages['house/index.html'] = find(None, ls, areas)
    base = urllib.parse.urlparse(SITE).path
    pages['404.html'] = page(base, 'all', '404.html', '找不到這一頁｜昱韋嚴選好宅', '這一頁不存在，或物件已下架。', '<div class="h2row"><div><h1 class="allh">找不到這一頁</h1></div></div><p>這間物件可能已成交或下架。</p><p><a class="btn pri" href="house/">看全部在售物件</a></p>', robots='noindex')
    last = max(l['updated_at'] or '' for l in ls)[:10]
    row = lambda p, d: f'<url><loc>{SITE}{p}</loc><lastmod>{d}</lastmod></url>\n'
    pages['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + row('', last) + row('house/', last) + (row('sell/', '2026-12-25') if (ROOT / 'sell/index.html').exists() else '') + (row('notes/', '2026-12-29') if (ROOT / 'notes/index.html').exists() else '') + (row('qingan/', '2026-12-27') if (ROOT / 'qingan/index.html').exists() else '') + ''.join(row(p, max([(l['updated_at'] or '')[:10] for l in groups.get(g, [])] or [last])) for g, p in areas) + row('house/shuxiao/', last) + ''.join(row(url(l), (l['updated_at'] or last)[:10]) for l in ls) + '</urlset>\n'
    styles = re.findall(r'<style>([\s\S]*?)</style>', idx)
    pages['house/site.css'] = '/* 由 tools/build_pages.py 從 index.html 產生，請勿直接修改 */\n' + '\n'.join(s for s in styles if '#intro' not in s) + '''
body .det .head h1{font-size:clamp(20px,2.6vw,26px);margin-top:8px;text-wrap:balance}
body .det .intro h2.ih{display:block;font-family:inherit!important;font-weight:400!important;line-height:inherit!important}
body .armore{display:flex;flex-wrap:wrap;gap:12px}
body .rel h2{font-size:20px;letter-spacing:.06em!important;margin:0 0 18px}
.allh{font-size:clamp(24px,3.4vw,36px);margin-top:8px}
.dnav{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}
.dnav a{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 16px;border:1px solid var(--line);color:var(--ink);text-decoration:none;font-size:16px}
.dnav a small{color:var(--gold2)}
.dnav a:hover{border-color:var(--gold)}
#all .rel{scroll-margin-top:100px}
#all .card[hidden],#all .rel[hidden],.dnav a[hidden]{display:none!important}
.lmore{display:flex;width:100%;margin-top:12px;min-height:52px;font-size:17px}
'''
    # 停止公開的物件：網址留著，換成「已停止刊登」。直接刪掉的話，Cloudflare 會繼續給客人看舊的那一頁，最久一星期
    off = page(base, 'all', 'house/off/', '這間物件已停止刊登｜昱韋嚴選好宅', '這間物件已停止刊登。', '<div class="h2row"><div><h1 class="allh">這間物件已停止刊登</h1></div></div><p>可能已成交或下架。想找類似的，可以看看其他物件，或直接問我。</p><p><a class="btn pri" href="house/">看全部在售物件</a></p>', robots='noindex').replace('<meta name="robots"', '<meta name="ROBOTS"')   # 大寫：house.js 看到小寫的 robots 會當成剛上架，轉去首頁
    pages['house/off/index.html'] = off
    keep = {l['id'] for l in ls}
    gone = {d.name for d in OUT.iterdir() if d.is_dir() and re.fullmatch('[0-9a-fA-F]{32}', d.name)} | {'43351c414e608131beb4d41cca66bd62'}
    pages.update({f'house/{i}/index.html': off for i in gone - keep})
    n = 0
    for p, s in pages.items():
        f = ROOT / p
        if not f.exists() or f.read_text(encoding='utf-8') != s:
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text(s, encoding='utf-8')
            n += 1
    print(f'物件 {len(ls)} 間，更新 {n} 個檔案')


if __name__ == '__main__':
    main()
