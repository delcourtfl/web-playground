const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plural = (n, w) => `${n} ${w}${n < 2 ? '' : 's'}`;
// French spacing: no line break before ? ! : ; or inside « ».
const french = h => h.replace(/ ([?!:;»])(?=[\s<.,]|$)/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/Sans-mot/g, 'Sans\u2011mot');
const ROLES = {
  regular: { name: 'Civil', group: 'un Civil', tip: 'La plupart des joueurs ont le même mot. Montrez que vous le connaissez, sans le dévoiler.' },
  drifter: { name: 'Intrus', group: 'un Intrus', tip: 'Votre mot est un peu différent de celui des autres. Fondez-vous dans la masse.' },
  blank: { name: 'Sans-mot', group: 'un Sans-mot', tip: 'Vous n’avez pas de mot. Écoutez, bluffez et devinez celui des autres.' },
};
const POWERS = {
  judge: { name: 'Juge', tip: 'En cas d’égalité, c’est vous qui tranchez.' },
  avenger: { name: 'Vengeur', tip: 'Si vous tombez, vous emportez quelqu’un avec vous.' },
  fool: { name: 'Bouffon', tip: `Soyez la première personne éliminée par un vote : ${plural(POINTS.fool, 'point')} de bonus.` },
  thief: { name: 'Voleur', tip: 'Une fois par partie, regardez en secret le mot de quelqu’un.' },
  lover: { name: 'Amoureux', tip: 'Si l’un de vous tombe, l’autre tombe aussi.' },
};
// How the extras are offered in the lobby and explained in the rules.
const EXTRA_INFO = {
  judge: ['Juge', 'tranche en cas d’égalité'],
  avenger: ['Vengeur', 'emporte quelqu’un dans sa chute'],
  fool: ['Bouffon', `gagne ${plural(POINTS.fool, 'point')} si le premier vote l’élimine`],
  thief: ['Voleur', 'regarde une fois le mot de quelqu’un, en secret'],
  lovers: ['Amoureux', `deux joueurs liés : si l’un tombe, l’autre aussi (dès ${MIN_LOVERS} joueurs)`],
  mime: ['Mime', 'à chaque tour, une personne mime son indice'],
};
const extrasLine = () => view.extras.length ? `<p>Rôles bonus : ${view.extras.map(k => EXTRA_INFO[k][0]).join(', ')}.</p>` : '';
const roleOf = p => ROLES[p.role].name + (p.power ? `, ${POWERS[p.power].name}` : '');

