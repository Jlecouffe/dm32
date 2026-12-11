// SPDX-License-Identifier: GPL-3.0-or-later
// La page : la connexion (Web Serial), la lecture de la radio, l'historique (IndexedDB de ce navigateur), l'affichage.
'use strict';
const $ = i => document.getElementById(i);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const deux = n => (n < 10 ? '0' : '') + n;
const jour = d => d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
const maintenant = () => { const d = new Date(); return jour(d) + ' ' + deux(d.getHours()) + ':' + deux(d.getMinutes()) + ':' + deux(d.getSeconds()); };
function enregistre(blob, nom) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }

// ---- l'historique
let base = null;
function ouvreBase() {
  return new Promise((ok, non) => {
    const r = indexedDB.open('wavex-dm32', 1);
    r.onupgradeneeded = () => {
      const b = r.result;
      b.createObjectStore('pages', { keyPath: 'id', autoIncrement: true });
      b.createObjectStore('stations', { keyPath: 'c' });
      b.createObjectStore('images', { keyPath: 'id', autoIncrement: true });
    };
    r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error);
  });
}
function bd(table, mode, f) {
  return new Promise((ok, non) => {
    if (!base) { ok(null); return; }
    const t = base.transaction(table, mode), r = f(t.objectStore(table));
    t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => non(t.error);
  }).catch(e => { console.warn('historique', e); return null; });
}

// ---- onglets
let onglet = 'radio'; const neufs = { pocsag: 0, aprs: 0, sstv: 0 };
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  onglet = b.dataset.t;
  document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.id === 't-' + onglet));
  vu();
  if (onglet === 'aprs') setTimeout(() => { carte.invalidateSize(); if (!cadre) cadrer(); }, 50);
});
function compte(t, n) {
  neufs[t] = t === onglet && !document.hidden ? 0 : neufs[t] + n;
  const e = $('b-' + t); e.textContent = neufs[t]; e.style.display = neufs[t] && t !== onglet ? 'block' : 'none';
  document.title = (neufs.pocsag ? '(' + neufs.pocsag + ') ' : '') + 'WaveX DM-32';
}
function vu() { if (!document.hidden && onglet in neufs) compte(onglet, 0); }
document.addEventListener('visibilitychange', vu);

// ---- la connexion
let port = null, lecteur = null, ecrivain = null, lien = null, ferme = false, ouvertA = 0, vueA = 0, version = '', baseLue = null;
function etat(cl, t) { $('link').className = 'link ' + cl; $('linkt').textContent = t; }
function aide(html) { $('aide').hidden = !html; if (html && $('aide').innerHTML !== html) $('aide').innerHTML = html; }
async function connecte(p, discret) {   // discret : un essai automatique, sans message si le port est pris
  if (port) return;
  port = p; ferme = false;
  await baseLue;                        // l'historique d'abord : sans lui, d'anciens messages reviendraient en double
  try { await p.open({ baudRate: 115200, bufferSize: 16384 }); }
  catch (e) {
    port = null; if (discret) { etat('att', T('connexion…')); return; }
    etat('', T('port occupé'));
    aide(T("<b>Le port ne s'ouvre pas.</b> Un autre programme l'utilise sans doute : ferme le pont Python (wavex_net.py), le logiciel de flash ou un autre onglet, puis reconnecte."));
    return;
  }
  try { await p.setSignals({ dataTerminalReady: true, requestToSend: true }); } catch (e) { /* câble sans ces lignes */ }
  ouvertA = Date.now(); version = ''; aide('');
  ecrivain = p.writable.getWriter();
  const ecrire = u => { if (ecrivain) ecrivain.write(u).catch(() => {}); };
  const l = lien = new WavexLink(ecrire, { etat: up => { if (up) { vueA = Date.now(); zonesALire = true; aide(''); } }, udp: recoitUdp, log: t => console.log(t) });
  ecrire(PASSE_EN_RESEAU);
  $('cnx').textContent = T('Déconnecter'); $('cnx').className = 'btn';
  while (p.readable && !ferme) {
    lecteur = p.readable.getReader();
    try { for (;;) { const { value, done } = await lecteur.read(); if (done) break; l.octets(value); } }
    catch (e) { if (!/Break|Framing|Parity|Buffer/.test(e.name)) break; }   // (une erreur de ligne : on continue)
    finally { lecteur.releaseLock(); lecteur = null; }
  }
  lien = null; l.raz(); arreteSon();
  try { ecrivain.releaseLock(); } catch (e) { /* déjà */ }
  ecrivain = null;
  try { await p.close(); } catch (e) { /* débranchée */ }
  port = null;
  $('cnx').textContent = T('Connecter la radio'); $('cnx').className = 'btn blue';
  etat('', T(ferme ? 'radio non connectée' : 'radio débranchée')); aide('');
  if (!ferme) setTimeout(autoConnecte, 1500);
}
// La connexion sans clic : au chargement et quand le câble revient, sur un port déjà autorisé, sauf après « Déconnecter »
let cherche = false;
const pause = ms => new Promise(k => setTimeout(k, ms)), autoVoulu = () => localStorage.getItem('auto') !== '0';
async function autoConnecte() {
  if (cherche || port || !autoVoulu()) return;
  cherche = true;
  try {
    for (let essai = 0; essai < 15 && !port && autoVoulu(); essai++) {
      const tous = await navigator.serial.getPorts(), ch340 = tous.filter(p => p.getInfo && p.getInfo().usbVendorId === 0x1A86);   // le câble de la radio
      const l = ch340.length ? ch340 : tous.length === 1 ? tous : [];
      if (l.length) {
        const p = l[essai % l.length], fini = connecte(p, essai < 14);
        while (port === p && !lien) await pause(100);          // l'ouverture
        if (lien) {
          if (l.length === 1) return;
          for (let k = 0; k < 80 && lien && !lien.ipUp; k++) await pause(100);   // plusieurs câbles : celui qui répond
          if (!lien || lien.ipUp) return;
          await deconnecte(); await fini;
        }
      }
      await pause(1000);                // pris (l'ancienne page le rend à peine), ou pas encore revenu
    }
    if (!port && $('linkt').textContent === T('connexion…')) etat('', T('radio non connectée'));
  } finally { cherche = false; }
}
async function deconnecte() {
  if (lien && audioVoulu) { arreteSon(); await lien.get('/audio?on=0', 1500); }
  ferme = true;
  if (lecteur) try { await lecteur.cancel(); } catch (e) { /* fini */ }
}
$('cnx').onclick = async () => {
  if (port) { localStorage.setItem('auto', '0'); deconnecte(); return; }
  let p; try { p = await navigator.serial.requestPort(); } catch (e) { return; }   // fenêtre fermée sans choisir
  localStorage.setItem('auto', '1'); connecte(p);
};

