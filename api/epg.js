export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  const names = String(req.query.names || '').split(',').map(s => s.trim()).filter(Boolean);
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\+/g, ' plus ').replace(/&/g, ' et ').replace(/[^a-z0-9]/g, '');
  const dec = s => String(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  const pdate = s => { const m = String(s).match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4})?/);
    if (!m) return 0; const tz = m[7] ? m[7].slice(0,3) + ':' + m[7].slice(3) : 'Z';
    return Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${tz}`); };
  const OV = { automoto:'AutomotoLaChaine.fr', automotolachaine:'AutomotoLaChaine.fr', canalsport:'CANAL+SPORT360.fr' };
  /* 🚫 Message "pas de diffusion" — modifie le texte ici si tu veux.
     Aucune fusion : chaque créneau garde ses horaires, seul le texte change. */
  const NOEVENT = 'Pas de match ou de diffusion durant cette période';
  const isFiller = t => norm(t).startsWith('vivezendirectlesevenementsdecanal');
  const compact = list => list.map(p => isFiller(p.title)
    ? { ...p, title: NOEVENT,
        desc: 'Chaîne événementielle : aucun match ou événement en direct sur ce créneau.',
        category: '', icon: '' }
    : p);
  const fields = b => ({
    title: dec((b.match(/<title[^>]*>([^<]*)/) || [])[1] || ''),
    desc: dec((b.match(/<desc[^>]*>([^<]*)/) || [])[1] || ''),
    category: dec((b.match(/<category[^>]*>([^<]*)/) || [])[1] || ''),
    icon: (b.match(/<icon src="([^"]*)"/) || [])[1] || ''
  });
  const buildIndex = src => {
    const idx = {}; let m;
    const chRe = /<channel id="([^"]+)">([\s\S]*?)<\/channel>/g;
    while ((m = chRe.exec(src))) {
      const id = m[1], body = m[2];
      const dn = dec((body.match(/<display-name[^>]*>([^<]*)/) || [])[1] || id);
      const icon = (body.match(/<icon src="([^"]*)"/) || [])[1] || '';
      const rec = { id, icon, name: dn };
      idx[norm(id.replace(/\.fr$/, ''))] = rec;
      idx[norm(dn.replace(/^FR\s*-\s*/, ''))] = rec;
    }
    return idx;
  };
  try {
    const now = Date.now();
    let xml = globalThis.__epgXml;
    if (!xml || globalThis.__epgTs < now - 3600e3) {
      const r = await fetch('https://iptv-epg.org/files/epg-fr.xml', { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Encoding': 'gzip' } });
      xml = await r.text(); globalThis.__epgXml = xml; globalThis.__epgTs = now;
    }
    const idx = buildIndex(xml);
    const resolved = {}; const wanted = new Set();
    for (const nm of names) {
      const key = norm(nm); let hit = idx[key];
      if (!hit && OV[key]) hit = { id: OV[key], icon: '', name: nm };
      resolved[nm] = hit || null; if (hit) wanted.add(hit.id);
    }
    const progs = {};
    const pRe = /<programme start="([^"]+)" stop="([^"]+)" channel="([^"]+)">([\s\S]*?)<\/programme>/g;
    /* 🗓️ multi-jours : la grille envoie from/to (ms, heure locale du client). Sans from/to : fenêtre now-2h → now+26h (inchangé). */
    let lo = now - 2*3600e3, hi = now + 26*3600e3;
    const qFrom = +req.query.from || 0, qTo = +req.query.to || 0;
    if (qFrom && qTo && qTo > qFrom && qTo - qFrom <= 28*3600e3) { lo = qFrom; hi = qTo; }
    let m;
    while ((m = pRe.exec(xml))) {
      const ch = m[3]; if (!wanted.has(ch)) continue;
      const start = pdate(m[1]), stop = pdate(m[2]);
      if (!start || !stop || stop < lo || start > hi) continue;
      (progs[ch] || (progs[ch] = [])).push({ start, stop, ...fields(m[4]) });
    }
    /* 📡 SOURCE SECONDAIRE : epgshare01 FR1 — contient CANAL+ LIVE 1→19 (absents d'iptv-epg.org).
       Consultée uniquement pour les chaînes non résolues ou sans programmes. */
    const resolved2 = {}; const progs2 = {};
    const missing = names.filter(nm => { const h = resolved[nm]; return !h || !(progs[h.id] || []).length; });
    if (missing.length) {
      try {
        let xml2 = globalThis.__epg2Xml;
        if (!xml2 || globalThis.__epg2Ts < now - 3600e3) {
          const r2 = await fetch('https://epgshare01.online/epgshare01/epg_ripper_FR1.xml.gz', { headers: { 'User-Agent': 'Mozilla/5.0' } });
          if (r2.ok) {
            const buf = Buffer.from(await r2.arrayBuffer());
            const { gunzipSync } = await import('zlib');
            xml2 = (buf[0] === 0x1f && buf[1] === 0x8b) ? gunzipSync(buf).toString('utf8') : buf.toString('utf8');
            globalThis.__epg2Xml = xml2; globalThis.__epg2Ts = now;
          }
        }
        if (xml2) {
          const idx2 = buildIndex(xml2);
          const wanted2 = new Set();
          for (const nm of missing) {
            const h2 = idx2[norm(nm)];
            if (h2) { resolved2[nm] = h2; wanted2.add(h2.id); }
          }
          /* ⚠️ ici les attributs sont dans l'ordre channel/start/stop → lecture tolérante à l'ordre */
          const pRe2 = /<programme\s+([^>]*)>([\s\S]*?)<\/programme>/g;
          while ((m = pRe2.exec(xml2))) {
            const at = {}; for (const a of m[1].matchAll(/([\w-]+)="([^"]*)"/g)) at[a[1]] = a[2];
            const ch = at.channel || ''; if (!wanted2.has(ch)) continue;
            const start = pdate(at.start), stop = pdate(at.stop);
            if (!start || !stop || stop < lo || start > hi) continue;
            (progs2[ch] || (progs2[ch] = [])).push({ start, stop, ...fields(m[2]) });
          }
        }
      } catch (e) { /* silencieux : la source principale continue seule */ }
    }
    const out = { updated: now, channels: {} };
    for (const nm of names) {
      const hit = resolved[nm];
      let epg = hit ? hit.id : null, icon = hit ? hit.icon : '';
      let list = hit ? (progs[hit.id] || []) : [];
      const h2 = resolved2[nm];
      if (h2 && !list.length) {
        const l2 = progs2[h2.id] || [];
        if (l2.length || !hit) { epg = h2.id; icon = icon || h2.icon; list = l2; }
      }
      out.channels[nm] = { epg, icon, programmes: compact(list.slice().sort((a,b)=>a.start-b.start)) };
    }
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json(out);
  } catch (e) { return res.status(502).json({ error: String(e) }); }
}
