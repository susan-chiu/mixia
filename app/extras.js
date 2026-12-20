/* 謎匣：故事破關畫面加上「下一個故事」推薦與「分享給朋友」。
 * 非侵入式：觀察舞台上出現的最終結局卡（.endcard 內有回首頁按鈕），在卡片最後補一塊。
 * 推薦的故事一律帶回首頁、選好那個抽屜，讓首頁照原本規則處理上鎖與廣告解鎖。 */
(function () {
  var m = location.pathname.match(/\/g\/([a-z0-9]+)\.html$/);
  if (!m) return;
  var id = m[1];
  var STORIES = [
    ['1996', '1996 的訊號'], ['yunding', '雲頂旅社住宿須知'], ['metro', '末班捷運'],
    ['wonders', '校園七大不可思議'], ['live', '幽靈直播'], ['seventh', '第七個人'],
    ['nightmare', '第零節'], ['haunt', '鬼屋客滿'], ['loop', '重來的星期五'], ['eighth', '第八節課'],
    ['lastclass', '第七節課'], ['redline', '紅線'], ['nightshift', '夜班'], ['narrator', '旁白']
  ];
  var C0 = window.Capacitor;
  var ANDROID = !!(C0 && C0.getPlatform && C0.getPlatform() === 'android');
  var STORE = ANDROID ? 'https://play.google.com/store/apps/details?id=tw.mixia.riddlebox'
                      : 'https://apps.apple.com/tw/app/id6832249694';
  var me = -1;
  STORIES.forEach(function (s, i) { if (s[0] === id) me = i; });
  if (me < 0) return;

  /* 首頁「繼續上次的故事」：在故事裡按開始／繼續就記下來，看到最終結局就標成已完成 */
  function setLast(done) {
    try { localStorage.setItem('mixia_last', JSON.stringify({ id: id, t: Date.now(), done: !!done })); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#btnStart,#btnResume');
    if (b) setLast(false);
  }, true);

  function endings() {
    try { return JSON.parse(localStorage.getItem('mixia_endings') || '{}') || {}; } catch (e) { return {}; }
  }
  function pickNext() {
    var done = endings();
    for (var k = 1; k < STORIES.length; k++) {
      var i = (me + k) % STORIES.length;
      var d = done[STORIES[i][0]];
      if (!d || !d.length) return i;
    }
    return -1;
  }

  var css = document.createElement('style');
  css.textContent =
    '.mx-more{margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.12);display:flex;flex-direction:column;gap:10px}' +
    '.mx-more .mx-rec{font-size:14px;line-height:1.6;color:var(--muted,#9aa)}' +
    '.mx-more .mx-rec b{color:var(--text,#eee)}' +
    '.mx-more .row{display:flex;gap:10px;flex-wrap:wrap}' +
    '.mx-card-ov{position:fixed;inset:0;z-index:98;background:rgba(5,5,8,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px}' +
    '.mx-card-ov img{max-width:100%;max-height:70vh;border-radius:12px;-webkit-touch-callout:default!important}' +
    '.mx-card-ov p{color:#bbb;font-size:14px;margin:0}' +
    '.mx-card-ov .row{display:flex;gap:10px}' +
    '.mx-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,20,24,.95);color:#eee;padding:10px 16px;border-radius:10px;font-size:14px;z-index:99}';
  document.head.appendChild(css);

  function toast(t) {
    var d = document.createElement('div'); d.className = 'mx-toast'; d.textContent = t;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200);
  }

  var NO = ['壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖', '拾'];

  function loadImg(src) {
    return new Promise(function (ok, bad) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = bad; i.src = src; });
  }
  function wrapLines(ctx, text, max) {
    var out = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var t = line + text[i];
      if (ctx.measureText(t).width > max && line) { out.push(line); line = text[i]; } else line = t;
    }
    if (line) out.push(line);
    return out;
  }
  // 結局分享卡：1080×1920（IG 限動比例），用該故事的封面當底，不放劇情真相
  function makeCard(ending) {
    var W = 1080, H = 1920, SERIF = '"Noto Serif TC", serif', SANS = '"Noto Sans TC", sans-serif';
    var fonts = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('900 96px "Noto Serif TC"'), document.fonts.load('600 48px "Noto Serif TC"'),
      document.fonts.load('500 40px "Noto Sans TC"')]).catch(function () {}) : Promise.resolve();
    return Promise.all([loadImg('../v/' + id + '_poster.jpg').catch(function () { return null; }), fonts]).then(function (r) {
      var img = r[0], c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d');
      x.fillStyle = '#0a0a0d'; x.fillRect(0, 0, W, H);
      if (img) {
        var ph = 1440, sc = Math.max(W / img.width, ph / img.height), w = img.width * sc, h = img.height * sc;
        x.drawImage(img, (W - w) / 2, 0, w, h);
      }
      var g = x.createLinearGradient(0, 700, 0, 1380);
      g.addColorStop(0, 'rgba(10,10,13,0)'); g.addColorStop(1, 'rgba(10,10,13,1)');
      x.fillStyle = g; x.fillRect(0, 700, W, H - 700);
      var tg = x.createLinearGradient(0, 0, 0, 260);
      tg.addColorStop(0, 'rgba(10,10,13,.75)'); tg.addColorStop(1, 'rgba(10,10,13,0)');
      x.fillStyle = tg; x.fillRect(0, 0, W, 260);
      x.textBaseline = 'alphabetic'; x.textAlign = 'left';
      x.fillStyle = '#e9e1c8'; x.font = '900 56px ' + SERIF; x.fillText('謎匣', 80, 140);
      x.fillStyle = 'rgba(233,225,200,.6)'; x.font = '500 30px ' + SANS; x.fillText('十四個抽屜，十四個恐怖解謎故事', 80, 192);
      var y = 1300;
      x.fillStyle = '#d9a441'; x.font = '600 40px ' + SERIF; x.fillText('第' + NO[me] + '匣', 80, y);
      y += 120; x.fillStyle = '#f2ecdc'; x.font = '900 96px ' + SERIF;
      wrapLines(x, '《' + STORIES[me][1] + '》', W - 160).forEach(function (l) { x.fillText(l, 70, y); y += 118; });
      if (ending) {
        y += 10; x.fillStyle = '#e9e1c8'; x.font = '600 52px ' + SERIF;
        wrapLines(x, '結局 · ' + ending, W - 160).forEach(function (l) { x.fillText(l, 80, y); y += 70; });
      }
      y += 30; x.fillStyle = 'rgba(233,225,200,.75)'; x.font = '500 40px ' + SANS;
      x.fillText('我打開了這個抽屜。你敢一個人玩嗎？', 80, y);
      x.fillStyle = 'rgba(233,225,200,.2)'; x.fillRect(80, H - 190, W - 160, 2);
      x.fillStyle = 'rgba(233,225,200,.85)'; x.font = '500 36px ' + SANS;
      x.fillText((ANDROID ? 'Google Play' : 'App Store') + ' 搜尋「謎匣」', 80, H - 110);
      return c.toDataURL('image/png');
    });
  }

  function shareText(ending) {
    return '我在《謎匣》破了《' + STORIES[me][1] + '》' + (ending ? '，拿到結局「' + ending + '」' : '') + '。你敢一個人玩嗎？';
  }
  function textShare(ending) {
    var text = shareText(ending);
    if (navigator.share) { navigator.share({ title: '謎匣', text: text, url: STORE }).catch(function () {}); return; }
    var all = text + ' ' + STORE;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(all).then(function () { toast('已複製，貼給朋友就好'); }, function () { toast(all); });
    } else toast(all);
  }
  function showCard(url, ending) {
    var ov = document.createElement('div');
    ov.className = 'mx-card-ov';
    ov.innerHTML = '<img alt="結局分享卡" src="' + url + '"><p>長按圖片就能存下來</p>' +
      '<div class="row"><button class="btn" type="button" data-c="text">改傳文字</button><button class="btn ghost" type="button" data-c="close">關閉</button></div>';
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      if (b.dataset.c === 'text') textShare(ending);
      ov.remove();
    });
    document.body.appendChild(ov);
  }
  var busy = false;
  function share(ending) {
    if (busy) return; busy = true;
    var done = function () { busy = false; };
    var C = window.Capacitor, P = C && C.Plugins;
    var native = !!(C && C.isNativePlatform && C.isNativePlatform() && P && P.Share && P.Filesystem);
    makeCard(ending).then(function (url) {
      if (native) {
        return P.Filesystem.writeFile({ path: 'mixia_share.png', data: url.split(',')[1], directory: 'CACHE' })
          .then(function (r) { return P.Share.share({ title: '謎匣', text: shareText(ending) + ' ' + STORE, files: [r.uri], dialogTitle: '分享結局' }); })
          .catch(function (e) { if (!/cancel/i.test(String(e && (e.message || e)))) textShare(ending); });
      }
      return fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
        var f = new File([b], 'mixia.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          return navigator.share({ files: [f], text: shareText(ending) + ' ' + STORE }).catch(function () {});
        }
        showCard(url, ending);
      });
    }).catch(function () { textShare(ending); }).then(done, done);
  }

  /* 破關後請玩家評分：用系統內建的評分視窗（iOS／Google Play 自己會限制次數），
     我們再自己限制 60 天最多問一次。外掛不存在或出錯就什麼都不做。 */
  function askReview() {
    try {
      var P = window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins.InAppReview;
      if (!P) return;
      var last = +localStorage.getItem('mixia_review_at') || 0;
      if (Date.now() - last < 60 * 864e5) return;
      setTimeout(function () {
        if (!document.querySelector('.endcard')) return;
        try { localStorage.setItem('mixia_review_at', String(Date.now())); } catch (x) {}
        P.requestReview().catch(function () {});
      }, 3000);
    } catch (e) {}
  }

  function decorate(card) {
    if (card.querySelector('.mx-more')) return;
    setLast(true);
    askReview();
    var h2 = card.querySelector('h2');
    var ending = h2 ? h2.textContent.trim() : '';
    var n = pickNext();
    var box = document.createElement('div'); box.className = 'mx-more';
    var html = '';
    if (n >= 0) html += '<div class="mx-rec">下一個抽屜：<b>《' + STORIES[n][1] + '》</b></div>';
    else html += '<div class="mx-rec">每個抽屜都打開過了。還有沒拿到的結局嗎？</div>';
    html += '<div class="row">' +
      (n >= 0 ? '<button class="btn" type="button" data-mx="next">打開下一個抽屜</button>' : '') +
      '<button class="btn ghost" type="button" data-mx="share">分享給朋友</button></div>';
    box.innerHTML = html;
    var cap = card.querySelector('.cap');
    if (cap) card.insertBefore(box, cap); else card.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mx]'); if (!b) return;
      if (b.dataset.mx === 'share') share(ending);
      if (b.dataset.mx === 'next') {
        try { localStorage.setItem('mixia_sel', JSON.stringify(n)); } catch (x) {}
        location.href = '../index.html';
      }
    });
  }

  function scan(root) {
    var cards = (root || document).querySelectorAll('.endcard');
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].querySelector('a.home-link')) decorate(cards[i]);
    }
  }
  function init() {
    try {
      new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true });
      scan();
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
