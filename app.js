"use strict";
{
const TIPOS=[{k:'clase',n:'Clase',c:'#7a1f48'},{k:'ensayo',n:'Ensayo',c:'#d6336c'},{k:'funcion',n:'Función',c:'#a8640a'},{k:'otro',n:'Otro',c:'#56677a'}];
const H0=6,H1=22,DN=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],MN=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const dow=s=>(pd(s).getDay()+6)%7+1;
const mon=s=>add(s,1-dow(s));
const fmt=s=>{const d=pd(s);return d.getDate()+' '+MN[d.getMonth()]};
const mins=t=>{const[a,b]=t.split(':').map(Number);return a*60+b};
const ov=(a,b)=>a.ini<b.fin&&b.ini<a.fin;
const today=()=>ymd(new Date());
const tipo=k=>TIPOS.find(t=>t.k===k)||TIPOS[3];

const NARROW=matchMedia('(max-width:640px)');
const S={tab:'t'+Math.random().toString(36).slice(2)+Date.now().toString(36),admin:null,salas:[],fijos:[],punt:[],day:today(),q:'',can:true,ok:{salas:0,fijos:0,punt:0},db:null,user:null,unP:null,edit:null};
S.week=mon(S.day);

$('leg').innerHTML=TIPOS.map(t=>`<span><i style="background:${t.c}"></i>${t.n}</span>`).join('');
$('f-tipo').innerHTML=TIPOS.map(t=>`<option value="${t.k}">${t.n}</option>`).join('');

const FEST={};
function festivos(y){
 if(FEST[y])return FEST[y];
 const m={},D=(mo,da)=>new Date(y,mo-1,da),put=(dt,n)=>{m[ymd(dt)]=n};
 const lunes=dt=>{const w=dt.getDay();if(w!==1)dt.setDate(dt.getDate()+((8-w)%7));return dt};
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,mm=Math.floor((a+11*h+22*l)/451),mes=Math.floor((h+l-7*mm+114)/31),dia=((h+l-7*mm+114)%31)+1;
 const P=n=>{const x=new Date(y,mes-1,dia);x.setDate(x.getDate()+n);return x};
 [[1,1,'Año Nuevo'],[5,1,'Día del Trabajo'],[7,20,'Día de la Independencia'],[8,7,'Batalla de Boyacá'],[12,8,'Inmaculada Concepción'],[12,25,'Navidad']].forEach(([mo,da,n])=>put(D(mo,da),n));
 [[1,6,'Reyes Magos'],[3,19,'San José'],[6,29,'San Pedro y San Pablo'],[8,15,'Asunción de la Virgen'],[10,12,'Día de la Diversidad Étnica y Cultural'],[11,1,'Todos los Santos'],[11,11,'Independencia de Cartagena']].forEach(([mo,da,n])=>put(lunes(D(mo,da)),n));
 put(P(-3),'Jueves Santo');put(P(-2),'Viernes Santo');put(P(43),'Ascensión del Señor');put(P(64),'Corpus Christi');put(P(71),'Sagrado Corazón');
 return FEST[y]=m;
}
const festivo=d=>okD(d)?(festivos(+d.slice(0,4))[d]||''):'';
function occ(d){
 const dw=dow(d);
 const a=S.punt.filter(r=>r.fecha===d).map(r=>({...r,kind:'p'}));
 const b=festivo(d)?[]:S.fijos.filter(f=>f.dow===dw&&f.desde<=d&&d<=f.hasta&&!(f.excl||[]).includes(d)).map(f=>({...f,fecha:d,kind:'f'}));
 return a.concat(b).sort((x,y)=>x.ini<y.ini?-1:x.ini>y.ini?1:0);
}
const match=e=>!S.q||[e.grupo,e.resp,e.notas,tipo(e.tipo).n].join(' ').toLowerCase().includes(S.q);
const salaN=id=>(S.salas.find(s=>s.id===id)||{}).nombre||'Salón borrado';

function setSt(t,err){$('st').textContent=t;$('st').className=err?'err':''}

function renderDays(){
 {const d=pd(S.day),ML=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];$('hday').textContent=DN[dow(S.day)-1]+' '+d.getDate()+' de '+ML[d.getMonth()];$('hsub').textContent=(S.day===today()?'Hoy · ':'')+'Salones y ensayos de Incolballet';const fe=festivo(S.day),hf=$('hfest');hf.hidden=!fe;if(fe)hf.textContent='Festivo: '+fe+'. Las clases fijas no se dictan este día; las reservas puntuales sí aparecen.'}
 $('wk').innerHTML='<span class="wl">Semana del </span>'+esc(fmt(S.week))+' al '+esc(fmt(add(S.week,6)));
 $('days').innerHTML=DN.map((n,i)=>{const d=add(S.week,i),c=occ(d).length,fe=festivo(d),cl=[d===today()?'hoy':'',fe?'fest':''].join(' ').trim();return `<button type="button" data-d="${d}" aria-pressed="${d===S.day}"${cl?' class="'+cl+'"':''} aria-label="${d===today()?'Hoy, ':''}${n} ${pd(d).getDate()}${fe?', festivo: '+esc(fe):''}, ${c?c+' actividades':'libre'}"${fe?' title="'+esc(fe)+'"':''}><small>${n.slice(0,3)}</small><b>${pd(d).getDate()}</b><span class="n">${fe&&!c?'Festivo':c?c+' act.':'libre'}</span></button>`}).join('');
 const dd=$('days'),sel=dd.querySelector('[aria-pressed=true]');
 if(sel&&dd.scrollWidth>dd.clientWidth){const l=sel.offsetLeft-dd.offsetLeft,r=l+sel.offsetWidth;if(l<dd.scrollLeft)dd.scrollLeft=l-6;else if(r>dd.scrollLeft+dd.clientWidth)dd.scrollLeft=r-dd.clientWidth+40}
 fadeDays();
}
function fadeDays(){const d=$('days');d.classList.toggle('fade',d.scrollLeft+d.clientWidth<d.scrollWidth-4)}

function lanes(evs){
 const L=[];evs.forEach(e=>{let i=L.findIndex(f=>f<=e.ini);if(i<0){i=L.length;L.push('')}L[i]=e.fin;e._l=i});return L.length||1;
}

