/* Kuolang 1.0 — compiler and stack VM. No host-language evaluation. */
(function(root){
'use strict'
function err(t,message){ throw Object.assign(new Error(message),{file:t.file,line:t.l,col:t.c}) }
const rx=/[ \t\r\n]+|\/\/[^\n]*|"(?:\\[^\n]|[^"\\\n])*"|'(?:\\[^\n]|[^'\\\n])*'|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*|[=!<>]=|[-+*/%(){}\[\].:=,;<>]|[\s\S]/guy
function lex(src,file){
 let l=1,c=1,all=[]
 if(src.length>60000)err({l,c,file},'Максимум 60 000 символов в программе.')
 rx.lastIndex=0
 for(let m;(m=rx.exec(src));){
  let v=m[0]
  if(!/^\s|^\/\//.test(v)){
   if(v==='"'||v==="'")err({l,c,file},'Закрой строку такой же кавычкой.')
   if(!/^[\p{L}_\d"'+*/%(){}\[\].:=,;<>-]|^!=/u.test(v))err({l,c,file},'Неизвестный символ «'+v+'».')
   all.push({v,l,c,file})
  }
  let parts=v.split('\n')
  l+=parts.length-1;c=parts.length===1?c+v.length:1+parts.at(-1).length
 }
 all.push({v:'',l,c,file});return all
}
const ops=new Map([['или',1],['и',2],['==',3],['!=',3],['>',4],['<',4],['>=',4],['<=',4],['+',5],['-',5],['*',6],['/',6],['%',6]])
const keywords='курлык пусть если иначе пока повтори верни истина ложь не и или импорт класс это'.split(' ')
const arity={
 куоленг:1, взмах:0, шаг:1, небо:1, длина:1, число:1, текст:1, округли:1,
 ввод:0, случайно:2, добавь:2, удали:2, ключи:1, есть:2, тип:1,
 модуль:1, корень:1, степень:2, синус:1, косинус:1, минимум:2, максимум:2, вниз:1, вверх:1,
 заглавные:1, строчные:1, раздели:2, соедини:2, срез:3, замени:3, обрежь:1,
 круг:4, линия:5, прямоугольник:5, очисти:0, кадр:1
}
const builtins=Object.keys(arity)
const packages={
 math:'курлык квадрат(x) { верни x * x }\nкурлык гипотенуза(a,b) { верни корень(квадрат(a) + квадрат(b)) }\nкурлык пи() { верни 3.141592653589793 }',
 graphics:'курлык точка(x,y,цвет) { круг(x,y,2,цвет) }\nкурлык рамка(x,y,w,h,c) {\n    линия(x,y,x+w,y,c)\n    линия(x+w,y,x+w,y+h,c)\n    линия(x+w,y+h,x,y+h,c)\n    линия(x,y+h,x,y,c)\n}',
 text:'курлык слова(s) { верни раздели(обрежь(s), " ") }\nкурлык крик(s) { верни заглавные(s) + "!" }'
}
const moduleName=/^[\p{L}_][\p{L}\p{N}_-]{0,63}$/u
// Numeric instructions. Each instruction carries its source location.
const instructions='PUSH GET DEF SET DROP CALL ARRAY DICT READ WRITE SEND THIS UN BIN ENTER EXIT JUMP FALSE TRUE BOOL COUNT NEXT END RETURN'.split(' ')
const op=Object.fromEntries(instructions.map((n,i)=>[n,i]))
function compile(src,{files={},entry='main.golub',resolve,library=true}={}){
 const functions=[],classes=[],names=new Set(builtins),done=new Set(),visiting=new Set()
 let total=0
 function parse(source,file,origin){
  if(visiting.has(file))err(origin,'Циклический импорт «'+file+'».')
  if(done.has(file))return
  if(typeof source!=='string'||(total+=source.length)>300000||visiting.size>=24||done.size>=60)
   err(origin,'Слишком большой проект или неверный модуль.')
  visiting.add(file)
  const tokens=lex(source,file)
  let i=0,depth=0,code=[]
  const peek=()=>tokens[i],take=()=>tokens[i++],eat=x=>peek().v===x&&take()
  function need(x){return eat(x)||err(peek(),'Ожидается «'+x+'»'+(peek().v?' перед «'+peek().v+'»':' в конце файла')+'.')}
  function name(){let t=peek();if(!/^[\p{L}_]/u.test(t.v)||keywords.includes(t.v))err(t,'Здесь нужно имя.');return take()}
  function start(){if(++depth>120)err(peek(),'Слишком глубокая вложенность.')}
  function group(){need('(');let x=expr();need(')');return x}
  function list(end,read){
   let items=[]
   if(!eat(end)){do{items.push(read())}while(eat(','));need(end)}
   return items
  }
  function string(){
   if(!/^["']/.test(peek().v))err(peek(),'Ожидается строка в кавычках.')
   return take().v.slice(1,-1).replace(/\\(.)/g,(_,z)=>z==='n'?'\n':z==='t'?'\t':z)
  }
  function expr(p=0){
   start()
   const t=peek(),v=t.v
   let a
   if(eat('-')||eat('не'))a={t,k:'UN',a:expr(7)}
   else if(v==='(')a=group()
   else if(/^\d/.test(v)){take();a={t,k:'PUSH',value:Number(v)}}
   else if(/^["']/.test(v))a={t,k:'PUSH',value:string()}
   else if(eat('истина')||eat('ложь'))a={t,k:'PUSH',value:v==='истина'}
   else if(eat('это'))a={t,k:'THIS'}
   else if(eat('['))a={t,k:'ARRAY',args:list(']',expr)}
   else if(eat('{'))a={t,k:'DICT',args:list('}',()=>{const key=expr();need(':');return [key,expr()]}).flat()}
   else {name();a=eat('(')?{t,k:'CALL',args:list(')',expr)}:{t,k:'GET'}}
   for(;;){
    if(eat('[')){const key=expr();need(']');a={k:'READ',a,key,t}}
    else if(eat('.')){
     const id=name()
     a=eat('(')?{k:'SEND',t:id,a,args:list(')',expr)}:{k:'READ',a,t:id,key:{k:'PUSH',t:id,value:id.v}}
    }else break
   }
   while(ops.get(peek().v)>p){let o=take();a={k:'BIN',t:o,a,b:expr(ops.get(o.v))}}
   depth--;return a
  }
  function emit(t,k,arg=null){return code.push([op[k],arg,t.l,t.c])-1}
  function patch(at){code[at][1]=code.length}
  function gen(e,d=0){
   if(d>160)err(e.t,'Раздели выражение на несколько строк.')
   const sub=z=>gen(z,d+1),{t,k}=e
   if(e.a)sub(e.a)
   if(e.key)sub(e.key)
   if(k==='BIN'&&(t.v==='и'||t.v==='или')){
    const short=t.v==='и',j=emit(t,short?'FALSE':'TRUE')
    sub(e.b);emit(t,'BOOL');const exit=emit(t,'JUMP')
    patch(j);emit(t,'PUSH',!short);patch(exit);return
   }
   if(e.b)sub(e.b)
   if(e.args)e.args.forEach(sub)
   if(k==='PUSH'&&typeof e.value==='number'&&!Number.isFinite(e.value))err(t,'Слишком большое число.')
   emit(t,k,k==='PUSH'?e.value:k==='CALL'||k==='SEND'?[t.v,e.args.length]:e.args?e.args.length:t.v)
  }
  function block(scoped=true){
   start();const first=need('{')
   if(scoped)emit(first,'ENTER')
   while(peek().v&&peek().v!=='}'){
    const t=peek()
    if(eat(';'))continue
    if(eat('если')){
     gen(group());const j=emit(t,'FALSE');block()
     if(eat('иначе')){const after=emit(t,'JUMP');patch(j);block();patch(after)}
     else patch(j)
     continue
    }
    if(eat('пока')){
     const top=code.length;gen(group());const j=emit(t,'FALSE')
     block();emit(t,'JUMP',top);patch(j);continue
    }
    if(eat('повтори')){
     gen(group());emit(t,'COUNT');const j=emit(t,'NEXT')
     block();emit(t,'JUMP',j);patch(j);emit(t,'END');continue
    }
    if(eat('пусть')){const id=name();need('=');gen(expr());emit(id,'DEF',id.v)}
    else if(eat('верни')){gen(expr());emit(t,'RETURN')}
    else{
     const x=expr()
     if(eat('=')){
      if(x.k==='READ'){gen(x.a);gen(x.key);gen(expr());emit(t,'WRITE')}
      else if(x.k==='GET'){gen(expr());emit(t,'SET',x.t.v)}
      else err(t,'Слева должно быть имя, поле или элемент коллекции.')
     }else{
      if(!['CALL','SEND'].includes(x.k))err(t,'Вызови функцию или присвой значение.')
      gen(x);emit(t,'DROP')
     }
    }
    if(!eat(';')&&peek().v&&peek().v!=='}'&&peek().l===tokens[i-1].l)err(peek(),'Перенеси команду на новую строку или поставь «;».')
   }
   const end=need('}');if(scoped)emit(end,'EXIT');depth--
  }
  function reserve(id){
   if(names.has(id.v))err(id,'Имя «'+id.v+'» уже занято.')
   names.add(id.v)
  }
  function fn(cls){
   need('курлык');const id=name()
   if(!cls)reserve(id)
   need('(');const params=list(')',()=>name().v)
   if(new Set(params).size!==params.length)err(id,'Имена параметров должны различаться.')
   const key=(cls?cls+'.':'')+id.v
   if(cls)reserve({...id,v:key})
   code=[];block(false);emit(id,'PUSH',0);emit(id,'RETURN')
   functions.push({name:key,params,file,code})
  }
  while(peek().v){
   const t=peek()
   if(eat('импорт')){
    const n=string().replace(/\.golub$/,'')
    if(!moduleName.test(n))err(t,'Укажи имя модуля без пути.')
    const path=n+'.golub'
    let dep=Object.hasOwn(files,path)?files[path]:resolve?.(n)
    if(dep==null&&library&&Object.hasOwn(packages,n))dep=packages[n]
    if(dep==null)err(t,'Не найден модуль «'+n+'». Добавь '+path+' в проект.')
    parse(dep,path,t);eat(';')
   }else if(eat('класс')){
    const id=name();reserve(id);classes.push(id.v);need('{')
    while(peek().v&&peek().v!=='}')fn(id.v)
    need('}')
   }else fn()
  }
  visiting.delete(file);done.add(file)
 }
 parse(src,entry,{file:entry,l:1,c:1})
 if(!functions.some(f=>f.name==='main'))err({file:entry,l:1,c:1},'Добавь точку входа курлык main() { … }.')
 return {format:'KLUB1',classes,functions}
}
class Instance{constructor(name){this.name=name;this.data=new Map()}}
function type(x){
 if(x instanceof Instance)return x.name
 if(x instanceof Map)return 'словарь'
 if(Array.isArray(x))return 'массив'
 return {string:'строка',number:'число',boolean:'логика'}[typeof x]
}
function execute(program,options={}){
 if(program?.format!=='KLUB1'||!Array.isArray(program.functions)||!Array.isArray(program.classes))
  throw Error('Неверный формат байт-кода КЛЮВ.')
 const fns=new Map(program.functions.map(f=>[f.name,f])),classes=new Set(program.classes)
 let loc={l:1,c:1,file:fns.get('main')?.file},level=0,steps=0,chars=0,bytes=0,cells=0,read=0
 const output=[],actions=[]
 const fail=m=>err(loc,m)
 const num=x=>typeof x==='number'&&Number.isFinite(x)?x:fail('Нужно конечное число.')
 const int=x=>Number.isSafeInteger(x)?x:fail('Нужно целое число.')
 const string=x=>typeof x==='string'?x:fail('Нужна строка.')
 function alloc(n){if(n>10000||(cells+=n)>100000)fail('Слишком большая коллекция.')}
 function check(x){
  if(typeof x==='number')num(x)
  if(typeof x==='string'&&(x.length>16000||(bytes+=x.length)>4000000))fail('Слишком много текста.')
  return x
 }
 function str(x,d=0){
  if(d>20)fail('Слишком глубокая или циклическая коллекция.')
  if(x instanceof Instance)return '<'+x.name+'>'
  if(typeof x==='boolean')return x?'истина':'ложь'
  if(typeof x!=='object')return String(x)
  let parts=[],length=0
  for(const [k,v] of x.entries()){
   let s=(x instanceof Map?String(k)+': ':'')+str(v,d+1)
   if((length+=s.length+2)>16000)fail('Слишком много текста.')
   parts.push(s)
  }
  return check((x instanceof Map?'{':'[')+parts.join(', ')+(x instanceof Map?'}':']'))
 }
 function key(k){if(typeof k==='object')fail('Ключ должен быть строкой, числом или логическим значением.');return k}
 function access(x,k,mode,v){
  if(x instanceof Instance)x=x.data
  if(x instanceof Map){
   key(k)
   if(mode==='has')return x.has(k)
   if(mode==='set'){if(!x.has(k))alloc(1);x.set(k,v);return}
   if(!x.has(k))fail('Нет ключа «'+k+'».')
   const old=x.get(k);if(mode==='del')x.delete(k);return old
  }
  if(typeof x==='string'&&(mode==='get'||mode==='has')){x=[...x];alloc(x.length)}
  if(!Array.isArray(x))fail('Нужен массив, словарь или объект.')
  int(k)
  if(mode==='has')return k>=0&&k<x.length
  if(k<0||k>=x.length)fail('Индекс '+k+' вне границ. Длина — '+x.length+'.')
  if(mode==='set')x[k]=v
  else if(mode==='del')return x.splice(k,1)[0]
  else return x[k]
 }
 function bin(o,a,b){
  if(o==='==')return a===b
  if(o==='!=')return a!==b
  if(o==='+'&&(typeof a==='string'||typeof b==='string'))return str(a)+str(b)
  num(a);num(b)
  if((o==='/'||o==='%')&&b===0)fail('Делить на ноль нельзя.')
  switch(o){
   case '+':return a+b
   case '-':return a-b
   case '*':return a*b
   case '/':return a/b
   case '%':return a%b
   case '>':return a>b
   case '<':return a<b
   case '>=':return a>=b
   case '<=':return a<=b
   default:fail('Неизвестная операция.')
  }
 }
 function native(n,a){
  const [x,y,z]=a
  switch(n){
   case 'куоленг':{
    const s=str(x);chars+=s.length
    if(output.length>=500||chars>32000)fail('Слишком длинный вывод. Сократи число строк.')
    output.push(s);options.print?.(s);return 0
   }
   case 'ввод':{
    let v=options.input?.[read++]??options.ask?.()
    if(v==null)fail('Добавь строку №'+read+' в «Ввод» и запусти снова.')
    return String(v)
   }
   case 'число':if(!str(x).trim()||typeof x==='object')fail('Не удалось получить число.');return num(Number(x))
   case 'текст':return str(x)
   case 'тип':return type(x)
   case 'округли':return Math.round(num(x))
   case 'длина':return x instanceof Map?x.size:Array.isArray(x)?x.length:[...str(x)].length
   case 'добавь':if(!Array.isArray(x))fail('Нужен массив.');alloc(1);return x.push(y)
   case 'удали':return access(x,y,'del')
   case 'есть':return access(x,y,'has')
   case 'ключи':if(!(x instanceof Map))fail('Нужен словарь.');alloc(x.size);return [...x.keys()]
   case 'случайно':if(int(x)>int(y)||!Number.isSafeInteger(y-x+1))fail('Проверь границы диапазона.');return x+Math.floor(Math.random()*(y-x+1))
   case 'модуль':return Math.abs(num(x))
   case 'корень':if(num(x)<0)fail('Корень из отрицательного числа.');return Math.sqrt(x)
   case 'степень':return num(x)**num(y)
   case 'синус':return Math.sin(num(x))
   case 'косинус':return Math.cos(num(x))
   case 'минимум':return Math.min(num(x),num(y))
   case 'максимум':return Math.max(num(x),num(y))
   case 'вверх':return Math.ceil(num(x))
   case 'вниз':return Math.floor(num(x))
   case 'заглавные':return string(x).toUpperCase()
   case 'строчные':return string(x).toLowerCase()
   case 'обрежь':return string(x).trim()
   case 'срез':{
    let arr=Array.isArray(x)?x:[...string(x)]
    alloc(arr.length);let cut=arr.slice(int(y),int(z));return Array.isArray(x)?cut:cut.join('')
   }
   case 'раздели':{
    const p=string(y)===''?[...string(x)]:string(x).split(y);alloc(p.length);return p
   }
   case 'соедини':{
    if(!Array.isArray(x))fail('Нужен массив.')
    let s='';string(y);for(let i=0;i<x.length;i++){s+=(i?y:'')+str(x[i]);if(s.length>16000)fail('Слишком много текста.')}
    return s
   }
   case 'замени':{
    string(x);string(y);string(z)
    if(!y||x.length+(x.split(y).length-1)*(z.length-y.length)>16000)fail('Проверь длину замены.')
    return x.replaceAll(y,()=>z)
   }
   case 'небо':if(!['день','закат','ночь'].includes(x))fail('Выбери небо «день», «закат» или «ночь».');break
   case 'шаг':num(x);break
   case 'кадр':if(int(x)<0||x>2000)fail('Кадр длится от 0 до 2000 мс.');break
   case 'круг':case 'линия':case 'прямоугольник':
    if(!/^#[\da-f]{6}$/i.test(string(a.at(-1))))fail('Нужен цвет в формате #RRGGBB.')
    if(a.slice(0,-1).some(k=>Math.abs(num(k))>10000)||n==='круг'&&z<0)fail('Проверь координаты и размер фигуры.')
    break
   case 'очисти':case 'взмах':break
   default:fail('Нет команды «'+n+'».')
  }
  if(actions.length>=100)fail('За запуск можно выполнить до 100 команд на сцене.')
  actions.push([n,...a]);return 0
 }
 function call(n,args,self){
  const f=fns.get(n)
  if(classes.has(n)){
   const obj=new Instance(n)
   if(fns.has(n+'.старт'))call(n+'.старт',args,obj)
   else if(args.length)fail('Для аргументов добавь метод старт.')
   return obj
  }
  if(!f&&!Object.hasOwn(arity,n))fail('Не знаю функцию «'+n+'».')
  const count=f?f.params.length:arity[n]
  if(count!==args.length)fail('Функция «'+n+'» ожидает аргументов: '+count+'. Передано: '+args.length+'.')
  if(!f)return native(n,args)
  if(++level>64)fail('Слишком много вложенных вызовов. Проверь рекурсию.')
  const outer=loc,env=[new Map(f.params.map((p,i)=>[p,args[i]]))],stack=[],loops=[]
  const pop=()=>stack.length?stack.pop():fail('Нарушен стек КЛЮВ.')
  function take(n){
   if(int(n)<0||n>stack.length)fail('Неверная длина блока.')
   return stack.splice(stack.length-n,n)
  }
  const lookup=n=>env.findLast(scope=>scope.has(n))||fail('Переменная «'+n+'» не объявлена. Используй «пусть».')
  let pc=0
  while(pc<f.code.length){
   const [id,arg,l,c]=f.code[pc++];loc={l,c,file:f.file}
   if(++steps>50000)fail('Выполнено 50 000 шагов. Проверь условие цикла.')
   const top=env.at(-1)
   switch(id){
    case op.PUSH:if(!['string','number','boolean'].includes(typeof arg))fail('Неверный литерал.');stack.push(check(arg));break
    case op.GET:stack.push(lookup(arg).get(arg));break
    case op.DEF:if(top.has(arg))fail('Такое имя уже занято.');top.set(arg,pop());break
    case op.SET:lookup(arg).set(arg,pop());break
    case op.DROP:pop();break
    case op.THIS:stack.push(self||fail('«это» доступно только в методе.'));break
    case op.ARRAY:alloc(arg);stack.push(take(arg));break
    case op.DICT:{
     alloc(arg/2);const values=take(arg),map=new Map()
     for(let i=0;i<arg;i+=2)map.set(key(values[i]),values[i+1])
     stack.push(map);break
    }
    case op.READ:{let k=pop();stack.push(access(pop(),k,'get'));break}
    case op.WRITE:{let v=pop(),k=pop();access(pop(),k,'set',v);break}
    case op.CALL:stack.push(check(call(arg[0],take(arg[1]))));break
    case op.SEND:{
     const a=take(arg[1]),o=pop();if(!(o instanceof Instance))fail('Методы доступны только у объектов класса.')
     stack.push(check(call(o.name+'.'+arg[0],a,o)));break
    }
    case op.UN:stack.push(arg==='не'?!pop():-num(pop()));break
    case op.BIN:{let b=pop();stack.push(check(bin(arg,pop(),b)));break}
    case op.ENTER:env.push(new Map());break
    case op.EXIT:env.pop();break
    case op.JUMP:pc=int(arg);break
    case op.FALSE:if(!pop())pc=int(arg);break
    case op.TRUE:if(pop())pc=int(arg);break
    case op.BOOL:stack.push(!!pop());break
    case op.COUNT:{const n=int(pop());if(n<0)fail('Число повторений не может быть отрицательным.');loops.push(n);break}
    case op.NEXT:if(loops[loops.length-1]--<=0)pc=int(arg);break
    case op.END:loops.pop();break
    case op.RETURN:{let v=pop();level--;loc=outer;return v}
    default:fail('Неизвестная инструкция КЛЮВ.')
   }
  }
  fail('У функции нет завершения.')
 }
 const value=call(options.entryPoint||'main',options.args||[])
 return {output,actions,steps,value}
}
function run(src,options={}){return execute(compile(src,options),options)}
function encode(program){return new TextEncoder().encode('KLUB1\n'+JSON.stringify(program))}
function decode(bytes){
 if(bytes.length>16000000)throw Error('Байт-код слишком большой.')
 const s=new TextDecoder().decode(bytes)
 if(!s.startsWith('KLUB1\n'))throw Error('Неверная сигнатура КЛЮВ.')
 const p=JSON.parse(s.slice(6))
 if(p.format!=='KLUB1'||!Array.isArray(p.functions)||!Array.isArray(p.classes))throw Error('Неверный формат КЛЮВ.')
 return p
}
const api={version:'1.0.0',run,compile,execute,encode,decode,keywords,builtins,packages,moduleName,instructions}
if(typeof module!=='undefined')module.exports=api;else root.Kuolang=api
})(globalThis)