// ---- la lecture de la radio
let etatR = {}, etatT = 0, tPages = 0, tAprs = 0, tSstv = 0, lecture = false, sstvOccupe = false, derniereT = 0;
const MODES = ['FM', 'DMR', 'P25', 'NXDN', 'NXDN96', 'dPMR', 'YSF', 'M17', 'D-STAR', 'SSB'];
function recoitUdp(d) {
  vueA = Date.now();
  if (d[0] === 65 && d.length > 6) joue(adpcm(d, hp));
  else if (d[0] === 83) recoitLigne(d);
  else if (d[0] === 84 && d.length >= 19) {     // l'état, que la radio envoie seule pendant l'écoute
    derniereT = etatT = Date.now();
    etatR = Object.assign({}, etatR, { hz: be32(d, 1), rx: d[5], tx: d[6], level: d[7], sq: d[8], dbm: be16(d, 9) << 16 >> 16, bat_mv: be16(d, 11), bat: d[13],
      perime: etatR.perime || be32(d, 1) !== etatR.hz || (d[19] & 0x80 && (d[19] >> 2 & 1) !== etatR.side),   // le reste ne vaut plus : à relire
      dual: d[19] & 0x80 ? d[19] & 3 : etatR.dual, mode: d[14] === 255 ? 'AM' : MODES[d[14]] || 'FM', src: be32(d, 15) });
    if (!etatR.src) etatR.call = '';
    dessineEtat();
  }
}
async function lireListe(chemin, stop, pas = 4, max = 64) {   // quatre à la fois ; null si la radio n'a rien répondu
  const l = [];
  for (let i = 0; i < max; i += pas) {
    const r = lien && await lien.json(chemin + (chemin.includes('?') ? '&' : '?') + 'i=' + i);
    if (!r || !Array.isArray(r.p)) return i ? l : null;
    l.push(...r.p);
    if (r.p.length < pas || i + pas >= r.n || (stop && stop(l[l.length - 1]))) break;
  }
  return l;
}
async function scrute() {
  if (lecture || !lien || !lien.ipUp) return;
  lecture = true;
  try {
    const t = Date.now();
    if (audioVoulu && t - audioDemande > 30000) { audioDemande = t; if (await lien.get('/audio?on=1') === null) audioDemande = t - 28000; return; }
    if (audioVoulu && t - derniereT < 3000 && !etatR.perime) return;                // à l'écoute : la radio dit elle-même son état
    // une image arrive : rien n'est demandé (la ligne du câble est celle du PTT, la radio attendrait et perdrait du son)
    if (image && t - image.t < 4000) return;
    if (etatR.perime || t - etatT >= (sstvOccupe ? 3000 : 1500)) {
      const s = await lien.json('/status.json');
      if (s) { etatR = s; etatT = vueA = Date.now(); if (s.ver) version = s.ver; dessineEtat(); }
      else etatR.perime = false;
    }
    if (zonesALire && etatR.side !== undefined) { zonesALire = false; lisLesZones(); }
    if (audioVoulu && t - derniereT < 3000) return;
    if (t - tSstv >= 3000 && lien) {
      tSstv = t; const s = await lien.json('/sstv.json');
      if (s) { sstvOccupe = !!s.busy; if (s.busy) $('sstat').textContent = T('Réception {0} · {1} %', s.mode, s.pct); }
    }
    if (sstvOccupe) return;
    if (t - tPages >= 4000) { tPages = t; const l = await lireListe('/pages.json', p => clesPages.has(clePage(p))); if (l) ajoutePages(l); }
    if (t - tAprs >= 10000) { tAprs = t; const l = await lireListe('/aprs.json'); if (l) ajouteStations(l); }
  } finally { lecture = false; }
}
function battement() {
  const t = Date.now();
  if (lien) {
    lien.tic();
    if (lien.ipUp && t - vueA < 12000) etat('up', T('radio connectée') + (version ? ' · WaveX ' + version : ''));
    else {
      etat('att', T(lien.ipUp ? 'la radio ne répond plus' : 'recherche de la radio…'));
      if (!lien.ipUp && t - Math.max(ouvertA, vueA) > 8000)
        aide(T('<b>Le port est ouvert mais la radio ne répond pas.</b> Vérifie que :<br>• la radio est allumée, et le câble enfoncé à fond ;<br>• c\'est le bon port (débranche et rebranche le câble pour le repérer) ;<br>• sur la radio, <b>Tools &gt; Network &gt; OK</b> (ou Settings &gt; Scan &amp; more &gt; Cable = Network).'));
    }
    scrute();
  }
  if (image && t - image.t > 20000) finImage();     // plus rien depuis 20 s : cette image est finie
}

// ---- l'onglet Radio
for (const [n, k] of [['1', 2], ['2', 3], ['3', 4], ['4', 5], ['5', 6], ['6', 7], ['7', 8], ['8', 9], ['9', 10], ['*', 11], ['0', 1], ['#', 12], ['▲', 15], ['OK', 13], ['▼', 16], ['P1', 17], ['Retour', 14], ['P2', 18]]) {
  const b = document.createElement('button'); b.className = 'k'; b.textContent = T(n);
  b.onclick = () => { if (lien) lien.get('/key?k=' + k).then(() => { etatT = 0; }); };
  $('kp').appendChild(b);
}
for (let i = 0; i < 12; i++) { const e = document.createElement('i'); e.style.height = (30 + i * 6) + '%'; $('bars').appendChild(e); }
async function accorde() {
  const m = $('mh').value.trim().replace(',', '.');
  if (!/^\d{1,4}(\.\d{1,6})?$/.test(m) || !lien) return;
  await lien.get('/tune?mhz=' + m); etatR.perime = true;
}
$('mhok').onclick = accorde; $('mh').onkeydown = e => { if (e.key === 'Enter') accorde(); };
let moi = null;
function dessineEtat() {
  const s = etatR; if (!s.hz) return;
  dessineVfo(); $('md').textContent = s.mode; $('sq').textContent = 'SQ ' + s.sq;
  $('rx').textContent = T(s.tx ? 'Émission' : s.rx ? 'Réception' : 'Repos'); $('rx').style.background = s.tx ? 'var(--red)' : s.rx ? 'var(--green)' : 'var(--sep)';
  [...$('bars').children].forEach((e, i) => { e.className = i < s.level ? 'on' : ''; });
  $('dbm').textContent = s.dbm + ' dBm';
  $('cl').textContent = s.call || (s.src ? 'ID ' + s.src : '-');
  $('rd').textContent = T('Batterie {0} V ({1} %)', (s.bat_mv / 1000).toFixed(2), s.bat) + ' · ' + (s.gps ? 'GPS ' + s.lat.toFixed(5) + ', ' + s.lon.toFixed(5) : T('pas de GPS'));
  moi = s.gps ? [s.lat, s.lon] : null; dessineMoi();
  if (audioVoulu) $('lst').textContent = T(Date.now() - derniereT > 3000 ? 'Demande du son à la radio…' : Date.now() - entendu < 600 ? 'Réception' : 'Squelch fermé, en attente d\'un signal');
}

// ---- les deux VFO, les zones et leurs canaux (firmware build-ci18 ou plus récent : etatR.side)
const mhz = hz => (hz / 1e6).toFixed(5).replace(/0$/, '');
let vfoVu = '';
function dessineVfo() {
  const s = etatR, deux = s.side !== undefined, ici = s.side === 1 ? 'B' : 'A';
  for (const v of ['A', 'B']) {
    const boite = $('v' + v), moiMeme = v === ici, c = moiMeme ? s : s.o;
    boite.hidden = !c; if (!c) continue;
    const emi = moiMeme && s.tx, rec = !emi && s.rx && (moiMeme ? s.dual !== 2 : s.dual === 2);
    boite.className = 'vfo' + (moiMeme ? ' on' : '') + (emi ? ' emi' : rec ? ' rec' : '');
    if (!boite.firstChild) boite.innerHTML = '<div class="row entre"><span><span class="ab">' + v + '</span><span class="nom"></span></span><span class="row"><span class="etq"></span><button class="btn">' + T('Utiliser') + '</button></span></div><div class="freq"></div>';
    const q = x => boite.querySelector(x);
    q('.nom').textContent = c.name || 'VFO'; q('.freq').textContent = c.hz ? mhz(c.hz) : '---';
    q('.etq').textContent = T(emi ? 'émission' : rec ? 'réception' : !deux ? '' : moiMeme ? 'en service' : s.dual ? 'en veille' : '');
    q('.btn').hidden = moiMeme; q('.btn').onclick = () => commande('/side?s=' + (v === 'B' ? 1 : 0));
    q('.btn').title = T('Prendre ce VFO pour émettre');
  }
  $('dualr').hidden = !deux; $('mhA').hidden = $('mhB').hidden = !deux; $('mhok').hidden = deux;
  if (deux) {
    $('dual').className = s.dual ? 'btn blue' : 'btn'; $('dual').textContent = T(s.dual ? 'Dual watch : oui' : 'Dual watch : non');
    $('dualt').textContent = !s.dual ? T('Seul le VFO {0} est écouté.', ici) : s.mode === 'FM' || s.mode === 'AM' ? T('A et B sont écoutés tour à tour. PTT émet sur {0}.', ici) : T('En pause : le VFO {0} est en {1}, l\'autre n\'est pas écouté.', ici, s.mode);
  }
  else if (s.hz && !zones) $('znote').textContent = T('Pour voir les zones et les deux VFO, la radio a besoin du nouveau firmware.');
  const vu = [s.side, s.z, s.i, s.o && s.o.z, s.o && s.o.i].join();
  if (vu !== vfoVu) { vfoVu = vu; marqueCanaux(); }
}
async function commande(chemin) {
  if (!lien || !lien.ipUp) { alert(T('La radio n\'est pas connectée.')); return false; }
  const r = await lien.json(chemin); etatR.perime = true;
  if (r && r.ok) return true;
  alert(T(r && r.why === 'busy' ? 'La radio est occupée : ferme l\'appli ouverte sur la radio (ou attends la fin de l\'émission), puis recommence.' : r ? 'La radio a refusé.' : 'La radio n\'a pas répondu.'));
  return false;
}
$('dual').onclick = () => commande('/dual?on=' + (etatR.dual ? 0 : 1));
for (const v of ['A', 'B']) $('mh' + v).onclick = () => {
  const m = $('mh').value.trim().replace(',', '.');
  if (/^\d{1,4}(\.\d{1,6})?$/.test(m)) commande('/side?s=' + (v === 'B' ? 1 : 0) + '&mhz=' + m);
};

