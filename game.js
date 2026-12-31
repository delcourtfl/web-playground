// Rules engine. Runs only in the host's browser; players receive view() results.
const MIN_PLAYERS = 3, MAX_PLAYERS = 16;
const POINTS = { regular: 1, drifter: 3, blank: 4 };

const shuffle = a => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const stem = s => plain(String(s).trim().replace(/^(les?|la|l['’]|une?|des|du)(?<=['’])\s*|^(les?|la|une?|des|du)\s+/i, ''));
const sameWord = (a, b) => { a = stem(a); b = stem(b); return !!a && [a, a + 's', a + 'x'].some(x => x === b || x === b + 's' || x === b + 'x'); };
const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const maxSpecials = n => Math.max(1, Math.floor((n - 1) / 2));
const parsePairs = t => String(t).split('\n').map(l => l.split('/').map(w => clean(w, 40))).filter(p => p.length === 2 && p[0] && p[1] && !sameWord(...p));

class Game {
  constructor(saved) {
    this.s = saved || {
      phase: 'lobby', players: [], nextId: 1, used: [], round: 0,
      settings: { auto: true, drifters: 1, blanks: 0, showRoles: true, custom: '', onlyCustom: false },
      pair: null, order: [], last: null, winner: null,
    };
  }
  get playing() { return !['lobby', 'end'].includes(this.s.phase); }
  get alive() { return this.s.players.filter(p => p.alive); }
  get seated() { return this.s.players.filter(p => !p.gone); }
  find(id) { return this.s.players.find(p => p.id === id); }

  // Returns {player} or {error}. A returning token, or the name of a disconnected player, gets its seat back.
  join(name, token) {
    name = clean(name, 16);
    const back = this.seated.find(p => p.token === token);
    if (back) { back.online = true; return { player: back }; }
    if (!name) return { error: 'Entrez d’abord un prénom.' };
    const same = this.seated.find(p => p.name.toLowerCase() === name.toLowerCase());
    if (same && same.online) return { error: 'Ce prénom est déjà pris. Choisissez-en un autre.' };
    if (same) { same.token = token; same.online = true; return { player: same }; }
    if (this.seated.length >= MAX_PLAYERS) return { error: `La partie est complète (${MAX_PLAYERS} joueurs).` };
    const id = this.s.nextId++;
    const player = { id, token, name, face: id - 1, online: true, score: 0, role: null, word: null, alive: false };
    this.s.players.push(player);
    this.autoRoles();
    return { player };
  }

  autoRoles() {
    const st = this.s.settings;
    if (!st.auto) return;
    const m = maxSpecials(this.seated.length);
    st.blanks = m > 1 ? 1 : 0;
    st.drifters = m - st.blanks;
  }
  setupProblem() {
    const n = this.seated.length, st = this.s.settings, k = st.drifters + st.blanks;
    if (n < MIN_PLAYERS) return `Il faut au moins ${MIN_PLAYERS} joueurs.`;
    if (k < 1) return 'Ajoutez au moins un Intrus ou un Sans-mot.';
    if (k > maxSpecials(n)) return `À ${n} joueurs, il peut y avoir ${maxSpecials(n)} Intrus et Sans-mot au maximum, au total.`;
    if (st.onlyCustom && !parsePairs(st.custom).length) return 'Ajoutez au moins une paire de mots à vous.';
    return '';
  }

  // Actions: return an error string, or undefined when accepted.
  act(id, a, v, isHost) {
    const p = this.find(id);
    if (!p) return 'Vous n’êtes pas dans cette partie.';
    if (['settings', 'start', 'next', 'out', 'kick', 'lobby'].includes(a)) return isHost ? this[a](v) : 'Seul l’hôte peut faire ça.';
    if (a === 'guess') return this.guess(p, v);
  }

  settings(v) {
    if (this.playing) return;
    const st = this.s.settings;
    for (const k of ['drifters', 'blanks']) if (k in v) { st[k] = Math.max(0, Math.min(7, v[k])); st.auto = false; }
    for (const k of ['auto', 'showRoles', 'onlyCustom']) if (k in v) st[k] = !!v[k];
    if ('custom' in v) st.custom = String(v.custom).slice(0, 5000);
    this.autoRoles();
  }

