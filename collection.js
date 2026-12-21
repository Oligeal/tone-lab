const shelf=document.querySelector('#shelf');
const choices=Array(albums.length).fill(0);
let activeEra=-1, builtEra=-1, loadedAlbum='';
const albumUrl=id=>'https://open.spotify.com/album/'+id;
const trackUrl=id=>'https://open.spotify.com/track/'+id;
const COVER_CACHE_PREFIX='tone-lab:cover:';
const PREVIEW_CACHE_PREFIX='tone-lab:preview:';
const covers=new Map([
 ['1bt6q2SruMsBtcerNVtpZB',Promise.resolve('https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0257df7ce0eac715cf70e519a7')],
 ['192SXTtkShFKcmAIZGkSBY',Promise.resolve('https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02f9c12564f883fd39298aad42')]
]);

// Limit concurrent Spotify oEmbed requests so mobile and strict networks never hit 429 bursts.
const oembedQueue=[];
let oembedActive=0;
const OEMBED_CONCURRENCY=4;
function runOembedQueue(){
 while(oembedActive<OEMBED_CONCURRENCY&&oembedQueue.length){
  const {task,resolve}=oembedQueue.shift();
  oembedActive++;
  task().then(resolve).finally(()=>{oembedActive--;runOembedQueue()});
 }
}
function enqueueOembed(task){
 return new Promise(resolve=>{
  oembedQueue.push({task,resolve});
  runOembedQueue();
 });
}
async function fetchOembedOnce(url){
 const r=await fetch('https://open.spotify.com/oembed?url='+encodeURIComponent(url));
 if(!r.ok)throw new Error('oembed '+r.status);
 const data=await r.json();
 return data?.thumbnail_url||null;
}
function fetchOembed(url){
 return enqueueOembed(async()=>{
  try{
   return await fetchOembedOnce(url);
  }catch{
   await new Promise(r=>setTimeout(r,500));
   try{return await fetchOembedOnce(url)}catch{return null}
  }
 });
}
async function coverURL(id){
 if(!covers.has(id)){
  let cached=null;
  try{cached=localStorage.getItem(COVER_CACHE_PREFIX+id)}catch{}
  if(cached){
   covers.set(id,Promise.resolve(cached));
   return cached;
  }
  const trackId=trackCatalog[id]?.[0]?.[0];
  const promise=fetchOembed(albumUrl(id))
   .then(url=>url||(trackId?fetchOembed(trackUrl(trackId)):null))
   .then(url=>{
    if(url){
     try{localStorage.setItem(COVER_CACHE_PREFIX+id,url)}catch{}
    }else{
     covers.delete(id);
    }
    return url;
   });
  covers.set(id,promise);
 }
 return covers.get(id);
}
async function artwork(id,img){
 const url=await coverURL(id);
 if(url){
  img.crossOrigin='anonymous';img.onload=()=>{img.hidden=false;if(shelf.open)animate()};
  img.onerror=()=>{img.onerror=null;img.removeAttribute('crossorigin');img.src=url};img.src=url;
 }
}

// ── Hybrid Audio Engine ──────────────────────────────────────────────
// Primary: single native HTML5 <audio> element playing verified 30s studio previews
//          for instant, zero-login playback on every browser and mobile device.
// Secondary: on-demand persistent Spotify Embed player for full tracks & track lists.
const audio=new Audio();
audio.preload='auto';
audio.playsInline=true;

let activeEngine='audio'; // 'audio' | 'spotify'
let entered=false;
let soundMuted=false, playing=false, preview=true;
let currentPreviewUrl='', previewRefreshed=false, previewReqGen=0;

// Lazy Spotify Embed state (never mounted on cold page load).
let spotifyApi=null, controller=null, spotifyReady=false, spotifyCreating=false;
let spotifyMounted=false, fallbackMode=false;
let mountedUri='', desiredUri='', activeStartAt=0, activeEntity='track', activeEntityId='';
let loadUriAt=0, sought=false;
let spotifyHasPlayed=false, lastPosition=0, pauseGuardUntil=0, muteEnforced=false;
let songIndex=0, trackNumber=1;

const stream=$('#stream'), hint=$('#hint'), records=$('#records'), playerPanel=$('#playerPanel');
const entryGate=$('#entryGate'), enterSound=$('#enterSound');
const current=()=>choices[activeEra];
const selected=()=>albums[activeEra][current()];
const promptText='Click a cover to play';
const songs=()=>trackCatalog[loadedAlbum]||[];
const currentSpotifyUrl=()=>activeEntity==='track'&&activeEntityId?trackUrl(activeEntityId):albumUrl(loadedAlbum);
const cleanTrackTitle=s=>String(s||'').replace(/ - (?:\d{4} )?Remaster.*$/i,'').replace(/\s*\((?:with|feat\.?|ft\.?)[^)]*\)/gi,'').trim();
const normText=s=>cleanTrackTitle(s).toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();

