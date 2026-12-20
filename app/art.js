/* 謎匣：把故事裡程式畫的場景背景、角色頭像換成 AI 生成的圖片。
 * 非侵入式：不改故事檔。圖片放在 web/v/art/{故事}_bg_{場景}.jpg、{故事}_face_{角色}.jpg，
 * 並在下面 ART 登記。沒登記或載入失敗的，自動維持原本程式畫的樣子。 */
(function () {
  var m = location.pathname.match(/\/g\/([a-z0-9]+)\.html$/);
  if (!m) return;
  var id = m[1];

  var ART = {
    '1996': {
      bg: ['radio', 'library', 'classroom', 'tower', 'roof', 'home']
    },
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
    },
    seventh: {
      bg: ['trail', 'fog', 'hut', 'window', 'stream', 'ridge'],
      face: ['zhe', 'zhe2', 'mi', 'hu', 'ting', 'jie'],
      photo: ['ph1', 'ph2', 'ph3', 'ph4', 'ph5']
    },
    nightmare: {
      bg: ['desk', 'classroom', 'stairs', 'nurse', 'bedroom', 'mirror'],
      face: ['xj', 'mom'],
      photo: ['b1', 'b2', 'b3', 'b4', 'b5']
    },
    haunt: {
      bg: ['gate', 'lobby', 'corridor', 'dark', 'office', 'field'],
      face: ['py', 'bh', 'huang', 'xiu'],
      photo: ['t1', 't2', 't3', 't4', 't5']
    },
    loop: {
      bg: ['classroom', 'hall', 'oldstairs'],
      face: ['kui', 'da', 'chen'],
      photo: ['l1', 'l2', 'l3', 'l4', 'l5']
    },
    eighth: {
      bg: ['classroom', 'window', 'screen', 'museum', 'dawn'],
      face: ['ming', 'yu', 'k'],
      photo: ['p1', 'p2', 'p3', 'p4', 'p5']
    },
    lastclass: {
      bg: ['stairs', 'classroom', 'radio', 'board', 'roof'],
      face: ['kq', 'yx', 'xy', 'zz', 'qq', 'qq2'],
      photo: ['ph1', 'ph2', 'ph3', 'ph4', 'ph5', 'ph6']
    },
    redline: {
      bg: ['road', 'hall', 'room', 'temple', 'well', 'door'],
      face: ['ya', 'kai', 'zhen', 'by', 'ama', 'xl'],
      photo: ['r1', 'r2', 'r3', 'r4', 'r5', 'r6']
    },
    nightshift: {
      bg: ['gate', 'guard', 'line', 'cctv', 'warehouse', 'dawn'],
      face: ['yc', 'hao', 'mina', 'hei', 'lin', 'lin2'],
      photo: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6']
    },
    narrator: {
      bg: ['bedroom', 'gate', 'hall', 'studio', 'booth', 'end'],
      face: ['xiaopei', 'zhe', 'wanqing'],
      photo: ['gatelog', 'waveform', 'polaroid', 'booth_door', 'script']
    }
  };
  var a = ART[id];
  if (!a) return;
  var base = '../v/art/' + id + '_';

  var css = document.createElement('style');
  css.textContent =
    '#sceneArt img.art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.78) saturate(.9);animation:artIn 1.2s ease}' +
    '@keyframes artIn{from{opacity:0}}' +
    '.pt img.art{display:block;width:100%;height:100%;object-fit:cover}' +
    '.photo .pimg.art{height:auto;aspect-ratio:4/3;background:#111 center/cover no-repeat;place-items:end start;padding:6px 8px;box-sizing:border-box;text-shadow:0 1px 3px #000,0 0 8px #000}' +
    '.art-zoom{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;margin-top:10px;box-shadow:0 6px 18px rgba(0,0,0,.5)}' +
    'li .art-thumb{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;margin:6px 0}';
  document.head.appendChild(css);

  // 先預載，切場景、換人說話時才不會閃
  a.bg = a.bg || []; a.face = a.face || []; a.photo = a.photo || [];
  a.bg.forEach(function (k) { new Image().src = base + 'bg_' + k + '.jpg'; });
  a.face.forEach(function (k) { new Image().src = base + 'face_' + k + '.jpg'; });
  a.photo = a.photo || [];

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

  // 劇情照片：PHOTOS 是故事檔的頂層 const，用名字查得到（不是 window 屬性）
  function photos() { try { return typeof PHOTOS !== 'undefined' ? PHOTOS : null; } catch (e) { return null; } }
  function photoSrc(pid) { return a.photo.indexOf(pid) >= 0 ? base + pid + '.jpg' : null; }
  function idByLabel(time, name) {
    var P = photos(); if (!P) return null;
    for (var k in P) { if (P[k].time === time && P[k].name === name) return k; }
    return null;
  }
  function hookPhotos() {
    if (!a.photo.length) return;
    a.photo.forEach(function (k) { new Image().src = base + k + '.jpg'; });
    // ① 拍到照片的那一刻
    var orig = window.renderPhoto;
    if (typeof orig === 'function') {
      window.renderPhoto = function (st) {
        var r = orig.apply(this, arguments);
        try {
          var src = st && photoSrc(st.id);
          var all = document.querySelectorAll('.photo .pimg');
          var el = all[all.length - 1];
          if (src && el) {
            var img = new Image();
            img.onload = function () { el.classList.add('art'); el.style.backgroundImage = 'url(' + src + ')'; };
            img.src = src;
          }
        } catch (e) {}
        return r;
      };
    }
    // ② 放大照片找線索的謎題：點了哪張，就在說明上方顯示那張
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#ph .opt');
      if (!b) return;
      setTimeout(function () {
        try {
          var t = (b.textContent || '').split('\u3000');
          var pid = idByLabel(t[0].trim(), (t[1] || '').trim()), src = pid && photoSrc(pid);
          var zoom = document.getElementById('zoom'); if (!zoom || !src) return;
          var img = document.getElementById('artZoom');
          if (!img) { img = document.createElement('img'); img.id = 'artZoom'; img.className = 'art-zoom'; img.alt = ''; zoom.parentNode.insertBefore(img, zoom); }
          img.onerror = function () { img.remove(); };
          img.src = src;
        } catch (x) {}
      }, 0);
    }, true);
    // ③ 相簿清單：每一筆加縮圖
    new MutationObserver(function () {
      var lis = document.querySelectorAll('li');
      for (var i = 0; i < lis.length; i++) {
        var li = lis[i];
        if (li.dataset.artDone) continue;
        var ts = li.querySelector('.ts'), b = li.querySelector('b');
        if (!ts || !b) continue;
        li.dataset.artDone = '1';
        var pid = idByLabel(ts.textContent.trim(), b.textContent.trim()), src = pid && photoSrc(pid);
        if (!src) continue;
        var img = document.createElement('img'); img.className = 'art-thumb'; img.alt = '';
        img.onerror = function () { this.remove(); };
        img.src = src;
        b.parentNode.insertBefore(img, b.nextSibling);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  function init() { try { hookScene(); hookPortrait(); hookPhotos(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
