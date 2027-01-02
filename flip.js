/* The workbook you turn: scripts/site-flip.js */
document.addEventListener('DOMContentLoaded',function(){
var box=document.querySelector('.fl');if(!box)return;
var $=function(s,e){return (e||box).querySelector(s);},all=function(s){return [].slice.call(box.querySelectorAll(s));};
var stage=$('.fl-stage'),sheets=all('.fl-page:not(.fl-card)'),n=sheets.length,done=$('.fl-done'),next=$('.fl-next');
var first=$('iframe',sheets[0]),name=first.title,many=n>1;
var open2=matchMedia('(min-width:1000px) and (min-aspect-ratio:6/5)'),calm=matchMedia('(prefers-reduced-motion: reduce)');
if(window.ktLinks)ktLinks(first);                       /* iPhone: the links go to the PDF */

/* ---- the windows ---- */
function aim(f,i,p){                                      /* slide a window to page i of the sheet inside it */
  var d;try{d=f.contentDocument;}catch(e){return;}
  var ps=d&&d.querySelectorAll('.page');if(!ps||!ps[i])return;
  /* Safari on an iPhone enlarges text in a wide page, which re-wraps the sheet and makes it too tall */
  d.documentElement.style.webkitTextSizeAdjust=d.documentElement.style.textSizeAdjust='100%';
  d.body.style.background='#fff';ps[i].style.boxShadow='none';     /* no grey desk beside a shrunk page */
  var r=ps[i].getBoundingClientRect(),w=f.contentWindow,x=r.left+w.scrollX,y=r.top+w.scrollY;
  var pw=+getComputedStyle(box).getPropertyValue('--pw'),ph=+getComputedStyle(box).getPropertyValue('--ph');
  var fit=Math.min(1,pw/r.width,ph/r.height);          /* a line too long: shrink it, as the printer does */
  f.style.height=Math.ceil(d.documentElement.scrollHeight)+'px';
  f.style.setProperty('--x',(-x+(pw/fit-r.width)/2)+'px');f.style.setProperty('--y',-y+'px');
  f.fit=fit;scale(f,p);
  /* a screen reader hears this page, not the whole sheet in every window */
  for(var j=0;j<ps.length;j++)if(j===i)ps[j].removeAttribute('aria-hidden');else ps[j].setAttribute('aria-hidden','true');
}
function scale(f,p){var w=p.clientWidth;if(w)f.style.setProperty('--k',w/+getComputedStyle(box).getPropertyValue('--pw')*(f.fit||1));}
function watch(f,i,p){
  f.pageNo=i;
  function go(){aim(f,f.pageNo,p);try{f.contentDocument.fonts.ready.then(function(){aim(f,f.pageNo,p);});}catch(e){}}
  f.addEventListener('load',go);
  try{if(f.contentDocument.readyState==='complete'&&f.contentDocument.querySelector('.page'))go();}catch(e){}
}
sheets.forEach(function(p,i){
  watch($('iframe',p),i,p);
  var b=document.createElement('button');b.type='button';b.className='fl-tap';
  b.setAttribute('aria-label','See page '+(i+1)+' large');
  b.addEventListener('click',function(e){if(!dragged)large(i,e,p);});p.appendChild(b);
});
/* "New numbers" changes the first window; the others follow it */
new MutationObserver(function(){sheets.slice(1).forEach(function(p){var f=$('iframe',p);
  if(f.getAttribute('src')!==first.getAttribute('src'))f.setAttribute('src',first.getAttribute('src'));});
  if(bigF)bigF.setAttribute('src',first.getAttribute('src'));
}).observe(first,{attributes:true,attributeFilter:['src']});

/* ---- what is on the table: one page, or two side by side ---- */
function wake(){box.classList.add('woke');}
var views=[],at=0,two=false,dragged=false,moving=null;
function lay(){
  var keep=views[at]&&views[at][0];two=many&&open2.matches&&!box.classList.contains('fl-wide');
  var list=sheets.slice();views=[];
  if(next){if(two&&n%2===0)list.push(done);list.push(next);}
  for(var i=0;i<list.length;i+=two?2:1)views.push(list.slice(i,i+(two?2:1)));
  at=0;views.forEach(function(v,i){if(v.indexOf(keep)>-1)at=i;});
  if(keep===done&&!two)at=views.length-1;
  show();
}
function clear(p){p.style.transform=p.style.transformOrigin='';p.style.removeProperty('--s');p.classList.remove('turning');p.style.zIndex='';}
function show(){
  var cards=[done,next].filter(Boolean);
  sheets.concat(cards).forEach(function(p){clear(p);p.classList.remove('on','right');
    /* only the pages either side are loaded; the first is always kept, Print uses it */
    p.classList.toggle('near',p===sheets[0]||[at-1,at+1].some(function(v){return started&&views[v]&&views[v].indexOf(p)>-1;}));});
  views.forEach(function(v){if(two&&v[1])v[1].classList.add('right');});
  views[at].forEach(function(p){p.classList.add('on');});
  sheets.forEach(function(p){scale($('iframe',p),p);});
  if(many)say();
}
function say(){
  var v=views[at].map(function(p){return sheets.indexOf(p)+1;}).filter(Boolean),last=at===views.length-1;
  var words=v.length>1?'Pages '+v[0]+' and '+v[1]+' of '+n:v.length?'Page '+v[0]+' of '+n:$('.fl-kind',next).textContent;
  var c=$('.fl-count');if(c.textContent!==words)c.textContent=words;
  $('.fl-prev').disabled=at===0;
  var f=$('.fl-fwd');f.disabled=last&&!next;
  f.setAttribute('aria-label',last&&next?$('.fl-kind',next).textContent+': '+$('b',next).textContent:'Next page');
  all('.fl-thumbs button').forEach(function(b,i){var on=v.indexOf(i+1)>-1;
    if(on){b.setAttribute('aria-current','page');var t=b.parentNode,l=b.offsetLeft-t.offsetLeft;
      if(l<t.scrollLeft+40||l+b.offsetWidth>t.scrollLeft+t.clientWidth-40)t.scrollLeft=l-t.clientWidth/2;}
    else b.removeAttribute('aria-current');});
}

/* ---- turning. q: 0 is the earlier pages lying flat, 1 is the later ones ---- */
function begin(to){
  end();if(to<0||to>=views.length||to===at)return null;
  var a=views[Math.min(at,to)],b=views[Math.max(at,to)],m={from:at,to:to,q:to>at?0:1,a:a,b:b};
  a.concat(b).forEach(function(p){p.classList.remove('near');p.classList.add('on');scale($('iframe',p)||{style:{setProperty:function(){}}},p);});
  a[a.length-1].classList.add('turning');if(two)b[0].classList.add('turning');
  moving=m;paint(m,m.q);return m;
}
function paint(m,q){
  m.q=q;var up=m.a[m.a.length-1],far='perspective(2400px) rotateY(',s=Math.sin(q*Math.PI);
  if(!two){                                              /* a pad: the page lifts away over its left edge */
    up.style.transformOrigin='0 50%';up.style.transform=far+(-90*q)+'deg)';
    up.style.setProperty('--s',q*.9);m.b[0].style.setProperty('--s',(1-q)*.55);return;
  }
  /* an open book: the right page lifts, and comes down on the left as the next one */
  var down=m.b[0],half=q<.5;
  up.style.transformOrigin='0 50%';up.style.transform=far+(half?-180*q:-90)+'deg)';up.style.visibility=half?'':'hidden';
  down.style.transformOrigin='100% 50%';down.style.transform=far+(half?90:180-180*q)+'deg)';down.style.visibility=half?'hidden':'';
  up.style.setProperty('--s',s*.8);down.style.setProperty('--s',s*.8);
  if(m.b[1])m.b[1].style.setProperty('--s',(1-q)*.45);
  if(m.a[1]&&m.a[0])m.a[0].style.setProperty('--s',q*.45);
}
function glide(m,goal,ms){
  m.goal=goal;var from=m.q,t0=performance.now();
  (function step(t){if(moving!==m)return;
    var x=Math.min(1,Math.max(0,(t-t0)/ms)),e=x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
    paint(m,from+(goal-from)*e);
    if(x<1)m.raf=requestAnimationFrame(step);else end();})(t0);
}
function end(){                                          /* settle whatever is moving where it was going */
  var m=moving;if(!m)return;moving=null;cancelAnimationFrame(m.raf);
  m.a.concat(m.b).forEach(function(p){p.style.visibility='';});
  var late=m.goal===undefined?(m.from>m.to?1:0):m.goal;
  at=late?Math.max(m.from,m.to):Math.min(m.from,m.to);
  var lost=box.contains(document.activeElement)&&document.activeElement.closest('.fl-page');
  show();
  if(lost&&!lost.classList.contains('on'))box.focus({preventScroll:true});
}
function turn(to){
  if(moving)end();
  if(to<0||to>=views.length||to===at)return;
  started=true;wake();
  if(calm.matches){var l=box.contains(document.activeElement)&&document.activeElement.closest('.fl-page');
    at=to;show();if(l&&!l.classList.contains('on'))box.focus({preventScroll:true});return;}
  var m=begin(to);if(m)glide(m,to>m.from?1:0,two?620:420);
}
/* from a button or a key, bring the whole page onto the screen */
function see(){var r=stage.getBoundingClientRect();
  if(r.top<0||r.bottom>innerHeight)stage.scrollIntoView({block:r.height>innerHeight?'start':'center',behavior:calm.matches?'auto':'smooth'});}

/* ---- buttons, keys, fingers ---- */
if(many){
  ['pointerover','pointerdown','keydown','focusin'].forEach(function(k){box.addEventListener(k,wake);});
  $('.fl-prev').addEventListener('click',function(){end();turn(at-1);see();});
  $('.fl-fwd').addEventListener('click',function(){end();if(at===views.length-1){if(next)location.href=next.href;return;}turn(at+1);see();});
  all('.fl-thumbs button').forEach(function(b,i){b.addEventListener('click',function(){end();
    views.some(function(v,k){if(v.indexOf(sheets[i])<0)return false;turn(k);return true;});see();});});
  document.addEventListener('keydown',function(e){
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
    if(/^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName))return;
    var d=e.key==='ArrowRight'?1:-1;
    if(big&&big.open){e.preventDefault();bigTo(bigF.pageNo+d);return;}
    var r=stage.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
    e.preventDefault();end();turn(at+d);see();
  });
  var t=null;
  stage.addEventListener('pointerdown',function(e){dragged=false;
    /* the very edge of the screen is the browser's own swipe back */
    if(e.clientX<20||e.clientX>innerWidth-20||e.pointerType==='mouse'||!e.isPrimary||(window.visualViewport&&visualViewport.scale>1.05)){t=null;return;}
    t={id:e.pointerId,x:e.clientX,y:e.clientY,when:e.timeStamp,m:null};});
  stage.addEventListener('pointermove',function(e){
    if(!t||e.pointerId!==t.id)return;var dx=e.clientX-t.x;
    if(!t.m){if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(e.clientY-t.y))return;
      end();dragged=started=true;t.x=e.clientX;t.dir=dx<0?1:-1;
      if(calm.matches){turn(at+t.dir);t=null;return;}
      t.m=begin(at+t.dir);if(!t.m){t=null;return;}
      t.q0=t.m.q;try{stage.setPointerCapture(e.pointerId);}catch(x){}return;}
    paint(t.m,Math.min(1,Math.max(0,t.q0-dx/stage.clientWidth)));t.px=e.clientX;});
  var up=function(e){if(!t||e.pointerId!==t.id)return;var g=t;t=null;if(!g.m||moving!==g.m)return;
    var far=Math.abs(g.m.q-g.q0),quick=e.timeStamp-g.when<300&&far>.03;
    var go=e.type==='pointerup'&&(far>.28||quick),late=g.dir>0?go:!go;
    glide(g.m,late?1:0,Math.max(140,(two?620:420)*Math.abs((late?1:0)-g.m.q)));};
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  /* a click that ends a swipe must not open anything */
  stage.addEventListener('click',function(e){if(dragged){e.preventDefault();e.stopPropagation();dragged=false;}},true);
  if(window.visualViewport)visualViewport.addEventListener('resize',function(){stage.classList.toggle('zoomed',visualViewport.scale>1.05);});
}

