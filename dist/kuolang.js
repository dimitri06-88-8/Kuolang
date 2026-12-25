/* Kuolang 0.1 — standalone interpreter. No host-language evaluation. */
(function(root){
'use strict'
const err=(t,message)=>{throw Object.assign(new Error(message),{line:t.l,col:t.c})}
const rx=/[ \t\r\n]+|\/\/[^\n]*|"(?:\\[^\n]|[^"\\\n])*"|'(?:\\[^\n]|[^'\\\n])*'|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*|[=!<>]=|[-+*/%(){}=,;<>]|./guy
function lex(src){
 let l=1,c=1,all=[]
 if(src.length>60000)err({l,c},'Максимум 60 000 символов в программе.')
 rx.lastIndex=0
 for(let m;(m=rx.exec(src));){
  let v=m[0]
  if(!/^\s|^\/\//.test(v)){
   if(v==='"'||v==="'")err({l,c},'Закрой строку такой же кавычкой.')
   if(!/^[\p{L}_\d"'+*/%(){}=,;<>-]|^!=/u.test(v))err({l,c},'Неизвестный символ «'+v+'».')
   all.push({v,l,c})
  }
  let parts=v.split('\n')
  l+=parts.length-1;c=parts.length===1?c+v.length:1+parts.at(-1).length
 }
 all.push({v:'',l,c});return all
}
const ops=new Map([['или',1],['и',2],['==',3],['!=',3],['>',4],['<',4],['>=',4],['<=',4],['+',5],['-',5],['*',6],['/',6],['%',6]])
const keywords='курлык пусть если иначе пока повтори верни истина ложь не и или'.split(' ')
const builtins='куоленг взмах шаг небо длина число текст округли'.split(' ')
function parse(src){
 const tokens=lex(src),fns=new Map()
 let i=0,depth=0
 const peek=()=>tokens[i],take=()=>tokens[i++],eat=x=>peek().v===x&&take()
 function need(x){return eat(x)||err(peek(),'Ожидается «'+x+'»'+(peek().v?' перед «'+peek().v+'»':' в конце программы')+'.')}
 function name(){let t=peek();if(!/^[\p{L}_]/u.test(t.v)||keywords.includes(t.v))err(t,'Здесь нужно имя.');return take()}
 function start(){if(++depth>120)err(peek(),'Слишком глубокая вложенность.')}
 function group(){need('(');let x=expr();need(')');return x}
 function args(read){
  need('(');let a=[]
  if(!eat(')')){do{a.push(read())}while(eat(','));need(')')}return a
 }
 function expr(p=0){
  start()
  const t=peek(),v=t.v
  let a
  if(eat('-')||eat('не'))a={t,k:'un',a:expr(7)}
  else if(v==='(')a=group()
  else if(/^\d/.test(v))a={t:take(),k:'lit',value:Number(v)}
  else if(/^["']/.test(v))a={t:take(),k:'lit',value:v.slice(1,-1).replace(/\\(.)/g,(_,z)=>z==='n'?'\n':z==='t'?'\t':z)}
  else if(eat('истина')||eat('ложь'))a={t,k:'lit',value:v==='истина'}
  else{
   name()
   a=peek().v==='('?{t,k:'call',args:args(expr)}:{t,k:'var'}
  }
  while(ops.get(peek().v)>p){let o=take();a={k:'bin',t:o,a,b:expr(ops.get(o.v))}}
  depth--;return a
 }
 function block(){
  start();need('{');let body=[]
  while(peek().v&&peek().v!=='}'){
   let t=peek(),k=t.v,s={t,k}
   if(eat(';'))continue
   if(eat('пусть')){s.id=name();need('=');s.x=expr()}
   else if(eat('если')||eat('пока')||eat('повтори')){
    s.x=group();s.body=block()
    if(k==='если'&&eat('иначе'))s.alt=block()
    body.push(s);continue
   }else if(eat('верни'))s.x=expr()
   else if(tokens[i+1].v==='='){s.k='set';s.id=name();need('=');s.x=expr()}
   else{s.k='do';s.x=expr();if(s.x.k!=='call')err(t,'Вызови функцию или присвой значение переменной.')}
   if(!eat(';')&&peek().v&&peek().v!=='}'&&peek().l===tokens[i-1].l)err(peek(),'Перенеси следующую команду на новую строку или поставь «;».')
   body.push(s)
  }
  need('}');depth--;return body
 }
 while(peek().v){
  need('курлык');let id=name()
  if(fns.has(id.v)||builtins.includes(id.v))err(id,'Функция «'+id.v+'» уже существует.')
  let params=args(name)
  if(new Set(params.map(x=>x.v)).size!==params.length)err(id,'Имена параметров должны различаться.')
  fns.set(id.v,{params,body:block()})
 }
 if(!fns.has('main'))err(tokens[0],'Добавь точку входа курлык main() { … }.')
 return fns
}
const str=x=>typeof x==='boolean'?(x?'истина':'ложь'):String(x)
function run(src){
 const fns=parse(src),output=[],actions=[]
 let steps=0,chars=0,level=0,bytes=0
 function tick(t){if(++steps>50000)err(t,'Выполнено 50 000 шагов. Проверь условие цикла.')}
 function num(t,x){if(typeof x!=='number'||!Number.isFinite(x))err(t,'Нужно конечное число.');return x}
 function checked(t,x){
  if(typeof x==='number')num(t,x)
  if(typeof x==='string'&&(x.length>16000||(bytes+=x.length)>4000000))err(t,'Слишком много текста.')
  return x
 }
 function call(t,a){
  const n=t.v,f=fns.get(n)
  if(!f&&!builtins.includes(n))err(t,'Не знаю функцию «'+n+'».')
  const arity=f?f.params.length:n==='взмах'?0:1
  if(a.length!==arity)err(t,'Функция «'+n+'» ожидает аргументов: '+arity+'. Передано: '+a.length+'.')
  const x=a[0]
  if(f){
   if(++level>64)err(t,'Слишком много вложенных вызовов. Проверь рекурсию.')
   let scope=new Map(f.params.map((p,i)=>[p.v,a[i]]))
   const ret=exec(f.body,[scope]);level--;return ret===undefined?0:ret
  }
  switch(n){
   case 'куоленг':{
    let s=str(x);chars+=s.length
    if(output.length>=500||chars>32000)err(t,'Слишком длинный вывод. Сократи число строк.')
    output.push(s);return 0
   }
   case 'число':if(!str(x).trim())err(t,'Пустая строка.');return num(t,Number(x))
   case 'текст':return str(x)
   case 'округли':return Math.round(num(t,x))
   case 'длина':return [...str(x)].length
   case 'небо':if(!['день','закат','ночь'].includes(x))err(t,'Выбери небо «день», «закат» или «ночь».');break
   case 'шаг':num(t,x);break
  }
  if(actions.length>=100)err(t,'За запуск можно выполнить до 100 команд на сцене.')
  actions.push([n,x]);return 0
 }
 function lookup(env,t){for(let j=env.length-1;j>=0;j--)if(env[j].has(t.v))return env[j];err(t,'Переменная «'+t.v+'» не объявлена. Используй «пусть».')}
 function value(e,env,d=0){
  let {t,k}=e,v=t.v;tick(t)
  if(d>160)err(t,'Раздели выражение на несколько строк.')
  const read=z=>value(z,env,d+1)
  if(k==='lit')return checked(t,e.value)
  if(k==='var')return lookup(env,t).get(v)
  if(k==='call')return checked(t,call(t,e.args.map(read)))
  const a=read(e.a)
  if(k==='un')return v==='не'?!a:-num(t,a)
  if(v==='и')return !!a&&!!read(e.b)
  if(v==='или')return !!a||!!read(e.b)
  let b=read(e.b)
  if(v==='==')return a===b
  if(v==='!=')return a!==b
  if(v==='+'&&(typeof a==='string'||typeof b==='string'))return checked(t,str(a)+str(b))
  num(t,a);num(t,b)
  if((v==='/'||v==='%')&&b===0)err(t,'Делить на ноль нельзя.')
  switch(v){
   case '+':return num(t,a+b)
   case '-':return num(t,a-b)
   case '*':return num(t,a*b)
   case '/':return num(t,a/b)
   case '%':return a%b
   case '>':return a>b
   case '<':return a<b
   case '>=':return a>=b
   case '<=':return a<=b
  }
 }
 function exec(body,env){
  for(const s of body){
   tick(s.t)
   const read=()=>value(s.x,env),branch=b=>exec(b,env.concat(new Map()))
   if(s.k==='верни')return read()
   if(s.k==='пусть'){
    let here=env.at(-1);if(here.has(s.id.v))err(s.id,'Такое имя уже занято.')
    here.set(s.id.v,read())
   }else if(s.k==='set')lookup(env,s.id).set(s.id.v,read())
   else if(s.k==='если'){let r=branch(read()?s.body:s.alt||[]);if(r!==undefined)return r}
   else if(s.k==='пока'){while(read()){tick(s.t);let r=branch(s.body);if(r!==undefined)return r}}
   else if(s.k==='повтори'){
    let count=num(s.t,read());if(!Number.isInteger(count)||count<0)err(s.t,'Укажи целое число повторений от нуля.')
    for(let i=0;i<count;i++){tick(s.t);let r=branch(s.body);if(r!==undefined)return r}
   }else read()
  }
 }
 try{call({v:'main',l:1,c:1},[])}catch(e){if(e instanceof RangeError)err({l:1,c:1},'Упрости вложенные выражения.');throw e}
 return {output,actions,steps}
}
const api={run,keywords,builtins}
if(typeof module!=='undefined')module.exports=api;else root.Kuolang=api
})(globalThis)
