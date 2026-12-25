const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const body=[
'             #######    ',
'           ##hhhhhha#   ',
'          #hhhaaaaaaa#  ',
'          #haaaaaa##a#  ',
'         #haaaaaa#wo#a# ',
'         #haaaaaa#oo#a##',
'         #haaaaaaa##a#yy#',
'         #aaaaaabbbbb#r#',
'         #bbbbbbbbbbb## ',
'        #btttttbbbbbb#  ',
'        #btttggtttbbb#  ',
'       #bbgggggggttgg#  ',
'      #bpppgggggggggb#  ',
'     #hhhhbppppgggpppb# ',
'    #hhhhhhaabpppppbba# ',
'   #hhaaaaahhaabbbbaah# ',
'  #haabbaaahhaabaaaahh# ',
' #haabbaaabbaaabbaaahh# ',
' #aabbaaaabbaabbaaahh#  ',
'#aabbaaaabbabbbaaahhh#  ',
'#bbbbaaaabbbbaaaahhh#   ',
' ##bbbbbbbaaaahhhhh#    ',
'   ###bbbbaaaaaab##     ',
'      ###########       ',
'        #r#   #r#       ',
'        #y##  #y##      ',
'        #rry# #rry#     ',
'         ###   ###      ']
const wing=[
'  ###          ',
' #wwh##        ',
' #hwwhh##      ',
'  #hhwwhh#     ',
' ##ahhwwhh#    ',
'#hhbaahhwhh#   ',
' #hhbbaahhhh#  ',
'  #hhbbbaahh#  ',
'  ##aahbbbaa#  ',
' #ahhaaabbaa#  ',
'  ##aaaabbaa#  ',
'    ##aaaaab#  ',
'      ###bb#   ',
'         ##    ']
const palette={'#':'#1c1e42',h:'#e1e6ff',a:'#a4afd9',b:'#60649c',y:'#ffcb60',r:'#fb8352',w:'#fffaff',o:'#16182e',p:'#9a6be1',g:'#258e9e',t:'#4de2c6'}
const themes={
 'закат':['#655fc7','#ad8be9','#ffb2b1','#ffdb9a','#ffdcc4','#ffbdc4','#e195c0','#aa77ba','#785eaa','#46477e','#ffdfa4'],
 'день':['#3986de','#68bdff','#97deff','#f8efcf','#fffbed','#d5f5ff','#b6e1ff','#85b7de','#6491c5','#3e5b90','#fff7ae'],
 'ночь':['#121537','#2e2b73','#614798','#b462a6','#997ec9','#7262ac','#58489a','#52468e','#353875','#242552','#fffde5']
}
let sky='закат',offset=0,direction=1,lift=0,flap=false
const bg=document.createElement('canvas'),b=bg.getContext('2d')
function background(){
 let W=canvas.width,H=canvas.height
 bg.width=W;bg.height=H
 let t=themes[sky],night=sky==='ночь',seed=218
 const rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
 const r=(x,y,w,h,c)=>{b.fillStyle=c;b.fillRect(x,y,w,h)}
 let grad=b.createLinearGradient(0,0,0,H*.86)
 t.slice(0,4).forEach((s,i)=>grad.addColorStop(i/3,s))
 r(0,0,W,H,grad)
 let floor=H-19
 function disk(x,y,R,c){for(let k=-R;k<=R;k++){let w=Math.round(Math.sqrt(R*R-k*k));r(x-w,y+k,2*w,1,c)}}
 let sx=Math.round(W*.77),sy=night?32:48
 disk(sx,sy,24,'#fff6c815');disk(sx,sy,19,'#fff6c825');disk(sx,sy,14,t[10])
 if(night)disk(sx-5,sy-4,12,t[1])
 for(let k=0;k<(night?85:17);k++){
  let x=rand(W),y=rand(62)
  r(x,y,1,1,'#fff9e0');if(k%5===1){r(x-1,y,3,1,'#fffde8');r(x,y-2,1,5,'#fffde8')}
 }
 function cloud(x,y,size){
  const layers=[[0,0,59,2],[5,-2,49,3],[9,-4,39,4],[13,-7,10,4],[16,-10,8,6],[21,-13,14,11],[24,-15,8,6],[32,-10,7,8],[38,-7,5,5],[44,-5,8,5],[56,-1,5,2]]
  for(let j=0;j<3;j++)for(let [u,v,w,h] of layers){
   if(j===2&&v<-5)continue
   r(x+Math.round(u*size),y+Math.round(v*size)+j*2,Math.ceil(w*size),Math.ceil(h*size),t[4+j])
  }
  r(x-7,y+3,9,1,t[5]);r(x+7,y+8,12,1,t[6]);r(x+40,y+6,15,1,t[6])
 }
 cloud(-21,39,1.35);cloud(Math.round(W*.23),28,.55);cloud(W-38,34,.88)
 cloud(Math.round(W*.61),62,.55);cloud(W-52,70,1.4);cloud(2,67,.63)
 for(let [x,y] of [[.32,45],[.37,40],[.64,31],[.67,36]]){
  let u=Math.round(W*x);r(u,y,2,1,t[9]);r(u+2,y+1,2,1,t[9]);r(u+4,y,2,1,t[9])
 }
 for(let layer=0;layer<3;layer++){
  let col=t[7+layer],x=-4
  while(x<W){
   let w=7+rand(12),y=floor-8-rand(20)+layer*6
   if(rand(4)===0)r(x+3,y-5,1,6,col)
   r(x+2,y-2,Math.floor(w/2),2,col);r(x,y,w,floor-y+7,col)
   r(x,y,2,floor-y,'#ffccbc2b')
   for(let u=x+3;u<x+w-1;u+=4)for(let v=y+2;v<floor;v+=5)if(rand(4)===0)r(u,v,2,2,rand(2)?'#ffcd9f':'#ff94a1')
   x+=w+rand(4)
  }
  if(layer===0){
   let x=Math.round(W*.18)
   for(let j=0;j<4;j++)r(x-11+3*j,floor-29-5*j,23-6*j,33+5*j,t[8])
   r(x,floor-58,1,16,t[8]);r(x-1,floor-50,3,6,t[8]);r(x,floor-59,1,1,'#ffe297')
   for(let j=-1;j<=1;j++)r(x+j*3,floor-38,1,14,t[7])
  }
 }
 r(0,floor,W,19,'#282744')
 r(0,floor+1,W,2,night?'#9685cd':'#ffbfab');r(0,floor+3,W,3,'#a36586')
 for(let x=0;x<W;x+=19){r(x,floor+1,1,5,'#523c6a');r(x+1,floor+4,6,1,'#da91a1')}
 for(let j=0;j<2;j++)for(let x=-j*10;x<W;x+=21){
  r(x,floor+8+j*6,20,5,'#513b64');r(x+2,floor+9+j*6,8,1,'#704968')
 }
}
const ink=document.createElement('canvas'),pen=ink.getContext('2d')
ink.width=300;ink.height=180
function sketch([op,x,y,u,v,c]){
 if(op==='очисти'){pen.clearRect(0,0,300,180);return}
 pen.fillStyle=c||v;pen.strokeStyle=c||v;pen.lineWidth=2
 if(op==='прямоугольник')pen.fillRect(x,y,u,v)
 else if(op==='круг'){pen.beginPath();pen.arc(x,y,u,0,Math.PI*2);pen.fill()}
 else{pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);pen.stroke()}
}
function draw(){
 let W=canvas.width,H=canvas.height
 ctx.drawImage(bg,0,0)
 const x=Math.round(W/2+offset*(W/2-28)),y=H-19
 ctx.fillStyle='#261d4870';ctx.fillRect(x-17,y+1,34,2)
 ctx.save();ctx.translate(x,y-Math.round(lift)+1);ctx.scale(2*direction,2)
 function sprite(rows,u,v){rows.forEach((row,j)=>[...row].forEach((p,i)=>{if(p!==' '){ctx.fillStyle=palette[p];ctx.fillRect(i+u,j+v,1,1)}}))}
 sprite(body,-12,-28);if(flap)sprite(wing,-14,-24)
 ctx.restore();ctx.drawImage(ink,0,0,W,H)
}
function resizeScene(){
 let w=Math.max(96,Math.round(132*canvas.clientWidth/(canvas.clientHeight||1)))
 canvas.width=Math.min(700,w);canvas.height=132;background();draw()
}
new ResizeObserver(resizeScene).observe(canvas)
let frame,delay
function animate(actions,finish,resume=false){
 stopScene()
 if(!resume){
 sketch(['очисти'])
 sky='закат';offset=0;direction=1;flap=false;lift=0;background();draw() }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let i=0
 function next(){
  if(i===actions.length){finish();return}
  const action=actions[i++],[cmd,v]=action
  if(cmd==='кадр'){delay=setTimeout(next,reduced?0:v);return}
  if(['линия','круг','прямоугольник','очисти'].includes(cmd)){sketch(action);draw();next();return}
  if(cmd==='небо'){sky=v;background();draw();next();return}
  const start=performance.now(),from=offset,to=Math.max(-1,Math.min(1,offset+(v||0)/100))
  if(cmd==='шаг'&&v)direction=Math.sign(v)
  function update(now){
   const k=reduced?1:Math.min(1,(now-start)/(cmd==='взмах'?580:350))
   lift=Math.sin(k*Math.PI)*(cmd==='взмах'?24:4);flap=cmd==='взмах'&&k>.09&&k<.83
   offset=from+(to-from)*k;draw()
   if(k<1)frame=requestAnimationFrame(update);else next()
  }
  frame=requestAnimationFrame(update)
 }
 next()
}
function stopScene(){clearTimeout(delay);cancelAnimationFrame(frame);flap=false;lift=0;draw()}
