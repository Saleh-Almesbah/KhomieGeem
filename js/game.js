/* Game rules and state. No DOM code in here. */
(function () {
  "use strict";

  /* ===== Settings you may want to change ===== */
  const STEAL_FACTOR = 1;        // 1 = a steal is worth full points, 0.5 = half
  const SKIP_FLAGGED = true;     // true = questions with flagged:true never appear in a game
  const POINTS = { easy: 100, medium: 200, hard: 300 };
  const SCORE_STEP = 100;        // how much each tap adds or removes in Fix scores
  const PER_DIFFICULTY = 2;      // tiles per difficulty, per topic
  const TOPICS = [
    { key: "videogames", label: "Video Games" },
    { key: "movies", label: "Movies" },
    { key: "common", label: "Common Knowledge" },
    { key: "cars", label: "Cars" },
    { key: "mcu", label: "MCU" },
    { key: "anime", label: "Anime & Manga" }
  ];
  /* =========================================== */

  const USED_KEY = "khomiegeem.used";
  const SAVE_KEY = "khomiegeem.game";
  const LEVELS = Object.keys(POINTS);
  const banks = window.QUESTION_BANKS || {};

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
  }
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Pick unused questions. When a topic runs too low at one difficulty, forget
     the older half of that difficulty's history and top up from it. */
  function draw(topic, level, used) {
    const pool = (banks[topic] || []).filter((q) => q.difficulty === level && !(SKIP_FLAGGED && q.flagged));
    if (pool.length < PER_DIFFICULTY) throw new Error("Not enough " + level + " questions in " + topic);
    const history = used[topic] || [];
    let picks = shuffle(pool.filter((q) => !history.includes(q.id))).slice(0, PER_DIFFICULTY);
    if (picks.length < PER_DIFFICULTY) {
      const played = history.map((id) => pool.find((q) => q.id === id)).filter(Boolean);
      const oldest = played.slice(0, Math.max(PER_DIFFICULTY, Math.ceil(played.length / 2)));
      picks = picks.concat(shuffle(oldest).slice(0, PER_DIFFICULTY - picks.length));
      const forget = oldest.map((q) => q.id);
      used[topic] = history.filter((id) => !forget.includes(id));
    }
    return picks;
  }

  function markUsed(tile) {
    const used = read(USED_KEY, {});
    used[tile.topic] = (used[tile.topic] || []).filter((id) => id !== tile.id).concat(tile.id);
    write(USED_KEY, used);
  }

  const Game = {
    TOPICS, SCORE_STEP, state: null,

    start(names, first) {
      const used = read(USED_KEY, {});
      const tiles = [];
      TOPICS.forEach((t) => LEVELS.forEach((level) => {
        draw(t.key, level, used).forEach((q) => tiles.push({ topic: t.key, id: q.id, points: POINTS[level], done: false }));
      }));
      write(USED_KEY, used);
      this.state = {
        phase: "board",            // board | question | results
        teams: names.map((name) => ({ name, score: 0 })),
        turn: first,               // team that picks and answers first
        tiles, active: null,
        revealed: false, stealing: false,
        history: []                // per finished tile: 0, 1, or -1 for no one
      };
      this.save();
    },

    tile() { return this.state.tiles[this.state.active]; },
    question() { const t = this.tile(); return banks[t.topic].find((q) => q.id === t.id); },
    topicLabel(key) { return TOPICS.find((t) => t.key === key).label; },
    answering() { return this.state.stealing ? 1 - this.state.turn : this.state.turn; },
    worth() { return this.tile().points * (this.state.stealing ? STEAL_FACTOR : 1); },

    open(index) {
      const s = this.state;
      if (s.phase !== "board" || s.tiles[index].done) return false;
      Object.assign(s, { phase: "question", active: index, revealed: false, stealing: false });
      markUsed(s.tiles[index]);
      this.save();
      return true;
    },
    reveal() { this.state.revealed = true; this.save(); },
    offerSteal() { this.state.stealing = true; this.save(); },

    /* scored = true: the answering team gets the points. false: no one does. */
    finish(scored) {
      const s = this.state, team = this.answering();
      if (scored) s.teams[team].score += this.worth();
      s.history.push(scored ? team : -1);
      this.tile().done = true;
      s.turn = 1 - s.turn;       // the other team picks next, whoever scored
      s.active = null;
      s.phase = s.tiles.every((t) => t.done) ? "results" : "board";
      this.save();
    },

    /* Manual correction by the host. direction is 1 or -1. */
    adjust(team, direction) { this.state.teams[team].score += direction * SCORE_STEP; this.save(); },

    winner() {
      const [a, b] = this.state.teams.map((t) => t.score);
      return a === b ? -1 : a > b ? 0 : 1;
    },

    /* The game is saved after every tap so a refresh or a locked phone loses nothing. */
    save() { write(SAVE_KEY, this.state); },
    clear() { this.state = null; try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* storage blocked */ } },
    restore() {
      const s = read(SAVE_KEY, null);
      const valid = s && Array.isArray(s.tiles) && s.tiles.every((t) => (banks[t.topic] || []).some((q) => q.id === t.id));
      this.state = valid ? s : null;
      return !!valid;
    }
  };
  window.Game = Game;
})();
