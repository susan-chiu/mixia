/* 謎匣 1.2：故事裡的「對話紀錄」與「自動播放」。
 * 非侵入式：讀各故事的全域 SCRIPT、S、WHO、current()，不改十個故事檔。
 * - 紀錄：從故事開頭到現在走過的台詞、拿到的證物、自己做的選擇（依 st.if 條件過濾）。
 * - 朗讀：用手機內建中文語音念台詞（括號裡的動作不念）；自動播放開著時會等念完再走。
 * - 自動：台詞打完字後等一下自動點下一句；過場動畫演完才走；遇到選擇、謎題、影片、結局就停，任何視窗開著也停。 */
(function () {
  if (!/\/g\/[a-z0-9]+\.html$/.test(location.pathname)) return;
  var K_AUTO = 'mixia_auto', K_TTS = 'mixia_tts';
  var AUTO_TYPES = { say: 1, ev: 1, photo: 1, cut: 1 };

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function G(name) { try { return window.eval(name); } catch (e) { return undefined; } }
  function ok(st, S) {
    var p = G('typeof passes==="function"?passes:null');
    if (p) { try { return p(st); } catch (e) {} }
    return !st.if || (S.ch && S.ch[st.if[0]] === st.if[1]);
  }

  var css = document.createElement('style');
  css.textContent =
    '.mx-rd{display:flex;gap:6px;margin-left:auto;flex:none}' +
    '.mx-rd button{width:34px;height:34px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:inherit;display:grid;place-items:center;padding:0;flex:none}' +
    '.mx-rd button svg{width:17px;height:17px}' +
    '.mx-rd button[aria-pressed=true]{background:#f2ab4c;border-color:#f2ab4c;color:#24180f}' +
    '.mx-log{max-height:62vh;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:4px 2px 8px;display:grid;gap:10px}' +
    '.mx-log h4{margin:10px 0 0;font-size:12px;letter-spacing:.15em;color:#9a93ad;font-weight:700}' +
    '.mx-log p{margin:0;font-size:15px;line-height:1.75;color:#e9e4ee}' +
    '.mx-log p b{display:block;font-size:12px;color:#f2ab4c;font-weight:700;letter-spacing:.05em}' +
    '.mx-log p.n{color:#cfc8dc}' +
    '.mx-log p.ev{font-size:13.5px;color:#b9b0cc;border-left:3px solid #342d48;padding-left:10px}' +
    '.mx-log p.me{color:#ffd9a0}' +
    '.mx-log .empty{color:#9a93ad;font-size:14px}';
  (document.head || document.documentElement).appendChild(css);

  var IC_LOG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>';
  var IC_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>';
  var IC_SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  var IC_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';

  /* ---------- 對話紀錄 ---------- */
  function lines() {
    var SCRIPT = G('SCRIPT'), S = G('S'), WHO = G('typeof WHO!=="undefined"?WHO:{}') || {};
    if (!SCRIPT || !S) return [];
    var out = [], end = Math.min(S.i || 0, SCRIPT.length);
    for (var i = 0; i < end; i++) {
      var st = SCRIPT[i];
      if (!st || !ok(st, S)) continue;
      if (st.t === 'chapter') out.push('<h4>' + esc(st.name ? '第 ' + st.n + ' 章 · ' + st.name : '') + '</h4>');
      else if (st.t === 'say' && st.text) {
        var name = st.label || WHO[st.who] || '';
        out.push(name ? '<p><b>' + esc(name) + '</b>' + esc(st.text) + '</p>' : '<p class="n">' + esc(st.text) + '</p>');
      } else if (st.t === 'ev' && st.name) out.push('<p class="ev">已加入筆記：' + esc(st.name) + '</p>');
      else if (st.t === 'choice' && S.chText && S.chText[st.key]) out.push('<p class="me"><b>你的選擇</b>' + esc(S.chText[st.key]) + '</p>');
    }
    return out;
  }
  function openLog() {
    if (document.querySelector('.ux-ov')) return;
    var L = lines();
    var ov = document.createElement('div'); ov.className = 'ux-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '對話紀錄');
    ov.innerHTML = '<div class="ux-sheet"><div class="ux-h"><b>對話紀錄</b><button class="ux-x" aria-label="關閉" data-close>✕</button></div>' +
      '<div class="mx-log">' + (L.length ? L.join('') : '<div class="empty">還沒有台詞。</div>') + '</div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.ux-x')) ov.remove(); });
    document.body.appendChild(ov);
    var box = ov.querySelector('.mx-log'); box.scrollTop = box.scrollHeight;
  }

  /* ---------- 語音朗讀：手機內建中文語音。原生用 TextToSpeech 外掛，網頁版用 speechSynthesis ---------- */
  var C = window.Capacitor;
  // iPhone 不用原生 TTS 外掛：它一啟動就搶 AVAudioSession，會讓遊戲的 Web Audio 音效全部消失（12/08 build 9）。
  // iPhone 改用 WKWebView 內建的 speechSynthesis；Android WebView 沒有 speechSynthesis，才用外掛。
  var ANDROID = C && C.getPlatform && C.getPlatform() === 'android';
  var NTTS = ANDROID && C.Plugins && C.Plugins.TextToSpeech;
  var WTTS = !NTTS && window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
  var tts = get(K_TTS) === '1' && !!(NTTS || WTTS), spokenI = -1, speaking = false, speakGen = 0, ttsBtn = null;
  function voiceFor(who) {
    if (who === 'voice') return { pitch: 0.7, rate: 0.85 };
    if (who === 'narr' || !who) return { pitch: 0.95, rate: 1.0 };
    if (who === 'me') return { pitch: 1.05, rate: 1.0 };
    var h = 0; for (var i = 0; i < who.length; i++) h = (h * 31 + who.charCodeAt(i)) % 997;
    return { pitch: 0.85 + (h % 8) * 0.05, rate: 0.95 + (h % 3) * 0.05 };
  }
  function clean(t) { return String(t || '').replace(/（[^）]*）/g, '').replace(/[「」『』]/g, '').trim(); }
  function stopSpeak() {
    speakGen++; speaking = false;
    try { if (NTTS) NTTS.stop().catch(function () {}); else if (WTTS) WTTS.cancel(); } catch (e) {}
  }
  function speak(text, who) {
    stopSpeak();
    text = clean(text); if (!text) return;
    var v = voiceFor(who), my = ++speakGen, done = function () { if (my === speakGen) speaking = false; };
    speaking = true;
    try {
      if (NTTS) NTTS.speak({ text: text, lang: 'zh-TW', rate: v.rate, pitch: v.pitch, volume: 1, category: 'playback' }).then(done, done);
      else {
        var u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = v.rate; u.pitch = v.pitch;
        u.onend = done; u.onerror = done; WTTS.speak(u);
        setTimeout(done, 1500 + text.length * 400);
      }
    } catch (e) { speaking = false; }
  }
  function ttsTick() {
    if (!tts) return;
    var S = G('S'), cur = G('typeof current==="function"?current():null');
    if (!S || !cur) return;
    if (S.i !== spokenI) {
      spokenI = S.i;
      if (cur.t === 'say' && !blocked()) speak(cur.text, cur.who); else stopSpeak();
    }
  }
  function paintTts() {
    if (!ttsBtn) return;
    ttsBtn.setAttribute('aria-pressed', String(tts));
    ttsBtn.setAttribute('aria-label', tts ? '朗讀台詞：開' : '朗讀台詞：關');
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopSpeak(); });
  window.addEventListener('pagehide', stopSpeak);

  /* ---------- 自動播放 ---------- */
  var auto = get(K_AUTO) === '1', waitI = -1, waitAt = 0, autoBtn = null;
  function paintAuto() {
    if (!autoBtn) return;
    autoBtn.setAttribute('aria-pressed', String(auto));
    autoBtn.setAttribute('aria-label', auto ? '自動播放：開（點一下關掉）' : '自動播放：關');
    autoBtn.innerHTML = auto ? IC_PAUSE : IC_PLAY;
  }
  function toast(t) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 70px);transform:translateX(-50%);z-index:220;background:#1a1726;border:1px solid #f2ab4c;color:#e9e4ee;padding:8px 14px;border-radius:999px;font-size:13px;pointer-events:none';
    d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1600);
  }
  function blocked() {
    if (document.hidden) return true;
    if (document.querySelector('.ux-ov,.ux-tip,.mx-ad-ov,.vt,.mx-card-ov,body>.jump')) return true;
    var ids = ['title', 'sheet', 'death'];
    for (var i = 0; i < ids.length; i++) { var el = document.getElementById(ids[i]); if (el && !el.hidden && el.offsetParent !== null) return true; }
    return false;
  }
  function delayFor(st) {
    if (st.t === 'say') return Math.min(6500, 1300 + String(st.text || '').length * 70);
    if (st.t === 'cut') return 1500;
    return 3200;
  }
  function tick() {
    if (!auto) return;
    var S = G('S'), cur = G('typeof current==="function"?current():null');
    if (!S || !cur || !AUTO_TYPES[cur.t] || blocked()) { waitI = -1; return; }
    var stage = document.getElementById('stage');
    var cont = stage && stage.querySelector('.cont');
    if (!cont || getComputedStyle(cont).visibility === 'hidden') { waitI = -1; return; }
    if (waitI !== S.i) { waitI = S.i; waitAt = Date.now() + delayFor(cur); return; }
    if (tts && speaking) { waitAt = Math.max(waitAt, Date.now() + 700); return; }
    if (Date.now() < waitAt) return;
    var target = cont.closest('[role=button],.box,.dialog') || cont.parentElement;
    waitI = -1;
    if (target) target.click();
  }

  function mount() {
    var bar = document.querySelector('.bar'), clock = document.getElementById('clock');
    if (!bar || !clock || bar.querySelector('.mx-rd')) return;
    var w = document.createElement('div'); w.className = 'mx-rd';
    w.innerHTML = '<button type="button" data-rd="log" aria-label="對話紀錄">' + IC_LOG + '</button>' +
      ((NTTS || WTTS) ? '<button type="button" data-rd="tts">' + IC_SPK + '</button>' : '') + '<button type="button" data-rd="auto"></button>';
    if (bar.querySelector('.icon-btn')) {
      // 1996 的上方列已經放滿工具按鈕，改成下面獨立一小列
      w.style.cssText = 'justify-content:flex-end;margin:6px 0 0';
      bar.parentNode.insertBefore(w, bar.nextSibling);
    } else if (clock.parentNode === bar) bar.insertBefore(w, clock);
    else bar.appendChild(w);
    autoBtn = w.querySelector('[data-rd=auto]'); paintAuto();
    ttsBtn = w.querySelector('[data-rd=tts]'); paintTts();
    w.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rd]'); if (!b) return;
      e.stopPropagation();
      if (b.dataset.rd === 'log') openLog();
      else if (b.dataset.rd === 'tts') {
        tts = !tts; set(K_TTS, tts ? '1' : '0'); paintTts();
        if (tts) { spokenI = -1; ttsTick(); } else stopSpeak();
        toast(tts ? '朗讀台詞：開（用手機內建語音）' : '朗讀台詞：關');
      }
      else { auto = !auto; set(K_AUTO, auto ? '1' : '0'); waitI = -1; paintAuto(); toast(auto ? '自動播放：開（遇到選擇會停下來）' : '自動播放：關'); }
    });
    setInterval(function () { ttsTick(); tick(); }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
