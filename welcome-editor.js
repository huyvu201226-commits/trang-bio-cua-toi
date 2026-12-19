(() => {
  "use strict";
  const $=id=>document.getElementById("we"+id);
  const W=window.JHWelcome;
  if(!W){$("Missing").hidden=false;return;}
  function create({getState,save}) {
    let visible=false, view=null, closeTrial=null, mediaTimer, fetched=false, version=0, busy=false;
    const form=$("Form");
    const captions={
      loading:"Đang tải nền…",ok:"Nền đã sẵn sàng.",error:"Không tải được tệp. Đang dùng nền ánh sáng dự phòng.",
      blocked:"Trình duyệt đã chặn video. Đang dùng nền ánh sáng dự phòng.",
      reduced:"Thiết bị đang giảm chuyển động. Đã bỏ qua nền động.",art:"Đang dùng nền ánh sáng."
    };
    function report(status) {
      $("Report").textContent=captions[status];
      $("Report").classList.toggle("we-warn",status==="error"||status==="blocked");
    }
    function read() {
      return W.normalize({
        enabled:$("Enabled").checked,tilt:$("Tilt").checked,
        name:$("Name").value,label:$("Label").value,url:$("URL").value,
        dim:$("Dim").valueAsNumber,focus:$("Focus").valueAsNumber,
        effect:$("Effect").value,accent:$("Color").value
      });
    }
    function fill(c) {
      const a=W.normalize(c);
      $("Name").value=a.name;
      $("Label").value=a.label;
      $("URL").value=a.url;
      $("Enabled").checked=a.enabled;
      $("Tilt").checked=a.tilt;
      $("Dim").value=a.dim;
      $("Focus").value=a.focus;
      $("Effect").value=a.effect;
      $("Color").value=a.accent;
      draw();
    }
    function draw() {
      clearTimeout(mediaTimer);
      const c=read(),brand=getState().brandName;
      const invalid=!!$("URL").value.trim() && !c.url;
      $("Invalid").hidden=!invalid;
      $("Invalid").textContent=invalid?"Dùng link HTTPS đến tệp MP4, WebM, PNG, JPEG, WebP, GIF hoặc AVIF.":"";
      $("URL").setAttribute("aria-invalid",String(invalid));
      $("EnabledText").textContent=c.enabled?"Đang bật":"Đang tắt";
      $("DimVal").textContent=c.dim+"%";
      $("FocusVal").textContent=c.focus+"%";
      $("ColorVal").textContent=c.accent.toUpperCase();
      $("Repo").value=[...$("Repo").options].some(o=>o.value===c.url)?c.url:"";
      $("Save").disabled=busy||invalid;
      $("Try").disabled=invalid;
      $("Name").placeholder=brand && brand!=="Tên Thương Hiệu"?brand:"J-HUSH";
      if(visible){
        if(!view)view=W.scene($("Frame"),c,brand,report);
        else view.update(c,brand);
      }
      return !invalid;
    }
    function dirty(){
      $("Status").textContent="Có thay đổi chưa lưu.";
    }
    function edited(e) {
      if(e.target===$("Repo"))return;
      dirty();
      if(e.target===$("URL")){
        clearTimeout(mediaTimer);
        mediaTimer=setTimeout(draw,330);
      }else draw();
    }
    async function list(force) {
      if(!force && fetched)return;
      $("Refresh").disabled=true;
      $("RepoStatus").hidden=true;
      try {
        const items=await loadRepoBackgrounds(force);
        $("Repo").replaceChildren(new Option("Chọn ảnh hoặc video…",""));
        for(const item of items) {
          const url=W.mediaURL(item.url);
          if(url)$("Repo").add(new Option((item.kind==="video"?"Video · ":"Ảnh · ")+item.name,url));
        }
        fetched=true;
        if(!items.length)throw Error("empty");
        if(visible)draw();
      }catch(_){
        $("RepoStatus").textContent="Chưa đọc được danh sách. Bạn vẫn có thể dán liên kết trực tiếp.";
        $("RepoStatus").hidden=false;
      }finally{$("Refresh").disabled=false;}
    }
    function reset() {
      version++;busy=false;$("Undo").disabled=false;
      fill(getState().welcome);
      $("Status").textContent="";
    }
    function show(active) {
      visible=active;
      if(!active) {
        clearTimeout(mediaTimer);
        if(closeTrial)closeTrial();
        view?.destroy();view=null;
      }else{
        draw();list(false);
      }
    }
    $("Enabled").addEventListener("change",edited);
    form.addEventListener("input",edited);
    $("URL").addEventListener("change",draw);
    $("Repo").addEventListener("change",e=>{
      if(e.target.value){$("URL").value=e.target.value;dirty();draw();}
    });
    $("Refresh").onclick=()=>list(true);
    $("Defaults").onclick=()=>{fill({});dirty();};
    $("Undo").onclick=()=>{if(!busy)reset();};
    function device(wide) {
      $("Desktop").setAttribute("aria-pressed",String(wide));
      $("Phone").setAttribute("aria-pressed",String(!wide));
      $("Frame").classList.toggle("we-wide",wide);
    }
    $("Desktop").onclick=()=>device(true);
    $("Phone").onclick=()=>device(false);
    $("Try").onclick=()=>{
      if(!draw()||closeTrial)return;
      const state={welcome:read(),brandName:getState().brandName};
      view?.destroy();view=null;
      closeTrial=W.open(state,{preview:true,onDone:()=>{closeTrial=null;if(visible)draw();}});
      if(!closeTrial && visible)draw();
    };
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      if(busy || !visible || !draw())return;
      const next=read(), token=version;
      busy=true;$("Save").disabled=true;$("Undo").disabled=true;
      $("Status").textContent="Đang lưu…";
      try {
        await save(next);
        if(version===token && JSON.stringify(read())===JSON.stringify(next)){
          $("URL").value=next.url;
          $("Status").textContent=next.enabled?"Đã lưu. Màn chào sẽ hiện khi mở lại trang bio.":"Đã lưu. Khách sẽ vào thẳng trang bio.";
        }
      }catch(error){if(version===token)$("Status").textContent=error.message;}
      finally{
        if(token===version){busy=false;$("Undo").disabled=false;draw();}
      }
    });
    return {reset,show};
  }
  window.JHWelcomeEditor={create};
})();
