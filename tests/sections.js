// The sections Tony removed stay gone, Behind the forecast is the last thing on the Now tab, and old saved settings still load. Pass: "sections ok".
const {chromium,mockPage,APP,OUT}=require('./mocks');
const GONE=['shouldband','actband','planband','cmband','cmpband'];
(async()=>{const b=await chromium.launch(),bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
 for(const mode of ['simple','full'])for(const old of [false,true]){const w=`${mode}${old?', old custom order':''}: `,p=await mockPage(b,{mobile:true});p.on('pageerror',e=>bad.push(w+e.message));
  await p.addInitScript(([mode,old,gone])=>{localStorage.setItem('wx-commute','{}');localStorage.setItem('wx-plan','{}');
   localStorage.setItem('wx-prefs',JSON.stringify({mode,ints:['run','dog','commute','stars'],open:old?['hourband',...gone]:['hourband'],hide:old?['cmband']:[],order:old?['behindband','shouldband','tileband','cmpband','hourband','radarband']:null,hrv:1,rwip:1,rnow:1,tab:'now'}))},[mode,old,GONE]);
  await p.goto(APP);await p.waitForTimeout(3000);
  const r=await p.evaluate(gone=>{const vis=[...document.querySelectorAll('section.band')].filter(e=>!e.hidden&&!e.classList.contains('offtab')&&!e.classList.contains('uhide'));
   return {last:vis.at(-1).id,left:gone.filter(id=>document.getElementById(id)),chips:[...document.querySelectorAll('#jumpin [data-jump]')].map(x=>x.dataset.jump),saved:[...document.querySelectorAll('#chips .chip b')].length,keys:Object.keys(localStorage).filter(k=>/commute|plan/.test(k)),wide:document.documentElement.scrollWidth,text:document.body.innerText}},GONE);
  ok(r.last==='behindband',w+'last is '+r.last);ok(r.chips.at(-1)==='behindband',w+'last chip '+r.chips.at(-1));ok(!r.left.length,w+'still there: '+r.left);
  ok(r.saved>=3,w+'saved places lost their temperatures');ok(!r.keys.length,w+'old data kept');ok(r.wide<=390,w+'too wide');
  ok(!/Should I|Best times|Plan an outing|Commute|side by side/i.test(r.text),w+'text still names a removed section');
  await p.click('#behind summary');ok(await p.isVisible('#how'),w+'Behind the forecast does not open');
  await p.evaluate(()=>document.querySelector('#setbtn').click());await p.waitForTimeout(400);ok(!/Should I|Best times|Plan an outing|Commut|side by side/i.test(await p.innerText('#setx')),w+'Settings still names a removed section');
  await p.close()}
 console.log(bad.length?'sections FAIL\n'+bad.join('\n'):'sections ok');await b.close();process.exit(bad.length?1:0)})();
