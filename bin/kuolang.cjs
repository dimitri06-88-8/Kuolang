#!/usr/bin/env node
'use strict'
const fs=require('node:fs'),path=require('node:path'),K=require('../dist/kuolang.js')
const [cmd,...args]=process.argv.slice(2)
function help(){
 console.log('Kuolang '+K.version+'\nkuolang run main.golub [--key ArrowRight] [--actions]\nkuolang check main.golub\nkuolang build main.golub [-o main.klub]\nkuolang run main.klub\nkuolang disasm main.klub\nkorm install math graphics text')
}
function ask(){
 const b=Buffer.alloc(1),bytes=[]
 while(fs.readSync(0,b,0,1,null)){
  if(b[0]===10)return Buffer.from(bytes).toString('utf8').replace(/\r$/,'')
  if(bytes.length>=64000)throw Error('Слишком большая строка.')
  bytes.push(b[0])
 }
 return bytes.length?Buffer.from(bytes).toString('utf8'):null
}
function load(file){
 if(file.endsWith('.klub'))return K.decode(fs.readFileSync(file))
 const dir=path.dirname(path.resolve(file))
 function resolve(n){
  for(const sub of ['','korm']){
   const p=path.join(dir,sub,n+'.golub')
   if(fs.existsSync(p))return fs.readFileSync(p,'utf8')
  }
 }
 return K.compile(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),{entry:path.basename(file),resolve})
}
try{
 if(!cmd||['--help','-h'].includes(cmd))help()
 else if(['-v','--version'].includes(cmd))console.log(K.version)
 else{
  const action=/\.(golub|klub)$/.test(cmd)?'run':cmd,file=action!==cmd?cmd:args.shift()
  if(!['check','build','run','disasm'].includes(action)||!file)throw Error('Список команд: kuolang --help')
  const p=load(file)
  if(action==='check')console.log('Синтаксис проверен · функций: '+p.functions.length)
  if(action==='build'){
   if(!file.endsWith('.golub'))throw Error('Для сборки укажи файл .golub.')
   const dest=args.includes('-o')?args[args.indexOf('-o')+1]:file.replace(/\.golub$/,'.klub')
   if(!dest?.endsWith('.klub'))throw Error('Выходной файл должен иметь расширение .klub.')
   if(fs.existsSync(dest)&&(!fs.lstatSync(dest).isFile()||!fs.readFileSync(dest).subarray(0,6).equals(Buffer.from('KLUB1\n'))))throw Error('В этом файле уже есть другие данные.')
   fs.writeFileSync(dest,K.encode(p));console.log('КЛЮВ · '+dest)
  }
  if(action==='disasm')for(const f of p.functions){
   console.log(f.name+' ('+f.params.join(', ')+')')
   f.code.forEach(([op,arg,l],i)=>console.log(i,l,K.instructions[op],JSON.stringify(arg)))
  }
  if(action==='run'){
   const opts={ask,print:v=>console.log(v)}
   const result=K.execute(p,opts)
   if(args.includes('--actions'))console.log(JSON.stringify(result.actions))
   let state=result.value
   for(let i=0;i<args.length;i++)if(args[i]==='--key'){
    const v=K.execute(p,{...opts,entryPoint:'наКлавишу',args:[args[++i]??'',state]})
    state=v.value
    if(args.includes('--actions'))console.log(JSON.stringify(v.actions))
   }
  }
 }
}catch(e){console.error((e.file?e.file+':'+e.line+':'+e.col+' ':'')+e.message);process.exitCode=1}
