// Weather effects: run with rain, frost or heat (node fx.js rain). Pass: prints "ok anim fx-<name>".
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const APP='file://'+path.resolve(__dirname,'..','index.html');
const OUT=path.join(__dirname,'out')+path.sep;fs.mkdirSync(OUT,{recursive:true});
const A=f=>path.join(__dirname,'assets',f);

const MODELS=['ecmwf_ifs025','ukmo_seamless','icon_seamless','meteofrance_seamless','gfs_seamless','gem_seamless','jma_seamless'];
function om(){const off=-18000,time=[],hourly={};const start=new Date();start.setUTCHours(5,0,0,0);
 for(let i=0;i<192;i++){const d=new Date(start.getTime()+i*36e5+off*1000);time.push(d.toISOString().slice(0,16))}
 hourly.time=time;
 MODELS.forEach((m,k)=>{const b=(k-3)*0.6;
  hourly['temperature_2m_'+m]=time.map((t,i)=>(m==='jma_seamless'&&i>120)?null:+(4+6*Math.sin((i%24-9)/24*2*Math.PI)+b+i*0.02).toFixed(1));
  hourly['apparent_temperature_'+m]=hourly['temperature_2m_'+m].map(v=>v==null?null:v-3);
  hourly['precipitation_'+m]=time.map((t,i)=>(i>30&&i<40&&k<5)||(i>100&&i<110&&k%2)?0.8:0);
  hourly['weather_code_'+m]=time.map((t,i)=>(i>30&&i<40&&k<5)?63:(i%24>12?3:2));
  hourly['cloud_cover_'+m]=time.map((t,i)=>40+(i%30));
  hourly['wind_speed_10m_'+m]=time.map(()=>14+k);hourly['wind_gusts_10m_'+m]=time.map(()=>30);hourly['relative_humidity_2m_'+m]=time.map((t,i)=>60+25*Math.sin(i/7));hourly['cloud_cover_low_'+m]=time.map((t,i)=>Math.max(0,Math.round(60*Math.sin(i/4))));hourly['cloud_cover_mid_'+m]=time.map(()=>10);hourly['cloud_cover_high_'+m]=time.map((t,i)=>i%10*8);hourly['dew_point_2m_'+m]=time.map((t,i)=>-2+3*Math.sin(i/9)+k*.3);});
 return {utc_offset_seconds:off,hourly};}
