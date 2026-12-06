/* 📡 TeslaTV — Scan par host v7 : schéma http/https conservé, repli proxy automatique
   pour le http (mixed-content), casse Titre gérée, preset auto depuis URL collée,
   test direct ton IP, diagnostic live par route. */
(function(){
  'use strict';
  if(window.__shLoaded)return;window.__shLoaded=1;

  var EDGES=['r','n-2-1','n-2-2','n-5-1','n-5-2'];
  var REDGE_BASE='eu.cdn-redge.media';
  var REDGE_TPL='/livehls/oeu/mt/live/{n}/live.livx/playlist.m3u8';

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
  var SRC={json:{l:'JSON',c:'#00d9ff'},champ:{l:'Champ',c:'#2fe6a7'},attribut:{l:'Attribut',c:'#ffb700'},texte:{l:'Texte',c:'#8b93a7'},gist:{l:'Gist',c:'#c084fc'},import:{l:'Import',c:'#ff7ab8'},app:{l:'App',c:'#33e3ff'}};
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
  function norm(s){return deacc(s).toLowerCase().replace(/\+/g,'plus').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'');}
  function words(s){return deacc(s).toLowerCase().replace(/\+/g,' plus ').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);}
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

  if(!document.getElementById('sh-fonts')){
    var f=document.createElement('link');f.id='sh-fonts';f.rel='stylesheet';
    f.href='https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Inter:wght@400;600;700&display=swap';
    document.head.appendChild(f);
  }

  var CSS=`
#sh-fab{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:99990;display:flex;align-items:center;gap:9px;padding:13px 18px;border-radius:999px;border:1px solid rgba(0,217,255,.5);background:linear-gradient(135deg,rgba(0,217,255,.18),rgba(21,27,43,.95));color:#33e3ff;font-family:'Inter',sans-serif;font-weight:700;font-size:.9rem;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 24px rgba(0,217,255,.25);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .15s ease,box-shadow .15s ease;}
#sh-fab:hover{transform:translateY(-2px);box-shadow:0 14px 36px rgba(0,0,0,.55),0 0 34px rgba(0,217,255,.4);}
#sh-fab:active{transform:scale(.96);}
#sh-fab .sh-radar{width:10px;height:10px;border-radius:50%;background:#00d9ff;animation:sh-ping 1.8s ease-out infinite;}
@keyframes sh-ping{0%{box-shadow:0 0 0 0 rgba(0,217,255,.55);}100%{box-shadow:0 0 0 12px rgba(0,217,255,0);}}
#sh-overlay{position:fixed;inset:0;z-index:99991;display:none;flex-direction:column;background:rgba(4,7,14,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);}
#sh-overlay.open{display:flex;}
.sh-panel{display:flex;flex-direction:column;width:min(1320px,100%);height:100%;margin:0 auto;background:linear-gradient(180deg,#101625,#0a0e17);border-left:1px solid rgba(255,255,255,.07);border-right:1px solid rgba(255,255,255,.07);}
.sh-head{display:flex;align-items:center;gap:14px;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.08);background:linear-gradient(180deg,#1a2234,#141b2c);}
.sh-title{font-family:'Syne',sans-serif;font-weight:800;font-size:1.3rem;background:linear-gradient(90deg,#fff,#00d9ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
.sh-sub{font-size:.75rem;color:#8b93a7;}
.sh-x{margin-left:auto;width:38px;height:38px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c6cbd9;font-size:15px;cursor:pointer;}
.sh-x:hover{background:rgba(255,59,59,.15);border-color:rgba(255,59,59,.5);color:#ff5c5c;}
.sh-tools{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 20px;border-bottom:1px solid rgba(255,255,255,.07);}
.sh-chip{padding:6px 12px;border-radius:999px;border:1px solid rgba(0,217,255,.3);background:rgba(0,217,255,.07);color:#33e3ff;font-size:.75rem;font-weight:700;font-variant-numeric:tabular-nums;}
.sh-chip.green{border-color:rgba(47,230,167,.4);background:rgba(47,230,167,.08);color:#2fe6a7;}
.sh-chip.preset{border-color:rgba(255,183,0,.5);background:rgba(255,183,0,.08);color:#ffb700;max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.sh-btn{min-height:40px;padding:0 16px;border-radius:11px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c6cbd9;font-family:'Inter',sans-serif;font-weight:700;font-size:.84rem;cursor:pointer;transition:all .15s ease;display:inline-flex;align-items:center;gap:7px;}
.sh-btn:hover{background:rgba(255,255,255,.1);color:#fff;}
.sh-btn:active{transform:scale(.96);}
.sh-btn:disabled{opacity:.45;cursor:default;}
.sh-btn.primary{background:linear-gradient(135deg,#00d9ff,#0090c8);border-color:rgba(120,230,255,.55);color:#04121a;box-shadow:0 6px 20px rgba(0,217,255,.3);}
.sh-btn.primary:hover{box-shadow:0 8px 26px rgba(0,217,255,.45);}
.sh-btn.danger{border-color:rgba(255,59,59,.45);color:#ff5c5c;background:rgba(255,59,59,.08);}
.sh-btn.ok{border-color:rgba(47,230,167,.45);color:#2fe6a7;background:rgba(47,230,167,.08);}
.sh-btn.preset{border-color:rgba(255,183,0,.5);color:#ffb700;background:rgba(255,183,0,.08);}
.sh-prog{flex:1 1 160px;min-width:140px;height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden;}
.sh-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#00d9ff,#2fe6a7);box-shadow:0 0 10px rgba(0,217,255,.5);transition:width .25s ease;}
.sh-ptxt{font-size:.74rem;color:#8b93a7;font-variant-numeric:tabular-nums;min-width:120px;}
.sh-body{flex:1;display:flex;min-height:0;}
.sh-left{width:400px;flex:none;overflow-y:auto;padding:14px;border-right:1px solid rgba(255,255,255,.07);}
.sh-right{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;}
.sh-left::-webkit-scrollbar,.sh-right::-webkit-scrollbar,.sh-paste::-webkit-scrollbar,.sh-log::-webkit-scrollbar{width:8px;}
.sh-left::-webkit-scrollbar-thumb,.sh-right::-webkit-scrollbar-thumb,.sh-paste::-webkit-scrollbar-thumb,.sh-log::-webkit-scrollbar-thumb{background:rgba(0,217,255,.3);border-radius:4px;}
.sh-left::-webkit-scrollbar-thumb:hover,.sh-right::-webkit-scrollbar-thumb:hover{background:rgba(0,217,255,.5);}
.sh-left::-webkit-scrollbar-track,.sh-right::-webkit-scrollbar-track{background:rgba(255,255,255,.03);}
.sh-h{font-family:'Syne',sans-serif;font-weight:700;font-size:.82rem;color:#8b93a7;text-transform:uppercase;letter-spacing:.08em;margin:16px 4px 8px;display:flex;align-items:center;gap:8px;}
.sh-h:first-child{margin-top:0;}
.sh-h .sh-mini-act{margin-left:auto;display:flex;gap:5px;}
.sh-link{border:none;background:none;color:#33e3ff;font-size:.68rem;font-weight:700;cursor:pointer;padding:2px 6px;border-radius:6px;font-family:'Inter',sans-serif;}
.sh-link:hover{background:rgba(0,217,255,.12);}
.sh-seg{display:flex;gap:6px;margin-bottom:10px;}
.sh-seg button{flex:1;min-height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#8b93a7;font-family:'Inter',sans-serif;font-weight:700;font-size:.74rem;cursor:pointer;transition:all .15s ease;}
.sh-seg button.on{background:rgba(0,217,255,.14);border-color:rgba(0,217,255,.5);color:#33e3ff;box-shadow:0 0 12px rgba(0,217,255,.2);}
.sh-grids{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;}
.sh-gchip{padding:6px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#8b93a7;font-size:.7rem;font-weight:700;cursor:pointer;transition:all .15s ease;font-variant-numeric:tabular-nums;}
.sh-gchip.on{border-color:rgba(192,132,252,.55);background:rgba(192,132,252,.12);color:#c084fc;}
.sh-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);margin-bottom:8px;}
.sh-ctl label{display:flex;align-items:center;gap:6px;font-size:.72rem;color:#c6cbd9;font-weight:600;cursor:pointer;}
.sh-ctl input[type=checkbox]{accent-color:#00d9ff;width:15px;height:15px;cursor:pointer;}
.sh-ctl select{background:rgba(5,9,17,.8);border:1px solid rgba(255,255,255,.14);border-radius:8px;color:#fff;font-size:.72rem;padding:5px 8px;font-family:'Inter',sans-serif;}
.sh-ctl select:focus{outline:none;border-color:#00d9ff;}
.sh-slider{display:flex;align-items:center;gap:9px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);margin-bottom:8px;}
.sh-slider span{font-size:.72rem;color:#8b93a7;font-weight:600;min-width:74px;}
.sh-slider input[type=range]{flex:1;accent-color:#00d9ff;height:4px;cursor:pointer;}
.sh-slider b{font-size:.74rem;color:#33e3ff;min-width:52px;text-align:right;font-variant-numeric:tabular-nums;}
.sh-tpl{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);margin-bottom:5px;}
.sh-tpl input{accent-color:#00d9ff;width:15px;height:15px;flex:none;cursor:pointer;}
.sh-tpl code{flex:1;min-width:0;font-size:.68rem;color:#c6cbd9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:ui-monospace,monospace;}
.sh-tpl .sh-lb{flex:none;font-size:.6rem;font-weight:700;color:#2fe6a7;background:rgba(47,230,167,.1);border:1px solid rgba(47,230,167,.3);padding:2px 6px;border-radius:999px;}
.sh-host,.sh-ch{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.03);margin-bottom:6px;cursor:pointer;transition:all .15s ease;}
.sh-host:hover,.sh-ch:hover{border-color:rgba(0,217,255,.4);background:rgba(0,217,255,.06);}
.sh-host input,.sh-ch input{accent-color:#00d9ff;width:16px;height:16px;flex:none;cursor:pointer;}
.sh-host-n{font-size:.78rem;font-weight:600;color:#e7ebf5;word-break:break-all;line-height:1.3;}
.sh-host-g{font-size:.62rem;color:#33e3ff;background:rgba(0,217,255,.1);border:1px solid rgba(0,217,255,.25);padding:2px 7px;border-radius:999px;margin-left:auto;flex:none;}
.sh-ch-info{flex:1;min-width:0;}
.sh-ch-n{font-size:.8rem;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sh-ch-p{font-size:.64rem;color:#8b93a7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;}
.sh-src{flex:none;font-size:.6rem;font-weight:700;padding:2px 7px;border-radius:999px;border:1px solid;}
.sh-search{width:100%;background:rgba(5,9,17,.7);border:1px solid rgba(255,255,255,.14);border-radius:10px;color:#fff;font-size:.78rem;padding:8px 11px;font-family:'Inter',sans-serif;margin-bottom:8px;}
.sh-search:focus{outline:none;border-color:#00d9ff;box-shadow:0 0 0 3px rgba(0,217,255,.12);}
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
#sh-results.sh-only-ok .sh-row.ko{display:none;}
.sh-empty{padding:26px 18px;text-align:center;color:#8b93a7;font-size:.82rem;line-height:1.6;}
.sh-paste{width:100%;min-height:64px;resize:vertical;background:rgba(5,9,17,.7);border:1px solid rgba(0,217,255,.25);border-radius:12px;color:#fff;font-family:ui-monospace,monospace;font-size:.7rem;padding:10px 12px;}
.sh-paste:focus{outline:none;border-color:#00d9ff;box-shadow:0 0 0 3px rgba(0,217,255,.14);}
.sh-add{display:flex;gap:8px;margin-top:8px;}
.sh-add input{flex:1;min-width:0;background:rgba(5,9,17,.7);border:1px solid rgba(255,255,255,.14);border-radius:11px;color:#fff;font-size:.78rem;padding:9px 12px;font-family:'Inter',sans-serif;}
.sh-add input:focus{outline:none;border-color:#00d9ff;}
.sh-set{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 20px;border-top:1px solid rgba(255,255,255,.07);font-size:.72rem;color:#8b93a7;}
.sh-set input{background:rgba(5,9,17,.7);border:1px solid rgba(255,255,255,.12);border-radius:8px;color:#c6cbd9;font-size:.72rem;padding:6px 8px;font-family:'Inter',sans-serif;}
.sh-set input:focus{outline:none;border-color:#00d9ff;}
.sh-set .sh-p{flex:1;min-width:200px;}
.sh-note{color:#ffb700;}
.sh-warn{margin:0 0 10px;padding:9px 12px;border-radius:11px;border:1px solid rgba(255,183,0,.4);background:rgba(255,183,0,.08);color:#ffb700;font-size:.74rem;line-height:1.5;display:none;}
.sh-warn.show{display:block;}
.sh-diag{flex:none;margin-bottom:12px;border:1px solid rgba(0,217,255,.25);border-radius:14px;background:rgba(0,217,255,.04);padding:10px 12px;}
.sh-diag-h{display:flex;align-items:center;gap:10px;font-size:.74rem;font-weight:700;color:#33e3ff;margin-bottom:8px;}
.sh-diag-h .sh-tally{margin-left:auto;color:#8b93a7;font-weight:600;font-variant-numeric:tabular-nums;}
.sh-log{max-height:132px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;}
.sh-log-row{display:flex;align-items:center;gap:8px;font-family:ui-monospace,monospace;font-size:.66rem;color:#8b93a7;}
.sh-log-row .sh-st{flex:none;width:44px;text-align:center;font-weight:700;border-radius:6px;padding:2px 0;}
.sh-st.ok{color:#2fe6a7;background:rgba(47,230,167,.12);}
.sh-st.ko{color:#ff5c5c;background:rgba(255,59,59,.1);}
.sh-st.warn{color:#ffb700;background:rgba(255,183,0,.1);}
.sh-log-row .sh-via{flex:none;font-size:.58rem;font-weight:700;color:#c084fc;background:rgba(192,132,252,.12);border-radius:5px;padding:1px 5px;}
.sh-log-row .sh-lu{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sh-oneres{margin-top:8px;font-family:ui-monospace,monospace;font-size:.68rem;color:#c6cbd9;background:rgba(5,9,17,.7);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:9px 11px;white-space:pre-wrap;word-break:break-all;max-height:120px;overflow-y:auto;display:none;}
.sh-oneres.show{display:block;}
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
@media (max-width:900px){.sh-body{flex-direction:column;}.sh-left{width:100%;max-height:46%;border-right:none;border-bottom:1px solid rgba(255,255,255,.07);}}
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
  function nameFromPath(path){
    var segs=path.split('?')[0].split('/').filter(Boolean);
    for(var i=0;i<segs.length;i++){
      for(var d=0;d<DICO.length;d++){
        for(var w=0;w<DICO[d].wa.length;w++){
          if(matchStyle(segs[i],DICO[d].wa[w]))return DICO[d].name;
        }
      }
    }
    return null;
  }
  function nameFromUrl(u){
    try{
      var np=nameFromPath(new URL(u).pathname);
      if(np)return np;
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
    renderTemplates();
    var tok=learned.some(function(l){return /[0-9a-f]{16,}|[0-9a-f]{8}-[0-9a-f]{4}-/i.test(l.tpl);});
    var w=document.getElementById('sh-warn');
    if(tok){w.textContent='⚠ Certains chemins appris contiennent des jetons non devinables : utilise « URLs connues » ou l\'analyseur pour ces flux.';w.classList.add('show');}
    else w.classList.remove('show');
  }
  function renderTemplates(){
    var box=document.getElementById('sh-tpls');if(!box)return;
    box.innerHTML='';
    templates.forEach(function(t){
      var row=document.createElement('label');row.className='sh-tpl';
      var cb=document.createElement('input');cb.type='checkbox';cb.checked=t.on;
      cb.onchange=function(){t.on=cb.checked;estimate();};
      var code=document.createElement('code');code.textContent=t.tpl;code.title=t.tpl;
      row.appendChild(cb);row.appendChild(code);
      if(t.learned){var lb=document.createElement('span');lb.className='sh-lb';lb.textContent='appris';row.appendChild(lb);}
      box.appendChild(row);
    });
  }

  function writingsFor(entry,style){
    var out=[],seen={};
    function push(w){if(w&&!seen[w]){seen[w]=1;out.push(w);}}
    function applyCase(b,c){
      if(c==='upper')return b.toUpperCase();
      if(c==='title')return b.charAt(0).toUpperCase()+b.slice(1);
      return b;
    }
    if(style){
      entry.wa.forEach(function(wa){
        push(style.prefix+applyCase(wa.join(style.sep),style.cas)+style.suffix);
      });
    }
    var seps=Object.keys(opt.seps).filter(function(k){return opt.seps[k];});
    var cases=opt.cases==='both'?['lower','title','upper']:[opt.cases];
    var arrays=opt.aliases?entry.wa:[entry.wa[0]];
    arrays.forEach(function(wa){
      seps.forEach(function(sp){
        cases.forEach(function(c){push(applyCase(wa.join(sp),c));});
      });
    });
    if(opt.hd){
      arrays.forEach(function(wa){
        seps.forEach(function(sp){
          var base=wa.join(sp);
          ['_HD','-hd','HD'].forEach(function(s){push(base.toUpperCase()+s);});
          ['_hd','-hd','hd'].forEach(function(s){push(base+s);});
          ['_HD','-hd','HD'].forEach(function(s){push(base.charAt(0).toUpperCase()+base.slice(1)+s);});
        });
      });
    }
    if(opt.prefixAll&&learned.length&&learned[0].style&&learned[0].style.prefix){
      var pre=learned[0].style.prefix;
      out.slice().forEach(function(w){if(w.indexOf(pre)!==0)push(pre+w);});
    }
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
    function inOurs(el){return el.closest&&(el.closest('#sh-overlay')||el.closest('#sh-player'));}
    document.querySelectorAll('textarea').forEach(function(el){
      if(inOurs(el))return;
      try{var j=JSON.parse(el.value);var arr=Array.isArray(j)?j:(j&&j.channels)||[];
        arr.forEach(function(c){if(c&&c.url&&c.name)add(c.url,c.name,'json');});}catch(e){}
    });
    document.querySelectorAll('textarea,input,pre,code,[contenteditable]').forEach(function(el){
      if(inOurs(el))return;
      extractUrls((el.value||el.textContent||'').replace(/\\\//g,'/')).forEach(function(u){add(u,null,'champ');});
    });
    document.querySelectorAll('a[href],[data-url],[data-src],source[src],video[src],option[value]').forEach(function(el){
      if(inOurs(el))return;
      var v=el.getAttribute('href')||el.getAttribute('data-url')||el.getAttribute('data-src')||el.getAttribute('src')||el.getAttribute('value')||'';
      var label=(el.textContent||'').trim();
      if(label.length>60||label.indexOf('http')>=0)label='';
      extractUrls(v.replace(/\\\//g,'/')).forEach(function(u){add(u,label||null,'attribut');});
    });
    var bt='';
    Array.prototype.forEach.call(document.body.childNodes,function(n){
      if(n.id==='sh-overlay'||n.id==='sh-fab'||n.id==='sh-toasts'||n.id==='sh-player')return;
      bt+=(n.innerText||n.textContent||'')+'\n';
    });
    extractUrls(bt.replace(/\\\//g,'/')).forEach(function(u){add(u,null,'texte');});
    if(extraText){
      extractUrls(extraText.replace(/\\\//g,'/')).forEach(function(u){add(u,null,extraSrc||'import');});
      if(extraSrc==='gist'||extraSrc==='app'){try{var j2=JSON.parse(extraText);var a2=Array.isArray(j2)?j2:(j2&&j2.channels)||[];a2.forEach(function(c){if(c&&c.url)add(c.url,c.name||null,extraSrc);});}catch(e){}}
    }
    var prevCh={};channels.forEach(function(c){prevCh[c.path]=c.included;});
    seeds=Object.keys(found).map(function(k){return found[k];});
    var pseen={};channels=[];
    seeds.forEach(function(s){
      if(pseen[s.path])return;pseen[s.path]=1;
      channels.push({path:s.path,name:s.name,src:s.src,url:s.url,included:prevCh[s.path]!==false});
    });
    learnTemplates();buildHosts();renderHosts();renderChannels();estimate();
  }
  function autoLearn(){
    toast('🧠 Apprentissage depuis l\'app…');
    var srcs=[location.origin+'/index.html',location.href];
    Promise.all(srcs.map(function(u){return fetch(u,{cache:'no-store'}).then(function(r){return r.ok?r.text():'';}).catch(function(){return '';});}))
      .then(function(txts){
        var all=txts.join('\n'),before=seeds.length;
        harvest(all,'app');
        var gurls={},list=[];
        var re=/https?:\/\/[^\s"'<>\\]+/gi,m;
        while((m=re.exec(all))){
          var u=m[0].replace(/[)\],;]+$/,'');
          if(/gist\.githubusercontent|raw\.githubusercontent|jsdelivr\.net\/gh/i.test(u)&&!/\.m3u8/i.test(u)&&!gurls[u]){gurls[u]=1;list.push(u);}
        }
        list=list.slice(0,6);
        return Promise.all(list.map(function(u){
          return fetch(u,{cache:'no-store'}).then(function(r){return r.ok?r.text():'';}).catch(function(){
            return fetch(proxyBase+encodeURIComponent(u),{cache:'no-store'}).then(function(r){return r.ok?r.text():'';}).catch(function(){return '';});
          });
        })).then(function(ts){
          ts.forEach(function(t){if(t)harvest(t,'gist');});
          toast((seeds.length-before)+' URLs apprises ✔','ok');
        });
      });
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
    Object.keys(map).sort().forEach(function(k){
      var e=map[k];e.checked=prev[k]!==undefined?prev[k]:true;hosts.push(e);
    });
  }
  function renderHosts(){
    var box=document.getElementById('sh-hosts');if(!box)return;
    box.innerHTML='';
    var groups={};hosts.forEach(function(h){(groups[h.group]=groups[h.group]||[]).push(h);});
    Object.keys(groups).forEach(function(g){
      var h=document.createElement('div');h.className='sh-h';h.textContent=g;box.appendChild(h);
      groups[g].forEach(function(ho){
        var lab=document.createElement('label');lab.className='sh-host';
        var cb=document.createElement('input');cb.type='checkbox';cb.checked=ho.checked;
        cb.onchange=function(){ho.checked=cb.checked;estimate();};
        var n=document.createElement('span');n.className='sh-host-n';n.textContent=(ho.id==='__origin__'?'Auto (origine)':ho.id)+(ho.scheme&&ho.scheme!=='https'?' ('+ho.scheme+')':'');
        var tag=document.createElement('span');tag.className='sh-host-g';tag.textContent=ho.id==='__origin__'?'telles quelles':(ho.tpl?'motif':(ho.expanded?'edge':'host'));
        lab.appendChild(cb);lab.appendChild(n);lab.appendChild(tag);box.appendChild(lab);
      });
    });
    if(!hosts.length){var e=document.createElement('div');e.className='sh-empty';e.textContent='Aucun host. Colle une URL dans « Preset auto » ou ajoute un host.';box.appendChild(e);}
  }
  function renderChannels(){
    var box=document.getElementById('sh-channels');if(!box)return;
    box.innerHTML='';
    var list=channels.filter(function(c){return !chQuery||(c.name+' '+c.path).toLowerCase().indexOf(chQuery)>=0;});
    document.getElementById('sh-chcount').textContent=channels.filter(function(c){return c.included;}).length+'/'+channels.length;
    if(!list.length){var e=document.createElement('div');e.className='sh-empty';e.textContent=channels.length?'Aucune chaîne pour ce filtre.':'Aucune URL connue — le dictionnaire prend le relais.';box.appendChild(e);return;}
    list.forEach(function(c){
      var lab=document.createElement('label');lab.className='sh-ch';
      var cb=document.createElement('input');cb.type='checkbox';cb.checked=c.included;
      cb.onchange=function(){c.included=cb.checked;renderChannels();estimate();};
      var info=document.createElement('div');info.className='sh-ch-info';
      info.innerHTML='<div class="sh-ch-n">'+esc(c.name)+'</div><div class="sh-ch-p">'+esc(c.path)+'</div>';
      var s=SRC[c.src]||SRC.texte;
      var badge=document.createElement('span');badge.className='sh-src';badge.textContent=s.l;
      badge.style.color=s.c;badge.style.borderColor=s.c+'55';badge.style.background=s.c+'14';
      lab.appendChild(cb);lab.appendChild(info);lab.appendChild(badge);box.appendChild(lab);
    });
  }
  function dicoEntries(){return DICO.filter(function(d){return groupsOn[d.group];});}
  function estimate(){
    var sel=hosts.filter(function(h){return h.checked&&h.id!=='__origin__';});
    var tpls=templates.filter(function(t){return t.on;});
    var entries=dicoEntries();
    var wcount=0;entries.forEach(function(e){wcount+=writingsFor(e,tpls.length&&tpls[0].style?tpls[0].style:null).length;});
    var avg=entries.length?wcount/entries.length:0;
    var dicoN=Math.round(avg*tpls.length*sel.length*entries.length);
    var knownN=(mode!=='dico')?channels.filter(function(c){return c.included;}).length*hosts.filter(function(h){return h.checked&&h.id==='__origin__';}).length:0;
    var est=(mode!=='connues'?dicoN:0)+knownN;
    document.getElementById('sh-stats').textContent=seeds.length+' URLs · '+learned.length+' appris · '+sel.length+' hosts · '+tpls.length+' templates';
    document.getElementById('sh-est').textContent='~'+est+' tests'+(est>CAP?' → plafonné à '+CAP:'');
    document.getElementById('sh-dicocount').textContent=entries.length;
  }

  function ensureTpl(tpl,style){
    if(!templates.some(function(t){return t.tpl===tpl;}))templates.unshift({tpl:tpl,style:style,on:true,learned:true});
    else templates.forEach(function(t){if(t.tpl===tpl)t.on=true;});
    templates.forEach(function(t){if(!t.learned)t.on=false;});
  }
  function syncMode(){
    Array.prototype.forEach.call(document.querySelectorAll('#sh-mode button'),function(x){x.classList.toggle('on',x.getAttribute('data-m')===mode);});
  }

  function applyAutoPreset(u,run){
    var uu;try{uu=new URL(u);}catch(e){toast('URL invalide.','err');return false;}
    var host=uu.hostname,path=uu.pathname+uu.search;
    defaultScheme=uu.protocol.replace(':','');
    if(!seeds.some(function(s){return s.url===u;}))harvest(u,'import');
    var L=null,i;
    for(i=0;i<learned.length;i++){if(learned[i].srcUrl===u){L=learned[i];break;}}
    if(!L){
      var segs=path.split('?')[0].split('/').filter(Boolean);
      var ni=segs.length-1;if(/index\.m3u8$/i.test(segs[ni])&&ni>0)ni--;
      segs[ni]='{n}';
      var tpl0='/'+segs.join('/')+(path.indexOf('?')>=0?path.slice(path.indexOf('?')):'');
      L={tpl:tpl0,style:null,on:true,learned:true,srcUrl:u,host:host,scheme:defaultScheme};
      if(!templates.some(function(t){return t.tpl===tpl0;}))templates.unshift(L);
    }
    if(manual.indexOf(host)<0)manual.push(host);
    var em=host.match(/^(r|n-\d+-\d+)\.(.+)$/);
    if(em){EDGES.forEach(function(e){var h=e+'.'+em[2];if(manual.indexOf(h)<0)manual.push(h);});}
    var hp=null;
    for(i=0;i<hostPats.length;i++){if(hostPats[i].srcHost===host){hp=hostPats[i];break;}}
    ensureTpl(L.tpl,L.style);
    if(L.style){
      opt.cases=L.style.cas;document.getElementById('sh-case').value=L.style.cas;
      opt.seps[L.style.sep]=true;
    }
    mode='both';syncMode();
    buildHosts();
    hosts.forEach(function(h){
      if(h.id==='__origin__'){h.checked=true;return;}
      h.checked=(h.id===host)||(hp&&h.id===hp.tpl)||(em&&h.id.indexOf(em[2])>=0);
    });
    renderHosts();renderTemplates();estimate();
    var chip=document.getElementById('sh-preset');
    chip.style.display='inline-flex';
    chip.textContent='⚡ '+defaultScheme+'://'+(hp?hp.tpl:host)+' · '+L.tpl+(L.style?' · '+(L.style.cas==='upper'?'MAJ':(L.style.cas==='title'?'Titre':'min'))+' sep «'+(L.style.sep||'aucun')+'»':'');
    chip.title=chip.textContent;
    toast('⚡ Preset créé depuis l\'URL ✔','ok');
    if(run)startScan();
    return true;
  }
  function presetRedge(){
    var s=null,i;
    for(i=0;i<seeds.length;i++){if(seeds[i].host.indexOf('redge')>=0){s=seeds[i];break;}}
    var u=s?s.url:('https://n-2-1.'+REDGE_BASE+REDGE_TPL.replace('{n}','france_2'));
    applyAutoPreset(u,true);
  }
  function presetSFR(){
    var s=null,i;
    for(i=0;i<seeds.length;i++){if(seeds[i].host.indexOf('sfr.net')>=0){s=seeds[i];break;}}
    if(s)applyAutoPreset(s.url,true);
    else toast('Colle une URL SFR qui marche dans « Preset auto » pour le créer.','err');
  }
  function firstUrl(txt){var m=extractUrls(txt||'');return m[0]||null;}
  function onPaste(e){
    var cd=e.clipboardData||window.clipboardData;if(!cd)return;
    var u=firstUrl(cd.getData('text'));
    if(!u)return;
    e.preventDefault();
    e.target.value=u;
    applyAutoPreset(u,document.getElementById('sh-autorun').checked);
    var box=document.getElementById('sh-oneres');box.classList.add('show');box.textContent='Test de l\'URL…';
    probe(u).then(function(res){
      box.textContent=(res.ok?'✅ HLS valide':'✕ '+(res.err||res.status))+' · '+res.ms+' ms · route '+res.via+'\n'+(res.snip||'(réponse vide)');
    });
  }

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
    function fin(res){
      clearTimeout(to);
      return {ok:res.ok&&res.txt.indexOf('#EXTM3U')>=0,status:res.status,ms:Math.round(performance.now()-t0),snip:res.txt.slice(0,160),via:res.via};
    }
    var p;
    if(route==='proxy'||!directAllowed(url))p=attempt(url,'proxy',ctrl);
    else if(route==='direct')p=attempt(url,'direct',ctrl);
    else p=attempt(url,'direct',ctrl).then(function(res){
      if(res.ok&&res.txt.indexOf('#EXTM3U')>=0)return res;
      if(res.status===403||res.status===0)return attempt(url,'proxy',ctrl).catch(function(){return res;});
      return res;
    }).catch(function(){return attempt(url,'proxy',ctrl);});
    return p.then(fin).catch(function(e){
      clearTimeout(to);
      return {ok:false,status:0,ms:Math.round(performance.now()-t0),err:(e&&e.name==='AbortError')?(stopFlag?'arrêté':'timeout'):'réseau',snip:'',via:'-'};
    });
  }
  function pushLog(job,res){
    lastLog.unshift({url:job.url,ok:res.ok,status:res.status,err:res.err,via:res.via});
    if(lastLog.length>7)lastLog.pop();
    var box=document.getElementById('sh-log');box.innerHTML='';
    lastLog.forEach(function(l){
      var cls=l.ok?'ok':(l.status===403||l.status===429||l.err==='timeout'?'warn':'ko');
      var lbl=l.ok?'HLS':(l.err||(l.status||'✕'));
      var row=document.createElement('div');row.className='sh-log-row';
      row.innerHTML='<span class="sh-st '+cls+'">'+esc(lbl)+'</span><span class="sh-via">'+esc(l.via)+'</span><span class="sh-lu">'+esc(l.url)+'</span>';
      box.appendChild(row);
    });
    if(res.ok)tally.hls++;
    else if(res.status===404)tally.s404++;
    else if(res.status===403)tally.s403++;
    else if(res.status===429)tally.s429++;
    else if(res.err==='timeout')tally.to++;
    else tally.other++;
    document.getElementById('sh-tally').textContent='HLS '+tally.hls+' · 404 '+tally.s404+' · 403 '+tally.s403+' · 429 '+tally.s429+' · timeout '+tally.to+' · autre '+tally.other;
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
    document.getElementById('sh-go').disabled=true;
    document.getElementById('sh-stop').disabled=false;
    document.getElementById('sh-export').disabled=true;
    document.getElementById('sh-copy').disabled=true;
    document.getElementById('sh-found').textContent='0 trouvées';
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
    document.getElementById('sh-ptxt').textContent=done+' / '+total+(skipped?' · '+skipped+' évités':'')+' · '+job.host;
    document.getElementById('sh-found').textContent=Object.keys(foundSet).length+' trouvées';
  }
  function finish(){
    running=false;
    document.getElementById('sh-go').disabled=false;
    document.getElementById('sh-stop').disabled=true;
    var ok=results.filter(function(r){return r.ok;}).length;
    document.getElementById('sh-export').disabled=!ok;
    document.getElementById('sh-copy').disabled=!ok;
    document.getElementById('sh-ptxt').textContent=done+' / '+total+' · terminé';
    toast(ok+' flux vivants trouvés'+(skipped?' · '+skipped+' tests évités':'')+'.',ok?'ok':'err');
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

  function foundChannels(){
    var ok=results.filter(function(r){return r.ok;});
    var seen={},out=[];
    ok.forEach(function(r){
      if(seen[r.url])return;seen[r.url]=1;
      out.push({id:9000+out.length,name:r.name,logo:'',category:'Scan',url:r.url});
    });
    return out;
  }
  function copyText(txt){
    function fb(){var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copié ✔','ok');}catch(e){toast('Copie impossible.','err');}document.body.removeChild(ta);}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){toast('Copié ✔','ok');},fb);}else fb();
  }
  function exportJson(){
    var ch=foundChannels();
    if(!ch.length){toast('Aucun flux trouvé à exporter.','err');return;}
    var blob=new Blob([JSON.stringify({channels:ch},null,2)],{type:'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='scan-hosts.json';a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
    toast(ch.length+' chaînes exportées ✔','ok');
  }
  function loadGist(url){
    if(!/^https?:\/\//i.test(url)){toast('Lien invalide.','err');return;}
    toast('Chargement du gist…');
    fetch(url,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error();return r.text();})
      .catch(function(){return fetch(proxyBase+encodeURIComponent(url),{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error();return r.text();});})
      .then(function(txt){var before=seeds.length;harvest(txt,'gist');toast((seeds.length-before)+' nouvelles URLs chargées ✔','ok');})
      .catch(function(){toast('Impossible de charger ce lien.','err');});
  }
  function analyzeOne(){
    var u=document.getElementById('sh-one').value.trim();
    if(!/^https?:\/\//i.test(u)){toast('Colle une URL m3u8 complète.','err');return;}
    var box=document.getElementById('sh-oneres');box.classList.add('show');box.textContent='Test en cours…';
    probe(u).then(function(res){
      var head=(res.ok?'✅ HLS valide':'✕ '+(res.err||res.status))+' · '+res.ms+' ms · route '+res.via+'\n';
      box.textContent=head+(res.snip||'(réponse vide)');
      if(res.ok){applyAutoPreset(u,document.getElementById('sh-autorun').checked);}
      else toast('Cette URL ne répond pas via '+res.via+' — essaie l\'autre route.','err');
    });
  }

  function preview(url,name){
    var ov=document.getElementById('sh-player');
    document.getElementById('sh-ptitle').textContent=name;
    ov.classList.add('open');
    var v=document.getElementById('sh-video');
    function play(src){
      if(hlsInst){try{hlsInst.destroy();}catch(e){}hlsInst=null;}
      if(window.Hls&&Hls.isSupported()){
        hlsInst=new Hls({});
        hlsInst.loadSource(src);hlsInst.attachMedia(v);
        hlsInst.on(Hls.Events.MANIFEST_PARSED,function(){v.play().catch(function(){});});
        hlsInst.on(Hls.Events.ERROR,function(e,d){
          if(d.fatal&&src.indexOf('/api/proxy')>=0){play(url);}
          else if(d.fatal){toast('Lecture impossible ici (playlist valide quand même).','err');}
        });
      }else if(v.canPlayType('application/vnd.apple.mpegurl')){v.src=src;v.play().catch(function(){});}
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

  var fab=document.createElement('button');fab.id='sh-fab';
  fab.innerHTML='<span class="sh-radar"></span>Scan par host';
  document.body.appendChild(fab);

  var ov=document.createElement('div');ov.id='sh-overlay';
  var grpHtml=Object.keys(GROUPS).map(function(k){return '<button class="sh-gchip on" data-g="'+k+'">'+GROUPS[k]+'</button>';}).join('');
  ov.innerHTML='<div class="sh-panel">'
    +'<div class="sh-head"><div><div class="sh-title">📡 Scan par host</div><div class="sh-sub">Colle une URL → preset auto (http & https) · test direct ton IP · diagnostic live</div></div><button class="sh-x" id="sh-close" title="Fermer">✕</button></div>'
    +'<div class="sh-tools"><span class="sh-chip" id="sh-stats">—</span><span class="sh-chip" id="sh-est">—</span><span class="sh-chip green" id="sh-found">0 trouvées</span><span class="sh-chip preset" id="sh-preset" style="display:none"></span><button class="sh-btn preset" id="sh-predge">⚡ Redge</button><button class="sh-btn preset" id="sh-psfr">⚡ SFR</button><button class="sh-btn" id="sh-learn">🧠 Apprendre</button><button class="sh-btn primary" id="sh-go">▶ Scanner</button><button class="sh-btn danger" id="sh-stop" disabled>■ Stop</button><div class="sh-prog"><i id="sh-bar"></i></div><span class="sh-ptxt" id="sh-ptxt">prêt</span><label class="sh-btn" style="cursor:pointer"><input type="checkbox" id="sh-only" style="accent-color:#00d9ff"> ✅ trouvés</label><button class="sh-btn ok" id="sh-copy" disabled>⧉ Copier JSON</button><button class="sh-btn ok" id="sh-export" disabled>⬇ Exporter</button></div>'
    +'<div class="sh-body"><div class="sh-left">'
    +'<div class="sh-h">⚡ Preset auto (colle une URL)</div>'
    +'<div class="sh-add"><input id="sh-auto" placeholder="Colle une URL m3u8 qui marche (http ou https)…"><button class="sh-btn preset" id="sh-autobtn">Créer</button></div>'
    +'<div class="sh-ctl"><label><input type="checkbox" id="sh-autorun" checked>scanner automatiquement après création</label></div>'
    +'<div class="sh-h">🌐 Route de test</div><div class="sh-seg" id="sh-route"><button data-r="direct">Direct (ton IP)</button><button data-r="auto" class="on">Auto</button><button data-r="proxy">Proxy Vercel</button></div>'
    +'<div class="sh-h">🔬 Analyser une URL réelle</div><div class="sh-add"><input id="sh-one" placeholder="Colle UNE URL m3u8…"><button class="sh-btn" id="sh-onebtn">Analyser</button></div><div class="sh-oneres" id="sh-oneres"></div>'
    +'<div class="sh-h">🧠 Mode de scan</div><div class="sh-seg" id="sh-mode"><button data-m="connues">URLs connues</button><button data-m="dico">Dictionnaire FR</button><button data-m="both" class="on">Les deux</button></div>'
    +'<div class="sh-h">Familles du dictionnaire (<span id="sh-dicocount">0</span>)<span class="sh-mini-act"><button class="sh-link" id="sh-gall">tout</button><button class="sh-link" id="sh-gnone">rien</button></span></div>'
    +'<div class="sh-grids" id="sh-groups">'+grpHtml+'</div>'
    +'<div class="sh-h">Variantes d\'écriture</div>'
    +'<div class="sh-ctl"><label><input type="checkbox" id="sh-sep0" checked>aucun</label><label><input type="checkbox" id="sh-sep1" checked>tiret</label><label><input type="checkbox" id="sh-sep2" checked>underscore</label><select id="sh-case"><option value="both">min + Titre + MAJ</option><option value="lower">minuscules</option><option value="title">Titre (Infosport)</option><option value="upper">MAJUSCULES</option></select></div>'
    +'<div class="sh-ctl"><label><input type="checkbox" id="sh-alias" checked>alias</label><label><input type="checkbox" id="sh-hd" checked>suffixes HD</label><label><input type="checkbox" id="sh-prefix">préfixe partout</label><label><input type="checkbox" id="sh-first" checked>arrêt 1re trouvaille</label></div>'
    +'<div class="sh-h">Templates de chemin<span class="sh-mini-act"><button class="sh-link" id="sh-tall">tout</button><button class="sh-link" id="sh-tnone">rien</button></span></div><div id="sh-tpls"></div>'
    +'<textarea class="sh-paste" id="sh-customtpl" placeholder="Templates perso, un par ligne, avec {n}. Ex : /{n}/index.m3u8"></textarea>'
    +'<div class="sh-add"><button class="sh-btn" id="sh-addtpl">+ Ajouter ces templates</button></div>'
    +'<div class="sh-h">Réglages du scan</div>'
    +'<div class="sh-slider"><span>Parallèle</span><input type="range" id="sh-conc" min="1" max="10" value="6"><b id="sh-concv">6</b></div>'
    +'<div class="sh-slider"><span>Timeout</span><input type="range" id="sh-timeout" min="2" max="20" value="8"><b id="sh-timeoutv">8 s</b></div>'
    +'<div class="sh-slider"><span>Plafond</span><input type="range" id="sh-cap" min="500" max="30000" step="500" value="5000"><b id="sh-capv">5000</b></div>'
    +'<div class="sh-h">📺 URLs connues (<span id="sh-chcount">0</span>)<span class="sh-mini-act"><button class="sh-link" id="sh-all">tout</button><button class="sh-link" id="sh-none">rien</button></span></div>'
    +'<input class="sh-search" id="sh-chsearch" placeholder="Filtrer les chaînes…"><div id="sh-channels"></div>'
    +'<div class="sh-h">Hosts à scanner</div><div id="sh-hosts"></div>'
    +'<div class="sh-h">Options hosts</div><label class="sh-host"><input type="checkbox" id="sh-expand" checked><span class="sh-host-n">Étendre les edges Redge (r, n-2-1, n-2-2, n-5-1, n-5-2)</span></label>'
    +'<div class="sh-h">Construire hosts Redge</div><div class="sh-add"><input id="sh-base" placeholder="domaine de base, ex : eu.cdn-redge.media"><button class="sh-btn" id="sh-basebtn">+ edges</button></div>'
    +'<div class="sh-h">Charger un gist / JSON</div><div class="sh-add"><input id="sh-gist" placeholder="https://gist.githubusercontent.com/…/raw/…"><button class="sh-btn" id="sh-gistbtn">Charger</button></div>'
    +'<div class="sh-h">Ajouter un host / motif</div><div class="sh-add"><input id="sh-newhost" placeholder="ex : 212.102.60.80 ou ncdn-live-{n}.pfd.sfr.net"><button class="sh-btn" id="sh-addbtn">+</button></div>'
    +'<div class="sh-h">Importer des URLs</div><textarea class="sh-paste" id="sh-paste" placeholder="Colle ici des URLs m3u8 (une par ligne)…"></textarea><div class="sh-add"><button class="sh-btn" id="sh-import">Importer</button></div>'
    +'</div>'
    +'<div class="sh-right"><div class="sh-warn" id="sh-warn"></div>'
    +'<div class="sh-diag"><div class="sh-diag-h">🔬 Derniers tests<span class="sh-tally" id="sh-tally">HLS 0 · 404 0 · 403 0 · 429 0 · timeout 0 · autre 0</span></div><div class="sh-log" id="sh-log"></div></div>'
    +'<div id="sh-results" style="flex:1"><div class="sh-empty">Colle une URL qui marche dans <b>⚡ Preset auto</b> (http ou https) : le scanner apprend le motif exact et lance le scan sur tout le dictionnaire.<br>Le diagnostic montre chaque URL testée, sa route et son code réponse.</div></div></div></div>'
    +'<div class="sh-set"><span>Proxy</span><input class="sh-p" id="sh-proxy"><span id="sh-note"></span></div>'
    +'</div>';
  document.body.appendChild(ov);

  var pl=document.createElement('div');pl.id='sh-player';
  pl.innerHTML='<div class="sh-pcard"><div class="sh-phead"><span class="sh-ptitle" id="sh-ptitle"></span><button class="sh-x" id="sh-pclose">✕</button></div><video id="sh-video" controls playsinline></video></div>';
  document.body.appendChild(pl);

  document.getElementById('sh-proxy').value=proxyBase;
  if(location.hostname.endsWith('github.io'))document.getElementById('sh-note').innerHTML='<span class="sh-note">⚠ Ouvre generateur.html via teslatv01.vercel.app pour que le proxy fonctionne.</span>';

  fab.onclick=function(){ov.classList.add('open');harvest();if(!seeds.length)autoLearn();};
  document.getElementById('sh-close').onclick=function(){if(running)stopScan();ov.classList.remove('open');};
  document.getElementById('sh-predge').onclick=presetRedge;
  document.getElementById('sh-psfr').onclick=presetSFR;
  document.getElementById('sh-learn').onclick=autoLearn;
  document.getElementById('sh-go').onclick=startScan;
  document.getElementById('sh-stop').onclick=stopScan;
  document.getElementById('sh-only').onchange=function(e){onlyOk=e.target.checked;document.getElementById('sh-results').classList.toggle('sh-only-ok',onlyOk);};
  document.getElementById('sh-expand').onchange=function(e){expand=e.target.checked;buildHosts();renderHosts();estimate();};
  document.getElementById('sh-copy').onclick=function(){copyText(JSON.stringify({channels:foundChannels()},null,2));};
  document.getElementById('sh-export').onclick=exportJson;
  document.getElementById('sh-chsearch').oninput=function(e){chQuery=e.target.value.toLowerCase();renderChannels();};
  document.getElementById('sh-all').onclick=function(){channels.forEach(function(c){c.included=true;});renderChannels();estimate();};
  document.getElementById('sh-none').onclick=function(){channels.forEach(function(c){c.included=false;});renderChannels();estimate();};
  document.getElementById('sh-gistbtn').onclick=function(){loadGist(document.getElementById('sh-gist').value.trim());};
  document.getElementById('sh-onebtn').onclick=analyzeOne;
  document.getElementById('sh-autobtn').onclick=function(){
    var u=document.getElementById('sh-auto').value.trim();
    if(!u){toast('Colle une URL d\'abord.','err');return;}
    applyAutoPreset(u,document.getElementById('sh-autorun').checked);
  };
  document.getElementById('sh-auto').addEventListener('paste',onPaste);
  document.getElementById('sh-one').addEventListener('paste',onPaste);
  document.getElementById('sh-basebtn').onclick=function(){
    var b=document.getElementById('sh-base').value.trim().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
    if(!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(b)){toast('Domaine invalide.','err');return;}
    EDGES.forEach(function(e){var h=e+'.'+b;if(manual.indexOf(h)<0)manual.push(h);});
    buildHosts();renderHosts();estimate();toast('Edges ajoutés ✔','ok');
  };
  document.getElementById('sh-addbtn').onclick=function(){
    var v=document.getElementById('sh-newhost').value.trim().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
    if(!/^[a-z0-9.{}:-]+\.[a-z]{2,}$/i.test(v)&&!/^\d{1,3}(\.\d{1,3}){3}$/.test(v)){toast('Host invalide.','err');return;}
    if(manual.indexOf(v)<0)manual.push(v);
    document.getElementById('sh-newhost').value='';
    buildHosts();renderHosts();estimate();toast('Host ajouté ✔','ok');
  };
  document.getElementById('sh-import').onclick=function(){harvest(document.getElementById('sh-paste').value,'import');toast('Liste importée.','ok');};
  document.getElementById('sh-proxy').onchange=function(e){proxyBase=e.target.value;};
  document.getElementById('sh-route').onclick=function(e){
    var b=e.target.closest('button');if(!b)return;
    route=b.getAttribute('data-r');
    Array.prototype.forEach.call(document.querySelectorAll('#sh-route button'),function(x){x.classList.toggle('on',x===b);});
  };
  document.getElementById('sh-mode').onclick=function(e){
    var b=e.target.closest('button');if(!b)return;
    mode=b.getAttribute('data-m');syncMode();estimate();
  };
  document.getElementById('sh-groups').onclick=function(e){
    var b=e.target.closest('.sh-gchip');if(!b)return;
    var g=b.getAttribute('data-g');groupsOn[g]=!groupsOn[g];b.classList.toggle('on',groupsOn[g]);estimate();
  };
  document.getElementById('sh-gall').onclick=function(){Object.keys(groupsOn).forEach(function(k){groupsOn[k]=true;});Array.prototype.forEach.call(document.querySelectorAll('.sh-gchip'),function(b){b.classList.add('on');});estimate();};
  document.getElementById('sh-gnone').onclick=function(){Object.keys(groupsOn).forEach(function(k){groupsOn[k]=false;});Array.prototype.forEach.call(document.querySelectorAll('.sh-gchip'),function(b){b.classList.remove('on');});estimate();};
  document.getElementById('sh-tall').onclick=function(){templates.forEach(function(t){t.on=true;});renderTemplates();estimate();};
  document.getElementById('sh-tnone').onclick=function(){templates.forEach(function(t){t.on=false;});renderTemplates();estimate();};
  document.getElementById('sh-sep0').onchange=function(e){opt.seps['']=e.target.checked;estimate();};
  document.getElementById('sh-sep1').onchange=function(e){opt.seps['-']=e.target.checked;estimate();};
  document.getElementById('sh-sep2').onchange=function(e){opt.seps['_']=e.target.checked;estimate();};
  document.getElementById('sh-case').onchange=function(e){opt.cases=e.target.value;estimate();};
  document.getElementById('sh-alias').onchange=function(e){opt.aliases=e.target.checked;estimate();};
  document.getElementById('sh-hd').onchange=function(e){opt.hd=e.target.checked;estimate();};
  document.getElementById('sh-prefix').onchange=function(e){opt.prefixAll=e.target.checked;estimate();};
  document.getElementById('sh-first').onchange=function(e){opt.firstHit=e.target.checked;};
  document.getElementById('sh-addtpl').onclick=function(){
    var lines=document.getElementById('sh-customtpl').value.split('\n').map(function(s){return s.trim();}).filter(Boolean);
    var added=0;
    lines.forEach(function(l){
      if(l.indexOf('{n}')<0)return;
      if(!templates.some(function(t){return t.tpl===l;})){templates.push({tpl:l,style:null,on:true,learned:false});added++;}
    });
    renderTemplates();estimate();
    toast(added?'Templates ajoutés ✔':'Aucun nouveau template (il faut {n}).',added?'ok':'err');
  };
  document.getElementById('sh-conc').oninput=function(e){CONC=parseInt(e.target.value,10);document.getElementById('sh-concv').textContent=CONC;};
  document.getElementById('sh-timeout').oninput=function(e){TIMEOUT=parseInt(e.target.value,10)*1000;document.getElementById('sh-timeoutv').textContent=e.target.value+' s';};
  document.getElementById('sh-cap').oninput=function(e){CAP=parseInt(e.target.value,10);document.getElementById('sh-capv').textContent=CAP;estimate();};
  document.getElementById('sh-pclose').onclick=closePlayer;
  pl.addEventListener('click',function(e){if(e.target===pl)closePlayer();});
  document.addEventListener('keydown',function(e){
    if(e.key!=='Escape')return;
    if(pl.classList.contains('open')){e.stopPropagation();closePlayer();}
    else if(ov.classList.contains('open')){e.stopPropagation();if(running)stopScan();ov.classList.remove('open');}
  },true);
})();
