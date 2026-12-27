// 72-hour chart: a tap keeps the line in place, the arrows move it one hour, and scrolling leaves it alone.
// Pass: prints "chartpin ok".
const assert=require('assert');
const {chromium,mockPage,APP,OUT}=require('./mocks');
(async()=>{const b=await chromium.launch();const errs=[];
 for(const mobile of [true,false]){
  const p=await mockPage(b,{mobile});p.on('pageerror',e=>errs.push(e.message));
  await p.goto(APP);await p.waitForTimeout(3500);
  const chart=p.locator('#chart');await p.evaluate(()=>document.querySelector('#chart').scrollIntoView({block:'center'}));await p.waitForTimeout(900);
  const line=()=>p.evaluate(()=>document.querySelector('#chart line[stroke="var(--ink)"]')?.getAttribute('x1')??null);
  const time=()=>p.textContent('#ctime');
  const box=await chart.boundingBox(),at=f=>[box.x+40+(box.width-84)*f,box.y+150];
  assert.equal(await time(),'Now');assert.equal(await line(),null);assert(await p.isDisabled('#cprev'));
  if(mobile)await p.touchscreen.tap(...at(.5));else{await p.mouse.move(...at(.3));assert(await line());await p.mouse.click(...at(.5))}
  const x=await line(),t=await time();assert(x&&t!=='Now');
  if(!mobile){await p.mouse.move(...at(.8));assert.equal(await line(),x);await p.mouse.move(5,5)}
  await p.evaluate(()=>scrollBy(0,250));await p.waitForTimeout(1200);
  assert.equal(await line(),x,'line stays after leaving the chart');assert.equal(await time(),t);
  await p.click('#cnext');const x2=await line();assert(+x2>+x);assert.notEqual(await time(),t);
  await p.click('#cprev');assert.equal(await line(),x);assert.equal(await time(),t);
  await p.click('#cprev');assert(+await line()<+x);
  await p.locator('#hrband').screenshot({path:OUT+(mobile?'m':'d')+'_chartpin.png'});
  await p.click('#cnow');assert.equal(await line(),null);assert.equal(await time(),'Now');
  await p.click('#cnext');assert(await line());assert.notEqual(await time(),'Now');
  for(let i=0;i<71;i++)await p.click('#cnext');assert(await p.isDisabled('#cnext'));
  if(mobile){ // real touch gestures: a vertical scroll must not move the line, a sideways drag must
   const c=await p.context().newCDPSession(p),x0=await line();
   await p.evaluate(()=>document.querySelector('#chart').scrollIntoView({block:'center'}));await p.waitForTimeout(900);
   const bb=await chart.boundingBox(),sx=bb.x+120,sy=bb.y+200;
   const swipe=async(dx,dy)=>{await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy}]});for(let i=1;i<=10;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+dx*i/10,y:sy+dy*i/10}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500)};
   const y0=await p.evaluate(()=>scrollY);await swipe(0,-120);assert.equal(await line(),x0,'scroll leaves the line');assert.notEqual(await p.evaluate(()=>scrollY),y0,'page scrolled');
   await p.evaluate(()=>document.querySelector('#chart').scrollIntoView({block:'center'}));await p.waitForTimeout(900);
   await swipe(100,0);assert.notEqual(await line(),x0,'drag moves the line');
  }
  await p.close();
 }
 assert.deepEqual(errs,[]);console.log('chartpin ok');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
