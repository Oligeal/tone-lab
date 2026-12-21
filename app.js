const $=s=>document.querySelector(s), body=document.body, device=$('#device'),stage=$('#stage'),dialog=$('dialog');
const teacPreview=new URLSearchParams(location.search).get('deck')!=='sony';
const players=[
 ['1970s','Sony PS-LX3BT.CEK','2026','Vinyl','#4f294f','#e6bb0f','#4f294f',13,'Sony’s PS-LX3BT pairs a belt-driven aluminium platter and an automatic straight tonearm with Bluetooth audio. The two speeds support 33⅓ and 45 rpm records. Open the lid to inspect the deck or press Spin to watch the arm cue the record.'],
 ['1980s','Sony WM-F1','1982','Cassette','#d63425','#e3e6e9','#202327',17,'The WM-F1 put an analogue FM stereo tuner and a stereo cassette player in one Walkman. Tilt the player to see the top panel. Click the tuning scale to move its red pointer, or select Reels to see the tape turn. Music comes from the Spotify collection, not live radio.'],
 ['1990s','Sony CD Walkman D-EJ011','2004','Compact disc','#395bea','#e4e5ed','#202335',16,'Sony’s minimalist D-EJ011 stripped the portable CD player down to a circular bead-blasted silver dome, mirror-chrome centre ring, and rim-mounted LCD and transport controls. Press Open to swing the lid up and reveal the spinning album disc and optical laser assembly.'],
 ['2000s','Apple iPod Classic · 160 GB','2007','Digital audio','#ee5784','#ece7e7','#241f26',24,'The anodized aluminium iPod Classic paired 160 gigabytes of storage with a flush Click Wheel and a 2.5-inch colour split-screen display. Click the silver centre button to switch between the classic split menu and Now Playing, or use the wheel to skip artists and open the collection.'],
 ['Today','Spotify','2008','Streaming','#159f53','#deeae1','#12271c',20,'Spotify launched in Europe in 2008. The player became an app, and a library no longer had to fit on the device in your pocket.']];
