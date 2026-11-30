/* ═══════════════════════════════════════════════════════════
   TeslaTV — decor.js (version ADMIN, v3)
   Décor de l'intro décidé par l'admin, publié pour TOUS via un gist.
   • Tous les appareils lisent decor.json au lancement (comme les chaînes).
   • Panneau admin caché : 5 taps rapides sur l'horloge, ou #deco dans l'URL.
   • Publier exige une clé GitHub (permission « Gists » write), stockée
     uniquement sur l'appareil de l'admin — jamais dans le code.
   • Chaque fête est signée « TeslaTV vous souhaite… » au-dessus du message.
   • Sans décor (choix « Aucun décor » ou jour sans fête en Automatique) :
     accueil sobre « Bienvenue sur TeslaTV », sans particules ni cadre.
   ── CONFIG : colle l'ID de ton gist decor.json dans GIST_ID ci-dessous ──
═══════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TeslaDecor) return; // déjà chargé → on ne double rien

/* ── 0. CONFIG ── */
const GIST_ID   = 'REMPLACE_PAR_ID_DU_GIST';
const GIST_USER = 'mikefri';
const GIST_FILE = 'decor.json';
const RAW_URL   = 'https://gist.githubusercontent.com/' + GIST_USER + '/' + GIST_ID + '/raw/' + GIST_FILE;
const API_URL   = 'https://api.github.com/gists/' + GIST_ID;
const CONFIGURED = /^[a-f0-9]{20,}$/i.test(GIST_ID);

const LS_CACHE = 'teslatv_decor_cache';
const LS_TOKEN = 'teslatv_gh_token';
const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

