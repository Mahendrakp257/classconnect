const $=id=>document.getElementById(id);
const subjects=[
{name:"Object Oriented Programming with Java",short:"Java",symbol:"☕",desc:"Classes, objects, inheritance and the rest—one concept at a time."},
{name:"Digital Design and Computer Organization",short:"Digital Design",symbol:"◈",desc:"Logic, circuits, memory and how a computer is put together."},
{name:"Data Structure and Application with C",short:"Data Structures",symbol:"{ C }",desc:"Build the logic behind stacks, queues, lists and more."},
{name:"Operating System",short:"Operating System",symbol:"▤",desc:"Processes, scheduling, memory and the software beneath it all."},
{name:"Data Structures Laboratory (C)",short:"DS Lab",symbol:"{ C }",desc:"Practice programs, outputs and lab preparation."},
{name:"Probability Distribution and Statistics",short:"Statistics",symbol:"∑",desc:"Probability, distributions, regression and problem-solving."},
{name:"Project Management with Git",short:"Project Management",symbol:"🐧",desc:"Version control, teamwork and project workflow."},
{name:"Soft Skills",short:"Soft Skills",symbol:"✳",desc:"Communication, presentations and professional confidence."}
];
const categories=[
{id:"doubts",name:"Doubts Session",icon:"↗",desc:"Ask a question or help someone understand."},
{id:"materials",name:"Materials",icon:"▤",desc:"Notes, PDFs and study resources."},
{id:"ppts",name:"PPTs",icon:"▧",desc:"Presentation slides shared with the class."},
{id:"assignments",name:"Assignments",icon:"✎",desc:"Official questions and community solutions."},
{id:"papers",name:"Previous Year Papers",icon:"▥",desc:"Past question papers and exam practice."},
{id:"epv",name:"EPV",icon:"⌁",desc:"Resources for the EPV section."},
{id:"textbooks",name:"Textbooks",icon:"📚",desc:"Complete subject textbooks in one place."},
{id:"suggestions",name:"Suggest a resource",icon:"✦",desc:"Suggest a file for review before it is published."}
];
let currentSubject=subjects[0],currentCategory="doubts",assignmentView="questions",currentModule="Module 1";
const modules=["Module 1","Module 2","Module 3","Module 4","Module 5"];
function moduleTabs(){return `<div class="module-nav" aria-label="Choose module">${modules.map(m=>`<button type="button" class="module-tab ${currentModule===m?"active":""}" data-module="${m}">${m}</button>`).join("")}</div><p class="module-hint">Showing <b>${currentModule}</b>. Uploads and suggestions will be saved under this module.</p>`}
function bindModuleTabs(){document.querySelectorAll("[data-module]").forEach(b=>b.addEventListener("click",()=>{currentModule=b.dataset.module;renderCategoryBody()}))}
function itemModule(item){return item.module||"Module 1"}
const API_BASE = window.location.protocol === "file:" ? "http://localhost:3000" : "";
function adminToken(){return sessionStorage.getItem("cc_admin_token")||""}
function isAdmin(){return Boolean(adminToken())}
function adminHeaders(){return adminToken()?{Authorization:`Bearer ${adminToken()}`}:{}}
async function adminRequest(path,body={}){const r=await fetch(`${API_BASE}${path}`,{method:"POST",headers:{"Content-Type":"application/json",...adminHeaders()},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Admin request failed");return d}
const storage={
read(key,fallback=[]){try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback))}catch{return fallback}},
write(key,value){localStorage.setItem(key,JSON.stringify(value)); if (window.location.protocol !== "file:") fetch(`${API_BASE}/api/state/${encodeURIComponent(key)}`,{method:"PUT",headers:{"Content-Type":"application/json",...adminHeaders()},body:JSON.stringify({value})}).catch(()=>{});}
};
async function syncSharedState(){
  try { const r=await fetch(`${API_BASE}/api/state`); if(!r.ok)return; const data=await r.json(); for(const [key,value] of Object.entries(data)){ if(key.startsWith("cc_clean_")||key.startsWith("cc_saved_")){localStorage.setItem(key,JSON.stringify(value));} } renderDashboard(); }
  catch(e){ console.warn("ClassConnect backend not reachable; using local browser data.",e); }
}
if(window.location.protocol !== "file:"){ syncSharedState(); setInterval(syncSharedState,7000); }