  start() {
    const s = this.s, st = s.settings;
    if (this.playing) return;
    s.players = this.seated;
    this.autoRoles();
    const problem = this.setupProblem();
    if (problem) return problem;
    const pool = [...parsePairs(st.custom), ...(st.onlyCustom ? [] : WORD_PAIRS)];
    let fresh = pool.filter(p => !s.used.includes(p.join('/')));
    if (!fresh.length) { s.used = []; fresh = pool; }
    const pick = shuffle(fresh)[0];
    s.used.push(pick.join('/'));
    const [regular, drifter] = shuffle(pick);
    s.pair = { regular, drifter };
    shuffle(s.players).forEach((p, i) => {
      p.role = i < st.blanks ? 'blank' : i < st.blanks + st.drifters ? 'drifter' : 'regular';
      p.word = s.pair[p.role] || null;
      p.alive = true;
    });
    Object.assign(s, { round: 0, last: null, winner: null });
    this.newRound();
  }

  lobby() {
    const s = this.s;
    s.players = this.seated;
    s.players.forEach(p => Object.assign(p, { role: null, word: null, alive: false }));
    Object.assign(s, { phase: 'lobby', pair: null, last: null, winner: null });
    this.autoRoles();
  }

  // Clues and votes happen out loud; the app only sets the speaking order.
  newRound() {
    const s = this.s;
    s.order = this.noBlankFirst(shuffle(this.alive).map(p => p.id));
    s.phase = 'play';
    s.round++;
  }
  noBlankFirst(order) {
    const i = order.findIndex(id => this.find(id).role !== 'blank');
    return [...order.slice(i), ...order.slice(0, i)];
  }

  // Host only: a tied vote, or a Blank who is away and can't guess.
  next() {
    const s = this.s;
    if (s.phase === 'play') { s.last = { id: null }; this.newRound(); }
    else if (s.phase === 'guess') this.afterOut();
  }

  // Host only: the table voted this player out.
  out(id) {
    const s = this.s, p = this.find(id);
    if (s.phase !== 'play' || !p?.alive) return;
    p.alive = false;
    s.last = { id };
    if (p.role === 'blank') s.phase = 'guess'; else this.afterOut();
  }

  guess(p, text) {
    const s = this.s;
    if (s.phase !== 'guess' || s.last.id !== p.id) return;
    text = clean(text, 40);
    if (!text) return 'Écrivez d’abord votre réponse.';
    s.last.guess = text;
    if (sameWord(text, s.pair.regular)) this.finish('blank'); else this.afterOut();
  }

  afterOut() {
    const regulars = this.alive.filter(p => p.role === 'regular').length;
    if (regulars === this.alive.length) this.finish('regulars');
    else if (regulars <= 1) this.finish('outsiders');
    else this.newRound();
  }
  finish(winner) {
    const s = this.s;
    s.phase = 'end'; s.winner = winner;
    s.players.forEach(p => {
      p.won = !!p.role && !p.gone && (winner === 'blank' ? p.id === s.last.id : winner === 'regulars' ? p.role === 'regular' : p.role !== 'regular');
      if (p.won) p.score += POINTS[p.role];
    });
  }

  kick(id) {
    const s = this.s, p = this.find(id);
    if (!p) return;
    const phase = s.phase;
    if (!this.playing || !p.role) {
      s.players = s.players.filter(q => q !== p);
      this.autoRoles();
      return;
    }
    const wasAlive = p.alive;
    p.gone = true; p.alive = false; p.online = false;
    if (phase === 'guess' && s.last.id === id) return this.afterOut();
    if (!wasAlive) return;
    const regulars = this.alive.filter(q => q.role === 'regular').length;
    if (phase !== 'guess' && (regulars === this.alive.length || regulars <= 1)) return this.afterOut();
    s.order = this.noBlankFirst(s.order.filter(i => i !== id));
  }

  // Everything one player may know, and nothing else.
  view(p, isHost) {
    const s = this.s, end = s.phase === 'end', st = s.settings;
    const count = r => s.players.filter(q => q.role === r).length;
    return {
      phase: s.phase, round: s.round, order: s.order, last: s.last, winner: s.winner,
      pair: end ? s.pair : null,
      counts: this.playing || end ? { drifter: count('drifter'), blank: count('blank') } : { drifter: st.drifters, blank: st.blanks },
      showRoles: st.showRoles,
      host: isHost ? { settings: st, problem: this.setupProblem() } : null,
      players: s.players.map(q => ({
        id: q.id, name: q.name, face: q.face, online: q.online, score: q.score, alive: q.alive, gone: !!q.gone,
        playing: !!q.role, won: end && !!q.won,
        role: q.role && (end || !q.alive) ? q.role : null,
      })),
      me: {
        id: p.id, name: p.name, isHost, word: p.word, alive: p.alive, playing: !!p.role,
        role: st.showRoles || p.role === 'blank' || !p.alive || end ? p.role : null,
      },
    };
  }
}
