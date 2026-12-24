const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--force-color-profile=srgb','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});await p.waitForTimeout(1400);await p.screenshot({path:'research/mob-hero.png'});
await p.locator('.menu-toggle').click();await p.waitForTimeout(200);await p.screenshot({path:'research/mob-menu.png'});await p.locator('#mobileMenu a[href="#work"]').click();await p.waitForTimeout(900);
let m=await p.evaluate(()=>({hash:location.hash,menuHidden:document.getElementById('mobileMenu').hidden,menuDisplay:getComputedStyle(document.getElementById('mobileMenu')).display,expanded:document.querySelector('.menu-toggle').getAttribute('aria-expanded'),sw:document.documentElement.scrollWidth}));console.log('menu',m);
await p.screenshot({path:'research/mob-work.png'});
await p.locator('#models').scrollIntoViewIfNeeded();await p.waitForTimeout(650);await p.evaluate(()=>window.scrollBy(0,-60));await p.waitForTimeout(400);await p.screenshot({path:'research/mob-models.png'});
await p.locator('[data-case="drama"]').scrollIntoViewIfNeeded();await p.waitForTimeout(500);await p.locator('[data-case="drama"]').click();await p.waitForTimeout(900);
console.log('modal metrics',await p.evaluate(()=>{let d=document.querySelector('.case-dialog'),c=document.querySelector('.case-modal'),r=d.getBoundingClientRect(),cr=c.getBoundingClientRect();return {dialogScrollH:d.scrollHeight,dialogClientH:d.clientHeight,modalScrollH:c.scrollHeight,modalClientH:c.clientHeight,top:Math.round(r.top),bottom:Math.round(r.bottom),h:Math.round(r.height),cTop:Math.round(cr.top),cBottom:Math.round(cr.bottom),overflow:getComputedStyle(c).overflowY}}));
await p.screenshot({path:'research/mob-modal.png'});
await p.locator('.case-modal').evaluate(el=>el.scrollTo(0,el.scrollHeight));await p.waitForTimeout(300);await p.screenshot({path:'research/mob-modal-bottom.png'});
console.log('errs',errs);await b.close()})()