if(teacPreview){
 body.classList.add('teac-preview');
 players[0][1]='Sony';players[0][2]='Walnut';
 players[0][8]='A walnut plinth, die-cast aluminium platter and S-shaped tonearm give this Sony walnut turntable its distinctive profile. The right-hand selectors switch the motor and cycle through 33⅓, 45 and 78 rpm. Changing the platter speed does not change Spotify audio.';
}
const icons={arrow:'M4 12h16m-7-7 7 7-7 7',Play:'M6 4v16l14-8z',Pause:'M7 5v14M17 5v14',Next:'M5 5v14l11-7zM19 5v14',Zoom:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 10h6m-3-3v6',Back:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 10h6',reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7'};
function icon(name){return `<svg viewBox="0 0 24 24" fill="${['Play','Next'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='Pause'?4:1.65}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${name==='Pause'?'<path d="M7 5v14"/><path d="M17 5v14"/>':`<path d="${icons[name]}"/>`}</svg>`}
let index=0, zoom=false;
function caption(){const p=players[index];$('#model').textContent=`${p[1]} · ${p[2]}`;$('#eraLabel').textContent=p[3]}
function zoomView(on){zoom=on;stage.classList.toggle('enlarge',on);body.classList.toggle('zoomed',on);$('#zoom').ariaPressed=String(on);const name=on?'Back':'Zoom';$('#zoom').innerHTML=icon(name)+name;device.style.transform=''}
// Extract portable players and remove the white studio backdrop.
const sources=new Map(), renders=new Map();
async function renderDevice(i){
 const path=i===0?(teacPreview?'teac.jpg':'sony.jpg'):i===1?'wm-f1-front.jpg':i===2?'portable.jpg':i===3?'ipod-2001.jpg':'5.jpg';
 if(!sources.has(path)){const img=new Image();img.src=path;sources.set(path,img)}
 const img=sources.get(path);await img.decode();
 if(!renders.has(i)){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const grid=path==='portable.jpg',w=canvas.width=img.naturalWidth/(grid?2:1),h=canvas.height=img.naturalHeight/(grid?2:1);
  ctx.drawImage(img,grid?w:0,grid&&i===3?h:0,w,h,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
  for(let k=0;k<d.length;k+=4){
   const low=Math.min(d[k],d[k+1],d[k+2]);
   if(low<220)continue;
   const alpha=Math.min(1,(255-low)/35);
   d[k+3]=255*alpha;
   if(alpha)for(let c=k;c<k+3;c++)d[c]=255-(255-d[c])/alpha;
  }
  ctx.putImageData(pixels,0,0);
  renders.set(i,URL.createObjectURL(await new Promise(resolve=>canvas.toBlob(resolve))));
 }
 if(i===index)device.src=renders.get(i);
}
function clearNextNudge(){
 const btn=$('#next');
 if(btn?.classList.contains('nudge')){
  btn.classList.remove('nudge');
  try{localStorage.setItem('tone-lab:seen-next','1')}catch{}
 }
}
function commitPlayer(n){
 index=(n+players.length)%players.length;
 if(index!==0)clearNextNudge();
 const [name,model,year,format]=players[index];
 body.dataset.index=index;
 applyTheme(index);
 $('#palette strong').textContent=name+($('#pairs').childElementCount?' colours':' filters');
 $('h1').innerHTML='<span class="eraText">'+name.replace(/^(\d{4})(s)$/,'$1<span class="suf">$2</span>')+'</span>';
 if(body.classList.contains('fallback-2d'))renderDevice(index);
 device.alt=model+' — '+format;
 $('#position').textContent='0'+(index+1);
 $('#scale input').value=index;$('#scale input').setAttribute('aria-valuetext',name);
 zoomView(false);caption();
}
function show(n){
 if(window.stageMotion)window.stageMotion.step(n-index);
 else commitPlayer(n);
}
$('#prev').innerHTML=$('#next').innerHTML=icon('arrow');$('#prev').onclick=()=>{clearNextNudge();show(index-1)};$('#next').onclick=()=>{clearNextNudge();show(index+1)};
try{if(!localStorage.getItem('tone-lab:seen-next'))$('#next').classList.add('nudge')}catch{$('#next').classList.add('nudge')}$('input').oninput=e=>show(+e.target.value);$('#play').innerHTML=icon('Play')+'Listen';$('#play').onclick=()=>collection();
$('#songBack').innerHTML=$('#songNext').innerHTML=icon('Next');
$('#zoom').onclick=()=>zoomView(!zoom);$('#reset').innerHTML=icon('reset');$('#reset').onclick=()=>zoomView(false);
$('#about').onclick=()=>{const [name,model,year,format,,,,,info]=players[index];$('section').innerHTML=`<small>${model} / ${year}</small><h2>${name}</h2><p>${info}</p><hr><p>Tunes Lab explores five eras of listening. Swipe or use the arrows to change players. Choose one of ten curated albums for each era and click its cover to play it on Spotify. Music continues when you close the collection. Skip to another artist with the buttons beside Play, or use Shift + ← / →. Choose Tracks to pick a song on this album.</p><button id="soundTest">Test sound</button><p id="testResult" role="status">Play two short notes to check your audio output.</p>`;$('#soundTest').onclick=testAudio;dialog.showModal()};
$('#library').onclick=()=>collection();
$('#close').onclick=()=>dialog.close();dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
let start;device.onpointerdown=e=>{start=[e.clientX,e.clientY];device.setPointerCapture(e.pointerId);device.style.transitionDuration='0s'};device.onpointermove=e=>{if(!start)return;const x=e.clientX-start[0],y=e.clientY-start[1];device.style.transform=`translate(${x*.35}px,${y*.26}px) rotateY(${x*.09}deg) rotateX(${-y*.09}deg)`};device.onlostpointercapture=e=>{if(!start)return;const x=e.clientX-start[0];device.style.transitionDuration='';device.style.transform='';if(Math.abs(x)>65&&!zoom)show(index-Math.sign(x));else if(Math.abs(x)<5&&Math.abs(e.clientY-start[1])<5)zoomView(!zoom);start=null};
document.onkeydown=e=>{if(e.target.closest('#palette')||document.querySelector("dialog[open]")||e.target.matches('input'))return;if(e.shiftKey&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();if(!e.repeat)skipArtist(e.key==='ArrowRight'?1:-1);return}if(e.key==='ArrowLeft')show(index-1);if(e.key==='ArrowRight')show(index+1);if(e.key==='Escape')zoomView(false);if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();togglePlay()}};show(0);

let testContext;
async function testAudio(){
 const result=$('#testResult');
 try{
  testContext??=new AudioContext();
  const ctx=testContext;await ctx.resume();
  for(const [n,hz] of [440,660].entries()){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+n*.31;
   osc.frequency.value=hz;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.12,at+.025);
   gain.gain.exponentialRampToValueAtTime(.0001,at+.29);osc.connect(gain).connect(ctx.destination);
   osc.start(at);osc.stop(at+.3);
  }
  result.textContent='Heard both notes? Check Collection → Tracks for Spotify playback. No notes? Check the tab mute setting and your audio output.';
 }catch{result.textContent='The browser couldn’t start audio. Check sound permissions for this site.'}
}