/* ---------- characters ---------- */
const SKIN = ['#f7c7a3', '#8d5434', '#e2a070', '#5f3826', '#fbd9c0', '#b97748'];
const SHIRT = ['#2f6bff', '#ffd23f', '#0f9d8a', '#c2337a', '#7a3ff2', '#ffffff', '#13315c'];
const HAIR = ['#2b1033', '#7a3b1d', '#d9572b', '#f3c14b', '#4a2a6b'];
const TOPS = [
  // party hat with a pompom
  h => `<path d="M27 42c0-22 46-22 46 0-14-8-32-8-46 0z" fill="${h}"/><path d="M34 31L52 3l14 28q-16-6-32 0z" fill="#f6c453"/><path d="M43 17l16 1M38 25l25 0" stroke="#c2337a" stroke-width="4"/><circle cx="52" cy="5" r="5" fill="#fff"/>`,
  h => `<path d="M24 58c-6-40 58-40 52 0l-6 4c0-18-8-24-20-24s-20 6-20 24z" fill="${h}"/>`,
  h => `<path d="M26 40c0-32 48-32 48 0z" fill="${h}"/><rect x="23" y="35" width="54" height="10" rx="5" fill="#fff"/><circle cx="50" cy="13" r="6" fill="#fff"/>`,
  // top hat
  h => `<path d="M27 42c0-20 46-20 46 0-14-8-32-8-46 0z" fill="${h}"/><path d="M35 5h30l-2 25H37z" fill="#3b3580"/><path d="M36 21h28l-1 7H37z" fill="#f6c453"/><rect x="24" y="28" width="52" height="6" rx="3" fill="#3b3580"/>`,
  h => `<g fill="${h}"><circle cx="30" cy="36" r="11"/><circle cx="40" cy="25" r="12"/><circle cx="55" cy="23" r="13"/><circle cx="69" cy="34" r="11"/></g>`,
  h => `<path d="M27 42C24 10 58 2 78 16c-6 2-4 14-5 26-12-10-32-12-46 0z" fill="${h}"/>`,
  h => `<ellipse cx="46" cy="28" rx="31" ry="12" transform="rotate(-12 46 28)" fill="${h}"/><path d="M50 18l3-9" stroke="${h}" stroke-width="4" stroke-linecap="round"/>`,
  h => `<circle cx="50" cy="13" r="10" fill="${h}"/><path d="M27 44c0-32 46-32 46 0-14-12-32-12-46 0z" fill="${h}"/>`,
  h => `<path d="M27 40c2-30 44-30 46 0z" fill="${h}"/><path d="M60 36h28c3 0 3 6 0 6H60z" fill="${h}"/>`,
];
function face(i, out) {
  const shirt = SHIRT[i % 7], skin = SKIN[(i * 5 + 1) % 6], hair = HAIR[(i * 2) % 5], ink = '#2b1033';
  const eyes = out ? `<path d="M37 48l7 7m0-7l-7 7M56 48l7 7m0-7l-7 7" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
    : `<circle cx="41" cy="51" r="3.2" fill="${ink}"/><circle cx="60" cy="51" r="3.2" fill="${ink}"/>`;
  const specs = i % 4 === 2 && !out ? `<g fill="none" stroke="${ink}" stroke-width="2.5"><circle cx="41" cy="51" r="8"/><circle cx="60" cy="51" r="8"/><path d="M49 51h3"/></g>` : '';
  const mouth = ['M44 64q6 6 12 0', 'M45 65h11', 'M44 66q8-6 13-1'][i % 3];
  return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><path d="M12 100c0-22 16-28 38-28s38 6 38 28z" fill="${shirt}"/><path d="M58 73c18 2 30 9 30 27H70c2-12-3-20-12-27z" fill="${ink}" opacity=".16"/><rect x="42" y="64" width="16" height="16" rx="7" fill="${skin}"/><ellipse cx="50" cy="50" rx="23" ry="25" fill="${skin}"/>${TOPS[i % TOPS.length](hair)}${eyes}${specs}<path d="${mouth}" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/></svg>`;
}

/* ---------- state ---------- */
let net = null, view = null, status = '', homeError = '', busy = false, peek = false, rules = false;
const fromLink = () => location.hash.slice(1).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
const player = id => view.players.find(p => p.id === id);
const nameOf = id => esc(player(id)?.name || 'Quelqu’un');

function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $('#toast').classList.remove('on'), 3500);
}
const handlers = {
  onView(v) {
    if (view && (view.phase !== v.phase || view.round !== v.round)) { peek = false; if (view.phase !== v.phase) scrollTo(0, 0); }
    view = v; busy = false; render(); keepAwake();
  },
  onStatus(s) { status = s; render(); },
  onError(e) { toast(e); },
  onEnd(message) { goHome(message); },
};
function goHome(message = '') { net = null; view = null; status = ''; busy = false; homeError = message; render(); }
function host(name, saved) { net = new Host({ name, saved, ...handlers }); }
function local(name, saved) { net = new Local({ name, saved, ...handlers }); }
function joinGame(code, name, token) { busy = true; homeError = ''; status = ''; net = new Guest({ code, name, token, ...handlers }); render(); }

let lock = null;
async function keepAwake() {
  if (lock || document.hidden || !navigator.wakeLock) return;
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}

