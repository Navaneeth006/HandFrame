
import {FilesetResolver,HandLandmarker} from "./vendor/vision_bundle.mjs";
import {FILTERS,renderFilter} from "./filters.js";
import {GestureEngine} from "./gestures.js";

const $=s=>document.querySelector(s), video=$("#video"),canvas=$("#canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
const state={stream:null,devices:[],device:0,running:false,landmarker:null,mode:"full",filter:"natural",intensity:.82,smoothing:.84,hands:[],previous:[],recording:false,rec:null,chunks:[],lastTime:0,frames:0,gestureEnabled:true,background:null,backgroundName:"",greenScreen:false,showLandmarks:false};
const gestures=new GestureEngine();

function setupFilters(){
  $("#filterGrid").innerHTML=FILTERS.map(f=>`<button class="filter ${f.id==="natural"?"selected":""}" data-id="${f.id}"><span class="filterIcon">${icon(f.id)}</span><b>${f.name}</b><small>${f.desc}</small></button>`).join("");
  document.querySelectorAll(".filter").forEach(b=>b.onclick=()=>setFilter(b.dataset.id));
}
function icon(id){return {natural:"◉",cinematic:"◐",portrait:"◌",pencil:"✎",cyberpunk:"⌁",thermal:"♨",vintage:"▣",retro:"▦",spiderman:"🕷",noir:"◑",dream:"✦",clarity:"◇",sunset:"☼",ocean:"≈",matrix:"▤",neon:"✧",comic:"▥",duotone:"◒",infrared:"◉",vhs:"▥",glitch:"⚡",hologram:"◇",xray:"☠",film:"▦",moody:"●"}[id]||"•"}
function setFilter(id){state.filter=id;document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("selected",b.dataset.id===id));$("#activeFilter").textContent=FILTERS.find(x=>x.id===id)?.name||id}
function smooth(raw){
  if(!state.previous.length||state.previous.length!==raw.length){state.previous=raw;return raw}
  const a=1-state.smoothing;
  return raw.map((hand,hi)=>hand.map((p,pi)=>{const q=state.previous[hi][pi];return{x:q.x+(p.x-q.x)*a,y:q.y+(p.y-q.y)*a,z:p.z}}));
}
function drawTracking(hands){
  if(!state.showLandmarks)return;
  ctx.save();ctx.strokeStyle="rgba(139,124,255,.55)";ctx.fillStyle="rgba(255,255,255,.9)";ctx.lineWidth=2;
  const links=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
  hands.forEach(p=>{for(const [a,b] of links){ctx.beginPath();ctx.moveTo(p[a].x*canvas.width,p[a].y*canvas.height);ctx.lineTo(p[b].x*canvas.width,p[b].y*canvas.height);ctx.stroke()}p.forEach(q=>{ctx.beginPath();ctx.arc(q.x*canvas.width,q.y*canvas.height,3,0,Math.PI*2);ctx.fill()})});
  ctx.restore();
}
function drawBetween(hands){
  if(state.mode==="full"||!hands.length)return;
  ctx.save();ctx.fillStyle="rgba(139,124,255,.10)";ctx.strokeStyle="rgba(139,124,255,.8)";ctx.lineWidth=2;ctx.setLineDash([8,8]);ctx.beginPath();
  if(hands.length>1){const a=hands[0][8],b=hands[1][8],c=hands[1][4],d=hands[0][4];ctx.moveTo(a.x*canvas.width,a.y*canvas.height);ctx.lineTo(b.x*canvas.width,b.y*canvas.height);ctx.lineTo(c.x*canvas.width,c.y*canvas.height);ctx.lineTo(d.x*canvas.width,d.y*canvas.height)}
  else {const p=hands[0];ctx.moveTo(p[4].x*canvas.width,p[4].y*canvas.height);ctx.lineTo(p[8].x*canvas.width,p[8].y*canvas.height);ctx.lineTo(p[12].x*canvas.width,p[12].y*canvas.height);ctx.lineTo(p[0].x*canvas.width,p[0].y*canvas.height)}
  ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function drawBackground(){
  if(!state.greenScreen||!state.background)return;
  const w=canvas.width,h=canvas.height;
  const im=ctx.getImageData(0,0,w,h),d=im.data,bg=document.createElement("canvas");bg.width=w;bg.height=h;
  bg.getContext("2d").drawImage(state.background,0,0,w,h);
  const bd=bg.getContext("2d").getImageData(0,0,w,h).data;
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2];
    const green=g>r*1.22 && g>b*1.10 && g>65;
    if(green){d[i]=bd[i];d[i+1]=bd[i+1];d[i+2]=bd[i+2];}
  }
  ctx.putImageData(im,0,0);
}
async function tracker(){
  const vision=await FilesetResolver.forVisionTasks("./vendor/wasm");
  state.landmarker=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:"./vendor/hand_landmarker.task"},runningMode:"VIDEO",numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55});
}
async function listDevices(){state.devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="videoinput")}
async function start(){
  try{
    if(state.stream)state.stream.getTracks().forEach(t=>t.stop());
    await listDevices();
    const dev=state.devices[state.device%Math.max(1,state.devices.length)];
    state.stream=await navigator.mediaDevices.getUserMedia({video:{deviceId:dev?.deviceId?{exact:dev.deviceId}:undefined,width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30,max:60}},audio:true});
    video.srcObject=state.stream;await video.play();canvas.width=video.videoWidth||1920;canvas.height=video.videoHeight||1080;
    state.running=true;$("#empty").hidden=true;setStatus("Live",true);requestAnimationFrame(loop);
  }catch(e){console.error(e);setStatus("Camera unavailable",false);$("#empty").hidden=false;$("#emptyText").textContent="Camera access failed. Close other camera apps and allow permission."}
}
function setStatus(text,live=false){$("#status").textContent=text;$("#dot").classList.toggle("live",live)}
function act(g){
  if(!state.gestureEnabled)return;
  const now=performance.now(); if(!g||now-(state.lastAction||0)<850)return;
  state.lastAction=now;
  let idx=FILTERS.findIndex(f=>f.id===state.filter);
  if(g==="Pinch"){state.fxOn=!state.fxOn}
  else if(g==="Fist"){state.fxOn=false}
  else if(g==="Thumbs up"||g==="Point"||g==="Swipe right"){idx=(idx+1)%FILTERS.length;setFilter(FILTERS[idx].id)}
  else if(g==="Thumbs down"||g==="Swipe left"){idx=(idx-1+FILTERS.length)%FILTERS.length;setFilter(FILTERS[idx].id)}
  else if(g==="Peace"){toggleRecord()}
  else if(g==="Three"){setFilter(FILTERS[1+Math.floor(Math.random()*(FILTERS.length-1))].id)}
  else if(g==="Open palm"){state.showHud=true}
  else if(g==="Clap"){state.fxOn=!state.fxOn}
  $("#fxState").textContent=state.fxOn?"FX ON":"FX OFF";
}
function loop(t){
  if(!state.running)return;
  requestAnimationFrame(loop);
  if(video.readyState<2||!state.landmarker)return;
  if(canvas.width!==video.videoWidth||canvas.height!==video.videoHeight){canvas.width=video.videoWidth;canvas.height=video.videoHeight}
  ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.translate(canvas.width,0);ctx.scale(-1,1);ctx.drawImage(video,0,0,canvas.width,canvas.height);ctx.restore();
  const res=state.landmarker.detectForVideo(video,t);state.hands=smooth(res.landmarks||[]);
  const g=gestures.update(state.hands,t);$("#gesture").textContent=g;act(g);
  if(state.fxOn)renderFilter(ctx,canvas.width,canvas.height,state.filter,state.intensity,t);
  drawBackground();drawBetween(state.hands);drawTracking(state.hands);
  state.frames++;if(t-state.lastTime>1000){$("#fps").textContent=Math.round(state.frames*1000/(t-state.lastTime));state.frames=0;state.lastTime=t}
}
function toggleRecord(){
  if(!state.stream)return;
  if(state.recording){state.rec.stop();return}
  const stream=canvas.captureStream(30);const mime=MediaRecorder.isTypeSupported("video/webm;codecs=vp9")?"video/webm;codecs=vp9":"video/webm";
  state.chunks=[];state.rec=new MediaRecorder(stream,{mimeType:mime});state.rec.ondataavailable=e=>e.data.size&&state.chunks.push(e.data);state.rec.onstop=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(state.chunks,{type:"video/webm"}));a.download=`handframe-${Date.now()}.webm`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);state.recording=false;$("#record").textContent="Record";setStatus("Live",true)};state.rec.start(250);state.recording=true;$("#record").textContent="Stop";setStatus("Recording",true)
}
function snapshot(){const a=document.createElement("a");a.href=canvas.toDataURL("image/png");a.download=`handframe-${Date.now()}.png`;a.click()}
$("#start").onclick=start;$("#switch").onclick=async()=>{await listDevices();state.device++;start()};$("#snapshot").onclick=snapshot;$("#record").onclick=toggleRecord;
$("#clear").onclick=()=>{setFilter("natural");state.fxOn=true};
$("#intensity").oninput=e=>{state.intensity=e.target.value/100;$("#intensityValue").textContent=e.target.value+"%"};
$("#smoothing").oninput=e=>state.smoothing=e.target.value/100;
$("#gestureToggle").onclick=()=>{$("#gestureToggle").classList.toggle("on");state.gestureEnabled=!state.gestureEnabled};
$("#landmarkToggle").onclick=()=>{$("#landmarkToggle").classList.toggle("on");state.showLandmarks=!state.showLandmarks};
$("#mode").onchange=e=>{state.mode=e.target.value};
$("#background").onchange=e=>{const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>{state.background=im;state.backgroundName=f.name;$("#bgName").textContent=f.name};im.src=URL.createObjectURL(f)};
$("#green").onclick=()=>{$("#green").classList.toggle("on");state.greenScreen=!state.greenScreen};
(async()=>{setupFilters();state.fxOn=true;await tracker();await listDevices();})();
