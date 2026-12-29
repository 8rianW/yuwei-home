"""產生「筆記」目錄頁 notes/index.html。文章清單在 tools/build_pages.py 的 NOTES，樣式在 notes/notes.css。
新增文章：先做好那一頁，在 NOTES 加一行，再執行 python3 tools/build_notes.py"""
import html, re
import build_pages as b

VER = '1'


def stairs():
    """五階利率樓梯：和新青安頁同一個圖案"""
    x, w, o = [0, 112, 169, 226, 283], [112, 57, 57, 57, 57], []
    for i in range(5):
        y = 168 - i * 30
        o.append(f'<path fill="url(#nf)" d="M{x[i]} {y}h{w[i]}V230H{x[i]}z"/><path stroke="#ffe3b0" stroke-width="2" d="M{x[i]} {y}h{w[i]}"/>' + (f'<path stroke="#c29a62" stroke-opacity=".6" d="M{x[i]} {y}v30"/>' if i else ''))
    return '<svg viewBox="0 0 340 230" fill="none" aria-hidden="true"><defs><linearGradient id="nf" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffc87a" stop-opacity=".26"/><stop offset="1" stop-color="#ffc87a" stop-opacity="0"/></linearGradient></defs>' + ''.join(o) + '</svg>'


# 標題只在逗號後面換行
cut = lambda t: ''.join(f'<span>{b.esc(x)}</span>' for x in re.findall('[^，]+，?', t))

groups = {}
for n in b.NOTES:
    assert (b.ROOT / n[1] / 'index.html').exists(), '還沒有這一頁：' + n[1]
    groups.setdefault(n[0], []).append(n)
one = lambda n: (f'<a class="nt" href="{n[1]}"><span class="nt-im">' + (stairs() if n[5] == 'stairs' else f'<img src="{n[5]}" alt="" decoding="async">' if n[5] else '') + '</span>'
                 f'<span class="nt-tx"><h3>{cut(n[2])}</h3><p>{b.esc(n[3])}</p>' + (f'<small>{b.esc(n[4])}</small>' if n[4] else '') + '</span></a>')
body = ('<div class="nt-top"><h1><span>買賣房子，</span><br><span>先弄懂這些</span></h1><p>會影響你決定的事，查清楚寫在這裡。</p></div>'
        + ''.join(f'<section class="nt-g"><h2>{b.esc(g)}</h2><div>{"".join(map(one, ns))}</div></section>' for g, ns in groups.items())
        + f'<div class="nt-end"><h2>想問的這裡沒有？</h2><a class="btn pri" href="{b.esc(b.LINE_URL)}" target="_blank" rel="noopener">加 LINE 問昱韋</a></div>')
title = '買房賣房筆記：新青安資格、台中商圈介紹｜昱韋嚴選好宅'
desc = '買賣房子會遇到的規定和地區介紹，房仲王昱韋用白話整理：新青安六項資格、每月還款、太平樹孝商圈適合誰住。'
ld = [{'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': '買房賣房筆記', 'url': b.SITE + 'notes/', 'inLanguage': 'zh-Hant', 'mainEntity': {'@type': 'ItemList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n[2], 'url': b.SITE + n[1]} for i, n in enumerate(b.NOTES)]}},
      {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': '昱韋嚴選好宅', 'item': b.SITE}, {'@type': 'ListItem', 'position': 2, 'name': '筆記'}]}]
p = b.page('../', 'notes', 'notes/', title, desc, body, ld=ld)
heads = ''.join(re.sub('<[^>]+>', '', x) for _, x in re.findall(r'<(h[1-3])\b[^>]*>([\s\S]*?)</\1>', body))
miss = ''.join(sorted({c for c in html.unescape(heads) if c > '\u2fff' and c < '\ud800' and c not in b.HAVE}))
if b.glyphs(body):
    p = p.replace(b.glyphs(body), '', 1)
font = f'<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap&text={miss}" rel="stylesheet">\n' if miss else ''
p = p.replace('</head>', f'{font}<link rel="stylesheet" href="notes/notes.css?v={VER}">\n</head>')
(b.ROOT / 'notes').mkdir(exist_ok=True)
(b.ROOT / 'notes/index.html').write_text(p, encoding='utf-8')
print('筆記目錄完成', len(b.NOTES), '篇；補字', miss)