/* ---------- screens ---------- */
const btn = (act, label, cls = '', v = '') => `<button type="button" class="${cls}" data-act="${act}"${v !== '' ? ` data-v="${v}"` : ''}>${label}</button>`;

function home() {
  const code = fromLink();
  const seats = [['Lac', 0], ['Lac', 3], ['Piscine', 2], ['Lac', 5], ['', 4]];
  return `<div class="home">
    <header class="poster">
      <h1>SecretWord</h1>
      <p class="lead">Chacun reçoit un mot secret. L’un est un peu différent. Un autre manque.</p>
      <div class="table" role="img" aria-label="Cinq joueurs tiennent un papier. Trois disent Lac, un dit Piscine, un est vide.">
        ${seats.map(([w, f], i) => `<div class="seat">${face(f)}<span class="slip s${i}">${w || '&nbsp;'}</span></div>`).join('')}
      </div>
    </header>
    <section class="panel entry">
      ${homeError ? `<p class="error" role="alert">${esc(homeError)}</p>` : ''}
      <form data-form="${code ? 'join' : 'host'}">
        <label for="name">Votre prénom</label>
        <input id="name" maxlength="16" autocomplete="nickname" value="${esc(savedName())}" required>
        ${code ? '' : `<button class="main" ${busy ? 'disabled' : ''}>Créer une partie</button>${btn('local', 'Jouer sur un seul téléphone', 'alone')}<p class="or">ou rejoindre celle d’un ami</p>`}
        <label for="code">Code de la partie</label>
        <div class="row"><input id="code" class="code" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(code)}">
        <button ${code ? 'class="main"' : 'type="button" data-act="join"'} ${busy ? 'disabled' : ''}>${busy ? 'Connexion…' : 'Rejoindre'}</button></div>
        ${code ? btn('nolink', 'Créer plutôt ma partie', 'text') : ''}
      </form>
      ${status ? `<p class="note">${esc(status)}</p>` : ''}
      ${btn('rules', 'Comment jouer', 'text')}
    </section></div>`;
}
function savedName() { try { return localStorage.getItem('slipword-name') || ''; } catch { return ''; } }

const rulesBox = () => `<div class="overlay" data-act="rules"><section class="panel sheet" role="dialog" aria-modal="true" aria-labelledby="rt">
  <h2 id="rt">Comment jouer</h2>
  <ol>
    <li><b>Regardez votre papier.</b> La plupart des joueurs sont des Civils et ont le même mot. Les Intrus ont un mot proche. Un Sans-mot n’a rien.</li>
    <li><b>Donnez un indice à voix haute,</b> chacun son tour, dans l’ordre affiché : un mot ou une courte expression.</li>
    <li><b>Votez autour de la table.</b> L’hôte touche le nom de la personne éliminée, et son rôle s’affiche.</li>
    <li><b>Recommencez</b> jusqu’à la victoire d’un camp.</li>
  </ol>
  <p><b>Les Civils</b> gagnent quand tous les Intrus et Sans-mot sont éliminés : ${plural(POINTS.regular, 'point')} chacun.</p>
  <p><b>Les Intrus et les Sans-mot</b> gagnent ensemble quand il ne reste qu’un Civil : ${plural(POINTS.drifter, 'point')} par Intrus, ${POINTS.blank} par Sans-mot.</p>
  <p><b>Un Sans-mot éliminé</b> a une seule chance de deviner le mot des Civils. S’il trouve, il gagne seul.</p>
  <p><b>Les rôles bonus</b> s’ajoutent au camp de chacun, si l’hôte les active :</p>
  <ul>${EXTRAS.map(k => `<li><b>${EXTRA_INFO[k][0]} :</b> ${EXTRA_INFO[k][1]}.</li>`).join('')}</ul>
  ${btn('rules', 'Compris', 'main')}
</section></div>`;

const roleSummary = c => [c.drifter && `${c.drifter} Intrus`, c.blank && `${c.blank} Sans-mot`].filter(Boolean).join(' et ') || 'aucun rôle spécial';
const presence = p => p.gone ? 'A quitté la partie' : p.online ? '' : 'Hors ligne';
const you = p => p.id === view.me.id ? ' (vous)' : '';

