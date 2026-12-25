const {run}=require('./dist/kuolang'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync('dist/studio.js','utf8')
const examples=vm.runInNewContext(source.slice(source.indexOf('const intro='),source.indexOf('const blank='))+'\nexamples')
const expected=[['Привет, я Гоша!','Курлык!','Курлык!','Курлык!'],['Пора домой!'],['Летим!'],['5','4','3','2','1','Взлетаем!'],['720']]
examples.forEach(([title,name,src],i)=>{
 assert.equal(fs.readFileSync("examples/"+name+".golub","utf8").trimEnd(),src)
 const {output,actions}=run(src)
 assert.deepEqual(output,expected[i])
 if(!i)assert.equal(actions.length,3)
 console.log('OK',name)
})
const wrap=s=>'курлык main(){\n'+s+'\n}'
const ok=[
 ['куоленг(2+2*3-1)','7'],
 ['куоленг(ложь и неизвестно())','ложь'],
 ['куоленг(не ложь и 4 >= 4)','истина'],
 ['куоленг(истина или 1/0)','истина'],
 ['пусть счёт = 0; повтори (3){счёт = счёт + 1} куоленг(счёт)','3'],
 ['если (0){куоленг(1)} иначе {куоленг(2)}','2'],
 ['куоленг(длина("🕊а"))','2'],
 ['куоленг(округли(число("4.7")))','5'],
 ['куоленг(10 % 3)','1'],
 ['куоленг("a\\"b") // ...','a"b'],
 ['куоленг(текст(100) + " г")','100 г']
]
for(let [s,v] of ok)assert.deepEqual(run(wrap(s)).output,[v])
const fails=[
 ['пока (истина) {}',/50 000/],
 ['куоленг(1/0)',/ноль/],
 ['куоленг(y)',/не объявлена/],
 ['куоленг(3',/Ожидается/],
 ['куоленг("ой)',/кавычкой/],
 ['небо("луна")',/небо/],
 ['повтори (101){взмах()}',/100 команд/],
 ['повтори (999){куоленг(0)}',/вывод/],
 ['main()',/рекурсию/],
 ['взмах(2)',/аргумент/],
 ['пусть a = 0; пусть a = 1',/занято/],
 ['куоленг("<img>"); window()',/функцию/]
]
for(let [s,rx] of fails)assert.throws(()=>run(wrap(s)),e=>rx.test(e.message)&&e.line>0)
console.log('Passed',examples.length+ok.length+fails.length,'tests')
