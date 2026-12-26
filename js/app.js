/* Screens, taps and animation. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const NAMES_KEY = "khomiegeem.names";
  const shown = [0, 0];          // scores currently on screen, for the count-up

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const s = document.createElementNS(ns, "svg"), u = document.createElementNS(ns, "use");
    s.setAttribute("aria-hidden", "true");
    u.setAttribute("href", "#i-" + name);
    s.appendChild(u);
    return s;
  }
  function button(cls, text, onTap, opts) {
    const o = opts || {};
    const b = el("button", "btn " + cls);
    b.type = "button";
    if (o.icon) b.appendChild(icon(o.icon));
    b.appendChild(el("span", "btn-label", text));
    if (o.points) b.appendChild(el("b", "", "+" + o.points));
    if (o.team !== undefined) b.dataset.team = o.team;
    b.addEventListener("click", onTap);
    return b;
  }

  /* ---------- Sadu band: one woven motif per question played ---------- */
  function sadu(where, history, total) {
    const box = document.querySelector('[data-sadu="' + where + '"]');
    const n = total;
    let s = '<svg viewBox="0 0 ' + n * 20 + ' 20" preserveAspectRatio="none" aria-hidden="true">';
    for (let i = 0; i < n; i++) {
      const r = history[i];
      const cls = r === undefined ? "todo" : r === -1 ? "none" : "t" + r;
      const x = i * 20;
      s += '<g class="' + cls + (i === history.length - 1 ? " fresh" : "") + '">' +
        '<path class="edge" d="M' + x + ' 0h10l-10 8zM' + (x + 20) + ' 0h-10l10 8zM' + x + ' 20h10l-10-8zM' + (x + 20) + ' 20h-10l10-8z"/>' +
        '<path class="gem" d="M' + (x + 10) + ' 2l9 8-9 8-9-8z"/>' +
        '<path class="eye" d="M' + (x + 10) + ' 7l3.4 3-3.4 3-3.4-3z"/></g>';
    }
    box.innerHTML = s + "</svg>";
    if (where !== "setup") {
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", history.length + " of " + n + " questions played");
    }
  }

  /* ---------- Text that grows to fill its box ---------- */
  function fit(node, max) {
    const box = node.parentElement;
    let lo = 14, hi = max;
    while (hi - lo > 1) {
      const mid = (lo + hi) / 2;
      node.style.fontSize = mid + "px";
      if (node.scrollHeight <= box.clientHeight && node.scrollWidth <= box.clientWidth) lo = mid; else hi = mid;
    }
    node.style.fontSize = Math.floor(lo) + "px";
  }
  function fitAll() {
    const w = window.innerWidth, h = window.innerHeight;
    if (!$("screen-question").hidden) {
      fit($("q-text"), Math.min(w * 0.105, h * 0.15));
      if (!$("answer").hidden) fit($("a-text"), Math.min(w * 0.13, h * 0.2));
    }
  }

  /* ---------- Rendering ---------- */
  function show(name) {
    ["setup", "board", "question", "results"].forEach((n) => { $("screen-" + n).hidden = n !== name; });
  }
  function render() {
    const s = Game.state;
    if (!s) return renderSetup();
    ({ board: renderBoard, question: renderQuestion, results: renderResults })[s.phase]();
  }

  function renderSetup() {
    show("setup");
    sadu("setup", [0, -1, 1, 1, 0, -1, 0, 1, 0, 0, -1, 1], 12);
    let names = [];
    try { names = JSON.parse(localStorage.getItem(NAMES_KEY)) || []; } catch (e) { /* first visit */ }
    [0, 1].forEach((i) => { $("name-" + i).value = names[i] || ""; });
  }

  function countUp(node, from, to) {
    if (from === to || calm.matches) { node.textContent = to; return; }
    const t0 = performance.now(), ms = 500;
    (function step(now) {
      const p = Math.min(1, Math.max(0, (now - t0) / ms));
      node.textContent = Math.round((from + (to - from) * (1 - Math.pow(1 - p, 3))) / 10) * 10;
      if (p < 1) requestAnimationFrame(step); else node.textContent = to;
    })(t0);
  }

  function renderBoard() {
    const s = Game.state;
    show("board");
    s.teams.forEach((t, i) => {
      const box = document.querySelector('.scorebar [data-team="' + i + '"]');
      box.classList.toggle("on", s.turn === i);
      box.querySelector(".score-name").textContent = t.name;
      box.classList.toggle("bump", t.score > shown[i]);
      countUp(box.querySelector(".score-pts"), shown[i], t.score);
      shown[i] = t.score;
    });
    sadu("board", s.history, s.tiles.length);

    const grid = $("grid");
    grid.textContent = "";
    Game.TOPICS.forEach((topic) => {
      const col = el("div", "topic");
      col.appendChild(el("h2", "", topic.label));
      s.tiles.forEach((t, i) => {
        if (t.topic !== topic.key) return;
        const b = el("button", "tile", t.points);
        b.type = "button";
        b.dataset.points = t.points;
        b.disabled = t.done;
        b.setAttribute("aria-label", topic.label + ", " + t.points + " points" + (t.done ? ", played" : ""));
        b.addEventListener("click", () => pick(i, b));
        col.appendChild(b);
      });
      grid.appendChild(col);
    });
  }

  function pick(index, tile) {
    const r = tile.getBoundingClientRect();
    if (!Game.open(index)) return;
    Sfx.play("select");
    renderQuestion();
    // The question opens out of the tile that was tapped.
    if (!calm.matches && $("screen-question").animate) {
      const from = "inset(" + r.top + "px " + (innerWidth - r.right) + "px " + (innerHeight - r.bottom) + "px " + r.left + "px round 12px)";
      $("screen-question").animate([{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }],
        { duration: 340, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  }

  function renderQuestion() {
    const s = Game.state, tile = Game.tile(), q = Game.question();
    const team = Game.answering(), name = s.teams[team].name;
    show("question");
    $("turnband").dataset.team = team;
    $("turn-text").textContent = s.stealing ? "Offer to " + name + "?" : name;
    $("q-topic").textContent = Game.topicLabel(tile.topic);
    $("q-points").textContent = Game.worth();
    $("q-text").textContent = q.question;
    $("stage").classList.toggle("revealed", s.revealed);
    $("answer").hidden = !s.revealed;
    if (s.revealed) {
      $("a-text").textContent = q.answer;
      const also = q.accept || [];
      $("accept").textContent = also.length ? "Also accept: " + also.join(", ") : "";
      $("accept").hidden = !also.length;
    }

    const c = $("controls");
    c.textContent = "";
    if (!s.revealed) {
      // "Missed" is offered before the reveal too, so a steal can happen
      // without the answer already being on the TV.
      if (!s.stealing) c.appendChild(button("btn-quiet", "Missed, offer steal", steal, { icon: "cross" }));
      c.appendChild(button("btn-accent", "Reveal answer", reveal));
    } else if (!s.stealing) {
      c.appendChild(button("btn-quiet", "Missed", steal, { icon: "cross" }));
      c.appendChild(button("btn-team", name + " got it", () => finish(true), { icon: "check", points: Game.worth(), team }));
    } else {
      c.appendChild(button("btn-quiet", "No one", () => finish(false), { icon: "cross" }));
      c.appendChild(button("btn-team", "Stolen by " + name, () => finish(true), { icon: "check", points: Game.worth(), team }));
    }
    fitAll();
  }

  /* A double tap must not hit the button that appears under the finger. */
  let lockedUntil = 0;
  function tooSoon() {
    const now = performance.now();
    if (now < lockedUntil) return true;
    lockedUntil = now + 350;
    return false;
  }
  function reveal() { if (tooSoon()) return; Game.reveal(); Sfx.play("reveal"); renderQuestion(); }
  function steal() { if (tooSoon()) return; Game.offerSteal(); Sfx.play("steal"); renderQuestion(); }
  function finish(scored) {
    if (tooSoon()) return;
    Game.finish(scored);
    const over = Game.state.phase === "results";
    Sfx.play(over ? "win" : scored ? "correct" : "wrong");
    render();
  }

  function renderResults() {
    const s = Game.state, w = Game.winner();
    show("results");
    $("screen-results").dataset.winner = w;
    $("winner").textContent = w === -1 ? "It’s a tie!" : s.teams[w].name + " wins!";
    s.teams.forEach((t, i) => {
      const box = document.querySelector('.final[data-team="' + i + '"]');
      box.querySelector(".score-name").textContent = t.name;
      box.querySelector(".score-pts").textContent = t.score;
    });
    sadu("results", s.history, s.tiles.length);
  }

  /* ---------- Dialog (native confirm() would drop out of fullscreen) ---------- */
  function ask(text, buttons) {
    const d = $("dialog"), row = $("dialog-row");
    $("dialog-text").textContent = text;
    row.textContent = "";
    buttons.forEach(([label, cls, run]) => row.appendChild(button(cls, label, () => { d.close(); if (run) run(); })));
    d.showModal();
  }

  /* ---------- Fix scores ---------- */
  function drawFix() {
    Game.state.teams.forEach((t, i) => {
      const row = document.querySelector('.fix-team[data-team="' + i + '"]');
      row.querySelector(".score-name").textContent = t.name;
      row.querySelector(".score-pts").textContent = t.score;
      row.querySelectorAll("[data-fix]").forEach((b) => {
        const plus = b.dataset.fix === "1";
        b.replaceChildren(el("span", "btn-label", (plus ? "+" : "−") + Game.SCORE_STEP));
        b.setAttribute("aria-label", (plus ? "Add " : "Remove ") + Game.SCORE_STEP + (plus ? " to " : " from ") + t.name);
      });
    });
  }
  $("fix").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fix]");
    if (!b) return;
    Game.adjust(Number(b.closest("[data-team]").dataset.team), Number(b.dataset.fix));
    Sfx.play("select");
    b.parentElement.querySelector(".score-pts").textContent = Game.state.teams[b.closest("[data-team]").dataset.team].score;
  });
  $("fix-done").addEventListener("click", () => $("fix").close());
  $("fix").addEventListener("close", render);

  /* ---------- Fullscreen, mute, wake lock ---------- */
  function fullscreen() {
    const root = document.documentElement;
    const enter = root.requestFullscreen || root.webkitRequestFullscreen;
    const leave = document.exitFullscreen || document.webkitExitFullscreen;
    if (!enter) {
      ask("This browser has no fullscreen button. On iPhone, tap Share, then Add to Home Screen, and open KhomieGeem from there.", [["Got it", "btn-accent"]]);
    } else if (document.fullscreenElement || document.webkitFullscreenElement) {
      leave.call(document);
    } else {
      const p = enter.call(root);
      if (p && p.catch) p.catch(() => {});
    }
  }
  function drawMute() {
    const m = Sfx.isMuted();
    document.querySelectorAll('[data-action="mute"]').forEach((b) => {
      b.replaceChildren(icon(m ? "muted" : "sound"));
      b.setAttribute("aria-label", m ? "Turn sound on" : "Mute sound");
    });
  }
  function keepAwake() {
    if (navigator.wakeLock && document.visibilityState === "visible") navigator.wakeLock.request("screen").catch(() => {});
  }

  /* ---------- Wiring ---------- */
  function toSetup() { Game.clear(); shown[0] = shown[1] = 0; render(); }
  const actions = {
    mute() { Sfx.toggle(); drawMute(); },
    fullscreen,
    adjust() { drawFix(); $("fix").showModal(); },
    replay: toSetup,
    quit() { ask("End this game? The scores will be lost.", [["Keep playing", "btn-quiet"], ["End game", "btn-accent", toSetup]]); }
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]");
    if (b) actions[b.dataset.action]();
  });
  $("setup-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const typed = [0, 1].map((i) => $("name-" + i).value.trim());
    try { localStorage.setItem(NAMES_KEY, JSON.stringify(typed)); } catch (err) { /* storage blocked */ }
    if (document.activeElement) document.activeElement.blur();
    const first = Number(document.querySelector('input[name="first"]:checked').value);
    try {
      Game.start(typed.map((n, i) => n || "Team " + (i + 1)), first);
    } catch (err) {
      ask(err.message + ". Check the files in the data folder.", [["OK", "btn-accent"]]);
      return;
    }
    Sfx.play("select");
    keepAwake();
    render();
  });
  window.addEventListener("resize", fitAll);
  document.addEventListener("visibilitychange", () => { if (Game.state) keepAwake(); });
  if (document.fonts) document.fonts.ready.then(fitAll);

  drawMute();
  if (Game.restore()) Game.state.teams.forEach((t, i) => { shown[i] = t.score; });
  render();
})();
