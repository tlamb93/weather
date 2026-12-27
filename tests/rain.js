// How much rain if it rains: 8 of 20 runs are wet today with 0.1 to 0.8 in, so the chance is 40% and
// the amount is the middle of the wet runs only (0.45 in), not the average with the dry ones. Pass: "rain ok".
const {chromium,mockPage,APP,OUT}=require('./mocks');
const WET=[0,1,5,6,10,11,15,16];
(async()=>{const b=await chromium.launch();const bad=[];const ok=(c,m)=>{if(!c)bad.push(m)};
 await Promise.all([['in',true,{w:'mph',r:'in',c:12,d:'mi',t:'F'},'0.45 in'],['mm',false,{w:'kmh',r:'mm',c:24,d:'km',t:'C'},'11 mm']].map(async([name,mobile,u,want])=>{
  const p=await mockPage(b,{mobile});p.on('pageerror',e=>bad.push(name+' '+e.message));
  await p.addInitScript(u=>localStorage.setItem('wx-u',JSON.stringify(u)),u);
  await p.route(/minutely_15/,r=>r.fulfill({status:500,body:'x'}));
  await p.route(/ensemble-api/,r=>{const d=new Date(Date.now()-5*36e5);d.setUTCHours(0,0,0,0);const t0=d/1000+5*3600,time=[...Array(192)].map((_,i)=>t0+i*3600),h={time};
   for(let m=0;m<20;m++){const k=m?'_member'+String(m).padStart(2,'0'):'',w=WET.indexOf(m);h['temperature_2m'+k]=time.map(()=>5+m/10);h['precipitation'+k]=time.map((t,i)=>w>=0&&i<48?2.54*(w+1)/24:0)}
   r.fulfill({json:{hourly:h},headers:{'access-control-allow-origin':'*'}})});
  await p.goto(APP);await p.waitForFunction(()=>/40%/.test(document.querySelector('.tile[data-k=rain]')?.innerText||''),null,{timeout:15000});await p.waitForTimeout(800);
  const txt=s=>p.locator(s).first().innerText(),has=(s,t,w)=>ok(t.includes(w),`${name} ${s}: ${t.replace(/\n/g,' ')}`);
  has('tile',await txt('.tile[data-k=rain]'),`If it rains, about ${want}`);
  await p.click('.tile[data-k=rain]');await p.waitForTimeout(300);
  const o=await txt('#tdx .ocx');for(const w of ['60%','15%','25%',`about ${want}`,'24 of 60 forecast runs'])has('outcomes',o,w);
  await p.locator('#tiledet').screenshot({path:`${OUT}rain_${name}_tile.png`});
  await p.click('#tdlearn');await p.waitForTimeout(400);has('sheet',await txt('#lbody'),'What today could bring');
  ok(await p.evaluate(()=>{const l=document.querySelector('#learn .lsheet');return l.scrollWidth<=l.clientWidth}),name+' sheet too wide');
  await p.screenshot({path:`${OUT}rain_${name}_sheet.png`});await p.click('#lclose');await p.waitForTimeout(300);
  has('hour',await txt('#hdet'),'If it rains, about');
  await p.locator('#hourband').screenshot({path:`${OUT}rain_${name}_hour.png`});
  if(await p.getAttribute('#listtog','aria-expanded')!=='true')await p.click('#listtog');
  has('day row',await txt('#days li:nth-child(1) .p'),want);await p.locator('#days button').first().click();
  has('day detail',await txt('#days .more'),`If it rains, about ${want}`);await p.locator('#days').screenshot({path:`${OUT}rain_${name}_days.png`});
  has('72 hours',await txt('#readout'),'that hour if it falls');
  await p.close()}));
 console.log(bad.length?'rain FAIL\n'+bad.join('\n'):'rain ok');await b.close();process.exit(bad.length?1:0)})();