const GN={art:'salas artísticas',aca:'salones académicos',all:'espacios'};
S.grp=(()=>{try{const g=localStorage.getItem('inc-grp');return g in GN?g:'art'}catch(_){return'art'}})();
const hasG=()=>S.salas.some(s=>s.grupo);
const vis=()=>!hasG()||S.grp==='all'?S.salas:S.salas.filter(s=>!s.grupo||s.grupo===S.grp);
const sLbl=s=>s.nombre+(s.cod&&s.cod.toLowerCase()!==s.nombre.toLowerCase()?' ('+s.cod+')':'');
function renderGrp(){const g=$('grp'),on=hasG();g.hidden=!on;if(!on)return;const evs=occ(S.day);
 g.querySelectorAll('button').forEach(b=>{const k=b.dataset.g,n=evs.filter(e=>k==='all'||S.salas.find(x=>x.id===e.sala)?.grupo===k).length;b.setAttribute('aria-pressed',k===S.grp);b.innerHTML=esc(b.textContent.replace(/\s*\d+$/,''))+(n?'<small>'+n+'</small>':'')})}
$('grp').onclick=e=>{const b=e.target.closest('button[data-g]');if(!b)return;S.grp=b.dataset.g;try{localStorage.setItem('inc-grp',S.grp)}catch(_){}S.scrolled='';renderGrp();renderCal();renderKpi()};
function renderCal(){
 const cal=$('cal');
 if(!S.salas.length){
  cal.innerHTML=S.ok.salas?`<div class="empty">Todavía no hay salones registrados.<br>${S.can&&S.admin!==false?'<button class="pri" type="button" id="b-s2">Agregar salones</button>':'<br>La dirección debe registrar los salones.'}</div>`:'<div class="empty">Cargando salones…</div>';
  const b=$('b-s2');if(b)b.onclick=openSalas;return;
 }
 const H=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--H'))||52;
 const evs=occ(S.day),hrs=[];for(let h=H0;h<H1;h++)hrs.push(h);
 const narrow=NARROW.matches,V=vis();renderGrp();
 if(!V.length){cal.innerHTML='<div class="empty">No hay espacios en este grupo.</div>';$('rooms').innerHTML='';return}
 if(!V.some(s=>s.id===S.room))S.room=V[0].id;
 const cnt=id=>evs.filter(e=>e.sala===id).length;
 $('rooms').innerHTML=V.map(s=>{const k=cnt(s.id);return `<button type="button" data-r="${esc(s.id)}" aria-pressed="${s.id===S.room}">${esc(s.nombre)}<small>${k?k+' act.':'libre'}</small></button>`}).join('');
 const salas=narrow?V.filter(s=>s.id===S.room):V;
 if(!S.fk||!salas.some(s=>s.id===S.fk.s))S.fk={s:salas[0].id,t:pad(Math.max(H0,Math.min(H1-1,new Date().getHours())))+':00'};
 const cols=salas.map(s=>{
  const mine=evs.filter(e=>e.sala===s.id),n=lanes(mine);
  const bad=new Set();mine.forEach(a=>mine.forEach(b=>{if(a!==b&&ov(a,b)){bad.add(a);bad.add(b)}}));
  const slots=[];for(let m=H0*60;m<H1*60;m+=30)slots.push(`<button class="slot" type="button" tabindex="${S.fk.s===s.id&&S.fk.t===pad(m/60|0)+':'+pad(m%60)?0:-1}" aria-label="Reservar ${esc(s.nombre)} a las ${pad(m/60|0)}:${pad(m%60)}" data-s="${esc(s.id)}" data-t="${pad(m/60|0)}:${pad(m%60)}" style="top:${(m-H0*60)/60*H}px"></button>`);
  const bl=mine.map(e=>{const t=(mins(e.ini)-H0*60)/60*H,h=Math.max(22,(mins(e.fin)-mins(e.ini))/60*H-3),w=100/n,tp=tipo(e.tipo);
   return `<button type="button" class="ev${bad.has(e)?' x':''}${match(e)?'':' dim'}" data-k="${e.kind}" data-id="${esc(e.id)}" title="${bad.has(e)?'Choque de horario':''}" style="--c:${tp.c};top:${t+1}px;height:${h}px;left:calc(${e._l*w}% + 3px);width:calc(${w}% - 6px)" aria-label="${esc(e.ini)} a ${esc(e.fin)}, ${tp.n}${e.grupo?', '+esc(e.grupo):''}${e.resp?', '+esc(e.resp):''}${bad.has(e)?', choque de horario':''}"><span class="tm">${n>1?esc(e.ini):esc(e.ini)+'–'+esc(e.fin)+' · '+tp.n}${e.kind==='f'?' ↻':''}</span>${e.grupo?`<span class="gr">${esc(e.grupo)}</span>`:''}${e.resp&&n===1?`<span class="r">${esc(e.resp)}</span>`:''}</button>`}).join('');
  return `<div class="col" style="height:${hrs.length*H}px">${S.can?slots.join(''):''}${bl}</div>`;
 });
 let now='';
 if(S.day===today()){const d=new Date(),m=d.getHours()*60+d.getMinutes();if(m>H0*60&&m<H1*60)now=`<div class="now" style="top:${(m-H0*60)/60*H}px"></div>`}
 cal.innerHTML=`<div class="g" style="grid-template-columns:52px repeat(${salas.length},minmax(130px,1fr))"><div class="hd t"></div>${salas.map(s=>{const k=cnt(s.id);return `<div class="hd">${esc(s.nombre)}<small>${s.cod&&s.cod.toLowerCase()!==s.nombre.toLowerCase()?esc(s.cod)+' · '+(k?k+' act.':'libre'):(k?k+' actividad'+(k===1?'':'es'):'Libre todo el día')}</small></div>`}).join('')}<div class="tc">${hrs.map(h=>`<div>${h}:00</div>`).join('')}</div>${cols.join('')}${now?`<div style="grid-column:2/-1;grid-row:2;position:relative;pointer-events:none">${now}</div>`:''}</div>`;
}