function songName(){return songs()[songIndex]?.[1].replace(/ - (?:\d{4} )?Remaster.*$/i,'')||selected()[0]}
function songCaption(){
 $('#model').textContent=songName()+' · '+selected()[1];
 $('#model').title=`${songIndex+1} / ${songs().length} · ${selected()[0]}`;
}
function syncLinks(){
 const panelSpotify=$('#panelSpotify');
 if(panelSpotify)panelSpotify.href=currentSpotifyUrl();
}
function playbackNotice(text){
 $('#musicStatus').textContent=text;
 syncLinks();
 if(text)$('#model').textContent=text;
 else if(!playing)caption();
}
function updateCardAria(){
 if(builtEra===activeEra&&cards[current()]){
  const [t,a]=selected();
  cards[current()].setAttribute('aria-label',`${playing?'Pause':'Play'} ${t} by ${a}`);
 }
}
function stagePlayer(open){
 if(open&&!shelf.open){
  document.body.classList.remove('panel-open');
  shelf.classList.remove('panel');
  document.body.classList.add('stage-player');
  ensureSpotifyController();
 }else{
  document.body.classList.remove('stage-player');
 }
}
function panel(open){
 if(open){
  stagePlayer(false);
  ensureSpotifyController();
 }
 document.body.classList.toggle('panel-open',open);
 shelf.classList.toggle('panel',open);
 $('#tracks').setAttribute('aria-expanded',String(open));
}

// ── Preview URL Resolver (static catalog + localStorage + JSONP refresh) ──
function jsonpItunes(term,country='GB'){
 return new Promise(resolve=>{
  const cbName='__toneLabItunes_'+Date.now()+'_'+Math.floor(Math.random()*1e6);
  const script=document.createElement('script');
  let settled=false;
  const finish=results=>{
   if(settled)return;
   settled=true;
   clearTimeout(timer);
   script.remove();
   try{delete window[cbName]}catch{window[cbName]=undefined}
   resolve(Array.isArray(results)?results:[]);
  };
  const timer=setTimeout(()=>finish([]),5000);
  window[cbName]=data=>finish(data?.results);
  script.src=`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&country=${country}&limit=6&callback=${cbName}`;
  script.async=true;
  script.onerror=()=>finish([]);
  document.head.append(script);
 });
}
function pickBestPreview(results,title,artist){
 const qTitle=normText(title);
 const aTok=normText(artist.split(/[&,]/)[0]).split(' ').find(t=>t&&t!=='the')||'';
 let bestScore=-1, bestUrl=null;
 for(const item of results){
  const url=item?.previewUrl;
  if(!url||!url.startsWith('https://'))continue;
  const rTitle=normText(item.trackName||'');
  const rArtist=normText(item.artistName||'');
  const raw=(item.trackName+' '+item.artistName).toLowerCase();
  if(/karaoke|tribute|in the style of/.test(raw))continue;
  if(aTok&&!rArtist.includes(aTok))continue;
  let score=0;
  if(rTitle===qTitle)score=100;
  else if(qTitle&&(rTitle.includes(qTitle)||qTitle.includes(rTitle)))score=65;
  else continue;
  if(!/live/.test(title.toLowerCase())&&/live/.test((item.trackName||'').toLowerCase()))score-=30;
  if(score>bestScore){bestScore=score;bestUrl=url}
 }
 return bestUrl;
}
async function resolvePreviewUrl(trackId,title,artist,forceRefresh=false){
 if(!trackId)return null;
 if(!forceRefresh){
  const baked=window.trackPreviews?.[trackId];
  if(baked)return baked;
  try{
   const cached=localStorage.getItem(PREVIEW_CACHE_PREFIX+trackId);
   if(cached)return cached;
  }catch{}
 }
 const term=`${artist.split(/[&,]/)[0].trim()} ${cleanTrackTitle(title)}`;
 let results=await jsonpItunes(term,'GB');
 let url=pickBestPreview(results,title,artist);
 if(!url){
  results=await jsonpItunes(term,'US');
  url=pickBestPreview(results,title,artist);
 }
 if(url){
  try{localStorage.setItem(PREVIEW_CACHE_PREFIX+trackId,url)}catch{}
  if(window.trackPreviews)window.trackPreviews[trackId]=url;
 }
 return url;
}

