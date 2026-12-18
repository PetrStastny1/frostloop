(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=60/84,t=[[45,64,67,71,72,76],[41,64,65,69,72,76],[48,62,64,67,72,74],[43,62,64,67,71,74]],n=[1,3,2,4,3,5,4,2],r=e=>440*2**((e-69)/12),i=class{enabled=!0;ctx=null;master=null;scrape=null;musicBus=null;musicOn=!0;nextEighth=0;eighth=0;intensity=0;silencedBy=new Set;silence(e,t){t?this.silencedBy.add(e):this.silencedBy.delete(e),this.ctx&&this.master&&this.master.gain.setTargetAtTime(this.silencedBy.size?0:.55,this.ctx.currentTime,.03)}unlock(){if(this.ctx){this.ctx.resume();return}this.ctx=new AudioContext,this.master=this.ctx.createGain(),this.master.gain.value=this.silencedBy.size?0:.55;let e=this.ctx.createDynamicsCompressor();this.master.connect(e).connect(this.ctx.destination),this.startScrape(),this.musicBus=this.ctx.createGain(),this.musicBus.gain.value=+!!this.musicOn;let t=this.ctx.createBiquadFilter();t.type=`lowpass`,t.frequency.value=3200,this.musicBus.connect(t).connect(this.master),this.nextEighth=this.ctx.currentTime+.1,setInterval(()=>this.scheduleMusic(),60)}get music(){return this.musicOn}set music(e){this.musicOn=e,this.ctx&&this.musicBus&&this.musicBus.gain.setTargetAtTime(+!!e,this.ctx.currentTime,.15)}suspend(){this.ctx?.suspend()}resume(){this.ctx?.resume()}scheduleMusic(){let t=this.ctx;if(t&&t.state===`running`)for(this.nextEighth<t.currentTime&&(this.nextEighth=t.currentTime+.05);this.nextEighth<t.currentTime+.3;)this.musicOn&&this.playEighth(this.eighth,this.nextEighth),this.eighth+=1,this.nextEighth+=e/2}playEighth(i,a){let o=t[Math.floor(i/8)%t.length],s=i%8;if(s===0){for(let t of o.slice(1,4))this.musicNote(r(t),a,e*4,.018,`triangle`,.6);this.musicNote(r(o[0]),a,e*1.8,.09,`sine`,.02)}s===4&&this.musicNote(r(o[0]),a,e*1.6,.06,`sine`,.02),this.musicNote(r(o[n[s]]+12),a,e*.9,s%2==0?.03:.02,`sine`,.005),this.intensity>0&&this.musicNote(r(o[n[(s+3)%8]]+24),a+e/4,e*.5,.012,`triangle`,.005)}musicNote(e,t,n,r,i,a){let o=this.ctx;if(!o||!this.musicBus)return;let s=o.createOscillator(),c=o.createGain();s.type=i,s.frequency.value=e,c.gain.setValueAtTime(0,t),c.gain.linearRampToValueAtTime(r,t+a),c.gain.exponentialRampToValueAtTime(1e-4,t+n),s.connect(c).connect(this.musicBus),s.start(t),s.stop(t+n+.05)}startScrape(){let e=this.ctx;if(!e||!this.master)return;let t=e.createBuffer(1,e.sampleRate*2,e.sampleRate),n=t.getChannelData(0);for(let e=0;e<n.length;e++)n[e]=Math.random()*2-1;let r=e.createBufferSource();r.buffer=t,r.loop=!0;let i=e.createBiquadFilter();i.type=`bandpass`,i.frequency.value=2400,i.Q.value=.8;let a=e.createGain();a.gain.value=0,r.connect(i).connect(a).connect(this.master),r.start(),this.scrape={gain:a,filter:i}}skate(e,t){if(!this.ctx||!this.scrape)return;let n=this.ctx.currentTime,r=!this.enabled||!e?0:t?.09:.035;this.scrape.gain.gain.setTargetAtTime(r,n,.06),this.scrape.filter.frequency.setTargetAtTime(t?3600:2200,n,.08)}tone(e,t,n,r,i=`sine`){let a=this.ctx;if(!a||!this.master||!this.enabled)return;let o=a.currentTime+t,s=a.createOscillator(),c=a.createGain();s.type=i,s.frequency.setValueAtTime(e,o),c.gain.setValueAtTime(0,o),c.gain.linearRampToValueAtTime(r,o+.005),c.gain.exponentialRampToValueAtTime(1e-4,o+n),s.connect(c).connect(this.master),s.start(o),s.stop(o+n+.02)}noise(e,t,n,r,i=1){let a=this.ctx;if(!a||!this.master||!this.enabled)return;let o=a.currentTime+e,s=a.createBuffer(1,Math.ceil(a.sampleRate*t),a.sampleRate),c=s.getChannelData(0);for(let e=0;e<c.length;e++)c[e]=(Math.random()*2-1)*(1-e/c.length)**2;let l=a.createBufferSource();l.buffer=s;let u=a.createBiquadFilter();u.type=`bandpass`,u.frequency.value=r,u.Q.value=i;let d=a.createGain();d.gain.value=n,l.connect(u).connect(d).connect(this.master),l.start(o)}collect(e,t){let n=[0,2,4,7,9];for(let t=0;t<Math.min(e,14);t++){let e=880*2**((n[t%5]+12*Math.floor(t/5))/12);this.tone(e,.09+t*.035,.32,.14,`triangle`),this.tone(e*2,.09+t*.035,.18,.04,`sine`)}this.tone(220,0,.35,.18+t*.03,`sine`),this.tone(330,0,.28,.08,`triangle`),t>=3&&[523.25,659.25,783.99,1046.5].forEach((t,n)=>this.tone(t,.12+Math.min(e,14)*.035+n*.03,.7,.07,`triangle`))}emptyLoop(){this.tone(392,0,.18,.06,`triangle`)}shatter(){this.noise(0,.35,.5,5200,.7);for(let e=0;e<6;e++)this.tone(2400+Math.random()*2600,e*.03,.12,.05,`square`)}collapse(){this.noise(0,.6,.7,380,.6),this.tone(110,0,.5,.25,`sine`),this.tone(82,.08,.6,.2,`sine`)}fall(){this.noise(0,.25,.6,900,.5),this.tone(160,0,.3,.2,`sine`)}nearMiss(){this.noise(0,.18,.25,1800,2)}tap(){this.tone(1200,0,.06,.05,`sine`)}buy(){[659.25,880,1318.5].forEach((e,t)=>this.tone(e,t*.06,.3,.1,`triangle`))}end(){[783.99,659.25,523.25].forEach((e,t)=>this.tone(e,t*.09,.4,.09,`triangle`))}tick(){this.tone(1760,0,.05,.05,`square`)}relicIn(){[1567.98,2093].forEach((e,t)=>this.tone(e,t*.12,.9,.05,`sine`))}relicCaught(){[783.99,987.77,1174.66,1567.98,1975.53].forEach((e,t)=>this.tone(e,.15+t*.07,.8,.07,`triangle`))}gust(){this.noise(0,1.4,.35,600,.4)}mission(){[523.25,659.25,783.99,1046.5,1318.5].forEach((e,t)=>this.tone(e,t*.08,.6,.08,`triangle`))}},a={coin:1,gem:3,amber:4,orb:5,fish:8,relic:10},o={coin:11,gem:12,amber:12,orb:13,fish:16,relic:15},s=1.5,c=[1,1,.6,.3],l=.55,u=(e,t,n=16)=>({kind:`snowball`,radius:n,speed:t,appearsAt:e}),d=[{id:`pond`,itemTarget:16,clusterSize:[4,7],mix:{gem:.12},fish:0,orbs:0,cracks:0,edgeCrackChance:0,drifts:0,holes:0,wind:null,hazards:[u(8,55),u(22,60)],unlockedBy:null,stars:[100,200,330]},{id:`mountain`,itemTarget:17,clusterSize:[5,8],mix:{gem:.2},fish:0,orbs:0,cracks:2,edgeCrackChance:.45,drifts:0,holes:0,wind:null,hazards:[u(4,62),u(16,68,18)],unlockedBy:`pond`,stars:[170,360,540]},{id:`forest`,itemTarget:17,clusterSize:[5,8],mix:{gem:.1,amber:.16},fish:0,orbs:0,cracks:0,edgeCrackChance:.2,drifts:4,holes:0,wind:null,hazards:[u(4,64),u(14,66),u(26,70)],unlockedBy:`mountain`,stars:[250,520,800]},{id:`fjord`,itemTarget:16,clusterSize:[6,10],mix:{gem:.2},fish:3,orbs:0,cracks:2,edgeCrackChance:.3,drifts:0,holes:0,wind:null,hazards:[u(3,70),{kind:`stone`,radius:14,speed:125,appearsAt:12}],unlockedBy:`forest`,stars:[300,620,950]},{id:`glacier`,itemTarget:17,clusterSize:[6,9],mix:{gem:.38},fish:0,orbs:0,cracks:1,edgeCrackChance:.3,drifts:0,holes:0,wind:{every:9,duration:3,strength:70},hazards:[u(3,70,18),u(15,74)],unlockedBy:`fjord`,stars:[340,700,1080]},{id:`canal`,itemTarget:17,clusterSize:[6,10],mix:{gem:.16,amber:.12},fish:0,orbs:0,cracks:0,edgeCrackChance:.25,drifts:0,holes:2,wind:null,hazards:[{kind:`puck`,radius:9,speed:135,appearsAt:5},{kind:`puck`,radius:9,speed:140,appearsAt:18},u(24,70)],unlockedBy:`glacier`,stars:[420,860,1300]},{id:`aurora`,itemTarget:15,clusterSize:[6,10],mix:{gem:.22},fish:0,orbs:4,cracks:1,edgeCrackChance:.3,drifts:2,holes:2,wind:null,hazards:[u(3,72),{kind:`stone`,radius:14,speed:130,appearsAt:14}],unlockedBy:`canal`,stars:[440,900,1350]},{id:`crater`,itemTarget:16,clusterSize:[7,11],mix:{gem:.22,amber:.1},fish:2,orbs:2,cracks:2,edgeCrackChance:.35,drifts:0,holes:2,wind:{every:11,duration:2.5,strength:60},hazards:[u(3,74),{kind:`stone`,radius:14,speed:130,appearsAt:10}],unlockedBy:`aurora`,stars:[520,1050,1600]}];function f(e){let t=d.find(t=>t.id===e);if(!t)throw Error(`Unknown lake ${e}`);return t}var p=[{id:`blade`,values:[650,720,790,860,930,1e3,1080,1160,1240],costs:[12,30,60,110,400,650,950,1300]},{id:`speed`,values:[170,178,186,194,202,210,220,230,240],costs:[20,45,85,140,480,720,1e3,1400]},{id:`stamina`,values:[35,38,41,44,47,50,54,58,62],costs:[15,35,70,120,420,680,980,1350]}];function m(e){let t=p.find(t=>t.id===e);if(!t)throw Error(`Unknown upgrade ${e}`);return t}var h=(e,t,n,r,i)=>({id:`${e}-${t===`catch`?i:t}${n}`,lake:e,kind:t,target:n,reward:r,...i?{item:i}:{}}),g=[h(`pond`,`bestLoop`,6,10),h(`pond`,`streak`,3,15),h(`pond`,`loops`,6,15),h(`mountain`,`bestLoop`,8,20),h(`mountain`,`streak`,4,20),h(`mountain`,`cleanLoops`,4,25),h(`forest`,`catch`,5,25,`amber`),h(`forest`,`loops`,7,25),h(`forest`,`bestLoop`,9,30),h(`fjord`,`catch`,2,30,`fish`),h(`fjord`,`bestLoop`,10,35),h(`fjord`,`streak`,4,35),h(`glacier`,`catch`,12,35,`gem`),h(`glacier`,`cleanLoops`,5,40),h(`glacier`,`bestLoop`,10,40),h(`canal`,`loops`,9,45),h(`canal`,`streak`,4,45),h(`canal`,`catch`,4,50,`amber`),h(`aurora`,`catch`,3,50,`orb`),h(`aurora`,`bestLoop`,10,55),h(`aurora`,`cleanLoops`,4,55),h(`crater`,`cleanLoops`,4,60),h(`crater`,`catch`,2,60,`fish`),h(`crater`,`bestLoop`,12,80)];function _(e){let t=g.find(t=>t.id===e);if(!t)throw Error(`Unknown mission ${e}`);return t}function v(e){return g.filter(t=>t.lake===e)}var ee={pond:[`key-round`,`bell`,`coffee`],mountain:[`compass`,`tent`,`mountain-snow`],forest:[`feather`,`leaf`,`trees`],fjord:[`anchor`,`ship-wheel`,`fish`],glacier:[`telescope`,`snowflake`,`gem`],canal:[`lamp`,`watch`,`bike`],aurora:[`moon-star`,`sparkles`,`orbit`],crater:[`crown`,`medal`,`hourglass`]},te=Object.values(ee).flat(),y=[{id:`classic`,coat:[`#4d6b8c`,`#14233a`],hat:`#f2ede6`,scarf:`#ff6b4a`,unlock:{coins:0}},{id:`pine`,coat:[`#4f7a62`,`#16302a`],hat:`#efe6d2`,scarf:`#e8b04a`,unlock:{coins:120}},{id:`arctic`,coat:[`#eef4fa`,`#9fb4c8`],hat:`#7ee8ff`,scarf:`#3f7fd6`,unlock:{lake:`mountain`}},{id:`ember`,coat:[`#3a3a42`,`#121216`],hat:`#ff9b3d`,scarf:`#ff9b3d`,unlock:{coins:260}},{id:`plum`,coat:[`#6d4f8c`,`#2a1840`],hat:`#ffd86b`,scarf:`#ffd86b`,unlock:{lake:`fjord`}},{id:`midnight`,coat:[`#1f2a36`,`#05080c`],hat:`#7ee8ff`,scarf:`#2fd3c2`,unlock:{coins:480}},{id:`aurora`,coat:[`#2a5a6c`,`#1a1440`],hat:`#b9a3ff`,scarf:`#6effc8`,unlock:{lake:`aurora`}},{id:`gilded`,coat:[`#f3d27a`,`#9c6a14`],hat:`#fff6d8`,scarf:`#fff6d8`,unlock:{album:!0}}],ne=[{id:`frost`,colors:[`#7ee8ff`,`#b9a3ff`,`#ffd86b`],cost:0},{id:`mint`,colors:[`#6effc8`,`#7ee8ff`,`#fff2a8`],cost:350},{id:`ember`,colors:[`#ff9b3d`,`#ff6b4a`,`#ffd86b`],cost:600},{id:`rose`,colors:[`#ff8fc8`,`#d79bff`,`#ffe0f0`],cost:900},{id:`aurora`,colors:[`#6effc8`,`#b9a3ff`,`#ff8fc8`],cost:1300},{id:`sun`,colors:[`#ffd86b`,`#ffb347`,`#fff6d8`],cost:1800},{id:`violet`,colors:[`#9d8bff`,`#c77dff`,`#7ee8ff`],cost:2400},{id:`prism`,colors:[`#ff6b6b`,`#ffd86b`,`#6effc8`],cost:3200}];function re(e){let t=ne.find(t=>t.id===e);if(!t)throw Error(`Unknown trail ${e}`);return t}function ie(e){let t=y.find(t=>t.id===e);if(!t)throw Error(`Unknown outfit ${e}`);return t}function ae(){return{circling:0,lastHeading:0,target:null,retargetAt:0}}function oe(e){let t=null,n=-1/0;for(let r of e.items){let i=0,o=0,s=0,c=0;for(let t of e.items)Math.hypot(t.x-r.x,t.y-r.y)>=52*.9||(o++,i+=a[t.kind],s+=t.x,c+=t.y);let l={x:s/o,y:c/o},u=e.cracks.some(e=>Math.hypot(e.x-l.x,e.y-l.y)<62.4),d=e.zones.some(e=>e.kind===`hole`&&Math.hypot(e.x-l.x,e.y-l.y)<104+e.radius),f=Math.hypot(l.x-e.skater.x,l.y-e.skater.y),p=(o+i)*20-f*.25-(u?400:0)-(d?250:0);p>n&&(n=p,t=l)}return t}function se(e,t,n){if(!e.started)return{left:!0,right:!1};let r=e.skater,i=r.heading-t.lastHeading;t.lastHeading=r.heading,Math.abs(i)>1&&(i=0),(e.time>=t.retargetAt||!t.target)&&(t.target=oe(e),t.retargetAt=e.time+.6);let a=t.target;if(!a)return{left:!1,right:!1};for(let i of e.zones){if(i.kind!==`hole`)continue;let e=i.x-r.x,a=i.y-r.y,o=e*Math.cos(r.heading)+a*Math.sin(r.heading),s=e*Math.sin(r.heading)-a*Math.cos(r.heading);if(o>0&&o<120&&Math.abs(s)<i.radius+14)return t.circling=0,s<0||n===`one-button`?{left:!0,right:!1}:{left:!1,right:!0}}if(t.circling>0){if(t.circling+=Math.abs(i),t.circling>Math.PI*2.4||e.trail.length<=2)t.circling=0;else return{left:!0,right:!1}}let o=Math.cos(r.heading),s=Math.sin(r.heading),c=a.x-r.x,l=a.y-r.y,u=c*o+l*s,d=c*s-l*o,f=r.x+52*Math.cos(r.heading-Math.PI/2),p=r.y+52*Math.sin(r.heading-Math.PI/2);if(Math.hypot(f-a.x,p-a.y)<52*.45)return t.circling=1e-4,{left:!0,right:!1};if(n===`two-halves`){let e=d-52;return Math.abs(e)<8&&u>0?{left:!1,right:!1}:e>0?{left:!0,right:!1}:{left:!1,right:!0}}return u<0||d>54.6?{left:!0,right:!1}:{left:!1,right:!1}}function ce(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}var le=[`goldRush`,`longBlade`,`swift`,`crowded`,`calm`],ue={pond:80,mountain:110,forest:150,fjord:170,glacier:180,canal:200,aurora:190,crater:260};function de(e){return new Date(e).toISOString().slice(0,10)}function et(e){let t=0x811c9dc5;for(let n of e)t=Math.imul(t^n.charCodeAt(0),16777619);return t>>>0}function tt(e){let t=f(e.lake);switch(e.twist){case`goldRush`:return{...t,mix:{...t.mix,gem:(t.mix.gem??0)+.3}};case`crowded`:return{...t,itemTarget:t.itemTarget+6};case`calm`:return{...t,hazards:t.hazards.slice(0,1),wind:null};case`longBlade`:case`swift`:return t}}function nt(e){return de(Date.parse(`${e}T00:00:00Z`)-864e5)}function rt(e){return 40+10*Math.min(Math.max(e-1,0),7)}d.map(e=>e.id);function it(){return{version:4,coins:0,upgrades:{blade:0,speed:0,stamina:0},missions:[],lake:`pond`,runsPlayed:0,bestRun:0,bestByLake:{},topRuns:{},relics:[],outfit:`classic`,outfits:[`classic`],trail:`frost`,trails:[`frost`],daily:{day:null,best:0,lastDone:null,streak:0},settings:{control:`follow`,shake:1,sound:!0,music:!0,reduceFlash:!1}}}function at(e,t){return v(t).filter(t=>e.missions.includes(t.id)).length}function ot(e,t){return(e.topRuns[t]??[]).reduce((e,t)=>e+t,0)}function st(e,t){return function(e,t){return e.stars.filter(e=>t>=e).length}(f(t),ot(e,t))}function b(e,t){let n=f(t).unlockedBy;return n===null||at(e,n)>=2&&st(e,n)>=2}function ct(e,t){return m(t).values[e.upgrades[t]]}function lt(e,t){return m(t).costs[e.upgrades[t]]??null}function ut(e){let t=null;for(let n of[`blade`,`speed`,`stamina`]){let r=lt(e,n);r!==null&&(t===null||r<t.cost)&&(t={id:n,cost:r})}return t}function dt(e,t){let n=ie(t).unlock;return`coins`in n?!0:`lake`in n?at(e,n.lake)===v(n.lake).length:te.every(t=>e.relics.includes(t))}function en(e,t){if(e.outfits.includes(t))return{...e,outfit:t};let n=ie(t).unlock;if(!dt(e,t))return null;let r=`coins`in n?n.coins:0;return e.coins<r?null:{...e,coins:e.coins-r,outfits:[...e.outfits,t],outfit:t}}function tn(e,t){if(e.trails.includes(t))return{...e,trail:t};let n=ne.find(e=>e.id===t);return!n||e.coins<n.cost?null:{...e,coins:e.coins-n.cost,trails:[...e.trails,t],trail:t}}function nn(e){return c[e]??0}function rn(e,t,n,r,i=null){let a=ct(e,`blade`),o=ct(e,`speed`);return i?{lake:tt(i),width:t,height:n,duration:ct(e,`stamina`),trailLength:i.twist===`longBlade`?a+250:a,speed:i.twist===`swift`?o+25:o,seed:i.seed,relic:null}:{lake:f(e.lake),width:t,height:n,duration:e.runsPlayed===0?30:ct(e,`stamina`),trailLength:a,speed:o,seed:r,relic:e.runsPlayed<2?null:function(e,t){return ee[t].find(t=>!e.relics.includes(t))??null}(e,e.lake),assist:nn(e.runsPlayed),tutorial:e.runsPlayed<2}}function an(e,t=null){return{lake:t?t.lake:e.setup.lake.id,coins:e.coins,loops:e.loops,breaks:e.breaks,collapses:e.collapses,bestLoop:e.bestLoop,bestStreak:e.bestStreak,cleanLoops:e.cleanLoops,caught:{...e.caught},relics:[...e.relics],daily:t}}function on(e,t){let n=_(e);switch(n.kind){case`bestLoop`:return t.bestLoop;case`runCoins`:return t.coins;case`streak`:return t.bestStreak;case`loops`:return t.loops;case`cleanLoops`:return t.cleanLoops;case`catch`:return n.item?t.caught[n.item]:0}}function sn(e,t){let n=t.daily?[]:v(t.lake).filter(n=>!e.missions.includes(n.id)&&on(n.id,t)>=n.target).map(e=>e.id),r=n.reduce((e,t)=>e+_(t).reward,0),i=t.relics.filter(t=>!e.relics.includes(t)),a=e.bestByLake[t.lake]??0,o=!t.daily&&a>0&&t.coins>a,s=e.daily,c=0,l=!1;if(t.daily){let e=t.daily.day;if(s={...s,day:e,best:s.day===e?Math.max(s.best,t.coins):t.coins},t.coins>=t.daily.target&&s.lastDone!==e){let t=s.lastDone===nt(e)?s.streak+1:1;s={...s,lastDone:e,streak:t},c=rt(t),l=!0}}let u={...e,coins:e.coins+t.coins+r+c,missions:[...e.missions,...n],runsPlayed:e.runsPlayed+1,bestRun:Math.max(e.bestRun,t.coins),bestByLake:t.daily?e.bestByLake:{...e.bestByLake,[t.lake]:Math.max(a,t.coins)},topRuns:t.daily?e.topRuns:{...e.topRuns,[t.lake]:function(e,t){return[...e,t].sort((e,t)=>t-e).slice(0,3)}(e.topRuns[t.lake]??[],t.coins)},relics:[...e.relics,...i],daily:s},f=d.filter(t=>!b(e,t.id)&&b(u,t.id)).map(e=>e.id),{progress:p,granted:m}=function(e){let t=y.filter(t=>!(`coins`in t.unlock)&&!e.outfits.includes(t.id)&&dt(e,t.id)).map(e=>e.id);return{progress:t.length?{...e,outfits:[...e.outfits,...t]}:e,granted:t}}(u),h=f[f.length-1]??p.lake;return{progress:{...p,lake:h},completed:n,unlocked:f,newRelics:i,outfits:m,bonus:r+c,personalBest:o,dailyDone:l,starsBefore:t.daily?0:st(e,t.lake),starsAfter:t.daily?0:st(p,t.lake)}}var cn={"pond-loop5":`pond-bestLoop5`,"pond-earn40":`pond-runCoins40`,"mountain-loop8":`mountain-bestLoop8`,"fjord-loop10":`fjord-bestLoop10`,"forest-loops9":`forest-loops7`,"canal-loops11":`canal-loops9`};function ln(e){let t={};for(let n of d){let r=e.topRuns?.[n.id],i=(Array.isArray(r)?r:e.bestByLake?.[n.id]===void 0?[]:[e.bestByLake[n.id]]).map(e=>Math.max(0,Math.floor(Number(e)||0))).filter(e=>e>0);i.length&&(t[n.id]=i.sort((e,t)=>t-e).slice(0,3))}return t}var un=[`follow`,`joystick`,`two-halves`,`one-button`];function dn(e){let t=it();if(typeof e!=`object`||!e)return t;let n=e;if(n.version!==1&&n.version!==2&&n.version!==3&&n.version!==4)return t;let r={...t.settings,...n.settings};(!un.includes(r.control)||n.version<3&&r.control===`two-halves`)&&(r.control=`follow`),n.version<4&&r.control===`joystick`&&(r.control=`follow`);let i={...t.upgrades,...n.upgrades};for(let e of[`blade`,`speed`,`stamina`]){let t=m(e).costs.length;i[e]=Math.max(0,Math.min(t,Math.floor(Number(i[e])||0)))}let a=d.some(e=>e.id===n.lake),o={...t,...n,version:4,coins:Math.max(0,Math.floor(Number(n.coins)||0)),upgrades:i,missions:Array.isArray(n.missions)?n.missions.filter(e=>typeof e==`string`).map(e=>cn[e]??e).filter(e=>g.some(t=>t.id===e)):[],lake:a?n.lake:`pond`,bestByLake:n.bestByLake??{},topRuns:ln(n),relics:Array.isArray(n.relics)?n.relics.filter(e=>te.includes(e)):[],outfits:Array.isArray(n.outfits)&&n.outfits.length?n.outfits.filter(e=>y.some(t=>t.id===e)):[`classic`],outfit:y.some(e=>e.id===n.outfit)?n.outfit:`classic`,trails:[`frost`,...Array.isArray(n.trails)?n.trails.filter(e=>e!==`frost`&&ne.some(t=>t.id===e)):[]],trail:ne.some(e=>e.id===n.trail)?n.trail:`frost`,daily:{...t.daily,...n.daily},settings:r};return o.outfits.includes(o.outfit)||(o.outfit=`classic`),o.trails.includes(o.trail)||(o.trail=`frost`),b(o,o.lake)||(o.lake=`pond`),o}function er(e,t,n,r){let i=t.x-e.x,a=t.y-e.y,o=r.x-n.x,s=r.y-n.y,c=i*s-a*o;if(c===0)return null;let l=n.x-e.x,u=n.y-e.y,d=(l*s-u*o)/c,f=(l*a-u*i)/c;return d<0||d>1||f<0||f>1?null:{x:e.x+d*i,y:e.y+d*a}}function tr(e,t){let n=!1;for(let r=0,i=t.length-1;r<t.length;i=r++){let a=t[r],o=t[i];a.y>e.y!=o.y>e.y&&e.x<(o.x-a.x)*(e.y-a.y)/(o.y-a.y)+a.x&&(n=!n)}return n}function nr(e,t,n){let r=n.x-t.x,i=n.y-t.y,a=r*r+i*i,o=a===0?0:Math.max(0,Math.min(1,((e.x-t.x)*r+(e.y-t.y)*i)/a));return Math.hypot(e.x-(t.x+o*r),e.y-(t.y+o*i))}function rr(e){let t=0,n=0;for(let r of e)t+=r.x,n+=r.y;return{x:t/e.length,y:n/e.length}}function ir(e,t,n){if(tr(e,n))return!0;for(let r=0,i=n.length-1;r<n.length;i=r++)if(nr(e,n[i],n[r])<t)return!0;return!1}var ar=.45,or=58,sr=2.6;function cr(e,t){let n=(t-e)%(Math.PI*2);return n<=-Math.PI?n+=Math.PI*2:n>Math.PI&&(n-=Math.PI*2),n}function lr(e,t,n,r,i=or){let a=t.x-e.x,o=t.y-e.y,s=Math.hypot(a,o);if(s<34)return n;let c=Math.atan2(o,a),l=cr(e.heading,c),u=Math.abs(l)<.2&&n!==0?Math.sign(n):l<0?-1:1,d=i>0?Math.asin(Math.min(1,i/s))+Math.max(0,(i-s)/i)*.6:0;return ur(e.heading,c-u*d,n,r)}function ur(e,t,n,r){let i=cr(e,t),a=Math.max(-1,Math.min(1,i/ar));Math.abs(i)>sr&&n!==0&&(a=Math.sign(n));let o=7*r;return n+Math.max(-o,Math.min(o,a-n))}var x=1/60,dr=12,ei=1.2,ti=8,ni=.45,ri=100,ii=1.5,ai=62,oi=22,si=[66,76],ci=6,li=85,ui=1.2,di=1.2,ea=2.5;function ta(e){return Math.round(e-Math.max(110,e*.36))}function na(e){let t=ce(e.seed),{width:n,height:r,lake:i}=e,a={setup:e,started:!1,time:0,accumulator:0,ended:!1,skater:{x:n/2,y:ta(r),heading:-Math.PI/2,speed:e.speed,fallenUntil:0,turning:0,inDrift:!1},trail:[],trailSpan:0,items:[],hazards:[],pendingHazards:0,cracks:[],zones:[],twins:[],gust:null,nextGustAt:i.wind?i.wind.every*.7:1/0,relicSpawned:!1,coins:0,loops:0,breaks:0,collapses:0,streak:0,bestStreak:0,bestLoop:0,cleanLoops:0,clean:!0,caught:{coin:0,gem:0,amber:0,orb:0,fish:0,relic:0},relics:[],nextId:1,nextCluster:1,spawnCooldown:.8,openings:[{x:n/2-52,y:ta(r)},{x:n/2+52,y:ta(r)}],random:t};a.trail.push({x:a.skater.x,y:a.skater.y});for(let e=0;e<i.cracks;e++)es(a,rs(a,70,170),-1);for(let e=0;e<i.drifts;e++)ts(a,`drift`,42+t()*14);for(let e=0;e<i.holes;e++)ts(a,`hole`,18+t()*4);for(let[e,t]of a.openings.entries()){let n=e===0?-1:1,r={x:a.skater.x+n*ai,y:t.y};for(let e of co(a,r,4,`coin`,oi))e.bornAt=-1}for(let e=0;e<i.fish;e++)lo(a,`fish`);for(let e=0;e<i.orbs;e++)lo(a,`orb`);return a}function ra(e,t,n){let r=[];for(e.accumulator+=Math.min(t,x*ti);e.accumulator>=.016666665666666667&&!e.ended;)e.accumulator-=x,ia(e,n(e.time),r);return r}function ia(e,t,n){if(!e.ended){if(!e.started){if(!t.left&&!t.right&&!t.target&&t.aim===void 0&&!t.press)return;e.started=!0}e.time+=x,e.time>=e.setup.duration?(e.ended=!0,n.push({type:`end`})):(oa(e,n),la(e,t,n),to(e,n),ro(e),io(e),ao(e,n),oo(e,n))}}function aa(e){let t=e.gust,n=e.setup.lake.wind;if(!t||!n||e.time<t.startAt||e.time>=t.endAt)return{x:0,y:0};let r=Math.sin((e.time-t.startAt)/(t.endAt-t.startAt)*Math.PI);return{x:Math.cos(t.angle)*n.strength*r,y:Math.sin(t.angle)*n.strength*r}}function oa(e,t){let n=e.setup.lake.wind;if(n&&(e.gust&&e.time>=e.gust.endAt&&(e.gust=null),!e.gust&&e.time>=e.nextGustAt)){let r=e.time+ui;e.gust={angle:e.random()*Math.PI*2,warnAt:e.time,startAt:r,endAt:r+n.duration},e.nextGustAt=e.time+n.every,t.push({type:`gustWarn`,gust:e.gust})}}function sa(e,t){let n=new Map;for(let t of e.items){if(t.bornAt!==-1)continue;let e=n.get(t.cluster)??{x:0,y:0,n:0};e.x+=t.x,e.y+=t.y,e.n++,n.set(t.cluster,e)}let r=null;for(let e of n.values()){let n={x:e.x/e.n,y:e.y/e.n};(!r||Math.hypot(n.x-t.x,n.y-t.y)<Math.hypot(r.x-t.x,r.y-t.y))&&(r=n)}return r}function ca(e,t){let n=e.skater;if(t.left!==t.right)return t.left?-1:1;if(e.setup.tutorial&&e.loops===0&&(t.target||t.coast||t.press||t.aim!==void 0)){let r=sa(e,t.target??n);if(r&&(t.aim===void 0||Math.abs(cr(t.aim,Math.atan2(r.y-n.y,r.x-n.x)))<di||e.time>ea))return lr(n,r,n.turning,x,or)}return t.target?lr(n,t.target,n.turning,x,or*Math.max(0,Math.min(1,e.setup.assist??0))):t.aim===void 0?t.coast?n.turning:0:ur(n.heading,t.aim,n.turning,x)}function la(e,t,n){let r=e.skater,{width:i,height:a}=e.setup,c=e.time<r.fallenUntil;r.inDrift=e.zones.some(e=>e.kind===`drift`&&Math.hypot(e.x-r.x,e.y-r.y)<e.radius);let u=(c?r.speed*.25:r.speed)*(r.inDrift?l:1);r.turning=c?0:ca(e,t),r.heading+=r.turning*r.speed*x/52;let d=aa(e);r.x+=(Math.cos(r.heading)*u+d.x)*x,r.y+=(Math.sin(r.heading)*u+d.y)*x;let f=!1;if((r.x<12||r.x>i-12)&&(r.x=Math.max(12,Math.min(i-12,r.x)),r.heading=Math.PI-r.heading,f=!0),(r.y<12||r.y>a-12)&&(r.y=Math.max(12,Math.min(a-12,r.y)),r.heading=-r.heading,f=!0),f&&n.push({type:`wall`,at:{x:r.x,y:r.y}}),c)return;for(let t of e.zones){if(t.kind!==`hole`||Math.hypot(r.x-t.x,r.y-t.y)>=t.radius)continue;let i=Math.atan2(r.y-t.y,r.x-t.x);r.x=t.x+Math.cos(i)*(t.radius+12),r.y=t.y+Math.sin(i)*(t.radius+12),r.heading=i,r.fallenUntil=e.time+s,n.push({type:`fall`,at:{x:r.x,y:r.y},cause:`hole`}),eo(e,n,{x:r.x,y:r.y});return}for(let t of e.items)e.time-t.nudgedAt<ii||Math.hypot(t.x-r.x,t.y-r.y)<12+o[t.kind]&&(t.nudgedAt=e.time,n.push({type:`passOver`,item:t}));let p=e.trail[e.trail.length-1];if(Math.hypot(r.x-p.x,r.y-p.y)<7)return;let m={x:r.x,y:r.y};ua(e,p,m,n)||(e.trail.push(m),e.trailSpan+=Math.hypot(m.x-p.x,m.y-p.y),function(e){let t=e.trail;for(;e.trailSpan>e.setup.trailLength&&t.length>2;)e.trailSpan-=Math.hypot(t[1].x-t[0].x,t[1].y-t[0].y),t.shift()}(e))}function ua(e,t,n,r){let i=e.trail;for(let a=i.length-3;a>=0;a--){let o=er(i[a],i[a+1],t,n);if(o)return da(e,[o,...i.slice(a+1)],r),e.trail=[n],e.trailSpan=0,!0}return!1}function da(e,t,n){var r;let i=rr(t),s=function(e,t){return e.filter(e=>ir(e,o[e.kind]+8,t))}(e.items,t);if(e.cracks.some(e=>tr(e,t))){e.items=e.items.filter(e=>!s.includes(e)),e.streak=0,e.collapses+=1,e.clean=!1,n.push({type:`collapse`,polygon:t,items:s,centre:i});for(let t of s)(t.kind===`fish`||t.kind===`orb`)&&lo(e,t.kind);return}if(s.length===0){n.push({type:`emptyLoop`,polygon:t});return}let c=(r=s.length)>=10?5:r>=6?3:r>=3?2:1,l=s.reduce((e,t)=>e+a[t.kind],0)*c;e.items=e.items.filter(e=>!s.includes(e)),e.coins+=l,e.loops+=1,e.clean&&(e.cleanLoops+=1),e.streak+=1,e.bestStreak=Math.max(e.bestStreak,e.streak),e.bestLoop=Math.max(e.bestLoop,s.length),n.push({type:`loop`,polygon:t,items:s,multiplier:c,gained:l,centre:i,streak:e.streak});for(let t of s)e.caught[t.kind]+=1,t.relic&&e.relics.push(t.relic),(t.kind===`fish`||t.kind===`orb`)&&lo(e,t.kind)}function eo(e,t,n){let r=e.skater;t.push({type:`trailBreak`,trail:e.trail,at:n}),e.trail=[{x:r.x,y:r.y}],e.trailSpan=0,e.streak=0,e.breaks+=1,e.clean=!1}function to(e,t){let{width:n,height:r}=e.setup,i=e.setup.lake.hazards;for(;e.pendingHazards<i.length&&e.time>=i[e.pendingHazards].appearsAt;){let n=uo(e,i[e.pendingHazards]);e.pendingHazards+=1,t.push({type:`hazardIn`,hazard:n})}let a=e.skater,o=aa(e);for(let i of e.hazards){let c=i.kind===`snowball`?.6:0;if(i.x+=(i.vx+o.x*c)*x,i.y+=(i.vy+o.y*c)*x,(i.x<i.radius||i.x>n-i.radius)&&(i.vx=-i.vx),(i.y<i.radius||i.y>r-i.radius)&&(i.vy=-i.vy),i.x=Math.max(i.radius,Math.min(n-i.radius,i.x)),i.y=Math.max(i.radius,Math.min(r-i.radius,i.y)),e.time>=a.fallenUntil&&Math.hypot(i.x-a.x,i.y-a.y)<i.radius+12){a.fallenUntil=e.time+s,i.vx=-i.vx,i.vy=-i.vy,t.push({type:`fall`,at:{x:a.x,y:a.y},cause:`hazard`}),eo(e,t,{x:a.x,y:a.y});continue}let l=no(e.trail,i);l<i.radius?eo(e,t,{x:i.x,y:i.y}):l<i.radius+dr&&e.time>=i.nearMissReadyAt&&e.trail.length>4&&(i.nearMissReadyAt=e.time+ei,t.push({type:`nearMiss`,at:{x:i.x,y:i.y}}))}}function no(e,t){let n=1/0;for(let r=0;r<e.length-1;r++)n=Math.min(n,nr(t,e[r],e[r+1]));return n}function ro(e){let{width:t,height:n}=e.setup;for(let r of e.items){if(r.kind!==`fish`&&r.kind!==`orb`)continue;let i=r.kind===`fish`?.6:.35,a=Math.sin(e.time*.7+r.id)*i*x,o=r.vx*Math.cos(a)-r.vy*Math.sin(a),s=r.vx*Math.sin(a)+r.vy*Math.cos(a);r.vx=o,r.vy=s,r.x+=r.vx*x,r.y+=r.vy*x,(r.x<40||r.x>t-40)&&(r.vx=-r.vx),(r.y<40||r.y>n-40)&&(r.vy=-r.vy)}}function io(e){if(!e.cracks.some(e=>e.cluster>=0))return;let t=new Set(e.items.map(e=>e.cluster));e.cracks=e.cracks.filter(e=>e.cluster<0||t.has(e.cluster))}function ao(e,t){e.spawnCooldown-=x;let n=e.setup.lake,r=e.items.filter(e=>e.cluster>=0).length;if(e.spawnCooldown>0||r>=n.itemTarget)return;e.spawnCooldown=.9;let[i,a]=n.clusterSize,o=i+Math.floor(e.random()*(a-i+1)),s=rs(e,70,150),c=co(e,s,o,null),l=c[0].cluster,u=null;if(e.random()<ni){let t=e.random()*Math.PI*2,n={x:s.x+Math.cos(t)*ri,y:s.y+Math.sin(t)*ri},{width:r,height:i}=e.setup;if(n.x>60&&n.x<r-60&&n.y>60&&n.y<i-60&&ns(e,n)){let r=co(e,n,3+Math.floor(e.random()*3),null);c.push(...r),e.twins.push([l,r[0].cluster]),u=t}}if(e.cracks.length<ci&&e.random()<n.edgeCrackChance){let t=(u===null?e.random()*Math.PI*2:u+Math.PI)+(e.random()-.5)*1.2,n=si[0]+e.random()*(si[1]-si[0]);es(e,{x:s.x+Math.cos(t)*n,y:s.y+Math.sin(t)*n},l)}e.twins=e.twins.filter(([t,n])=>e.items.some(e=>e.cluster===t)&&e.items.some(e=>e.cluster===n)),t.push({type:`spawn`,items:c})}function oo(e,t){let n=e.setup.relic;if(n===null||e.relicSpawned||e.time<7)return;e.relicSpawned=!0;let r=rs(e,80,160),i={id:e.nextId++,kind:`relic`,x:r.x,y:r.y,vx:0,vy:0,bornAt:e.time,nudgedAt:-1/0,cluster:-1,relic:n};e.items.push(i),t.push({type:`relicIn`,item:i})}function so(e){let t=e.setup.lake.mix,n=e.random();for(let e of[`gem`,`amber`]){let r=t[e]??0;if(n<r)return e;n-=r}return`coin`}function co(e,t,n,r,i=26){let a=[],o=e.nextCluster++;for(let s=0;s<n;s++){let n=s*2.399963,c=i*.62*Math.sqrt(s+.4),l={id:e.nextId++,kind:r??so(e),x:t.x+Math.cos(n)*c,y:t.y+Math.sin(n)*c,vx:0,vy:0,bornAt:e.time,nudgedAt:-1/0,cluster:o};e.items.push(l),a.push(l)}return a}function lo(e,t){let n=rs(e,60,120),r=e.random()*Math.PI*2,i=t===`fish`?38:22;e.items.push({id:e.nextId++,kind:t,x:n.x,y:n.y,vx:Math.cos(r)*i,vy:Math.sin(r)*i,bornAt:e.time,nudgedAt:-1/0,cluster:-1})}function uo(e,t){let{width:n,height:r}=e.setup,i=e.skater.y>r/2,a=n*(.2+e.random()*.6),o=i?t.radius+2:r-t.radius-2,s=(i?Math.PI/2:-Math.PI/2)+(e.random()-.5)*1.2,c={id:e.nextId++,kind:t.kind,radius:t.radius,x:a,y:o,vx:Math.cos(s)*t.speed,vy:Math.sin(s)*t.speed,nearMissReadyAt:0};return e.hazards.push(c),c}function es(e,t,n){let{width:r,height:i}=e.setup,a=[],o=5+Math.floor(e.random()*3);for(let t=0;t<o;t++){let n=t/o*Math.PI*2+e.random()*.5,r=14+e.random()*18;a.push({x:Math.cos(n)*r,y:Math.sin(n)*r})}let s=Math.max(30,Math.min(r-30,t.x)),c=Math.max(30,Math.min(i-30,t.y));e.cracks.push({id:e.nextId++,x:s,y:c,radius:16,shape:a,cluster:n,bornAt:e.time})}function ts(e,t,n){let r=rs(e,80,200);e.zones.push({id:e.nextId++,kind:t,radius:n,x:r.x,y:r.y})}function ns(e,t){return e.cracks.every(e=>Math.hypot(e.x-t.x,e.y-t.y)>=li)&&e.zones.every(e=>Math.hypot(e.x-t.x,e.y-t.y)>=e.radius+50)}function rs(e,t,n){let{width:r,height:i}=e.setup,a={x:r/2,y:i/2},o=-1/0;for(let s=0;s<14;s++){let s={x:t+e.random()*(r-t*2),y:t+e.random()*(i-t*2)},c=Math.hypot(s.x-e.skater.x,s.y-e.skater.y),l=1/0;for(let t of[...e.items,...e.cracks,...e.zones])l=Math.min(l,Math.hypot(s.x-t.x,s.y-t.y));let u=Math.min(l,160)+(c>n?200:0)-(ns(e,s)?0:1e3);u>o&&(o=u,a=s)}return a}function is(e){let{width:t,height:n}=e.setup,r=e=>{let n=e.y;e.y=t-e.x,e.x=n},i=e=>{let t=e.vy;e.vy=-e.vx,e.vx=t};e.setup={...e.setup,width:n,height:t},r(e.skater),e.skater.heading-=Math.PI/2,e.gust&&(e.gust.angle-=Math.PI/2);for(let t of e.trail)r(t);for(let t of e.openings)r(t);for(let t of e.zones)r(t);for(let t of e.items)r(t),i(t);for(let t of e.hazards)r(t),i(t);for(let t of e.cracks){r(t);for(let e of t.shape){let t=e.y;e.y=-e.x,e.x=t}}}var as=e=>1-(1-e)**3,os=e=>1+2.70158*(e-1)**3+1.70158*(e-1)**2,ss=class{particles=[];rings=[];flashes=[];popups=[];flyers=[];shards=[];trauma=0;hitStop=0;shakeClock=0;reduceFlash=!1;shakeStrength=1;reduceMotion=!1;addTrauma(e){this.trauma=Math.min(1,this.trauma+e)}shake(){let e=this.trauma*this.trauma*this.shakeStrength,t=this.shakeClock*30;return{x:14*e*Math.sin(t*1.7),y:10*e*Math.sin(t*2.3),roll:.025*e*Math.sin(t*1.1)}}burst(e,t,n,r,i=`spark`,a=2.4){let o=Math.max(0,260-this.particles.length),s=Math.min(o,this.reduceMotion?Math.ceil(t/3):t);for(let t=0;t<s;t++){let t=Math.random()*Math.PI*2,o=r*(.35+Math.random()*.65),s=.35+Math.random()*.45;this.particles.push({x:e.x,y:e.y,vx:Math.cos(t)*o,vy:Math.sin(t)*o,life:s,max:s,size:a*(.6+Math.random()*.8),color:n,kind:i,rot:Math.random()*Math.PI,vr:(Math.random()-.5)*10,drag:i===`snow`?3.2:2.2})}}spray(e,t,n){if(this.particles.length>260)return;let r=t+Math.PI/2*n+(Math.random()-.5)*.8,i=40+Math.random()*60,a=.3+Math.random()*.3;this.particles.push({x:e.x,y:e.y,vx:Math.cos(r)*i,vy:Math.sin(r)*i,life:a,max:a,size:1.6+Math.random()*2,color:`#ffffff`,kind:`snow`,rot:0,vr:0,drag:4})}ring(e,t,n,r,i=.45,a=3,o=!1){this.rings.push({x:e.x,y:e.y,from:t,to:n,life:i,max:i,color:r,width:a,dashed:o})}flash(e,t,n=.5){this.flashes.push({polygon:e,life:n,max:n,tone:t})}popup(e,t,n,r,i=0,a=.9){this.popups.push({x:e.x,y:e.y,text:t,life:a,max:a,size:n,color:r,delay:i})}shatter(e,t){for(let n=0;n<e.length-1;n+=2){let r=e[n],i=e[n+1],a=.5+Math.random()*.4,o=Math.random()*Math.PI*2,s=30+Math.random()*70;this.shards.push({a:{x:r.x,y:r.y},b:{x:i.x,y:i.y},vx:Math.cos(o)*s,vy:Math.sin(o)*s,vr:(Math.random()-.5)*12,rot:0,life:a,max:a,color:t})}}update(e){this.shakeClock+=e,this.trauma=Math.max(0,this.trauma-1.4*e),this.hitStop=Math.max(0,this.hitStop-e);for(let t of this.particles){t.life-=e;let n=Math.exp(-t.drag*e);t.vx*=n,t.vy*=n,t.x+=t.vx*e,t.y+=t.vy*e,t.rot+=t.vr*e}this.particles=this.particles.filter(e=>e.life>0);for(let t of this.rings)t.life-=e;this.rings=this.rings.filter(e=>e.life>0);for(let t of this.flashes)t.life-=e;this.flashes=this.flashes.filter(e=>e.life>0);for(let t of this.popups)t.delay>0?t.delay-=e:t.life-=e;this.popups=this.popups.filter(e=>e.life>0);for(let t of this.shards){t.life-=e,t.rot+=t.vr*e;let n=Math.exp(-2.5*e);t.vx*=n,t.vy*=n;let r=t.vx*e,i=t.vy*e;t.a.x+=r,t.a.y+=i,t.b.x+=r,t.b.y+=i}this.shards=this.shards.filter(e=>e.life>0);for(let t of this.flyers)t.delay>0?t.delay-=e:t.t=Math.min(1,t.t+e/t.duration)}collectArrivals(){let e=this.flyers.filter(e=>e.t>=1&&!e.arrived);for(let t of e)t.arrived=!0;return this.flyers=this.flyers.filter(e=>!e.arrived),e}flyerPosition(e){let t=as(e.t),n={x:(e.from.x+e.to.x)/2+(e.from.y-e.to.y)*.25,y:Math.min(e.from.y,e.to.y)-60},r=1-t;return{pos:{x:r*r*e.from.x+2*r*t*n.x+t*t*e.to.x,y:r*r*e.from.y+2*r*t*n.y+t*t*e.to.y},scale:e.delay>0?1:1+Math.sin(e.t*Math.PI)*.5-e.t*.35}}},S=`rgba(0, 4, 10, 0.45)`;function C(e,t,n,r){e.save(),e.globalCompositeOperation=`lighter`;let i=e.createRadialGradient(0,0,t*.4,0,0,t*r);i.addColorStop(0,n),i.addColorStop(1,`rgba(0, 0, 0, 0)`),e.fillStyle=i,e.fillRect(-t*r,-t*r,t*r*2,t*r*2),e.restore()}var cs={coin:(e,t)=>{C(e,t,`rgba(255, 190, 70, 0.34)`,2),e.fillStyle=S,e.beginPath(),e.ellipse(2,4,t,t*.8,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.35,-t*.4,t*.1,0,0,t);n.addColorStop(0,`#fffbe0`),n.addColorStop(.32,`#ffd86b`),n.addColorStop(.78,`#d99222`),n.addColorStop(1,`#7d4c0b`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 240, 190, 0.7)`,e.lineWidth=t*.1,e.beginPath(),e.arc(0,0,t*.62,0,Math.PI*2),e.stroke(),e.strokeStyle=`rgba(140, 80, 10, 0.45)`,e.lineWidth=t*.08,e.lineCap=`round`;for(let n=0;n<3;n++){let r=n/3*Math.PI;e.beginPath(),e.moveTo(Math.cos(r)*t*.38,Math.sin(r)*t*.38),e.lineTo(-Math.cos(r)*t*.38,-Math.sin(r)*t*.38),e.stroke()}e.save(),e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.clip(),e.globalCompositeOperation=`lighter`,e.fillStyle=`rgba(255, 255, 255, 0.45)`,e.rotate(.55),e.fillRect(-t*.45,-t*2,t*.26,t*4),e.restore()},gem:(e,t)=>{C(e,t,`rgba(110, 210, 255, 0.36)`,2),e.fillStyle=S,e.beginPath(),e.ellipse(2,5,t*.9,t*.6,0,0,Math.PI*2),e.fill();let n=e.createLinearGradient(-t,-t,t,t);n.addColorStop(0,`#e6fdff`),n.addColorStop(.45,`#58c9ff`),n.addColorStop(1,`#5137d8`),e.fillStyle=n,e.beginPath(),e.moveTo(-t*.55,-t),e.lineTo(t*.55,-t),e.lineTo(t,-t*.25),e.lineTo(0,t*1.05),e.lineTo(-t,-t*.25),e.closePath(),e.fill(),e.fillStyle=`rgba(255, 255, 255, 0.45)`,e.beginPath(),e.moveTo(-t*.55,-t),e.lineTo(t*.55,-t),e.lineTo(t*.3,-t*.25),e.lineTo(-t*.3,-t*.25),e.closePath(),e.fill(),e.strokeStyle=`rgba(235, 252, 255, 0.75)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),e.moveTo(-t,-t*.25),e.lineTo(t,-t*.25),e.moveTo(-t*.3,-t*.25),e.lineTo(0,t*1.05),e.lineTo(t*.3,-t*.25),e.stroke()},amber:(e,t)=>{C(e,t,`rgba(255, 150, 40, 0.38)`,2),e.fillStyle=S,e.beginPath(),e.ellipse(2,4,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.3,-t*.35,t*.1,0,0,t*1.1);n.addColorStop(0,`#fff1c8`),n.addColorStop(.35,`#ffb347`),n.addColorStop(.8,`#c4570e`),n.addColorStop(1,`#6a2806`),e.fillStyle=n,e.beginPath();for(let n=0;n<6;n++){let r=n/6*Math.PI*2+Math.PI/6,i=t*(n%2?.92:1.02);n===0?e.moveTo(Math.cos(r)*i,Math.sin(r)*i):e.lineTo(Math.cos(r)*i,Math.sin(r)*i)}e.closePath(),e.fill(),e.strokeStyle=`rgba(90, 30, 4, 0.55)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),e.moveTo(-t*.35,t*.35),e.quadraticCurveTo(0,0,t*.3,-t*.4),e.stroke(),e.fillStyle=`rgba(255, 255, 255, 0.55)`,e.beginPath(),e.ellipse(-t*.35,-t*.45,t*.28,t*.12,-.6,0,Math.PI*2),e.fill()},orb:(e,t)=>{C(e,t,`rgba(120, 255, 210, 0.38)`,3),C(e,t,`rgba(170, 120, 255, 0.25)`,2);let n=e.createRadialGradient(-t*.3,-t*.35,t*.05,0,0,t);n.addColorStop(0,`#ffffff`),n.addColorStop(.3,`#b8fff0`),n.addColorStop(.75,`#6ad6ff`),n.addColorStop(1,`rgba(150, 110, 255, 0.85)`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t*.85,0,Math.PI*2),e.fill()},relic:(e,t)=>{C(e,t,`rgba(255, 200, 110, 0.36)`,2.8);let n=t*1.05;e.rotate(-.18),e.fillStyle=S,e.fillRect(-n+3,-n+5,n*2,n*2);let r=e.createRadialGradient(-n*.3,-n*.3,1,0,0,n*.9);r.addColorStop(0,`rgba(255, 220, 150, 0.35)`),r.addColorStop(1,`rgba(120, 70, 10, 0.25)`),e.fillStyle=r,e.fillRect(-n,-n,n*2,n*2);let i=e.createLinearGradient(-n,-n,n,n);i.addColorStop(0,`rgba(220, 245, 255, 0.45)`),i.addColorStop(.5,`rgba(160, 220, 255, 0.12)`),i.addColorStop(1,`rgba(200, 235, 255, 0.3)`),e.fillStyle=i,e.strokeStyle=`rgba(230, 250, 255, 0.8)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),e.roundRect(-n,-n,n*2,n*2,n*.3),e.fill(),e.stroke(),e.strokeStyle=`rgba(255, 255, 255, 0.75)`,e.lineWidth=Math.max(1,t*.1),e.beginPath(),e.moveTo(-n*.7,-n*.78),e.lineTo(n*.2,-n*.78),e.stroke()},snowball:(e,t)=>{e.fillStyle=S,e.beginPath(),e.ellipse(t*.3,t*.45,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.4,-t*.45,t*.1,0,0,t);n.addColorStop(0,`#ffffff`),n.addColorStop(.6,`#d3e4f3`),n.addColorStop(1,`#7c98b6`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.fillStyle=`rgba(120, 150, 180, 0.35)`;for(let n=0;n<6;n++)e.beginPath(),e.arc(Math.cos(n*1.7)*t*.55,Math.sin(n*2.2)*t*.5,t*.1,0,Math.PI*2),e.fill()},stone:(e,t)=>{e.fillStyle=S,e.beginPath(),e.ellipse(t*.3,t*.45,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.3,-t*.3,1,0,0,t);n.addColorStop(0,`#d0d6dd`),n.addColorStop(1,`#46505c`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 255, 255, 0.25)`,e.lineWidth=t*.12,e.beginPath(),e.arc(0,0,t*.78,0,Math.PI*2),e.stroke()},puck:(e,t)=>{e.fillStyle=S,e.beginPath(),e.ellipse(t*.25,t*.4,t*1.05,t*.8,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.4,-t*.4,0,0,0,t);n.addColorStop(0,`#5a6370`),n.addColorStop(.6,`#1b1f26`),n.addColorStop(1,`#07080b`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 120, 90, 0.9)`,e.lineWidth=t*.16,e.beginPath(),e.arc(0,0,t*.62,0,Math.PI*2),e.stroke()},glow:(e,t)=>C(e,t,`rgba(126, 232, 255, 0.24)`,2.7),warning:(e,t)=>C(e,t*.6,`rgba(255, 80, 60, 0.65)`,4.2)},ls={coin:2.05,gem:2.05,amber:2.05,orb:3.1,relic:3,snowball:1.6,stone:1.6,puck:1.6,glow:2.8,warning:2.6},us=new Map;function ds(e,t,n,r,i,a){let o=Math.max(2,Math.round(i*a*2)/2),s=`${t}:${o}`,c=us.get(s);if(!c){let e=ls[t],n=Math.ceil(o*e*2);c=document.createElement(`canvas`),c.width=n,c.height=n;let r=c.getContext(`2d`);r&&(r.translate(n/2,n/2),cs[t](r,o)),us.size>400&&us.clear(),us.set(s,c)}let l=c.width/2/a;e.drawImage(c,n-l,r-l,l*2,l*2)}var ec=[`#7ee8ff`,`#b9a3ff`,`#ffd86b`];function tc(e,t=ec){return e>=4?t[2]:e>=2?t[1]:t[0]}function nc(e,t,n,r,i=0){e.beginPath(),n.forEach((n,r)=>{let a=t.toScreen(n.x,n.y,i);r===0?e.moveTo(a.x,a.y):e.lineTo(a.x,a.y)}),r&&e.closePath()}function w(e,t,n,r,i,a=0,o=i,s=0){let c=Math.max(16,Math.min(48,Math.round(i/2))),l=Math.cos(s),u=Math.sin(s);e.beginPath();for(let s=0;s<=c;s++){let d=s/c*Math.PI*2,f=Math.cos(d)*o,p=Math.sin(d)*i,m=t.toScreen(n+f*l-p*u,r+f*u+p*l,a);s===0?e.moveTo(m.x,m.y):e.lineTo(m.x,m.y)}e.closePath()}function rc(e,t){let n=0,r=Math.atan2(e[0].y-t.y,e[0].x-t.x);for(let i=1;i<e.length;i++){let a=Math.atan2(e[i].y-t.y,e[i].x-t.x),o=a-r;o>Math.PI?o-=Math.PI*2:o<-Math.PI&&(o+=Math.PI*2),n+=o,r=a}return n}var ic=Math.PI*1.55;function ac(e){let t=new Set,n=e.trail;if(n.length<24)return t;let r=[...n,{x:e.skater.x,y:e.skater.y}],i=1/0,a=1/0,o=-1/0,s=-1/0;for(let e of r)i=Math.min(i,e.x),a=Math.min(a,e.y),o=Math.max(o,e.x),s=Math.max(s,e.y);let c=e=>e.x>i&&e.x<o&&e.y>a&&e.y<s;for(let n of e.items)c(n)&&Math.abs(rc(r,n))>ic&&t.add(n.id);for(let n of e.cracks)c(n)&&Math.abs(rc(r,n))>ic&&t.add(n.id);return t}function oc(e,t,n,r,i,a,s){e.setTransform(a,0,0,a,0,0),e.clearRect(0,0,n.width,n.height);for(let r of t.zones)r.kind===`hole`&&rl(e,n,r.x,r.y,r.radius,i+r.id*.6);for(let r of t.cracks){if(!s.enclosed.has(r.id))continue;let t=n.toScreen(r.x,r.y);e.save(),e.globalAlpha=.6+Math.sin(i*14)*.4,ds(e,`warning`,t.x,t.y,15*t.scale,a),e.restore()}if(dc(e,n,t,i),s.guide===`hold`&&t.loops===0)for(let r of t.openings)sc(e,n,r,56,i);if(s.guide===`follow`&&t.loops===0)for(let r of cc(t))lc(e,n,r,i);s.target&&!t.ended&&uc(e,n,s.target,i),el(e,n,t,i,tc(t.streak,s.trail));for(let r of t.items){if(r.kind===`relic`){let t=i*.6%1,a=o.relic*s.itemScale;e.save(),e.globalAlpha=(1-t)*.8,e.strokeStyle=`#ffcf6a`,e.lineWidth=2.5,w(e,n,r.x,r.y,a*(1.4+t*2.6)),e.stroke(),e.restore()}if(r.kind===`gem`||r.kind===`coin`){let t=Math.max(0,Math.sin(i*2.2+r.id*1.7));if(t>.9){let i=o[r.kind]*s.itemScale,a=n.toScreen(r.x+i*.5,r.y,i*2.2);tl(e,a.x,a.y,(t-.9)*90*a.scale)}}}for(let r of t.hazards)nl(e,n,r.x,r.y,r.vx,r.vy,r.radius,r.kind===`puck`);il(e,n,t,i),ol(e,n,r),sl(e,n,r);for(let t of r.flyers){let{pos:n,scale:i}=r.flyerPosition(t),s=o[t.kind]*i*1.15;t.kind===`fish`?ds(e,`coin`,n.x,n.y,s,a):ds(e,t.kind,n.x,n.y,s,a)}}function sc(e,t,n,r,i){e.save(),e.strokeStyle=`rgba(255, 255, 255, 0.95)`,e.lineWidth=2.5,e.setLineDash([7,8]),e.lineDashOffset=-i*30,e.shadowColor=`rgba(20, 60, 140, 0.6)`,e.shadowBlur=4,w(e,t,n.x,n.y,r),e.stroke(),e.restore()}function cc(e){let t=new Map;for(let n of e.items){if(n.bornAt!==-1)continue;let e=t.get(n.cluster)??{x:0,y:0,n:0};e.x+=n.x,e.y+=n.y,e.n++,t.set(n.cluster,e)}return[...t.values()].map(e=>({x:e.x/e.n,y:e.y/e.n}))}function lc(e,t,n,r){sc(e,t,n,or,r);let i=r*.8%1;e.save(),e.strokeStyle=`rgba(255, 255, 255, ${.9*(1-i)})`,e.lineWidth=2.5,w(e,t,n.x,n.y,10+i*22),e.stroke(),e.restore()}function uc(e,t,n,r){e.save(),e.strokeStyle=`rgba(255, 255, 255, 0.8)`,e.lineWidth=2.5,w(e,t,n.x,n.y,12+Math.sin(r*6)*1.5),e.stroke(),e.restore()}function dc(e,t,n,r){for(let[i,a]of n.twins){let o=n.items.filter(e=>e.cluster===i||e.cluster===a),s=o.find(e=>e.cluster===i),c=o.find(e=>e.cluster===a);if(!s||!c)continue;let l=0,u=0;for(let e of o)l+=e.x,u+=e.y;l/=o.length,u/=o.length;let d=Math.atan2(c.y-s.y,c.x-s.x),f=0,p=0;for(let e of o){let t=e.x-l,n=e.y-u;f=Math.max(f,Math.abs(t*Math.cos(d)+n*Math.sin(d))),p=Math.max(p,Math.abs(-t*Math.sin(d)+n*Math.cos(d)))}let m=Math.min(1,(n.time-Math.max(0,s.bornAt))/.6),h=.75+Math.sin(r*2.4)*.25;e.save(),w(e,t,l,u,p+24,0,f+26,d),e.globalAlpha=.3*m*h,e.strokeStyle=`#ffb22e`,e.lineWidth=9,e.stroke(),e.globalAlpha=.95*m*h,e.strokeStyle=`#fff3c4`,e.lineWidth=2.2,e.setLineDash([4,9]),e.lineDashOffset=r*14,e.stroke(),e.restore()}}function el(e,t,n,r,i){let a=n.trail;if(a.length<32)return;let o=n.skater,s=1/0,c=null;for(let e=0;e<a.length-30;e++){let t=Math.hypot(a[e].x-o.x,a[e].y-o.y);t<s&&(s=t,c=a[e])}if(!c||s>=83.2)return;let l=1-s/83.2;e.save(),e.globalAlpha=.4+.6*l,e.strokeStyle=i,e.lineWidth=3,w(e,t,c.x,c.y,8+5*Math.sin(r*10),1),e.stroke(),e.restore()}function tl(e,t,n,r){e.save(),e.globalCompositeOperation=`lighter`,e.fillStyle=`#ffffff`,e.beginPath(),e.moveTo(t,n-r),e.lineTo(t+r*.2,n),e.lineTo(t,n+r),e.lineTo(t-r*.2,n),e.closePath(),e.moveTo(t-r,n),e.lineTo(t,n+r*.2),e.lineTo(t+r,n),e.lineTo(t,n-r*.2),e.closePath(),e.fill(),e.restore()}function nl(e,t,n,r,i,a,o,s){let c=Math.hypot(i,a)||1,l=i/c,u=a/c;e.save(),e.strokeStyle=s?`rgba(255, 120, 90, 0.5)`:`rgba(255, 255, 255, 0.75)`,e.lineCap=`round`,e.lineWidth=2.5;for(let i=0;i<3;i++){let a=(i-1)*o*.6,s=t.toScreen(n-l*o*1.3-u*a,r-u*o*1.3+l*a,2),c=t.toScreen(n-l*o*(2.6+i%2)-u*a,r-u*o*(2.6+i%2)+l*a,2);e.beginPath(),e.moveTo(s.x,s.y),e.lineTo(c.x,c.y),e.stroke()}e.restore()}function rl(e,t,n,r,i,a){let o=a*.5%1;e.save(),e.strokeStyle=`rgba(190, 235, 255, ${.6*(1-o)})`,e.lineWidth=1.5,w(e,t,n,r,i*(.3+o*.6),.5),e.stroke(),e.restore()}function il(e,t,n,r){let i=n.gust;if(!i)return;let{width:a,height:o}=n.setup,s=n.time,c=s<i.startAt?(s-i.warnAt)/(i.startAt-i.warnAt)*.5:s<i.endAt?1-(s-i.startAt)/(i.endAt-i.startAt)*.6:0;if(c<=0)return;let l=Math.cos(i.angle),u=Math.sin(i.angle);e.save(),e.lineCap=`round`,e.strokeStyle=`#ffffff`,e.lineWidth=2;let d=Math.hypot(a,o);for(let n=0;n<26;n++){let i=n*97.13,s=i*7.31%1*d-d/2,f=(r*.55+i%1)%1*d*1.4-d*.7,p=a/2+l*f-u*s,m=o/2+u*f+l*s,h=26+n%4*12;e.globalAlpha=c*(.35+n%3*.12);let g=t.toScreen(p-l*h,m-u*h,18),_=t.toScreen(p,m,18);e.beginPath(),e.moveTo(g.x,g.y),e.lineTo(_.x,_.y),e.stroke()}e.restore()}var al=e=>1-(1-e)**3;function ol(e,t,n){for(let r of n.flashes){let i=r.life/r.max;if(e.save(),nc(e,t,r.polygon,!0,1),e.lineJoin=`round`,r.tone===`water`)e.strokeStyle=`rgba(160, 210, 255, ${.7*i})`,e.lineWidth=2.5,e.stroke();else if(r.tone===`gold`){e.globalCompositeOperation=`lighter`;let t=n.reduceFlash?.35:1;for(let[n,r]of[[22,.16],[10,.4]])e.strokeStyle=`rgba(255, 180, 60, ${r*i*t})`,e.lineWidth=n,e.stroke();e.globalCompositeOperation=`source-over`,e.strokeStyle=`rgba(255, 250, 230, ${i})`,e.lineWidth=2.6+2*i,e.stroke()}else e.strokeStyle=`rgba(255, 255, 255, ${.8*i})`,e.lineWidth=2+4*i,e.stroke();e.restore()}e.save();for(let r of n.rings){let n=1-r.life/r.max,i=r.from+(r.to-r.from)*al(n);e.strokeStyle=r.color,e.globalAlpha=1-n,e.lineWidth=(r.width+.5)*(1-n*.6),e.setLineDash(r.dashed?[6,7]:[]),w(e,t,r.x,r.y,i,1),e.stroke()}e.setLineDash([]),e.globalAlpha=1;for(let r of n.shards){let n=r.life/r.max,i=(r.a.x+r.b.x)/2,a=(r.a.y+r.b.y)/2,o=Math.cos(r.rot),s=Math.sin(r.rot),c=(r.a.x-i)*o-(r.a.y-a)*s+i,l=(r.a.x-i)*s+(r.a.y-a)*o+a,u=t.toScreen(c,l,4),d=t.toScreen(2*i-c,2*a-l,4);e.strokeStyle=r.color,e.globalAlpha=n,e.lineWidth=3,e.lineCap=`round`,e.beginPath(),e.moveTo(u.x,u.y),e.lineTo(d.x,d.y),e.stroke()}for(let r of n.particles){let n=r.life/r.max,i=t.toScreen(r.x,r.y,r.kind===`spark`?14:3),a=r.size*i.scale*1.15;if(e.globalAlpha=Math.min(1,n*1.5),e.fillStyle=r.color,r.kind===`spark`){let t=a*(.6+n);e.save(),e.translate(i.x,i.y),e.rotate(r.rot),e.beginPath(),e.moveTo(0,-t*2),e.lineTo(t*.4,0),e.lineTo(0,t*2),e.lineTo(-t*.4,0),e.closePath(),e.moveTo(-t*2,0),e.lineTo(0,t*.4),e.lineTo(t*2,0),e.lineTo(0,-t*.4),e.closePath(),e.fill(),e.restore()}else e.beginPath(),e.arc(i.x,i.y,Math.max(1,a*(r.kind===`bubble`?1+(1-n):n+.3)),0,Math.PI*2),e.fill(),r.kind===`snow`&&(e.strokeStyle=`rgba(40, 90, 170, 0.5)`,e.lineWidth=1,e.stroke())}e.restore()}function sl(e,t,n){e.save(),e.textAlign=`center`,e.textBaseline=`middle`;for(let r of n.popups){if(r.delay>0)continue;let n=1-r.life/r.max,i=n<.25?os(n/.25):1,a=n>.7?1-(n-.7)/.3:1,o=t.toScreen(r.x,r.y,40+n*30),s=r.size*i*Math.max(.9,Math.min(1.5,o.scale*1.25));e.globalAlpha=Math.max(0,a),e.font=`800 ${s}px ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`,e.lineWidth=s*.2,e.strokeStyle=`rgba(20, 30, 80, 0.85)`,e.lineJoin=`round`,e.strokeText(r.text,o.x,o.y),e.fillStyle=r.color,e.fillText(r.text,o.x,o.y)}e.restore()}var cl=40*Math.PI/180,ll=class e{pose;width;height;lakeWidth;lakeHeight;eye;tanV;tanH;fwd;up;constructor(e,t,n){this.pose=e,this.width=t.width,this.height=t.height,this.lakeWidth=n.width,this.lakeHeight=n.height;let r=Math.cos(e.pitch),i=Math.sin(e.pitch);this.eye=[e.tx,e.distance*r,e.tz+e.distance*i],this.fwd=[0,-r,-i],this.up=[0,i,-r],this.tanV=Math.tan(e.fov*Math.PI/360),this.tanH=this.tanV*(t.width/t.height)}toScreen(e,t,n=0){let r=e-this.lakeWidth/2-this.eye[0],i=n-this.eye[1],a=t-this.lakeHeight/2-this.eye[2],o=r*this.fwd[0]+i*this.fwd[1]+a*this.fwd[2],s=i*this.up[1]+a*this.up[2],c=r/(o*this.tanH),l=s/(o*this.tanV);return{x:(c+1)/2*this.width,y:(1-l)/2*this.height,scale:this.height/(2*this.tanV*o),depth:o}}toWorld(e,t){let n=e/this.width*2-1,r=1-t/this.height*2,i=this.fwd[0]+n*this.tanH,a=this.fwd[1]+this.up[1]*r*this.tanV,o=this.fwd[2]+this.up[2]*r*this.tanV;if(a>=0)return null;let s=-this.eye[1]/a;return{x:this.eye[0]+i*s+this.lakeWidth/2,y:this.eye[2]+o*s+this.lakeHeight/2}}withTarget(t){return new e({...this.pose,tz:t},{width:this.width,height:this.height},{width:this.lakeWidth,height:this.lakeHeight})}},ul=6;function dl(e,t,n,r){for(let i=0;i<40;i++){let i=(n+r)/2;e(i)<t?n=i:r=i}return(n+r)/2}function eu(e){let{screen:t,lake:n,band:r,fov:i}=e,a=(e,r)=>new ll({tx:0,tz:r,distance:e,pitch:cl,fov:i},t,n),o=n.height+ul,s=e=>{let i=a(e,0);return i.toScreen(-6,o).x>=r.side&&i.toScreen(n.width+ul,o).x<=t.width-r.side},c=t.height-r.top-r.bottom,l=e=>{let t=a(e,0);return t.toScreen(n.width/2,o).y-t.toScreen(n.width/2,-6).y},u=50,d=2e4;for(let t=0;t<40;t++){let t=(u+d)/2;s(t)&&(!e.whole||l(t)<=c)?d=t:u=t}let f=d,p=e=>t=>-a(f,t).toScreen(n.width/2,e).y,m=n.height*2,h=dl(p(-6),-r.top,-m,m);if(e.whole){let n=dl(p(o),-(t.height-r.bottom),-m,m),i=e.align===`bottom`?n:(h+n)/2;return{base:a(f,i),tzMin:i,tzMax:i,followTop:0,followBottom:t.height}}let g=t.height*(e.followBottom??.58),_=Math.min(g,Math.max(r.top+40,t.height*(e.followTop??.24))),v=dl(p(o),-g,-m,m);return{base:a(f,h),tzMin:h,tzMax:Math.max(h,v),followTop:_,followBottom:g}}function tu(e,t,n){if(e.tzMin===e.tzMax)return e.tzMin;let r=e.base.lakeHeight,i=t=>-e.base.withTarget(t).toScreen(n.x,n.y).y,a=-i(t),o=t;return a>e.followBottom?o=dl(i,-e.followBottom,e.tzMin-r,e.tzMax+r):a<e.followTop&&(o=dl(i,-e.followTop,e.tzMin-r,e.tzMax+r)),Math.min(e.tzMax,Math.max(e.tzMin,o))}var nu=`smycka.progress.v1`;function ru(){try{return globalThis.localStorage??null}catch{return null}}function iu(e){try{let t=ru()?.getItem(e);return t?JSON.parse(t):null}catch{return null}}function au(e,t){let n=ru();if(!n)return!1;try{return n.setItem(e,JSON.stringify(t)),!0}catch{return!1}}var ou={title:`Frostloop`,tagline:`Close the loop. Keep the treasure.`,play:`Skate`,again:`Skate again`,upgrades:`Upgrades`,lakes:`Lakes`,album:`Album`,daily:`Daily`,settings:`Settings`,close:`Close`,back:`Back`,skater:`Skater`,hold:`Hold to turn`,holdLeft:`Hold left`,holdRight:`Hold right`,keysHint:`← → or A D to turn`,followHint:`Drag anywhere to steer`,followSub:`Or just hold still: the skater circles the coins`,mouseHint:`Click, then steer with the mouse`,mouseSub:`← → also turn`,fingerHint:`The skater follows your finger`,runComplete:`Run complete`,dailyComplete:`Daily lake`,coinsEarned:`Coins earned`,loops:`Loops`,bestLoop:`Best loop`,breaks:`Breaks`,missions:`Missions`,missionDone:`Mission complete`,newLake:`New lake unlocked`,personalBest:`New best on this lake`,relicFound:`Relic for the album`,relicSurfaced:`A relic surfaced`,outfitUnlocked:`New outfit`,toNext:`{n} coins to {upgrade} {level}`,upgradeReady:`You can buy {upgrade} {level}`,allUpgrades:`Every upgrade bought`,doubleCoins:`Double coins`,continue:`Continue`,completeToUnlock:`Get 2 stars and 2 missions on {lake}`,missionsOf:`{n} of 3 missions`,max:`Max`,level:`Level {n}`,paused:`Paused`,noWebgl:`This browser cannot draw the 3D lake. Try an up-to-date Chrome, Edge, Firefox or Safari, or turn on hardware acceleration.`,resume:`Resume`,quit:`End run`,control:`Steering`,controlFollow:`Drag`,controlStick:`Finger`,controlOne:`One button`,controlHalves:`Two halves`,"controlHelp.follow":`Drag anywhere and the skater turns the way you drag, so your thumb never covers the ice. With a mouse the skater follows the cursor.`,"controlHelp.joystick":`The skater follows your fingertip itself (or the mouse cursor).`,"controlHelp.two-halves":`Hold the left or right side of the screen to turn that way.`,"controlHelp.one-button":`Hold anywhere to turn left, let go to skate straight.`,shake:`Screen shake`,sound:`Sound`,music:`Music`,musicToggle:`Music on or off`,circleIt:`Circle it`,reduceFlash:`Reduce flashing`,on:`On`,off:`Off`,iceCollapsed:`Ice cracked`,gust:`Gust`,wear:`Wear`,wearing:`Wearing`,outfitLake:`All missions on {lake}`,outfitAlbum:`Complete the album`,albumHint:`One frozen relic surfaces per run. Loop it to keep it. The full album earns the Gilded outfit.`,notFound:`Not found yet`,dailyTitle:`Daily lake`,dailyHint:`Same lake and twist for everyone today. Reach the target to keep your streak.`,dailyLocked:`Opens after your first lake`,dailyTarget:`Target {n} coins`,targetLabel:`Target`,bestLabel:`Today's best`,dailyDoneToday:`Done today`,dailyBest:`Today's best {n}`,dailyStreak:`{n}-day streak`,dailyDone:`Done today · +{n}`,dailyReward:`Reward {n} coins`,dailyNext:`Next lake in {h} h {m} min`,dailyPlay:`Skate the daily lake`,saveFailed:`This browser is not saving progress (private mode). Your coins last until you close the tab.`,"lake.pond":`Village Pond`,"lake.mountain":`Mountain Lake`,"lake.forest":`Pine Lake`,"lake.fjord":`Night Fjord`,"lake.glacier":`Glacier Bay`,"lake.canal":`Frozen Canal`,"lake.aurora":`Aurora Lake`,"lake.crater":`Star Crater`,"lakeDesc.pond":`Coins and crystals. Snowballs roll across your trail.`,"lakeDesc.mountain":`Thin ice: keep the cracks outside your loop.`,"lakeDesc.forest":`Snowdrifts slow you down. Amber is worth 4.`,"lakeDesc.fjord":`Golden fish glide under the ice. Mind the curling stone.`,"lakeDesc.glacier":`Gusts push you off your line. Crystals everywhere.`,"lakeDesc.canal":`Fishing holes trip you up. Pucks fly fast.`,"lakeDesc.aurora":`Aurora orbs drift across the ice, worth 5 each.`,"lakeDesc.crater":`Everything at once. The last lake.`,"upgrade.blade":`Blade`,"upgrade.blade.desc":`Longer trail for bigger loops`,"upgrade.speed":`Skates`,"upgrade.speed.desc":`Faster gliding`,"upgrade.stamina":`Stamina`,"upgrade.stamina.desc":`Longer runs`,"mission.bestLoop":`Catch {n} treasures in one loop`,"mission.runCoins":`Earn {n} coins in one run`,"mission.streak":`Close {n} loops in a row without a break`,"mission.loops":`Close {n} loops in one run`,"mission.cleanLoops":`Close {n} loops before your first break`,"mission.catch.gem":`Catch {n} crystals in one run`,"mission.catch.amber":`Catch {n} amber in one run`,"mission.catch.fish":`Catch {n} golden fish in one run`,"mission.catch.orb":`Catch {n} aurora orbs in one run`,"twist.goldRush":`Crystal rush`,"twist.longBlade":`Long blade`,"twist.swift":`Swift skates`,"twist.crowded":`Treasure field`,"twist.calm":`Calm ice`,"twistDesc.goldRush":`Far more crystals than usual.`,"twistDesc.longBlade":`Your trail is much longer today.`,"twistDesc.swift":`You skate faster today.`,"twistDesc.crowded":`More treasure on the ice at once.`,"twistDesc.calm":`Fewer hazards, no wind.`,"outfit.classic":`Classic`,"outfit.pine":`Pine`,"outfit.arctic":`Arctic`,"outfit.ember":`Ember`,"outfit.plum":`Plum`,"outfit.midnight":`Midnight`,"outfit.aurora":`Aurora`,"outfit.gilded":`Gilded`,"relic.key-round":`Cottage key`,"relic.bell":`Sleigh bell`,"relic.coffee":`Tin cup`,"relic.compass":`Brass compass`,"relic.tent":`Camp lantern`,"relic.mountain-snow":`Summit badge`,"relic.feather":`Owl feather`,"relic.leaf":`Silver leaf`,"relic.trees":`Carved pine`,"relic.anchor":`Ship anchor`,"relic.ship-wheel":`Helm wheel`,"relic.fish":`Golden lure`,"relic.telescope":`Spyglass`,"relic.snowflake":`Ice crystal`,"relic.gem":`Blue diamond`,"relic.lamp":`Street lamp`,"relic.watch":`Pocket watch`,"relic.bike":`Tin bicycle`,"relic.moon-star":`Moon charm`,"relic.sparkles":`Star dust`,"relic.orbit":`Orrery`,"relic.crown":`Ice crown`,"relic.medal":`Old medal`,"relic.hourglass":`Hourglass`,trails:`Trails`,followSubSolo:`Now you draw the loop round the coins`,mouseSubSolo:`Circle the coins with the cursor · ← → also turn`,starNext:`{n} more for the next star`,starsAll:`All three stars`,starsHint:`Lake score: your 3 best runs added up`,newStar:`New star`,"trail.frost":`Frost`,"trail.mint":`Mint`,"trail.ember":`Ember`,"trail.rose":`Rose`,"trail.aurora":`Aurora`,"trail.sun":`Sunrise`,"trail.violet":`Violet`,"trail.prism":`Prism`},su={title:`Frostloop`,tagline:`Uzavři smyčku. Poklad je tvůj.`,play:`Bruslit`,again:`Znovu na led`,upgrades:`Vylepšení`,lakes:`Jezera`,album:`Album`,daily:`Denní`,settings:`Nastavení`,close:`Zavřít`,back:`Zpět`,skater:`Bruslař`,hold:`Drž a zatáčej`,holdLeft:`Drž vlevo`,holdRight:`Drž vpravo`,keysHint:`← → nebo A D zatáčí`,followHint:`Táhni kdekoli a zatáčej`,followSub:`Nebo jen drž prst: bruslař objede mince`,mouseHint:`Klikni a řiď myší`,mouseSub:`Zatáčí i ← →`,fingerHint:`Bruslař jede za prstem`,runComplete:`Jízda skončila`,dailyComplete:`Denní jezero`,coinsEarned:`Získané mince`,loops:`Smyčky`,bestLoop:`Nejlepší smyčka`,breaks:`Přetržení`,missions:`Mise`,missionDone:`Mise splněna`,newLake:`Nové jezero odemčeno`,personalBest:`Nový rekord na tomto jezeře`,relicFound:`Relikvie do alba`,relicSurfaced:`Vynořila se relikvie`,outfitUnlocked:`Nový oblek`,toNext:`Ještě {n} mincí na {upgrade} {level}`,upgradeReady:`Můžeš koupit {upgrade} {level}`,allUpgrades:`Všechna vylepšení koupená`,doubleCoins:`Dvojnásobek mincí`,continue:`Pokračovat`,completeToUnlock:`Získej 2 hvězdy a 2 mise na jezeře {lake}`,missionsOf:`{n} ze 3 misí`,max:`Max`,level:`Úroveň {n}`,paused:`Pauza`,noWebgl:`Tento prohlížeč neumí vykreslit 3D jezero. Zkus aktuální Chrome, Edge, Firefox nebo Safari, nebo zapni hardwarovou akceleraci.`,resume:`Pokračovat`,quit:`Ukončit jízdu`,control:`Řízení`,controlFollow:`Tažení`,controlStick:`Za prstem`,controlOne:`Jedno tlačítko`,controlHalves:`Dvě poloviny`,"controlHelp.follow":`Táhni kdekoli a bruslař zatáčí směrem tahu, takže palec nezakrývá led. S myší jede bruslař za kurzorem.`,"controlHelp.joystick":`Bruslař jede přímo za špičkou prstu (nebo za kurzorem myši).`,"controlHelp.two-halves":`Drž levou nebo pravou stranu obrazovky a zatáčíš tím směrem.`,"controlHelp.one-button":`Drž kdekoli a zatáčíš doleva, pusť a jedeš rovně.`,shake:`Otřesy obrazovky`,sound:`Zvuk`,music:`Hudba`,musicToggle:`Zapnout nebo vypnout hudbu`,circleIt:`Objeď ji`,reduceFlash:`Omezit blikání`,on:`Zap.`,off:`Vyp.`,iceCollapsed:`Led praskl`,gust:`Poryv`,wear:`Obléct`,wearing:`Na sobě`,outfitLake:`Všechny mise na jezeře {lake}`,outfitAlbum:`Dokonči album`,albumHint:`V každé jízdě se vynoří jedna zamrzlá relikvie. Objeď ji a je tvoje. Celé album přinese zlatý oblek.`,notFound:`Zatím nenalezeno`,dailyTitle:`Denní jezero`,dailyHint:`Dnes pro všechny stejné jezero i zvláštnost. Dosáhni cíle a udržíš sérii.`,dailyLocked:`Otevře se po prvním jezeře`,dailyTarget:`Cíl {n} mincí`,targetLabel:`Cíl`,bestLabel:`Dnešní maximum`,dailyDoneToday:`Dnes splněno`,dailyBest:`Dnešní maximum {n}`,dailyStreak:`Série {n} dní`,dailyDone:`Dnes splněno · +{n}`,dailyReward:`Odměna {n} mincí`,dailyNext:`Další jezero za {h} h {m} min`,dailyPlay:`Bruslit na denním jezeře`,saveFailed:`Tento prohlížeč neukládá postup (anonymní režim). Mince vydrží, dokud kartu nezavřeš.`,"lake.pond":`Rybník u vsi`,"lake.mountain":`Horské jezero`,"lake.forest":`Borové jezero`,"lake.fjord":`Noční fjord`,"lake.glacier":`Ledovcová zátoka`,"lake.canal":`Zamrzlý kanál`,"lake.aurora":`Jezero polární záře`,"lake.crater":`Hvězdný kráter`,"lakeDesc.pond":`Mince a krystaly. Přes stopu se valí sněhové koule.`,"lakeDesc.mountain":`Tenký led: praskliny nech mimo smyčku.`,"lakeDesc.forest":`Závěje tě zpomalí. Jantar má hodnotu 4.`,"lakeDesc.fjord":`Pod ledem plují zlaté ryby. Pozor na curlingový kámen.`,"lakeDesc.glacier":`Poryvy větru tě vychýlí. Krystaly všude.`,"lakeDesc.canal":`Rybářské díry tě podrazí. Puky létají rychle.`,"lakeDesc.aurora":`Po ledu plují koule polární záře, každá za 5.`,"lakeDesc.crater":`Všechno najednou. Poslední jezero.`,"upgrade.blade":`Čepel`,"upgrade.blade.desc":`Delší stopa na větší smyčky`,"upgrade.speed":`Brusle`,"upgrade.speed.desc":`Rychlejší jízda`,"upgrade.stamina":`Výdrž`,"upgrade.stamina.desc":`Delší jízdy`,"mission.bestLoop":`Chyť {n} pokladů do jedné smyčky`,"mission.runCoins":`Získej {n} mincí v jedné jízdě`,"mission.streak":`Uzavři {n} {loopWord} za sebou bez přetržení`,"mission.loops":`Uzavři {n} {loopWord} v jedné jízdě`,"mission.cleanLoops":`Uzavři {n} {loopWord} před prvním přetržením`,"mission.catch.gem":`Chyť {n} krystalů v jedné jízdě`,"mission.catch.amber":`Chyť {n} jantarů v jedné jízdě`,"mission.catch.fish":`Chyť {n} zlaté ryby v jedné jízdě`,"mission.catch.orb":`Chyť {n} koule polární záře v jedné jízdě`,"twist.goldRush":`Krystalová horečka`,"twist.longBlade":`Dlouhá čepel`,"twist.swift":`Rychlé brusle`,"twist.crowded":`Pole pokladů`,"twist.calm":`Klidný led`,"twistDesc.goldRush":`Mnohem víc krystalů než obvykle.`,"twistDesc.longBlade":`Dnes máš mnohem delší stopu.`,"twistDesc.swift":`Dnes jezdíš rychleji.`,"twistDesc.crowded":`Na ledě je víc pokladů najednou.`,"twistDesc.calm":`Méně nebezpečí, žádný vítr.`,"outfit.classic":`Klasika`,"outfit.pine":`Borovice`,"outfit.arctic":`Arktida`,"outfit.ember":`Žhavé uhlí`,"outfit.plum":`Švestka`,"outfit.midnight":`Půlnoc`,"outfit.aurora":`Polární záře`,"outfit.gilded":`Zlatý`,"relic.key-round":`Klíč od chalupy`,"relic.bell":`Rolnička ze saní`,"relic.coffee":`Plecháček`,"relic.compass":`Mosazný kompas`,"relic.tent":`Táborová lucerna`,"relic.mountain-snow":`Odznak z vrcholu`,"relic.feather":`Soví pero`,"relic.leaf":`Stříbrný list`,"relic.trees":`Vyřezávaná borovice`,"relic.anchor":`Lodní kotva`,"relic.ship-wheel":`Kormidlo`,"relic.fish":`Zlatá třpytka`,"relic.telescope":`Dalekohled`,"relic.snowflake":`Ledový krystal`,"relic.gem":`Modrý diamant`,"relic.lamp":`Pouliční lampa`,"relic.watch":`Kapesní hodinky`,"relic.bike":`Plechové kolo`,"relic.moon-star":`Měsíční přívěsek`,"relic.sparkles":`Hvězdný prach`,"relic.orbit":`Planetárium`,"relic.crown":`Ledová koruna`,"relic.medal":`Stará medaile`,"relic.hourglass":`Přesýpací hodiny`,trails:`Stopy`,followSubSolo:`Teď smyčku kolem mincí kreslíš ty`,mouseSubSolo:`Krouž kurzorem kolem mincí · zatáčí i ← →`,starNext:`Ještě {n} na další hvězdu`,starsAll:`Všechny tři hvězdy`,starsHint:`Skóre jezera: součet tvých 3 nejlepších jízd`,newStar:`Nová hvězda`,"trail.frost":`Mráz`,"trail.mint":`Máta`,"trail.ember":`Žhavá`,"trail.rose":`Růže`,"trail.aurora":`Polární záře`,"trail.sun":`Svítání`,"trail.violet":`Fialka`,"trail.prism":`Duha`},cu=ou,lu=`en`;function T(e,t={}){let n=Number(t.n);return t={loopWord:n>=2&&n<=4?`smyčky`:`smyček`,...t},cu[e].replace(/\{(\w+)\}/g,(e,n)=>String(t[n]??``))}function E(e){return String(Math.round(e)).replace(/\B(?=(\d{3})+(?!\d))/g,` `)}var uu=`https://sdk.crazygames.com/crazygames-sdk-v3.js`,du=18e4;function ed(){return new Promise((e,t)=>{let n=document.createElement(`script`);n.src=uu,n.onload=()=>e(),n.onerror=()=>t(Error(`CrazyGames SDK failed to load`)),document.head.append(n)})}var td=`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,nd=`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,rd={arrowUpCircle:`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,hourglass:td,joystick:`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,snowflake:nd,star:`<!-- @license lucide-static v1.94.0 - ISC -->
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
`},id={"key-round":`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,snowflake:nd,gem:`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,hourglass:td},ad=new Map;function od(e){let t=ad.get(e);if(!t){let n=(id[e]??``).replace(`stroke="currentColor"`,`stroke="#ffd58a"`).replace(`stroke-width="2"`,`stroke-width="2.2"`);t=new Image,t.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(n)}`,ad.set(e,t)}return t.complete&&t.naturalWidth>0?t:null}var sd={pond:{iceCentre:`#d4f6ff`,iceEdge:`#6cc3ec`,iceDeep:`58, 150, 210`,lights:[`255, 196, 100`,`255, 176, 90`,`110, 225, 255`],skyTop:`#4f6fd0`,skyMid:`#9a8ad8`,skyHorizon:`#ffd8c2`,aurora:[`120, 230, 255`],auroraStrength:.45,hills:[`#9a9ad6`,`#c4c4ee`],snow:`#eef0fb`,ambientSky:`#e6efff`,ambientGround:`#b9b0dc`,sun:`#ffe6cc`,decor:[`pines`,`reeds`],pine:`#2c6f6a`,rock:`#8d8fb8`,outside:`#9fbde6`,accent:`#ffcf5a`},mountain:{iceCentre:`#e3defe`,iceEdge:`#8a8fe6`,iceDeep:`96, 100, 210`,lights:[`255, 160, 210`,`180, 160, 255`,`110, 225, 255`],skyTop:`#3c3b98`,skyMid:`#8a6cc6`,skyHorizon:`#ffbccc`,aurora:[`255, 170, 220`,`170, 150, 255`],auroraStrength:.7,hills:[`#7c74c4`,`#b3a8e6`],snow:`#efe8fc`,ambientSky:`#ece6ff`,ambientGround:`#b6a4dc`,sun:`#ffd8e4`,decor:[`rocks`,`pines`],pine:`#3c5a78`,rock:`#8a83b6`,outside:`#a79bd8`,accent:`#ff9fd0`},forest:{iceCentre:`#d2fbef`,iceEdge:`#5dbdbb`,iceDeep:`50, 150, 150`,lights:[`130, 255, 196`,`255, 186, 100`,`110, 225, 255`],skyTop:`#2f6f96`,skyMid:`#7fb0c0`,skyHorizon:`#ffe4b0`,aurora:[`120, 255, 196`],auroraStrength:.55,hills:[`#5f9a9a`,`#9cc8c2`],snow:`#eef6f4`,ambientSky:`#e8fff8`,ambientGround:`#a8c8c0`,sun:`#fff0cc`,decor:[`pines`],pine:`#1f6450`,rock:`#7f9a98`,outside:`#9cd0c8`,accent:`#ffb347`},fjord:{iceCentre:`#cfeaff`,iceEdge:`#5a92dc`,iceDeep:`50, 100, 200`,lights:[`255, 196, 100`,`110, 225, 255`,`150, 130, 255`],skyTop:`#23306e`,skyMid:`#3f5aa6`,skyHorizon:`#8fe8d8`,aurora:[`90, 255, 200`,`150, 110, 255`,`90, 255, 200`],auroraStrength:1.1,hills:[`#46558f`,`#7d8cc4`],snow:`#e8eefb`,ambientSky:`#e0ecff`,ambientGround:`#9eaad8`,sun:`#d8f4ff`,decor:[`rocks`,`pines`],pine:`#28566e`,rock:`#6a76a6`,outside:`#7f9ad0`,accent:`#7ee8ff`},glacier:{iceCentre:`#ebfdff`,iceEdge:`#82d2ee`,iceDeep:`80, 180, 225`,lights:[`150, 240, 255`,`100, 205, 255`,`225, 250, 255`],skyTop:`#5f90dc`,skyMid:`#9cc0ee`,skyHorizon:`#f4f9ff`,aurora:[`150, 240, 255`],auroraStrength:.5,hills:[`#9cc0e6`,`#d4e8f8`],snow:`#f4f8ff`,ambientSky:`#f0f8ff`,ambientGround:`#bcd4ec`,sun:`#ffffff`,decor:[`iceblocks`,`rocks`],pine:`#3a6e80`,rock:`#9ab4d0`,outside:`#b8daf2`,accent:`#8ff3ff`},canal:{iceCentre:`#e8ebfa`,iceEdge:`#93a2d0`,iceDeep:`110, 120, 190`,lights:[`255, 206, 130`,`255, 176, 100`,`255, 226, 170`],skyTop:`#46508e`,skyMid:`#9a88b8`,skyHorizon:`#ffcc98`,aurora:[`255, 196, 130`],auroraStrength:.3,hills:[`#8c84b0`,`#b8aed0`],snow:`#f2eef6`,ambientSky:`#f4eeff`,ambientGround:`#c0b0c8`,sun:`#ffdcb0`,decor:[`lamps`,`pines`],pine:`#3c5e5a`,rock:`#9a8ea8`,outside:`#b4a8cc`,accent:`#ffc978`},aurora:{iceCentre:`#e2d8ff`,iceEdge:`#7468d6`,iceDeep:`96, 80, 200`,lights:[`180, 140, 255`,`120, 255, 214`,`255, 150, 226`],skyTop:`#1f1d5c`,skyMid:`#3e3a9a`,skyHorizon:`#7af0cc`,aurora:[`110, 255, 210`,`180, 120, 255`,`255, 130, 220`,`110, 255, 210`],auroraStrength:1.5,hills:[`#4a4596`,`#7a74c4`],snow:`#ece8fc`,ambientSky:`#e6e0ff`,ambientGround:`#a49ad8`,sun:`#dcfff2`,decor:[`pines`,`rocks`],pine:`#2c4e6e`,rock:`#7a74ae`,outside:`#8c84d0`,accent:`#b9a3ff`},crater:{iceCentre:`#f1e6fa`,iceEdge:`#9a86c4`,iceDeep:`130, 100, 180`,lights:[`255, 206, 100`,`255, 166, 70`,`150, 130, 255`],skyTop:`#3a2f6a`,skyMid:`#8a5c9a`,skyHorizon:`#ffb070`,aurora:[`255, 206, 120`,`150, 130, 255`],auroraStrength:.7,hills:[`#7a6090`,`#a888b0`],snow:`#f0e8f2`,ambientSky:`#f6ecff`,ambientGround:`#c0a4c4`,sun:`#ffd4a8`,decor:[`rocks`],pine:`#4a4a64`,rock:`#8a7896`,outside:`#b49cc4`,accent:`#ffd86b`}};function D(e,t={},...n){let r=document.createElement(e);for(let[e,n]of Object.entries(t))r.setAttribute(e,n);for(let e of n)e&&r.append(e);return r}function O(e){let t=D(`span`,{class:`icon`,"aria-hidden":`true`});return t.innerHTML=rd[e],t}function k(e,t,n,r={}){let i=D(`button`,{class:e,type:`button`,...r},...t);return i.addEventListener(`click`,n),i}function cd(){return D(`span`,{class:`coin-dot`,"aria-hidden":`true`})}function ld(e,t){return D(`span`,{class:`pill`,"data-testid":t},cd(),E(e))}function A(e){return T(`lake.${e}`)}function ud(e){return T(`upgrade.${e}`)}function dd(e){return T(e.kind===`catch`?`mission.catch.${e.item}`:`mission.${e.kind}`,{n:e.target})}function j(e,t,...n){return D(`div`,{class:`scrim`},D(`div`,{class:`panel`,role:`dialog`,"aria-modal":`true`,"aria-label":e,"data-testid":t},...n))}function M(e,t,...n){return D(`div`,{class:`panel-head`},D(`h2`,{},e),...n,function(e){return k(`icon-btn`,[O(`x`)],e,{"aria-label":T(`close`),"data-testid":`close`})}(t))}function ef(e){return D(`div`,{class:`track`,"aria-hidden":`true`},...d.map(t=>D(`i`,{class:`${at(e,t.id)>=2?`done`:b(e,t.id)?`open`:``}${t.id===e.lake?` here`:``}`})))}function tf(e,t,n){let r=ut(e),i=r!==null&&r.cost<=e.coins,a=(e,t,n,r,i=!1,a)=>k(`tile`,[O(e),D(`span`,{},t),a?D(`small`,{},a):null,i?D(`b`,{class:`badge`,"aria-hidden":`true`}):null],n,{"data-testid":r});return D(`div`,{class:`title-screen`},D(`div`,{class:`title-top`},ld(e.coins,`title-coins`),D(`div`,{class:`row`},k(`icon-btn`,[O(e.settings.music?`music`:`volumeX`)],n.toggleMusic,{"aria-label":T(`musicToggle`),"aria-pressed":String(e.settings.music),"data-testid":`music-toggle`}),k(`icon-btn`,[O(`settings`)],n.settings,{"aria-label":T(`settings`),"data-testid":`open-settings`}))),D(`div`,{class:`logo`},D(`h1`,{},`Frost`,D(`span`,{},`loop`)),D(`p`,{},T(`tagline`))),D(`div`,{class:`title-actions`},D(`div`,{class:`progress-line`},D(`span`,{},A(e.lake)),ef(e)),k(`btn btn-primary`,[O(`play`),T(`play`),D(`small`,{},`· ${A(e.lake)}`)],n.play,{"data-testid":`play`}),D(`div`,{class:`tiles`},a(`arrowUpCircle`,T(`upgrades`),n.shop,`open-shop`,i),a(`map`,T(`lakes`),n.lakes,`open-lakes`),a(`bookOpen`,T(`album`),n.album,`open-album`,!1,`${e.relics.length}/${te.length}`),t.dailyOpen?a(`calendar`,T(`daily`),n.daily,`open-daily`,!t.dailyDoneToday,e.daily.streak>0?`${e.daily.streak}×`:void 0):null),t.saveFailed?D(`p`,{class:`note`},T(`saveFailed`)):null))}function nf(e,t,n){let r=t?`+${e.reward}`:n===null?`0/${e.target}`:`${Math.min(n,e.target)}/${e.target}`;return D(`div`,{class:`mission${t?` done`:``}`},O(t?`check`:`target`),D(`span`,{},dd(e)),D(`span`,{class:`muted num`},r))}function rf(e,t,n=!1){let r=st(e,t),i=ot(e,t),a=f(t).stars[r],o=D(`span`,{class:`stars`,role:`img`,"aria-label":`${r}/3`},...[0,1,2].map(e=>D(`span`,{class:e<r?`on`:``},O(`star`))));if(n)return o;let s=a===void 0?1:Math.min(1,i/a);return D(`div`,{class:`star-line`,"data-testid":`stars`},o,D(`span`,{class:`muted small`},a===void 0?T(`starsAll`):T(`starNext`,{n:E(a-i)})),D(`i`,{style:`--k:${s.toFixed(3)}`,title:T(`starsHint`)}))}function af(e,t,n){let r=t.progress,i=t.unlocked[t.unlocked.length-1],a=D(`span`,{"data-testid":`earned`},`0`),o=[];for(let e of t.completed){let t=_(e);o.push(D(`div`,{class:`reward`},O(`check`),D(`span`,{},`${T(`missionDone`)}: ${dd(t)}`),D(`b`,{class:`num`},`+${t.reward}`)))}t.dailyDone&&o.push(D(`div`,{class:`reward`},O(`flame`),D(`span`,{},T(`dailyStreak`,{n:r.daily.streak})),D(`b`,{class:`num`},`+${t.bonus}`)));for(let e of t.newRelics)o.push(sf(e));for(let e of t.outfits)o.push(D(`div`,{class:`reward`},O(`shirt`),D(`span`,{},`${T(`outfitUnlocked`)}: ${T(`outfit.${e}`)}`)));t.starsAfter>t.starsBefore&&o.push(D(`div`,{class:`reward star-won`},O(`star`),D(`span`,{},`${T(`newStar`)}: ${A(e.lake)}`),rf(r,e.lake,!0)));for(let e of t.unlocked)o.push(D(`div`,{class:`banner`},O(`snowflake`),`${T(`newLake`)}: ${A(e)}`));let s=ut(r),c;if(s===null)c=D(`div`,{class:`hook`},T(`allUpgrades`));else{let e=r.upgrades[s.id]+2,t=r.coins>=s.cost,n=Math.min(1,r.coins/s.cost);c=D(`div`,{class:`hook${t?` ready`:``}`,"data-testid":`next-upgrade`},D(`span`,{},t?T(`upgradeReady`,{upgrade:ud(s.id),level:e}):T(`toNext`,{n:s.cost-r.coins,upgrade:ud(s.id),level:e})),D(`i`,{style:`--k:${n.toFixed(3)}`}))}let l=e.daily?null:D(`div`,{class:`list compact`},...v(e.lake).map(t=>nf(t,r.missions.includes(t.id),on(t.id,e)))),u=k(`btn btn-primary`,i?[O(`play`),A(i)]:[O(`play`),T(`again`)],n.again,{"data-testid":`again`}),d=k(`btn btn-secondary`,[O(`arrowUpCircle`),T(`upgrades`)],n.shop,{"data-testid":`results-shop`}),f=[D(`div`,{class:`row lead`},d,u)];if(n.doubleCoins&&e.coins>0){let t=n.doubleCoins,r=k(`btn btn-offer`,[O(`film`),T(`doubleCoins`)],async()=>{r.disabled=!0,await t()?(a.textContent=E(e.coins*2),r.remove()):r.disabled=!1},{"data-testid":`double-coins`});f=[D(`div`,{class:`row lead`},r,u),D(`div`,{class:`row lead`},d)]}let p=D(`div`,{class:`panel results`,role:`dialog`,"aria-modal":`true`,"aria-label":T(`runComplete`),"data-testid":`results`},M(e.daily?T(`dailyComplete`):T(`runComplete`),n.home),D(`div`,{class:`big-number`},cd(),a),D(`div`,{class:`muted center`},t.personalBest?D(`span`,{class:`best`},O(`star`),T(`personalBest`)):T(`coinsEarned`)),D(`div`,{class:`stats`},D(`div`,{class:`stat`},D(`b`,{},String(e.loops)),D(`span`,{},T(`loops`))),D(`div`,{class:`stat`},D(`b`,{},String(e.bestLoop)),D(`span`,{},T(`bestLoop`))),D(`div`,{class:`stat`},D(`b`,{},String(e.breaks+e.collapses)),D(`span`,{},T(`breaks`)))),...o,e.daily?null:rf(r,e.lake),l,c,...f),m=[...p.querySelectorAll(`button`)];for(let e of m)e.disabled=!0;setTimeout(()=>{for(let e of m)e.disabled=!1},700);let h=performance.now(),g=Math.min(1200,300+e.coins*6),ee=t=>{let n=Math.min(1,(t-h)/g);a.textContent=E(e.coins*(1-(1-n)**3)),n<1&&requestAnimationFrame(ee)};return requestAnimationFrame(ee),D(`div`,{class:`scrim`},p)}function of(e){let t=D(`span`,{class:`glyph`,"aria-hidden":`true`});return t.innerHTML=id[e]??``,t}function sf(e){return D(`div`,{class:`reward relic-found`},D(`span`,{class:`relic-tile found`},of(e)),D(`span`,{},`${T(`relicFound`)}: ${T(`relic.${e}`)}`))}var cf={blade:`ruler`,speed:`gauge`,stamina:`hourglass`},lf=null,uf=new Map;function df(e){let t=document.createElement(`canvas`),n=Math.min(2,devicePixelRatio||1);t.width=64*n,t.height=64*n,t.className=`outfit-preview`;let r=y.find(t=>t.id===e);if(!r||!lf)return t;let i=uf.get(e);return i||(i=lf(r,128),uf.set(e,i)),t.getContext(`2d`)?.drawImage(i,0,0,t.width,t.height),t}function ep(e,t,n){let r=D(`div`,{class:`segmented tabs`,role:`tablist`},k(``,[T(`upgrades`)],()=>n.tab(`upgrades`),{role:`tab`,"aria-selected":String(t===`upgrades`),"aria-pressed":String(t===`upgrades`),"data-testid":`tab-upgrades`}),k(``,[T(`skater`)],()=>n.tab(`skater`),{role:`tab`,"aria-selected":String(t===`skater`),"aria-pressed":String(t===`skater`),"data-testid":`tab-skater`}),k(``,[T(`trails`)],()=>n.tab(`trails`),{role:`tab`,"aria-selected":String(t===`trails`),"aria-pressed":String(t===`trails`),"data-testid":`tab-trails`})),i=D(`div`,{class:`list`},...p.map(t=>{let r=e.upgrades[t.id],i=lt(e,t.id),a=D(`div`,{class:`pips`},...t.costs.map((e,t)=>D(`i`,{class:t<r?`on`:``}))),o=i===null?D(`span`,{class:`muted`},T(`max`)):k(`buy${e.coins>=i?` ready`:``}`,[cd(),E(i)],()=>n.buy(t.id),{"data-testid":`buy-${t.id}`,"aria-label":`${ud(t.id)} ${T(`level`,{n:r+2})}, ${i}`,...e.coins<i?{disabled:``}:{}});return D(`div`,{class:`card`},O(cf[t.id]),D(`div`,{},D(`h3`,{},ud(t.id)),D(`div`,{class:`muted`},T(`upgrade.${t.id}.desc`)),a),o)})),a=D(`div`,{class:`grid outfits`},...y.map(t=>{let r=e.outfits.includes(t.id),i=e.outfit===t.id,a=t.unlock,o,s=!0;return i?o=D(`span`,{class:`muted`},T(`wearing`)):r?o=D(`span`,{},T(`wear`)):`coins`in a?(o=D(`span`,{class:`price`},cd(),E(a.coins)),s=e.coins>=a.coins):(o=D(`span`,{class:`muted small`},O(`lock`),`lake`in a?T(`outfitLake`,{lake:A(a.lake)}):T(`outfitAlbum`)),s=dt(e,t.id)),k(`outfit${i?` selected`:``}${r?``:` locked`}`,[df(t.id),D(`b`,{},T(`outfit.${t.id}`)),o],()=>n.outfit(t.id),{"data-testid":`outfit-${t.id}`,...s&&!i?{}:{disabled:``}})})),o=D(`div`,{class:`grid outfits trails`},...ne.map(t=>{let r=e.trails.includes(t.id),i=e.trail===t.id,a=i?D(`span`,{class:`muted`},T(`wearing`)):r?D(`span`,{},T(`wear`)):D(`span`,{class:`price`},cd(),E(t.cost)),o=!i&&(r||e.coins>=t.cost),s=D(`span`,{class:`trail-swatch`,style:`--t0:${t.colors[0]};--t1:${t.colors[1]};--t2:${t.colors[2]}`,"aria-hidden":`true`});return k(`outfit${i?` selected`:``}${r?``:` locked`}`,[s,D(`b`,{},T(`trail.${t.id}`)),a],()=>n.trail(t.id),{"data-testid":`trail-${t.id}`,...o?{}:{disabled:``}})}));return j(T(`upgrades`),`shop`,M(T(`upgrades`),n.close,ld(e.coins,`shop-coins`)),r,t===`upgrades`?i:t===`skater`?a:o)}function tp(e){let t=sd[e];return D(`span`,{class:`lake-thumb`,style:`--a:${t.iceCentre};--b:${t.iceEdge};--c:${t.accent}`,"aria-hidden":`true`})}function np(e,t,n){return j(T(`lakes`),`lakes`,M(T(`lakes`),n),D(`div`,{class:`list`},...d.map((n,r)=>{let i=b(e,n.id),a=at(e,n.id),o=[`lake-card`,e.lake===n.id?`selected`:``,i?``:`locked`].join(` `),s=i?D(`div`,{class:`lake-body`},D(`div`,{class:`muted`},T(`lakeDesc.${n.id}`)),D(`div`,{class:`list compact`},...v(n.id).map(t=>nf(t,e.missions.includes(t.id),null)))):D(`div`,{class:`muted`},T(`completeToUnlock`,{lake:A(d[r-1].id)}));return k(o,[tp(n.id),D(`div`,{class:`lake-text`},D(`h3`,{},i?null:O(`lock`),`${r+1}. ${A(n.id)}`,i?D(`small`,{class:`muted`},T(`missionsOf`,{n:a})):null),i?rf(e,n.id):null,s)],()=>{i&&t(n.id)},{"data-testid":`lake-${n.id}`,...i?{}:{"aria-disabled":`true`}})})))}function rp(e,t){return j(T(`album`),`album`,M(T(`album`),t,D(`span`,{class:`pill`},`${e.relics.length}/${te.length}`)),D(`p`,{class:`muted`},T(`albumHint`)),D(`div`,{class:`album`},...d.map(t=>D(`div`,{class:`album-row`},D(`span`,{class:`album-lake`},tp(t.id),A(t.id)),...ee[t.id].map(t=>{let n=e.relics.includes(t);return D(`span`,{class:`relic-tile${n?` found`:``}`,title:T(n?`relic.${t}`:`notFound`),"aria-label":T(n?`relic.${t}`:`notFound`),role:`img`},n?of(t):O(`snowflake`))})))))}function ip(e,t,n,r){let i=e.daily,a=i.lastDone===t.day,o=i.day===t.day?i.best:0,s=Math.floor(n/36e5),c=Math.floor(n%36e5/6e4);return j(T(`dailyTitle`),`daily`,M(T(`dailyTitle`),r.close,i.streak>0?D(`span`,{class:`pill streak-pill`},O(`flame`),T(`dailyStreak`,{n:i.streak})):null),D(`div`,{class:`daily-card`},tp(t.lake),D(`div`,{},D(`h3`,{},A(t.lake)),D(`div`,{class:`twist`},O(`star`),D(`b`,{},T(`twist.${t.twist}`)),D(`span`,{class:`muted`},T(`twistDesc.${t.twist}`))))),D(`div`,{class:`stats`},D(`div`,{class:`stat`},D(`b`,{},E(t.target)),D(`span`,{},T(`targetLabel`))),D(`div`,{class:`stat`},D(`b`,{},E(o)),D(`span`,{},T(`bestLabel`)))),D(`p`,{class:`muted`},T(`dailyHint`)),D(`p`,{class:`muted small`},a?T(`dailyDoneToday`):T(`dailyReward`,{n:rt(i.lastDone===nt(t.day)?i.streak+1:1)}),` · `,T(`dailyNext`,{h:s,m:c})),k(`btn btn-primary`,[O(`play`),T(`dailyPlay`)],r.play,{"data-testid":`daily-play`}))}function ap(e,t,n){let r=(e,t,n)=>D(`div`,{class:`segmented`,role:`group`},...t.map(([t,r])=>k(``,[r],()=>n(t),{"aria-pressed":String(t===e),"data-testid":`opt-${t}`}))),i=(e,t)=>r(e?`on`:`off`,[[`on`,T(`on`)],[`off`,T(`off`)]],e=>t(e===`on`)),a=D(`input`,{type:`range`,min:`0`,max:`100`,value:String(Math.round(e.shake*100)),"aria-label":T(`shake`)});return a.addEventListener(`change`,()=>t({...e,shake:Number(a.value)/100})),j(T(`settings`),`settings`,M(T(`settings`),n),D(`div`,{class:`setting`},D(`span`,{},T(`control`))),D(`div`,{class:`segmented controls`},...[[`follow`,T(`controlFollow`)],[`joystick`,T(`controlStick`)],[`two-halves`,T(`controlHalves`)],[`one-button`,T(`controlOne`)]].map(([n,r])=>k(``,[r],()=>t({...e,control:n}),{"aria-pressed":String(n===e.control),"data-testid":`opt-${n}`}))),D(`p`,{class:`muted small`},T(`controlHelp.${e.control}`)),D(`div`,{class:`setting`},D(`span`,{},T(`music`)),i(e.music,n=>t({...e,music:n}))),D(`div`,{class:`setting`},D(`span`,{},T(`sound`)),i(e.sound,n=>t({...e,sound:n}))),D(`div`,{class:`setting`},D(`span`,{},T(`shake`)),a),D(`div`,{class:`setting`},D(`span`,{},T(`reduceFlash`)),i(e.reduceFlash,n=>t({...e,reduceFlash:n}))))}function op(e,t){return j(T(`paused`),`pause-menu`,M(T(`paused`),e),D(`div`,{class:`row lead`},k(`btn btn-secondary`,[T(`quit`)],t,{"data-testid":`quit`}),k(`btn btn-primary`,[O(`play`),T(`resume`)],e,{"data-testid":`resume`})))}function sp(e,t,n=!1){return e===`follow`?t?D(`div`,{class:`hold-hint stacked`},O(`mousePointer`),D(`span`,{},D(`b`,{},T(`mouseHint`)),D(`small`,{},T(n?`mouseSubSolo`:`mouseSub`)))):D(`div`,{class:`hold-hint stacked`},O(`joystick`),D(`span`,{},D(`b`,{},T(`followHint`)),D(`small`,{},T(n?`followSubSolo`:`followSub`)))):t?D(`div`,{class:`key-hint`},T(e===`one-button`?`hold`:`keysHint`)):e===`joystick`?D(`div`,{class:`hold-hint`},O(`hand`),T(`fingerHint`)):e===`two-halves`?D(`div`,{class:`halves`},D(`div`,{},D(`span`,{},`←`),T(`holdLeft`)),D(`div`,{},T(`holdRight`),D(`span`,{},`→`))):D(`div`,{class:`hold-hint`},O(`hand`),T(`hold`))}var cp=`modulepreload`,lp=function(e,t){return new URL(e,t).href},up={},dp={},em=function(e){return e.pathname.endsWith(`.css`)},tm=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},nm=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=lp(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=em(i);return tm(up,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?dp[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:cp,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete dp[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(dp[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},N=document.querySelector(`#game`),rm=N.getContext(`2d`),im=document.querySelector(`#stage`),am=document.querySelector(`#hud`),P=document.querySelector(`#hint`),om=document.querySelector(`#screen`),sm=document.querySelector(`#stick`),cm=sm.querySelector(`span`),lm=!1,F=function(e){let t=null,n=!1,r=0,i=[],a=()=>t!==null&&(t.environment===`crazygames`||t.environment===`local`),o=(e,n)=>new Promise(r=>{if(!a()||!t){r(!1);return}let i=!1;t.ad.requestAd(e,{adStarted:()=>{i=!0,n.started()},adFinished:()=>{i&&n.ended(),r(!0)},adError:()=>{i&&n.ended(),r(!1)}})});return{name:`crazygames`,adsEnabled:e,async init(){try{r=Date.now(),await ed(),t=window.CrazyGames?.SDK??null,await t?.init(),t?.game.addSettingsChangeListener(e=>{for(let t of i)t(e.muteAudio===!0)})}catch{t=null}},locale:()=>a()?t?.user.systemInfo?.locale??null:null,device:()=>{let e=a()?t?.user.systemInfo?.device?.type:void 0;return e===`desktop`||e===`tablet`||e===`mobile`?e:null},forcedMute:()=>a()?t?.game.settings.muteAudio===!0:!1,onForcedMuteChange:e=>{i.push(e)},loadingStop:()=>{a()&&t?.game.loadingStop()},gameplayStart:()=>{!n&&a()&&(n=!0,t?.game.gameplayStart())},gameplayStop:()=>{n&&a()&&(n=!1,t?.game.gameplayStop())},happytime:()=>{a()&&t?.game.happytime()},async midgame(e){Date.now()-r<du||(r=Date.now(),await o(`midgame`,e))},rewarded:e=>o(`rewarded`,e)}}(!0),I=new i,L=new ss,um=document.querySelector(`#world`),dm=null,eh=matchMedia(`(prefers-reduced-motion: reduce)`),th=.75,nh=1.5,rh=20,ih=[1,.8,.65,.5],ah=0,oh=1/60,sh=0,R=function(){let e=iu(nu);return e===null?it():dn(e)}(),ch=!1,z=`title`,B=ug(),V=null,lh=ae(),H=K(B),uh=0,dh=!1,eg=!1,tg=!1,ng=!1,rg=performance.now(),ig={left:!1,right:!1},U=new Map,W=null,ag=!1,G=new Set;dg(R.settings);function og(){return innerWidth<700?64:70}function sg(){let e=innerWidth-20,t=(innerHeight-og()-10)/e;return t>=1?{width:500,height:Math.round(Math.min(960,500*t))}:{width:Math.round(Math.min(960,500/t)),height:500}}function cg(e,t){return t>=e}function lg(e){ah>=ih.length-1||(oh=oh*.97+e*.03,++sh>90&&oh>1/55&&(sh=0,oh=1/60,ah++,H=K(B)))}function K(e){let t=ih[ah],n=Math.min(2,devicePixelRatio||1),r=z===`title`,i=function(){let e=F.device();return e?e!==`desktop`:matchMedia(`(pointer: coarse)`).matches}(),a=r?th*t:n*t,o=(r?1:Math.min(nh,n))*t,s=eu({screen:{width:innerWidth,height:innerHeight},lake:{width:e.setup.width,height:e.setup.height},band:r?{top:innerHeight*(innerHeight>innerWidth?.26:.14),bottom:innerHeight*.06,side:-10}:{top:og()+(i?46:2),bottom:10,side:6},fov:rh,whole:r||!i,align:r?`centre`:`bottom`});N.width=Math.round(innerWidth*a),N.height=Math.round(innerHeight*a),dm?.setSize(innerWidth,innerHeight,o);let c=s.base.toScreen(e.setup.width/2,e.setup.height/2);return{fit:s,camera:s.base,tz:s.base.pose.tz,dpr:a,itemScale:c.scale<.9?1.3:1}}function ug(){let{width:e,height:t}=sg(),n=rn({...R,runsPlayed:3},e,t,1+Math.floor(Math.random()*1e6)),r=na({...n,duration:1e9,relic:null,lake:{...n.lake,hazards:[],wind:null}});return r.started=!0,r}function dg(e){I.enabled=e.sound,I.music=e.music,L.shakeStrength=eh.matches?0:e.shake,L.reduceFlash=e.reduceFlash||eh.matches,L.reduceMotion=eh.matches}function q(e){R=e,function(e){return au(nu,e)}(R)||(ch=!0)}function e_(){return function(e,t){let n=et(e),r=ce(n),i=t.length>0?t:[`pond`],a=i[Math.floor(r()*i.length)];return{day:e,lake:a,twist:le[Math.floor(r()*le.length)],target:ue[a],seed:n}}(de(Date.now()),function(e){return d.filter(t=>b(e,t.id)).map(e=>e.id)}(R))}var t_={started:()=>I.silence(`ad`,!0),ended:()=>I.silence(`ad`,!1)};function J(e){om.replaceChildren(...e?[e]:[]);let t=e?.querySelector(`[data-testid="play"]`)??e?.querySelector(`[data-testid="again"]`)??e?.querySelector(`button`);e&&t&&document.activeElement!==t&&!(`ontouchstart`in window)&&t.focus({preventScroll:!0})}function Y(){z=`title`,F.gameplayStop(),am.hidden=!0,P.hidden=!0,V=null,B=ug(),lh=ae(),H=K(B),L.flyers=[];let e=e_();J(tf(R,{dailyOpen:at(R,`pond`)>=2,dailyDoneToday:R.daily.lastDone===e.day,saveFailed:ch},{play:()=>a_(null),shop:()=>X(`upgrades`,Y),lakes:n_,album:()=>J(rp(R,Y)),daily:r_,settings:()=>i_(Y),toggleMusic:()=>{I.unlock();let e={...R.settings,music:!R.settings.music};q({...R,settings:e}),dg(e),Y()}}))}function X(e,t){J(ep(R,e,{buy:n=>{let r=function(e,t){let n=lt(e,t);return n===null||e.coins<n?null:{...e,coins:e.coins-n,upgrades:{...e.upgrades,[t]:e.upgrades[t]+1}}}(R,n);r&&(q(r),I.buy(),X(e,t))},outfit:n=>{let r=en(R,n);r&&(R.outfits.includes(n)?I.tap():I.buy(),q(r),X(e,t))},trail:n=>{let r=tn(R,n);r&&(R.trails.includes(n)?I.tap():I.buy(),q(r),X(e,t))},tab:e=>{I.tap(),X(e,t)},close:t}))}function n_(){J(np(R,e=>{q({...R,lake:e}),I.tap(),Y()},Y))}function r_(){let e=e_(),t=Date.parse(`${e.day}T00:00:00Z`)+864e5;J(ip(R,e,t-Date.now(),{play:()=>a_(e),close:Y}))}function i_(e){J(ap(R.settings,t=>{q({...R,settings:t}),dg(t),i_(e)},e))}function a_(e){I.unlock(),V=e;let{width:t,height:n}=sg();z=`run`,B=na(rn(R,t,n,Math.floor(Math.random()*2**31),e)),H=K(B),L.flyers=[],L.particles=[],tg=dh=!1,eg=R.runsPlayed<o_,J(null),o1(),P.hidden=!1,P.replaceChildren(s_(function(){let e=F.device();return e?e===`desktop`:ng||matchMedia(`(pointer: fine)`).matches}())),ag=!1,c0()}var o_=4;function s_(e){return sp(R.settings.control,e,!V&&nn(R.runsPlayed)<1)}async function c_(e){F.adsEnabled&&R.runsPlayed>=3&&(J(null),await F.midgame(t_)),a_(e)}function l_(){if(F.gameplayStart(),eg)return;let e=B;setTimeout(()=>{B===e&&z===`run`&&P.replaceChildren()},1200)}function u_(){z===`run`&&(z=`paused`,F.gameplayStop(),c0(),J(op(()=>{J(null),z=`run`,rg=performance.now(),B.started&&F.gameplayStart()},()=>{J(null),d_()})))}function d_(){F.gameplayStop();let e=an(B,V),t=V,n=sn(R,e);q(n.progress),(n.completed.length>0||n.dailyDone)&&I.mission(),n.newRelics.length>0&&I.relicCaught(),n.unlocked.length>0&&F.happytime(),z=`results`,am.hidden=!0,P.hidden=!0,J(af(e,n,{again:()=>void c_(t),shop:()=>X(`upgrades`,Y),home:Y,doubleCoins:F.adsEnabled?async()=>{let t=await F.rewarded(t_);return t&&q(function(e,t){return{...e,coins:e.coins+t.coins}}(R,e)),t}:void 0}))}var Z,e1,t1,n1,r1,i1,Q,a1=0;function o1(){am.hidden=!1,a1=0,e1=document.createElement(`span`),e1.textContent=`0`,Z=document.createElement(`div`),Z.className=`pill`,Z.dataset.testid=`hud-coins`;let e=document.createElement(`span`);e.className=`coin-dot`,Z.append(e,e1),t1=document.createElement(`div`),t1.className=`pill timer`,n1=document.createElement(`span`),n1.className=`num`,r1=document.createElement(`span`),r1.className=`timer-bar`,i1=document.createElement(`span`),i1.className=`streak`,t1.append(n1,i1,r1);let t=document.createElement(`button`);t.className=`pill hud-button icon`,t.setAttribute(`aria-label`,T(`paused`)),t.dataset.testid=`pause`,t.innerHTML=rd.pause,t.addEventListener(`pointerdown`,e=>e.stopPropagation()),t.addEventListener(`click`,u_),Q=function(){let e=D(`span`,{}),t=D(`b`,{class:`num`}),n=D(`div`,{class:`pill mission-chip`,"data-testid":`mission-chip`},O(`target`),e,t);return{node:n,update:(r,i,a)=>{e.textContent!==r&&(e.textContent=r),t.textContent!==i&&(t.textContent=i),n.classList.toggle(`done`,a)}}}(),s1.clear(),l1=0,am.replaceChildren(Z,t1,t,Q.node)}var s1=new Map;function c1(e,t){s1.get(e)!==t&&(s1.set(e,t),e.textContent=t)}var l1=0;function u1(){let e=Math.max(0,B.setup.duration-B.time),t=Math.ceil(e);if(c1(n1,`${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)}`),r1.style.transform=`scaleX(${(e/B.setup.duration).toFixed(3)})`,t1.classList.toggle(`low`,e<5),c1(i1,B.streak>=2?`· ×${B.streak}`:``),i1.style.color=tc(B.streak,re(R.trail).colors),c1(e1,E(a1)),l1++%6!=0)return;if(V){Q.node.hidden=P.childElementCount>0,Q.update(T(`dailyTarget`,{n:V.target}),`${E(Math.min(B.coins,V.target))}/${E(V.target)}`,B.coins>=V.target);return}let n=an(B),r=v(B.setup.lake.id).find(e=>!R.missions.includes(e.id));if(!r||P.childElementCount>0){Q.node.hidden=!0;return}Q.node.hidden=!1;let i=on(r.id,n);Q.update(dd(r),`${Math.min(i,r.target)}/${r.target}`,i>=r.target)}function d1(){let e=Z?.getBoundingClientRect();return{x:e?e.left+22:30,y:e?e.top+e.height/2:30}}function e0(e){navigator.vibrate&&navigator.vibrate(e)}function t0(e){let t=z===`run`;for(let n of e)switch(n.type){case`loop`:{let e=n.multiplier>=3;L.flash(n.polygon,`gold`,e?.7:.5),L.ring(n.centre,10,90+n.multiplier*20,`#ffe08a`,.55,4),e&&L.ring(n.centre,20,150+n.multiplier*20,`#fff2c0`,.8,2),L.burst(n.centre,14+n.multiplier*6,`#fff2c0`,260,`spark`,2.6),L.addTrauma(.18+n.multiplier*.09),e&&!L.reduceMotion&&(L.hitStop=.06);let r=d1();n.items.forEach((e,t)=>{L.burst(e,3,`#ffe9a8`,90,`spark`,1.6);let n=H.camera.toScreen(e.x,e.y,14);L.flyers.push({kind:e.kind,from:{x:n.x,y:n.y},to:r,t:0,delay:.08+t*.03,duration:.55,arrived:!1})}),L.popup({x:n.centre.x,y:n.centre.y+8},`+${n.gained}`,26,`#ffffff`,.05),n.multiplier>1&&L.popup({x:n.centre.x,y:n.centre.y-24},`×${n.multiplier}`,24+n.multiplier*6,n.multiplier>=5?`#ffc93c`:n.multiplier>=3?`#ffd86b`:`#fff4c2`,0,1.1),I.collect(n.items.length,n.multiplier),t&&(e0(e?[18,30,24]:12),n.multiplier>=5&&F.happytime(),dh||(dh=!0,P.replaceChildren()));break}case`emptyLoop`:L.flash(n.polygon,`empty`,.3),I.emptyLoop();break;case`collapse`:L.flash(n.polygon,`water`,1.1),L.ring(n.centre,6,70,`#9fd8ff`,.8,2),L.ring(n.centre,6,110,`#9fd8ff`,1.1,1.5);for(let e of n.items)L.burst(e,4,`#bfe6ff`,40,`bubble`,1.6);L.popup(n.centre,T(`iceCollapsed`),18,`#cfe9ff`,0,1.2),L.addTrauma(.45),I.collapse(),t&&e0([40,40,40]);break;case`trailBreak`:L.shatter(n.trail,tc(B.streak,re(R.trail).colors)),L.burst(n.at,10,`#e8f6ff`,140,`snow`,2),L.addTrauma(.22),I.shatter(),t&&e0(20);break;case`fall`:L.burst(n.at,18,n.cause===`hole`?`#9fd8ff`:`#e8f6ff`,160,n.cause===`hole`?`bubble`:`snow`,2.4),L.addTrauma(.35),I.fall();break;case`nearMiss`:L.burst(n.at,6,`#bff3ff`,120,`spark`,1.8),I.nearMiss();break;case`wall`:L.burst(n.at,6,`#e8f6ff`,90,`snow`,1.6);break;case`hazardIn`:L.ring(n.hazard,4,40,`#ffffff`,.6,2);break;case`relicIn`:L.ring(n.item,10,120,`#ffd58a`,1.2,2),L.ring(n.item,10,80,`#ffd58a`,.9,3),t&&(L.popup({x:n.item.x,y:n.item.y-36},T(`relicSurfaced`),15,`#ffe9b8`,0,1.6),I.relicIn());break;case`gustWarn`:t&&(L.popup({x:B.skater.x,y:B.skater.y-40},T(`gust`),16,`#e6f6ff`,0,1),I.gust());break;case`passOver`:L.ring(n.item,26,58,`#bff3ff`,.9,2,!0),t&&R.runsPlayed<2&&!dh&&L.popup({x:n.item.x,y:n.item.y-30},T(`circleIt`),15,`#dff6ff`,0,1.1),I.tick();break;case`spawn`:break;case`end`:t&&(z=`ending`,uh=.9,c0(),F.gameplayStop(),I.end())}}var n0=40,r0=12,i0=48;function a0(e,t){return H.camera.toWorld(e,t)??{x:B.skater.x,y:B.skater.y}}function o0(){let e=null;for(let t of U.values())(!e||t.downAt>e.downAt)&&(e=t);return e}function $(){let e=R.settings.control,t=G.has(`ArrowLeft`)||G.has(`KeyA`),n=G.has(`ArrowRight`)||G.has(`KeyD`);if(e===`one-button`)t=G.size>0||U.size>0,n=!1;else if(e===`two-halves`)for(let e of U.values())e.startX<innerWidth/2?t=!0:n=!0;let r={left:t,right:n},i=o0();e===`follow`?(r.coast=!0,i?(e=>{r.press=!0,Math.hypot(e.x-e.startX,e.y-e.startY)>=r0&&(r.aim=Math.atan2(e.y-e.startY,e.x-e.startX))})(i):W&&ag&&(r.target=a0(W.x,W.y))):e===`joystick`&&(r.coast=!0,i?r.target=a0(i.x,i.y-n0):W&&ag&&(r.target=a0(W.x,W.y))),ig=r,s0(e===`follow`?i:null)}function s0(e){if(sm.hidden=!e,!e)return;let t=e.x-e.startX,n=e.y-e.startY,r=Math.min(1,i0/Math.max(1,Math.hypot(t,n)));sm.style.transform=`translate(${e.startX}px, ${e.startY}px)`,cm.style.transform=`translate(${t*r}px, ${n*r}px)`}function c0(){U.clear(),G.clear(),$()}N.addEventListener(`pointerdown`,e=>{z===`run`&&(e.preventDefault(),e.pointerType===`mouse`&&(R.settings.control===`follow`||R.settings.control===`joystick`)?(W={x:e.clientX,y:e.clientY},ag=!0,$()):(N.setPointerCapture(e.pointerId),U.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,downAt:performance.now()}),$()))}),N.addEventListener(`pointermove`,e=>{let t=U.get(e.pointerId);if(t)t.x=e.clientX,t.y=e.clientY;else if(e.pointerType===`mouse`)W={x:e.clientX,y:e.clientY};else return;$()}),N.addEventListener(`pointerleave`,e=>{e.pointerType===`mouse`&&(W=null,$())});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])N.addEventListener(e,e=>{U.delete(e.pointerId)&&$()});N.addEventListener(`contextmenu`,e=>e.preventDefault());var l0=e=>e.target instanceof Element&&e.target.closest(`.panel`)!==null;addEventListener(`touchmove`,e=>l0(e)||e.preventDefault(),{passive:!1}),addEventListener(`wheel`,e=>l0(e)||e.preventDefault(),{passive:!1});var u0=new Set([`Space`,`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`,`KeyA`,`KeyD`,`Enter`]);addEventListener(`keydown`,e=>{e.code===`Escape`||e.code===`KeyP`?z===`run`&&u_():z!==`run`||!u0.has(e.code)?[`Space`,`ArrowUp`,`ArrowDown`].includes(e.code)&&e.target===document.body&&e.preventDefault():(e.preventDefault(),ng||(ng=!0,!B.started&&!F.device()&&P.replaceChildren(s_(!0))),G.add(e.code),ag=!1,$())}),addEventListener(`keyup`,e=>{G.delete(e.code),$()}),addEventListener(`blur`,()=>{c0(),u_()}),document.addEventListener(`visibilitychange`,()=>{document.hidden?(u_(),I.suspend()):I.resume()}),addEventListener(`pointerdown`,()=>I.unlock()),addEventListener(`touchend`,()=>I.unlock()),addEventListener(`keydown`,()=>I.unlock(),{once:!0}),eh.addEventListener(`change`,()=>dg(R.settings)),addEventListener(`resize`,()=>{if(z===`title`)B=ug(),lh=ae();else{let e=sg();cg(e.width,e.height)!==cg(B.setup.width,B.setup.height)&&(is(B),u_())}H=K(B)});var d0=0,ev=new Set,tv=0;function nv(e){performance.now();let t=Math.min(.1,(e-rg)/1e3);rg=e,(z===`run`||z===`title`)&&lg(t),(z===`run`||z===`title`)&&(L.hitStop<=0&&t0(ra(B,t,z===`title`?()=>se(B,lh,`two-halves`):()=>ig)),z===`run`&&B.started&&!tg&&(tg=!0,l_()),I.intensity=+(z===`run`&&B.streak>=2)),z===`ending`&&(uh-=t)<=0&&d_();let n=B.skater;d0+=t,Math.abs(n.turning)>.2&&B.time>=n.fallenUntil&&d0>.03&&(z===`run`||z===`title`)&&(d0=0,L.spray(n,n.heading,-Math.sign(n.turning))),I.skate(z===`run`,Math.abs(n.turning)>.2),L.update(t);let r=L.collectArrivals().length;if(r>0){let e=B.coins-a1;a1+=Math.ceil(e*r/(L.flyers.length+r)),Z?.classList.remove(`bump`),Z?.offsetWidth,Z?.classList.add(`bump`)}L.flyers.length===0&&(a1=B.coins),(z===`run`||z===`ending`||z===`paused`)&&u1();let i=L.shake();im.style.transform=i.x||i.y?`translate(${i.x.toFixed(1)}px, ${i.y.toFixed(1)}px) rotate(${i.roll.toFixed(4)}rad)`:``;let a=tu(H.fit,H.tz,B.skater);H.tz+=(a-H.tz)*(1-Math.exp(-t*3.5)),H.camera=H.fit.base.withTarget(H.tz),tv++%3==0&&(ev=ac(B));let o=z===`title`?ne[0].colors:re(R.trail).colors;dm?.render(B,H.camera,L,e/1e3,{outfit:ie(R.outfit),trail:o,enclosed:ev,reduceMotion:eh.matches,itemScale:H.itemScale}),oc(rm,B,H.camera,L,e/1e3,H.dpr,{guide:z===`title`||R.runsPlayed>0||V?`none`:R.settings.control===`follow`?`follow`:`hold`,target:z===`run`&&ig.target?ig.target:null,enclosed:ev,trail:o,itemScale:H.itemScale}),requestAnimationFrame(nv)}(async function(){let[,e]=await Promise.all([F.init(),nm(()=>import(`./world-CR18rio6.js`),[],import.meta.url)]);if(function(e){let t=e??globalThis.navigator?.language??`en`;lu=/^cs\b/i.test(t)?`cs`:`en`,cu=lu===`cs`?su:ou,document.documentElement.lang=lu}(F.locale()),!(dm=e.createLakeWorld(um,lm))){F.loadingStop(),J(D(`div`,{class:`scrim`},D(`div`,{class:`panel`,role:`alert`,"data-testid":`no-webgl`},D(`h2`,{},T(`title`)),D(`p`,{class:`muted`},T(`noWebgl`)))));return}let t=dm;(function(e){lf=e,uf.clear()})((e,n)=>t.outfitPortrait(e,n)),H=K(B),I.silence(`portal`,F.forcedMute()),F.onForcedMuteChange(e=>I.silence(`portal`,e)),Y(),F.loadingStop(),requestAnimationFrame(nv)})();export{o as i,od as n,cl as r,sd as t};