function renderKpi(){
 const d=S.day,evs=occ(d),isT=d===today();
 if(!S.salas.length){$('kpi').innerHTML='';return}
 const hrs=evs.reduce((a,e)=>a+Math.max(0,mins(e.fin)-mins(e.ini)),0)/60;
 let b2,l2,i3;
 if(isT){
  const n=new Date(),hm=pad(n.getHours())+':'+pad(n.getMinutes());
  const busy=new Set(evs.filter(e=>e.ini<=hm&&hm<e.fin).map(e=>e.sala));
  const V=vis();b2=V.filter(x=>!busy.has(x.id)).length+' de '+V.length;l2=(hasG()?GN[S.grp]:'salones')+' libres ahora';
  const nx=evs.find(e=>e.ini>hm);
  i3=nx?'<span>Próxima</span><b>'+esc(nx.ini)+'</b><span>'+esc(tipo(nx.tipo).n)+(nx.grupo?', '+esc(nx.grupo):'')+' en '+esc(salaN(nx.sala))+'</span>':'<span>No hay más actividades hoy</span>';
 }else{
  b2=(Math.round(hrs*10)/10).toLocaleString('es-CO')+' h';l2='reservadas en total';
  const f=evs[0];i3=f?'<span>Empieza</span><b>'+esc(f.ini)+'</b><span>'+esc(tipo(f.tipo).n)+(f.grupo?', '+esc(f.grupo):'')+' en '+esc(salaN(f.sala))+'</span>':'<span>Sin actividades este día</span>';
 }
 const x=S.salas.reduce((a,s)=>{const m=evs.filter(e=>e.sala===s.id);return a+m.reduce((c,e,i)=>c+m.slice(i+1).filter(o=>ov(e,o)).length,0)},0);
 $('kpi').innerHTML=`<div><b>${evs.length}</b><span>actividad${evs.length===1?'':'es'} ${isT?'hoy':'este día'}</span></div><div><b>${b2}</b><span>${l2}</span></div><div>${i3}</div>${x?`<button type="button" class="xk" id="b-x"><b style="color:var(--bad)">${x}</b><span>choque${x===1?'':'s'}: ver ${x===1?'el bloque':'los bloques'} en rojo</span></button>`:''}`;
}

function renderSum(){
 const d=S.day,evs=occ(d).filter(match);
 $('dt').textContent='Resumen · '+DN[dow(d)-1]+' '+fmt(d);
 $('sum').innerHTML=evs.length?evs.map(e=>`<li><span class="h">${esc(e.ini)}–${esc(e.fin)}</span><span><b>${esc(salaN(e.sala))}</b> · ${tipo(e.tipo).n}${e.grupo?' · '+esc(e.grupo):''}${e.resp?`<div class="w">${esc(e.resp)}${e.notas?' · '+esc(e.notas):''}</div>`:''}</span></li>`).join(''):'<li><span class="h">—</span><span class="w">No hay actividades este día.</span></li>';
}

function render(){renderDays();renderCal();renderKpi();renderSum();S.nr?.();if(S.ok.salas&&S.ok.punt)autoScroll();
 const loaded=S.ok.salas&&S.ok.fijos&&S.ok.punt;
 if(loaded&&!$('st').classList.contains('err'))setSt(S.can?'':'Solo lectura: pide acceso de Colaborador para reservar.');
}

/* navegación */
$('days').onclick=e=>{const b=e.target.closest('button');if(b){S.day=b.dataset.d;render()}};
function goWeek(w,d){S.week=w;S.day=d||w;subP();render()}
$('b-prev').onclick=()=>goWeek(add(S.week,-7),add(S.day,-7));
$('b-next').onclick=()=>goWeek(add(S.week,7),add(S.day,7));
$('b-hoy').onclick=()=>goWeek(mon(today()),today());
$('q').oninput=e=>{S.q=e.target.value.trim().toLowerCase();renderCal();renderSum()};
$('kpi').onclick=e=>{if(!e.target.closest('#b-x'))return;let x=$('cal').querySelector('.ev.x');if(!x&&S.grp!=='all'&&hasG()){S.grp='all';renderGrp();renderCal();x=$('cal').querySelector('.ev.x')}if(x&&NARROW.matches===false){}if(!x)return;x.scrollIntoView({block:'center',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});x.focus({preventScroll:true})};
function autoScroll(){if(S.scrolled===S.day+'|'+(S.room||''))return;const c=$('cal'),H=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--H'))||52;const evs=occ(S.day);let m=evs.length?Math.min(...evs.map(e=>mins(e.ini))):(S.day===today()?new Date().getHours()*60:8*60);if(S.day===today()){const n=new Date().getHours()*60+new Date().getMinutes();if(evs.some(e=>mins(e.fin)>n))m=Math.max(m,n-30)}c.scrollTop=Math.max(0,(Math.floor(m/60)*60-60-H0*60)/60*H-14);S.scrolled=S.day+'|'+(S.room||'')}
$('rooms').onclick=e=>{const b=e.target.closest('button');if(b){S.room=b.dataset.r;renderCal()}};
$('days').addEventListener('scroll',fadeDays,{passive:true});
$('cal').addEventListener('keydown',e=>{
 const sl=e.target.closest('.slot');if(!sl||!/^Arrow/.test(e.key))return;
 e.preventDefault();e.stopPropagation();
 const ids=[...new Set([...$('cal').querySelectorAll('.slot')].map(x=>x.dataset.s))];
 let i=ids.indexOf(sl.dataset.s),m=mins(sl.dataset.t);
 if(e.key==='ArrowUp')m=Math.max(H0*60,m-30);if(e.key==='ArrowDown')m=Math.min(H1*60-30,m+30);
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const j=i+(e.key==='ArrowLeft'?-1:1);
  if(j>=0&&j<ids.length)i=j;
  else if(NARROW.matches){const V=vis(),k=V.findIndex(s=>s.id===S.room)+(e.key==='ArrowLeft'?-1:1);if(V[k]){S.room=V[k].id;S.fk={s:S.room,t:sl.dataset.t};renderCal();$('cal').querySelector('.slot[tabindex="0"]')?.focus();return}}}
 S.fk={s:ids[i],t:pad(m/60|0)+':'+pad(m%60)};
 $('cal').querySelectorAll('.slot[tabindex="0"]').forEach(x=>x.tabIndex=-1);
 const n=$('cal').querySelector(`.slot[data-s="${CSS.escape(S.fk.s)}"][data-t="${S.fk.t}"]`);if(n){n.tabIndex=0;n.focus();n.scrollIntoView({block:'nearest',inline:'nearest'})}
});
$('cal').addEventListener('focusin',e=>{const sl=e.target.closest('.slot');if(sl)S.fk={s:sl.dataset.s,t:sl.dataset.t}});
$('cal').onclick=e=>{
 const ev=e.target.closest('.ev');if(ev){openEdit(ev.dataset.k,ev.dataset.id);return}
 const sl=e.target.closest('.slot');if(sl){const t=sl.dataset.t,[h,m]=t.split(':').map(Number),f=pad(Math.min(h+1,23))+':'+pad(m);openNew({sala:sl.dataset.s,fecha:S.day,ini:t,fin:f})}
};
addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,dialog'))return;if(e.key==='ArrowLeft'){S.day=add(S.day,-1);if(S.day<S.week)goWeek(mon(S.day),S.day);else render()}if(e.key==='ArrowRight'){S.day=add(S.day,1);if(S.day>add(S.week,6))goWeek(mon(S.day),S.day);else render()}});

