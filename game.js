// Rules engine. Runs only in the host's browser; players receive view() results.
const MIN_PLAYERS = 3, MAX_PLAYERS = 16;
const POINTS = { regular: 1, drifter: 3, blank: 4, fool: 2 };
// Optional extras, dealt on top of a role. The mime is public and changes every round.
const EXTRAS = ['judge', 'avenger', 'fool', 'thief', 'lovers', 'mime'];
const MIN_LOVERS = 5;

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
      settings: { auto: true, drifters: 1, blanks: 0, showRoles: true, custom: '', onlyCustom: false, ...Object.fromEntries(EXTRAS.map(k => [k, false])) },
      pair: null, order: [], last: null, winner: null,
      queue: [], actor: null, voted: false, fool: null, mime: null,
    };
  }
  get playing() { return !['lobby', 'end'].includes(this.s.phase); }
  get alive() { return this.s.players.filter(p => p.alive); }
  get regulars() { return this.alive.filter(p => p.role === 'regular').length; }
  get outsiders() { return this.alive.length - this.regulars; }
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
    if (st.lovers && n < MIN_LOVERS) return `Les Amoureux se jouent à partir de ${MIN_LOVERS} joueurs.`;
    if (st.onlyCustom && !parsePairs(st.custom).length) return 'Ajoutez au moins une paire de mots à vous.';
    return '';
  }

  // Actions: return an error string, or undefined when accepted.
  act(id, a, v, isHost) {
    const p = this.find(id);
    if (!p) return 'Vous n’êtes pas dans cette partie.';
    if (['settings', 'start', 'next', 'out', 'kick', 'lobby'].includes(a)) return isHost ? this[a](v) : 'Seul l’hôte peut faire ça.';
    if (a === 'guess') return this.guess(p, v);
    if (a === 'pick') return this.pick(p, v);
    if (a === 'steal') return this.steal(p, v);
  }

  settings(v) {
    if (this.playing) return;
    const st = this.s.settings;
    for (const k of ['drifters', 'blanks']) if (k in v) { st[k] = Math.max(0, Math.min(7, v[k])); st.auto = false; }
    for (const k of ['auto', 'showRoles', 'onlyCustom', ...EXTRAS]) if (k in v) st[k] = !!v[k];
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
      Object.assign(p, { alive: true, power: null, lover: null, stolen: null, shown: false, gain: 0 });
    });
    // One extra each: at a small table with everything on, some are left out at random.
    const pair = st.lovers ? ['lover', 'lover'] : [];
    const powers = [...shuffle(['judge', 'avenger', 'fool', 'thief'].filter(k => st[k])).slice(0, s.players.length - pair.length), ...pair];
    const holders = shuffle(s.players), t = powers.indexOf('thief');
    // Never a Blank: they could steal the word, get voted out and win.
    if (holders[t]?.role === 'blank') {
      const j = holders.findIndex(p => p.role !== 'blank');
      [holders[t], holders[j]] = [holders[j], holders[t]];
    }
    holders.length = powers.length;
    holders.forEach((p, i) => { p.power = powers[i]; });
    const [a, b] = holders.filter(p => p.power === 'lover');
    if (a) { a.lover = b.id; b.lover = a.id; }
    Object.assign(s, { round: 0, last: null, winner: null, queue: [], voted: false, fool: null, mime: null });
    this.newRound();
  }

  lobby() {
    const s = this.s;
    s.players = this.seated;
    s.players.forEach(p => Object.assign(p, { role: null, word: null, alive: false, power: null, lover: null }));
    Object.assign(s, { phase: 'lobby', pair: null, last: null, winner: null });
    this.autoRoles();
  }

  // Clues and votes happen out loud; the app only sets the speaking order.
  newRound() {
    const s = this.s;
    s.order = this.noBlankFirst(shuffle(this.alive).map(p => p.id));
    s.phase = 'play';
    s.actor = null;
    s.mime = this.s.settings.mime ? shuffle(this.alive.filter(p => p.id !== s.mime))[0].id : null;
    s.round++;
  }
  noBlankFirst(order) {
    const i = order.findIndex(id => this.find(id).role !== 'blank');
    return [...order.slice(i), ...order.slice(0, i)];
  }

  // Host only: a tied vote, or a player who is away and can't answer.
  next() {
    const s = this.s;
    if (s.phase === 'guess' || s.phase === 'revenge') return this.advance();
    const judge = s.phase === 'play' && this.alive.find(p => p.power === 'judge');
    if (judge) { judge.shown = true; s.actor = judge.id; s.phase = 'judge'; }
    else if (s.phase === 'play' || s.phase === 'judge') this.tie();
  }
  tie() {
    this.s.last = { falls: [], guesses: [] };
    this.newRound();
  }

  // Host only: the table voted this player out.
  out(id) {
    if (this.s.phase === 'play') this.voteOut(this.find(id));
  }
  voteOut(p) {
    const s = this.s;
    if (!p?.alive) return;
    if (p.power === 'fool' && !s.voted) s.fool = p.id;
    s.voted = true;
    s.last = { falls: [], guesses: [] };
    this.fall(p, 'vote');
    this.advance();
  }

  // The Judge settles a tie, or the Avenger takes someone along.
  pick(p, id) {
    const s = this.s, target = this.find(id);
    if (!['judge', 'revenge'].includes(s.phase) || s.actor !== p.id || !target?.alive || target === p) return;
    if (s.phase === 'judge') return this.voteOut(target);
    this.fall(target, 'revenge');
    this.advance();
  }

  // The Thief looks at one player's word, once per game.
  steal(p, id) {
    const target = this.find(id);
    if (this.s.phase !== 'play' || p.power !== 'thief' || !p.alive || p.stolen || !target?.alive || target === p) return;
    p.stolen = target.id;
  }

  // One fall can cause others, and each may leave something to answer before the game goes on.
  fall(p, why) {
    const s = this.s;
    p.alive = false;
    s.last.falls.push({ id: p.id, why });
    if (p.role === 'blank') s.queue.push({ phase: 'guess', id: p.id });
    if (p.power === 'avenger') s.queue.push({ phase: 'revenge', id: p.id });
    const partner = this.find(p.lover);
    if (partner?.alive) this.fall(partner, 'lover');
  }
  advance() {
    const s = this.s;
    for (let step; (step = s.queue.shift());) {
      if (this.find(step.id).gone || (step.phase === 'revenge' && !this.outsiders)) continue;
      s.phase = step.phase; s.actor = step.id;
      return;
    }
    if (!this.outsiders) this.finish('regulars');
    else if (this.regulars <= 1) this.finish('outsiders');
    else this.newRound();
  }

  guess(p, text) {
    const s = this.s;
    if (s.phase !== 'guess' || s.actor !== p.id) return;
    text = clean(text, 40);
    if (!text) return 'Écrivez d’abord votre réponse.';
    s.last.guesses.push({ id: p.id, text });
    if (sameWord(text, s.pair.regular)) this.finish('blank'); else this.advance();
  }

  finish(winner) {
    const s = this.s;
    s.phase = 'end'; s.winner = winner;
    s.players.forEach(p => {
      const won = winner === 'blank' ? p.id === s.actor : winner === 'regulars' ? p.role === 'regular' : p.role !== 'regular';
      p.gain = !p.role || p.gone ? 0 : (won ? POINTS[p.role] : 0) + (p.id === s.fool ? POINTS.fool : 0);
      p.score += p.gain;
    });
  }

  kick(id) {
    const s = this.s, p = this.find(id);
    if (!p) return;
    if (!this.playing || !p.role) {
      s.players = s.players.filter(q => q !== p);
      this.autoRoles();
      return;
    }
    const wasAlive = p.alive, voting = s.phase === 'play' || s.phase === 'judge';
    p.gone = true; p.alive = false; p.online = false;
    if (!voting && s.actor === id) return this.advance();
    if (!wasAlive) return;
    if (voting && (!this.outsiders || this.regulars <= 1)) return this.advance();
    if (s.phase === 'judge' && s.actor === id) return this.tie();
    s.order = this.noBlankFirst(s.order.filter(i => i !== id));
  }

  // Everything one player may know, and nothing else.
  view(p, isHost) {
    const s = this.s, end = s.phase === 'end', st = s.settings;
    const count = r => s.players.filter(q => q.role === r).length;
    return {
      phase: s.phase, round: s.round, order: s.order, last: s.last, winner: s.winner, actor: s.actor, mime: s.mime,
      extras: EXTRAS.filter(k => st[k]),
      pair: end ? s.pair : null,
      counts: this.playing || end ? { drifter: count('drifter'), blank: count('blank') } : { drifter: st.drifters, blank: st.blanks },
      showRoles: st.showRoles,
      host: isHost ? { settings: st, problem: this.setupProblem() } : null,
      players: s.players.map(q => ({
        id: q.id, name: q.name, face: q.face, online: q.online, score: q.score, alive: q.alive, gone: !!q.gone,
        playing: !!q.role, gain: end ? q.gain || 0 : 0,
        role: q.role && (end || !q.alive) ? q.role : null,
        power: q.role && (end || !q.alive || q.shown) ? q.power : null,
      })),
      me: {
        id: p.id, name: p.name, isHost, word: p.word, alive: p.alive, playing: !!p.role,
        power: p.power || null, lover: p.lover || null,
        stolen: p.stolen ? { id: p.stolen, word: this.find(p.stolen).word } : null,
        role: st.showRoles || p.role === 'blank' || !p.alive || end ? p.role : null,
      },
    };
  }
}
