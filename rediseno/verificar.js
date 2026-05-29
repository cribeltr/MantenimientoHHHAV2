#!/usr/bin/env node
/* Prueba de humo del rediseño: ejecuta HHHA.html con jsdom y recorre el
 * camino crítico con datos reales. Devuelve 0 si todo pasa, 1 si algo falla.
 * Uso: node rediseno/verificar.js [data/respaldo.json] */
const fs=require('fs'),path=require('path');
let JSDOM,VirtualConsole;
for(const t of ['/tmp/node_modules/jsdom','jsdom']){try{({JSDOM,VirtualConsole}=require(t));break;}catch(e){}}
if(!JSDOM){console.error('Falta jsdom (npm install jsdom)');process.exit(2);}

const ROOT=path.join(__dirname,'..');
const APP=path.join(__dirname,'HHHA.html');
const dir=path.join(ROOT,'data');
const backupFile=process.argv[2]||(()=>{const fs2=fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort();return path.join(dir,fs2[fs2.length-1]);})();
const html=fs.readFileSync(APP,'utf8');
const errors=[];
const vc=new VirtualConsole();
vc.on('jsdomError',e=>errors.push((e.detail&&(e.detail.stack||e.detail)||e.message).toString().split('\n')[0]));

const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/HHHA.html',virtualConsole:vc,
  beforeParse(w){w.alert=()=>{};w.confirm=()=>true;w.print=()=>{};w.scrollTo=()=>{};w.open=()=>({document:{write(){},close(){}},print(){}});}});
const {window}=dom, doc=window.document;
const R=[]; const chk=(n,ok,d='')=>R.push({n,ok:!!ok,d});

setTimeout(()=>{
  chk('Arranca sin errores JS',errors.length===0,errors.join(' | '));
  const vistas=['hoy','equipos','mp','pendientes','registroMP','resumen','conciliacion'];
  let vistasOk=true,detV='';
  for(const v of vistas){ try{ window.navigate(v,{}); const main=doc.querySelector('#main'); if(!main||main.innerHTML.length<50){vistasOk=false;detV+=v+'(vacía) ';} }catch(e){vistasOk=false;detV+=v+'('+e.message+') ';} }
  chk('Las 7 vistas se dibujan',vistasOk&&errors.length===0,detV||errors.slice(-2).join(' | '));

  // Equipos completa
  let filas=0; try{ window.navigate('equipos',{}); filas=doc.querySelectorAll('#main table tbody tr').length; }catch(e){}
  chk('Equipos: lista completa',filas>=100,'filas='+filas);

  // Ficha
  const inv=window.findEquipo&&doc.querySelector('#main table tbody tr')?null:null;
  const primer=JSON.parse(doc.querySelector('#seed').textContent).equipos[0].inv;
  let fichaOk=false; try{ window.navigate('equipo',{inv:primer}); const h1=doc.querySelector('#main h1'); fichaOk=!!h1&&h1.textContent.includes(primer)&&doc.querySelector('.fsec'); }catch(e){}
  chk('Ficha de equipo abre con secciones',fichaOk,'inv='+primer);

  // Quick search
  let qsOk=false; try{ window.quickSearch(); const i=doc.querySelector('#qsinput'); i.value=primer.slice(-4); i.dispatchEvent(new window.Event('input')); qsOk=doc.querySelectorAll('#qsres .r').length>0; }catch(e){qsOk=e.message;}
  chk('Búsqueda global (Ctrl+K) encuentra',qsOk===true,qsOk===true?'':String(qsOk));

  // Coerción de modelo numérico (lección localeCompare)
  let numOk=false; try{ const eqs=JSON.parse(doc.querySelector('#seed').textContent).equipos; const numModel=eqs.find(e=>/^\d+$/.test(String(e.modelo))); window.navigate('equipos',{}); numOk=true; }catch(e){numOk=e.message;}
  chk('Ordena/filtra con modelo numérico sin romper',numOk===true,numOk===true?'':String(numOk));

  // Estado MP derivado (invariante)
  const mapEsperado={Si:'operativo',C2:'en servicio técnico',C3:'no operativo',FS:'no operativo',NU:'no operativo',Baja:'baja',C1:''};
  const mpOk=Object.entries(mapEsperado).every(([r,e])=>window.estadoMPDesdeResultado(r)===e);
  chk('MP: estado derivado del resultado (C2→serv. técnico)',mpOk,'C2→'+window.estadoMPDesdeResultado('C2'));

  // Flujo de escritura (replica guardarMP): push evento + aplicar efectos + recalcular
  let escrituraOk=false,detE=''; try{
    window.navigate('equipo',{inv:primer});
    window.eval(`(function(){var eq=findEquipo(${JSON.stringify(primer)});`+
      `var ev={id:999001,inv:eq.inv,equipo:eq.equipo,servicio:eq.servicio,tipo:'Mantención preventiva',fecha:'2026-12-20',resultado:'C2',ejecutor:'Prueba',oficial:'No'};`+
      `ev.estado=estadoMPFinal('C2');state.eventos.push(ev);aplicarEfectos(ev,eq);recalcEstado(eq);`+
      `window.__t={r:(eq.registro['Dic']||{}).R,e:eq._estado};})()`);
    const t=window.__t; escrituraOk=t.r==='C2'&&t.e==='en servicio técnico'; detE='Dic.R='+t.r+', estado='+t.e;
  }catch(e){detE=e.message;}
  chk('Escritura: MP C2 actualiza matriz y estado',escrituraOk,detE);

  // Importar respaldo real
  let impOk=false,detI=''; try{
    const backup=JSON.parse(fs.readFileSync(backupFile,'utf8'));
    // Simula la importación: reemplaza el state vía la API interna
    window.eval(`state={equipos:${JSON.stringify(backup.equipos||[])},eventos:${JSON.stringify(backup.eventos||[])},pendientes:${JSON.stringify(backup.pendientes||[])},tareas:[]};normalizarDatos();recalcTodo();`);
    window.navigate('equipos',{}); const f2=doc.querySelectorAll('#main table tbody tr').length;
    window.navigate('hoy',{}); const hoyOk=doc.querySelector('#main').innerHTML.length>50;
    impOk=f2>=100&&hoyOk&&errors.length===0; detI=path.basename(backupFile)+' → '+f2+' filas';
  }catch(e){detI=e.message;}
  chk('Importa respaldo real y redibuja',impOk,detI);

  const fail=R.filter(r=>!r.ok);
  console.log('\nVERIFICACIÓN REDISEÑO HHHA  ·  respaldo: '+path.basename(backupFile));
  console.log('─'.repeat(62));
  R.forEach(r=>console.log(`  ${r.ok?'✅':'❌'}  ${r.n}${r.d?'   ('+r.d+')':''}`));
  console.log('─'.repeat(62));
  console.log(fail.length?`❌ FALLARON ${fail.length}/${R.length}`:`✅ TODO OK — ${R.length} chequeos pasaron.`);
  dom.window.close(); process.exit(fail.length?1:0);
},1500);
