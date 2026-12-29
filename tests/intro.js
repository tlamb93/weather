// The app always opens on the forecast: the tour (intro) and Settings never open by themselves, even in a browser that forgets everything.
// A first visit shows a small note that offers the tour. Runs at the live address with nothing sent out. Pass: "intro ok".
const fs=require('fs');
const {chromium,mockPage,APP,OUT}=require('./mocks');
const LIVE='https://tlamb93.github.io/weather/',HTML=fs.readFileSync(process.env.PAGE||new URL(APP));
const VER=(HTML.toString().match(/Version \d+\.\d+/)||['?'])[0];
(async()=>{const b=await chromium.launch(),bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
 const run=async(name,{forget=false,deny=false,mobile=true},leave)=>{const p=await mockPage(b,{mobile});
  p.on('pageerror',e=>bad.push(name+': '+e.message));
  // Start as a brand new visitor. The mocks reseed storage on every load, so keep the app's own copy across visits, or drop it to act like a private tab.
  await p.addInitScript(forget=>{const o=forget?{}:JSON.parse(sessionStorage.getItem('ls')||'{}');localStorage.clear();for(const k in o)localStorage.setItem(k,o[k]);
   addEventListener('pagehide',()=>sessionStorage.setItem('ls',JSON.stringify({...localStorage})))},forget);
  // A service worker's own requests skip the mocks and would load the published app on the next visit, so keep it out.
  await p.addInitScript(()=>{ServiceWorkerContainer.prototype.register=()=>Promise.reject(new Error('off in tests'))});
  if(!deny)await p.context().grantPermissions(['geolocation']);await p.context().setGeolocation({latitude:40.7128,longitude:-74.006});
  await p.route(LIVE+'**',r=>new URL(r.request().url()).pathname==='/weather/'?r.fulfill({body:HTML,contentType:'text/html'}):r.fulfill({status:404,body:''}));
  for(const visit of [1,2,3]){const w=name+', visit '+visit+': ';if(visit===1)await p.goto(LIVE);else await p.reload();await p.waitForTimeout(2500);
   ok((await p.innerText('.made')).includes(VER),w+'a different version loaded');
   ok(!await p.isVisible('#onb'),w+'the tour opened by itself');ok(!await p.isVisible('#setx'),w+'Settings opened by itself');
   ok(/\d+°/.test(await p.innerText('#hero')),w+'no forecast');
   ok(await p.isVisible('#hello')===(visit===1||forget),w+'note '+(visit===1||forget?'missing':'came back'));
   ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+'page is too wide');
   if(visit===1){await p.screenshot({path:OUT+'intro_'+name.replace(/\W+/g,'_')+'.png'});await p.locator('#hello').scrollIntoViewIfNeeded({timeout:2000}).catch(()=>{});
    if(leave)try{await leave(p)}catch(e){bad.push(w+e.message.split('\n')[0])}}}
  await p.close()};
 const tap=async(p,k)=>{await p.click(`#onb [data-ob=${k}]`,{timeout:4000});await p.waitForTimeout(250)};
 await Promise.all([
  run('note ignored',{}),
  run('desktop',{mobile:false}),
  run('location refused',{deny:true}),
  run('browser forgets',{forget:true}),
  run('note hidden',{},async p=>{await p.click('#hellox',{timeout:4000});ok(!await p.isVisible('#hello'),'the note did not hide')}),
  run('tour',{},async p=>{await p.click('#hellogo',{timeout:4000});ok(await p.isVisible('#onb'),'the tour did not open');
   await tap(p,'next');await tap(p,'loc');await p.click('#onb [data-set="ob.mode"][data-v=full]');await tap(p,'next');await tap(p,'done');
   ok(!await p.isVisible('#onb'),'Done did not close the tour');ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('wx-prefs')).mode)==='full','the choice was not kept');
   await p.evaluate(()=>document.querySelector('#setbtn').click());await p.waitForTimeout(400);await p.click('#replay',{timeout:4000});await p.waitForTimeout(400);
   ok(await p.isVisible('#onb'),'Settings did not open the tour');await tap(p,'skip');ok(!await p.isVisible('#onb'),'Skip did not close the tour')})]);
 console.log(bad.length?'intro FAIL\n'+bad.join('\n'):'intro ok');await b.close();process.exit(bad.length?1:0)})();
