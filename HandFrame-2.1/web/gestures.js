
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=(a,b,c)=>{const ab=[a.x-b.x,a.y-b.y],cb=[c.x-b.x,c.y-b.y],d=Math.hypot(...ab)*Math.hypot(...cb)||1;return Math.acos(Math.max(-1,Math.min(1,(ab[0]*cb[0]+ab[1]*cb[1])/d)))*180/Math.PI};
const up=(p,mcp,pip,tip)=>angle(p[mcp],p[pip],p[tip])>155 && distance(p[tip],p[0])>distance(p[mcp],p[0])*1.04;

function classify(p){
  const palm=Math.max(.04,distance(p[0],p[9]));
  const pinch=distance(p[4],p[8])/palm < .38;
  const i=up(p,5,6,8), m=up(p,9,10,12), r=up(p,13,14,16), q=up(p,17,18,20);
  const open=i&&m&&r&&q, fist=!i&&!m&&!r&&!q, point=i&&!m&&!r&&!q, peace=i&&m&&!r&&!q, three=i&&m&&r&&!q;
  const thumb=angle(p[2],p[3],p[4])>150 && distance(p[4],p[0])>distance(p[2],p[0])*1.02;
  return {pinch,open,fist,point,peace,three,thumbUp:thumb&&m&&r&&q&&!i,thumbDown:!thumb&&!i&&!m&&!r&&!q};
}
const center=p=>({x:(p[0].x+p[5].x+p[9].x+p[13].x+p[17].x)/5,y:(p[0].y+p[5].y+p[9].y+p[13].y+p[17].y)/5});

export class GestureEngine{
  constructor(){this.last="No hands";this.stable="No hands";this.count=0;this.lastFire=0;this.lastCenter=null;this.lastSwipe=0}
  update(hands,now){
    if(!hands.length){this.count=0;this.last="No hands";return "No hands"}
    let g=classify(hands[0]), name="Tracking";
    if(hands.length>1 && distance(center(hands[0]),center(hands[1]))<.13) name="Clap";
    else if(g.pinch)name="Pinch"; else if(g.thumbUp)name="Thumbs up"; else if(g.thumbDown)name="Thumbs down";
    else if(g.three)name="Three"; else if(g.peace)name="Peace"; else if(g.point)name="Point"; else if(g.fist)name="Fist"; else if(g.open)name="Open palm";
    if(name===this.last)this.count++;else{this.last=name;this.count=1}
    if(this.lastCenter){
      const c=center(hands[0]),dx=c.x-this.lastCenter.x;
      if(Math.abs(dx)>.20 && now-this.lastSwipe>1000){name=dx>0?"Swipe right":"Swipe left";this.lastSwipe=now}
    }
    this.lastCenter=center(hands[0]);
    if(this.count>=3 && name!==this.stable){this.stable=name}
    return this.stable;
  }
}
