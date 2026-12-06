/* ▶ TeslaTV — Reprise de lecture + lecteur boosté.
   Fichier autonome : mémorise la position de chaque enregistrement cloud,
   affiche progression + pastille « Reprendre / Vu » sur les lignes, reprend
   automatiquement à la bonne seconde, et ajoute Début / −30 s / +30 s / vitesse. */
(function(){
  'use strict';
  if(window.__rpLoaded)return;window.__rpLoaded=1;
  var KEY='teslatv_resume',SKEY='teslatv_speed';
  var store={},speed=1,lastWrite=0,obsTimer=null;
  var attached=false,hookUrl=null,resumed=false;
  try{store=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){store={};}
  try{speed=parseFloat(localStorage.getItem(SKEY))||1;}catch(e){}
  var SPEEDS=[1,1.25,1.5,2];

  var ICONS={
    play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    restart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4v6h6"/><path d="M3.5 15a9 9 0 1 0 2-9.4L1 10"/></svg>',
    back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 17l-5-5 5-5"/><path d="M18 17l-5-5 5-5"/></svg>',
    fwd:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 17l5-5-5-5"/><path d="M6 17l5-5-5-5"/></svg>'
  };

  var CSS=`
#rp-toasts{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:10007;display:flex;flex-direction:column;align-items:center;gap:10px;width:min(440px,calc(100vw - 28px));pointer-events:none;}
.rp-toast{pointer-events:auto;position:relative;overflow:hidden;display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;border-radius:14px;background:linear-gradient(160deg,rgba(30,39,56,.96),rgba(13,17,28,.97));border:1px solid rgba(0,217,255,.35);box-shadow:0 14px 44px rgba(0,0,0,.55);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);opacity:0;transform:translateY(16px) scale(.97);transition:opacity .28s cubic-bezier(.2,.9,.3,1.2),transform .28s cubic-bezier(.2,.9,.3,1.2);}
.rp-toast.rp-in{opacity:1;transform:none;}
.rp-toast.rp-out{opacity:0;transform:translateY(10px) scale(.96);}
.rp-toast[data-t=success]{border-color:rgba(47,230,167,.4);}
.rp-tt{font-weight:700;font-size:.9rem;color:#fff;}
.rp-sb{font-size:.75rem;color:#8b93a7;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.rp-tx{flex:1;min-width:0;}
.rp-act{flex:none;min-height:36px;padding:0 12px;border-radius:10px;border:1px solid rgba(0,217,255,.45);background:rgba(0,217,255,.1);color:#33e3ff;font-family:'Inter',sans-serif;font-weight:700;font-size:.78rem;cursor:pointer;transition:background .15s ease,transform .15s ease;}
.rp-act:hover{background:rgba(0,217,255,.2);}
.rp-act:active{transform:scale(.95);}
.rp-prog{height:4px;border-radius:2px;background:rgba(255,255,255,.08);margin-top:7px;overflow:hidden;}
.rp-prog i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,#00d9ff,#2fe6a7);box-shadow:0 0 8px rgba(0,217,255,.5);transition:width .4s ease;}
.rp-chip{display:inline-flex;align-items:center;gap:5px;margin-top:7px;padding:4px 10px;border-radius:999px;border:1px solid rgba(0,217,255,.4);background:rgba(0,217,255,.09);color:#33e3ff;font-family:'Inter',sans-serif;font-weight:700;font-size:.72rem;cursor:pointer;transition:background .15s ease,box-shadow .15s ease,transform .15s ease;font-variant-numeric:tabular-nums;}
.rp-chip:hover{background:rgba(0,217,255,.18);box-shadow:0 0 12px rgba(0,217,255,.3);}
.rp-chip:active{transform:scale(.95);}
.rp-chip svg{width:11px;height:11px;}
.rp-chip.rp-watched{border-color:rgba(47,230,167,.45);background:rgba(47,230,167,.09);color:#2fe6a7;}
.rp-chip.rp-watched:hover{background:rgba(47,230,167,.18);box-shadow:0 0 12px rgba(47,230,167,.3);}
.rp-bar{display:flex;align-items:center;gap:8px;padding:10px 12px;background:rgba(10,14,23,.85);border-top:1px solid rgba(255,255,255,.08);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);}
.rp-btn{flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;gap:7px;border-radius:11px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#c6cbd9;font-family:'Inter',sans-serif;font-weight:700;font-size:.82rem;cursor:pointer;transition:background .15s ease,color .15s ease,box-shadow .15s ease,transform .1s ease;touch-action:manipulation;font-variant-numeric:tabular-nums;}
.rp-btn:hover{background:rgba(0,217,255,.12);border-color:rgba(0,217,255,.4);color:#33e3ff;box-shadow:0 0 14px rgba(0,217,255,.2);}
.rp-btn:active{transform:scale(.94);}
.rp-btn svg{width:16px;height:16px;flex:none;}
.rp-speed{flex:0 0 76px;color:#33e3ff;border-color:rgba(0,217,255,.35);background:rgba(0,217,255,.08);}
.rp-bubble{position:absolute;top:64px;right:18px;z-index:30;padding:8px 14px;border-radius:12px;background:rgba(4,7,14,.8);border:1px solid rgba(0,217,255,.4);color:#33e3ff;font-family:'Syne',sans-serif;font-weight:800;font-size:1rem;pointer-events:none;animation:rp-bub .7s ease forwards;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);}
@keyframes rp-bub{0%{opacity:0;transform:scale(.7);}20%{opacity:1;transform:scale(1.08);}45%{transform:scale(1);}100%{opacity:0;transform:translateY(-10px);}}
@media (prefers-reduced-motion:reduce){.rp-toast{transition:none!important;}.rp-bubble{animation:none!important;opacity:0;}.rp-prog i{transition:none!important;}}
`;
  var st=document.createElement('style');st.id='rp-style';st.textContent=CSS;document.head.appendChild(st);

  function fmt(t){
    t=Math.max(0,Math.floor(t||0));
    var h=Math.floor(t/3600),m=Math.floor((t%3600)/60),s=t%60;
    function p(n){return (n<10?'0':'')+n;}
    return h>0?h+':'+p(m)+':'+p(s):m+':'+p(s);
  }
  function isCloud(u){return typeof u==='string'&&u.indexOf('blob:')!==0&&u.indexOf('http')===0;}
  function persist(){
    var ks=Object.keys(store);
    if(ks.length>80){ks.sort(function(a,b){return (store[b].ts||0)-(store[a].ts||0);});for(var i=80;i<ks.length;i++)delete store[ks[i]];}
    try{localStorage.setItem(KEY,JSON.stringify(store));}catch(e){}
    lastWrite=Date.now();decorateRows();
  }

  /* ---------- toast avec action ---------- */
  function toast(title,sub,actLabel,actFn,type,duration){
    var box=document.getElementById('rp-toasts');
    if(!box){box=document.createElement('div');box.id='rp-toasts';document.body.appendChild(box);}
    while(box.children.length>=2)box.removeChild(box.firstChild);
    var t=document.createElement('div');t.className='rp-toast';t.setAttribute('data-t',type||'info');
    t.innerHTML='<div class="rp-tx"><div class="rp-tt"></div><div class="rp-sb"></div></div>';
    t.querySelector('.rp-tt').textContent=title;
    var sb=t.querySelector('.rp-sb');sb.textContent=sub||'';sb.style.display=sub?'':'none';
    var timer=null;
    function close(){if(timer){clearTimeout(timer);timer=null;}if(!t.parentNode)return;t.classList.remove('rp-in');t.classList.add('rp-out');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},260);}
    if(actLabel){var b=document.createElement('button');b.className='rp-act';b.textContent=actLabel;b.onclick=function(){if(actFn)actFn();close();};t.appendChild(b);}
    box.appendChild(t);
    requestAnimationFrame(function(){requestAnimationFrame(function(){t.classList.add('rp-in');});});
    if(duration>0)timer=setTimeout(close,duration);
    return close;
  }

  /* ---------- lecteur ---------- */
  function pbOpen(){var ov=document.getElementById('pbOverlay');return !!(ov&&ov.classList.contains('open'));}
  function bubble(card,txt){
    if(!card)return;
    var old=card.querySelector('.rp-bubble');if(old)old.parentNode.removeChild(old);
    var b=document.createElement('div');b.className='rp-bubble';b.textContent=txt;card.appendChild(b);
    setTimeout(function(){if(b.parentNode)b.parentNode.removeChild(b);},720);
  }
  function speedLabel(){var b=document.querySelector('.rp-speed');if(b)b.textContent=(speed+'').replace('.',',')+'×';}
  function setSpeed(v,rate){
    speed=rate;try{localStorage.setItem(SKEY,String(rate));}catch(e){}
    v.playbackRate=rate;speedLabel();
  }
  function ensureBar(v){
    var card=v.closest('.pb-card');if(!card||card.querySelector('.rp-bar'))return card;
    card.style.position='relative';
    var bar=document.createElement('div');bar.className='rp-bar';
    bar.innerHTML='<button class="rp-btn" data-rp="start" title="Revenir au début">'+ICONS.restart+'<span>Début</span></button>'
      +'<button class="rp-btn" data-rp="b30" title="Reculer de 30 secondes">'+ICONS.back+'<span>30 s</span></button>'
      +'<button class="rp-btn" data-rp="f30" title="Avancer de 30 secondes">'+ICONS.fwd+'<span>30 s</span></button>'
      +'<button class="rp-btn rp-speed" data-rp="speed" title="Vitesse de lecture"></button>';
    bar.onclick=function(e){
      var b=e.target.closest?e.target.closest('[data-rp]'):null;if(!b)return;
      e.stopPropagation();
      var a=b.getAttribute('data-rp'),d=v.duration;
      if(a==='start'){v.currentTime=0;if(isCloud(v.src)){delete store[v.src];persist();}bubble(card,'Début');}
      else if(a==='b30'){v.currentTime=Math.max(0,v.currentTime-30);bubble(card,'−30 s');}
      else if(a==='f30'){v.currentTime=Math.min(isFinite(d)?d:1e9,v.currentTime+30);bubble(card,'+30 s');}
      else if(a==='speed'){var i=SPEEDS.indexOf(speed);setSpeed(v,SPEEDS[(i+1)%SPEEDS.length]);bubble(card,(speed+'').replace('.',',')+'×');}
    };
    card.appendChild(bar);speedLabel();
    return card;
  }
  function tryResume(v){
    if(!isCloud(v.src))return;
    var p=store[v.src];if(!p||!p.d)return;
    var d=v.duration;if(!isFinite(d)||d<=0)return;
    var title=(document.getElementById('pbTitle')||{}).textContent||'';
    if(p.w||p.t>=d*0.92){toast('Déjà vu ✓','Lecture depuis le début',null,null,'success',3500);return;}
    if(p.t>20&&p.t<d-45){
      v.currentTime=p.t;
      toast('Reprise à '+fmt(p.t),title,'Depuis le début',function(){v.currentTime=0;},'info',6000);
    }
  }
  function attach(v){
    v.addEventListener('loadedmetadata',function(){if(!resumed&&pbOpen()){resumed=true;tryResume(v);}});
    v.addEventListener('timeupdate',function(){
      if(!pbOpen()||!isCloud(v.src))return;
      var d=v.duration;if(!isFinite(d)||d<=0)return;
      var t=v.currentTime,prev=store[v.src]||{};
      store[v.src]={t:t,d:d,ts:Date.now(),w:(t/d>=0.92||prev.w)?1:0};
      if(Date.now()-lastWrite>4000)persist();
    });
    v.addEventListener('pause',function(){if(pbOpen())persist();});
    v.addEventListener('ended',function(){
      if(!isCloud(v.src))return;
      var d=v.duration;if(!isFinite(d)||d<=0)return;
      store[v.src]={t:d,d:d,ts:Date.now(),w:1};persist();
      toast('Lecture terminée ✓','Marqué comme vu','Revoir',function(){v.currentTime=0;v.play().catch(function(){});},'success',5000);
    });
  }
  function capture(v){
    if(!isCloud(v.src))return;
    var d=v.duration;if(!isFinite(d)||d<=0)return;
    var prev=store[v.src]||{};
    store[v.src]={t:v.currentTime,d:d,ts:Date.now(),w:(v.currentTime/d>=0.92||prev.w)?1:0};
    persist();
  }
  setInterval(function(){
    var v=document.getElementById('pbVideo');if(!v)return;
    if(pbOpen()){
      if(!attached){attach(v);attached=true;}
      if(hookUrl!==v.src){
        hookUrl=v.src;resumed=false;
        ensureBar(v);v.playbackRate=speed;
        if(v.readyState>=1){resumed=true;tryResume(v);}
      }else if(!resumed&&v.readyState>=1){resumed=true;tryResume(v);}
    }else if(hookUrl){
      capture(v);hookUrl=null;
      var bar=document.querySelector('.rp-bar');if(bar)bar.parentNode.removeChild(bar);
    }
  },400);

  document.addEventListener('keydown',function(e){
    if(!pbOpen())return;
    var tag=(e.target&&e.target.tagName)||'';if(tag==='INPUT'||tag==='TEXTAREA')return;
    var v=document.getElementById('pbVideo');if(!v)return;
    if(e.key==='ArrowLeft'){v.currentTime=Math.max(0,v.currentTime-30);bubble(v.closest('.pb-card'),'−30 s');}
    else if(e.key==='ArrowRight'){var d=v.duration;v.currentTime=Math.min(isFinite(d)?d:1e9,v.currentTime+30);bubble(v.closest('.pb-card'),'+30 s');}
  });
  window.addEventListener('pagehide',function(){var v=document.getElementById('pbVideo');if(v&&pbOpen())capture(v);});
  document.addEventListener('visibilitychange',function(){if(document.hidden){var v=document.getElementById('pbVideo');if(v&&pbOpen())capture(v);}});

  /* ---------- lignes de la bibliothèque ---------- */
  function decorateRows(){
    var body=document.getElementById('epgBody');if(!body)return;
    Array.prototype.forEach.call(body.querySelectorAll('.rec-row'),function(row){
      var info=row.querySelector('.rec-info');if(!info)return;
      var a=row.querySelector('.rec-acts a[download]');if(!a)return;
      var url=a.getAttribute('href'),p=store[url];
      var prog=info.querySelector('.rp-prog'),chip=info.querySelector('.rp-chip');
      if(!p||!p.d||p.t<20){if(prog)prog.parentNode.removeChild(prog);if(chip)chip.parentNode.removeChild(chip);return;}
      var pct=Math.min(100,Math.round(p.t/p.d*100));
      if(!prog){prog=document.createElement('div');prog.className='rp-prog';prog.innerHTML='<i></i>';info.appendChild(prog);}
      prog.firstChild.style.width=pct+'%';
      var watched=!!p.w||pct>=92;
      if(!chip){
        chip=document.createElement('button');chip.type='button';chip.className='rp-chip';info.appendChild(chip);
        chip.onclick=function(e){
          e.stopPropagation();
          var pb=row.querySelector('[data-act="playfile"],[data-act="playc"]');if(pb)pb.click();
        };
      }
      var sig=(watched?'w':'r')+fmt(p.t);
      if(chip.getAttribute('data-sig')!==sig){
        chip.setAttribute('data-sig',sig);
        chip.className='rp-chip'+(watched?' rp-watched':'');
        chip.innerHTML=watched?ICONS.check+'Vu':ICONS.play+fmt(p.t);
        chip.title=watched?'Déjà vu — relire depuis le début':'Reprendre à '+fmt(p.t)+' / '+fmt(p.d);
      }
    });
  }
  var mo=new MutationObserver(function(){clearTimeout(obsTimer);obsTimer=setTimeout(decorateRows,200);});
  function start(){mo.observe(document.body,{childList:true,subtree:true});decorateRows();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
