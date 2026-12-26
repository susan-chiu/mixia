/* 謎匣 1.2：Game Center 成就（只有 iPhone；Android 與網頁版什麼都不做）。
 * 成就全部由本機進度算出來（mixia_endings、mixia_deaths、yunding_dex），送過的記在 mixia_gc_sent，
 * 所以舊玩家更新後第一次打開首頁，就會補拿已經達成的成就。
 * 原生端是 ios/App/App/GameCenterPlugin.swift（jsName: GameCenter）。
 * 成就 ID 要和 App Store Connect 建的一模一樣，清單見 store/gamecenter.md。 */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform() || !C.getPlatform || C.getPlatform() !== 'ios') return;
  var GC = C.Plugins && C.Plugins.GameCenter;
  if (!GC) return;

  var IDS = ['1996', 'yunding', 'metro', 'wonders', 'live', 'seventh', 'nightmare', 'haunt', 'loop', 'eighth'];
  // 第拾壹匣起的故事（1.3 起）。IDS 維持前十個：mixia_all_ten、mixia_endings_all 等成就的說明都寫「第壹到第拾匣」，不要改範圍
  var NEW_IDS = ['lastclass', 'redline', 'nightshift', 'narrator'];
  var ENDS = {
    '1996': ['重逢', '訊號'], yunding: ['全員生還', '新的守夜人', '獨自逃出', '守夜人的名字'],
    metro: ['末班車上的朋友', '各自的終點', '名偵探'], wonders: ['真相大白', '我們的秘密', '怪談社王牌'],
    live: ['真相直播', '沒播出的真相', '神級管理員'], seventh: ['不回頭', '還會再見', '山林嚮導'],
    nightmare: ['早安', '今晚見', '清醒夢大師'], haunt: ['年度熟客', '閉館', '最強總指揮'],
    loop: ['星期六', '第 49 次', '時間守護者'], eighth: ['下課', '第八節', '未來的旅人']
  };
  var HIDDEN = { yunding: '守夜人的名字', metro: '名偵探', wonders: '怪談社王牌', live: '神級管理員', seventh: '山林嚮導',
    nightmare: '清醒夢大師', haunt: '最強總指揮', loop: '時間守護者', eighth: '未來的旅人' };
  var isHome = !/\/g\/[a-z0-9]+\.html$/.test(location.pathname);

  function j(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }
  var rawSet = Storage.prototype.setItem;

  function earned() {
    var e = j('mixia_endings', {}), d = j('mixia_deaths', {}), dex = j('yunding_dex', []), out = [];
    var has = function (id, name) { return (e[id] || []).indexOf(name) >= 0; };
    var cleared = IDS.filter(function (id) { return (e[id] || []).length; });
    if (cleared.length) out.push('mixia_first_ending');
    cleared.forEach(function (id) { out.push('mixia_clear_' + id); });
    var clearedNew = NEW_IDS.filter(function (id) { return (e[id] || []).length; });
    clearedNew.forEach(function (id) { out.push('mixia_clear_' + id); });
    if (cleared.length === IDS.length) out.push('mixia_all_ten');
    if (cleared.length === IDS.length && clearedNew.length === NEW_IDS.length) out.push('mixia_all_fourteen');
    var hid = Object.keys(HIDDEN).filter(function (id) { return has(id, HIDDEN[id]); });
    if (hid.length) out.push('mixia_hidden_first');
    if (hid.length === Object.keys(HIDDEN).length) out.push('mixia_hidden_all');
    if (IDS.every(function (id) { return ENDS[id].every(function (n) { return has(id, n); }); })) out.push('mixia_endings_all');
    var dn = dex.length + Object.keys(d).reduce(function (a, k) { return a + (d[k] || []).length; }, 0);
    if (dn) out.push('mixia_death_first');
    // 死亡總數只有首頁知道（GAME_DEATHS、DEATH_NAMES 在 index.html）
    try {
      if (typeof GAME_DEATHS !== 'undefined' && typeof DEATH_NAMES !== 'undefined') {
        var all = Object.keys(DEATH_NAMES).every(function (k) { return dex.indexOf(k) >= 0; }) &&
          Object.keys(GAME_DEATHS).every(function (g) { return GAME_DEATHS[g].every(function (x) { return (d[g] || []).indexOf(x[0]) >= 0; }); });
        if (all) out.push('mixia_deaths_all');
      }
    } catch (x) {}
    return out;
  }

  var authed = null;
  function signIn() {
    if (!authed) authed = GC.signIn().then(function (r) { return !!(r && r.authenticated); }).catch(function () { authed = null; return false; });
    return authed;
  }
  var running = false;
  function sync(forceSignIn) {
    if (running) return; running = true;
    var sent = j('mixia_gc_sent', []);
    var todo = earned().filter(function (id) { return sent.indexOf(id) < 0; });
    if (!todo.length && !forceSignIn) { running = false; return; }
    signIn().then(function (ok) {
      if (!ok || !todo.length) return;
      return todo.reduce(function (p, id) {
        return p.then(function () {
          return GC.unlock({ id: id }).then(function (r) {
            if (r && r.ok) { sent.push(id); try { rawSet.call(localStorage, 'mixia_gc_sent', JSON.stringify(sent)); } catch (e) {} }
          }).catch(function () {});
        });
      }, Promise.resolve());
    }).then(function () { running = false; }, function () { running = false; });
  }

  // 進度一寫進 localStorage 就檢查一次
  var t = 0;
  Storage.prototype.setItem = function (k) {
    var r = rawSet.apply(this, arguments);
    if (k === 'mixia_endings' || k === 'mixia_deaths' || k === 'yunding_dex') { clearTimeout(t); t = setTimeout(function () { sync(false); }, 1500); }
    return r;
  };

  // 首頁的結局圖鑑上方放一顆「Game Center 成就」
  function addButton() {
    var tabOn = document.querySelector('nav button[data-tab=endings][aria-selected=true]');
    var intro = document.querySelector('#main p.intro');
    if (!tabOn || !intro || document.querySelector('.gc-btn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn';
    b.textContent = '查看 Game Center 成就';
    b.style.cssText = 'display:block;width:100%;min-height:44px;margin:0 0 12px;border-radius:12px;border:1px solid #342d48;background:#1a1726;color:#ebe0c6;font:inherit;font-size:14px';
    b.onclick = function () { signIn().then(function () { return GC.showAchievements(); }).catch(function () {}); };
    intro.parentNode.insertBefore(b, intro.nextSibling);
  }

  function start() {
    if (isHome) {
      // 有新成就才登入，新玩家第一次開 App 不會先跳 Game Center 登入畫面
      setTimeout(function () { sync(false); }, 3000);
      var m = document.getElementById('main');
      if (m) { new MutationObserver(addButton).observe(m, { childList: true }); addButton(); }
    } else {
      sync(false);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
