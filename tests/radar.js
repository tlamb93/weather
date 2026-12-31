// Radar: last in Now, folded, in both views; the base map sends its key; each failure shows a message and Try again recovers.
// Tiles are mocked, so this can't show that the real key or the real radar works. Pass: "radar ok".
const {chromium,mockPage,APP,OUT}=require('./mocks');
const FAIL={none:null,library:/leaflet\.min\.js/,rain:/mesonet\.agron\.iastate\.edu/,base:/basemaps\.cartocdn/};
(async()=>{const b=await chromium.launch(),bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
 await Promise.all(Object.entries(FAIL).map(async([name,re])=>{const p=await mockPage(b,{mobile:true});p.on('pageerror',e=>bad.push(name+' '+e.message));const maps=[];let broken=!!re;
  if(re)await p.route(re,r=>broken?r.fulfill({status:503,body:''}):r.fallback());
  p.on('request',r=>{if(/cartocdn|iastate|rainviewer|leaflet/.test(r.url()))maps.push(r.url())});
  await p.addInitScript(()=>localStorage.setItem('wx-prefs',JSON.stringify({mode:'full',ints:[],open:['radarband'],order:['radarband','behindband'],hide:[],hrv:1,rdv:1,tab:'now'})));
  await p.goto(APP);await p.waitForTimeout(3000);
  ok(maps.length===0,name+' loaded before opening');
  ok(await p.evaluate(()=>{const s=[...document.querySelectorAll('section.band:not(.offtab):not(.uhide):not([hidden])')].filter(x=>x.id!=='morebar'&&x.id!=='behindband');return s.at(-1).id==='radarband'&&s.at(-1).classList.contains('coll')}),name+' not last and folded');
  await p.click('#radarband h2');await p.waitForTimeout(4500);
  const msg=()=>p.evaluate(()=>{const m=document.querySelector('#rmsg');return m.hidden?'':m.innerText});
  const m1=await msg();ok(!!m1===!!re,name+' message: '+m1);if(re)ok(/Try again/.test(m1),name+' no retry');
  await p.locator('#radar').scrollIntoViewIfNeeded();await p.screenshot({path:`${OUT}radar_${name}.png`});
  if(re){broken=false;await p.click('#rretry');await p.waitForTimeout(3500);ok(!(await msg()),name+' did not recover: '+await msg())}
  const base=maps.filter(u=>/cartocdn/.test(u));ok(base.length&&base.every(u=>/\?key=cb1_/.test(u)),name+' base map without key');
  ok(await p.evaluate(()=>document.querySelectorAll('#rmap .leaflet-tile-loaded').length>4),name+' no tiles');
  if(name==='none'){await p.click('#jump [data-vmode=simple]');await p.waitForTimeout(300);ok(await p.evaluate(()=>!document.querySelector('#radarband').classList.contains('uhide')),'hidden in Simple')}
  await p.close()}));
 console.log(bad.length?'radar FAIL\n'+bad.join('\n'):'radar ok');await b.close();process.exit(bad.length?1:0)})();