let zones = null, zoneVue = -1, canaux = new Map(), lisZones = false, zonesALire = false;
async function lisLesZones() {
  if (lisZones) return; lisZones = true;
  try {
    const l = await lireListe('/zones.json', null, 16, 256);
    if (!l) { $('znote').textContent = T(etatR.side === undefined && etatR.hz ? 'Pour voir les zones, la radio a besoin du nouveau firmware.' : 'La radio n\'a pas donné ses zones.'); return; }
    zones = l.map(z => ({ t: String(z.t || ''), n: +z.n || 0 })); canaux = new Map();
    const z = zones[zoneVue] ? zoneVue : zones[etatR.z] ? etatR.z : zones.findIndex(x => x.n);
    zoneVue = -1; dessineZones(); if (z >= 0) await ouvreZone(z);
  } finally { lisZones = false; }
}
function dessineZones() {
  $('zl').innerHTML = (zones || []).map((z, k) => '<button data-z="' + k + '" class="' + (k === zoneVue ? 'on' : z.n ? '' : 'vide') + '"><span>' + esc(z.t || T('Zone {0}', k)) + '</span><span class="dim">' + z.n + '</span></button>').join('');
  $('znote').textContent = T(zones ? 'Clic droit sur un canal : le modifier, ou le mettre sur le VFO A ou B.' : 'Connecte la radio pour voir ses zones.');
  dessineCanaux();
}
async function ouvreZone(z) {
  zoneVue = z; $('zq').value = ''; dessineZones();
  if (canaux.has(z) || !zones[z].n) return;
  const l = [], pour = zones;          // les canaux s'affichent à mesure
  for (let i = 0; i < zones[z].n; i += 6) {
    const r = lien && await lien.json('/chans.json?z=' + z + '&i=' + i);
    if (zones !== pour || zoneVue !== z) return;        // une autre zone est demandée
    if (!r || !Array.isArray(r.p)) { $('znote').textContent = T('La lecture de la zone s\'est arrêtée : « Relire ».'); return; }
    r.p.forEach(c => l.push({ t: String(c.t || ''), r: +c.r || 0, x: +c.x || 0, d: +c.d || 0, a: +c.a || 0, c: +c.c || 0, e: +c.e || 0 }));
    dessineCanaux(l); if (r.p.length < 6) break;
  }
  canaux.set(z, l); dessineCanaux();
}
const ton = t => !t ? '' : t & 0x8000 ? 'DCS ' + (t & 0x1FF).toString(8).padStart(3, '0') + (t & 0x4000 ? 'I' : 'N') : (t / 10).toFixed(1) + ' Hz';
const GENRE = ['FM', 'DMR', 'NXDN', 'P25', 'NXDN96', 'dPMR', 'YSF', 'M17', 'D-STAR'];
let montres = [];
function dessineCanaux(l) {
  montres = l || canaux.get(zoneVue) || [];
  const mots = $('zq').value.trim().toLowerCase().replace(',', '.'); let h = '';
  montres.forEach((c, i) => {
    if (mots && !(c.t.toLowerCase() + ' ' + mhz(c.r)).includes(mots)) return;
    const dec = !c.x ? T('RX seul') : c.x !== c.r ? (c.x > c.r ? '+' : '-') + (Math.abs(c.x - c.r) / 1e6).toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + ' MHz' : '';
    h += '<button class="canal" data-i="' + i + '"><b>' + esc(c.t || T('Canal {0}', i + 1)) + '</b><span class="num">' + mhz(c.r) + '</span><small>' +
      esc([c.d ? GENRE[c.d] || T('numérique') : ['FM', 'AM', 'SSB'][c.a] || 'FM', dec, ton(c.e || c.c)].filter(Boolean).join(' · ')) + '</small></button>';
  });
  $('cl2').innerHTML = h || (zoneVue >= 0 ? '<div class="dim">' + T(mots ? 'Aucun canal trouvé.' : zones && zones[zoneVue] && zones[zoneVue].n ? 'Lecture…' : 'Zone vide.') + '</div>' : '');
  marqueCanaux();
}
function marqueCanaux() {              // A et B sur le canal où ils sont
  const s = etatR, ici = s.side === 1 ? 'B' : 'A', la = ici === 'A' ? 'B' : 'A';
  for (const e of $('cl2').querySelectorAll('.canal')) {
    const i = +e.dataset.i, l = [];
    if (s.side !== undefined && s.z === zoneVue && s.i === i) l.push(ici);
    if (s.o && s.o.z === zoneVue && s.o.i === i) l.push(la);
    e.classList.toggle('en', !!l.length); const b = e.querySelector('b');
    b.querySelectorAll('i').forEach(x => x.remove());
    l.sort().reverse().forEach(x => { const m = document.createElement('i'); m.textContent = x; b.prepend(m); });
  }
}
$('zl').onclick = e => { const b = e.target.closest('button'); if (b) ouvreZone(+b.dataset.z); };
$('zq').oninput = () => dessineCanaux(canaux.has(zoneVue) ? undefined : montres);
$('zlire').onclick = () => { canaux = new Map(); lisLesZones(); };
// le menu d'un canal (clic droit, ou simple clic)
function menuCanal(e) {
  const b = e.target.closest('.canal'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const z = zoneVue, i = +b.dataset.i, c = montres[i], m = $('menu'); if (!c) return;
  m.innerHTML = '<div>' + esc(c.t) + ' · ' + mhz(c.r) + '</div><button data-m="1">' + T('Modifier…') + '</button>' + ['A', 'B'].map((v, k) => '<button data-s="' + k + '">' + T('Mettre sur le VFO {0}', v) + '</button>').join('');
  m.querySelectorAll('button').forEach(x => { x.onclick = () => { fermeMenu(); if (x.dataset.m) { edite(z, i); return; } commande('/side?s=' + x.dataset.s + '&z=' + z + '&i=' + i); }; });
  m.hidden = false;
  const r = b.getBoundingClientRect(), x = e.clientX || r.left + 10, y = e.clientY || r.top + 10;
  m.style.left = Math.max(4, Math.min(x, innerWidth - m.offsetWidth - 4)) + 'px'; m.style.top = Math.max(4, Math.min(y, innerHeight - m.offsetHeight - 4)) + 'px';
  m.querySelector('button').focus({ preventScroll: true });
}
function fermeMenu() { $('menu').hidden = true; }
$('cl2').addEventListener('contextmenu', menuCanal); $('cl2').addEventListener('click', menuCanal);
document.addEventListener('pointerdown', e => { if (!e.target.closest('#menu')) fermeMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') fermeMenu(); });
document.addEventListener('scroll', fermeMenu, true); addEventListener('resize', fermeMenu);

// ---- l'éditeur d'un canal (clic droit > Modifier ; firmware build-ci20 ou plus récent : /chan.json et /chset)
const CTCSS = [670, 693, 719, 744, 770, 797, 825, 854, 885, 915, 948, 974, 1000, 1035, 1072, 1109, 1148, 1188, 1230, 1273, 1318, 1365, 1413, 1462, 1500, 1567, 1598,
  1622, 1655, 1679, 1713, 1738, 1773, 1799, 1835, 1862, 1899, 1928, 1966, 1995, 2035, 2065, 2107, 2181, 2257, 2291, 2336, 2418, 2503, 2541];
const DCS = ('023 025 026 031 032 036 043 047 051 053 054 065 071 072 073 074 114 115 116 122 125 131 132 134 143 145 152 155 156 162 165 172 174 205 212 ' +
  '223 225 226 243 244 245 246 251 252 255 261 263 265 266 271 274 306 311 315 325 331 332 343 346 351 356 364 365 371 411 412 413 423 431 432 445 446 452 ' +
  '454 455 462 464 465 466 503 506 516 523 526 532 546 565 606 612 624 627 631 632 654 662 664 703 712 723 731 732 734 743 754').split(' ').map(x => parseInt(x, 8));
const ZMEM = 1, ZMIENNES = 3;
let edC = null, edZ = -1, edI = -1, edOccupe = false, edRx = '';      // le canal ouvert, sa place (-1 : la radio ne peut pas le changer sur place)
const option = (v, t) => '<option value="' + v + '">' + esc(t) + '</option>';
function listeTons(id, v) {
  const groupe = (nom, l) => '<optgroup label="' + nom + '">' + l.map(x => option(x, ton(x))).join('') + '</optgroup>';
  const n = DCS.map(x => 0x8000 | x), inv = n.map(x => x | 0x4000), tous = [0, ...CTCSS, ...n, ...inv];
  $(id).innerHTML = option(0, T('Aucune')) + (tous.includes(v) ? '' : option(v, ton(v))) + groupe('CTCSS', CTCSS) + groupe('DCS N', n) + groupe('DCS I', inv);
  $(id).value = v;
}
const hzDe = t => { const m = /^(\d{1,4})(?:[.,](\d{1,6}))?$/.exec(t.trim()); return m ? +m[1] * 1e6 + +(m[2] || '').padEnd(6, '0') : 0; };
const enMhz = h => (h / 1e6).toFixed(6).replace(/0{1,3}$/, '');      // au hertz près
const bonHz = h => h >= 16e6 && h <= 13e8;
function edNote(t) { $('ednote').textContent = t || ''; }
async function edite(z, i) {
  if (!lien || !lien.ipUp) { alert(T('La radio n\'est pas connectée.')); return; }
  if (edOccupe) return; edOccupe = true;
  try {
    const c = await lien.json('/chan.json?z=' + z + '&i=' + i);
    if (!c || !c.ok) { alert(T(c && c.error ? 'Pour modifier les canaux, la radio a besoin du nouveau firmware (bouton « Télécharger le firmware »).' : c ? 'La liste de la page n\'est plus à jour : « Relire », puis recommence.' : 'La radio n\'a pas répondu.')); return; }
    edC = c; edZ = c.k ? z : -1; edI = i;
    $('edt').textContent = T(c.k ? 'Modifier le canal' : 'Copier et modifier le canal'); $('edz').textContent = zones[z] ? zones[z].t || T('Zone {0}', z) : '';
    $('e-t').value = c.t; edRx = $('e-r').value = enMhz(c.r); $('e-x').value = c.x ? enMhz(c.x) : ''; $('e-seul').checked = !c.x;
    $('e-d').innerHTML = GENRE.map((g, k) => option(k, g)).join('').replace('</option>', '</option>' + option(101, T('AM (réception)')) + option(102, T('SSB (réception)')));
    $('e-d').value = c.d || (c.a ? 100 + c.a : 0); $('e-w').value = c.w ? 1 : 0;
    listeTons('e-c', c.c); listeTons('e-e', c.e);
    $('e-g').value = c.g; $('e-u').value = c.u ? 1 : 0; $('e-s').value = c.s === 2 ? 2 : 1;
    $('e-b').innerHTML = Array.from({ length: 16 }, (x, k) => option(k, k)).join(''); $('e-b').value = c.b;
    $('e-q').innerHTML = option(0, T('Réglage de la radio')) + Array.from({ length: 10 }, (x, k) => option(k + 1, k)).join(''); $('e-q').value = c.q; $('e-p').value = c.p;
    // où l'enregistrer : sur place, ou une copie (Memories, tes zones, une nouvelle zone)
    const nom = k => zones[k] && zones[k].t || T('Zone {0}', k), l = [];
    if (c.k) l.push(option('ici', T('Ce canal')));
    for (let k = 0; k < c.m; k++) l.push(option(ZMIENNES + k, T('Une copie dans « {0} »', nom(ZMIENNES + k))));
    l.push(option(ZMEM, T('Une copie dans « {0} »', nom(ZMEM))));
    if (!c.m) l.push(option(-1, T('Une copie dans une nouvelle zone, « {0} »', 'My channels')));
    $('e-z').innerHTML = l.join(''); $('e-z').value = c.k ? 'ici' : c.m ? ZMIENNES : c.d || c.a ? -1 : ZMEM;
    edNote(c.k ? '' : T('La radio ne peut pas changer un canal de cette zone : ce sera une copie.'));
    document.querySelectorAll('#edf .faux').forEach(x => x.classList.remove('faux'));
    $('edok').disabled = false; edChamps(); $('ed').showModal(); $('e-t').focus(); $('e-t').select();
  } finally { edOccupe = false; }
}
const edCible = () => $('e-z').value === 'ici' ? edZ : +$('e-z').value;
function edChamps() {                  // les champs qui vont avec le mode et l'endroit
  const d = +$('e-d').value, fm = d === 0, mem = edCible() === ZMEM;
  document.querySelectorAll('#edf .fm').forEach(e => { e.hidden = !fm; });
  document.querySelectorAll('#edf .dmr').forEach(e => { e.hidden = d !== 1; });
  document.querySelectorAll('#edf .num2').forEach(e => { e.hidden = !d || d > 100; });
  document.querySelectorAll('#edf .plus').forEach(e => { e.hidden = mem; });
  $('e-t').maxLength = mem ? 11 : 14; if ($('e-t').value.length > $('e-t').maxLength) $('e-t').value = $('e-t').value.slice(0, $('e-t').maxLength);
  $('e-x').disabled = $('e-seul').checked;
}
for (const i of ['e-d', 'e-z', 'e-seul']) $(i).onchange = edChamps;
$('e-dec').onclick = e => {
  const b = e.target.closest('button'), r = hzDe($('e-r').value); if (!b || !r) return;
  $('e-seul').checked = false; $('e-x').value = enMhz(r + +b.dataset.d); edChamps();
};
$('e-r').onchange = () => { if ($('e-x').value === edRx) $('e-x').value = $('e-r').value; edRx = $('e-r').value; };   // un simplex le reste
$('ednon').onclick = () => { if (!edOccupe) $('ed').close(); };
$('ed').addEventListener('cancel', e => { if (edOccupe) e.preventDefault(); });
$('edf').onsubmit = async e => {
  e.preventDefault(); if (edOccupe) return;
  const z = edCible(), surPlace = $('e-z').value === 'ici', d = +$('e-d').value, mem = z === ZMEM, seul = $('e-seul').checked;
  const nom = $('e-t').value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^ -~]|["\\]/g, '?').trim();   // la radio n'affiche que l'ASCII
  const r = hzDe($('e-r').value), x = seul ? 0 : hzDe($('e-x').value), g = $('e-g').value.trim() || '0';
  const faux = [['e-t', !nom], ['e-r', !bonHz(r)], ['e-x', !seul && !bonHz(x)], ['e-g', d > 0 && d < 100 && !(/^\d{1,8}$/.test(g) && +g <= 16777215)]];
  faux.forEach(([i, f]) => $(i).classList.toggle('faux', f));
  if (faux.some(f => f[1])) { edNote(T(!nom ? 'Il manque le nom.' : faux[3][1] ? 'Le groupe ou l\'ID va de 0 à 16777215.' : 'Fréquence de 16 à 1300 MHz, par exemple 145.675.')); return; }
  if (mem && d) { edNote(T('Memories ne garde que des canaux FM : choisis une autre zone.')); return; }
  const c = { r, x, c: edC.c, e: edC.e, d: d > 100 ? 0 : d, a: d > 100 ? d - 100 : 0, w: edC.w ? 1 : 0, p: edC.p, q: edC.q, g: edC.g, b: edC.b, s: edC.s === 2 ? 2 : 1, u: edC.u ? 1 : 0, l: edC.l };
  if (d === 0) { c.c = +$('e-c').value; c.e = +$('e-e').value; c.w = +$('e-w').value; }
  if (d > 0 && d < 100) c.g = +g;
  if (d === 1) { c.u = +$('e-u').value; c.b = +$('e-b').value; c.s = +$('e-s').value; }
  if (!mem) { c.q = +$('e-q').value; c.p = +$('e-p').value; }
  edOccupe = true; $('edok').disabled = true; edNote(T('Enregistrement dans la radio…'));
  try {
    const t = nom.slice(0, mem ? 11 : 14), chemin = '/chset?z=' + z + '&i=' + (surPlace ? edI + '&o=' + edC.r : -1) + '&t=' + encodeURIComponent(t) + Object.entries(c).map(([k, v]) => '&' + k + '=' + v).join('');
    const s = lien && lien.ipUp ? await lien.json(chemin, z < 0 ? 40000 : 15000) : null;
    if (!s || !s.ok) {
      edNote(T(!s ? 'La radio n\'a pas répondu : « Relire » pour voir si le canal est enregistré.' : s.why === 'busy' ? 'La radio est occupée : ferme l\'appli ouverte sur la radio (ou attends la fin de l\'émission), puis recommence.'
        : s.why === 'moved' ? 'La liste de la page n\'est plus à jour : « Relire », puis recommence.' : s.why === 'full' ? 'Pas enregistré : il n\'y a plus de place dans la radio.' : 'La radio a refusé.'));
      return;
    }
    // relu dans la radio, pour être sûr
    const v = await lien.json('/chan.json?z=' + s.z + '&i=' + s.i);
    const pas = !v || !v.ok || v.t !== t || Object.keys(c).some(k => !(mem && 'pqgbsul'.includes(k)) && v[k] !== c[k]);
    if (pas) { edNote(T('Le canal relu dans la radio n\'est pas celui demandé : vérifie-le sur la radio.')); canaux = new Map(); return; }
    $('ed').close(); etatR.perime = true;
    const dit = T('« {0} » est enregistré dans « {1} ».', t, z < 0 ? 'My channels' : zones[s.z] ? zones[s.z].t : '');
    if (surPlace) {                    // le même canal peut être dans d'autres zones : relues quand on les ouvre
      const ici = canaux.get(edZ) || (zoneVue === edZ ? montres : null); canaux = new Map();
      if (ici) { ici[edI] = { t: v.t, r: v.r, x: v.x, d: v.d, a: v.a, c: v.c, e: v.e }; if (zones[edZ] && ici.length === zones[edZ].n) canaux.set(edZ, ici); }
      if (zoneVue === edZ) dessineCanaux(ici || undefined);
    } else { zoneVue = s.z; await lisLesZones(); }
    $('znote').textContent = dit;
  } finally { edOccupe = false; $('edok').disabled = false; }
};

// ---- le son
let ac = null, gain = null, suite = 0, entendu = 0, audioVoulu = false, audioDemande = 0; const hp = { x: 0, y: 0 };
function volume() { const v = +$('vol').value; $('volv').textContent = v + '%'; if (gain) gain.gain.value = v / 100; }
$('vol').oninput = volume;
function arreteSon() {
  audioVoulu = false; if (ac) ac.close(); ac = gain = null;
  $('lis').textContent = T('Écouter'); $('lis').className = 'btn blue';
  $('lst').textContent = T('Le son passe quand le squelch est ouvert. Pendant l\'écoute, les messages et les stations attendent.');
}
arreteSon();
$('lis').onclick = () => {
  if (audioVoulu) { arreteSon(); if (lien) lien.get('/audio?on=0'); return; }
  if (!lien) return;
  ac = new AudioContext(); gain = ac.createGain(); volume(); gain.connect(ac.destination); suite = 0;
  audioVoulu = true; audioDemande = 0; derniereT = 0;
  $('lis').textContent = T('Arrêter'); $('lis').className = 'btn red';
};
function joue(f) {                      // environ 0,25 s de réserve
  entendu = Date.now(); if (!ac || !f.length) return;
  const b = ac.createBuffer(1, f.length, 8000); b.getChannelData(0).set(f);
  const s = ac.createBufferSource(); s.buffer = b; s.connect(gain);
  const t = ac.currentTime; if (suite < t + 0.05 || suite > t + 1.5) suite = t + 0.25;
  s.start(suite); suite += f.length / 8000;
}
$('bip').checked = localStorage.getItem('bip') !== '0';
$('bip').onchange = () => localStorage.setItem('bip', $('bip').checked ? '1' : '0');
function bip() {
  if (!$('bip').checked) return;
  try {
    const c = new AudioContext();
    [[880, 0], [1320, .16]].forEach(([f, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = .15; o.connect(g).connect(c.destination); o.start(c.currentTime + d); o.stop(c.currentTime + d + .13); });
    setTimeout(() => c.close(), 800);
  } catch (e) { /* le navigateur attend un premier clic */ }
}

// ---- POCSAG
let pages = [], clesPages = new Set(); const vues = new Set();
const clePage = p => [p.r, p.f, p.h, p.m, p.t].join('|');
const propre = (p, ts) => ({ ts: String(p.ts || ts), r: +p.r || 0, f: +p.f || 0, bd: +p.bd || 0, num: +p.num || 0, h: +p.h || 0, m: +p.m || 0, t: String(p.t == null ? '' : p.t) });
const parDate = (a, b) => a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0;
function cles() { clesPages = new Set(pages.slice(-200).map(clePage)); }
function ajoutePages(l) {               // la plus récente d'abord ; s'arrête à la première déjà gardée
  const neuves = [];
  for (const p of l) { if (clesPages.has(clePage(p))) break; neuves.push(propre(p, maintenant())); }
  if (!neuves.length) return;
  for (const p of neuves.reverse()) { pages.push(p); vues.add(p); bd('pages', 'readwrite', s => s.add(Object.assign({}, p))); }
  cles(); compte('pocsag', neuves.length); bip(); dessinePages();
}
function dessinePages() {
  const f = $('pf').value.toLowerCase(); let h = '', n = 0;
  for (let i = pages.length - 1; i >= 0; i--) {
    const p = pages[i];
    if (f && !String(p.r).includes(f) && !p.t.toLowerCase().includes(f)) continue;
    if (++n > 1000) continue;
    h += '<tr' + (vues.has(p) ? ' class="new"' : '') + '><td class="num">' + esc(p.ts) + '</td><td class="num">' + p.r + '</td><td>F' + p.f + '</td><td class="num">' + p.bd + '</td><td>' + T(p.num ? 'chiffres' : 'texte') + '</td><td class="msg">' + esc(p.t) + '</td></tr>';
  }
  $('pages').innerHTML = h; $('pempty').style.display = n ? 'none' : 'block';
  $('pcount').textContent = Tn(pages.length, '{0} message', '{0} messages') + (f ? ' · ' + Tn(n, '{0} trouvé', '{0} trouvés') : '') + (n > 1000 ? ' · ' + T('les 1000 derniers affichés') : '');
}
$('pf').oninput = dessinePages;
$('csv').onclick = () => {
  // (une apostrophe devant = + - @ : un tableur prendrait le message pour une formule)
  const q = s => { s = String(s); return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"'; };
  enregistre(new Blob(['﻿' + ['Reçu', 'RIC', 'Fonction', 'Bauds', 'Type', 'Message'].map(x => T(x)).join(';') + '\r\n' + pages.map(p => [q(p.ts), p.r, p.f, p.bd, q(T(p.num ? 'chiffres' : 'texte')), q(p.t)].join(';')).join('\r\n')], { type: 'text/csv' }), 'pocsag_' + jour(new Date()) + '.csv');
};
$('pclr').onclick = () => {             // (les clés restent : ce que la radio garde encore ne revient pas)
  if (!confirm(T('Effacer tous les messages POCSAG de ce navigateur ?'))) return;
  pages = []; bd('pages', 'readwrite', s => s.clear()); dessinePages();
};

// ---- APRS
let stations = new Map(), cadre = false, marques = {}, marqueMoi = null;
const carte = L.map('map').setView([46.6, 2.4], 5);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap' }).addTo(carte);
const calque = L.layerGroup().addTo(carte);
function dessineMoi() {
  if (moi && (!lieu || lieu.main || carte.distance(moi, lieu.p) > 50)) {   // (en dessous, c'est le GPS qui bouge)
    lieu = { p: moi }; localStorage.setItem('lieu', JSON.stringify(lieu)); dessineAprs();
  }
  if (!!moi !== avecGps) { avecGps = !!moi; dessineCouv(); }
  const ici = moi || lieu && lieu.p;
  if (!ici) return;
  if (!marqueMoi) marqueMoi = L.circleMarker(ici, { radius: 8, color: '#fff', weight: 2, fillColor: '#0a84ff', fillOpacity: 1 }).bindTooltip(T('Ma radio')).addTo(carte);
  else marqueMoi.setLatLng(ici);
}
// Où est la radio : son GPS, sinon sa dernière position connue, sinon un clic sur la carte (main)
let lieu = null, placer = false, avecGps = false;
try { const l = JSON.parse(localStorage.getItem('lieu')); if (l && Array.isArray(l.p) && Number.isFinite(l.p[0]) && Number.isFinite(l.p[1])) lieu = { p: [l.p[0], l.p[1]], main: !!l.main }; } catch (e) {}
const distance = s => !lieu || s.la == null ? null : carte.distance(lieu.p, [s.la, s.lo]) / 1000;   // km, depuis la radio
function station(s, ts) {               // une station de la radio ou d'un fichier, vérifiée
  const o = { c: String(s.c || '?').slice(0, 20), t: String(s.t == null ? '' : s.t), k: +s.k || 0, first: String(s.first || ts), last: String(s.last || ts), track: [] };
  if (Number.isFinite(s.la) && Number.isFinite(s.lo) && Math.abs(s.la) <= 90 && Math.abs(s.lo) <= 180) { o.la = s.la; o.lo = s.lo; }
  if (Array.isArray(s.track)) o.track = s.track.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).slice(-200).map(p => [p[0], p[1], String(p[2] || '')]);
  if (typeof s.v === 'string') o.v = s.v.replace(/[^A-Za-z0-9,*-]/g, '').slice(0, 80);   // les relais de la dernière trame
  return o;
}
function ajouteStations(l) {
  let n = 0; const ts = maintenant();
  for (const brute of l) {
    const s = station(brute, ts), a = stations.get(s.c);
    if (a && a.k === s.k && (s.v === undefined || s.v === a.v) && (s.la == null || (a.la === s.la && a.lo === s.lo))) continue;
    if (a) { s.first = a.first; s.track = a.track; if (s.v === undefined && a.v !== undefined) s.v = a.v; if (s.la == null && a.la != null) { s.la = a.la; s.lo = a.lo; } }
    const d = s.track[s.track.length - 1];
    if (s.la != null && (!d || d[0] !== s.la || d[1] !== s.lo)) { s.track.push([s.la, s.lo, ts]); s.track = s.track.slice(-200); }
    stations.set(s.c, s); bd('stations', 'readwrite', b => b.put(s)); n++;
  }
  if (n) { compte('aprs', n); dessineAprs(); }
}
function dessineAprs() {
  const l = [...stations.values()].sort((a, b) => a.last < b.last ? 1 : a.last > b.last ? -1 : 0); let h = '', np = 0;
  refait = true; calque.clearLayers(); refait = false; marques = {};
  for (const s of l) {
    const pos = s.la != null, km = distance(s); if (pos) np++;
    h += '<tr class="st" data-c="' + esc(s.c) + '"><td><b>' + esc(s.c) + '</b></td><td class="num">' + esc(s.last) + '</td><td class="num">' + (km == null ? '-' : kms(km)) + '</td><td class="num">' + (pos ? s.la.toFixed(4) + ', ' + s.lo.toFixed(4) : '-') + '</td><td>' + s.k + '</td><td>' + esc(s.t) + '</td></tr>';
    if (!pos) continue;
    if (s.track.length > 1) L.polyline(s.track.map(p => [p[0], p[1]]), { color: '#ff9f0a', weight: 2, opacity: .7 }).addTo(calque);
    marques[s.c] = L.circleMarker([s.la, s.lo], { radius: 7, color: '#000', weight: 1, fillColor: '#30d158', fillOpacity: .95 })
      .bindPopup(() => fiche(s), { minWidth: 220 })
      .on('popupopen', () => { choisi = s.c; dessineChemin(); }).on('popupclose', () => { if (!refait) { choisi = null; dessineChemin(); } })
      .bindTooltip(esc(s.c), { permanent: true, direction: 'right', offset: [8, 0] }).addTo(calque);
  }
  $('stations').innerHTML = h; $('aempty').style.display = l.length ? 'none' : 'block';
  $('acount').textContent = Tn(l.length, '{0} station', '{0} stations') + ', ' + T('{0} avec une position', np);
  if (!cadre && np && onglet === 'aprs') cadrer();
  dessineCouv();
  const m = choisi && marques[choisi];   // la fiche ouverte le reste
  if (m) { const p = m.getPopup(); p.options.autoPan = false; m.openPopup(); p.options.autoPan = true; } else if (choisi) { choisi = null; dessineChemin(); }
}

// Le chemin d'une trame : « F1ABC-3,WIDE1*,WIDE2-1 » = répétée par F1ABC-3 (tout ce qui précède l'étoile a servi),
// le reste était encore permis. Un WIDE après un indicatif est celui que ce relais a consommé ; seul, le relais n'a pas signé.
let choisi = null, refait = false;
const calqueChemin = L.layerGroup().addTo(carte), INCONNU = T('relais inconnu');
function chemin(v) {                   // les relais passés, dans l'ordre ; null si la radio ne l'a pas dit
  if (v === undefined) return null;
  const l = v.split(',').filter(Boolean), fin = l.map(x => x.endsWith('*')).lastIndexOf(true), r = []; let signe = false;
  for (const x of l.slice(0, fin + 1)) {
    const c = x.replace('*', '');
    if (!/^(WIDE|TRACE|RELAY|ECHO|GATE)\d?(-\d+)?$/.test(c)) { r.push(c); signe = true; }
    else { if (!signe) r.push(INCONNU); signe = false; }
  }
  return r;
}
const ROSE = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'].map(x => T(x));
const capTexte = d => Math.round(d) % 360 + '° ' + ROSE[Math.round(d / 45) % 8];
function etapes(s) {                   // [station, relais..., radio], chaque étape { c, p } ; p absent : place inconnue
  const r = chemin(s.v) || [];
  return [{ c: s.c, p: [s.la, s.lo] }, ...r.map(c => { const x = stations.get(c); return { c, p: x && x.la != null ? [x.la, x.lo] : null }; }), { c: T('ma radio'), p: lieu && lieu.p }];
}
function fiche(s) {
  const km = distance(s), r = chemin(s.v), e = etapes(s); let h = '<b>' + esc(s.c) + '</b>' + (s.t ? '<br>' + esc(s.t) : '');
  h += '<br><b>' + T('Distance :') + '</b> ' + (km == null ? T('position de la radio inconnue') : T('{0}, cap {1}', kms(km), capTexte(cap(lieu.p, [s.la, s.lo]))));
  if (!r) h += '<br><b>' + T('Chemin :') + '</b> ' + T('pas encore connu');
  else {
    h += '<br><b>' + T('Chemin :') + '</b> ' + (r.length ? e.map(x => esc(x.c)).join(' → ') + ' (' + T('{0} relais', r.length) + ')' : T('reçue en direct'));
    if (r.length && e.every(x => x.p)) h += '<br><b>' + T('Trajet :') + '</b> ' + T('{0} par les relais', kms(e.slice(1).reduce((t, x, i) => t + carte.distance(e[i].p, x.p) / 1000, 0)));
    h += '<br><b>' + T('WIDE :') + '</b> ' + (s.v ? esc(s.v.split(',').join(', ')) : T('aucun demandé'));
  }
  return h + '<br>' + esc(s.last) + ' · ' + T('{0} trame(s)', s.k) + '<br>' + s.la.toFixed(5) + ', ' + s.lo.toFixed(5) + '<br><a target="_blank" rel="noopener" href="https://aprs.fi/#!call=a%2F' + encodeURIComponent(s.c) + '">aprs.fi</a>';
}
function dessineChemin() {             // de la station à la radio, par les relais dont la place est connue
  calqueChemin.clearLayers();
  const s = choisi && stations.get(choisi); if (!s || s.la == null || !lieu) return;
  const r = chemin(s.v), e = etapes(s), o = { pane: 'couv', interactive: false, color: '#0057d9', weight: 4, opacity: 1 };
  const droite = L.polyline([[s.la, s.lo], lieu.p], Object.assign({}, o, r && !r.length ? {} : { weight: 2, dashArray: '6 6', color: '#444' })).addTo(calqueChemin);
  droite.bindTooltip(kms(distance(s)), { permanent: true, direction: 'center' });
  if (!r || !r.length) return;
  let a = e[0], trou = false;
  for (const x of e.slice(1)) {        // en pointillés, là où un relais n'a pas de place connue
    if (!x.p) { trou = true; continue; }
    if (!(trou && a === e[0] && x === e[e.length - 1])) L.polyline([a.p, x.p], Object.assign({}, o, trou ? { dashArray: '2 9' } : {})).addTo(calqueChemin);
    a = x; trou = false;
  }
}

// La couverture : une toile d'araignée autour de la radio. Un rayon vers chaque position entendue ; le fil du bord
// relie la plus lointaine de chaque secteur de 15°, et des fils parallèles à 25, 50 et 75 % font la toile.
let couvOn = localStorage.getItem('couv') === '1', loin = null;
carte.createPane('couv').style.zIndex = 350;      // sous les stations, sur le fond de carte
const toileAprs = L.layerGroup().addTo(carte), fil = o => Object.assign({ pane: 'couv', interactive: false, color: '#7b1fa2', weight: 2, opacity: .9 }, o);
const rad = Math.PI / 180, kms = k => virgule(k < 10 ? k.toFixed(1) : String(Math.round(k))) + ' km';
function cap(a, b) {                   // de a vers b, en degrés depuis le nord
  const d = (b[1] - a[1]) * rad, y = Math.sin(d) * Math.cos(b[0] * rad), x = Math.cos(a[0] * rad) * Math.sin(b[0] * rad) - Math.sin(a[0] * rad) * Math.cos(b[0] * rad) * Math.cos(d);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
function couverture(centre, liste) {   // { points, bord, km2, loin } ; chaque point { c, p, ts, km, cap }
  const points = [], bords = new Map(); let plus = null;
  for (const s of liste) {
    const vus = s.track.map(p => ({ c: s.c, p: [p[0], p[1]], ts: p[2] || s.last }));
    if (s.la != null && !vus.some(v => v.p[0] === s.la && v.p[1] === s.lo)) vus.push({ c: s.c, p: [s.la, s.lo], ts: s.last });
    for (const v of vus) {
      if (!v.p[0] && !v.p[1]) continue;              // 0,0 : une balise sans GPS
      v.km = carte.distance(centre, v.p) / 1000; v.cap = cap(centre, v.p); points.push(v);
      if (!plus || v.km > plus.km) plus = v;
      const n = Math.floor(v.cap / 15), b = bords.get(n); if (!b || v.km > b.km) bords.set(n, v);
    }
  }
  const bord = [...bords.values()].sort((a, b) => a.cap - b.cap); let km2 = 0;
  // deux rayons voisins ferment un triangle avec la radio, sauf s'ils s'ouvrent à 180° ou plus : rien n'a été entendu entre eux
  const fils = bord.map((a, i) => { const b = bord[(i + 1) % bord.length], t = (b.cap - a.cap + 360) % 360; return bord.length > 1 && t > 0 && t < 180 ? [a, b, t] : null; }).filter(Boolean);
  for (const [a, b, t] of fils) km2 += a.km * b.km * Math.sin(t * rad) / 2;
  return { points, bord, fils, km2, loin: plus };
}
function dessineCouv() {
  toileAprs.clearLayers(); loin = null;
  $('couv').className = couvOn ? 'btn on' : 'btn'; $('couvinfo').hidden = !couvOn;
  if (!couvOn) return;
  const replace = moi ? '' : ' <button class="btn" id="placer">' + T('Placer ma radio') + '</button>';
  if (!lieu || placer) { $('couvinfo').innerHTML = '<div class="note">' + T('La radio n\'a pas de position GPS : clique sur la carte à l\'endroit où elle se trouve.') + '</div>'; return; }
  const c = couverture(lieu.p, stations.values()), vers = (p, f) => [lieu.p[0] + (p[0] - lieu.p[0]) * f, lieu.p[1] + (p[1] - lieu.p[1]) * f];
  const note = '<div class="note dim petit">' + (moi ? '' : T(lieu.main ? 'Radio placée à la main.' : 'Pas de GPS : dernière position connue de la radio.')) + replace + ' ' + T('Relais compris : clique sur une station pour voir son chemin.') + '</div>';
  loin = c.loin;
  if (!loin) { $('couvinfo').innerHTML = '<div class="note">' + T('Aucune station avec une position pour l\'instant.') + '</div>' + (replace ? note : ''); return; }
  for (const [a, b] of c.fils) {
    L.polygon([lieu.p, a.p, b.p], fil({ stroke: false, fillColor: '#9c27b0', fillOpacity: .18 })).addTo(toileAprs);
    for (const f of [.25, .5, .75]) L.polyline([vers(a.p, f), vers(b.p, f)], fil({ weight: 1.5, opacity: .75 })).addTo(toileAprs);
    L.polyline([a.p, b.p], fil({ weight: 3 })).addTo(toileAprs);
  }
  const rayons = new Map();              // un rayon par station, vers sa position la plus lointaine
  for (const p of c.points) { const a = rayons.get(p.c); if (!a || p.km > a.km) rayons.set(p.c, p); }
  for (const p of new Set([...rayons.values(), ...c.bord])) if (p !== loin) L.polyline([lieu.p, p.p], fil({ opacity: .8 })).addTo(toileAprs);
  L.polyline([lieu.p, loin.p], fil({ color: '#e5261a', weight: 4, opacity: 1 })).addTo(toileAprs);
  const surface = c.km2 >= 10 ? Math.round(c.km2).toLocaleString(langue) + ' km²' : c.km2 > 0 ? virgule(c.km2.toFixed(1)) + ' km²' : '-';
  $('couvinfo').innerHTML = '<div><div class="lbl">' + T('Couverture totale') + '</div><div class="gros">' + surface + '</div><div class="dim petit">' +
      (c.km2 > 0 ? T('{0} positions dans {1} directions', c.points.length, c.bord.length) : T('Il faut des stations dans au moins deux directions')) + '</div></div>' +
    '<div class="loin" id="loin"><div class="lbl">' + T('Trame la plus loin') + '</div><div class="gros">' + kms(loin.km) + ' · ' + esc(loin.c) + '</div><div class="dim petit">' + T('Cap {0}', capTexte(loin.cap)) + ' · ' + esc(loin.ts) + '</div></div>' + note;
}
$('couv').onclick = () => { couvOn = !couvOn; placer = false; localStorage.setItem('couv', couvOn ? '1' : '0'); dessineCouv(); carte.invalidateSize(); if (couvOn) cadrer(); };
$('couvinfo').onclick = e => {
  if (e.target.id === 'placer') { placer = true; dessineCouv(); carte.invalidateSize(); }
  else if (loin && lieu && e.target.closest('#loin')) carte.fitBounds([lieu.p, loin.p], { padding: [60, 60], maxZoom: 14 });
};
carte.on('click', e => {
  if (!couvOn || moi || (lieu && !placer)) return;
  const p = e.latlng.wrap(); placer = false; lieu = { p: [p.lat, p.lng], main: true }; localStorage.setItem('lieu', JSON.stringify(lieu)); dessineMoi(); dessineAprs(); carte.invalidateSize();
});
$('stations').onclick = e => { const r = e.target.closest('tr'), m = r && marques[r.dataset.c]; if (m) { carte.setView(m.getLatLng(), 12); m.openPopup(); window.scrollTo(0, 0); } };
function cadrer() {
  const b = [...stations.values()].filter(s => s.la != null).map(s => [s.la, s.lo]); if (lieu) b.push(lieu.p);
  if (couvOn) for (const s of stations.values()) for (const p of s.track) if (p[0] || p[1]) b.push([p[0], p[1]]);
  if (b.length) cadre = true;
  if (b.length === 1) carte.setView(b[0], 11); else if (b.length) carte.fitBounds(b, { padding: [30, 30], maxZoom: 13 });
}
$('fit').onclick = cadrer;
$('aclr').onclick = () => {             // (ce que la radio garde encore en mémoire reviendra à la lecture suivante)
  if (!confirm(T('Effacer toutes les stations APRS de ce navigateur ?\nCelles que la radio a encore en mémoire reviendront.'))) return;
  stations.clear(); bd('stations', 'readwrite', s => s.clear()); dessineAprs();
};

// ---- SSTV : les lignes (220 x 176) que la radio envoie pendant qu'elle décode
const LI = 220, HI = 176, toile = $('live').getContext('2d'); let image = null, images = [], traceA = 0;
function recoitLigne(d) {
  if (d.length < 4) return;
  const y0 = d[1], y1 = d[2], x0 = d[3]; let i = 4, mode = '';
  if (!x0) { for (let k = 4; k < 16 && d[k]; k++) mode += String.fromCharCode(d[k]); i = 16; }
  if (!image || (!x0 && y0 + 4 < image.y) || (mode && image.mode && mode !== image.mode)) {
    finImage();
    const px = toile.createImageData(LI, HI); for (let k = 3; k < px.data.length; k += 4) px.data[k] = 255;
    image = { px, eu: new Uint8Array(HI), mode, y: -1, n: 0, ts: maintenant(), t: 0 };
  }
  const c = image, n = d.length - i >> 1; c.t = Date.now(); if (mode) c.mode = mode; c.y = Math.max(c.y, y0);
  for (let y = y0; y < Math.min(y1, HI); y++) {
    for (let j = 0; j < n && x0 + j < LI; j++) {
      const v = be16(d, i + 2 * j), o = (y * LI + x0 + j) * 4, r = v >> 11, g = v >> 5 & 63, b = v & 31;
      c.px.data[o] = r << 3 | r >> 2; c.px.data[o + 1] = g << 2 | g >> 4; c.px.data[o + 2] = b << 3 | b >> 2;
    }
    if (x0 + n >= LI && !c.eu[y]) { c.eu[y] = 1; c.n++; }
  }
  if (c.t - traceA > 200) { traceA = c.t; toile.putImageData(c.px, 0, 0); $('sstat').textContent = T('Réception {0} · {1} %', c.mode || 'SSTV', Math.round(c.n * 100 / HI)); }
  if (y1 >= HI && x0 + n >= LI) finImage();
}
function finImage() {
  const c = image; image = null; if (!c || c.n < 20) return;      // (un départ sur du bruit)
  let p = -1;                           // une ligne jamais venue : celle du dessus
  for (let y = 0; y < HI; y++) { if (c.eu[y]) p = y; else if (p >= 0) c.px.data.copyWithin(y * LI * 4, p * LI * 4, (p + 1) * LI * 4); }
  toile.putImageData(c.px, 0, 0); $('sstat').textContent = T('Dernière image : {0}', c.ts + ' ' + c.mode);
  $('live').toBlob(async b => {
    const im = { ts: c.ts, mode: c.mode || 'SSTV', blob: b };
    im.id = await bd('images', 'readwrite', s => s.add({ ts: im.ts, mode: im.mode, blob: b }));
    images.push(im); compte('sstv', 1); dessineImages();
  }, 'image/png');
}
function dessineImages() {
  $('gal').textContent = '';
  for (const im of images.slice(-60).reverse()) {
    const f = document.createElement('figure'), i = document.createElement('img'), c = document.createElement('figcaption'), s = document.createElement('span'), a = document.createElement('a'), x = document.createElement('button');
    if (!im.url) im.url = URL.createObjectURL(im.blob);
    i.src = im.url; i.alt = T('Image SSTV'); i.onclick = () => { $('zimg').src = im.url; $('zoom').style.display = 'flex'; };
    s.textContent = im.ts + ' ' + im.mode; a.textContent = T('Enregistrer'); a.href = im.url; a.download = 'sstv_' + im.ts.replace(/[-:]/g, '').replace(' ', '_') + '.png';
    x.textContent = T('Effacer'); x.onclick = () => { images = images.filter(o => o !== im); URL.revokeObjectURL(im.url); if (im.id != null) bd('images', 'readwrite', b => b.delete(im.id)); dessineImages(); };
    c.append(s, a, x); f.append(i, c); $('gal').appendChild(f);
  }
  $('sempty').style.display = images.length ? 'none' : 'block'; $('scount').textContent = images.length ? '(' + images.length + ')' : '';
}
$('zoom').onclick = () => { $('zoom').style.display = 'none'; };

// ---- sauvegarde et import (messages et stations)
$('exp').onclick = () => enregistre(new Blob([JSON.stringify({ pages, stations: [...stations.values()] })], { type: 'application/json' }), 'wavex_' + jour(new Date()) + '.json');
$('imp').onclick = () => $('impf').click();
$('impf').onchange = async () => {
  let np = 0, ns = 0, rate = 0;
  for (const f of $('impf').files) {
    try {
      const j = JSON.parse(await f.text());
      // une sauvegarde { pages, stations }, pocsag.json (une liste) ou aprs.json (par indicatif)
      const lp = Array.isArray(j) ? j : Array.isArray(j.pages) ? j.pages : [];
      const ls = Array.isArray(j) ? [] : Array.isArray(j.stations) ? j.stations : Array.isArray(j.pages) ? [] : Object.values(j);
      const deja = new Set(pages.map(p => p.ts + '|' + clePage(p)));
      for (const b of lp) {
        if (!b || typeof b !== 'object') continue;
        const p = propre(b, ''); if (deja.has(p.ts + '|' + clePage(p))) continue;
        pages.push(p); await bd('pages', 'readwrite', s => s.add(Object.assign({}, p))); np++;
      }
      for (const b of ls) {
        if (!b || typeof b !== 'object' || !b.c) continue;
        const s = station(b, ''), a = stations.get(s.c); if (a && a.last >= s.last) continue;
        stations.set(s.c, s); await bd('stations', 'readwrite', o => o.put(s)); ns++;
      }
    } catch (e) { rate++; }
  }
  pages.sort(parDate); cles(); dessinePages(); dessineAprs(); $('impf').value = '';
  alert(T('{0} message(s) et {1} station(s) ajoutés.', np, ns) + (rate ? '\n' + T('{0} fichier(s) illisible(s).', rate) : ''));
};

// ---- le départ
dessineVfo();
baseLue = (async () => {
  try { base = await ouvreBase(); } catch (e) { aide(T('<b>L\'historique ne peut pas être gardé</b> (navigation privée ?) : il sera perdu à la fermeture de la page.')); }
  const [p, s, i] = await Promise.all(['pages', 'stations', 'images'].map(t => bd(t, 'readonly', o => o.getAll())));
  pages = (p || []).sort(parDate); cles(); images = i || [];
  for (const x of s || []) stations.set(x.c, x);
  dessinePages(); dessineMoi(); dessineAprs(); dessineImages();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
})();
// Le battement vient d'un Worker : dans un onglet caché, le navigateur ralentit les minuteries de la page, pas les siennes
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)']))); w.onmessage = battement; w.onerror = () => setInterval(battement, 200); }
catch (e) { setInterval(battement, 200); }
document.querySelectorAll('nav button').forEach(b => { if (b.dataset.t === location.hash.slice(1)) b.click(); });
if (!('serial' in navigator)) {
  $('cnx').disabled = true;
  aide(isSecureContext ? T('<b>Ce navigateur ne sait pas parler à un port série.</b> Ouvre cette page avec Chrome ou Edge, sur un ordinateur.')
    : T('<b>Le navigateur bloque le port série sur cette adresse</b> (http). Pour l\'autoriser, une seule fois sur ce PC :<br>1. ouvre <b>{0}</b> ;<br>2. écris <b>{1}</b> dans le cadre, et choisis <b>Enabled</b> ;<br>3. clique sur <b>Relaunch</b> (Redémarrer), puis reviens ici.',
      (/Edg\//.test(navigator.userAgent) ? 'edge' : 'chrome') + '://flags/#unsafely-treat-insecure-origin-as-secure', esc(location.origin)));
} else {
  autoConnecte();
  navigator.serial.addEventListener('connect', autoConnecte);
}
