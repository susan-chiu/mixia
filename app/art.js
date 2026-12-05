/* 謎匣：把故事裡程式畫的場景背景、角色頭像換成 AI 生成的圖片。
 * 非侵入式：不改故事檔。圖片放在 web/v/art/{故事}_bg_{場景}.jpg、{故事}_face_{角色}.jpg，
 * 並在下面 ART 登記。沒登記或載入失敗的，自動維持原本程式畫的樣子。 */
(function () {
  var m = location.pathname.match(/\/g\/([a-z0-9]+)\.html$/);
  if (!m) return;
  var id = m[1];

  var ART = {
    yunding: {
      bg: ['bus', 'lobby', 'room', 'corridor', 'redvest', 'basement', 'floor4', 'exit'],
      face: ['xk', 'yq', 'teacher', 'driver']
    },
    metro: {
      bg: ['station', 'car', 'stopped', 'dark', 'cab'],
      face: ['rt', 'chou', 'hao', 'ama', 'kevin', 'hat', 'hat2', 'cond', 'worker']
    },
    wonders: {
      bg: ['corridor', 'club', 'music', 'stairs', 'art', 'toilet', 'library', 'lab'],
      face: ['an', 'qq', 'dm', 'lin', 'hsu']
    },
    live: {
      bg: ['room', 'gate', 'carousel', 'haunted', 'staff', 'wheel'],
      face: ['yoru', 'xg2', 'bao']
    }
  };
  var a = ART[id];
  if (!a) return;
  var base = '../v/art/' + id + '_';

  var css = document.createElement('style');
  css.textContent =
    '#sceneArt img.art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.78) saturate(.9);animation:artIn 1.2s ease}' +
    '@keyframes artIn{from{opacity:0}}' +
    '.pt img.art{display:block;width:100%;height:100%;object-fit:cover}';
  document.head.appendChild(css);

  // 先預載，切場景、換人說話時才不會閃
  a.bg.forEach(function (k) { new Image().src = base + 'bg_' + k + '.jpg'; });
  a.face.forEach(function (k) { new Image().src = base + 'face_' + k + '.jpg'; });

  function hookScene() {
    var art = document.getElementById('sceneArt'), sc = document.getElementById('scene');
    if (!art || !sc) return;
    function apply() {
      var k = sc.dataset.k;
      if (!k || a.bg.indexOf(k) < 0 || art.querySelector('img.art')) return;
      var img = new Image();
      img.className = 'art'; img.alt = '';
      img.onerror = function () { img.remove(); };
      img.src = base + 'bg_' + k + '.jpg';
      art.appendChild(img);
    }
    new MutationObserver(apply).observe(art, { childList: true });
    apply();
  }

  function hookPortrait() {
    var orig = window.addPortrait;
    if (typeof orig !== 'function') return;
    window.addPortrait = function (box, st) {
      var r = orig.apply(this, arguments);
      try {
        var key = st && st.who;
        if (a.face.indexOf(key) < 0) return r;
        var pt = box.querySelector('.pt');
        if (!pt) return r;
        var img = new Image();
        img.className = 'art'; img.alt = '';
        img.onload = function () { pt.innerHTML = ''; pt.appendChild(img); };
        img.src = base + 'face_' + key + '.jpg';
      } catch (e) {}
      return r;
    };
  }

  function init() { try { hookScene(); hookPortrait(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