function people(list, tag, kick) {
  return `<ul class="people">${list.map(p => {
    const out = p.playing && !p.alive;
    return `<li class="${out ? 'out' : ''} ${!p.online ? 'away' : ''}">${face(p.face, out)}<span class="who"><b>${esc(p.name)}${you(p)}</b><small>${tag(p)}</small></span>${kick && view.me.isHost && p.id !== view.me.id && !p.gone ? `<button type="button" class="x" data-act="kick" data-v="${p.id}" aria-label="Retirer ${esc(p.name)}">Retirer</button>` : ''}</li>`;
  }).join('')}</ul>`;
}

function lobby() {
  const h = view.host, scored = view.players.some(p => p.score);
  const step = (k, label) => `<div class="step"><span>${label}</span><button type="button" data-act="step" data-v="${k}:-1" aria-label="Moins de ${label}">−</button><output>${h.settings[k]}</output><button type="button" data-act="step" data-v="${k}:1" aria-label="Plus de ${label}">+</button></div>`;
  const check = (k, label) => `<label class="check"><input type="checkbox" id="${k}" data-set="${k}" ${h.settings[k] ? 'checked' : ''}> ${label}</label>`;
  return `<div class="cols">
    ${view.local ? `<section class="panel"><h2>Qui joue ?</h2>
      <p>Un seul téléphone suffit : il passe de main en main, et chacun regarde son papier en secret.</p>
      <form data-form="add"><label for="add">Prénom</label><div class="row"><input id="add" maxlength="16" autocomplete="off"><button>Ajouter</button></div></form>
      <h2 class="gap">${plural(view.players.length, 'joueur')}</h2>
      ${people(view.players, p => scored ? plural(p.score, 'point') : 'À table', true)}</section>`
    : `<section class="panel invite"><h2>Invitez vos amis</h2><p class="bigcode" aria-label="Code de la partie">${esc(net.code)}</p>
      <p>Ils ouvrent le lien, ou saisissent ce code sur la page d’accueil.</p>${btn('share', 'Partager le lien')}
      <h2 class="gap">${plural(view.players.length, 'joueur')}</h2>
      ${people(view.players, p => presence(p) || (scored ? plural(p.score, 'point') : 'À table'), true)}</section>`}
    <section class="panel"><h2>Cette partie</h2>
      ${h ? `${step('drifters', 'Intrus')}${step('blanks', 'Sans-mot')}
        ${check('auto', 'Équilibrer automatiquement')}
        ${check('showRoles', 'Afficher les rôles sur les papiers')}
        <p class="hint">${h.settings.showRoles ? 'Les Intrus savent que leur mot est différent.' : 'Les Intrus ne savent pas que leur mot est différent. Les Sans-mot le devinent forcément.'}</p>
        <h3>Rôles bonus</h3>
        ${EXTRAS.map(k => check(k, `<span><b>${EXTRA_INFO[k][0]}</b> <small>${EXTRA_INFO[k][1]}</small></span>`)).join('')}
        <details id="pairs"><summary>Ajouter vos propres mots</summary>
          <label for="custom">Une paire par ligne, séparée par une barre oblique</label>
          <textarea id="custom" data-set="custom" rows="4" placeholder="Canapé / Fauteuil">${esc(h.settings.custom)}</textarea>
          ${check('onlyCustom', 'Utiliser seulement mes mots')}</details>
        ${btn('start', 'Distribuer les papiers', 'main')}
        ${h.problem ? `<p class="hint">${esc(h.problem)}</p>` : ''}`
      : `<p>Au programme : ${roleSummary(view.counts)}.</p>${extrasLine()}<p>${view.showRoles ? 'Votre papier indiquera votre rôle.' : 'Les rôles sont cachés. Votre mot est peut-être l’intrus.'}</p><p class="wait">L’hôte va distribuer les papiers</p>`}
    </section></div>`;
}

