
const clamp=(v)=>Math.max(0,Math.min(255,v));
const lerp=(a,b,t)=>a+(b-a)*t;

function pixelLoop(img, fn, amount=1){
  const d=img.data;
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2];
    const x=fn(r,g,b,i);
    d[i]=lerp(r,x[0],amount); d[i+1]=lerp(g,x[1],amount); d[i+2]=lerp(b,x[2],amount);
  }
}
function lum(r,g,b){return .2126*r+.7152*g+.0722*b}
function poster(v,levels){return Math.round(v/(255/(levels-1)))*(255/(levels-1))}
function applyKernelBlur(ctx,w,h,r=2){
  if(r<=0)return;
  const tmp=document.createElement("canvas"); tmp.width=w;tmp.height=h;
  const t=tmp.getContext("2d");
  t.filter=`blur(${r}px)`; t.drawImage(ctx.canvas,0,0);
  ctx.clearRect(0,0,w,h);ctx.drawImage(tmp,0,0);
}
function vignette(ctx,w,h,strength=.45){
  const g=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.15,w/2,h/2,Math.max(w,h)*.7);
  g.addColorStop(0,"rgba(0,0,0,0)");
  g.addColorStop(.65,`rgba(0,0,0,${strength*.18})`);
  g.addColorStop(1,`rgba(0,0,0,${strength})`);
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}

export const FILTERS=[
  ["natural","Natural","Clean camera"],
  ["cinematic","Cinematic","Film contrast"],
  ["portrait","Portrait","Soft skin light"],
  ["pencil","Pencil Sketch","Graphite lines"],
  ["cyberpunk","Cyberpunk","Neon city"],
  ["thermal","Thermal","Heat vision"],
  ["vintage","Vintage","Aged film"],
  ["retro","Retro Pixel","Pixel camera"],
  ["spiderman","Spider Suit","Comic red-blue"],
  ["noir","Noir","Deep monochrome"],
  ["dream","Dream Glow","Soft bloom"],
  ["clarity","Clarity","Crisp detail"],
  ["sunset","Sunset","Golden hour"],
  ["ocean","Ocean","Cool teal"],
  ["matrix","Matrix","Green terminal"],
  ["neon","Neon Edge","Electric glow"],
  ["comic","Comic Ink","Bold outlines"],
  ["duotone","Duotone","Two-tone print"],
  ["infrared","Infrared","False-color IR"],
  ["vhs","VHS","Analog scan"],
  ["glitch","Glitch","Digital distortion"],
  ["hologram","Hologram","RGB holographic"],
  ["xray","X-Ray","Cold negative"],
  ["film","35mm Film","Grain + fade"],
  ["moody","Moody","Low-key portrait"]
].map(([id,name,desc])=>({id,name,desc}));