/* ── 1. LES THÈMES (ajouter une fête = copier un bloc et l'adapter) ── */
const THEMES = [
    { id: 'noel', name: 'Noël', icon: '🎄', period: '1 – 26 déc.',
      bg: 'linear-gradient(180deg,#0e2247,#081428 55%,#050b16)',
      frame: { bg: 'repeating-linear-gradient(45deg,#e63946 0 14px,#fff 14px 28px)',
               shadow: '0 0 45px rgba(230,57,70,.35), 0 0 90px rgba(46,204,113,.25)' },
      lights: ['#ff5252','#ffd166','#69f0ae','#40c4ff'],
      snow: { symbols: ['❅','❆'], count: 28, color: '#fff', minSize: 8, maxSize: 18, minDur: 6, maxDur: 14 },
      flyer: { text: '🦌🦌🦌🎅', top: '16%', dur: 18 },
      corners: { tl: '🎁', bl: '⛄🎁' },
      greeting: '🎄 Joyeux Noël 🎄', greetColor: '#ffd166' },

    { id: 'nouvelan', name: 'Nouvel An', icon: '🥂', period: '27 déc. – 2 janv.',
      bg: 'linear-gradient(180deg,#1a1035,#0d0820 55%,#05030f)',
      frame: { bg: 'repeating-linear-gradient(45deg,#ffd700 0 14px,#1a1a2e 14px 28px)',
               shadow: '0 0 45px rgba(255,215,0,.35)' },
      lights: ['#ffd700','#ffffff','#ffaa00','#ffffff'],
      snow: { symbols: ['🎉','✨','🎊','🥂'], count: 24, minSize: 12, maxSize: 22, minDur: 7, maxDur: 13 },
      flyer: null,
      corners: { tl: '🍾', bl: '🥂🎆' },
      greeting: () => { const n = new Date(); return '🥂 Bonne Année ' + (n.getMonth() === 11 ? n.getFullYear() + 1 : n.getFullYear()) + ' ! 🥂'; },
      greetColor: '#ffd700' },

    { id: 'paques', name: 'Pâques', icon: '🐰', period: 'semaine de Pâques',
      bg: 'linear-gradient(180deg,#2b1d4e,#1c1435 55%,#0e0a1e)',
      frame: { bg: 'repeating-linear-gradient(45deg,#f9a8d4 0 14px,#fef9c3 14px 28px,#a7f3d0 28px 42px)',
               shadow: '0 0 45px rgba(249,168,212,.3)' },
      lights: ['#f9a8d4','#fde68a','#a7f3d0','#bfdbfe'],
      snow: { symbols: ['🥚','🐣','🌷','🍫'], count: 22, minSize: 12, maxSize: 22, minDur: 7, maxDur: 14 },
      flyer: { text: '🐇', top: '18%', dur: 14 },
      corners: { tl: '🐰', bl: '🥚🌷' },
      greeting: '🐰 Joyeuses Pâques 🐰', greetColor: '#f9a8d4' },

    { id: 'muguet', name: '1er Mai', icon: '🌿', period: '30 avr. – 1er mai',
      bg: 'linear-gradient(180deg,#0f2e1d,#081c11 55%,#040e08)',
      frame: { bg: 'repeating-linear-gradient(45deg,#2f9e44 0 14px,#fff 14px 28px)',
               shadow: '0 0 45px rgba(47,158,68,.35)' },
      lights: ['#69f0ae','#ffffff','#b2f2bb','#69f0ae'],
      snow: { symbols: ['🌿','🌼','🤍'], count: 20, minSize: 10, maxSize: 20, minDur: 8, maxDur: 15 },
      flyer: { text: '🐝', top: '20%', dur: 12 },
      corners: { tl: '🌿', bl: '🔔🌿' },
      greeting: '🌿 Un brin de muguet 🌿', greetColor: '#b2f2bb' },

    { id: 'memoire', name: '8 Mai / 11 Nov.', icon: '🕊️', period: '7–8 mai, 10–11 nov.',
      bg: 'linear-gradient(180deg,#111a30,#0a1020 55%,#050810)',
      frame: { bg: 'linear-gradient(135deg,#3b5bdb,#748ffc)',
               shadow: '0 0 40px rgba(59,91,219,.35)' },
      lights: null,
      snow: { symbols: ['💙','🤍'], count: 16, minSize: 10, maxSize: 18, minDur: 10, maxDur: 18 },
      flyer: { text: '🕊️', top: '15%', dur: 22 },
      corners: { tl: '🇫🇷', bl: '🕯️' },
      greeting: '🕊️ Devoir de mémoire 🕊️', greetColor: '#9db4ff' },

    { id: 'musique', name: 'Fête de la Musique', icon: '🎶', period: '20 – 21 juin',
      bg: 'linear-gradient(180deg,#2d1b4e,#1a1035 55%,#0d0820)',
      frame: { bg: 'repeating-linear-gradient(45deg,#7048e8 0 14px,#f783ac 14px 28px)',
               shadow: '0 0 45px rgba(112,72,232,.4)' },
      lights: ['#ff6b6b','#ffd43b','#69db7c','#4dabf7','#da77f2'],
      snow: { symbols: ['🎵','🎶','🎸','🎺'], count: 24, minSize: 12, maxSize: 22, minDur: 6, maxDur: 12 },
      flyer: { text: '🎷', top: '17%', dur: 16 },
      corners: { tl: '🎸', bl: '🎹🥁' },
      greeting: '🎶 Fête de la Musique 🎶', greetColor: '#da77f2' },

    { id: 'juillet', name: '14 Juillet', icon: '🇫🇷', period: '13 – 14 juil.',
      bg: 'linear-gradient(180deg,#0a1a3a,#071228 55%,#040a18)',
      frame: { bg: 'linear-gradient(90deg,#0055a4 0 33%,#fff 33% 66%,#ef4135 66% 100%)',
               shadow: '0 0 45px rgba(0,85,164,.4), 0 0 90px rgba(239,65,53,.3)' },
      lights: ['#0055a4','#ffffff','#ef4135'],
      snow: { symbols: ['🔵','⚪','🔴'], count: 24, minSize: 10, maxSize: 18, minDur: 6, maxDur: 12 },
      flyer: { text: '✈️', top: '14%', dur: 10 },
      corners: { tl: '🇫🇷', bl: '🎆🇫🇷' },
      greeting: '🇫🇷 Vive le 14 Juillet ! 🇫🇷', greetColor: '#ffffff' },

    { id: 'halloween', name: 'Halloween', icon: '🎃', period: '25 – 31 oct.',
      bg: 'linear-gradient(180deg,#1f0f35,#12081f 55%,#08030f)',
      frame: { bg: 'repeating-linear-gradient(45deg,#ff922b 0 14px,#1a1a2e 14px 28px)',
               shadow: '0 0 45px rgba(255,146,43,.35)' },
      lights: ['#ff922b','#9c36b5','#69db7c','#ff922b'],
      snow: { symbols: ['🍬','🍭','🕷️','🦇'], count: 22, minSize: 12, maxSize: 22, minDur: 6, maxDur: 13 },
      flyer: { text: '🧹🧙‍♀️', top: '15%', dur: 15 },
      corners: { tl: '🎃', bl: '👻🕸️' },
      greeting: '🎃 Happy Halloween 🎃', greetColor: '#ff922b' }
];
const byId = id => THEMES.find(t => t.id === id) || null;
const validId = id => id === 'auto' || id === 'off' || !!byId(id);

/* Signature TeslaTV au-dessus de chaque vœu (surcharge possible : brand: '…' dans un thème) */
const BRANDS = {
    noel:      'TeslaTV vous souhaite un',
    nouvelan:  'TeslaTV vous souhaite une',
    paques:    'TeslaTV vous souhaite de',
    muguet:    'TeslaTV vous offre',
    memoire:   'TeslaTV se souvient',
    musique:   'TeslaTV vous souhaite une bonne',
    juillet:   'TeslaTV fête avec vous',
    halloween: 'TeslaTV vous souhaite un'
};

