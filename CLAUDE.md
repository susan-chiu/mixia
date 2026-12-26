# 謎匣 Mixia

青少年（13+）恐怖／懸疑解謎 App，十四個獨立故事。作者 Susan（邱鈺珊），台灣高雄。
網頁內容用 Capacitor 包成 iOS App，已在 App Store 上架。

**跟 Susan 說話一律用繁體中文，結論先講，句子短。她不是工程師，不要丟程式碼給她看，
講「改了什麼、結果如何、下一步做什麼」就好。**

---

## 專案結構

```
web/            App 的全部內容（會被 prepare_www.py 複製成 www/）
  index.html    首頁。十四個抽屜、結局圖鑑、死亡圖鑑。注意：這是「片段」不是完整網頁，
                prepare_www.py 會幫它包上 <html><head>
  trailers.js   每個故事的封面、預告片分鏡、集數資料（DATA 物件）
  g/*.html      十個故事，每個都是獨立的單檔 HTML，自帶劇本與解謎邏輯
  v/            影片與圖片素材（{id}_poster.jpg、{id}_scare.jpg、1996_*.mp4）
  fonts/        子集化過的 woff2（只含遊戲裡出現過的字）
app/            只會注入 App、網頁版不載入的腳本（prepare_www.py 負責注入）
  native.js     音效（iOS audio session）與震動。不要把廣告寫進來。
                **不要加任何會在啟動時設定 AVAudioSession 的原生外掛**（12/08 TextToSpeech 外掛害 iPhone 全部沒音效；
                capacitor.config.json 的 ios.includePlugins 已把它排除，iPhone 朗讀用 WebView 的 speechSynthesis）
  ux.js         設定（驚嚇強度、震動、字級、放慢計時）、新手導覽、localStorage 備份
  ads.js        AdMob 獎勵式廣告
  art.js        故事內場景背景、角色頭像換成 AI 圖（依 ART 清單）
  extras.js     破關畫面的「打開下一個抽屜」推薦、「分享給朋友」、系統評分視窗（60 天最多一次）
  android.js    Android 返回鍵：先關視窗、故事裡回首頁、首頁縮到背景
  notify.js     晚上提醒（本機通知，21:30，2/5/12 天後；玩家同意才排，設定可關）
  reader.js     故事上方列的「對話紀錄」「語音朗讀」與「自動播放」（自動：台詞、證物、過場自動前進，選擇／謎題停下；mixia_auto）
  stats.js      「我的紀錄」統計：遊玩時間、死亡（包 window.die）、提示次數 → mixia_stats；首頁第 4 個分頁 statsView() 讀取
  gc.js         Game Center 成就（只有 iOS；依本機進度計算，原生端 ios/App/App/GameCenterPlugin.swift，
                由 MainViewController 註冊；成就清單與圖在 store/gamecenter.md、store/gamecenter/）
scripts/
  prepare_www.py   web/ → www/，注入三支腳本、換掉 Google Fonts、加 iOS 觸控 CSS
  build_fonts.py   重新子集化字型
ios/App/        Xcode 專案（Capacitor 7 + Swift Package Manager）
android/        Android 專案（Capacitor 7，targetSdk 36，2026-12-05 新增）
codemagic.yaml  CI：ios-release 建 IPA 上 TestFlight；android-release 建已簽章 AAB
store/          上架文案、審查備註、截圖
```

十四個故事的 id（順序即首頁抽屜順序）：
`1996` `yunding` `metro` `wonders` `live` `seventh` `nightmare` `haunt` `loop` `eighth` `lastclass` `redline` `nightshift` `narrator`