$('b-copy').onclick=async()=>{
 const d=S.day,evs=occ(d);
 const txt='*'+DN[dow(d)-1]+' '+fmt(d)+' · Salones Incolballet*\n'+(evs.length?S.salas.map(s=>{const m=evs.filter(e=>e.sala===s.id);return m.length?'\n*'+s.nombre+'*\n'+m.map(e=>`${e.ini}–${e.fin} ${tipo(e.tipo).n}${e.grupo?' · '+e.grupo:''}${e.resp?' ('+e.resp+')':''}`).join('\n'):''}).filter(Boolean).join('\n'):'\nSin actividades.');
 try{await navigator.clipboard.writeText(txt);$('cpm').textContent='Copiado. Pégalo en el chat del equipo.'}catch(_){$('cpm').textContent='No se pudo copiar en este navegador.'}
};

/* formulario */
const dlg=$('dlg'),frm=$('frm');
$('f-rep').onchange=()=>{const r=$('f-rep').checked;$('f-hw').hidden=!r;$('f-fl').textContent=r?'Desde':'Fecha';if(r&&!$('f-hasta').value)$('f-hasta').value=add($('f-fecha').value||S.day,7*16)};
$('f-cancel').onclick=()=>dlg.close();
function fillSalas(sel){const o=s=>`<option value="${esc(s.id)}">${esc(sLbl(s))}</option>`;$('f-sala').innerHTML=hasG()?[['art','Salas artísticas'],['aca','Salones académicos'],['','Otros']].map(([g,n])=>{const l=S.salas.filter(s=>s.grupo===g);return l.length?`<optgroup label="${n}">${l.map(o).join('')}</optgroup>`:''}).join(''):S.salas.map(o).join('');if(sel)$('f-sala').value=sel;else{const v=vis();if(v.length&&hasG())$('f-sala').value=v[0].id}}
function openNew(p){
 if(!S.can){setSt('Solo lectura: pide acceso de Colaborador para reservar.',1);return}
 if(!S.salas.length){openSalas();return}
 S.edit=null;fillSalas(p.sala);
 $('f-t').textContent='Nueva reserva';$('f-msg').innerHTML='';$('f-meta').textContent='';
 $('f-tipo').value='ensayo';$('f-fecha').value=p.fecha||S.day;$('f-ini').value=p.ini||'08:00';$('f-fin').value=p.fin||'09:00';
 $('f-rep').checked=false;$('f-hasta').value='';$('f-grupo').value='';$('f-resp').value='';$('f-notas').value='';
 $('f-rep').onchange();$('f-del').hidden=true;$('f-skip').hidden=true;$('f-save').hidden=false;
 dlg.showModal();
}
async function openEdit(k,id){
 const src=k==='f'?S.fijos:S.punt,e=src.find(x=>x.id===id);if(!e)return;
 S.edit={k,id,date:S.day};fillSalas(e.sala);
 $('f-t').textContent=k==='f'?'Clase fija ↻':'Reserva';$('f-msg').innerHTML='';
 $('f-tipo').value=e.tipo;$('f-fecha').value=k==='f'?e.desde:e.fecha;$('f-ini').value=e.ini;$('f-fin').value=e.fin;
 $('f-rep').checked=k==='f';$('f-hasta').value=e.hasta||'';$('f-grupo').value=e.grupo||'';$('f-resp').value=e.resp||'';$('f-notas').value=e.notas||'';
 $('f-rep').onchange();
 $('f-del').hidden=!S.can;$('f-del').textContent=k==='f'?'Eliminar toda la serie':'Eliminar';
 $('f-skip').hidden=!(S.can&&k==='f');$('f-skip').textContent='Quitar solo el '+fmt(S.day);
 $('f-save').hidden=!S.can;
 frm.querySelectorAll('input,select,textarea').forEach(x=>x.disabled=!S.can);
 $('f-meta').textContent=e.ts?'Última modificación: '+new Date(e.ts).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'}):'';
 if(e.por&&S.user?.profiles){try{const ps=await S.user.profiles([e.por]);const n=ps?.[e.por]?.name;if(n)$('f-meta').textContent+=' · por '+n}catch(_){}}
 dlg.showModal();
}
dlg.addEventListener('close',()=>{S.onSaved=null});
dlg.addEventListener('close',()=>frm.querySelectorAll('input,select,textarea').forEach(x=>x.disabled=false));

function vals(){
 return{tipo:$('f-tipo').value,sala:$('f-sala').value,fecha:$('f-fecha').value,ini:$('f-ini').value,fin:$('f-fin').value,rep:$('f-rep').checked,hasta:$('f-hasta').value,grupo:$('f-grupo').value.trim(),resp:$('f-resp').value.trim(),notas:$('f-notas').value.trim()};
}
const same=(a,b)=>a&&b&&a.toLowerCase()===b.toLowerCase();
const desc=e=>`${salaN(e.sala)}, ${e.fecha?fmt(e.fecha)+' ':''}${e.ini}–${e.fin} ${tipo(e.tipo).n}${e.grupo?' · '+e.grupo:''}${e.resp?' ('+e.resp+')':''}${e.kind==='f'||e.dow?' ↻':''}`;