/* Accueil sans décor : « Bienvenue sur TeslaTV ».
   Utilisé par le choix « Aucun décor » ET par les jours sans fête du mode
   Automatique. Sobre : fond noir, ni particules, ni guirlande, ni cadre. */
const WELCOME = {
    id: 'welcome', name: 'Bienvenue',
    bg: null, frame: null, lights: null, snow: null, flyer: null, corners: null,
    brand: 'Bienvenue sur',
    greeting: 'TeslaTV', greetColor: '#00d9ff',
    gradient: true, bigTitle: true, underline: true
};

/* ── 2. MODE AUTO : le calendrier décide (Pâques calculée chaque année) ── */
function easter(y) { // dimanche de Pâques — algorithme de Meeus
    const a=y%19, b=Math.floor(y/100), c=y%100, d=Math.floor(b/4), e=b%4,
          f=Math.floor((b+8)/25), g=Math.floor((b-f+1)/3), h=(19*a+b-d-g+15)%30,
          i=Math.floor(c/4), k=c%4, l=(32+2*e+2*i-h-k)%7, m=Math.floor((a+11*h+22*l)/451),
          mo=Math.floor((h+l-7*m+114)/31), da=((h+l-7*m+114)%31)+1;
    return new Date(y, mo-1, da);
}
function autoTheme() {
    const now = new Date(), m = now.getMonth()+1, d = now.getDate();
    const between = (m1,d1,m2,d2) => (m>m1 || (m===m1 && d>=d1)) && (m<m2 || (m===m2 && d<=d2));
    if ((m===12 && d>=27) || (m===1 && d<=2)) return byId('nouvelan');
    if (between(12,1,12,26)) return byId('noel');
    const e = easter(now.getFullYear());
    const from = new Date(e); from.setDate(e.getDate()-6);
    const to   = new Date(e); to.setDate(e.getDate()+1);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (today >= from && today <= to) return byId('paques');
    if (between(4,30,5,1))  return byId('muguet');
    if (between(5,7,5,8))   return byId('memoire');
    if (between(6,20,6,21)) return byId('musique');
    if (between(7,13,7,14)) return byId('juillet');
    if (between(10,25,10,31)) return byId('halloween');
    if (between(11,10,11,11)) return byId('memoire');
    return null;
}
function resolve(id) {
    if (id === 'off') return WELCOME;
    if (id === 'auto') return autoTheme() || WELCOME;
    return byId(id);
}

