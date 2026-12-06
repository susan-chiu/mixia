/* 謎匣 1.2：「我的紀錄」用的統計（只在故事頁記錄，首頁 index.html 的「我的紀錄」分頁讀取）。
 * mixia_stats = { time:{故事:秒}, deaths:{故事:次}, deathBy:{'故事:死法':次}, hints:{故事:次}, since:時間戳 }
 * 非侵入式：包 window.die 計死亡；每 2 秒看 S.hints 的總和計提示；畫面開著才累計遊玩時間。 */
(function () {
  var m = location.pathname.match(/\/g\/([a-z0-9]+)\.html$/);
  if (!m) return;
  var id = m[1], K = 'mixia_stats';

  function load() {
    var o; try { o = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
    o = o || {};
    ['time', 'deaths', 'deathBy', 'hints'].forEach(function (k) { o[k] = o[k] || {}; });
    o.since = o.since || Date.now();
    return o;
  }
  function save(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function G(name) { try { return window.eval(name); } catch (e) { return undefined; } }

  /* 遊玩時間：畫面開著、不在標題畫面時，每 5 秒加 5 秒，15 秒寫一次 */
  var pending = 0;
  setInterval(function () {
    if (document.hidden) return;
    var t = document.getElementById('title');
    if (t && !t.hidden && t.offsetParent !== null) return;
    pending += 5;
    if (pending >= 15) flush();
  }, 5000);
  function flush() {
    if (!pending) return;
    var o = load(); o.time[id] = (o.time[id] || 0) + pending; pending = 0; save(o);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);

  /* 死亡 */
  function wrapDie() {
    var d = window.die;
    if (typeof d !== 'function' || d.__mx) return;
    var w = function (k) {
      try {
        var o = load(); o.deaths[id] = (o.deaths[id] || 0) + 1;
        var key = id + ':' + k; o.deathBy[key] = (o.deathBy[key] || 0) + 1; save(o);
      } catch (e) {}
      return d.apply(this, arguments);
    };
    w.__mx = true; window.die = w;
  }

  /* 提示：S.hints 的總和變大就記下差額（重新開始時總和變小，只更新基準） */
  var lastSum = null;
  setInterval(function () {
    var S = G('typeof S!=="undefined"?S:null');
    if (!S || !S.hints) return;
    var sum = 0; for (var k in S.hints) sum += +S.hints[k] || 0;
    if (lastSum !== null && sum > lastSum) { var o = load(); o.hints[id] = (o.hints[id] || 0) + (sum - lastSum); save(o); }
    lastSum = sum;
  }, 2000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapDie);
  else wrapDie();
})();
