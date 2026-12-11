// SPDX-License-Identifier: GPL-3.0-or-later
// La radio WaveX DM-32 sur le câble (Cable = Network), vue d'une page web : PPP (LCP, IPCP), IPv4, un petit client
// TCP qui lit ses pages JSON, et ses paquets UDP (audio, lignes SSTV). Reprend tools/fork/wavex_net.py.
'use strict';

const MOI = [10, 73, 0, 2], ELLE = [10, 73, 0, 1], LCP = 0xC021, IPCP = 0x8021, IP = 0x0021, MSS = 536;
const be16 = (b, o) => b[o] << 8 | b[o + 1], be32 = (b, o) => (be16(b, o) * 65536 + be16(b, o + 2)) >>> 0;
const m16 = v => [v >> 8 & 255, v & 255], m32 = v => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255];

const FCS = new Uint16Array(256);
for (let i = 0; i < 256; i++) { let f = i; for (let k = 0; k < 8; k++) f = f & 1 ? f >> 1 ^ 0x8408 : f >> 1; FCS[i] = f; }
function fcs16(b) { let f = 0xFFFF; for (const c of b) f = f >> 8 ^ FCS[(f ^ c) & 255]; return f; }
function somme(b) {
  let s = 0;
  for (let i = 0; i < b.length; i += 2) s += b[i] << 8 | (i + 1 < b.length ? b[i + 1] : 0);
  while (s > 0xFFFF) s = (s & 0xFFFF) + (s >> 16);
  return ~s & 0xFFFF;
}

class WavexLink {
  // ecrire(Uint8Array) : vers le port série. ev : { etat(up), udp(Uint8Array), log(texte) }
  constructor(ecrire, ev) {
    this.ecrire = ecrire; this.ev = ev || {};
    this.rx = []; this.esc = false; this.ident = 1; this.conns = new Map(); this.file = Promise.resolve();
    this.echecs = 0; this.ipUp = this.lcpUp = false;
    this.raz();
  }
  log(t) { if (this.ev.log) this.ev.log(t); }
  raz() {                               // la liaison à zéro (la radio a redémarré, ou ne répond plus)
    const etait = this.ipUp;
    this.lcpUp = this.ipUp = false; this.echecs = 0;
    this.cp = { [LCP]: { id: 0, nous: false, elle: false, t: 0 }, [IPCP]: { id: 0, nous: false, elle: false, t: 0 } };
    for (const c of [...this.conns.values()]) this.fin(c, null);
    if (etait && this.ev.etat) this.ev.etat(false);
  }

  // ---- trames
  envoi(proto, charge) {
    const t = [0xFF, 3, ...m16(proto), ...charge], f = fcs16(t) ^ 0xFFFF, o = [0x7E];
    t.push(f & 255, f >> 8);
    for (const c of t) { if (c < 0x20 || c === 0x7D || c === 0x7E) o.push(0x7D, c ^ 0x20); else o.push(c); }
    o.push(0x7E);
    this.ecrire(Uint8Array.from(o));
  }
  octets(u) {                           // ce qui arrive du port série
    for (let c of u) {
      if (c === 0x7E) { if (this.rx.length >= 4) this.trame(Uint8Array.from(this.rx)); this.rx.length = 0; this.esc = false; }
      else if (c === 0x7D) this.esc = true;
      else { if (this.esc) { c ^= 0x20; this.esc = false; } if (this.rx.length < 2000) this.rx.push(c); }
    }
  }
  trame(b) {
    if (fcs16(b) !== 0xF0B8) return;
    b = b.subarray(0, b.length - 2);
    if (b[0] === 0xFF && b[1] === 3) b = b.subarray(2);
    let p; if (b[0] & 1) { p = b[0]; b = b.subarray(1); } else { p = be16(b, 0); b = b.subarray(2); }
    if (p === LCP || p === IPCP) this.controle(p, b);
    else if (p === IP && this.ipUp) this.ip(b);
  }