function slip() {
  const m = view.me;
  if (!m.playing) return `<p class="panel">La partie a déjà commencé : vous regardez celle-ci et jouerez la prochaine.</p>`;
  const r = ROLES[m.role], pw = POWERS[m.power];
  return `<button type="button" class="card ${peek ? 'open' : ''}" data-act="peek" aria-expanded="${peek}">
    ${peek ? `<small>${r ? r.name : 'Votre mot'}</small><strong>${m.word ? esc(m.word) : 'Aucun mot'}</strong><span>${r ? r.tip : 'C’est peut-être lui, l’intrus. Écoutez bien.'}</span>${pw ? `<small>${pw.name}</small><span>${m.lover ? `Votre moitié : ${nameOf(m.lover)}. ` : ''}${pw.tip}</span>` : ''}<em>Touchez pour cacher</em>`
      : `<strong>Votre papier</strong><em>Touchez pour regarder, à l’abri des regards.</em>`}</button>`;
}

// The Thief's choice, then what they saw. Only while their own paper is open.
function theft() {
  const m = view.me;
  if (!peek || m.power !== 'thief') return '';
  if (m.stolen) return `<p class="panel">Le papier de ${nameOf(m.stolen.id)} : <b>${m.stolen.word ? esc(m.stolen.word) : 'aucun mot'}</b></p>`;
  return m.alive ? `<section class="panel"><h2>Quel mot voler ?</h2><p>Une seule fois par partie. Vous pouvez aussi attendre.</p>${ballot(view.players.filter(p => p.alive && p.id !== m.id), 'steal')}</section>` : '';
}

// One-phone mode: hand the phone over, look, hide, next.
function pass() {
  const id = view.deal[0], next = view.deal[1];
  return `<div class="solo"><div class="turn">${face(player(id).face)}<div><h2>${peek ? `${nameOf(id)}, retenez bien` : `Passez le téléphone à ${nameOf(id)}`}</h2><p>${peek ? 'Personne d’autre ne doit voir cet écran.' : `Seul ${nameOf(id)} doit toucher le papier.`}</p></div></div>
    ${slip()}${theft()}
    ${peek ? btn('seen', next ? `C’est vu, passer à ${nameOf(next)}` : view.again ? 'C’est vu' : 'C’est vu, on commence', 'main') : ''}
    ${view.again && !peek ? `<p class="skip">${btn('seen', 'Retour à la partie', 'text')}</p>` : ''}</div>`;
}

// Who fell since the last vote, and why. A Blank about to guess is announced separately.
const WHY = { vote: 'était', revenge: 'tombe par vengeance :', lover: 'tombe par amour :' };
const falls = skip => view.last.falls.filter(f => f.id !== skip).map(f => {
  const p = player(f.id), g = view.last.guesses.find(x => x.id === f.id);
  return `<div class="panel turn">${face(p.face, true)}<div><h2>${nameOf(p.id)} ${WHY[f.why]} ${ROLES[p.role].group}</h2><p>${p.power ? `Rôle bonus : ${POWERS[p.power].name}. ` : ''}${g ? `Sa réponse, « ${esc(g.text)} », est fausse.` : ''}</p></div></div>`;
}).join('');
function outcome() {
  if (!view.last) return '';
  return view.last.falls.length ? `${falls()}<p class="status">La partie continue.</p>` : `<p class="status">Égalité : personne n’est éliminé. Nouveau tour d’indices.</p>`;
}
const mimeLine = () => player(view.mime)?.alive ? `<p class="status">${view.mime === view.me.id ? 'Ce tour-ci, mimez votre indice, sans parler.' : `Ce tour-ci, ${nameOf(view.mime)} mime son indice.`}</p>` : '';
const ballot = (list, act) => `<div class="ballot">${list.map(p => `<button type="button" data-act="${act}" data-v="${p.id}">${face(p.face)}<b>${esc(p.name)}</b></button>`).join('')}</div>`;

