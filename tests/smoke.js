// Smoke test: loads every section on desktop and phone sizes, screenshots each one into tests/out/.
// Pass: prints "scrollW 390" (no sideways scrolling on a phone) and no ERR lines.
const {chromium,mockPage,APP,OUT}=require('./mocks');
(async()=>{const b=await chromium.launch();const p=await mockPage(b);
 await p.goto(APP);await p.waitForTimeout(3500);
 
 await p.evaluate(()=>document.querySelectorAll('section.band').forEach(x=>x.classList.add('in')));await p.waitForTimeout(800);await p.screenshot({path:OUT+'d_full.png',fullPage:true});await p.locator('#hero').screenshot({path:OUT+'d_hero.png'});await p.locator('#wave').screenshot({path:OUT+'d_wave.png'});for(const id of ['hourband','radarband','hazband','shouldband']){if(await p.evaluate(i=>document.getElementById(i).hidden,id)){console.log('HIDDEN',id);continue}await p.locator('#'+id).screenshot({path:OUT+'a_'+id+'.png'})}await p.click('#wave',{position:{x:500,y:120}});await p.waitForTimeout(400);await p.locator('#days').screenshot({path:OUT+'d_days.png'});await p.locator('#cmp .pc:nth-child(2)').screenshot({path:OUT+'d_pc.png'});
 await p.click('.tile[data-k=wind]');await p.waitForTimeout(300);await p.locator('#tileband').screenshot({path:OUT+'d_tiles.png'});
 await p.click('.tile[data-k=sun]');await p.waitForTimeout(300);await p.locator('#tileband').screenshot({path:OUT+'d_tiles_sun.png'});
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(500);
 await p.click('.tile[data-k=pres]');await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelectorAll('section.band').forEach(x=>x.classList.add('in')));await p.waitForTimeout(800);await p.screenshot({path:OUT+'m_full.png',fullPage:true});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);await p.screenshot({path:OUT+'m_top.png'});
 await p.evaluate(()=>scrollTo(0,1400));await p.waitForTimeout(600);await p.screenshot({path:OUT+'m_scrolled.png'});
 await p.emulateMedia({colorScheme:'dark'});await p.waitForTimeout(300);await p.screenshot({path:OUT+'m_dark.png'});
 console.log('scrollW',await p.evaluate(()=>document.documentElement.scrollWidth));
 await b.close()})();