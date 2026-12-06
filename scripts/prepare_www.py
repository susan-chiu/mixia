#!/usr/bin/env python3
"""把謎匣網頁版 (../mixia 或指定路徑) 複製進 www/，並加入 App 專用的觸控設定。
用法：python3 scripts/prepare_www.py [來源資料夾]
之後執行：npx cap sync ios
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, 'web')
WWW = os.path.join(ROOT, 'www')

APP_CSS = ('<style id="ios-app">html,body{-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;'
           'overscroll-behavior:none;-webkit-text-size-adjust:100%}'
           'img,svg,video{-webkit-user-drag:none;-webkit-touch-callout:none}</style>')

if os.path.exists(WWW):
    shutil.rmtree(WWW)
shutil.copytree(SRC, WWW, ignore=shutil.ignore_patterns('_*', '.*'))
shutil.copy(os.path.join(ROOT, 'app', 'native.js'), os.path.join(WWW, 'native.js'))
shutil.copy(os.path.join(ROOT, 'app', 'ux.js'), os.path.join(WWW, 'ux.js'))
shutil.copy(os.path.join(ROOT, 'app', 'ads.js'), os.path.join(WWW, 'ads.js'))
shutil.copy(os.path.join(ROOT, 'app', 'art.js'), os.path.join(WWW, 'art.js'))
shutil.copy(os.path.join(ROOT, 'app', 'extras.js'), os.path.join(WWW, 'extras.js'))
shutil.copy(os.path.join(ROOT, 'app', 'android.js'), os.path.join(WWW, 'android.js'))
shutil.copy(os.path.join(ROOT, 'app', 'notify.js'), os.path.join(WWW, 'notify.js'))
shutil.copy(os.path.join(ROOT, 'app', 'gc.js'), os.path.join(WWW, 'gc.js'))
shutil.copy(os.path.join(ROOT, 'app', 'reader.js'), os.path.join(WWW, 'reader.js'))
shutil.copy(os.path.join(ROOT, 'app', 'stats.js'), os.path.join(WWW, 'stats.js'))
# Android 正式廣告單元：Codemagic Android 流程用環境變數帶入；沒有就留空，ads.js 會改用 Google 測試單元
import json as _json
_aa = {k: v for k, v in {'hint': os.environ.get('MIXIA_ANDROID_HINT_ID', ''),
                         'unlock': os.environ.get('MIXIA_ANDROID_UNLOCK_ID', '')}.items() if v}
open(os.path.join(WWW, 'android-ads.js'), 'w', encoding='utf8').write(
    '// 由 scripts/prepare_www.py 產生\nwindow.MIXIA_ANDROID_ADS = ' + _json.dumps(_aa) + ';\n')

n = 0
for d, _, files in os.walk(WWW):
    for f in files:
        if not f.endswith('.html'):
            continue
        p = os.path.join(d, f)
        s = open(p, encoding='utf8').read()
        if not s.lstrip().lower().startswith('<!doctype'):
            # 首頁在 Artifact 上是片段，App 裡要包成完整網頁並避開瀏海
            s = ('<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n'
                 '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
                 '<style>#app{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px)}</style>\n'
                 + s.replace('<body>', '').replace('</body>', '') )
            first = s.find('<div id="app"')
            assert first > 0, p
            s = s[:first] + '</head>\n<body>\n' + s[first:] + '\n</body>\n</html>\n'
        rel = os.path.relpath(WWW, d).replace(os.sep, '/')
        rel = '' if rel == '.' else rel + '/'
        # Google Fonts 改用 App 內建字型（離線也正常）
        s = re.sub(r'<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\n?', '', s)
        if 'fonts/fonts.css' not in s:
            s = s.replace('</head>', f'<link rel="stylesheet" href="{rel}fonts/fonts.css">\n</head>', 1)
        # 音效與震動、體驗設定、廣告：要比遊戲程式更早載入
        if 'native.js' not in s:
            s = re.sub(r'(<head[^>]*>)', lambda m: m.group(1) + f'\n<script src="{rel}native.js"></script>\n<script src="{rel}ux.js"></script>\n<script src="{rel}android-ads.js"></script>\n<script src="{rel}ads.js"></script>\n<script src="{rel}art.js"></script>\n<script src="{rel}extras.js"></script>\n<script src="{rel}android.js"></script>\n<script src="{rel}notify.js"></script>\n<script src="{rel}gc.js"></script>\n<script src="{rel}reader.js"></script>\n<script src="{rel}stats.js"></script>', s, count=1)
        if 'id="ios-app"' not in s:
            s = re.sub(r'</head>', APP_CSS + '\n</head>', s, count=1)
            open(p, 'w', encoding='utf8').write(s)
            n += 1
print(f'www ready: {n} pages patched from {SRC}')
