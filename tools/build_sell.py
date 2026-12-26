"""產生「賣房怎麼進行」頁 sell/index.html。內容在 tools/sell.html，樣式在 sell/sell.css。
改了內容、頁首頁尾或共用樣式版本後，在電腦上執行一次：python3 tools/build_sell.py"""
import html, re
import build_pages as b

VER = '4'
line = b.esc(b.LINE_URL)
body = (b.ROOT / 'tools/sell.html').read_text(encoding='utf-8').strip().replace('{LINE}', line)
title = '台中賣房流程，從第一次聊到交屋｜王昱韋｜昱韋嚴選好宅'
desc = '在台中賣房子要經過哪些事？八個步驟，寫出房仲做什麼、屋主要做什麼。前兩步還不用簽委託，可以先弄清楚再決定。'
bar = f'<div class="s-bar"><a class="btn pri" href="{line}" target="_blank" rel="noopener">加 LINE 聊賣房</a><a class="btn" href="tel:0970819815">撥電話</a></div>\n'
p = b.page('../', 'sell', 'sell/', title, desc, body, extra=bar)
# 標題字型只含常用字，這一頁標題多出來的字另外補抓
heads = ''.join(re.sub('<[^>]+>', '', x) for _, x in re.findall(r'<(h[1-3]|b)\b[^>]*>([\s\S]*?)</\1>', body))
miss = ''.join(sorted({c for c in html.unescape(heads) if c > '\u2fff' and c not in b.HAVE}))
if b.glyphs(body):
    p = p.replace(b.glyphs(body), '', 1)
font = f'<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap&text={miss}" rel="stylesheet">\n' if miss else ''
p = p.replace('</head>', f'{font}<link rel="stylesheet" href="sell/sell.css?v={VER}">\n</head>')
(b.ROOT / 'sell').mkdir(exist_ok=True)
(b.ROOT / 'sell/index.html').write_text(p, encoding='utf-8')
print('賣房頁完成', len(p), '字；補字', miss)
