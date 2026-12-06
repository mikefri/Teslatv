/* 📡 TeslaTV — Scan par host v8 : mode assisté en 3 étapes + mode avancé.
   Wizard guidé avec instructions contextuelles, progression claire. */
(function(){
  'use strict';
  if(window.__shLoaded)return;window.__shLoaded=1;

  var EDGES=['r','n-2-1','n-2-2','n-5-1','n-5-2'];
  var seeds=[],channels=[],hosts=[],manual=[],results=[],learned=[],hostPats=[],schemeByHost={};
  var running=false,stopFlag=false,queue=[],active=0,done=0,total=0,ctrls=[],foundSet={},skipped=0;
  var CONC=6,TIMEOUT=8000,CAP=5000,expand=true,onlyOk=false,chQuery='',route='auto';
  var mode='both',defaultScheme='https';
  var opt={seps:{'':true,'-':true,'_':true},cases:'both',aliases:true,prefixAll:false,firstHit:true,hd:true};
  var groupsOn={tnt:true,news:true,sport:true,canal:true,cine:true,jeunesse:true,docs:true,musique:true,life:true,regions:true};
  var tally={hls:0,s404:0,s403:0,s429:0,to:0,other:0};
  var lastLog=[];
  var proxyBase=location.origin+'/api/proxy?url=';
  if(location.hostname.endsWith('github.io'))proxyBase='https://teslatv01.vercel.app/api/proxy?url=';
  var hlsInst=null;
  var wizardStep=1;
  var GROUPS={tnt:'TNT & généralistes',news:'Info',sport:'Sport',canal:'Canal+ / OCS',cine:'Cinéma & séries',jeunesse:'Jeunesse',docs:'Découverte',musique:'Musique',life:'Lifestyle',regions:'Régionaux'};

  var DICO_RAW=[
'TF1|tnt|tf1,tf1hd','France 2|tnt|f2,france2,fr2','France 3|tnt|f3,france3,fr3','France 4|tnt|f4,france4','France 5|tnt|f5,france5','M6|tnt|m6,m6hd','Arte|tnt|arte,artehd','C8|tnt|c8,d8','W9|tnt|w9,w9hd','TMC|tnt|tmc,tmchd','TFX|tnt|tfx,nt1','NRJ 12|tnt|nrj12,nrj','CStar|tnt|cstar,d17','Gulli|tnt|gulli','TF1 Séries Films|tnt|tf1seriesfilms,hd1',"L'Équipe|tnt|lequipe,lequipe21,equipe21",'6ter|tnt|6ter','RMC Story|tnt|rmcstory,numero23','RMC Découverte|tnt|rmcdecouverte,rmcdec','Chérie 25|tnt|cherie25,cherie','LCI|tnt|lci','CNews|tnt|cnews,itele','BFM TV|tnt|bfmtv,bfm','Franceinfo|tnt|franceinfo,franceinfotv','LCP|tnt|lcp','TV5 Monde|tnt|tv5monde,tv5','Paris Première|tnt|parispremiere','RTL9|tnt|rtl9','Teva|tnt|teva','TV Breizh|tnt|tvbreizh','AB1|tnt|ab1','AB3|tnt|ab3','Kto|tnt|kto',
'BFM Business|news|bfmbusiness','BFM Paris|news|bfmparis','BFM Lyon|news|bfmlyon','BFM Marseille|news|bfmmarseille','BFM Lille|news|bfmlille','BFM Grand Littoral|news|bfmgrandlittoral','BFM Normandie|news|bfmnormandie','BFM Alsace|news|bfmalsace','BFM Toulouse|news|bfmtoulouse','BFM Bordeaux|news|bfmbordeaux','Euronews|news|euronews','France 24|news|france24','Public Sénat|news|publicsenat','i24news|news|i24,i24news','TV5 Monde Info|news|tv5mondeinfo','France 24 English|news|france24english',
'beIN Sports 1|sport|beinsports1,bein1,bein','beIN Sports 2|sport|beinsports2,bein2','beIN Sports 3|sport|beinsports3,bein3','beIN Sports Max 1|sport|beinsportsmax1,beinmax1','beIN Sports Max 2|sport|beinsportsmax2,beinmax2','RMC Sport 1|sport|rmcsport1,rmcsport','RMC Sport 2|sport|rmcsport2','RMC Sport 3|sport|rmcsport3','RMC Sport 4|sport|rmcsport4','Eurosport 1|sport|eurosport1,eurosport','Eurosport 2|sport|eurosport2','Canal+ Sport|sport|canalplussport','Canal+ Premier League|sport|canalpluspremierleague','Foot+|sport|footplus','Rugby+|sport|rugbyplus','Golf+|sport|golfplus','Automoto|sport|automoto','Sport en France|sport|sportenfrance','Infosport+|sport|infosport,infosportplus','OL TV|sport|oltv','Multisports 1|sport|multisports1','Multisports 2|sport|multisports2',
'Canal+|canal|canalplus,cplus,canal','Canal+ Cinéma|canal|canalpluscinema','Canal+ Séries|canal|canalplusseries','Canal+ Family|canal|canalplusfamily','Canal+ Docs|canal|canalplusdocs','Canal+ Grand Écran|canal|canalplusgrandecran','Canal+ Premier|canal|canalpluspremier','Ciné+ Premier|canal|cinepremier,cinepluspremier','Ciné+ Frisson|canal|cinefrisson','Ciné+ Émotion|canal|cineemotion','Ciné+ Famiz|canal|cinefamiz','Ciné+ Club|canal|cineclub','Ciné+ Classic|canal|cineclassic','OCS Max|canal|ocsmax','OCS City|canal|ocscity','OCS Choc|canal|ocschoc','OCS Geants|canal|ocsgeants','OCS Pulp|canal|ocspulp','Ciné+ OCS|canal|cineocs',
'Action|cine|action','Paramount Channel|cine|paramount','TCM|cine|tcm','Warner TV|cine|warnertv','Polar+|cine|polarplus','Série Club|cine|serieclub','13e Rue|cine|13erue','Syfy|cine|syfy','Comedy Central|cine|comedycentral','BET|cine|bet','MTV|cine|mtv','Novelas TV|cine|novelas','Nollywood TV|cine|nollywood','A+|cine|aplus','Zee Magic|cine|zeemagic','Altice Studio|cine|alticestudio','DreamWorks|cine|dreamworks',
'Piwi+|jeunesse|piwiplus,piwi','Télétoon+|jeunesse|teletoonplus,teletoon','Nickelodeon|jeunesse|nickelodeon,nick','Nickelodeon Junior|jeunesse|nickelodeonjunior,nickjr','Nickelodeon Teen|jeunesse|nickelodeonteen','Disney Channel|jeunesse|disneychannel,disney','Disney Junior|jeunesse|disneyjunior','Disney XD|jeunesse|disneyxd','Cartoon Network|jeunesse|cartoonnetwork','Boomerang|jeunesse|boomerang','Canal J|jeunesse|canalj','Tiji|jeunesse|tiji','Baby TV|jeunesse|babytv','Boing|jeunesse|boing','Toonami|jeunesse|toonami','Mangas|jeunesse|mangas','Gong|jeunesse|gong','Game One|jeunesse|gameone','J-One|jeunesse|jone',
'Planète+|docs|planeteplus','Planète+ A&E|docs|planeteplusae','Planète+ Crime|docs|planetepluscrime','National Geographic|docs|nationalgeographic,natgeo','Nat Geo Wild|docs|natgeowild','Discovery Channel|docs|discoverychannel,discovery','Discovery Science|docs|discoveryscience','Discovery Investigation|docs|discoveryinvestigation','Science & Vie TV|docs|sciencevie,scienceetvie',"Toute l'Histoire|docs|toutelhistoire",'Histoire TV|docs|histoire','Animaux|docs|animaux','Ushuaïa TV|docs|ushuaia','Crime District|docs|crimedistrict','Trek|docs|trek','MyZen TV|docs|myzen','Museum TV|docs|museum','Campagnes TV|docs|campagnes','Seasons|docs|seasons','Voyage|docs|voyage',
'M6 Music|musique|m6music','NRJ Hits|musique|nrjhits','Trace Urban|musique|traceurban','Trace Latina|musique|tracelatina','Trace Caribbean|musique|tracecaribbean','MCM|musique|mcm','MCM Top|musique|mcmtop','RFM TV|musique|rfmtv','Melody|musique|melody','Mezzo|musique|mezzo','Mezzo Live|musique|mezzolive','DJAZ|musique|djaz','Clubbing TV|musique|clubbing','MTV Hits|musique|mtvhits','CStar Hits|musique|cstarhits',
'My Cuisine|life|mycuisine','Demain TV|life|demain','Lux TV|life|lux',"Men's Up TV|life|mensup",'Fashion TV|life|fashion','Luxe TV|life|luxe','Moods|life|moods','Stingray Classica|life|stingrayclassica','Stingray Djazz|life|stingraydjazz','Stingray Brava|life|stingraybrava','Qwest TV|life|qwest','Culturebox|life|culturebox','France TV Slash|life|francetvslash,slash','France TV Séries|life|francetvseries','ADN|life|adn','Crunchyroll|life|crunchyroll',
'France 3 Alpes|regions|france3alpes','France 3 Alsace|regions|france3alsace','France 3 Aquitaine|regions|france3aquitaine','France 3 Auvergne|regions|france3auvergne','France 3 Basse-Normandie|regions|france3bassenormandie','France 3 Bourgogne|regions|france3bourgogne','France 3 Bretagne|regions|france3bretagne','France 3 Centre-Val de Loire|regions|france3centre','France 3 Champagne-Ardenne|regions|france3champagne','France 3 Corse Via Stella|regions|viastella,france3corse',"France 3 Côte d'Azur|regions|france3cotedazur",'France 3 Franche-Comté|regions|france3franchecomte','France 3 Haute-Normandie|regions|france3hautenormandie','France 3 Languedoc-Roussillon|regions|france3languedoc','France 3 Limousin|regions|france3limousin','France 3 Lorraine|regions|france3lorraine','France 3 Midi-Pyrénées|regions|france3midipyrenees','France 3 Nord-Pas-de-Calais|regions|france3nord','France 3 Paris Île-de-France|regions|france3paris','France 3 Pays de la Loire|regions|france3paysdelaloire','France 3 Picardie|regions|france3picardie','France 3 Poitou-Charentes|regions|france3poitou','France 3 Provence-Alpes|regions|france3provence','France 3 Rhône-Alpes|regions|france3rhone','France 3 Nouvelle-Aquitaine|regions|france3nouvelleaquitaine','France 3 Occitanie|regions|france3occitanie','France 3 Grand Est|regions|france3grandest','NoA|regions|noa','Via Occitanie|regions|viaoccitanie','TV7 Bordeaux|regions|tv7bordeaux','Télénantes|regions|telenantes','TV Tours|regions|tvtours','Canal 32|regions|canal32','Tébéo|regions|tebeo','TéléGrenoble|regions|telegrenoble','8 Mont-Blanc|regions|8montblanc','Wéo|regions|weo','Grand Lille TV|regions|grandlille','ViaMirabelle|regions|viamirabelle'
  ];
  function deacc(s){return s.normalize('NFD').replace(/[̀-ͯ]/g,'');}
  function norm(s){return deacc(s).toLowerCase().replace(/\+/g,'plus').replace(/['']/g,'').replace(/[^a-z0-9]+/g,'');}
  function words(s){return deacc(s).toLowerCase().replace(/\+/g,' plus ').replace(/['']/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);}
  function escReg(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
  var DICO=DICO_RAW.map(function(l,i){
    var p=l.split('|'),al=(p[2]||'').split(',').filter(Boolean);
    var wa=[words(p[0])].concat(al.map(function(a){return [norm(a)];}));
    return {i:i,name:p[0],group:p[1],wa:wa,slug:norm(p[0])};
  });
  var DEF_TPL=[
    {t:'/hls/{n}/index.m3u8',on:true},{t:'/live/{n}/index.m3u8',on:true},{t:'/{n}/master.m3u8',on:true},
    {t:'/shls/{n}/index.m3u8',on:true},{t:'/{n}/index.m3u8',on:true},{t:'/hls/live/{n}/index.m3u8',on:false},
    {t:'/live/{n}/master.m3u8',on:false},{t:'/{n}/playlist.m3u8',on:false},{t:'/out/v1/{n}/index.m3u8',on:false},
    {t:'/stream/{n}/master.m3u8',on:false},{t:'/tv/{n}/index.m3u8',on:false},{t:'/channels/{n}/index.m3u8',on:false}
  ];
  var templates=[];

  var CSS=`
#sh-fab{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:99990;display:flex;align-items:center;gap:9px;padding:13px 18px;border-radius:999px;border:1px solid rgba(0,217,255,.5);background:linear-gradient(135deg,rgba(0,217,255,.18),rgba(21,27,43,.95));color:#33e3ff;font-family:'Inter',sans-serif;font-weight:700;font-size:.9rem;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 24px rgba(0,217,255,.25);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .15s ease,box-shadow .15s ease;}
#sh-fab:hover{transform:translateY(-2px);box-shadow:0 14px 36px rgba(0,0,0,.55),0 0 34px rgba(0,217,255,.4);}
#sh-fab:active{transform:scale(.96);}
#sh-fab .sh-radar{width:10px;height:10px;border-radius:50%;background:#00d9ff;animation:sh-ping 1.8s ease-out infinite;}
@keyframes sh-ping{0%{box-shadow:0 0 0 0 rgba(0,217,255,.55);}100%{box-shadow:0 0 0 12px rgba(0,217,255,0);}}
#sh-overlay{position:fixed;inset:0;z-index:99991;display:none;flex-direction:column;background:rgba(4,7,14,.85);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);}
#sh-overlay.open{display:flex;}
.sh-panel{display:flex;flex-direction:column;width:min(1100px,95%);height:min(700px,95vh);margin:auto;background:linear-gradient(180deg,#1a2234,#0a0e17);border:1px solid rgba(0,217,255,.2);border-radius:20px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.7);}
.sh-head{display:flex;align-items:center;gap:14px;padding:18px 22px;border-bottom:1px solid rgba(255,255,255,.08);background:linear-gradient(180deg,#1e2738,#141b2c);}
.sh-title{font-family:'Syne',sans-serif;font-weight:800;font-size:1.2rem;background:linear-gradient(90deg,#fff,#00d9ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
.sh-x{margin-left:auto;width:38px;height:38px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c6cbd9;font-size:15px;cursor:pointer;}
.sh-x:hover{background:rgba(255,59,59,.15);border-color:rgba(255,59,59,.5);color:#ff5c5c;}
.sh-wizard{flex:1;display:flex;flex-direction:column;overflow:hidden;}
.sh-steps{display:flex;gap:0;padding:0 20px;border-bottom:1px solid rgba(255,255,255,.07);}
.sh-step{flex:1;padding:14px 10px;text-align:center;font-size:.78rem;font-weight:700;color:#5b6478;position:relative;transition:color .2s ease;}
.sh-step .sh-sn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;border:2px solid #5b6478;background:transparent;margin-right:8px;font-size:.82rem;transition:all .2s ease;}
.sh-step.active{color:#33e3ff;}
.sh-step.active .sh-sn{border-color:#00d9ff;background:#00d9ff;color:#04121a;box-shadow:0 0 14px rgba(0,217,255,.5);}
.sh-step.done{color:#2fe6a7;}
.sh-step.done .sh-sn{border-color:#2fe6a7;background:#2fe6a7;color:#04121a;}
.sh-step-body{flex:1;overflow-y:auto;padding:24px 28px;}
.sh-step-body::-webkit-scrollbar{width:8px;}
.sh-step-body::-webkit-scrollbar-thumb{background:rgba(0,217,255,.3);border-radius:4px;}
.sh-step-body::-webkit-scrollbar-track{background:rgba(255,255,255,.03);}
.sh-h2{font-family:'Syne',sans-serif;font-weight:800;font-size:1.05rem;color:#fff;margin-bottom:6px;}
.sh-desc{font-size:.82rem;color:#8b93a7;line-height:1.6;margin-bottom:18px;}
.sh-urlbox{width:100%;background:rgba(5,9,17,.7);border:1px solid rgba(255,255,255,.14);border-radius:12px;color:#fff;font-size:.85rem;padding:14px 16px;font-family:ui-monospace,monospace;transition:border-color .2s ease,box-shadow .2s ease;}
.sh-urlbox:focus{outline:none;border-color:#00d9ff;box-shadow:0 0 0 3px rgba(0,217,255,.15);}
.sh-urlbox::placeholder{color:#5b6478;}
.sh-tip{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;background:rgba(0,217,255,.06);border:1px solid rgba(0,217,255,.2);border-radius:10px;font-size:.75rem;color:#33e3ff;line-height:1.5;margin-top:12px;}
.sh-tip svg{flex:none;width:18px;height:18px;margin-top:1px;}
.sh-example{margin-top:14px;padding:12px 14px;background:rgba(255,183,0,.06);border:1px solid rgba(255,183,0,.2);border-radius:10px;font-size:.72rem;color:#ffb700;font-family:ui-monospace,monospace;word-break:break-all;}
.sh-grids{display:flex;flex-wrap:wrap;gap:10px;}
.sh-gchip{padding:10px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#c6cbd9;font-size:.78rem;font-weight:700;cursor:pointer;transition:all .15s ease;flex:1 1 140px;min-width:120px;text-align:center;}
.sh-gchip:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.25);}
.sh-gchip.on{border-color:rgba(0,217,255,.5);background:rgba(0,217,255,.12);color:#33e3ff;box-shadow:0 0 14px rgba(0,217,255,.2);}
.sh-summary{padding:14px 16px;background:rgba(0,217,255,.05);border:1px solid rgba(0,217,255,.2);border-radius:12px;margin-top:16px;font-size:.8rem;color:#c6cbd9;line-height:1.6;}
.sh-summary b{color:#33e3ff;}
.sh-summary .sh-ok{color:#2fe6a7;font-weight:700;}
.sh-summary .sh-warn{color:#ffb700;font-weight:700;}
.sh-foot{display:flex;align-items:center;gap:10px;padding:14px 22px;border-top:1px solid rgba(255,255,255,.08);background:#0d1117;}
.sh-foot-info{flex:1;font-size:.75rem;color:#8b93a7;}
.sh-foot-info b{color:#33e3ff;}
.sh-btn{min-height:44px;padding:0 20px;border-radius:11px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c6cbd9;font-family:'Inter',sans-serif;font-weight:700;font-size:.88rem;cursor:pointer;transition:all .15s ease;display:inline-flex;align-items:center;gap:8px;}
.sh-btn:hover{background:rgba(255,255,255,.1);color:#fff;}
.sh-btn:active{transform:scale(.96);}
.sh-btn:disabled{opacity:.4;cursor:default;}
.sh-btn.primary{background:linear-gradient(135deg,#00d9ff,#0090c8);border-color:rgba(120,230,255,.55);color:#04121a;box-shadow:0 6px 20px rgba(0,217,255,.3);}
.sh-btn.primary:hover{box-shadow:0 8px 26px rgba(0,217,255,.45);}
.sh-btn.danger{border-color:rgba(255,59,59,.45);color:#ff5c5c;background:rgba(255,59,59,.08);}
.sh-btn.ok{border-color:rgba(47,230,167,.45);color:#2fe6a7;background:rgba(47,230,167,.08);}
.sh-btn.ghost{background:transparent;border-color:rgba(255,255,255,.1);color:#8b93a7;}
.sh-prog{flex:1 1 160px;min-width:140px;height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden;}
.sh-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#00d9ff,#2fe6a7);box-shadow:0 0 10px rgba(0,217,255,.5);transition:width .25s ease;}
.sh-ptxt{font-size:.74rem;color:#8b93a7;font-variant-numeric:tabular-nums;min-width:120px;}
#sh-results{flex:1;overflow-y:auto;padding:18px;}
#sh-results::-webkit-scrollbar{width:8px;}
#sh-results::-webkit-scrollbar-thumb{background:rgba(0,217,255,.3);border-radius:4px;}
.sh-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);margin-bottom:7px;}
.sh-row.ok{border-color:rgba(47,230,167,.35);background:rgba(47,230,167,.05);}
.sh-row.ko{opacity:.55;}
.sh-dot{width:9px;height:9px;border-radius:50%;flex:none;}
.sh-row.ok .sh-dot{background:#2fe6a7;box-shadow:0 0 10px rgba(47,230,167,.6);}
.sh-row.ko .sh-dot{background:#ff3b3b;}
.sh-info{flex:1;min-width:0;}
.sh-name{font-size:.85rem;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sh-url{font-size:.68rem;color:#8b93a7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;}
.sh-ms{flex:none;font-size:.7rem;font-weight:700;color:#2fe6a7;background:rgba(47,230,167,.1);border:1px solid rgba(47,230,167,.3);padding:3px 8px;border-radius:999px;font-variant-numeric:tabular-nums;}
.sh-row.ko .sh-ms{color:#ff5c5c;background:rgba(255,59,59,.08);border-color:rgba(255,59,59,.3);}
.sh-mini{flex:none;width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#c6cbd9;cursor:pointer;font-size:13px;}
.sh-mini:hover{background:rgba(0,217,255,.15);border-color:rgba(0,217,255,.4);color:#33e3ff;}
.sh-group{margin-bottom:16px;}
.sh-group-h{display:flex;align-items:center;gap:10px;font-family:'Syne',sans-serif;font-weight:700;font-size:.95rem;color:#fff;margin-bottom:9px;padding-bottom:7px;border-bottom:1px solid rgba(255,255,255,.08);}
.sh-group-c{font-size:.72rem;color:#2fe6a7;font-weight:700;}
.sh-group-t{font-size:.72rem;color:#8b93a7;font-weight:400;}
.sh-empty{padding:30px 20px;text-align:center;color:#8b93a7;font-size:.85rem;line-height:1.6;}
.sh-diag{margin-bottom:14px;padding:12px 14px;border:1px solid rgba(0,217,255,.25);border-radius:12px;background:rgba(0,217,255,.04);font-size:.72rem;color:#8b93a7;font-variant-numeric:tabular-nums;}
.sh-diag b{color:#33e3ff;}
.sh-log{max-height:100px;overflow-y:auto;display:flex;flex-direction:column;gap:3px;margin-top:8px;font-family:ui-monospace,monospace;font-size:.64rem;}
.sh-log-row{display:flex;align-items:center;gap:6px;}
.sh-log-row .sh-st{flex:none;width:40px;text-align:center;font-weight:700;border-radius:5px;padding:1px 0;}
.sh-st.ok{color:#2fe6a7;background:rgba(47,230,167,.1);}
.sh-st.ko{color:#ff5c5c;background:rgba(255,59,59,.1);}
.sh-st.warn{color:#ffb700;background:rgba(255,183,0,.1);}
.sh-log-row .sh-lu{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#sh-toasts{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom,0px));z-index:99995;display:flex;flex-direction:column;align-items:center;gap:10px;width:min(440px,calc(100vw - 28px));pointer-events:none;}
.sh-toast{pointer-events:auto;display:flex;align-items:center;gap:10px;width:100%;padding:12px 14px;border-radius:14px;background:linear-gradient(160deg,rgba(30,39,56,.97),rgba(13,17,28,.98));border:1px solid rgba(0,217,255,.35);box-shadow:0 14px 44px rgba(0,0,0,.55);color:#fff;font-size:.85rem;font-weight:600;opacity:0;transform:translateY(14px);transition:all .28s cubic-bezier(.2,.9,.3,1.2);}
.sh-toast.in{opacity:1;transform:none;}
.sh-toast.out{opacity:0;transform:translateY(10px);}
.sh-toast.ok{border-color:rgba(47,230,167,.45);}
.sh-toast.err{border-color:rgba(255,59,59,.5);}
#sh-player{position:fixed;inset:0;z-index:99993;display:none;align-items:center;justify-content:center;background:rgba(4,7,14,.8);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:20px;}
#sh-player.open{display:flex;}
.sh-pcard{width:min(860px,100%);background:#0d1117;border:1px solid rgba(0,217,255,.3);border-radius:16px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6);}
.sh-phead{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#141b2c;border-bottom:1px solid rgba(255,255,255,.08);}
.sh-ptitle{flex:1;min-width:0;font-weight:700;font-size:.88rem;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#sh-video{width:100%;max-height:70vh;background:#000;display:block;}
.sh-adv-toggle{margin-top:16px;text-align:center;}
.sh-adv-link{background:none;border:none;color:#33e3ff;font-size:.78rem;font-weight:600;cursor:pointer;padding:6px 12px;border-radius:8px;font-family:'Inter',sans-serif;}
.sh-adv-link:hover{background:rgba(0,217,255,.1);}
#sh-advanced{display:none;position:fixed;inset:0;z-index:99992;background:rgba(4,7,14,.9);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);overflow-y:auto;padding:20px;}
#sh-advanced.open{display:block;}
.sh-adv-panel{max-width:1200px;margin:0 auto;background:#0a0e17;border:1px solid rgba(0,217,255,.2);border-radius:16px;padding:24px;position:relative;}
.sh-adv-close{position:absolute;top:16px;right:16px;width:36px;height:36px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c6cbd9;font-size:14px;cursor:pointer;}
.sh-adv-close:hover{background:rgba(255,59,59,.15);border-color:rgba(255,59,59,.5);color:#ff5c5c;}
.sh-adv-h{font-family:'Syne',sans-serif;font-weight:800;font-size:1.1rem;color:#fff;margin-bottom:16px;}
.sh-adv-section{margin-bottom:20px;padding:16px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:12px;}
.sh-adv-section h3{font-size:.85rem;font-weight:700;color:#33e3ff;margin-bottom:10px;}
.sh-adv-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;}
.sh-adv-row label{display:flex;align-items:center;gap:6px;font-size:.78rem;color:#c6cbd9;cursor:pointer;}
.sh-adv-row input[type=checkbox]{accent-color:#00d9ff;width:16px;height:16px;cursor:pointer;}
.sh-adv-row select{background:rgba(5,9,17,.8);border:1px solid rgba(255,255,255,.14);border-radius:8px;color:#fff;font-size:.78rem;padding:6px 10px;font-family:'Inter',sans-serif;}
.sh-adv-row input[type=range]{flex:1;accent-color:#00d9ff;}
.sh-adv-row b{color:#33e3ff;min-width:50px;text-align:right;font-variant-numeric:tabular-nums;}
@media (max-width:768px){.sh-panel{width:98%;height:98%;}.sh-step-body{padding:18px 16px;}.sh-grids{gap:8px;}.sh-gchip{flex:1 1 100%;}}
@media (prefers-reduced-motion:reduce){#sh-fab .sh-radar{animation:none;}.sh-toast,.sh-prog i{transition:none;}}
`;
  var st=document.createElement('style');st.id='sh-style';st.textContent=CSS;document.head.appendChild(st);

  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function toast(msg,type){
    var box=document.getElementById('sh-toasts');
    if(!box){box=document.createElement('div');box.id='sh-toasts';document.body.appendChild(box);}
    while(box.children.length>=3)box.removeChild(box.firstChild);
    var t=document.createElement('div');t.className='sh-toast'+(type?' '+type:'');t.textContent=msg;box.appendChild(t);
    requestAnimationFrame(function(){requestAnimationFrame(function(){t.classList.add('in');});});
    setTimeout(function(){t.classList.remove('in');t.classList.add('out');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},280);},3200);
  }
  function matchStyle(seg,wa){
    var pat=wa.map(escReg).join('[\\s_\\-]*');
    var m=seg.match(new RegExp('^(.*?)('+pat+')(.*)$','i'));
    if(!m||!m[2])return null;
    var core=m[2];
    var cas;
    if(core===core.toUpperCase())cas='upper';
    else if(core===core.toLowerCase())cas='lower';
    else if(core.charAt(0)===core.charAt(0).toUpperCase())cas='title';
    else cas='lower';
    return {prefix:m[1],suffix:m[3],sep:core.indexOf('_')>=0?'_':(core.indexOf('-')>=0?'-':''),cas:cas};
  }
  function nameFromUrl(u){
    try{
      var p=new URL(u).pathname,seg=p.split('/').filter(Boolean);
      var s=(seg[seg.length-1]||'').replace(/index\.m3u8$/i,'').replace(/playlist\.m3u8$/i,'');
      if(!s&&seg.length>1)s=seg[seg.length-2];
      s=s.replace(/^LIVE\$/i,'').replace(/\.m3u8$/i,'').replace(/[_\-]+/g,' ').trim();
      return s||new URL(u).hostname;
    }catch(e){return u;}
  }
  function extractUrls(txt){
    var re=/https?:\/\/[^\s"'<>]+?\.m3u8(?:\?[^\s"'<>]*)?/gi,m,out=[];
    while((m=re.exec(txt)))out.push(m[0].replace(/[)\],;]+$/,''));
    return out;
  }
  function directAllowed(u){return !(location.protocol==='https:'&&u.indexOf('http://')===0);}

  function learnTemplates(){
    learned=[];hostPats=[];var seen={},hseen={};
    seeds.forEach(function(s){
      var segs=s.path.split('?')[0].split('/').filter(Boolean);
      var matched=null;
      for(var i=0;i<segs.length&&!matched;i++){
        for(var d=0;d<DICO.length&&!matched;d++){
          for(var w=0;w<DICO[d].wa.length;w++){
            var st2=matchStyle(segs[i],DICO[d].wa[w]);
            if(st2){matched={idx:i,style:st2};break;}
          }
        }
      }
      var tpl,style=null;
      if(matched){
        var rep=segs.slice();rep[matched.idx]='{n}';
        tpl='/'+rep.join('/')+(s.path.indexOf('?')>=0?s.path.slice(s.path.indexOf('?')):'');
        style=matched.style;
      }else{
        var rep2=segs.slice(),ni=rep2.length-1;
        if(/index\.m3u8$/i.test(rep2[ni])&&ni>0)ni--;
        rep2[ni]='{n}';
        tpl='/'+rep2.join('/')+(s.path.indexOf('?')>=0?s.path.slice(s.path.indexOf('?')):'');
      }
      if(!seen[tpl]){seen[tpl]=1;learned.push({tpl:tpl,style:style,on:true,learned:true,srcUrl:s.url,host:s.host,scheme:s.scheme});}
      var labels=s.host.split('.');
      for(var li=0;li<labels.length;li++){
        for(var d2=0;d2<DICO.length;d2++){
          for(var w2=0;w2<DICO[d2].wa.length;w2++){
            var hs=matchStyle(labels[li],DICO[d2].wa[w2]);
            if(hs&&(hs.prefix||hs.suffix)){
              var nl=labels.slice();nl[li]='{n}';
              var ht=nl.join('.');
              if(!hseen[ht]){hseen[ht]=1;hostPats.push({tpl:ht,style:hs,srcHost:s.host,scheme:s.scheme});}
            }
          }
        }
      }
    });
    templates=learned.concat(DEF_TPL.map(function(x){return {tpl:x.t,style:null,on:learned.length?false:x.on,learned:false};}));
  }

  function writingsFor(entry,style){
    var out=[],seen={};
    function push(w){if(w&&!seen[w]){seen[w]=1;out.push(w);}}
    function applyCase(b,c){
      if(c==='upper')return b.toUpperCase();
      if(c==='title')return b.charAt(0).toUpperCase()+b.slice(1);
      return b;
    }
    if(style){entry.wa.forEach(function(wa){push(style.prefix+applyCase(wa.join(style.sep),style.cas)+style.suffix);});}
    var seps=Object.keys(opt.seps).filter(function(k){return opt.seps[k];});
    var cases=opt.cases==='both'?['lower','title','upper']:[opt.cases];
    var arrays=opt.aliases?entry.wa:[entry.wa[0]];
    arrays.forEach(function(wa){seps.forEach(function(sp){cases.forEach(function(c){push(applyCase(wa.join(sp),c));});});});
    return out;
  }

  function harvest(extraText,extraSrc){
    var found={},prio={json:4,champ:3,attribut:2,texte:1,gist:5,import:5,app:5};
    function add(u,name,src){
      try{
        var uu=new URL(u),prev=found[u];
        schemeByHost[uu.hostname]=uu.protocol.replace(':','');
        if(extraSrc&&src===extraSrc)defaultScheme=uu.protocol.replace(':','');
        if(!prev||prio[src]>prio[prev.src]||(name&&prio[src]>=prio[prev.src]&&name!==nameFromUrl(u))){
          found[u]={url:u,host:uu.hostname,path:uu.pathname+uu.search,name:name||nameFromUrl(u),src:src,scheme:uu.protocol.replace(':','')};
        }
      }catch(e){}
    }
    function inOurs(el){return el.closest&&(el.closest('#sh-overlay')||el.closest('#sh-player')||el.closest('#sh-advanced'));}
    document.querySelectorAll('textarea').forEach(function(el){
      if(inOurs(el))return;
      try{var j=JSON.parse(el.value);var arr=Array.isArray(j)?j:(j&&j.channels)||[];
        arr.forEach(function(c){if(c&&c.url&&c.name)add(c.url,c.name,'json');});}catch(e){}
    });
    document.querySelectorAll('textarea,input,pre,code,[contenteditable]').forEach(function(el){
      if(inOurs(el))return;
      extractUrls((el.value||el.textContent||'').replace(/\\\//g,'/')).forEach(function(u){add(u,null,'champ');});
    });
    var bt='';
    Array.prototype.forEach.call(document.body.childNodes,function(n){
      if(n.id==='sh-overlay'||n.id==='sh-fab'||n.id==='sh-toasts'||n.id==='sh-player'||n.id==='sh-advanced')return;
      bt+=(n.innerText||n.textContent||'')+'\n';
    });
    extractUrls(bt.replace(/\\\//g,'/')).forEach(function(u){add(u,null,'texte');});
    if(extraText){extractUrls(extraText.replace(/\\\//g,'/')).forEach(function(u){add(u,null,extraSrc||'import');});}
    seeds=Object.keys(found).map(function(k){return found[k];});
    channels=[];var pseen={};
    seeds.forEach(function(s){if(!pseen[s.path]){pseen[s.path]=1;channels.push(s);}});
    learnTemplates();buildHosts();
  }
  function buildHosts(){
    var map={};
    seeds.forEach(function(s){map[s.host]={id:s.host,tpl:null,scheme:s.scheme,group:s.host.indexOf('sfr.net')>=0?'SFR':'Détecté',expanded:false};});
    if(expand){
      seeds.forEach(function(s){
        var m=s.host.match(/^(r|n-\d+-\d+)\.(.+)$/);
        if(!m)return;
        var base=m[2],label=base.indexOf('redge')>=0?'Redge':base;
        EDGES.forEach(function(e){var h=e+'.'+base;if(!map[h])map[h]={id:h,tpl:null,scheme:s.scheme,group:label,expanded:true};});
      });
    }
    hostPats.forEach(function(p){if(!map[p.tpl])map[p.tpl]={id:p.tpl,tpl:p.tpl,style:p.style,scheme:p.scheme,group:'Motif host',expanded:false};});
    manual.forEach(function(h){if(!map[h])map[h]={id:h,tpl:h.indexOf('{n}')>=0?h:null,scheme:schemeByHost[h]||defaultScheme,group:h.indexOf('redge')>=0?'Redge':(h.indexOf('sfr')>=0?'SFR':'Perso'),expanded:false};});
    var prev={};hosts.forEach(function(h){prev[h.id]=h.checked;});
    hosts=[];
    if(seeds.length)hosts.push({id:'__origin__',tpl:null,scheme:null,group:'Origine',expanded:false,checked:prev['__origin__']!==false});
    Object.keys(map).sort().forEach(function(k){var e=map[k];e.checked=prev[k]!==undefined?prev[k]:true;hosts.push(e);});
  }
  function dicoEntries(){return DICO.filter(function(d){return groupsOn[d.group];});}

  function buildQueue(){
    queue=[];var seen={};
    var sel=hosts.filter(function(h){return h.checked;});
    var tpls=templates.filter(function(t){return t.on;});
    if(mode!=='dico'){
      var inc=channels.filter(function(c){return c.included;});
      sel.forEach(function(h){
        if(h.id!=='__origin__')return;
        inc.forEach(function(c){
          var s=seeds.filter(function(x){return x.path===c.path;})[0];
          if(s&&!seen[s.url]){seen[s.url]=1;queue.push({url:s.url,name:c.name,host:s.host,key:null});}
        });
      });
    }
    if(mode!=='connues'){
      var entries=dicoEntries();
      var realHosts=sel.filter(function(h){return h.id!=='__origin__';});
      var wr=entries.map(function(e){return writingsFor(e,tpls.length&&tpls[0].style?tpls[0].style:null);});
      var maxR=0;wr.forEach(function(w){if(w.length>maxR)maxR=w.length;});
      for(var r=0;r<maxR;r++){
        for(var ei=0;ei<entries.length;ei++){
          var w=wr[ei][r];if(!w)continue;
          for(var hi=0;hi<realHosts.length;hi++){
            var h=realHosts[hi];
            var hostWriting=h.tpl?writingsFor(entries[ei],h.style||{prefix:'',suffix:'',sep:'-',cas:'lower'})[r]:null;
            if(h.tpl&&!hostWriting)continue;
            var host=h.tpl?h.tpl.replace('{n}',hostWriting):h.id;
            var sch=h.scheme||defaultScheme||'https';
            for(var ti=0;ti<tpls.length;ti++){
              var t=tpls[ti];
              var writing=(t.style&&r===0)?writingsFor(entries[ei],t.style)[0]:w;
              if(!writing)continue;
              var u=sch+'://'+host+t.tpl.replace('{n}',writing);
              if(seen[u])continue;seen[u]=1;
              queue.push({url:u,name:entries[ei].name,host:host,key:(h.tpl||h.id)+'|'+entries[ei].i});
            }
          }
        }
      }
    }
    if(queue.length>CAP)queue=queue.slice(0,CAP);
    return queue.length;
  }

  function attempt(url,via,ctrl){
    var p=via==='direct'?fetch(url,{cache:'no-store',mode:'cors',signal:ctrl.signal}):fetch(proxyBase+encodeURIComponent(url),{cache:'no-store',signal:ctrl.signal});
    return p.then(function(r){return r.text().then(function(t){return {via:via,status:r.status,txt:t,ok:r.ok};});});
  }
  function probe(url){
    var ctrl=new AbortController();ctrls.push(ctrl);
    var to=setTimeout(function(){ctrl.abort();},TIMEOUT);
    var t0=performance.now();
    function fin(res){clearTimeout(to);return {ok:res.ok&&res.txt.indexOf('#EXTM3U')>=0,status:res.status,ms:Math.round(performance.now()-t0),snip:res.txt.slice(0,160),via:res.via};}
    var p;
    if(route==='proxy'||!directAllowed(url))p=attempt(url,'proxy',ctrl);
    else if(route==='direct')p=attempt(url,'direct',ctrl);
    else p=attempt(url,'direct',ctrl).then(function(res){if(res.ok&&res.txt.indexOf('#EXTM3U')>=0)return res;if(res.status===403||res.status===0)return attempt(url,'proxy',ctrl).catch(function(){return res;});return res;}).catch(function(){return attempt(url,'proxy',ctrl);});
    return p.then(fin).catch(function(e){clearTimeout(to);return {ok:false,status:0,ms:Math.round(performance.now()-t0),err:(e&&e.name==='AbortError')?(stopFlag?'arrêté':'timeout'):'réseau',snip:'',via:'-'};});
  }
  function pushLog(job,res){
    lastLog.unshift({url:job.url,ok:res.ok,status:res.status,err:res.err,via:res.via});
    if(lastLog.length>7)lastLog.pop();
    var box=document.getElementById('sh-log');box.innerHTML='';
    lastLog.forEach(function(l){
      var cls=l.ok?'ok':(l.status===403||l.status===429||l.err==='timeout'?'warn':'ko');
      var lbl=l.ok?'HLS':(l.err||(l.status||'✕'));
      var row=document.createElement('div');row.className='sh-log-row';
      row.innerHTML='<span class="sh-st '+cls+'">'+esc(lbl)+'</span><span class="sh-lu">'+esc(l.url)+'</span>';
      box.appendChild(row);
    });
    if(res.ok)tally.hls++;
    else if(res.status===404)tally.s404++;
    else if(res.status===403)tally.s403++;
    else if(res.status===429)tally.s429++;
    else if(res.err==='timeout')tally.to++;
    else tally.other++;
  }
  function startScan(){
    if(running)return;
    if(!hosts.some(function(h){return h.checked;})){toast('Coche au moins un host.','err');return;}
    var n=buildQueue();
    if(!n){toast('Rien à tester — coche un template ou un groupe.','err');return;}
    total=n;done=0;active=0;results=[];stopFlag=false;running=true;ctrls=[];foundSet={};skipped=0;
    tally={hls:0,s404:0,s403:0,s429:0,to:0,other:0};lastLog=[];
    document.getElementById('sh-log').innerHTML='';
    document.getElementById('sh-results').innerHTML='';
    renderWizard();
    pump();
  }
  function pump(){
    while(active<CONC&&queue.length&&!stopFlag){
      var job=queue.shift();
      if(opt.firstHit&&job.key&&foundSet[job.key]){skipped++;done++;updateProg(job);continue;}
      active++;
      (function(job){
        probe(job.url).then(function(res){
          active--;done++;
          if(res.ok&&job.key)foundSet[job.key]=1;
          pushLog(job,res);
          addResult(job,res);
          updateProg(job);
          pump();
        });
      })(job);
    }
    if(!queue.length&&active===0)finish();
  }
  function updateProg(job){
    document.getElementById('sh-bar').style.width=Math.round(done/total*100)+'%';
    document.getElementById('sh-ptxt').textContent=done+' / '+total+(skipped?' · '+skipped+' évités':'');
  }
  function finish(){
    running=false;
    var ok=results.filter(function(r){return r.ok;}).length;
    document.getElementById('sh-ptxt').textContent=done+' / '+total+' · terminé';
    toast(ok+' flux vivants trouvés.',ok?'ok':'err');
    renderWizard();
  }
  function stopScan(){stopFlag=true;queue=[];ctrls.forEach(function(c){try{c.abort();}catch(e){}});}
  function addResult(job,res){
    results.push({url:job.url,name:job.name,host:job.host,ok:res.ok,ms:res.ms,status:res.status,err:res.err,via:res.via});
    if(!res.ok&&opt.firstHit)return;
    var box=document.getElementById('sh-results');
    var gid='sh-g-'+job.host.replace(/[^a-z0-9]/gi,'_');
    var g=document.getElementById(gid);
    if(!g){
      g=document.createElement('div');g.className='sh-group';g.id=gid;
      g.innerHTML='<div class="sh-group-h"><span>'+esc(job.host)+'</span><span class="sh-group-c">0 ✅</span><span class="sh-group-t">0 testés</span></div>';
      box.appendChild(g);
    }
    var okc=g.querySelectorAll('.sh-row.ok').length+(res.ok?1:0);
    var tc=g.querySelectorAll('.sh-row').length+1;
    g.querySelector('.sh-group-c').textContent=okc+' ✅';
    g.querySelector('.sh-group-t').textContent=tc+' testés';
    var row=document.createElement('div');row.className='sh-row '+(res.ok?'ok':'ko');
    var badge=res.ok?res.ms+' ms':(res.err||(res.status||'✕'));
    row.innerHTML='<span class="sh-dot"></span><div class="sh-info"><div class="sh-name">'+esc(job.name)+'</div><div class="sh-url">'+esc(job.url)+'</div></div><span class="sh-ms">'+esc(badge)+'</span>';
    var cp=document.createElement('button');cp.className='sh-mini';cp.title='Copier l\'URL';cp.textContent='⧉';
    cp.onclick=function(){copyText(job.url);};
    var pl=document.createElement('button');pl.className='sh-mini';pl.title='Tester la lecture';pl.textContent='▶';
    pl.onclick=function(){preview(job.url,job.name);};
    row.appendChild(cp);row.appendChild(pl);
    g.appendChild(row);
  }

  function copyText(txt){
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){toast('Copié ✔','ok');},function(){var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copié ✔','ok');}catch(e){toast('Copie impossible.','err');}document.body.removeChild(ta);});}
    else{var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copié ✔','ok');}catch(e){toast('Copie impossible.','err');}document.body.removeChild(ta);}
  }
  function preview(url,name){
    var ov=document.getElementById('sh-player');
    document.getElementById('sh-ptitle').textContent=name;
    ov.classList.add('open');
    var v=document.getElementById('sh-video');
    function play(src){
      if(hlsInst){try{hlsInst.destroy();}catch(e){}hlsInst=null;}
      if(window.Hls&&Hls.isSupported()){hlsInst=new Hls({});hlsInst.loadSource(src);hlsInst.attachMedia(v);hlsInst.on(Hls.Events.MANIFEST_PARSED,function(){v.play().catch(function(){});});}
      else if(v.canPlayType('application/vnd.apple.mpegurl')){v.src=src;v.play().catch(function(){});}
      else toast('HLS non supporté.','err');
    }
    var useProxy=route==='proxy'||!directAllowed(url);
    function go(){play(useProxy?proxyBase+encodeURIComponent(url):url);}
    if(window.Hls)go();
    else{var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/hls.js@latest';s.onload=go;s.onerror=function(){toast('hls.js introuvable.','err');};document.head.appendChild(s);}
  }
  function closePlayer(){
    document.getElementById('sh-player').classList.remove('open');
    var v=document.getElementById('sh-video');try{v.pause();}catch(e){}
    if(hlsInst){try{hlsInst.destroy();}catch(e){}hlsInst=null;}
  }

  function applyAutoPreset(u){
    var uu;try{uu=new URL(u);}catch(e){toast('URL invalide.','err');return false;}
    var host=uu.hostname,path=uu.pathname+uu.search;
    defaultScheme=uu.protocol.replace(':','');
    if(!seeds.some(function(s){return s.url===u;}))harvest(u,'import');
    var L=null;
    for(var i=0;i<learned.length;i++){if(learned[i].srcUrl===u){L=learned[i];break;}}
    if(manual.indexOf(host)<0)manual.push(host);
    var em=host.match(/^(r|n-\d+-\d+)\.(.+)$/);
    if(em){EDGES.forEach(function(e){var h=e+'.'+em[2];if(manual.indexOf(h)<0)manual.push(h);});}
    if(L&&L.style){opt.cases=L.style.cas;opt.seps[L.style.sep]=true;}
    mode='both';
    buildHosts();
    hosts.forEach(function(h){
      if(h.id==='__origin__'){h.checked=true;return;}
      h.checked=(h.id===host)||(em&&h.id.indexOf(em[2])>=0);
    });
    return true;
  }

  function renderWizard(){
    var panel=document.querySelector('.sh-panel');if(!panel)return;
    panel.innerHTML='';
    panel.innerHTML='<div class="sh-head"><div class="sh-title">📡 Scan par host</div><button class="sh-x" id="sh-close" title="Fermer">✕</button></div>'
      +'<div class="sh-steps"><div class="sh-step'+(wizardStep>=1?' '+(wizardStep>1?'done':'active'):'')+'"><span class="sh-sn">'+(wizardStep>1?'✓':'1')+'</span>Coller une URL</div><div class="sh-step'+(wizardStep>=2?' '+(wizardStep>2?'done':'active'):'')+'"><span class="sh-sn">'+(wizardStep>2?'✓':'2')+'</span>Choisir les chaînes</div><div class="sh-step'+(wizardStep>=3?' active':'')+'"><span class="sh-sn">3</span>Scanner</div></div>'
      +'<div class="sh-wizard"></div>';
    var wiz=panel.querySelector('.sh-wizard');
    if(wizardStep===1){
      wiz.innerHTML='<div class="sh-step-body"><h2 class="sh-h2">Étape 1 : Colle une URL de chaîne qui marche</h2><p class="sh-desc">Le scanner va apprendre le motif (serveur, chemin, écriture) et l\'appliquer à toutes les chaînes françaises.</p><input class="sh-urlbox" id="sh-url" placeholder="https://..." autocomplete="off"><div class="sh-tip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg><span>Colle une URL <b>.m3u8</b> qui fonctionne chez toi. Par exemple depuis un fichier M3U, un site IPTV, ou ton application actuelle.</span></div><div class="sh-example">Exemple : http://212.102.60.80/Infosport/index.m3u8</div></div><div class="sh-foot"><button class="sh-btn ghost" id="sh-close">Annuler</button><div class="sh-foot-info">Le scanner va analyser cette URL pour apprendre le motif.</div><button class="sh-btn primary" id="sh-next" disabled>Continuer →</button></div>';
      var inp=document.getElementById('sh-url'),btn=document.getElementById('sh-next');
      inp.oninput=function(){btn.disabled=!/^https?:\/\/.+\.m3u8/i.test(inp.value.trim());};
      btn.onclick=function(){if(applyAutoPreset(inp.value.trim())){wizardStep=2;renderWizard();}};
      document.getElementById('sh-close').onclick=function(){document.getElementById('sh-overlay').classList.remove('open');};
    }else if(wizardStep===2){
      wiz.innerHTML='<div class="sh-step-body"><h2 class="sh-h2">Étape 2 : Quelles chaînes chercher ?</h2><p class="sh-desc">Coche les familles de chaînes à scanner. Le moteur testera chaque chaîne sur les serveurs détectés.</p><div class="sh-grids" id="sh-groups"></div><div class="sh-summary" id="sh-summary"></div><div class="sh-adv-toggle"><button class="sh-adv-link" id="sh-advbtn">⚙️ Mode avancé (réglages fins)</button></div></div><div class="sh-foot"><button class="sh-btn ghost" id="sh-back">← Retour</button><div class="sh-foot-info" id="sh-footinfo"></div><button class="sh-btn primary" id="sh-next">Continuer →</button></div>';
      var grid=document.getElementById('sh-groups');
      Object.keys(GROUPS).forEach(function(k){
        var b=document.createElement('button');b.className='sh-gchip'+(groupsOn[k]?' on':'');b.textContent=GROUPS[k];
        b.onclick=function(){groupsOn[k]=!groupsOn[k];b.classList.toggle('on',groupsOn[k]);updateSummary();};
        grid.appendChild(b);
      });
      function updateSummary(){
        var entries=dicoEntries();
        var sel=hosts.filter(function(h){return h.checked&&h.id!=='__origin__';});
        var tpls=templates.filter(function(t){return t.on;});
        var wcount=0;entries.forEach(function(e){wcount+=writingsFor(e,tpls.length&&tpls[0].style?tpls[0].style:null).length;});
        var avg=entries.length?wcount/entries.length:0;
        var est=Math.round(avg*tpls.length*sel.length*entries.length);
        document.getElementById('sh-summary').innerHTML='<b>'+entries.length+'</b> chaînes dans <b>'+Object.keys(groupsOn).filter(function(k){return groupsOn[k];}).length+'</b> familles<br>~<b>'+est+'</b> tests à effectuer'+(est>CAP?' (plafonné à '+CAP+')':'');
        document.getElementById('sh-footinfo').innerHTML='<b>'+sel.length+'</b> serveurs · <b>'+tpls.length+'</b> motifs de chemin';
      }
      updateSummary();
      document.getElementById('sh-back').onclick=function(){wizardStep=1;renderWizard();};
      document.getElementById('sh-next').onclick=function(){wizardStep=3;renderWizard();startScan();};
      document.getElementById('sh-advbtn').onclick=function(){document.getElementById('sh-advanced').classList.add('open');renderAdvanced();};
    }else{
      var ok=results.filter(function(r){return r.ok;}).length;
      wiz.innerHTML='<div class="sh-step-body"><h2 class="sh-h2">Étape 3 : Résultats</h2><p class="sh-desc">'+(running?'Scan en cours... Le moteur teste chaque combinaison et affiche les flux qui répondent.':'Scan terminé. '+ok+' flux trouvés.')+'</p><div class="sh-diag"><b>Diagnostic live :</b> HLS '+tally.hls+' · 404 '+tally.s404+' · 403 '+tally.s403+' · timeout '+tally.to+'<div class="sh-log" id="sh-log"></div></div><div style="display:flex;gap:10px;margin-bottom:14px;"><div class="sh-prog"><i id="sh-bar" style="width:'+Math.round(done/total*100)+'%"></i></div><span class="sh-ptxt" id="sh-ptxt">'+done+' / '+total+(skipped?' · '+skipped+' évités':'')+'</span></div><div id="sh-results">'+(results.length?'':'<div class="sh-empty">Aucun flux trouvé pour l\'instant.</div>')+'</div></div><div class="sh-foot"><button class="sh-btn ghost" id="sh-back">← Retour</button><div class="sh-foot-info"></div>'+(running?'<button class="sh-btn danger" id="sh-stop">■ Arrêter</button>':'<button class="sh-btn ok" id="sh-export"'+(ok?'':' disabled')+'>⬇ Exporter JSON</button>')+'<button class="sh-btn" id="sh-restart">↻ Recommencer</button></div>';
      document.getElementById('sh-results').innerHTML='';
      results.forEach(function(r){
        var gid='sh-g-'+r.host.replace(/[^a-z0-9]/gi,'_');
        var g=document.getElementById(gid);
        if(!g){
          g=document.createElement('div');g.className='sh-group';g.id=gid;
          g.innerHTML='<div class="sh-group-h"><span>'+esc(r.host)+'</span><span class="sh-group-c">0 ✅</span><span class="sh-group-t">0 testés</span></div>';
          document.getElementById('sh-results').appendChild(g);
        }
        var okc=g.querySelectorAll('.sh-row.ok').length+(r.ok?1:0);
        var tc=g.querySelectorAll('.sh-row').length+1;
        g.querySelector('.sh-group-c').textContent=okc+' ✅';
        g.querySelector('.sh-group-t').textContent=tc+' testés';
        var row=document.createElement('div');row.className='sh-row '+(r.ok?'ok':'ko');
        var badge=r.ok?r.ms+' ms':(r.err||(r.status||'✕'));
        row.innerHTML='<span class="sh-dot"></span><div class="sh-info"><div class="sh-name">'+esc(r.name)+'</div><div class="sh-url">'+esc(r.url)+'</div></div><span class="sh-ms">'+esc(badge)+'</span>';
        var cp=document.createElement('button');cp.className='sh-mini';cp.title='Copier l\'URL';cp.textContent='⧉';
        cp.onclick=function(){copyText(r.url);};
        var pl=document.createElement('button');pl.className='sh-mini';pl.title='Tester la lecture';pl.textContent='▶';
        pl.onclick=function(){preview(r.url,r.name);};
        row.appendChild(cp);row.appendChild(pl);
        g.appendChild(row);
      });
      document.getElementById('sh-back').onclick=function(){wizardStep=2;renderWizard();};
      document.getElementById('sh-restart').onclick=function(){wizardStep=1;results=[];renderWizard();};
      if(running)document.getElementById('sh-stop').onclick=stopScan;
      else if(ok)document.getElementById('sh-export').onclick=function(){
        var ch=results.filter(function(r){return r.ok;}).map(function(r,i){return {id:9000+i,name:r.name,logo:'',category:'Scan',url:r.url};});
        var blob=new Blob([JSON.stringify({channels:ch},null,2)],{type:'application/json'});
        var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='scan-hosts.json';a.click();
        setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
        toast(ch.length+' chaînes exportées ✔','ok');
      };
    }
  }

  function renderAdvanced(){
    var adv=document.getElementById('sh-advanced');
    adv.innerHTML='<div class="sh-adv-panel"><button class="sh-adv-close" id="sh-advclose">✕</button><div class="sh-adv-h">⚙️ Mode avancé</div>'
      +'<div class="sh-adv-section"><h3>Variantes d\'écriture</h3><div class="sh-adv-row"><label><input type="checkbox" id="sh-sep0" '+(opt.seps['']?'checked':'')+'>aucun</label><label><input type="checkbox" id="sh-sep1" '+(opt.seps['-']?'checked':'')+'>tiret</label><label><input type="checkbox" id="sh-sep2" '+(opt.seps['_']?'checked':'')+'>underscore</label><select id="sh-case"><option value="both"'+(opt.cases==='both'?' selected':'')+'>min + Titre + MAJ</option><option value="lower"'+(opt.cases==='lower'?' selected':'')+'>minuscules</option><option value="title"'+(opt.cases==='title'?' selected':'')+'>Titre</option><option value="upper"'+(opt.cases==='upper'?' selected':'')+'>MAJUSCULES</option></select></div></div>'
      +'<div class="sh-adv-section"><h3>Options</h3><div class="sh-adv-row"><label><input type="checkbox" id="sh-alias" '+(opt.aliases?'checked':'')+'>alias</label><label><input type="checkbox" id="sh-hd" '+(opt.hd?'checked':'')+'>suffixes HD</label><label><input type="checkbox" id="sh-first" '+(opt.firstHit?'checked':'')+'>arrêt 1re trouvaille</label></div></div>'
      +'<div class="sh-adv-section"><h3>Réglages du scan</h3><div class="sh-adv-row"><span>Parallèle</span><input type="range" id="sh-conc" min="1" max="10" value="'+CONC+'"><b id="sh-concv">'+CONC+'</b></div><div class="sh-adv-row"><span>Timeout</span><input type="range" id="sh-timeout" min="2" max="20" value="'+(TIMEOUT/1000)+'"><b id="sh-timeoutv">'+(TIMEOUT/1000)+' s</b></div><div class="sh-adv-row"><span>Plafond</span><input type="range" id="sh-cap" min="500" max="30000" step="500" value="'+CAP+'"><b id="sh-capv">'+CAP+'</b></div></div>'
      +'<div class="sh-adv-section"><h3>Templates de chemin</h3><div id="sh-tpls"></div></div>'
      +'<button class="sh-btn primary" id="sh-advapply">Appliquer et fermer</button>'
      +'</div>';
    document.getElementById('sh-tpls').innerHTML=templates.map(function(t,i){return '<label style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(255,255,255,.03);border-radius:8px;margin-bottom:5px;"><input type="checkbox" data-i="'+i+'" '+(t.on?'checked':'')+' style="accent-color:#00d9ff"><code style="flex:1;font-size:.72rem;color:#c6cbd9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(t.tpl)+'</code>'+(t.learned?'<span style="font-size:.6rem;color:#2fe6a7;background:rgba(47,230,167,.1);padding:2px 6px;border-radius:999px">appris</span>':'')+'</label>';}).join('');
    document.getElementById('sh-advclose').onclick=function(){adv.classList.remove('open');};
    document.getElementById('sh-advapply').onclick=function(){adv.classList.remove('open');if(wizardStep===2)renderWizard();};
    document.getElementById('sh-sep0').onchange=function(e){opt.seps['']=e.target.checked;};
    document.getElementById('sh-sep1').onchange=function(e){opt.seps['-']=e.target.checked;};
    document.getElementById('sh-sep2').onchange=function(e){opt.seps['_']=e.target.checked;};
    document.getElementById('sh-case').onchange=function(e){opt.cases=e.target.value;};
    document.getElementById('sh-alias').onchange=function(e){opt.aliases=e.target.checked;};
    document.getElementById('sh-hd').onchange=function(e){opt.hd=e.target.checked;};
    document.getElementById('sh-first').onchange=function(e){opt.firstHit=e.target.checked;};
    document.getElementById('sh-conc').oninput=function(e){CONC=parseInt(e.target.value,10);document.getElementById('sh-concv').textContent=CONC;};
    document.getElementById('sh-timeout').oninput=function(e){TIMEOUT=parseInt(e.target.value,10)*1000;document.getElementById('sh-timeoutv').textContent=e.target.value+' s';};
    document.getElementById('sh-cap').oninput=function(e){CAP=parseInt(e.target.value,10);document.getElementById('sh-capv').textContent=CAP;};
    document.querySelectorAll('#sh-tpls input[type=checkbox]').forEach(function(cb){
      cb.onchange=function(){templates[parseInt(cb.getAttribute('data-i'),10)].on=cb.checked;};
    });
  }

  var fab=document.createElement('button');fab.id='sh-fab';fab.innerHTML='<span class="sh-radar"></span>Scan par host';document.body.appendChild(fab);
  var ov=document.createElement('div');ov.id='sh-overlay';document.body.appendChild(ov);
  var pl=document.createElement('div');pl.id='sh-player';pl.innerHTML='<div class="sh-pcard"><div class="sh-phead"><span class="sh-ptitle" id="sh-ptitle"></span><button class="sh-x" id="sh-pclose">✕</button></div><video id="sh-video" controls playsinline></video></div>';document.body.appendChild(pl);
  var adv=document.createElement('div');adv.id='sh-advanced';document.body.appendChild(adv);

  fab.onclick=function(){wizardStep=1;harvest();ov.classList.add('open');renderWizard();};
  document.getElementById('sh-pclose').onclick=closePlayer;
  pl.addEventListener('click',function(e){if(e.target===pl)closePlayer();});
  document.addEventListener('keydown',function(e){
    if(e.key!=='Escape')return;
    if(pl.classList.contains('open')){e.stopPropagation();closePlayer();}
    else if(adv.classList.contains('open')){e.stopPropagation();adv.classList.remove('open');}
    else if(ov.classList.contains('open')){e.stopPropagation();if(running)stopScan();ov.classList.remove('open');}
  },true);
})();