function bm(){const days=[],sr=[],ss=[],uv=[];const d0=new Date(Date.now()-5*36e5);for(let i=0;i<8;i++){const d=new Date(d0.getTime()+i*864e5).toISOString().slice(0,10);days.push(d);sr.push(d+'T07:12');ss.push(d+'T16:31');uv.push(2.1)}
 const ht=[],hd=[],hs=[];const s0=new Date(Date.now()-5*36e5);s0.setUTCHours(0,0,0,0);for(let i=0;i<192;i++){ht.push(new Date(s0.getTime()+i*36e5).toISOString().slice(0,16));hd.push((200+i*2.5)%360);hs.push(18)}
 return {hourly:{time:ht,wind_direction_10m:hd,wind_speed_10m:hs,snowfall:ht.map((t,i)=>i>=27&&i<34?0.8:0),snow_depth:ht.map(()=>0.04)},current:{is_day:1,wind_direction_10m:290,pressure_msl:1018,visibility:24000,dew_point_2m:-1},daily:{time:days,sunrise:sr,sunset:ss,uv_index_max:uv}}}
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900},locale:'en-US'});
 p.on('pageerror',e=>console.log('ERR',e.message));
 await p.route(/api\.open-meteo\.com.*models=/,r=>r.fulfill({json:om(),headers:{'access-control-allow-origin':'*'}}));
 await p.route(/api\.open-meteo\.com\/v1\/forecast\?(?!.*models=)/,r=>r.fulfill({json:bm(),headers:{'access-control-allow-origin':'*'}}));
 await p.route(/latitude=[^&]*,/,r=>{const t0=Math.floor(Date.now()/36e5)*3600-24*3600,arr=[];
  for(let k=0;k<49;k++){const x=(k%7-3)*300,y=(Math.floor(k/7)-3)*300,time=[],pm=[];
   for(let h=0;h<96;h++){const dt=h-24,lx=-500+dt*40,ly=400,hx=600,hy=-500;time.push(t0+h*3600);
    pm.push(+(1013-18*Math.exp(-((x-lx)**2+(y-ly)**2)/(2*500**2))+15*Math.exp(-((x-hx)**2+(y-hy)**2)/(2*700**2))).toFixed(1))}
   const ws=[],wd=[];for(let h=0;h<96;h++){const lx=-500+(h-24)*40,ly=400,dx=x-lx,dy=y-ly,ang=Math.atan2(dy,dx);const tx=-Math.sin(ang),ty=Math.cos(ang);const u=tx*25+10,v=ty*25;ws.push(+Math.hypot(u,v).toFixed(1));wd.push(+((Math.atan2(-u,-v)*180/Math.PI+360)%360).toFixed(0))}
   arr.push({hourly:{time,pressure_msl:pm,wind_speed_10m:ws,wind_direction_10m:wd}})}
  r.fulfill({json:arr,headers:{'access-control-allow-origin':'*'}})});
 await p.route(/ensemble-api/,r=>{const t0=Math.floor(Date.now()/36e5)*3600-12*3600,time=[],h={};for(let i=0;i<200;i++)time.push(t0+i*3600);h.time=time;
  for(let m=0;m<20;m++){const k=m?'_member'+String(m).padStart(2,'0'):'';const b=(m-10)*0.25;
   h['temperature_2m'+k]=time.map((t,i)=>+(4+6*Math.sin(((new Date(t*1000).getUTCHours()-5+24)%24-9)/24*2*Math.PI)+b*(1+i/80)).toFixed(1));
   h['precipitation'+k]=time.map((t,i)=>(i>40&&i<52&&m%3)?0.6:0)}
  r.fulfill({json:{hourly:h},headers:{'access-control-allow-origin':'*'}})});
 await p.route(/archive-api.*daily=/,r=>{const u=new URL(r.request().url()),a=Date.parse(u.searchParams.get('start_date')),y=new Date(a).getUTCFullYear(),time=[],mx=[],mn=[];for(let i=0;i<37;i++){time.push(new Date(a+i*864e5).toISOString().slice(0,10));mx.push(+(5+(y%7)-3+Math.sin(i)*2+(y===1984?14:0)).toFixed(1));mn.push(+(-2-(y%5)+(y===1961?-14:0)).toFixed(1))}
  r.fulfill({json:{daily:{time,temperature_2m_max:mx,temperature_2m_min:mn}},headers:{'access-control-allow-origin':'*'}})});
 await p.route(/cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation&forecast_days=3/,r=>{const t0=Math.floor(Date.now()/36e5)*3600-6*3600,time=[];for(let i=0;i<80;i++)time.push(t0+i*3600);
  const arr=[...Array(7)].map((_,k)=>({hourly:{time,cloud_cover_low:time.map(()=>k===0?5:(k<4?10:70)),cloud_cover_mid:time.map(()=>k===0?35:20),cloud_cover_high:time.map(()=>k===0?40:30),precipitation:time.map(()=>0)}}));
  r.fulfill({json:arr,headers:{'access-control-allow-origin':'*'}})});
 await p.route(/archive-api.*hourly=/,r=>{const t0=Math.floor(Date.now()/864e5)*86400-33*86400,time=[],T=[],P=[];for(let i=0;i<32*24;i++){time.push(t0+i*3600);T.push(+(3+6*Math.sin(i/24*2*Math.PI)).toFixed(1));P.push(i%72<5?0.5:0)}
  r.fulfill({json:{hourly:{time,temperature_2m:T,precipitation:P}},headers:{'access-control-allow-origin':'*'}})});
 await p.route(/previous-runs-api/,r=>{const u=r.request().url(),mid=u.match(/models=([a-z0-9_]+)/)[1],h={};
  if(u.includes('past_days')){const t0=Math.floor(Date.now()/864e5)*86400-33*86400,time=[];for(let i=0;i<34*24;i++)time.push(t0+i*3600);h.time=time;
   const MS=['ecmwf_ifs025','ukmo_seamless','icon_seamless','meteofrance_seamless','gfs_seamless','gem_seamless','jma_seamless'],k=MS.indexOf(mid),err=[0.6,1.6,0.9,1.2,1.4,2.2,2.8][k];
   h['temperature_2m_previous_day1']=time.map((t,i)=>+(3+6*Math.sin(i/24*2*Math.PI)+err*Math.sin(i*1.7)+err*0.4).toFixed(1));
   h['precipitation_previous_day1']=time.map((t,i)=>i%72<(k<3?5:2)?0.5:0);}
  else{const t0=Math.floor(Date.now()/864e5)*86400-5*3600,time=[];for(let i=0;i<7*24;i++)time.push(t0+i*3600);h.time=time;
   for(let n=0;n<=7;n++){const sfx=n?'_previous_day'+n:'';h['temperature_2m'+sfx]=time.map((t,i)=>i/24+1<n?+(4+6*Math.sin((i%24-9)/24*2*Math.PI)-n*0.8).toFixed(1):(n&&i/24+1>=n?null:+(4+6*Math.sin((i%24-9)/24*2*Math.PI)).toFixed(1)));
    h['precipitation'+sfx]=time.map((t,i)=>i>30&&i<40?0.3+n*0.05:0)}
   for(let n=1;n<=7;n++){const sfx='_previous_day'+n;h['temperature_2m'+sfx]=time.map((t,i)=>Math.floor(i/24)+1>=n?+(4+6*Math.sin((i%24-9)/24*2*Math.PI)-n*0.8).toFixed(1):null)}}
  r.fulfill({json:{hourly:h},headers:{'access-control-allow-origin':'*'}})});
 await p.route(/minutely_15/,r=>{const t0=Math.floor(Date.now()/9e5)*900-900,time=[],pp=[],sn=[];for(let i=0;i<14;i++){time.push(t0+i*900);pp.push(i>=3&&i<8?[0.2,0.6,1.1,0.7,0.2][i-3]:0);sn.push(0)}
  r.fulfill({json:{minutely_15:{time,precipitation:pp,snowfall:sn}},headers:{'access-control-allow-origin':'*'}})});
 await p.route(/air-quality/,r=>r.fulfill({json:{current:{us_aqi:38}},headers:{'access-control-allow-origin':'*'}}));
 await p.route(/weather\.gov/,r=>r.fulfill({status:404,body:'x'}));
 await p.route(/weather\.gov\/alerts/,r=>r.fulfill({json:{features:[{properties:{event:'Winter Weather Advisory',severity:'Moderate',headline:'Winter Weather Advisory issued December 16 until December 17 at 10 AM EST',description:'* WHAT...Mixed precipitation. Total snow accumulations of up to one inch and ice accumulations of a light glaze.\n\n* WHERE...New York City.',instruction:'Slow down and use caution while traveling.'}}]},headers:{'access-control-allow-origin':'*'}}));
 await p.route(/fonts\./,r=>r.abort());
 await p.route(/leaflet\.min\.js/,r=>r.fulfill({path:require.resolve('leaflet/dist/leaflet.js'),contentType:'application/javascript'}));
 await p.route(/leaflet\.min\.css/,r=>r.fulfill({path:require.resolve('leaflet/dist/leaflet.css'),contentType:'text/css'}));
 await p.route(/basemaps\.cartocdn/,r=>r.fulfill({path:A('base.png'),contentType:'image/png'}));
 await p.route(/tilecache\.rainviewer/,r=>r.fulfill({path:A('rad.png'),contentType:'image/png'}));
 await p.route(/mesonet\.agron\.iastate\.edu/,r=>r.fulfill({path:A('rad.png'),contentType:'image/png'}));
 await p.route(/api\.rainviewer\.com/,r=>{const n=Math.floor(Date.now()/6e5)*600;r.fulfill({json:{host:'https://tilecache.rainviewer.com',radar:{past:[...Array(13)].map((_,i)=>({time:n-(12-i)*600,path:'/v2/radar/'+(n-(12-i)*600)})),nowcast:[]}},headers:{'access-control-allow-origin':'*'}})});
 await p.addInitScript(()=>{try{const t=Date.now()-5*36e5,base=new Date(Date.now()-5*36e5);const days=[];for(let i=0;i<7;i++){const d=new Date(Date.now()+i*864e5-5*36e5);days.push({dk:d.toISOString().slice(0,10),hi:12-i*.3,lo:-3,pop:i==1?20:60})}localStorage.setItem('wx-snap-40.71,-74.01',JSON.stringify({at:t-3*36e5,v:days}))}catch(e){}});
 await p.route(/current=temperature_2m,weather_code,is_day/,r=>{const u=new URL(r.request().url()),n=u.searchParams.get('latitude').split(',').length,d0=new Date(Date.now()-5*36e5);
  const mk=k=>({current:{temperature_2m:[2,18,-6,27][k%4],weather_code:[2,0,73,61][k%4],is_day:1},daily:{time:[...Array(7)].map((_,i)=>new Date(d0.getTime()+i*864e5).toISOString().slice(0,10)),weather_code:[...Array(7)].map((_,i)=>[2,0,73,61,95,3][(i+k)%6]),temperature_2m_max:[...Array(7)].map((_,i)=>[8,21,-2,29][k%4]+i%3),temperature_2m_min:[...Array(7)].map((_,i)=>[0,12,-10,22][k%4]-i%2),precipitation_probability_max:[...Array(7)].map((_,i)=>(i*17+k*23)%100),precipitation_sum:[...Array(7)].map(()=>0)}});
  r.fulfill({json:n>1?[...Array(n)].map((_,k)=>mk(k)):mk(0),headers:{'access-control-allow-origin':'*'}})});
 await p.route(/hourly=temperature_2m,apparent_temperature,precipitation_probability/,r=>{const t0=Math.floor(Date.now()/36e5)*3600-3*3600,time=[],n=192;for(let i=0;i<n;i++)time.push(t0+i*3600);const hr=i=>((i+19)%24);
  r.fulfill({json:{utc_offset_seconds:-18000,hourly:{time,temperature_2m:time.map((t,i)=>+(-1+6*Math.sin((hr(i)-9)/24*2*Math.PI)).toFixed(1)),apparent_temperature:time.map((t,i)=>-4+6*Math.sin((hr(i)-9)/24*2*Math.PI)),precipitation_probability:time.map((t,i)=>i>20&&i<26?70:10),precipitation:time.map((t,i)=>i>20&&i<26?1:0),weather_code:time.map((t,i)=>i>20&&i<26?61:1),wind_speed_10m:time.map(()=>12),wind_gusts_10m:time.map(()=>30),visibility:time.map(()=>20000),snowfall:time.map(()=>0),is_day:time.map((t,i)=>hr(i)>=7&&hr(i)<17?1:0)}},headers:{'access-control-allow-origin':'*'}})});

 const J=(r,j)=>r.fulfill({json:j,headers:{'access-control-allow-origin':'*'}});
 const T0=()=>{const t0=Math.floor(Date.now()/36e5)*3600-24*3600,time=[];for(let i=0;i<120;i++)time.push(t0+i*3600);return time};
 await p.route(/air-quality-api.*hourly=/,r=>{const time=T0();J(r,{hourly:{time,us_aqi:time.map((t,i)=>40+35*Math.sin(i/9)),us_aqi_pm2_5:time.map((t,i)=>40+35*Math.sin(i/9)),us_aqi_pm10:time.map(()=>20),us_aqi_ozone:time.map(()=>30),grass_pollen:time.map(()=>null),birch_pollen:time.map(()=>null),alder_pollen:time.map(()=>null),mugwort_pollen:time.map(()=>null),olive_pollen:time.map(()=>null),ragweed_pollen:time.map(()=>null)}})});
 await p.route(/marine-api/,r=>{const time=T0();J(r,{latitude:40.6,longitude:-73.95,hourly:{time,wave_height:time.map((t,i)=>0.8+0.3*Math.sin(i/7)),wave_direction:time.map(()=>140),wave_period:time.map(()=>7),sea_surface_temperature:time.map(()=>9.5),sea_level_height_msl:time.map(t=>0.7*Math.sin((t/3600)/12.42*2*Math.PI))}})});
 await p.route(/archive-api.*snowfall_sum/,r=>{const time=[],mx=[],mn=[],sn=[];const a=Date.UTC(2011,0,1);for(let i=0;i<5479;i++){const d=new Date(a+i*864e5),doy=(d-Date.UTC(d.getUTCFullYear(),0,1))/864e5;time.push(d.toISOString().slice(0,10));const base=12-14*Math.cos((doy-15)/365*2*Math.PI);mx.push(base+5);mn.push(base-5);sn.push(base-5<-2&&i%9==0?4:0)}J(r,{daily:{time,temperature_2m_max:mx,temperature_2m_min:mn,snowfall_sum:sn}})});
 await p.route(/soil_temperature_6cm/,r=>{const time=T0(),dt=[];for(let i=-7;i<7;i++)dt.push(new Date(Date.now()+i*864e5).toISOString().slice(0,10));J(r,{hourly:{time,soil_temperature_6cm:time.map(()=>3.2),soil_moisture_3_to_9cm:time.map(()=>0.27)},daily:{time:dt,et0_fao_evapotranspiration:dt.map(()=>1.1),precipitation_sum:dt.map((d,i)=>i==2?6:0),temperature_2m_max:dt.map(()=>6),temperature_2m_min:dt.map((d,i)=>i==9?-3:1)}})});
 await p.route(/past_days=7&forecast_days=1/,r=>{const t=[];for(let i=-7;i<1;i++)t.push(new Date(Date.now()-5*36e5+i*864e5).toISOString().slice(0,10));J(r,{daily:{time:t,temperature_2m_max:t.map(()=>9),temperature_2m_min:t.map(()=>1)}})});
 await p.addInitScript(()=>{localStorage.setItem('wx-commute',JSON.stringify({h:'40.71,-74.01',w:'25.77,-80.19',hp:{name:'New York',lat:40.7128,lon:-74.006},wp:{name:'Miami',lat:25.77,lon:-80.19},ta:'07:30',tb:'17:30',days:[0,1,2,3,4,5,6]}))});
 await p.addInitScript(()=>{if(!localStorage.getItem('wx-saved'))localStorage.setItem('wx-saved',JSON.stringify([{name:'Miami',sub:'Florida, United States',lat:25.77,lon:-80.19},{name:'Denver',sub:'Colorado, United States',lat:39.74,lon:-104.98},{name:'Seattle',sub:'Washington, United States',lat:47.61,lon:-122.33}]))});
 const FXQ=process.argv[2]||'';
 await p.addInitScript(()=>{localStorage.setItem('wx-onb','1');if(!localStorage.getItem('wx-prefs'))localStorage.setItem('wx-prefs',JSON.stringify({mode:'full',ints:['kids','golf','run']}))});
 await p.goto(APP+(FXQ?'?fx='+FXQ:''));await p.waitForTimeout(3500);
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(800);
 await p.evaluate(()=>document.querySelectorAll('section.band').forEach(x=>x.classList.add('in')));
 if(!FXQ){
  await p.screenshot({path:OUT+'d_top.png'});
  await p.locator('#scrubber').scrollIntoViewIfNeeded();await p.evaluate(()=>scrollBy(0,120));await p.waitForTimeout(300);const box=await p.locator('#scrub').boundingBox();await p.mouse.move(box.x+12,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width*.45,box.y+box.height/2,{steps:8});await p.mouse.up();await p.waitForTimeout(400);
  await p.screenshot({path:OUT+'d_scrub.png'});
  await p.click('#scrubnow');await p.waitForTimeout(300);
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(400);await p.click('#glancebtn');await p.waitForTimeout(800);await p.screenshot({path:OUT+'d_glance.png'});
 }else{await p.evaluate(()=>scrollTo(0,1100));await p.waitForTimeout(1500);await p.screenshot({path:OUT+'d_fx_'+FXQ+'.png'});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);await p.screenshot({path:OUT+'d_fxtop_'+FXQ+'.png'})}
 console.log('ok',await p.evaluate(()=>document.documentElement.className));
 await b.close()})();