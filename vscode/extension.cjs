const vscode=require('vscode'),fs=require('node:fs'),path=require('node:path')
const K=require(fs.existsSync(path.join(__dirname,'kuolang.js'))?'./kuolang.js':'../dist/kuolang.js')
exports.activate=context=>{
 const output=vscode.window.createOutputChannel('Kuolang')
 context.subscriptions.push(output,vscode.commands.registerCommand('kuolang.run',async()=>{
  const doc=vscode.window.activeTextEditor?.document
  if(!doc||doc.languageId!=='kuolang')return
  const dir=path.dirname(doc.fileName)
  try{
   const resolve=n=>{
    if(doc.uri.scheme!=='file')return
    for(const sub of ['','korm']){
     const p=path.join(dir,sub,n+'.golub')
     const opened=vscode.workspace.textDocuments.find(d=>d.fileName===p)
     if(opened)return opened.getText()
     if(fs.existsSync(p)&&fs.lstatSync(p).isFile())return fs.readFileSync(p,'utf8')
    }
   }
   const p=K.compile(doc.getText(),{entry:path.basename(doc.fileName),resolve})
   const input=[]
   if(p.functions.some(f=>f.code.some(([op,arg])=>K.instructions[op]==='CALL'&&arg[0]==='ввод'))){
    const lines=await vscode.window.showInputBox({prompt:'Значения для ввод() через |'})
    if(lines===undefined)return
    input.push(...lines.split('|'))
   }
   output.clear();output.show(true)
   const r=K.execute(p,{input,print:s=>output.appendLine(s)})
   if(r.actions.length)output.appendLine('Действия сцены: '+JSON.stringify(r.actions))
   output.appendLine('Выполнено · шагов: '+r.steps)
  }catch(e){output.show(true);output.appendLine((e.file?e.file+':'+e.line+':'+e.col+' ':'')+e.message)}
 }))
}
