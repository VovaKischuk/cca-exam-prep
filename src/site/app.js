(function(){
"use strict";
var C = window.CONTENT, QS = window.QUESTIONS || [], FC = window.FLASHCARDS || [];
var $ = function(s,r){return (r||document).querySelector(s)};
var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var page = $("#page");
var DOMAINS = {1:"Agentic Architecture & Orchestration",2:"Tool Design & MCP Integration",3:"Claude Code Configuration & Workflows",4:"Prompt Engineering & Structured Output",5:"Context Management & Reliability"};
var WEIGHTS = {1:16,2:11,3:12,4:12,5:9};
var SCEN = {support:"Customer Support Agent",codegen:"Code Generation (Claude Code)",research:"Multi-Agent Research",devtools:"Developer Productivity (SDK)",cicd:"Claude Code for CI/CD",extraction:"Structured Data Extraction",general:"Загальне"};

/* ---------- storage (safe) ---------- */
var store = {
  get:function(k,d){try{var v=localStorage.getItem("ccaf:"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set:function(k,v){try{localStorage.setItem("ccaf:"+k,JSON.stringify(v))}catch(e){}},
  del:function(k){try{localStorage.removeItem("ccaf:"+k)}catch(e){}}
};
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}

/* ---------- theme ---------- */
var theme = store.get("theme", null);
function applyTheme(){ if(theme) document.documentElement.setAttribute("data-theme",theme); else document.documentElement.removeAttribute("data-theme"); }
applyTheme();
$("#theme").onclick = function(){
  var dark = theme ? theme==="dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  theme = dark ? "light" : "dark"; store.set("theme",theme); applyTheme();
};

/* ---------- nav ---------- */
var GROUPS = ["Старт","Домени","Практика","Довідник"];
var EXTRA = [
  {id:"exam", group:"Практика", title:"Тестовий іспит", icon:"✎"},
  {id:"cards", group:"Практика", title:"Картки (flashcards)", icon:"⧉"}
];
var ALL = C.concat(EXTRA);
// reorder: Practice -> scenarios, exam, cards
var ORDER = [];
GROUPS.forEach(function(g){ ALL.forEach(function(s){ if(s.group===g) ORDER.push(s); }); });
var learned = store.get("learned", {});
function subHeads(s){
  if(!s.html) return [];
  var out=[], re=/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g, m;
  while((m=re.exec(s.html))) out.push({id:m[1], t:m[2].replace(/<[^>]+>/g,"")});
  return out;
}
function renderNav(cur){
  var h="";
  GROUPS.forEach(function(g){
    h+="<h4>"+g+"</h4>";
    ORDER.filter(function(s){return s.group===g}).forEach(function(s){
      var active = s.id===cur;
      h+='<a href="#/'+s.id+'" class="'+(active?"active":"")+'"><span class="ic">'+(s.icon||"•")+'</span><span>'+esc(s.title)+'</span>'+
        (s.weight?'<span class="w">'+s.weight+'</span>':'')+(learned[s.id]?'<span class="done">✓</span>':'')+'</a>';
      if(active){ var subs=subHeads(s); if(subs.length){ h+='<div class="sub">'; subs.forEach(function(x){ h+='<a href="#/'+s.id+'/'+x.id+'">'+esc(x.t)+'</a>'; }); h+='</div>'; } }
    });
  });
  $("#nav").innerHTML=h;
  var total=C.length, done=C.filter(function(s){return learned[s.id]}).length;
  $("#progtxt").textContent="Вивчено розділів: "+done+" з "+total;
  $("#progfill").style.width=(total?done/total*100:0)+"%";
}

/* ---------- code highlight ---------- */
function highlight(root){
  $$("pre code",root).forEach(function(el){
    var lang=(el.className.match(/lang-(\w+)/)||[])[1]; var txt=el.textContent;
    if(!lang||lang==="md"){ addCopy(el); return; }
    var kw = lang==="py" ? /\b(def|async|await|return|if|else|elif|for|while|in|import|from|break|continue|True|False|None|and|or|not|try|except|with|as|class)\b/ : /\b(true|false|null)\b/;
    var cm = lang==="json" ? /\/\/[^\n]*/ : /#[^\n]*/;
    var re = new RegExp("("+cm.source+")|(\"(?:[^\"\\\\\\n]|\\\\.)*\"|'(?:[^'\\\\\\n]|\\\\.)*')|("+kw.source+")|(\\b\\d+(?:\\.\\d+)?\\b)","g");
    var out="", last=0, m;
    while((m=re.exec(txt))){
      out+=esc(txt.slice(last,m.index));
      var cls = m[1]?"tok-c":m[2]?"tok-s":m[3]?"tok-k":"tok-n";
      if(lang==="bash" && m[1] && m.index>0 && !/\s/.test(txt[m.index-1])){ out+=esc(m[0]); }
      else out+='<span class="'+cls+'">'+esc(m[0])+'</span>';
      last=m.index+m[0].length;
    }
    out+=esc(txt.slice(last)); el.innerHTML=out; addCopy(el);
  });
}
function addCopy(el){
  var b=document.createElement("button"); b.className="btn small copy"; b.textContent="Копіювати";
  b.onclick=function(){ var t=el.textContent; var done=function(){b.textContent="✓ Скопійовано";setTimeout(function(){b.textContent="Копіювати"},1200)};
    try{ navigator.clipboard.writeText(t).then(done,function(){fallback(t);done()}); }catch(e){ fallback(t); done(); } };
  el.parentNode.appendChild(b);
}
function fallback(t){ var ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select(); try{document.execCommand("copy")}catch(e){} ta.remove(); }

/* ---------- content page ---------- */
function showSection(s, anchor, term){
  var idx=ORDER.indexOf(s); var prev=ORDER[idx-1], next=ORDER[idx+1];
  var h='<h1>'+esc(s.title)+'</h1><div class="page-meta">'+(s.weight?'<span class="chip">Вага на іспиті: '+s.weight+'</span>':'')+'<span>'+s.group+'</span></div>';
  h+=s.html;
  if(s.html) h+='<div class="learned"><span>'+(learned[s.id]?'✓ Розділ позначено як вивчений':'Пройшов розділ? Познач, щоб бачити прогрес.')+'</span><button class="btn '+(learned[s.id]?'':'primary')+'" id="lbtn">'+(learned[s.id]?'Зняти позначку':'Позначити вивченим')+'</button></div>';
  h+='<div class="pager">'+(prev?'<a href="#/'+prev.id+'"><small>← Назад</small>'+esc(prev.title)+'</a>':'<span></span>')+(next?'<a class="next" href="#/'+next.id+'"><small>Далі →</small>'+esc(next.title)+'</a>':'')+'</div>';
  page.innerHTML=h; insertFigures(s.id); highlight(page);
  var lb=$("#lbtn"); if(lb) lb.onclick=function(){ learned[s.id]=!learned[s.id]; store.set("learned",learned); showSection(s); renderNav(s.id); };
  if(term) markTerm(page,term);
  if(anchor){ var a=document.getElementById(anchor); if(a){ a.scrollIntoView(); return; } }
  if(term){ var mk=$("mark",page); if(mk){ mk.scrollIntoView({block:"center"}); return; } }
  window.scrollTo(0,0);
}
function insertFigures(sid){
  var F=window.FIGURES||{}, P=window.FIG_PLACES||{};
  Object.keys(P).forEach(function(k){
    if(P[k].split("-")[0]!==sid) return;
    var h2=document.getElementById(P[k]); if(!h2||!F[k]) return;
    var t=document.createElement("div"); t.innerHTML=F[k]; var fig=t.firstChild;
    var nx=h2.nextElementSibling; var after=(nx&&nx.tagName==="P")?nx:h2;
    after.parentNode.insertBefore(fig, after.nextSibling);
  });
}
function markTerm(root,term){
  var t=term.toLowerCase(); if(t.length<2) return;
  var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null), nodes=[], n;
  while((n=walker.nextNode())) if(n.nodeValue.toLowerCase().indexOf(t)>=0 && !n.parentNode.closest("button")) nodes.push(n);
  nodes.slice(0,200).forEach(function(node){
    var v=node.nodeValue, lv=v.toLowerCase(), frag=document.createDocumentFragment(), i=0, j;
    while((j=lv.indexOf(t,i))>=0){ frag.appendChild(document.createTextNode(v.slice(i,j))); var m=document.createElement("mark"); m.textContent=v.slice(j,j+t.length); frag.appendChild(m); i=j+t.length; }
    frag.appendChild(document.createTextNode(v.slice(i))); node.parentNode.replaceChild(frag,node);
  });
  $$("details",root).forEach(function(d){ if($("mark",d)) d.open=true; });
}

/* ---------- search ---------- */
var INDEX=[];
(function build(){
  var tmp=document.createElement("div");
  C.forEach(function(s){
    var parts=s.html.split(/(?=<h2 )/);
    parts.forEach(function(p){
      var id=(p.match(/^<h2 id="([^"]+)"/)||[])[1]||"";
      var title=(p.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/)||[])[1]; title=title?title.replace(/<[^>]+>/g,""):s.title;
      tmp.innerHTML=p; INDEX.push({sec:s, anchor:id, title:title, text:tmp.textContent.replace(/\s+/g," ")});
    });
  });
})();
function snippet(text,t){ var i=text.toLowerCase().indexOf(t); var a=Math.max(0,i-70); var s=(a>0?"…":"")+text.slice(a,i+t.length+110)+"…";
  return esc(s).replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi"),function(x){return "<mark>"+x+"</mark>"}); }
function showSearch(term){
  var t=term.trim().toLowerCase(); renderNav(null);
  var h='<h1>Пошук: «'+esc(term)+'»</h1>';
  if(t.length<2){ page.innerHTML=h+'<p class="muted">Введи щонайменше 2 символи.</p>'; return; }
  var hits=INDEX.filter(function(x){return x.text.toLowerCase().indexOf(t)>=0 || x.title.toLowerCase().indexOf(t)>=0});
  var qh=QS.filter(function(q){return (q.q+" "+q.options.join(" ")+" "+q.explain).toLowerCase().indexOf(t)>=0});
  var fh=FC.filter(function(f){return (f[0]+" "+f[1]).toLowerCase().indexOf(t)>=0});
  h+='<p class="muted">Розділи: '+hits.length+' · Питання: '+qh.length+' · Картки: '+fh.length+'</p><div class="results">';
  hits.forEach(function(x){ h+='<a class="r" href="#/'+x.sec.id+(x.anchor?"/"+x.anchor:"")+'" data-term="'+esc(term)+'"><b>'+esc(x.title)+'</b><small>'+esc(x.sec.title)+'</small><div>'+snippet(x.text,t)+'</div></a>'; });
  if(fh.length){ h+='<h2>Картки</h2>'; fh.forEach(function(f){ h+='<div class="r"><b>'+esc(f[0])+'</b><div>'+esc(f[1])+'</div></div>'; }); }
  if(qh.length){ h+='<h2>Питання тестового іспиту</h2>'; qh.slice(0,30).forEach(function(q){ h+='<div class="r"><small>D'+q.domain+' · '+SCEN[q.scenario]+'</small><div>'+esc(q.q)+'</div><details><summary>Відповідь</summary><p><b>'+esc(q.options[q.answer])+'</b></p><p>'+esc(q.explain)+'</p></details></div>'; }); }
  h+='</div>';
  page.innerHTML=h;
  $$(".results a.r").forEach(function(a){ a.addEventListener("click",function(){ pendingTerm=a.getAttribute("data-term"); }); });
  window.scrollTo(0,0);
}
var pendingTerm=null;
var qi=$("#q"), st;
qi.addEventListener("input",function(){ clearTimeout(st); st=setTimeout(function(){ if(qi.value.trim()) location.hash="#/search/"+encodeURIComponent(qi.value); },220); });
document.addEventListener("keydown",function(e){
  if(e.key==="/" && document.activeElement!==qi && !/input|textarea|select/i.test(document.activeElement.tagName)){ e.preventDefault(); qi.focus(); qi.select(); }
  if(e.key==="Escape" && document.activeElement===qi){ qi.blur(); }
});

/* ---------- exam ---------- */
var stats = store.get("qstats", {});   // id -> {n, ok, last}
var history = store.get("history", []);
var exam = store.get("exam", null);
function shuffle(a){ a=a.slice(); for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t;} return a; }
function qById(id){ for(var i=0;i<QS.length;i++) if(QS[i].id===id) return QS[i]; }
function newExam(mode, opts){
  var pool, n, ids;
  if(mode==="full"){
    // як на справжньому іспиті: 4 випадкові сценарії з 6, ваги доменів, добір до 60
    var scen=shuffle(["support","codegen","research","devtools","cicd","extraction"]).slice(0,4);
    opts.label="сценарії: "+scen.map(function(s){return SCEN[s]}).join(", ");
    pool=QS.filter(function(q){return scen.indexOf(q.scenario)>=0||q.scenario==="general"});
    var used={}; ids=[];
    Object.keys(WEIGHTS).forEach(function(d){ shuffle(pool.filter(function(q){return q.domain==d})).slice(0,WEIGHTS[d]).forEach(function(q){ ids.push(q.id); used[q.id]=1; }); });
    shuffle(pool).forEach(function(q){ if(ids.length<60 && !used[q.id]){ ids.push(q.id); used[q.id]=1; } });
    shuffle(QS).forEach(function(q){ if(ids.length<60 && !used[q.id]){ ids.push(q.id); used[q.id]=1; } });
    ids=shuffle(ids);
  }
  else if(mode==="mistakes"){ ids=shuffle(QS.filter(function(q){var s=stats[q.id]; return s && s.last===false}).map(function(q){return q.id})); }
  else if(mode==="unseen"){ ids=shuffle(QS.filter(function(q){return !stats[q.id]}).map(function(q){return q.id})).slice(0,opts.n||20); }
  else { pool=QS.filter(function(q){ return (!opts.domain||q.domain==opts.domain) && (!opts.scenario||q.scenario===opts.scenario); }); n=opts.n||pool.length; ids=shuffle(pool.map(function(q){return q.id})).slice(0,n); }
  if(!ids.length){ alert("Немає питань для цього режиму."); return; }
  var perm={}; ids.forEach(function(id){ perm[id]=shuffle([0,1,2,3]); });
  exam={mode:mode, ids:ids, perm:perm, ans:{}, flag:{}, cur:0, start:Date.now(), dur: mode==="full"?120*60:0, instant: mode!=="full", done:false, label:opts.label||""};
  store.set("exam",exam); location.hash="#/exam/run"; route();
}
function examMenu(){
  var h='<h1>Тестовий іспит</h1><div class="page-meta"><span>Банк: '+QS.length+' питань · 5 доменів · 6 сценаріїв</span></div>';
  if(exam && !exam.done){ h+='<div class="key"><b>Є незавершена спроба</b> ('+modeName(exam)+', відповідей '+Object.keys(exam.ans).length+' з '+exam.ids.length+'). <button class="btn small primary" id="cont">Продовжити</button> <button class="btn small" id="drop">Скинути</button></div>'; }
  h+='<div class="cards">'+
   card("Повний іспит","Як справжній: 4 випадкові сценарії з 6, 60 питань з вагами доменів, таймер 120 хв, пояснення — наприкінці.","full","Почати іспит",true)+
   card("Швидкий тест","10 випадкових питань з миттєвим поясненням після кожної відповіді.","quick","10 питань")+
   card("Робота над помилками","Лише питання, на які ти востаннє відповів неправильно ("+QS.filter(function(q){var s=stats[q.id];return s&&s.last===false}).length+").","mistakes","Повторити")+
   card("Нові питання","20 питань, яких ти ще не бачив ("+QS.filter(function(q){return !stats[q.id]}).length+" залишилось).","unseen","Почати")+
   '</div>';
  h+='<h2>Тренування за доменом або сценарієм</h2><p class="muted">Миттєвий фідбек і пояснення, чому кожен неправильний варіант неправильний.</p><div class="filters">'+
   '<select id="fd"><option value="">Усі домени</option>'+[1,2,3,4,5].map(function(d){return '<option value="'+d+'">D'+d+' · '+DOMAINS[d]+' ('+QS.filter(function(q){return q.domain===d}).length+')</option>'}).join("")+'</select>'+
   '<select id="fs"><option value="">Усі сценарії</option>'+Object.keys(SCEN).map(function(k){var c=QS.filter(function(q){return q.scenario===k}).length; return c?'<option value="'+k+'">'+SCEN[k]+' ('+c+')</option>':''}).join("")+'</select>'+
   '<select id="fn"><option value="10">10 питань</option><option value="20">20 питань</option><option value="0">Усі</option></select>'+
   '<button class="btn primary" id="fgo">Почати тренування</button></div>';
  // mastery
  h+='<h2>Твій прогрес по доменах</h2>';
  [1,2,3,4,5].forEach(function(d){ var qs=QS.filter(function(q){return q.domain===d}); var seen=qs.filter(function(q){return stats[q.id]}).length; var ok=qs.filter(function(q){return stats[q.id]&&stats[q.id].last}).length; var p=qs.length?Math.round(ok/qs.length*100):0;
    h+='<div class="dombar"><span>D'+d+' · '+DOMAINS[d]+'</span><i><span style="width:'+p+'%" class="'+(p<70?"lowv":"")+'"></span></i><b>'+ok+'/'+qs.length+'</b></div>'; });
  h+='<p class="muted">Зараховано питання, на які остання відповідь була правильною. Ціль — 70%+ у кожному домені.</p>';
  if(history.length){ h+='<h2>Історія спроб</h2><table class="hist"><tr><th>Дата</th><th>Режим</th><th>Правильно</th><th>Бал</th><th>Час</th></tr>';
    history.slice().reverse().slice(0,15).forEach(function(r){ h+='<tr><td>'+new Date(r.t).toLocaleString("uk-UA")+'</td><td>'+esc(r.mode)+'</td><td>'+r.ok+'/'+r.n+'</td><td>'+(r.scaled?'<b style="color:var(--'+(r.scaled>=720?'ok':'bad')+')">'+r.scaled+'</b>':'—')+'</td><td>'+fmtTime(r.sec)+'</td></tr>'; });
    h+='</table><button class="btn small" id="clrh">Очистити історію і статистику</button>'; }
  page.innerHTML=h; renderNav("exam");
  $$("[data-mode]").forEach(function(b){ b.onclick=function(){ var m=b.getAttribute("data-mode"); if(exam&&!exam.done&&!confirm("Почати нову спробу? Незавершена буде втрачена.")) return; newExam(m, m==="quick"?{n:10}:m==="unseen"?{n:20}:{}); }; });
  $("#fgo").onclick=function(){ if(exam&&!exam.done&&!confirm("Почати нову спробу? Незавершена буде втрачена.")) return; newExam("practice",{domain:$("#fd").value,scenario:$("#fs").value,n:+$("#fn").value,label:($("#fd").value?"D"+$("#fd").value:"")+($("#fs").value?" "+SCEN[$("#fs").value]:"")}); };
  if($("#cont")) $("#cont").onclick=function(){ location.hash="#/exam/run"; };
  if($("#drop")) $("#drop").onclick=function(){ exam=null; store.del("exam"); examMenu(); };
  if($("#clrh")) $("#clrh").onclick=function(){ if(confirm("Видалити всю історію та статистику відповідей?")){ history=[]; stats={}; store.set("history",history); store.set("qstats",stats); examMenu(); } };
  window.scrollTo(0,0);
}
function card(t,d,mode,btn,primary){ return '<div class="card"><h3>'+t+'</h3><p>'+d+'</p><button class="btn '+(primary?'primary':'')+'" data-mode="'+mode+'">'+btn+'</button></div>'; }
function modeName(e){ return {full:"Повний іспит",quick:"Швидкий тест",mistakes:"Робота над помилками",unseen:"Нові питання",practice:"Тренування"}[e.mode]+(e.label?" · "+e.label:""); }
function fmtTime(s){ s=Math.max(0,Math.round(s)); var m=Math.floor(s/60); return (m>=60?Math.floor(m/60)+":"+("0"+m%60).slice(-2):m)+":"+("0"+s%60).slice(-2); }
var tick=null;
function runExam(){
  if(!exam){ location.hash="#/exam"; return; }
  if(exam.done){ showResults(); return; }
  renderNav("exam");
  var id=exam.ids[exam.cur], q=qById(id), perm=exam.perm[id], chosen=exam.ans[id];
  var revealed = exam.instant && chosen!=null;
  var L="ABCD";
  var h='<div class="qhead"><div><b>'+modeName(exam)+'</b> · питання '+(exam.cur+1)+' з '+exam.ids.length+'</div><div style="display:flex;gap:8px;align-items:center">'+
    (exam.dur?'<span class="timer" id="timer"></span>':'')+'<button class="btn small" id="finish">Завершити</button></div></div>';
  h+='<div class="qnav">'+exam.ids.map(function(x,i){ var c=[]; if(i===exam.cur)c.push("cur"); if(exam.ans[x]!=null){ if(exam.instant){ c.push(exam.ans[x]===qById(x).answer?"ok":"no"); } else c.push("ans"); } if(exam.flag[x])c.push("flag"); return '<button class="'+c.join(" ")+'" data-go="'+i+'">'+(i+1)+'</button>'; }).join("")+'</div>';
  h+='<div class="question"><div class="meta"><span class="chip">D'+q.domain+' · '+DOMAINS[q.domain]+'</span><span>Сценарій: '+SCEN[q.scenario]+'</span></div><p class="qt">'+esc(q.q)+'</p>';
  perm.forEach(function(oi,pos){
    var cls="opt"; if(chosen===oi) cls+=" sel";
    if(revealed){ cls="opt"; if(oi===q.answer) cls+=" correct"; else if(chosen===oi) cls+=" wrongsel"; }
    h+='<button class="'+cls+'" data-o="'+oi+'" '+(revealed?"disabled":"")+'><span class="l">'+L[pos]+'</span><span>'+esc(q.options[oi])+(revealed&&q.wrong&&q.wrong[oi]?'<span class="why">'+esc(q.wrong[oi])+'</span>':'')+'</span></button>';
  });
  if(revealed) h+='<div class="explain"><b>'+(chosen===q.answer?"✓ Правильно.":"✗ Неправильно.")+'</b> '+esc(q.explain)+'</div>';
  h+='<div class="qactions"><button class="btn" id="prev" '+(exam.cur===0?"disabled":"")+'>← Назад</button><button class="btn small" id="flag">'+(exam.flag[id]?"★ Позначено":"☆ Позначити")+'</button>'+
     (exam.cur<exam.ids.length-1?'<button class="btn primary" id="next">Далі →</button>':'<button class="btn primary" id="end">Завершити й переглянути результат</button>')+'</div></div>';
  h+='<p class="muted" style="margin-top:14px">Клавіші: A–D або 1–4 — вибір, ← / → — навігація, F — позначити.</p>';
  page.innerHTML=h;
  $$(".opt").forEach(function(b){ b.onclick=function(){ choose(+b.getAttribute("data-o")); }; });
  $$("[data-go]").forEach(function(b){ b.onclick=function(){ exam.cur=+b.getAttribute("data-go"); save(); runExam(); }; });
  $("#prev").onclick=function(){ go(-1) };
  if($("#next")) $("#next").onclick=function(){ go(1) };
  if($("#end")) $("#end").onclick=finishPrompt;
  $("#finish").onclick=finishPrompt;
  $("#flag").onclick=function(){ exam.flag[id]=!exam.flag[id]; save(); runExam(); };
  startTimer();
}
function save(){ store.set("exam",exam); }
function go(d){ var n=exam.cur+d; if(n<0||n>=exam.ids.length) return; exam.cur=n; save(); runExam(); window.scrollTo(0,0); }
function choose(oi){ var id=exam.ids[exam.cur]; if(exam.instant && exam.ans[id]!=null) return; exam.ans[id]=oi; save(); runExam(); }
function finishPrompt(){ var un=exam.ids.length-Object.keys(exam.ans).length; if(un>0 && !confirm("Без відповіді: "+un+". Завершити все одно?")) return; finishExam(); }
function finishExam(){
  clearInterval(tick); exam.done=true; exam.end=Date.now();
  var ok=0; exam.ids.forEach(function(id){ var q=qById(id), a=exam.ans[id]; var r=a===q.answer; if(r) ok++; if(a!=null){ var s=stats[id]||{n:0,ok:0}; s.n++; if(r) s.ok++; s.last=r; stats[id]=s; } });
  var pct=ok/exam.ids.length; exam.ok=ok;
  exam.scaled = exam.mode==="full" ? Math.round(100+900*pct) : null;
  history.push({t:Date.now(), mode:modeName(exam), ok:ok, n:exam.ids.length, scaled:exam.scaled, sec:(exam.end-exam.start)/1000});
  store.set("qstats",stats); store.set("history",history); save(); location.hash="#/exam/result"; showResults();
}
function startTimer(){
  clearInterval(tick); if(!exam.dur) return;
  var upd=function(){ var left=exam.dur-(Date.now()-exam.start)/1000; var t=$("#timer"); if(!t){clearInterval(tick);return;} t.textContent="⏱ "+fmtTime(left); t.className="timer"+(left<600?" low":""); if(left<=0){ clearInterval(tick); alert("Час вийшов!"); finishExam(); } };
  upd(); tick=setInterval(upd,1000);
}
function showResults(){
  renderNav("exam"); if(!exam||!exam.done){ location.hash="#/exam"; return; }
  var n=exam.ids.length, ok=exam.ok, pct=Math.round(ok/n*100);
  var h='<h1>Результат</h1><div class="page-meta"><span>'+modeName(exam)+'</span><span>Час: '+fmtTime((exam.end-exam.start)/1000)+'</span></div>';
  h+='<div class="score"><div class="big '+(exam.scaled? (exam.scaled>=720?"pass":"fail") : (pct>=70?"pass":"fail"))+'">'+(exam.scaled||pct+"%")+'</div><div><b>'+ok+' з '+n+' правильно ('+pct+'%)</b><br>'+
     (exam.scaled? (exam.scaled>=720?'✓ Вище прохідного порогу 720.':'✗ Нижче прохідного порогу 720.')+'<br><span class="muted">Оцінка за шкалою 100–1000 — наближення (100 + 900 × частка правильних); справжній іспит використовує власне масштабування.</span>' : '<span class="muted">Ціль для впевненого складання — 75%+.</span>')+'</div></div>';
  h+='<h2>По доменах</h2>';
  [1,2,3,4,5].forEach(function(d){ var ids=exam.ids.filter(function(id){return qById(id).domain===d}); if(!ids.length) return; var o=ids.filter(function(id){return exam.ans[id]===qById(id).answer}).length; var p=Math.round(o/ids.length*100);
    h+='<div class="dombar"><span><a href="#/d'+d+'">D'+d+' · '+DOMAINS[d]+'</a></span><i><span style="width:'+p+'%" class="'+(p<70?"lowv":"")+'"></span></i><b>'+o+'/'+ids.length+'</b></div>'; });
  h+='<div class="filters" style="margin-top:20px"><button class="btn primary" id="again">До меню іспиту</button><button class="btn" id="onlywrong">Показати лише помилки</button></div>';
  h+='<h2>Розбір відповідей</h2><div id="review"></div>';
  page.innerHTML=h;
  var onlyWrong=false;
  function rv(){
    var L="ABCD", r="";
    exam.ids.forEach(function(id,i){ var q=qById(id), a=exam.ans[id], good=a===q.answer; if(onlyWrong&&good) return; var perm=exam.perm[id];
      r+='<div class="question" style="margin:14px 0"><div class="meta"><span class="chip" style="background:var(--'+(good?"ok":"bad")+'-soft);color:var(--'+(good?"ok":"bad")+')">'+(good?"✓":a==null?"— без відповіді":"✗")+' №'+(i+1)+'</span><span>D'+q.domain+' · '+SCEN[q.scenario]+'</span></div><p class="qt">'+esc(q.q)+'</p>';
      perm.forEach(function(oi,pos){ var c="opt"; if(oi===q.answer)c+=" correct"; else if(a===oi)c+=" wrongsel"; r+='<button class="'+c+'" disabled><span class="l">'+L[pos]+'</span><span>'+esc(q.options[oi])+(q.wrong&&q.wrong[oi]?'<span class="why">'+esc(q.wrong[oi])+'</span>':'')+'</span></button>'; });
      r+='<div class="explain">'+esc(q.explain)+'</div></div>'; });
    $("#review").innerHTML=r||'<p class="muted">Помилок немає 🎉</p>';
  }
  rv();
  $("#again").onclick=function(){ location.hash="#/exam"; };
  $("#onlywrong").onclick=function(){ onlyWrong=!onlyWrong; this.textContent=onlyWrong?"Показати всі":"Показати лише помилки"; rv(); };
  window.scrollTo(0,0);
}
document.addEventListener("keydown",function(e){
  if(!/^#\/exam\/run/.test(location.hash) || !exam || exam.done) return;
  if(/input|textarea|select/i.test(document.activeElement.tagName)) return;
  var k=e.key.toLowerCase(), map={a:0,b:1,c:2,d:3,"1":0,"2":1,"3":2,"4":3};
  if(k in map){ var id=exam.ids[exam.cur]; choose(exam.perm[id][map[k]]); }
  else if(e.key==="ArrowRight") go(1); else if(e.key==="ArrowLeft") go(-1);
  else if(k==="f"){ var id2=exam.ids[exam.cur]; exam.flag[id2]=!exam.flag[id2]; save(); runExam(); }
});

/* ---------- flashcards ---------- */
var known = store.get("known", {});
var deck=null, di=0, onlyUnknown=false;
function showCards(){
  renderNav("cards");
  if(!deck){ deck=FC.map(function(_,i){return i}); }
  var list=deck.filter(function(i){return !onlyUnknown||!known[i]});
  if(di>=list.length) di=0;
  var kc=FC.filter(function(_,i){return known[i]}).length;
  var h='<h1>Картки</h1><div class="page-meta"><span>'+FC.length+' карток · знаю: '+kc+'</span></div>';
  if(!list.length){ h+='<p>Усі картки позначено як «знаю». <button class="btn small" id="reset">Скинути</button></p>'; page.innerHTML=h; $("#reset").onclick=function(){known={};store.set("known",known);showCards()}; return; }
  var c=FC[list[di]];
  h+='<div class="flash" id="fl"><div class="inner"><div class="face"><small>'+(di+1)+' / '+list.length+'</small>'+esc(c[0])+'<span class="muted" style="margin-top:18px;font-size:13px">натисни або Пробіл, щоб перевернути</span></div><div class="face back"><small>Відповідь</small>'+esc(c[1])+'</div></div></div>';
  h+='<div class="fctl"><button class="btn" id="fp">← Назад</button><button class="btn" id="fk">'+(known[list[di]]?"✓ Знаю (зняти)":"Знаю ✓")+'</button><button class="btn primary" id="fn2">Далі →</button></div>';
  h+='<div class="fctl" style="margin-top:14px"><button class="btn small" id="fsh">⤮ Перемішати</button><button class="btn small" id="fu">'+(onlyUnknown?"Показати всі":"Лише ті, що не знаю")+'</button></div>';
  page.innerHTML=h;
  var fl=$("#fl"); fl.onclick=function(){ fl.classList.toggle("flipped"); };
  $("#fp").onclick=function(){ di=(di-1+list.length)%list.length; showCards(); };
  $("#fn2").onclick=function(){ di=(di+1)%list.length; showCards(); };
  $("#fk").onclick=function(){ known[list[di]]=!known[list[di]]; store.set("known",known); if(!onlyUnknown) di=(di+1)%list.length; showCards(); };
  $("#fsh").onclick=function(){ deck=shuffle(deck); di=0; showCards(); };
  $("#fu").onclick=function(){ onlyUnknown=!onlyUnknown; di=0; showCards(); };
}
document.addEventListener("keydown",function(e){
  if(location.hash!=="#/cards" || /input|textarea|select/i.test(document.activeElement.tagName)) return;
  if(e.key===" "){ e.preventDefault(); var f=$("#fl"); if(f) f.classList.toggle("flipped"); }
  else if(e.key==="ArrowRight"){ var b=$("#fn2"); if(b) b.click(); } else if(e.key==="ArrowLeft"){ var p=$("#fp"); if(p) p.click(); }
});

/* ---------- router ---------- */
function route(){
  clearInterval(tick);
  document.body.classList.remove("nav-open");
  var h=decodeURIComponent(location.hash.replace(/^#\/?/,"")), parts=h.split("/");
  var id=parts[0]||"overview";
  if(id==="search"){ showSearch(parts.slice(1).join("/")); $("#toptitle").textContent="Пошук"; return; }
  if(id==="exam"){ $("#toptitle").textContent="Тестовий іспит"; if(parts[1]==="run") runExam(); else if(parts[1]==="result") showResults(); else examMenu(); return; }
  if(id==="cards"){ $("#toptitle").textContent="Картки"; showCards(); return; }
  var s=C.filter(function(x){return x.id===id})[0]||C[0];
  $("#toptitle").textContent=s.title;
  renderNav(s.id); var term=pendingTerm; pendingTerm=null; showSection(s, parts[1], term);
}
window.addEventListener("hashchange",route);
$("#menu").onclick=function(e){ e.stopPropagation(); document.body.classList.toggle("nav-open"); };
document.addEventListener("click",function(e){ if(document.body.classList.contains("nav-open") && !e.target.closest("aside") && !e.target.closest("#menu")) document.body.classList.remove("nav-open"); });
route();
})();
