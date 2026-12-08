/* Quokka Buddy — app.js
   무료·서버리스 정적 웹앱. Web Speech API + speechSynthesis + localStorage. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var GOAL_TARGET = 3;
  var MASTER_AT = 3;
  var STORE_KEY = 'quokkaBuddy.v1';

  /* =========================================================
     0. 상태 저장
     ========================================================= */
  var DEFAULT_STATE = {
    v: 1,
    stars: 0,
    speaksToday: 0,
    goalDate: '',
    giftOpened: false,
    speed: 1,
    words: {},
    lessons: {}
  };
  var state = loadState();

  function loadState() {
    var s = JSON.parse(JSON.stringify(DEFAULT_STATE));
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var got = JSON.parse(raw);
        if (got && typeof got === 'object') {
          for (var k in s) if (Object.prototype.hasOwnProperty.call(got, k) && got[k] !== undefined) s[k] = got[k];
        }
      }
    } catch (e) { /* 저장소가 막힌 환경 */ }
    if (!s.words || typeof s.words !== 'object') s.words = {};
    if (!s.lessons || typeof s.lessons !== 'object') s.lessons = {};
    var today = todayKey();
    if (s.goalDate !== today) { s.goalDate = today; s.speaksToday = 0; s.giftOpened = false; }
    return s;
  }
  var saveTimer = null;
  function save() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 무시 */ }
    }, 120);
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  /* =========================================================
     1. 유틸
     ========================================================= */
  function tokenize(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\u2018\u2019`]/g, "'")
      .replace(/[^a-z' ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function hasPhrase(text, phrase) {
    var p = tokenize(phrase);
    if (!p) return false;
    if (p.indexOf(' ') === -1) {
      var toks = text ? text.split(' ') : [];
      for (var i = 0; i < toks.length; i++) {
        if (toks[i] === p) return true;
        if (p.length >= 3 && toks[i].indexOf(p) === 0) return true;
      }
      return false;
    }
    return (' ' + text + ' ').indexOf(' ' + p + ' ') !== -1;
  }
  function matchesExpect(text, expect) {
    var t = tokenize(text);
    if (!t) return false;
    return expect.some(function (group) {
      return group.every(function (g) {
        return g.split('|').some(function (alt) { return hasPhrase(t, alt); });
      });
    });
  }
  function shuffle(a) {
    var arr = a.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* =========================================================
     2. 목소리 (TTS)
     ========================================================= */
  var TTS = (function () {
    var supported = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
    var voices = [];
    var chosen = null;

    function refresh() {
      if (!supported) return;
      try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
      var en = voices.filter(function (v) { return /^en[-_]?/i.test(v.lang || ''); });
      var us = en.filter(function (v) { return /^en[-_]US/i.test(v.lang || ''); });
      var pool = us.length ? us : en;
      chosen = pool.filter(function (v) { return /samantha|aria|jenny|zira|google us english|female/i.test(v.name || ''); })[0] || pool[0] || null;
    }
    if (supported) {
      refresh();
      try { window.speechSynthesis.onvoiceschanged = refresh; } catch (e) { /* 무시 */ }
    }

    function speak(text, opts) {
      opts = opts || {};
      if (!supported || !text) { if (opts.onend) opts.onend(); return; }
      try {
        window.speechSynthesis.cancel();
        var u = new window.SpeechSynthesisUtterance(String(text));
        u.lang = 'en-US';
        u.rate = opts.rate || state.speed || 1;
        u.pitch = 1.05;
        if (chosen) u.voice = chosen;
        u.onstart = function () { document.body.classList.add('speaking'); };
        u.onend = function () { document.body.classList.remove('speaking'); if (opts.onend) opts.onend(); };
        u.onerror = function () { document.body.classList.remove('speaking'); if (opts.onend) opts.onend(); };
        window.speechSynthesis.speak(u);
      } catch (e) {
        document.body.classList.remove('speaking');
      }
    }
    return { speak: speak, supported: supported };
  })();

  /* =========================================================
     3. 음성 인식
     ========================================================= */
  var ASR = (function () {
    var Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    var rec = null;
    var listening = false;
    var onFinal = null;

    function available() { return !!Ctor; }

    function start(handler) {
      if (!Ctor) return false;
      onFinal = handler;
      try {
        if (!rec) {
          rec = new Ctor();
          rec.lang = 'en-US';
          rec.interimResults = false;
          rec.maxAlternatives = 3;
          rec.continuous = false;
          rec.onstart = function () { setListening(true); };
          rec.onresult = function (ev) {
            var text = '';
            if (ev.results && ev.results[0] && ev.results[0][0]) text = ev.results[0][0].transcript || '';
            setListening(false);
            if (onFinal && text) onFinal(text);
          };
          rec.onerror = function (ev) {
            setListening(false);
            var code = ev && ev.error ? ev.error : 'unknown';
            if (code === 'not-allowed' || code === 'service-not-allowed') {
              toast('마이크를 쓸 수 없어요. ⌨️ 입력으로 해 볼까요?');
              if (window.__quokkaOpenType) window.__quokkaOpenType();
            } else if (code === 'no-speech') {
              toast('소리가 안 들렸어요. 한 번 더!');
            } else if (code === 'audio-capture') {
              toast('마이크를 찾을 수 없어요. ⌨️ 입력으로 해 볼까요?');
              if (window.__quokkaOpenType) window.__quokkaOpenType();
            } else if (code !== 'aborted') {
              toast('잘 안 들렸어요. 다시 말해 볼까요?');
            }
          };
          rec.onend = function () { setListening(false); };
        }
        rec.start();
        return true;
      } catch (e) {
        setListening(false);
        return false;
      }
    }
    function stop() {
      if (!rec) return;
      try { rec.stop(); } catch (e) { /* 무시 */ }
      setListening(false);
    }
    function setListening(v) {
      listening = v;
      document.body.classList.toggle('listening', v);
      if (window.__quokkaMicState) window.__quokkaMicState(v);
    }
    return { available: available, start: start, stop: stop, isOn: function () { return listening; } };
  })();

  /* =========================================================
     4. 폭죽 / 별 효과
     ========================================================= */
  var FX = (function () {
    var canvas = $('fx');
    var ctx = canvas.getContext('2d');
    var parts = [];
    var raf = null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    var COLORS = ['#2B8CEE', '#7CC1FF', '#FFC93C', '#FF8B73', '#2ED3A7', '#FF9FD0', '#FFE08A'];

    function burst(x, y, opts) {
      opts = opts || {};
      var n = opts.count || 34;
      var power = opts.power || 7;
      for (var i = 0; i < n; i++) {
        var ang = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        var sp = power * (0.45 + Math.random() * 0.9);
        parts.push({
          x: x, y: y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 2.6,
          g: 0.16 + Math.random() * 0.06,
          life: 1,
          decay: 0.011 + Math.random() * 0.012,
          size: 3 + Math.random() * 4,
          color: opts.color || pick(COLORS),
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          shape: Math.random() < 0.34 ? 'star' : (Math.random() < 0.5 ? 'rect' : 'circle')
        });
      }
      if (!raf) loop();
    }
    function star(x, y, size, color, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      for (var i = 0; i < 5; i++) {
        var a = (Math.PI / 2) * 0 + (i * 2 * Math.PI) / 5;
        var a2 = a + Math.PI / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * size, -Math.sin(a) * size);
        else ctx.lineTo(Math.cos(a) * size, -Math.sin(a) * size);
        ctx.lineTo(Math.cos(a2) * size * 0.45, -Math.sin(a2) * size * 0.45);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }
    function loop() {
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.vy += p.g;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= p.decay;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        if (p.shape === 'star') {
          star(p.x, p.y, p.size * 1.5, p.color, p.rot);
        } else if (p.shape === 'rect') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 1.7, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (parts.length) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = null;
        ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      }
    }
    function celebrate() {
      var w = window.innerWidth, h = window.innerHeight;
      burst(w / 2, h * 0.42, { count: 60, power: 9 });
      setTimeout(function () { burst(w * 0.2, h * 0.32, { count: 30, power: 7 }); }, 180);
      setTimeout(function () { burst(w * 0.8, h * 0.34, { count: 30, power: 7 }); }, 340);
    }
    function at(el) {
      if (!el) { celebrate(); return; }
      var r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { count: 26, power: 6 });
    }
    return { burst: burst, celebrate: celebrate, at: at };
  })();

  /* =========================================================
     5. 별/목표 표시
     ========================================================= */
  function renderStars(bump) {
    $('stars').textContent = state.stars;
    var pill = $('starPill');
    if (bump) {
      pill.classList.remove('bump');
      void pill.offsetWidth;
      pill.classList.add('bump');
    }
    var badge = document.querySelector('.tab .badge');
    if (badge) {
      var n = reviewPool(999).length;
      badge.textContent = n;
      badge.hidden = n === 0;
    }
  }
  function addStars(n, el) {
    state.stars = Math.max(0, state.stars + n);
    save();
    renderStars(true);
    if (n > 0) {
      var pill = $('starPill').getBoundingClientRect();
      var from = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (from && window.innerWidth > 0) {
        flyStar(from.left + from.width / 2, from.top + from.height / 2, pill.left + 22, pill.top + pill.height / 2);
      }
    }
  }
  function flyStar(x1, y1, x2, y2) {
    var s = document.createElement('div');
    s.textContent = '⭐';
    s.style.cssText = 'position:fixed;left:' + x1 + 'px;top:' + y1 + 'px;font-size:22px;z-index:130;pointer-events:none;transition:transform .62s cubic-bezier(.4,-0.2,.6,1),opacity .62s ease;';
    document.body.appendChild(s);
    requestAnimationFrame(function () {
      s.style.transform = 'translate(' + (x2 - x1) + 'px,' + (y2 - y1) + 'px) scale(.55)';
      s.style.opacity = '0.15';
    });
    setTimeout(function () { s.remove(); }, 700);
  }

  function renderGoal() {
    var n = Math.min(state.speaksToday, GOAL_TARGET);
    $('goalText').textContent = n + ' / ' + GOAL_TARGET;
    $('goalFill').style.width = Math.round((n / GOAL_TARGET) * 100) + '%';
    var gift = $('btnGift');
    var ready = n >= GOAL_TARGET && !state.giftOpened;
    gift.classList.toggle('ready', ready);
    gift.classList.toggle('done', !!state.giftOpened);
    gift.textContent = state.giftOpened ? '🎉' : '🎁';
  }

  function countSpeak() {
    if (state.speaksToday < GOAL_TARGET) {
      state.speaksToday++;
      save();
      renderGoal();
      if (state.speaksToday === GOAL_TARGET) {
        setTimeout(function () {
          toast('오늘의 목표 달성! 🎁 선물을 눌러 봐');
          FX.celebrate();
        }, 500);
      }
    }
  }

  /* =========================================================
     6. 틀린 단어장 데이터
     ========================================================= */
  function wordEntry(w) {
    var info = VOCAB[w];
    if (!info) return null;
    return state.words[w] || null;
  }
  function addMistake(w, themeId) {
    var info = VOCAB[w];
    if (!info) return;
    var e = state.words[w];
    if (!e) {
      e = { w: w, ko: info.ko, ex: info.ex, theme: themeId || info.themeId, wrong: 0, streak: 0, mastered: false, ts: 0 };
    }
    e.wrong = (e.wrong || 0) + 1;
    e.streak = 0;
    e.mastered = false;
    e.ts = Date.now();
    state.words[w] = e;
    save();
  }
  function markRight(w) {
    var e = state.words[w];
    if (!e) return false;
    e.streak = (e.streak || 0) + 1;
    e.ts = Date.now();
    var graduated = false;
    if (e.streak >= MASTER_AT && !e.mastered) {
      e.mastered = true;
      graduated = true;
    }
    save();
    return graduated;
  }
  function markWrong(w) {
    var e = state.words[w];
    if (!e) return;
    e.streak = 0;
    e.mastered = false;
    e.wrong = (e.wrong || 0) + 1;
    save();
  }
  function reviewPool(limit) {
    var arr = Object.keys(state.words).map(function (k) { return state.words[k]; })
      .filter(function (e) { return e && !e.mastered; })
      .sort(function (a, b) { return (b.wrong || 0) - (a.wrong || 0) || (a.ts || 0) - (b.ts || 0); });
    return arr.slice(0, limit || 999);
  }
  function allWords() {
    return Object.keys(state.words).map(function (k) { return state.words[k]; });
  }

  /* =========================================================
     7. 화면 전환
     ========================================================= */
  var currentTab = 'talk';
  function showTab(name) {
    currentTab = name;
    document.body.classList.remove('chat-mode');
    document.body.classList.remove('listening');
    $('screen-home').hidden = name !== 'talk';
    $('screen-chat').hidden = true;
    $('screen-words').hidden = name !== 'words';
    $('screen-quiz').hidden = name !== 'quiz';
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('on', t.getAttribute('data-tab') === name);
    });
    if (name === 'words') renderWords();
    if (name === 'quiz') renderQuizHome();
    if (name === 'talk') { renderThemes(); renderMistakeCTA(); renderGoal(); }
    window.scrollTo(0, 0);
  }

  /* =========================================================
     8. 홈
     ========================================================= */
  function renderThemes() {
    var grid = $('themeGrid');
    grid.innerHTML = '';
    THEMES.forEach(function (t, i) {
      var prog = state.lessons[t.id] || { turn: 0, done: false };
      var b = document.createElement('button');
      b.className = 'theme' + (i === 0 ? ' featured' : '');
      b.type = 'button';
      var dots = '';
      for (var d = 0; d < t.turns.length; d++) {
        var cls = d < prog.turn ? 'done' : (d === prog.turn ? 'on' : '');
        dots += '<i class="' + cls + '"></i>';
      }
      if (i === 0) {
        b.innerHTML =
          '<span class="tag">' + (prog.done ? '완료 ✓' : '추천') + '</span>' +
          '<span class="ico">' + t.emoji + '</span>' +
          '<span class="t-body"><span class="t-ko">' + esc(t.title) + '</span>' +
          '<span class="t-en">' + esc(t.en) + '</span>' +
          '<span class="t-prog">' + dots + '</span></span>';
      } else {
        b.innerHTML =
          '<span class="ico">' + t.emoji + '</span>' +
          '<span class="t-ko">' + esc(t.title) + '</span>' +
          '<span class="t-en">' + esc(t.en) + '</span>' +
          '<span class="t-prog">' + dots + '</span>';
      }
      b.setAttribute('aria-label', t.title + ' 대화 시작');
      b.addEventListener('click', function () { startTheme(t.id); });
      grid.appendChild(b);
    });
  }
  function renderMistakeCTA() {
    var n = reviewPool(999).length;
    $('mistakeCount').textContent = n;
    $('goWords').hidden = false;
  }

  /* =========================================================
     9. 대화(채팅)
     ========================================================= */
  var chat = null;
  var PRAISE = ['Perfect! 🎉', 'Great job! 👏', 'Nice! You did it!', 'Wow, your English is good!', 'Super! ⭐', 'That is right! 💙'];
  var NUDGE = ['Almost! Try again.', 'Hmm, try once more!', 'Good try! Listen to me again.', 'Close! You can do it!'];

  function startTheme(id) {
    var theme = null;
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) theme = THEMES[i];
    if (!theme) return;
    var prog = state.lessons[id] || { turn: 0, done: false };
    var start = prog.done ? 0 : Math.min(prog.turn || 0, theme.turns.length - 1);
    chat = { theme: theme, idx: start, awaiting: false, hintShown: false, tries: 0 };
    document.body.classList.add('chat-mode');
    ['home', 'words', 'quiz'].forEach(function (n) { $('screen-' + n).hidden = true; });
    $('screen-chat').hidden = false;
    $('chatEmoji').textContent = theme.emoji;
    $('chatName').textContent = theme.title;
    $('chatBody').innerHTML = '';
    hideHint();
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('on'); });
    renderChatHead();
    addTip('🦘 ' + theme.intro);
    setTimeout(nextTurn, 480);
  }

  function renderChatHead() {
    var t = chat.theme;
    $('chatStep').textContent = Math.min(chat.idx + 1, t.turns.length) + ' / ' + t.turns.length;
    var dots = '';
    for (var i = 0; i < t.turns.length; i++) {
      dots += '<i class="' + (i < chat.idx ? 'done' : (i === chat.idx ? 'on' : '')) + '"></i>';
    }
    $('chatDots').innerHTML = dots;
  }

  function scrollEnd() {
    var b = $('chatBody');
    b.scrollTop = b.scrollHeight + 200;
  }

  function addMsg(opts) {
    var wrap = document.createElement('div');
    wrap.className = 'msg' + (opts.from === 'me' ? ' me' : '') + (opts.cls ? ' ' + opts.cls : '');
    var html = '';
    if (opts.from !== 'me') {
      html += '<span class="who"><img src="assets/quokka-avatar.png" alt="쿼카"></span>';
    } else {
      html += '<span class="who">🙂</span>';
    }
    html += '<div class="say">' + esc(opts.text);
    if (opts.from !== 'me') html += '<button class="spk" type="button" aria-label="다시 듣기">🔊</button>';
    if (opts.from === 'me' && opts.ko) html += '<span class="ko">' + esc(opts.ko) + '</span>';
    html += '</div>';
    wrap.innerHTML = html;
    if (opts.from !== 'me') {
      var spk = wrap.querySelector('.spk');
      spk.addEventListener('click', function (ev) {
        ev.stopPropagation();
        TTS.speak(opts.speak || opts.text);
      });
    }
    $('chatBody').appendChild(wrap);
    scrollEnd();
    return wrap;
  }

  function addTip(text) {
    var d = document.createElement('div');
    d.className = 'msg tip';
    d.innerHTML = '<div class="say">' + esc(text) + '</div>';
    $('chatBody').appendChild(d);
    scrollEnd();
    return d;
  }

  function quokkaSays(text, opts) {
    opts = opts || {};
    var typing = document.createElement('div');
    typing.className = 'msg';
    typing.innerHTML = '<span class="who"><img src="assets/quokka-avatar.png" alt="쿼카"></span>' +
      '<div class="say"><span class="typing"><i></i><i></i><i></i></span></div>';
    $('chatBody').appendChild(typing);
    scrollEnd();
    var delay = opts.delay != null ? opts.delay : 520;
    setTimeout(function () {
      typing.remove();
      var m = addMsg({ from: 'q', text: text });
      if (opts.speak !== false) TTS.speak(text, { rate: opts.rate });
      if (opts.after) opts.after(m);
    }, delay);
  }

  function nextTurn() {
    if (!chat) return;
    var t = chat.theme;
    if (chat.idx >= t.turns.length) { finishTheme(); return; }
    var turn = t.turns[chat.idx];
    chat.awaiting = true;
    chat.tries = 0;
    hideHint();
    renderChatHead();
    quokkaSays(turn.q, { delay: 420 });
  }

  function submitAnswer(text, source) {
    if (!chat || !chat.awaiting) return;
    var turn = chat.theme.turns[chat.idx];
    var clean = String(text || '').trim();
    if (!clean) return;
    countSpeak();
    var ok = matchesExpect(clean, turn.expect);
    addMsg({ from: 'me', text: clean, cls: ok ? 'correct' : 'nope' });

    if (ok) {
      chat.awaiting = false;
      addStars(2);
      chat.tries = 0;
      addMistakeReset(clean, turn);
      quokkaSays(pick(PRAISE), { delay: 380, after: function () { FX.burst(window.innerWidth / 2, window.innerHeight * 0.45, { count: 20, power: 5 }); } });
      var idx = chat.idx;
      saveLessonTurn(idx + 1);
      setTimeout(function () { chat.idx = idx + 1; nextTurn(); }, 1500);
    } else {
      chat.tries++;
      // 놓친 목표 단어를 자동 저장
      var missed = turn.words.filter(function (w) { return !hasPhrase(tokenize(clean), w); });
      if (!missed.length) missed = [turn.words[0]];
      missed.forEach(function (w) { addMistake(w, chat.theme.id); });
      if (chat.tries === 1) {
        quokkaSays(pick(NUDGE), { delay: 380 });
      } else {
        quokkaSays('Let me help you. Say this: ' + turn.sample, { delay: 300, after: function () { showHint(true); } });
      }
    }
  }

  function addMistakeReset(clean, turn) {
    // 정확히 말한 목표 단어는 연속 정답으로 인정(단어장에 있을 때만)
    turn.words.forEach(function (w) {
      if (hasPhrase(tokenize(clean), w) && state.words[w] && !state.words[w].mastered) {
        var before = state.words[w].streak || 0;
        var graduated = markRight(w);
        if (graduated) {
          addStars(5);
          setTimeout(function () { toast('🎓 "' + w + '" 졸업! 별 5개 보너스!'); }, 700);
        } else if (before + 1 >= MASTER_AT - 1) {
          setTimeout(function () { toast('"' + w + '" 한 번만 더 맞히면 졸업!'); }, 700);
        }
      }
    });
  }

  function saveLessonTurn(n) {
    var id = chat.theme.id;
    var cur = state.lessons[id] || { turn: 0, done: false };
    cur.turn = Math.max(cur.turn || 0, n);
    if (n >= chat.theme.turns.length) cur.done = true;
    state.lessons[id] = cur;
    save();
  }

  function finishTheme() {
    chat.awaiting = false;
    var t = chat.theme;
    state.lessons[t.id] = { turn: t.turns.length, done: true };
    save();
    addStars(10);
    FX.celebrate();
    showModal({
      emoji: '🎉',
      video: true,
      title: '씬 클리어!',
      desc: '"' + t.title + '" 대화를 끝까지 해냈어요. 별 10개를 받았어요!',
      stars: '+10 ⭐',
      btn: '한 번 더 하기',
      onBtn: function () { startTheme(t.id); }
    });
    renderThemes();
    setTimeout(function () { showTab('talk'); }, 400);
  }

  /* ---------- 힌트 / 입력 ---------- */
  function showHint(force) {
    if (!chat) return;
    var turn = chat.theme.turns[chat.idx];
    var panel = $('hintPanel');
    panel.hidden = false;
    panel.innerHTML =
      '<div class="hint-row">💡 힌트</div>' +
      '<div class="hint-ko">' + esc(turn.qKo) + '</div>' +
      '<div class="chips" id="hintChips"></div>' +
      '<div class="hint-actions">' +
      '<button class="btn blue" data-act="hear">🔊 정답 듣기</button>' +
      '<button class="btn ghost" data-act="dontknow">모르겠어요</button>' +
      '<button class="btn mint" data-act="next" hidden>다음 →</button>' +
      '</div>' +
      '<div class="type-row" id="typeRow" hidden>' +
      '<input id="typeInput" type="text" inputmode="latin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="영어로 적어 봐">' +
      '<button class="btn blue" data-act="send">말하기</button>' +
      '</div>';
    var chips = panel.querySelector('#hintChips');
    var words = turn.sample.replace(/[.!?,]/g, '').split(/\s+/);
    words.forEach(function (w) {
      if (!w) return;
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'chip';
      c.textContent = w;
      c.addEventListener('click', function () {
        TTS.speak(w.replace(/[^A-Za-z' ]/g, ''));
        openType();
        var inp = $('typeInput');
        if (inp) { inp.value = (inp.value ? inp.value + ' ' : '') + w; inp.focus(); }
      });
      chips.appendChild(c);
    });
    panel.querySelector('[data-act="hear"]').addEventListener('click', function () {
      TTS.speak(turn.sample, { rate: 0.8 });
    });
    panel.querySelector('[data-act="dontknow"]').addEventListener('click', function () {
      turn.words.forEach(function (w) { addMistake(w, chat.theme.id); });
      quokkaSays(turn.sample, { delay: 200, rate: 0.8 });
      addTip('이렇게 말하면 돼요: ' + turn.sample + ' (' + turn.sampleKo + ')');
      panel.querySelector('[data-act="next"]').hidden = false;
      chat.tries = Math.max(chat.tries, 2);
    });
    panel.querySelector('[data-act="next"]').addEventListener('click', function () {
      chat.awaiting = false;
      hideHint();
      chat.idx++;
      saveLessonTurn(chat.idx);
      nextTurn();
    });
    panel.querySelector('[data-act="send"]').addEventListener('click', sendTyped);
    var inp = panel.querySelector('#typeInput');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendTyped(); } });
    if (force === 'type') openType();
    scrollEnd();
  }

  function openType() {
    var row = $('typeRow');
    if (!row) { if (chat) showHint('type'); return; }
    row.hidden = false;
    var inp = $('typeInput');
    if (inp) setTimeout(function () { inp.focus(); }, 60);
  }
  window.__quokkaOpenType = openType;

  function sendTyped() {
    var inp = $('typeInput');
    if (!inp) return;
    var v = inp.value.trim();
    if (!v) { toast('영어로 한 문장 적어 봐요!'); return; }
    inp.value = '';
    submitAnswer(v, 'type');
  }

  function hideHint() {
    var p = $('hintPanel');
    if (p) { p.hidden = true; p.innerHTML = ''; }
  }

  window.__quokkaMicState = function (on) {
    var h = $('micHint');
    if (!h) return;
    h.classList.toggle('live', !!on);
    h.textContent = on ? '듣고 있어요… 영어로 말해 봐!' : 'Tap and speak';
  };

  /* =========================================================
     10. 단어장
     ========================================================= */
  var wordFilter = 'all';
  function renderWords() {
    var list = $('wordList');
    var all = allWords();
    var review = reviewPool(999);
    var mastered = all.filter(function (e) { return e.mastered; });
    $('wordCount').textContent = review.length;
    var src = wordFilter === 'review' ? review : (wordFilter === 'mastered' ? mastered : all.slice());
    src.sort(function (a, b) { return (b.wrong || 0) - (a.wrong || 0); });
    list.innerHTML = '';
    if (!src.length) {
      var empty = $('wordEmpty');
      empty.hidden = false;
      if (wordFilter === 'mastered' && !all.length) {
        empty.querySelector('p').innerHTML = '아직 졸업한 단어가 없어요.<br>대화하면서 틀린 단어를 모아 보아요!';
      } else if (wordFilter === 'mastered') {
        empty.querySelector('p').innerHTML = '아직 졸업한 단어가 없어요.<br>복습에서 3번 연속 맞히면 졸업!';
      } else {
        empty.querySelector('p').innerHTML = '아직 틀린 단어가 없어요!<br>쿼카와 대화를 시작해 볼까요?';
      }
      renderFilters();
      return;
    }
    $('wordEmpty').hidden = true;
    src.forEach(function (e, i) {
      var card = document.createElement('div');
      card.className = 'word-card';
      card.style.animationDelay = (i * 35) + 'ms';
      var streak = '';
      for (var s = 0; s < MASTER_AT; s++) streak += '<i class="' + (s < (e.streak || 0) ? 'on' : '') + '"></i>';
      card.innerHTML =
        '<div class="wc-main">' +
        '<div class="wc-top"><span class="wc-word">' + esc(e.w) + '</span><span class="wc-ko">' + esc(e.ko) + '</span></div>' +
        '<div class="wc-ex">' + esc(e.ex) + '</div>' +
        '<div class="wc-meta"><span class="streak">' + streak + '</span>' +
        '<span class="wc-count' + (e.mastered ? ' ok' : '') + '">' + (e.mastered ? '🎓 졸업' : (e.wrong || 0) + '번 틀림') + '</span>' +
        '</div></div>' +
        '<button class="wc-play" type="button" aria-label="' + esc(e.w) + ' 발음 듣기">🔊</button>';
      card.querySelector('.wc-play').addEventListener('click', function () {
        TTS.speak(e.w);
      });
      card.querySelector('.wc-word').addEventListener('click', function () { TTS.speak(e.w); });
      list.appendChild(card);
    });
    renderFilters();
  }
  function renderFilters() {
    var all = allWords();
    var review = reviewPool(999).length;
    var mastered = all.filter(function (e) { return e.mastered; }).length;
    var f = $('wordFilters');
    f.innerHTML = '';
    [['all', '전체 ' + all.length], ['review', '복습 ' + review], ['mastered', '졸업 ' + mastered]].forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'fchip' + (wordFilter === pair[0] ? ' on' : '');
      b.textContent = pair[1];
      b.addEventListener('click', function () { wordFilter = pair[0]; renderWords(); });
      f.appendChild(b);
    });
  }

  /* =========================================================
     11. 복습 퀴즈
     ========================================================= */
  var quiz = null;

  function renderQuizHome() {
    var pool = reviewPool(999);
    var root = $('quizRoot');
    if (!pool.length) {
      var any = allWords();
      root.innerHTML =
        '<div class="page-head"><h1>복습</h1></div>' +
        '<div class="empty"><div class="big">' + (any.length ? '🎓' : '📚') + '</div>' +
        '<p>' + (any.length ? '지금은 모든 단어를 졸업했어요!<br>새 대화에서 단어를 더 모아 봐요.' : '아직 복습할 단어가 없어요.<br>쿼카와 대화를 하면 자동으로 모여요!') + '</p>' +
        '<button class="btn blue" id="goTalkFromQuiz">쿼카와 대화하러 가기</button></div>';
      var b = $('goTalkFromQuiz');
      if (b) b.addEventListener('click', function () { showTab('talk'); });
      return;
    }
    root.innerHTML =
      '<div class="page-head"><h1>복습</h1><span class="count-badge">' + pool.length + '</span></div>' +
      '<p class="page-sub">틀린 단어 ' + pool.length + '개가 기다리고 있어요.<br>3번 연속 맞히면 <b>졸업</b>! 🎓</p>' +
      '<div class="quiz-modes">' +
      '<button class="qmode" data-mode="flash"><span class="qi">🃏</span><span class="qb"><b>플래시카드</b><small>뒤집어서 뜻과 예문 보기</small></span><span class="go">›</span></button>' +
      '<button class="qmode" data-mode="listen"><span class="qi">👂</span><span class="qb"><b>듣고 뜻 맞히기</b><small>쿼카가 읽어 주는 단어를 골라요</small></span><span class="go">›</span></button>' +
      '<button class="qmode" data-mode="speak"><span class="qi">🎤</span><span class="qb"><b>따라 말하기 챌린지</b><small>뜻을 보고 영어로 말해요</small></span><span class="go">›</span></button>' +
      '</div>' +
      '<div class="mistake-card" style="margin-top:16px"><span class="mc-ico">💡</span><span>3번 연속 정답이면 별 5개 보너스!</span></div>';
    root.querySelectorAll('.qmode').forEach(function (b2) {
      b2.addEventListener('click', function () { startQuiz(b2.getAttribute('data-mode')); });
    });
  }

  function startQuiz(mode) {
    var pool = reviewPool(8);
    if (!pool.length) { renderQuizHome(); return; }
    quiz = { mode: mode, pool: pool, i: 0, correct: 0, total: pool.length, graduated: [], answered: false, hint: false };
    renderQuizStep();
  }

  function quizProgress() {
    return '<div class="q-top"><span class="q-num">' + (quiz.i + 1) + ' / ' + quiz.total + '</span>' +
      '<span class="q-bar"><i style="width:' + Math.round((quiz.i / quiz.total) * 100) + '%"></i></span>' +
      '<button class="icon-btn" id="quizQuit" aria-label="그만하기" style="width:34px;height:34px;font-size:14px">✕</button></div>';
  }

  function renderQuizStep() {
    if (!quiz) return;
    if (quiz.i >= quiz.total) { renderQuizDone(); return; }
    var e = quiz.pool[quiz.i];
    var root = $('quizRoot');
    quiz.answered = false;
    quiz.hint = false;

    if (quiz.mode === 'flash') {
      root.innerHTML =
        quizProgress() +
        '<div class="flashcard" id="flashCard"><div class="fc-inner">' +
        '<div class="fc-face"><span class="q-label">이 단어, 무슨 뜻일까?</span>' +
        '<span class="q-word">' + esc(e.w) + '</span>' +
        '<button class="wc-play" id="fcPlay" aria-label="발음 듣기" style="margin-top:6px">🔊</button>' +
        '<span class="hint-tap">카드를 눌러 뜻 보기</span></div>' +
        '<div class="fc-face back"><span class="q-ko">' + esc(e.ko) + '</span>' +
        '<span class="q-ex">' + esc(e.ex) + '</span>' +
        '<span class="hint-tap">Tap! 발음도 들어 봐 🔊</span></div>' +
        '</div></div>' +
        '<div class="hint-actions" style="justify-content:space-between">' +
        '<button class="btn ghost" id="fcPrev">‹ 이전</button>' +
        '<button class="btn blue" id="fcNext">다음 단어 ›</button>' +
        '</div>';
      var fc = $('flashCard');
      fc.addEventListener('click', function (ev) {
        if (ev.target.closest('#fcPlay')) return;
        fc.classList.toggle('flipped');
      });
      $('fcPlay').addEventListener('click', function (ev) { ev.stopPropagation(); TTS.speak(e.w); });
      $('fcNext').addEventListener('click', function () { quiz.i++; renderQuizStep(); });
      $('fcPrev').addEventListener('click', function () { quiz.i = Math.max(0, quiz.i - 1); renderQuizStep(); });
      $('quizQuit').addEventListener('click', function () { quiz = null; renderQuizHome(); });
      if (quiz.i === 0) setTimeout(function () { TTS.speak(e.w); }, 300);
      return;
    }

    if (quiz.mode === 'listen') {
      var others = shuffle(Object.keys(VOCAB).filter(function (k) { return k !== e.w; })).slice(0, 3)
        .map(function (k) { return VOCAB[k].ko; });
      var opts = shuffle([e.ko].concat(others));
      root.innerHTML =
        quizProgress() +
        '<div class="q-card"><span class="q-label">잘 듣고 뜻을 골라 봐</span>' +
        '<button class="q-speak" id="qPlay" aria-label="다시 듣기">🔊</button>' +
        '<span class="hint-tap" style="font-size:11px;color:#8B9BAA;font-weight:700">다시 듣기는 이 버튼!</span></div>' +
        '<div class="opts">' + opts.map(function (o, i) {
          return '<button class="opt" data-ko="' + esc(o) + '">' + esc(o) + '</button>';
        }).join('') + '</div>' +
        '<div class="feedback" id="fb"></div>';
      $('qPlay').addEventListener('click', function () { TTS.speak(e.w); });
      setTimeout(function () { TTS.speak(e.w); }, 350);
      root.querySelectorAll('.opt').forEach(function (b) {
        b.addEventListener('click', function () {
          if (quiz.answered) return;
          quiz.answered = true;
          var right = b.getAttribute('data-ko') === e.ko;
          root.querySelectorAll('.opt').forEach(function (x) {
            x.disabled = true;
            if (x.getAttribute('data-ko') === e.ko) x.classList.add('right');
          });
          if (right) {
            b.classList.add('right');
            onQuizCorrect(e, b);
          } else {
            b.classList.add('wrong');
            b.classList.remove('right');
            onQuizWrong(e, b);
          }
        });
      });
      $('quizQuit').addEventListener('click', function () { quiz = null; renderQuizHome(); });
      return;
    }

    // speak
    var mask = e.w.split('').map(function (ch, i) { return (/[a-z]/i.test(ch) && i > 0 ? '•' : ch); }).join(' ');
    root.innerHTML =
      quizProgress() +
      '<div class="q-card"><span class="q-label">이 뜻을 영어로 말해 봐</span>' +
      '<span class="q-ko" style="font-size:22px">' + esc(e.ko) + '</span>' +
      '<span class="q-ex" id="speakMask" style="letter-spacing:3px">' + esc(mask) + '</span>' +
      '<button class="q-speak" id="qPlay" aria-label="발음 듣기">🔊</button></div>' +
      '<div class="hint-actions" style="justify-content:center">' +
      '<button class="btn blue" id="btnQuizMic">🎤 말해 볼래</button>' +
      '<button class="btn ghost" id="btnQuizType">⌨️ 입력</button>' +
      '<button class="btn ghost" id="btnReveal">정답 보기</button>' +
      '</div>' +
      '<div class="type-row" id="qTypeRow" hidden><input id="qType" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="영어로 적어 봐"><button class="btn blue" id="qSend">확인</button></div>' +
      '<div class="feedback" id="fb"></div>';
    $('qPlay').addEventListener('click', function () { TTS.speak(e.w); });
    $('quizQuit').addEventListener('click', function () { quiz = null; renderQuizHome(); });
    $('btnReveal').addEventListener('click', function () {
      if (quiz.answered) return;
      quiz.answered = true;
      $('speakMask').textContent = e.w;
      TTS.speak(e.w);
      onQuizWrong(e, null, '이렇게 말해요: ' + e.w);
    });
    $('btnQuizType').addEventListener('click', function () {
      $('qTypeRow').hidden = false;
      $('qType').focus();
    });
    $('qSend').addEventListener('click', function () { checkSpeakAnswer(e); });
    $('qType').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); checkSpeakAnswer(e); } });
    $('btnQuizMic').addEventListener('click', function () {
      if (!ASR.available()) {
        toast('마이크 인식이 안 돼요. ⌨️ 입력으로 해 봐요!');
        $('qTypeRow').hidden = false;
        $('qType').focus();
        return;
      }
      var ok = ASR.start(function (text) {
        if (quiz.answered) return;
        $('qType').value = text;
        $('qTypeRow').hidden = false;
        checkSpeakAnswer(e, text);
      });
      if (!ok) { toast('마이크를 켤 수 없어요. ⌨️ 입력으로!'); $('qTypeRow').hidden = false; }
    });
  }

  function checkSpeakAnswer(e, text) {
    if (quiz.answered) return;
    var v = (text != null ? text : ($('qType') ? $('qType').value : '')).trim();
    if (!v) { toast('영어로 말하거나 적어 봐요!'); return; }
    quiz.answered = true;
    var t = tokenize(v);
    var ok = hasPhrase(t, e.w) || (e.w.split(' ').every(function (part) { return hasPhrase(t, part); }));
    if (ok) {
      onQuizCorrect(e, $('btnQuizMic'));
    } else {
      onQuizWrong(e, $('btnQuizMic'), '정답은 "' + e.w + '" 이에요. 같이 들어 봐요!');
      $('speakMask').textContent = e.w;
      TTS.speak(e.w);
    }
  }

  function onQuizCorrect(e, el) {
    quiz.correct++;
    var graduated = markRight(e.w);
    var fb = $('fb');
    var stars = graduated ? 5 : 1;
    addStars(stars, el);
    FX.at(el || $('stars'));
    if (fb) { fb.className = 'feedback'; fb.textContent = pick(['정답! 🎉', '딱 맞았어! 👏', '완벽해! ⭐', '쿼카가 기뻐해! 💙']) + '  +' + stars + '⭐'; }
    TTS.speak(pick(['Great job!', 'Perfect!', 'That is right!', 'You are good!']));
    if (graduated) {
      quiz.graduated.push(e.w);
      setTimeout(function () {
        showModal({
          emoji: '🎓',
          video: true,
          title: '마스터 졸업!',
          desc: '"' + e.w + '" 3번 연속 정답! 별 5개를 받았어요 🎉',
          stars: '+5 ⭐',
          btn: '계속하기',
          onBtn: function () { }
        });
      }, 650);
    }
    setTimeout(function () { quiz.i++; renderQuizStep(); }, graduated ? 900 : 1050);
  }

  function onQuizWrong(e, el, msg) {
    markWrong(e.w);
    var fb = $('fb');
    if (fb) {
      fb.className = 'feedback bad';
      fb.textContent = (msg || ('정답은 "' + e.ko + '" 이에요. 다음엔 맞힐 수 있어!'));
    }
    TTS.speak(e.w);
    setTimeout(function () { quiz.i++; renderQuizStep(); }, 1500);
  }

  function renderQuizDone() {
    var root = $('quizRoot');
    var total = quiz.total;
    var right = quiz.correct;
    var pct = total ? Math.round((right / total) * 100) : 0;
    var grad = quiz.graduated;
    root.innerHTML =
      '<div class="q-card" style="margin-top:14px;min-height:200px">' +
      '<span style="font-size:44px">' + (pct >= 80 ? '🏆' : pct >= 50 ? '👏' : '💪') + '</span>' +
      '<h2 style="font-size:19px;font-weight:900">복습 끝!</h2>' +
      '<p style="font-size:13px;font-weight:700;color:#5B6E7E">' + total + '문제 중 ' + right + '개 정답 (' + pct + '%)</p>' +
      (grad.length ? '<p style="font-size:12.5px;font-weight:800;color:#2F8D6F;margin-top:6px">🎓 졸업: ' + grad.map(esc).join(', ') + '</p>' : '') +
      '</div>' +
      '<div class="hint-actions" style="justify-content:center;margin-top:6px">' +
      '<button class="btn blue" id="quizAgain">한 번 더 복습</button>' +
      '<button class="btn ghost" id="quizToWords">단어장 보기</button>' +
      '</div>';
    $('quizAgain').addEventListener('click', function () { startQuiz(quiz.mode); });
    $('quizToWords').addEventListener('click', function () { showTab('words'); });
    if (pct >= 60) FX.celebrate();
    renderStars();
  }

  /* =========================================================
     12. 모달 / 시트
     ========================================================= */
  function showModal(o) {
    closeModal();
    var ov = document.createElement('div');
    ov.className = 'overlay center';
    ov.id = 'modalOverlay';
    ov.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true">' +
      (o.video
        ? '<video class="modal-video" src="assets/quokka-hello.mp4" poster="assets/quokka-pose.jpg" autoplay loop muted playsinline></video>' +
          '<div class="big-emoji small">' + (o.emoji || '') + '</div>'
        : '<div class="big-emoji">' + (o.emoji || '🎉') + '</div>') +
      '<h3>' + esc(o.title) + '</h3>' +
      '<p>' + esc(o.desc) + '</p>' +
      (o.stars ? '<div class="stars-earned">' + esc(o.stars) + '</div>' : '') +
      '<button class="btn blue" id="modalBtn">' + esc(o.btn || '좋아!') + '</button>' +
      '</div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
    $('modalBtn').addEventListener('click', function () {
      closeModal();
      if (o.onBtn) o.onBtn();
    });
    FX.celebrate();
  }
  function closeModal() {
    var m = $('modalOverlay');
    if (m) m.remove();
  }

  function openSettings() {
    var ov = document.createElement('div');
    ov.className = 'overlay';
    ov.id = 'sheetOverlay';
    ov.innerHTML =
      '<div class="sheet" role="dialog" aria-modal="true">' +
      '<div class="handle"></div>' +
      '<h2>설정</h2>' +
      '<div class="set-row"><div><div class="lbl">쿼카 말하기 속도</div><div class="sub">듣기 편한 속도를 골라요</div></div>' +
      '<div class="seg" id="segSpeed"><button data-rate="0.8">0.8x</button><button data-rate="1">1.0x</button></div></div>' +
      '<div class="set-row"><div><div class="lbl">오늘의 목표</div><div class="sub">영어로 ' + GOAL_TARGET + '번 말하기</div></div>' +
      '<b style="font-family:var(--font-en);color:var(--blue);font-size:15px">' + Math.min(state.speaksToday, GOAL_TARGET) + '/' + GOAL_TARGET + '</b></div>' +
      '<div class="set-row"><div><div class="lbl">학습 기록 지우기</div><div class="sub">별·단어장이 모두 사라져요</div></div>' +
      '<button class="btn ghost" id="btnReset" style="color:#C4533C">지우기</button></div>' +
      '<div class="set-row" style="border-top:1px solid #EFF4F9"><div class="sub" style="margin:0">Quokka Buddy · 무료 영어 회화 친구 🦘<br>모든 기록은 이 기기에만 저장돼요.</div></div>' +
      '<button class="btn blue" id="btnCloseSheet" style="width:100%;justify-content:center;margin-top:14px;padding:13px">닫기</button>' +
      '</div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
    $('btnCloseSheet').addEventListener('click', function () { ov.remove(); });
    var seg = $('segSpeed');
    seg.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('on', parseFloat(b.getAttribute('data-rate')) === state.speed);
      b.addEventListener('click', function () {
        state.speed = parseFloat(b.getAttribute('data-rate'));
        save();
        seg.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        TTS.speak('Hello! Let us speak English together!');
      });
    });
    $('btnReset').addEventListener('click', function () {
      if (!window.confirm('별과 단어장 기록을 모두 지울까요?')) return;
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* 무시 */ }
      state = JSON.parse(JSON.stringify(DEFAULT_STATE));
      state.goalDate = todayKey();
      ov.remove();
      renderAll();
      toast('학습 기록을 지웠어요.');
    });
  }

  /* =========================================================
     13. 전체 렌더 / 초기화
     ========================================================= */
  function renderAll() {
    renderStars();
    renderGoal();
    renderThemes();
    renderMistakeCTA();
    renderWords();
    renderQuizHome();
  }

  function init() {
    renderAll();
    renderStars();

    // 탭
    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () { showTab(t.getAttribute('data-tab')); });
    });
    $('btnMenu').addEventListener('click', openSettings);
    $('goWords').addEventListener('click', function () { showTab('words'); });

    $('btnGift').addEventListener('click', function () {
      if (state.giftOpened) { toast('오늘 선물은 이미 받았어! 내일 또 만나요 💙'); return; }
      if (state.speaksToday < GOAL_TARGET) { toast('영어로 ' + (GOAL_TARGET - state.speaksToday) + '번만 더 말하면 선물이 열려!'); return; }
      state.giftOpened = true;
      addStars(5, $('btnGift'));
      save();
      renderGoal();
      showModal({
        emoji: '🎁',
        title: '오늘의 목표 달성!',
        desc: '영어로 ' + GOAL_TARGET + '번 말했어요. 쿼카가 별 5개를 선물로 줬어요!',
        stars: '+5 ⭐',
        btn: '고마워, 쿼카!'
      });
    });

    // 히어로 인사 다시 듣기
    function sayHello() {
      TTS.speak("Hi! I am Quokka! Let us speak English together!");
      var v = $('helloVideo');
      if (v && v.play) { try { v.currentTime = 0; v.play(); } catch (e) { /* 무시 */ } }
    }
    $('heroSpeak').addEventListener('click', sayHello);
    if ($('heroSpeak2')) $('heroSpeak2').addEventListener('click', sayHello);
    if ($('emptyGoTalk')) $('emptyGoTalk').addEventListener('click', function () { showTab('talk'); });

    // 채팅
    $('chatBack').addEventListener('click', function () {
      if (chat) saveLessonTurn(chat.idx);
      chat = null;
      hideHint();
      document.body.classList.remove('chat-mode');
      document.body.classList.remove('listening');
      showTab('talk');
    });
    $('btnHint').addEventListener('click', function () {
      var p = $('hintPanel');
      if (p.hidden) showHint(); else hideHint();
    });
    $('btnType').addEventListener('click', function () { showHint('type'); });
    $('btnMic').addEventListener('click', function () {
      if (!chat || !chat.awaiting) { toast('쿼카의 질문을 기다려 봐요!'); return; }
      if (!ASR.available()) {
        toast('이 브라우저에서는 마이크를 못 써요. ⌨️ 입력으로 해 볼까요?');
        showHint('type');
        return;
      }
      if (ASR.isOn()) { ASR.stop(); return; }
      var ok = ASR.start(function (text) {
        submitAnswer(text, 'mic');
      });
      if (!ok) { toast('마이크를 켤 수 없어요. ⌨️ 입력으로 해 볼까요?'); showHint('type'); }
    });

    // 영상 자동재생 실패 대비
    var v = $('helloVideo');
    if (v) {
      var p = v.play && v.play();
      if (p && p.catch) p.catch(function () { /* poster 가 보임 */ });
    }

    // 마이크 권한이 이미 허용돼 있으면 조용히 미리 요청하지 않고, 첫 사용 시 요청한다.
    window.addEventListener('beforeunload', function () {
      try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* 무시 */ }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