// ── Native HTML5 <audio> Engine ──────────────────────────────────────
function loadNativeSrc(url){
 if(!url)return;
 if(currentPreviewUrl!==url||!audio.src){
  currentPreviewUrl=url;
  audio.src=url;
  audio.load();
 }
}
function playNativeAudio(){
 if(soundMuted||!currentPreviewUrl)return;
 activeEngine='audio';
 try{controller?.pause?.()}catch{}
 const p=audio.play();
 if(p&&typeof p.catch==='function'){
  p.catch(()=>{
   if(!soundMuted&&activeEngine==='audio'){
    playing=false;
    playLabel();
   }
  });
 }
}
function fallbackToSpotify(){
 if(soundMuted)return;
 ensureSpotifyController();
 if(shelf.open)panel(true);
 else stagePlayer(true);
 hint.textContent='Tap ▶ in Spotify above to play this track';
 playbackNotice('Tap ▶ in Spotify',true);
}
audio.addEventListener('playing',()=>{
 if(soundMuted){audio.pause();return}
 if(controller)try{controller.pause?.()}catch{}
 activeEngine='audio';
 playing=true;
 preview=true;
 playLabel();
 playbackNotice('',true);
 hint.textContent='30s preview · Full track in Spotify ↗';
 updateCardAria();
});
audio.addEventListener('timeupdate',()=>{
 if(activeEngine!=='audio'||!playing)return;
 window.dispatchEvent(new CustomEvent('music-position',{
  detail:{
   track:trackNumber,
   title:songName(),
   total:songs().length,
   position:audio.currentTime,
   duration:Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:30,
   era:activeEra
  }
 }));
});
audio.addEventListener('pause',()=>{
 if(activeEngine!=='audio'||audio.ended)return;
 if(playing){
  playing=false;
  playLabel();
  hint.textContent=promptText;
  updateCardAria();
 }
});
audio.addEventListener('ended',()=>{
 if(activeEngine!=='audio')return;
 playing=false;
 playLabel();
 hint.textContent='30s preview ended · Open in Spotify for full track';
 playbackNotice('30s preview ended',true);
 updateCardAria();
});
audio.addEventListener('error',()=>{
 if(activeEngine!=='audio'||soundMuted||!entered||!currentPreviewUrl)return;
 if(previewRefreshed){
  fallbackToSpotify();
  return;
 }
 previewRefreshed=true;
 const reqId=activeEntityId, reqTitle=songName(), reqArtist=selected()[1], gen=previewReqGen;
 resolvePreviewUrl(reqId,reqTitle,reqArtist,true).then(fresh=>{
  if(gen!==previewReqGen||soundMuted||activeEngine!=='audio')return;
  if(fresh&&fresh!==currentPreviewUrl){
   loadNativeSrc(fresh);
   playNativeAudio();
  }else{
   fallbackToSpotify();
  }
 });
});