  // ---- LCP / IPCP
  demande(p) {
    const st = this.cp[p]; st.id = st.id % 255 + 1; st.t = Date.now();
    const o = p === IPCP ? [3, 6, ...MOI] : [];
    this.envoi(p, [1, st.id, ...m16(4 + o.length), ...o]);
  }
  controle(p, b) {
    if (b.length < 4) return;
    const code = b[0], id = b[1], d = [...b.subarray(4, be16(b, 2))];
    if (p === IPCP && !this.lcpUp) return;
    let st = this.cp[p];
    if (code === 1) {                   // ses demandes sont minimales : acceptées
      if (p === LCP && this.lcpUp) { this.raz(); st = this.cp[p]; this.log('la radio reprend la liaison'); }
      this.envoi(p, [2, id, ...m16(4 + d.length), ...d]); st.elle = true;
      if (!st.id) this.demande(p);
    } else if (code === 2) { if (id === st.id) st.nous = true; }
    else if (code === 3 || code === 4) this.demande(p);
    else if (code === 5) { this.envoi(p, [6, id, 0, 4]); this.raz(); return; }
    else if (code === 9 && p === LCP) this.envoi(p, [10, id, ...m16(4 + d.length), 0, 0, 0, 0, ...d.slice(4)]);
    if (!st.nous || !st.elle) return;
    if (p === LCP && !this.lcpUp) { this.lcpUp = true; this.demande(IPCP); }
    else if (p === IPCP && !this.ipUp) { this.ipUp = true; if (this.ev.etat) this.ev.etat(true); }
  }

  // ---- IPv4, UDP, TCP
  ipEnvoi(proto, charge) {
    const h = [0x45, 0, ...m16(20 + charge.length), ...m16(this.ident = this.ident + 1 & 0xFFFF), 0, 0, 64, proto, 0, 0, ...MOI, ...ELLE];
    const s = somme(h); h[10] = s >> 8; h[11] = s & 255;
    this.envoi(IP, h.concat(charge));
  }
  ip(b) {
    if (b.length < 20 || b[0] >> 4 !== 4) return;
    const d = b.subarray((b[0] & 15) * 4, be16(b, 2));
    if (b[9] === 6 && d.length >= 20) { const c = this.conns.get(be16(d, 2)); if (c && be16(d, 0) === 80) this.segment(c, d); }
    else if (b[9] === 17 && d.length >= 12 && be16(d, 2) === 8074 && this.ev.udp) this.ev.udp(d.slice(8));
  }
  tcp(c, seq, drap, data, mss) {
    // une petite fenêtre : la radio émet par scrutation, un segment court laisse sa boucle libre pour l'audio reçu
    const opt = mss ? [2, 4, ...m16(MSS)] : [], d = data || [];
    const h = [...m16(c.port), 0, 80, ...m32(seq), ...m32(drap & 0x10 ? c.rcv : 0), (20 + opt.length) / 4 << 4, drap, 1, 0, 0, 0, 0, 0, ...opt, ...d];
    const s = somme([...MOI, ...ELLE, 0, 6, ...m16(h.length), ...h]); h[16] = s >> 8; h[17] = s & 255;
    this.ipEnvoi(6, h);
  }
  // une page de la radio : le texte, ou null. Une demande à la fois (elle n'a que 3 connexions)
  get(chemin, delai) {
    const p = this.file.then(() => this.ipUp ? this.ouvre(chemin, delai || 8000) : null);
    this.file = p.catch(() => null);
    return p;
  }
  async json(chemin, delai) {
    const t = await this.get(chemin, delai);
    if (t === null) { if (this.ipUp && ++this.echecs >= 3) { this.log('la radio ne répond plus'); this.raz(); } return null; }
    this.echecs = 0;
    try { return JSON.parse(t); } catch (e) { return null; }
  }
  ouvre(chemin, delai) {
    return new Promise(ok => {
      let port; do port = 40000 + Math.floor(Math.random() * 20000); while (this.conns.has(port));
      const iss = Math.floor(Math.random() * 4294967296);
      const c = { port, iss, una: iss, nxt: (iss + 1) >>> 0, rcv: 0, etat: 'SYN', vol: null, finEnvoye: false, finRecu: false,
        t: Date.now(), essais: 0, essaisMax: Math.max(8, delai / 1000), lu: [], ok, fin: Date.now() + delai,
        req: [...('GET ' + chemin + ' HTTP/1.0\r\nHost: 10.73.0.1\r\n\r\n')].map(x => x.charCodeAt(0)) };
      this.conns.set(port, c);
      this.tcp(c, c.iss, 0x02, null, true);
    });
  }
  rend(c, t) { if (c.ok) { const f = c.ok; c.ok = null; f(t); } }
  fin(c, t) { this.conns.delete(c.port); this.rend(c, t); }
  reponse(c) {                          // l'en-tête HTTP ôté ; null si elle est incomplète
    let t = ''; for (const x of c.lu) t += String.fromCharCode(x);
    const i = t.indexOf('\r\n\r\n'); if (i < 0) return null;
    const m = /content-length: *(\d+)/i.exec(t.slice(0, i)), corps = t.slice(i + 4);
    return m && corps.length < +m[1] ? null : corps;
  }
  segment(c, d) {
    const seq = be32(d, 4), ack = be32(d, 8), dr = d[13], data = d.subarray((d[12] >> 4) * 4);
    if (dr & 4) { this.fin(c, null); return; }
    if (c.etat === 'SYN') {
      if ((dr & 0x12) !== 0x12 || ack !== c.nxt) return;
      c.etat = 'OUVERT'; c.rcv = (seq + 1) >>> 0; c.una = ack; c.essais = 0; c.vol = c.req; c.t = Date.now();
      c.nxt = (c.una + c.req.length) >>> 0;
      this.tcp(c, c.una, 0x18, c.req);
      return;
    }
    if (dr & 0x10 && ack !== c.una && (c.nxt - ack | 0) >= 0) { c.una = ack; c.essais = 0; if (ack === c.nxt) c.vol = null; }
    if (data.length && seq === c.rcv) { for (const x of data) c.lu.push(x); c.rcv = (c.rcv + data.length) >>> 0; }
    if (dr & 1 && ((seq + data.length) >>> 0) === c.rcv && !c.finRecu) { c.finRecu = true; c.rcv = (c.rcv + 1) >>> 0; }
    if (c.finRecu && !c.finEnvoye) {    // HTTP/1.0 : la réponse est là, notre côté se ferme aussi
      c.finEnvoye = true; c.t = Date.now(); c.vol = null;
      this.tcp(c, c.nxt, 0x11); c.nxt = (c.nxt + 1) >>> 0;
      this.rend(c, this.reponse(c));
    } else if (data.length || dr & 1) this.tcp(c, c.nxt, 0x10);
    if (c.finEnvoye && c.una === c.nxt) this.fin(c, null);
  }
  tic() {                               // cinq fois par seconde
    const t = Date.now();
    for (const p of [LCP, IPCP]) {
      if (p === IPCP && !this.lcpUp) break;
      if (!this.cp[p].nous && t - this.cp[p].t > 1000) this.demande(p);
    }
    for (const c of [...this.conns.values()]) {
      if (c.ok && t > c.fin) { this.fin(c, null); continue; }
      if (t - c.t < 1000) continue;
      if (++c.essais > c.essaisMax) { this.fin(c, null); continue; }
      c.t = t;
      if (c.etat === 'SYN') this.tcp(c, c.iss, 0x02, null, true);
      else if (c.vol) this.tcp(c, c.una, 0x18, c.vol);
      else if (c.finEnvoye) this.tcp(c, (c.nxt - 1) >>> 0, 0x11);
    }
  }
}

