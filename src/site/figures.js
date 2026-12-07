(function(){
"use strict";
function e(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
var FIG = {}, cur = "";
function lines(x,y,txt,cls,anchor,lh){
  var ls=String(txt).split("\n"), h=lh||15, y0=y-(ls.length-1)*h/2;
  return '<text class="'+(cls||"t")+'" x="'+x+'" y="'+y0+'" text-anchor="'+(anchor||"middle")+'" dominant-baseline="middle">'+
    ls.map(function(l,i){return '<tspan x="'+x+'" dy="'+(i?h:0)+'">'+e(l)+'</tspan>'}).join("")+'</text>';
}
function B(x,y,w,h,txt,cls,tcls){ return '<rect class="bx '+(cls||"")+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8"/>'+(txt?lines(x+w/2,y+h/2,txt,tcls):""); }
function T(x,y,txt,cls,anchor){ return lines(x,y,txt,cls||"lbl",anchor||"middle",14); }
function A(pts,cls,label,lx,ly,lanchor){
  var mk = cls&&/\bhl\b/.test(cls)?"a":cls&&/\bbad\b/.test(cls)?"b":cls&&/\bok\b/.test(cls)?"o":"n";
  var s='<polyline class="ln '+(cls||"")+'" points="'+pts.map(function(p){return p.join(",")}).join(" ")+'" marker-end="url(#'+cur+'-'+mk+')"/>';
  if(label) s+=T(lx,ly,label,"lbl",lanchor);
  return s;
}
function X(x,y){ return '<g class="xmark"><line x1="'+(x-6)+'" y1="'+(y-6)+'" x2="'+(x+6)+'" y2="'+(y+6)+'"/><line x1="'+(x+6)+'" y1="'+(y-6)+'" x2="'+(x-6)+'" y2="'+(y+6)+'"/></g>'; }
function svg(key,W,H,aria,body,cap){
  var defs='<defs>'+[["n","mk"],["a","mk hl"],["b","mk bad"],["o","mk ok"]].map(function(m){
    return '<marker id="'+key+'-'+m[0]+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="'+m[1]+'" d="M0,0 L10,5 L0,10 z"/></marker>'}).join("")+'</defs>';
  FIG[key]='<figure class="fig"><div class="sv"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+e(aria)+'">'+defs+body+'</svg></div><figcaption>'+cap+'</figcaption></figure>';
}
function F(key,W,H,aria,build,cap){ cur=key; svg(key,W,H,aria,build(),cap); }

/* 1. Agentic loop */
F("loop",720,300,"Агентний цикл: запит, відповідь, перевірка stop_reason; tool_use веде до виконання інструменту і повернення tool_result в історію; end_turn завершує цикл",function(){
  return B(20,150,130,50,"messages.create\n(уся історія)")+
    A([[150,175],[198,175]])+
    B(200,150,130,50,"Відповідь\nмоделі")+
    A([[330,175],[378,175]])+
    B(380,145,140,60,"stop_reason?","hl")+
    A([[450,145],[450,82]],"hl","tool_use",478,115,"start")+
    B(380,30,140,50,"Виконати\nінструмент(и)")+
    A([[380,55],[85,55],[85,148]],"hl","tool_result (той самий tool_use_id) → messages",232,42)+
    A([[520,175],[588,175]],"ok","end_turn",554,163)+
    B(590,150,110,50,"Готово","ok")+
    A([[450,205],[450,252],[588,252]],"","max_tokens",520,240)+
    B(590,230,110,44,"Обрізано —\nпродовжити","bad");
},"Цикл керується <b>stop_reason</b>: <code>tool_use</code> → виконати і повернути <code>tool_result</code> в історію; <code>end_turn</code> → вихід. Не парсинг тексту і не лічильник ітерацій.");

/* 2. Hub and spoke */
F("hub",720,300,"Координатор у центрі передає явний промпт кожному з чотирьох субагентів і отримує структурований результат; між субагентами немає зв'язку",function(){
  var s=B(250,18,220,56,"Coordinator\nдекомпозиція · агрегація · помилки","hl");
  s+='<polyline class="ln hl" points="360,74 360,128"/>'+'<polyline class="ln hl" points="90,128 630,128"/>';
  [90,270,450,630].forEach(function(cx){ s+=A([[cx,128],[cx,198]],"hl"); });
  s+=T(360,108,"↓ явний промпт: мета, дані, критерії, формат     ↑ структурований результат з джерелами","lbl");
  var names=["Search","Doc analysis","Synthesis","Report"];
  [20,200,380,560].forEach(function(x,i){ s+=B(x,200,140,54,names[i]+"\nсвій контекст"); });
  [[160,200],[340,380],[520,560]].forEach(function(p){ s+='<line class="ln bad dash" x1="'+p[0]+'" y1="227" x2="'+p[1]+'" y2="227"/>'+X((p[0]+p[1])/2,227); });
  s+=T(360,282,"Субагенти не бачать історію координатора і один одного — лише те, що передано в промпті","lbl");
  return s;
},"Hub-and-spoke: уся комунікація — через координатора. Паралельні субагенти = кілька викликів Agent/Task <b>в одній відповіді</b>.");

/* 3. Enforcement */
F("enforce",720,290,"Порівняння: інструкція в промпті іноді ігнорується, а PreToolUse hook детерміновано пропускає або блокує виклик і перенаправляє на ескалацію",function(){
  return T(20,18,"Prompt-based: імовірнісно","lbl","start")+
    B(20,32,130,46,"Модель")+
    A([[150,55],[468,55]],"bad dash","інструкція в prompt — пропускається у ~12%",309,42)+
    B(470,32,190,46,"process_refund","bad")+
    T(20,128,"Programmatic: детерміновано","lbl","start")+
    B(20,142,130,46,"Модель")+
    A([[150,165],[218,165]])+
    B(220,137,180,58,"PreToolUse hook\nverified? amount ≤ $500?","hl")+
    A([[400,165],[468,165]],"ok","allow",434,153)+
    B(470,142,190,46,"process_refund","ok")+
    A([[310,195],[310,242],[468,242]],"hl","deny + причина",390,230)+
    B(470,220,190,46,"escalate_to_human");
},"Коли правило <b>мусить</b> виконуватись (фінанси, верифікація, compliance) — гарантія в коді (hook / prerequisite gate), а не сильніше формулювання.");

/* 4. PR review */
F("pr",720,310,"Ліворуч: 14 файлів в одному промпті дають непослідовний результат. Праворуч: окремий аналіз кожного файлу, потім cross-file integration pass і звіт",function(){
  var s=T(175,18,"Один прохід","t");
  for(var i=0;i<14;i++){ var c=i%7,r=Math.floor(i/7); s+='<rect class="bx" x="'+(40+c*40)+'" y="'+(36+r*32)+'" width="30" height="24" rx="4"/>'; }
  s+=A([[175,96],[175,128]])+B(65,130,220,44,"1 великий контекст")+A([[175,174],[175,206]],"bad")+B(65,208,220,44,"пропуски, суперечності","bad");
  s+='<line class="ln dash" x1="350" y1="20" x2="350" y2="290"/>';
  s+=T(545,18,"Per-file + integration","t");
  var xs=[390,480,570,660], lb=["файл 1","файл 2","…","файл 14"];
  xs.forEach(function(x,i){ s+=B(x-35,36,70,26,lb[i])+A([[x,62],[x,92]])+B(x-35,94,70,30,"аналіз"); s+=A([[x,124],[545,176]],"hl"); });
  s+=B(445,178,200,44,"cross-file integration pass","hl")+A([[545,222],[545,250]],"ok")+B(475,252,140,36,"звіт","ok");
  return s;
},"Великий PR одним промптом → attention dilution. Розбий: повна увага кожному файлу + окремий прохід для зв'язків між файлами.");

/* 5. Errors */
F("errors",720,320,"Результат інструменту розгалужується: успіх з нулем збігів повертає порожній список; збій повертає isError з категорією, і кожна категорія має свою дію",function(){
  var s=B(20,128,120,54,"Виклик\nінструменту");
  s+=A([[140,145],[198,50]],"ok")+B(200,26,170,48,"Успіх, 0 збігів","ok")+A([[370,50],[418,50]],"ok")+B(420,26,280,48,"results: [] — валідна відповідь","ok");
  s+=A([[140,165],[198,228]],"bad")+B(200,200,170,56,"Збій\nisError: true","bad");
  var leaves=[["transient → retry з backoff","ok"],["validation → виправити вхід","ok"],["business → пояснити, без retry",""],["permission → ескалювати",""]];
  leaves.forEach(function(l,i){ var y=112+i*50; s+=A([[370,228],[428,y+18]])+B(430,y,270,36,l[0]); });
  s+=T(400,100,"errorCategory · isRetryable","lbl","start");
  s+=T(285,160,"не плутати!","lbl");
  return s;
},"Access failure ≠ valid empty result. Помилка несе категорію і <code>isRetryable</code>, щоб агент знав, що робити далі.");

/* 6. Config scopes */
F("scopes",720,290,"Дві колонки: файли в репозиторії потрапляють до всієї команди через git clone; файли в домашній директорії бачить лише власник",function(){
  var s=B(20,40,330,230,"","hl")+T(185,22,"Репозиторій → git clone → уся команда","t");
  ["CLAUDE.md  ·  .claude/CLAUDE.md","CLAUDE.md у піддиректоріях",".claude/rules/*.md  (+ paths)",".claude/commands/ · skills/ · agents/",".claude/settings.json",".mcp.json  (секрети через ${VAR})"].forEach(function(t,i){ s+=T(40,70+i*34,"▸ "+t,"t","start"); });
  s+=B(380,40,320,230,"")+T(540,22,"Лише ти","t");
  ["~/.claude/CLAUDE.md","~/.claude/rules/  ·  commands/  ·  skills/","~/.claude/settings.json","~/.claude.json  (MCP: user / local)",".claude/settings.local.json  (gitignore)","CLAUDE.local.md  (gitignore)"].forEach(function(t,i){ s+=T(400,70+i*34,"▸ "+t,"t","start"); });
  return s;
},"Типова пастка: «у мене працює, у новенького — ні» → правило лежить у <code>~/</code>. Командне — завжди в репозиторії.");

/* 7. Memory + rules */
F("memory",720,300,"Ліворуч стек файлів пам'яті від managed policy до CLAUDE.md піддиректорії; праворуч правило з paths завантажується лише для файлу, що відповідає glob",function(){
  var s=T(170,16,"Що завантажується в контекст","t");
  var L=[["Managed policy (організація)",""],["~/.claude/CLAUDE.md (ти)",""],["./CLAUDE.md · .claude/CLAUDE.md (команда)","hl"],["./CLAUDE.local.md (ти, цей проєкт)",""],["packages/api/CLAUDE.md — коли працюєш там","dash"]];
  L.forEach(function(l,i){ s+=B(20,32+i*50,300,40,l[0],l[1]); });
  s+=T(170,286,"@path імпорти — до 4 рівнів · перевірка: /memory","lbl");
  s+=T(540,16,".claude/rules/ з paths","t");
  s+=B(400,40,280,40,"редагуєш: src/ui/Button.test.tsx","hl");
  s+=A([[470,80],[470,128]],"ok","paths: **/*.test.tsx ✓",480,104,"start");
  s+=B(400,130,140,40,"rules/tests.md","ok");
  s+=A([[610,80],[610,198]],"bad dash","",0,0);
  s+=T(620,150,"terraform/** ✕","lbl","start");
  s+=B(530,200,160,40,"rules/terraform.md","dash",'t tm');
  s+=T(540,268,"не завантажено — менше шуму","lbl");
  return s;
},"Directory CLAUDE.md прив'язаний до однієї папки; правило з <code>paths</code> спрацьовує для відповідних файлів <b>будь-де</b> в репо.");

/* 8. Plan vs direct */
F("plan",720,230,"Рішення: якщо задача зачіпає багато файлів, має кілька підходів або архітектурна — plan mode з дослідженням і погодженням плану; інакше пряме виконання",function(){
  return B(20,90,110,50,"Задача")+A([[130,115],[178,115]])+
    B(180,80,240,70,"Багато файлів? Кілька підходів?\nАрхітектурне рішення?","hl")+
    A([[420,100],[470,48]],"hl","так",438,66,"end")+
    B(472,22,228,52,"Plan mode: read-only дослідження\n→ план → погодження","hl")+
    A([[586,74],[586,112]],"hl")+B(472,114,228,34,"виконання погодженого плану")+
    A([[420,130],[470,190]],"","ні",438,170,"end")+
    B(472,170,228,44,"Пряме виконання\n(баг з відомим stack trace)","ok");
},"Моноліт → мікросервіси, міграція 45+ файлів — plan mode. Один зрозумілий фікс — одразу.");

/* 9. Extraction pipeline */
F("extract",720,290,"Документ іде в Claude з tool_use і схемою, JSON проходить семантичну валідацію; при помилці retry з конкретною помилкою; якщо даних немає в документі, retry не допоможе",function(){
  return B(20,100,110,50,"Документ")+A([[130,125],[168,125]])+
    B(170,95,150,60,"Claude\ntool_use + schema","hl")+A([[320,125],[358,125]],"","JSON",339,112)+
    B(360,95,150,60,"Валідатор\nсуми · дати · правила")+A([[510,125],[578,125]],"ok","ok",544,112)+
    B(580,100,120,50,"Downstream","ok")+
    A([[435,155],[435,215],[245,215],[245,157]],"bad","retry: документ + попередня спроба + конкретні помилки",340,232)+
    T(245,22,"Схема гарантує синтаксис","lbl")+T(435,22,"…семантику — лише валідація","lbl")+
    '<line class="ln dash" x1="245" y1="34" x2="245" y2="93"/><line class="ln dash" x1="435" y1="34" x2="435" y2="93"/>'+
    B(170,252,530,32,"Даних немає в документі → null + прапорець (retry марний)","dash");
},"Nullable поля не дають моделі вигадувати; <code>enum</code> + <code>\"other\"</code> + поле деталізації — для нових категорій.");

/* 10. Batch timeline */
F("batch",720,220,"Часова шкала: синхронний запит повертає відповідь за секунди; батч зазвичай готовий до години, але гарантія лише 24 години",function(){
  var s='<line class="ln" x1="140" y1="190" x2="690" y2="190"/>';
  [["0",140],["1 год",260],["24 год",680]].forEach(function(t){ s+='<line class="ln" x1="'+t[1]+'" y1="185" x2="'+t[1]+'" y2="195"/>'+T(t[1],208,t[0]); });
  s+=T(20,60,"Sync","t","start")+'<rect class="bx ok" x="140" y="46" width="14" height="28" rx="3"/>'+T(170,60,"секунди → pre-merge, чат, агентні цикли","t","start");
  s+=T(20,130,"Batch −50%","t","start")+'<rect class="bx hl" x="140" y="116" width="120" height="28" rx="3"/>'+'<rect class="bx dash" x="260" y="116" width="420" height="28" rx="3"/>';
  s+=T(200,130,"зазвичай","lbl")+T(470,130,"гарантовано лише до 24 год — може затягтися","lbl");
  s+=T(140,166,"→ нічні звіти, аудит, масова extraction · custom_id · без багатоходового tool use","lbl","start");
  return s;
},"Блокуюча задача (розробник чекає) — тільки sync. Batch — коли результат потрібен «до ранку».");

/* 11. Lost in the middle */
F("middle",720,250,"Крива U-подібної форми: модель найкраще використовує інформацію на початку і в кінці контексту, гірше — посередині",function(){
  var s='<line class="ln" x1="80" y1="200" x2="680" y2="200"/><line class="ln" x1="80" y1="200" x2="80" y2="30"/>';
  s+=T(40,115,"увага\nмоделі","lbl");
  s+='<path class="ln hl" fill="none" d="M90,70 C220,200 540,200 670,70"/>';
  s+=T(110,220,"початок","lbl")+T(380,220,"середина","lbl")+T(650,220,"кінець","lbl");
  s+=B(95,16,180,34,"резюме · case facts","ok")+B(485,16,180,34,"питання · інструкції","ok");
  s+=T(380,186,"тут губляться деталі","lbl");
  return s;
},"Ключові факти — на початок (persistent <b>case facts</b>), інструкції — в кінець, середина — чіткі заголовки. Сумаризація не повинна з'їдати суми й дати.");

/* 12. Escalation */
F("escalate",720,340,"Чотири послідовні перевірки: клієнт просить людину, політика не покриває, дія вище повноважень, немає прогресу; будь-яке так веде до ескалації; інакше агент вирішує сам; sentiment і confidence не є критеріями",function(){
  var Q=["Клієнт явно просить людину?","Політика мовчить / потрібен виняток?","Дія вище повноважень (refund > $500)?","Немає прогресу (повторні невдачі)?"], s="";
  Q.forEach(function(q,i){ var y=20+i*64; s+=B(20,y,330,44,q); s+=A([[350,y+22],[478,130]],"hl", i===0?"так → одразу":"так", 400, y+(i<2?14:30)); if(i<3) s+=A([[185,y+44],[185,y+62]],"","",0,0); });
  s+=T(200,282,"ні","lbl","start")+A([[185,276],[185,292]],"ok")+B(20,294,330,40,"Вирішувати самому","ok");
  s+=B(480,100,220,60,"escalate_to_human\n+ структурований handoff","hl");
  s+=B(480,230,220,70,"Не критерії:\nроздратування (sentiment)\nself-reported confidence","bad dash");
  return s;
},"Критерії — явно в system prompt + few-shot граничних випадків. Кілька збігів клієнта → попросити ідентифікатор, а не вгадувати.");

/* 13. Error propagation */
F("errprop",720,260,"Субагент отримав таймаут: тихо повернути порожнє або зупинити все — неправильно; правильно передати структуровану помилку з частковими даними координатору, який вирішує далі",function(){
  return B(20,105,150,50,"Субагент:\nтаймаут","bad")+
    A([[170,120],[218,45]],"bad")+B(220,22,290,44,"повернути [] як «успіх»","bad dash")+X(525,44)+
    A([[170,130],[218,130]],"bad")+B(220,108,290,44,"зупинити весь workflow","bad dash")+X(525,130)+
    A([[170,140],[218,212]],"ok")+B(220,190,290,50,"структурована помилка:\nтип · запит · часткові дані · варіанти","ok")+
    A([[510,215],[543,215]],"hl")+B(545,180,165,70,"Координатор:\nretry / інше джерело /\nанотувати прогалину","hl");
},"Субагент сам ретраїть transient-помилки; координатору віддає лише нерозв'язне — з контекстом, щоб той міг прийняти рішення.");

window.FIGURES = FIG;
window.FIG_PLACES = {loop:"d1-1",hub:"d1-2",enforce:"d1-4",pr:"d1-6",errors:"d2-2",memory:"d3-1",scopes:"d3-2",plan:"d3-4",extract:"d4-4",batch:"d4-5",middle:"d5-1",escalate:"d5-2",errprop:"d5-3"};
})();