async function conflicts(v){
 const self=S.edit?.id,hard=[],soft=[];
 if(!v.rep){
  const w=mon(v.fecha);
  const q=await S.db.collection('reservas').where('sem','==',w).get();const p=cleanP(rows(q));
  const dw=dow(v.fecha);
  const list=p.filter(r=>r.fecha===v.fecha).map(r=>({...r,kind:'p'})).concat(festivo(v.fecha)?[]:S.fijos.filter(f=>f.dow===dw&&f.desde<=v.fecha&&v.fecha<=f.hasta&&!(f.excl||[]).includes(v.fecha)).map(f=>({...f,fecha:v.fecha,kind:'f'})));
  list.filter(e=>e.id!==self&&ov(e,v)).forEach(e=>{if(e.sala===v.sala)hard.push(e);else if(same(e.resp,v.resp)||same(e.grupo,v.grupo))soft.push(e)});
 }else{
  const dw=dow(v.fecha);
  S.fijos.filter(f=>f.id!==self&&f.dow===dw&&f.desde<=v.hasta&&v.fecha<=f.hasta&&ov(f,v)).forEach(f=>{if(f.sala===v.sala)hard.push({...f,kind:'f'});else if(same(f.resp,v.resp)||same(f.grupo,v.grupo))soft.push({...f,kind:'f'})});
  const q=await S.db.collection('reservas').where('sala','==',v.sala).where('fecha','>=',v.fecha).where('fecha','<=',v.hasta).get();
  cleanP(rows(q)).filter(r=>r.id!==self&&dow(r.fecha)===dw&&!festivo(r.fecha)&&!(S.edit?.k==='f'&&(S.fijos.find(f=>f.id===self)?.excl||[]).includes(r.fecha))&&ov(r,v)).forEach(r=>hard.push({...r,kind:'p'}));
 }
 return{hard,soft};
}

let force=false,busy=false;
frm.onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 const v=vals(),m=$('f-msg');
 if(!v.sala||!v.fecha||!v.ini||!v.fin){m.textContent='Completa salón, fecha y horas.';return}
 if(v.fin<=v.ini){m.textContent='La hora de fin debe ser después de la de inicio.';return}
 if(v.rep&&(!v.hasta||v.hasta<v.fecha)){m.textContent='Indica hasta qué fecha se repite la clase.';return}
 busy=true;$('f-save').textContent='Revisando…';
 try{
  const lk=v.sala.replace(/[^A-Za-z0-9_-]/g,'')+'_'+(v.rep?'d'+dow(v.fecha):v.fecha);
  try{
   const a=await S.db.doc('bloqueos/'+lk).acquire({holder:S.tab,ttlMs:15000});
   if(a&&a.acquired===false){m.textContent='Otra persona está guardando una reserva en ese salón y día en este momento. Espera unos segundos e intenta de nuevo.';return}
  }catch(_){}
  const c=await conflicts(v);
  if(c.hard.length){m.innerHTML='<b>Choque de horario: el salón ya está ocupado.</b><ul>'+c.hard.slice(0,6).map(x=>'<li>'+esc(desc(x))+'</li>').join('')+'</ul>'+(c.hard.length>6?'<div>…y '+(c.hard.length-6)+' más.</div>':'')+'Cambia el salón o la hora.';force=false;return}
  if(c.soft.length&&!force){m.innerHTML='<b>Atención: la misma persona o grupo ya tiene otra actividad a esa hora.</b><ul>'+c.soft.slice(0,6).map(x=>'<li>'+esc(desc(x))+'</li>').join('')+'</ul>Pulsa «Guardar igual» si es correcto.';force=true;$('f-save').textContent='Guardar igual';return}
  $('f-save').textContent='Guardando…';
  const base={tipo:v.tipo,sala:v.sala,ini:v.ini,fin:v.fin,grupo:v.grupo,resp:v.resp,notas:v.notas,ts:Date.now()};
  const uid=S.user?.id?await S.user.id().catch(()=>null):null;if(uid)base.por=uid;
  const ed=S.edit,ops=[],prevF=ed?.k==='f'?S.fijos.find(f=>f.id===ed.id):null,prevP=ed?.k==='p'?S.punt.find(r=>r.id===ed.id):null;
  if(v.rep){
   const doc={...base,dow:dow(v.fecha),desde:v.fecha,hasta:v.hasta,excl:(prevF?.excl||[]).filter(d=>d>=v.fecha&&d<=v.hasta)};
   const id=prevF?ed.id:newId();
   await ref('fijos',id).set(doc);ops.push({col:'fijos',id,antes:snapDoc(prevF),despues:doc});
   if(ed?.k==='p'){await S.db.collection('reservas').doc(ed.id).delete();ops.push({col:'reservas',id:ed.id,antes:snapDoc(prevP),despues:null})}
  }else{
   const doc={...base,fecha:v.fecha,sem:mon(v.fecha)},id=ed?.k==='p'?ed.id:newId();
   await ref('reservas',id).set(doc);ops.push({col:'reservas',id,antes:snapDoc(prevP),despues:doc});
   if(ed?.k==='f'){await S.db.collection('fijos').doc(ed.id).delete();ops.push({col:'fijos',id:ed.id,antes:snapDoc(prevF),despues:null})}
  }
  const hid=await logH(ed?'editar':'crear',ops);if(ed)toast('Cambios guardados',hid);
  force=false;const cb=S.onSaved;S.onSaved=null;cb?.();dlg.close();
  if(!v.rep&&mon(v.fecha)!==S.week)goWeek(mon(v.fecha),v.fecha);else{S.day=v.rep?S.day:v.fecha;render()}
 }catch(err){m.textContent=err?.code==='choque'?'Otra persona acaba de reservar ese espacio a esa hora. Mira el calendario y elige otra hora o espacio.':err?.code==='invalid_argument'?'No tienes permiso para guardar. Pide acceso de Colaborador al dueño de la app.':err?.code==='quota_exceeded'?'Se llenó el espacio de la base de datos. Borra reservas antiguas.':'No se pudo guardar. Revisa la conexión e intenta de nuevo.'}
 finally{busy=false;if($('f-save').textContent!=='Guardar igual')$('f-save').textContent='Guardar'}
};
frm.addEventListener('input',()=>{if(force){force=false;$('f-save').textContent='Guardar';$('f-msg').innerHTML=''}});

