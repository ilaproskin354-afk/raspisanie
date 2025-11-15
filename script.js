// script.js - full admin-enabled weekly schedule
const ADMIN_NICK = "karowkin";
const ADMIN_PASS = "kartowkinproskin";

// Utility: compute monday start date for a given offset (weeks)
function getWeekStart(offset = 0){
  const d = new Date();
  const day = d.getDay(); // 0 sunday
  const diff = (day === 0 ? -6 : 1 - day); // relative to monday
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff + offset*7);
  monday.setHours(0,0,0,0);
  return monday;
}
function weekKey(offset){ const m = getWeekStart(offset); return m.toISOString().slice(0,10); }

// Default template schedule for 6 lessons per day
const defaultTemplate = {
  "Понедельник":["Математика","Русский","Литература","История","География","Физкультура"],
  "Вторник":["Английский","Химия","Алгебра","Русский","Биология","Информатика"],
  "Среда":["ОБЖ","История","Физика","Алгебра","География","Литература"],
  "Четверг":["Русский","Математика","Технология","Английский","Физкультура","Химия"],
  "Пятница":["Информатика","Алгебра","Физика","История","Биология","Литература"],
  "Суббота":["—","—","—","—","—","—"]
};

// state
let state = {
  weekOffset:0,
  isAdmin:false,
  schedule:{} // keyed by weekKey -> {day: [lessons]}
};

// storage helpers
function saveState(){ localStorage.setItem("schedule_state", JSON.stringify(state)); }
function loadState(){ const raw = localStorage.getItem("schedule_state"); if(raw){ try{ state = JSON.parse(raw); }catch(e){ console.warn("Bad state"); }} else { state.schedule = {}; } }

// notifications
function toast(msg, timeout=3000){
  const t = document.getElementById("toast");
  const el = document.createElement("div"); el.className="item"; el.textContent = msg;
  t.appendChild(el);
  setTimeout(()=> el.remove(), timeout);
}

// format date
function formatDate(d){
  return d.toLocaleDateString("ru-RU",{day:"numeric", month:"long"});
}

// render functions
function ensureWeek(key){
  if(!state.schedule[key]){
    // clone template
    state.schedule[key] = JSON.parse(JSON.stringify(defaultTemplate));
  }
}

function renderBoard(){
  const board = document.getElementById("board");
  board.innerHTML = "";
  const monday = getWeekStart(state.weekOffset);

  // show updatedAt
  document.getElementById("updatedAt").textContent = new Date().toLocaleString("ru-RU");

  const key = weekKey(state.weekOffset);
  ensureWeek(key);
  const weekObj = state.schedule[key];

  for(const dayName of Object.keys(weekObj)){
    const card = document.createElement("div");
    card.className = "day-card";

    const dn = document.createElement("div"); dn.className="day-name"; dn.textContent = dayName;
    const ddate = document.createElement("div"); ddate.className="day-date";
    // compute day date based on monday
    const dayIndex = Object.keys(weekObj).indexOf(dayName);
    const dayDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate()+dayIndex);
    ddate.textContent = "(" + formatDate(dayDate) + ")";
    card.appendChild(dn); card.appendChild(ddate);

    const ul = document.createElement("ul"); ul.className = "lessons";
    weekObj[dayName].forEach((lesson, idx)=>{
      const li = document.createElement("li"); li.className="lesson";
      const meta = document.createElement("div"); meta.className="meta"; meta.textContent = (idx+1)+". " + lesson;
      if(lesson && lesson.startsWith("~~")){ meta.classList.add("strike"); } // crossed mark stored as "~~"
      li.appendChild(meta);

      const actions = document.createElement("div"); actions.className="actions";

      // admin controls
      if(state.isAdmin){
        // edit
        const editBtn = document.createElement("button"); editBtn.className="icon-btn"; editBtn.title="Редактировать";
        editBtn.innerHTML = "✏️";
        editBtn.onclick = ()=> editLesson(dayName, idx);
        actions.appendChild(editBtn);

        // strike toggle
        const strikeBtn = document.createElement("button"); strikeBtn.className="icon-btn"; strikeBtn.title="Зачеркнуть";
        strikeBtn.innerHTML = "✅";
        strikeBtn.onclick = ()=> toggleStrike(dayName, idx);
        actions.appendChild(strikeBtn);

        // delete
        const delBtn = document.createElement("button"); delBtn.className="icon-btn"; delBtn.title="Удалить";
        delBtn.innerHTML = "🗑️";
        delBtn.onclick = ()=> deleteLesson(dayName, idx);
        actions.appendChild(delBtn);
      }

      li.appendChild(actions);
      ul.appendChild(li);
    });

    // add lesson input (admin only)
    if(state.isAdmin){
      const addWrap = document.createElement("div"); addWrap.className="add-lesson";
      const input = document.createElement("input"); input.placeholder="Новый урок...";
      const addBtn = document.createElement("button"); addBtn.className="btn"; addBtn.textContent="+ Добавить";
      addBtn.onclick = ()=>{
        const v = input.value.trim(); if(!v) return;
        weekObj[dayName].push(v);
        saveState(); renderBoard(); toast("Урок добавлен");
      };
      addWrap.appendChild(input); addWrap.appendChild(addBtn);
      card.appendChild(ul); card.appendChild(addWrap);
    } else {
      card.appendChild(ul);
    }

    board.appendChild(card);
  }
}

