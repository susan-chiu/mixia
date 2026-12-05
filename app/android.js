/* 謎匣：Android 實體／手勢返回鍵。
 * 預設行為在首頁會直接關掉 App，在故事裡會跳回上一頁，容易誤觸。改成：
 * 先關掉最上層的視窗（分享卡、預告片、相簿／證物清單、設定），
 * 在故事裡回首頁，在首頁就把 App 縮到背景（不結束，進度也不會掉）。 */
(function () {
  var C = window.Capacitor;
  if (!C || !C.getPlatform || C.getPlatform() !== 'android') return;
  var App = C.Plugins && C.Plugins.App;
  if (!App || !App.addListener) return;
  App.addListener('backButton', function (ev) {
    try {
      var x;
      if ((x = document.querySelector('.mx-card-ov'))) { x.remove(); return; }
      if ((x = document.querySelector('.vt .vt-x'))) { x.click(); return; }
      var sh = document.getElementById('sheet');
      if (sh && !sh.hidden) { sh.hidden = true; return; }
      if (document.querySelector('.ux-ov')) {
        var b = document.querySelector('.ux-ov [data-close], .ux-ov .btn.ghost');
        if (b) b.click();
        return;   // 例如追蹤說明這種需要回答的視窗，返回鍵不動作
      }
      if (/\/g\/[a-z0-9]+\.html$/.test(location.pathname)) { location.href = '../index.html'; return; }
      if (App.minimizeApp) App.minimizeApp();
    } catch (e) {}
  });
})();