function play() {
  const speaking = view.order.map(player).filter(Boolean), rest = view.players.filter(p => !p.alive && (p.playing || !p.gone));
  return `<div class="cols"><div>${outcome()}${mimeLine()}${view.local ? '' : slip() + theft()}
    ${view.me.isHost ? `<section class="panel"><h2>Qui est éliminé ?</h2><p>Après les indices et le vote, touchez la personne désignée par la table.</p>
      ${ballot(speaking, 'out')}
      ${btn('next', 'Égalité, on refait un tour')}</section>${view.local ? `<details class="panel" id="again"><summary>Revoir son papier</summary><p>Pour un mot oublié, ou pour le Voleur.</p>${ballot(speaking, 'again')}</details>` : ''}`
    : `<p class="panel">${view.me.alive || !view.me.playing ? 'Donnez vos indices à voix haute, puis votez ensemble. L’hôte indique qui est éliminé.' : 'Vous êtes hors jeu. Gardez le secret !'}</p>`}</div>
    <section class="panel"><h2>Ordre de parole</h2><p>Parmi vous au départ : ${roleSummary(view.counts)}.</p>${extrasLine()}
      ${people(speaking, p => presence(p) || (p.id === view.order[0] ? 'Commence' : `Parle en position ${view.order.indexOf(p.id) + 1}`) + (p.id === view.mime ? ', en mimant' : '') + (p.power ? `. ${POWERS[p.power].name}` : ''), true)}
      ${rest.length ? `<h2 class="gap">Hors jeu</h2>${people(rest, p => p.role ? roleOf(p) : presence(p) || 'Regarde', true)}` : ''}</section></div>`;
}

function guess() {
  const id = view.actor, mine = id === view.me.id;
  return `<div class="solo">${falls(id)}<div class="turn">${face(player(id)?.face || 0)}<div><h2>${view.local ? `${nameOf(id)}, une dernière chance` : mine ? 'Démasqué ! Une dernière chance.' : `${nameOf(id)} était un Sans-mot`}</h2><p>${mine ? 'Trouvez le mot des Civils et vous gagnez la partie.' : 'Une seule réponse possible pour deviner le mot des Civils.'}</p></div></div>
    ${mine ? `<form data-form="guess" class="panel"><label for="guess">Le mot des Civils est</label><div class="row"><input id="guess" maxlength="40" autocomplete="off"><button class="main">Valider</button></div></form>` : '<p class="wait">En attente de sa réponse</p>'}
    ${view.me.isHost ? `<p class="skip">${btn('next', 'Passer, sans réponse', 'text')}</p>` : ''}</div>`;
}

// The Judge or the Avenger chooses on their own phone; everyone else waits.
function choose() {
  const id = view.actor, mine = id === view.me.id, judge = view.phase === 'judge';
  const title = judge ? (mine ? 'Égalité : à vous de trancher' : `Égalité : ${nameOf(id)} est Juge`) : mine ? 'Vous êtes Vengeur : qui tombe avec vous ?' : `${nameOf(id)} se venge`;
  const heading = !view.local ? title : judge ? `Égalité : ${nameOf(id)} est Juge et tranche` : `${nameOf(id)} se venge : qui tombe aussi ?`;
  const text = judge ? (mine ? 'Choisissez entre les personnes à égalité.' : 'Sa décision départage les personnes à égalité.') : mine ? 'Touchez la personne que vous emportez.' : 'Quelqu’un va tomber aussi.';
  return `<div class="solo">${judge ? '' : falls()}<div class="turn">${face(player(id)?.face || 0)}<div><h2>${heading}</h2><p>${text}</p></div></div>
    ${mine ? `<div class="panel">${ballot(view.players.filter(p => p.alive && p.id !== id), 'pick')}</div>` : '<p class="wait">En attente de son choix</p>'}
    ${view.me.isHost ? `<p class="skip">${btn('next', judge ? 'Passer, personne n’est éliminé' : 'Passer, sans vengeance', 'text')}</p>` : ''}</div>`;
}