const conf={step:0,t:0};
function twoStep(btn,label,fn){
 if(conf.step&&conf.btn===btn){clearTimeout(conf.t);conf.step=0;fn();return}
 conf.step=1;conf.btn=btn;const o=btn.textContent;btn.textContent=label;
 conf.t=setTimeout(()=>{conf.step=0;btn.textContent=o},4000);
}
$('f-del').onclick=()=>twoStep($('f-del'),'Toca otra vez para confirmar',async()=>{
 const ed=S.edit;if(!ed)return;
 const col=ed.k==='f'?'fijos':'reservas',prev=(ed.k==='f'?S.fijos:S.punt).find(x=>x.id===ed.id);
 try{await S.db.collection(col).doc(ed.id).delete();dlg.close();const hid=await logH('borrar',[{col,id:ed.id,antes:snapDoc(prev),despues:null}]);toast(ed.k==='f'?'Clase fija eliminada':'Reserva eliminada',hid)}catch(_){$('f-msg').textContent='No se pudo eliminar.'}
});
$('f-skip').onclick=async()=>{
 const ed=S.edit,f=S.fijos.find(x=>x.id===ed?.id);if(!f)return;
 const excl=[...(f.excl||[]),ed.date];
 try{await S.db.collection('fijos').doc(f.id).update({excl});dlg.close();const a=snapDoc(f);const hid=await logH('quitar-dia',[{col:'fijos',id:f.id,antes:a,despues:{...a,excl}}]);toast('Clase quitada el '+fmt(ed.date),hid)}catch(_){$('f-msg').textContent='No se pudo quitar este día.'}
};

/* historial */
function newId(){return crypto.randomUUID()}
const RID=/^[A-Za-z0-9_-]{1,64}$/,COLS=['fijos','reservas'];
function snapDoc(x){if(!x)return null;const{id,kind,fecha_,_l,...r}=x;return JSON.parse(JSON.stringify(r))}
function cleanDoc(col,d){if(!d||typeof d!=='object')return null;const c=(col==='fijos'?cleanF:cleanP)([{...d,id:'_'}])[0];if(!c)return null;const{id,...r}=c;if(col==='reservas')r.sem=mon(r.fecha);return r}
function cleanOps(ops){return Array.isArray(ops)?ops.slice(0,3).filter(o=>o&&COLS.includes(o.col)&&typeof o.id==='string'&&RID.test(o.id)).map(o=>({col:o.col,id:o.id,antes:cleanDoc(o.col,o.antes),despues:cleanDoc(o.col,o.despues)})).filter(o=>o.antes||o.despues):[]}
const ACC={crear:'creó',editar:'editó',borrar:'eliminó','quitar-dia':'quitó un día de',deshacer:'deshizo un cambio en'};
async function logH(accion,ops,extra){
 try{const id=newId(),uid=S.user?.id?await S.user.id().catch(()=>null):null;
  const e={ts:Date.now(),accion,ops:cleanOps(ops),...(extra||{})};if(uid)e.por=uid;
  await S.db.collection('historial').doc(id).set(e);return id}catch(_){return null}
}
let tT=0;
function toast(t,hid){const el=$('toast');$('toast-t').textContent=t;$('toast-u').hidden=!hid;el.dataset.h=hid||'';el.hidden=false;clearTimeout(tT);tT=setTimeout(()=>{el.hidden=true},9000)}
$('toast-u').onclick=async()=>{const el=$('toast'),h=el.dataset.h;clearTimeout(tT);el.hidden=true;if(!h)return;
 try{const s=await S.db.collection('historial').doc(h).get();const d=s?.data?.();if(!d)throw 0;const r=await undo({id:h,...d},false);if(r==='cambio'){openHist();$('h-msg').textContent='Esa reserva cambió después. Revísala aquí antes de deshacer.'}}catch(_){setSt('No se pudo deshacer.',1)}};
const same2=(a,b)=>{const n=x=>x?JSON.stringify(Object.keys(x).filter(k=>k!=='ts'&&k!=='por').sort().map(k=>[k,x[k]])):'null';return n(a)===n(b)};
async function undo(h,force){
 const ops=cleanOps(h.ops);if(!ops.length||h.deshecho)return'nada';
 if(!force){for(const o of ops){const s=await S.db.collection(o.col).doc(o.id).get();const cur=s?.exists===false?null:(s?.data?.()?cleanDoc(o.col,s.data()):null);if(!same2(cur,o.despues))return'cambio'}}
 const inv=[];
 for(const o of ops.slice().reverse()){const r=S.db.collection(o.col).doc(o.id);if(o.antes)await r.set({...o.antes,ts:Date.now()});else await r.delete();inv.push({col:o.col,id:o.id,antes:o.despues,despues:o.antes})}
 try{await S.db.collection('historial').doc(h.id).update({deshecho:Date.now()})}catch(_){}
 const hid=await logH('deshacer',inv,{de:h.id});toast('Cambio deshecho',hid);
 const t=ops.find(o=>o.antes&&o.col==='reservas');if(t&&mon(t.antes.fecha)!==S.week)goWeek(mon(t.antes.fecha),t.antes.fecha);
 return'ok';
}
const dlh=$('dlh');let HL=[];
function hDesc(o){const d=o.despues||o.antes,sala=S.salas.find(s=>s.id===d.sala)?.nombre||'salón borrado',t=TIPOS.find(x=>x.k===d.tipo)?.n||'Actividad';
 return t+(d.grupo?' «'+d.grupo+'»':'')+' · '+sala+' · '+(o.col==='fijos'?'cada '+DN[d.dow-1].toLowerCase():fmt(d.fecha))+' '+d.ini+'–'+d.fin}