// ── On-Demand Spotify Embed Player ───────────────────────────────────
function configureIframe(iframe){
 if(!iframe)return;
 iframe.removeAttribute('loading');
 iframe.loading='eager';
 iframe.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
}
function initSpotify(){
 if(!spotifyApi)spotifyApi=new Promise(resolve=>{
  let settled=false;
  const finish=value=>{
   if(settled)return;
   settled=true;
   clearTimeout(timer);
   resolve(value);
  };
  const timer=setTimeout(()=>finish(null),6000);
  window.onSpotifyIframeApiReady=finish;
  const script=document.createElement('script');
  script.src='https://open.spotify.com/embed/iframe-api/v1';
  script.async=true;
  script.onerror=()=>finish(null);
  document.head.append(script);
 });
 return spotifyApi;
}
function mountDirectFallback(entity,entityId,title,artist){
 fallbackMode=true;
 spotifyReady=false;
 controller?.destroy?.();
 controller=null;
 mountedUri='';
 const frame=document.createElement('iframe');
 frame.title=`Listen to ${title} by ${artist}`;
 frame.src=`https://open.spotify.com/embed/${entity}/${entityId}?utm_source=generator${activeStartAt?'&t='+activeStartAt:''}`;
 configureIframe(frame);
 stream.replaceChildren(frame);
 hint.textContent='Press ▶ in Spotify for the full track, or open ↗';
}
function syncSpotifyUri(){
 if(!spotifyMounted)return;
 if(fallbackMode){
  const [title,artist]=selected();
  mountDirectFallback(activeEntity,activeEntityId,title,artist);
  return;
 }
 if(controller&&spotifyReady&&desiredUri&&desiredUri!==mountedUri){
  try{
   if(typeof controller.loadUri==='function'){
    if(activeStartAt>0)controller.loadUri(desiredUri,false,activeStartAt);
    else controller.loadUri(desiredUri);
    mountedUri=desiredUri;
    loadUriAt=Date.now();
   }
  }catch{}
 }
}
function attachSpotifyListeners(player){
 player.addListener('ready',()=>{
  if(controller!==player)return;
  spotifyReady=true;
  playerPanel.removeAttribute('data-failed');
  if(desiredUri&&desiredUri!==mountedUri)syncSpotifyUri();
 });
 player.addListener('playback_update',event=>{
  if(controller!==player)return;
  const data=event.data||{};
  const {isPaused,isBuffering,position,duration,playingURI}=data;
  if(loadUriAt&&Date.now()-loadUriAt<350&&playingURI&&activeEntity==='track'&&playingURI!==desiredUri)return;
  if(activeEntity==='album'&&playingURI){
   const trackId=playingURI.split(':').pop();
   const match=songs().findIndex(([key])=>key===trackId);
   if(match>=0&&songIndex!==match){
    songIndex=match;
    trackNumber=match+1;
    if(playing&&activeEngine==='spotify')songCaption();
   }
  }
  if(activeStartAt>0&&!sought&&!isPaused&&duration>45000&&position<activeStartAt*1000-2500){
   sought=true;
   try{player.seek(activeStartAt)}catch{}
  }
  if(Number.isFinite(position))lastPosition=position;
  const isPreview=duration>0&&duration<=31000;
  if(!isPaused&&!isBuffering&&lastPosition>0){
   if(Date.now()<pauseGuardUntil){
    if(!muteEnforced){
     muteEnforced=true;
     try{player.pause?.()??player.togglePlay?.()}catch{}
    }
    return;
   }
   // Zero double-audio handoff: Spotify playback pauses native <audio>.
   if(!audio.paused)audio.pause();
   activeEngine='spotify';
   soundMuted=false;muteEnforced=false;pauseGuardUntil=0;spotifyHasPlayed=true;
   preview=isPreview;
   if(!playing){
    playing=true;
    playLabel();
    playbackNotice('',preview);
   }
   hint.textContent=preview?'30s Spotify hook preview · Open in Spotify for full album':'Playing full track via Spotify';
   if(duration>0&&Number.isFinite(position)){
    window.dispatchEvent(new CustomEvent('music-position',{
     detail:{track:trackNumber,title:songName(),total:songs().length,position:position/1000,duration:duration/1000,era:activeEra}
    }));
   }
   updateCardAria();
  }else if(activeEngine==='spotify'&&isPaused&&playing){
   playing=false;
   if(isPreview&&duration>0&&lastPosition>=duration-800){
    lastPosition=0;spotifyHasPlayed=false;
    playLabel();
    hint.textContent='30s preview ended · Open in Spotify for full track';
    playbackNotice('30s preview ended',true);
   }else{
    playLabel();
    hint.textContent=promptText;
   }
   updateCardAria();
  }
 });
}
function ensureSpotifyController(){
 spotifyMounted=true;
 if(fallbackMode||controller||spotifyCreating)return;
 spotifyCreating=true;
 initSpotify().then(sdk=>{
  spotifyCreating=false;
  if(!sdk){
   const [title,artist]=selected();
   mountDirectFallback(activeEntity,activeEntityId,title,artist);
   return;
  }
  const target=document.createElement('div');
  stream.replaceChildren(target);
  const initialUri=desiredUri;
  const opts={uri:initialUri,width:'100%',height:152};
  if(activeStartAt>0)opts.startAt=activeStartAt;
  sdk.createController(target,opts,player=>{
   controller=player;
   mountedUri=initialUri;
   loadUriAt=Date.now();
   configureIframe(stream.querySelector('iframe'));
   attachSpotifyListeners(player);
  });
  requestAnimationFrame(()=>configureIframe(stream.querySelector('iframe')));
 }).catch(()=>{
  spotifyCreating=false;
  const [title,artist]=selected();
  mountDirectFallback(activeEntity,activeEntityId,title,artist);
 });
}

