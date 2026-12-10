'use strict';
{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r1=n=>Math.round(n*10)/10;
const fmt=(n,d=1)=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:d});
const KEY='kartier-werkstatt-v1';
const MAG='#2f5d3a';
const SYMS=[['punkt','Punkt'],['baum','Baum'],['haus','Gebäude'],['wasser','Wasser'],['feuer','Feuerstelle'],['bank','Bank'],['stein','Stein']];
const LNS=[['none','Keine'],['weg','Weg'],['strasse','Straße'],['zaun','Zaun'],['mauer','Mauer'],['grenze','Grenze'],['bach','Bach']];
const LINK_LNS=LNS.filter(x=>x[0]!=='none');
const lnName=v=>(LNS.find(x=>x[0]===v)||['',''])[1];
/* Kartenstil je Linientyp, als Schichten von unten nach oben */
const LST={
  weg:['stroke="#1a1a1a" stroke-width="2.5" stroke-dasharray="9 5"'],
  strasse:['stroke="#1a1a1a" stroke-width="8" stroke-linecap="round"','stroke="#f4c542" stroke-width="5" stroke-linecap="round"'],
  zaun:['stroke="#1a1a1a" stroke-width="1.8"'],
  mauer:['stroke="#3a3a3a" stroke-width="5" stroke-linecap="square"'],
  grenze:['stroke="#7a2e8c" stroke-width="2.2" stroke-dasharray="12 4 2 4"'],
  bach:['stroke="#3b87de" stroke-width="3.5" stroke-linecap="round"']};
const LZ={strasse:0,bach:1};
const hasLst=ln=>Object.prototype.hasOwnProperty.call(LST,ln);
const lineSvg=(ln,d)=>(hasLst(ln)?LST[ln]:[]).map(a=>`<path d="${d}" ${a} fill="none"/>`).join('');
const lineIcon=(ln,cls='ls')=>`<svg class="${cls}" viewBox="0 0 30 14" aria-hidden="true"><rect width="30" height="14" fill="#fff"/>${lineSvg(ln,'M3 7H27')}</svg>`;

function symSvg(t,x,y){
  x=r1(x);y=r1(y);
  switch(t){
    case 'start':return `<path d="M${x} ${y-10}L${x+9} ${y+6}L${x-9} ${y+6}Z" fill="#fff" stroke="${MAG}" stroke-width="2.8" stroke-linejoin="round"/>`;
    case 'baum':return `<circle cx="${x}" cy="${y}" r="8" fill="#7cb86a" stroke="#3d6e30" stroke-width="1.5"/>`;
    case 'haus':return `<rect x="${x-7}" y="${y-7}" width="14" height="14" fill="#2a2a2a"/>`;
    case 'wasser':return `<circle cx="${x}" cy="${y}" r="7" fill="#3b87de" stroke="#1d4f8c" stroke-width="1.5"/>`;
    case 'feuer':return `<path d="M${x} ${y-8}L${x+7} ${y}L${x} ${y+8}L${x-7} ${y}Z" fill="#e8742a" stroke="#8a3a0c" stroke-width="1.2"/>`;
    case 'bank':return `<rect x="${x-8}" y="${y-3}" width="16" height="6" rx="1" fill="#8b5a2b"/>`;
    case 'stein':return `<path d="M${x-7} ${y+5}L${x-4} ${y-5}L${x+5} ${y-6}L${x+8} ${y+4}Z" fill="#8a8a8a" stroke="#4a4a4a" stroke-width="1.2"/>`;
    default:return `<circle cx="${x}" cy="${y}" r="4.5" fill="#1a1a1a"/>`;
  }
}
const icon=(t,cls='')=>`<svg class="${cls}" viewBox="-11 -11 22 22" aria-hidden="true">${symSvg(t,0,0)}</svg>`;

function blank(){return {v:1,title:'Unsere Karte',startName:'Start',ang:'deg',step:1.5,rays:true,mode:'zug',next:1,meas:[],links:[],lnext:1,sample:false}}
function example(){
  const s=Object.assign(blank(),{title:'Gelände am Pfadfinderheim',startName:'Heim-Tür',sample:true,next:9});
  s.meas=[
    {id:'p1',from:'S',b:20,d:12,du:'ds',ln:'weg',name:'Große Eiche',sym:'baum',target:null},
    {id:'p2',from:'p1',b:95,d:16,du:'ds',ln:'weg',name:'Bank',sym:'bank',target:null},
    {id:'p3',from:'p2',b:170,d:14,du:'ds',ln:'zaun',name:'Gartentor',sym:'punkt',target:null},
    {id:'p4',from:'p3',b:282,d:23,du:'ds',ln:'weg',name:'',sym:'punkt',target:'S'},
    {id:'p5',from:'S',b:140,d:8,du:'ds',ln:'none',name:'Feuerstelle',sym:'feuer',target:null},
    {id:'p6',from:'p2',b:40,d:10,du:'ds',ln:'none',name:'Brunnen',sym:'wasser',target:null},
    {id:'p7',from:'S',b:300,d:9,du:'ds',ln:'none',name:'Großer Stein',sym:'stein',target:null},
    {id:'p8',from:'S',b:200,d:4,du:'ds',ln:'none',name:'Pfadfinderheim',sym:'haus',target:null}];
  s.links=[{id:'l1',a:'p8',b:'p7',ln:'mauer'}];s.lnext=2;
  return s;
}

