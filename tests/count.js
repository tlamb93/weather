// Visitor count: runs the real GoatCounter script (tests/assets/count.v5.js) on a copy of the live address, with nothing sent out.
// Checks that one visit is counted, that no place is ever in it, and that the app works when the counter is blocked or never answers.
// Pass: "count ok".
const fs=require('fs'),path=require('path');
const {chromium,mockPage,APP,OUT}=require('./mocks');
const LIVE='https://tlamb93.github.io/weather/',HTML=fs.readFileSync(new URL(APP)),JS=fs.readFileSync(path.join(__dirname,'assets','count.v5.js'));
const PLACE={name:'Zanzibar City',sub:'Tanzania',lat:-6.1659,lon:39.2026};
(async()=>{const b=await chromium.launch(),bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
 for(const mode of ['works','blocked','hangs']){const p=await mockPage(b,{mobile:true}),hits=[];let asked=0;
  p.on('pageerror',e=>bad.push(mode+' '+e.message));
  await p.route(LIVE+'**',r=>new URL(r.request().url()).pathname==='/weather/'?r.fulfill({body:HTML,contentType:'text/html'}):r.fulfill({status:404,body:''}));
  await p.route(/gc\.zgo\.at/,r=>{asked++;if(mode==='works')return r.fulfill({body:JS,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});if(mode==='blocked')return r.abort()});
  await p.route(/goatcounter\.com/,r=>{hits.push({url:r.request().url(),ref:r.request().headers().referer||'',body:r.request().postData()||''});return r.fulfill({status:200,body:''})});
  await p.addInitScript(pl=>localStorage.setItem('wx-place',JSON.stringify(pl)),PLACE);
  p.on('dialog',d=>d.dismiss());
  // Arrive from another site on a setup link, whose # part holds saved places.
  await p.goto(LIVE+'#setup='+Buffer.from(JSON.stringify({saved:[PLACE]})).toString('base64url'),{referer:'https://www.reddit.com/',waitUntil:'commit'});
  await p.waitForTimeout(4000);
  ok(asked===1,mode+' script requested '+asked+' times');
  ok(await p.evaluate(()=>/\d+°/.test(document.querySelector('#hero').innerText)&&/Zanzibar/.test(document.querySelector('#hero').innerText)),mode+' forecast not showing');
  await p.click('[data-tab=week]');await p.waitForTimeout(400);
  if(mode==='works'){ok(hits.length===1,'counted '+hits.length+' times');
   for(const h of hits){const q=new URL(h.url).searchParams;console.log([...q].map(x=>x.join('=')).join(' '),'| referer',h.ref);
    ok(q.get('p')==='/weather/'&&q.get('t')==='Truecast','path or title: '+h.url);ok(q.get('r')==='https://www.reddit.com/','referrer: '+q.get('r'));
    ok([...q.keys()].every(k=>['p','t','r','s','b','rnd','e','q'].includes(k)),'unexpected field: '+h.url);
    ok(!/zanzibar|tanzania|6\.16|39\.2|setup/i.test(decodeURIComponent(h.url)+h.ref+h.body),'place sent: '+h.url+' '+h.ref)}}
  else ok(!hits.length,mode+' still counted');
  await p.close()}
 // The intro and Settings say what is counted.
 const p=await mockPage(b,{mobile:true});await p.goto(APP);await p.waitForTimeout(2500);
 await p.evaluate(()=>document.querySelector('#setbtn').click());await p.waitForTimeout(500);
 ok(/GoatCounter/.test(await p.innerText('#setx')),'Settings wording');await p.locator('#shbtn').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'count_settings.png'});
 await p.click('#replay');await p.waitForTimeout(600);await p.click('[data-ob=next]');await p.waitForTimeout(600);
 const t=await p.innerText('#onb');ok(/GoatCounter/.test(t)&&!/nothing is stored/.test(t),'intro wording');await p.screenshot({path:OUT+'count_intro.png'});
 console.log(bad.length?'count FAIL\n'+bad.join('\n'):'count ok');await b.close();process.exit(bad.length?1:0)})();
