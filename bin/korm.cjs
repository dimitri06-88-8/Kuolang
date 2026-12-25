#!/usr/bin/env node
'use strict'
const fs=require('node:fs'),path=require('node:path'),K=require('../dist/kuolang.js')
const [cmd,...names]=process.argv.slice(2)
const dir=path.join(process.cwd(),'korm')
try{
 if(fs.existsSync(dir)&&!fs.lstatSync(dir).isDirectory())throw Error('korm должен быть папкой проекта.')
 if(cmd==='catalog')console.log(Object.keys(K.packages).join('\n'))
 else if(cmd==='list')console.log((fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.golub')).map(f=>f.slice(0,-6)):[]).join('\n'))
 else if(['install','remove'].includes(cmd)&&names.length){
  const plan=names.map(spec=>{
   const local=spec.endsWith('.golub'),n=local?path.basename(spec,'.golub'):spec
   if(!K.moduleName.test(n))throw Error('Недопустимое имя пакета.')
   const dest=path.join(dir,n+'.golub')
   if(cmd==='remove'){
    if(local||!fs.existsSync(dest)||!fs.lstatSync(dest).isFile())throw Error('Пакет не установлен: '+n)
    return {dest,n}
   }
   if(!local&&!Object.hasOwn(K.packages,n))throw Error('Нет в каталоге KORM: '+n)
   const code=local?fs.readFileSync(spec,'utf8'):K.packages[n]+'\n'
   if(code.length>60000)throw Error('Модуль больше 60 000 символов.')
   const exists=fs.existsSync(dest)
   if(exists&&(!fs.lstatSync(dest).isFile()||fs.readFileSync(dest,'utf8')!==code))throw Error('Пакет уже существует с другим содержимым: '+n)
   return {dest,n,code,exists}
  })
  if(new Set(plan.map(p=>p.n)).size!==plan.length)throw Error('Повтор пакета.')
  if(cmd==='install')fs.mkdirSync(dir,{recursive:true})
  for(const {dest,n,code,exists} of plan){
   if(cmd==='remove')fs.unlinkSync(dest)
   else if(!exists)fs.writeFileSync(dest,code,{flag:'wx'})
   console.log((cmd==='remove'?'Удалён ':'Установлен ')+n)
  }
 }else console.log('KORM '+K.version+'\nkorm catalog | list | install math graphics text | install ./lib.golub | remove lib')
}catch(e){console.error(e.message);process.exitCode=1}