// ── Track Stack & Navigation ─────────────────────────────────────────
function updateStack(){
 const set=albums[activeEra], stack=$('#library .stack');
 const sleeves=[-1,1,0].map(offset=>{
  const [title,artist,,id]=set[(current()+offset+set.length)%set.length];
  const image=new Image();
  image.alt='';image.title=`${title} · ${artist}`;image.dataset.album=id;
  const fallback=()=>{
   const tile=document.createElement('canvas');tile.width=tile.height=240;
   const c=tile.getContext('2d');const palette=themeFor(activeEra);c.fillStyle=palette.ink;c.fillRect(0,0,240,240);
   c.fillStyle=palette.bg;c.font='bold 42px Arial';c.fillText(title,14,116,212);
   c.fillStyle=palette.bg;c.fillRect(14,141,212,5);
   c.fillStyle=palette.bg;c.font='26px Arial';c.fillText(artist,14,188,212);
   image.onerror=null;image.src=tile.toDataURL();image.hidden=false;
  };
  image.hidden=true;image.onerror=fallback;
  coverURL(id).then(url=>{
   if(!image.isConnected)return;
   if(!url)return fallback();
   image.onload=()=>image.hidden=false;image.src=url;
  });
  return image;
 });
 stack.replaceChildren(...sleeves);
}
function skipArtist(delta){
 const set=albums[activeEra], artist=selected()[1];
 for(let step=1;step<set.length;step++){
  const n=(current()+delta*step+set.length)%set.length;
  if(set[n][1]===artist)continue;
  choices[activeEra]=n;
  soundMuted=false;muteEnforced=false;pauseGuardUntil=0;
  loadPlayer(entered);
  return;
 }
}
$('#songNext').onclick=()=>skipArtist(1);
$('#songBack').onclick=()=>skipArtist(-1);
function trackList(single){
 const list=$('#songList');list.hidden=!single;list.replaceChildren();
 if(!single)return;
 const hookIdx=window.albumTeasers?.[loadedAlbum]?.[0];
 songs().forEach(([,title],n)=>{
  const button=document.createElement('button');
  button.textContent=`${String(n+1).padStart(2,'0')}   ${title}${n===hookIdx?' ★':''}`;
  button.setAttribute('aria-current',String(n===songIndex));
  button.onclick=()=>{
   if(n===songIndex){togglePlay();return}
   soundMuted=false;muteEnforced=false;pauseGuardUntil=0;
   loadPlayer(true,n);
  };
  list.append(button);
 });
}
function loadPlayer(autoplay,requested=null){
 const [title,artist,,id]=selected();
 const changed=loadedAlbum!==id;
 if(!changed&&requested===null)return;
 loadedAlbum=id;
 const teaser=window.albumTeasers?.[id];
 const trackEntries=songs();
 const useTeaser=!!(teaser&&trackEntries[teaser[0]]);
 songIndex=requested!==null?requested:(useTeaser?teaser[0]:0);
 trackNumber=songIndex+1;
 activeStartAt=requested===null?(useTeaser?teaser[1]:35):(useTeaser&&requested===teaser[0]?teaser[1]:35);
 const single=requested!==null||useTeaser;
 activeEntity=single?'track':'album';
 activeEntityId=single?trackEntries[songIndex][0]:id;
 desiredUri=`spotify:${activeEntity}:${activeEntityId}`;

 // Pause Spotify and reset to primary native audio on every track/album/era switch.
 previewReqGen++;
 previewRefreshed=false;
 sought=false;spotifyHasPlayed=false;lastPosition=0;preview=true;playing=false;
 activeEngine='audio';
 try{controller?.pause?.()}catch{}
 if(!audio.paused)audio.pause();
 if(changed)updateStack();
 trackList(single);
 playLabel();
 playbackNotice('');
 syncLinks();
 if(changed)window.dispatchEvent(new CustomEvent('album-change',{detail:{title,artist,id,era:activeEra}}));
 hint.textContent='30s preview · Full track in Spotify ↗';
 if(spotifyMounted)syncSpotifyUri();

 const gen=previewReqGen;
 const immediate=window.trackPreviews?.[activeEntityId]||(()=>{
  try{return localStorage.getItem(PREVIEW_CACHE_PREFIX+activeEntityId)}catch{return null}
 })();
 if(immediate){
  loadNativeSrc(immediate);
  if(autoplay&&!soundMuted&&entered)playNativeAudio();
  return;
 }
 currentPreviewUrl='';
 audio.removeAttribute('src');
 audio.load();
 resolvePreviewUrl(activeEntityId,songName(),artist,false).then(url=>{
  if(gen!==previewReqGen)return;
  if(url){
   loadNativeSrc(url);
   if(autoplay&&!soundMuted&&entered)playNativeAudio();
  }else if(autoplay&&!soundMuted&&entered){
   fallbackToSpotify();
  }
 });
}

// ── Entry Gate ───────────────────────────────────────────────────────
let gateReady=!entryGate;
function markGateReady(){
 if(gateReady)return;
 gateReady=true;
 entryGate?.classList.add('ready');
 enterSound?.removeAttribute('aria-disabled');
}
function dismissEntryGate(){
 if(!entryGate)return;
 entryGate.classList.add('leaving');
 setTimeout(()=>{entryGate.hidden=true},400);
}
function enterWithSound(){
 if(entered||!gateReady)return;
 entered=true;
 soundMuted=false;muteEnforced=false;pauseGuardUntil=0;
 activeEngine='audio';
 dismissEntryGate();
 if(currentPreviewUrl){
  playNativeAudio();
 }else{
  const gen=previewReqGen;
  resolvePreviewUrl(activeEntityId,songName(),selected()[1],false).then(url=>{
   if(gen!==previewReqGen||soundMuted)return;
   if(url){loadNativeSrc(url);playNativeAudio()}
   else fallbackToSpotify();
  });
 }
}
function enterMutedState(){
 if(entered||!gateReady)return;
 entered=true;
 soundMuted=true;
 audio.pause();
 playLabel();
 dismissEntryGate();
}
if(entryGate){
 if(window.__stageReady)markGateReady();
 else{window.addEventListener('stage-ready',markGateReady,{once:true});setTimeout(markGateReady,2200);}
 entryGate.addEventListener('click',enterWithSound);
 enterSound?.addEventListener('click',e=>{e.stopPropagation();enterWithSound()});
 document.addEventListener('keydown',e=>{
  if(entered)return;
  if(e.key==='Enter'||e.code==='Space'){
   e.preventDefault();e.stopImmediatePropagation();
   enterWithSound();
  }else if(e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();
   enterMutedState();
  }
 },{capture:true});
}else{
 entered=true;
}

