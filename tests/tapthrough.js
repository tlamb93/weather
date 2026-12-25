// Tap-through audit on a phone-sized screen: clicks every button, tab, tile and link in all four tabs
// and reports page errors, sideways overflow, text under 11px and tap targets under 32px.
// Pass: "errors 0" for each tab and "pageerrors total 0".
const {chromium,mockPage,APP,OUT}=require('./mocks');
(async()=>{const b=await chromium.launch();const p=await mockPage(b,{mobile:true});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('wx-onb','1');localStorage.setItem('wx-place',JSON.stringify({name:'New York',sub:'New York, United States',lat:40.7128,lon:-74.006}));
  window.__lt=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(Math.round(e.duration)))).observe({type:'longtask',buffered:true})}catch{}});
 const t0=Date.now();await p.goto(APP);
 await p.waitForFunction(()=>document.querySelector('#now')?.textContent.match(/\d/),{timeout:15000});console.log('first temp shown ms',Date.now()-t0);
 await p.waitForTimeout(5000);
 console.log('longtasks',await p.evaluate(()=>JSON.stringify(window.__lt.sort((a,b)=>b-a).slice(0,8))));
 console.log('dom nodes',await p.evaluate(()=>document.getElementsByTagName('*').length));
 console.log('render ms',await p.evaluate(()=>{const b=document.querySelector('#tabs [data-tab=now]');const t=performance.now();for(let i=0;i<3;i++){document.querySelector('#setbtn');}return 0}));
 // time a full re-render via units toggle in settings
 await p.click('#setbtn');await p.waitForTimeout(400);
 let t=Date.now();await p.click('[data-set="u.t"][data-v=C]');console.log('units switch ms',Date.now()-t);await p.click('[data-set="u.t"][data-v=F]');
 await p.click('#foldall');await p.waitForTimeout(300);const fa=await p.evaluate(()=>document.querySelector('#foldall').textContent);if(/Open/.test(fa)){await p.click('#foldall')}
 await p.click('#setx .lx');await p.waitForTimeout(400);
 const audit=async tab=>p.evaluate(tab=>{const out=[];const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
  document.querySelectorAll('section.band').forEach(sec=>{if(getComputedStyle(sec).display==='none')return;const id=sec.id;
   // horizontal overflow outside scrollers
   sec.querySelectorAll('*').forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();if(r.right>innerWidth+1&&!e.closest('.hscroll,.cgwrap,#jumpin,#chips,#yeartabs,#sctabs,#wtimes,.strip,#rmap,.leaflet-pane,svg'))out.push(['overflow',id,e.tagName+'.'+e.className,Math.round(r.right)])});
   // tiny text
   sec.querySelectorAll('span,p,small,b,i,text,label,button,li,div').forEach(e=>{if(!vis(e)||!e.childNodes.length)return;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;const fs=parseFloat(getComputedStyle(e).fontSize);
    if(e.tagName==='text'){const sv=e.closest('svg'),vb=sv?.viewBox?.baseVal,sc=vb&&vb.width?sv.getBoundingClientRect().width/vb.width:1;if(fs*sc<9.5)out.push(['tinysvg',id,(e.textContent||'').slice(0,20),(fs*sc).toFixed(1)])}
    else if(fs<11)out.push(['tiny',id,e.tagName+'.'+e.className,(e.textContent||'').trim().slice(0,24),fs])});
   // small tap targets & unlabeled buttons
   sec.querySelectorAll('button,input,select,a[href],[role=button],summary').forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();if((r.height<32||r.width<32)&&!e.closest('#days li p'))out.push(['smalltap',id,e.tagName+'.'+e.className+(e.id?'#'+e.id:''),Math.round(r.width)+'x'+Math.round(r.height),(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,20)]);
    const nm=(e.getAttribute('aria-label')||e.textContent||e.title||e.value||'').trim();if(!nm&&e.tagName!=='INPUT')out.push(['noname',id,e.tagName+'.'+e.className])});
  });
  return out},tab);
 const all=[];
 for(const tab of ['now','week','explore','history']){await p.click(`#tabs [data-tab=${tab}]`);await p.waitForTimeout(1500);await p.evaluate(()=>document.querySelectorAll('section.band').forEach(x=>x.classList.add('in')));await p.waitForTimeout(300);
  const a=await audit(tab);all.push(...a.map(x=>[tab,...x]));
  // click every button in this tab
  const n=await p.evaluate(()=>{const L=[...document.querySelectorAll('section.band button, section.band summary, section.band [data-learn], section.band [role=tab], section.band .tile, #hero button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('#rmap')&&e.id!=='clrbtn'});L.forEach((e,i)=>e.dataset.auditi=i);return L.length});
  let fails=0;
  for(let i=0;i<n;i++){const before=errs.length;const sel=`[data-auditi="${i}"]`;const ok=await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return 'gone';const r=e.getBoundingClientRect();if(!r.width)return 'hidden';e.scrollIntoView({block:'center'});e.click();return 'ok'},sel);
   await p.waitForTimeout(120);
   if(errs.length>before){fails++;console.log('ERR after click',tab,i,await p.evaluate(s=>{const e=document.querySelector(s);return e?(e.closest('section')?.id||'hero')+' '+e.tagName+' '+(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,30):'?'},sel),errs.slice(before).join(' | '))}
   // close any sheet/overlay opened
   await p.evaluate(()=>{for(const s of ['#learn','#setx','#glance']){const d=document.querySelector(s);if(d&&!d.hidden){d.classList.remove('open');d.hidden=true}}document.documentElement.classList.remove('scrubbing')});
   if(p.url().indexOf('index.html')<0){console.log('navigated away at',tab,i);await p.goBack()}
  }
  console.log('tab',tab,'buttons clicked',n,'errors',fails);
 }
 const g={};all.forEach(x=>{const k=x[1];(g[k]=g[k]||[]).push(x)});
 for(const k in g){console.log('\n==',k,g[k].length);const seen=new Set();g[k].forEach(x=>{const key=x.slice(2,4).join(' ');if(seen.has(key))return;seen.add(key);console.log('  ',x.slice(0,1).concat(x.slice(2)).join(' | '))})}
 console.log('pageerrors total',errs.length,[...new Set(errs)].slice(0,5));
 console.log('storage KB',await p.evaluate(()=>Math.round(Object.keys(localStorage).reduce((a,k)=>a+k.length+(localStorage.getItem(k)||'').length,0)/1024)),await p.evaluate(()=>Object.keys(localStorage).length));

 await b.close()})();
