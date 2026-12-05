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
    ['nightmare', '第零節'], ['haunt', '鬼屋客滿'], ['loop', '重來的星期五'], ['eighth', '第八節課']
  ];
  var STORE = 'https://apps.apple.com/tw/app/id6832249694';
  var me = -1;
  STORIES.forEach(function (s, i) { if (s[0] === id) me = i; });
  if (me < 0) return;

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
    '.mx-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,20,24,.95);color:#eee;padding:10px 16px;border-radius:10px;font-size:14px;z-index:99}';
  document.head.appendChild(css);

  function toast(t) {
    var d = document.createElement('div'); d.className = 'mx-toast'; d.textContent = t;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200);
  }

  function share(ending) {
    var text = '我在《謎匣》破了《' + STORIES[me][1] + '》' + (ending ? '，拿到結局「' + ending + '」' : '') + '。你敢一個人玩嗎？';
    if (navigator.share) {
      navigator.share({ title: '謎匣', text: text, url: STORE }).catch(function () {});
      return;
    }
    var all = text + ' ' + STORE;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(all).then(function () { toast('已複製，貼給朋友就好'); }, function () { toast(all); });
    } else toast(all);
  }

  function decorate(card) {
    if (card.querySelector('.mx-more')) return;
    var h2 = card.querySelector('h2');
    var ending = h2 ? h2.textContent.trim() : '';
    var n = pickNext();
    var box = document.createElement('div'); box.className = 'mx-more';
    var html = '';
    if (n >= 0) html += '<div class="mx-rec">下一個抽屜：<b>《' + STORIES[n][1] + '》</b></div>';
    else html += '<div class="mx-rec">十個抽屜都打開過了。還有沒拿到的結局嗎？</div>';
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