/* ── 3. CSS injecté (décors + panneau, scrollbar et états inclus) ── */
if (!document.getElementById('dvrStyle')) {
    const style = document.createElement('style');
    style.id = 'dvrStyle';
    style.textContent = `
.dvr-layer{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;}
.dvr-lights{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));left:0;right:0;display:flex;justify-content:space-around;padding:4px 12px 0;border-top:2px solid rgba(255,255,255,.18);}
.dvr-bulb{width:10px;height:10px;border-radius:50%;animation:dvrTwinkle 1.5s ease-in-out infinite alternate;}
@keyframes dvrTwinkle{from{opacity:.3}to{opacity:1}}
.dvr-flake{position:absolute;top:0;color:#fff;animation:dvrFall linear infinite;}
@keyframes dvrFall{from{transform:translate3d(0,-8vh,0)}to{transform:translate3d(var(--drift,0px),108vh,0)}}
.dvr-flyer{position:absolute;left:100%;font-size:clamp(22px,4vw,38px);animation:dvrFly 18s linear 2s infinite;}
@keyframes dvrFly{to{transform:translateX(-170vw)}}
.dvr-corner{position:absolute;font-size:clamp(28px,5vw,54px);filter:drop-shadow(0 4px 10px rgba(0,0,0,.6));}
.dvr-tl{left:14px;top:calc(44px + env(safe-area-inset-top,0px));}
.dvr-bl{left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));}
.dvr-greeting{position:absolute;top:calc(30px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:3px;font-family:'Syne',sans-serif;font-weight:800;font-size:clamp(1rem,3vw,1.5rem);white-space:nowrap;animation:dvrGreet .8s ease-out both;}
@keyframes dvrGreet{from{opacity:0}to{opacity:1}}
.dvr-brand{font-family:'Inter',sans-serif;font-weight:600;font-size:.62em;letter-spacing:.08em;text-transform:uppercase;opacity:.9;}
.dvr-underline{display:block;width:140px;height:2px;border-radius:2px;margin-top:3px;}
@media (max-width:600px){.dvr-greeting{top:calc(74px + env(safe-area-inset-top,0px));}}
@media (prefers-reduced-motion:reduce){.dvr-flake,.dvr-flyer{display:none}.dvr-bulb{animation:none}.dvr-greeting{animation:none}#dvrPanel.open .dvr-card{animation:none}.dvr-opt.live .dvr-live{animation:none}}
#dvrPanel{position:fixed;inset:0;z-index:10001;background:rgba(4,7,14,.66);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:1rem;}
#dvrPanel.open{display:flex;}
.dvr-card{width:min(94vw,560px);max-height:88dvh;overflow-y:auto;background:linear-gradient(180deg,var(--bg-secondary,#151b2b),var(--bg-primary,#0a0e17));border:1px solid var(--border,rgba(255,255,255,.1));border-radius:18px;padding:1.2rem;box-shadow:0 24px 70px rgba(0,0,0,.6),0 0 0 1px rgba(0,217,255,.06);scrollbar-width:thin;scrollbar-color:rgba(0,217,255,.45) rgba(255,255,255,.06);}
.dvr-card:focus{outline:none;}
.dvr-card::-webkit-scrollbar{width:10px;}
.dvr-card::-webkit-scrollbar-track{background:rgba(255,255,255,.05);border-radius:8px;}
.dvr-card::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(0,217,255,.55),rgba(124,58,237,.55));border-radius:8px;border:2px solid var(--bg-secondary,#151b2b);}
.dvr-card::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,rgba(0,217,255,.9),rgba(124,58,237,.9));}
#dvrPanel.open .dvr-card{animation:dvrIn .28s cubic-bezier(.2,.9,.3,1.15) both;}
@keyframes dvrIn{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}
.dvr-title{font-family:'Syne',sans-serif;font-size:1.3rem;font-weight:800;margin-bottom:.4rem;display:flex;align-items:center;gap:.5rem;}
.dvr-title-text{background:linear-gradient(90deg,#fff,var(--accent,#00d9ff));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#fff;}
.dvr-status{font-size:.8rem;color:var(--accent,#00d9ff);background:rgba(0,217,255,.07);border:1px solid rgba(0,217,255,.25);border-radius:8px;padding:7px 10px;margin-bottom:.7rem;line-height:1.4;}
.dvr-status.warn{color:#ffd166;background:rgba(255,209,102,.08);border-color:rgba(255,209,102,.35);}
.dvr-sub{font-size:.78rem;color:var(--text-secondary,#8b93a7);margin-bottom:.9rem;line-height:1.45;}
.dvr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;}
.dvr-opt{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 8px;min-height:92px;background:var(--bg-primary,#0a0e17);border:2px solid rgba(255,255,255,.08);border-radius:12px;cursor:pointer;color:var(--text-primary,#fff);font-family:'Inter',sans-serif;transition:transform .15s,border-color .15s,background .15s;touch-action:manipulation;}
.dvr-opt:hover{border-color:rgba(0,217,255,.5);transform:translateY(-1px);}
.dvr-opt:active{transform:scale(.97);}
.dvr-opt.sel{border-color:var(--accent,#00d9ff);background:rgba(0,217,255,.08);box-shadow:0 0 16px rgba(0,217,255,.15);}
.dvr-opt-icon{font-size:1.6rem;line-height:1;}
.dvr-opt-name{font-weight:600;font-size:.85rem;text-align:center;line-height:1.2;}
.dvr-opt-period{font-size:.68rem;color:var(--text-secondary,#8b93a7);text-align:center;}
.dvr-live{display:none;position:absolute;top:5px;right:6px;font-size:.58rem;font-weight:700;color:#69f0ae;background:rgba(105,240,174,.12);border:1px solid rgba(105,240,174,.4);border-radius:5px;padding:1px 5px;text-transform:uppercase;letter-spacing:.04em;}
.dvr-opt.live .dvr-live{display:block;animation:dvrLive 2.4s ease-in-out infinite;}
@keyframes dvrLive{0%,100%{opacity:1}50%{opacity:.55}}
.dvr-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:1rem;}
.dvr-btn{flex:1;min-width:104px;min-height:44px;padding:11px 6px;border-radius:10px;border:1px solid rgba(255,255,255,.15);background:var(--bg-tertiary,#1e2738);color:var(--text-primary,#fff);font-family:'Inter',sans-serif;font-weight:600;font-size:.85rem;cursor:pointer;transition:.15s;touch-action:manipulation;}
.dvr-btn:not(.primary):hover{border-color:var(--accent,#00d9ff);color:var(--accent,#00d9ff);}
.dvr-btn.primary{background:linear-gradient(135deg,#00d9ff,#00ffa3);color:#000;border-color:transparent;box-shadow:0 4px 18px rgba(0,217,255,.25);}
.dvr-btn.primary:hover{filter:brightness(1.08);}
.dvr-btn:disabled{opacity:.5;cursor:wait;}
.dvr-publish{width:100%;margin-top:8px;padding:13px;font-size:.95rem;}
.dvr-token{margin-top:1rem;border-top:1px solid rgba(255,255,255,.1);padding-top:.8rem;}
.dvr-token-label{font-size:.78rem;font-weight:600;margin-bottom:.4rem;}
.dvr-token-row{display:flex;gap:6px;}
.dvr-token-row input{flex:1;min-width:0;padding:9px 10px;background:var(--bg-primary,#0a0e17);border:1px solid rgba(255,255,255,.15);border-radius:8px;color:#fff;font-size:16px;font-family:'Inter',sans-serif;}
.dvr-token-row input::placeholder{color:var(--text-secondary,#8b93a7);font-size:.8rem;}
.dvr-token-row input:focus{border-color:var(--accent,#00d9ff);}
.dvr-token-row button{width:42px;min-height:42px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:var(--bg-tertiary,#1e2738);color:#fff;cursor:pointer;font-size:.95rem;transition:.15s;}
.dvr-token-row button:hover{border-color:var(--accent,#00d9ff);}
.dvr-token-hint{font-size:.68rem;color:var(--text-secondary,#8b93a7);margin-top:.4rem;line-height:1.4;}
.dvr-foot{margin-top:.8rem;font-size:.68rem;color:var(--text-secondary,#8b93a7);text-align:center;}
.dvr-opt:focus-visible,.dvr-btn:focus-visible,.dvr-token-row button:focus-visible,.dvr-token-row input:focus-visible{outline:2px solid var(--accent,#00d9ff);outline-offset:2px;}
`;
    document.head.appendChild(style);
}