// La commande « M » du mode PC link : met le câble sur Network (sans effet si la radio y est déjà)
const PASSE_EN_RESEAU = Uint8Array.from([0xAB, 0xCD, 0x4D, 1, 0, 5, 0x4D + 1 + 5]);

// ---- l'audio : IMA ADPCM, 4 bits, 8 kHz
const IMA_I = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8];
const IMA_S = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107,
  118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963,
  1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894,
  6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
function adpcm(d, hp) {                 // un paquet 'A' : Float32Array ; hp : { x, y }, la composante continue ôtée
  let pred = be16(d, 3) << 16 >> 16, idx = Math.min(d[5], 88), n = 0;
  const o = new Float32Array((d.length - 6) * 2);
  for (let i = 6; i < d.length; i++) for (const k of [d[i] & 15, d[i] >> 4]) {
    const pas = IMA_S[idx]; let q = pas >> 3;
    if (k & 4) q += pas; if (k & 2) q += pas >> 1; if (k & 1) q += pas >> 2;
    pred = Math.max(-32768, Math.min(32767, k & 8 ? pred - q : pred + q));
    idx = Math.max(0, Math.min(88, idx + IMA_I[k]));
    hp.y = pred - hp.x + 0.995 * hp.y; hp.x = pred;
    o[n++] = Math.max(-1, Math.min(1, hp.y / 32768));
  }
  return o;
}

if (typeof module !== 'undefined') module.exports = { WavexLink, adpcm, PASSE_EN_RESEAU };
