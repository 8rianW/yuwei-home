"""產生「新青安資格」頁 qingan/index.html。內容在 tools/qingan.html，樣式在 qingan/qingan.css。
利率直接讀首頁試算工具的 QA 設定：利率變動時先改 index.html 的 QA，再執行 python3 tools/build_qingan.py，
並核對 tools/qingan.html 裡的日期。"""
import html, re
import build_pages as b

VER = '2'
line = b.esc(b.LINE_URL)

# 常見問題：頁面和給搜尋引擎看的資料用同一份
QS = [
    ('屋主現在租給別人，可以買嗎？', '租約還沒結束，就不能用新青安。先用其他房貸買、等房客搬走再轉過來，也拿不到優惠利率。所以看房時，要先問有沒有租約。'),
    ('可以分租一個房間嗎？', '不行。分租房間、頂樓加蓋出租、當公益出租人都不行。銀行查到會停掉補貼，多領的也要還回去。'),
    ('我跟家人共有一間老家，還能申請嗎？', '有機會。你、配偶和未成年子女的持分，換算成建物面積，合計不到 40 平方公尺（約 12 坪）就可以。'),
    ('可以先申請好額度，再去找房子嗎？', '不行，銀行要先有房子才能審。可以先把所得、負債給銀行看，問大概能貸多少。'),
    ('買了之後，多久內要申請？', '看謄本上的登記日期，要在 6 個月內申請。'),
    ('一定貸得到 8 成嗎？', '不一定。銀行會看房子的估價、你的收入、負債和信用。頭期款最好多留一點，不要剛好抓 2 成。'),
]


def stairs():
    m = re.search(r'const QA=y=>y<3\?([\d.]+):y===3\?([\d.]+):y===4\?([\d.]+):y===5\?([\d.]+):([\d.]+);', b.idx)
    assert m, '首頁找不到青安利率設定'
    out, bal, n = [], 1e7, 480
    for r, months, t in zip(map(float, m.groups()), (36, 12, 12, 12, 0), ('第 1–3 年', '第 4 年', '第 5 年', '第 6 年', '第 7 年起')):
        i = r / 1200
        pay = bal * i / (1 - (1 + i) ** -n)
        out.append(f'<li><span>{t}</span><b>{r:g}<i>%</i></b><em>每月 {round(pay, -2):,.0f} 元</em></li>')
        for _ in range(months):
            bal -= pay - bal * i
        n -= months
    return '<ol class="q-st">' + ''.join(out) + '</ol>'


qa = '\n'.join(f'  <details><summary><h3>{q}</h3></summary><p>{a}</p></details>' for q, a in QS)
body = (b.ROOT / 'tools/qingan.html').read_text(encoding='utf-8').strip().replace('{LINE}', line).replace('{STAIRS}', stairs()).replace('{QA}', qa)
title = '新青安資格 2026：年齡、所得、台中房價上限｜昱韋嚴選好宅'
desc = '新青安（青安 3.0）六項資格白話整理：未滿 50 歲、年所得 200 萬以下、名下無房、台中房價 2,000 萬以下。附額度、2026 年 12 月最新利率與每月還款。'
ld = [{'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in QS]}]
bar = f'<div class="q-bar"><a class="btn pri" href="./?k=first#tools">算我每月繳多少</a><a class="btn" href="{line}" target="_blank" rel="noopener">LINE 問昱韋</a></div>\n'
p = b.page('../', 'qingan', 'qingan/', title, desc, b.UPN + body, ld=ld, extra=bar)
# 標題字型只含常用字，這一頁標題多出來的字另外補抓
heads = ''.join(re.sub('<[^>]+>', '', x) for _, x in re.findall(r'<(h[1-3]|b)\b[^>]*>([\s\S]*?)</\1>', body))
miss = ''.join(sorted({c for c in html.unescape(heads) if c > '\u2fff' and c not in b.HAVE}))
if b.glyphs(body):
    p = p.replace(b.glyphs(body), '', 1)
font = f'<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400&display=swap&text={miss}" rel="stylesheet">\n' if miss else ''
p = p.replace('</head>', f'{font}<link rel="stylesheet" href="qingan/qingan.css?v={VER}">\n</head>')
(b.ROOT / 'qingan').mkdir(exist_ok=True)
(b.ROOT / 'qingan/index.html').write_text(p, encoding='utf-8')
print('新青安頁完成', len(p), '字；補字', miss)