/* ── 4. CONSTRUCTION DU DÉCOR (intro ou aperçu) ── */
function buildDecor(host, t) {
    if (t.bg) host.style.background = t.bg; // pas de bg → fond noir conservé (accueil)
    const layer = document.createElement('div');
    layer.className = 'dvr-layer';

    if (t.lights) { // guirlande lumineuse
        const lights = document.createElement('div');
        lights.className = 'dvr-lights';
        for (let i = 0; i < 18; i++) {
            const b = document.createElement('span');
            b.className = 'dvr-bulb';
            const c = t.lights[i % t.lights.length];
            b.style.background = c;
            b.style.boxShadow = '0 0 10px 2px ' + c;
            b.style.animationDelay = (Math.random() * 2).toFixed(2) + 's';
            lights.appendChild(b);
        }
        layer.appendChild(lights);
    }

    if (t.snow) { // particules qui tombent (neige, œufs, confettis…)
        const s = t.snow;
        const minS = s.minSize || 8, maxS = s.maxSize || 18;
        const minD = s.minDur || 6, maxD = s.maxDur || 14;
        for (let i = 0; i < (s.count || 28); i++) {
            const f = document.createElement('span');
            f.className = 'dvr-flake';
            f.textContent = s.symbols[Math.floor(Math.random() * s.symbols.length)];
            if (s.color) f.style.color = s.color;
            f.style.left = (Math.random() * 100) + '%';
            f.style.fontSize = (minS + Math.random() * (maxS - minS)) + 'px';
            f.style.opacity = (0.35 + Math.random() * 0.5).toFixed(2);
            f.style.setProperty('--drift', (Math.random() * 80 - 40) + 'px');
            const dur = minD + Math.random() * (maxD - minD);
            f.style.animationDuration = dur + 's';
            f.style.animationDelay = (-Math.random() * dur) + 's'; // négatif = déjà en cours au lancement
            layer.appendChild(f);
        }
    }

    if (t.flyer) { // élément qui traverse l'écran (traîneau, avion, colombe…)
        const fl = document.createElement('div');
        fl.className = 'dvr-flyer';
        fl.textContent = t.flyer.text;
        fl.style.top = t.flyer.top || '16%';
        fl.style.animationDuration = (t.flyer.dur || 18) + 's';
        layer.appendChild(fl);
    }

    if (t.corners) { // emojis dans les coins
        if (t.corners.tl) { const c = document.createElement('div'); c.className = 'dvr-corner dvr-tl'; c.textContent = t.corners.tl; layer.appendChild(c); }
        if (t.corners.bl) { const c = document.createElement('div'); c.className = 'dvr-corner dvr-bl'; c.textContent = t.corners.bl; layer.appendChild(c); }
    }

    if (t.greeting) { // vœu de fête (ou accueil), signé TeslaTV
        const g = document.createElement('div');
        g.className = 'dvr-greeting';
        const brand = document.createElement('span');
        brand.className = 'dvr-brand';
        brand.textContent = t.brand || BRANDS[t.id] || 'TeslaTV vous souhaite';
        const msg = document.createElement('span');
        msg.className = 'dvr-msg';
        msg.textContent = typeof t.greeting === 'function' ? t.greeting() : t.greeting;
        g.appendChild(brand);
        g.appendChild(msg);
        const col = t.greetColor || '#ffd166';
        const clipOK = window.CSS && CSS.supports &&
            (CSS.supports('-webkit-background-clip', 'text') || CSS.supports('background-clip', 'text'));
        if (t.gradient && clipOK) { // titre en dégradé de marque (accueil TeslaTV)
            msg.style.background = 'linear-gradient(90deg,#ffffff,' + col + ')';
            msg.style.webkitBackgroundClip = 'text';
            msg.style.backgroundClip = 'text';
            msg.style.webkitTextFillColor = 'transparent';
            msg.style.color = 'transparent';
            brand.style.color = '#aab3c5';
            g.style.filter = 'drop-shadow(0 0 16px ' + col + '59)';
        } else { // couleur pleine (fêtes, ou navigateur sans background-clip:text)
            g.style.color = col;
            g.style.textShadow = '0 0 18px ' + col + '80';
        }
        if (t.bigTitle) msg.style.fontSize = 'clamp(1.5rem,4.5vw,2.3rem)';
        if (t.underline) { // fin trait lumineux sous le titre d'accueil
            const u = document.createElement('span');
            u.className = 'dvr-underline';
            u.style.background = 'linear-gradient(90deg,transparent,' + col + ',transparent)';
            g.appendChild(u);
        }
        layer.appendChild(g);
    }

    host.appendChild(layer);
}

