/* ============================================================================
 * gp200usb.js -- envoi de presets au Valeton GP-200 par USB (Web MIDI)
 *
 * Port FIDELE de gp200_usb.py (protocole retro-ingenierie sur capture USBPcap) :
 *   - memes trames SysEx (verifiees octet par octet contre le Python, voir tests/)
 *   - meme sequence : handshake (ACK attendu, 5 essais de 100 ms) -> 7 morceaux
 *     SysEx -> Bank Select + Program Change pour activer le preset.
 *
 * Aucun acces au DOM. La partie "protocole" est pure ; la classe MidiLink recoit
 * l'objet MIDIAccess du navigateur (ou un faux dans les tests).
 * ========================================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GP200USB = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------- constantes protocole
  const NUX_ID = [0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32];            // "!%~GP-2"
  const SYSEX_CMD_HDR = [0xF0].concat(NUX_ID, [0x12, 0x20, 0x09]);         // 11 octets
  const CHUNK_SIZE = 183;
  const DEV_HDR_SIZE = 36;
  const PRST_HDR_OFFSET = 68;
  const PRST_DATA_END = 1216;
  const PRST_PC_OFFSET = 76;
  const PRST_SIZE = 1224;
  const GP200_MIDI_NAME = 'GP-200';
  const MIDI_CHANNEL = 0;
  const PC_MAX_MIDI = 127;
  const SLOT_MAX = 64;

  class UsbError extends Error {
    constructor(code, message) { super(message); this.name = 'UsbError'; this.code = code; }
  }

  // ------------------------------------------------------------------ trames
  /** Numero PC (0-based) d'un slot. letter = 'A'..'D' ou 0..3. */
  function slotToPc(slot, letter) {
    if (typeof letter === 'string') letter = letter.toUpperCase().charCodeAt(0) - 65;
    if (!(slot >= 1 && slot <= SLOT_MAX) || Math.floor(slot) !== slot) {
      throw new UsbError('slot', 'o slot deve ser de 1 a ' + SLOT_MAX + ', veio ' + slot);
    }
    if (!(letter >= 0 && letter <= 3) || Math.floor(letter) !== letter) {
      throw new UsbError('letter', 'a letra deve ser de A a D, veio ' + letter);
    }
    return (slot - 1) * 4 + letter;
  }

  function pcToSlotName(pc) {
    const n = Math.floor(pc / 4) + 1;
    return (n < 10 ? '0' : '') + n + '-' + 'ABCD'[pc % 4];
  }

  function nibbleEncode(data) {
    const out = new Uint8Array(data.length * 2);
    for (let i = 0; i < data.length; i++) {
      out[2 * i] = (data[i] >> 4) & 0x0F;
      out[2 * i + 1] = data[i] & 0x0F;
    }
    return out;
  }

  function buildDeviceHeader(destPc, prst) {
    const h = new Uint8Array(DEV_HDR_SIZE);
    h[2] = 0x04; h[4] = 0x01; h[6] = destPc;
    h[8] = 0x01; h[10] = 0x04; h[12] = destPc; h[14] = destPc;
    h[16] = 0x02; h[18] = 0x58; h[20] = destPc; h[22] = 0x78;
    h[24] = prst[56];
    h[28] = 0x05;
    return h;
  }

  /** .prst (1224 octets) -> payload device (1184 octets). */
  function prstToDevicePayload(prst, destPc) {
    if (prst.length !== PRST_SIZE) throw new UsbError('size', 'um .prst tem 1224 bytes, veio ' + prst.length);
    const header = buildDeviceHeader(destPc, prst);
    const body = Uint8Array.from(prst.subarray ? prst.subarray(PRST_HDR_OFFSET, PRST_DATA_END) : prst.slice(PRST_HDR_OFFSET, PRST_DATA_END));
    body[PRST_PC_OFFSET] = destPc;
    const out = new Uint8Array(header.length + body.length);
    out.set(header, 0); out.set(body, header.length);
    return out;
  }

  /** Les 7 messages SysEx (F0 ... F7) qui ecrivent un preset. */
  function buildSysexChunks(prst, destPc) {
    const payload = prstToDevicePayload(prst, destPc);
    const msgs = [];
    for (let offset = 0; offset < payload.length; offset += CHUNK_SIZE) {
      const chunk = payload.subarray(offset, Math.min(offset + CHUNK_SIZE, payload.length));
      const nib = nibbleEncode(chunk);
      const msg = new Uint8Array(SYSEX_CMD_HDR.length + 2 + nib.length + 1);
      msg.set(SYSEX_CMD_HDR, 0);
      msg[SYSEX_CMD_HDR.length] = offset & 0x7F;
      msg[SYSEX_CMD_HDR.length + 1] = offset >> 7;
      msg.set(nib, SYSEX_CMD_HDR.length + 2);
      msg[msg.length - 1] = 0xF7;
      msgs.push(msg);
    }
    return msgs;
  }

  /** Handshake (30 octets) envoye avant chaque preset. */
  function buildHandshakeSysex(destPc) {
    return Uint8Array.from([
      0xF0, 0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32,
      0x12, 0x08, 0x00, 0x00, 0x00, 0x00, 0x08, 0x01,
      0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, (destPc >> 4) & 0x0F, destPc & 0x0F, 0x00, 0x00, 0xF7,
    ]);
  }

  /** Bank Select (CC0) + Program Change pour activer un slot. */
  function selectMessages(slot, letter, channel) {
    const ch = (channel === undefined ? MIDI_CHANNEL : channel) & 0x0F;
    const pc = slotToPc(slot, letter);
    const bank = pc > PC_MAX_MIDI ? 1 : 0;
    const prog = pc > PC_MAX_MIDI ? pc - 128 : pc;
    return [Uint8Array.from([0xB0 | ch, 0, bank]), Uint8Array.from([0xC0 | ch, prog])];
  }

  // ------------------------------------------------------------------ liaison
  const defaultSleep = ms => new Promise(r => setTimeout(r, ms));

  /**
   * Liaison avec la pedale. `access` = MIDIAccess (navigateur) ou equivalent.
   *   const link = new MidiLink({ log, sleep });
   *   await link.attach(access);              // liste les ports
   *   link.select(outputId);                  // choisit la sortie (+ entree du meme nom)
   *   await link.open();                      // ouvre les ports
   *   await link.pushPreset(12, 'A', prstBytes, { onProgress });
   */
  class MidiLink {
    constructor(o) {
      o = o || {};
      this.log = o.log || (() => {});
      this.sleep = o.sleep || defaultSleep;
      this.chunkDelay = o.chunkDelay === undefined ? 25 : o.chunkDelay;   // ms entre morceaux
      this.hint = (o.hint || GP200_MIDI_NAME).toLowerCase();
      this.access = null; this.out = null; this.inp = null;
      this.rx = [];            // messages SysEx recus depuis le dernier drainage
      this.onchange = null;
      this.onnotify = null;    // (evt, raw) : notification de la pedale (bypass, patch, volume du patch, reglage en facade)
      this.onrx = null;        // (raw) : tout SysEx recu (journal)
      this.busy = false;
      this.waiters = [];       // attentes de confirmation 12/0C (voir changeEffect)
      // seen = confirmations reconnues, miss = changements d'effet sans confirmation, off = le format n'est pas reconnu : retour a l'attente fixe
      this.confirm = { seen: 0, miss: 0, off: false };
      // [Android] o.loose : reconnaissance plus tolerante du port + reassemblage des SysEx fragmentes. Faux par defaut = comportement inchange.
      this.loose = !!o.loose;
      this._frag = null;
      this._col = null;          // collecteur d'une lecture en cours (voir _ask) ; null = rien ne change dans la reception
      this._reading = false; this._rq = null;
    }

    static supported(nav) {
      nav = nav || (typeof navigator !== 'undefined' ? navigator : null);
      return !!nav && typeof nav.requestMIDIAccess === 'function';
    }

    /** Demande l'acces MIDI avec SysEx (le navigateur affiche une demande d'autorisation). */
    static async request(nav) {
      nav = nav || navigator;
      return nav.requestMIDIAccess({ sysex: true });
    }

    attach(access) {
      this.access = access;
      access.onstatechange = () => { if (this.onchange) this.onchange(); };
    }

    ports() {
      const lst = m => { const r = []; if (m) m.forEach(p => r.push({ id: p.id, name: p.name || '', state: p.state })); return r; };
      return { outputs: lst(this.access && this.access.outputs), inputs: lst(this.access && this.access.inputs) };
    }

    /** Id de la sortie qui ressemble a un GP-200, ou null. */
    findGp200() {
      const o = this.ports().outputs.filter(p => p.state !== 'disconnected');
      const hit = o.find(p => p.name.toLowerCase().indexOf(this.hint) >= 0);
      if (hit || !this.loose) return hit ? hit.id : null;
      // [Android] le nom du port vient de la chaine produit USB : on accepte « GP200 », « Valeton… », ou l'unique sortie MIDI presente
      const alt = o.find(p => /gp[\s_-]?200|valeton/i.test(p.name));
      if (alt) return alt.id;
      return o.length === 1 ? o[0].id : null;
    }

    select(outputId) {
      const outs = this.access.outputs, ins = this.access.inputs;
      this.closeInput();
      this.out = outs.get ? outs.get(outputId) : null;
      if (!this.out) throw new UsbError('noport', 'a porta MIDI da pedaleira não foi encontrada');
      // l'entree a le meme nom que la sortie (c'est elle qui porte l'ACK du handshake)
      let inp = null;
      const name = (this.out.name || '').toLowerCase();
      ins.forEach(p => { if (!inp && p.state !== 'disconnected' && (p.name || '').toLowerCase() === name) inp = p; });
      if (!inp) ins.forEach(p => { if (!inp && p.state !== 'disconnected' && (p.name || '').toLowerCase().indexOf(this.hint) >= 0 && name.indexOf(this.hint) >= 0) inp = p; });
      if (!inp && this.loose) {
        // [Android] noms d'entree et de sortie parfois differents : une seule entree presente, ou une entree qui ressemble a la pedale
        const live = []; ins.forEach(p => { if (p.state !== 'disconnected') live.push(p); });
        inp = live.find(p => /gp[\s_-]?200|valeton/i.test(p.name || '')) || (live.length === 1 ? live[0] : null);
      }
      this._frag = null;
      this.inp = inp;
    }

    async open() {
      if (!this.out) throw new UsbError('noport', 'nenhuma saída MIDI escolhida');
      try { if (this.out.open) await this.out.open(); }
      catch (e) { throw new UsbError('busy', 'não foi possível abrir a porta MIDI: ' + (e && e.message || e)); }
      this.rx = [];
      if (this.inp) {
        try {
          if (this.inp.open) await this.inp.open();
          this.inp.onmidimessage = ev => this._rxSysex(ev.data);
        } catch (e) {
          // Sans entree on travaille "en aveugle", comme le Python sans port IN.
          this.log('input_blind', String(e && e.message || e));
          this.inp = null;
        }
      }
    }

    closeInput() {
      if (this.inp) { try { this.inp.onmidimessage = null; if (this.inp.close) this.inp.close(); } catch (e) { /* rien */ } }
      this.inp = null;
      for (const w of this.waiters.slice()) w.done(false);
    }

    _rxSysex(d) {
      if (this.loose || this._col || this._frag) {
        // [Android] Chrome peut livrer un SysEx en plusieurs morceaux : on recolle jusqu'au F7 final (un message entier passe tel quel)
        if (!d || !d.length) return;
        if (d[0] === 0xF0) { this._frag = null; if (d[d.length - 1] !== 0xF7) { this._frag = Array.from(d); return; } }
        else if (this._frag) {
          if (d[0] >= 0xF8) return;                                   // temps reel intercale : on l'ignore
          if (d[0] >= 0x80 && d[0] !== 0xF7) { this._frag = null; return; }   // autre message : le SysEx est abandonne
          for (let i = 0; i < d.length; i++) this._frag.push(d[i]);
          if (this._frag.length > 4096) { this._frag = null; return; }
          if (d[d.length - 1] !== 0xF7) return;
          d = Uint8Array.from(this._frag); this._frag = null; this.log('rx_reassembled', d.length);
        } else { this._orph = (this._orph || 0) + 1; if (this._orph <= 5) this.log('rx_orphan', d.length, d[0]); return; }
      }
      if (!d || d[0] !== 0xF0) return;
      const m = Uint8Array.from(d);
      if (this._col) { let eaten = false; try { eaten = this._col(m); } catch (e) { /* rien */ } if (eaten) return; }     // reponse a une lecture : ni journal ni notification
      this.rx.push(m);
      if (this.rx.length > 64) this.rx.splice(0, this.rx.length - 64);   // en direct personne ne vide rx : on ne garde que les derniers
      if (this.onrx) { try { this.onrx(m); } catch (e) { /* rien */ } }
      if (this.onnotify) { const n = parseNotify(m) || parsePanelParam(m); if (n) { try { this.onnotify(n, m); } catch (e) { /* rien */ } } }
      const c = parseEffectConfirm(m);
      if (!c) return;
      for (const w of this.waiters.slice()) if (w.module === c.module && w.mid === c.mid && w.cat === c.cat) w.done(true);
    }

    /** Promessa que vira true assim que a pedaleira confirma (12/0C) o modelo `mid`/`cat` do bloco, e false depois de `ms`. */
    waitConfirm(moduleIdx, mid, cat, ms) {
      return new Promise(resolve => {
        const w = {
          module: moduleIdx, mid: mid & 0xFF, cat: cat & 0xFF,
          done: ok => { const i = this.waiters.indexOf(w); if (i >= 0) { this.waiters.splice(i, 1); resolve(ok); } },
        };
        this.waiters.push(w);
        this.sleep(ms).then(() => w.done(false));
      });
    }

    /**
     * Change le modele d'un slot, puis attend que la pedale l'ait charge.
     * L'audit du 04/10 (216 modeles) montre qu'elle confirme chaque changement par un SysEx 12/0C ([22] = module, [29]<<4|[30] = modele,
     * [-2] = categorie) pour tous les modeles sauf Gate 1, Volume (deja charges) et les SnapTone. On attend donc cette confirmation
     * (au lieu des 400 ms a l'aveugle) et on renvoie le changement une fois si elle ne vient pas : des parametres envoyes pendant le
     * chargement sont perdus, c'est ce qui donnait un Time parfois faux. Sans entree MIDI, ou tant que le format de confirmation n'est
     * nao reconhecido, mantem a espera fixa. Devolve { confirmed: true | false | null (nada esperado), tries }.
     *   o.alreadyLoaded : la pedale est censee avoir deja ce modele -> pas de confirmation garantie, attente courte, un seul essai.
     */
    async changeEffect(moduleIdx, mid, cat, o) {
      o = o || {};
      const fixed = o.fixedMs === undefined ? 400 : o.fixedMs;
      const settle = o.settleMs === undefined ? 150 : o.settleMs;
      const tmo = o.timeoutMs === undefined ? 600 : o.timeoutMs;
      const c = this.confirm;
      const exempt = cat === 15 || (cat === 6 && mid === 3) || (cat === 0 && mid === 27);
      if (!this.inp || c.off || exempt) {
        this.sendEffectChange(moduleIdx, mid, cat);
        await this.sleep(fixed);
        return { confirmed: null, tries: 1 };
      }
      const loaded = !!o.alreadyLoaded;
      const tries = (loaded || c.seen === 0) ? 1 : 2;      // tant qu'aucune confirmation n'a ete reconnue : un seul essai (sonde)
      const timeout = loaded ? Math.min(tmo, 250) : tmo;
      for (let t = 1; t <= tries; t++) {
        const w = this.waitConfirm(moduleIdx, mid, cat, timeout);
        this.sendEffectChange(moduleIdx, mid, cat);
        if (await w) { c.seen++; c.miss = 0; await this.sleep(settle); return { confirmed: true, tries: t }; }
        this.log('no_confirm', moduleIdx, mid, cat, t);
      }
      if (!loaded) {
        c.miss++;
        if (c.seen === 0 && c.miss >= 2) { c.off = true; this.log('confirm_off'); }   // jamais reconnue : on ne ralentit plus
      }
      return { confirmed: false, tries };
    }

    // ------------------------------------------------ lecture (pedale -> page) : LECTURE SEULE, aucune ecriture
    /** Envoie `bytes`, collecte (sans les laisser au reste de l'application) les messages que `accept` reconnait, jusqu'a ce que `done(collectes)` soit vrai. */
    _ask(bytes, accept, done, ms) {
      return new Promise((resolve, reject) => {
        const got = []; let fin = false;
        const end = err => { if (fin) return; fin = true; if (this._col === col) this._col = null; if (err) reject(err); else resolve(got); };
        const col = m => { if (fin || !accept(m)) return false; got.push(m); if (done(got)) end(); return true; };
        this._col = col;
        this.sleep(ms).then(() => { if (!fin) this.log('read_timeout', got.length, bytes[9]); end(new UsbError('timeout', "a pedaleira não respondeu")); });
        try { this._send(bytes); } catch (e) { end(e); }
      });
    }

    async _readBlock(request, sub, third, size, ms) {
      const parse = g => g.map(m => parseReadChunk(m, sub, third));
      const got = await this._ask(request, m => !!parseReadChunk(m, sub, third), g => assembleReadChunks(parse(g), size).have >= size, ms);
      const r = assembleReadChunks(parse(got), size);
      if (!r.data) throw new UsbError('badread', 'leitura incompleta ou de tamanho inesperado (' + r.have + ' bytes)');
      return r.data;
    }

    /** Numero du patch charge (0..255), lu dans le bloc « systeme ». Si la pedale ne repond pas a la lecture seule, on refait ce que fait l'editeur Valeton
     *  (ouverture de session, puis la meme lecture), puis on referme la session. */
    async _readCurrentPc(ms) {
      const sys = () => this._readBlock(buildSystemRead(), 0x4E, 0x06, SYSTEM_READ_SIZE, ms);
      let d;
      try { d = await sys(); }
      catch (e) {
        if (!e || e.code !== 'timeout') throw e;
        this.log('read_retry');      // Estudio LT: so repete a leitura ; as mensagens de sessao 0x20xx nao estao na lista
        await this.sleep(150);
        d = await sys();
      }
      const pc = d[8] | (d[9] << 8);
      if (d[9] !== 0 || pc > 255) throw new UsbError('badread', 'não consegui ler o preset atual');
      return pc;
    }

    /** Lit le patch charge sur la pedale : { pc, data (1176 octets), via: 'edit' | 'stored' }.
     *  o.pc : numero deja connu (annonce 12/08 de la pedale) ; sinon on le lit. On demande d'abord le tampon d'edition (reglages non enregistres compris),
     *  puis, s'il manque ou designe un autre patch, le patch enregistre. Necessite les ports ouverts (open()) et une entree MIDI. */
    async readCurrentPatch(o) {
      o = o || {};
      const ms = o.timeoutMs || 1500;
      return this._serial(async () => {
        this._readyToRead();
        const pc = (o.pc === undefined || o.pc === null) ? await this._readCurrentPc(ms) : o.pc;
        if (!(pc >= 0 && pc <= 255)) throw new UsbError('badread', 'número de preset inválido');
        const same = d => !!d && (d[6] | (d[7] << 8)) === pc;
        let data = null, via = 'edit';
        try { data = await this._readBlock(buildPatchRead(pc, true), 0x18, 0x09, READ_SIZE, ms); }
        catch (e) { if (!e || (e.code !== 'timeout' && e.code !== 'badread')) throw e; }
        if (!same(data)) {
          via = 'stored';
          data = await this._readBlock(buildPatchRead(pc, false), 0x18, 0x09, READ_SIZE, ms);
          if (!same(data)) throw new UsbError('badread', "a pedaleira devolveu outro preset, não o que foi pedido");
        }
        this.log('read_ok', pc, via);
        return { pc, data, via };
      });
    }

    /** Lit le patch ENREGISTRE dans l'emplacement `pc` (0..255) : 1176 octets. Lecture seule, rien n'est selectionne ni modifie sur la pedale. */
    async readStoredPatch(pc, o) {
      o = o || {};
      if (!(pc >= 0 && pc <= 255) || Math.floor(pc) !== pc) throw new UsbError('badread', 'número de preset inválido');
      return this._serial(async () => {
        this._readyToRead();
        const data = await this._readBlock(buildPatchRead(pc, false), 0x18, 0x09, READ_SIZE, o.timeoutMs || 1500);
        if ((data[6] | (data[7] << 8)) !== pc) throw new UsbError('badread', "a pedaleira devolveu outro preset, não o que foi pedido");
        return data;
      });
    }

    // ------------------------------------------------ IRs do usuario (protocolo do editor comunitario GP200_Custom_Editor)
    async _irSlotRaw(s, ms) {
      const asm = recAssembler(); let hit = null;
      await this._ask(buildIrQuery(s), m => {
        const recs = asm(m); if (!recs) return false;
        const r = recs.find(x => x.type === 0x1009 && x.value.length === 24 && (x.value[0] | (x.value[1] << 8)) === s);
        if (!r) return false; hit = parseIrSlot(r.value); return true;
      }, g => g.length > 0, ms);
      return hit;
    }
    /** Le um slot de IR (0..19) : { index, state, checksum, name }. */
    irSlot(s, o) { o = o || {}; return this._serial(async () => { this._readyToRead(); return this._irSlotRaw(s, o.timeoutMs || 1500); }); }
    /** Le os 20 slots de IR. o.onProgress(i, 20). */
    irCatalog(o) {
      o = o || {};
      return this._serial(async () => {
        this._readyToRead(); const out = [];
        for (let s = 0; s < IR_SLOTS; s++) { if (o.onProgress) o.onProgress(s, IR_SLOTS); out.push(await this._irSlotRaw(s, o.timeoutMs || 1500)); }
        return out;
      });
    }
    /** Envia um registro de IR (0x100a envio, 0x100c renomear, 0x1008 apagar) pelo comando 0x12. */
    async irSend(record, o) {
      o = o || {};
      if (this.busy) throw new UsbError('busy', 'já existe um envio em andamento');
      const frames = encodeRecords(0x12, [record]);
      this.busy = true;
      try {
        for (let i = 0; i < frames.length; i++) { this._send(frames[i]); if (o.onProgress) o.onProgress(i + 1, frames.length); await this.sleep(o.gapMs || 20); }
        await this.sleep(o.settleMs === undefined ? (frames.length > 1 ? 1000 : 200) : o.settleMs);
      } finally { this.busy = false; }
      return frames.length;
    }
    /** Ate o catalogo confirmar (state 0 e nome igual), por ate o.confirmMs. { confirmed: true | false | null (sem entrada MIDI), slot } */
    async _irConfirm(slot, ok, o) {
      if (this.blind) return { confirmed: null, slot: null };
      const t0 = Date.now(); let last = null;
      do {
        try { last = await this.irSlot(slot, { timeoutMs: 1200 }); } catch (e) { last = null; }
        if (last && ok(last)) return { confirmed: true, slot: last };
        await this.sleep(150);
      } while (Date.now() - t0 < (o.confirmMs || 3000));
      return { confirmed: false, slot: last };
    }
    async irUpload(slot, name, samples, o) {
      o = o || {};
      const rec = buildIrRecord(slot, name, samples), a = this.blind ? null : await this.irSlot(slot, { timeoutMs: 1200 }).catch(() => null);
      await this.irSend(rec, o);
      const nm = String(name).replace(/\s+$/, '');
      return prova(await this._irConfirm(slot, s => s.state === 0 && s.name === nm, o), a, nm, new DataView(rec.value.buffer).getUint32(4, true));
    }
    async irRename(slot, name, o) {
      o = o || {};
      await this.irSend(buildIrRename(slot, name), o);
      const nm = String(name).replace(/\s+$/, '');
      return this._irConfirm(slot, s => s.name === nm, o);
    }
    async irDelete(slot, o) {
      o = o || {};
      await this.irSend(buildIrDelete(slot), o);
      return this._irConfirm(slot, s => !s.name || s.state !== 0, o);
    }
    // ------------------------------------------------ capturas SnapTone (mesmo padrao dos IRs : 0x1012 consulta, 0x1013 gravar, 0x1015 renomear, 0x1008 apagar)
    async _snapSlotRaw(id, ms) {
      const asm = recAssembler(); let hit = null;
      await this._ask(buildSnapQuery(id), m => {
        const recs = asm(m); if (!recs) return false;
        const r = recs.find(x => x.type === SNAP_T_QUERY && x.value.length === 24 && (x.value[0] | (x.value[1] << 8)) === id);
        if (!r) return false; hit = parseSnapSlot(r.value); return true;
      }, g => g.length > 0, ms);
      return hit;
    }
    /** Le um slot SnapTone (ID 0..16) : { index, state, checksum, name }. */
    snapSlot(id, o) { o = o || {}; snapCheckId(id); return this._serial(async () => { this._readyToRead(); return this._snapSlotRaw(id, o.timeoutMs || 1500); }); }
    /** Le varios IDs em ordem. Diferente de irCatalog, um slot que nao responde nao interrompe a leitura : vira { error, message }
     *  (os IDs 10-16 so respondem se o patch de firmware estendeu a consulta). o.onProgress(i, n, id), o.onSlot(id, resultado). */
    snapCatalog(ids, o) {
      o = o || {};
      return this._serial(async () => {
        this._readyToRead(); const out = {};
        for (let i = 0; i < ids.length; i++) {
          if (o.onProgress) o.onProgress(i, ids.length, ids[i]);
          try { out[ids[i]] = await this._snapSlotRaw(ids[i], o.timeoutMs || 1200); }
          catch (e) { out[ids[i]] = { error: (e && e.code) || 'erro', message: e && e.message }; }
          if (o.onSlot) o.onSlot(ids[i], out[ids[i]]);
          await this.sleep(30);
        }
        return out;
      });
    }
    /** Envia um registro SnapTone pelo comando 0x12 (como irSend). Com entrada MIDI e o.ack(registro), recolhe a resposta da pedale
     *  (ex. 0x1014 depois de uma gravacao) durante o envio e ate o.ackMs depois. { frames, ack | null } */
    async snapSend(record, o) {
      o = o || {};
      if (this.busy) throw new UsbError('busy', 'já existe um envio em andamento');
      const frames = encodeRecords(0x12, [record]);
      return this._serial(async () => {
        if (!this.out || this.out.state === 'disconnected') throw new UsbError('noport', 'nenhuma saída MIDI aberta');
        this.busy = true;
        let ack = null; const asm = recAssembler();
        const col = (o.ack && this.inp) ? m => { const recs = asm(m); const r = recs && recs.find(o.ack); if (!r) return false; ack = r; return true; } : null;
        if (col) this._col = col;
        try {
          for (let i = 0; i < frames.length; i++) { this._send(frames[i]); if (o.onProgress) o.onProgress(i + 1, frames.length); await this.sleep(o.gapMs || 20); }
          if (col) { const t0 = Date.now(), wait = o.ackMs === undefined ? 3000 : o.ackMs; while (!ack && Date.now() - t0 < wait) await this.sleep(50); }
          await this.sleep(o.settleMs === undefined ? (frames.length > 1 ? 600 : 200) : o.settleMs);
        } finally { if (this._col === col) this._col = null; this.busy = false; }
        return { frames: frames.length, ack };
      });
    }
    /** Ate a consulta 0x1012 confirmar, por ate o.confirmMs. { confirmed: true | false | null (sem entrada MIDI), slot } */
    async _snapConfirm(id, ok, o) {
      if (this.blind) return { confirmed: null, slot: null };
      const t0 = Date.now(); let last = null;
      do {
        try { last = await this.snapSlot(id, { timeoutMs: 1200 }); } catch (e) { last = null; }
        if (last && ok(last)) return { confirmed: true, slot: last };
        await this.sleep(150);
      } while (Date.now() - t0 < (o.confirmMs || 3500));
      return { confirmed: false, slot: last };
    }
    async _snapOp(id, record, ackFn, ok, o) {
      o = o || {};
      const s = await this.snapSend(record, Object.assign({}, o, { ack: ackFn }));
      if (o.onPhase) o.onPhase('confirm');
      const c = await this._snapConfirm(id, ok, o);
      return { frames: s.frames, ack: s.ack, confirmed: c.confirmed, slot: c.slot, blind: this.blind };
    }
    /** Grava um blob (8192 bytes) no slot `id` : 0x1013 em 45 tramas, espera 0x1014, confere com 0x1012. */
    async snapUpload(id, name, blob, o) {
      const nm = String(name).replace(/\s+$/, ''), rec = buildSnapRecord(id, name, blob), a = this.blind ? null : await this.snapSlot(id, { timeoutMs: 1200 }).catch(() => null);
      const r = await this._snapOp(id, rec, x => x.type === SNAP_T_ACK && x.value[0] === id, s => s.state === 0 && s.name === nm, o);
      r.ackOk = r.ack ? snapAckOk(r.ack.value) : null; prova(r, a, nm, -1); if (r.confirmed && r.ackOk) r.prova = true;
      return r;
    }
    async snapRename(id, name, o) {
      const nm = String(name).replace(/\s+$/, '');
      return this._snapOp(id, buildSnapRename(id, name), x => x.type === SNAP_T_RENAME, s => s.name === nm, Object.assign({ ackMs: 1200 }, o || {}));
    }
    async snapDelete(id, o) {
      return this._snapOp(id, buildSnapDelete(id), x => x.type === SNAP_T_SUB, s => !s.name || s.state !== 0, Object.assign({ ackMs: 1200 }, o || {}));
    }
    // ------------------------------------------------ NAM ao vivo (IDs USB 0x40-0x5F ; so o firmware ANLX NAM6 responde)
    async _namSlotRaw(slot, ms) {
      const asm = recAssembler(), id = NAM_ID0 + slot; let hit = null;
      await this._ask(buildNamQuery(slot), m => {
        const recs = asm(m); if (!recs) return false;
        const r = recs.find(x => x.type === 0x1012 && x.value.length === 24 && (x.value[0] | (x.value[1] << 8)) === id);
        if (!r) return false; hit = parseSnapSlot(r.value); hit.index = slot; return true;
      }, g => g.length > 0, ms);
      return hit;
    }
    namSlot(slot, o) { o = o || {}; namCheckSlot(slot); return this._serial(async () => { this._readyToRead(); return this._namSlotRaw(slot, o.timeoutMs || 1500); }); }
    /** Le os 32 slots. Se o primeiro nao responder, o firmware nao tem NAM ao vivo : erro 'nonam', sem insistir nos outros. */
    namCatalog(o) {
      o = o || {};
      return this._serial(async () => {
        this._readyToRead(); const out = [];
        for (let i = 0; i < NAM_SLOTS; i++) {
          try { out[i] = await this._namSlotRaw(i, o.timeoutMs || 1200); }
          catch (e) { if (i === 0) throw new UsbError('nonam', 'este firmware não responde a NAM ao vivo'); out[i] = { index: i, error: (e && e.code) || 'erro' }; }
          if (o.onProgress) o.onProgress(i + 1, NAM_SLOTS);
          await this.sleep(20);
        }
        return out;
      });
    }
    async _namOp(slot, record, ackFn, ok, o) {
      o = o || {};
      if (this.blind) throw new UsbError('noread', 'sem entrada MIDI: não dá para conferir a gravação');
      try { await this.namSlot(slot, { timeoutMs: 1500 }); } catch (e) { throw new UsbError('nonam', 'este firmware não responde a NAM ao vivo; nada foi enviado'); }
      const s = await this.snapSend(record, Object.assign({}, o, { ack: ackFn }));
      if (o.onPhase) o.onPhase('confirm');
      const t0 = Date.now(); let last = null, confirmed = false;
      do {
        try { last = await this.namSlot(slot, { timeoutMs: 1200 }); } catch (e) { last = null; }
        if (last && ok(last)) { confirmed = true; break; }
        await this.sleep(150);
      } while (Date.now() - t0 < (o.confirmMs || 3500));
      return { frames: s.frames, ack: s.ack, confirmed, slot: last };
    }
    async namUpload(slot, name, rec, o) {
      const nm = String(name).replace(/\s+$/, ''), r0 = buildNamRecord(slot, nm, rec, o && o.extra);
      const crc = new DataView(rec.buffer, rec.byteOffset, rec.byteLength).getUint32(8, true);
      const r = await this._namOp(slot, r0, x => x.type === 0x1014 && x.value[0] === NAM_ID0 + slot, s => s.state === 0 && s.name === nm && s.checksum === crc, o);
      r.ackOk = r.ack ? r.ack.value[2] === 1 : null; return r;
    }
    async namRename(slot, name, o) { const nm = String(name).replace(/\s+$/, ''); return this._namOp(slot, buildNamRename(slot, nm), null, s => s.state === 0 && s.name === nm, o); }
    async namDelete(slot, o) { return this._namOp(slot, buildNamDelete(slot), x => x.type === 0x1008, s => s.state !== 0, Object.assign({ ackMs: 1200 }, o || {})); }

    /** Les lectures se font l'une apres l'autre (un seul collecteur de reponses a la fois) : celle-ci attend la fin de la precedente. */
    async _serial(fn) {
      const prev = this._rq || Promise.resolve();
      let release; this._rq = new Promise(r => { release = r; });
      await prev;
      this._reading = true;
      try { return await fn(); } finally { this._reading = false; release(); }
    }
    _readyToRead() {
      if (!this.out || this.out.state === 'disconnected') throw new UsbError('noport', 'nenhuma saída MIDI aberta');
      if (!this.inp) throw new UsbError('noread', "sem entrada MIDI: não dá para ler");
    }

    async close() {
      this.closeInput();
      if (this.out && this.out.close) { try { await this.out.close(); } catch (e) { /* rien */ } }
      this.out = null;
    }

    get blind() { return !this.inp; }

    _send(bytes) {
      if (!this.out || this.out.state === 'disconnected') throw new UsbError('gone', 'a pedaleira foi desligada do cabo');
      if (!this.guard) throw new UsbError('guard', 'envio sem porteiro');      // Estudio LT: nada sai sem passar por guard.js
      this.guard.check(bytes);
      this.out.send(Array.from(bytes));
    }

    /**
     * Ecrit un .prst dans un slot (= write_preset du Python).
     * onProgress(step, total, label) : 0 = handshake, 1..N = morceaux, N+1 = fin.
     * Renvoie {ack, attempts, blind}.
     */
    async writePreset(slot, letter, prst, o) {
      o = o || {};
      if (this.busy) throw new UsbError('busy', 'já existe um envio em andamento');
      const destPc = slotToPc(slot, letter);
      const chunks = buildSysexChunks(prst, destPc);   // valide aussi la taille
      const total = chunks.length;
      const progress = o.onProgress || (() => {});
      this.busy = true;
      try {
        progress(0, total, 'handshake');
        this.rx = [];
        let hsOk = false, attempts = 0;
        for (let attempt = 0; attempt < 5; attempt++) {
          attempts = attempt + 1;
          this._send(buildHandshakeSysex(destPc));
          this.log('handshake', attempts);
          await this.sleep(100);
          if (this.inp) {
            // meme critere que le Python : un SysEx d'au moins 20 octets de donnees
            const got = this.rx.splice(0, this.rx.length);
            if (got.some(m => m.length - 2 >= 20)) { hsOk = true; }
          } else if (attempt >= 1) {
            hsOk = true;                      // aucun MIDI IN : 2 envois minimum puis on tente
          }
          if (hsOk) break;
        }
        if (!hsOk) this.log('no_ack');
        await this.sleep(50);
        for (let i = 0; i < total; i++) {
          progress(i + 1, total, 'chunk ' + (i + 1) + '/' + total);
          this._send(chunks[i]);
          if (i < total - 1 && this.chunkDelay > 0) await this.sleep(this.chunkDelay);
        }
        await this.sleep(100);               // laisse la pedale finir (flush_input du Python)
        this.rx = [];
        progress(total + 1, total, 'done');
        return { ack: hsOk && !this.blind, attempts, blind: this.blind, pc: destPc };
      } finally {
        this.busy = false;
      }
    }

    /** Parametre en temps reel (sans ecriture ni coupure du son). */
    sendParam(moduleIdx, paramIdx, value, prst) {
      this._send(buildParamUpdateMsg(moduleIdx, paramIdx, value, prst));
      return true;
    }

    /** Change le modele d'un slot (a faire suivre de ~400 ms d'attente, puis des parametres). */
    sendEffectChange(moduleIdx, mid, cat) {
      this._send(buildEffectChangeMsg(moduleIdx, mid, cat));
      return true;
    }

    /** Bypass d'un slot. */
    sendBypass(moduleIdx, active) {
      this._send(buildBypassMsg(moduleIdx, active));
      return true;
    }

    /** Patch volume en temps reel. */
    sendPatchVol(vol) {
      this._send(buildPatchVolMsg(vol));
      return true;
    }

    /** Active un slot (Bank Select + Program Change). */
    selectPreset(slot, letter, channel) {
      for (const m of selectMessages(slot, letter, channel)) this._send(m);
      return slotToPc(slot, letter);
    }

    /** write + pause + select (= push_preset du Python). */
    async pushPreset(slot, letter, prst, o) {
      o = o || {};
      const r = await this.writePreset(slot, letter, prst, o);
      if (o.activate !== false) {
        await this.sleep(o.delayAfterWrite === undefined ? 350 : o.delayAfterWrite);
        this.selectPreset(slot, letter, o.channel);
      }
      return r;
    }
  }

  // ------------------------------------------- mises a jour temps reel (sans ecriture)
  // Port de build_param_update_msg / send_patch_vol_update (gp200_usb.py) : utilises par
  // l'harmonisation de volume pour regler l'ampli / le patch volume sans couper le son.
  const REC_MAGIC = [0x14, 0x00, 0x44, 0x00];
  const RECORD_SIZE = 72;
  const PARAM_UPDATE_HEADER = [
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
    0x05, 0x00, 0x00, 0x00,
    0x0C, 0x00, 0x00, 0x00,
  ];

  function findMagic(d) {
    outer: for (let i = 0; i + 4 <= d.length; i++) {
      for (let k = 0; k < 4; k++) if (d[i + k] !== REC_MAGIC[k]) continue outer;
      return i;
    }
    return -1;
  }

  /** float32 little-endian -> 8 octets "nibble" (quartet de poids fort d'abord). */
  function nibbleEncodeFloat(value) {
    const dv = new DataView(new ArrayBuffer(4));
    dv.setFloat32(0, Number(value), true);
    const out = [];
    for (let i = 0; i < 4; i++) { const b = dv.getUint8(i); out.push((b >> 4) & 0x0F, b & 0x0F); }
    return out;
  }

  /** Message de mise a jour d'un parametre (62 octets, cmd 0x18). prst = .prst courant. */
  function buildParamUpdateMsg(moduleIdx, paramIdx, value, prst, rec0) {
    let typeMeta;
    if (moduleIdx === 5) typeMeta = [0x03, 0x0E, 0x04, 0x00];          // CAB
    else if (moduleIdx === 6) typeMeta = [0x03, 0x00, 0x04, 0x00];     // EQ
    else typeMeta = [0x07, 0x06, 0x00, 0x00];
    if (rec0 === undefined || rec0 === null) rec0 = findMagic(prst);
    const blk = rec0 + moduleIdx * RECORD_SIZE;
    const b812 = prst.length > blk + 12 ? Array.from(prst.slice(blk + 8, blk + 12)) : [0, 0, 0, 0];
    const b8 = [];
    for (const b of b812) b8.push((b >> 4) & 0x0F, b & 0x0F);
    const msg = [0xF0, 0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32, 0x12, 0x18]
      .concat(PARAM_UPDATE_HEADER, [moduleIdx & 0xFF, 0x00, paramIdx & 0xFF], typeMeta, b8, nibbleEncodeFloat(value), [0xF7]);
    if (msg.length !== 62) throw new Error('tamanho inválido: ' + msg.length);
    return Uint8Array.from(msg);
  }

  /** Message de patch volume en temps reel (cmd 0x12/0x10, 46 octets). */
  function buildPatchVolMsg(patchVol) {
    const vol = Math.max(0, Math.min(100, Math.trunc(patchVol)));
    return Uint8Array.from([
      0xF0, 0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32,
      0x12, 0x10,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x01, 0x00, 0x00, 0x00,
      0x06, 0x00, 0x00, 0x00,
      0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      (vol >> 4) & 0x0F, vol & 0x0F,
      0x00, 0x00,
      0xF7,
    ]);
  }

  /** Changement de modele d'un slot (cmd 0x12/0x14, 54 octets) : ouvre le contexte d'edition. */
  function buildEffectChangeMsg(blockIdx, mid, cat) {
    const variant = mid & 0xFF;
    return Uint8Array.from([
      0xF0, 0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32,
      0x12, 0x14,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x04, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x01, 0x06,
      0x00, 0x00, 0x00,
      0x08,
      0x00, 0x00, 0x00,
      blockIdx & 0x0F,
      0x00, 0x00,
      0x07, 0x06, 0x00, 0x02,
      (variant >> 4) & 0x0F, variant & 0x0F,
      0x00, 0x00, 0x00, 0x00, 0x00,
      cat & 0xFF,
      0xF7,
    ]);
  }

  /** Confirmation de changement d'effet envoyee par la pedale (12/0C) -> {module, mid, cat} ou null. Les 204 modeles confirmes par l'audit
   *  du 04/10 sont lus ainsi : [22] = module, [29]<<4|[30] = modele, [-2] = categorie. */
  function parseEffectConfirm(b) {
    if (!b || b.length < 32 || b[0] !== 0xF0 || b[b.length - 1] !== 0xF7) return null;
    for (let i = 0; i < NUX_ID.length; i++) if (b[1 + i] !== NUX_ID[i]) return null;
    if (b[8] !== 0x12 || b[9] !== 0x0C) return null;
    if (b[29] > 0x0F || b[30] > 0x0F) return null;
    return { module: b[22], mid: (b[29] << 4) | b[30], cat: b[b.length - 2] };
  }

  const _TAIL_FS = [0x03, 0x0D, 0x08, 0x00], _TAIL_PANEL = [0x00, 0x00, 0x00, 0x00];
  const _tailIs = (b, i, t) => t[0] === b[i] && t[1] === b[i + 1] && t[2] === b[i + 2] && t[3] === b[i + 3];
  const _isNux = b => { for (let i = 0; i < NUX_ID.length; i++) if (b[1 + i] !== NUX_ID[i]) return false; return true; };

  /** Notification de la pedale (12/08, 30 octets) = parse_notify du Python.
   *  -> {kind:'bypass', module, on, source:'fs'|'panel'} | {kind:'patch', pc} | {kind:'patchvol', v} | null */
  function parseNotify(b) {
    if (!b || b.length !== 30 || b[0] !== 0xF0 || !_isNux(b) || b[8] !== 0x12 || b[9] !== 0x08 || b[18] !== 0x04) return null;
    if (b[13] === 0x01 && b[14] === 0x05 && b[22] >= 0 && b[22] <= 10 && (b[24] === 0 || b[24] === 1) && (_tailIs(b, 25, _TAIL_FS) || _tailIs(b, 25, _TAIL_PANEL))) {
      return { kind: 'bypass', module: b[22], on: b[24] === 1, source: _tailIs(b, 25, _TAIL_FS) ? 'fs' : 'panel' };
    }
    if (b[13] === 0x00 && b[14] === 0x06 && b[15] === 0x00 && b[25] <= 0x0F && b[26] <= 0x0F && ((b[25] << 4) | b[26]) <= 100) {
      return { kind: 'patchvol', v: (b[25] << 4) | b[26] };
    }
    if (b[13] === 0x00 && b[14] === 0x08 && b[15] === 0x01 && b[25] <= 0x0F && b[26] <= 0x0F) {
      const pc = (b[25] << 4) | b[26];
      if (pc <= 255) return { kind: 'patch', pc };
    }
    return null;
  }

  /** Reglage tourne en facade (12/10, 46 octets, pedale -> PC) = un 12/18 ampute de 16 octets (confirme sur la pedale le 4/10/2026 :
   *  112 trames, 16 series, 0 discordance). [14]=05, [18]=0C, [22]=module (0 PRE ... 10 VOL), [24]=slot du parametre (meme numerotation que
   *  le [40] du 12/18), [37..44]=valeur (float32 LE en nibbles, hi d'abord ; valeur de l'ecran, sans conversion). [25..28] = residus de
   *  tampon variables et [29..36] : jamais verifies. Debit ~10 trames/s : seule la derniere valeur compte.
   *  -> {kind:'panel', module, param, value} | null (= parsePanelParam ; Python : parse_panel_param). */
  function parsePanelParam(b) {
    if (!b || b.length !== 46 || b[0] !== 0xF0 || !_isNux(b) || b[8] !== 0x12 || b[9] !== 0x10 || b[14] !== 0x05 || b[18] !== 0x0C) return null;
    if (b[22] > 10 || b[24] > 14) return null;
    const dv = new DataView(new ArrayBuffer(4));
    for (let i = 0; i < 4; i++) { const hi = b[37 + 2 * i], lo = b[38 + 2 * i]; if (hi > 0x0F || lo > 0x0F) return null; dv.setUint8(i, (hi << 4) | lo); }
    const value = dv.getFloat32(0, true);
    if (!Number.isFinite(value)) return null;
    return { kind: 'panel', module: b[22], param: b[24], value };
  }

  // ---- lecture d'un patch (requetes de l'editeur Valeton, relevees sur une capture USB ; reponses 12/xx en nibbles, octet haut d'abord)
  const READ_SIZE = 1176, SYSTEM_READ_SIZE = 846;
  /** 11/04 ... 06 01 : bloc « systeme » (846 octets decodes, dont le numero du patch charge en [8..9], petit-boutiste). */
  const buildSystemRead = () => Uint8Array.from([0xF0].concat(NUX_ID, [0x11, 0x04, 0, 0, 0, 0, 0x06, 0x01, 0, 0, 0, 0, 0, 0xF7]));
  /** 11/04 ... kind 02 : kind 01 = ouverture de session de l'editeur, 02 = fermeture (utilises seulement si la pedale ne repond pas a la lecture seule). */
  const buildSessionMsg = kind => Uint8Array.from([0xF0].concat(NUX_ID, [0x11, 0x04, 0, 0, 0, 0, kind & 0xFF, 0x02, 0, 0, 0, 0, 0, 0xF7]));
  const buildEditorOpen = () => Uint8Array.from([0xF0].concat(NUX_ID, [0x11, 0x12, 0, 0, 0, 0xF7]));
  /** 11/10 : patch `pc` (0..255) tel qu'enregistre, ou (edit = true) tampon d'edition du patch `pc` = etat actuel, reglages non enregistres compris. */
  function buildPatchRead(pc, edit) {
    const hi = (pc >> 4) & 0x0F, lo = pc & 0x0F, F = 0x0F;
    return Uint8Array.from([0xF0].concat(NUX_ID, [0x11, 0x10, 0, 0, 0, 0, 0, 0, 0, 0, 0x04, 0, 0, 0, edit ? 0 : 1, 0, 0, hi, lo, 0, 0, 0, 0x01, 0, 0, 0,
      0x04, 0, 0], edit ? [F, F, F, F] : [hi, lo, 0, 0], [hi, lo, 0, 0, 0xF7]));
  }
  /** Morceau d'une reponse 12/<sub>/<third> -> { off (octets decodes), data } ou null si ce n'est pas un morceau bien forme. Les 12/18 de 62 octets (3e octet 00) n'en sont pas. */
  function parseReadChunk(b, sub, third) {
    if (!b || b.length < 16 || b[0] !== 0xF0 || b[b.length - 1] !== 0xF7 || !_isNux(b) || b[8] !== 0x12 || b[9] !== sub || b[10] !== third) return null;
    const n = b.length - 14;
    if (n < 2 || (n & 1)) return null;
    const data = new Uint8Array(n >> 1);
    for (let i = 0; i < data.length; i++) {
      const hi = b[13 + 2 * i], lo = b[14 + 2 * i];
      if (hi > 0x0F || lo > 0x0F) return null;
      data[i] = (hi << 4) | lo;
    }
    return { off: b[11] | (b[12] << 7), data };
  }
  /** Recolle des morceaux (dans n'importe quel ordre, doublons permis) : { data (taille exacte) | null, have (octets contigus depuis 0) }. */
  function assembleReadChunks(chunks, size) {
    const cs = chunks.filter(Boolean).sort((a, b) => a.off - b.off);
    const out = new Uint8Array(Math.max(size, 0));
    let have = 0, over = false;
    for (const c of cs) {
      if (c.off > have) break;
      for (let i = 0; i < c.data.length; i++) { if (c.off + i < size) out[c.off + i] = c.data[i]; else over = true; }
      have = Math.max(have, c.off + c.data.length);
    }
    return { data: have === size && !over ? out : null, have };
  }

  /** Bypass ON/OFF d'un slot (30 octets). */
  function buildBypassMsg(moduleIdx, active) {
    return Uint8Array.from([
      0xF0, 0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32,
      0x12, 0x08, 0x00, 0x00, 0x00, 0x01, 0x05, 0x00,
      0x00, 0x00, 0x04, 0x00, 0x00, 0x00,
      moduleIdx & 0xFF,
      0x00,
      active ? 0x01 : 0x00,
      0x03, 0x0D, 0x08, 0x00, 0xF7,
    ]);
  }

  // ---- registros TLV (comandos 0x11 leitura / 0x12 escrita), mesmo formato do editor comunitario GP200_Custom_Editor (GPL-3) :
  //      F0 "!%~GP-2" cmd totLo totHi offLo offHi <payload em nibbles, alto primeiro> F7, payload = [tipo u16][tam u16][valor]..., 183 bytes por trama
  function encodeRecords(cmd, records) {
    let n = 0; for (const r of records) n += 4 + r.value.length;
    if (n < 1 || n > 16383) throw new UsbError('size', 'mensagem de tamanho inválido');
    const p = new Uint8Array(n); let at = 0;
    for (const r of records) { p[at] = r.type & 255; p[at + 1] = r.type >> 8; p[at + 2] = r.value.length & 255; p[at + 3] = r.value.length >> 8; p.set(r.value, at + 4); at += 4 + r.value.length; }
    const frames = [];
    for (let off = 0; off < n; off += 183) {
      const c = Math.min(183, n - off), f = new Uint8Array(14 + 2 * c);
      f[0] = 0xF0; f.set(NUX_ID, 1); f[8] = cmd; f[9] = n & 127; f[10] = n >> 7; f[11] = off & 127; f[12] = off >> 7;
      for (let i = 0; i < c; i++) { f[13 + 2 * i] = p[off + i] >> 4; f[14 + 2 * i] = p[off + i] & 15; }
      f[f.length - 1] = 0xF7; frames.push(f);
    }
    return frames;
  }
  function decodeRecFrame(m) {
    if (!m || m.length < 14 || m[0] !== 0xF0 || m[m.length - 1] !== 0xF7 || !_isNux(m) || (m.length - 14) % 2) return null;
    for (let i = 8; i < 13; i++) if (m[i] > 127) return null;
    const payload = new Uint8Array((m.length - 14) / 2);
    for (let i = 0; i < payload.length; i++) { const hi = m[13 + 2 * i], lo = m[14 + 2 * i]; if (hi > 15 || lo > 15) return null; payload[i] = hi * 16 + lo; }
    const total = m[9] + 128 * m[10], offset = m[11] + 128 * m[12];
    if (offset + payload.length > total) return null;
    return { cmd: m[8], total, offset, payload };
  }
  function parseRecords(p) {
    const out = []; let at = 0;
    while (at < p.length) { if (p.length - at < 4) return null; const type = p[at] | (p[at + 1] << 8), sz = p[at + 2] | (p[at + 3] << 8); at += 4; if (sz > p.length - at) return null; out.push({ type, value: p.slice(at, at + sz) }); at += sz; }
    return out;
  }
  /** Recolhe tramas na ordem; devolve a lista de registros quando uma mensagem fica completa, senao null. */
  function recAssembler() {
    let parts = [], exp = 0;
    return m => {
      const f = decodeRecFrame(m); if (!f) return null;
      if (f.offset === 0) { parts = []; exp = 0; }
      if (f.offset !== exp) { parts = []; exp = 0; return null; }
      parts.push(f.payload); exp += f.payload.length;
      if (exp !== f.total) return null;
      const all = new Uint8Array(exp); let at = 0; for (const x of parts) { all.set(x, at); at += x.length; }
      parts = []; exp = 0;
      return parseRecords(all);
    };
  }
  /** O nome igual so prova a gravacao quando antes era outro. Regravar com o mesmo nome precisa de outra prova: a soma do IR ou a resposta da pedaleira.
   *  a = o slot antes do envio. r.prova: true = gravou com certeza ; false = o nome bate, mas ja batia antes. */
  function prova(r, a, nm, sum) {
    const n = r.slot && r.slot.checksum;
    r.prova = !!(r.confirmed && a && (a.state !== 0 || a.name !== nm || (n && sum >= 0 && (n === sum || n !== a.checksum))));
    return r;
  }
  // ---- IRs do usuario : 20 slots, 1024 amostras int32 (PCM24 com sinal estendido) a 44,1 kHz
  const IR_SLOTS = 20, IR_LEN = 1024;
  function irLabel(name) {
    const s = String(name || '').replace(/\s+$/, '');
    if (s.length < 1 || s.length > 16 || /[^\x20-\x7E]/.test(s)) throw new UsbError('name', 'nome do IR: 1 a 16 caracteres ASCII');
    const b = new Uint8Array(16); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b;
  }
  function irCheckSlot(s) { if (!(s >= 0 && s < IR_SLOTS) || Math.floor(s) !== s) throw new UsbError('slot', 'slot de IR deve ser 0-19'); }
  /** Registro 0x100a (4120 bytes) : u16 slot, u32 soma dos bytes das amostras, nome[16] em 8, amostras int32 LE a partir de 24. */
  function buildIrRecord(slot, name, samples) {
    irCheckSlot(slot);
    const v = new Uint8Array(24 + 4 * IR_LEN), dv = new DataView(v.buffer);
    dv.setUint16(0, slot, true); v.set(irLabel(name), 8);
    const n = Math.min(IR_LEN, samples.length);
    for (let i = 0; i < n; i++) dv.setInt32(24 + 4 * i, samples[i] | 0, true);
    let sum = 0; for (let i = 24; i < v.length; i++) sum += v[i];
    dv.setUint32(4, sum >>> 0, true);
    return { type: 0x100a, value: v };
  }
  function buildIrRename(slot, name) { irCheckSlot(slot); const v = new Uint8Array(20); v[0] = slot; v.set(irLabel(name), 4); return { type: 0x100c, value: v }; }
  function buildIrDelete(slot) { irCheckSlot(slot); return { type: 0x1008, value: Uint8Array.from([23, 0, slot, 0]) }; }
  function buildIrQuery(slot) { irCheckSlot(slot); const v = new Uint8Array(24); v[0] = slot; v[2] = 1; return encodeRecords(0x11, [{ type: 0x1009, value: v }])[0]; }
  function parseIrSlot(v) {
    const dv = new DataView(v.buffer, v.byteOffset, v.byteLength); let name = '';
    for (let i = 8; i < 24 && v[i]; i++) name += String.fromCharCode(v[i]);
    return { index: dv.getUint16(0, true), state: dv.getUint16(2, true), checksum: dv.getUint32(4, true), name: name.replace(/\s+$/, '') };
  }

  // ---- Capturas SnapTone : 17 slots de armazenamento, IDs 0-16 (o app e o XML oficiais nao mostram o mapa todo, por isso fica fixo aqui) :
  //      AMP SnapTone 1-5 = IDs 0-4 ; AMP SnapTone 6-12 = IDs 10-16 (patch de firmware do usuario) ; DST SnapTone 1-5 = IDs 5-9 (armazenamento proprio).
  //      Codigo do modelo no preset = 0x0F000000 | ID (algorithm.xml do app Valeton : 251658240 + ID ; cat 15 = SnapTone, ver changeEffect).
  //      Registros (mesmo formato TLV dos IRs, comando 0x12) : 0x1013 gravar (resposta 0x1014), 0x1012 consulta (comando 0x11),
  //      0x1015 renomear, 0x1008 [41, 0, id, 0] apagar. Blob da captura : 8192 bytes (biquad -> FIR A -> saturacao -> biquad -> FIR B).
  const SNAP_MAX_ID = 9, SNAP_BLOB = 0x2000, SNAP_DATA_OFF = 0x88, SNAP_MAX_FLOATS = (0x2000 - 0x88) / 4, SNAP_MAX_TAPS = 1024;  // 2014 floats
  const SNAP_T_QUERY = 0x1012, SNAP_T_WRITE = 0x1013, SNAP_T_ACK = 0x1014, SNAP_T_RENAME = 0x1015, SNAP_T_SUB = 0x1008, SNAP_SUB_DELETE = 41;
  const SNAP_IDENTITY_BQ = [1, 0, 0, 0, 0];
  function snapCheckId(id) { if (!(id >= 0 && id <= SNAP_MAX_ID) || Math.floor(id) !== id) throw new UsbError('slot', 'ID de SnapTone deve ser 0-' + SNAP_MAX_ID); }
  function snapLabel(name) {
    const s = String(name || '').replace(/\s+$/, '');
    if (s.length < 1 || s.length > 16 || /[^\x20-\x7E]/.test(s)) throw new UsbError('name', 'nome da captura: 1 a 16 caracteres ASCII');
    const b = new Uint8Array(16); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b;
  }
  function snapCoeffs(arr, n, what) {
    if (!arr || arr.length !== n) throw new UsbError('blob', what + ': precisa de ' + n + ' valores');
    for (const v of arr) if (!Number.isFinite(v)) throw new UsbError('blob', what + ': valor não finito');
  }
  /** Blob de 8192 bytes (mesmo layout de snaptone_format.build_blob) : FIR A no offset 0, FIR B logo depois. */
  function buildSnapBlob(o) {
    o = o || {};
    const pre = o.pre || SNAP_IDENTITY_BQ, post = o.post || SNAP_IDENTITY_BQ, nl = o.nl || [100, 100, 0.01, 0.01];
    const firA = Array.from(o.firA || [1]), firB = Array.from(o.firB || [1]);
    snapCoeffs(pre, 5, 'biquad pre'); snapCoeffs(post, 5, 'biquad pos'); snapCoeffs(nl, 4, 'nao-linearidade');
    if (firA.length < 1 || firA.length > SNAP_MAX_TAPS) throw new UsbError('blob', 'FIR A precisa de 1..1024 taps');
    if (firB.length < 1 || firB.length > SNAP_MAX_TAPS) throw new UsbError('blob', 'FIR B precisa de 1..1024 taps');
    if (firA.length + firB.length > SNAP_MAX_FLOATS) throw new UsbError('blob', 'FIR A + FIR B > 2014 taps (limite de 8 KB)');
    for (const v of firA.concat(firB)) if (!Number.isFinite(v)) throw new UsbError('blob', 'tap de FIR não finito');
    const b = new Uint8Array(SNAP_BLOB), dv = new DataView(b.buffer);
    pre.forEach((c, i) => dv.setFloat64(0x18 + 8 * i, c, true));
    post.forEach((c, i) => dv.setFloat64(0x40 + 8 * i, c, true));
    nl.forEach((c, i) => dv.setFloat32(0x68 + 4 * i, c, true));
    const offA = 0, offB = firA.length;
    dv.setUint32(0x78, offA, true); dv.setUint32(0x7C, firA.length, true);
    dv.setUint32(0x80, offB, true); dv.setUint32(0x84, firB.length, true);
    firA.forEach((c, i) => dv.setFloat32(SNAP_DATA_OFF + 4 * (offA + i), c, true));
    firB.forEach((c, i) => dv.setFloat32(SNAP_DATA_OFF + 4 * (offB + i), c, true));
    return b;
  }
  /** Poe a captura no formato .clo da GP-200: FIR A com 128 posicoes, FIR B com 1024, cabecalho VTSI e CRC16. */
  function snapToClo(b) {
    const r = inspectSnapBlob(b); if (!r.ok) throw new UsbError('blob', 'captura recusada: ' + r.errors.join('; '));
    if (r.lenA > 128) throw new UsbError('blob', 'FIR A com mais de 128 taps não cabe no formato da GP-200');
    const o = new Uint8Array(SNAP_BLOB), d = new DataView(o.buffer), s = new DataView(b.buffer, b.byteOffset, b.byteLength);
    o.set([0x56, 0x54, 0x53, 0x49]); d.setUint32(4, 0x1288, true); d.setUint32(0x14, 0x1200, true); o.set(b.subarray(0x18, 0x78), 0x18);
    d.setUint32(0x7C, 128, true); d.setUint32(0x80, 128, true); d.setUint32(0x84, 1024, true);
    for (let i = 0; i < r.lenA; i++) d.setFloat32(SNAP_DATA_OFF + 4 * i, s.getFloat32(SNAP_DATA_OFF + 4 * (r.offA + i), true), true);
    for (let i = 0; i < r.lenB; i++) d.setFloat32(SNAP_DATA_OFF + 4 * (128 + i), s.getFloat32(SNAP_DATA_OFF + 4 * (r.offB + i), true), true);
    let c = 0xFFFF; for (let i = 12; i < 0x1288; i++) { c ^= o[i]; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xA001 : c >>> 1; } d.setUint16(8, c, false);
    return o;
  }
  /** Verificacoes do firmware (snaptone_format.parse_blob) + verificacoes de seguranca. Nunca lanca. */
  function inspectSnapBlob(b) {
    const r = { ok: false, plays: false, errors: [], warnings: [] };
    if (!b || b.length !== SNAP_BLOB) { r.errors.push('o blob precisa ter exatamente 8192 bytes'); return r; }
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const f64 = o => [0, 1, 2, 3, 4].map(i => dv.getFloat64(o + 8 * i, true));
    r.pre = f64(0x18); r.post = f64(0x40);
    r.nl = [0, 1, 2, 3].map(i => dv.getFloat32(0x68 + 4 * i, true));
    r.offA = dv.getUint32(0x78, true); r.lenA = dv.getUint32(0x7C, true);
    r.offB = dv.getUint32(0x80, true); r.lenB = dv.getUint32(0x84, true);
    r.b12 = b[0x12]; r.b13 = b[0x13];
    if (r.b12 !== 0 || r.b13 !== 0) r.errors.push('bytes +0x12/+0x13 precisam ser 0 (senao o slot fica mudo)');
    if (r.lenA < 1) r.errors.push('lenA = 0 (slot ficaria mudo)');
    if (r.lenA > SNAP_MAX_TAPS) r.errors.push('lenA > 1024: estouraria a RAM do módulo (BLOQUEADO)');
    if (r.lenB < 1) r.errors.push('lenB = 0 (slot ficaria mudo)');
    if (r.lenB > SNAP_MAX_TAPS) r.errors.push('lenB > 1024 (o firmware cortaria; não enviado)');
    if (r.offA + r.lenA > SNAP_MAX_FLOATS) r.errors.push('FIR A passa do fim do blob');
    if (r.offB + Math.min(r.lenB, SNAP_MAX_TAPS) > SNAP_MAX_FLOATS) r.errors.push('FIR B passa do fim do blob');
    for (const v of r.pre.concat(r.post, r.nl)) if (!Number.isFinite(v)) { r.errors.push('coeficiente não finito (NaN/Inf)'); break; }
    if (!r.errors.length) {
      const taps = (off, n) => { for (let i = 0; i < n; i++) if (!Number.isFinite(dv.getFloat32(SNAP_DATA_OFF + 4 * (off + i), true))) return false; return true; };
      if (!taps(r.offA, r.lenA) || !taps(r.offB, r.lenB)) r.errors.push('tap de FIR não finito');
      const stable = c => Math.abs(c[4]) < 1 && Math.abs(c[3]) < 1 + c[4];
      if (!stable(r.pre)) r.errors.push('biquad pre instável');
      if (!stable(r.post)) r.errors.push('biquad pos instável');
      const Ap = r.nl[0], An = r.nl[1], kp = r.nl[2], kn = r.nl[3];
      if (!(Ap > 0 && An > 0 && kp > 0 && kn > 0)) r.warnings.push('parametros da saturacao <= 0 (pode inverter/mutar)');
      if (Ap * kp > 8 || An * kn > 8) r.warnings.push('ganho de pequeno sinal da saturacao > 8x (+18 dB)');
    }
    r.plays = r.lenA !== 0 && r.lenB !== 0 && r.b12 === 0 && r.b13 === 0;
    r.ok = r.errors.length === 0;
    return r;
  }
  function snapByteSum(b) { let s = 0; for (let i = 0; i < b.length; i++) s += b[i]; return s >>> 0; }
  /** Captura "quase transparente" do autoteste de snaptone_format : biquads identidade, FIRs de 1 tap, saturacao muito suave (inclinacao 1 em 0). */
  function snapTransparentBlob() { return buildSnapBlob({ pre: SNAP_IDENTITY_BQ, firA: [1], nl: [100, 100, 0.01, 0.01], post: SNAP_IDENTITY_BQ, firB: [1] }); }
  /** Registro 0x1013 (8216 bytes, mesmo formato do 0x100a dos IRs) : u16 id, u16 0, u32 soma dos bytes do blob, nome[16] em 8, blob a partir de 24. Recusa blob invalido. */
  function buildSnapRecord(id, name, blob) {
    snapCheckId(id);
    const ins = inspectSnapBlob(blob);
    if (!ins.ok) throw new UsbError('blob', 'blob recusado: ' + ins.errors.join('; '));
    const v = new Uint8Array(24 + SNAP_BLOB), dv = new DataView(v.buffer);
    dv.setUint16(0, id, true); dv.setUint16(2, 0, true);
    dv.setUint32(4, snapByteSum(blob), true);
    v.set(snapLabel(name), 8); v.set(blob, 24);
    return { type: SNAP_T_WRITE, value: v };
  }
  function buildSnapRename(id, name) { snapCheckId(id); const v = new Uint8Array(20); v[0] = id; v.set(snapLabel(name), 4); return { type: SNAP_T_RENAME, value: v }; }
  function buildSnapDelete(id) { snapCheckId(id); return { type: SNAP_T_SUB, value: Uint8Array.from([SNAP_SUB_DELETE, 0, id, 0]) }; }
  function buildSnapQuery(id) { snapCheckId(id); const v = new Uint8Array(24); v[0] = id; v[2] = 1; return encodeRecords(0x11, [{ type: SNAP_T_QUERY, value: v }])[0]; }
  function parseSnapSlot(v) {
    const dv = new DataView(v.buffer, v.byteOffset, v.byteLength); let name = '';
    for (let i = 8; i < 24 && v[i]; i++) name += (v[i] >= 32 && v[i] < 127) ? String.fromCharCode(v[i]) : '?';
    return { index: dv.getUint16(0, true), state: dv.getUint16(2, true), checksum: dv.getUint32(4, true), name: name.replace(/\s+$/, '') };
  }
  /** Resposta 0x1014 a uma gravacao : OK quando o 3o ou o 5o byte vale 1 (mesma leitura do SnapTone Manager). */
  function snapAckOk(v) { return !!v && (v[2] === 1 || v[4] === 1); }
  // ---- NAM ao vivo (firmware ANLX NAM6) : 32 slots, IDs USB 0x40-0x5F, mesmos registros da SnapTone (0x1012/0x1013/0x1015/0x1008).
  //      O registro NAM1 tem 7552 bytes ; vai no blob de 8192 bytes completado com zeros. Nada aqui altera o caminho SnapTone (IDs 0-16).
  const NAM_SLOTS = 32, NAM_ID0 = 0x40, NAM_REC = 7552, NAM_BLOB = 0x2000;
  function namCheckSlot(s) { if (!(s >= 0 && s < NAM_SLOTS) || Math.floor(s) !== s) throw new UsbError('slot', 'slot NAM deve ser 0-31'); return NAM_ID0 + s; }
  function namLabel(name) {
    const s = String(name || '').replace(/\s+$/, '');
    if (!/^[A-Za-z0-9 _-]{1,15}$/.test(s) || !s.trim()) throw new UsbError('name', 'nome do NAM: 1 a 15 letras, números, espaço, - ou _');
    const b = new Uint8Array(16); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b;
  }
  /** Registro 0x1013 de um NAM ; rec = saida de REXXELNamModels.create(slot, modelo, nome). */
  function buildNamRecord(slot, name, rec, extra) {
    const id = namCheckSlot(slot), lb = namLabel(name);
    if (!rec || rec.length !== NAM_REC) throw new UsbError('blob', 'registro NAM deve ter 7552 bytes');
    const d = new DataView(rec.buffer, rec.byteOffset, rec.byteLength);
    if (d.getUint32(0, true) !== 0x314D414E || d.getUint32(12, true) !== 0x41324C31 || d.getUint32(4, true) !== slot) throw new UsbError('blob', 'registro NAM1 inválido ou de outro slot');
    const v = new Uint8Array(24 + NAM_BLOB), dv = new DataView(v.buffer);
    v.set(lb, 8); v.set(rec, 24); dv.setUint16(0, id, true);
    if (extra) extra(v.subarray(24));                      // Estudio LT: bloco de calibracao dos knobs, antes da soma
    let sum = 0; for (let i = 24; i < v.length; i++) sum += v[i]; dv.setUint32(4, sum >>> 0, true);
    return { type: 0x1013, value: v };
  }
  function buildNamRename(slot, name) { const v = new Uint8Array(20); v[0] = namCheckSlot(slot); v.set(namLabel(name), 4); return { type: 0x1015, value: v }; }
  function buildNamDelete(slot) { return { type: 0x1008, value: Uint8Array.from([41, 0, namCheckSlot(slot), 0]) }; }
  function buildNamQuery(slot) { const v = new Uint8Array(24); v[0] = namCheckSlot(slot); v[2] = 1; return encodeRecords(0x11, [{ type: 0x1012, value: v }])[0]; }
  return {
    encodeRecords, decodeRecFrame, parseRecords, recAssembler, IR_SLOTS, IR_LEN, buildIrRecord, buildIrRename, buildIrDelete, buildIrQuery, parseIrSlot,
    SNAP_MAX_ID, SNAP_BLOB, SNAP_T_QUERY, SNAP_T_WRITE, SNAP_T_ACK, SNAP_T_RENAME, buildSnapBlob, inspectSnapBlob, snapToClo, snapByteSum, snapTransparentBlob,
    buildSnapRecord, buildSnapRename, buildSnapDelete, buildSnapQuery, parseSnapSlot, snapAckOk,
    NAM_SLOTS, NAM_ID0, NAM_REC, buildNamRecord, buildNamRename, buildNamDelete, buildNamQuery,
    NUX_ID, SYSEX_CMD_HDR, CHUNK_SIZE, DEV_HDR_SIZE, PRST_SIZE, GP200_MIDI_NAME, MIDI_CHANNEL, SLOT_MAX,
    UsbError, slotToPc, pcToSlotName, nibbleEncode, buildDeviceHeader, prstToDevicePayload, buildSysexChunks,
    buildHandshakeSysex, selectMessages, MidiLink,
    buildParamUpdateMsg, buildPatchVolMsg, nibbleEncodeFloat, buildEffectChangeMsg, buildBypassMsg, parseEffectConfirm, parseNotify, parsePanelParam,
    READ_SIZE, SYSTEM_READ_SIZE, buildSystemRead, buildSessionMsg, buildEditorOpen, buildPatchRead, parseReadChunk, assembleReadChunks,
  };
});

