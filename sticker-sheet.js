/* Tách các vùng sticker từ một ảnh. Chỉ nạp trong trang chỉnh sửa. */
(() => {
  'use strict';
  function detect({data,width:w,height:h}){
    // Tìm hai màu phổ biến ở viền, chấp nhận sai lệch nhỏ do nén ảnh.
    const tones=new Map();
    let transparent=0, samples=0;
    function take(i){
      const p=i*4; samples++;
      if(data[p+3]<30){transparent++;return;}
      const code=(data[p]>>3)*1024+(data[p+1]>>3)*32+(data[p+2]>>3);
      let item=tones.get(code);
      if(!item){item={n:0,c:[0,0,0]};tones.set(code,item);}
      item.n++;
      for(let j=0;j<3;j++)item.c[j]+=data[p+j];
    }
    for(let x=0;x<w;x++){take(x);take(w*(h-1)+x);}
    for(let y=1;y<h-1;y++){take(y*w);take(y*w+w-1);}
    const sorted=[...tones.values()].sort((a,b)=>b.n-a.n);
    const mean=v=>v.c.map(s=>Math.round(s/v.n));
    const first=sorted.length?mean(sorted[0]):[255,255,255];
    const second=sorted.find(v=>v.n>samples*.14&&mean(v).some((c,i)=>Math.abs(c-first[i])>=14));
    return {mode:transparent>samples*.55?'alpha':second?'two':'one',first,
      second:second?mean(second):first[0]>240?[232,232,232]:[255,255,255]};
  }

  // Hàm không phụ thuộc DOM, chạy trong Web Worker hoặc trực tiếp khi trình duyệt chặn Worker.
  function split({data,width:w,height:h},{mode,first,second,tolerance=12,gap=0,minSize=1,fill=true}){
    const n=w*h;
    const ids=new Int32Array(n),queue=new Int32Array(n);
    const two=mode==='two', alpha=mode==='alpha';
    const bg=two?new Uint8Array(n):null;
    for(let i=0,p=0;i<n;i++,p+=4){
      if(data[p+3]<=(alpha?0:12))continue;
      if(alpha){ids[i]=-1;continue;}
      const r=data[p],g=data[p+1],b=data[p+2];
      const d1=Math.max(Math.abs(r-first[0]),Math.abs(g-first[1]),Math.abs(b-first[2]));
      const d2=two?Math.max(Math.abs(r-second[0]),Math.abs(g-second[1]),Math.abs(b-second[2])):512;
      if(Math.min(d1,d2)>tolerance)ids[i]=-1;
      else if(two)bg[i]=d1<=d2?1:2;
    }
    let end=0;
    function visit(i,from,to){
      if(ids[i]===from){ids[i]=to;queue[end++]=i;}
    }
    function cross(i,from,to){
      const x=i%w;
      if(x)visit(i-1,from,to);
      if(x<w-1)visit(i+1,from,to);
      if(i>=w)visit(i-w,from,to);
      if(i<n-w)visit(i+w,from,to);
    }
    if(!alpha&&fill){
      // Bảo vệ màu trắng trong hình có đường bao, bỏ phần nền thông với mép.
      for(let x=0;x<w;x++){visit(x,0,-2);visit(n-w+x,0,-2);}
      for(let y=1;y<h-1;y++){visit(y*w,0,-2);visit(y*w+w-1,0,-2);}
      for(let k=0;k<end;k++)cross(queue[k],0,-2);
      for(let i=0;i<n;i++){
        if(ids[i]!==0)continue;
        end=0;visit(i,0,-2);
        let a=0,b=0;
        for(let k=0;k<end;k++){
          const at=queue[k];
          if(two){if(bg[at]===1)a++;if(bg[at]===2)b++;}
          cross(at,0,-2);
        }
        // Lỗ hở trong vòng trang trí có nền caro bên trong.
        if(two&&end>n*.0005&&Math.min(a,b)>end*.19)continue;
        for(let k=0;k<end;k++){
          const at=queue[k];if(data[4*at+3]>12)ids[at]=-1;
        }
      }
    }
    // Gán nhãn thành phần liên thông 8 hướng. Mỗi sticker chỉ nhận điểm ảnh của chính nó.
    const parts=[];
    const minArea=Math.max(5,Math.round(n*minSize*minSize*.0001));
    let next=0;
    for(let i=0;i<n;i++){
      if(ids[i]!==-1)continue;
      end=0;
      const id=++next;
      visit(i,-1,id);
      let l=w,t=h,r=0,b=0;
      for(let k=0;k<end;k++){
        const at=queue[k],x=at%w,y=(at/w)|0;
        if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;
        cross(at,-1,id);
        if(y){if(x)visit(at-w-1,-1,id);if(x<w-1)visit(at-w+1,-1,id);}
        if(y<h-1){if(x)visit(at+w-1,-1,id);if(x<w-1)visit(at+w+1,-1,id);}
      }
      if(end>=Math.max(4,minArea*.12)&&r>l&&b>t)parts.push({l,t,r,b,area:end,labels:[id]});
    }
    
    parts.sort((a,b)=>b.area-a.area);
    // Chỉ ghép các mảnh đủ gần. Tắt gộp để tách riêng cả khi hộp bao chồng nhau.
    for(let i=0;gap>0&&i<parts.length;i++){
      const a=parts[i];
      for(let j=i+1;j<parts.length;j++){
        const b=parts[j];
        const dx=Math.max(0,a.l-b.r-1,b.l-a.r-1),dy=Math.max(0,a.t-b.b-1,b.t-a.b-1);
        if(dx*dx+dy*dy>gap*gap)continue;
        a.l=Math.min(a.l,b.l);a.t=Math.min(a.t,b.t);a.r=Math.max(a.r,b.r);a.b=Math.max(a.b,b.b);
        a.labels.push(...b.labels);a.area+=b.area;parts.splice(j,1);j=i;
      }
    }
    const groups=parts.filter(p=>p.area>=minArea).sort((a,b)=>a.t-b.t);
    const rows=[];
    for(const part of groups){
      const row=rows.length&&part.t<rows[rows.length-1].center?rows[rows.length-1]:null;
      if(row)row.parts.push(part);
      else rows.push({center:(part.t+part.b+1)/2,parts:[part]});
    }
    return {ids,parts:rows.flatMap(row=>row.parts.sort((a,b)=>a.l-b.l))};
  }
  const html=`<div class="ss-controls">
    <p class="ss-instruction">Dùng một ảnh chứa nhiều hình rời. Web tự đếm, tách từng hình và xóa nền ngay trên thiết bị.</p>
    <div class="ss-source">
      <button type="button" id="ssPick">Chọn ảnh</button>
      <input type="file" hidden id="ssFile" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp">
      <button type="button" id="ssPaste">Dán ảnh</button>
      <button type="button" id="ssUse" hidden>Ảnh đang chọn</button>
    </div>
    <input type="text" id="ssManual" hidden placeholder="Chạm giữ và chọn Dán" aria-label="Dán ảnh từ bộ nhớ tạm">
    <div id="ssWork" hidden>
      <div class="ss-columns">
        <div class="ss-left">
          <canvas id="ssOriginal" class="st-grid" aria-label="Ảnh gốc, chạm vào nền để chọn màu"></canvas>
          <label class="ss-mode">Nền ảnh<select id="ssMode">
            <option value="auto">Tự nhận diện</option>
            <option value="one">Một màu</option>
            <option value="two">Ô caro · hai màu</option>
            <option value="alpha">Trong suốt</option>
          </select></label>
          <details><summary>Tinh chỉnh tách nền</summary>
            <div id="ssColorTools">
              <div class="ss-colors">
                <label>Màu nền<input id="ssColor" type="color"></label>
                <label id="ssColor2Label">Màu thứ hai<input id="ssColor2" type="color"></label>
              </div>
              <p>Chạm vào nền ảnh gốc để chọn màu.</p>
              <label>Độ dung sai <output id="ssTolVal"></output><input id="ssTol" type="range" min="0" max="120" value="12"></label>
              <label class="st-check"><input id="ssFill" type="checkbox" checked> Giữ màu bên trong hình</label>
            </div>
            <label>Lọc đốm nhỏ <output id="ssMinVal"></output><input id="ssMin" type="range" min="0" max="8" step="0.25" value="1"></label>
            <label>Gộp mảnh gần nhau <output id="ssGapVal"></output><input id="ssGap" type="range" min="0" max="30" value="0"></label>
            <button id="ssReset" type="button">Đặt lại</button>
          </details>
        </div>
        <div class="ss-right">
          <div class="ss-summary"><strong id="ssFound" aria-live="polite"></strong>
            <button id="ssAll" type="button">Bỏ chọn tất cả</button>
          </div>
          <div id="ssGrid"></div>
          <div id="ssPages" hidden><button id="ssPrev" type="button">Trước</button><span id="ssPage"></span><button type="button" id="ssNext">Sau</button></div>
        </div>
      </div>
      <p class="ss-help">Bỏ tích hình không cần. Nếu hai hình dính liền nhau, hãy dùng ảnh có khoảng trống giữa các hình.</p>
    </div>
  </div>`;

  function open({smallDialog,viewImage,extract,hex,rgb,source,budget,commit}){
    const {box,dismiss,ok,note}=smallDialog('Tách nhiều sticker từ một ảnh',html);
    const $=id=>box.querySelector('#'+id);
    const controls=box.querySelector('.ss-controls'),original=$('ssOriginal'),mode=$('ssMode');
    const pageSize=24;
    let pixels,colors,result,job=0,timer,worker,workerURL,page=0,chosen=new Set(),saving=false;
    box.classList.add('ss-modal');
    ok.disabled=true;ok.textContent='Thêm sticker';
    note.textContent='Chọn tệp, kéo thả vào đây hoặc nhấn Ctrl + V.';
    function stop(){
      clearTimeout(timer);
      if(worker)worker.terminate();
      if(workerURL)URL.revokeObjectURL(workerURL);
      worker=null;workerURL=null;
    }
    box.addEventListener('close',()=>{job++;stop();},{once:true});
    box.querySelector('.st-cancel').onclick=()=>{stop();dismiss();};
    const valid=k=>box.isConnected&&k===job;
    function changeCount(){
      ok.disabled=!chosen.size||saving;
      ok.textContent=chosen.size?'Thêm '+chosen.size+' sticker':'Thêm sticker';
      $('ssAll').textContent=chosen.size===result.parts.length?'Bỏ chọn tất cả':'Chọn tất cả';
      $('ssAll').disabled=!result.parts.length;
    }
    // Chỉ tạo canvas cho phần được xem hoặc đang xuất, tránh giữ bản sao của toàn ảnh.
    function cut(part,limit){
      const w=part.r-part.l+1,h=part.b-part.t+1;
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,limit/Math.max(w,h));
      const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
      canvas.width=width+4;canvas.height=height+4;
      const temp=document.createElement('canvas');
      temp.width=w;temp.height=h;
      const ctx=temp.getContext('2d'),image=ctx.createImageData(w,h);
      const src=new Uint32Array(pixels.data.buffer),dest=new Uint32Array(image.data.buffer);
      const labels=new Set(part.labels);
      for(let y=0;y<h;y++){
        let from=(part.t+y)*pixels.width+part.l;
        for(let x=0;x<w;x++,from++)if(labels.has(result.ids[from]))dest[y*w+x]=src[from];
      }
      ctx.putImageData(image,0,0);
      const out=canvas.getContext('2d');
      out.imageSmoothingQuality='high';out.drawImage(temp,2,2,width,height);
      temp.width=temp.height=0;
      return canvas;
    }
    function drawPage(){
      const count=result.parts.length,start=page*pageSize;
      $('ssGrid').replaceChildren();
      for(let i=start;i<Math.min(start+pageSize,count);i++){
        const label=document.createElement('label'),cb=document.createElement('input');
        label.className='st-grid';cb.type='checkbox';cb.checked=chosen.has(i);
        cb.setAttribute('aria-label','Chọn sticker '+(i+1));
        cb.onchange=()=>{if(cb.checked)chosen.add(i);else chosen.delete(i);changeCount();};
        label.append(cut(result.parts[i],150),cb);
        $('ssGrid').append(label);
      }
      $('ssFound').textContent='Tìm thấy '+count+' sticker';
      $('ssPages').hidden=count<=pageSize;
      $('ssPage').textContent=(page+1)+' / '+Math.ceil(count/pageSize);
      $('ssPrev').disabled=!page;$('ssNext').disabled=(page+1)*pageSize>=count;
      changeCount();
    }
    $('ssPrev').onclick=()=>{page--;drawPage();};
    $('ssNext').onclick=()=>{page++;drawPage();};
    $('ssAll').onclick=()=>{
      chosen=chosen.size===result.parts.length?new Set():new Set(result.parts.keys());
      drawPage();
    };
    function show(k,value){
      if(!valid(k))return;
      stop();
      if(value.error){note.textContent=value.error;return;}
      result=value;chosen=new Set(result.parts.keys());page=0;
      drawPage();
      note.textContent=result.parts.length?'':'Chưa tìm thấy hình. Thử chọn màu nền và giảm mức lọc đốm nhỏ.';
    }
    function analyze(k,opts){
      if(!valid(k))return;
      function fallback(){
        stop();if(!valid(k))return;
        try{show(k,split(pixels,opts));}catch(err){note.textContent=err.message;}
      }
      try{
        const script=`const split=${split.toString()};onmessage=({data})=>{
          try{const r=split(data.pixels,data.opts);postMessage(r,[r.ids.buffer]);}
          catch(e){postMessage({error:e.message});}
        }`;
        workerURL=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
        worker=new Worker(workerURL);
        worker.onmessage=ev=>show(k,ev.data);
        worker.onerror=ev=>{ev.preventDefault();if(valid(k))fallback();};
        worker.postMessage({pixels,opts});
      }catch{fallback();}
    }
    function queue(delay=120){
      if(!pixels||saving)return;
      stop();
      const k=++job;
      const bgMode=mode.value==='auto'?colors.mode:mode.value;
      const opts={mode:bgMode,first:rgb($('ssColor').value),second:rgb($('ssColor2').value),
        fill:$('ssFill').checked,tolerance:+$('ssTol').value,minSize:+$('ssMin').value,gap:+$('ssGap').value};
      $('ssColorTools').hidden=bgMode==='alpha';$('ssColor2Label').hidden=bgMode!=='two';
      $('ssTolVal').value=opts.tolerance;$('ssMinVal').value=opts.minSize;$('ssGapVal').value=opts.gap+' px';
      ok.disabled=true;ok.textContent='Đang tách…';$('ssAll').disabled=true;
      $('ssGrid').replaceChildren();$('ssPages').hidden=true;
      $('ssFound').textContent='Đang nhận diện…';note.textContent='';
      result=null;chosen.clear();
      timer=setTimeout(()=>analyze(k,opts),delay);
    }
    function reset(){
      mode.value='auto';
      mode.options[0].textContent='Tự động · '+({alpha:'trong suốt',one:'một màu',two:'ô caro'})[colors.mode];
      $('ssColor').value=hex(colors.first);$('ssColor2').value=hex(colors.second);
      $('ssFill').checked=true;$('ssTol').value=colors.mode==='two'?12:19;
      $('ssMin').value=1;$('ssGap').value=0;
      queue(0);
    }
    for(const id of ['ssMode','ssTol','ssMin','ssGap','ssFill','ssColor','ssColor2']){
      $(id).oninput=()=>queue();
    }
    $('ssReset').onclick=reset;
    original.onclick=ev=>{
      const rect=original.getBoundingClientRect();
      const x=Math.min(pixels.width-1,Math.max(0,Math.floor((ev.clientX-rect.left)*pixels.width/rect.width)));
      const y=Math.min(pixels.height-1,Math.max(0,Math.floor((ev.clientY-rect.top)*pixels.height/rect.height)));
      const p=(x+y*pixels.width)*4;
      if(pixels.data[p+3]<=12)mode.value='alpha';
      else{
        mode.value='one';$('ssColor').value=hex(pixels.data.subarray(p,p+3));
      }
      queue(0);
    };
    async function load(input){
      if(!input||saving)return;
      const k=++job;
      stop();pixels=null;result=null;chosen.clear();
      ok.disabled=true;ok.textContent='Thêm sticker';$('ssWork').hidden=true;
      note.textContent='Đang đọc ảnh…';
      let local;
      try{
        if(typeof input!=='string'){
          if(!/^image\/(png|jpe?g|webp|avif|gif|bmp)$/i.test(input.type))throw Error('Hãy chọn PNG, JPG, WebP, GIF, BMP hoặc AVIF.');
          if(input.size>25*1024*1024)throw Error('Hãy chọn ảnh dưới 25 MB.');
          local=URL.createObjectURL(input);
        }
        const img=await viewImage(local||input,true);
        if(!valid(k))return;
        const w=img.naturalWidth,h=img.naturalHeight;
        const scale=Math.min(1,2400/Math.max(w,h),Math.sqrt(2200000/(w*h)));
        original.width=Math.max(1,Math.round(w*scale));original.height=Math.max(1,Math.round(h*scale));
        const ctx=original.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(img,0,0,original.width,original.height);
        pixels=ctx.getImageData(0,0,original.width,original.height);
        colors=detect(pixels);$('ssWork').hidden=false;$('ssManual').hidden=true;
        reset();
      }catch(err){if(valid(k))note.textContent=err.message;}
      finally{if(local)URL.revokeObjectURL(local);}
    }
    $('ssPick').onclick=()=>$('ssFile').click();
    $('ssFile').onchange=ev=>{const file=ev.target.files[0];ev.target.value='';load(file);};
    $('ssUse').hidden=!source;
    $('ssUse').onclick=()=>load(source);
    box.ondragover=ev=>ev.preventDefault();
    box.ondrop=ev=>{ev.preventDefault();load(extract(ev.dataTransfer)[0]);};
    box.onpaste=ev=>{
      ev.preventDefault();const file=extract(ev.clipboardData)[0];
      if(file)load(file);else note.textContent='Hãy sao chép một ảnh rồi dán lại.';
    };
    $('ssPaste').onclick=async()=>{
      const ticket=job;
      try{
        const list=await navigator.clipboard.read();
        for(const item of list){
          const type=item.types.find(v=>v.startsWith('image/'));
          if(type){const file=await item.getType(type);if(valid(ticket))load(file);return;}
        }
      }catch{}
      if(valid(ticket)){
        $('ssManual').hidden=false;$('ssManual').focus();
        note.textContent='Nhấn Ctrl + V hoặc chạm giữ ô phía trên rồi chọn Dán.';
      }
    };
    ok.onclick=async()=>{
      if(saving||!result||!chosen.size)return;
      const k=job;
      saving=true;controls.inert=true;ok.disabled=true;
      const ids=[...chosen].sort((a,b)=>a-b);
      try{
        const allowance=budget()-128;
        const batch=new Set();
        let bytes=0;
        for(let j=0;j<ids.length;j++){
          if(!valid(k))return;
          const part=result.parts[ids[j]];
          const limit=Math.max(96,Math.min(380,Math.round(Math.sqrt(allowance/ids.length)*1.45)));
          let src;
          for(const size of [limit,Math.min(220,limit),Math.min(128,limit),80]){
            const canvas=cut(part,size);
            src=canvas.toDataURL('image/webp',.92);
            canvas.width=canvas.height=0;
            if(src.length<=Math.min(110000,Math.max(3000,(allowance-bytes)/(ids.length-j))))break;
          }
          if(!/^data:image\/(png|webp);base64,/.test(src))throw Error('Chưa xuất được ảnh. Hãy thử lại.');
          if(!batch.has(src)){batch.add(src);bytes+=src.length+8;}
          if(bytes>allowance)throw Error('Trang gần đầy. Hãy chọn ít hình hơn hoặc giảm số ảnh đang lưu.');
          ok.textContent='Đang tách '+(j+1)+' / '+ids.length;
          if(j%3===0)await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        if(!valid(k))return;
        commit([...batch],ids.length);
        dismiss();
      }catch(err){if(valid(k))note.textContent=err.message;}
      finally{saving=false;controls.inert=false;if(valid(k))changeCount();}
    };
  }
  window.JHSheet=Object.freeze({detect,split,open});
})();
