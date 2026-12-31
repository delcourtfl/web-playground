// Browser-to-browser networking. PeerJS's free public server only introduces the
// devices to each other; after that, players talk directly to the host's browser.
const PEER_PREFIX = 'slipword-v3-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const newCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const store = {
  get(k) { try { return JSON.parse(sessionStorage.getItem('slipword3-' + k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem('slipword3-' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { sessionStorage.removeItem('slipword3-' + k); } catch {} },
};

class Host {
  constructor({ name, saved, onView, onStatus, onError }) {
    Object.assign(this, { onView, onStatus, onError });
    this.code = saved?.code || newCode();
    this.resuming = !!saved;
    this.game = new Game(saved?.state);
    this.token = saved?.token || randomId();
    this.links = new Map(); // player id -> connection
    const r = this.game.join(name, this.token);
    this.id = r.player.id;
    this.game.s.players.forEach(p => { p.online = p.id === this.id; });
    this.open();
    this.timer = setInterval(() => this.sweep(), 5000);
  }
  open() {
    this.peer = new Peer(PEER_PREFIX + this.code);
    this.peer.on('open', () => { this.onStatus(''); this.sync(); });
    this.peer.on('connection', c => this.accept(c));
    this.peer.on('disconnected', () => {
      if (this.closed || this.peer.destroyed) return;
      this.onStatus('Reconnexion en cours. Personne ne peut rejoindre pour l’instant.');
      setTimeout(() => { if (!this.closed && !this.peer.destroyed && this.peer.disconnected) this.peer.reconnect(); }, 3000);
    });
    this.peer.on('error', e => {
      if (this.closed) return;
      if (e.type === 'unavailable-id') { // after a refresh the old id takes a moment to free up
        if (!this.resuming) this.code = newCode();
        this.peer.destroy();
        setTimeout(() => { if (!this.closed) this.open(); }, this.resuming ? 3000 : 100);
        this.onStatus('Réouverture de la partie…');
      } else if (e.type === 'browser-incompatible') this.onError('Ce navigateur ne peut pas héberger de partie. Essayez une version récente de Chrome, Firefox, Safari ou Edge.');
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) this.onStatus('Serveur de connexion injoignable. Vérifiez votre accès à internet.');
    });
  }
  accept(c) {
    c.on('data', m => {
      if (!m || typeof m !== 'object') return;
      c.seen = Date.now();
      if (m.t === 'join') {
        if (typeof m.token !== 'string' || m.token.length < 16) return;
        const r = this.game.join(m.name, m.token);
        if (r.error) return c.send({ t: 'refused', error: r.error });
        const old = this.links.get(r.player.id);
        c.pid = r.player.id;
        this.links.set(c.pid, c);
        if (old && old !== c) old.close();
        return this.sync();
      }
      if (!c.pid || this.links.get(c.pid) !== c) return;
      const p = this.game.find(c.pid);
      if (m.t === 'ping') {
        c.send({ t: 'pong' });
        if (!p.online) { p.online = true; this.sync(); }
      }
      if (m.t === 'act') {
        const error = this.game.act(c.pid, m.a, m.v, false);
        if (error) c.send({ t: 'error', error }); else this.sync();
      }
    });
    c.on('close', () => this.lost(c));
    c.on('error', () => this.lost(c));
  }
  lost(c) {
    if (this.closed || !c.pid || this.links.get(c.pid) !== c) return;
    this.links.delete(c.pid);
    const p = this.game.find(c.pid);
    if (p) p.online = false;
    this.sync();
  }
  sweep() {
    let changed = false;
    for (const [id, c] of this.links) {
      const p = this.game.find(id);
      if (p?.online && Date.now() - c.seen > 20000) { p.online = false; changed = true; }
    }
    if (changed) this.sync();
  }
  act(a, v) {
    if (a === 'kick') {
      if (v === this.id) return;
      const c = this.links.get(v);
      if (c) { this.links.delete(v); c.send({ t: 'kicked' }); setTimeout(() => c.close(), 500); }
    }
    const error = this.game.act(this.id, a, v, true);
    if (error) this.onError(error); else this.sync();
  }
  sync() {
    if (this.closed) return;
    store.set('host', { code: this.code, token: this.token, state: this.game.s });
    for (const [id, c] of this.links) {
      const p = this.game.find(id);
      if (p && c.open) c.send({ t: 'view', view: this.game.view(p, false) });
    }
    this.onView(this.game.view(this.game.find(this.id), true));
  }
  leave() {
    for (const c of this.links.values()) if (c.open) c.send({ t: 'closed' });
    this.closed = true;
    clearInterval(this.timer);
    store.del('host');
    setTimeout(() => this.peer.destroy(), 400);
  }
}

// One phone passed around the table: same rules, no network. Everyone sees the
// screen, so it shows a neutral view, except while someone looks at their paper.
class Local {
  constructor({ name, saved, onView, onError }) {
    Object.assign(this, { onView, onError });
    this.game = new Game(saved?.state);
    this.deal = saved?.deal || []; // ids still to look at their paper
    this.again = !!saved?.again; // someone is checking their paper a second time
    if (name) this.game.join(name, randomId());
    this.sync();
  }
  add(name) {
    const { error } = this.game.join(name, randomId());
    if (error) this.onError(error); else this.sync();
    return !error;
  }
  seen() { this.deal.shift(); this.again = false; this.sync(); }
  show(id) { this.deal = [id]; this.again = true; this.sync(); }
  act(a, v) {
    const g = this.game;
    const error = a === 'steal' ? g.act(this.deal[0], a, v, true) : a === 'guess' || a === 'pick' ? g.act(g.s.actor, a, v, true) : g[a](v);
    if (error) return this.onError(error);
    if (a === 'start') { this.deal = g.s.players.map(p => p.id); this.again = false; }
    this.sync();
  }
  sync() {
    const g = this.game, s = g.s;
    store.set('local', { state: s, deal: this.deal, again: this.again });
    const holder = this.deal[0] || (['guess', 'judge', 'revenge'].includes(s.phase) ? s.actor : 0);
    const view = g.view(g.find(holder) || { id: 0, name: '' }, true);
    this.onView({ ...view, local: true, deal: this.deal, again: this.again });
  }
  leave() { store.del('local'); }
}

class Guest {
  constructor({ code, name, token, onView, onStatus, onError, onEnd }) {
    Object.assign(this, { code, name, onView, onStatus, onError, onEnd });
    this.token = token || randomId();
    this.last = Date.now();
    this.open();
    this.timer = setInterval(() => this.check(), 4000);
    this.wake = () => { if (!document.hidden) this.check(); };
    document.addEventListener('visibilitychange', this.wake);
  }
  open() {
    this.started = Date.now();
    const peer = this.peer = new Peer();
    peer.on('open', () => {
      if (peer !== this.peer || this.closed) return;
      const c = this.conn = peer.connect(PEER_PREFIX + this.code, { reliable: true });
      c.on('open', () => c.send({ t: 'join', name: this.name, token: this.token }));
      c.on('data', m => { if (c === this.conn) this.receive(m); });
      c.on('close', () => { if (c === this.conn) this.retry(); });
    });
    peer.on('error', e => {
      if (peer !== this.peer || this.closed) return;
      if (e.type === 'peer-unavailable' && !this.joined) return this.end('Aucune partie ouverte avec ce code. Vérifiez-le auprès de l’hôte.');
      if (e.type === 'browser-incompatible') return this.end('Ce navigateur ne peut pas se connecter. Essayez une version récente de Chrome, Firefox, Safari ou Edge.');
      this.retry();
    });
  }
  receive(m) {
    this.last = Date.now();
    if (m.t === 'view') {
      this.joined = true;
      store.set('guest', { code: this.code, name: this.name, token: this.token });
      this.onStatus('');
      this.onView(m.view);
    }
    if (m.t === 'error') this.onError(m.error);
    if (m.t === 'refused') this.end(m.error);
    if (m.t === 'kicked') this.end('L’hôte vous a retiré de la partie.');
    if (m.t === 'closed') this.end('L’hôte a fermé la partie.');
  }
  check() {
    if (this.closed || this.waiting) return;
    if (this.conn?.open && Date.now() - this.last < 15000) return this.conn.send({ t: 'ping' });
    if (Date.now() - this.started > 15000) {
      this.tries = (this.tries || 0) + 1;
      if (!this.joined && this.tries > 1) return this.end('Connexion à l’hôte impossible. Certains réseaux bloquent les connexions directes : essayez le même Wi-Fi, ou passez en données mobiles.');
      this.retry();
    }
  }
  retry() {
    if (this.closed || this.waiting) return;
    this.onStatus(this.joined ? 'Connexion perdue. Reconnexion à l’hôte…' : 'Connexion toujours en cours…');
    this.waiting = true;
    const old = this.peer;
    this.peer = this.conn = null;
    old?.destroy();
    setTimeout(() => { this.waiting = false; if (!this.closed) { this.last = Date.now(); this.open(); } }, 2000);
  }
  act(a, v) {
    if (this.conn?.open) this.conn.send({ t: 'act', a, v });
    else this.onError('Pas encore de connexion. Réessayez dans un instant.');
  }
  end(message) { this.leave(); this.onEnd(message); }
  leave() {
    this.closed = true;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.wake);
    store.del('guest');
    this.peer?.destroy();
  }
}