function ago(ts){const m=Math.round((Date.now()-ts)/60000);if(m<1)return'hace un momento';if(m<60)return'hace '+m+' min';const h=Math.round(m/60);if(h<24)return'hace '+h+' h';const d=new Date(ts);return d.getDate()+' '+MN[d.getMonth()]+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
async function drawHist(){
 const ids=[...new Set(HL.map(h=>h.por).filter(x=>typeof x==='string'&&x))];let ps={};
 if(ids.length&&S.user?.profiles){try{ps=await S.user.profiles(ids)||{}}catch(_){}}
 $('h-list').innerHTML=HL.length?HL.map((h,i)=>{const ops=cleanOps(h.ops);if(!ops.length)return'';const main=ops.find(o=>o.despues)||ops[0];
  const who=ps[h.por]?.name||(typeof h.quien==='string'&&h.quien?h.quien.split('@')[0]:'Alguien'),can=S.can&&!h.deshecho&&h.accion!=='deshacer';
  return `<div class="he${h.deshecho?' done':''}"><p><b>${esc(who)}</b> ${esc(ACC[h.accion]||'cambió')} ${esc(hDesc(main))}</p><span class="meta">${esc(ago(h.ts))}${h.deshecho?' · deshecho':''}</span>${can?`<button class="sec" type="button" data-h="${i}">Deshacer</button>`:''}</div>`}).join(''):'<p class="meta">Todavía no hay cambios registrados.</p>';
}
async function openHist(){
 $('h-msg').textContent='';$('h-list').innerHTML='<p class="meta">Cargando…</p>';if(!dlh.open)dlh.showModal();
 try{const s=await S.db.collection('historial').orderBy('ts','desc').limit(50).get();HL=rows(s).filter(h=>Number.isFinite(h.ts)&&typeof h.accion==='string');await drawHist()}
 catch(_){$('h-list').innerHTML='<p class="meta">No se pudo cargar el historial.</p>'}
}
$('b-hist').onclick=openHist;$('h-close').onclick=()=>dlh.close();
$('h-list').onclick=e=>{const b=e.target.closest('button[data-h]');if(!b)return;const h=HL[+b.dataset.h];if(!h)return;
 const go=async f=>{b.disabled=true;try{const r=await undo(h,f);if(r==='cambio'){b.disabled=false;$('h-msg').textContent='Esta reserva cambió después de ese registro. Toca «Deshacer igual» para volver de todos modos a como estaba antes.';b.textContent='Deshacer igual';b.dataset.f='1';return}await openHist();$('h-msg').textContent=r==='ok'?'Listo, cambio deshecho.':''}catch(_){b.disabled=false;$('h-msg').textContent='No se pudo deshacer. Revisa tu permiso o la conexión.'}};
 go(b.dataset.f==='1')};

/* salones */
const dls=$('dls');let draft=[];
function drawSalas(){$('s-list').innerHTML=draft.map((s,i)=>`<div class="sl"><input aria-label="Nombre del espacio ${i+1}" maxlength="60" data-i="${i}" value="${esc(s.nombre)}"><input class="cod" aria-label="Código en el horario del espacio ${i+1}" placeholder="Cód." maxlength="8" data-c="${i}" value="${esc(s.cod||'')}"><select aria-label="Tipo del espacio ${i+1}" data-g="${i}"><option value="art"${s.grupo==='art'?' selected':''}>Artística</option><option value="aca"${s.grupo==='aca'?' selected':''}>Académico</option><option value=""${!s.grupo?' selected':''}>Otro</option></select><button class="sec" type="button" data-u="${i}" aria-label="Subir">↑</button><button class="del" type="button" data-x="${i}" aria-label="Quitar">✕</button></div>`).join('')}
function openSalas(){
 if(!S.can||S.admin===false){setSt('Solo la dirección (Editores) puede cambiar la lista de salones.',1);return}
 draft=S.salas.map(s=>({...s}));if(!draft.length)draft=[{nombre:''}];drawSalas();$('s-msg').textContent='';dls.showModal();
}
$('b-salas').onclick=openSalas;$('s-cancel').onclick=()=>dls.close();
$('s-add').onclick=()=>{draft.push({nombre:'',grupo:S.grp==='aca'?'aca':'art'});drawSalas();$('s-list').lastElementChild.querySelector('input').focus()};
$('s-list').oninput=e=>{const d=e.target.dataset;if(d.i!=null)draft[d.i].nombre=e.target.value;if(d.c!=null)draft[d.c].cod=e.target.value;if(d.g!=null)draft[d.g].grupo=e.target.value};$('s-list').onchange=$('s-list').oninput;
$('s-list').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.u){const i=+b.dataset.u;if(i>0){[draft[i-1],draft[i]]=[draft[i],draft[i-1]];drawSalas()}}
 if(b.dataset.x){const i=+b.dataset.x,s=draft[i];const used=s.id&&(S.fijos.some(f=>f.sala===s.id)||S.punt.some(r=>r.sala===s.id));
  if(used&&!b.dataset.ok){b.dataset.ok=1;b.textContent='¿Seguro?';$('s-msg').textContent='Este salón tiene reservas. Si lo quitas, dejarán de verse en el calendario.';return}
  draft.splice(i,1);drawSalas()}
};
$('sfrm').onsubmit=async e=>{
 e.preventDefault();const keep=draft.filter(s=>s.nombre.trim());
 $('s-save').textContent='Guardando…';
 try{
  for(const s of S.salas)if(!keep.some(k=>k.id===s.id))await S.db.collection('salas').doc(s.id).delete();
  for(let i=0;i<keep.length;i++){const s=keep[i],old=S.salas.find(o=>o.id===s.id);const g=s.grupo==='art'||s.grupo==='aca'?s.grupo:'',c=String(s.cod||'').replace(/[^A-Za-z0-9]/g,'').slice(0,8).toUpperCase();if(!old||old.nombre!==s.nombre.trim()||old.orden!==i||(old.grupo||'')!==g||(old.cod||'')!==c)await ref('salas',s.id).set({nombre:s.nombre.trim().slice(0,60),orden:i,grupo:g,cod:c})}
  dls.close();
 }catch(err){$('s-msg').textContent=err?.code==='invalid_argument'?'No tienes permiso para editar salones.':'No se pudo guardar. Intenta de nuevo.'}
 finally{$('s-save').textContent='Guardar espacios'}
};