/* ── 5. CONFIG PUBLIÉE : lecture pour tous, écriture admin ── */
let published = { theme: 'auto', updated: 0 };
try {
    const c = JSON.parse(ls.get(LS_CACHE) || 'null');
    if (c && validId(c.theme)) published = c;
} catch (e) {}

let appliedId = null;
function applyToIntro(id) {
    const overlay = document.getElementById('introOverlay');
    if (!overlay) return;
    appliedId = id;
    const old = overlay.querySelector('.dvr-layer');
    if (old) old.remove();
    overlay.style.background = '';
    const frame = overlay.querySelector('.intro-frame');
    if (frame) { frame.style.padding = ''; frame.style.background = ''; frame.style.boxShadow = ''; }
    const t = resolve(id);
    if (!t) return;
    buildDecor(overlay, t);
    if (frame && t.frame) {
        frame.style.padding = '8px';
        frame.style.background = t.frame.bg;
        frame.style.boxShadow = t.frame.shadow || 'none';
    }
}

async function fetchConfig() {
    if (!CONFIGURED) return null;
    const ctrl = ('AbortController' in window) ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
    try {
        const r = await fetch(RAW_URL + '?t=' + Date.now(), ctrl ? { signal: ctrl.signal } : {});
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const c = await r.json();
        if (!c || !validId(c.theme)) throw new Error('config invalide');
        published = { theme: c.theme, updated: +c.updated || 0 };
        ls.set(LS_CACHE, JSON.stringify(published));
        return published;
    } finally {
        if (timer) clearTimeout(timer);
    }
}

/* Au lancement : cache (ou auto) tout de suite, puis le gist fait foi */
applyToIntro(published.theme);
fetchConfig().then(c => {
    if (c && appliedId !== c.theme) applyToIntro(c.theme);
}).catch(() => {});

/* ── 6. PANNEAU ADMIN ── */
const OPTIONS = [
    { id: 'auto', icon: '🗓️', name: 'Automatique', period: 'selon la date' },
    { id: 'off',  icon: '⬛', name: 'Aucun décor', period: 'accueil simple' },
    ...THEMES
];
let selected = published.theme;
let touched = false;

function optionLabel(id) {
    const o = OPTIONS.find(x => x.id === id);
    return o ? (o.icon + ' ' + o.name) : id;
}
function refreshPanel() {
    document.querySelectorAll('.dvr-opt').forEach(o => {
        o.classList.toggle('sel', o.dataset.id === selected);
        o.classList.toggle('live', o.dataset.id === published.theme);
    });
    const st = document.getElementById('dvrStatus');
    if (st) {
        st.classList.toggle('warn', !CONFIGURED);
        if (!CONFIGURED) {
            st.textContent = '⚠️ GIST_ID non configuré dans decor.js — publication impossible';
        } else {
            let txt = '🌐 En ligne : ' + optionLabel(published.theme);
            if (published.updated) {
                const d = new Date(published.updated);
                txt += ' — publié le ' + d.toLocaleDateString('fr-FR') + ' ' +
                       d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
            }
            st.textContent = txt;
        }
    }
}

