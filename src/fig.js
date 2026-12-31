const FIG={
 pa1:{v:'s',p:'db',eq:'flat',A:{h:[132,88],t:-90,hand:[95,82],eb:1,foot:[152,132],kb:-1},B:{hand:[93,46]}},
 pa2:{v:'s',p:'db',eq:'incl',A:{h:[128,94],t:-58,hand:[100,64],eb:1,foot:[150,132],kb:-1},B:{hand:[104,30]}},
 pa3:{v:'l',p:'db',A:{hand:[95,44],eb:-1},B:{hand:[150,90]}},
 pa4:{v:'s',p:'db',eq:'seat',A:{h:[98,97],t:0,hand:[104,54],eb:1,foot:[126,132],kb:-1},B:{hand:[101,14]}},
 pa5:{v:'f',p:'db',A:{h:[100,84],hand:[115,90],eb:-1},B:{hand:[153,50]}},
 a4:{v:'s',p:'db',A:{h:[100,82],t:0,hand:[103,86],eb:1,foot:[100,132],kb:-1},B:{hand:[142,44]}},
 pa6:{v:'s',p:'bar',eq:'flat',A:{h:[132,88],t:-90,hand:[77,80],eb:1,foot:[152,132],kb:-1},B:{hand:[93,46]}},
 pa7:{v:'s',p:'',eq:'dips',A:{h:[88,104],t:-5,hand:[80,92],eb:1,foot:[140,96],kb:-1},B:{h:[84,86]}},
 pa8:{v:'s',p:'',eq:'mat',A:{h:[68,113],t:90,hand:[126,131],eb:1,foot:[18,131],kb:1},B:{h:[68,110]}},
 pa9:{v:'s',p:'plate',eq:'mat',A:{h:[104,127],t:-90,hand:[72,117],eb:1,foot:[138,131],kb:-1},B:{t:-58,hand:[82,96]}},
 a6:{v:'s',p:'',eq:'mat',A:{h:[104,127],t:-90,hand:[72,117],eb:1,foot:[138,131],kb:-1},B:{t:-58,hand:[82,96]}},
 pb1:{v:'s',p:'db',A:{h:[98,80],t:0,hand:[108,56],eb:1,foot:[102,132],kb:-1},B:{h:[84,108],t:28,hand:[114,82]}},
 pb2:{v:'s',p:'bar',A:{h:[100,80],t:0,hand:[104,84],eb:1,foot:[102,132],kb:-1},B:{h:[90,84],t:78,hand:[126,116]}},
 pb3:{v:'s',p:'db',A:{h:[100,80],t:0,hand:[101,86],eb:1,foot:[104,132],kb:-1,foot2:[96,132],kb2:-1},B:{h:[100,104],hand:[101,110],foot:[128,132],foot2:[70,132]}},
 pb4:{v:'s',p:'db',eq:'row',A:{h:[100,80],t:82,hand:[141,120],eb:1,hand2:[152,91],foot:[124,90],kb:1,foot2:[90,132],kb2:-1},B:{hand:[124,84]}},
 pb5:{v:'s',p:'bar',A:{h:[94,82],t:55,hand:[128,100],eb:1,foot:[104,132],kb:-1},B:{hand:[110,80]}},
 pb6:{v:'s',p:'db',A:{h:[100,80],t:0,hand:[103,86],eb:1,foot:[100,132],kb:-1},B:{hand:[113,48]}},
 pb8:{v:'s',p:'db',eq:'step',A:{h:[100,76],t:0,hand:[101,82],eb:1,foot:[100,128],kb:-1,ty:129},B:{h:[100,70],hand:[101,76],foot:[100,122]}},
 b4:{v:'f',p:'barline',A:{h:[100,84],hand:[104,86],eb:-1},B:{hand:[104,50]}},
 pb9:{v:'s',p:'db',eq:'bulg',A:{h:[104,84],t:8,hand:[111,86],eb:1,foot:[118,132],kb:-1,foot2:[64,97],kb2:-1},B:{h:[98,104],t:18,hand:[112,107]}}
};
FIG.pb7=FIG.pb6;
const EQ={
 flat:'<rect x="72" y="92" width="72" height="6" rx="2"/><path d="M80 98V133M136 98V133"/>',
 incl:'<path d="M110 100H148M114 100V133M144 100V133"/><path d="M132 99L90 72" stroke-width="7"/>',
 seat:'<rect x="74" y="100" width="40" height="6" rx="2"/><path d="M78 106V133M110 106V133"/>',
 dips:'<rect x="48" y="93" width="36" height="6" rx="2"/><path d="M52 99V133M80 99V133"/><rect x="128" y="98" width="30" height="5"/><path d="M131 103V133M155 103V133M155 98V70"/>',
 mat:'<path d="M8 134H192" stroke-width="3"/>',
 row:'<rect x="104" y="92" width="60" height="6" rx="2"/><path d="M108 98V133M160 98V133"/>',
 step:'<rect x="86" y="129" width="30" height="5"/>',
 bulg:'<rect x="26" y="98" width="48" height="6" rx="2"/><path d="M30 104V133M70 104V133"/>'
};
const D=a=>{const r=a*Math.PI/180;return[Math.sin(r),-Math.cos(r)]};
const AD=(p,v,l)=>[p[0]+v[0]*l,p[1]+v[1]*l];
function ik(r,t,L1,L2,s){let dx=t[0]-r[0],dy=t[1]-r[1];let d=Math.hypot(dx,dy);const m=L1+L2-.01;if(d>m){dx*=m/d;dy*=m/d;d=m}d=Math.max(d,Math.abs(L1-L2)+.5);const b=Math.atan2(dx,-dy)*180/Math.PI;const al=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))))*180/Math.PI;return[AD(r,D(b+s*al),L1),[r[0]+dx,r[1]+dy]]}
const P2=a=>a.map(n=>n.toFixed(1)).join(' ');
const seg=(pts,c)=>`<path class="${c||'b'}" d="M${pts.map(P2).join('L')}"/>`;
function prop(p,h,h2){if(p==='db')return`<rect class="w" x="${(h[0]-8).toFixed(1)}" y="${(h[1]-3.5).toFixed(1)}" width="16" height="7" rx="2"/>`;if(p==='bar')return`<circle class="w" cx="${h[0].toFixed(1)}" cy="${h[1].toFixed(1)}" r="10"/><circle class="hole" cx="${h[0].toFixed(1)}" cy="${h[1].toFixed(1)}" r="2.5"/>`;if(p==='plate')return`<circle class="w" cx="${h[0].toFixed(1)}" cy="${h[1].toFixed(1)}" r="8"/>`;return''}
function pose(f,k){return Object.assign({},f.A,k==='B'?f.B:{})}
function lerp(a,b,u){const o={};for(const k in a){const x=a[k],y=b[k];o[k]=Array.isArray(x)?x.map((v,i)=>v+(y[i]-v)*u):typeof x==='number'?x+(y-x)*u:x}return o}
function body(f,q){
 if(f.v==='s'){
  const sh=AD(q.h,D(q.t),40),hd=AD(q.h,D(q.t),51);
  const [el,ha]=ik(sh,q.hand,22,20,q.eb);
  const [kn,an]=ik(q.h,q.foot,26,26,q.kb);
  const [kn2,an2]=ik(q.h,q.foot2||q.foot,26,26,q.kb2??q.kb);
  const toe=(a)=>[a[0]+9,q.ty??a[1]+1];
  let s=seg([q.h,kn2,an2,toe(an2)],'b b2');
  let arm2='';if(q.hand2){const [e2,h2]=ik(sh,q.hand2,22,20,q.eb2??q.eb);arm2=seg([sh,e2,h2],'b b2')}else if(f.p==='db'&&!q.hand2)arm2='';
  s+=arm2+seg([q.h,sh],'b t')+seg([q.h,kn,an,toe(an)])+`<circle class="hd" cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="7"/>`+seg([sh,el,ha])+prop(f.p,ha);
  return s}
 const c=q.h,lying=f.v==='l';
 const shR=lying?[121,88]:[c[0]+12,c[1]-36],shL=lying?[79,88]:[c[0]-12,c[1]-36];
 const mir=p=>[200-p[0],p[1]];
 const [eR,hR]=ik(shR,q.hand,22,20,q.eb),[eL,hL]=ik(shL,mir(q.hand),22,20,-q.eb);
 let s='';
 if(lying){s+=`<rect class="eqf" x="70" y="97" width="60" height="6" rx="2"/><path class="eqs" d="M76 103V133M124 103V133"/><ellipse class="hd" cx="100" cy="90" rx="25" ry="8"/>`}
 else{const hipR=[c[0]+6,c[1]],hipL=[c[0]-6,c[1]];const [kR,aR]=ik(hipR,[c[0]+10,137],26,26,1),[kL,aL]=ik(hipL,[c[0]-10,137],26,26,-1);
  s+=seg([hipR,kR,aR])+seg([hipL,kL,aL])+seg([c,[c[0],c[1]-38]],'b t')+seg([shL,shR])+`<circle class="hd" cx="${c[0]}" cy="${c[1]-50}" r="7"/>`}
 s+=seg([shR,eR,hR])+seg([shL,eL,hL]);
 if(lying)s+=`<circle class="hd2" cx="100" cy="84" r="8"/>`;
 if(f.p==='barline')s+=`<path class="bar" d="M${(hL[0]-22).toFixed(1)} ${hL[1].toFixed(1)}H${(hR[0]+22).toFixed(1)}"/><rect class="w" x="${(hL[0]-26).toFixed(1)}" y="${(hL[1]-9).toFixed(1)}" width="5" height="18"/><rect class="w" x="${(hR[0]+21).toFixed(1)}" y="${(hR[1]-9).toFixed(1)}" width="5" height="18"/>`;
 else s+=prop(f.p,hR)+prop(f.p,hL);
 return s}
function figSVG(id,u){const f=FIG[id];if(!f)return'';const q=lerp(pose(f,'A'),pose(f,'B'),u);return`<g class="eq">${EQ[f.eq]||''}</g><path class="gr" d="M0 133.5H200"/>`+body(f,q)}
function figStatic(id){const f=FIG[id];if(!f)return'';return`<g opacity=".28">${body(f,pose(f,'A'))}</g>`+figSVG(id,1)}
