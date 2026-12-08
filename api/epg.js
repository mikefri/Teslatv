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
  try {
    const now = Date.now();
    let xml = globalThis.__epgXml;
    if (!xml || globalThis.__epgTs < now - 3600e3) {
      const r = await fetch('https://iptv-epg.org/files/epg-fr.xml', { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Encoding': 'gzip' } });
      xml = await r.text(); globalThis.__epgXml = xml; globalThis.__epgTs = now;
    }
    const idx = {}; let m;
    const chRe = /<channel id="([^"]+)">([\s\S]*?)<\/channel>/g;
    while ((m = chRe.exec(xml))) {
      const id = m[1], body = m[2];
      const dn = dec((body.match(/<display-name[^>]*>([^<]*)/) || [])[1] || id);
      const icon = (body.match(/<icon src="([^"]*)"/) || [])[1] || '';
      const rec = { id, icon, name: dn };
      idx[norm(id.replace(/\.fr$/, ''))] = rec;
      idx[norm(dn.replace(/^FR\s*-\s*/, ''))] = rec;
    }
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
    while ((m = pRe.exec(xml))) {
      const ch = m[3]; if (!wanted.has(ch)) continue;
      const start = pdate(m[1]), stop = pdate(m[2]);
      if (!start || !stop || stop < lo || start > hi) continue;
      const b = m[4];
      const title = dec((b.match(/<title[^>]*>([^<]*)/) || [])[1] || '');
      const desc = dec((b.match(/<desc[^>]*>([^<]*)/) || [])[1] || '');
      const cat = dec((b.match(/<category[^>]*>([^<]*)/) || [])[1] || '');
      const icon = (b.match(/<icon src="([^"]*)"/) || [])[1] || '';
      (progs[ch] || (progs[ch] = [])).push({ start, stop, title, desc, category: cat, icon });
    }
    const out = { updated: now, channels: {} };
    for (const nm of names) {
      const hit = resolved[nm];
      out.channels[nm] = hit
        ? { epg: hit.id, icon: hit.icon, programmes: (progs[hit.id] || []).sort((a,b)=>a.start-b.start) }
        : { epg: null, icon: '', programmes: [] };
    }
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json(out);
  } catch (e) { return res.status(502).json({ error: String(e) }); }
}