function end() {
  const w = view.winner, l = view.last, c = view.counts;
  const title = w === 'blank' ? `${nameOf(view.actor)} rafle la victoire` : w === 'regulars' ? 'Les Civils gagnent' : c.blank && c.drifter ? 'Les Intrus et Sans-mot gagnent' : c.blank ? (c.blank > 1 ? 'Les Sans-mot gagnent' : 'Le Sans-mot gagne') : c.drifter > 1 ? 'Les Intrus gagnent' : 'L’Intrus gagne';
  const line = w === 'blank' ? `Sa réponse, « ${esc(l.guesses.at(-1).text)} », est la bonne.` : l?.guesses.length ? l.guesses.map(g => `${nameOf(g.id)} a répondu « ${esc(g.text)} ». C’est faux.`).join(' ') : w === 'regulars' ? 'Tous les faux papiers sont démasqués.' : 'Il ne reste plus assez de Civils.';
  const rows = view.players.filter(p => !p.gone).sort((a, b) => b.score - a.score);
  return `<div class="finale"><h2>${title}</h2><p>${line}</p>
    <div class="words"><div class="slip big"><small>Civils</small>${esc(view.pair.regular)}</div><div class="slip big alt"><small>${c.drifter ? 'Intrus' : 'Le mot voisin'}</small>${esc(view.pair.drifter)}</div></div>
    ${view.me.isHost ? `<div class="row mid">${btn('start', 'Rejouer', 'main')}${btn('lobby', 'Changer les réglages')}</div>` : '<p class="wait">L’hôte va relancer une partie</p>'}</div>
    <section class="panel solo"><h2>Scores</h2><ul class="people">${rows.map(p => `<li>${face(p.face)}<span class="who"><b>${esc(p.name)}${you(p)}</b><small>${p.role ? roleOf(p) : 'Regardait'}${p.gain ? `, +${p.gain}` : ''}</small></span><strong class="score">${p.score}</strong></li>`).join('')}</ul></section>`;
}

function render() {
  const keep = [...app.querySelectorAll('input[id],textarea[id]')].filter(e => e.type !== 'checkbox').map(e => [e.id, e.value]);
  const f = document.activeElement, fid = f?.id, sel = [f?.selectionStart, f?.selectionEnd];
  const fkey = f?.dataset?.act && [f.dataset.act, f.dataset.v || ''];
  const open = $('#pairs')?.open;
  const screens = { lobby, play, guess, judge: choose, revenge: choose, end };
  document.body.dataset.phase = view?.phase || 'home';
  app.innerHTML = french((!view ? home() : `<div class="game"><header class="bar"><h1>SecretWord</h1><span>${view.phase === 'lobby' || view.phase === 'end' ? (view.local ? 'Un téléphone' : `Code ${esc(net.code)}`) : `Tour ${view.round}`}</span>${btn('rules', 'Règles', 'text')}${btn('leave', 'Quitter', 'text')}</header>
    ${status ? `<p class="status" role="status">${esc(status)}</p>` : ''}
    ${(view.deal?.length ? pass : screens[view.phase])()}</div>`) + (rules ? rulesBox() : ''));
  if ($('#pairs')) $('#pairs').open = !!open;
  for (const [id, v] of keep) { const e = document.getElementById(id); if (e) e.value = v; }
  const again = fid ? document.getElementById(fid) : fkey && [...app.querySelectorAll('[data-act]')].find(e => e.dataset.act === fkey[0] && (e.dataset.v || '') === fkey[1]);
  if (again) { again.focus({ preventScroll: true }); if (sel[0] != null && again.type !== 'checkbox') try { again.setSelectionRange(...sel); } catch {} }
}

