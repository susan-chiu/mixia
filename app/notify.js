/* 謎匣 1.2：晚上的恐怖提醒（本機通知，不連任何伺服器）。
 * - 只在 App 裡、而且玩家同意後才會排程；設定面板可以隨時關掉（ux.js 讀 window.__mixiaNotify）。
 * - 每次打開首頁就把舊的提醒取消、重新排：2 天、5 天、12 天後的晚上 21:30。
 *   常常在玩的人不會收到；隔幾天沒開才會收到一則。
 * - 第一次問：玩家至少拿過一個結局、回到首頁、畫面上沒有其他視窗時，先跳自己的說明，再跳系統權限。 */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var LN = C.Plugins && C.Plugins.LocalNotifications;
  if (!LN) return;

  var K = 'mixia_notify', IDS = [9101, 9102, 9103], DAYS = [2, 5, 12], HOUR = 21, MIN = 30;
  var isHome = !/\/g\/[a-z0-9]+\.html$/.test(location.pathname);
  var ANDROID = C.getPlatform && C.getPlatform() === 'android';

  var BY_STORY = {
    '1996': '晚上 11 點，舊廣播室的收音機又收到訊號了。小雨還在等你。',
    yunding: '雲頂旅社的須知，今晚又多了一條。這一條，是真的嗎？',
    metro: '末班捷運的車門開了。車廂裡，好像還少了一個人。',
    wonders: '音樂教室的鋼琴，今晚又自己響了。',
    live: '小夜開播了。聊天室裡那個帳號，又比現場早了 10 秒。',
    seventh: '登山社點名，點出了七個人。有人在山上叫你的名字。',
    nightmare: '第零節要上課了。教室裡，有一個位子是留給你的。',
    haunt: '鬼屋又客滿了。售票箱裡的硬幣，多了一枚。',
    loop: '12:10 的鐘聲又響了。今天，還是星期五。',
    eighth: '時鐘停在 17:29。第八節課，還沒下課。',
    lastclass: '點名簿上，還有一格是空白的。七樓的燈，又亮了。',
    redline: '山上的嗩吶聲又響了。路邊，有一個紅包。',
    nightshift: 'L3 的生產線又自己動了。今晚的夜班，排了你的名字。',
    narrator: '你錄的每一集，都在替她說謊。隔音室的門，今晚又響了一下。'
  };
  var GENERIC = ['第十五個抽屜，昨天晚上好像動了一下。', '有一個抽屜，你還沒打開。', '謎匣裡傳來敲門聲。'];

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function endings() { try { return JSON.parse(get('mixia_endings') || '{}') || {}; } catch (e) { return {}; } }
  function gotAny() { var e = endings(); return Object.keys(e).some(function (k) { return (e[k] || []).length; }); }

  function messages() {
    var e = endings(), list = [];
    Object.keys(BY_STORY).forEach(function (id) { if (!(e[id] || []).length) list.push(BY_STORY[id]); });
    if (!list.length) list = GENERIC.slice();
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
  }
  function at(days) {
    var d = new Date(); d.setDate(d.getDate() + days); d.setHours(HOUR, MIN, 0, 0); return d;
  }
  function cancel() {
    return LN.cancel({ notifications: IDS.map(function (id) { return { id: id }; }) }).catch(function () {});
  }
  function channel() {
    if (!ANDROID || !LN.createChannel) return Promise.resolve();
    return LN.createChannel({ id: 'mixia_night', name: '晚上提醒', description: '隔幾天晚上的一則恐怖小提醒', importance: 3, visibility: 1 }).catch(function () {});
  }
  function schedule() {
    var msg = messages();
    return cancel().then(channel).then(function () {
      return LN.schedule({
        notifications: IDS.map(function (id, i) {
          var n = { id: id, title: '謎匣', body: msg[i % msg.length], schedule: { at: at(DAYS[i]), allowWhileIdle: false } };
          if (ANDROID) { n.channelId = 'mixia_night'; n.smallIcon = 'ic_stat_mixia'; n.iconColor = '#f2ab4c'; }
          return n;
        })
      });
    }).catch(function () {});
  }
  function granted() {
    return LN.checkPermissions().then(function (p) { return p.display === 'granted'; }).catch(function () { return false; });
  }

  /* 設定面板用 */
  window.__mixiaNotify = {
    on: function () { return get(K) === 'on'; },
    set: function (on) {
      if (!on) { set(K, 'off'); return cancel(); }
      return LN.requestPermissions().then(function (p) {
        if (p.display === 'granted') { set(K, 'on'); return schedule(); }
        set(K, 'off');
        alertBlocked();
      }).catch(function () { set(K, 'off'); });
    }
  };
  function alertBlocked() {
    tip('通知被關掉了', '要收到提醒，請到手機的「設定 › 謎匣 › 通知」打開。', [['知道了', 'y']]);
  }

  function tip(title, text, btns) {
    return new Promise(function (done) {
      var d = document.createElement('div'); d.className = 'ux-tip'; d.setAttribute('role', 'dialog');
      d.innerHTML = '<b>' + title + '</b><p style="margin:6px 0 0;font-size:13.5px;line-height:1.7;color:#cfc8dc">' + text + '</p><div>' +
        btns.map(function (b) { return '<button type="button" class="' + (b[1] || '') + '" data-v="' + b[1] + '">' + b[0] + '</button>'; }).join('') + '</div>';
      d.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        d.remove(); done(b.getAttribute('data-v'));
      });
      document.body.appendChild(d);
    });
  }
  function busy() { return document.querySelector('.ux-ov,.ux-tip,.mx-ad-ov,.vt,.mx-card-ov'); }

  function firstAsk(tries) {
    if (get(K) || !gotAny()) return;
    if (busy()) { if (tries < 6) setTimeout(function () { firstAsk(tries + 1); }, 5000); return; }
    tip('要不要讓謎匣偶爾在晚上找你？', '隔幾天沒打開，晚上 9 點半會收到一則小小的恐怖提醒。隨時可以在設定裡關掉。',
      [['不用了', 'n'], ['好啊', 'y']]).then(function (v) {
      if (v === 'y') window.__mixiaNotify.set(true); else set(K, 'off');
    });
  }

  function start() {
    if (!isHome) return;
    if (get(K) === 'on') {
      granted().then(function (ok) { if (ok) schedule(); else { set(K, 'off'); cancel(); } });
    } else {
      setTimeout(function () { firstAsk(0); }, 2500);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