async function uploadToBackend(file){
  const form = new FormData(); form.append("file", file);
  const response = await fetch(`${API_BASE}/api/upload`, { method: "POST", body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Upload failed");
  return data;
}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
function showScreen(id){["loginScreen","introScreen","dashboardScreen","subjectScreen"].forEach(s=>{if($(s))$(s).classList.toggle("hidden",s!==id)});window.scrollTo({top:0,behavior:"smooth"})}
function playIntro(done){
  showScreen("introScreen");
  const intro=$("introScreen");
  intro.classList.remove("play","exit");
  void intro.offsetWidth;
  intro.classList.add("play");
  // At the transition, reveal the dashboard underneath and fly the C into the DS Lab card.
  setTimeout(()=>{
    intro.classList.add("exit");
    const start=document.getElementById("introBigC").getBoundingClientRect();
    done();
    const target=document.querySelector('[data-subject="4"] .symbol');
    if(target){
      const end=target.getBoundingClientRect();
      const flyer=document.createElement("span"); flyer.className="flying-c"; flyer.textContent="C.";
      flyer.style.left=(start.left+start.width/2-35)+"px"; flyer.style.top=(start.top+start.height/2-35)+"px";
      document.body.appendChild(flyer);
      requestAnimationFrame(()=>{flyer.style.left=(end.left+end.width/2-18)+"px";flyer.style.top=(end.top+end.height/2-18)+"px";flyer.classList.add("fly");});
      setTimeout(()=>{flyer.remove();target.classList.add("c-landed");setTimeout(()=>target.classList.remove("c-landed"),1400)},780);
    }
    setTimeout(()=>{intro.classList.remove("play","exit")},650);
  },1900);
}
function getDoubts(){return storage.read("cc_clean_doubts",[])}
function getAssignments(){return storage.read("cc_clean_assignments",[])}
function getResources(){return storage.read("cc_clean_resources",[])}
function getSuggestions(){return storage.read("cc_clean_suggestions",[])}
function init(){
const remembered=sessionStorage.getItem("cc_usn");
if(remembered){$("changeUsn").classList.remove("hidden");renderDashboard();showScreen("dashboardScreen")}
$("loginForm").addEventListener("submit",e=>{e.preventDefault();const usn=$("usnInput").value.replace(/\s+/g,"").toUpperCase();const match=usn.match(/^1AY25IS(\d{3})$/);const number=match?Number(match[1]):0;if(number<114||number>169){$("loginError").textContent="Enter a class USN from 1AY25IS114 to 1AY25IS169.";$("usnInput").focus();return}sessionStorage.setItem("cc_usn",usn);$("loginError").textContent="";$("changeUsn").classList.remove("hidden");renderDashboard();playIntro(()=>showScreen("dashboardScreen"))});
$("changeUsn").addEventListener("click",()=>{sessionStorage.removeItem("cc_usn");$("usnInput").value="";showScreen("loginScreen")});
$("homeLink").addEventListener("click",e=>{e.preventDefault();renderDashboard();showScreen("dashboardScreen")});
let tickerPaused=false;
$("tickerPause").addEventListener("click",()=>{tickerPaused=!tickerPaused;$("tickerTrack").classList.toggle("paused",tickerPaused);$("tickerPause").textContent=tickerPaused?"▶":"Ⅱ";$("tickerPause").setAttribute("aria-label",tickerPaused?"Resume moving notifications":"Pause moving notifications")});
$("askDoubtBtn").addEventListener("click",()=>{$("doubtForm").classList.toggle("hidden")});
$("doubtSubject").innerHTML=subjects.map(s=>`<option value="${s.short}">${escapeHTML(s.short)}</option>`).join("");
$("doubtForm").addEventListener("submit",e=>{e.preventDefault();const text=$("doubtText").value.trim();if(!text)return;const list=getDoubts();list.push({id:Date.now(),subject:$("doubtSubject").value,text,createdAt:Date.now()});storage.write("cc_clean_doubts",list);$("doubtText").value="";$("doubtForm").classList.add("hidden");renderDashboard()});
$("backDashboard").addEventListener("click",()=>{renderDashboard();showScreen("dashboardScreen")});
$("backCategories").addEventListener("click",()=>{$("subjectContent").classList.add("hidden");$("categoryGrid").classList.remove("hidden")});
}
function renderDashboard(){
$("subjectGrid").innerHTML=subjects.map((s,i)=>`<button class="subject-card" data-subject="${i}"><span class="subject-index">0${i+1}</span><span class="symbol">${s.symbol}</span><b>${escapeHTML(s.name)}</b><small>${getResources().filter(r=>r.subject===s.short).length+getAssignments().filter(a=>a.subject===s.short).length} shared resources ↗</small></button>`).join("");
document.querySelectorAll("[data-subject]").forEach(b=>b.addEventListener("click",()=>openSubject(subjects[Number(b.dataset.subject)])));
const doubts=getDoubts().slice().reverse().slice(0,5);$("doubtCount").textContent=getDoubts().length;
$("doubtFeed").innerHTML=doubts.length?doubts.map(d=>`<article class="doubt-item"><div class="doubt-meta"><span>${escapeHTML(d.subject)}</span><span>·</span><span>Anonymous</span></div><h3>${escapeHTML(d.text)}</h3><div class="doubt-bottom"><small>${new Date(d.createdAt).toLocaleDateString()}</small><button class="text-btn" data-open-doubt="${escapeHTML(d.subject)}">Open subject ↗</button></div></article>`).join(""):'<div class="empty-state"><strong>No doubts yet.</strong>Be the first to ask something. You can post without showing your name or USN.</div>';
document.querySelectorAll("[data-open-doubt]").forEach(b=>b.addEventListener("click",()=>{const s=subjects.find(x=>x.short===b.dataset.openDoubt)||subjects[0];openSubject(s,"doubts")}));
const activity=getAssignments().filter(a=>a.kind==="solutions").slice().reverse().slice(0,4);
$("assignmentActivity").innerHTML=activity.length?activity.map(a=>`<div class="activity-row"><span class="activity-icon">✎</span><div><b>${escapeHTML(a.title)}</b><small>${escapeHTML(a.subject)} · Anonymous solution</small></div><button class="text-btn" data-open-assignment="${escapeHTML(a.subject)}">View ↗</button></div>`).join(""):'<div class="empty-state"><strong>No solutions shared yet.</strong>When classmates share solutions, recent activity will appear here.</div>';
document.querySelectorAll("[data-open-assignment]").forEach(b=>b.addEventListener("click",()=>{const s=subjects.find(x=>x.short===b.dataset.openAssignment)||subjects[0];openSubject(s,"assignments")}));
const pulse=[...getDoubts().slice(-5).map(d=>({time:d.createdAt,text:`New anonymous doubt in ${d.subject}`})),...getAssignments().filter(a=>a.kind==="solutions").slice(-5).map(a=>({time:a.createdAt,text:`A solution was shared in ${a.subject}`})),...storage.read("cc_clean_session_notices",[]).slice(-5).map(a=>({time:a.createdAt,text:a.text}))].sort((a,b)=>b.time-a.time);
const ticker=$("tickerTrack");ticker.innerHTML=(pulse.length?pulse.map(p=>`<span>✳ ${escapeHTML(p.text)}</span>`):[{text:"No new activity yet — be the first to ask a doubt or share a solution."},{text:"Every subject has its own connected anonymous doubt space."}]).map(p=>`<span>${escapeHTML(p.text)}</span>`).join('<b class="ticker-dot">•</b>');

}
function openSubject(subject,category){currentSubject=subject;currentCategory=category||"doubts";assignmentView="questions";currentModule="Module 1";$("subjectSymbol").textContent=subject.symbol;$("subjectCode").textContent="SUBJECT SPACE / "+subject.short.toUpperCase();$("subjectTitle").textContent=subject.short;$("subjectDescription").textContent=subject.desc;$("categoryGrid").innerHTML=[...categories.filter(c=>c.id!=="labprogramming"),...(subject.short==="Java"?[{id:"labprogramming",name:"Lab Programming",icon:"{;}",desc:"Java lab programs, solutions and practice files."}]:[])].map(c=>`<button class="category-card" data-category="${c.id}"><span class="cat-icon">${c.icon}</span><b>${c.name}</b><p>${c.desc}</p></button>`).join("");document.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>openCategory(b.dataset.category)));showScreen("subjectScreen");if(category)openCategory(category)}
function openCategory(id){currentCategory=id;const cat=categories.find(c=>c.id===id)||(id==="labprogramming"?{id:"labprogramming",name:"Lab Programming",icon:"{;}",desc:"Java lab programs, solutions and practice files."}:null);if(!cat){console.warn("Unknown category:",id);return}$("categoryGrid").classList.add("hidden");$("subjectContent").classList.remove("hidden");$("contentEyebrow").textContent=currentSubject.short.toUpperCase()+" / "+cat.name.toUpperCase();$("contentTitle").textContent=cat.name;$("contentDescription").textContent=cat.desc;renderCategoryBody();$("subjectContent").scrollIntoView({behavior:"smooth",block:"start"})}
function renderCategoryBody(){
const body=$("categoryBody");
if(currentCategory==="doubts"){
body.innerHTML=`<div class="session-invite"><div><span class="eyebrow">LEARN TOGETHER · STAY ANONYMOUS</span><h3>Know the answer? Start a teaching session.</h3><p>Classmates can join as listeners. Use the whiteboard or show an image while explaining.</p></div><button id="startSessionBtn" class="solid-btn">＋ Start a session</button></div>
<div id="sessionPanel" class="session-panel hidden"><div class="session-head"><div><span class="live-dot"></span><b id="sessionTitle">Anonymous teaching session</b><small id="sessionStatus">Session is running in this browser demo</small></div><button id="endSessionBtn" class="outline-btn">End session</button></div>
<div class="session-tools"><button id="joinSessionBtn" class="outline-btn">♡ Join as listener</button><label class="outline-btn image-pick">▧ Show image<input id="sessionImageInput" type="file" accept="image/*" hidden></label><label class="pen-color-control">Pen colour <input id="penColorInput" type="color" value="#17251a" aria-label="Pen colour"></label><label class="pen-width-control">Pen size <input id="penWidthInput" type="range" min="2" max="14" value="4"></label><button id="eraserBtn" class="outline-btn" aria-pressed="false">Partial eraser</button><button id="clearBoardBtn" class="outline-btn">Clear board</button><button id="exportBoardPng" class="outline-btn">↓ Save board image</button><button id="exportBoardPdf" class="outline-btn">↓ Save board PDF</button><button id="recordBoardBtn" class="outline-btn">● Record board</button><button id="stopRecordBtn" class="outline-btn hidden">Stop recording</button><label class="anonymous-toggle"><input id="muteListenersDefault" type="checkbox" checked> Mute listeners by default</label><label class="anonymous-toggle"><input id="cameraOffDefault" type="checkbox" checked> Cameras off by default</label><span id="recordingIndicator" class="recording-indicator hidden">● RECORDING</span></div>
<div class="whiteboard-wrap"><canvas id="teachingBoard" width="1200" height="560" aria-label="Teaching whiteboard"></canvas><div id="sharedImagePreview" class="shared-image-preview hidden"></div></div><div class="recordings-area"><div class="recordings-heading"><b>Saved explanations & recordings</b><span>Saved in this browser</span></div><div id="recordingsList" class="recordings-list"><p class="muted-note">No recordings yet.</p></div></div><p class="upload-note">Recording captures the whiteboard drawing only (not voice or other students). This demo saves recordings in the current browser; shared recordings and live whiteboard syncing require a backend.</p></div>
<form id="subjectDoubtForm" class="inline-form"><label for="subjectDoubtText">POST AN ANONYMOUS DOUBT</label><textarea id="subjectDoubtText" rows="3" maxlength="700" placeholder="What do you want to understand?" required></textarea><div class="form-actions"><span>Your name and USN are not displayed.</span><button class="solid-btn">Post doubt ↗</button></div></form><div id="subjectDoubtList"></div>`;
$("subjectDoubtForm").addEventListener("submit",e=>{e.preventDefault();const text=$("subjectDoubtText").value.trim();if(!text)return;const list=getDoubts();list.push({id:Date.now(),subject:currentSubject.short,text,createdAt:Date.now()});storage.write("cc_clean_doubts",list);renderCategoryBody();renderDashboard()});
const list=getDoubts().filter(d=>d.subject===currentSubject.short).slice().reverse();
$("subjectDoubtList").innerHTML=list.length?list.map(d=>{
 const answers=Array.isArray(d.answers)?d.answers:[];
 return `<article class="doubt-item"><div class="doubt-meta">ANONYMOUS · ${new Date(d.createdAt).toLocaleDateString()}</div><h3>${escapeHTML(d.text)}</h3>
 <div class="doubt-answers">${answers.length?answers.map(a=>`<div class="doubt-answer"><div class="doubt-meta">ANONYMOUS ANSWER · ${new Date(a.createdAt||Date.now()).toLocaleDateString()}</div><p>${escapeHTML(a.text)}</p></div>`).join(""):'<p class="muted-note">No answers yet. Help a classmate by sharing an explanation.</p>'}</div>
 <form class="answer-form" data-answer-form="${d.id}"><label for="answer-${d.id}">WRITE AN ANONYMOUS ANSWER</label><textarea id="answer-${d.id}" name="answer" rows="2" maxlength="1200" placeholder="Explain it step by step…" required></textarea><button class="outline-btn" type="submit">Post answer ↗</button></form>
 <button class="text-btn" data-answer-doubt="${d.id}">Start a session to explain ↗</button></article>`;
}).join(""):'<div class="empty-state"><strong>No doubts in this subject yet.</strong>Start the conversation anonymously.</div>';
document.querySelectorAll('[data-answer-form]').forEach(form=>form.addEventListener('submit',e=>{
 e.preventDefault();const text=new FormData(form).get('answer')?.toString().trim();if(!text)return;
 const id=Number(form.dataset.answerForm);const all=getDoubts();const target=all.find(d=>Number(d.id)===id);if(!target)return;
 if(!Array.isArray(target.answers))target.answers=[];target.answers.push({id:Date.now(),text,createdAt:Date.now()});storage.write('cc_clean_doubts',all);renderCategoryBody();renderDashboard();
}));
const startBtn=$("startSessionBtn");startBtn.addEventListener("click",()=>{const panel=$("sessionPanel");panel.classList.remove("hidden");$("sessionStatus").textContent="LIVE · Anonymous host";startBtn.textContent="Session started";startBtn.disabled=true;const notices=storage.read("cc_clean_session_notices",[]);notices.push({id:Date.now(),subject:currentSubject.short,text:`An anonymous teaching session started in ${currentSubject.short}`,createdAt:Date.now()});storage.write("cc_clean_session_notices",notices.slice(-12));renderDashboard();initBoard();panel.scrollIntoView({behavior:"smooth",block:"start"})});
$("endSessionBtn").addEventListener("click",()=>{$("sessionPanel").classList.add("hidden");startBtn.disabled=false;startBtn.textContent="＋ Start a session"});
$("joinSessionBtn").addEventListener("click",()=>{ $("sessionStatus").textContent="You joined as a listener in this browser demo."; $("joinSessionBtn").textContent="✓ Joined as listener"; });
$("clearBoardBtn").addEventListener("click",()=>{const c=$("teachingBoard"),ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);drawBoardGrid(ctx,c)});
let boardRecorder=null, boardChunks=[];
$("recordBoardBtn").addEventListener("click",()=>{const c=$("teachingBoard");if(!c.captureStream||!window.MediaRecorder){alert("This browser does not support board recording.");return}try{boardChunks=[];const stream=c.captureStream(15);boardRecorder=new MediaRecorder(stream,{mimeType:MediaRecorder.isTypeSupported("video/webm;codecs=vp9")?"video/webm;codecs=vp9":"video/webm"});boardRecorder.ondataavailable=e=>{if(e.data&&e.data.size)boardChunks.push(e.data)};boardRecorder.onstop=()=>{const blob=new Blob(boardChunks,{type:"video/webm"});const url=URL.createObjectURL(blob);const item=document.createElement("div");item.className="recording-item";const video=document.createElement("video");video.controls=true;video.src=url;video.setAttribute("aria-label","Whiteboard session recording");const link=document.createElement("a");link.href=url;link.download=`classconnect-${currentSubject.short.replace(/[^a-z0-9]+/gi,"-").toLowerCase()}-${new Date().toISOString().slice(0,16).replace(/:/g,"-")}.webm`;link.textContent="Download recording";item.append(video,link);const list=$("recordingsList");if(list.querySelector(".muted-note"))list.innerHTML="";list.prepend(item)};boardRecorder.start();$("recordBoardBtn").classList.add("hidden");$("stopRecordBtn").classList.remove("hidden");$("sessionStatus").textContent="Recording whiteboard locally"}catch(err){alert("Could not start recording in this browser. Try opening through Live Server.")}});
$("stopRecordBtn").addEventListener("click",()=>{if(boardRecorder&&boardRecorder.state!=="inactive")boardRecorder.stop();$("stopRecordBtn").classList.add("hidden");$("recordBoardBtn").classList.remove("hidden");$("sessionStatus").textContent="Recording saved in this browser"});
$("sessionImageInput").addEventListener("change",e=>{const file=e.target.files[0];if(!file)return;const url=URL.createObjectURL(file);const preview=$("sharedImagePreview");preview.innerHTML=`<img src="${url}" alt="Image shared for teaching"><button id="removeSharedImage" class="outline-btn">Remove image</button>`;preview.classList.remove("hidden");$("removeSharedImage").addEventListener("click",()=>{preview.classList.add("hidden");preview.innerHTML="";URL.revokeObjectURL(url)})});
document.querySelectorAll("[data-answer-doubt]").forEach(b=>b.addEventListener("click",()=>{$("sessionPanel").classList.remove("hidden");$("sessionStatus").textContent="Ready to explain an anonymous doubt";$("startSessionBtn").click()}));
function drawBoardGrid(ctx,c){ctx.fillStyle="#f7f8f3";ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle="#e4e8df";ctx.lineWidth=1;for(let x=0;x<c.width;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,c.height);ctx.stroke()}for(let y=0;y<c.height;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(c.width,y);ctx.stroke()}}
function initBoard(){const c=$("teachingBoard");if(c.dataset.ready)return;c.dataset.ready="1";const ctx=c.getContext("2d");drawBoardGrid(ctx,c);let drawing=false;const eraser=$("eraserBtn");eraser.addEventListener("click",()=>{const on=eraser.getAttribute("aria-pressed")!=="true";eraser.setAttribute("aria-pressed",String(on));eraser.classList.toggle("active",on);eraser.textContent=on?"✕ Eraser on":"Partial eraser";c.style.cursor=on?"cell":"crosshair"});function pos(e){const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}}c.addEventListener("pointerdown",e=>{drawing=true;c.setPointerCapture(e.pointerId);const p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y)});c.addEventListener("pointermove",e=>{if(!drawing)return;const p=pos(e);ctx.save();ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=Number($("penWidthInput").value)*(eraser.getAttribute("aria-pressed")==="true"?5:1);if(eraser.getAttribute("aria-pressed")==="true"){ctx.globalCompositeOperation="destination-out";ctx.strokeStyle="rgba(0,0,0,1)"}else{ctx.globalCompositeOperation="source-over";ctx.strokeStyle=$("penColorInput").value}ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore()});["pointerup","pointercancel","pointerleave"].forEach(ev=>c.addEventListener(ev,()=>drawing=false))}
return}
if(currentCategory==="assignments"){body.innerHTML=`<div class="assignment-switch"><button class="assignment-switch-btn ${assignmentView==="questions"?"active":""}" data-assignment-view="questions">ASSIGNMENT QUESTIONS<span>Admin-published files</span></button><button class="assignment-switch-btn ${assignmentView==="solutions"?"active":""}" data-assignment-view="solutions">COMMUNITY SOLUTIONS<span>Instant anonymous sharing</span></button></div><p class="assignment-intro" id="assignmentIntro"></p><div id="assignmentItems"></div><form id="assignmentUploadForm" class="upload-form hidden"><label for="assignmentTitle">QUESTION TITLE</label><input id="assignmentTitle" maxlength="100" placeholder="e.g. Java Assignment 01 — Inheritance" required><label for="assignmentFile">SELECT QUESTION FILE</label><input id="assignmentFile" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" required><button class="solid-btn">ADD QUESTION TO THIS BROWSER ↗</button><p class="upload-note">Demo only: question listing is local to this browser. Admin-only publishing requires a secure backend.</p></form><form id="solutionUploadForm" class="upload-form hidden"><label for="solutionTitle">SOLUTION TITLE</label><input id="solutionTitle" maxlength="100" placeholder="e.g. Solution 1 — explanation" required><label for="solutionFile">SELECT SOLUTION FILE</label><input id="solutionFile" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt" required><button class="solid-btn">PUBLISH ANONYMOUS SOLUTION ↗</button><p class="upload-note">Instant in this demo browser. Real shared uploads need a backend and shared file storage.</p></form>`;body.insertAdjacentHTML("afterbegin",moduleTabs());bindModuleTabs();document.querySelectorAll("[data-assignment-view]").forEach(b=>b.addEventListener("click",()=>{assignmentView=b.dataset.assignmentView;renderCategoryBody()}));$("assignmentUploadForm").addEventListener("submit",async e=>{e.preventDefault();const file=$("assignmentFile").files[0];if(!file)return;if(file.size>10*1024*1024){alert("Please choose a file under 10 MB.");return}try{const uploaded=await uploadToBackend(file);const list=getAssignments();list.push({id:Date.now(),subject:currentSubject.short,kind:"questions",module:currentModule,title:$("assignmentTitle").value.trim(),fileName:uploaded.fileName,size:uploaded.size,url:uploaded.url,createdAt:Date.now()});storage.write("cc_clean_assignments",list);renderCategoryBody();renderDashboard()}catch(err){alert("Upload failed: "+err.message)}});$("solutionUploadForm").addEventListener("submit",async e=>{e.preventDefault();const file=$("solutionFile").files[0];if(!file)return;if(file.size>10*1024*1024){alert("Please choose a file under 10 MB.");return}try{const uploaded=await uploadToBackend(file);const list=getAssignments();list.push({id:Date.now(),subject:currentSubject.short,kind:"solutions",module:currentModule,title:$("solutionTitle").value.trim(),fileName:uploaded.fileName,size:uploaded.size,url:uploaded.url,createdAt:Date.now()});storage.write("cc_clean_assignments",list);renderCategoryBody();renderDashboard()}catch(err){alert("Upload failed: "+err.message)}});const items=getAssignments().filter(a=>a.subject===currentSubject.short&&a.kind===assignmentView&&itemModule(a)===currentModule).slice().reverse();$("assignmentIntro").textContent=assignmentView==="questions"?(isAdmin()?"Official assignment questions are kept separate from student solutions.":"Official questions are published by an administrator. Students can view questions and submit anonymous solutions."):"Anyone can contribute a solution anonymously. New entries appear immediately."; $("assignmentUploadForm").classList.toggle("hidden",assignmentView!=="questions"||!isAdmin());$("solutionUploadForm").classList.toggle("hidden",assignmentView!=="solutions");$("assignmentItems").innerHTML=items.length?items.map(a=>`<div class="resource-row"><span class="file-icon">${a.kind==="questions"?"Q":"↗"}</span><div class="resource-info"><b>${escapeHTML(a.title||a.fileName)}</b><small>${escapeHTML(itemModule(a))} · ${escapeHTML(a.fileName)} · Anonymous contribution · ${new Date(a.createdAt).toLocaleDateString()}</small></div>${a.url?`<a class="download-btn" href="${escapeHTML(a.url)}" target="_blank" rel="noopener">Open file</a>`:""}<span class="tag">${a.kind==="questions"?"QUESTION":"SOLUTION"}</span></div>`).join(""):'<div class="empty-state"><strong>'+ (assignmentView==="questions"?"No assignment questions added yet.":"No solutions shared yet.")+'</strong>'+(assignmentView==="questions"?"The admin can add the official question file here.":"Be the first to contribute a solution.")+'</div>';return}
if(currentCategory==="textbooks"||currentCategory==="labprogramming"||currentCategory==="papers"){
const isTextbook=currentCategory==="textbooks";
const isPaper=currentCategory==="papers";
const sectionLabel=isTextbook?"Complete textbook":isPaper?"Previous year question papers":"Java lab programs";
const uploadLabel=isTextbook?"TEXTBOOK":isPaper?"QUESTION PAPER":"LAB FILE";
const resources=getResources().filter(r=>r.subject===currentSubject.short&&r.category===currentCategory).slice().reverse();
body.innerHTML=`${isAdmin()?"":'<p class="upload-note">Files published by the class administrator appear here.</p>'}<div class="inline-form ${isAdmin()?"":"hidden"}"><label for="resourceTitle">${isTextbook?"TEXTBOOK TITLE":isPaper?"QUESTION PAPER TITLE":"PROGRAM / LAB FILE TITLE"}</label><input id="resourceTitle" placeholder="${isTextbook?"e.g. Complete Java textbook":isPaper?"e.g. 2025 question paper":"e.g. Experiment 01 — Basic programs"}" maxlength="120"><label for="resourceFile">UPLOAD FILE (MAX 10 MB)</label><input id="resourceFile" type="file" accept="${isTextbook||isPaper?".pdf,.png,.jpg,.jpeg":".pdf,.txt,.doc,.docx,.c,.cpp,.java,.zip"}"><button id="resourceAdd" class="solid-btn">UPLOAD ${uploadLabel} ↗</button><p class="upload-note">${sectionLabel} are listed together. No module divisions. Only the administrator can upload.</p></div><div id="resourceItems"></div>`;
$("resourceAdd").addEventListener("click",async()=>{const file=$("resourceFile").files[0],title=$("resourceTitle").value.trim();if(!file){alert("Choose a file first.");return}if(file.size>10*1024*1024){alert("Please choose a file under 10 MB.");return}try{const uploaded=await uploadToBackend(file);const list=getResources();list.push({id:Date.now(),subject:currentSubject.short,category:currentCategory,module:isTextbook?"Complete textbook":isPaper?"Question papers":"Lab programs",title:title||file.name,fileName:uploaded.fileName,size:uploaded.size,url:uploaded.url,createdAt:Date.now()});storage.write("cc_clean_resources",list);renderCategoryBody();renderDashboard()}catch(err){alert("Upload failed: "+err.message)}});
$("resourceItems").innerHTML=resources.length?resources.map(r=>`<div class="resource-row"><span class="file-icon">${isTextbook?"PDF":isPaper?"PAPER":"JAVA"}</span><div class="resource-info"><b>${escapeHTML(r.title||r.fileName)}</b><small>${escapeHTML(r.fileName)} · ${new Date(r.createdAt||Date.now()).toLocaleDateString()}</small></div>${r.url?`<a class="download-btn" href="${escapeHTML(r.url)}" target="_blank" rel="noopener">View / Download</a>`:""}</div>`).join(""):'<div class="empty-state"><strong>No files added yet.</strong>The administrator can publish files here.</div>';
return;
}
if(currentCategory==="suggestions"){
const suggestions=getSuggestions().filter(s=>s.subject===currentSubject.short&&itemModule(s)===currentModule).slice().reverse();
body.innerHTML=`<div class="suggestion-intro"><span class="eyebrow">COMMUNITY CONTRIBUTIONS</span><h3>Suggest a resource for this subject</h3><p>Submit a useful PDF, PPT, question paper or note. It stays pending until a reviewer approves it.</p></div>
<form id="suggestionForm" class="upload-form">
<label for="suggestionTitle">RESOURCE TITLE</label><input id="suggestionTitle" maxlength="100" placeholder="e.g. Module 3 important questions" required>
<label for="suggestionType">PUBLISH UNDER</label><select id="suggestionType"><option value="materials">Materials</option><option value="ppts">PPTs</option><option value="papers">Previous Year Question Papers</option><option value="epv">EPV</option></select>
<label for="suggestionFile">CHOOSE FILE (MAX 10 MB)</label><input id="suggestionFile" type="file" accept=".pdf,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt" required>
<button class="solid-btn" type="submit">SEND FOR REVIEW ↗</button>
<p class="upload-note">Anonymous suggestion. Your name and USN are not shown in this section.</p></form>
<div class="review-heading"><div><span class="eyebrow">REVIEW QUEUE</span><h3>Pending suggestions</h3></div><span class="tag">${suggestions.filter(s=>s.status!=="approved").length} pending</span></div>
<div id="suggestionItems">${suggestions.length?suggestions.map(s=>`<div class="resource-row"><span class="file-icon">✦</span><div class="resource-info"><b>${escapeHTML(s.title||s.fileName)}</b><small>${escapeHTML(s.fileName)} · ${escapeHTML(itemModule(s))} · Suggested for ${escapeHTML(s.category)} · ${new Date(s.createdAt).toLocaleDateString()}</small></div>${s.url?`<a class="download-btn" href="${escapeHTML(s.url)}" target="_blank" rel="noopener">Review file</a>`:""}<span class="tag">${escapeHTML(s.status||"pending").toUpperCase()}</span>${isAdmin()&&s.status!=="approved"?`<button class="outline-btn" data-approve-suggestion="${s.id}">Approve</button><button class="text-btn" data-reject-suggestion="${s.id}">Reject</button>`:""}</div>`).join(""):'<div class="empty-state"><strong>No suggestions yet.</strong>Classmates can submit a useful resource for review.</div>'}</div>
<p class="upload-note">${isAdmin()?"Admin mode is active. Approve publishes this file to the selected subject; Reject removes the pending suggestion.":"Review controls are visible only to an administrator. Use Admin access in the top bar to sign in."}</p>`;body.insertAdjacentHTML("afterbegin",moduleTabs());bindModuleTabs();
$("suggestionForm").addEventListener("submit",async e=>{e.preventDefault();const file=$("suggestionFile").files[0];if(!file)return;if(file.size>10*1024*1024){alert("Please choose a file under 10 MB.");return}try{const uploaded=await uploadToBackend(file);const all=getSuggestions();all.push({id:Date.now(),subject:currentSubject.short,category:$("suggestionType").value,module:currentModule,title:$("suggestionTitle").value.trim(),fileName:uploaded.fileName,size:uploaded.size,url:uploaded.url,status:"pending",createdAt:Date.now()});storage.write("cc_clean_suggestions",all);renderCategoryBody();renderDashboard()}catch(err){alert("Upload failed: "+err.message)}});
document.querySelectorAll("[data-approve-suggestion]").forEach(b=>b.addEventListener("click",async()=>{try{await adminRequest(`/api/admin/suggestions/${encodeURIComponent(b.dataset.approveSuggestion)}/approve`);await syncSharedState();renderCategoryBody();renderDashboard()}catch(err){alert(err.message)}}));
document.querySelectorAll("[data-reject-suggestion]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("Reject and remove this suggestion from the review list?"))return;try{await adminRequest(`/api/admin/suggestions/${encodeURIComponent(b.dataset.rejectSuggestion)}/reject`);await syncSharedState();renderCategoryBody();renderDashboard()}catch(err){alert(err.message)}}));
return;
}
const resources=getResources().filter(r=>r.subject===currentSubject.short&&r.category===currentCategory&&itemModule(r)===currentModule).slice().reverse();
body.innerHTML=`${isAdmin()?"":'<p class="upload-note">Only an administrator can publish directly here. Students can use “Suggest a resource” for review.</p>'}<div class="inline-form ${isAdmin()?"":"hidden"}"><label for="resourceTitle">RESOURCE TITLE</label><input id="resourceTitle" placeholder="Title of the resource" maxlength="100"><label for="resourceFile">CHOOSE FILE</label><input id="resourceFile" type="file" accept=".pdf,.ppt,.pptx,.png,.jpg,.jpeg,.doc,.docx,.txt"><button id="resourceAdd" class="solid-btn">PUBLISH RESOURCE ↗</button><p class="upload-note">Published resources are shared with the class.</p></div><div id="resourceItems"></div>`;body.insertAdjacentHTML("afterbegin",moduleTabs());bindModuleTabs();
$("resourceAdd").addEventListener("click",async()=>{const file=$("resourceFile").files[0],title=$("resourceTitle").value.trim();if(!file){alert("Choose a file first.");return}if(file.size>10*1024*1024){alert("Please choose a file under 10 MB.");return}try{const uploaded=await uploadToBackend(file);const list=getResources();list.push({id:Date.now(),subject:currentSubject.short,category:currentCategory,module:currentModule,title:title||file.name,fileName:uploaded.fileName,size:uploaded.size,url:uploaded.url,createdAt:Date.now()});storage.write("cc_clean_resources",list);renderCategoryBody();renderDashboard()}catch(err){alert("Upload failed: "+err.message)}});
$("resourceItems").innerHTML=resources.length?resources.map(r=>`<div class="resource-row"><span class="file-icon">${escapeHTML((r.fileName.split(".").pop()||"FILE").toUpperCase().slice(0,4))}</span><div class="resource-info"><b>${escapeHTML(r.title)}</b><small>${escapeHTML(itemModule(r))} · ${escapeHTML(r.fileName)} · ${new Date(r.createdAt||Date.now()).toLocaleDateString()} · Class resource</small></div>${r.url?`<a class="download-btn" href="${escapeHTML(r.url)}" target="_blank" rel="noopener">Open file</a>`:""}</div>`).join(""):'<div class="empty-state"><strong>No resources added yet.</strong>Resources will appear here when shared.</div>';
}