/* ---- a page seen large ---- */
var big,bigF,bigP,bigS;
function large(i,e,p){
  if(!big){
    big=document.createElement('dialog');big.className='fl-big';
    big.innerHTML='<div class="fl-bigbar"></div><div class="fl-bigscroll" tabindex="0"><div class="fl-page"><iframe tabindex="-1" scrolling="no"></iframe></div></div><p class="fl-closer">Pinch or double-tap to come closer.</p>';
    var bar=big.firstChild;
    if(many){[['.fl-prev',-1],['.fl-fwd',1]].forEach(function(a){var b=$(a[0]).cloneNode(true);b.disabled=false;
      b.setAttribute('aria-label',a[1]<0?'Page before':'Next page');b.addEventListener('click',function(){bigTo(bigF.pageNo+a[1]);});bar.appendChild(b);});}
    var w=document.createElement('p');w.setAttribute('role','status');bar.insertBefore(w,bar.children[1]||null);
    var c=document.createElement('button');c.type='button';c.className='fl-close';c.textContent='Close';bar.appendChild(c);
    c.addEventListener('click',function(){big.close();});
    bigS=big.children[1];bigP=bigS.firstChild;bigF=bigP.firstChild;bigF.title=name+', large';
    bigP.addEventListener('click',function(e){if(!touched)big.close();});   /* a finger has Close, and two taps come closer */
    closer();
    big.addEventListener('close',function(){document.documentElement.classList.remove('fl-open');
      var k=bigF.pageNo;views.forEach(function(v,j){if(v.indexOf(sheets[k])>-1&&j!==at){at=j;show();}});
      $('.fl-tap',sheets[k]).focus({preventScroll:true});});
    box.appendChild(big);watch(bigF,i,bigP);bigF.src=first.getAttribute('src');
  }
  end();big.showModal();document.documentElement.classList.add('fl-open');bigTo(i);
  bigS.focus({preventScroll:true});
}
/* Closer and back. z is how many times the fitted width; the point under the fingers stays put. */
var z=1,touched=false;
function zoom(to,x,y){
  to=Math.min(4,Math.max(1,to));var was=bigP.getBoundingClientRect(),fx=(x-was.left)/was.width,fy=(y-was.top)/was.height;
  bigP.style.removeProperty('--w');z=to;if(z>1)bigP.style.setProperty('--w',bigP.clientWidth*z+'px');scale(bigF,bigP);
  var now=bigP.getBoundingClientRect();bigS.scrollLeft+=now.left+fx*now.width-x;bigS.scrollTop+=now.top+fy*now.height-y;
}
function closer(){
  var two=null,last=null,down=null;
  function gap(e){var a=e.touches[0],b=e.touches[1];return {d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2};}
  bigS.addEventListener('touchstart',function(e){touched=true;
    if(e.touches.length===2){e.preventDefault();var g=gap(e);two={d:g.d,z:z};down=last=null;}
    else if(e.touches.length===1)down={x:e.touches[0].clientX,y:e.touches[0].clientY,t:e.timeStamp};},{passive:false});
  bigS.addEventListener('touchmove',function(e){
    if(two&&e.touches.length===2){if(e.cancelable)e.preventDefault();var g=gap(e);zoom(two.z*g.d/two.d,g.x,g.y);return;}
    var q=e.touches[0];if(down&&Math.hypot(q.clientX-down.x,q.clientY-down.y)>12)down=last=null;},{passive:false});
  bigS.addEventListener('touchend',function(e){
    if(two){if(e.touches.length<2)two=null;return;}
    var d=down;down=null;if(!d||e.timeStamp-d.t>300)return;
    if(last&&d.t-last.t<350&&Math.hypot(d.x-last.x,d.y-last.y)<40){e.preventDefault();last=null;zoom(z>1.1?1:2.2,d.x,d.y);}
    else last={x:d.x,y:d.y,t:e.timeStamp};});
  bigS.addEventListener('touchcancel',function(){two=down=null;});
  /* a mouse again, on a computer with both */
  bigS.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse')touched=false;});
  addEventListener('resize',function(){if(z>1){z=1;bigP.style.removeProperty('--w');scale(bigF,bigP);}});
}
function bigTo(i){
  if(i<0||i>=n)return;bigF.pageNo=i;z=1;bigP.style.removeProperty('--w');aim(bigF,i,bigP);scale(bigF,bigP);bigS.scrollTop=bigS.scrollLeft=0;
  big.setAttribute('aria-label',name+', page '+(i+1)+', large');$('p',big).textContent='Page '+(i+1)+' of '+n;
  if(many){$('.fl-prev',big).disabled=i===0;$('.fl-fwd',big).disabled=i===n-1;}
}

/* ---- begin. The neighbours load once the first page is in. ---- */
var started=false;
lay();
function rest(){if(!started){started=true;if(!moving)show();}}
first.addEventListener('load',rest);
try{if(first.contentDocument.querySelector('.page'))rest();}catch(e){}
if(open2.addEventListener)open2.addEventListener('change',function(){end();lay();});
new ResizeObserver(function(){sheets.forEach(function(p){scale($('iframe',p),p);});if(big&&big.open)scale(bigF,bigP);}).observe(stage);
});