2026-12-20 新增拾肆《旁白》`narrator`：校園心理，五章，同伴阿哲可能消失，四結局（隱藏結局「我在裡面」）。圖 16 張，劇本在 Claude Docs「謎匣恐怖劇本：第拾肆匣《旁白》」；原始檔 /home/claude/work/stories/narrator.js，已登記首頁、art、廣告、提醒、預告分鏡。
2026-12-19 新增拾壹《第七節課》`lastclass`、拾貳《紅線》`redline`、拾參《夜班》`nightshift`：
- 以 eighth.html 引擎產生（產生腳本與劇本原始檔在 /home/claude/work/build_story.py、stories/*.js，不在版控；之後直接改 g/*.html 也可以）
- 新機制：限時選擇選錯或超時，同伴會消失（S.ch.lost_xxx），影響三種結局；台詞可用 `unless:'lost_xx'`／`when:'lost_xx'`
- 圖：art.js 已登記（背景、頭像、6 張照片）；驚嚇圖放在 v/art/{id}_scare.jpg；沒有 mp4 預告片，首頁用 trailers.js 的分鏡預告（圖片當背景）
- 劇本設定在 Claude Docs「謎匣恐怖劇本：第七節課・紅線・夜班」
- 這四個故事的 Game Center 成就：程式與圖已備好，1.3 才上（store/gamecenter.md）

---

## 重要識別碼

| 項目 | 值 |
|---|---|
| Bundle ID | `tw.mixia.riddlebox` |
| App Store Connect Apple ID | `6832249694` |
| 商店頁 | https://apps.apple.com/tw/app/id6832249694 |
| 支援／隱私頁 | https://susan-chiu.github.io/mixia/ |
| AdMob App ID | `ca-app-pub-9380365042342904~6948564955` |
| AdMob Hint Reward | `ca-app-pub-9380365042342904/5617116071` |
| AdMob Story Unlock | `ca-app-pub-9380365042342904/6677102219` |
| Codemagic workflow | `ios-release`（整合 `subverse_asc`） |

姊妹專案：潛境 SubVerse（Apple ID `6830555352`），同一個 Apple 帳號與 Codemagic 金鑰。

---

## 做事規則

**送審前一定要 Susan 明確說「送」。** 沒說就停在「新增以供審查」之前。

**Apple 登入、密碼、法律協議、雙重驗證一律請她自己完成。** 絕不代輸入密碼或金鑰。

**不要把廣告變成阻擋內容的東西。** 廣告載不到、外掛不存在、出錯時一律放行。
審查員那邊常常沒有廣告可播，擋住內容會直接被退件。

**改完一定要實際跑過再說做好了。** 用 Playwright 開 `www/` 的頁面點點看，
至少確認：沒有 console 錯誤、圖片影片載得到、解謎流程走得完。

---

## 開發流程

```bash
npm install
python3 scripts/prepare_www.py     # web/ → www/
npx cap sync ios                   # 同步到 Xcode 專案
```

本機測試直接用瀏覽器開 `www/index.html`（file:// 就可以，不需要起伺服器）。
`www/` 是產出物，已經在 `.gitignore`，只 commit `web/`。

改了遊戲文字或 `app/*.js` 裡的中文之後要重跑 `scripts/build_fonts.py`（12/06 起也會掃 app/），否則新字會用系統字型代替。

### 版本與建置

- `MARKETING_VERSION` 在 `ios/App/App.xcodeproj/project.pbxproj`，手動改（目前 1.3）；Android 是 codemagic.yaml 的 VERSION_NAME
- **版本號一旦被 Apple 核准就不能再上傳同號的 build**，要先升版號再建置
- iOS 最低版本 15.0（Codemagic 用 `xcode: latest`，Xcode 27 起不收 14.0）
- build 號由 Codemagic 自動抓 TestFlight 最新號 +1，不用手改
- 推上 `main` 之後要**手動到 Codemagic 按建置**（push webhook 沒有生效）
- 建置成功會自動上傳 TestFlight，內部測試群組「自己測試」

### 上架狀態的用詞

App Store Connect 的「已可發佈」是 Ready for Distribution，代表**已經上架**。
等待開發者發佈會寫「等待開發者發佈」。不要搞混，之前誤判過一次。

---

## 遊戲程式的慣例

每個 `g/*.html` 都是獨立單檔，共用同一套結構：

- `SCRIPT`：劇本陣列，每個節點有 `t`（文字）、`options`、`timeoutDie` 等
- `S`：存檔狀態，寫進 localStorage
- `current()` `next()` `render()` `jumpTo(n)`：流程控制，都是頂層宣告
- `die()` 是 function declaration，所以可以用 `window.die` 包起來改寫
- `#moreHint`：提示表單裡的「開啟下一個提示」按鈕，`ads.js` 用捕獲階段攔它
- `.jump`：jump scare 的滿版覆蓋層，`--d` 是延遲秒數

`app/` 底下三支腳本都是**非侵入式**的：用事件攔截、MutationObserver、包裝既有函式來
加功能，不去改十個故事檔。新功能盡量維持這個做法，否則要改十個檔案。

---

## Android 版（2026-12-05 開始）

- 套件名稱 `tw.mixia.riddlebox`，Google Play 開發者帳號沿用潛境那個（個人帳號）
- 個人帳號的新 App 要先跑**封閉測試：12 位以上測試者、連續 14 天**，才能申請正式版。做法照潛境的 `封閉測試招募.md`
- 上傳金鑰 `mixia-upload-key.jks`（alias `mixia`）在 Susan 手上，Codemagic 參照名稱是 SHA-256 指紋 `C7:1D:…:A4:66`（12/09 上傳時沒改名，codemagic.yaml 已對應）；金鑰不進版控
- AdMob Android（12/05 建立）：App ID `ca-app-pub-9380365042342904~5778849287`、
  Hint Reward `ca-app-pub-9380365042342904/4465767614`、Story Unlock `ca-app-pub-9380365042342904/6221702414`，
  已寫在 build.gradle 與 ads.js。AdMob 要等 Play 上架並連結商店後才會解除「廣告放送受限」
- `ads.js` 依平台選廣告單元；ATT 只在 iOS 問。`extras.js` 分享連結與分享卡文字依平台換成 Google Play
- 圖示、啟動畫面由 iOS 的發光寶盒圖用 `@capacitor/assets` 產生（adaptive icon 背景色 #181f33）
- 12/09：封閉測試 Alpha 已送審（版本 2 (1.2.0)，Codemagic build #2）。測試名單用 Google 群組 mixia-testers@googlegroups.com（任何人可加入、成員名單只有 Susan 看得到），開放 178 國。
  招募連結：群組 https://groups.google.com/g/mixia-testers → 測試 https://play.google.com/apps/testing/tw.mixia.riddlebox；訊息在 store/play/封閉測試招募訊息.txt；
  Android 宣傳片結尾 QR 指向群組（/home/claude/work/promo/make_android.py）。應用程式內容 10 項、商店設定、商店資訊（素材已標 AI 生成）都已完成。
- 第一個 AAB 要手動上傳 Play Console；之後可接 Codemagic 自動上傳（需服務帳號 JSON）

## 廣告設計（1.1 起，已上線）

- 提示：免費 3 次，用完看一段獎勵式廣告再換 3 次
- 解鎖：第柒～拾肆匣（`nightmare` `haunt` `loop` `eighth` `lastclass` `redline` `nightshift` `narrator`）看一段廣告永久開啟
- 第壹～陸匣完全免費
- 沒有插頁廣告、沒有橫幅（Susan 決定的，不要自己加回來）
- ATT：先跳自製說明畫面再跳系統追蹤授權視窗，只問一次

---

## 版本狀態

- 1.0：已上架
- 1.1（build 4）：已上架，含 AdMob 獎勵式廣告、ATT；App Store Connect 的「App 隱私權」已宣告追蹤
- 1.2（build 12）：**2026-12-26 送審，等待審查，通過後自動上架**。十四個故事、17 個 Game Center 成就、8 張新截圖、行銷 URL（給 AdMob 驗證 app-ads.txt）；中國大陸兩份聲明都答「否」並保留供應。內容：新封面 9 張、驚嚇圖 6 張、貳參伍陸柒捌六支預告片與驚嚇音效、iOS 15 最低版本
- 1.3：開發中（2026-12-26 起）。新增 5 個 Game Center 成就（四個新故事＋十四個抽屜）。1.2 還在審查，App Store Connect 要等 1.2 上架後才能新增 1.3 版本

## 待辦（1.3）

- （已完成 12/26）5 個新成就已建好、1.3 已打包上 TestFlight（Codemagic #19）
- Susan 試裝 1.3 → 1.2 上架後，App Store Connect 新增 1.3 版本（填 store/listing.md 的 1.3 更新內容、行銷 URL、勾 Game Center）→ 成就加進同一批 → 她說「送」才送
- 1.2 上架後等 24 小時以上，AdMob 按「檢查更新」確認 app-ads.txt 驗證通過（iOS 靠版本頁的「行銷 URL」，已上架版本不能改，只能跟新版本送）
- build 含 Game Center 授權，版本頁一定要勾 Game Center 才能送審

## 1.2 紀錄（已送審）

- 預告片壓縮：960×540、x264 CRF 28 preset slow、AAC 96k（12/05 起，比 CRF 25 小約 35%，畫質看不出差別）
- 已加入：陸 `seventh`、柒 `nightmare`、捌 `haunt`（2026-12-03）、玖 `loop`（12-05 補齊 6 段）、肆 `wonders`（12-06 補齊 6 段，42 秒）、拾 `eighth`（12-07 六段，39 秒；鏡頭 6 手掌貼窗還沒生，到了再換結尾），皆 16:9 橫式 960×540
- 剩下的預告片：拾 `eighth` 最後一個鏡頭（手電筒照窗、手掌貼玻璃），可有可無
- 剪接腳本參數：鏡頭照順序接、每段修掉慢開頭，總長約 40 秒；各段先 loudnorm -18 再整支 -14.4 LUFS，頭尾淡入淡出
- 故事內圖片（場景背景、角色頭像、劇情照片）：`app/art.js` 依 ART 清單把圖疊上去，圖放 `web/v/art/`。
  已完成：貳 `yunding`（8 背景＋4 頭像）、參 `metro`（5 背景＋9 頭像）、肆 `wonders`（8 背景＋5 頭像）、伍 `live`（6 背景＋3 頭像）、陸 `seventh`（6 背景＋6 頭像＋5 照片；12/06 幫阿傑 jie 加了 3 句台詞，舊存檔用 S.v 轉換位置）、柒 `nightmare`（6 背景＋2 頭像＋5 夢日記照片），12/05，皆橫式 1200×900。捌 `haunt`（6 背景＋4 頭像＋5 監視器照片，12/08 GPT 生成；t3 是售票桌裁切暫用；品妤 py 頭像 12/08 已重做）。玖 `loop`（3 背景＋3 頭像＋5 照片，12/08 GPT；小葵 kui 頭像 12/08 已重做）。拾 `eighth`（5 背景＋3 頭像＋5 照片，12/08 GPT；bg_window 12/08 已重做成直式全黑）。壹 `1996`（6 背景，直式 900×1200，12/08）。**十個故事的圖全部到齊。**
  背景改用 3:4 直式；頭像壓到 256×256。角色長相以 Claude Docs「謎匣 角色設定表」為準，故事之間不混用參考圖。
  劇情照片：art.js 的 ART.{id}.photo 登記；包 renderPhoto（拍照當下拍立得）、#ph 放大謎題（#zoom 上方加 #artZoom）、
  相簿清單 li（依 .ts 時間＋b 名稱對 PHOTOS 找 id）三處都換。照片存 1000×750。
  素材收齊後再一起建 1.2（Susan 12/05 決定）。
- Susan 用 Google Flow 生成，提示詞在 Claude Docs「謎匣 預告片 Google Flow 提示詞」
- 有一個排程每隔一天中午 12:10 會產出下一個故事的提示詞
- （已完成）1.2 送審時：描述改用 store/listing.md 新版（拿掉「沒有廣告」，1.1 線上版還寫著）、貼 1.2 更新內容、審查備註用 store/review_notes.txt；截圖等素材到齊後重拍
- 12/06 新功能：首頁「繼續上次的故事」（mixia_last）、結局圖鑑「看線索」（index.html ENDING_CLUES）、晚上提醒、Game Center 成就、破關評分、對話紀錄＋自動播放＋語音朗讀（reader.js，TextToSpeech 外掛，mixia_tts）、我的紀錄（stats.js）
- （已完成）Game Center 送審前要做：App Store Connect 建 17 個成就（store/gamecenter.md）、1.2 版本頁打開 Game Center 並加入成就。
  Swift 只能在 Codemagic 編譯驗證；第一次建 1.2 時注意 GameCenterPlugin.swift 與 entitlements 簽章有沒有錯
- 素材到齊後：建 1.2 → TestFlight → Susan 試裝 → 她說「送」才送審