export function renderFilter(ctx,w,h,id,intensity=0.8,time=0){
  if(id==="natural") return;

  let img;
  try { img=ctx.getImageData(0,0,w,h); } catch { return; }
  const I=Math.max(0,Math.min(1,intensity));

  switch(id){
    case "cinematic":
      pixelLoop(img,(r,g,b)=>[clamp((r-128)*1.28+132),clamp((g-128)*1.16+128),clamp((b-128)*1.05+124)],I);
      ctx.putImageData(img,0,0); vignette(ctx,w,h,.38); break;
    case "portrait":
      pixelLoop(img,(r,g,b)=>{const l=lum(r,g,b);return[clamp(r+(l-r)*.14+7),clamp(g+(l-g)*.10+3),clamp(b+(l-b)*.08)]},I);
      ctx.putImageData(img,0,0); applyKernelBlur(ctx,w,h,1.2); ctx.globalAlpha=.13;ctx.fillStyle="#ffd8c7";ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;break;
    case "pencil":
      pixelLoop(img,(r,g,b)=>{const l=lum(r,g,b);return[255-l,255-l,255-l]},I);
      ctx.putImageData(img,0,0);ctx.globalCompositeOperation="multiply";ctx.filter="blur(.45px)";ctx.drawImage(ctx.canvas,0,0);ctx.filter="none";ctx.globalCompositeOperation="source-over";break;
    case "cyberpunk":
      pixelLoop(img,(r,g,b)=>[clamp(r*1.12+Math.max(0,b-r)*.55),clamp(g*.86+Math.max(0,g-r)*.35),clamp(b*1.25+22)],I);
      ctx.putImageData(img,0,0);
      ctx.globalAlpha=.22;ctx.globalCompositeOperation="screen";
      ctx.strokeStyle="#00f5ff";ctx.lineWidth=2;
      for(let x=(time*.05)%70;x<w;x+=70){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x-90,h);ctx.stroke()}
      ctx.strokeStyle="#ff2bd6";for(let y=20+(time*.02)%80;y<h;y+=80){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y+40);ctx.stroke()}
      ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";break;
    case "thermal":
      pixelLoop(img,(r,g,b)=>{const t=lum(r,g,b)/255;return[clamp(255*Math.min(1,t*2.3)),clamp(255*Math.max(0,1-Math.abs(t-.55)*2)),clamp(255*(1-t)*1.45)]},I);
      ctx.putImageData(img,0,0);break;
    case "vintage":
      pixelLoop(img,(r,g,b)=>[clamp(r*.95+22),clamp(g*.86+13),clamp(b*.70+7)],I);
      ctx.putImageData(img,0,0);vignette(ctx,w,h,.5);ctx.globalAlpha=.07;ctx.fillStyle="#d7b98e";ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;break;
    case "retro":
      pixelLoop(img,(r,g,b)=>[poster(r,6),poster(g,6),poster(b,6)],I);
      ctx.putImageData(img,0,0);break;
    case "spiderman":
      pixelLoop(img,(r,g,b)=>[clamp(r*1.28+8),clamp(g*.72),clamp(b*1.15+8)],I);
      ctx.putImageData(img,0,0);
      ctx.save();ctx.globalAlpha=.30*I;ctx.strokeStyle="#101820";ctx.lineWidth=Math.max(2,w/420);
      const step=Math.max(36,w/22);
      for(let x=-h;x<w+h;x+=step){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+h,h);ctx.stroke();ctx.beginPath();ctx.moveTo(x+h,0);ctx.lineTo(x,h);ctx.stroke()}
      for(let x=0;x<w;x+=step*2){ctx.beginPath();ctx.arc(x,h*.58,Math.min(w,h)*.22,0,Math.PI*2);ctx.stroke()}
      ctx.restore();vignette(ctx,w,h,.25);break;
    case "noir":
      pixelLoop(img,(r,g,b)=>{const l=lum(r,g,b);return[l,l,l]},I);ctx.putImageData(img,0,0);vignette(ctx,w,h,.25);break;
    case "dream":
      ctx.globalAlpha=.22*I;ctx.filter=`blur(${3+I*4}px)`;ctx.drawImage(ctx.canvas,0,0);ctx.filter="none";ctx.globalAlpha=1;
      pixelLoop(img,(r,g,b)=>[clamp(r*1.04+8),clamp(g*1.02+6),clamp(b*1.05+10)],I);ctx.putImageData(img,0,0);break;
    case "clarity":
      pixelLoop(img,(r,g,b)=>[clamp((r-128)*1.30+128),clamp((g-128)*1.30+128),clamp((b-128)*1.30+128)],I);ctx.putImageData(img,0,0);break;
    case "sunset":
      pixelLoop(img,(r,g,b)=>[clamp(r*1.14+16),clamp(g*1.02+4),clamp(b*.78)],I);ctx.putImageData(img,0,0);break;
    case "ocean":
      pixelLoop(img,(r,g,b)=>[clamp(r*.78),clamp(g*1.05+5),clamp(b*1.18+10)],I);ctx.putImageData(img,0,0);break;
    case "matrix":
      pixelLoop(img,(r,g,b)=>{const l=lum(r,g,b);return[clamp(l*.08),clamp(l*1.18+10),clamp(l*.28)]},I);ctx.putImageData(img,0,0);
      ctx.globalAlpha=.13;ctx.fillStyle="#00ff66";for(let y=0;y<h;y+=4)ctx.fillRect(0,y,w,1);ctx.globalAlpha=1;break;
    case "neon":
      pixelLoop(img,(r,g,b)=>[clamp(r*.65+Math.max(0,r-g)*.85),clamp(g*.78+Math.max(0,g-b)*.6),clamp(b*.95+Math.max(0,b-r)*.85)],I);ctx.putImageData(img,0,0);break;
    case "comic":
      pixelLoop(img,(r,g,b)=>[poster(r,7),poster(g,7),poster(b,7)],I);ctx.putImageData(img,0,0);
      ctx.globalAlpha=.18;ctx.strokeStyle="#111";ctx.lineWidth=1;for(let y=0;y<h;y+=5){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}ctx.globalAlpha=1;break;
    case "duotone":
      pixelLoop(img,(r,g,b)=>{const l=lum(r,g,b)/255;return[lerp(25,235,l),lerp(45,75,l),lerp(80,185,l)]},I);ctx.putImageData(img,0,0);break;
    case "infrared":
      pixelLoop(img,(r,g,b)=>{const l=lum(r,g,b)/255;return[clamp(l*300),clamp(l*l*210),clamp((1-l)*150)]},I);ctx.putImageData(img,0,0);break;
    case "vhs":
      pixelLoop(img,(r,g,b)=>[clamp(r*1.04+4),clamp(g*.92+5),clamp(b*1.06+8)],I);ctx.putImageData(img,0,0);
      ctx.save();ctx.globalAlpha=.18;ctx.fillStyle="#fff";for(let y=0;y<h;y+=4)ctx.fillRect(0,y,w,1);ctx.globalAlpha=.08;ctx.fillStyle="#ff2c9c";ctx.fillRect((time*0.12)%w,0,3,h);ctx.restore();break;
    case "glitch":
      pixelLoop(img,(r,g,b)=>[r*1.03,g*.97,b*1.08],I);ctx.putImageData(img,0,0);
      ctx.save();ctx.globalAlpha=.35;const bands=5;for(let i=0;i<bands;i++){const y=((time*.15+i*97)%h),bh=2+((i*13)%18),dx=((i%2?1:-1)*(8+((time/40+i*11)%25)));const strip=ctx.getImageData(0,y,w,Math.min(bh,h-y));ctx.putImageData(strip,dx,y)}ctx.restore();break;
    case "hologram":
      pixelLoop(img,(r,g,b)=>[clamp(r*.82+20),clamp(g*.94+18),clamp(b*1.14+35)],I);ctx.putImageData(img,0,0);
      ctx.save();ctx.globalAlpha=.20;ctx.fillStyle="#00eaff";for(let y=(time*.03)%8;y<h;y+=8)ctx.fillRect(0,y,w,1);ctx.globalAlpha=.12;ctx.fillStyle="#ff39d8";ctx.fillRect((time*.08)%w,0,2,h);ctx.restore();break;
    case "xray":
      pixelLoop(img,(r,g,b)=>{const l=255-lum(r,g,b);return[clamp(l*1.1+15),clamp(l*1.04+25),clamp(l*1.22+40)]},I);ctx.putImageData(img,0,0);break;
    case "film":
      pixelLoop(img,(r,g,b)=>[clamp(r*.98+5),clamp(g*.95+4),clamp(b*.90+2)],I);ctx.putImageData(img,0,0);vignette(ctx,w,h,.28);
      ctx.save();ctx.globalAlpha=.055;ctx.fillStyle="#fff";for(let i=0;i<140;i++)ctx.fillRect(Math.random()*w,Math.random()*h,1,1);ctx.restore();break;
    case "moody":
      pixelLoop(img,(r,g,b)=>[clamp(r*.82),clamp(g*.84),clamp(b*.90)],I);ctx.putImageData(img,0,0);vignette(ctx,w,h,.6);break;
  }
}
