const NS='http://www.w3.org/2000/svg', STILL=document.documentElement.classList.contains('still'), RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = property => `var(${property})`;
function el(t,a,p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function tx(p,x,y,s,o={}){const e=el('text',Object.assign({x,y,'font-size':11.5,fill:css('--muted')},o),p);e.textContent=s;return e}
const ink=css('--ink'),ink2=css('--ink2'),mut=css('--muted'),hair=css('--hair'),acc=css('--accent'),grey=css('--grey'),paper=css('--paper');
const delay=(e,ms)=>{e.style.transitionDelay=Math.round(ms*.45)+'ms';return e}; // stagger 120ms -> 54ms
/* ================= Typhoon forecast graph ================= */
(function(){
  const s=document.getElementById('forecastGraph');
  if (!s) return;
  const W=680,H=300,L=78,R=638,T=34,B=250;
  const horizons=[24,48,72], consensus=[125,134,555], transformer=[127,137,553], cliper=[150,240,607];
  const max=650;
  const x=i=>L+(R-L)*(i/(horizons.length-1));
  const y=v=>B-(B-T)*(v/max);

  tx(s,18,20,'Track error by forecast horizon',{fill:ink,'font-weight':600,'font-size':13});
  [0,200,400,600].forEach(value=>{
    el('line',{x1:L,x2:R,y1:y(value),y2:y(value),stroke:hair,'stroke-width':1},s);
    tx(s,L-12,y(value)+4,String(value),{'text-anchor':'end','font-size':10.5});
  });
  horizons.forEach((h,i)=>{
    tx(s,x(i),B+28,String(h)+'h',{'text-anchor':'middle','font-size':11.5,fill:ink});
  });

  const series=[
    {values:consensus,color:'#9fb4cf',label:'Consensus'},
    {values:transformer,color:'#ef4b60',label:'ERA5 Transformer'},
    {values:cliper,color:'#7d8797',label:'CLIPER'}
  ];
  series.forEach((item,index)=>{
    let d='';
    item.values.forEach((value,i)=>{d+=(i?'L':'M')+x(i)+' '+y(value)+' ';});
    delay(el('path',{d,fill:'none',stroke:item.color,'stroke-width':index===1?3.2:2,pathLength:1,class:'draw'},s),300+index*180);
    item.values.forEach((value,i)=>{
      const dot=el('circle',{cx:x(i),cy:y(value),r:index===1?5.5:4,fill:item.color,stroke:paper,'stroke-width':1.5,class:'fade'},s);
      dot.setAttribute('tabindex','0');
      dot.setAttribute('aria-label',`${item.label}, ${horizons[i]} hours, ${value} kilometres`);
      delay(dot,650+i*120+index*90);
      if(i===2) tx(s,x(i)+8,y(value)+(index===1?-8:index*14),item.label,{'font-size':10.5,fill:item.color,'font-weight':500});
    });
  });
  tx(s,R,B+28,'kilometres',{fill:mut,'text-anchor':'end','font-size':10.5});
})();

/* ================= Legacy multivariate drawings disabled ================= */
/*
function rng(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function normal(r){return()=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*r())}}
function cov(p){const n=p.length,mx=p.reduce((s,q)=>s+q[0],0)/n,my=p.reduce((s,q)=>s+q[1],0)/n;let a=0,b=0,c=0;p.forEach(([x,y])=>{a+=(x-mx)**2;b+=(x-mx)*(y-my);c+=(y-my)**2});return{mx,my,a:a/(n-1),b:b/(n-1),c:c/(n-1),n}}
function eig2(a,b,c){const d=Math.sqrt(((a-c)/2)**2+b*b),l1=(a+c)/2+d,l2=(a+c)/2-d;let v=Math.abs(b)>1e-12?[l1-c,b]:(a>=c?[1,0]:[0,1]);const h=Math.hypot(v[0],v[1]);v=[v[0]/h,v[1]/h];return{l1,l2,v1:v,v2:[-v[1],v[0]]}}
const f2=v=>(v<0?'−':'')+Math.abs(v).toFixed(2).replace(/^0/,'');
const SANS={style:"font-family:'Schibsted Grotesk',sans-serif"};
function frame(s,L,R,T,B){el('line',{x1:L,x2:R,y1:B,y2:B,stroke:ink},s);el('line',{x1:L,x2:L,y1:T,y2:B,stroke:ink},s)}
function dotk(p,x,y,k,r=3.3){return el('circle',{cx:x,cy:y,r,fill:k===0?ink2:k===1?acc:paper,stroke:k===2?ink2:paper,'stroke-width':k===2?1.3:.8},p)}
function arrow(p,x1,y1,x2,y2,o={}){
  const c=o.c||ink,d=o.d||0,h=o.h||6.5,a=Math.atan2(y2-y1,x2-x1);
  delay(el('line',{x1,y1,x2:x2-Math.cos(a)*2,y2:y2-Math.sin(a)*2,stroke:c,'stroke-width':o.w||1.3,pathLength:1,class:'draw'},p),d);
  delay(el('path',{d:`M${x2} ${y2}L${x2-h*Math.cos(a-.42)} ${y2-h*Math.sin(a-.42)}L${x2-h*Math.cos(a+.42)} ${y2-h*Math.sin(a+.42)}Z`,fill:c,class:'fade'},p),d+1700);
}
function onView(n,fn){if(STILL){fn();return}const o=new IntersectionObserver(es=>{if(es[0].isIntersecting){o.disconnect();fn()}},{threshold:.35});o.observe(n)}
const readout=(s,t)=>tx(s,0,224,t,{fill:ink,'font-size':10.5});

/* Plate I: factor loadings */
(function(){
  const s=document.getElementById('pFA');
  const items=['Wait time','Booking ease','Clinic hours','Travel distance','Explained clearly','Listened to me','Treated with respect','Would recommend'];
  const Ld=[[.82,.10],[.76,.15],[.71,.05],[.64,.18],[.12,.84],[.08,.79],[.21,.73],[.34,.52]];
  const cx=[126,198],cw=68,rh=22,T=22,hx=280,hw=52;
  tx(s,0,12,'Item',{'font-size':10});
  [['F1 Access',0],['F2 Rapport',1]].forEach(([t,j])=>tx(s,cx[j]+cw/2,12,t,{'text-anchor':'middle','font-size':10.5,fill:ink}));
  tx(s,hx,12,'h²',{'font-size':10.5,fill:ink});
  const hl=el('rect',{x:-4,width:368,height:rh,fill:'none',stroke:ink,'stroke-width':1,opacity:0},s);
  let tot=0;
  Ld.forEach(([a,b],i)=>{
    const y=T+i*rh,h=a*a+b*b;tot+=h;
    tx(s,0,y+15,items[i],Object.assign({fill:ink2,'font-size':11.5},SANS));
    [a,b].forEach((v,j)=>{
      const g=el('g',{class:'fade'},s);delay(g,150+i*70+j*90);
      el('rect',{x:cx[j],y:y+1,width:cw,height:rh-2,fill:acc,'fill-opacity':(v*v*1.25).toFixed(3)},g);
      tx(g,cx[j]+cw/2,y+15,f2(v),{'text-anchor':'middle','font-size':11,fill:v>=.6?paper:ink2,'font-weight':v>=.6?500:400});
    });
    delay(el('rect',{x:hx,y:y+7,width:hw*h,height:8,fill:grey,class:'grow'},s),400+i*70);
    delay(tx(s,hx+hw*h+5,y+15,f2(h),{'font-size':10,class:'fade'}),900+i*70);
    const hit=el('rect',{x:0,y,width:360,height:rh,fill:'transparent',tabindex:0,'aria-label':`${items[i]}: loading on Access ${f2(a)}, on Rapport ${f2(b)}`},s);
    const on=()=>{hl.setAttribute('y',y);hl.setAttribute('opacity',1);ro.textContent=`${items[i]}; λ₁ ${f2(a)}; λ₂ ${f2(b)}; h² ${f2(h)}`},off=()=>{hl.setAttribute('opacity',0);ro.textContent=def};
    ['mouseenter','focus'].forEach(ev=>hit.addEventListener(ev,on));['mouseleave','blur'].forEach(ev=>hit.addEventListener(ev,off));
  });
  el('line',{x1:0,x2:360,y1:T+8*rh+3,y2:T+8*rh+3,stroke:hair},s);
  const def=`Varimax; 2 factors; ${(tot/8*100).toFixed(1)}% of variance`, ro=readout(s,def);
})();

/* Plate II: PCA, with projection onto PC1 */
(function(){
  const s=document.getElementById('pPCA'),r=rng(11),z=normal(r),K=29,ox=186,oy=100,L=8,R=352,T=6,B=198;
  const th=25*Math.PI/180,P=[];
  for(let i=0;i<80;i++){const a=z()*1.9,b=z()*.62;P.push([a*Math.cos(th)-b*Math.sin(th),a*Math.sin(th)+b*Math.cos(th)])}
  const X=x=>ox+K*x,Y=y=>oy-K*y,C=cov(P),E=eig2(C.a,C.b,C.c),v=E.v1,w=E.v2,tot=E.l1+E.l2;
  frame(s,L,R,T,B);
  el('line',{x1:X(C.mx-v[0]*6),y1:Y(C.my-v[1]*6),x2:X(C.mx+v[0]*6),y2:Y(C.my+v[1]*6),stroke:hair,'stroke-dasharray':'3 3'},s);
  const res=el('g',{class:'res',opacity:0},s), pts=[];
  P.forEach(([x,y],i)=>{
    const t=(x-C.mx)*v[0]+(y-C.my)*v[1],px=C.mx+t*v[0],py=C.my+t*v[1];
    el('line',{x1:X(x),y1:Y(y),x2:X(px),y2:Y(py),stroke:acc,'stroke-width':.8},res);
    const c=dotk(s,X(x),Y(y),0,3);c.classList.add('fade','pp');delay(c,100+i*8);pts.push([c,X(px)-X(x),Y(py)-Y(y)]);
  });
  const ar=el('g',{},s);
  arrow(ar,X(C.mx),Y(C.my),X(C.mx+v[0]*2*Math.sqrt(E.l1)),Y(C.my+v[1]*2*Math.sqrt(E.l1)),{c:acc,w:2,d:900,h:8});
  arrow(ar,X(C.mx),Y(C.my),X(C.mx+w[0]*2*Math.sqrt(E.l2)),Y(C.my+w[1]*2*Math.sqrt(E.l2)),{c:acc,w:2,d:1100,h:8});
  const e1=[C.mx+v[0]*2*Math.sqrt(E.l1),C.my+v[1]*2*Math.sqrt(E.l1)],e2=[C.mx+w[0]*2*Math.sqrt(E.l2),C.my+w[1]*2*Math.sqrt(E.l2)];
  delay(tx(s,X(e1[0])+6,Y(e1[1])-4,'PC1',{fill:acc,'font-weight':500,class:'fade'}),1700);
  delay(tx(s,X(e2[0])-6,Y(e2[1])-6,'PC2',{fill:acc,'font-weight':500,'text-anchor':'end',class:'fade'}),1800);
  const p1=(E.l1/tot*100).toFixed(1),p2=(E.l2/tot*100).toFixed(1);
  const def=`PC1 ${p1}%; PC2 ${p2}% of variance; n = 80`,ro=readout(s,def);
  let on=false;const btn=document.getElementById('pcaBtn');
  btn.onclick=()=>{on=!on;pts.forEach(([c,dx,dy])=>c.style.transform=on?`translate(${dx}px,${dy}px)`:'');res.setAttribute('opacity',on?.55:0);
    ro.textContent=on?`1 dimension kept; ${p1}% of variance retained`:def;btn.textContent=on?'Restore 2D':'Project onto PC1'};
})();

/* Plate III: k-means, animated Lloyd iterations */
(function(){
  const s=document.getElementById('pKM'),r=rng(5),z=normal(r),K=33.2,L=8,R=352,T=6,B=198,X=x=>L+K*x,Y=y=>B-K*y;
  const P=[];[[2.1,3.9],[5.2,1.5],[8.1,4.0]].forEach(([mx,my])=>{for(let i=0;i<26;i++)P.push([mx+z()*.72,my+z()*.6])});
  frame(s,L,R,T,B);
  const dots=P.map(([x,y],i)=>{const c=el('circle',{cx:X(x),cy:Y(y),r:3.3,class:'kp fade'},s);c.style.fill=grey;c.style.stroke=paper;c.style.strokeWidth=.8;delay(c,i*6);return c});
  const trails=[0,1,2].map(()=>el('path',{fill:'none',stroke:mut,'stroke-width':1,'stroke-dasharray':'2 2'},s));
  const cents=[0,1,2].map(k=>{const g=el('g',{class:'kc'},s);el('path',{d:'M0 -8L8 0L0 8L-8 0Z',stroke:paper,'stroke-width':4},g);
    el('path',{d:'M0 -8L8 0L0 8L-8 0Z',fill:k===0?ink2:k===1?acc:paper,stroke:k===2?ink2:ink,'stroke-width':k===2?2:1},g);g.style.opacity=0;return g});
  const ro=readout(s,'k = 3; random start');
  let C,A,it,timer,tr;
  const sty=k=>[k===0?ink2:k===1?acc:paper,k===2?ink2:paper,k===2?1.4:.8];
  function place(){cents.forEach((g,k)=>{g.style.opacity=1;g.style.transform=`translate(${X(C[k][0])}px,${Y(C[k][1])}px)`;tr[k].push(X(C[k][0]).toFixed(1)+' '+Y(C[k][1]).toFixed(1));trails[k].setAttribute('d','M'+tr[k].join('L'))})}
  function assign(){let ch=false;P.forEach((p,i)=>{let b=0,bd=1e9;C.forEach((c,k)=>{const d=(p[0]-c[0])**2+(p[1]-c[1])**2;if(d<bd){bd=d;b=k}});if(A[i]!==b){A[i]=b;ch=true}});
    dots.forEach((d,i)=>{const[f,st,sw]=sty(A[i]);d.style.fill=f;d.style.stroke=st;d.style.strokeWidth=sw});return ch}
  function update(){C=C.map((c,k)=>{const m=P.filter((_,i)=>A[i]===k);return m.length?[m.reduce((s,p)=>s+p[0],0)/m.length,m.reduce((s,p)=>s+p[1],0)/m.length]:c})}
  const wss=()=>P.reduce((s,p,i)=>s+(p[0]-C[A[i]][0])**2+(p[1]-C[A[i]][1])**2,0).toFixed(1);
  function init(rand){clearTimeout(timer);A=new Array(P.length).fill(-1);it=0;tr=[[],[],[]];
    const idx=[];while(idx.length<3){const j=Math.floor(rand()*P.length);if(!idx.includes(j))idx.push(j)}C=idx.map(j=>P[j].slice());
    dots.forEach(d=>{d.style.fill=grey;d.style.stroke=paper;d.style.strokeWidth=.8});place();ro.textContent='k = 3; random start'}
  function step(){const ch=assign();it++;ro.textContent=`iteration ${it}; within-cluster SS ${wss()}`;
    timer=setTimeout(()=>{update();place();if(ch&&it<20)timer=setTimeout(step,200);else ro.textContent=`converged in ${it} iterations; within-cluster SS ${wss()}`},180)}
  function sync(){while(assign()&&it<50){it++;update()}it++;place();ro.textContent=`converged in ${it} iterations; within-cluster SS ${wss()}`}
  init(rng(23));
  document.getElementById('kmBtn').onclick=()=>{init(Math.random);if(STILL||RM)sync();else timer=setTimeout(step,400)};
  if(STILL||RM){sync();return}
  onView(s,()=>{timer=setTimeout(step,400)});
})();

/* Plate IV: SEM path diagram */
(function(){
  const s=document.getElementById('pSEM'),cy=120,rx=47,ry=20;
  const lat=[['Access',60,['x₁','x₂','x₃'],[.78,.81,.69]],['Satisfaction',180,['y₁','y₂','y₃'],[.84,.88,.76]],['Return intent',300,['y₄','y₅','y₆'],[.80,.74,.83]]];
  lat.forEach(([n,x,ind,ld],i)=>{
    ind.forEach((t,j)=>{const bx=x+(j-1)*32,g=el('g',{class:'fade'},s);delay(g,100+i*120+j*50);
      el('rect',{x:bx-13,y:14,width:26,height:20,fill:paper,stroke:ink2},g);tx(g,bx,28,t,{'text-anchor':'middle','font-size':11,fill:ink,style:"font-family:'STIX Two Text',serif;font-style:italic"});
      el('title',{},g).textContent=`${t} loading on ${n}: ${f2(ld[j])}`;
      arrow(s,x+(j-1)*14,cy-ry-1,bx,35,{c:mut,w:1,d:300+i*120+j*50,h:5});
    });
    const g=el('g',{class:'fade'},s);delay(g,i*120);
    el('ellipse',{cx:x,cy,rx,ry,fill:i?paper:css('--band'),stroke:ink,'stroke-width':1.3},g);
    tx(g,x,cy+4,n,Object.assign({'text-anchor':'middle','font-size':11.5,fill:ink,'font-weight':500},SANS));
  });
  const lab=(x,y,t,c,d)=>{const g=el('g',{class:'fade'},s);delay(g,d);el('rect',{x:x-14,y:y-11,width:28,height:15,fill:paper},g);tx(g,x,y,t,{'text-anchor':'middle','font-size':11.5,fill:c,'font-weight':500})};
  arrow(s,60+rx,cy,180-rx-1,cy,{c:acc,w:2,d:900});lab(120,cy-12,'.62',acc,1500);
  arrow(s,180+rx,cy,300-rx-1,cy,{c:acc,w:2,d:1050});lab(240,cy-12,'.48',acc,1600);
  const p=el('path',{d:`M64 ${cy+ry} Q180 ${cy+92} 296 ${cy+ry}`,fill:'none',stroke:ink2,'stroke-width':1.3,'stroke-dasharray':'1',pathLength:1,class:'draw'},s);delay(p,1200);
  const a=Math.atan2(ry-92,296-180);delay(el('path',{d:`M296 ${cy+ry}L${296-6.5*Math.cos(a-.42)} ${cy+ry-6.5*Math.sin(a-.42)}L${296-6.5*Math.cos(a+.42)} ${cy+ry-6.5*Math.sin(a+.42)}Z`,fill:ink2,class:'fade'},s),2000);
  lab(180,cy+60,'.21',ink2,1900);
  delay(tx(s,180,cy+78,'direct',{'text-anchor':'middle','font-size':10,class:'fade'}),1900);
  readout(s,'standardised; indirect .62 × .48 = .30; total .51');
})();

/* Plate V: logistic regression, fitted by IRLS */
(function(){
  const s=document.getElementById('pLR'),r=rng(7),L=30,R=352,T=14,B=176,X=x=>L+(R-L)*x/10,Y=p=>B-(B-T)*p;
  const D=[];for(let i=0;i<80;i++){const x=r()*10,p=1/(1+Math.exp(-(-5+1.1*x)));D.push([x,r()<p?1:0,r()])}
  let b0=0,b1=0,h00,h01,h11;
  for(let k=0;k<30;k++){let g0=0,g1=0;h00=h01=h11=0;D.forEach(([x,y])=>{const p=1/(1+Math.exp(-(b0+b1*x))),w=p*(1-p);g0+=y-p;g1+=(y-p)*x;h00+=w;h01+=w*x;h11+=w*x*x});const det=h00*h11-h01*h01;b0+=(h11*g0-h01*g1)/det;b1+=(h00*g1-h01*g0)/det}
  const se=Math.sqrt(h00/(h00*h11-h01*h01)),P=x=>1/(1+Math.exp(-(b0+b1*x)));
  frame(s,L,R,T,B);
  [0,.5,1].forEach(v=>{tx(s,L-6,Y(v)+4,v===.5?'.5':String(v),{'text-anchor':'end','font-size':10});if(v===.5)el('line',{x1:L,x2:R,y1:Y(v),y2:Y(v),stroke:hair,'stroke-dasharray':'3 3'},s)});
  [0,2,4,6,8,10].forEach(v=>{el('line',{x1:X(v),x2:X(v),y1:B,y2:B+4,stroke:ink},s);tx(s,X(v),B+16,String(v),{'text-anchor':'middle','font-size':10})});
  tx(s,R,B+30,'predictor x →',{'text-anchor':'end','font-size':10});
  tx(s,L+4,T-4,'P(y = 1)',{'font-size':10});
  D.forEach(([x,y,j],i)=>{const c=dotk(s,X(x),y?Y(1)+3+j*9:Y(0)-3-j*9,y?1:2,3);c.classList.add('fade');delay(c,i*7)});
  let d='';for(let x=0;x<=10.001;x+=.1)d+=(d?'L':'M')+X(x).toFixed(1)+' '+Y(P(x)).toFixed(1);
  delay(el('path',{d,fill:'none',stroke:ink,'stroke-width':2,pathLength:1,class:'draw'},s),700);
  const x50=-b0/b1;delay(el('line',{x1:X(x50),x2:X(x50),y1:Y(.5),y2:B,stroke:mut,'stroke-dasharray':'2 3',class:'fade'},s),1600);
  const OR=Math.exp(b1),lo=Math.exp(b1-1.96*se),hi=Math.exp(b1+1.96*se);
  const def=`OR per unit x ${OR.toFixed(2)} [95% CI ${lo.toFixed(2)}, ${hi.toFixed(2)}]`,ro=readout(s,def);
  const vl=el('line',{y1:T,y2:B,stroke:acc,opacity:0},s),pd=el('circle',{r:4.5,fill:acc,stroke:paper,'stroke-width':2,opacity:0},s);
  const hit=el('rect',{x:L,y:T,width:R-L,height:B-T,fill:'transparent',style:'cursor:crosshair'},s);
  hit.addEventListener('mousemove',e=>{const bb=s.getBoundingClientRect(),vx=(e.clientX-bb.left)*360/bb.width,x=Math.max(0,Math.min(10,(vx-L)/(R-L)*10)),p=P(x);
    vl.setAttribute('x1',X(x));vl.setAttribute('x2',X(x));vl.setAttribute('opacity',.6);pd.setAttribute('cx',X(x));pd.setAttribute('cy',Y(p));pd.setAttribute('opacity',1);
    ro.textContent=`x = ${x.toFixed(1)}; P̂ = ${f2(p)}; odds ${(p/(1-p)).toFixed(p<.1?3:2)} : 1`});
  hit.addEventListener('mouseleave',()=>{vl.setAttribute('opacity',0);pd.setAttribute('opacity',0);ro.textContent=def});
})();

/* Plate VI: MANOVA + LDA */
(function(){
  const s=document.getElementById('pLDA'),r=rng(19),z=normal(r),K=33.2,L=8,R=352,T=6,B=198,X=x=>L+K*x,Y=y=>B-K*y,W=10,H=5.7;
  const gen=(mx,my)=>{const o=[];for(let i=0;i<40;i++){const a=z(),b=z();o.push([mx+.95*a,my+.7*(.5*a+Math.sqrt(.75)*b)])}return o};
  const G=[gen(3.7,2.2),gen(6.0,3.3)],S=G.map(cov);
  frame(s,L,R,T,B);
  G.forEach((g,k)=>g.forEach(([x,y],i)=>{const c=dotk(s,X(x),Y(y),k?1:2,3);c.classList.add('fade');delay(c,i*10+k*200)}));
  const box=[];
  S.forEach((c,k)=>{const E=eig2(c.a,c.b,c.c),q=Math.sqrt(5.991);let d='',bx=[1e9,-1e9,1e9,-1e9];
    for(let t=0;t<=6.30;t+=.08){const u=q*Math.sqrt(E.l1)*Math.cos(t),v=q*Math.sqrt(E.l2)*Math.sin(t),px=X(c.mx+u*E.v1[0]+v*E.v2[0]),py=Y(c.my+u*E.v1[1]+v*E.v2[1]);
      d+=(d?'L':'M')+px.toFixed(1)+' '+py.toFixed(1);bx=[Math.min(bx[0],px),Math.max(bx[1],px),Math.min(bx[2],py),Math.max(bx[3],py)]}
    box.push(bx);delay(el('path',{d:d+'Z',fill:'none',stroke:k?acc:ink2,'stroke-width':1.5,pathLength:1,class:'draw'},s),900+k*200)});
  // pooled within, between
  const n=[40,40],N=80,Wm=[0,1,2].map(j=>S.reduce((a,c,k)=>a+(n[k]-1)*[c.a,c.b,c.c][j],0));
  const m=[(S[0].mx+S[1].mx)/2,(S[0].my+S[1].my)/2],Bm=[0,0,0];
  S.forEach((c,k)=>{const dx=c.mx-m[0],dy=c.my-m[1];Bm[0]+=n[k]*dx*dx;Bm[1]+=n[k]*dx*dy;Bm[2]+=n[k]*dy*dy});
  const det=q=>q[0]*q[2]-q[1]*q[1],lam=det(Wm)/det(Wm.map((v,j)=>v+Bm[j])),F=(1-lam)/lam*(N-3)/2;
  const Sp=Wm.map(v=>v/(N-2)),dS=det(Sp),dm=[S[1].mx-S[0].mx,S[1].my-S[0].my],w=[(Sp[2]*dm[0]-Sp[1]*dm[1])/dS,(-Sp[1]*dm[0]+Sp[0]*dm[1])/dS],c0=w[0]*m[0]+w[1]*m[1];
  const dir=[-w[1],w[0]];let t0=-1e9,t1=1e9;[[0,W],[1,H]].forEach(([a,mx])=>{if(Math.abs(dir[a])<1e-9)return;let u=(0-m[a])/dir[a],v=(mx-m[a])/dir[a];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v)});
  delay(el('line',{x1:X(m[0]+dir[0]*t0),y1:Y(m[1]+dir[1]*t0),x2:X(m[0]+dir[0]*t1),y2:Y(m[1]+dir[1]*t1),stroke:ink,'stroke-width':1.3,'stroke-dasharray':'5 4',class:'fade'},s),1600);
  delay(tx(s,Math.max(L+6,box[0][0]),box[0][2]-8,'Group A',{fill:ink,'font-weight':500,class:'fade'}),1400);
  delay(tx(s,Math.min(R-2,box[1][1]+6),Y(S[1].my)+4,'Group B',{fill:acc,'font-weight':500,'text-anchor':box[1][1]+60>R?'end':'start',class:'fade'}),1400);
  readout(s,`Wilks’ Λ = ${f2(lam)}; F(2, ${N-3}) = ${F.toFixed(1)}`);
})();

/* reveal on scroll */
*/
const io=new IntersectionObserver(es=>es.forEach(en=>{
  if(!en.isIntersecting)return;
  const e=en.target;e.classList.add('in');io.unobserve(e);
}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});
document.querySelectorAll('[data-r]').forEach(e=>{if(STILL)e.classList.add('in');else io.observe(e)});

