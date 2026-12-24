(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const light=()=>!!navigator.connection?.saveData || (navigator.deviceMemory||8)<=2 || (navigator.hardwareConcurrency||8)<=2;
  const pos=[[0,0],[1,0],[1,1],[0,1]];
  function orientation(origin,target,mode){
    if(mode==='fixed')return 'none';
    if(mode==='rotate')return 'rotate('+((target-origin+4)%4)*90+'deg)';
    const [a,b]=pos[origin-1], [x,y]=pos[target-1];
    return 'scale('+(a===x?1:-1)+','+(b===y?1:-1)+')';
  }
  const make=(parent,cls,tag='div')=>{
    const node=document.createElement(tag);node.className=cls;parent.append(node);return node;
  };
  function frame(root,event){
    const {frame,colors,width,radius,inset,opacity,origin,border,corners,orient}=event;
    if(frame==='none')return;
    const box=make(root,'jf-frame jf-'+frame);
    box.style.setProperty('--jf-color',event.frameColor||colors[0]);
    box.style.setProperty('--jf-other',colors[1]);
    box.style.setProperty('--jf-size',width+'px');
    box.style.setProperty('--jf-pad',inset+'px');
    box.style.setProperty('--jf-round',radius+'px');
    box.style.opacity=opacity/100;
    if(frame==='image'&&border){
      const img=make(box,'jf-outline','img');
      img.alt='';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();img.src=border;
    }
    if(!['tile','corners','frost'].includes(frame))return;
    for (const n of corners){
      const el=make(box,'jf-corner jf-n'+n);
      el.dataset.corner=n;
      if(frame==='tile'&&border){
        const img=make(el,'jf-art','img');
        img.alt='';img.referrerPolicy='no-referrer';img.decoding='async';
        img.onerror=()=>el.remove();
        const [px,py]=pos[origin-1];
        const [cx,cy]=pos[n-1];
        img.style.objectPosition=orient==='fixed'?(cx*100)+'% '+(cy*100)+'%':(px*100)+'% '+(py*100)+'%';
        img.style.transform=orientation(origin,n,orient);img.src=border;
      }else if(frame!=='tile'){
        el.style.transform=orientation(1,n,'mirror');
        el.innerHTML='<svg viewBox="0 0 100 100" fill="none" stroke="var(--jf-color)"><path d="M4 89V25Q4 4 25 4H89M10 53V26Q10 10 26 10H53" opacity=".78"/><path d="M13 22L20 20L22 13L24 20L31 22L24 24L22 31L20 24Z" fill="var(--jf-other)" stroke="none"/><circle cx="4" cy="91" r="1.5"/><circle cx="91" cy="4" r="1.5"/></svg>';
        if(frame==='frost')make(el,'jf-flake','span').textContent='❄';
      }
    }
  }
  function shuffle(items,rnd){
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(rnd()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  function stickerPlan(sources,maxSize,requested,rnd=Math.random){
    // Chia cỡ theo từng khoảng. Có ít nhất một mẫu bằng cỡ trần.
    const n=Math.min(32,Math.max(4,requested,sources.length));
    const pool=shuffle(sources.length?sources.slice():[''],rnd);
    const sizes=Array.from({length:n},(_,i)=>{
      if(i===n-1)return maxSize;
      const f=i===0?0:(i-.4+.8*rnd())/(n-1);
      return Math.round(maxSize*(.3+.7*f));
    });
    shuffle(sizes,rnd);
    return sizes.map((side,i)=>({side,source:pool[i%pool.length],slot:i}));
  }
  const weights={ribbons:52,spark:48,snow:65,meteor:5,petals:33};
  function particleRatio(fx,width,density,low){
    const sum=fx.reduce((total,k)=>total+(weights[k]||0),0);
    const cap=low?60:width<600?92:166;
    return Math.min((low?.5:1)*(width<600?.65:1)*density/52,cap/Math.max(sum,1));
  }
  function renderScale(width,height,dpr,tier){
    const limit=tier===0?2200000:tier===1?920000:480000;
    return Math.min(dpr,tier===0?1.6:tier===1?1:.75,Math.sqrt(limit/(width*height)));
  }
  function launch(root,e){
    const {colors,fx,icon,duration,density,size}=e;
    const has=k=>fx.includes(k);
    if(!['stickers','ribbons','fireworks','spark','snow','meteor','petals'].some(has))return ()=>{};
    let width=0,height=0,dpr=1,raf=0,prev=0,start=null,elapsed=0,closed=false;
    const low=light(),tau=2*Math.PI,rand=Math.random;
    const canvas=make(root,'jf-canvas','canvas');
    const ctx=canvas.getContext('2d',{alpha:true});
    if(!ctx){canvas.remove();return ()=>{};}
    let slow=0,tier=low?1:0,needsSize=true,deadline=0;
    function resize(){
      needsSize=false;
      width=Math.max(1,root.clientWidth||innerWidth);height=Math.max(1,root.clientHeight||innerHeight);
      // Giới hạn vùng vẽ theo số điểm ảnh thực tế, kể cả màn hình 4K.
      const scaled=renderScale(width,height,devicePixelRatio||1,tier);
      const w=Math.max(1,Math.floor(width*scaled)),h=Math.max(1,Math.floor(height*scaled));
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
      ctx.setTransform(w/width,0,0,h/height,0,0);
      dpr=scaled;
    }
    const invalidate=()=>{needsSize=true;};
    resize();
    const ratio=particleRatio(fx,width,density,low);
    const particles=[],bombs=[];
    const add=kind=>{
      const count=weights[kind];
      if(!has(kind))return;
      for(let i=0;i<Math.ceil(count*ratio);i++){
        const r=rand();
        particles.push({kind,x:rand(),y:rand(),delay:rand()*.32,speed:.65+rand()*.5,
          phase:rand()*tau,r,color:colors[i%3],turn:rand()-.5});
      }
    };
    add('ribbons');add('spark');add('snow');
    if(has('stickers')){
      const plan=stickerPlan(e.stickers||[],size,Math.ceil(14*ratio),rand);
      // Xếp xen kẽ các dải ngang để những ảnh lớn ít che nhau.
      const lanes=shuffle(plan.map((_,i)=>i),rand);
      for(const [i,p] of plan.entries()){
        particles.push({...p,kind:'stickers',x:(lanes[i]+.5)/plan.length,
          delay:i/plan.length*.32,speed:1/(1.46*(.92-i/plan.length*.32-rand()*.13)),
          phase:rand()*tau,color:colors[i%3],turn:rand()-.5});
      }
    }
    add('meteor');add('petals');
    if(has('fireworks')){
      for(let i=0;i<Math.max(2,Math.ceil(5*ratio));i++){
        const x=i%2===0?.11+rand()*.26:.65+rand()*.24;
        const rays=Array.from({length:low?16:31},(_,j)=>{
          const a=j*2.4,v=.55+rand()*.5;return [Math.cos(a)*v,Math.sin(a)*v];
        });
        bombs.push({x,y:.12+rand()*.34,color:colors[i%3],t:.02+i*.68/Math.max(2,Math.ceil(5*ratio)),rays});
      }
    }
    const icons=new Map(),trails=new Map();
    function raster(color,symbol=icon){
      const key=color+symbol;
      if(!icons.has(key)){
        const glyph=document.createElement('canvas');
        const n=glyph.width=glyph.height=Math.ceil(size*Math.max(1,Math.min(dpr*1.15,1.8)));
        const g=glyph.getContext('2d');
        g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
        g.font=Math.round(n*.82)+'px system-ui,sans-serif';g.fillText(symbol,n/2,n*.52,n);
        icons.set(key,glyph);
      }
      return icons.get(key);
    }
    const loaded=new Map();
    for(const p of particles){
      const src=p.source;
      if(!src||src.startsWith('symbol:')||loaded.has(src))continue;
      const img=new Image();
      img.referrerPolicy='no-referrer';img.decoding='async';
      loaded.set(src,img);img.src=src;
    }
    const star=new Path2D('M0 -1Q.08 -.08 1 0Q.08 .08 0 1Q-.08 .08 -1 0Q-.08 -.08 0 -1Z');
    const petal=new Path2D('M0 -1C1 -.7 .7 .3 0 1C-.8 .1 -.7 -.5 0 -1Z');
    function paint(t){
      ctx.clearRect(0,0,width,height);
      const sw=Math.min(width,height),fall=height+size*2;
      for(const p of particles){
        const {kind,x,y,delay,phase,r,turn,color,speed}=p;
        const q=(t-delay)*speed*1.46;
        if(q<0||q>1||(kind==='meteor'&&q>=.52))continue;
        const a=phase+q*5, w=width*x, h=q*fall-size;
        ctx.save();ctx.fillStyle=color;ctx.globalAlpha=Math.min(1,12*q,(1-q)*6,(1-t)*8);
        if(kind==='spark'){
          const v=Math.abs(Math.sin(phase+q*7))*(3+8*r);
          ctx.translate(w,height*y+q*42);ctx.scale(v,v);ctx.fill(star);
        }else if(kind==='meteor'){
          const dx=q*width*.65,dy=q*height*.81;
          ctx.translate(w+width*.2-dx,y*height*.46+dy);ctx.rotate(-.6);
          if(!trails.has(color)){
            const trail=ctx.createLinearGradient(0,0,115,0);
            trail.addColorStop(0,color);trail.addColorStop(1,color+'00');trails.set(color,trail);
          }
          ctx.fillStyle=trails.get(color);
          ctx.fillRect(0,0,115,1.6);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,1.6,0,tau);ctx.fill();
        }else if(kind==='snow'){
          ctx.globalAlpha*=.7;ctx.fillStyle='#f4fcff';ctx.beginPath();ctx.arc(w+Math.sin(a)*30,h,1+r*2.3,0,tau);ctx.fill();
        }else if(kind==='stickers'){
          const v=p.side*Math.min(1,q*10);
          const img=loaded.get(p.source);
          const glyph=p.source?.startsWith('symbol:')?p.source.slice(7):icon;
          const margin=Math.min(width/2,p.side*.58);
          const target=margin+x*(width-2*margin);
          const px=width/2+(target-width/2)*Math.min(1,Math.sqrt(q*3.8))+Math.sin(a)*Math.min(26,width*.045);
          ctx.translate(Math.min(width-margin,Math.max(margin,px)),h);
          ctx.rotate(turn*1.1+Math.sin(a)*.5);
          if(img?.complete&&img.naturalWidth){
            const long=Math.max(img.naturalWidth,img.naturalHeight),dw=v*(img.naturalWidth/long),dh=v*(img.naturalHeight/long);
            ctx.drawImage(img,-dw/2,-dh/2,dw,dh);
          }else{
            ctx.drawImage(raster(color,glyph),-v/2,-v/2,v,v);
          }
        }else if(kind==='petals'){
          ctx.translate(w+Math.sin(a)*45,h);ctx.rotate(phase+q*3);ctx.scale(4+3*r,8+4*r);ctx.fill(petal);
        }else{
          ctx.translate(w+Math.sin(a)*18,h);ctx.rotate(phase+q*11);ctx.fillRect(-3,-6,6*Math.sin(a*2),10+r*7);
        }
        ctx.restore();
      }
      for(const b of bombs){
        const q=(t-b.t)/.28;
        if(q<0||q>1)continue;
        const reach=sw*.22*(1-(1-q)**3),tail=sw*.015*(1-q);
        ctx.save();ctx.translate(b.x*width,b.y*height+sw*.09*q*q);
        ctx.strokeStyle=b.color;ctx.globalAlpha=Math.pow(1-q,.75);ctx.lineWidth=1.9;ctx.lineCap='round';ctx.beginPath();
        for(const [u,v] of b.rays){
          ctx.moveTo((reach-tail)*u,(reach-tail)*v);ctx.lineTo(reach*u,reach*v);
        }
        ctx.stroke();ctx.restore();
      }
    }
    const observer=window.ResizeObserver?new ResizeObserver(invalidate):null;
    function stop(){
      if(closed)return;
      closed=true;cancelAnimationFrame(raf);canvas.remove();loaded.clear();icons.clear();trails.clear();
      observer?.disconnect();
      window.removeEventListener('resize',invalidate);document.removeEventListener('visibilitychange',visible);
    }
    function tick(now){
      if(closed||document.hidden)return;
      if(start===null)start=now-elapsed;
      elapsed=Math.max(0,now-start);
      if(elapsed>=duration*1000){stop();return;}
      if(needsSize)resize();
      if(!deadline||now+1>=deadline){
        if(tier<2&&prev){
          const gap=now-prev;
          slow=gap>(tier?46:28)?slow+1:Math.max(0,slow-1);
          if(slow>=5){
            tier++;slow=0;resize();
            // Giảm hạt nền trước, giữ đủ mẫu, cỡ và thời lượng của sticker.
            for(let i=particles.length-1;i>=0;i-=3)if(particles[i].kind!=='stickers')particles.splice(i,1);
            for(const b of bombs)b.rays.length=Math.max(9,Math.floor(b.rays.length*.72));
          }
        }
        const interval=1000/(tier===0?60:30);
        // Giữ mốc vẽ cố định để tránh dồn khung hình trên màn hình tần số cao.
        if(!deadline||now-deadline>=interval)deadline=now;
        deadline+=interval;
        paint(elapsed/(duration*1000));prev=now;
      }
      raf=requestAnimationFrame(tick);
    }
    function visible(){
      cancelAnimationFrame(raf);
      if(!document.hidden&&!closed){
        start=null;prev=deadline=slow=0;needsSize=true;
        raf=requestAnimationFrame(tick);
      }
    }
    observer?.observe(root);
    window.addEventListener('resize',invalidate,{passive:true});
    document.addEventListener('visibilitychange',visible);visible();
    return stop;
  }
  function updateTones(host,e){
    host.style.setProperty('--jf-edge-color',e.edgeColor||e.colors[0]);
    host.style.setProperty('--jf-halo-color',e.haloColor||e.colors[0]);
    host.querySelector('.jf-frame')?.style.setProperty('--jf-color',e.frameColor||e.colors[0]);
  }
  function display(host,e,animated=true,burst=true){
    if(!e)return ()=>{};
    const root=make(host,'jf-layer');
    root.setAttribute('aria-hidden','true');frame(root,e);
    const cards=[...host.querySelectorAll('.link-card')].slice(0,10);
    const cleanups=[];
    function clearAnimations(){
      cleanups.splice(0).forEach(f=>f());
      root.querySelector('canvas')?.remove();
    }
    // Màu viền tĩnh vẫn hiện khi thiết bị giảm chuyển động.
    updateTones(host,e);
    for(const k of ['halo','edge'])if(e.fx.includes(k))host.classList.add('jf-use-'+k);
    if(animated&&!reduced.matches){
      if(e.fx.includes('lift')){
        host.classList.add('jf-use-lift');cleanups.push(()=>host.classList.remove('jf-use-lift'));
      }
      if(burst&&(e.fx.includes('rise')||e.fx.includes('shine'))){
        cards.forEach((c,i)=>{
          c.style.setProperty('--jf-delay',Math.min(i*75,420)+'ms');
          if(e.fx.includes('rise'))c.classList.add('jf-rise');
          if(e.fx.includes('shine'))c.classList.add('jf-shine');
          cleanups.push(()=>{c.classList.remove('jf-rise','jf-shine');c.style.removeProperty('--jf-delay');});
        });
      }
      if(e.fx.includes('ripple')){
        const tap=ev=>{
          if(!ev.target.closest('.link-card,.profile-review'))return;
          const wave=make(root,'jf-touch','i');
          const rect=root.getBoundingClientRect();
          wave.style.left=(ev.clientX-rect.left)*root.clientWidth/(rect.width||1)+'px';
          wave.style.top=(ev.clientY-rect.top)*root.clientHeight/(rect.height||1)+'px';
          wave.style.borderColor=e.colors[0];setTimeout(()=>wave.remove(),650);
        };
        host.addEventListener('pointerdown',tap,{passive:true});cleanups.push(()=>host.removeEventListener('pointerdown',tap));
      }
      if(burst)try{cleanups.push(launch(root,e));}catch(err){root.querySelector('canvas')?.remove();console.warn('Bỏ qua hiệu ứng hạt.',err);}
    }
    reduced.addEventListener?.('change',clearAnimations);
    return ()=>{
      clearAnimations();reduced.removeEventListener?.('change',clearAnimations);
      host.classList.remove('jf-use-edge','jf-use-halo');
      host.style.removeProperty('--jf-edge-color');host.style.removeProperty('--jf-halo-color');
      root.remove();
    };
  }
  window.JHCelebrate=Object.freeze({display,orientation,stickerPlan,updateTones,particleRatio,renderScale});
})();
