const KEY="myday.reminders.v1";
const $=id=>document.getElementById(id);
const categories=["Personal","School","Work","Health"];
let tasks=JSON.parse(localStorage.getItem(KEY)||"[]");
let activeTab="today";
const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const fmtDate=s=>new Date(s+"T12:00:00").toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
function save(){localStorage.setItem(KEY,JSON.stringify(tasks));render()}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){
 $("todoCount").textContent=tasks.filter(t=>!t.done).length;
 $("doneCount").textContent=tasks.filter(t=>t.done).length;
 $("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
 document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===activeTab));
 const main=$("main");
 if(activeTab==="categories"){
  main.innerHTML='<h3 class="section-title">Your categories</h3>'+categories.map(c=>`<div class="category"><strong>${c}</strong><span>${tasks.filter(t=>t.category===c).length} reminders</span></div>`).join("");
  return;
 }
 const list=tasks.filter(t=>activeTab==="upcoming"?t.date>=todayISO():t.date===todayISO()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 main.innerHTML=`<h3 class="section-title">${activeTab==="today"?"Today's reminders":"Upcoming reminders"}</h3>`+(list.length?list.map(t=>`<div class="task ${t.done?"done":""}"><input class="check" type="checkbox" data-check="${t.id}" ${t.done?"checked":""}><div class="task-info"><div class="task-name">${esc(t.title)}</div><div class="meta">${esc(t.category)} · ${fmtDate(t.date)} · ${esc(t.time)}${t.note?" · "+esc(t.note):""}</div></div><span class="pill">${t.repeat==="none"?"Once":esc(t.repeat)}</span><button class="delete" data-delete="${t.id}" aria-label="Delete">×</button></div>`).join(""):'<div class="empty">Nothing scheduled here.<br>Enjoy the breathing room.</div>');
 main.querySelectorAll("[data-check]").forEach(el=>el.addEventListener("change",()=>{const t=tasks.find(x=>x.id===el.dataset.check);if(!t)return;t.done=el.checked;if(t.done&&t.repeat!=="none"){const d=new Date(t.date+"T12:00:00");if(t.repeat==="daily")d.setDate(d.getDate()+1);if(t.repeat==="weekly")d.setDate(d.getDate()+7);if(t.repeat==="monthly")d.setMonth(d.getMonth()+1);tasks.push({...t,id:crypto.randomUUID(),date:d.toISOString().slice(0,10),done:false})}save()}));
 main.querySelectorAll("[data-delete]").forEach(el=>el.addEventListener("click",()=>{tasks=tasks.filter(t=>t.id!==el.dataset.delete);save()}));
}
function openModal(){ $("taskDate").value=todayISO();$("taskTime").value="09:00";$("modalBackdrop").classList.remove("hidden");$("taskTitle").focus()}
$("addBtn").addEventListener("click",openModal);
$("closeModal").addEventListener("click",()=>$("modalBackdrop").classList.add("hidden"));
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))$("modalBackdrop").classList.add("hidden")});
$("reminderForm").addEventListener("submit",e=>{e.preventDefault();tasks.push({id:crypto.randomUUID(),title:$("taskTitle").value.trim(),category:$("taskCategory").value,repeat:$("taskRepeat").value,date:$("taskDate").value,time:$("taskTime").value,note:$("taskNote").value.trim(),done:false,notified:false});save();$("reminderForm").reset();$("modalBackdrop").classList.add("hidden");activeTab="today";render()});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{activeTab=b.dataset.tab;render()}));
$("notifyBtn").addEventListener("click",async()=>{if(!("Notification"in window)){alert("This browser does not support web notifications.");return}const p=await Notification.requestPermission();alert(p==="granted"?"Notifications are enabled while MyDay is open.":"Notification permission was not granted.")});
function checkDue(){if(!("Notification"in window)||Notification.permission!=="granted")return;const now=new Date(),date=todayISO(),time=`${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;let changed=false;tasks.forEach(t=>{if(!t.done&&!t.notified&&t.date===date&&t.time<=time){new Notification("MyDay reminder",{body:t.title});t.notified=true;changed=true}});if(changed)localStorage.setItem(KEY,JSON.stringify(tasks))}
setInterval(checkDue,30000);render();
if("serviceWorker"in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