// ClassConnect V12 feature enhancements (local-browser prototype)
function addClassPulse(text, type="activity"){
 const notices=storage.read("cc_clean_session_notices",[]);notices.push({id:Date.now(),text,subject:currentSubject?.short||"Class",type,createdAt:Date.now()});storage.write("cc_clean_session_notices",notices.slice(-40));
}
function saveExplanationRecord(record){const arr=storage.read("cc_saved_explanations",[]);if(!arr.some(x=>x.id===record.id)){arr.unshift(record);storage.write("cc_saved_explanations",arr.slice(0,50));}}
const lowDataButton=$("lowDataToggle");
if(lowDataButton){const low=localStorage.getItem("cc_low_data")==="1";document.body.classList.toggle("low-data",low);lowDataButton.setAttribute("aria-pressed",String(low));lowDataButton.textContent=`Low-data mode: ${low?"On":"Off"}`;lowDataButton.addEventListener("click",()=>{const next=!document.body.classList.contains("low-data");document.body.classList.toggle("low-data",next);localStorage.setItem("cc_low_data",next?"1":"0");lowDataButton.setAttribute("aria-pressed",String(next));lowDataButton.textContent=`Low-data mode: ${next?"On":"Off"}`;});}
// Ensure the doubts -> session -> saved explanation workflow adds a persistent local session record.
const originalRenderCategoryBody=renderCategoryBody;
renderCategoryBody=function(){originalRenderCategoryBody();if(currentCategory!=="doubts")return;
 const startBtn=$("startSessionBtn");if(startBtn&&!startBtn.dataset.v12){startBtn.dataset.v12="1";startBtn.addEventListener("click",()=>{const active=storage.read("cc_active_teaching_session",null);if(!active||active.subject!==currentSubject.short){const session={id:Date.now(),subject:currentSubject.short,title:`Anonymous explanation — ${currentSubject.short}`,startedAt:Date.now(),status:"live",topic:"Student explanation"};storage.write("cc_active_teaching_session",session);addClassPulse(`LIVE anonymous teaching session in ${currentSubject.short}`,"live");}},{once:false});}
 const panel=$("sessionPanel");if(!panel||panel.dataset.v12)return;panel.dataset.v12="1";
 const join=$("joinSessionBtn");if(join)join.addEventListener("click",()=>{const mute=$("muteListenersDefault")?.checked!==false;const camOff=$("cameraOffDefault")?.checked!==false;const privacy=$("sessionPrivacyStatus");if(privacy)privacy.textContent=`Privacy defaults: microphones ${mute?"muted":"allowed"}; cameras ${camOff?"off":"allowed"}. This demo does not connect real devices.`;});
 const png=$("exportBoardPng");if(png)png.addEventListener("click",()=>{const c=$("teachingBoard");if(!c)return;const a=document.createElement("a");a.href=c.toDataURL("image/png");a.download=`classconnect-board-${Date.now()}.png`;a.click();});
 const pdf=$("exportBoardPdf");if(pdf)pdf.addEventListener("click",()=>{const c=$("teachingBoard");if(!c)return;const data=c.toDataURL("image/png");const w=window.open("","_blank");if(!w){alert("Allow pop-ups to export the board as PDF.");return;}w.document.write(`<html><head><title>ClassConnect Whiteboard</title><style>@page{size:A4 landscape;margin:10mm}body{font-family:Arial;padding:0}h2{font-size:16px}img{width:100%;height:auto}</style></head><body><h2>ClassConnect — ${escapeHTML(currentSubject.short)} whiteboard</h2><img src="${data}"><script>window.onload=()=>{window.print()}<\/script></body></html>`);w.document.close();});
 const status=$("sessionStatus");if(status&&!$("sessionPrivacyStatus")){const note=document.createElement("small");note.id="sessionPrivacyStatus";note.className="privacy-status";note.textContent="Privacy defaults: participant microphones muted and cameras off. Live device controls require backend integration.";status.parentElement.appendChild(note);}
 const saved=storage.read("cc_saved_explanations",[]).filter(x=>x.subject===currentSubject.short);let library=$("savedExplanationLibrary");if(!library){library=document.createElement("section");library.id="savedExplanationLibrary";library.className="recordings-area";panel.after(library);}library.innerHTML=`<div class="recordings-heading"><b>Saved explanations</b><span>Local session history · ${saved.length}</span></div>`+(saved.length?saved.map(x=>`<div class="resource-row"><span class="file-icon">▶</span><div class="resource-info"><b>${escapeHTML(x.title||("Anonymous explanation — "+x.subject))}</b><small>${new Date(x.startedAt||x.createdAt||Date.now()).toLocaleString()} · ${escapeHTML(x.status||"saved")}</small></div></div>`).join(""):'<p class="muted-note">Ended teaching sessions will appear here as saved session records. Live audio/video recordings need a connected backend.</p>');
 const oldStop=$("endSessionBtn");if(oldStop&&!oldStop.dataset.v12){oldStop.dataset.v12="1";oldStop.addEventListener("click",()=>{const active=storage.read("cc_active_teaching_session",null);if(active){active.status="ended";active.endedAt=Date.now();saveExplanationRecord(active);storage.write("cc_active_teaching_session",null);addClassPulse(`Saved explanation available in ${currentSubject.short}`,"saved");renderDashboard();}}, {once:false});}
};
// Recording indicator and saved-session metadata. Actual recording remains board-only in this prototype.
const originalRecordSetupMarker=true;
const observer=new MutationObserver(()=>{const btn=$("stopRecordBtn"),indicator=$("recordingIndicator");if(btn&&indicator){const active=!btn.classList.contains("hidden");indicator.classList.toggle("hidden",!active);if(active)indicator.textContent="● RECORDING — BOARD ONLY";}});
observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});

