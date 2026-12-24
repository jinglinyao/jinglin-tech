const { chromium } = require('playwright-core');
const path = require('path');
(async()=>{
  const [url,out,ww,hh,fullFlag] = process.argv.slice(2);
  const w=Number(ww||1440), h=Number(hh||1000), full=fullFlag==='full';
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu','--no-sandbox','--force-color-profile=srgb']});
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
  const errors=[]; page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('pageerror',e=>errors.push(e.message));
  const resp=await page.goto(url,{waitUntil:'networkidle',timeout:45000});
  await page.waitForTimeout(2100);
  const info=await page.evaluate(()=>({title:document.title,scrollW:document.documentElement.scrollWidth,clientW:document.documentElement.clientWidth,scrollH:document.documentElement.scrollHeight,h1:document.querySelector('h1')?.innerText,links:[...document.querySelectorAll('a')].map(a=>a.getAttribute('href')).slice(0,30)}));
  info.status=resp.status();
  await page.screenshot({path:out,fullPage:full});
  console.log(JSON.stringify({info,errors},null,2));
  await browser.close();
})();