// admin actions
function editLesson(day, idx){
  const key = weekKey(state.weekOffset);
  const weekObj = state.schedule[key];
  const cur = weekObj[day][idx] || "";
  const val = prompt("Редактировать урок:", cur.startsWith("~~") ? cur.slice(2) : cur);
  if(val === null) return;
  weekObj[day][idx] = val;
  saveState(); renderBoard(); toast("Урок изменён");
}
function deleteLesson(day, idx){
  const key = weekKey(state.weekOffset);
  const weekObj = state.schedule[key];
  if(!confirm("Удалить урок?")) return;
  weekObj[day].splice(idx,1);
  saveState(); renderBoard(); toast("Урок удалён");
}
function toggleStrike(day, idx){
  const key = weekKey(state.weekOffset);
  const weekObj = state.schedule[key];
  const cur = weekObj[day][idx] || "";
  if(cur.startsWith("~~")) weekObj[day][idx] = cur.slice(2); else weekObj[day][idx] = "~~"+cur;
  saveState(); renderBoard(); toast("Статус урока обновлён");
}

// week navigation
function prevWeek(){ state.weekOffset--; saveState(); renderBoard(); toast("Показана предыдущая неделя"); }
function nextWeek(){ state.weekOffset++; saveState(); renderBoard(); toast("Показана следующая неделя"); }

// login flow
function openLogin(){
  document.getElementById("modal").classList.remove("hidden"); document.getElementById("modal").setAttribute("aria-hidden","false");
}
function closeLogin(){ document.getElementById("modal").classList.add("hidden"); document.getElementById("modal").setAttribute("aria-hidden","true"); }
function logout(){ state.isAdmin=false; saveState(); applyAuthUI(); renderBoard(); toast("Вышли из админ режима"); }

function doLogin(){
  const nick = document.getElementById("adminNick").value.trim();
  const pass = document.getElementById("adminPass").value;
  if(nick === ADMIN_NICK && pass === ADMIN_PASS){
    state.isAdmin = true; saveState(); applyAuthUI(); closeLogin(); renderBoard(); toast("Админ режим включён");
  } else {
    alert("Неверный ник или пароль");
  }
}

function applyAuthUI(){
  if(state.isAdmin){
    document.getElementById("btnLogin").style.display = "none";
    document.getElementById("btnLogout").style.display = "inline-block";
    document.getElementById("adminNick").value = "";
    document.getElementById("adminPass").value = "";
    document.querySelector(".class-block .sticky").style.boxShadow = "0 5px 0 rgba(0,0,0,0.18)";
    // show admin label
    if(!document.getElementById("admBadge")){
      const badge = document.createElement("div"); badge.id="admBadge"; badge.style.color="white"; badge.style.fontWeight="700"; badge.style.marginTop="6px"; badge.textContent="(Админ)"; document.querySelector(".login-area").appendChild(badge);
    }
  } else {
    document.getElementById("btnLogin").style.display = "inline-block";
    document.getElementById("btnLogout").style.display = "none";
    const b = document.getElementById("admBadge"); if(b) b.remove();
  }
}

// time update
function updateTime(){
  const now = new Date();
  document.getElementById("time").textContent = now.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
  document.getElementById("date").textContent = now.toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"}) + " года";
}

// init
function init(){
  loadState();
  // ensure weekOffset exists
  if(typeof state.weekOffset === "undefined") state.weekOffset = 0;
  applyAuthUI();
  // wire events
  document.getElementById("prevWeek").addEventListener("click", prevWeek);
  document.getElementById("nextWeek").addEventListener("click", nextWeek);
  document.getElementById("btnLogin").addEventListener("click", openLogin);
  document.getElementById("btnLogout").addEventListener("click", logout);
  document.getElementById("modalClose").addEventListener("click", closeLogin);
  document.getElementById("modalLogin").addEventListener("click", doLogin);
  document.getElementById("adminNick").addEventListener("keyup", (e)=>{ if(e.key==="Enter") doLogin(); });
  document.getElementById("adminPass").addEventListener("keyup", (e)=>{ if(e.key==="Enter") doLogin(); });

  // initial render
  renderBoard();
  updateTime();
  setInterval(updateTime,1000);
}

// run
document.addEventListener("DOMContentLoaded", init);