let st, calc, hist=[], view={cx:0,cy:0,s:4}, auto=true, sel='S', editId=null, W=0, H=0, dl=null;
let pick=null, cOn=false, linkEdit=null;
/* Messwerte von außen (Datei, Einfügen, gespeicherter Stand) nie ungeprüft übernehmen:
   nur bekannte Felder, Zahlen im gültigen Bereich, Texte gekürzt, Verweise nur auf frühere Punkte. */
function clean(o){
  if(!o||typeof o!=='object'||!Array.isArray(o.meas))throw new Error('format');
  const b=blank();
  const str=(v,d,max)=>typeof v==='string'?v.slice(0,max):d;
  const num=(v,lo,hi,d)=>typeof v==='number'&&isFinite(v)&&v>=lo&&v<=hi?v:d;
  const one=(v,list,d)=>list.includes(v)?v:d;
  const s={v:1,title:str(o.title,b.title,80),startName:str(o.startName,b.startName,60),ang:one(o.ang,['deg','mil'],'deg'),step:num(o.step,.2,5,b.step),rays:typeof o.rays==='boolean'?o.rays:true,mode:one(o.mode,['zug','polar'],'zug'),sample:o.sample===true,meas:[]};
  const pts=new Set(['S']),used=new Set(['S']);let max=0;
  for(const m of o.meas.slice(0,2000)){
    if(!m||typeof m!=='object')continue;
    const id=typeof m.id==='string'&&/^p\d{1,7}$/.test(m.id)&&!used.has(m.id)?m.id:null;
    if(!id||!pts.has(m.from))continue;
    const target=m.target==null?null:(pts.has(m.target)&&m.target!==m.from?m.target:undefined);
    const bb=num(m.b,0,360,null),d=num(m.d,.01,100000,null);
    if(target===undefined||bb===null||d===null)continue;
    s.meas.push({id,from:m.from,b:bb%360,d,du:one(m.du,['m','ds'],'m'),ln:one(m.ln,LNS.map(x=>x[0]),'none'),name:target?'':str(m.name,'',60),sym:one(m.sym,SYMS.map(x=>x[0]),'punkt'),target});
    used.add(id);if(!target)pts.add(id);max=Math.max(max,+id.slice(1));
  }
  s.next=Math.max(num(o.next,1,1e7,1),max+1);
  const lk=Array.isArray(o.links)?o.links.slice(0,2000):[],lused=new Set();let lmax=0;
  s.links=[];
  for(const k of lk){
    if(!k||typeof k!=='object')continue;
    const id=typeof k.id==='string'&&/^l\d{1,7}$/.test(k.id)&&!lused.has(k.id)?k.id:null;
    if(!id||!pts.has(k.a)||!pts.has(k.b)||k.a===k.b||!LINK_LNS.some(x=>x[0]===k.ln))continue;
    s.links.push({id,a:k.a,b:k.b,ln:k.ln});lused.add(id);lmax=Math.max(lmax,+id.slice(1));
  }
  s.lnext=Math.max(num(o.lnext,1,1e7,1),lmax+1);
  return {s,skipped:o.meas.length-s.meas.length+lk.length-s.links.length};
}
try{const raw=localStorage.getItem(KEY);st=raw?clean(JSON.parse(raw)).s:example()}catch(e){st=example()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const meters=m=>m.du==='ds'?m.d*st.step:m.d;
const radio=n=>(document.querySelector(`input[name="${n}"]:checked`)||{}).value;
const setRadio=(n,v)=>{const el=document.querySelector(`input[name="${n}"][value="${v}"]`);if(el)el.checked=true};

function compute(){
  const S={id:'S',name:st.startName||'Start',sym:'start',x:0,y:0,by:null};
  const map={S},pts=[S],legs=[];
  for(const m of st.meas){
    const f=map[m.from];
    if(!f){legs.push({m,bad:true});continue}
    const md=meters(m),r=m.b*Math.PI/180,ex=f.x+md*Math.sin(r),ey=f.y+md*Math.cos(r);
    if(m.target){
      const t=map[m.target];
      if(!t){legs.push({m,f,bad:true});continue}
      let L=md,id=m.from,g=0;
      while(id!==m.target&&g++<999){const p=map[id];if(!p||!p.by)break;L+=meters(p.by);id=p.by.from}
      legs.push({m,f,t,ex,ey,md,err:Math.hypot(ex-t.x,ey-t.y),route:L});
    }else{
      const p={id:m.id,name:m.name,sym:m.sym,x:ex,y:ey,by:m};
      map[m.id]=p;pts.push(p);legs.push({m,f,p,ex,ey,md});
    }
  }
  const links=st.links.map(k=>({k,a:map[k.a],b:map[k.b]})).filter(x=>x.a&&x.b);
  return {pts,map,legs,links};
}

function nice(raw){const p=10**Math.floor(Math.log10(raw)),f=raw/p;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*p}
function bounds(){
  let a=[...calc.pts.map(p=>[p.x,p.y]),...calc.legs.filter(l=>l.t).map(l=>[l.ex,l.ey])];
  const xs=a.map(p=>p[0]),ys=a.map(p=>p[1]);
  return {x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
}
function fit(w,h,pad,pr=0){
  const b=bounds(),sx=Math.max(b.x1-b.x0,10),sy=Math.max(b.y1-b.y0,10);
  const s=Math.max(Math.min((w-2*pad-pr)/sx,(h-2*pad)/sy,30),.05);
  return {cx:(b.x0+b.x1)/2+pr/2/s,cy:(b.y0+b.y1)/2,s};
}

function parseNum(v){v=String(v).trim().replace(',','.');return v===''?NaN:Number(v)}
function parseAng(v){
  v=String(v).trim();if(!v)return NaN;
  if(st.ang==='mil'){const n=parseNum(v.replace(/[-\s]/g,''));return n>=0&&n<=6400?(n*360/6400)%360:NaN}
  const n=parseNum(v);return n>=0&&n<=360?n%360:NaN;
}
function fmtAng(d){
  if(st.ang==='mil'){const a=String(Math.round(d*6400/360)%6400).padStart(4,'0');return a.slice(0,2)+'-'+a.slice(2)+' Strich'}
  return fmt(d)+'°';
}
const angInput=d=>st.ang==='mil'?(()=>{const a=String(Math.round(d*6400/360)%6400).padStart(4,'0');return a.slice(0,2)+'-'+a.slice(2)})():String(r1(d)).replace('.',',');

function ghost(){
  const f=calc.map[$('from').value],b=parseAng($('bear').value),d=parseNum($('dist').value);
  if(!f||isNaN(b)||!(d>0))return null;
  const md=radio('du')==='ds'?d*st.step:d,r=b*Math.PI/180;
  return {f,x:f.x+md*Math.sin(r),y:f.y+md*Math.cos(r)};
}

function render(w,h,v,o){
  const X=x=>r1(w/2+(x-v.cx)*v.s),Y=y=>r1(h/2-(y-v.cy)*v.s);
  let s=`<rect width="${w}" height="${h}" fill="#fff"/>`;
  const g=nice(64/v.s),x0=v.cx-w/2/v.s,x1=v.cx+w/2/v.s,y0=v.cy-h/2/v.s,y1=v.cy+h/2/v.s;
  let gp='';
  for(let x=Math.ceil(x0/g)*g;x<=x1;x+=g)gp+=`M${X(x)} 0V${h}`;
  for(let y=Math.ceil(y0/g)*g;y<=y1;y+=g)gp+=`M0 ${Y(y)}H${w}`;
  s+=`<path d="${gp}" stroke="#ebe4d6" stroke-width="1" fill="none"/>`;
  const lines=[];
  for(const l of calc.legs){
    if(l.bad)continue;
    const to=l.p||l.t,d=`M${X(l.f.x)} ${Y(l.f.y)}L${X(to.x)} ${Y(to.y)}`;
    if(l.m.ln!=='none'&&hasLst(l.m.ln))lines.push([l.m.ln,d]);
    else if(o.rays)s+=`<path d="${d}" stroke="${MAG}" stroke-opacity=".35" stroke-width="1.3" stroke-dasharray="3 5" fill="none"/>`;
  }
  for(const c of calc.links)lines.push([c.k.ln,`M${X(c.a.x)} ${Y(c.a.y)}L${X(c.b.x)} ${Y(c.b.y)}`]);
  lines.sort((a,b)=>(LZ[a[0]]??2)-(LZ[b[0]]??2));
  for(const [ln,d] of lines)s+=lineSvg(ln,d);
  if(o.conn){
    const {a,b}=o.conn;
    if(a&&b)s+=`<path d="M${X(a.x)} ${Y(a.y)}L${X(b.x)} ${Y(b.y)}" stroke="${MAG}" stroke-width="3" stroke-dasharray="6 4" fill="none"/>`;
    for(const p of [a,b])if(p)s+=`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="13" fill="none" stroke="${MAG}" stroke-width="2.5" stroke-dasharray="4 3"/>`;
  }
  for(const l of calc.legs){
    if(!l.t)continue;
    const ex=X(l.ex),ey=Y(l.ey);
    s+=`<path d="M${ex} ${ey}L${X(l.t.x)} ${Y(l.t.y)}" stroke="#d62d2d" stroke-width="1.6" stroke-dasharray="4 3" fill="none"/><path d="M${ex-5} ${ey-5}l10 10m0 -10l-10 10" stroke="#d62d2d" stroke-width="2.4"/>`;
  }
  if(o.ghost){
    const gx=X(o.ghost.x),gy=Y(o.ghost.y);
    s+=`<path d="M${X(o.ghost.f.x)} ${Y(o.ghost.f.y)}L${gx} ${gy}" stroke="${MAG}" stroke-width="2.5" stroke-dasharray="6 4" fill="none"/><circle cx="${gx}" cy="${gy}" r="7" fill="#fff" stroke="${MAG}" stroke-width="2.5"/>`;
  }
  let lb='';
  for(const p of calc.pts){
    s+=symSvg(p.sym,X(p.x),Y(p.y));
    if(p.name)lb+=`<text x="${X(p.x)+13}" y="${Y(p.y)+5}">${esc(p.name)}</text>`;
  }
  if(o.sel&&calc.map[o.sel]){const p=calc.map[o.sel];s+=`<circle class="ring" cx="${X(p.x)}" cy="${Y(p.y)}" r="15" fill="none" stroke="${MAG}" stroke-width="2.5"/>`}
  const L=nice(110/v.s),px=r1(L*v.s);
  lb+=`<text x="20" y="${h-34}">${fmt(L,2)} m</text>`;
  s+=`<rect x="20" y="${h-26}" width="${r1(px/2)}" height="7" fill="#1a1a1a"/><rect x="${r1(20+px/2)}" y="${h-26}" width="${r1(px/2)}" height="7" fill="#fff" stroke="#1a1a1a" stroke-width="1.5"/>`;
  const nx=w-34,ny=o.title?66:46;
  s+=`<path d="M${nx} ${ny-16}L${nx+9} ${ny+16}L${nx} ${ny+10}L${nx-9} ${ny+16}Z" fill="#1a1a1a"/>`;
  lb+=`<text x="${nx}" y="${ny-22}" text-anchor="middle" font-size="16" font-weight="700">N</text>`;
  if(o.title){
    lb+=`<text x="24" y="44" font-size="30" font-weight="700">${esc(st.title)}</text><text x="24" y="68" font-size="14" font-weight="500">${esc(new Date().toLocaleDateString('de-DE'))} · Norden oben · Rasterkästchen ${fmt(g,2)} m</text>`;
  }
  s+=`<g font-family="system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="13" font-weight="600" fill="#1a1a1a" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${lb}</g>`;
  return s;
}

const fig=$('fig'),svg=$('map');
function draw(){
  W=fig.clientWidth;H=fig.clientHeight;if(!W||!H)return;
  if(auto)view=fit(W,H,Math.min(48,W/10),Math.min(110,W/4));
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=render(W,H,view,{sel,ghost:ghost(),rays:st.rays,conn:connPreview()});
}
const ro=new ResizeObserver(draw);ro.observe(fig);

function dial(){
  const b=parseAng($('bear').value),ok=!isNaN(b);
  let t='';for(let i=0;i<8;i++)t+=`<path d="M0 -29V${i%2?-25:-22}" transform="rotate(${i*45})" stroke="currentColor" stroke-width="1.5"/>`;
  $('dial').innerHTML=`<circle r="30" fill="#fff" stroke="#9a948a" stroke-width="1.5"/><g color="#6a655d">${t}</g><text y="-12" text-anchor="middle" font-size="11" font-weight="700" fill="#1a1a1a" font-family="system-ui, Arial">N</text><g transform="rotate(${ok?b:0})"><path d="M0 -24L5 0L0 4L-5 0Z" fill="${ok?MAG:'#bbb'}"/><path d="M0 4L4 0L0 18L-4 0Z" fill="#9a948a"/></g><circle r="2.5" fill="#1a1a1a"/>`;
}

function ptsBefore(idx){return calc.pts.filter(p=>p.id==='S'||st.meas.findIndex(m=>m.id===p.id)<idx)}
function fillSelects(){
  const idx=editId?st.meas.findIndex(m=>m.id===editId):st.meas.length;
  const opts=ptsBefore(idx);
  if(!opts.some(p=>p.id===sel))sel='S';
  $('from').innerHTML=opts.map(p=>`<option value="${esc(p.id)}">${esc(p.name||'Punkt')}</option>`).join('');
  $('from').value=sel;
  const t=$('tgt').value;
  $('tgt').innerHTML=opts.filter(p=>p.id!==sel).map(p=>`<option value="${esc(p.id)}">${esc(p.name||'Punkt')}</option>`).join('');
  if([...$('tgt').options].some(o=>o.value===t))$('tgt').value=t;else if(opts.some(p=>p.id==='S')&&sel!=='S')$('tgt').value='S';
}

function verdict(pc){return pc<=5?['v-ok','sehr gut']:pc<=10?['v-mid','gut']:['v-bad','nochmal messen']}
const pen='<svg width="15" height="15" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 12l1-3 7-7 2 2-7 7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const nameBtn=(id,n)=>`<button type="button" class="nmb" data-r="${esc(id)}" aria-label="${esc(n)} umbenennen">${esc(n)}${pen}</button>`;
function renderList(){
  const startRow=`<li><span class="n"></span>${icon('start','ic')}<div>${nameBtn('S',st.startName||'Start')}<span class="m" style="display:block">Startpunkt</span></div><div class="acts"></div></li>`;
  if(!st.meas.length){$('list').innerHTML=startRow+'<li class="empty" style="display:block">Noch keine Messungen. Stellt euch an den Startpunkt, peilt das erste Ziel an und tragt Richtung und Entfernung ein.</li>';return}
  $('list').innerHTML=startRow+calc.legs.map((l,i)=>{
    const m=l.m,from=calc.map[m.from],fn=from?esc(from.name||'Punkt'):'?';
    const dist=m.du==='ds'?`${fmt(m.d)} Doppelschritte = ${fmt(meters(m))} m`:`${fmt(m.d)} m`;
    const ln=m.ln!=='none'?' · '+lnName(m.ln):'';
    let ic,head,meta=`von ${fn} · ${fmtAng(m.b)} · ${dist}${ln}`;
    if(m.target){
      ic=`<svg class="ic" viewBox="-11 -11 22 22" aria-hidden="true"><path d="M-5 -5l10 10m0 -10l-10 10" stroke="#d62d2d" stroke-width="2.4"/></svg>`;
      const tn=l.t?esc(l.t.name||'Punkt'):'?';
      if(l.bad)head=`<b>Kontrolle: ${tn}</b>`;
      else{const pc=l.err/l.route*100,[c,v]=verdict(pc);head=`<b>Kontrolle: zurück zu ${tn}</b><span class="m ${c}">Abweichung ${fmt(l.err)} m · ${fmt(pc)} % von ${fmt(l.route,0)} m Strecke · ${v}</span>`}
    }else{ic=icon(m.sym,'ic');head=nameBtn(m.id,m.name||'Punkt')}
    return `<li class="${m.id===editId?'on':''}"><span class="n">${i+1}</span>${ic}<div>${head}<span class="m" style="display:block">${meta}</span></div><div class="acts"><button type="button" data-e="${esc(m.id)}">Ändern</button><button type="button" data-d="${esc(m.id)}" aria-label="Löschen">✕</button></div></li>`;
  }).join('');
}

function refresh(){
  calc=compute();
  $('ttl').textContent=st.title||'Kartier-Werkstatt';
  $('sample').hidden=!st.sample;
  $('angU').textContent=st.ang==='mil'?'Strich':'°';
  $('bear').placeholder=st.ang==='mil'?'08-00':'45';
  $('dsHint').textContent=`1 Doppelschritt = ${fmt(st.step,2)} m (in den Einstellungen anpassen)`;
  setRadio('mode',st.mode);
  fillSelects();renderList();fillConnect();renderLinks();
  const b=bounds(),n=calc.pts.length;
  $('stat').textContent=`${n} ${n===1?'Punkt':'Punkte'} · Gelände ca. ${fmt(b.x1-b.x0,0)} × ${fmt(b.y1-b.y0,0)} m · Karte ziehen und mit zwei Fingern zoomen`;
  $('bUndo').disabled=!hist.length;
  dial();draw();
}

let tT;
function toast(msg,undo){
  $('tMsg').textContent=msg;$('tUndo').hidden=!undo;$('toast').hidden=false;
  clearTimeout(tT);tT=setTimeout(()=>$('toast').hidden=true,4500);
}
function commit(fn){hist.push(JSON.stringify(st));if(hist.length>60)hist.shift();fn();save();refresh()}
function undo(){if(!hist.length)return;st=JSON.parse(hist.pop());editId=null;formMode();linkEdit=null;pick=null;cOn=false;connMode();save();auto=true;refresh();toast('Rückgängig gemacht')}

$('syms').innerHTML=SYMS.map(([v,t],i)=>`<label class="chip"><input type="radio" name="sym" value="${v}"${i?'':' checked'}><span>${icon(v)}${t}</span></label>`).join('');
$('lns').innerHTML=LNS.map(([v,t],i)=>`<label class="chip"><input type="radio" name="ln" value="${v}"${i===1?' checked':''}><span>${v==='none'?'':lineIcon(v)}${t}</span></label>`).join('');
$('clns').innerHTML=LINK_LNS.map(([v,t])=>`<label class="chip"><input type="radio" name="cln" value="${v}"${v==='mauer'?' checked':''}><span>${lineIcon(v)}${t}</span></label>`).join('');

/* Verbindungen zwischen zwei vorhandenen Punkten */
const ptName=id=>(calc.map[id]||{}).name||'Punkt';
function connPreview(){
  if(!cOn)return null;
  const a=calc.map[$('ca').value],b=calc.map[$('cb').value];
  return {a:pick==='a'?null:a,b:pick?null:(b&&b!==a?b:null)};
}
function fillConnect(){
  for(const [id,def] of [['ca',0],['cb',1]]){
    const el=$(id),v=el.value;
    el.innerHTML=calc.pts.map(p=>`<option value="${esc(p.id)}">${esc(p.name||'Punkt')}</option>`).join('');
    if(calc.map[v])el.value=v;else if(calc.pts[def])el.value=calc.pts[def].id;
  }
}
function renderLinks(){
  const list=calc.links;
  $('clist').hidden=!list.length;
  $('clist').innerHTML=list.map(({k,a,b})=>`<li class="${k.id===linkEdit?'on':''}"><span class="n"></span>${lineIcon(k.ln,'ic ls')}<div><b>${esc(a.name||'Punkt')} – ${esc(b.name||'Punkt')}</b><span class="m" style="display:block">${lnName(k.ln)} · ${fmt(Math.hypot(a.x-b.x,a.y-b.y))} m lang</span></div><div class="acts"><button type="button" data-le="${esc(k.id)}">Ändern</button><button type="button" data-ld="${esc(k.id)}" aria-label="Verbindung löschen">✕</button></div></li>`).join('');
}
function connMode(){
  const e=!!linkEdit;
  $('cTitle').textContent=e?'Verbindung ändern':'Punkte verbinden';
  $('cGo').textContent=e?'Änderung speichern':'Verbindung einzeichnen';
  $('cCancel').hidden=!(e||cOn);
  $('cPick').textContent=pick?'Antippen abbrechen':'Punkte auf der Karte antippen';
  $('cPick').setAttribute('aria-pressed',pick?'true':'false');
}
function connReset(){pick=null;cOn=false;linkEdit=null;$('cErr').textContent='';connMode();renderLinks();draw()}
for(const id of ['ca','cb'])$(id).addEventListener('change',()=>{cOn=true;pick=null;connMode();draw()});
document.querySelectorAll('input[name=cln]').forEach(r=>r.addEventListener('change',()=>{cOn=true;connMode()}));
$('cPick').onclick=()=>{
  if(pick){pick=null;connMode();draw();return}
  pick='a';cOn=true;connMode();draw();toast('Ersten Punkt auf der Karte antippen');
  $('fig').scrollIntoView({behavior:'smooth',block:'nearest'});
};
$('cCancel').onclick=connReset;
$('cf').addEventListener('submit',e=>{
  e.preventDefault();
  const a=$('ca').value,b=$('cb').value,ln=radio('cln');
  let er='';
  if(!calc.map[a]||!calc.map[b])er='Bitte zwei Punkte auswählen.';
  else if(a===b)er='Bitte zwei verschiedene Punkte auswählen.';
  else if(st.links.some(k=>k.id!==linkEdit&&k.ln===ln&&((k.a===a&&k.b===b)||(k.a===b&&k.b===a))))er='Diese Verbindung ist schon eingezeichnet.';
  $('cErr').textContent=er;if(er)return;
  const old=linkEdit?st.links.find(k=>k.id===linkEdit):null;
  commit(()=>{
    if(old)Object.assign(old,{a,b,ln});
    else{st.links.push({id:'l'+st.lnext,a,b,ln});st.lnext++}
  });
  toast(`${lnName(ln)} ${old?'geändert':'eingezeichnet'}: ${ptName(a)} – ${ptName(b)}`,true);
  connReset();
});
$('clist').addEventListener('click',e=>{
  const bt=e.target.closest('button');if(!bt)return;
  if(bt.dataset.le){
    const k=st.links.find(x=>x.id===bt.dataset.le);if(!k)return;
    linkEdit=k.id;cOn=true;pick=null;$('ca').value=k.a;$('cb').value=k.b;setRadio('cln',k.ln);
    connMode();renderLinks();draw();$('cf').scrollIntoView({behavior:'smooth',block:'start'});
  }
  if(bt.dataset.ld){
    const id=bt.dataset.ld;
    commit(()=>{st.links=st.links.filter(k=>k.id!==id)});
    if(linkEdit===id)connReset();
    toast('Verbindung gelöscht',true);
  }
});

function tmView(){const c=radio('tm')==='chk';$('newBox').hidden=c;$('chkBox').hidden=!c}
function formMode(){
  const e=!!editId;
  $('fTitle').textContent=e?'Messung ändern':'Neue Messung';
  $('go').textContent=e?'Änderung speichern':'Punkt eintragen';
  $('cancel').hidden=!e;$('tmRow').hidden=e;
}
function clearForm(){$('bear').value='';$('dist').value='';$('nm').value='';setRadio('sym','punkt');$('err').textContent=''}

$('f').addEventListener('submit',e=>{
  e.preventDefault();
  const from=$('from').value,b=parseAng($('bear').value),d=parseNum($('dist').value),chk=radio('tm')==='chk';
  let er='';
  if(isNaN(b))er=st.ang==='mil'?'Bitte eine Richtung zwischen 00-00 und 64-00 eintragen.':'Bitte eine Richtung zwischen 0 und 360 Grad eintragen.';
  else if(!(d>0))er='Bitte die Entfernung eintragen.';
  else if(chk&&!$('tgt').value)er='Bitte den bekannten Punkt auswählen.';
  $('err').textContent=er;if(er)return;
  const old=editId?st.meas.find(m=>m.id===editId):null;
  const isChk=old?!!old.target:chk;
  const m={id:old?old.id:'p'+st.next,from,b,d,du:radio('du'),ln:radio('ln'),name:isChk?'':$('nm').value.trim(),sym:isChk?'punkt':radio('sym'),target:isChk?$('tgt').value:null};
  commit(()=>{
    if(old)st.meas[st.meas.indexOf(old)]=m;else{st.meas.push(m);st.next++}
    if(!old&&!isChk&&st.mode==='zug')sel=m.id;
  });
  const label=isChk?'Kontrollmessung':(m.name||'Punkt');
  toast(old?`${label} geändert`:`${label} eingetragen`,true);
  editId=null;formMode();clearForm();refresh();
});
$('cancel').onclick=()=>{editId=null;formMode();clearForm();refresh()};

$('list').addEventListener('submit',e=>{
  e.preventDefault();
  const fm=e.target,id=fm.dataset.r,v=fm.querySelector('input').value.trim();
  if(!v){renderList();return}
  commit(()=>{if(id==='S')st.startName=v;else{const m=st.meas.find(x=>x.id===id);if(m)m.name=v}});
  toast(`Umbenannt in „${v}“`,true);
});
$('list').addEventListener('keydown',e=>{if(e.key==='Escape'&&e.target.closest('.rn'))renderList()});
$('list').addEventListener('click',e=>{
  const bt=e.target.closest('button');if(!bt)return;
  if(bt.dataset.r){
    const id=bt.dataset.r,cur=id==='S'?st.startName:(st.meas.find(x=>x.id===id)||{}).name||'';
    const fm=document.createElement('form');fm.className='rn';fm.dataset.r=id;
    fm.innerHTML=`<input type="text" maxlength="60" value="${esc(cur)}" aria-label="Neuer Name" autocomplete="off"><button type="submit" class="sec">OK</button>`;
    bt.replaceWith(fm);const inp=fm.querySelector('input');inp.focus();inp.select();return;
  }
  if(bt.dataset.e){
    const m=st.meas.find(x=>x.id===bt.dataset.e);if(!m)return;
    editId=m.id;sel=m.from;fillSelects();
    $('bear').value=angInput(m.b);$('dist').value=String(m.d).replace('.',',');setRadio('du',m.du);setRadio('ln',m.ln);
    setRadio('tm',m.target?'chk':'new');tmView();
    if(m.target)$('tgt').value=m.target;else{$('nm').value=m.name;setRadio('sym',m.sym)}
    formMode();refresh();$('f').scrollIntoView({behavior:'smooth',block:'start'});
  }
  if(bt.dataset.d){
    const del=new Set([bt.dataset.d]);
    for(const m of st.meas)if(del.has(m.from)||del.has(m.target))del.add(m.id);
    const nl=st.links.filter(k=>del.has(k.a)||del.has(k.b)).length;
    commit(()=>{st.meas=st.meas.filter(m=>!del.has(m.id));st.links=st.links.filter(k=>!del.has(k.a)&&!del.has(k.b));if(del.has(sel))sel='S';if(del.has(editId)){editId=null;formMode();clearForm()}});
    if(linkEdit&&!st.links.some(k=>k.id===linkEdit))connReset();
    toast((del.size>1?`${del.size} Messungen gelöscht (auch alle, die von dort ausgingen)`:'Messung gelöscht')+(nl?`, ${nl} ${nl===1?'Verbindung':'Verbindungen'} entfernt`:''),true);
  }
});

for(const id of ['bear','dist'])$(id).addEventListener('input',()=>{dial();draw()});
document.querySelectorAll('input[name=du]').forEach(r=>r.addEventListener('change',draw));
document.querySelectorAll('input[name=tm]').forEach(r=>r.addEventListener('change',tmView));
document.querySelectorAll('input[name=mode]').forEach(r=>r.addEventListener('change',()=>{st.mode=radio('mode');save()}));
$('from').addEventListener('change',()=>{sel=$('from').value;fillSelects();draw()});
$('bUndo').onclick=undo;$('tUndo').onclick=()=>{$('toast').hidden=true;undo()};
$('bFresh').onclick=()=>{commit(()=>{st=blank()});sel='S';auto=true;refresh();toast('Neue leere Karte',true)};

/* map gestures */
const ptrs=new Map();let moved=false,start=null,pinch=null;
const pos=e=>{const r=svg.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
function zoomAt(p,k){
  const wx=view.cx+(p.x-W/2)/view.s,wy=view.cy-(p.y-H/2)/view.s;
  view.s=Math.min(Math.max(view.s*k,.05),80);
  view.cx=wx-(p.x-W/2)/view.s;view.cy=wy+(p.y-H/2)/view.s;
}
const pair=()=>{const [a,b]=[...ptrs.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
svg.addEventListener('pointerdown',e=>{
  try{svg.setPointerCapture(e.pointerId)}catch(_){}
  const p=pos(e);ptrs.set(e.pointerId,p);
  if(ptrs.size===1){moved=false;start=p}
  if(ptrs.size===2){pinch=pair();moved=true}
});
svg.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId))return;
  const p=pos(e),o=ptrs.get(e.pointerId);ptrs.set(e.pointerId,p);
  if(ptrs.size===1){
    if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)<8)return;
    moved=true;auto=false;view.cx-=(p.x-o.x)/view.s;view.cy+=(p.y-o.y)/view.s;draw();
  }else if(ptrs.size===2&&pinch){
    const n=pair();auto=false;
    view.cx-=(n.x-pinch.x)/view.s;view.cy+=(n.y-pinch.y)/view.s;
    zoomAt(n,n.d/Math.max(pinch.d,1));pinch=n;draw();
  }
});
function up(e){
  if(!ptrs.has(e.pointerId))return;
  const p=pos(e);ptrs.delete(e.pointerId);
  if(ptrs.size<2)pinch=null;
  if(ptrs.size===1){moved=true;return}
  if(!moved&&e.type==='pointerup'){
    let best=null,bd=30;
    for(const q of calc.pts){const d=Math.hypot(W/2+(q.x-view.cx)*view.s-p.x,H/2-(q.y-view.cy)*view.s-p.y);if(d<bd){bd=d;best=q}}
    if(best&&pick==='a'){$('ca').value=best.id;pick='b';connMode();draw();toast(`${best.name||'Punkt'} gewählt. Jetzt den zweiten Punkt antippen`)}
    else if(best&&pick==='b'){
      if(best.id===$('ca').value){toast('Bitte einen anderen Punkt antippen');return}
      $('cb').value=best.id;pick=null;connMode();draw();toast('Linienart wählen und „Verbindung einzeichnen“ tippen');
      $('cGo').scrollIntoView({behavior:'smooth',block:'center'});
    }
    else if(best&&[...$('from').options].some(o=>o.value===best.id)){sel=best.id;fillSelects();draw();toast(`Standpunkt: ${best.name||'Punkt'}`)}
  }
}
svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
svg.addEventListener('wheel',e=>{e.preventDefault();auto=false;zoomAt(pos(e),e.deltaY<0?1.15:1/1.15);draw()},{passive:false});
$('zIn').onclick=()=>{auto=false;zoomAt({x:W/2,y:H/2},1.4);draw()};
$('zOut').onclick=()=>{auto=false;zoomAt({x:W/2,y:H/2},1/1.4);draw()};
$('zFit').onclick=()=>{auto=true;draw()};
$('zBig').onclick=()=>{document.body.classList.toggle('big');auto=true};
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('big')});

