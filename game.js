(() => {
  'use strict';
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const W = 2200, H = 1500;
  const state = {
    player:{x:365,y:1000,health:84,stamina:72,angle:0}, camera:{x:0,y:0}, keys:new Set(), mouse:{x:0,y:0,down:false},
    weapon:'pistol', sandy:0, sandyCooldown:0, fireCooldown:0, time:0, stage:0, cred:12, eddies:1250,
    mental:28, upgrades:new Set(['Sandevistan','Kiroshi Optics','Subdermal Armor']),
    enemies:[], bullets:[], particles:[], rain:[], toastTimer:0, dialogOpen:false, hackCooldown:0,
    trust:{jackie:68,luna:42}, ending:null, paused:false, hitFlash:0, last:performance.now()
  };
  const landmarks = [
    {x:195,y:280,w:320,h:245,name:'NEON SHRINE',type:'market',color:'#17383a'},
    {x:920,y:225,w:330,h:280,name:'KABUKI EXCHANGE',type:'market',color:'#203338'},
    {x:1720,y:215,w:340,h:290,name:'ARASAKA ANNEX',type:'corp',color:'#1e2937'},
    {x:185,y:1180,w:360,h:190,name:'RAMEN ROW',type:'market',color:'#39302a'},
    {x:980,y:1110,w:340,h:300,name:'MEGABUILDING 04',type:'housing',color:'#342b32'},
    {x:1730,y:1090,w:340,h:280,name:'STEEL GARDEN',type:'industrial',color:'#272d34'},
    {x:1300,y:870,w:300,h:225,name:'THE AFTERLIFE',type:'club',color:'#342137'},
    {x:1000,y:25,w:255,h:130,name:'NCPD SUBSTATION',type:'corp',color:'#232a36'}
  ];
  const people = [
    {id:'jackie',name:'Jackie Welles',x:1430,y:760,role:'CREW LEAD',color:'#d99170',shirt:'#ac5140',hair:'#18191f',talk:true},
    {id:'luna',name:'Luna Reyes',x:470,y:760,role:'NETRUNNER',color:'#e4b9a2',shirt:'#397c83',hair:'#17242e',talk:true},
    {id:'dex',name:'Dexter DeShawn',x:1160,y:400,role:'FIXER',color:'#bd916a',shirt:'#856d55',hair:'#1e222b',talk:true},
    {id:'vendor',name:'Nix',x:405,y:560,role:'RIPPERDOC',color:'#d7b179',shirt:'#507266',hair:'#25262a'},
    {id:'street1',name:'Street kid',x:830,y:930,role:'LOCAL',color:'#b76f67',shirt:'#46495b',hair:'#211d25'},
    {id:'street2',name:'Street kid',x:1750,y:890,role:'LOCAL',color:'#8db0a5',shirt:'#876247',hair:'#1c2028'},
    {id:'street3',name:'Street kid',x:615,y:330,role:'LOCAL',color:'#cf9b7b',shirt:'#374456',hair:'#151a23'}
  ];
  const buildings = [...landmarks];
  const rand = (n) => {const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x)};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const player=state.player;
  const goals = [
    {title:'MEET THE CREW',hint:'Follow the marker to the Afterlife',x:1430,y:760,location:'THE AFTERLIFE'},
    {title:'HEAR OUT THE FIXER',hint:'Dex has a line on a clean score',x:1160,y:400,location:'KABUKI EXCHANGE'},
    {title:'SECURE THE SHARD',hint:'Clear the scav hideout',x:1860,y:350,location:'ARASAKA ANNEX'},
    {title:'BACK TO THE CREW',hint:'Jackie is waiting at the Afterlife',x:1430,y:760,location:'THE AFTERLIFE'},
    {title:'CHOOSE YOUR LEGACY',hint:'Your story belongs to you',x:1430,y:760,location:'THE AFTERLIFE'}
  ];
  function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));ctx.setTransform(d,0,0,d,0,0)}
  new ResizeObserver(resize).observe(canvas); resize();
  function screen(){const r=canvas.getBoundingClientRect();return {w:r.width,h:r.height}}
  function toWorld(x,y){const {w,h}=screen();return {x:x+state.camera.x-w/2,y:y+state.camera.y-h/2}}
  function toScreen(x,y){const {w,h}=screen();return {x:x-state.camera.x+w/2,y:y-state.camera.y+h/2}}
  function setToast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');state.toastTimer=2.3}
  function addParticle(x,y,color,amount=9,speed=100){for(let i=0;i<amount;i++){const a=Math.random()*Math.PI*2,v=Math.random()*speed+20;state.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.35+Math.random()*.55,color,size:1+Math.random()*2})}}
  function addEnemy(x,y){state.enemies.push({x,y,hp:3,max:3,speed:45+Math.random()*16,attack:0,flash:0,phase:Math.random()*6})}
  function activateMission(){state.stage=2;state.cred+=4;state.eddies+=900;state.enemies=[];[[1730,325],[1880,405],[1980,305],[1770,505],[2040,470]].forEach(([x,y])=>addEnemy(x,y));setToast('GIG ACCEPTED  ·  +900 €$  ·  STREET CRED +4');updateUI()}
  function onStageChange(){updateUI();const g=goals[state.stage];if(state.stage===2)setToast('HOSTILE SIGNALS DETECTED  ·  CLEAR THE SITE');else setToast('JOB UPDATED  ·  '+g.title)}
  function updateUI(){const g=goals[Math.min(state.stage,4)];$('#objectiveTitle').textContent=g.title;$('#objectiveHint').textContent=g.hint;$('#locationName').textContent=g.location;$('#progressText').innerHTML=`${String(Math.min(state.stage+1,4)).padStart(2,'0')} <i>/</i> 04`;
    $('#missionProgress').style.width=`${[26,48,72,92,100][state.stage]}%`;$('#distance').innerHTML=`${Math.max(0,Math.round(Math.hypot(g.x-player.x,g.y-player.y)/3.2))} <small>M</small>`;
    const obj=$$('#objectives .objective');obj.forEach((el,i)=>{el.classList.remove('complete','current');if(i<state.stage+1)el.classList.add(i<state.stage?'complete':'current');const small=el.querySelector('small');small.textContent=i<state.stage?'DONE':i===state.stage?'ACTIVE':'LOCKED';if(i<state.stage)el.querySelector('span').className='check',el.querySelector('span').textContent='✓';else el.querySelector('span').className=i===state.stage?'objective-bullet':'objective-bullet';});
    $('#healthFill').style.width=player.health+'%';$('#healthValue').innerHTML=`${Math.round(player.health)}<span> / 100</span>`;$('#staminaFill').style.width=player.stamina+'%';$('#staminaValue').innerHTML=`${Math.round(player.stamina)}<span> / 100</span>`;$('#threatLabel').textContent=state.enemies.length?'HOSTILES NEARBY':'LOW THREAT';$('.threat-dot').style.background=state.enemies.length?'#ff4e83':'#aeea97';$('.threat-dot').style.boxShadow=`0 0 8px ${state.enemies.length?'#ff4e83':'#aeea97'}`;
  }
  function roundRect(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
  function drawWorld(){const {w,h}=screen();ctx.clearRect(0,0,w,h);ctx.fillStyle='#111923';ctx.fillRect(0,0,w,h);const tl=toWorld(0,0),br=toWorld(w,h);
    // Wet concrete and street grid
    ctx.fillStyle='#182127';ctx.fillRect(0,0,w,h);
    for(let x=Math.floor(tl.x/80)*80;x<br.x;x+=80){for(let y=Math.floor(tl.y/80)*80;y<br.y;y+=80){const p=toScreen(x,y);ctx.fillStyle=(Math.floor(x/80+y/80)%2)?'#1b242a':'#192228';ctx.fillRect(p.x,p.y,80,80);ctx.strokeStyle='#273239';ctx.lineWidth=1;ctx.strokeRect(p.x,p.y,80,80);if(rand(x+y)>0.84){ctx.fillStyle='#53636a22';ctx.fillRect(p.x+rand(y)*60,p.y+rand(x)*60,22,2)}}}
    // Road network with curb, lane paint, puddle glow
    const roads=[{x:0,y:610,w:W,h:220},{x:610,y:0,w:190,h:H},{x:1510,y:0,w:190,h:H}];
    for(const road of roads){const a=toScreen(road.x,road.y);ctx.fillStyle='#11161d';ctx.fillRect(a.x,a.y,road.w,road.h);ctx.strokeStyle='#29333a';ctx.lineWidth=4;ctx.strokeRect(a.x,a.y,road.w,road.h);ctx.save();ctx.setLineDash([26,26]);ctx.strokeStyle='#9ca5a122';ctx.lineWidth=2;ctx.beginPath();if(road.w>road.h){ctx.moveTo(a.x,a.y+road.h/2);ctx.lineTo(a.x+road.w,a.y+road.h/2)}else{ctx.moveTo(a.x+road.w/2,a.y);ctx.lineTo(a.x+road.w/2,a.y+road.h)}ctx.stroke();ctx.restore();for(let i=0;i<7;i++){const xx=road.w>road.h?a.x+((i*137+state.time*9)%(road.w+100))-50:a.x+road.w/2+(i%2?18:-20), yy=road.w>road.h?a.y+road.h/2+((i%3)-1)*20:a.y+((i*193+state.time*15)%(road.h+100))-50;ctx.fillStyle=i%2?'#e7588655':'#58e8e355';ctx.fillRect(xx,yy,road.w>road.h?48:2,road.w>road.h?2:34)}}
    // Place architecture behind living things
    for(const b of buildings){if(b.x+b.w<tl.x-100||b.y+b.h<tl.y-100||b.x>br.x+100||b.y>br.y+100)continue;drawBuilding(b)}
    // street props
    for(const p of [{x:550,y:755,label:'NIGHT MARKET',c:'#ff4e83'},{x:895,y:875,label:'NOODLES 24/7',c:'#f6cb68'},{x:1380,y:605,label:'BRAINDANCE',c:'#54f4e8'},{x:490,y:910,label:'RIPPERDOC',c:'#54f4e8'}]){const s=toScreen(p.x,p.y);if(s.x< -120||s.x>w+120||s.y< -70||s.y>h+70)continue;ctx.fillStyle='#111720';ctx.fillRect(s.x-31,s.y-10,63,21);ctx.strokeStyle='#354047';ctx.strokeRect(s.x-31,s.y-10,63,21);ctx.fillStyle=p.c;ctx.font='8px "DM Mono",monospace';ctx.textAlign='center';ctx.fillText(p.label,s.x,s.y+3);ctx.textAlign='left'}
    // rain streaks
    ctx.lineWidth=1;for(let i=0;i<120;i++){let x=(i*173+state.time*160)%w,y=(i*97+state.time*310)%h;ctx.strokeStyle=i%3?'#a1dce522':'#65f0e52e';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3,y+11);ctx.stroke()}
    // objective marker and route hint
    const goal=goals[Math.min(state.stage,4)],g=toScreen(goal.x,goal.y);const pulse=.5+.5*Math.sin(state.time*3.5);if(g.x>-100&&g.x<w+100&&g.y>-100&&g.y<h+100){ctx.beginPath();ctx.arc(g.x,g.y-24,18+pulse*5,0,Math.PI*2);ctx.strokeStyle=`rgba(255,78,131,${.35+pulse*.5})`;ctx.lineWidth=1.5;ctx.stroke();ctx.beginPath();ctx.moveTo(g.x,g.y-14);ctx.lineTo(g.x,g.y+10);ctx.strokeStyle='#ff4e83';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ff4e83';ctx.beginPath();ctx.arc(g.x,g.y-24,3,0,Math.PI*2);ctx.fill()}
    for(const person of people){const s=toScreen(person.x,person.y);if(s.x< -60||s.x>w+60||s.y< -60||s.y>h+60)continue;drawPerson(person,s.x,s.y,state.time)}
    for(const e of state.enemies)drawEnemy(e);
    for(const bullet of state.bullets){const s=toScreen(bullet.x,bullet.y);ctx.fillStyle=bullet.color;ctx.shadowColor=bullet.color;ctx.shadowBlur=10;ctx.beginPath();ctx.arc(s.x,s.y,bullet.r||3,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}
    for(const p of state.particles){const s=toScreen(p.x,p.y);ctx.globalAlpha=clamp(p.life*1.7,0,1);ctx.fillStyle=p.color;ctx.fillRect(s.x,s.y,p.size,p.size);ctx.globalAlpha=1}
    drawPlayer();drawMiniMap(w,h);
  }
  function drawBuilding(b){const s=toScreen(b.x,b.y);const lift=b.type==='corp'?22:14;ctx.fillStyle='#070b0dbb';ctx.fillRect(s.x-7,s.y+lift-3,b.w+15,b.h+17);ctx.fillStyle='#30373b';ctx.fillRect(s.x-5,s.y+lift,b.w+10,b.h+10);ctx.fillStyle=b.color;ctx.fillRect(s.x,s.y,b.w,b.h);const g=ctx.createLinearGradient(s.x,s.y,s.x+b.w,s.y+b.h);g.addColorStop(0,'#ffffff0d');g.addColorStop(.55,'#00000022');g.addColorStop(1,'#00000055');ctx.fillStyle=g;ctx.fillRect(s.x,s.y,b.w,b.h);
    const neon=b.type==='club'?'#ff4e83':b.type==='market'?'#54f4e8':b.type==='corp'?'#e8e0bd':b.type==='industrial'?'#d99b51':'#e66996';ctx.fillStyle='#151a20';ctx.fillRect(s.x+8,s.y+8,b.w-16,23);ctx.fillStyle=neon;ctx.shadowColor=neon;ctx.shadowBlur=12;ctx.font=`700 ${b.name.length>14?10:12}px "Barlow Condensed",sans-serif`;ctx.textAlign='center';ctx.fillText(b.name,s.x+b.w/2,s.y+24);ctx.shadowBlur=0;ctx.textAlign='left';
    // storefront light windows
    for(let x=s.x+12;x<s.x+b.w-10;x+=28){for(let y=s.y+45;y<s.y+b.h-15;y+=34){const glow=rand(Math.floor(x+y));ctx.fillStyle=glow>.3?(glow>.72?'#f0c5688a':'#72d5d055'):'#11171c';ctx.fillRect(x,y,14,19);if(glow>.7){ctx.fillStyle='#ff4e8322';ctx.fillRect(x-2,y-2,18,23)}}}
    if(b.type==='club'){ctx.fillStyle='#ff4e8333';ctx.fillRect(s.x+25,s.y+b.h-36,b.w-50,18);ctx.fillStyle='#f8c3d6';ctx.font='9px "DM Mono",monospace';ctx.textAlign='center';ctx.fillText('AFTERLIFE',s.x+b.w/2,s.y+b.h-23);ctx.textAlign='left'}
    ctx.strokeStyle='#7fa0a333';ctx.lineWidth=1;ctx.strokeRect(s.x,s.y,b.w,b.h);
  }
  function drawPerson(p,x,y,t){const bob=Math.sin(t*4+(p.x))*1.6;ctx.fillStyle='#0009';ctx.beginPath();ctx.ellipse(x,y+5,9,4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.shirt;ctx.beginPath();ctx.ellipse(x,y-2+bob,7,9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(x,y-13+bob,5.5,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.hair;ctx.beginPath();ctx.arc(x,y-15+bob,5.7,Math.PI,Math.PI*2);ctx.fill();if(p.talk){ctx.fillStyle='#54f4e8';ctx.beginPath();ctx.arc(x+8,y-18,2,0,Math.PI*2);ctx.fill()} }
  function drawEnemy(e){const s=toScreen(e.x,e.y);ctx.fillStyle='#000b';ctx.beginPath();ctx.ellipse(s.x,s.y+5,10,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=e.flash>0?'#fff':'#583047';ctx.beginPath();ctx.ellipse(s.x,s.y-2,8,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#bd586b';ctx.beginPath();ctx.arc(s.x,s.y-14,6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ff335e';ctx.shadowColor='#ff335e';ctx.shadowBlur=8;ctx.fillRect(s.x-4,s.y-15,8,2);ctx.shadowBlur=0;ctx.fillStyle='#151820';ctx.fillRect(s.x-11,s.y-27,22,3);ctx.fillStyle='#ff5472';ctx.fillRect(s.x-11,s.y-27,22*(e.hp/e.max),3)}
  function drawPlayer(){const s=toScreen(player.x,player.y);ctx.save();ctx.translate(s.x,s.y);ctx.rotate(player.angle);ctx.fillStyle='#000b';ctx.beginPath();ctx.ellipse(0,5,11,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#212631';ctx.beginPath();ctx.ellipse(0,-2,8,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#64d4ce';ctx.fillRect(-6,-3,12,4);ctx.fillStyle='#e7b69a';ctx.beginPath();ctx.arc(0,-14,6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#171b23';ctx.beginPath();ctx.arc(0,-16,6.3,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#f6d5bd';ctx.fillRect(5,-16,2,2);if(state.sandy>0){ctx.strokeStyle='#54f4e8';ctx.shadowColor='#54f4e8';ctx.shadowBlur=14;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-4,18+Math.sin(state.time*19)*3,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0}ctx.restore()}
  function drawMiniMap(w,h){const size=95,x=w-112,y=16;ctx.fillStyle='#080d11d9';ctx.fillRect(x,y,size,size);ctx.strokeStyle='#84a29e77';ctx.strokeRect(x,y,size,size);ctx.save();ctx.beginPath();ctx.rect(x+3,y+3,size-6,size-6);ctx.clip();ctx.translate(x+size/2-player.x/28,y+size/2-player.y/28);ctx.scale(1/28,1/28);ctx.fillStyle='#263a3c';for(const b of buildings)ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#ff4e83';for(const e of state.enemies){ctx.beginPath();ctx.arc(e.x,e.y,25,0,Math.PI*2);ctx.fill()}const g=goals[Math.min(state.stage,4)];ctx.fillStyle='#ff4e83';ctx.beginPath();ctx.arc(g.x,g.y,20,0,Math.PI*2);ctx.fill();ctx.fillStyle='#54f4e8';ctx.beginPath();ctx.arc(player.x,player.y,24,0,Math.PI*2);ctx.fill();ctx.restore();ctx.fillStyle='#9aa8ad';ctx.font='7px "DM Mono",monospace';ctx.textAlign='center';ctx.fillText('WATSON',x+size/2,y+size-4);ctx.textAlign='left'}
  function blocked(x,y){if(x<30||x>W-30||y<30||y>H-30)return true;return buildings.some(b=>x>b.x-12&&x<b.x+b.w+12&&y>b.y-5&&y<b.y+b.h+10)}
  function nearPerson(){let best=null,dist=62;for(const p of people){const d=Math.hypot(p.x-player.x,p.y-player.y);if(p.talk&&d<dist){best=p;dist=d}}return best}
  function updatePrompt(){const who=nearPerson(),el=$('#interactionPrompt');el.classList.toggle('visible',!!who&&!state.dialogOpen);if(who)el.querySelector('span').textContent=who.id==='vendor'?'TRADE':`TALK · ${who.name.toUpperCase()}`}
  function update(dt){if(state.paused||state.dialogOpen)return;state.time+=dt;state.fireCooldown=Math.max(0,state.fireCooldown-dt);state.hackCooldown=Math.max(0,state.hackCooldown-dt);state.sandyCooldown=Math.max(0,state.sandyCooldown-dt);state.toastTimer-=dt;if(state.toastTimer<=0)$('#toast').classList.remove('show');state.hitFlash=Math.max(0,state.hitFlash-dt);
    const speedFactor=state.sandy>0?.36:1;state.sandy=Math.max(0,state.sandy-dt);let dx=0,dy=0;if(state.keys.has('w')||state.keys.has('arrowup'))dy--;if(state.keys.has('s')||state.keys.has('arrowdown'))dy++;if(state.keys.has('a')||state.keys.has('arrowleft'))dx--;if(state.keys.has('d')||state.keys.has('arrowright'))dx++;const moving=dx||dy;if(moving){const len=Math.hypot(dx,dy);dx/=len;dy/=len;const sprint=state.keys.has('shift')&&player.stamina>2;const sp=(sprint?220:145)*speedFactor;const nx=player.x+dx*sp*dt,ny=player.y+dy*sp*dt;if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;if(sprint)player.stamina=Math.max(0,player.stamina-22*dt);else player.stamina=Math.min(100,player.stamina+14*dt)}else player.stamina=Math.min(100,player.stamina+11*dt);
    const m=toWorld(state.mouse.x,state.mouse.y);player.angle=Math.atan2(m.y-player.y,m.x-player.x)+Math.PI/2;
    for(const e of state.enemies){e.phase+=dt;e.flash=Math.max(0,e.flash-dt);e.attack-=dt;const vx=player.x-e.x,vy=player.y-e.y,d=Math.hypot(vx,vy)||1;if(d>48){const nx=e.x+vx/d*e.speed*dt*speedFactor,ny=e.y+vy/d*e.speed*dt*speedFactor;if(!blocked(nx,e.y))e.x=nx;if(!blocked(e.x,ny))e.y=ny}else if(e.attack<=0){e.attack=1.05;player.health=Math.max(0,player.health-5);state.hitFlash=.13;addParticle(player.x,player.y,'#ff5773',4,50);if(player.health<=0){player.health=50;player.x=1430;player.y=760;state.eddies=Math.max(0,state.eddies-100);setToast('FLATLINED  ·  CREW PULLED YOU OUT  ·  -100 €$')}}}
    for(const b of state.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.hostile&&Math.hypot(b.x-player.x,b.y-player.y)<15){b.life=0;player.health=Math.max(0,player.health-6)}}state.bullets=state.bullets.filter(b=>b.life>0);for(const p of state.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;p.vx*=.96;p.vy*=.96}state.particles=state.particles.filter(p=>p.life>0);
    if(state.mouse.down&&state.weapon==='pistol'&&state.fireCooldown<=0)fire();
    if(state.stage===2&&state.enemies.length===0){state.stage=3;state.cred+=6;state.eddies+=1200;state.trust.jackie+=8;onStageChange();setToast('SITE SECURED  ·  +1,200 €$  ·  STREET CRED +6')}
    const r=screen();state.camera.x=clamp(player.x, r.w*.43,W-r.w*.43);state.camera.y=clamp(player.y,r.h*.43,H-r.h*.43);updateUI();updatePrompt();
  }
  function fire(){state.fireCooldown=state.sandy>0?.11:.28;const angle=Math.atan2(state.mouse.y-screen().h/2-(player.y-state.camera.y),state.mouse.x-screen().w/2-(player.x-state.camera.x));player.angle=angle+Math.PI/2;const target=state.enemies.map(e=>({e,d:Math.hypot(e.x-player.x,e.y-player.y),a:Math.atan2(e.y-player.y,e.x-player.x)})).filter(o=>o.d<520&&Math.abs(Math.atan2(Math.sin(o.a-angle),Math.cos(o.a-angle)))<.17).sort((a,b)=>a.d-b.d)[0];if(target){target.e.hp--;target.e.flash=.13;addParticle(target.e.x,target.e.y,'#ff5b83',7,90);if(target.e.hp<=0){addParticle(target.e.x,target.e.y,'#ff4e83',16,150);state.enemies.splice(state.enemies.indexOf(target.e),1)}}else{const sx=player.x+Math.cos(angle)*15,sy=player.y+Math.sin(angle)*15;state.bullets.push({x:sx,y:sy,vx:Math.cos(angle)*650,vy:Math.sin(angle)*650,life:.3,color:'#ffdb9a',r:2})}addParticle(player.x+Math.cos(angle)*18,player.y+Math.sin(angle)*18,'#ffda9a',3,45)}
  function melee(){if(state.fireCooldown>0)return;state.fireCooldown=.42;let target=null,dmin=82;for(const e of state.enemies){const d=Math.hypot(e.x-player.x,e.y-player.y);if(d<dmin){target=e;dmin=d}}if(target){target.hp-=2;target.flash=.18;addParticle(target.x,target.y,'#54f4e8',13,125);if(target.hp<=0){addParticle(target.x,target.y,'#ff4e83',15,130);state.enemies.splice(state.enemies.indexOf(target),1)}}else addParticle(player.x+Math.cos(player.angle)*35,player.y+Math.sin(player.angle)*35,'#54f4e8',7,95)}
  function hack(){if(state.hackCooldown>0){setToast('QUICKHACK COOLDOWN');return}if(state.enemies.length===0){setToast('NO HOSTILE ICE IN RANGE');return}const target=state.enemies.map(e=>({e,d:Math.hypot(e.x-player.x,e.y-player.y)})).filter(o=>o.d<310).sort((a,b)=>a.d-b.d)[0];if(!target){setToast('TARGET OUT OF RANGE · 310M');return}state.hackCooldown=4.5;$('#hackLabel').textContent='COOLDOWN';target.e.hp-=2;target.e.flash=.3;addParticle(target.e.x,target.e.y,'#54f4e8',18,130);setToast('SHORT CIRCUIT  ·  '+(target.e.hp<=0?'TARGET NEUTRALIZED':'TARGET DISABLED'));if(target.e.hp<=0)state.enemies.splice(state.enemies.indexOf(target.e),1);setTimeout(()=>$('#hackLabel').textContent='READY',4500)}
  function sandy(){if(state.sandyCooldown>0){setToast('SANDEVISTAN RECHARGING');return}if(player.stamina<20){setToast('LOW STAMINA');return}state.sandy=2.6;state.sandyCooldown=8;player.stamina-=20;addParticle(player.x,player.y,'#54f4e8',30,170);setToast('SANDEVISTAN  ·  TIME DILATED')}
  function interact(){
    const p=nearPerson();
    if(!p){
      const g=goals[Math.min(state.stage,4)];
      if(Math.hypot(g.x-player.x,g.y-player.y)<85&&state.stage===2){setToast('SECURE THE SHARD  ·  HOSTILES REMAIN');return}
      if(Math.hypot(g.x-player.x,g.y-player.y)<85&&state.stage===4){showEnding();return}
      setToast('NO ONE CLOSE ENOUGH TO TALK');return;
    }
    if(p.id==='jackie')jackieDialogue();
    else if(p.id==='luna')lunaDialogue();
    else if(p.id==='dex')dexDialogue();
    else if(p.id==='vendor')openCyberware();
  }

  function openDialogue(name,role,avatar,text,choices){
    state.dialogOpen=true;
    $('#dialogueOverlay').classList.remove('hidden');
    $('#dialogueName').textContent=name.toUpperCase();$('#dialogueRole').textContent=role;$('#dialogueAvatar').textContent=avatar;$('#dialogueText').textContent=text;
    const box=$('#dialogueChoices');box.innerHTML='';
    choices.forEach((choice,i)=>{const b=document.createElement('button');b.innerHTML=`<span>0${i+1}</span>${choice.text}`;b.onclick=()=>choice.action&&choice.action();box.appendChild(b)});
  }
  function closeDialogue(){state.dialogOpen=false;$('#dialogueOverlay').classList.add('hidden')}
  function jackieDialogue(){openDialogue('Jackie Welles','CREW LEAD','J','V! The city was quiet for five minutes. I almost missed the trouble. Dex has a job lined up—and we are taking it, together.',[{text:'We are doing this together.',action:()=>{state.trust.jackie=Math.min(100,state.trust.jackie+5);setToast('TRUST WITH JACKIE +5');closeDialogue()}},{text:'Tell me what you know.',action:()=>{closeDialogue();dexDialogue()}}])}
  function lunaDialogue(){openDialogue('Luna Reyes','NETRUNNER','L','There is ICE buried under the annex. If we move without a plan, it moves us first.',[{text:'Teach me the route.',action:()=>{state.trust.luna=Math.min(100,state.trust.luna+4);state.eddies+=150;setToast('LUNA SHARED A ROUTE  ·  +150 €$');closeDialogue()}},{text:'Keep eyes on the perimeter.',action:closeDialogue}])}
  function dexDialogue(){openDialogue('Dexter DeShawn','FIXER','D','Arasaka data in an abandoned annex. Scavengers guard it, but the shard is real. Bring it back and I will make us rich.',[{text:'We have a deal. I’m in.',action:()=>{if(state.stage===1||state.stage===0)activateMission();closeDialogue()}},{text:'Give me the details.',action:()=>{closeDialogue();setToast('OBJECTIVE ADDED  ·  SECURE THE SHARD')}}])}

  function openModal(title,html){$('#modalContent').innerHTML=`<div class="eyebrow"><span class="eyebrow-line"></span>${title}</div>${html}`;$('#modalBackdrop').classList.remove('hidden')}
  function closeModal(){ $('#modalBackdrop').classList.add('hidden') }
  function openCyberware(){
    const data=[['Sandevistan','REFLEX BOOST','Slows perceived time for 2.6 seconds.','READY'],['Kiroshi Optics','TARGETING','Improves aim and marks nearby threats.','INSTALLED'],['Subdermal Armor','DEFENSE','Reduces damage taken from close combat.','INSTALLED']];
    openModal('V · CYBERWARE',`<h2 class="modal-title">CHROME<br/><em>LOADOUT.</em></h2><div class="cyber-list">${data.map((v,i)=>`<div class="cyber-row"><span class="cyber-slot">0${i+1}</span><div><b>${v[0]}</b><small>${v[1]}</small><p>${v[2]}</p></div><strong>${v[3]}</strong></div>`).join('')}<div class="balance"><span>AVAILABLE €$</span><b>${state.eddies.toLocaleString()}</b></div></div>`);
  }
  function openMap(){
    $('#mapOverlay').classList.remove('hidden');
    const g=goals[state.stage]||goals[4];const marker=$('.objective-marker');if(marker){marker.style.left=(g.x/W*100)+'%';marker.style.top=(g.y/H*100)+'%'}
  }
  function closeMap(){ $('#mapOverlay').classList.add('hidden') }
  function switchTab(tab){$$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$('#missionPanel').classList.toggle('hidden',tab!=='mission');$('#crewPanel').classList.toggle('hidden',tab!=='crew')}
  function showCharacter(id){
    const person=id==='jackie'?{name:'JACKIE WELLES',role:'CREW LEAD',avatar:'J',trust:state.trust.jackie,text:'Jackie is always the first to run toward danger—and the last to leave a friend behind.'}:{name:'LUNA REYES',role:'NETRUNNER',avatar:'L',trust:state.trust.luna,text:'Luna knows the routes between secrets. She trusts no system, but she is learning to trust V.'};
    openModal(person.role,`<h2 class="modal-title">${person.name.split(' ')[0]}<br/><em>${person.name.split(' ').slice(1).join(' ')}.</em></h2><div class="character-modal"><div class="character-modal-avatar">${person.avatar}</div><div><span>BOND</span><b>${person.trust}%</b><div class="bond-track"><i style="width:${person.trust}%"></i></div><p>${person.text}</p></div></div>`);
  }
  function showEnding(){state.ending='legacy';state.paused=true;openModal('ENDING · 01',`<h2 class="modal-title">BROKEN<br/><em>DREAMS.</em></h2><p class="ending-copy">The shard is safe. Jackie watches the rain from the Afterlife roof. Dex got what he wanted—but for once, so did you.</p><div class="ending-stats"><span>STREET CRED <b>${12+state.cred}</b></span><span>€$ <b>${state.eddies}</b></span><span>LEGACY <b>${state.trust.jackie>70?'LEGEND':'ROGUE'}</b></span></div><button class="ending-button" id="endingAgain">PLAY AGAIN</button>`);setTimeout(()=>$('#endingAgain')?.addEventListener('click',()=>location.reload()),0)}

  document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();state.keys.add(k);if(k==='e'||k==='enter')interact();if(k===' '||k==='space')sandy();if(k==='escape'){closeDialogue();closeModal();closeMap();if(!state.dialogOpen)state.paused=false}if(k==='q')hack();if(k==='1')selectWeapon('pistol');if(k==='2')selectWeapon('katana');if(k==='3')selectWeapon('quickhack')});
  document.addEventListener('keyup',e=>state.keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect();state.mouse.x=e.clientX-r.left;state.mouse.y=e.clientY-r.top;const cross=$('#crosshair');cross.style.left=state.mouse.x+'px';cross.style.top=state.mouse.y+'px'});
  canvas.addEventListener('mousedown',e=>{state.mouse.down=true;e.preventDefault()});window.addEventListener('mouseup',()=>state.mouse.down=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());

  $$('.tab').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));$('#crewTabLink').addEventListener('click',()=>switchTab('crew'));$$('.character-card').forEach(b=>b.addEventListener('click',()=>showCharacter(b.dataset.character)));$$('.comms-button').forEach(b=>b.addEventListener('click',()=>b.dataset.comms==='jackie'?jackieDialogue():lunaDialogue()));
  $('#cyberwareButton').addEventListener('click',openCyberware);$('#mapButton').addEventListener('click',openMap);$('#mapClose').addEventListener('click',closeMap);$('#modalClose').addEventListener('click',closeModal);$('#modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop')closeModal()});$('#dialogueClose').addEventListener('click',closeDialogue);
  $('#pauseButton').addEventListener('click',()=>{state.paused=!state.paused;$('#pauseButton').textContent=state.paused?'▶':'Ⅱ';setToast(state.paused?'GAME PAUSED':'GAME RESUMED')});

  function selectWeapon(w){state.weapon=w;$$('.weapon').forEach(b=>b.classList.toggle('active',b.dataset.weapon===w));if(w==='katana')setToast('NEHAN  ·  MELEE READY');if(w==='quickhack')setToast('QUICKHACK  ·  PRESS Q')}
  $$('.weapon').forEach(b=>b.addEventListener('click',()=>selectWeapon(b.dataset.weapon)));
  $('#touchDash').addEventListener('pointerdown',e=>{e.preventDefault();sandy()});
  $('#touchFire').addEventListener('pointerdown',e=>{e.preventDefault();if(state.weapon==='katana')melee();else if(state.weapon==='quickhack')hack();else{state.mouse.down=true;setTimeout(()=>state.mouse.down=false,180)}});
  $$('.dpad button').forEach(b=>{const map={up:'w',down:'s',left:'a',right:'d'};b.addEventListener('pointerdown',e=>{e.preventDefault();state.keys.add(map[b.dataset.move])});b.addEventListener('pointerup',()=>state.keys.delete(map[b.dataset.move]));b.addEventListener('pointercancel',()=>state.keys.delete(map[b.dataset.move]))});

  let lastClock=0;
  function clockLoop(time){if(time-lastClock>1000){lastClock=time;const total=48+Math.floor(state.time/12),m=total%60,h=(23+Math.floor(total/60))%24;$('#clock').textContent=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`}}
  function loop(now){const dt=Math.min(.033,(now-state.last)/1000||0);state.last=now;update(dt);drawWorld();clockLoop(now);requestAnimationFrame(loop)}
  updateUI();requestAnimationFrame(loop);
})();