// V20: visible in-page admin sign-in (avoids browser prompt blockers).
const adminButton=$("adminAccess");
if(adminButton){
 const paintAdminButton=()=>{adminButton.textContent=isAdmin()?"Admin: signed in · Log out":"Admin access";};
 paintAdminButton();
 function closeAdminDialog(){document.getElementById("ccAdminDialog")?.remove();}
 function openAdminDialog(){
  closeAdminDialog();
  const overlay=document.createElement("div"); overlay.id="ccAdminDialog"; overlay.className="cc-admin-overlay";
  overlay.innerHTML=`<section class="cc-admin-dialog" role="dialog" aria-modal="true" aria-labelledby="ccAdminTitle"><button type="button" class="cc-admin-close" aria-label="Close">×</button><div class="eyebrow">CLASSCONNECT CONTROL</div><h2 id="ccAdminTitle">Administrator access</h2><p>Students still enter with USN only. This separate password is only for the class administrator.</p><form id="ccAdminForm"><label for="ccAdminPassword">ADMIN PASSWORD</label><input id="ccAdminPassword" type="password" autocomplete="current-password" required placeholder="Enter admin password"><button class="solid-btn" type="submit">UNLOCK ADMIN PANEL ↗</button><div id="ccAdminMessage" class="cc-admin-message" role="status"></div></form></section>`;
  document.body.appendChild(overlay);
  overlay.querySelector(".cc-admin-close").addEventListener("click",closeAdminDialog);
  overlay.addEventListener("click",e=>{if(e.target===overlay)closeAdminDialog()});
  overlay.querySelector("#ccAdminPassword").focus();
  overlay.querySelector("#ccAdminForm").addEventListener("submit",async e=>{
   e.preventDefault(); const button=overlay.querySelector("button[type=submit]"); const message=overlay.querySelector("#ccAdminMessage");
   button.disabled=true; button.textContent="CHECKING…"; message.textContent="";
   try{const r=await fetch(`${API_BASE}/api/admin/login`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:overlay.querySelector("#ccAdminPassword").value})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||`Admin sign-in failed (${r.status})`);sessionStorage.setItem("cc_admin_token",d.token);paintAdminButton();closeAdminDialog();alert("Admin access enabled for this browser session.");if(currentCategory==="suggestions")renderCategoryBody();else if(currentCategory==="materials"||currentCategory==="ppts"||currentCategory==="papers"||currentCategory==="epv"||currentCategory==="assignments")renderCategoryBody();
   }catch(err){message.textContent=err.message;button.disabled=false;button.textContent="UNLOCK ADMIN PANEL ↗";}
  });
 }
 adminButton.addEventListener("click",async()=>{
  if(isAdmin()){try{await adminRequest("/api/admin/logout")}catch{}sessionStorage.removeItem("cc_admin_token");paintAdminButton();if(currentCategory==="suggestions"||currentCategory==="materials"||currentCategory==="ppts"||currentCategory==="papers"||currentCategory==="epv"||currentCategory==="assignments")renderCategoryBody();return;}
  openAdminDialog();
 });
}

init();