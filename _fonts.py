"""Скачивает шрифты для сайта-портфолио (Prata + Cormorant Garamond italic + Onest) в web/fonts и генерирует web/fonts.css."""
import os
import re
import urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(BASE, "fonts")
CSS_OUT = os.path.join(BASE, "fonts.css")
URL = ("https://fonts.googleapis.com/css2?family=Prata"
       "&family=Cormorant+Garamond:ital,wght@1,500;1,600"
       "&family=Onest:wght@400;500;600;700&display=swap")
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
      "Chrome/124.0 Safari/537.36")
SUBSETS = {"cyrillic", "latin", "latin-ext"}

os.makedirs(FONTS, exist_ok=True)

req = urllib.request.Request(URL, headers={"User-Agent": UA})
css = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")

blocks = re.findall(r"/\*\s*([\w-]+)\s*\*/\s*(@font-face\s*\{[^}]+\})", css)
out = ["/* Локальные шрифты сайта HW GAMING. */"]
n = 0
for subset, block in blocks:
    if subset not in SUBSETS:
        continue
    fam = re.search(r"font-family:\s*'([^']+)'", block).group(1)
    style = re.search(r"font-style:\s*(\w+)", block).group(1)
    weight = re.search(r"font-weight:\s*([\d ]+?);", block).group(1).strip().replace(" ", "-")
    url = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
    name = f"{fam.replace(' ', '')}-{weight}{'i' if style == 'italic' else ''}-{subset}.woff2"
    data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30).read()
    with open(os.path.join(FONTS, name), "wb") as f:
        f.write(data)
    n += 1
    block = re.sub(r"src:\s*url\([^)]+\)\s*format\('woff2'\);", f'src: url("fonts/{name}") format("woff2");', block)
    out.append(block)

with open(CSS_OUT, "w", encoding="utf-8") as f:
    f.write("\n".join(out) + "\n")
total = sum(os.path.getsize(os.path.join(FONTS, x)) for x in os.listdir(FONTS))
print("files:", n, "total KB:", round(total / 1024, 1), "css:", CSS_OUT)
