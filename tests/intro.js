// First-launch intro: shows once, then never again on the same device, however it was left. Skip and Replay intro work.
// Runs at the live address with the real storage rules, nothing sent out. Pass: "intro ok".
const fs=require('fs');
const {chromium,mockPage,APP,OUT}=require('./mocks');
const LIVE='https://tlamb93.github.io/weather/',HTML=fs.readFileSync(process.env.PAGE||new URL(APP));
(async()=>{const b=await chromium.launch(),bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
 const tap=async(p,k)=>{await p.click(`#onb [data-ob=${k}]`);await p.waitForTimeout(250)};
 const WAYS={
  'closed on the first screen':async()=>{},
  'closed on the location question':async p=>tap(p,'next'),
  'closed on units and detail':async p=>{await tap(p,'next');await tap(p,'search');await p.click('#onb [data-set="ob.mode"][data-v=full]')},
  'closed on interests':async p=>{await tap(p,'next');await tap(p,'search');await tap(p,'next')},
  'skipped':async p=>tap(p,'skip'),
  'finished':async p=>{await tap(p,'next');await tap(p,'loc');await tap(p,'next');await tap(p,'done')}};
 for(const [name,leave] of Object.entries(WAYS)){const p=await mockPage(b,{mobile:true});
  p.on('pageerror',e=>bad.push(name+': '+e.message));
  // A service worker's own requests skip the mocks and would load the published app on the next visit, so keep it out.
  await p.addInitScript(()=>{ServiceWorkerContainer.prototype.register=()=>Promise.reject(new Error('off in tests'))});
  // The mocks mark the intro as seen; start each run as a brand new visitor instead.
  await p.addInitScript(()=>{if(!sessionStorage.getItem('t')){localStorage.clear();sessionStorage.setItem('t',1)}else{const o=JSON.parse(sessionStorage.getItem('ls')||'{}');localStorage.clear();for(const k in o)localStorage.setItem(k,o[k])}
   addEventListener('pagehide',()=>sessionStorage.setItem('ls',JSON.stringify({...localStorage})))});
  await p.context().grantPermissions(['geolocation']);await p.context().setGeolocation({latitude:40.7128,longitude:-74.006});
  await p.route(LIVE+'**',r=>new URL(r.request().url()).pathname==='/weather/'?r.fulfill({body:HTML,contentType:'text/html'}):r.fulfill({status:404,body:''}));
  await p.goto(LIVE);await p.waitForTimeout(800);const VER=(HTML.toString().match(/<div class="made">.*Updated [^<]*/)||[''])[0].replace(/<[^>]*>/g,'');
  ok(await p.isVisible('#onb'),name+': not shown to a new visitor');
  if(name==='skipped')await p.screenshot({path:OUT+'intro_first.png'});
  try{await leave(p)}catch(e){bad.push(name+': '+e.message.split('\n')[0]);await p.close();continue}
  if(/skipped|finished/.test(name)){await p.waitForTimeout(2500);ok(!await p.isVisible('#onb'),name+': still open');ok(/\d+°/.test(await p.innerText('#hero')),name+': no forecast')}
  for(const visit of [2,3]){await p.reload();await p.waitForTimeout(2500);
   ok((await p.innerText('.made')).startsWith(VER),name+': visit '+visit+' loaded a different version');
   ok(!await p.isVisible('#onb'),name+': intro came back on visit '+visit);ok(!await p.isVisible('#setx'),name+': settings open on visit '+visit);
   ok(/\d+°/.test(await p.innerText('#hero')),name+': no forecast on visit '+visit)}
  if(/units/.test(name))ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('wx-prefs')||'{}').mode)==='full',name+': the choice was not kept');
  if(name==='finished'){await p.evaluate(()=>document.querySelector('#setbtn').click());await p.waitForTimeout(400);await p.click('#replay');await p.waitForTimeout(500);
   ok(await p.isVisible('#onb'),'Replay intro did not open');await tap(p,'skip').catch(e=>bad.push('Skip in replay: '+e.message.slice(0,1500)));ok(!await p.isVisible('#onb'),'Skip did not close the replay')}
  await p.close()}
 console.log(bad.length?'intro FAIL\n'+bad.join('\n'):'intro ok');await b.close();process.exit(bad.length?1:0)})();
