// Explainers: they open from the top of the page, the folded Conditions card and every tile,
// and the full scale opens inside the sheet in both views. Pass: "learn ok".
const {chromium,mockPage,APP,OUT}=require('./mocks');
(async()=>{const b=await chromium.launch();const bad=[];const ok=(c,m)=>{if(!c)bad.push(m)};
 await Promise.all(['simple','full'].map(async mode=>{const p=await mockPage(b,{mobile:true});p.on('pageerror',e=>bad.push(e.message));
  await p.addInitScript(m=>{if(sessionStorage.t)return;sessionStorage.t=1;localStorage.setItem('wx-prefs',JSON.stringify({mode:m,ints:[],open:[],order:null,hide:[],hrv:1,rdv:1,tab:'now'}))},mode);
  await p.goto(APP);await p.waitForSelector('#hilo [data-learn]');await p.waitForTimeout(3000);
  const sheet=async(name,sel)=>{await p.locator(sel).click();await p.waitForTimeout(350);
   const r=await p.evaluate(()=>({open:!document.querySelector('#learn').hidden,t:document.querySelector('#lbody h3')?.textContent,bad:/undefined|NaN|null/.test(document.querySelector('#lbody').innerText),sc:!!document.querySelector('#lbody [data-scale]')}));
   ok(r.open&&r.t&&!r.bad,`${mode} ${name}: ${JSON.stringify(r)}`);
   if(r.sc){const y=await p.evaluate(()=>scrollY);await p.locator('#lbody [data-scale]').click();await p.waitForTimeout(300);
    const q=await p.evaluate(()=>({rows:document.querySelectorAll('#lbody .sctab>div').length,vis:document.querySelector('#lbody .sctab')?.offsetHeight>0,y:scrollY,tab:document.documentElement.dataset.tab,over:document.querySelector('.lsheet').scrollWidth>document.querySelector('.lsheet').clientWidth}));
    ok(q.rows>2&&q.vis&&q.y===y&&q.tab==='now'&&!q.over,`${mode} ${name} scale: ${JSON.stringify(q)}`)}
   if(name==='hero feel'||name==='tile sun'||name==='tile vis')await p.screenshot({path:`${OUT}learn_${mode}_${name.replace(' ','_')}.png`});
   await p.click('#lclose');await p.waitForTimeout(300)};
  ok(await p.isVisible('#lhint'),mode+' hint missing');await p.screenshot({path:`${OUT}learn_${mode}_top.png`});
  await sheet('hero feel','#hilo [data-learn=feel]');ok(!(await p.isVisible('#lhint')),mode+' hint still there');await sheet('hero agree','#agree [data-learn=conf]');
  await p.click('#agree [data-learn=conf]');await p.waitForTimeout(350);const m=await p.evaluate(()=>({q:document.querySelectorAll('#lbody .mqa details').length,open:document.querySelectorAll('#lbody .mqa details[open]').length,rows:document.querySelectorAll('#lbody .mnow>div').length}));
  ok(m.q===4&&m.open===1&&m.rows===7,`${mode} models sheet: ${JSON.stringify(m)}`);await p.screenshot({path:`${OUT}learn_${mode}_models.png`});await p.click('#lclose');await p.waitForTimeout(300);
  for(const k of ['feel','wind','pres','rh','uv','aqi'])await sheet('preview '+k,`#tileband .csum [data-learn=${k}]`);
  ok(await p.evaluate(()=>document.querySelector('#tileband').classList.contains('coll')),mode+' preview tap unfolded the card');
  await p.locator('#tileband').screenshot({path:`${OUT}learn_${mode}_preview.png`});
  await p.click('#tileband h2');await p.waitForTimeout(500);
  const ks=await p.$$eval('#tiles .tile',e=>e.map(x=>x.dataset.k));ok(ks.length===10,'tiles '+ks.length);
  for(const k of ks){await p.locator(`.tile[data-k=${k}]`).click();await p.waitForTimeout(200);const w=await p.locator('#tdwhat').innerText();ok(w.length>20,`${mode} ${k} no meaning`);
   if(k==='vis')await p.locator('#tiledet').screenshot({path:`${OUT}learn_${mode}_visdet.png`});await sheet('tile '+k,'#tdlearn')}
  await p.close()}));
 console.log(bad.length?'learn FAIL\n'+bad.join('\n'):'learn ok');await b.close();process.exit(bad.length?1:0)})();
