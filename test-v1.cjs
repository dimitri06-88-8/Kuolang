'use strict'
const assert=require('node:assert/strict'),K=require('./dist/kuolang.js')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process')
const {test}=require('node:test')
const wrap=s=>'курлык main() {\n'+s+'\n}'
const out=(s,opt)=>K.run(wrap(s),opt).output
const cases=[
 ['куоленг([1,2,3][0])','1'],
 ['пусть a=[0]; a[0]=5; добавь(a,6); куоленг(удали(a,0) + a[0])','11'],
 ['пусть м={"x":1}; м.y=2; куоленг(ключи(м))','[x, y]'],
 ['пусть м={"x":1}; удали(м,"x"); куоленг(есть(м,"x"))','ложь'],
 ['пусть м={"__proto__":1};куоленг(м["__proto__"])','1'],
 ['пусть a=[{"x":[0]}]; a[0].x[0]=9; куоленг(a[0].x[0])','9'],
 ['куоленг(корень(степень(3,2)+16))','5'],
 ['куоленг(вверх(1.1)+вниз(2.9)+модуль(-3))','7'],
 ['куоленг(случайно(-1,-1))','-1'],
 ['куоленг(минимум(3,4)+максимум(5,10))','13'],
 ['куоленг(синус(0)+косинус(0))','1'],
 ['куоленг(срез("🐦Кур",0,2))','🐦К'],
 ['куоленг("🐦Гоша"[1])','Г'],
 ['куоленг(соедини(раздели("1/2","/"),":"))','1:2'],
 ['куоленг(замени(обрежь(" ага "), "а", "о"))','ого'],
 ['куоленг(заглавные(строчные("ГоШа")))','ГОША'],
 ['куоленг(тип({}))','словарь'],
 ['куоленг(тип([1]))','массив'],
 ['пусть x=1; если (истина) {пусть x=8} куоленг(x)','1'],
 ['пусть x=0; повтори(4){повтори(3){x=x+1}} куоленг(x)','12']
]
for(const [s,v] of cases)test(s,()=>assert.deepEqual(out(s),[v]))
for(const [s,re] of [
 ['куоленг([1][1])',/вне границ/],['куоленг({}.x)',/Нет ключа/],
 ['куоленг(случайно(7,4))',/границы/],['куоленг(ввод())',/Ввод/],
 ['круг(0,0,5,"не цвет")',/цвет/],['кадр(-2)',/Кадр/],
 ['куоленг(это)',/методе/],['пусть a=[];добавь(a,a);куоленг(a)',/циклическая/],
 ['куоленг(корень(-1))',/отрицательного/],['пусть a=1; a.x=5',/объект/],
 ['куоленг(степень(10,999))',/конечное/],['куоленг(срез("а",0,1.5))',/целое/]
])test('Ошибка · '+s,()=>assert.throws(()=>out(s),re))
test('Две строки ввода',()=>assert.deepEqual(out('куоленг(ввод()+ввод())',{input:['ку','ку']}),['куку']))
test('Диапазон',()=>{for(let i=0;i<100;i++)assert.ok(['0','1','2'].includes(out('куоленг(случайно(0,2))')[0]))})
test('Импорт по имени и кэш',()=>assert.deepEqual(K.run('импорт "text" импорт "text.golub" '+wrap('куоленг(крик("гусь"))')).output,['ГУСЬ!']))
test('Ошибка указывает на файл и строку',()=>assert.throws(()=>K.run('импорт "x" '+wrap('f()'),{files:{'x.golub':'курлык f(){\nнет()\n}'}}),e=>e.file==='x.golub'&&e.line===2))
test('Циклический импорт',()=>assert.throws(()=>K.compile('импорт "m"',{files:{'m.golub':'импорт "main"','main.golub':'импорт "m"'}}),/Циклический/))
test('Неверная сигнатура',()=>assert.throws(()=>K.decode(Buffer.from('no')),/сигнатура/))
test('Результат КЛЮВ не содержит исходный комментарий',()=>{
 const p=K.compile(wrap('// курлыканье\nкуоленг(6*7)'))
 const b=K.encode(p)
 assert.equal(Buffer.from(b).includes('курлыканье'),false)
 assert.deepEqual(K.execute(K.decode(b)).output,['42'])
})
const sample=n=>fs.readFileSync(path.join(__dirname,'examples',n+'.golub'),'utf8')
test('Разные экземпляры одного класса',()=>assert.deepEqual(K.run(sample('flock')).output,['Гоша съел 3','Филя съел 4']))
test('Клавиши и состояние',()=>{
 const p=K.compile(sample('keys'))
 const r=K.execute(p,{entryPoint:'наКлавишу',args:['ArrowUp',4]})
 assert.equal(r.value,5);assert.deepEqual(r.actions,[['взмах']])
})
test('Рисование и задержки',()=>{
 const a=K.run(sample('drawing')).actions
 assert.equal(a.length,85);assert.deepEqual(a.at(-1),['кадр',90])
 assert.deepEqual(out('прямоугольник(1,2,3,4,"#AABBCC")'),[])
})
test('Файлы примеров совпадают со студией',()=>{
 const index=fs.readFileSync('dist/studio.js','utf8')
 const examples=JSON.parse(index.match(/^const advanced=(.*)$/m)[1])
 for(const [n,s] of Object.entries(examples))assert.equal(s,sample(n).trim())
})
test('CLI, КЛЮВ и KORM в пустой папке',()=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'kuolang-'))
 try{
  function invoke(bin,args,input='',status=0){
   const r=spawnSync(process.execPath,[path.join(__dirname,'bin',bin+'.cjs'),...args],{cwd,input,encoding:'utf8',timeout:4000})
   assert.equal(r.status,status,r.stderr);return r.stdout.trim()
  }
  fs.writeFileSync(path.join(cwd,'main.golub'),sample('route'))
  fs.writeFileSync(path.join(cwd,'flight.golub'),sample('flight'))
  invoke('korm',['install','math','graphics','text'])
  assert.equal(invoke('korm',['list']),'graphics\nmath\ntext')
  invoke('kluv',['main.golub'])
  fs.unlinkSync(path.join(cwd,'flight.golub'))
  invoke('korm',['remove','math'])
  assert.equal(invoke('kuolang',['run','main.klub']),'До крыши 5 м')
  assert.match(invoke('kuolang',['disasm','main.klub']),/CALL/)
  invoke('kuolang',['check','main.golub'],'',1)
  fs.writeFileSync(path.join(cwd,'flight.golub'),sample('flight'))
  invoke('korm',['install','flight.golub'])
  fs.unlinkSync(path.join(cwd,'flight.golub'))
  assert.equal(invoke('kuolang',['main.golub']),'До крыши 5 м')
  fs.writeFileSync(path.join(cwd,'stdin.golub'),sample('input'))
  assert.match(invoke('kuolang',['stdin.golub'],'Гоша\n'),/^Привет, Гоша!/)
  fs.writeFileSync(path.join(cwd,'key.golub'),sample('keys'))
  assert.match(invoke('kuolang',['key.golub','--key','ArrowUp','--key','ArrowUp']),/Прыжков 2/)
 }finally{fs.rmSync(cwd,{recursive:true,force:true})}
})
test('VS Code · регистрация команды и запуск с имитацией API',async()=>{
 let runCommand,doc,lines=[]
 const fake={
  window:{createOutputChannel:()=>({clear:()=>lines=[],show(){},appendLine:s=>lines.push(s)}),
   get activeTextEditor(){return {document:doc}},
   showInputBox:async()=>'Гоша'},
  workspace:{textDocuments:[]},
  commands:{registerCommand(id,f){assert.equal(id,'kuolang.run');runCommand=f}}
 }
 const sandbox={exports:{},__dirname:path.join(__dirname,'vscode'),require:id=>id==='vscode'?fake:id==='../dist/kuolang.js'?K:require(id)}
 require('node:vm').runInNewContext(fs.readFileSync('vscode/extension.cjs','utf8'),sandbox)
 sandbox.exports.activate({subscriptions:[]})
 for(const [name,expected] of [['input','Привет, Гоша!'],['factorial','720'],['route','До крыши 5 м']]){
  doc={languageId:'kuolang',fileName:path.join(__dirname,'examples',name+'.golub'),uri:{scheme:'file'},getText:()=>sample(name)}
  await runCommand()
  assert.equal(lines[0],expected)
 }
})