/* settings */
function openSet(){
  $('sTitle').value=st.title;$('sStart').value=st.startName;setRadio('au',st.ang);
  $('sCal').value=fmt(50/st.step,1);$('sStepTxt').textContent=`= ${fmt(st.step,2)} m pro Doppelschritt`;
  $('sRays').checked=st.rays;$('paste').value='';$('dlg').showModal();
}
$('bSet').onclick=openSet;
$('sTitle').onchange=()=>commit(()=>{st.title=$('sTitle').value.trim()||'Unsere Karte'});
$('sStart').onchange=()=>commit(()=>{st.startName=$('sStart').value.trim()||'Start'});
document.querySelectorAll('input[name=au]').forEach(r=>r.addEventListener('change',()=>{st.ang=radio('au');save();$('bear').value='';refresh()}));
$('sCal').oninput=()=>{const n=parseNum($('sCal').value);if(n>=10&&n<=100){commit(()=>{st.step=50/n});$('sStepTxt').textContent=`= ${fmt(st.step,2)} m pro Doppelschritt`}};
$('sRays').onchange=()=>{st.rays=$('sRays').checked;save();draw()};
$('bNew').onclick=()=>{commit(()=>{st=blank()});sel='S';auto=true;refresh();$('dlg').close();toast('Neue leere Karte',true)};
$('bEx').onclick=()=>{commit(()=>{st=example()});sel='S';auto=true;refresh();$('dlg').close();toast('Beispiel geladen',true)};
function loadText(txt){
  try{
    if(txt.length>2e6)throw 0;
    const r=clean(JSON.parse(txt));
    commit(()=>{st=r.s});sel='S';auto=true;refresh();$('dlg').close();
    toast(r.skipped?`Messwerte geladen, ${r.skipped} ungültige übersprungen`:'Messwerte geladen',true);
  }catch(e){toast('Das sind keine gültigen Messwerte.')}
}
$('bLoad').onclick=()=>loadText($('paste').value);
$('fileIn').onchange=async()=>{const f=$('fileIn').files[0];if(f)loadText(await f.text());$('fileIn').value=''};
$('bCopy').onclick=async()=>{
  const t=JSON.stringify(st);
  try{await navigator.clipboard.writeText(t);toast('Messwerte kopiert')}
  catch(e){$('paste').value=t;$('paste').select();toast('Text unten markiert: jetzt kopieren')}
};
const fname=ext=>(st.title||'karte').toLowerCase().replace(/[^a-z0-9äöüß]+/g,'-').replace(/^-|-$/g,'')+ext;
$('bJson').onclick=async()=>{
  try{await dl.save({filename:fname('.json'),data:new Blob([JSON.stringify(st,null,1)],{type:'application/json'})})}catch(e){toast('Speichern abgebrochen')}
};
async function mapCanvas(){
  const w=960,h=679,v=fit(w,h,70,70),sv=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${render(w,h,v,{title:true,rays:st.rays})}</svg>`;
  const img=new Image();
  await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sv)});
  const c=document.createElement('canvas');c.width=w*2;c.height=h*2;
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,w*2,h*2);
  return c;
}
$('bPng').onclick=async()=>{
  try{const c=await mapCanvas();const blob=await new Promise(r=>c.toBlob(r,'image/png'));await dl.save({filename:fname('.png'),data:blob})}
  catch(e){toast('Bild konnte nicht gespeichert werden')}
};
function pdfLib(){
  if(window.jspdf)return Promise.resolve(window.jspdf.jsPDF);
  return new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='jspdf.umd.min.js';sc.onload=()=>window.jspdf?ok(window.jspdf.jsPDF):no();sc.onerror=no;document.head.appendChild(sc)});
}
async function buildPdf(){
  const [JsPDF,c]=await Promise.all([pdfLib(),mapCanvas()]);
  const doc=new JsPDF({orientation:'landscape',unit:'mm',format:'a4'});
  doc.setProperties({title:st.title});
  doc.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',10,10,277,195.8);
  doc.setDrawColor(190);doc.rect(10,10,277,195.8);
  doc.addPage('a4','landscape');
  let y=20;
  doc.setFont('helvetica','bold');doc.setFontSize(18);doc.text('Messprotokoll: '+st.title,14,y);y+=8;
  doc.setFont('helvetica','normal');doc.setFontSize(10);
  doc.text(`Erstellt am ${new Date().toLocaleDateString('de-DE')} · Startpunkt: ${st.startName} · 1 Doppelschritt = ${fmt(st.step,2)} m · Richtung: Norden = 0`+(st.ang==='mil'?' Strich':'°'),14,y);y+=11;
  const cols=[14,26,86,146,188,234],cut=(t,n)=>{t=String(t);return t.length>n?t.slice(0,n-3)+'...':t};
  const row=(cells,bold)=>{
    if(y>198){doc.addPage('a4','landscape');y=20}
    doc.setFont('helvetica',bold?'bold':'normal');
    cells.forEach((t,i)=>doc.text(cut(t,i===5?34:30),cols[i],y));
    y+=7;
  };
  doc.setFontSize(11);
  row(['Nr.','Punkt','von','Richtung','Entfernung','Linie / Kontrolle'],true);
  doc.setDrawColor(120);doc.line(14,y-4.5,283,y-4.5);
  row(['',st.startName||'Start','','','','Startpunkt']);
  calc.legs.forEach((l,i)=>{
    const m=l.m,from=calc.map[m.from];
    const dist=m.du==='ds'?`${fmt(m.d)} DS = ${fmt(meters(m))} m`:`${fmt(m.d)} m`;
    let nm,last;
    if(m.target){nm='Kontrolle: '+(l.t?l.t.name||'Punkt':'?');last=l.bad?'':`Abweichung ${fmt(l.err)} m (${fmt(l.err/l.route*100)} %)`}
    else{nm=m.name||'Punkt';last=m.ln!=='none'?lnName(m.ln):''}
    row([i+1,nm,from?from.name||'Punkt':'?',fmtAng(m.b),dist,last]);
  });
  if(calc.links.length){
    y+=6;
    row(['','Verbindung von','bis','Länge','','Linie'],true);
    doc.line(14,y-4.5,283,y-4.5);
    calc.links.forEach(({k,a,b},i)=>row([`V${i+1}`,a.name||'Punkt',b.name||'Punkt',`${fmt(Math.hypot(a.x-b.x,a.y-b.y))} m`,'',lnName(k.ln)]));
  }
  return doc.output('blob');
}
const pdfClick=async()=>{
  toast('PDF wird erstellt …');
  try{const blob=await buildPdf();await dl.save({filename:fname('.pdf'),data:blob});toast('PDF gespeichert')}
  catch(e){toast('PDF konnte nicht erstellt werden')}
};
$('bPdf').onclick=pdfClick;$('bPdf2').onclick=pdfClick;
const showDl=()=>{for(const id of ['bPng','bJson','bPdf','bPdf2'])$(id).hidden=false};
if(window.claude?.use)window.claude.use('downloads').then(d=>{dl=d;if(d)showDl()}).catch(()=>{});
else{dl={save:async({filename,data})=>{const u=URL.createObjectURL(data),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}};showDl()}

formMode();tmView();connMode();refresh();
}
