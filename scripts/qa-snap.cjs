const { chromium } = require('playwright-core');
(async()=>{
 const [url,prefix,ww,hh,mode] = process.argv.slice(2); const w=Number(ww||1440),h=Number(hh||1000);
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu','--no-sandbox','--force-color-profile=srgb','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
 const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.message));
 const resp=await page.goto(url,{waitUntil:'networkidle',timeout:45000});
 await page.waitForTimeout(1400);
 let last=-1;for(let i=0;i<80;i++){await page.mouse.wheel(0,h*.82);await page.waitForTimeout(140);let y=await page.evaluate(()=>scrollY);if(y===last)break;last=y;}
 await page.waitForTimeout(900);
 const info=await page.evaluate(()=>({title:document.title,sw:document.documentElement.scrollWidth,iw:innerWidth,sh:document.documentElement.scrollHeight,hidden:[...document.querySelectorAll('.reveal')].filter(e=>getComputedStyle(e).opacity!=='1').length}));
 await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(500);
 await page.screenshot({path:prefix+'-hero.png'});
 await page.screenshot({path:prefix+'-full.png',fullPage:true});
 for(const id of (mode||'').split(',').filter(Boolean)){await page.evaluate((id)=>{const e=document.getElementById(id);if(e)window.scrollTo(0,e.getBoundingClientRect().top+window.scrollY-88)},id);await page.waitForTimeout(380);await page.screenshot({path:prefix+'-'+id+'.png'});}
 console.log(JSON.stringify({status:resp.status(),info,errors}));await browser.close();
})();