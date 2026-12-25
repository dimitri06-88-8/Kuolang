'use strict'
const $=s=>document.querySelector(s),src=$('#source'),out=$('#out'),py=$('#paint'),nums=$('#numbers')
const icon=n=>'<svg><use href="#'+n+'"/></svg>'
$('#logo').innerHTML=body.map((row,y)=>[...row].map((c,x)=>c===' '?'':'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+palette[c]+'"/>').join('')).join('')
const intro='// Первый полёт\nкурлык main() {\n    пусть имя = "Гоша"\n    куоленг("Привет, я " + имя + "!")\n\n    повтори (3) {\n        взмах()\n        куоленг("Курлык!")\n    }\n}'
const examples=[
 ['Первый полёт','main',intro],
 ['Прогулка по крыше','walk','курлык main() {\n    небо("день")\n    шаг(-70)\n    повтори (4) {\n        шаг(35)\n        взмах()\n    }\n    куоленг("Пора домой!")\n    небо("закат")\n    шаг(-70)\n    небо("ночь")\n}'],
 ['Погода для полёта','weather','курлык main() {\n    пусть ветер = 7\n    если (ветер < 10) {\n        небо("день")\n        куоленг("Летим!")\n        взмах()\n    } иначе {\n        куоленг("Посижу на крыше")\n    }\n}'],
 ['Обратный отсчёт','count','курлык main() {\n    пусть n = 5\n    пока (n > 0) {\n        куоленг(n)\n        n = n - 1\n    }\n    куоленг("Взлетаем!")\n    взмах()\n}'],
 ['Функция и рекурсия','factorial','курлык факториал(n) {\n    если (n <= 1) {\n        верни 1\n    }\n    верни n * факториал(n - 1)\n}\n\nкурлык main() {\n    куоленг(факториал(6))\n}']
]
const blank='курлык main() {\n    \n}'
let file='main.golub',bad=0,working=false,prev=null,timer,dirty=false,chosen=null
function note(s){let e=$('#toast');e.textContent=s;e.hidden=false;clearTimeout(timer);timer=setTimeout(()=>e.hidden=true,2400)}
let files={},entry=file,lesson=-1,handler=null,state=0,adding=false
const stdin=$('#stdin'),arrows=$('#arrows')
function snapshot(){files[file]=src.value;return {file,code:src.value,dirty,files:{...files},entry,lesson,input:stdin.value}}
function persist(){
 try{
  localStorage.setItem('kuolang.1',JSON.stringify({...snapshot(),prev}))
  $('#saved').innerHTML=icon('check')+'Сохранено локально'
  $('#saved').title='Сохранено локально в этом браузере'
 }catch{$('#saved').textContent='Скачай копию файла'}
}
function escapeHTML(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
function highlight(s){
 let html='',p=0
 for(let m of s.matchAll(/\/\/.*|"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*|[=!<>+*/%-]/gu)){
  let v=m[0],ix=m.index
  html+=escapeHTML(s.slice(p,ix));p=ix+v.length
  const k=v.startsWith('//')?'comment':/^["']/.test(v)?'string':/^\d/.test(v)?'num':Kuolang.keywords.includes(v)?'kw':s.slice(p,p+24).trimStart().startsWith('(')?'fn':/^[=!<>+*/%-]/.test(v)?'op':''
  html+=k?'<span class="'+k+'">'+escapeHTML(v)+'</span>':escapeHTML(v)
 }
 return html+escapeHTML(s.slice(p))
}
function scrollCode(){
 py.style.transform='translate('+-src.scrollLeft+'px,'+-src.scrollTop+'px)'
 nums.style.transform='translateY('+-src.scrollTop+'px)'
}
function cursor(){
 let p=src.selectionDirection==='backward'?src.selectionStart:src.selectionEnd,a=src.value.slice(0,p).split('\n')
 $('#cursor').textContent='Стр '+a.length+', Стлб '+(a.at(-1).length+1)
 for(const el of [py,nums]){
  el.querySelector('.active')?.classList.remove('active');el.children[a.length-1]?.classList.add('active')
 }
}
function paint(){
 let lines=src.value.split('\n')
 let row=(s,i)=>'<div class="'+(bad===i+1?'bad':'')+'">'+s+'</div>'
 py.innerHTML=lines.map((s,i)=>row(highlight(s)||' ',i)).join('')
 nums.innerHTML=lines.map((_,i)=>row(i+1,i)).join('')
 $('#filename').textContent=file;cursor();scrollCode()
}
function status(s,k=''){$('#status').textContent=s;$('#status').className=k}
function stop(){
 working=false;stopScene();$('#run').classList.remove('busy');$('#run span').textContent='Запустить'
}
function clearConsole(){resetKeys();stop();out.innerHTML='<span class="dim">Здесь появится вывод программы.</span>';$('#timing').textContent='';status('Готово к запуску','idle');bad=0;paint()}
function resetKeys(){handler=null;arrows.hidden=true}
function inputPanel(show){
 $('#inputToggle').setAttribute('aria-expanded',String(show))
 $('#inputPanel').hidden=!show
}
$('#inputToggle').onclick=()=>{inputPanel($('#inputPanel').hidden);if(!$('#inputPanel').hidden)stdin.focus()}
stdin.oninput=()=>{dirty=true;persist()}
function compileProject(){
 snapshot()
 return Kuolang.compile(files[entry],{files,entry})
}
function run(user=true,key=null){
 if(working&&user&&!key){resetKeys();stop();status('Остановлено','idle');return}
 stop();if(!key){resetKeys();out.replaceChildren();$('#feedback').textContent='';$('#nextLesson').hidden=true}
 bad=0;paint()
 if((user||handler||(!key&&file==='keys.golub'))&&matchMedia('(max-width:760px)').matches){
  src.blur();$('main').classList.add('executed');window.scrollTo(0,0)
 }
 const start=performance.now()
 try{
  const compiled=key?handler:compileProject()
  const res=Kuolang.execute(compiled,{input:stdin.value||!$('#inputPanel').hidden?stdin.value.split('\n'):[],...(key?{entryPoint:'наКлавишу',args:[key,state]}:{})})
  if(compiled.functions.some(f=>f.name==='наКлавишу')){handler=compiled;state=res.value;arrows.hidden=false}
  if(lesson>=0)grade(res,compiled)
  $('#timing').textContent=Math.max(.1,performance.now()-start).toFixed(1).replace('.',',')+' мс'
  $('#timing').title='Время работы интерпретатора без анимации'
  for(let s of res.output){
   let e=document.createElement('div');e.className='row';e.textContent=s||' ';out.append(e)
  }
  while(out.childElementCount>500)out.firstChild.remove()
  if(!res.output.length&&!key)out.innerHTML='<span class="dim">Программа завершилась без вывода.</span>'
  working=true;status('Выполняется…');$('#run').classList.add('busy');$('#run span').textContent='Стоп'
  animate(res.actions,()=>{stop();status(handler?'Стрелки активны':'Выполнено')},!!key)
 }catch(e){
  resetKeys()
  if(e.file&&e.file!==file&&Object.hasOwn(files,e.file))switchFile(e.file)
  if(e.message.includes('«Ввод»'))inputPanel(true)
  bad=e.line||1;paint();$('#timing').textContent='';status('Ошибка','error')
  let link=document.createElement('button');link.className='error'
  link.textContent='Строка '+bad+', столбец '+(e.col||1)
  link.style.padding='0';link.title='Перейти к ошибке'
  link.onclick=()=>{
   const p=src.value.split('\n').slice(0,bad-1).reduce((s,x)=>s+x.length+1,0)+(e.col||1)-1
   src.focus();src.setSelectionRange(p,p);src.scrollTop=Math.max(0,(bad-3)*parseFloat(getComputedStyle(src).lineHeight));cursor()
  }
  out.append(link,document.createTextNode(e.message));src.scrollTop=Math.max(0,(bad-3)*parseFloat(getComputedStyle(src).lineHeight))
 }
 out.scrollTop=key?out.scrollHeight:0
}
function change(){
 if(working)stop()
 resetKeys();dirty=true;bad=0;paint();persist();$('#feedback').textContent='';$('#nextLesson').hidden=true
 status('Код изменён','idle');$('#timing').textContent=''
}
src.oninput=change;src.onscroll=scrollCode
document.addEventListener('selectionchange',()=>{if(document.activeElement===src)cursor()})
function insert(s){
 src.focus()
 if(!document.execCommand?.('insertText',false,s)){src.setRangeText(s,src.selectionStart,src.selectionEnd,'end');change()}
}
src.addEventListener('keydown',e=>{
 if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();insert('    ')}
 if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey&&!e.isComposing){
  e.preventDefault();let line=src.value.slice(0,src.selectionStart).split('\n').at(-1)
  insert('\n'+line.match(/^\s*/)[0]+(line.trimEnd().endsWith('{')?'    ':''))
 }
})
for(let s of ['⇥','{','}','[',']',':',',','(',')','"','=','+','-','/','<','>']){
 const b=document.createElement('button');b.textContent=s;b.onpointerdown=e=>e.preventDefault();b.onclick=()=>insert(s==='⇥'?'    ':s);$('#keys').append(b)
}
function showTabs(){
 const tabs=$('#tabs');tabs.replaceChildren();tabs.hidden=Object.keys(files).length===1
 for(const n of Object.keys(files)){
  const b=menuBtn(tabs,(n===entry?'▶ ':'')+n,()=>switchFile(n))
  b.classList.toggle('selected',n===file)
 }
}
function switchFile(n){
 files[file]=src.value;file=n;src.value=files[n];src.setSelectionRange(0,0);src.scrollTop=src.scrollLeft=0
 bad=0;showTabs();paint();persist()
}
function loadCode(name,code,execute=false,edited=false,config={}){
 prev=snapshot()
 file=name;src.value=code;dirty=edited;src.scrollTop=src.scrollLeft=0;src.setSelectionRange(0,0)
 files={...config.files,[file]:code};entry=config.entry||name;lesson=config.lesson??-1
 stdin.value=config.input??'';inputPanel(!!stdin.value)
 showTabs();showLesson();persist();clearConsole()
 if(execute)run(false)
 else animate([],()=>{})
}
function choose(...args){
 if(dirty){
  chosen=args;$('#confirm').showModal()
 }else loadCode(...args)
}
$('#replace').onclick=()=>{$('#confirm').close();loadCode(...chosen)}
function menuBtn(el,txt,fn){let b=document.createElement('button');b.textContent=txt;b.onclick=fn;el.append(b);return b}
for(let [title,n,code] of examples)menuBtn($('#samples'),title,()=>choose(n+'.golub',code,true))
const advanced={"flock": "класс Голубь {\n    курлык старт(имя) {\n        это.имя = имя\n        это.зёрна = 0\n    }\n    курлык клевать(n) {\n        это.зёрна = это.зёрна + n\n        верни это.имя + \" съел \" + это.зёрна\n    }\n}\nкурлык main() {\n    пусть стая = [Голубь(\"Гоша\"), Голубь(\"Филя\")]\n    пусть корм = {\"пшено\": 4, \"рис\": 3}\n    куоленг(стая[0].клевать(корм[\"рис\"]))\n    куоленг(стая[1].клевать(корм[\"пшено\"]))\n}", "input": "// Ввод — одна строка с твоим именем\nкурлык main() {\n    пусть имя = обрежь(ввод())\n    куоленг(\"Привет, \" + имя + \"!\")\n    куоленг(\"Зёрен найдено \" + случайно(1, 10))\n}", "drawing": "импорт \"graphics\"\nкурлык main() {\n    небо(\"ночь\")\n    пусть x = 15\n    повтори (12) {\n        очисти()\n        рамка(8, 8, 284, 164, \"#b5a4ff\")\n        круг(x, 36, 7, \"#ffec90\")\n        кадр(90)\n        x = x + 24\n    }\n    куоленг(\"Звезда пролетела!\")\n}", "keys": "курлык main() {\n    куоленг(\"Управляй стрелками!\")\n    верни 0\n}\nкурлык наКлавишу(код, счёт) {\n    если (код == \"ArrowLeft\") { шаг(-15) }\n    если (код == \"ArrowRight\") { шаг(15) }\n    если (код == \"ArrowUp\") {\n        взмах()\n        счёт = счёт + 1\n        куоленг(\"Прыжков \" + счёт)\n    }\n    если (код == \"ArrowDown\") { небо(\"ночь\") }\n    верни счёт\n}", "route": "импорт \"flight\"\nкурлык main() {\n    куоленг(маршрут(3, 4))\n}", "flight": "импорт \"math\"\nкурлык маршрут(x, y) {\n    верни \"До крыши \" + гипотенуза(x, y) + \" м\"\n}"}
for(const [k,title] of Object.entries({input:'Ввод и случайные числа',flock:'Стая и классы',drawing:'Падающая звезда',keys:'Управление стрелками',route:'Модули и KORM'})){
 menuBtn($('#samples'),title,()=>choose(k+'.golub',advanced[k],true,false,k==='route'?{files:{'flight.golub':advanced.flight}}:k==='input'?{input:'Гоша'}:{}))
}
const restore=menuBtn($('#files'),'Предыдущая копия',()=>{if(prev)loadCode(prev.file,prev.code,false,prev.dirty,prev)})
function menus(except){
 for(let [id,box] of [['file','files'],['examples','samples']]){
  const btn=$('#'+id),m=$('#'+box)
  if(btn===except)m.hidden=!m.hidden;else m.hidden=true
  btn.setAttribute('aria-expanded',String(!m.hidden))
 }
 restore.hidden=!prev
}
document.onclick=e=>{menus(e.target.closest('#file,#examples'));if(e.target.closest('[data-close]'))e.target.closest('dialog').close()}
function download(name,href){
 let a=document.createElement('a');a.href=href;a.download=name;document.body.append(a);a.click();a.remove()
}
function save(){
 let url=URL.createObjectURL(new Blob([src.value],{type:'text/plain;charset=utf-8'}))
 download(file,url);setTimeout(()=>URL.revokeObjectURL(url),10000)
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);note('Код скопирован')}
 catch{const a=document.createElement('textarea');a.value=text;($('dialog[open]')||document.body).append(a);a.select();const ok=document.execCommand('copy');a.remove();note(ok?'Код скопирован':'Скопируй выделенный текст вручную')}
}
$('#fresh').onclick=()=>choose('main.golub',blank)
$('#save').onclick=save;$('#engine').onclick=()=>download('kuolang.js','kuolang.js')
$('#open').onclick=()=>{adding=false;$('#pick').click()}
$('#importfile').onclick=()=>{adding=true;$('#pick').click()}
$('#pick').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return
 try{
  if(f.size>1600000)throw Error()
  let s=(await f.text()).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  if(f.name.endsWith('.gnezdo')){
   const p=JSON.parse(s)
   if(adding||!p.files||!validFile(p.entry)||!Object.hasOwn(p.files,p.entry)||Object.keys(p.files).length>60||
    Object.entries(p.files).some(([n,v])=>!validFile(n)||typeof v!=='string'||v.length>60000))throw Error()
   choose(p.entry,p.files[p.entry],false,false,{files:p.files,entry:p.entry});return
  }
  if(s.length>60000||s.includes('\0'))throw Error()
  const n=f.name.replace(/\.(golub|txt)$/i,'')+'.golub'
  if(adding){addModule(n,s);return}
  choose(validFile(n)?n:'main.golub',s)
 }catch{note('Проверь формат .gnezdo или .golub и размер файла.')}
}
$('#copyCode').onclick=()=>copy(src.value)
$('#run').onclick=()=>run();$('#clear').onclick=clearConsole
$('#help').onclick=()=>$('#guide').showModal()
function zoom(){
 let big=$('.scene').classList.toggle('big')
 $('#expand').title=big?'Свернуть сцену':'Развернуть сцену'
 $('#expand').setAttribute('aria-label',$('#expand').title);$('#expand').innerHTML=icon(big?'close':'wide')
}
$('#expand').onclick=zoom
document.onkeydown=e=>{
 if($('dialog[open]'))return
 if(handler&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.key.startsWith('Arrow')&&!['TEXTAREA','INPUT'].includes(e.target.tagName)){
  e.preventDefault();if(!e.repeat)run(false,e.key);return
 }
 if(e.key==='Escape'){menus();if($('.big'))zoom()}
 if(e.ctrlKey||e.metaKey){
  if(e.key==='Enter'){e.preventDefault();run()}
  if(e.code==='KeyS'){e.preventDefault();save()}
 }
}
const guide=[
 ['Первый запуск','Код начинается с функции main. Команды разделяй переносами строк или точкой с запятой. Текст после // — комментарий. Нажми «Запустить» или Ctrl + Enter.','курлык main() {\n    куоленг("Курлык!")\n}'],
 ['Голубь на крыше','взмах() подбрасывает голубя. шаг(25) проходит четверть пути от центра до правого края. Отрицательное число ведёт влево. У неба три состояния — «день», «закат» и «ночь». Каждый запуск начинается с центра крыши на закате. Команды анимации проигрываются по очереди после вычислений.','небо("день")\nшаг(-50)\nвзмах()\nнебо("ночь")'],
 ['Переменные и вывод','Вставляй короткие примеры внутрь main. Объяви имя через «пусть», затем меняй значение через =. Команда куоленг выводит одно значение. Строки можно складывать с числами.','пусть зёрна = 8\nзёрна = зёрна + 2\nкуоленг("Зёрен осталось " + зёрна)'],
 ['Условия','Сравнения ==, !=, <, >, <=, >=. Логические операции «и», «или», «не». Логические значения «истина» и «ложь». Ноль и пустая строка считаются ложью.','пусть t = 18\nесли (t > 0 и t < 25) {\n    взмах()\n} иначе {\n    куоленг("Остаюсь дома")\n}'],
 ['Циклы','«повтори» принимает целое число от нуля. «пока» проверяет условие перед каждым повтором.','повтори (2) {\n    взмах()\n}\nпусть x = 3\nпока (x > 0) {\n    куоленг(x)\n    x = x - 1\n}'],
 ['Числа и строки','Используй +, -, *, / и % для остатка от деления. Дробная часть пишется через точку. Кавычки внутри строки экранируй обратной косой чертой.','куоленг(число("15") % 4)\nкуоленг(округли(4.7))\nкуоленг(длина("голубь"))\nкуоленг(текст(123) + " г")'],
 ['Свои функции','Объявляй их рядом с main. Параметры видны только внутри функции. Без «верни» результат равен нулю.','курлык сумма(a, b) {\n    верни a + b\n}\nкурлык main() {\n    куоленг(сумма(5, 7))\n}'],
 ['Файлы и лимиты','Черновик и одна предыдущая копия хранятся в этом браузере, если разрешено локальное хранилище. Через «Файл» можно скачать .golub (Ctrl + S), открыть его на другом устройстве или забрать сам интерпретатор. Лимит одного запуска — 50 000 шагов, 500 строк вывода, 100 команд сцены и 64 уровня вызовов.'],
 ['Запуск через Node.js','Скачай интерпретатор kuolang.js и программу main.golub в одну папку. Команда ниже покажет вывод и очередь действий без графики.',"node -e \"const k=require('./kuolang.js'); console.log(k.run(require('fs').readFileSync('main.golub','utf8')))\""]
]
for(const b of arrows.children)b.onclick=()=>{if(handler)run(false,b.dataset.key)}
function validFile(n){return typeof n==='string'&&n.endsWith('.golub')&&Kuolang.moduleName.test(n.slice(0,-6))}
function addModule(n,code){
 if(!validFile(n)||Object.hasOwn(files,n)||Object.keys(files).length>=60){
  note('Имя занято, недопустимо или в проекте уже 60 файлов.');return false
 }
 files[n]=code;dirty=true;switchFile(n);clearConsole();return true
}
$('#addfile').onclick=()=>{$('#modErr').textContent='';$('#modName').value='';$('#newModule').showModal()}
$('#newModule form').onsubmit=e=>{
 e.preventDefault()
 const n=$('#modName').value.trim()
 if(addModule(n+'.golub','// В основном файле добавь импорт "' +n+'"\nкурлык пример(x) {\n    верни x * 2\n}\n'))$('#newModule').close()
 else $('#modErr').textContent='Выбери свободное имя из букв и цифр, начни с буквы.'
}
function blobSave(name,data){
 const url=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
 download(name,url);setTimeout(()=>URL.revokeObjectURL(url),10000)
}
$('#project').onclick=()=>{
 snapshot()
 const data=JSON.stringify({format:1,entry,files},null,2)
 if(new Blob([data]).size>1600000){note('Проект слишком велик для импорта. Скачай модули отдельно.');return}
 blobSave(entry.slice(0,-6)+'.gnezdo',data)
}
$('#build').onclick=()=>{
 try{blobSave(entry.slice(0,-6)+'.klub',Kuolang.encode(compileProject()));note('КЛЮВ · байт-код собран')}
 catch(e){note(e.file+' · '+e.line+' · '+e.message)}
}
function picker(title,text){
 $('#pickTitle').textContent=title
 const box=$('#choices');box.replaceChildren()
 const p=document.createElement('p');p.textContent=text;box.append(p)
 $('#picker').showModal();return box
}
$('#korm').onclick=()=>{
 const box=picker('KORM · пакеты','Все три пакета доступны через импорт. Добавь локальную копию в проект, чтобы изменить её код.')
 for(const [n,s] of Object.entries(Kuolang.packages)){
  const installed=Object.hasOwn(files,n+'.golub')
  menuBtn(box,(installed?'Открыть ':'Добавить ')+n+'  ·  '+({math:'Гипотенуза и квадрат',text:'Слова и регистр',graphics:'Точка и рамка'})[n],()=>{
   $('#picker').close();if(installed)switchFile(n+'.golub');else addModule(n+'.golub',s)
  })
 }
}
const lessons=[
 ['Первый курлык','Измени текст. В консоли должно появиться ровно «Привет!» без кавычек.','куоленг("Курлык!")',r=>r.output.join('\n')==='Привет!'],
 ['Стая','Исправь число в цикле. Голубь должен взмахнуть три раза.','повтори (1) {\n        взмах()\n    }',r=>r.actions.filter(a=>a[0]==='взмах').length===3],
 ['Кормушка','Выведи последний элемент массива. Первый индекс равен нулю.','пусть корм = [3, 7, 12]\n    куоленг(корм[0])',r=>r.output.join('')==='12'],
 ['Строка на входе','Выведи имя в верхнем регистре. Оберни имя в заглавные(). Проверь ещё одно имя.','пусть имя = ввод()\n    куоленг(имя)',(r,p)=>['Гоша','Филя'].every(x=>Kuolang.execute(p,{input:[x]}).output.join('')===x.toUpperCase()),'Гоша'],
 ['Рисование','Перемести круг в центр сцены 300 × 180. Радиус и цвет оставь как есть.','круг(40, 50, 12, "#ffbb55")',r=>r.actions.some(a=>a.join('|')==='круг|150|90|12|#ffbb55')],
 ['Доставка','Удвой расстояние внутри функции. Программа проверит её на разных числах.','куоленг(тудаОбратно(6))',(r,p)=>[3,6,17].every(x=>Kuolang.execute(p,{entryPoint:'тудаОбратно',args:[x]}).value===2*x),'','курлык тудаОбратно(x) {\n    верни x\n}\n\n']
]
let solved=[]
try{const v=JSON.parse(localStorage.getItem('kuolang.solved'));if(Array.isArray(v))solved=v.filter(n=>lessons[n])}catch{}
function beginLesson(n){
 const l=lessons[n]
 choose('lesson'+(n+1)+'.golub',(l[5]||'')+'курлык main() {\n    '+l[2]+'\n}',false,false,{lesson:n,input:l[4]})
}
function showLesson(){
 $('#quest').hidden=!lessons[lesson];$('#feedback').textContent='';$('#nextLesson').hidden=true
 if(lessons[lesson]){
  $('#qname').textContent=(lesson+1)+' / '+lessons.length+' · '+lessons[lesson][0]
  $('#qtext').textContent=lessons[lesson][1]
 }
}
function grade(result,program){
 let passed=false
 try{passed=lessons[lesson][3](result,program)}catch{}
 $('#feedback').textContent=passed?'✓ Получилось!':'Пока не совпало. Попробуй ещё раз.'
 $('#nextLesson').hidden=!passed||lesson===lessons.length-1
 if(passed&&!solved.includes(lesson)){
  solved.push(lesson);try{localStorage.setItem('kuolang.solved',JSON.stringify(solved))}catch{}
 }
}
$('#learn').onclick=()=>{
 const box=picker('Школа полёта · '+solved.length+' / '+lessons.length,'Выбери задание, поправь программу и нажми «Запустить». Прогресс сохраняется в этом браузере.')
 lessons.forEach(([title],n)=>menuBtn(box,(solved.includes(n)?'✓ ':n+1+'. ')+title,()=>{$('#picker').close();beginLesson(n)}))
}
$('#nextLesson').onclick=()=>{if(lesson>=0&&lesson<lessons.length-1)beginLesson(lesson+1)}
$('#leave').onclick=()=>{lesson=-1;showLesson();persist()}
guide.splice(1,0,
 ['Ввод и случайность','Открой «Ввод» в консоли. Каждый ввод() читает строку. Функция случайно(a,b) выбирает целое от a до b включительно.','куоленг("Привет, " + ввод())\nкуоленг(случайно(1, 6))'],
 ['Массивы и словари','Индексы начинаются с нуля. Команды добавь и удали изменяют коллекцию. Есть также ключи(словарь), есть(коллекция, ключ), тип(x).','пусть а = [1, 2]\nдобавь(а, 3)\nпусть книга = {"Гоша": а[2]}\nкнига["Гоша"] = 5\nкуоленг(книга.Гоша)'],
 ['Математика и текст','Математика — корень, степень, модуль, синус, косинус, минимум, максимум, вниз и вверх. Строки — заглавные, строчные, раздели, соедини, срез, замени и обрежь.','куоленг(степень(3, 2))\nкуоленг(соедини(["Кур", "лык"], ""))'],
 ['Классы','Метод старт запускается при создании объекта. Внутри методов используй это для полей и вызовов. См. пример «Стая и классы».',advanced.flock],
 ['Сцена и клавиши','Координаты от (0, 0) до (300, 180). Цвет в формате #RRGGBB. Доступны круг(x,y,r,цвет), прямоугольник(x,y,w,h,цвет), линия(x1,y1,x2,y2,цвет), очисти() и кадр(мс). На узких экранах сцена масштабируется. Функция наКлавишу получает название клавиши и результат прошлого вызова, в первый раз — результат main. Нажимай кнопки сцены или стрелки вне редактора.',advanced.keys],
 ['Проекты и KORM','Файл → Добавить модуль создаёт вкладку. Импортируй его по имени. Запуск всегда начинается в файле со значком ▶. Пакеты math, text и graphics встроены. Локальные модули с таким же именем имеют приоритет. Скачай проект .gnezdo для переноса всех исходников. КЛЮВ собирает файл .klub для консольной утилиты.','импорт "math"\nкурлык main() {\n    куоленг(гипотенуза(3, 4))\n}']
)
for(let [title,desc,code] of guide){
 const h=document.createElement('h2'),p=document.createElement('p')
 h.textContent=title;p.textContent=desc;$('#manual').append(h,p)
 if(code){let pre=document.createElement('pre');pre.innerHTML=code.split('\n').map(highlight).join('\n');let btn=menuBtn(pre,'',()=>copy(code));btn.innerHTML=icon('copy');btn.title='Копировать';btn.setAttribute('aria-label',btn.title);$('#manual').append(pre)}
}
let initial
try{initial=JSON.parse(localStorage.getItem('kuolang.1'))}catch{}
if(initial&&typeof initial.code==='string'){
 file=validFile(initial.file)?initial.file:'main.golub';src.value=initial.code;prev=initial.prev;dirty=!!initial.dirty
 files=initial.files||{};entry=initial.entry||file;lesson=initial.lesson??-1;stdin.value=initial.input||'';inputPanel(!!stdin.value)
}
else src.value=intro
src.setSelectionRange(0,0);persist();showTabs();showLesson();resizeScene();run(false)
