// Local demo, no external scripts or data calls.
(() => {
  const $=id=>document.getElementById(id);
  const engine=window.JHUSHMotion,stage=$("stage"),status=$("demoStatus");
  let current=null,run=0,timers=[];
  let contain=innerWidth<innerHeight || !!window.JHUSH_SAMPLE;
  function sample(){
    if(window.JHUSH_SAMPLE)return window.JHUSH_SAMPLE;
    // Three independent transparent planes of a twilight landscape.
    const w=1280,h=720;
    function layer(){
      const c=document.createElement("canvas");c.width=w;c.height=h;return c.getContext("2d");
    }
    const sky=layer(),hill=layer(),wood=layer(),flat=layer();
    let seed=349;
    function random(){seed=(seed*16807)%2147483647;return seed/2147483647;}
    const g=sky.createLinearGradient(0,0,0,h);
    for(const [t,c] of [[0,"#090f2c"],[.32,"#223775"],[.6,"#917aa0"],[.8,"#ffbd98"],[1,"#303858"]])g.addColorStop(t,c);
    sky.fillStyle=g;sky.fillRect(0,0,w,h);
    for(let i=0;i<490;i++){
      sky.fillStyle="rgba(255,255,245,"+(.2+random()*.8)+")";
      sky.beginPath();sky.arc(random()*w,random()*400,.15+random()*1.2,0,Math.PI*2);sky.fill();
    }
    const halo=sky.createRadialGradient(720,278,65,720,278,390);
    halo.addColorStop(0,"#f5deff44");halo.addColorStop(1,"#f8f5ff00");
    sky.fillStyle=halo;sky.fillRect(0,0,w,h);
    sky.fillStyle="#fff4e1";sky.beginPath();sky.arc(720,278,78,0,Math.PI*2);sky.fill();
    function ridge(ctx,color,y,height,phase){
      ctx.fillStyle=color; ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<=w;x+=2){
        const v=y+height*(Math.sin(x*.006+phase)+.37*Math.sin(x*.021+phase)+.1*Math.sin(x*.058))+random()*4;
        ctx.lineTo(x,v);
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fill();
    }
    ridge(sky,"#6a6894",389,36,3);ridge(sky,"#565b86",421,42,4);
    ridge(hill,"#374570",452,55,-2);ridge(hill,"#22355b",488,54,-1.3);
    for(let j=0;j<3;j++){
      const color=["#192f50","#12223d","#0a172b"][j];
      const ctx=j===0?hill:wood;
      const y0=520+j*74;ctx.fillStyle=color;
      for(let x=-30;x<w+40;x+=4+random()*18){
        const y=y0+Math.sin(x*.008+4+j)*24;
        const size=12+random()*36+Math.pow(Math.abs(x-w/2)/(w/2),3)*(j+1)*random()*91;
        for(let i=0;i<6;i++){
          const z=i/6,dx=size*(.05+z*.13);
          ctx.beginPath();ctx.moveTo(x,y-size+z*size*.87);
          ctx.lineTo(x-dx,y-size+z*size*.86+size*.34);
          ctx.lineTo(x+dx,y-size+z*size*.86+size*.34);ctx.fill();
        }
        ctx.fillRect(x-size*.026,y-size*.4,size*.052,h-y+size*.4);
      }
      ridge(ctx,color,y0+6,24,4+j);
    }
    const layers=[sky,hill,wood].map((ctx,i)=>{
      flat.drawImage(ctx.canvas,0,0);
      return ctx.canvas.toDataURL(i===0?"image/jpeg":"image/png",.9);
    });
    return {src:flat.canvas.toDataURL("image/jpeg",.8),map:engine.normalize({cutLayers:layers})};
  }
  function render(){
    const m=current.map;
    stage.classList.toggle("jh-contain",contain);
    stage.style.setProperty("--wallpaper-fit",contain?"contain":"cover");
    $("fit").textContent=contain?"Lấp đầy":"Toàn ảnh";
    $("value").value=$("drift").value+"%";
    return engine.apply(stage,$("still"),$("tint"),{
      stageBgType:"motion",stageBgImage:current.src,stageBgMotion:{...m,panorama:false,strength:82,drift:Number($("drift").value),period:12}
    });
  }
  function info(){
    const s=engine.getInput(stage);
    if(!s?.ready)return;
    const label=s.paused?"Đang dừng · Nhấn nút phát":s.automatic?"Đang chạy tự động":"Di chuột hoặc chạm vào nền";
    status.textContent=s.fallback?"Đang dùng ảnh dự phòng.":label+" · "+s.layers.texture.join(" × ")+" px";
  }
  const stop=()=>{timers.forEach(clearTimeout);timers=[];};
  async function show(data){
    stop(); current=data;
    $("still").style.backgroundImage='url("'+data.src+'")';
    $("still").classList.add("on");
    await render();info();
  }
  $("run").onclick=async()=>{
    const id=++run;
    $("run").disabled=true;
    status.textContent="Đang ghép ảnh…";
    try{
      const data=await engine.importLayers(["far","mid","near"].map(k=>$(k).files[0]),800000,()=>id===run);
      if(id!==run)return;
      $("custom").open=false;
      await show(data);
    }catch(e){if(id===run)status.textContent=e.message;}
    finally{if(id===run)$("run").disabled=false;}
  };
  $("reset").onclick=()=>{
    run++;$("run").disabled=false;$("custom").open=false;
    for(const k of ["far","mid","near"])$(k).value="";
    $("drift").value=78;show(sample());
  };
  $("fit").onclick=()=>{contain=!contain;render();};
  $("drift").oninput=()=>{render();info();};
  stage.addEventListener("click",e=>{if(e.target.closest(".jh-toggle"))info();});
  $("move").onclick=()=>{
    stop();
    if(!engine.testMove(stage,-.9,.3)){info();return;}
    timers.push(setTimeout(()=>engine.testMove(stage,.9,-.3),850),setTimeout(()=>engine.testMove(stage,0,0),1700));
  };
  show(sample()).catch(e=>{status.textContent=e.message;});
})();
