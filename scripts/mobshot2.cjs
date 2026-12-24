const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--force-color-profile=srgb']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});await p.waitForTimeout(1300);
await p.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';let e=document.querySelector('.router-card');window.scrollTo(0,e.getBoundingClientRect().top+window.scrollY-82)});await p.waitForTimeout(1000);await p.screenshot({path:'research/mob-router.png'});
await p.evaluate(()=>{let e=document.getElementById('work');window.scrollTo(0,e.getBoundingClientRect().top+window.scrollY-70)});await p.waitForTimeout(1100);await p.screenshot({path:'research/mob-work2.png'});
await p.evaluate(()=>window.scrollBy(0,540));await p.waitForTimeout(600);await p.screenshot({path:'research/mob-work3.png'});
await p.evaluate(()=>window.scrollBy(0,980));await p.waitForTimeout(650);await p.screenshot({path:'research/mob-work4.png'});
console.log('work rect',await p.evaluate(()=>({scrollY,scrollBehavior:getComputedStyle(document.documentElement).scrollBehavior,workRect:document.getElementById('work').getBoundingClientRect().toJSON(),hidden:[...document.querySelectorAll('.reveal')].filter(e=>getComputedStyle(e).opacity!=='1').length})),errs);await b.close()})()