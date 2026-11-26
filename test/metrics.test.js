import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newDb} from 'pg-mem';
import {BookingStore,PgBookingStore} from '../src/store.js';
import {createApp} from '../server.js';
for(const [name,make] of [['memoria',()=>new BookingStore(null)],['postgres',()=>{const {Pool}=newDb().adapters.createPg();return new PgBookingStore(new Pool());}]])test(`contadores ${name}: incremento concurrente y periodo acotado`,async()=>{
 const store=make();
 await Promise.all(Array.from({length:20},()=>store.recordMetric('2026-10-26','page_view')));
 await store.recordMetric('2026-10-01','search');
 const rows=await store.listMetrics('2026-10-26','2026-10-26');
 assert.equal(rows.length,1);assert.equal(rows[0].count,20);
});
test('medición sin datos personales y estadísticas privadas para el administrador',async()=>{
 const store=new BookingStore(null);
 const accounts={enabled:true,userFromRequest:async req=>req.get('x-test-user')?{email:req.get('x-test-user')}:null};
 const server=createApp({store,osm:null,live:null,accounts}).listen(0);
 await new Promise(r=>server.once('listening',r));const base=`http://localhost:${server.address().port}`;
 const send=body=>fetch(base+'/api/metrics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 try{
  assert.equal((await send({event:'page_view'})).status,204);
  assert.equal((await send({event:'page_view',email:'private@test.com'})).status,400);
  assert.equal((await send({event:'not-allowed'})).status,400);
  assert.equal((await fetch(base+'/api/metrics',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://evil.test'},body:JSON.stringify({event:'search'})})).status,403);
  assert.equal((await fetch(base+'/api/admin/metrics')).status,401);
  assert.equal((await fetch(base+'/api/admin/metrics',{headers:{'x-test-user':'other@test.com'}})).status,403);
  const report=await fetch(base+'/api/admin/metrics',{headers:{'x-test-user':process.env.ADMIN_EMAIL||'contact@gusansoft.com'}}).then(r=>r.json());
  assert.equal(report.rows.length,1);assert.equal(report.rows[0].count,1);
  assert.equal(JSON.stringify(report).includes('private@test.com'),false);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
import {countsAsPerson,parseExcludedIps} from '../src/metrics.js';
test('métricas: solo cuentan personas (robots, PageSpeed, Chrome falso antiguo e IP excluidas fuera)',async()=>{
 const chrome='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';
 const excluded=parseExcludedIps('79.116.130.55, 116.179.33.*');
 assert.equal(countsAsPerson({ip:'1.2.3.4',userAgent:chrome,excluded}),true);
 assert.equal(countsAsPerson({ip:'::ffff:79.116.130.55',userAgent:chrome,excluded}),false);
 assert.equal(countsAsPerson({ip:'116.179.33.20',userAgent:chrome,excluded}),false);
 for(const ua of ['','Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse','AdsBot-Google (+http://www.google.com/adsbot.html)','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/99.0.4844.51 Safari/537.36','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/142.0.0.0 Safari/537.36','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Claude/1.2 Chrome/142.0.0.0 Electron/38 Safari/537.36','curl/8.7.1','Mozilla/5.0 (compatible; YandexRenderResourcesBot/1.0; +http://yandex.com/bots) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0'])
  assert.equal(countsAsPerson({ip:'1.2.3.4',userAgent:ua,excluded}),false,ua);
 assert.equal(countsAsPerson({ip:'1.2.3.4',userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1',excluded}),true);
 // En el servidor: la IP excluida y el robot reciben 204 pero no suman; búsquedas automáticas y de la persona aparte.
 const store=new BookingStore(null);
 const old=process.env.METRICS_EXCLUDE_IPS;process.env.METRICS_EXCLUDE_IPS='9.9.9.9';
 const server=createApp({store,osm:null,live:null,accounts:{enabled:false}}).listen(0);
 await new Promise(r=>server.once('listening',r));const base=`http://localhost:${server.address().port}`;
 const send=(event,ua=chrome,ip)=>fetch(base+'/api/metrics',{method:'POST',headers:{'Content-Type':'application/json','User-Agent':ua,...(ip?{'X-Forwarded-For':ip}:{})},body:JSON.stringify({event})});
 try{
  for(const [e,ua,ip] of [['page_view'],['auto_search'],['user_search'],['user_search'],['page_view',chrome,'9.9.9.9'],['page_view','AdsBot-Google (+http://www.google.com/adsbot.html)']]) assert.equal((await send(e,ua,ip)).status,204);
  const rows=await store.listMetrics('2000-01-01','2100-01-01');
  const n=e=>rows.find(r=>r.event===e)?.count||0;
  assert.equal(n('page_view'),1);assert.equal(n('auto_search'),1);assert.equal(n('user_search'),2);
 }finally{if(old===undefined)delete process.env.METRICS_EXCLUDE_IPS;else process.env.METRICS_EXCLUDE_IPS=old;server.closeAllConnections();await new Promise(r=>server.close(r));}
});
test('Cloudflare Web Analytics solo con CF_BEACON_TOKEN',async()=>{
 const old=process.env.CF_BEACON_TOKEN;
 const page=async()=>{const server=createApp({store:new BookingStore(null),osm:null,live:null,accounts:{enabled:false}}).listen(0);await new Promise(r=>server.once('listening',r));try{return await fetch(`http://localhost:${server.address().port}/`).then(r=>r.text());}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}};
 try{
  delete process.env.CF_BEACON_TOKEN;assert.equal((await page()).includes('cloudflareinsights'),false);
  process.env.CF_BEACON_TOKEN='0123456789abcdef0123456789abcdef';assert.match(await page(),/beacon\.min\.js" data-cf-beacon='\{"token":"0123456789abcdef0123456789abcdef"\}'/);
  process.env.CF_BEACON_TOKEN='"><script>';assert.equal((await page()).includes('cloudflareinsights'),false);
 }finally{if(old===undefined)delete process.env.CF_BEACON_TOKEN;else process.env.CF_BEACON_TOKEN=old;}
});
