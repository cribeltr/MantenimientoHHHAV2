#!/usr/bin/env node
/* Captura pantallas reales del rediseño con Chromium headless. */
const fs=require('fs'),path=require('path');
const puppeteer=require('/tmp/node_modules/puppeteer');
const ROOT=path.join(__dirname,'..');
const APP='file://'+path.join(__dirname,'HHHA.html');
const OUT=path.join(__dirname,'capturas'); fs.mkdirSync(OUT,{recursive:true});
const backup=JSON.parse(fs.readFileSync(path.join(ROOT,'data','12_hhhadata20260529_2.json'),'utf8'));
const datos={equipos:backup.equipos||[],eventos:backup.eventos||[],pendientes:backup.pendientes||[],tareas:[]};

(async()=>{
  const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox']});
  const page=await browser.newPage();
  await page.setViewport({width:1440,height:900,deviceScaleFactor:1.5});
  await page.goto(APP,{waitUntil:'networkidle0'});
  // primera apertura (datos de ejemplo + aviso para importar)
  await page.evaluate(()=>window.navigate('hoy'));
  await new Promise(r=>setTimeout(r,400));
  await page.screenshot({path:path.join(OUT,'00_primera_vez.png')}); console.log('  ✓ 00_primera_vez.png');
  // cargar datos reales del usuario
  await page.evaluate(d=>{ localStorage.setItem('hhha_v2_data',JSON.stringify(d)); },datos);
  await page.reload({waitUntil:'networkidle0'});
  const snap=async(name,fn)=>{ if(fn)await page.evaluate(fn); await new Promise(r=>setTimeout(r,500)); await page.screenshot({path:path.join(OUT,name)}); console.log('  ✓',name); };

  await snap('01_hoy.png',()=>window.navigate('hoy'));
  await snap('02_equipos.png',()=>window.navigate('equipos'));
  // ficha de un equipo con actividad (calculado desde el respaldo)
  const invSet=new Set(datos.equipos.map(e=>String(e.inv)));
  const evSol=datos.eventos.find(x=>x.tipo==='Solicitud de trabajo'&&x.folio&&invSet.has(String(x.inv)))
    ||datos.eventos.find(x=>invSet.has(String(x.inv)))||datos.equipos[0];
  const inv=evSol.inv;
  console.log('  · ficha de',inv);
  await page.evaluate(i=>window.navigate('equipo',{inv:i}),inv);
  await new Promise(r=>setTimeout(r,500));
  await page.screenshot({path:path.join(OUT,'03_ficha.png')}); console.log('  ✓ 03_ficha.png');
  await snap('04_mp_del_mes.png',()=>window.navigate('mp'));
  await snap('05_resumen.png',()=>window.navigate('resumen'));
  await snap('06_pendientes.png',()=>window.navigate('pendientes'));
  // modal registrar evento (MP)
  await page.evaluate(i=>{window.navigate('equipos');window.modalEvento(i);window.evSetTipo('Mantención preventiva');},inv);
  await new Promise(r=>setTimeout(r,400)); await page.screenshot({path:path.join(OUT,'07_modal_evento.png')}); console.log('  ✓ 07_modal_evento.png');
  await page.evaluate(()=>window.closeModal());
  // tema oscuro
  await snap('08_hoy_oscuro.png',()=>{window.toggleTheme();window.navigate('hoy');});
  await snap('09_equipos_oscuro.png',()=>window.navigate('equipos'));

  await browser.close();
  console.log('Listo →',OUT);
})().catch(e=>{console.error('ERROR captura:',e.message);process.exit(1)});