// ── Collection Carousel ──────────────────────────────────────────────
const wrap=x=>((x%10)+10)%10;
const relative=x=>wrap(x+5)-5;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let pos=0,goal=0,frame=0,last=0,drag=null,inspect=false,coverZoom=0,side=0;
let cards=[],shadows=[],labels=[],wheel=0,lastWheel=0;
const scrub=$('#scrub');

function syncSoundToggle(){
 document.body.dataset.muted=String(soundMuted);
 const btn=$('#soundToggle');
 if(!btn)return;
 const on=playing&&!soundMuted;
 btn.setAttribute('aria-pressed',String(on));
 btn.setAttribute('aria-label',on?'Turn sound off':'Turn sound on');
 btn.title=on?'Sound on · Click to mute':'Sound off · Click to play';
}
function playLabel(){
 const label=playing?'Pause':'Play';
 for(const btn of [$('#listenCover'),$('#play')]){
  btn.innerHTML=icon(label)+label;btn.setAttribute('aria-label',label);btn.title=label;
 }
 document.body.dataset.playing=String(playing);
 syncSoundToggle();
 if(playing)songCaption();else caption();
}
function togglePlay(){
 if(!entered){enterSound?.click();return}
 if(playing){
  soundMuted=true;muteEnforced=false;pauseGuardUntil=Date.now()+1400;
  playing=false;
  audio.pause();
  try{if(typeof controller?.pause==='function')controller.pause();else controller?.togglePlay?.()}catch{}
  playLabel();hint.textContent=promptText;
  updateCardAria();
 }else{
  soundMuted=false;muteEnforced=false;pauseGuardUntil=0;
  if(activeEngine==='spotify'&&spotifyMounted){
   if(fallbackMode){
    if(shelf.open)panel(true);else stagePlayer(true);
    hint.textContent='Press ▶ in Spotify for the full track, or open ↗';
    playbackNotice('Tap ▶ in Spotify',true);
   }else if(controller&&spotifyReady){
    try{
     if(spotifyHasPlayed&&lastPosition>0&&typeof controller.resume==='function')controller.resume();
     else controller.play();
    }catch{}
   }
  }else if(currentPreviewUrl){
   playNativeAudio();
  }else{
   const gen=previewReqGen;
   resolvePreviewUrl(activeEntityId,songName(),selected()[1],false).then(url=>{
    if(gen!==previewReqGen||soundMuted)return;
    if(url){loadNativeSrc(url);playNativeAudio()}
    else fallbackToSpotify();
   });
  }
 }
}

