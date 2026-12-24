const fs=require('fs'),path=require('path');
const out=path.join(__dirname,'..','public','assets','cases');fs.mkdirSync(out,{recursive:true});
const files={
 'short-drama.jpg':'https://images.unsplash.com/photo-1796342282074-88fb44a991d1?auto=format&fit=crop&w=1800&q=86&fm=jpg',
 'lamp.jpg':'https://images.unsplash.com/photo-1792209846745-42fff831ad94?auto=format&fit=crop&w=1400&q=86&fm=jpg',
 'exhibit.jpg':'https://images.unsplash.com/photo-1720919445571-dff6b41034f6?auto=format&fit=crop&w=1600&q=86&fm=jpg',
 'solar-source.jpg':'https://images.unsplash.com/photo-1592455664133-47ae5228ef7d?auto=format&fit=crop&w=1800&q=86&fm=jpg',
 'short-drama.mp4':'https://assets.mixkit.co/active_storage/video_items/99863/1717182374/99863-video-720.mp4',
 'short-drama-poster.jpg':'https://assets.mixkit.co/active_storage/video_items/99863/1717182374/99863-video-thumb-720-0.jpg',
 'brand-film.mp4':'https://assets.mixkit.co/active_storage/video_items/100261/1722546923/100261-video-720.mp4',
 'brand-film-poster.jpg':'https://assets.mixkit.co/active_storage/video_items/100261/1722546923/100261-video-thumb-720-0.jpg'
};
(async()=>{for(const [name,url] of Object.entries(files)){try{const r=await fetch(url,{signal:AbortSignal.timeout(90000)});if(!r.ok)throw new Error(r.status+' '+r.statusText);const b=Buffer.from(await r.arrayBuffer());fs.writeFileSync(path.join(out,name),b);console.log(name,b.length,r.headers.get('content-type'));}catch(e){console.error('FAIL',name,e.message)}}})();