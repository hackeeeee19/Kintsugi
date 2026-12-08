(function(){
  "use strict";
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const canvas=document.createElement("canvas");
  canvas.className="blossom-canvas";
  canvas.setAttribute("aria-hidden","true");
  document.body.appendChild(canvas);
  const ctx=canvas.getContext("2d"),petals=[];
  const dpr=Math.min(2,window.devicePixelRatio||1);
  let width=0,height=0,last=performance.now(),lastScrollY=window.scrollY,lastScrollTime=last;
  let scrollVelocity=0,scrollBoost=1;
  function resize(){width=window.innerWidth;height=window.innerHeight;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);canvas.style.width=width+"px";canvas.style.height=height+"px";ctx.setTransform(dpr,0,0,dpr,0,0);}
  function random(min,max){return Math.random()*(max-min)+min;}
  function makePetal(initial){const depth=random(.65,1.25);return{x:random(-20,width+20),y:initial?random(-height,height):random(-40,-10),size:random(5,11)*depth,speed:random(18,34)*depth,sway:random(8,22)*depth,phase:random(0,Math.PI*2),phaseSpeed:random(.7,1.5),rotation:random(0,Math.PI*2),rotationSpeed:random(-1.3,1.3),alpha:random(.3,.68),depth};}
  function seed(){petals.length=0;const count=Math.min(22,Math.max(10,Math.round(width/85)));for(let i=0;i<count;i+=1)petals.push(makePetal(true));}
  function drawFlower(p){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rotation);ctx.globalAlpha=p.alpha;for(let i=0;i<5;i+=1){ctx.save();ctx.rotate(i*Math.PI*2/5);ctx.scale(1,.72);ctx.beginPath();ctx.ellipse(0,-p.size*.55,p.size*.48,p.size*.65,0,0,Math.PI*2);ctx.fillStyle=i%2?"#f1bcc9":"#e7a0b4";ctx.fill();ctx.restore();}ctx.beginPath();ctx.arc(0,0,p.size*.18,0,Math.PI*2);ctx.fillStyle="#c67a52";ctx.fill();ctx.restore();}
  function onScroll(){const now=performance.now(),elapsed=Math.max(16,now-lastScrollTime);scrollVelocity=(window.scrollY-lastScrollY)/elapsed;lastScrollY=window.scrollY;lastScrollTime=now;}
  function frame(now){const dt=Math.min(40,Math.max(0,now-last))/1000;last=now;const targetBoost=1+Math.min(2.4,Math.abs(scrollVelocity)*.16);scrollBoost+=(targetBoost-scrollBoost)*Math.min(1,dt*10);scrollVelocity*=Math.pow(.04,dt);ctx.clearRect(0,0,width,height);for(const p of petals){p.phase+=p.phaseSpeed*dt;p.rotation+=p.rotationSpeed*dt*scrollBoost;p.x+=Math.sin(p.phase)*p.sway*dt+p.depth*5*dt;p.y+=p.speed*dt*scrollBoost;if(p.y>height+30||p.x>width+50){Object.assign(p,makePetal(false));p.x=random(-30,width*.15);}if(p.x<-50)p.x=width+30;drawFlower(p);}requestAnimationFrame(frame);}
  resize();seed();
  window.addEventListener("resize",()=>{resize();seed();},{passive:true});
  window.addEventListener("scroll",onScroll,{passive:true});
  requestAnimationFrame(frame);
})();

