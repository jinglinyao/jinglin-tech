const { chromium } = require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu','--no-sandbox']});
 const p=await b.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 await p.goto('https://origintensor.com/',{waitUntil:'domcontentloaded',timeout:45000});
 await p.waitForTimeout(3500);
 const info=await p.evaluate(()=>({title:document.title,scrollH:document.documentElement.scrollHeight,bodyFont:getComputedStyle(document.body).fontFamily,bodyBg:getComputedStyle(document.body).backgroundColor,sections:[...document.querySelectorAll('h1,h2')].slice(0,25).map(e=>e.tagName+': '+e.innerText.replace(/\s+/g,' ').slice(0,140))}));
 console.log(JSON.stringify(info,null,2));
 await p.screenshot({path:'D:/deepseek/jinglin-tech/research/origintensor-full.png',fullPage:true});
 await p.screenshot({path:'D:/deepseek/jinglin-tech/research/origintensor-hero.png'});
 await b.close();
})();