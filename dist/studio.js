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
let file='main.golub',bad=0,working=false,prev=null,timer,last='',dirty=false,chosen=null
function note(s){let e=$('#toast');e.textContent=s;e.hidden=false;clearTimeout(timer);timer=setTimeout(()=>e.hidden=true,2400)}
function persist(){
 try{
  localStorage.setItem('kuolang.1',JSON.stringify({file,code:src.value,prev,dirty}))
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
function clearConsole(){stop();out.innerHTML='<span class="dim">Здесь появится вывод программы.</span>';$('#timing').textContent='';status('Готово к запуску','idle');bad=0;paint()}
function run(user=true){
 if(working&&user){stop();status('Остановлено','idle');return}
 stop();out.replaceChildren();bad=0;paint()
 if(user&&matchMedia('(max-width:760px)').matches){
  src.blur();$('main').classList.add('executed');window.scrollTo(0,0)
 }
 const start=performance.now()
 try{
  let res=Kuolang.run(src.value)
  $('#timing').textContent=Math.max(.1,performance.now()-start).toFixed(1).replace('.',',')+' мс'
  $('#timing').title='Время работы интерпретатора без анимации'
  for(let s of res.output){
   let e=document.createElement('div');e.className='row';e.textContent=s||' ';out.append(e)
  }
  if(!res.output.length)out.innerHTML='<span class="dim">Программа завершилась без вывода.</span>'
  working=true;status('Выполняется…');$('#run').classList.add('busy');$('#run span').textContent='Стоп'
  animate(res.actions,()=>{stop();status('Выполнено')})
 }catch(e){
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
 out.scrollTop=0
}
function change(){
 if(working)stop()
 dirty=true;bad=0;paint();persist()
 status('Код изменён','idle');$('#timing').textContent=''
}
src.oninput=change;src.onscroll=scrollCode
document.addEventListener('selectionchange',()=>{if(document.activeElement===src)cursor()})
function insert(s){
 src.focus()
 if(!document.execCommand('insertText',false,s)){src.setRangeText(s,src.selectionStart,src.selectionEnd,'end');change()}
}
src.addEventListener('keydown',e=>{
 if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();insert('    ')}
 if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey&&!e.isComposing){
  e.preventDefault();let line=src.value.slice(0,src.selectionStart).split('\n').at(-1)
  insert('\n'+line.match(/^\s*/)[0]+(line.trimEnd().endsWith('{')?'    ':''))
 }
})
for(let s of ['⇥','{','}','(',')','"','=','+','-','/','<','>']){
 const b=document.createElement('button');b.textContent=s;b.onpointerdown=e=>e.preventDefault();b.onclick=()=>insert(s==='⇥'?'    ':s);$('#keys').append(b)
}
function loadCode(name,code,execute=false,edited=false){
 prev={file,code:src.value,dirty}
 file=name;src.value=code;dirty=edited;src.scrollTop=src.scrollLeft=0;src.setSelectionRange(0,0)
 persist();clearConsole()
 if(execute)run(false)
 else animate([],()=>{})
}
function choose(...args){
 if(dirty&&src.value.trim()){
  chosen=args;$('#confirm').showModal()
 }else loadCode(...args)
}
$('#replace').onclick=()=>{$('#confirm').close();loadCode(...chosen)}
function menuBtn(el,txt,fn){let b=document.createElement('button');b.textContent=txt;b.onclick=fn;el.append(b);return b}
for(let [title,n,code] of examples)menuBtn($('#samples'),title,()=>choose(n+'.golub',code,true))
const restore=menuBtn($('#files'),'Предыдущая копия',()=>{if(prev)loadCode(prev.file,prev.code,false,prev.dirty)})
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
$('#open').onclick=()=>$('#pick').click()
$('#pick').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return
 try{
  if(f.size>240000)throw Error()
  let s=(await f.text()).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  if(s.length>60000||s.includes('\0'))throw Error()
  choose(f.name.replace(/\.(golub|txt)$/i,'')+'.golub',s)
 }catch{note('Нужен текстовый файл до 60 000 символов.')}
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
for(let [title,desc,code] of guide){
 const h=document.createElement('h2'),p=document.createElement('p')
 h.textContent=title;p.textContent=desc;$('#manual').append(h,p)
 if(code){let pre=document.createElement('pre');pre.innerHTML=code.split('\n').map(highlight).join('\n');let btn=menuBtn(pre,'',()=>copy(code));btn.innerHTML=icon('copy');btn.title='Копировать';btn.setAttribute('aria-label',btn.title);$('#manual').append(pre)}
}
let initial
try{initial=JSON.parse(localStorage.getItem('kuolang.1'))}catch{}
if(initial&&typeof initial.code==='string'){file=initial.file;src.value=initial.code;prev=initial.prev;dirty=!!initial.dirty}
else src.value=intro
src.setSelectionRange(0,0);persist();resizeScene();run(false)