function createPanel() {
    const p = document.createElement('div');
    p.id = 'dvrPanel';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-modal', 'true');
    p.setAttribute('aria-label', 'Admin décorations');

    const card = document.createElement('div');
    card.className = 'dvr-card';
    card.tabIndex = -1;
    card.innerHTML =
        '<div class="dvr-title"><span>🎨</span><span class="dvr-title-text">Admin — Décorations</span></div>' +
        '<div class="dvr-status" id="dvrStatus">…</div>' +
        '<div class="dvr-sub">Choisis un décor puis « Publier pour tous » : il s\'applique à tous les appareils ' +
        'à leur prochaine intro, signé TeslaTV. « Automatique » suit le calendrier (Noël, Pâques, 14 Juillet…). ' +
        'Sans décor, l\'intro affiche « Bienvenue sur TeslaTV ».</div>';

    const grid = document.createElement('div');
    grid.className = 'dvr-grid';
    OPTIONS.forEach(o => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dvr-opt';
        b.dataset.id = o.id;
        b.innerHTML = '<span class="dvr-live">en ligne</span>' +
                      '<span class="dvr-opt-icon">' + o.icon + '</span>' +
                      '<span class="dvr-opt-name">' + o.name + '</span>' +
                      '<span class="dvr-opt-period">' + o.period + '</span>';
        b.addEventListener('click', () => { selected = o.id; touched = true; refreshPanel(); });
        grid.appendChild(b);
    });
    card.appendChild(grid);

    const actions = document.createElement('div');
    actions.className = 'dvr-actions';
    const bPrev = document.createElement('button');
    bPrev.type = 'button';
    bPrev.className = 'dvr-btn';
    bPrev.textContent = '👁 Aperçu';
    bPrev.addEventListener('click', () => preview(selected));
    const bReplay = document.createElement('button');
    bReplay.type = 'button';
    bReplay.className = 'dvr-btn';
    bReplay.textContent = '▶ Revoir l\'intro';
    bReplay.addEventListener('click', () => {
        sessionStorage.removeItem('introSeen');
        if (location.hash === '#deco') history.replaceState(null, '', location.pathname + location.search);
        location.reload();
    });
    const bClose = document.createElement('button');
    bClose.type = 'button';
    bClose.className = 'dvr-btn';
    bClose.textContent = '✕ Fermer';
    bClose.addEventListener('click', () => p.classList.remove('open'));
    actions.appendChild(bPrev); actions.appendChild(bReplay); actions.appendChild(bClose);
    card.appendChild(actions);

    const bPub = document.createElement('button');
    bPub.type = 'button';
    bPub.className = 'dvr-btn primary dvr-publish';
    bPub.id = 'dvrPublish';
    bPub.textContent = '🚀 Publier pour tous';
    bPub.addEventListener('click', publish);
    card.appendChild(bPub);

    const tok = document.createElement('div');
    tok.className = 'dvr-token';
    tok.innerHTML =
        '<div class="dvr-token-label">🔑 Clé GitHub — reste uniquement sur cet appareil</div>' +
        '<div class="dvr-token-row">' +
        '<input type="password" id="dvrToken" autocomplete="off" spellcheck="false" placeholder="Colle ta clé GitHub ici">' +
        '<button type="button" id="dvrTokenSave" title="Enregistrer la clé">💾</button>' +
        '<button type="button" id="dvrTokenDel" title="Oublier la clé">🗑</button>' +
        '</div>' +
        '<div class="dvr-token-hint">GitHub → Settings → Developer settings → Fine-grained token → permission « Gists » (write). ' +
        'Ou token classic avec le scope « gist ». La clé n\'est jamais envoyée ailleurs que GitHub.</div>';
    card.appendChild(tok);

    const foot = document.createElement('div');
    foot.className = 'dvr-foot';
    foot.textContent = 'Accès admin : 5 taps rapides sur l\'horloge, ou #deco dans l\'URL.';
    card.appendChild(foot);

    p.appendChild(card);
    p.addEventListener('click', e => { if (e.target === p) p.classList.remove('open'); });
    document.body.appendChild(p);

    const input = document.getElementById('dvrToken');
    if (ls.get(LS_TOKEN)) input.placeholder = 'Clé enregistrée ✓ (remplacer possible)';
    document.getElementById('dvrTokenSave').addEventListener('click', () => {
        const v = input.value.trim();
        if (!v) { if (window.toast) window.toast('⚠️ Colle ta clé d\'abord'); return; }
        ls.set(LS_TOKEN, v);
        input.value = '';
        input.placeholder = 'Clé enregistrée ✓ (remplacer possible)';
        if (window.toast) window.toast('🔑 Clé enregistrée sur cet appareil');
    });
    document.getElementById('dvrTokenDel').addEventListener('click', () => {
        ls.del(LS_TOKEN);
        input.value = '';
        input.placeholder = 'Colle ta clé GitHub ici';
        if (window.toast) window.toast('🗑 Clé oubliée');
    });
    return p;
}