/* ---------- input ---------- */
function readName() {
  const name = clean($('#name').value, 16);
  if (!name) { $('#name').focus(); toast('Entrez d’abord votre prénom.'); return ''; }
  try { localStorage.setItem('slipword-name', name); } catch {}
  return name;
}
function tryJoin() {
  const name = readName(), code = $('#code').value.toUpperCase().replace(/[^A-Z]/g, '');
  if (!name) return;
  if (code.length !== 5) { $('#code').focus(); return toast('Le code de la partie a 5 lettres.'); }
  joinGame(code, name);
}
const ACTIONS = {
  join: tryJoin,
  local() { homeError = ''; const name = clean($('#name').value, 16); if (name) try { localStorage.setItem('slipword-name', name); } catch {} local(name); $('#add').focus(); },
  seen() { peek = false; net.seen(); scrollTo(0, 0); },
  again(v) { peek = false; net.show(+v); scrollTo(0, 0); },
  nolink() { history.replaceState(null, '', location.pathname + location.search); homeError = ''; $('#code').value = ''; render(); },
  rules() { rules = !rules; render(); if (rules) $('.sheet button').focus({ preventScroll: true }); },
  peek() { peek = !peek; render(); },
  out(v) { if (confirm(`Éliminer ${player(+v).name} ? Son rôle sera révélé à tous.`)) net.act('out', +v); },
  pick(v) { if (confirm(`Choisir ${player(+v).name} ?`)) net.act('pick', +v); },
  steal(v) { if (confirm(`Regarder le mot de ${player(+v).name} ? C’est possible une seule fois.`)) net.act('steal', +v); },
  step(v) { const [k, d] = v.split(':'); net.act('settings', { [k]: view.host.settings[k] + +d }); },
  kick(v) { if (confirm(`Retirer ${player(+v).name} de la partie ?`)) net.act('kick', +v); },
  leave() {
    if (!confirm(view.me.isHost ? 'Quitter et fermer la partie pour tout le monde ?' : 'Quitter cette partie ?')) return;
    net.leave();
    history.replaceState(null, '', location.pathname + location.search);
    goHome();
  },
  async share() {
    const url = `${location.href.split('#')[0]}#${net.code}`;
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'SecretWord', text: `Rejoins ma partie de SecretWord : ${net.code}`, url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); toast('Lien d’invitation copié.'); } catch { prompt('Copiez ce lien d’invitation :', url); }
  },
};
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || (b.classList.contains('overlay') && e.target !== b)) return;
  const { act, v } = b.dataset;
  if (ACTIONS[act]) ACTIONS[act](v); else net.act(act);
});
app.addEventListener('submit', e => {
  e.preventDefault();
  const kind = e.target.dataset.form;
  if (kind === 'join') return tryJoin();
  if (kind === 'host') { const name = readName(); if (name && !net) { busy = true; status = 'Ouverture de la partie…'; host(name); render(); } return; }
  const input = $('#' + kind), text = input.value.trim();
  if (!text) { input.focus(); return toast(kind === 'add' ? 'Entrez d’abord un prénom.' : 'Écrivez d’abord votre réponse.'); }
  if (view.local) input.value = ''; // the next person must not find it filled in
  if (kind === 'add') { if (!net.add(text)) input.value = text; $('#add').focus(); return; }
  net.act(kind, text);
});
app.addEventListener('change', e => {
  const k = e.target.dataset.set;
  if (k) net.act('settings', { [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
});
addEventListener('keydown', e => { if (e.key === 'Escape' && rules) ACTIONS.rules(); });
addEventListener('hashchange', () => { if (!net) { if ($('#code')) $('#code').value = fromLink(); render(); } });
document.addEventListener('visibilitychange', () => { if (net) keepAwake(); });

/* ---------- pick up where a refresh left off ---------- */
{
  const h = store.get('host'), g = store.get('guest'), l = store.get('local'), code = fromLink();
  if (h && (!code || code === h.code)) host('', h);
  else if (g && (!code || code === g.code)) joinGame(g.code, g.name, g.token);
  else if (l && !code) local('', l);
  render();
}
