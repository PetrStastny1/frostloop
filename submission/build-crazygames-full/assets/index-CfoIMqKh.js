(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=60/84,t=[[45,64,67,71,72,76],[41,64,65,69,72,76],[48,62,64,67,72,74],[43,62,64,67,71,74]],n=[1,3,2,4,3,5,4,2],r=e=>440*2**((e-69)/12),i=class{enabled=!0;ctx=null;master=null;scrape=null;musicBus=null;musicOn=!0;nextEighth=0;eighth=0;intensity=0;silencedBy=new Set;silence(e,t){t?this.silencedBy.add(e):this.silencedBy.delete(e),this.ctx&&this.master&&this.master.gain.setTargetAtTime(this.silencedBy.size?0:.55,this.ctx.currentTime,.03)}unlock(){if(this.ctx){this.ctx.resume();return}this.ctx=new AudioContext,this.master=this.ctx.createGain(),this.master.gain.value=this.silencedBy.size?0:.55;let e=this.ctx.createDynamicsCompressor();this.master.connect(e).connect(this.ctx.destination),this.startScrape(),this.musicBus=this.ctx.createGain(),this.musicBus.gain.value=+!!this.musicOn;let t=this.ctx.createBiquadFilter();t.type=`lowpass`,t.frequency.value=3200,this.musicBus.connect(t).connect(this.master),this.nextEighth=this.ctx.currentTime+.1,setInterval(()=>this.scheduleMusic(),60)}get music(){return this.musicOn}set music(e){this.musicOn=e,this.ctx&&this.musicBus&&this.musicBus.gain.setTargetAtTime(+!!e,this.ctx.currentTime,.15)}suspend(){this.ctx?.suspend()}resume(){this.ctx?.resume()}scheduleMusic(){let t=this.ctx;if(t&&t.state===`running`)for(this.nextEighth<t.currentTime&&(this.nextEighth=t.currentTime+.05);this.nextEighth<t.currentTime+.3;)this.musicOn&&this.playEighth(this.eighth,this.nextEighth),this.eighth+=1,this.nextEighth+=e/2}playEighth(i,a){let o=t[Math.floor(i/8)%t.length],s=i%8;if(s===0){for(let t of o.slice(1,4))this.musicNote(r(t),a,e*4,.018,`triangle`,.6);this.musicNote(r(o[0]),a,e*1.8,.09,`sine`,.02)}s===4&&this.musicNote(r(o[0]),a,e*1.6,.06,`sine`,.02),this.musicNote(r(o[n[s]]+12),a,e*.9,s%2==0?.03:.02,`sine`,.005),this.intensity>0&&this.musicNote(r(o[n[(s+3)%8]]+24),a+e/4,e*.5,.012,`triangle`,.005)}musicNote(e,t,n,r,i,a){let o=this.ctx;if(!o||!this.musicBus)return;let s=o.createOscillator(),c=o.createGain();s.type=i,s.frequency.value=e,c.gain.setValueAtTime(0,t),c.gain.linearRampToValueAtTime(r,t+a),c.gain.exponentialRampToValueAtTime(1e-4,t+n),s.connect(c).connect(this.musicBus),s.start(t),s.stop(t+n+.05)}startScrape(){let e=this.ctx;if(!e||!this.master)return;let t=e.createBuffer(1,e.sampleRate*2,e.sampleRate),n=t.getChannelData(0);for(let e=0;e<n.length;e++)n[e]=Math.random()*2-1;let r=e.createBufferSource();r.buffer=t,r.loop=!0;let i=e.createBiquadFilter();i.type=`bandpass`,i.frequency.value=2400,i.Q.value=.8;let a=e.createGain();a.gain.value=0,r.connect(i).connect(a).connect(this.master),r.start(),this.scrape={gain:a,filter:i}}skate(e,t){if(!this.ctx||!this.scrape)return;let n=this.ctx.currentTime,r=!this.enabled||!e?0:t?.09:.035;this.scrape.gain.gain.setTargetAtTime(r,n,.06),this.scrape.filter.frequency.setTargetAtTime(t?3600:2200,n,.08)}tone(e,t,n,r,i=`sine`){let a=this.ctx;if(!a||!this.master||!this.enabled)return;let o=a.currentTime+t,s=a.createOscillator(),c=a.createGain();s.type=i,s.frequency.setValueAtTime(e,o),c.gain.setValueAtTime(0,o),c.gain.linearRampToValueAtTime(r,o+.005),c.gain.exponentialRampToValueAtTime(1e-4,o+n),s.connect(c).connect(this.master),s.start(o),s.stop(o+n+.02)}noise(e,t,n,r,i=1){let a=this.ctx;if(!a||!this.master||!this.enabled)return;let o=a.currentTime+e,s=a.createBuffer(1,Math.ceil(a.sampleRate*t),a.sampleRate),c=s.getChannelData(0);for(let e=0;e<c.length;e++)c[e]=(Math.random()*2-1)*(1-e/c.length)**2;let l=a.createBufferSource();l.buffer=s;let u=a.createBiquadFilter();u.type=`bandpass`,u.frequency.value=r,u.Q.value=i;let d=a.createGain();d.gain.value=n,l.connect(u).connect(d).connect(this.master),l.start(o)}collect(e,t){let n=[0,2,4,7,9];for(let t=0;t<Math.min(e,14);t++){let e=880*2**((n[t%5]+12*Math.floor(t/5))/12);this.tone(e,.09+t*.035,.32,.14,`triangle`),this.tone(e*2,.09+t*.035,.18,.04,`sine`)}this.tone(220,0,.35,.18+t*.03,`sine`),this.tone(330,0,.28,.08,`triangle`),t>=3&&[523.25,659.25,783.99,1046.5].forEach((t,n)=>this.tone(t,.12+Math.min(e,14)*.035+n*.03,.7,.07,`triangle`))}emptyLoop(){this.tone(392,0,.18,.06,`triangle`)}shatter(){this.noise(0,.35,.5,5200,.7);for(let e=0;e<6;e++)this.tone(2400+Math.random()*2600,e*.03,.12,.05,`square`)}collapse(){this.noise(0,.6,.7,380,.6),this.tone(110,0,.5,.25,`sine`),this.tone(82,.08,.6,.2,`sine`)}fall(){this.noise(0,.25,.6,900,.5),this.tone(160,0,.3,.2,`sine`)}nearMiss(){this.noise(0,.18,.25,1800,2)}tap(){this.tone(1200,0,.06,.05,`sine`)}buy(){[659.25,880,1318.5].forEach((e,t)=>this.tone(e,t*.06,.3,.1,`triangle`))}end(){[783.99,659.25,523.25].forEach((e,t)=>this.tone(e,t*.09,.4,.09,`triangle`))}tick(){this.tone(1760,0,.05,.05,`square`)}relicIn(){[1567.98,2093].forEach((e,t)=>this.tone(e,t*.12,.9,.05,`sine`))}relicCaught(){[783.99,987.77,1174.66,1567.98,1975.53].forEach((e,t)=>this.tone(e,.15+t*.07,.8,.07,`triangle`))}gust(){this.noise(0,1.4,.35,600,.4)}mission(){[523.25,659.25,783.99,1046.5,1318.5].forEach((e,t)=>this.tone(e,t*.08,.6,.08,`triangle`))}},a={coin:1,gem:3,amber:4,orb:5,fish:8,relic:10},o={coin:11,gem:12,amber:12,orb:13,fish:16,relic:15},s=1.5,c=.55,l=(e,t,n=16)=>({kind:`snowball`,radius:n,speed:t,appearsAt:e}),u=[{id:`pond`,itemTarget:16,clusterSize:[4,7],mix:{gem:.12},fish:0,orbs:0,cracks:0,edgeCrackChance:0,drifts:0,holes:0,wind:null,hazards:[l(8,55),l(22,60)],unlockedBy:null},{id:`mountain`,itemTarget:17,clusterSize:[5,8],mix:{gem:.2},fish:0,orbs:0,cracks:2,edgeCrackChance:.45,drifts:0,holes:0,wind:null,hazards:[l(4,62),l(16,68,18)],unlockedBy:`pond`},{id:`forest`,itemTarget:17,clusterSize:[5,8],mix:{gem:.1,amber:.16},fish:0,orbs:0,cracks:0,edgeCrackChance:.2,drifts:4,holes:0,wind:null,hazards:[l(4,64),l(14,66),l(26,70)],unlockedBy:`mountain`},{id:`fjord`,itemTarget:16,clusterSize:[6,10],mix:{gem:.2},fish:3,orbs:0,cracks:2,edgeCrackChance:.3,drifts:0,holes:0,wind:null,hazards:[l(3,70),{kind:`stone`,radius:14,speed:125,appearsAt:12}],unlockedBy:`forest`},{id:`glacier`,itemTarget:17,clusterSize:[6,9],mix:{gem:.38},fish:0,orbs:0,cracks:1,edgeCrackChance:.3,drifts:0,holes:0,wind:{every:9,duration:3,strength:70},hazards:[l(3,70,18),l(15,74)],unlockedBy:`fjord`},{id:`canal`,itemTarget:17,clusterSize:[6,10],mix:{gem:.16,amber:.12},fish:0,orbs:0,cracks:0,edgeCrackChance:.25,drifts:0,holes:2,wind:null,hazards:[{kind:`puck`,radius:9,speed:135,appearsAt:5},{kind:`puck`,radius:9,speed:140,appearsAt:18},l(24,70)],unlockedBy:`glacier`},{id:`aurora`,itemTarget:15,clusterSize:[6,10],mix:{gem:.22},fish:0,orbs:4,cracks:1,edgeCrackChance:.3,drifts:2,holes:2,wind:null,hazards:[l(3,72),{kind:`stone`,radius:14,speed:130,appearsAt:14}],unlockedBy:`canal`},{id:`crater`,itemTarget:16,clusterSize:[7,11],mix:{gem:.22,amber:.1},fish:2,orbs:2,cracks:2,edgeCrackChance:.35,drifts:0,holes:2,wind:{every:11,duration:2.5,strength:60},hazards:[l(3,74),{kind:`stone`,radius:14,speed:130,appearsAt:10}],unlockedBy:`aurora`}];function d(e){let t=u.find(t=>t.id===e);if(!t)throw Error(`Unknown lake ${e}`);return t}var f=[{id:`blade`,values:[650,720,790,860,930,1e3,1080,1160,1240],costs:[12,30,60,110,180,280,400,560]},{id:`speed`,values:[170,178,186,194,202,210,220,230,240],costs:[20,45,85,140,220,320,450,600]},{id:`stamina`,values:[35,38,41,44,47,50,54,58,62],costs:[15,35,70,120,190,290,410,560]}];function p(e){let t=f.find(t=>t.id===e);if(!t)throw Error(`Unknown upgrade ${e}`);return t}var m=(e,t,n,r,i)=>({id:`${e}-${t===`catch`?i:t}${n}`,lake:e,kind:t,target:n,reward:r,...i?{item:i}:{}}),h=[m(`pond`,`bestLoop`,6,10),m(`pond`,`runCoins`,85,15),m(`pond`,`streak`,3,15),m(`mountain`,`bestLoop`,8,20),m(`mountain`,`streak`,4,20),m(`mountain`,`runCoins`,160,25),m(`forest`,`catch`,5,25,`amber`),m(`forest`,`loops`,9,25),m(`forest`,`runCoins`,230,30),m(`fjord`,`catch`,2,30,`fish`),m(`fjord`,`bestLoop`,10,35),m(`fjord`,`runCoins`,300,35),m(`glacier`,`catch`,12,35,`gem`),m(`glacier`,`cleanLoops`,5,40),m(`glacier`,`runCoins`,330,40),m(`canal`,`loops`,11,45),m(`canal`,`streak`,4,45),m(`canal`,`runCoins`,380,50),m(`aurora`,`catch`,3,50,`orb`),m(`aurora`,`bestLoop`,10,55),m(`aurora`,`runCoins`,400,55),m(`crater`,`cleanLoops`,5,60),m(`crater`,`catch`,2,60,`fish`),m(`crater`,`runCoins`,480,80)];function ee(e){let t=h.find(t=>t.id===e);if(!t)throw Error(`Unknown mission ${e}`);return t}function g(e){return h.filter(t=>t.lake===e)}var te={pond:[`key-round`,`bell`,`coffee`],mountain:[`compass`,`tent`,`mountain-snow`],forest:[`feather`,`leaf`,`trees`],fjord:[`anchor`,`ship-wheel`,`fish`],glacier:[`telescope`,`snowflake`,`gem`],canal:[`lamp`,`watch`,`bike`],aurora:[`moon-star`,`sparkles`,`orbit`],crater:[`crown`,`medal`,`hourglass`]},_=Object.values(te).flat(),v=[{id:`classic`,coat:[`#4d6b8c`,`#14233a`],hat:`#f2ede6`,scarf:`#ff6b4a`,unlock:{coins:0}},{id:`pine`,coat:[`#4f7a62`,`#16302a`],hat:`#efe6d2`,scarf:`#e8b04a`,unlock:{coins:120}},{id:`arctic`,coat:[`#eef4fa`,`#9fb4c8`],hat:`#7ee8ff`,scarf:`#3f7fd6`,unlock:{lake:`mountain`}},{id:`ember`,coat:[`#3a3a42`,`#121216`],hat:`#ff9b3d`,scarf:`#ff9b3d`,unlock:{coins:260}},{id:`plum`,coat:[`#6d4f8c`,`#2a1840`],hat:`#ffd86b`,scarf:`#ffd86b`,unlock:{lake:`fjord`}},{id:`midnight`,coat:[`#1f2a36`,`#05080c`],hat:`#7ee8ff`,scarf:`#2fd3c2`,unlock:{coins:480}},{id:`aurora`,coat:[`#2a5a6c`,`#1a1440`],hat:`#b9a3ff`,scarf:`#6effc8`,unlock:{lake:`aurora`}},{id:`gilded`,coat:[`#f3d27a`,`#9c6a14`],hat:`#fff6d8`,scarf:`#fff6d8`,unlock:{album:!0}}];function ne(e){let t=v.find(t=>t.id===e);if(!t)throw Error(`Unknown outfit ${e}`);return t}function re(){return{circling:0,lastHeading:0,target:null,retargetAt:0}}function ie(e){let t=null,n=-1/0;for(let r of e.items){let i=0,o=0,s=0,c=0;for(let t of e.items)Math.hypot(t.x-r.x,t.y-r.y)>=52*.9||(o++,i+=a[t.kind],s+=t.x,c+=t.y);let l={x:s/o,y:c/o},u=e.cracks.some(e=>Math.hypot(e.x-l.x,e.y-l.y)<62.4),d=e.zones.some(e=>e.kind===`hole`&&Math.hypot(e.x-l.x,e.y-l.y)<104+e.radius),f=Math.hypot(l.x-e.skater.x,l.y-e.skater.y),p=(o+i)*20-f*.25-(u?400:0)-(d?250:0);p>n&&(n=p,t=l)}return t}function ae(e,t,n){if(!e.started)return{left:!0,right:!1};let r=e.skater,i=r.heading-t.lastHeading;t.lastHeading=r.heading,Math.abs(i)>1&&(i=0),(e.time>=t.retargetAt||!t.target)&&(t.target=ie(e),t.retargetAt=e.time+.6);let a=t.target;if(!a)return{left:!1,right:!1};for(let i of e.zones){if(i.kind!==`hole`)continue;let e=i.x-r.x,a=i.y-r.y,o=e*Math.cos(r.heading)+a*Math.sin(r.heading),s=e*Math.sin(r.heading)-a*Math.cos(r.heading);if(o>0&&o<120&&Math.abs(s)<i.radius+14)return t.circling=0,s<0||n===`one-button`?{left:!0,right:!1}:{left:!1,right:!0}}if(t.circling>0){if(t.circling+=Math.abs(i),t.circling>Math.PI*2.4||e.trail.length<=2)t.circling=0;else return{left:!0,right:!1}}let o=Math.cos(r.heading),s=Math.sin(r.heading),c=a.x-r.x,l=a.y-r.y,u=c*o+l*s,d=c*s-l*o,f=r.x+52*Math.cos(r.heading-Math.PI/2),p=r.y+52*Math.sin(r.heading-Math.PI/2);if(Math.hypot(f-a.x,p-a.y)<52*.45)return t.circling=1e-4,{left:!0,right:!1};if(n===`two-halves`){let e=d-52;return Math.abs(e)<8&&u>0?{left:!1,right:!1}:e>0?{left:!0,right:!1}:{left:!1,right:!0}}return u<0||d>54.6?{left:!0,right:!1}:{left:!1,right:!1}}function oe(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}var se=[`goldRush`,`longBlade`,`swift`,`crowded`,`calm`],ce={pond:80,mountain:110,forest:150,fjord:170,glacier:180,canal:200,aurora:190,crater:260};function le(e){return new Date(e).toISOString().slice(0,10)}function ue(e){let t=0x811c9dc5;for(let n of e)t=Math.imul(t^n.charCodeAt(0),16777619);return t>>>0}function de(e){let t=d(e.lake);switch(e.twist){case`goldRush`:return{...t,mix:{...t.mix,gem:(t.mix.gem??0)+.3}};case`crowded`:return{...t,itemTarget:t.itemTarget+6};case`calm`:return{...t,hazards:t.hazards.slice(0,1),wind:null};case`longBlade`:case`swift`:return t}}function et(e){return le(Date.parse(`${e}T00:00:00Z`)-864e5)}function tt(e){return 40+10*Math.min(Math.max(e-1,0),7)}u.map(e=>e.id);function nt(){return{version:3,coins:0,upgrades:{blade:0,speed:0,stamina:0},missions:[],lake:`pond`,runsPlayed:0,bestRun:0,bestByLake:{},relics:[],outfit:`classic`,outfits:[`classic`],daily:{day:null,best:0,lastDone:null,streak:0},settings:{control:`follow`,shake:1,sound:!0,music:!0,reduceFlash:!1}}}function rt(e,t){return g(t).filter(t=>e.missions.includes(t.id)).length}function y(e,t){let n=d(t).unlockedBy;return n===null||rt(e,n)>=2}function it(e,t){return p(t).values[e.upgrades[t]]}function at(e,t){return p(t).costs[e.upgrades[t]]??null}function ot(e){let t=null;for(let n of[`blade`,`speed`,`stamina`]){let r=at(e,n);r!==null&&(t===null||r<t.cost)&&(t={id:n,cost:r})}return t}function st(e,t){let n=ne(t).unlock;return`coins`in n?!0:`lake`in n?rt(e,n.lake)===g(n.lake).length:_.every(t=>e.relics.includes(t))}function ct(e,t){if(e.outfits.includes(t))return{...e,outfit:t};let n=ne(t).unlock;if(!st(e,t))return null;let r=`coins`in n?n.coins:0;return e.coins<r?null:{...e,coins:e.coins-r,outfits:[...e.outfits,t],outfit:t}}function lt(e,t,n,r,i=null){let a=it(e,`blade`),o=it(e,`speed`);return i?{lake:de(i),width:t,height:n,duration:it(e,`stamina`),trailLength:i.twist===`longBlade`?a+250:a,speed:i.twist===`swift`?o+25:o,seed:i.seed,relic:null}:{lake:d(e.lake),width:t,height:n,duration:e.runsPlayed===0?30:it(e,`stamina`),trailLength:a,speed:o,seed:r,relic:e.runsPlayed<2?null:function(e,t){return te[t].find(t=>!e.relics.includes(t))??null}(e,e.lake)}}function ut(e,t=null){return{lake:t?t.lake:e.setup.lake.id,coins:e.coins,loops:e.loops,breaks:e.breaks,collapses:e.collapses,bestLoop:e.bestLoop,bestStreak:e.bestStreak,cleanLoops:e.cleanLoops,caught:{...e.caught},relics:[...e.relics],daily:t}}function dt(e,t){let n=ee(e);switch(n.kind){case`bestLoop`:return t.bestLoop;case`runCoins`:return t.coins;case`streak`:return t.bestStreak;case`loops`:return t.loops;case`cleanLoops`:return t.cleanLoops;case`catch`:return n.item?t.caught[n.item]:0}}function en(e,t){let n=t.daily?[]:g(t.lake).filter(n=>!e.missions.includes(n.id)&&dt(n.id,t)>=n.target).map(e=>e.id),r=n.reduce((e,t)=>e+ee(t).reward,0),i=t.relics.filter(t=>!e.relics.includes(t)),a=e.bestByLake[t.lake]??0,o=!t.daily&&a>0&&t.coins>a,s=e.daily,c=0,l=!1;if(t.daily){let e=t.daily.day;if(s={...s,day:e,best:s.day===e?Math.max(s.best,t.coins):t.coins},t.coins>=t.daily.target&&s.lastDone!==e){let t=s.lastDone===et(e)?s.streak+1:1;s={...s,lastDone:e,streak:t},c=tt(t),l=!0}}let d={...e,coins:e.coins+t.coins+r+c,missions:[...e.missions,...n],runsPlayed:e.runsPlayed+1,bestRun:Math.max(e.bestRun,t.coins),bestByLake:t.daily?e.bestByLake:{...e.bestByLake,[t.lake]:Math.max(a,t.coins)},relics:[...e.relics,...i],daily:s},f=u.filter(t=>!y(e,t.id)&&y(d,t.id)).map(e=>e.id),{progress:p,granted:m}=function(e){let t=v.filter(t=>!(`coins`in t.unlock)&&!e.outfits.includes(t.id)&&st(e,t.id)).map(e=>e.id);return{progress:t.length?{...e,outfits:[...e.outfits,...t]}:e,granted:t}}(d),h=f[f.length-1]??p.lake;return{progress:{...p,lake:h},completed:n,unlocked:f,newRelics:i,outfits:m,bonus:r+c,personalBest:o,dailyDone:l}}var tn={"pond-loop5":`pond-bestLoop5`,"pond-earn40":`pond-runCoins40`,"mountain-loop8":`mountain-bestLoop8`,"fjord-loop10":`fjord-bestLoop10`,"pond-runCoins70":`pond-runCoins85`,"mountain-runCoins130":`mountain-runCoins160`,"forest-runCoins190":`forest-runCoins230`,"fjord-runCoins240":`fjord-runCoins300`,"glacier-runCoins270":`glacier-runCoins330`,"canal-runCoins290":`canal-runCoins380`,"aurora-runCoins310":`aurora-runCoins400`,"crater-runCoins380":`crater-runCoins480`},nn=[`follow`,`joystick`,`two-halves`,`one-button`];function rn(e){let t=nt();if(typeof e!=`object`||!e)return t;let n=e;if(n.version!==1&&n.version!==2&&n.version!==3)return t;let r={...t.settings,...n.settings};(!nn.includes(r.control)||n.version<3&&r.control===`two-halves`)&&(r.control=`follow`);let i={...t.upgrades,...n.upgrades};for(let e of[`blade`,`speed`,`stamina`]){let t=p(e).costs.length;i[e]=Math.max(0,Math.min(t,Math.floor(Number(i[e])||0)))}let a=u.some(e=>e.id===n.lake),o={...t,...n,version:3,coins:Math.max(0,Math.floor(Number(n.coins)||0)),upgrades:i,missions:Array.isArray(n.missions)?n.missions.filter(e=>typeof e==`string`).map(e=>tn[e]??e).filter(e=>h.some(t=>t.id===e)):[],lake:a?n.lake:`pond`,bestByLake:n.bestByLake??{},relics:Array.isArray(n.relics)?n.relics.filter(e=>_.includes(e)):[],outfits:Array.isArray(n.outfits)&&n.outfits.length?n.outfits.filter(e=>v.some(t=>t.id===e)):[`classic`],outfit:v.some(e=>e.id===n.outfit)?n.outfit:`classic`,daily:{...t.daily,...n.daily},settings:r};return o.outfits.includes(o.outfit)||(o.outfit=`classic`),y(o,o.lake)||(o.lake=`pond`),o}function an(e,t,n,r){let i=t.x-e.x,a=t.y-e.y,o=r.x-n.x,s=r.y-n.y,c=i*s-a*o;if(c===0)return null;let l=n.x-e.x,u=n.y-e.y,d=(l*s-u*o)/c,f=(l*a-u*i)/c;return d<0||d>1||f<0||f>1?null:{x:e.x+d*i,y:e.y+d*a}}function on(e,t){let n=!1;for(let r=0,i=t.length-1;r<t.length;i=r++){let a=t[r],o=t[i];a.y>e.y!=o.y>e.y&&e.x<(o.x-a.x)*(e.y-a.y)/(o.y-a.y)+a.x&&(n=!n)}return n}function sn(e,t,n){let r=n.x-t.x,i=n.y-t.y,a=r*r+i*i,o=a===0?0:Math.max(0,Math.min(1,((e.x-t.x)*r+(e.y-t.y)*i)/a));return Math.hypot(e.x-(t.x+o*r),e.y-(t.y+o*i))}function cn(e){let t=0,n=0;for(let r of e)t+=r.x,n+=r.y;return{x:t/e.length,y:n/e.length}}function ln(e,t,n){if(on(e,n))return!0;for(let r=0,i=n.length-1;r<n.length;i=r++)if(sn(e,n[i],n[r])<t)return!0;return!1}var un=.45,dn=58,er=2.6;function tr(e,t){let n=(t-e)%(Math.PI*2);return n<=-Math.PI?n+=Math.PI*2:n>Math.PI&&(n-=Math.PI*2),n}function nr(e,t,n,r,i=dn){let a=t.x-e.x,o=t.y-e.y,s=Math.hypot(a,o);if(s<34)return n;let c=Math.atan2(o,a),l=tr(e.heading,c),u=Math.abs(l)<.2&&n!==0?Math.sign(n):l<0?-1:1,d=Math.asin(Math.min(1,i/s))+Math.max(0,(i-s)/i)*.6;return rr(e.heading,c-u*d,n,r)}function rr(e,t,n,r){let i=tr(e,t),a=Math.max(-1,Math.min(1,i/un));Math.abs(i)>er&&n!==0&&(a=Math.sign(n));let o=7*r;return n+Math.max(-o,Math.min(o,a-n))}var b=1/60,ir=12,ar=1.2,or=8,sr=.45,cr=100,lr=1.5,ur=62,dr=22,ei=[66,76],ti=6,ni=85,ri=1.2;function ii(e){let t=oe(e.seed),{width:n,height:r,lake:i}=e,a={setup:e,started:!1,time:0,accumulator:0,ended:!1,skater:{x:n/2,y:r-110,heading:-Math.PI/2,speed:e.speed,fallenUntil:0,turning:0,inDrift:!1},trail:[],trailSpan:0,items:[],hazards:[],pendingHazards:0,cracks:[],zones:[],twins:[],gust:null,nextGustAt:i.wind?i.wind.every*.7:1/0,relicSpawned:!1,coins:0,loops:0,breaks:0,collapses:0,streak:0,bestStreak:0,bestLoop:0,cleanLoops:0,clean:!0,caught:{coin:0,gem:0,amber:0,orb:0,fish:0,relic:0},relics:[],nextId:1,nextCluster:1,spawnCooldown:.8,openings:[{x:n/2-52,y:r-110},{x:n/2+52,y:r-110}],random:t};a.trail.push({x:a.skater.x,y:a.skater.y});for(let e=0;e<i.cracks;e++)eo(a,ro(a,70,170),-1);for(let e=0;e<i.drifts;e++)to(a,`drift`,42+t()*14);for(let e=0;e<i.holes;e++)to(a,`hole`,18+t()*4);for(let[e,t]of a.openings.entries()){let n=e===0?-1:1,r={x:a.skater.x+n*ur,y:t.y};for(let e of la(a,r,4,`coin`,dr))e.bornAt=-1}for(let e=0;e<i.fish;e++)ua(a,`fish`);for(let e=0;e<i.orbs;e++)ua(a,`orb`);return a}function ai(e,t,n){let r=[];for(e.accumulator+=Math.min(t,b*or);e.accumulator>=.016666665666666667&&!e.ended;)e.accumulator-=b,oi(e,n(e.time),r);return r}function oi(e,t,n){if(!e.ended){if(!e.started){if(!t.left&&!t.right&&!t.target&&t.aim===void 0)return;e.started=!0}e.time+=b,e.time>=e.setup.duration?(e.ended=!0,n.push({type:`end`})):(ci(e,n),ui(e,t,n),na(e,n),ia(e),aa(e),oa(e,n),sa(e,n))}}function si(e){let t=e.gust,n=e.setup.lake.wind;if(!t||!n||e.time<t.startAt||e.time>=t.endAt)return{x:0,y:0};let r=Math.sin((e.time-t.startAt)/(t.endAt-t.startAt)*Math.PI);return{x:Math.cos(t.angle)*n.strength*r,y:Math.sin(t.angle)*n.strength*r}}function ci(e,t){let n=e.setup.lake.wind;if(n&&(e.gust&&e.time>=e.gust.endAt&&(e.gust=null),!e.gust&&e.time>=e.nextGustAt)){let r=e.time+ri;e.gust={angle:e.random()*Math.PI*2,warnAt:e.time,startAt:r,endAt:r+n.duration},e.nextGustAt=e.time+n.every,t.push({type:`gustWarn`,gust:e.gust})}}function li(e,t){return t.left===t.right?t.target?nr(e,t.target,e.turning,b):t.aim===void 0?t.coast?e.turning:0:rr(e.heading,t.aim,e.turning,b):t.left?-1:1}function ui(e,t,n){let r=e.skater,{width:i,height:a}=e.setup,l=e.time<r.fallenUntil;r.inDrift=e.zones.some(e=>e.kind===`drift`&&Math.hypot(e.x-r.x,e.y-r.y)<e.radius);let u=(l?r.speed*.25:r.speed)*(r.inDrift?c:1);r.turning=l?0:li(r,t),r.heading+=r.turning*r.speed*b/52;let d=si(e);r.x+=(Math.cos(r.heading)*u+d.x)*b,r.y+=(Math.sin(r.heading)*u+d.y)*b;let f=!1;if((r.x<12||r.x>i-12)&&(r.x=Math.max(12,Math.min(i-12,r.x)),r.heading=Math.PI-r.heading,f=!0),(r.y<12||r.y>a-12)&&(r.y=Math.max(12,Math.min(a-12,r.y)),r.heading=-r.heading,f=!0),f&&n.push({type:`wall`,at:{x:r.x,y:r.y}}),l)return;for(let t of e.zones){if(t.kind!==`hole`||Math.hypot(r.x-t.x,r.y-t.y)>=t.radius)continue;let i=Math.atan2(r.y-t.y,r.x-t.x);r.x=t.x+Math.cos(i)*(t.radius+12),r.y=t.y+Math.sin(i)*(t.radius+12),r.heading=i,r.fallenUntil=e.time+s,n.push({type:`fall`,at:{x:r.x,y:r.y},cause:`hole`}),ta(e,n,{x:r.x,y:r.y});return}for(let t of e.items)e.time-t.nudgedAt<lr||Math.hypot(t.x-r.x,t.y-r.y)<12+o[t.kind]&&(t.nudgedAt=e.time,n.push({type:`passOver`,item:t}));let p=e.trail[e.trail.length-1];if(Math.hypot(r.x-p.x,r.y-p.y)<7)return;let m={x:r.x,y:r.y};di(e,p,m,n)||(e.trail.push(m),e.trailSpan+=Math.hypot(m.x-p.x,m.y-p.y),function(e){let t=e.trail;for(;e.trailSpan>e.setup.trailLength&&t.length>2;)e.trailSpan-=Math.hypot(t[1].x-t[0].x,t[1].y-t[0].y),t.shift()}(e))}function di(e,t,n,r){let i=e.trail;for(let a=i.length-3;a>=0;a--){let o=an(i[a],i[a+1],t,n);if(o)return ea(e,[o,...i.slice(a+1)],r),e.trail=[n],e.trailSpan=0,!0}return!1}function ea(e,t,n){var r;let i=cn(t),s=function(e,t){return e.filter(e=>ln(e,o[e.kind]+8,t))}(e.items,t);if(e.cracks.some(e=>on(e,t))){e.items=e.items.filter(e=>!s.includes(e)),e.streak=0,e.collapses+=1,e.clean=!1,n.push({type:`collapse`,polygon:t,items:s,centre:i});for(let t of s)(t.kind===`fish`||t.kind===`orb`)&&ua(e,t.kind);return}if(s.length===0){n.push({type:`emptyLoop`,polygon:t});return}let c=(r=s.length)>=10?5:r>=6?3:r>=3?2:1,l=s.reduce((e,t)=>e+a[t.kind],0)*c;e.items=e.items.filter(e=>!s.includes(e)),e.coins+=l,e.loops+=1,e.clean&&(e.cleanLoops+=1),e.streak+=1,e.bestStreak=Math.max(e.bestStreak,e.streak),e.bestLoop=Math.max(e.bestLoop,s.length),n.push({type:`loop`,polygon:t,items:s,multiplier:c,gained:l,centre:i,streak:e.streak});for(let t of s)e.caught[t.kind]+=1,t.relic&&e.relics.push(t.relic),(t.kind===`fish`||t.kind===`orb`)&&ua(e,t.kind)}function ta(e,t,n){let r=e.skater;t.push({type:`trailBreak`,trail:e.trail,at:n}),e.trail=[{x:r.x,y:r.y}],e.trailSpan=0,e.streak=0,e.breaks+=1,e.clean=!1}function na(e,t){let{width:n,height:r}=e.setup,i=e.setup.lake.hazards;for(;e.pendingHazards<i.length&&e.time>=i[e.pendingHazards].appearsAt;){let n=da(e,i[e.pendingHazards]);e.pendingHazards+=1,t.push({type:`hazardIn`,hazard:n})}let a=e.skater,o=si(e);for(let i of e.hazards){let c=i.kind===`snowball`?.6:0;if(i.x+=(i.vx+o.x*c)*b,i.y+=(i.vy+o.y*c)*b,(i.x<i.radius||i.x>n-i.radius)&&(i.vx=-i.vx),(i.y<i.radius||i.y>r-i.radius)&&(i.vy=-i.vy),i.x=Math.max(i.radius,Math.min(n-i.radius,i.x)),i.y=Math.max(i.radius,Math.min(r-i.radius,i.y)),e.time>=a.fallenUntil&&Math.hypot(i.x-a.x,i.y-a.y)<i.radius+12){a.fallenUntil=e.time+s,i.vx=-i.vx,i.vy=-i.vy,t.push({type:`fall`,at:{x:a.x,y:a.y},cause:`hazard`}),ta(e,t,{x:a.x,y:a.y});continue}let l=ra(e.trail,i);l<i.radius?ta(e,t,{x:i.x,y:i.y}):l<i.radius+ir&&e.time>=i.nearMissReadyAt&&e.trail.length>4&&(i.nearMissReadyAt=e.time+ar,t.push({type:`nearMiss`,at:{x:i.x,y:i.y}}))}}function ra(e,t){let n=1/0;for(let r=0;r<e.length-1;r++)n=Math.min(n,sn(t,e[r],e[r+1]));return n}function ia(e){let{width:t,height:n}=e.setup;for(let r of e.items){if(r.kind!==`fish`&&r.kind!==`orb`)continue;let i=r.kind===`fish`?.6:.35,a=Math.sin(e.time*.7+r.id)*i*b,o=r.vx*Math.cos(a)-r.vy*Math.sin(a),s=r.vx*Math.sin(a)+r.vy*Math.cos(a);r.vx=o,r.vy=s,r.x+=r.vx*b,r.y+=r.vy*b,(r.x<40||r.x>t-40)&&(r.vx=-r.vx),(r.y<40||r.y>n-40)&&(r.vy=-r.vy)}}function aa(e){if(!e.cracks.some(e=>e.cluster>=0))return;let t=new Set(e.items.map(e=>e.cluster));e.cracks=e.cracks.filter(e=>e.cluster<0||t.has(e.cluster))}function oa(e,t){e.spawnCooldown-=b;let n=e.setup.lake,r=e.items.filter(e=>e.cluster>=0).length;if(e.spawnCooldown>0||r>=n.itemTarget)return;e.spawnCooldown=.9;let[i,a]=n.clusterSize,o=i+Math.floor(e.random()*(a-i+1)),s=ro(e,70,150),c=la(e,s,o,null),l=c[0].cluster,u=null;if(e.random()<sr){let t=e.random()*Math.PI*2,n={x:s.x+Math.cos(t)*cr,y:s.y+Math.sin(t)*cr},{width:r,height:i}=e.setup;if(n.x>60&&n.x<r-60&&n.y>60&&n.y<i-60&&no(e,n)){let r=la(e,n,3+Math.floor(e.random()*3),null);c.push(...r),e.twins.push([l,r[0].cluster]),u=t}}if(e.cracks.length<ti&&e.random()<n.edgeCrackChance){let t=(u===null?e.random()*Math.PI*2:u+Math.PI)+(e.random()-.5)*1.2,n=ei[0]+e.random()*(ei[1]-ei[0]);eo(e,{x:s.x+Math.cos(t)*n,y:s.y+Math.sin(t)*n},l)}e.twins=e.twins.filter(([t,n])=>e.items.some(e=>e.cluster===t)&&e.items.some(e=>e.cluster===n)),t.push({type:`spawn`,items:c})}function sa(e,t){let n=e.setup.relic;if(n===null||e.relicSpawned||e.time<7)return;e.relicSpawned=!0;let r=ro(e,80,160),i={id:e.nextId++,kind:`relic`,x:r.x,y:r.y,vx:0,vy:0,bornAt:e.time,nudgedAt:-1/0,cluster:-1,relic:n};e.items.push(i),t.push({type:`relicIn`,item:i})}function ca(e){let t=e.setup.lake.mix,n=e.random();for(let e of[`gem`,`amber`]){let r=t[e]??0;if(n<r)return e;n-=r}return`coin`}function la(e,t,n,r,i=26){let a=[],o=e.nextCluster++;for(let s=0;s<n;s++){let n=s*2.399963,c=i*.62*Math.sqrt(s+.4),l={id:e.nextId++,kind:r??ca(e),x:t.x+Math.cos(n)*c,y:t.y+Math.sin(n)*c,vx:0,vy:0,bornAt:e.time,nudgedAt:-1/0,cluster:o};e.items.push(l),a.push(l)}return a}function ua(e,t){let n=ro(e,60,120),r=e.random()*Math.PI*2,i=t===`fish`?38:22;e.items.push({id:e.nextId++,kind:t,x:n.x,y:n.y,vx:Math.cos(r)*i,vy:Math.sin(r)*i,bornAt:e.time,nudgedAt:-1/0,cluster:-1})}function da(e,t){let{width:n,height:r}=e.setup,i=e.skater.y>r/2,a=n*(.2+e.random()*.6),o=i?t.radius+2:r-t.radius-2,s=(i?Math.PI/2:-Math.PI/2)+(e.random()-.5)*1.2,c={id:e.nextId++,kind:t.kind,radius:t.radius,x:a,y:o,vx:Math.cos(s)*t.speed,vy:Math.sin(s)*t.speed,nearMissReadyAt:0};return e.hazards.push(c),c}function eo(e,t,n){let{width:r,height:i}=e.setup,a=[],o=5+Math.floor(e.random()*3);for(let t=0;t<o;t++){let n=t/o*Math.PI*2+e.random()*.5,r=14+e.random()*18;a.push({x:Math.cos(n)*r,y:Math.sin(n)*r})}let s=Math.max(30,Math.min(r-30,t.x)),c=Math.max(30,Math.min(i-30,t.y));e.cracks.push({id:e.nextId++,x:s,y:c,radius:16,shape:a,cluster:n,bornAt:e.time})}function to(e,t,n){let r=ro(e,80,200);e.zones.push({id:e.nextId++,kind:t,radius:n,x:r.x,y:r.y})}function no(e,t){return e.cracks.every(e=>Math.hypot(e.x-t.x,e.y-t.y)>=ni)&&e.zones.every(e=>Math.hypot(e.x-t.x,e.y-t.y)>=e.radius+50)}function ro(e,t,n){let{width:r,height:i}=e.setup,a={x:r/2,y:i/2},o=-1/0;for(let s=0;s<14;s++){let s={x:t+e.random()*(r-t*2),y:t+e.random()*(i-t*2)},c=Math.hypot(s.x-e.skater.x,s.y-e.skater.y),l=1/0;for(let t of[...e.items,...e.cracks,...e.zones])l=Math.min(l,Math.hypot(s.x-t.x,s.y-t.y));let u=Math.min(l,160)+(c>n?200:0)-(no(e,s)?0:1e3);u>o&&(o=u,a=s)}return a}function io(e){let{width:t,height:n}=e.setup,r=e=>{let n=e.y;e.y=t-e.x,e.x=n},i=e=>{let t=e.vy;e.vy=-e.vx,e.vx=t};e.setup={...e.setup,width:n,height:t},r(e.skater),e.skater.heading-=Math.PI/2,e.gust&&(e.gust.angle-=Math.PI/2);for(let t of e.trail)r(t);for(let t of e.openings)r(t);for(let t of e.zones)r(t);for(let t of e.items)r(t),i(t);for(let t of e.hazards)r(t),i(t);for(let t of e.cracks){r(t);for(let e of t.shape){let t=e.y;e.y=-e.x,e.x=t}}}var ao=e=>1-(1-e)**3,oo=e=>1+2.70158*(e-1)**3+1.70158*(e-1)**2,so=class{particles=[];rings=[];flashes=[];popups=[];flyers=[];shards=[];trauma=0;hitStop=0;shakeClock=0;reduceFlash=!1;shakeStrength=1;reduceMotion=!1;addTrauma(e){this.trauma=Math.min(1,this.trauma+e)}shake(){let e=this.trauma*this.trauma*this.shakeStrength,t=this.shakeClock*30;return{x:14*e*Math.sin(t*1.7),y:10*e*Math.sin(t*2.3),roll:.025*e*Math.sin(t*1.1)}}burst(e,t,n,r,i=`spark`,a=2.4){let o=Math.max(0,260-this.particles.length),s=Math.min(o,this.reduceMotion?Math.ceil(t/3):t);for(let t=0;t<s;t++){let t=Math.random()*Math.PI*2,o=r*(.35+Math.random()*.65),s=.35+Math.random()*.45;this.particles.push({x:e.x,y:e.y,vx:Math.cos(t)*o,vy:Math.sin(t)*o,life:s,max:s,size:a*(.6+Math.random()*.8),color:n,kind:i,rot:Math.random()*Math.PI,vr:(Math.random()-.5)*10,drag:i===`snow`?3.2:2.2})}}spray(e,t,n){if(this.particles.length>260)return;let r=t+Math.PI/2*n+(Math.random()-.5)*.8,i=40+Math.random()*60,a=.3+Math.random()*.3;this.particles.push({x:e.x,y:e.y,vx:Math.cos(r)*i,vy:Math.sin(r)*i,life:a,max:a,size:1.2+Math.random()*1.8,color:`#e8f6ff`,kind:`snow`,rot:0,vr:0,drag:4})}ring(e,t,n,r,i=.45,a=3,o=!1){this.rings.push({x:e.x,y:e.y,from:t,to:n,life:i,max:i,color:r,width:a,dashed:o})}flash(e,t,n=.5){this.flashes.push({polygon:e,life:n,max:n,tone:t})}popup(e,t,n,r,i=0,a=.9){this.popups.push({x:e.x,y:e.y,text:t,life:a,max:a,size:n,color:r,delay:i})}shatter(e,t){for(let n=0;n<e.length-1;n+=2){let r=e[n],i=e[n+1],a=.5+Math.random()*.4,o=Math.random()*Math.PI*2,s=30+Math.random()*70;this.shards.push({a:{x:r.x,y:r.y},b:{x:i.x,y:i.y},vx:Math.cos(o)*s,vy:Math.sin(o)*s,vr:(Math.random()-.5)*12,rot:0,life:a,max:a,color:t})}}update(e){this.shakeClock+=e,this.trauma=Math.max(0,this.trauma-1.4*e),this.hitStop=Math.max(0,this.hitStop-e);for(let t of this.particles){t.life-=e;let n=Math.exp(-t.drag*e);t.vx*=n,t.vy*=n,t.x+=t.vx*e,t.y+=t.vy*e,t.rot+=t.vr*e}this.particles=this.particles.filter(e=>e.life>0);for(let t of this.rings)t.life-=e;this.rings=this.rings.filter(e=>e.life>0);for(let t of this.flashes)t.life-=e;this.flashes=this.flashes.filter(e=>e.life>0);for(let t of this.popups)t.delay>0?t.delay-=e:t.life-=e;this.popups=this.popups.filter(e=>e.life>0);for(let t of this.shards){t.life-=e,t.rot+=t.vr*e;let n=Math.exp(-2.5*e);t.vx*=n,t.vy*=n;let r=t.vx*e,i=t.vy*e;t.a.x+=r,t.a.y+=i,t.b.x+=r,t.b.y+=i}this.shards=this.shards.filter(e=>e.life>0);for(let t of this.flyers)t.delay>0?t.delay-=e:t.t=Math.min(1,t.t+e/t.duration)}collectArrivals(){let e=this.flyers.filter(e=>e.t>=1&&!e.arrived);for(let t of e)t.arrived=!0;return this.flyers=this.flyers.filter(e=>!e.arrived),e}flyerPosition(e){let t=ao(e.t),n={x:(e.from.x+e.to.x)/2+(e.from.y-e.to.y)*.25,y:Math.min(e.from.y,e.to.y)-60},r=1-t;return{pos:{x:r*r*e.from.x+2*r*t*n.x+t*t*e.to.x,y:r*r*e.from.y+2*r*t*n.y+t*t*e.to.y},scale:e.delay>0?1:1+Math.sin(e.t*Math.PI)*.5-e.t*.35}}drawWorld(e){for(let t of this.flashes){let n=t.life/t.max;if(e.save(),e.beginPath(),t.polygon.forEach((t,n)=>n===0?e.moveTo(t.x,t.y):e.lineTo(t.x,t.y)),e.closePath(),t.tone===`water`)e.fillStyle=`rgba(2, 10, 20, ${.85*Math.min(1,n*1.6)})`,e.fill(),e.strokeStyle=`rgba(160, 210, 255, ${.5*n})`,e.lineWidth=2,e.stroke();else if(t.tone===`gold`){e.globalCompositeOperation=`lighter`;let r=this.reduceFlash?.35:1,i=0,a=0;for(let e of t.polygon)i+=e.x,a+=e.y;i/=t.polygon.length,a/=t.polygon.length;let o=Math.max(...t.polygon.map(e=>Math.hypot(e.x-i,e.y-a))),s=e.createRadialGradient(i,a,o*.1,i,a,o*1.2);s.addColorStop(0,`rgba(255, 214, 110, ${.5*n*r})`),s.addColorStop(1,`rgba(255, 170, 50, ${.18*n*r})`),e.fillStyle=s,e.fill(),e.lineJoin=`round`;for(let[t,i]of[[26,.12],[12,.35]])e.strokeStyle=`rgba(255, 196, 80, ${i*n*r})`,e.lineWidth=t,e.stroke();e.strokeStyle=`rgba(255, 246, 216, ${n})`,e.lineWidth=2.6+2*n,e.stroke()}else e.globalCompositeOperation=`lighter`,e.fillStyle=`rgba(140, 220, 255, ${.18*n})`,e.fill(),e.strokeStyle=`rgba(170, 230, 255, ${.6*n})`,e.lineWidth=3+5*n,e.lineJoin=`round`,e.stroke();e.restore()}e.save(),e.globalCompositeOperation=`lighter`;for(let t of this.rings){let n=1-t.life/t.max,r=t.from+(t.to-t.from)*ao(n);e.strokeStyle=t.color,e.globalAlpha=1-n,e.lineWidth=t.width*(1-n*.6),e.setLineDash(t.dashed?[6,7]:[]),e.beginPath(),e.arc(t.x,t.y,r,0,Math.PI*2),e.stroke()}e.setLineDash([]),e.globalAlpha=1;for(let t of this.shards){let n=t.life/t.max,r=(t.a.x+t.b.x)/2,i=(t.a.y+t.b.y)/2;e.save(),e.translate(r,i),e.rotate(t.rot),e.strokeStyle=t.color,e.globalAlpha=n,e.lineWidth=3,e.lineCap=`round`,e.beginPath(),e.moveTo(t.a.x-r,t.a.y-i),e.lineTo(t.b.x-r,t.b.y-i),e.stroke(),e.restore()}for(let t of this.particles){let n=t.life/t.max;if(e.globalAlpha=Math.min(1,n*1.5),e.fillStyle=t.color,t.kind===`spark`){let r=t.size*(.6+n);e.save(),e.translate(t.x,t.y),e.rotate(t.rot),e.beginPath(),e.moveTo(0,-r*2),e.lineTo(r*.4,0),e.lineTo(0,r*2),e.lineTo(-r*.4,0),e.closePath(),e.moveTo(-r*2,0),e.lineTo(0,r*.4),e.lineTo(r*2,0),e.lineTo(0,-r*.4),e.closePath(),e.fill(),e.restore()}else e.beginPath(),e.arc(t.x,t.y,t.size*(t.kind===`bubble`?1+(1-n):n+.3),0,Math.PI*2),e.fill()}e.restore()}drawPopups(e){e.save(),e.textAlign=`center`,e.textBaseline=`middle`;for(let t of this.popups){if(t.delay>0)continue;let n=1-t.life/t.max,r=n<.25?oo(n/.25):1,i=n>.7?1-(n-.7)/.3:1;e.globalAlpha=Math.max(0,i),e.font=`800 ${t.size*r}px ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;let a=t.y-n*28;e.lineWidth=t.size*.16,e.strokeStyle=`rgba(4, 12, 24, 0.7)`,e.lineJoin=`round`,e.strokeText(t.text,t.x,a),e.fillStyle=t.color,e.fillText(t.text,t.x,a)}e.restore()}},co=`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-snowflake"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="m10 20-1.25-2.5L6 18" />
  <path d="M10 4 8.75 6.5 6 6" />
  <path d="m14 20 1.25-2.5L18 18" />
  <path d="m14 4 1.25 2.5L18 6" />
  <path d="m17 21-3-6h-4" />
  <path d="m17 3-3 6 1.5 3" />
  <path d="M2 12h6.5L10 9" />
  <path d="m20 10-1.5 2 1.5 2" />
  <path d="M22 12h-6.5L14 15" />
  <path d="m4 10 1.5 2L4 14" />
  <path d="m7 21 3-6-1.5-3" />
  <path d="m7 3 3 6h4" />
</svg>
`,lo=`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-hourglass"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M5 22h14" />
  <path d="M5 2h14" />
  <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
  <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
</svg>
`,uo={"key-round":`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-key-round"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z" />
  <circle cx="16.5" cy="7.5" r=".5" fill="currentColor" />
</svg>
`,bell:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-bell"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M10.268 21a2 2 0 0 0 3.464 0" />
  <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
</svg>
`,coffee:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-coffee"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M10 2v2" />
  <path d="M14 2v2" />
  <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
  <path d="M6 2v2" />
</svg>
`,compass:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-compass"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />
</svg>
`,tent:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-tent"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M3.5 21 14 3" />
  <path d="M20.5 21 10 3" />
  <path d="M15.5 21 12 15l-3.5 6" />
  <path d="M2 21h20" />
</svg>
`,"mountain-snow":`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-mountain-snow"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="m4.557 12.585 3.161 3.1a1 1 0 0 0 1.475-.082l1.835-2.248a1 1 0 0 1 1.49-.068l1.407 1.438a1 1 0 0 0 1.347.076l3.821-3.114" />
  <path d="M9.895 2.553a1 1 0 0 0-1.777-.021l-.06.135-6 17A1 1 0 0 0 3.001 21h18a1 1 0 0 0 .941-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z" />
</svg>
`,feather:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-feather"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M14.086 18.412A2 2 0 0 1 12.67 19H5v-7.672a2 2 0 0 1 .586-1.414L11.75 3.75a6 6 0 1 1 8.49 8.49z" />
  <path d="M16 8 2 22" />
  <path d="M17.488 15H9" />
</svg>
`,leaf:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-leaf"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20" />
  <path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13" />
</svg>
`,trees:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-trees"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0" />
  <path d="M7 16v6" />
  <path d="M13 19v3" />
  <path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5" />
</svg>
`,anchor:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-anchor"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 6v16" />
  <path d="m19 13 2-1a9 9 0 0 1-18 0l2 1" />
  <path d="M9 11h6" />
  <circle cx="12" cy="4" r="2" />
</svg>
`,"ship-wheel":`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-ship-wheel"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="8" />
  <path d="M12 2v7.5" />
  <path d="m19 5-5.23 5.23" />
  <path d="M22 12h-7.5" />
  <path d="m19 19-5.23-5.23" />
  <path d="M12 14.5V22" />
  <path d="M10.23 13.77 5 19" />
  <path d="M9.5 12H2" />
  <path d="M10.23 10.23 5 5" />
  <circle cx="12" cy="12" r="2.5" />
</svg>
`,fish:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-fish"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M6.5 12c.94-3.46 4.94-6 8.5-6s6.06 2.54 7 6c-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6" />
  <path d="M18 12v.5" />
  <path d="M16 17.93a9.77 9.77 0 0 1 0-11.86" />
  <path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33" />
  <path d="M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4" />
  <path d="m16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98" />
</svg>
`,telescope:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-telescope"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="m10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44" />
  <path d="m13.56 11.747 4.332-.924" />
  <path d="m16 21-3.105-6.21" />
  <path d="M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455z" />
  <path d="m6.158 8.633 1.114 4.456" />
  <path d="m8 21 3.105-6.21" />
  <circle cx="12" cy="13" r="2" />
</svg>
`,snowflake:co,gem:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-gem"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M10.5 3 8 9l4 13 4-13-2.5-6" />
  <path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z" />
  <path d="M2 9h20" />
</svg>
`,lamp:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-lamp"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 12v6" />
  <path d="M4.077 10.615A1 1 0 0 0 5 12h14a1 1 0 0 0 .923-1.385l-3.077-7.384A2 2 0 0 0 15 2H9a2 2 0 0 0-1.846 1.23Z" />
  <path d="M8 20a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z" />
</svg>
`,watch:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-watch"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 10v2.2l1.6 1" />
  <path d="m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05" />
  <path d="m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.81-4.05" />
  <circle cx="12" cy="12" r="6" />
</svg>
`,bike:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-bike"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 17.5v-2.672a2 2 0 0 0-.586-1.414l-2.006-2.006a.5.5 0 0 1 .053-.754l3.116-2.337a.5.5 0 0 1 .716.123l1.113 1.67a2 2 0 0 0 1.664.89H17" />
  <circle cx="16" cy="5" r="1" fill="currentColor" />
  <circle cx="18.5" cy="17.5" r="3.5" />
  <circle cx="5.5" cy="17.5" r="3.5" />
</svg>
`,"moon-star":`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-moon-star"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M18 5h4" />
  <path d="M20 3v4" />
  <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
</svg>
`,sparkles:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-sparkles"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />
  <path d="M20 2v4" />
  <path d="M22 4h-4" />
  <circle cx="4" cy="20" r="2" />
</svg>
`,orbit:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-orbit"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20.341 6.484A10 10 0 0 1 10.266 21.85" />
  <path d="M3.659 17.516A10 10 0 0 1 13.74 2.152" />
  <circle cx="12" cy="12" r="3" />
  <circle cx="19" cy="5" r="2" />
  <circle cx="5" cy="19" r="2" />
</svg>
`,crown:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-crown"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" />
  <path d="M5 21h14" />
</svg>
`,medal:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-medal"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15" />
  <path d="M11 12 5.12 2.2" />
  <path d="m13 12 5.88-9.8" />
  <path d="M8 7h8" />
  <circle cx="12" cy="17" r="5" />
  <path d="M12 18v-2h-.5" />
</svg>
`,hourglass:lo},es=new Map;function ts(e){let t=es.get(e);if(!t){let n=(uo[e]??``).replace(`stroke="currentColor"`,`stroke="#ffd58a"`).replace(`stroke-width="2"`,`stroke-width="2.2"`);t=new Image,t.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(n)}`,es.set(e,t)}return t.complete&&t.naturalWidth>0?t:null}var ns={pond:{top:`#0f2c48`,mid:`#0a2038`,bottom:`#051322`,lights:[`255, 190, 90`,`255, 170, 80`,`90, 220, 255`],aurora:[`120, 210, 255`],auroraStrength:.35,outside:`#030a14`,rim:`#dff4ff`,accent:`#ffcf5a`},mountain:{top:`#1d2552`,mid:`#141a40`,bottom:`#090b22`,lights:[`255, 150, 200`,`170, 150, 255`,`90, 220, 255`],aurora:[`255, 160, 210`,`160, 140, 255`],auroraStrength:.6,outside:`#05061a`,rim:`#eee6ff`,accent:`#ff9fd0`},forest:{top:`#0c2e3a`,mid:`#08222c`,bottom:`#041219`,lights:[`120, 255, 190`,`255, 180, 90`,`90, 220, 255`],aurora:[`110, 255, 190`],auroraStrength:.45,outside:`#020b0d`,rim:`#d9ffef`,accent:`#ffb347`},fjord:{top:`#0c2543`,mid:`#071a31`,bottom:`#040e1d`,lights:[`255, 190, 90`,`90, 220, 255`,`140, 120, 255`],aurora:[`90, 255, 200`,`150, 110, 255`,`90, 255, 200`],auroraStrength:1,outside:`#02060d`,rim:`#9fe8ff`,accent:`#7ee8ff`},glacier:{top:`#11406a`,mid:`#0b2d52`,bottom:`#061a33`,lights:[`140, 240, 255`,`90, 200, 255`,`220, 250, 255`],aurora:[`140, 240, 255`],auroraStrength:.5,outside:`#031020`,rim:`#e6fbff`,accent:`#8ff3ff`},canal:{top:`#1a2538`,mid:`#111a2b`,bottom:`#080d18`,lights:[`255, 200, 120`,`255, 170, 90`,`255, 220, 160`],aurora:[`255, 190, 120`],auroraStrength:.25,outside:`#06080e`,rim:`#ffe9c4`,accent:`#ffc978`},aurora:{top:`#1a1645`,mid:`#100e33`,bottom:`#07061c`,lights:[`170, 130, 255`,`110, 255, 210`,`255, 140, 220`],aurora:[`110, 255, 210`,`180, 120, 255`,`255, 130, 220`,`110, 255, 210`],auroraStrength:1.35,outside:`#040312`,rim:`#e2d9ff`,accent:`#b9a3ff`},crater:{top:`#151820`,mid:`#0b0d14`,bottom:`#040509`,lights:[`255, 200, 90`,`255, 160, 60`,`140, 120, 255`],aurora:[`255, 200, 110`,`140, 120, 255`],auroraStrength:.55,outside:`#020204`,rim:`#ffe6a8`,accent:`#ffd86b`}};function x(e,t,n){let r=Math.floor(e()*4),i=e();return r===0?{x:i*t,y:0,nx:0,ny:1}:r===1?{x:i*t,y:n,nx:0,ny:-1}:r===2?{x:0,y:i*n,nx:1,ny:0}:{x:t,y:i*n,nx:-1,ny:0}}function S(e,t,n,r,i,a){let o=e.createRadialGradient(t,n,0,t,n,r);o.addColorStop(0,i),o.addColorStop(1,a),e.fillStyle=o,e.fillRect(t-r,n-r,r*2,r*2)}function rs(e,t,n,r,i){e.globalCompositeOperation=`lighter`,t.aurora.forEach((a,o)=>{let s=r*(.08+o*(.8/Math.max(1,t.aurora.length))+i()*.05),c=30+i()*30,l=e.createLinearGradient(0,s-90,0,s+130),u=.075*t.auroraStrength;l.addColorStop(0,`rgba(${a}, 0)`),l.addColorStop(.5,`rgba(${a}, ${u})`),l.addColorStop(1,`rgba(${a}, 0)`),e.fillStyle=l,e.beginPath(),e.moveTo(0,s);let d=i()*6;for(let t=0;t<=n+20;t+=20)e.lineTo(t,s+Math.sin(t/160+d)*c+Math.sin(t/70+d*2)*10);e.lineTo(n,s+170),e.lineTo(0,s+170),e.closePath(),e.fill()}),e.globalCompositeOperation=`source-over`}function is(e,t,n,r,i){e.globalCompositeOperation=`lighter`;let a=Math.round(n*r/32e3)+4;for(let o=0;o<a;o++){let a=i()*n,s=i()*r,c=50+i()*170,l=t.lights[o%t.lights.length];S(e,a,s,c,`rgba(${l}, ${o%3==0?.15:.1})`,`rgba(${l}, 0)`),o%3==0&&(e.fillStyle=`rgba(${l}, 0.45)`,e.beginPath(),e.arc(a,s,1.8+i()*1.2,0,Math.PI*2),e.fill())}e.globalCompositeOperation=`source-over`}function as(e,t,n,r){for(let i=0;i<t*n/700;i++)e.fillStyle=`rgba(220, 240, 255, ${.02+r()*.07})`,e.fillRect(r()*t,r()*n,1.2,1.2);e.lineCap=`round`;for(let i=0;i<t*n/9e3;i++){let i=r()*t,a=r()*n,o=r()*Math.PI*2,s=80+r()*240,c=(r()-.5)*140;e.strokeStyle=`rgba(225, 242, 255, ${.03+r()*.05})`,e.lineWidth=.6+r(),e.beginPath(),e.moveTo(i,a),e.quadraticCurveTo(i+Math.cos(o)*s/2-Math.sin(o)*c,a+Math.sin(o)*s/2+Math.cos(o)*c,i+Math.cos(o)*s,a+Math.sin(o)*s),e.stroke()}for(let i=0;i<34;i++)e.strokeStyle=`rgba(210, 240, 255, ${.08+r()*.1})`,e.lineWidth=.8,e.beginPath(),e.arc(r()*t,r()*n,1.5+r()*4,0,Math.PI*2),e.stroke()}function os(e,t,n,r,i){for(let a=0;a<i;a++)e.fillStyle=`rgba(235, 245, 255, ${.2+r()*.5})`,e.beginPath(),e.arc(r()*t,r()*n,.5+r()*1.1,0,Math.PI*2),e.fill()}function ss(e,t,n,r,i){switch(e.save(),t){case`pond`:for(let t=0;t<30;t++){let t=x(i,n,r);S(e,t.x,t.y,14+i()*26,`rgba(235, 246, 255, 0.4)`,`rgba(235, 246, 255, 0)`)}e.lineCap=`round`;for(let t=0;t<16;t++){let t=x(i,n,r);for(let n=0;n<5;n++){let n=(i()-.5)*.9,r=10+i()*16,a=t.x+(i()-.5)*10,o=t.y+(i()-.5)*10;e.strokeStyle=`rgba(${150+i()*40}, ${120+i()*30}, 70, 0.55)`,e.lineWidth=1.3,e.beginPath(),e.moveTo(a,o),e.lineTo(a+(t.nx+n*t.ny)*r,o+(t.ny+n*t.nx)*r),e.stroke()}}break;case`mountain`:e.globalCompositeOperation=`lighter`;for(let t=0;t<6;t++){let r=(t/6+i()*.1)*n,a=120+i()*160,o=90+i()*170,s=e.createLinearGradient(0,0,0,o);s.addColorStop(0,`rgba(255, 180, 220, 0.10)`),s.addColorStop(1,`rgba(255, 180, 220, 0)`),e.fillStyle=s,e.beginPath(),e.moveTo(r-a/2,0),e.lineTo(r,o),e.lineTo(r+a/2,0),e.closePath(),e.fill()}e.globalCompositeOperation=`source-over`;for(let t=0;t<16;t++){let t=x(i,n,r),a=9+i()*15,o=t.x+t.nx*a*.3,s=t.y+t.ny*a*.3;e.fillStyle=`rgba(4, 4, 16, 0.4)`,e.beginPath(),e.ellipse(o+3,s+4,a,a*.7,0,0,Math.PI*2),e.fill(),e.fillStyle=`#3b3a5e`,e.beginPath();for(let t=0;t<7;t++){let n=t/7*Math.PI*2,r=a*(.75+i()*.3);t===0?e.moveTo(o+Math.cos(n)*r,s+Math.sin(n)*r*.8):e.lineTo(o+Math.cos(n)*r,s+Math.sin(n)*r*.8)}e.closePath(),e.fill(),e.fillStyle=`rgba(240, 236, 255, 0.75)`,e.beginPath(),e.ellipse(o-a*.1,s-a*.35,a*.6,a*.3,0,0,Math.PI*2),e.fill()}break;case`forest`:for(let t=0;t<26;t++){let a=x(i,n,r),o=16+i()*18,s=a.x-a.nx*o*.2,c=a.y-a.ny*o*.2;S(e,s+a.nx*o*.9,c+a.ny*o*.9,o*1.3,`rgba(0, 8, 6, 0.45)`,`rgba(0, 8, 6, 0)`);for(let[n,r]of[[1,`#0c2a22`],[.68,`#123a2e`],[.38,`#1a4a3a`]]){e.fillStyle=r,e.beginPath();for(let r=0;r<=18;r++){let i=r/18*Math.PI*2+t,a=(r%2==0?o:o*.55)*n;r===0?e.moveTo(s+Math.cos(i)*a,c+Math.sin(i)*a):e.lineTo(s+Math.cos(i)*a,c+Math.sin(i)*a)}e.fill()}e.fillStyle=`rgba(235, 248, 255, 0.35)`,e.beginPath(),e.arc(s-o*.2,c-o*.25,o*.22,0,Math.PI*2),e.fill()}break;case`fjord`:for(let t=0;t<22;t++){let t=x(i,n,r);S(e,t.x,t.y,30+i()*40,`rgba(0, 2, 6, 0.7)`,`rgba(0, 2, 6, 0)`)}os(e,n,r,i,80);break;case`glacier`:e.globalCompositeOperation=`lighter`,e.lineCap=`round`;for(let t=0;t<9;t++){let t=i()*n,a=i()*r,o=i()*Math.PI;e.strokeStyle=`rgba(160, 240, 255, 0.10)`,e.lineWidth=2+i()*3,e.beginPath(),e.moveTo(t,a);for(let n=0;n<6;n++)t+=Math.cos(o+(i()-.5)*.8)*30,a+=Math.sin(o+(i()-.5)*.8)*30,e.lineTo(t,a);e.stroke()}e.globalCompositeOperation=`source-over`;for(let t=0;t<22;t++){let t=x(i,n,r),a=10+i()*18;e.save(),e.translate(t.x+t.nx*a*.4,t.y+t.ny*a*.4),e.rotate(i()*Math.PI);let o=e.createLinearGradient(-a,-a,a,a);o.addColorStop(0,`rgba(200, 245, 255, 0.55)`),o.addColorStop(1,`rgba(60, 150, 210, 0.35)`),e.fillStyle=o,e.fillRect(-a/2,-a/2,a,a*.8),e.restore()}break;case`canal`:{let t=n>r;e.fillStyle=`rgba(30, 26, 30, 0.9)`,t?(e.fillRect(0,0,n,14),e.fillRect(0,r-14,n,14)):(e.fillRect(0,0,14,r),e.fillRect(n-14,0,14,r)),e.strokeStyle=`rgba(255, 220, 170, 0.10)`,e.lineWidth=1;let i=t?n:r;for(let a=0;a<i;a+=22)for(let i of[0,1])e.beginPath(),t?(e.moveTo(a,i?r-14:0),e.lineTo(a,i?r:14)):(e.moveTo(i?n-14:0,a),e.lineTo(i?n:14,a)),e.stroke();e.globalCompositeOperation=`lighter`;for(let a=60;a<i;a+=160)for(let i of[0,1]){let o=t?a:i?n-18:18,s=t?i?r-18:18:a;S(e,o,s,90,`rgba(255, 190, 110, 0.20)`,`rgba(255, 190, 110, 0)`),e.fillStyle=`rgba(255, 230, 180, 0.8)`,e.beginPath(),e.arc(o,s,2.4,0,Math.PI*2),e.fill()}break}case`aurora`:os(e,n,r,i,120);break;case`crater`:os(e,n,r,i,140);for(let t=0;t<26;t++){let t=x(i,n,r);S(e,t.x,t.y,26+i()*30,`rgba(0, 0, 0, 0.7)`,`rgba(0, 0, 0, 0)`)}e.globalCompositeOperation=`lighter`,S(e,n/2,r/2,Math.max(n,r)*.45,`rgba(255, 190, 80, 0.06)`,`rgba(255, 190, 80, 0)`)}e.restore()}function cs(e,t,n,r,i){let a=document.createElement(`canvas`);a.width=Math.ceil(t*r),a.height=Math.ceil(n*r);let o=a.getContext(`2d`);if(!o)return a;o.scale(r,r);let s=ns[e],c=i,l=()=>(c=c*16807%0x7fffffff)/0x7fffffff,u=o.createLinearGradient(0,0,t*.4,n);u.addColorStop(0,s.top),u.addColorStop(.55,s.mid),u.addColorStop(1,s.bottom),o.fillStyle=u,o.fillRect(0,0,t,n),rs(o,s,t,n,l),is(o,s,t,n,l),as(o,t,n,l),ss(o,e,t,n,l);let d=[[0,0,0,30,0,0,t,30],[0,n,0,n-30,0,n-30,t,30],[0,0,30,0,0,0,30,n],[t,0,t-30,0,t-30,0,30,n]];for(let[e,t,n,r,i,a,s,c]of d){let l=o.createLinearGradient(e,t,n,r);l.addColorStop(0,`rgba(0, 3, 9, 0.6)`),l.addColorStop(1,`rgba(0, 3, 9, 0)`),o.fillStyle=l,o.fillRect(i,a,s,c)}let f=Math.hypot(t,n)/2,p=o.createRadialGradient(t/2,n/2,f*.45,t/2,n/2,f);return p.addColorStop(0,`rgba(0, 3, 9, 0)`),p.addColorStop(1,`rgba(0, 3, 9, 0.5)`),o.fillStyle=p,o.fillRect(0,0,t,n),o.strokeStyle=s.rim,o.globalAlpha=.28,o.lineWidth=1.5,o.strokeRect(1,1,t-2,n-2),o.globalAlpha=1,a}var C=`rgba(0, 4, 10, 0.45)`;function w(e,t,n,r){e.save(),e.globalCompositeOperation=`lighter`;let i=e.createRadialGradient(0,0,t*.4,0,0,t*r);i.addColorStop(0,n),i.addColorStop(1,`rgba(0, 0, 0, 0)`),e.fillStyle=i,e.fillRect(-t*r,-t*r,t*r*2,t*r*2),e.restore()}var ls={coin:(e,t)=>{w(e,t,`rgba(255, 190, 70, 0.34)`,2),e.fillStyle=C,e.beginPath(),e.ellipse(2,4,t,t*.8,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.35,-t*.4,t*.1,0,0,t);n.addColorStop(0,`#fffbe0`),n.addColorStop(.32,`#ffd86b`),n.addColorStop(.78,`#d99222`),n.addColorStop(1,`#7d4c0b`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 240, 190, 0.7)`,e.lineWidth=t*.1,e.beginPath(),e.arc(0,0,t*.62,0,Math.PI*2),e.stroke(),e.strokeStyle=`rgba(140, 80, 10, 0.45)`,e.lineWidth=t*.08,e.lineCap=`round`;for(let n=0;n<3;n++){let r=n/3*Math.PI;e.beginPath(),e.moveTo(Math.cos(r)*t*.38,Math.sin(r)*t*.38),e.lineTo(-Math.cos(r)*t*.38,-Math.sin(r)*t*.38),e.stroke()}e.save(),e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.clip(),e.globalCompositeOperation=`lighter`,e.fillStyle=`rgba(255, 255, 255, 0.45)`,e.rotate(.55),e.fillRect(-t*.45,-t*2,t*.26,t*4),e.restore()},gem:(e,t)=>{w(e,t,`rgba(110, 210, 255, 0.36)`,2),e.fillStyle=C,e.beginPath(),e.ellipse(2,5,t*.9,t*.6,0,0,Math.PI*2),e.fill();let n=e.createLinearGradient(-t,-t,t,t);n.addColorStop(0,`#e6fdff`),n.addColorStop(.45,`#58c9ff`),n.addColorStop(1,`#5137d8`),e.fillStyle=n,e.beginPath(),e.moveTo(-t*.55,-t),e.lineTo(t*.55,-t),e.lineTo(t,-t*.25),e.lineTo(0,t*1.05),e.lineTo(-t,-t*.25),e.closePath(),e.fill(),e.fillStyle=`rgba(255, 255, 255, 0.45)`,e.beginPath(),e.moveTo(-t*.55,-t),e.lineTo(t*.55,-t),e.lineTo(t*.3,-t*.25),e.lineTo(-t*.3,-t*.25),e.closePath(),e.fill(),e.strokeStyle=`rgba(235, 252, 255, 0.75)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),e.moveTo(-t,-t*.25),e.lineTo(t,-t*.25),e.moveTo(-t*.3,-t*.25),e.lineTo(0,t*1.05),e.lineTo(t*.3,-t*.25),e.stroke()},amber:(e,t)=>{w(e,t,`rgba(255, 150, 40, 0.38)`,2),e.fillStyle=C,e.beginPath(),e.ellipse(2,4,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.3,-t*.35,t*.1,0,0,t*1.1);n.addColorStop(0,`#fff1c8`),n.addColorStop(.35,`#ffb347`),n.addColorStop(.8,`#c4570e`),n.addColorStop(1,`#6a2806`),e.fillStyle=n,e.beginPath();for(let n=0;n<6;n++){let r=n/6*Math.PI*2+Math.PI/6,i=t*(n%2?.92:1.02);n===0?e.moveTo(Math.cos(r)*i,Math.sin(r)*i):e.lineTo(Math.cos(r)*i,Math.sin(r)*i)}e.closePath(),e.fill(),e.strokeStyle=`rgba(90, 30, 4, 0.55)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),e.moveTo(-t*.35,t*.35),e.quadraticCurveTo(0,0,t*.3,-t*.4),e.stroke(),e.fillStyle=`rgba(255, 255, 255, 0.55)`,e.beginPath(),e.ellipse(-t*.35,-t*.45,t*.28,t*.12,-.6,0,Math.PI*2),e.fill()},orb:(e,t)=>{w(e,t,`rgba(120, 255, 210, 0.38)`,3),w(e,t,`rgba(170, 120, 255, 0.25)`,2);let n=e.createRadialGradient(-t*.3,-t*.35,t*.05,0,0,t);n.addColorStop(0,`#ffffff`),n.addColorStop(.3,`#b8fff0`),n.addColorStop(.75,`#6ad6ff`),n.addColorStop(1,`rgba(150, 110, 255, 0.85)`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t*.85,0,Math.PI*2),e.fill()},relic:(e,t)=>{w(e,t,`rgba(255, 200, 110, 0.36)`,2.8);let n=t*1.05;e.rotate(-.18),e.fillStyle=C,e.fillRect(-n+3,-n+5,n*2,n*2);let r=e.createRadialGradient(-n*.3,-n*.3,1,0,0,n*.9);r.addColorStop(0,`rgba(255, 220, 150, 0.35)`),r.addColorStop(1,`rgba(120, 70, 10, 0.25)`),e.fillStyle=r,e.fillRect(-n,-n,n*2,n*2);let i=e.createLinearGradient(-n,-n,n,n);i.addColorStop(0,`rgba(220, 245, 255, 0.45)`),i.addColorStop(.5,`rgba(160, 220, 255, 0.12)`),i.addColorStop(1,`rgba(200, 235, 255, 0.3)`),e.fillStyle=i,e.strokeStyle=`rgba(230, 250, 255, 0.8)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),e.roundRect(-n,-n,n*2,n*2,n*.3),e.fill(),e.stroke(),e.strokeStyle=`rgba(255, 255, 255, 0.75)`,e.lineWidth=Math.max(1,t*.1),e.beginPath(),e.moveTo(-n*.7,-n*.78),e.lineTo(n*.2,-n*.78),e.stroke()},snowball:(e,t)=>{e.fillStyle=C,e.beginPath(),e.ellipse(t*.3,t*.45,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.4,-t*.45,t*.1,0,0,t);n.addColorStop(0,`#ffffff`),n.addColorStop(.6,`#d3e4f3`),n.addColorStop(1,`#7c98b6`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.fillStyle=`rgba(120, 150, 180, 0.35)`;for(let n=0;n<6;n++)e.beginPath(),e.arc(Math.cos(n*1.7)*t*.55,Math.sin(n*2.2)*t*.5,t*.1,0,Math.PI*2),e.fill()},stone:(e,t)=>{e.fillStyle=C,e.beginPath(),e.ellipse(t*.3,t*.45,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.3,-t*.3,1,0,0,t);n.addColorStop(0,`#d0d6dd`),n.addColorStop(1,`#46505c`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 255, 255, 0.25)`,e.lineWidth=t*.12,e.beginPath(),e.arc(0,0,t*.78,0,Math.PI*2),e.stroke()},puck:(e,t)=>{e.fillStyle=C,e.beginPath(),e.ellipse(t*.25,t*.4,t*1.05,t*.8,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.4,-t*.4,0,0,0,t);n.addColorStop(0,`#5a6370`),n.addColorStop(.6,`#1b1f26`),n.addColorStop(1,`#07080b`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 120, 90, 0.9)`,e.lineWidth=t*.16,e.beginPath(),e.arc(0,0,t*.62,0,Math.PI*2),e.stroke()},glow:(e,t)=>w(e,t,`rgba(126, 232, 255, 0.24)`,2.7),warning:(e,t)=>w(e,t*.6,`rgba(255, 80, 60, 0.65)`,4.2)},us={coin:2.05,gem:2.05,amber:2.05,orb:3.1,relic:3,snowball:1.6,stone:1.6,puck:1.6,glow:2.8,warning:2.6},T=new Map;function ds(e,t,n,r,i,a){let o=Math.max(2,Math.round(i*a*2)/2),s=`${t}:${o}`,c=T.get(s);if(!c){let e=us[t],n=Math.ceil(o*e*2);c=document.createElement(`canvas`),c.width=n,c.height=n;let r=c.getContext(`2d`);r&&(r.translate(n/2,n/2),ls[t](r,o)),T.size>400&&T.clear(),T.set(s,c)}let l=c.width/2/a;e.drawImage(c,n-l,r-l,l*2,l*2)}function ec(e,t,n,r,i,a,o,s=1){let c=`${t}@${a.toFixed(2)}`,l=T.get(c);if(!l){let e=Math.ceil(i*2*a);l=document.createElement(`canvas`),l.width=e,l.height=e;let t=l.getContext(`2d`);t&&(t.translate(e/2,e/2),t.scale(a,a),o(t)),T.size>400&&T.clear(),T.set(c,l)}let u=i*s;e.drawImage(l,n-u,r-u,u*2,u*2)}var tc=[`#7ee8ff`,`#b9a3ff`,`#ffd86b`];function nc(e){return e>=4?tc[2]:e>=2?tc[1]:tc[0]}function rc(e,t){let n=0,r=Math.atan2(e[0].y-t.y,e[0].x-t.x);for(let i=1;i<e.length;i++){let a=Math.atan2(e[i].y-t.y,e[i].x-t.x),o=a-r;o>Math.PI?o-=Math.PI*2:o<-Math.PI&&(o+=Math.PI*2),n+=o,r=a}return n}var ic=Math.PI*1.55,ac=class{iceHost;constructor(e){this.iceHost=e}ice=null;iceKey=``;scratchCtx=null;lastSkater=null;flakes=[];enclosed=new Set;frame=0;placeIce(e,t){if(!this.ice)return;let n=this.ice.style;n.left=`${t.offsetX}px`,n.top=`${t.offsetY}px`,n.width=`${e.setup.width*t.scale}px`,n.height=`${e.setup.height*t.scale}px`}prepare(e,t){let{width:n,height:r,lake:i}=e.setup,a=t.scale*t.dpr,o=`${i.id}:${n}:${r}:${a.toFixed(3)}`;o!==this.iceKey&&(this.iceKey=o,this.ice=cs(i.id,n,r,a,9301+n),this.ice.className=`ice`,this.iceHost.replaceChildren(this.ice),document.body.style.background=ns[i.id].outside,this.scratchCtx=this.ice.getContext(`2d`),this.scratchCtx?.setTransform(a,0,0,a,0,0),this.lastSkater=null)}draw(e,t,n,r,i,a){this.prepare(t,n),this.frame++,this.frame%3==0&&this.updateEnclosed(t);let s=n.scale*n.dpr,c=n.itemScale;this.placeIce(t,n),e.setTransform(n.dpr,0,0,n.dpr,0,0),e.clearRect(0,0,n.width,n.height),e.save(),e.translate(n.offsetX,n.offsetY),e.scale(n.scale,n.scale),this.updateScratches(t);for(let n of t.zones)ec(e,`zone${n.id}:${n.kind}:${n.radius.toFixed(1)}`,n.x,n.y,n.radius+24,s,e=>ol(e,{...n,x:0,y:0})),n.kind===`hole`&&al(e,n,i);for(let n of t.cracks){let r=this.enclosed.has(n.id),a=Math.min(1,(t.time-n.bornAt)/.5);r&&sl(e,n,i),ec(e,`crack${n.id}:${r}`,n.x,n.y,40,s,e=>cl(e,{...n,x:0,y:0},r),a)}if(uc(e,t,i),a.guide===`hold`&&t.loops===0)for(let n of t.openings)oc(e,n,56,i);if(a.guide===`follow`&&t.loops===0)for(let n of sc(t))cc(e,n,i);a.target&&!t.ended&&lc(e,a.target,i);for(let n of t.items)n.kind===`fish`&&nl(e,n,i,c);dc(e,t,i),r.drawWorld(e);for(let n of t.items)n.kind!==`fish`&&el(e,n,t.time,i,c,s,this.enclosed.has(n.id));for(let n of t.hazards)il(e,n,s);dl(e,t,i,c,s,a.outfit);for(let t of r.flyers){let{pos:n,scale:a}=r.flyerPosition(t);t.kind===`fish`?rl(e,n.x,n.y,o.fish*a*c,i,0,1):ds(e,t.kind,n.x,n.y,o[t.kind]*a*c,s)}ll(e,t,i),r.drawPopups(e),e.restore(),a.reduceMotion||this.drawSnowfall(e,n,i)}updateEnclosed(e){this.enclosed.clear();let t=e.trail;if(t.length<24)return;let n=[...t,{x:e.skater.x,y:e.skater.y}],r=1/0,i=1/0,a=-1/0,o=-1/0;for(let e of n)r=Math.min(r,e.x),i=Math.min(i,e.y),a=Math.max(a,e.x),o=Math.max(o,e.y);let s=e=>e.x>r&&e.x<a&&e.y>i&&e.y<o;for(let t of e.items)s(t)&&Math.abs(rc(n,t))>ic&&this.enclosed.add(t.id);for(let t of e.cracks)s(t)&&Math.abs(rc(n,t))>ic&&this.enclosed.add(t.id)}updateScratches(e){let t=this.scratchCtx;if(!t)return;let n=e.skater;if(this.lastSkater&&e.time>=n.fallenUntil&&Math.hypot(n.x-this.lastSkater.x,n.y-this.lastSkater.y)<40){t.strokeStyle=`rgba(230, 246, 255, 0.09)`,t.lineWidth=1.1,t.lineCap=`round`;for(let e of[-3,3]){let r=-Math.sin(n.heading)*e,i=Math.cos(n.heading)*e;t.beginPath(),t.moveTo(this.lastSkater.x+r,this.lastSkater.y+i),t.lineTo(n.x+r,n.y+i),t.stroke()}}this.lastSkater={x:n.x,y:n.y}}drawSnowfall(e,t,n){if(this.flakes.length===0)for(let e=0;e<46;e++)this.flakes.push({x:Math.random(),y:Math.random(),r:.6+Math.random()*1.8,v:.015+Math.random()*.03,drift:Math.random()*6});e.save(),e.fillStyle=`#eaf6ff`;for(let r of this.flakes){let i=(r.y+n*r.v)%1,a=(r.x+Math.sin(n*.4+r.drift)*.01+1)%1;e.globalAlpha=.22+r.r*.14,e.beginPath(),e.arc(a*t.width,i*t.height,r.r,0,Math.PI*2),e.fill()}e.restore()}};function oc(e,t,n,r){e.save(),e.strokeStyle=`rgba(126, 232, 255, 0.6)`,e.lineWidth=2,e.setLineDash([6,8]),e.lineDashOffset=-r*30,e.beginPath(),e.arc(t.x,t.y,n,0,Math.PI*2),e.stroke(),e.restore()}function sc(e){let t=new Map;for(let n of e.items){if(n.bornAt!==-1)continue;let e=t.get(n.cluster)??{x:0,y:0,n:0};e.x+=n.x,e.y+=n.y,e.n++,t.set(n.cluster,e)}return[...t.values()].map(e=>({x:e.x/e.n,y:e.y/e.n}))}function cc(e,t,n){oc(e,t,dn,n);let r=n*.8%1;e.save(),e.strokeStyle=`rgba(220, 246, 255, ${.7*(1-r)})`,e.lineWidth=2,e.beginPath(),e.arc(t.x,t.y,10+r*22,0,Math.PI*2),e.stroke(),e.restore()}function lc(e,t,n){e.save(),e.strokeStyle=`rgba(220, 246, 255, 0.45)`,e.lineWidth=2,e.beginPath(),e.arc(t.x,t.y,12+Math.sin(n*6)*1.5,0,Math.PI*2),e.stroke(),e.restore()}function uc(e,t,n){for(let[r,i]of t.twins){let a=t.items.filter(e=>e.cluster===r||e.cluster===i);if(!a.some(e=>e.cluster===r)||!a.some(e=>e.cluster===i))continue;let o=0,s=0;for(let e of a)o+=e.x,s+=e.y;o/=a.length,s/=a.length;let c=0,l=a.find(e=>e.cluster===r),u=a.find(e=>e.cluster===i),d=Math.atan2(u.y-l.y,u.x-l.x),f=0;for(let e of a){let t=e.x-o,n=e.y-s;c=Math.max(c,Math.abs(t*Math.cos(d)+n*Math.sin(d))),f=Math.max(f,Math.abs(-t*Math.sin(d)+n*Math.cos(d)))}let p=Math.min(1,(t.time-Math.max(0,l.bornAt))/.6);e.save(),e.translate(o,s),e.rotate(d),e.globalCompositeOperation=`lighter`;let m=.75+Math.sin(n*2.4)*.25;e.globalAlpha=.55*p*m,e.strokeStyle=`rgba(255, 214, 110, 0.55)`,e.lineWidth=2,e.setLineDash([3,9]),e.lineDashOffset=n*14,e.beginPath(),e.ellipse(0,0,c+26,f+24,0,0,Math.PI*2),e.stroke(),e.setLineDash([]),e.globalAlpha=.18*p*m,e.lineWidth=12,e.stroke(),e.restore()}}function dc(e,t,n){let r=t.trail,i=t.skater;if(r.length<2)return;let a=[...r,{x:i.x,y:i.y}],o=nc(t.streak);e.save(),e.globalCompositeOperation=`lighter`,e.lineCap=`round`,e.lineJoin=`round`;let s=Math.ceil(a.length/10),c=.85+Math.sin(n*6)*.15;for(let[t,n,r]of[[18,.1,o],[9,.3,o],[3,.95,`#ffffff`]]){e.lineWidth=t,e.strokeStyle=r;for(let t=0;t<10;t++){let r=t*s;if(r>=a.length-1)break;let i=Math.min(a.length-1,r+s);e.globalAlpha=n*(.15+.85*((t+1)/10))*c,e.beginPath(),e.moveTo(a[r].x,a[r].y);for(let t=r+1;t<=i;t++)e.lineTo(a[t].x,a[t].y);e.stroke()}}let l=a[a.length-1],u=1/0,d=null;for(let e=0;e<a.length-30;e++){let t=Math.hypot(a[e].x-l.x,a[e].y-l.y);t<u&&(u=t,d=a[e])}d&&u<83.2&&(e.globalAlpha=.3+.6*(1-u/83.2),e.strokeStyle=o,e.lineWidth=2.5,e.beginPath(),e.arc(d.x,d.y,7+5*Math.sin(n*10),0,Math.PI*2),e.stroke()),e.restore()}function el(e,t,n,r,i,a,s){let c=t.id%9*.035,l=Math.max(0,n-t.bornAt-c),u=l>=.35?1:Math.max(0,oo(l/.35));if(u<=0)return;let d=n-t.nudgedAt,f=d<.45?Math.sin(d*60)*4*(1-d/.45):0,p=1+Math.sin(r*3+t.id)*.04,m=o[t.kind]*u*i*p,h=t.x+f;if(s&&(e.save(),e.globalCompositeOperation=`lighter`,e.strokeStyle=`rgba(255, 220, 120, 0.75)`,e.lineWidth=2,e.beginPath(),e.arc(h,t.y,m+5+Math.sin(r*12)*1.5,0,Math.PI*2),e.stroke(),e.restore()),t.kind!==`fish`){if(ds(e,t.kind,h,t.y,m,a),t.kind===`relic`&&t.relic){let n=ts(t.relic);if(n){let r=m*1.15;e.save(),e.translate(h,t.y),e.rotate(-.18),e.drawImage(n,-r/2,-r/2,r,r),e.restore()}let i=r*.6%1;e.save(),e.globalAlpha=(1-i)*.6,e.strokeStyle=`#ffd58a`,e.lineWidth=1.5,e.beginPath(),e.arc(h,t.y,m*(1.4+i*2.4),0,Math.PI*2),e.stroke(),e.restore()}if(t.kind===`gem`){let n=Math.max(0,Math.sin(r*2.2+t.id*1.7));n>.85&&tl(e,h+m*.4,t.y-m,(n-.85)*40)}}}function tl(e,t,n,r){e.save(),e.globalCompositeOperation=`lighter`,e.fillStyle=`#ffffff`,e.beginPath(),e.moveTo(t,n-r),e.lineTo(t+r*.2,n),e.lineTo(t,n+r),e.lineTo(t-r*.2,n),e.closePath(),e.moveTo(t-r,n),e.lineTo(t,n+r*.2),e.lineTo(t+r,n),e.lineTo(t,n-r*.2),e.closePath(),e.fill(),e.restore()}function nl(e,t,n,r){let i=Math.atan2(t.vy,t.vx);e.save(),e.globalCompositeOperation=`lighter`;let a=e.createRadialGradient(t.x,t.y,0,t.x,t.y,42);a.addColorStop(0,`rgba(255, 180, 60, 0.4)`),a.addColorStop(1,`rgba(255, 180, 60, 0)`),e.fillStyle=a,e.fillRect(t.x-42,t.y-42,84,84),e.restore(),rl(e,t.x,t.y,o.fish*r,n,i,.85)}function rl(e,t,n,r,i,a,o){e.save(),e.globalAlpha=o,e.translate(t,n),e.rotate(a);let s=Math.sin(i*8)*.35;e.fillStyle=`#e8891c`,e.save(),e.translate(-r*.8,0),e.rotate(s),e.beginPath(),e.moveTo(0,0),e.lineTo(-r*.7,-r*.5),e.lineTo(-r*.55,0),e.lineTo(-r*.7,r*.5),e.closePath(),e.fill(),e.restore();let c=e.createLinearGradient(-r,0,r,0);c.addColorStop(0,`#ffb238`),c.addColorStop(.6,`#ffe08a`),c.addColorStop(1,`#fff6d8`),e.fillStyle=c,e.beginPath(),e.ellipse(0,0,r,r*.45,0,0,Math.PI*2),e.fill(),e.fillStyle=`#3a2208`,e.beginPath(),e.arc(r*.55,-r*.12,r*.08,0,Math.PI*2),e.fill(),e.restore()}function il(e,t,n){let r=Math.hypot(t.vx,t.vy),i=t.vx/r,a=t.vy/r;e.save(),e.strokeStyle=t.kind===`puck`?`rgba(255, 150, 120, 0.25)`:`rgba(230, 245, 255, 0.18)`,e.lineCap=`round`,e.lineWidth=2;for(let n=0;n<3;n++){let r=(n-1)*t.radius*.6;e.beginPath(),e.moveTo(t.x-i*t.radius*1.3-a*r,t.y-a*t.radius*1.3+i*r),e.lineTo(t.x-i*t.radius*(2.6+n%2)-a*r,t.y-a*t.radius*(2.6+n%2)+i*r),e.stroke()}e.restore(),ds(e,t.kind,t.x,t.y,t.radius,n)}function al(e,t,n){let r=(n*.5+t.id*.3)%1;e.strokeStyle=`rgba(160, 220, 255, ${.35*(1-r)})`,e.lineWidth=1,e.beginPath(),e.arc(t.x,t.y,t.radius*(.3+r*.6),0,Math.PI*2),e.stroke()}function ol(e,t){if(e.save(),t.kind===`drift`){let n=e.createRadialGradient(t.x-t.radius*.2,t.y-t.radius*.25,t.radius*.1,t.x,t.y,t.radius);n.addColorStop(0,`rgba(245, 250, 255, 0.55)`),n.addColorStop(.7,`rgba(210, 230, 250, 0.32)`),n.addColorStop(1,`rgba(210, 230, 250, 0)`),e.fillStyle=n,e.beginPath(),e.arc(t.x,t.y,t.radius,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 255, 255, 0.22)`,e.lineWidth=1.2;for(let n=0;n<3;n++)e.beginPath(),e.arc(t.x+6,t.y+4,t.radius*(.45+n*.17),-2.4,-.6),e.stroke()}else{e.fillStyle=`rgba(0, 0, 0, 0.35)`,e.beginPath(),e.arc(t.x+2,t.y+3,t.radius+6,0,Math.PI*2),e.fill();let n=e.createRadialGradient(t.x,t.y,0,t.x,t.y,t.radius);n.addColorStop(0,`#02060c`),n.addColorStop(.8,`#06182a`),n.addColorStop(1,`#2b5a7c`),e.fillStyle=n,e.beginPath(),e.arc(t.x,t.y,t.radius,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(230, 248, 255, 0.85)`,e.lineWidth=2.2,e.beginPath(),e.arc(t.x,t.y,t.radius+1,0,Math.PI*2),e.stroke(),e.strokeStyle=`#c9d6e2`,e.lineWidth=1.5,e.beginPath(),e.moveTo(t.x+t.radius+4,t.y),e.lineTo(t.x+t.radius+4,t.y-18),e.stroke(),e.fillStyle=`#ff6b4a`,e.beginPath(),e.moveTo(t.x+t.radius+4,t.y-18),e.lineTo(t.x+t.radius+14,t.y-14),e.lineTo(t.x+t.radius+4,t.y-10),e.fill()}e.restore()}function sl(e,t,n){let r=.6+Math.sin(n*14)*.4;e.save(),e.globalCompositeOperation=`lighter`,e.globalAlpha=r,ds(e,`warning`,t.x,t.y,15,2),e.restore()}function cl(e,t,n){e.save(),e.translate(t.x,t.y);let r=e.createRadialGradient(0,0,2,0,0,38);r.addColorStop(0,`rgba(0, 3, 8, 0.8)`),r.addColorStop(1,`rgba(0, 3, 8, 0)`),e.fillStyle=r,e.beginPath(),e.arc(0,0,38,0,Math.PI*2),e.fill(),e.lineCap=`round`,e.lineJoin=`round`;for(let[r,i,a]of[[`rgba(0, 3, 8, 0.95)`,3.4,0],[n?`rgba(255, 140, 120, 0.95)`:`rgba(205, 238, 255, 0.8)`,1.1,-1]]){e.strokeStyle=r,e.lineWidth=i,e.beginPath();for(let n of t.shape){e.moveTo(a,a);let t=n.x*.5+n.y*.15,r=n.y*.5-n.x*.15;e.lineTo(t+a,r+a),e.lineTo(n.x+a,n.y+a),e.moveTo(t+a,r+a),e.lineTo(t+n.y*.3+a,r-n.x*.3+a)}e.stroke()}e.restore()}function ll(e,t,n){let r=t.gust;if(!r)return;let{width:i,height:a}=t.setup,o=t.time,s=o<r.startAt?(o-r.warnAt)/(r.startAt-r.warnAt)*.5:o<r.endAt?1-(o-r.startAt)/(r.endAt-r.startAt)*.6:0;if(s<=0)return;let c=Math.cos(r.angle),l=Math.sin(r.angle);e.save(),e.lineCap=`round`,e.strokeStyle=`rgba(225, 245, 255, 1)`,e.lineWidth=1.4;let u=Math.hypot(i,a);for(let t=0;t<26;t++){let r=t*97.13,o=r*7.31%1*u-u/2,d=(n*.55+r%1)%1*u*1.4-u*.7,f=i/2+c*d-l*o,p=a/2+l*d+c*o,m=26+t%4*12;e.globalAlpha=s*(.18+t%3*.08),e.beginPath(),e.moveTo(f-c*m,p-l*m),e.lineTo(f,p),e.stroke()}e.restore()}function ul(e,t,n,r,i,a){e.save(),e.rotate(n+Math.PI/2),e.transform(1,0,r*.18,1,0,0),e.scale(1.5,1.5);let o=a?0:Math.sin(i*9);e.strokeStyle=`#e6eef6`,e.lineWidth=1.5,e.lineCap=`round`;for(let[t,n]of[[-4.5,o],[4.5,-o]])e.beginPath(),e.moveTo(t+n*1.2,-8+n*2),e.lineTo(t+n*2.2,9+n*2),e.stroke();e.fillStyle=t.coat[1];for(let t of[-1,1])e.beginPath(),e.ellipse(t*11,o*t*2.5,3.4,6,t*.35,0,Math.PI*2),e.fill();let s=e.createLinearGradient(-10,-8,10,8);s.addColorStop(0,t.coat[0]),s.addColorStop(1,t.coat[1]),e.fillStyle=s,e.beginPath(),e.ellipse(0,1,10,8,0,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(160, 230, 255, 0.55)`,e.lineWidth=1,e.beginPath(),e.ellipse(0,1,10,8,0,-2.6,-.6),e.stroke(),e.fillStyle=`#f2ede6`,e.beginPath(),e.arc(0,-2,5.6,0,Math.PI*2),e.fill(),e.fillStyle=t.hat,e.beginPath(),e.arc(0,-2.6,4.6,Math.PI*.9,Math.PI*2.1),e.fill(),e.beginPath(),e.arc(0,-3.6,2.2,0,Math.PI*2),e.fill(),e.strokeStyle=t.scarf,e.lineWidth=3,e.beginPath(),e.moveTo(-2,5),e.quadraticCurveTo(-6+Math.sin(i*12)*2,13,-3+Math.sin(i*9)*3,21),e.stroke(),e.restore()}function dl(e,t,n,r,i,a){let o=t.skater,s=t.time<o.fallenUntil;e.save(),e.translate(o.x,o.y),e.fillStyle=`rgba(0, 4, 10, 0.45)`,e.beginPath(),e.ellipse(4*r,6*r,17*r,12*r,0,0,Math.PI*2),e.fill(),ds(e,`glow`,0,0,11*r,i),s&&Math.floor(n*12)%2==0&&(e.globalAlpha=.6),e.scale(r,r);let c=s?(o.fallenUntil-t.time)*9:0;ul(e,a,o.heading+c,o.turning,n,s),e.restore()}var eu=`smycka.progress.v1`;function tu(){try{return globalThis.localStorage??null}catch{return null}}function nu(e){try{let t=tu()?.getItem(e);return t?JSON.parse(t):null}catch{return null}}function ru(e,t){let n=tu();if(!n)return!1;try{return n.setItem(e,JSON.stringify(t)),!0}catch{return!1}}var iu={title:`Frostloop`,tagline:`Close the loop. Keep the treasure.`,play:`Skate`,again:`Skate again`,upgrades:`Upgrades`,lakes:`Lakes`,album:`Album`,daily:`Daily`,settings:`Settings`,close:`Close`,back:`Back`,skater:`Skater`,hold:`Hold to turn`,holdLeft:`Hold left`,holdRight:`Hold right`,keysHint:`← → or A D to turn`,followHint:`Drag to steer`,followSub:`Hold on the coins to circle them`,mouseHint:`Click, then steer with the mouse`,mouseSub:`← → also turn`,stickHint:`Drag anywhere to steer`,runComplete:`Run complete`,dailyComplete:`Daily lake`,coinsEarned:`Coins earned`,loops:`Loops`,bestLoop:`Best loop`,breaks:`Breaks`,missions:`Missions`,missionDone:`Mission complete`,newLake:`New lake unlocked`,personalBest:`New best on this lake`,relicFound:`Relic for the album`,relicSurfaced:`A relic surfaced`,outfitUnlocked:`New outfit`,toNext:`{n} coins to {upgrade} {level}`,upgradeReady:`You can buy {upgrade} {level}`,allUpgrades:`Every upgrade bought`,doubleCoins:`Double coins`,continue:`Continue`,completeToUnlock:`Complete 2 missions on {lake}`,missionsOf:`{n} of 3 missions`,max:`Max`,level:`Level {n}`,paused:`Paused`,resume:`Resume`,quit:`End run`,control:`Steering`,controlFollow:`Follow`,controlStick:`Joystick`,controlOne:`One button`,controlHalves:`Two halves`,"controlHelp.follow":`The skater follows your finger or the mouse. Hold still on treasure and the skater circles it.`,"controlHelp.joystick":`Put your thumb down anywhere and drag: the skater skates where the stick points.`,"controlHelp.two-halves":`Hold the left or right side of the screen to turn that way.`,"controlHelp.one-button":`Hold anywhere to turn left, let go to skate straight.`,shake:`Screen shake`,sound:`Sound`,music:`Music`,musicToggle:`Music on or off`,circleIt:`Circle it`,reduceFlash:`Reduce flashing`,on:`On`,off:`Off`,iceCollapsed:`Ice cracked`,gust:`Gust`,wear:`Wear`,wearing:`Wearing`,outfitLake:`All missions on {lake}`,outfitAlbum:`Complete the album`,albumHint:`One frozen relic surfaces per run. Loop it to keep it. The full album earns the Gilded outfit.`,notFound:`Not found yet`,dailyTitle:`Daily lake`,dailyHint:`Same lake and twist for everyone today. Reach the target to keep your streak.`,dailyLocked:`Opens after your first lake`,dailyTarget:`Target {n} coins`,targetLabel:`Target`,bestLabel:`Today's best`,dailyDoneToday:`Done today`,dailyBest:`Today's best {n}`,dailyStreak:`{n}-day streak`,dailyDone:`Done today · +{n}`,dailyReward:`Reward {n} coins`,dailyNext:`Next lake in {h} h {m} min`,dailyPlay:`Skate the daily lake`,saveFailed:`This browser is not saving progress (private mode). Your coins last until you close the tab.`,"lake.pond":`Village Pond`,"lake.mountain":`Mountain Lake`,"lake.forest":`Pine Lake`,"lake.fjord":`Night Fjord`,"lake.glacier":`Glacier Bay`,"lake.canal":`Frozen Canal`,"lake.aurora":`Aurora Lake`,"lake.crater":`Star Crater`,"lakeDesc.pond":`Coins and crystals. Snowballs roll across your trail.`,"lakeDesc.mountain":`Thin ice: keep the cracks outside your loop.`,"lakeDesc.forest":`Snowdrifts slow you down. Amber is worth 4.`,"lakeDesc.fjord":`Golden fish glide under the ice. Mind the curling stone.`,"lakeDesc.glacier":`Gusts push you off your line. Crystals everywhere.`,"lakeDesc.canal":`Fishing holes trip you up. Pucks fly fast.`,"lakeDesc.aurora":`Aurora orbs drift across the ice, worth 5 each.`,"lakeDesc.crater":`Everything at once. The last lake.`,"upgrade.blade":`Blade`,"upgrade.blade.desc":`Longer trail for bigger loops`,"upgrade.speed":`Skates`,"upgrade.speed.desc":`Faster gliding`,"upgrade.stamina":`Stamina`,"upgrade.stamina.desc":`Longer runs`,"mission.bestLoop":`Catch {n} treasures in one loop`,"mission.runCoins":`Earn {n} coins in one run`,"mission.streak":`Close {n} loops in a row without a break`,"mission.loops":`Close {n} loops in one run`,"mission.cleanLoops":`Close {n} loops before your first break`,"mission.catch.gem":`Catch {n} crystals in one run`,"mission.catch.amber":`Catch {n} amber in one run`,"mission.catch.fish":`Catch {n} golden fish in one run`,"mission.catch.orb":`Catch {n} aurora orbs in one run`,"twist.goldRush":`Crystal rush`,"twist.longBlade":`Long blade`,"twist.swift":`Swift skates`,"twist.crowded":`Treasure field`,"twist.calm":`Calm ice`,"twistDesc.goldRush":`Far more crystals than usual.`,"twistDesc.longBlade":`Your trail is much longer today.`,"twistDesc.swift":`You skate faster today.`,"twistDesc.crowded":`More treasure on the ice at once.`,"twistDesc.calm":`Fewer hazards, no wind.`,"outfit.classic":`Classic`,"outfit.pine":`Pine`,"outfit.arctic":`Arctic`,"outfit.ember":`Ember`,"outfit.plum":`Plum`,"outfit.midnight":`Midnight`,"outfit.aurora":`Aurora`,"outfit.gilded":`Gilded`,"relic.key-round":`Cottage key`,"relic.bell":`Sleigh bell`,"relic.coffee":`Tin cup`,"relic.compass":`Brass compass`,"relic.tent":`Camp lantern`,"relic.mountain-snow":`Summit badge`,"relic.feather":`Owl feather`,"relic.leaf":`Silver leaf`,"relic.trees":`Carved pine`,"relic.anchor":`Ship anchor`,"relic.ship-wheel":`Helm wheel`,"relic.fish":`Golden lure`,"relic.telescope":`Spyglass`,"relic.snowflake":`Ice crystal`,"relic.gem":`Blue diamond`,"relic.lamp":`Street lamp`,"relic.watch":`Pocket watch`,"relic.bike":`Tin bicycle`,"relic.moon-star":`Moon charm`,"relic.sparkles":`Star dust`,"relic.orbit":`Orrery`,"relic.crown":`Ice crown`,"relic.medal":`Old medal`,"relic.hourglass":`Hourglass`},au={title:`Frostloop`,tagline:`Uzavři smyčku. Poklad je tvůj.`,play:`Bruslit`,again:`Znovu na led`,upgrades:`Vylepšení`,lakes:`Jezera`,album:`Album`,daily:`Denní`,settings:`Nastavení`,close:`Zavřít`,back:`Zpět`,skater:`Bruslař`,hold:`Drž a zatáčej`,holdLeft:`Drž vlevo`,holdRight:`Drž vpravo`,keysHint:`← → nebo A D zatáčí`,followHint:`Táhni prstem`,followSub:`Podrž prst na mincích a bruslař je objede`,mouseHint:`Klikni a řiď myší`,mouseSub:`Zatáčí i ← →`,stickHint:`Táhni kdekoli jako páčkou`,runComplete:`Jízda skončila`,dailyComplete:`Denní jezero`,coinsEarned:`Získané mince`,loops:`Smyčky`,bestLoop:`Nejlepší smyčka`,breaks:`Přetržení`,missions:`Mise`,missionDone:`Mise splněna`,newLake:`Nové jezero odemčeno`,personalBest:`Nový rekord na tomto jezeře`,relicFound:`Relikvie do alba`,relicSurfaced:`Vynořila se relikvie`,outfitUnlocked:`Nový oblek`,toNext:`Ještě {n} mincí na {upgrade} {level}`,upgradeReady:`Můžeš koupit {upgrade} {level}`,allUpgrades:`Všechna vylepšení koupená`,doubleCoins:`Dvojnásobek mincí`,continue:`Pokračovat`,completeToUnlock:`Splň 2 mise na jezeře {lake}`,missionsOf:`{n} ze 3 misí`,max:`Max`,level:`Úroveň {n}`,paused:`Pauza`,resume:`Pokračovat`,quit:`Ukončit jízdu`,control:`Řízení`,controlFollow:`Za prstem`,controlStick:`Páčka`,controlOne:`Jedno tlačítko`,controlHalves:`Dvě poloviny`,"controlHelp.follow":`Bruslař jede za prstem nebo za myší. Když prst podržíš na pokladu, bruslař ho objede.`,"controlHelp.joystick":`Polož palec kamkoli a táhni: bruslař jede tam, kam ukazuje páčka.`,"controlHelp.two-halves":`Drž levou nebo pravou stranu obrazovky a zatáčíš tím směrem.`,"controlHelp.one-button":`Drž kdekoli a zatáčíš doleva, pusť a jedeš rovně.`,shake:`Otřesy obrazovky`,sound:`Zvuk`,music:`Hudba`,musicToggle:`Zapnout nebo vypnout hudbu`,circleIt:`Objeď ji`,reduceFlash:`Omezit blikání`,on:`Zap.`,off:`Vyp.`,iceCollapsed:`Led praskl`,gust:`Poryv`,wear:`Obléct`,wearing:`Na sobě`,outfitLake:`Všechny mise na jezeře {lake}`,outfitAlbum:`Dokonči album`,albumHint:`V každé jízdě se vynoří jedna zamrzlá relikvie. Objeď ji a je tvoje. Celé album přinese zlatý oblek.`,notFound:`Zatím nenalezeno`,dailyTitle:`Denní jezero`,dailyHint:`Dnes pro všechny stejné jezero i zvláštnost. Dosáhni cíle a udržíš sérii.`,dailyLocked:`Otevře se po prvním jezeře`,dailyTarget:`Cíl {n} mincí`,targetLabel:`Cíl`,bestLabel:`Dnešní maximum`,dailyDoneToday:`Dnes splněno`,dailyBest:`Dnešní maximum {n}`,dailyStreak:`Série {n} dní`,dailyDone:`Dnes splněno · +{n}`,dailyReward:`Odměna {n} mincí`,dailyNext:`Další jezero za {h} h {m} min`,dailyPlay:`Bruslit na denním jezeře`,saveFailed:`Tento prohlížeč neukládá postup (anonymní režim). Mince vydrží, dokud kartu nezavřeš.`,"lake.pond":`Rybník u vsi`,"lake.mountain":`Horské jezero`,"lake.forest":`Borové jezero`,"lake.fjord":`Noční fjord`,"lake.glacier":`Ledovcová zátoka`,"lake.canal":`Zamrzlý kanál`,"lake.aurora":`Jezero polární záře`,"lake.crater":`Hvězdný kráter`,"lakeDesc.pond":`Mince a krystaly. Přes stopu se valí sněhové koule.`,"lakeDesc.mountain":`Tenký led: praskliny nech mimo smyčku.`,"lakeDesc.forest":`Závěje tě zpomalí. Jantar má hodnotu 4.`,"lakeDesc.fjord":`Pod ledem plují zlaté ryby. Pozor na curlingový kámen.`,"lakeDesc.glacier":`Poryvy větru tě vychýlí. Krystaly všude.`,"lakeDesc.canal":`Rybářské díry tě podrazí. Puky létají rychle.`,"lakeDesc.aurora":`Po ledu plují koule polární záře, každá za 5.`,"lakeDesc.crater":`Všechno najednou. Poslední jezero.`,"upgrade.blade":`Čepel`,"upgrade.blade.desc":`Delší stopa na větší smyčky`,"upgrade.speed":`Brusle`,"upgrade.speed.desc":`Rychlejší jízda`,"upgrade.stamina":`Výdrž`,"upgrade.stamina.desc":`Delší jízdy`,"mission.bestLoop":`Chyť {n} pokladů do jedné smyčky`,"mission.runCoins":`Získej {n} mincí v jedné jízdě`,"mission.streak":`Uzavři {n} {loopWord} za sebou bez přetržení`,"mission.loops":`Uzavři {n} {loopWord} v jedné jízdě`,"mission.cleanLoops":`Uzavři {n} {loopWord} před prvním přetržením`,"mission.catch.gem":`Chyť {n} krystalů v jedné jízdě`,"mission.catch.amber":`Chyť {n} jantarů v jedné jízdě`,"mission.catch.fish":`Chyť {n} zlaté ryby v jedné jízdě`,"mission.catch.orb":`Chyť {n} koule polární záře v jedné jízdě`,"twist.goldRush":`Krystalová horečka`,"twist.longBlade":`Dlouhá čepel`,"twist.swift":`Rychlé brusle`,"twist.crowded":`Pole pokladů`,"twist.calm":`Klidný led`,"twistDesc.goldRush":`Mnohem víc krystalů než obvykle.`,"twistDesc.longBlade":`Dnes máš mnohem delší stopu.`,"twistDesc.swift":`Dnes jezdíš rychleji.`,"twistDesc.crowded":`Na ledě je víc pokladů najednou.`,"twistDesc.calm":`Méně nebezpečí, žádný vítr.`,"outfit.classic":`Klasika`,"outfit.pine":`Borovice`,"outfit.arctic":`Arktida`,"outfit.ember":`Žhavé uhlí`,"outfit.plum":`Švestka`,"outfit.midnight":`Půlnoc`,"outfit.aurora":`Polární záře`,"outfit.gilded":`Zlatý`,"relic.key-round":`Klíč od chalupy`,"relic.bell":`Rolnička ze saní`,"relic.coffee":`Plecháček`,"relic.compass":`Mosazný kompas`,"relic.tent":`Táborová lucerna`,"relic.mountain-snow":`Odznak z vrcholu`,"relic.feather":`Soví pero`,"relic.leaf":`Stříbrný list`,"relic.trees":`Vyřezávaná borovice`,"relic.anchor":`Lodní kotva`,"relic.ship-wheel":`Kormidlo`,"relic.fish":`Zlatá třpytka`,"relic.telescope":`Dalekohled`,"relic.snowflake":`Ledový krystal`,"relic.gem":`Modrý diamant`,"relic.lamp":`Pouliční lampa`,"relic.watch":`Kapesní hodinky`,"relic.bike":`Plechové kolo`,"relic.moon-star":`Měsíční přívěsek`,"relic.sparkles":`Hvězdný prach`,"relic.orbit":`Planetárium`,"relic.crown":`Ledová koruna`,"relic.medal":`Stará medaile`,"relic.hourglass":`Přesýpací hodiny`},ou=iu,su=`en`;function E(e,t={}){let n=Number(t.n);return t={loopWord:n>=2&&n<=4?`smyčky`:`smyček`,...t},ou[e].replace(/\{(\w+)\}/g,(e,n)=>String(t[n]??``))}function D(e){return String(Math.round(e)).replace(/\B(?=(\d{3})+(?!\d))/g,` `)}var cu=`https://sdk.crazygames.com/crazygames-sdk-v3.js`,lu=18e4;function uu(){return new Promise((e,t)=>{let n=document.createElement(`script`);n.src=cu,n.onload=()=>e(),n.onerror=()=>t(Error(`CrazyGames SDK failed to load`)),document.head.append(n)})}var du={arrowUpCircle:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-circle-arrow-up"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="m16 12-4-4-4 4" />
  <path d="M12 16V8" />
</svg>
`,bookOpen:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-book-open"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 5v16" />
  <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />
</svg>
`,calendar:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-calendar"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M8 2v3" />
  <path d="M16 2v3" />
  <rect x="3" y="3" width="18" height="18" rx="2" />
  <path d="M3 9h18" />
</svg>
`,check:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-check"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20 6 9 17l-5-5" />
</svg>
`,circle:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-circle"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
</svg>
`,film:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-film"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <rect width="18" height="18" x="3" y="3" rx="2" />
  <path d="M7 3v18" />
  <path d="M3 7.5h4" />
  <path d="M3 12h18" />
  <path d="M3 16.5h4" />
  <path d="M17 3v18" />
  <path d="M17 7.5h4" />
  <path d="M17 16.5h4" />
</svg>
`,flame:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-flame"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />
</svg>
`,gauge:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-gauge"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="m12 14 4-4" />
  <path d="M3.34 19a10 10 0 1 1 17.32 0" />
</svg>
`,hand:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-hand"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" />
  <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" />
  <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" />
  <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
</svg>
`,hourglass:lo,joystick:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-joystick"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M21 17a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z" />
  <path d="M6 15v-2" />
  <path d="M12 15V9" />
  <circle cx="12" cy="6" r="3" />
</svg>
`,lock:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-lock"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
</svg>
`,map:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-map"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />
  <path d="M15 5.764v15" />
  <path d="M9 3.236v15" />
</svg>
`,mousePointer:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-mouse-pointer-click"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M14 4.1 12 6" />
  <path d="m5.1 8-2.9-.8" />
  <path d="m6 12-1.9 2" />
  <path d="M7.2 2.2 8 5.1" />
  <path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z" />
</svg>
`,music:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-music"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19" />
  <circle cx="18" cy="16" r="3" />
  <circle cx="6" cy="19" r="3" />
</svg>
`,pause:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-pause"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <rect x="14" y="3" width="5" height="18" rx="1" />
  <rect x="5" y="3" width="5" height="18" rx="1" />
</svg>
`,play:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-play"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
</svg>
`,ruler:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-ruler"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />
  <path d="m14.5 12.5 2-2" />
  <path d="m11.5 9.5 2-2" />
  <path d="m8.5 6.5 2-2" />
  <path d="m17.5 15.5 2-2" />
</svg>
`,settings:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-settings"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
  <circle cx="12" cy="12" r="3" />
</svg>
`,shirt:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-shirt"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23" />
</svg>
`,snowflake:co,star:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-star"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z" />
</svg>
`,target:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-target"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <circle cx="12" cy="12" r="6" />
  <circle cx="12" cy="12" r="2" />
</svg>
`,volumeX:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-volume-x"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" />
  <path d="m16.5 14.5 5-5" />
  <path d="m16.5 9.5 5 5" />
</svg>
`,wind:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-wind"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12.8 19.6A2 2 0 1 0 14 16H2" />
  <path d="M17.5 8a2.5 2.5 0 1 1 2 4H2" />
  <path d="M9.8 4.4A2 2 0 1 1 11 8H2" />
</svg>
`,x:`<!-- @license lucide-static v1.94.0 - ISC -->
<svg
  class="lucide lucide-x"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M18 6 6 18" />
  <path d="m6 6 12 12" />
</svg>
`};function O(e,t={},...n){let r=document.createElement(e);for(let[e,n]of Object.entries(t))r.setAttribute(e,n);for(let e of n)e&&r.append(e);return r}function k(e){let t=O(`span`,{class:`icon`,"aria-hidden":`true`});return t.innerHTML=du[e],t}function A(e,t,n,r={}){let i=O(`button`,{class:e,type:`button`,...r},...t);return i.addEventListener(`click`,n),i}function ed(){return O(`span`,{class:`coin-dot`,"aria-hidden":`true`})}function td(e,t){return O(`span`,{class:`pill`,"data-testid":t},ed(),D(e))}function j(e){return E(`lake.${e}`)}function nd(e){return E(`upgrade.${e}`)}function rd(e){return E(e.kind===`catch`?`mission.catch.${e.item}`:`mission.${e.kind}`,{n:e.target})}function M(e,t,...n){return O(`div`,{class:`scrim`},O(`div`,{class:`panel`,role:`dialog`,"aria-modal":`true`,"aria-label":e,"data-testid":t},...n))}function N(e,t,...n){return O(`div`,{class:`panel-head`},O(`h2`,{},e),...n,function(e){return A(`icon-btn`,[k(`x`)],e,{"aria-label":E(`close`),"data-testid":`close`})}(t))}function id(e){return O(`div`,{class:`track`,"aria-hidden":`true`},...u.map(t=>O(`i`,{class:`${rt(e,t.id)>=2?`done`:y(e,t.id)?`open`:``}${t.id===e.lake?` here`:``}`})))}function ad(e,t,n){let r=ot(e),i=r!==null&&r.cost<=e.coins,a=(e,t,n,r,i=!1,a)=>A(`tile`,[k(e),O(`span`,{},t),a?O(`small`,{},a):null,i?O(`b`,{class:`badge`,"aria-hidden":`true`}):null],n,{"data-testid":r});return O(`div`,{class:`title-screen`},O(`div`,{class:`title-top`},td(e.coins,`title-coins`),O(`div`,{class:`row`},A(`icon-btn`,[k(e.settings.music?`music`:`volumeX`)],n.toggleMusic,{"aria-label":E(`musicToggle`),"aria-pressed":String(e.settings.music),"data-testid":`music-toggle`}),A(`icon-btn`,[k(`settings`)],n.settings,{"aria-label":E(`settings`),"data-testid":`open-settings`}))),O(`div`,{class:`logo`},O(`h1`,{},`Frost`,O(`span`,{},`loop`)),O(`p`,{},E(`tagline`))),O(`div`,{class:`title-actions`},O(`div`,{class:`progress-line`},O(`span`,{},j(e.lake)),id(e)),A(`btn btn-primary`,[k(`play`),E(`play`),O(`small`,{},`· ${j(e.lake)}`)],n.play,{"data-testid":`play`}),O(`div`,{class:`tiles`},a(`arrowUpCircle`,E(`upgrades`),n.shop,`open-shop`,i),a(`map`,E(`lakes`),n.lakes,`open-lakes`),a(`bookOpen`,E(`album`),n.album,`open-album`,!1,`${e.relics.length}/${_.length}`),t.dailyOpen?a(`calendar`,E(`daily`),n.daily,`open-daily`,!t.dailyDoneToday,e.daily.streak>0?`${e.daily.streak}×`:void 0):null),t.saveFailed?O(`p`,{class:`note`},E(`saveFailed`)):null))}function od(e,t,n){let r=t?`+${e.reward}`:n===null?`0/${e.target}`:`${Math.min(n,e.target)}/${e.target}`;return O(`div`,{class:`mission${t?` done`:``}`},k(t?`check`:`target`),O(`span`,{},rd(e)),O(`span`,{class:`muted num`},r))}function sd(e,t,n){let r=t.progress,i=t.unlocked[t.unlocked.length-1],a=O(`span`,{"data-testid":`earned`},`0`),o=[];for(let e of t.completed){let t=ee(e);o.push(O(`div`,{class:`reward`},k(`check`),O(`span`,{},`${E(`missionDone`)}: ${rd(t)}`),O(`b`,{class:`num`},`+${t.reward}`)))}t.dailyDone&&o.push(O(`div`,{class:`reward`},k(`flame`),O(`span`,{},E(`dailyStreak`,{n:r.daily.streak})),O(`b`,{class:`num`},`+${t.bonus}`)));for(let e of t.newRelics)o.push(ld(e));for(let e of t.outfits)o.push(O(`div`,{class:`reward`},k(`shirt`),O(`span`,{},`${E(`outfitUnlocked`)}: ${E(`outfit.${e}`)}`)));for(let e of t.unlocked)o.push(O(`div`,{class:`banner`},k(`snowflake`),`${E(`newLake`)}: ${j(e)}`));let s=ot(r),c;if(s===null)c=O(`div`,{class:`hook`},E(`allUpgrades`));else{let e=r.upgrades[s.id]+2,t=r.coins>=s.cost,n=Math.min(1,r.coins/s.cost);c=O(`div`,{class:`hook${t?` ready`:``}`,"data-testid":`next-upgrade`},O(`span`,{},t?E(`upgradeReady`,{upgrade:nd(s.id),level:e}):E(`toNext`,{n:s.cost-r.coins,upgrade:nd(s.id),level:e})),O(`i`,{style:`--k:${n.toFixed(3)}`}))}let l=e.daily?null:O(`div`,{class:`list compact`},...g(e.lake).map(t=>od(t,r.missions.includes(t.id),dt(t.id,e)))),u=A(`btn btn-primary`,i?[k(`play`),j(i)]:[k(`play`),E(`again`)],n.again,{"data-testid":`again`}),d=A(`btn btn-secondary`,[k(`arrowUpCircle`),E(`upgrades`)],n.shop,{"data-testid":`results-shop`}),f=[O(`div`,{class:`row lead`},d,u)];if(n.doubleCoins&&e.coins>0){let t=n.doubleCoins,r=A(`btn btn-offer`,[k(`film`),E(`doubleCoins`)],async()=>{r.disabled=!0,await t()?(a.textContent=D(e.coins*2),r.remove()):r.disabled=!1},{"data-testid":`double-coins`});f=[O(`div`,{class:`row lead`},r,u),O(`div`,{class:`row lead`},d)]}let p=O(`div`,{class:`panel results`,role:`dialog`,"aria-modal":`true`,"aria-label":E(`runComplete`),"data-testid":`results`},N(e.daily?E(`dailyComplete`):E(`runComplete`),n.home),O(`div`,{class:`big-number`},ed(),a),O(`div`,{class:`muted center`},t.personalBest?O(`span`,{class:`best`},k(`star`),E(`personalBest`)):E(`coinsEarned`)),O(`div`,{class:`stats`},O(`div`,{class:`stat`},O(`b`,{},String(e.loops)),O(`span`,{},E(`loops`))),O(`div`,{class:`stat`},O(`b`,{},String(e.bestLoop)),O(`span`,{},E(`bestLoop`))),O(`div`,{class:`stat`},O(`b`,{},String(e.breaks+e.collapses)),O(`span`,{},E(`breaks`)))),...o,l,c,...f),m=[...p.querySelectorAll(`button`)];for(let e of m)e.disabled=!0;setTimeout(()=>{for(let e of m)e.disabled=!1},700);let h=performance.now(),te=Math.min(1200,300+e.coins*6),_=t=>{let n=Math.min(1,(t-h)/te);a.textContent=D(e.coins*(1-(1-n)**3)),n<1&&requestAnimationFrame(_)};return requestAnimationFrame(_),O(`div`,{class:`scrim`},p)}function cd(e){let t=O(`span`,{class:`glyph`,"aria-hidden":`true`});return t.innerHTML=uo[e]??``,t}function ld(e){return O(`div`,{class:`reward relic-found`},O(`span`,{class:`relic-tile found`},cd(e)),O(`span`,{},`${E(`relicFound`)}: ${E(`relic.${e}`)}`))}var ud={blade:`ruler`,speed:`gauge`,stamina:`hourglass`};function dd(e){let t=document.createElement(`canvas`),n=Math.min(2,devicePixelRatio||1);t.width=64*n,t.height=64*n,t.className=`outfit-preview`;let r=t.getContext(`2d`),i=v.find(t=>t.id===e);return r&&i&&(r.scale(n,n),r.translate(32,30),r.scale(1.2,1.2),ul(r,i,-Math.PI/2,0,.4,!1)),t}function ef(e,t,n){let r=O(`div`,{class:`segmented tabs`,role:`tablist`},A(``,[E(`upgrades`)],()=>n.tab(`upgrades`),{role:`tab`,"aria-selected":String(t===`upgrades`),"aria-pressed":String(t===`upgrades`),"data-testid":`tab-upgrades`}),A(``,[E(`skater`)],()=>n.tab(`skater`),{role:`tab`,"aria-selected":String(t===`skater`),"aria-pressed":String(t===`skater`),"data-testid":`tab-skater`})),i=O(`div`,{class:`list`},...f.map(t=>{let r=e.upgrades[t.id],i=at(e,t.id),a=O(`div`,{class:`pips`},...t.costs.map((e,t)=>O(`i`,{class:t<r?`on`:``}))),o=i===null?O(`span`,{class:`muted`},E(`max`)):A(`buy${e.coins>=i?` ready`:``}`,[ed(),D(i)],()=>n.buy(t.id),{"data-testid":`buy-${t.id}`,"aria-label":`${nd(t.id)} ${E(`level`,{n:r+2})}, ${i}`,...e.coins<i?{disabled:``}:{}});return O(`div`,{class:`card`},k(ud[t.id]),O(`div`,{},O(`h3`,{},nd(t.id)),O(`div`,{class:`muted`},E(`upgrade.${t.id}.desc`)),a),o)})),a=O(`div`,{class:`grid outfits`},...v.map(t=>{let r=e.outfits.includes(t.id),i=e.outfit===t.id,a=t.unlock,o,s=!0;return i?o=O(`span`,{class:`muted`},E(`wearing`)):r?o=O(`span`,{},E(`wear`)):`coins`in a?(o=O(`span`,{class:`price`},ed(),D(a.coins)),s=e.coins>=a.coins):(o=O(`span`,{class:`muted small`},k(`lock`),`lake`in a?E(`outfitLake`,{lake:j(a.lake)}):E(`outfitAlbum`)),s=st(e,t.id)),A(`outfit${i?` selected`:``}${r?``:` locked`}`,[dd(t.id),O(`b`,{},E(`outfit.${t.id}`)),o],()=>n.outfit(t.id),{"data-testid":`outfit-${t.id}`,...s&&!i?{}:{disabled:``}})}));return M(E(`upgrades`),`shop`,N(E(`upgrades`),n.close,td(e.coins,`shop-coins`)),r,t===`upgrades`?i:a)}function tf(e){let t=ns[e];return O(`span`,{class:`lake-thumb`,style:`--a:${t.top};--b:${t.bottom};--c:${t.accent}`,"aria-hidden":`true`})}function nf(e,t,n){return M(E(`lakes`),`lakes`,N(E(`lakes`),n),O(`div`,{class:`list`},...u.map((n,r)=>{let i=y(e,n.id),a=rt(e,n.id),o=[`lake-card`,e.lake===n.id?`selected`:``,i?``:`locked`].join(` `),s=i?O(`div`,{class:`lake-body`},O(`div`,{class:`muted`},E(`lakeDesc.${n.id}`)),O(`div`,{class:`list compact`},...g(n.id).map(t=>od(t,e.missions.includes(t.id),null)))):O(`div`,{class:`muted`},E(`completeToUnlock`,{lake:j(u[r-1].id)}));return A(o,[tf(n.id),O(`div`,{class:`lake-text`},O(`h3`,{},i?null:k(`lock`),`${r+1}. ${j(n.id)}`,i?O(`small`,{class:`muted`},E(`missionsOf`,{n:a})):null),s)],()=>{i&&t(n.id)},{"data-testid":`lake-${n.id}`,...i?{}:{"aria-disabled":`true`}})})))}function rf(e,t){return M(E(`album`),`album`,N(E(`album`),t,O(`span`,{class:`pill`},`${e.relics.length}/${_.length}`)),O(`p`,{class:`muted`},E(`albumHint`)),O(`div`,{class:`album`},...u.map(t=>O(`div`,{class:`album-row`},O(`span`,{class:`album-lake`},tf(t.id),j(t.id)),...te[t.id].map(t=>{let n=e.relics.includes(t);return O(`span`,{class:`relic-tile${n?` found`:``}`,title:E(n?`relic.${t}`:`notFound`),"aria-label":E(n?`relic.${t}`:`notFound`),role:`img`},n?cd(t):k(`snowflake`))})))))}function af(e,t,n,r){let i=e.daily,a=i.lastDone===t.day,o=i.day===t.day?i.best:0,s=Math.floor(n/36e5),c=Math.floor(n%36e5/6e4);return M(E(`dailyTitle`),`daily`,N(E(`dailyTitle`),r.close,i.streak>0?O(`span`,{class:`pill streak-pill`},k(`flame`),E(`dailyStreak`,{n:i.streak})):null),O(`div`,{class:`daily-card`},tf(t.lake),O(`div`,{},O(`h3`,{},j(t.lake)),O(`div`,{class:`twist`},k(`star`),O(`b`,{},E(`twist.${t.twist}`)),O(`span`,{class:`muted`},E(`twistDesc.${t.twist}`))))),O(`div`,{class:`stats`},O(`div`,{class:`stat`},O(`b`,{},D(t.target)),O(`span`,{},E(`targetLabel`))),O(`div`,{class:`stat`},O(`b`,{},D(o)),O(`span`,{},E(`bestLabel`)))),O(`p`,{class:`muted`},E(`dailyHint`)),O(`p`,{class:`muted small`},a?E(`dailyDoneToday`):E(`dailyReward`,{n:tt(i.lastDone===et(t.day)?i.streak+1:1)}),` · `,E(`dailyNext`,{h:s,m:c})),A(`btn btn-primary`,[k(`play`),E(`dailyPlay`)],r.play,{"data-testid":`daily-play`}))}function of(e,t,n){let r=(e,t,n)=>O(`div`,{class:`segmented`,role:`group`},...t.map(([t,r])=>A(``,[r],()=>n(t),{"aria-pressed":String(t===e),"data-testid":`opt-${t}`}))),i=(e,t)=>r(e?`on`:`off`,[[`on`,E(`on`)],[`off`,E(`off`)]],e=>t(e===`on`)),a=O(`input`,{type:`range`,min:`0`,max:`100`,value:String(Math.round(e.shake*100)),"aria-label":E(`shake`)});return a.addEventListener(`change`,()=>t({...e,shake:Number(a.value)/100})),M(E(`settings`),`settings`,N(E(`settings`),n),O(`div`,{class:`setting`},O(`span`,{},E(`control`))),O(`div`,{class:`segmented controls`},...[[`follow`,E(`controlFollow`)],[`joystick`,E(`controlStick`)],[`two-halves`,E(`controlHalves`)],[`one-button`,E(`controlOne`)]].map(([n,r])=>A(``,[r],()=>t({...e,control:n}),{"aria-pressed":String(n===e.control),"data-testid":`opt-${n}`}))),O(`p`,{class:`muted small`},E(`controlHelp.${e.control}`)),O(`div`,{class:`setting`},O(`span`,{},E(`music`)),i(e.music,n=>t({...e,music:n}))),O(`div`,{class:`setting`},O(`span`,{},E(`sound`)),i(e.sound,n=>t({...e,sound:n}))),O(`div`,{class:`setting`},O(`span`,{},E(`shake`)),a),O(`div`,{class:`setting`},O(`span`,{},E(`reduceFlash`)),i(e.reduceFlash,n=>t({...e,reduceFlash:n}))))}function sf(e,t){return M(E(`paused`),`pause-menu`,N(E(`paused`),e),O(`div`,{class:`row lead`},A(`btn btn-secondary`,[E(`quit`)],t,{"data-testid":`quit`}),A(`btn btn-primary`,[k(`play`),E(`resume`)],e,{"data-testid":`resume`})))}function cf(e,t){return e===`follow`?t?O(`div`,{class:`hold-hint stacked`},k(`mousePointer`),O(`span`,{},O(`b`,{},E(`mouseHint`)),O(`small`,{},E(`mouseSub`)))):O(`div`,{class:`hold-hint stacked`},k(`hand`),O(`span`,{},O(`b`,{},E(`followHint`)),O(`small`,{},E(`followSub`)))):t?O(`div`,{class:`key-hint`},E(e===`one-button`?`hold`:`keysHint`)):e===`joystick`?O(`div`,{class:`hold-hint`},k(`joystick`),E(`stickHint`)):e===`two-halves`?O(`div`,{class:`halves`},O(`div`,{},O(`span`,{},`←`),E(`holdLeft`)),O(`div`,{},E(`holdRight`),O(`span`,{},`→`))):O(`div`,{class:`hold-hint`},k(`hand`),E(`hold`))}var P=document.querySelector(`#game`),lf=P.getContext(`2d`),uf=document.querySelector(`#stage`),df=document.querySelector(`#hud`),F=document.querySelector(`#hint`),ep=document.querySelector(`#screen`),tp=document.querySelector(`#stick`),np=tp.querySelector(`span`),I=function(e){let t=null,n=!1,r=0,i=[],a=()=>t!==null&&(t.environment===`crazygames`||t.environment===`local`),o=(e,n)=>new Promise(r=>{if(!a()||!t){r(!1);return}let i=!1;t.ad.requestAd(e,{adStarted:()=>{i=!0,n.started()},adFinished:()=>{i&&n.ended(),r(!0)},adError:()=>{i&&n.ended(),r(!1)}})});return{name:`crazygames`,adsEnabled:e,async init(){try{r=Date.now(),await uu(),t=window.CrazyGames?.SDK??null,await t?.init(),t?.game.addSettingsChangeListener(e=>{for(let t of i)t(e.muteAudio===!0)})}catch{t=null}},locale:()=>a()?t?.user.systemInfo?.locale??null:null,device:()=>{let e=a()?t?.user.systemInfo?.device?.type:void 0;return e===`desktop`||e===`tablet`||e===`mobile`?e:null},forcedMute:()=>a()?t?.game.settings.muteAudio===!0:!1,onForcedMuteChange:e=>{i.push(e)},loadingStop:()=>{a()&&t?.game.loadingStop()},gameplayStart:()=>{!n&&a()&&(n=!0,t?.game.gameplayStart())},gameplayStop:()=>{n&&a()&&(n=!1,t?.game.gameplayStop())},happytime:()=>{a()&&t?.game.happytime()},async midgame(e){Date.now()-r<lu||(r=Date.now(),await o(`midgame`,e))},rewarded:e=>o(`rewarded`,e)}}(!0),L=new i,R=new so,rp=new ac(document.querySelector(`#ice-layer`)),z=matchMedia(`(prefers-reduced-motion: reduce)`),ip=[1,.8,.65,.5],ap=0,op=1/60,sp=0,B=function(){let e=nu(eu);return e===null?nt():rn(e)}(),cp=!1,V=`title`,H=dm(),U=null,lp=re(),W=um(H),up=0,dp=!1,em=!1,tm=!1,nm=!1,rm=performance.now(),im={left:!1,right:!1},G=new Map,K=null,am=!1,q=new Set;eh(B.settings);function om(){return innerWidth<700?64:70}function sm(){let e=innerWidth-20,t=(innerHeight-om()-10)/e;return t>=1?{width:500,height:Math.round(Math.min(960,500*t))}:{width:Math.round(Math.min(960,500/t)),height:500}}function cm(e,t){return t>=e}function lm(e){ap>=ip.length-1||(op=op*.97+e*.03,++sp>90&&op>1/55&&(sp=0,op=1/60,ap++,W=um(H)))}function um(e){let t=Math.min(2,devicePixelRatio||1)*ip[ap],n=V===`title`?0:om(),r=V===`title`?innerWidth:innerWidth-20,i=V===`title`?innerHeight:innerHeight-n-10,a=V===`title`?Math.max(r/e.setup.width,i/e.setup.height):Math.min(r/e.setup.width,i/e.setup.height);return P.width=Math.round(innerWidth*t),P.height=Math.round(innerHeight*t),{scale:a,dpr:t,width:innerWidth,height:innerHeight,offsetX:(innerWidth-e.setup.width*a)/2,offsetY:n+(i-e.setup.height*a)/2,itemScale:a<.9?1.3:1}}function dm(){let{width:e,height:t}=sm(),n=lt({...B,runsPlayed:3},e,t,1+Math.floor(Math.random()*1e6)),r=ii({...n,duration:1e9,relic:null,lake:{...n.lake,hazards:[],wind:null}});return r.started=!0,r}function eh(e){L.enabled=e.sound,L.music=e.music,R.shakeStrength=z.matches?0:e.shake,R.reduceFlash=e.reduceFlash||z.matches,R.reduceMotion=z.matches}function J(e){B=e,function(e){return ru(eu,e)}(B)||(cp=!0)}function th(){return function(e,t){let n=ue(e),r=oe(n),i=t.length>0?t:[`pond`],a=i[Math.floor(r()*i.length)];return{day:e,lake:a,twist:se[Math.floor(r()*se.length)],target:ce[a],seed:n}}(le(Date.now()),function(e){return u.filter(t=>y(e,t.id)).map(e=>e.id)}(B))}var nh={started:()=>L.silence(`ad`,!0),ended:()=>L.silence(`ad`,!1)};function Y(e){ep.replaceChildren(...e?[e]:[]);let t=e?.querySelector(`[data-testid="play"]`)??e?.querySelector(`[data-testid="again"]`)??e?.querySelector(`button`);e&&t&&document.activeElement!==t&&!(`ontouchstart`in window)&&t.focus({preventScroll:!0})}function X(){V=`title`,I.gameplayStop(),df.hidden=!0,F.hidden=!0,U=null,H=dm(),lp=re(),W=um(H),R.flyers=[];let e=th();Y(ad(B,{dailyOpen:rt(B,`pond`)>=2,dailyDoneToday:B.daily.lastDone===e.day,saveFailed:cp},{play:()=>sh(null),shop:()=>rh(`upgrades`,X),lakes:ih,album:()=>Y(rf(B,X)),daily:ah,settings:()=>oh(X),toggleMusic:()=>{L.unlock();let e={...B.settings,music:!B.settings.music};J({...B,settings:e}),eh(e),X()}}))}function rh(e,t){Y(ef(B,e,{buy:n=>{let r=function(e,t){let n=at(e,t);return n===null||e.coins<n?null:{...e,coins:e.coins-n,upgrades:{...e.upgrades,[t]:e.upgrades[t]+1}}}(B,n);r&&(J(r),L.buy(),rh(e,t))},outfit:n=>{let r=ct(B,n);r&&(B.outfits.includes(n)?L.tap():L.buy(),J(r),rh(e,t))},tab:e=>{L.tap(),rh(e,t)},close:t}))}function ih(){Y(nf(B,e=>{J({...B,lake:e}),L.tap(),X()},X))}function ah(){let e=th(),t=Date.parse(`${e.day}T00:00:00Z`)+864e5;Y(af(B,e,t-Date.now(),{play:()=>sh(e),close:X}))}function oh(e){Y(of(B.settings,t=>{J({...B,settings:t}),eh(t),oh(e)},e))}function sh(e){L.unlock(),U=e;let{width:t,height:n}=sm();V=`run`,H=ii(lt(B,t,n,Math.floor(Math.random()*2**31),e)),W=um(H),R.flyers=[],R.particles=[],tm=dp=!1,em=B.runsPlayed<2,Y(null),og(),F.hidden=!1,F.replaceChildren(cf(B.settings.control,function(){let e=I.device();return e?e===`desktop`:nm||matchMedia(`(pointer: fine)`).matches}())),am=!1,s_()}async function ch(e){I.adsEnabled&&B.runsPlayed>=3&&(Y(null),await I.midgame(nh)),sh(e)}function lh(){if(I.gameplayStart(),em)return;let e=H;setTimeout(()=>{H===e&&V===`run`&&F.replaceChildren()},1200)}function uh(){V===`run`&&(V=`paused`,I.gameplayStop(),s_(),Y(sf(()=>{Y(null),V=`run`,rm=performance.now(),H.started&&I.gameplayStart()},()=>{Y(null),dh()})))}function dh(){I.gameplayStop();let e=ut(H,U),t=U,n=en(B,e);J(n.progress),(n.completed.length>0||n.dailyDone)&&L.mission(),n.newRelics.length>0&&L.relicCaught(),n.unlocked.length>0&&I.happytime(),V=`results`,df.hidden=!0,F.hidden=!0,Y(sd(e,n,{again:()=>void ch(t),shop:()=>rh(`upgrades`,X),home:X,doubleCoins:I.adsEnabled?async()=>{let t=await I.rewarded(nh);return t&&J(function(e,t){return{...e,coins:e.coins+t.coins}}(B,e)),t}:void 0}))}var Z,eg,tg,ng,rg,ig,Q,ag=0;function og(){df.hidden=!1,ag=0,eg=document.createElement(`span`),eg.textContent=`0`,Z=document.createElement(`div`),Z.className=`pill`,Z.dataset.testid=`hud-coins`;let e=document.createElement(`span`);e.className=`coin-dot`,Z.append(e,eg),tg=document.createElement(`div`),tg.className=`pill timer`,ng=document.createElement(`span`),ng.className=`num`,rg=document.createElement(`span`),rg.className=`timer-bar`,ig=document.createElement(`span`),ig.className=`streak`,tg.append(ng,ig,rg);let t=document.createElement(`button`);t.className=`pill hud-button icon`,t.setAttribute(`aria-label`,E(`paused`)),t.dataset.testid=`pause`,t.innerHTML=du.pause,t.addEventListener(`pointerdown`,e=>e.stopPropagation()),t.addEventListener(`click`,uh),Q=function(){let e=O(`span`,{}),t=O(`b`,{class:`num`}),n=O(`div`,{class:`pill mission-chip`,"data-testid":`mission-chip`},k(`target`),e,t);return{node:n,update:(r,i,a)=>{e.textContent!==r&&(e.textContent=r),t.textContent!==i&&(t.textContent=i),n.classList.toggle(`done`,a)}}}(),sg.clear(),lg=0,df.replaceChildren(Z,tg,t,Q.node)}var sg=new Map;function cg(e,t){sg.get(e)!==t&&(sg.set(e,t),e.textContent=t)}var lg=0;function ug(){let e=Math.max(0,H.setup.duration-H.time),t=Math.ceil(e);if(cg(ng,`${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)}`),rg.style.transform=`scaleX(${(e/H.setup.duration).toFixed(3)})`,tg.classList.toggle(`low`,e<5),cg(ig,H.streak>=2?`· ×${H.streak}`:``),ig.style.color=nc(H.streak),cg(eg,D(ag)),lg++%6!=0)return;if(U){Q.update(E(`dailyTarget`,{n:U.target}),`${D(Math.min(H.coins,U.target))}/${D(U.target)}`,H.coins>=U.target);return}let n=ut(H),r=g(H.setup.lake.id).find(e=>!B.missions.includes(e.id));if(!r){Q.node.hidden=!0;return}Q.node.hidden=!1;let i=dt(r.id,n);Q.update(rd(r),`${Math.min(i,r.target)}/${r.target}`,i>=r.target)}function dg(){let e=Z?.getBoundingClientRect(),t=e?e.left+22:30,n=e?e.top+e.height/2:30;return{x:(t-W.offsetX)/W.scale,y:(n-W.offsetY)/W.scale}}function e_(e){navigator.vibrate&&navigator.vibrate(e)}function t_(e){let t=V===`run`;for(let n of e)switch(n.type){case`loop`:{let e=n.multiplier>=3;R.flash(n.polygon,`gold`,e?.7:.5),R.ring(n.centre,10,90+n.multiplier*20,`#ffe08a`,.55,4),e&&R.ring(n.centre,20,150+n.multiplier*20,`#fff2c0`,.8,2),R.burst(n.centre,14+n.multiplier*6,`#fff2c0`,260,`spark`,2.6),R.addTrauma(.18+n.multiplier*.09),e&&!R.reduceMotion&&(R.hitStop=.06);let r=dg();n.items.forEach((e,t)=>{R.burst(e,3,`#ffe9a8`,90,`spark`,1.6),R.flyers.push({kind:e.kind,from:{x:e.x,y:e.y},to:r,t:0,delay:.08+t*.03,duration:.55,arrived:!1})}),R.popup({x:n.centre.x,y:n.centre.y+8},`+${n.gained}`,26,`#fff6d6`,.05),n.multiplier>1&&R.popup({x:n.centre.x,y:n.centre.y-24},`×${n.multiplier}`,22+n.multiplier*6,n.multiplier>=5?`#ffd86b`:n.multiplier>=3?`#ffe9a8`:`#bff3ff`,0,1.1),L.collect(n.items.length,n.multiplier),t&&(e_(e?[18,30,24]:12),n.multiplier>=5&&I.happytime(),dp||(dp=!0,F.replaceChildren()));break}case`emptyLoop`:R.flash(n.polygon,`empty`,.3),L.emptyLoop();break;case`collapse`:R.flash(n.polygon,`water`,1.1),R.ring(n.centre,6,70,`#9fd8ff`,.8,2),R.ring(n.centre,6,110,`#9fd8ff`,1.1,1.5);for(let e of n.items)R.burst(e,4,`#bfe6ff`,40,`bubble`,1.6);R.popup(n.centre,E(`iceCollapsed`),18,`#cfe9ff`,0,1.2),R.addTrauma(.45),L.collapse(),t&&e_([40,40,40]);break;case`trailBreak`:R.shatter(n.trail,nc(H.streak)),R.burst(n.at,10,`#e8f6ff`,140,`snow`,2),R.addTrauma(.22),L.shatter(),t&&e_(20);break;case`fall`:R.burst(n.at,18,n.cause===`hole`?`#9fd8ff`:`#e8f6ff`,160,n.cause===`hole`?`bubble`:`snow`,2.4),R.addTrauma(.35),L.fall();break;case`nearMiss`:R.burst(n.at,6,`#bff3ff`,120,`spark`,1.8),L.nearMiss();break;case`wall`:R.burst(n.at,6,`#e8f6ff`,90,`snow`,1.6);break;case`hazardIn`:R.ring(n.hazard,4,40,`#ffffff`,.6,2);break;case`relicIn`:R.ring(n.item,10,120,`#ffd58a`,1.2,2),R.ring(n.item,10,80,`#ffd58a`,.9,3),t&&(R.popup({x:n.item.x,y:n.item.y-36},E(`relicSurfaced`),15,`#ffe9b8`,0,1.6),L.relicIn());break;case`gustWarn`:t&&(R.popup({x:H.skater.x,y:H.skater.y-40},E(`gust`),16,`#e6f6ff`,0,1),L.gust());break;case`passOver`:R.ring(n.item,26,58,`#bff3ff`,.9,2,!0),t&&B.runsPlayed<2&&!dp&&R.popup({x:n.item.x,y:n.item.y-30},E(`circleIt`),15,`#dff6ff`,0,1.1),L.tick();break;case`spawn`:break;case`end`:t&&(V=`ending`,up=.9,s_(),I.gameplayStop(),L.end())}}var n_=12,r_=48;function i_(e,t){return{x:(e-W.offsetX)/W.scale,y:(t-W.offsetY)/W.scale}}function a_(){let e=null;for(let t of G.values())(!e||t.downAt>e.downAt)&&(e=t);return e}function $(){let e=B.settings.control,t=q.has(`ArrowLeft`)||q.has(`KeyA`),n=q.has(`ArrowRight`)||q.has(`KeyD`);if(e===`one-button`)t=q.size>0||G.size>0,n=!1;else if(e===`two-halves`)for(let e of G.values())e.startX<innerWidth/2?t=!0:n=!0;let r={left:t,right:n},i=a_();e===`follow`?(r.coast=!0,i?r.target=i_(i.x,i.y):K&&am&&(r.target=i_(K.x,K.y))):e===`joystick`&&(r.coast=!0,i&&Math.hypot(i.x-i.startX,i.y-i.startY)>=n_&&(r.aim=Math.atan2(i.y-i.startY,i.x-i.startX))),im=r,o_(e===`joystick`?i:null)}function o_(e){if(tp.hidden=!e,!e)return;let t=e.x-e.startX,n=e.y-e.startY,r=Math.min(1,r_/Math.max(1,Math.hypot(t,n)));tp.style.transform=`translate(${e.startX}px, ${e.startY}px)`,np.style.transform=`translate(${t*r}px, ${n*r}px)`}function s_(){G.clear(),q.clear(),$()}P.addEventListener(`pointerdown`,e=>{V===`run`&&(e.preventDefault(),e.pointerType===`mouse`&&B.settings.control===`follow`?(K={x:e.clientX,y:e.clientY},am=!0,$()):(P.setPointerCapture(e.pointerId),G.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,downAt:performance.now()}),$()))}),P.addEventListener(`pointermove`,e=>{let t=G.get(e.pointerId);if(t)t.x=e.clientX,t.y=e.clientY;else if(e.pointerType===`mouse`)K={x:e.clientX,y:e.clientY};else return;$()}),P.addEventListener(`pointerleave`,e=>{e.pointerType===`mouse`&&(K=null,$())});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])P.addEventListener(e,e=>{G.delete(e.pointerId)&&$()});P.addEventListener(`contextmenu`,e=>e.preventDefault());var c_=e=>e.target instanceof Element&&e.target.closest(`.panel`)!==null;addEventListener(`touchmove`,e=>c_(e)||e.preventDefault(),{passive:!1}),addEventListener(`wheel`,e=>c_(e)||e.preventDefault(),{passive:!1});var l_=new Set([`Space`,`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`,`KeyA`,`KeyD`,`Enter`]);addEventListener(`keydown`,e=>{e.code===`Escape`||e.code===`KeyP`?V===`run`&&uh():V!==`run`||!l_.has(e.code)?[`Space`,`ArrowUp`,`ArrowDown`].includes(e.code)&&e.target===document.body&&e.preventDefault():(e.preventDefault(),nm||(nm=!0,!H.started&&!I.device()&&F.replaceChildren(cf(B.settings.control,!0))),q.add(e.code),am=!1,$())}),addEventListener(`keyup`,e=>{q.delete(e.code),$()}),addEventListener(`blur`,()=>{s_(),uh()}),document.addEventListener(`visibilitychange`,()=>{document.hidden?(uh(),L.suspend()):L.resume()}),addEventListener(`pointerdown`,()=>L.unlock()),addEventListener(`touchend`,()=>L.unlock()),addEventListener(`keydown`,()=>L.unlock(),{once:!0}),z.addEventListener(`change`,()=>eh(B.settings)),addEventListener(`resize`,()=>{if(V===`title`)H=dm(),lp=re();else{let e=sm();cm(e.width,e.height)!==cm(H.setup.width,H.setup.height)&&(io(H),uh())}W=um(H)});var u_=0;function d_(e){let t=Math.min(.1,(e-rm)/1e3);rm=e,(V===`run`||V===`title`)&&lm(t),(V===`run`||V===`title`)&&(R.hitStop<=0&&t_(ai(H,t,V===`title`?()=>ae(H,lp,`two-halves`):()=>im)),V===`run`&&H.started&&!tm&&(tm=!0,lh()),L.intensity=+(V===`run`&&H.streak>=2)),V===`ending`&&(up-=t)<=0&&dh();let n=H.skater;u_+=t,Math.abs(n.turning)>.2&&H.time>=n.fallenUntil&&u_>.03&&(V===`run`||V===`title`)&&(u_=0,R.spray(n,n.heading,-Math.sign(n.turning))),L.skate(V===`run`,Math.abs(n.turning)>.2),R.update(t);let r=R.collectArrivals().length;if(r>0){let e=H.coins-ag;ag+=Math.ceil(e*r/(R.flyers.length+r)),Z?.classList.remove(`bump`),Z?.offsetWidth,Z?.classList.add(`bump`)}R.flyers.length===0&&(ag=H.coins),(V===`run`||V===`ending`||V===`paused`)&&ug();let i=R.shake();uf.style.transform=i.x||i.y?`translate(${i.x.toFixed(1)}px, ${i.y.toFixed(1)}px) rotate(${i.roll.toFixed(4)}rad)`:``,rp.draw(lf,H,W,R,e/1e3,{outfit:ne(B.outfit),guide:V===`title`||B.runsPlayed>0||U?`none`:B.settings.control===`follow`?`follow`:`hold`,target:V===`run`&&im.target?im.target:null,reduceMotion:z.matches}),requestAnimationFrame(d_)}(async function(){await I.init(),function(e){let t=e??globalThis.navigator?.language??`en`;su=/^cs\b/i.test(t)?`cs`:`en`,ou=su===`cs`?au:iu,document.documentElement.lang=su}(I.locale()),L.silence(`portal`,I.forcedMute()),I.onForcedMuteChange(e=>L.silence(`portal`,e)),X(),I.loadingStop(),requestAnimationFrame(d_)})();