/* datos */
const ref=(c,id)=>id?S.db.collection(c).doc(id):S.db.collection(c).doc();
const rows=snap=>snap.docs.map(d=>({id:d.id,...d.data()}));
const RT=/^([01]\d|2[0-3]):[0-5]\d$/,RD=/^\d{4}-\d{2}-\d{2}$/;
const cs=(x,n)=>typeof x==='string'?x.slice(0,n):'';
const okT=x=>typeof x==='string'&&RT.test(x),okD=x=>typeof x==='string'&&RD.test(x);
const base_=r=>({id:r.id,tipo:TIPOS.some(t=>t.k===r.tipo)?r.tipo:'otro',sala:cs(r.sala,200),ini:r.ini,fin:r.fin,grupo:cs(r.grupo,80),resp:cs(r.resp,80),notas:cs(r.notas,300),por:cs(r.por,200),ts:Number.isFinite(r.ts)?r.ts:0});
const cleanP=a=>a.filter(r=>okD(r.fecha)&&okT(r.ini)&&okT(r.fin)&&r.ini<r.fin&&typeof r.sala==='string').map(r=>({...base_(r),fecha:r.fecha,sem:cs(r.sem,10)}));
const cleanF=a=>a.filter(r=>Number.isInteger(r.dow)&&r.dow>=1&&r.dow<=7&&okD(r.desde)&&okD(r.hasta)&&okT(r.ini)&&okT(r.fin)&&r.ini<r.fin&&typeof r.sala==='string').map(r=>({...base_(r),dow:r.dow,desde:r.desde,hasta:r.hasta,excl:Array.isArray(r.excl)?r.excl.filter(okD).slice(0,400):[]}));
const cleanS=a=>a.filter(r=>typeof r.nombre==='string'&&r.nombre.trim()).map(r=>({id:r.id,nombre:r.nombre.slice(0,60),orden:Number.isFinite(r.orden)?r.orden:99,grupo:r.grupo==='art'||r.grupo==='aca'?r.grupo:'',cod:typeof r.cod==='string'?r.cod.replace(/[^A-Za-z0-9]/g,'').slice(0,8).toUpperCase():''}));
function fail(e){setSt(e?.code==='revoked'?'Se perdió la conexión con los datos. Recarga la página.':'No se pudieron cargar los datos ('+(e?.code||'error')+').',1)}
function watch(key,q,map){
 let t=setTimeout(()=>setSt('Los datos aún no responden; lo que ves puede estar desactualizado.',1),10000);
 return q.onSnapshot(s=>{if(!s.metadata.fromCache){clearTimeout(t);if($('st').classList.contains('err'))setSt('')}S[key]=map(rows(s));S.ok[key]=1;render()},e=>{clearTimeout(t);fail(e)});
}
function subP(){if(!S.db)return;S.unP?.();S.ok.punt=0;S.punt=[];S.unP=watch('punt',S.db.collection('reservas').where('sem','==',S.week),cleanP)}

render();
/* ingreso */
const D=window.IncolData;
function vista(v){$('v-login').hidden=v!=='login';$('app-h').hidden=v==='login';$('v-sal').hidden=v==='login'}
const lmsg=(t,err)=>{$('l-msg').textContent=t;$('l-msg').className=err?'err':''};
let lmail='';
$('l-form').onsubmit=async e=>{e.preventDefault();const m=$('l-mail').value.trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)){lmsg('Escribe un correo válido.',1);return}
 $('l-go').disabled=true;lmsg('Enviando…');
 try{await D.enviarEnlace(m);lmail=m;$('l-form').hidden=true;$('l-cform').hidden=false;lmsg('Te enviamos un correo a '+m+'. Puede tardar un minuto; revisa también spam.');$('l-code').focus()}
 catch(err){lmsg(/rate|limit|seconds/i.test(err?.message||'')?'Se enviaron demasiados correos seguidos. Espera unos minutos e intenta de nuevo.':'No se pudo enviar el correo. Revisa la dirección e intenta de nuevo.',1)}
 finally{$('l-go').disabled=false}};
$('l-cform').onsubmit=async e=>{e.preventDefault();const c=$('l-code').value.replace(/\D/g,'');if(c.length<6){lmsg('El código tiene 6 dígitos.',1);return}
 $('l-ok').disabled=true;try{await D.verificarCodigo(lmail,c);lmsg('');entrar()}catch(_){lmsg('Código incorrecto o vencido. Pide uno nuevo.',1)}finally{$('l-ok').disabled=false}};
$('l-back').onclick=()=>{$('l-cform').hidden=true;$('l-form').hidden=false;$('l-code').value='';lmsg('');$('l-mail').focus()};
$('b-out').onclick=async()=>{await D.salir();location.reload()};
$('l-google').onclick=async()=>{$('l-google').disabled=true;lmsg('Abriendo Google…');
 try{await D.entrarConGoogle()}catch(_){$('l-google').disabled=false;lmsg('No se pudo abrir el ingreso con Google. Intenta de nuevo.',1)}};
if(D.errorInicial)lmsg('No se pudo entrar: '+D.errorInicial,1);
let dentro=false;
async function entrar(){
 if(dentro)return;const s=await D.sesion();if(!s){vista('login');return}
 dentro=true;vista('app');$('who').hidden=false;$('u-mail').textContent=D.user.email();
 S.db=D.db;S.user=D.user;
 try{S.can=await D.user.can()}catch(_){S.can=false}
 if(!S.can){setSt('Tu correo ('+D.user.email()+') no tiene acceso. Entra con tu correo @incolballetescuela.com o pide a la dirección que te agregue.',1);$('b-new').hidden=true;$('b-salas').hidden=true;$('b-hist').hidden=true;return}
 try{S.admin=await D.user.canEdit()}catch(_){S.admin=false}
 if(S.admin===false)$('b-salas').hidden=true;
 setSt('');
 watch('salas',S.db.collection('salas'),x=>cleanS(x).sort((a,b)=>a.orden-b.orden));
 watch('fijos',S.db.collection('fijos'),cleanF);
 subP();
}
if(!D.listo){vista('login');$('l-form').hidden=true;$('l-google').hidden=true;lmsg('Falta configurar la conexión con la base de datos (config.js).',1)}
else{D.alCambiarSesion(s=>{if(s&&!dentro)entrar()});entrar()}
$('b-new').onclick=()=>openNew({fecha:S.day});
addEventListener('resize',()=>renderCal());
setInterval(()=>{if(S.day===today()){renderCal();renderKpi()}},60000);
}