const ghost=document.createElement('div');ghost.id='reelTitle';ghost.setAttribute('aria-hidden','true');
shelf.insertBefore(ghost,records);
let previousPosition=0,velocity=0;
function reelSpacing(){return Math.max(side*1.09,Math.min(innerWidth*.336,side*1.28))}
function draw(){
 const focused=Math.round(pos),phase=pos-focused;
 const magnify=Math.min(innerHeight*.76,innerWidth*.88)/side;
 for(let i=0;i<10;i++){
  const d=relative(i-pos),a=Math.abs(d);
  const card=cards[i],shadow=shadows[i],text=labels[i];
  const hidden=a>3.6;
  card.style.visibility=shadow.style.visibility=hidden?'hidden':'visible';
  if(hidden){text.style.opacity=0;continue}
  const bend=Math.min(1,a),flight=Math.abs(velocity);
  const scale=(1-(.19-.14*flight)*bend)*(1+coverZoom*(magnify-1)*(1-bend));
  const x=d*(reelSpacing()*(1-flight)+side*.84*flight)*(1+coverZoom*.66);
  const y=coverZoom*innerHeight*.032;
  const alpha=Math.max(0,1-coverZoom*bend)*Math.max(0,1-Math.max(0,a-2.5));
  const lightness=1-bend*(.48-.28*flight);
  card.style.transform=`translate3d(${x}px,${y}px,0) scale(${scale})`;
  card.style.opacity=alpha;card.style.zIndex=String(100-Math.round(a*20));
  const {image,warp,face,sub}=card.parts;
  const inFrame=Math.abs(x)<innerWidth*.5+side*.8;
  const distort=flight>.012&&inFrame&&window.visuals&&!image.hidden&&image.crossOrigin==='anonymous';
  let bent=false;
  if(distort){
   const resolution=innerWidth<650?320:512;
   if(warp.height!==resolution){warp.width=resolution*1.5;warp.height=resolution}
   bent=visuals.draw(warp.getContext('2d'),image,0,null,0,false,velocity,lightness);
  }
  warp.hidden=!bent;face.style.visibility=bent?'hidden':'';
  face.style.filter=`brightness(${lightness})`;
  sub.style.opacity=String(Math.min(1,a*1.6)*(1-flight)*(1-coverZoom)*.78);
  shadow.style.transform=`translate3d(${x}px,${y+side*(scale*.5+.04)}px,0) scale(${scale*1.08},.66)`;
  shadow.style.opacity=alpha*(1-.52*bend)*(1-flight);
  text.style.opacity=Math.max(0,1-a*1.65);text.style.transform=`translateX(${d*6}%)`;
 }
 const title=albums[activeEra][wrap(focused)][0];
 if(ghost.textContent!==title){ghost.textContent=title;ghost.style.fontSize=`${Math.max(6,Math.min(24,188/title.length))}vw`}
 ghost.style.opacity=String(.115*(1-Math.abs(velocity))*(1-coverZoom));
 ghost.style.transform=`translate(-50%,-50%) translateX(${-phase*9}vw)`;
 $('#number').textContent=String(wrap(focused)+1).padStart(2,'0');
 $('#number').style.transform=`translateY(${-phase*70}%)`;
 $('#number').style.opacity=1-Math.abs(phase);
 if(document.activeElement!==scrub||!drag)scrub.value=Math.min(9,Math.max(0,wrap(pos+.5)-.5));
}
function measure(){if(shelf.open){side=cards[0].offsetWidth;draw()}}
function tick(now){
 frame=0;
 const dt=Math.min(.05,(now-last)/1000);last=now;
 const ease=reduced.matches?1:1-Math.exp(-12*dt);
 if(!drag)pos+=(goal-pos)*ease;
 coverZoom+=(Number(inspect)-coverZoom)*ease;
 if(Math.abs(goal-pos)<.006&&!drag)pos=goal;
 if(Math.abs(Number(inspect)-coverZoom)<.005)coverZoom=Number(inspect);
 const rate=(previousPosition-pos)/Math.max(.008,dt);
 previousPosition=pos;
 const aim=reduced.matches||inspect?0:Math.tanh(rate*.19);
 const smoothing=1-Math.exp(-dt*(Math.abs(aim)>Math.abs(velocity)?32:16));
 velocity+=(aim-velocity)*smoothing;
 if(reduced.matches||(Math.abs(velocity)<.01&&Math.abs(aim)<.01))velocity=0;
 draw();
 if(velocity!==0||(!drag&&goal!==pos)||coverZoom!==Number(inspect))frame=requestAnimationFrame(tick);
}
function animate(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
function inspectView(on){
 inspect=on;panel(false);shelf.classList.toggle('inspecting',on);
 $('#inspect').setAttribute('aria-pressed',String(on));
 $('#inspect').innerHTML=on?icon('Back')+'Back':icon('Zoom')+'Inspect';animate();
}
function choose(next,autoplay=true,initial=false){
 const n=wrap(next),changed=current()!==n;
 goal=next;choices[activeEra]=n;
 if(initial){pos=previousPosition=goal;velocity=0}
 const [title,artist,year,id]=selected();
 $('#announce').textContent=`${title}, ${artist}, ${year}`;
 const sp=$('#spotify');if(sp)sp.href=albumUrl(id);scrub.setAttribute('aria-valuetext',title);
 cards.forEach((card,i)=>{
  card.tabIndex=i===n?0:-1;card.setAttribute('aria-current',String(i===n));
  card.setAttribute('aria-label','Play '+albums[activeEra][i][0]);
 });
 if(changed||initial){
  if(autoplay&&!initial){soundMuted=false;muteEnforced=false;pauseGuardUntil=0}
  panel(false);
  loadPlayer(autoplay&&entered);
 }
 animate();
}
function buildCases(){
 builtEra=index;
 shelf.dataset.case=String(index===2);
 $('#collectionTitle').innerHTML='Best of '+['the 1970<span class="suf">s</span>','the 1980<span class="suf">s</span>','the 1990<span class="suf">s</span>','the 2000<span class="suf">s</span>','Today'][index];
 records.replaceChildren();$('.albumInfo').replaceChildren();cards=[];labels=[];shadows=[];
 albums[index].forEach(([title,artist,year,id],i)=>{
  const shadow=document.createElement('div');shadow.className='floor';
  const card=document.createElement('button');card.className='record';
  card.innerHTML='<div class="face"><span></span><img alt="" hidden draggable="false"></div><canvas hidden aria-hidden="true"></canvas><small aria-hidden="true"></small>';
  card.parts={face:card.querySelector('.face'),image:card.querySelector('img'),warp:card.querySelector('canvas'),sub:card.querySelector('small')};
  card.parts.sub.textContent=title;
  card.querySelector('span').textContent=title;artwork(id,card.querySelector('img'));
  const label=document.createElement('div');label.setAttribute('aria-hidden','true');
  label.innerHTML='<h2></h2><span></span>';label.classList.toggle('long',title.length>28);
  label.firstChild.textContent=title;label.lastChild.textContent=`${artist}　·　${year}　·　${players[index][3]}`;
  card.onclick=()=>{
   if(inspect)return inspectView(false);
   panel(false);
   if(i===current())togglePlay();
   else choose(goal+relative(i-current()));
  };
  cards.push(card);shadows.push(shadow);labels.push(label);
  records.append(shadow,card);$('.albumInfo').append(label);
 });
}
function selectEra(){
 if(activeEra===index)return;
 activeEra=index;
 loadPlayer(entered&&!soundMuted);
}
function collection(delta=0){
 stagePlayer(false);
 selectEra();
 if(builtEra!==index)buildCases();
 shelf.show();shelf.scrollLeft=0;shelf.scrollTop=0;coverZoom=0;inspectView(false);choose(current()+delta,delta!==0,true);measure();cards[current()]?.focus({preventScroll:true});
}
$('#dismiss').onclick=()=>shelf.close();
$('#closePlayer').onclick=()=>stagePlayer(false);
$('#earlier').innerHTML=$('#later').innerHTML=icon('arrow');
$('#earlier').onclick=()=>choose(goal-1);$('#later').onclick=()=>choose(goal+1);
$('#inspect').onclick=()=>inspectView(!inspect);$('#listenCover').onclick=togglePlay;
$('#tracks').onclick=()=>panel(!document.body.classList.contains('panel-open'));
scrub.step=.01;
scrub.oninput=()=>{const n=Math.round(+scrub.value);if(n!==current())choose(goal+n-current())};
shelf.onkeydown=e=>{
 if(e.key==='Escape')return;
 if(e.key.toLowerCase()==='i')return inspectView(!inspect);
 if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
 e.preventDefault();choose(goal+(e.key==='ArrowRight'?1:-1));
 if(records.contains(e.target))cards[current()].focus({preventScroll:true});
};
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!entered)return;
 if(shelf.open){
  e.preventDefault();
  if(inspect||document.body.classList.contains('panel-open'))inspectView(false);
  else shelf.close();
 }else if(document.body.classList.contains('stage-player')){
  e.preventDefault();
  stagePlayer(false);
 }
});
records.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||inspect)return;
 drag={id:e.pointerId,x:e.clientX,prev:e.clientX,t:e.timeStamp,v:0,start:pos,moved:false};
};
records.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=drag.x-e.clientX;
 if(!drag.moved&&Math.abs(dx)<8)return;
 if(!drag.moved){records.setPointerCapture(e.pointerId);records.classList.add('dragging');drag.moved=true;panel(false)}
 const dxUnit=reelSpacing();
 const speed=(drag.prev-e.clientX)/Math.max(8,e.timeStamp-drag.t)/dxUnit;
 drag.v=drag.v*.38+speed*.62;drag.prev=e.clientX;drag.t=e.timeStamp;
 pos=drag.start+dx/dxUnit;animate();
};
function release(e){
 if(!drag||drag.id!==e.pointerId)return;
 const gesture=drag;drag=null;records.classList.remove('dragging');
 if(!gesture.moved||e.type==='pointercancel'){animate();return}
 const velocity=e.timeStamp-gesture.t>90?0:gesture.v;
 const glide=Math.max(-1.65,Math.min(1.65,velocity*175));
 const offset=pos-gesture.start;
 let next=Math.round(pos+glide);
 if(next===goal&&(Math.abs(offset)>.34||Math.abs(velocity)>.0011))next+=Math.sign(velocity||offset);
 choose(next);
}
records.onpointerup=records.onpointercancel=records.onlostpointercapture=release;
shelf.addEventListener('wheel',e=>{
 if(e.ctrlKey||drag||inspect||e.target.closest('#playerPanel'))return;
 e.preventDefault();if(e.timeStamp-lastWheel>160)wheel=0;lastWheel=e.timeStamp;
 wheel+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?32:1);
 const steps=Math.trunc(wheel/90);
 if(steps){wheel-=steps*90;choose(goal+Math.max(-3,Math.min(3,steps)))}
},{passive:false});
window.addEventListener('resize',measure);
shelf.onclose=()=>{records.classList.remove('dragging');wheel=0;cancelAnimationFrame(frame);frame=0;drag=null;panel(false)};

// Primary play/pause and waveform sound toggle share the same dual-engine handler.
$('#play').onclick=togglePlay;
$('#soundToggle').onclick=togglePlay;
new MutationObserver(selectEra).observe(document.body,{attributes:true,attributeFilter:['data-index']});
selectEra();