function openPanel() {
    const p = document.getElementById('dvrPanel') || createPanel();
    selected = published.theme;
    touched = false;
    refreshPanel();
    p.classList.add('open');
    const card = p.querySelector('.dvr-card');
    try { card.focus({ preventScroll: true }); } catch (e) {}
    fetchConfig().then(c => {
        if (c && !touched) selected = c.theme;
        refreshPanel();
    }).catch(() => {});
}

async function publish() {
    if (!CONFIGURED) { if (window.toast) window.toast('⚠️ Configure GIST_ID dans decor.js'); return; }
    const input = document.getElementById('dvrToken');
    if (input && input.value.trim()) {
        ls.set(LS_TOKEN, input.value.trim());
        input.value = '';
        input.placeholder = 'Clé enregistrée ✓ (remplacer possible)';
    }
    const token = ls.get(LS_TOKEN);
    if (!token) {
        if (window.toast) window.toast('🔑 Ajoute ta clé GitHub d\'abord');
        if (input) input.focus();
        return;
    }

    const btn = document.getElementById('dvrPublish');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Publication…'; }
    try {
        const now = Date.now();
        const r = await fetch(API_URL, {
            method: 'PATCH',
            headers: {
                'Accept': 'application/vnd.github+json',
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                files: { [GIST_FILE]: { content: JSON.stringify({ theme: selected, updated: now }, null, 2) } }
            })
        });
        if (r.ok) {
            published = { theme: selected, updated: now };
            ls.set(LS_CACHE, JSON.stringify(published));
            applyToIntro(published.theme);
            refreshPanel();
            if (window.toast) window.toast('✅ Publié pour tous : ' + optionLabel(selected));
        } else if (r.status === 401 || r.status === 403) {
            if (window.toast) window.toast('🔑 Clé refusée — vérifie la permission Gists (write)');
        } else if (r.status === 404) {
            if (window.toast) window.toast('❓ Gist introuvable — vérifie GIST_ID et la clé');
        } else {
            if (window.toast) window.toast('⚠️ Erreur GitHub (' + r.status + ')');
        }
    } catch (e) {
        if (window.toast) window.toast('📡 Pas de réseau — réessaie');
    }
    if (btn) { btn.disabled = false; btn.textContent = '🚀 Publier pour tous'; }
}

/* Aperçu plein écran du décor choisi (6 s, clic ou Échap pour fermer) */
function preview(id) {
    const old = document.getElementById('dvrPreview');
    if (old) old.remove();
    const themeId = id || selected || published.theme;
    const t = resolve(themeId);
    const pv = document.createElement('div');
    pv.id = 'dvrPreview';
    pv.style.cssText = 'position:fixed;inset:0;z-index:10002;background:#000;cursor:pointer;';
    if (t) buildDecor(pv, t);
    const hint = document.createElement('div');
    hint.textContent = t ? ('Aperçu : ' + t.name + ' — cliquez pour fermer') : 'Décor désactivé — cliquez pour fermer';
    hint.style.cssText = 'position:absolute;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);z-index:3;color:#8b93a7;font-size:.8rem;background:rgba(0,0,0,.5);padding:6px 12px;border-radius:8px;white-space:nowrap;';
    pv.appendChild(hint);
    pv.addEventListener('click', () => pv.remove());
    document.body.appendChild(pv);
    setTimeout(() => pv.remove(), 6000);
}

/* ── 7. ACCÈS ADMIN CACHÉ ── */
/* a) 5 taps rapides sur l'horloge (desktop ou mobile) */
let taps = 0, tapTimer = null;
function adminTap() {
    taps++;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => taps = 0, 2000);
    if (taps >= 5) { taps = 0; openPanel(); }
}
['.clock-display', '.mh-clock'].forEach(sel => {
    const el = document.querySelector(sel);
    if (el) el.addEventListener('click', adminTap);
});
/* b) #deco dans l'URL (raccourci à mettre en favori) */
if (location.hash === '#deco') openPanel();
window.addEventListener('hashchange', () => { if (location.hash === '#deco') openPanel(); });
/* c) Échap ferme panneau / aperçu sans toucher à la sidebar */
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const pv = document.getElementById('dvrPreview');
    const p = document.getElementById('dvrPanel');
    if (pv) { pv.remove(); e.stopPropagation(); }
    else if (p && p.classList.contains('open')) { p.classList.remove('open'); e.stopPropagation(); }
}, true);

/* Console : TeslaDecor.open(), TeslaDecor.preview('off'), TeslaDecor.publish('noel'), TeslaDecor.status() */
window.TeslaDecor = {
    open: openPanel,
    preview: preview,
    publish(id) { if (validId(id)) { selected = id; return publish(); } },
    status() { return published; },
    themes: THEMES
};
})();
