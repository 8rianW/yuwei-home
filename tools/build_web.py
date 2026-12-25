"""產生網站作品頁 web/index.html。內容在 tools/web.html，樣式在 web/web.css。
改了內容、頁首頁尾或共用樣式版本後，在電腦上執行一次：python3 tools/build_web.py"""
import html, json, re
import build_pages as b

VER = '3'
body = (b.ROOT / 'tools/web.html').read_text(encoding='utf-8').strip().replace('{LINE}', b.esc(b.LINE_URL))
title = '網站規劃設計作品｜王昱韋｜8W HOME'
desc = '王昱韋本業是房仲，8W HOME 是他為自己的工作規劃設計的網站。公司也想做網站，可以找他聊。'
p = b.page('../', 'web', 'web/', title, desc, body, b.SITE + 'web/after.jpg')
heads = ''.join(re.sub('<[^>]+>', '', x) for x in re.findall(r'<h[1-3][^>]*>([\s\S]*?)</h[1-3]>', body))
miss = ''.join(sorted({c for c in html.unescape(heads) if c > '\u2fff' and c not in b.HAVE}))
p = re.sub(r'\n<link href="https://fonts[^"]*text=[^"&]*" rel="stylesheet">(?=\n<link rel="stylesheet" href="house/site)', '', p) if b.glyphs(body) else p
font = f'<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap&text={miss}" rel="stylesheet">\n' if miss else ''
# 網站重點是房仲：作品頁不給搜尋引擎收錄，也不列進網站地圖，只從首頁頁尾或直接傳連結進來
p = p.replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"', 1)
p = p.replace('</head>', f'{font}<link rel="stylesheet" href="web/web.css?v={VER}">\n</head>')
p, n = re.subn(r'<script src="house/house\.js[^>]*></script>', f'<script src="web/web.js?v={VER}"></script>', p)
assert n == 1 and 'content="noindex"' in p
(b.ROOT / 'web/index.html').write_text(p, encoding='utf-8')
print('作品頁完成', len(p), '字；補字', miss)
