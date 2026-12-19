(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=60/84,t=[[45,64,67,71,72,76],[41,64,65,69,72,76],[48,62,64,67,72,74],[43,62,64,67,71,74]],n=[1,3,2,4,3,5,4,2],r=e=>440*2**((e-69)/12),i=class{enabled=!0;ctx=null;master=null;scrape=null;musicBus=null;musicOn=!0;nextEighth=0;eighth=0;intensity=0;silencedBy=new Set;silence(e,t){t?this.silencedBy.add(e):this.silencedBy.delete(e),this.ctx&&this.master&&this.master.gain.setTargetAtTime(this.silencedBy.size?0:.55,this.ctx.currentTime,.03)}unlock(){if(this.ctx){this.ctx.resume();return}this.ctx=new AudioContext,this.master=this.ctx.createGain(),this.master.gain.value=this.silencedBy.size?0:.55;let e=this.ctx.createDynamicsCompressor();this.master.connect(e).connect(this.ctx.destination),this.startScrape(),this.musicBus=this.ctx.createGain(),this.musicBus.gain.value=+!!this.musicOn;let t=this.ctx.createBiquadFilter();t.type=`lowpass`,t.frequency.value=3200,this.musicBus.connect(t).connect(this.master),this.nextEighth=this.ctx.currentTime+.1,setInterval(()=>this.scheduleMusic(),60)}get music(){return this.musicOn}set music(e){this.musicOn=e,this.ctx&&this.musicBus&&this.musicBus.gain.setTargetAtTime(+!!e,this.ctx.currentTime,.15)}suspend(){this.ctx?.suspend()}resume(){this.ctx?.resume()}scheduleMusic(){let t=this.ctx;if(t&&t.state===`running`)for(this.nextEighth<t.currentTime&&(this.nextEighth=t.currentTime+.05);this.nextEighth<t.currentTime+.3;)this.musicOn&&this.playEighth(this.eighth,this.nextEighth),this.eighth+=1,this.nextEighth+=e/2}playEighth(i,a){let o=t[Math.floor(i/8)%t.length],s=i%8;if(s===0){for(let t of o.slice(1,4))this.musicNote(r(t),a,e*4,.018,`triangle`,.6);this.musicNote(r(o[0]),a,e*1.8,.09,`sine`,.02)}s===4&&this.musicNote(r(o[0]),a,e*1.6,.06,`sine`,.02),this.musicNote(r(o[n[s]]+12),a,e*.9,s%2==0?.03:.02,`sine`,.005),this.intensity>0&&this.musicNote(r(o[n[(s+3)%8]]+24),a+e/4,e*.5,.012,`triangle`,.005)}musicNote(e,t,n,r,i,a){let o=this.ctx;if(!o||!this.musicBus)return;let s=o.createOscillator(),c=o.createGain();s.type=i,s.frequency.value=e,c.gain.setValueAtTime(0,t),c.gain.linearRampToValueAtTime(r,t+a),c.gain.exponentialRampToValueAtTime(1e-4,t+n),s.connect(c).connect(this.musicBus),s.start(t),s.stop(t+n+.05)}startScrape(){let e=this.ctx;if(!e||!this.master)return;let t=e.createBuffer(1,e.sampleRate*2,e.sampleRate),n=t.getChannelData(0);for(let e=0;e<n.length;e++)n[e]=Math.random()*2-1;let r=e.createBufferSource();r.buffer=t,r.loop=!0;let i=e.createBiquadFilter();i.type=`bandpass`,i.frequency.value=2400,i.Q.value=.8;let a=e.createGain();a.gain.value=0,r.connect(i).connect(a).connect(this.master),r.start(),this.scrape={gain:a,filter:i}}skate(e,t){if(!this.ctx||!this.scrape)return;let n=this.ctx.currentTime,r=!this.enabled||!e?0:t?.09:.035;this.scrape.gain.gain.setTargetAtTime(r,n,.06),this.scrape.filter.frequency.setTargetAtTime(t?3600:2200,n,.08)}tone(e,t,n,r,i=`sine`){let a=this.ctx;if(!a||!this.master||!this.enabled)return;let o=a.currentTime+t,s=a.createOscillator(),c=a.createGain();s.type=i,s.frequency.setValueAtTime(e,o),c.gain.setValueAtTime(0,o),c.gain.linearRampToValueAtTime(r,o+.005),c.gain.exponentialRampToValueAtTime(1e-4,o+n),s.connect(c).connect(this.master),s.start(o),s.stop(o+n+.02)}noise(e,t,n,r,i=1){let a=this.ctx;if(!a||!this.master||!this.enabled)return;let o=a.currentTime+e,s=a.createBuffer(1,Math.ceil(a.sampleRate*t),a.sampleRate),c=s.getChannelData(0);for(let e=0;e<c.length;e++)c[e]=(Math.random()*2-1)*(1-e/c.length)**2;let l=a.createBufferSource();l.buffer=s;let u=a.createBiquadFilter();u.type=`bandpass`,u.frequency.value=r,u.Q.value=i;let d=a.createGain();d.gain.value=n,l.connect(u).connect(d).connect(this.master),l.start(o)}collect(e,t){let n=[0,2,4,7,9];for(let t=0;t<Math.min(e,14);t++){let e=880*2**((n[t%5]+12*Math.floor(t/5))/12);this.tone(e,.09+t*.035,.32,.14,`triangle`),this.tone(e*2,.09+t*.035,.18,.04,`sine`)}this.tone(220,0,.35,.18+t*.03,`sine`),this.tone(330,0,.28,.08,`triangle`),t>=3&&[523.25,659.25,783.99,1046.5].forEach((t,n)=>this.tone(t,.12+Math.min(e,14)*.035+n*.03,.7,.07,`triangle`))}emptyLoop(){this.tone(392,0,.18,.06,`triangle`)}shatter(){this.noise(0,.35,.5,5200,.7);for(let e=0;e<6;e++)this.tone(2400+Math.random()*2600,e*.03,.12,.05,`square`)}collapse(){this.noise(0,.6,.7,380,.6),this.tone(110,0,.5,.25,`sine`),this.tone(82,.08,.6,.2,`sine`)}fall(){this.noise(0,.25,.6,900,.5),this.tone(160,0,.3,.2,`sine`)}nearMiss(){this.noise(0,.18,.25,1800,2)}tap(){this.tone(1200,0,.06,.05,`sine`)}buy(){[659.25,880,1318.5].forEach((e,t)=>this.tone(e,t*.06,.3,.1,`triangle`))}end(){[783.99,659.25,523.25].forEach((e,t)=>this.tone(e,t*.09,.4,.09,`triangle`))}tick(){this.tone(1760,0,.05,.05,`square`)}relicIn(){[1567.98,2093].forEach((e,t)=>this.tone(e,t*.12,.9,.05,`sine`))}relicCaught(){[783.99,987.77,1174.66,1567.98,1975.53].forEach((e,t)=>this.tone(e,.15+t*.07,.8,.07,`triangle`))}gust(){this.noise(0,1.4,.35,600,.4)}nudge(){[659.25,987.77].forEach((e,t)=>this.tone(e,t*.11,.35,.06,`sine`))}mission(){[523.25,659.25,783.99,1046.5,1318.5].forEach((e,t)=>this.tone(e,t*.08,.6,.08,`triangle`))}},a={coin:1,gem:3,amber:4,orb:5,fish:8,relic:10},o={coin:11,gem:12,amber:12,orb:13,fish:16,relic:15},s=1.5,c=[1,1,.6,.3],l=.55,u=(e,t,n=16)=>({kind:`snowball`,radius:n,speed:t,appearsAt:e}),d=[{id:`pond`,itemTarget:16,clusterSize:[4,7],mix:{gem:.12},fish:0,orbs:0,cracks:0,edgeCrackChance:0,drifts:0,holes:0,wind:null,hazards:[u(8,55),u(22,60)],unlockedBy:null,stars:[100,200,330]},{id:`mountain`,itemTarget:17,clusterSize:[5,8],mix:{gem:.2},fish:0,orbs:0,cracks:2,edgeCrackChance:.45,drifts:0,holes:0,wind:null,hazards:[u(4,62),u(16,68,18)],unlockedBy:`pond`,stars:[170,360,540]},{id:`forest`,itemTarget:17,clusterSize:[5,8],mix:{gem:.1,amber:.16},fish:0,orbs:0,cracks:0,edgeCrackChance:.2,drifts:4,holes:0,wind:null,hazards:[u(4,64),u(14,66),u(26,70)],unlockedBy:`mountain`,stars:[250,520,800]},{id:`fjord`,itemTarget:16,clusterSize:[6,10],mix:{gem:.2},fish:3,orbs:0,cracks:2,edgeCrackChance:.3,drifts:0,holes:0,wind:null,hazards:[u(3,70),{kind:`stone`,radius:14,speed:125,appearsAt:12}],unlockedBy:`forest`,stars:[300,620,950]},{id:`glacier`,itemTarget:17,clusterSize:[6,9],mix:{gem:.38},fish:0,orbs:0,cracks:1,edgeCrackChance:.3,drifts:0,holes:0,wind:{every:9,duration:3,strength:70},hazards:[u(3,70,18),u(15,74)],unlockedBy:`fjord`,stars:[340,700,1080]},{id:`canal`,itemTarget:17,clusterSize:[6,10],mix:{gem:.16,amber:.12},fish:0,orbs:0,cracks:0,edgeCrackChance:.25,drifts:0,holes:2,wind:null,hazards:[{kind:`puck`,radius:9,speed:135,appearsAt:5},{kind:`puck`,radius:9,speed:140,appearsAt:18},u(24,70)],unlockedBy:`glacier`,stars:[420,860,1300]},{id:`aurora`,itemTarget:15,clusterSize:[6,10],mix:{gem:.22},fish:0,orbs:4,cracks:1,edgeCrackChance:.3,drifts:2,holes:2,wind:null,hazards:[u(3,72),{kind:`stone`,radius:14,speed:130,appearsAt:14}],unlockedBy:`canal`,stars:[440,900,1350]},{id:`crater`,itemTarget:16,clusterSize:[7,11],mix:{gem:.22,amber:.1},fish:2,orbs:2,cracks:2,edgeCrackChance:.35,drifts:0,holes:2,wind:{every:11,duration:2.5,strength:60},hazards:[u(3,74),{kind:`stone`,radius:14,speed:130,appearsAt:10}],unlockedBy:`aurora`,stars:[520,1050,1600]}];function f(e){let t=d.find(t=>t.id===e);if(!t)throw Error(`Unknown lake ${e}`);return t}var p=[{id:`blade`,values:[650,720,790,860,930,1e3,1080,1160,1240],costs:[12,30,60,110,400,650,950,1300]},{id:`speed`,values:[170,178,186,194,202,210,220,230,240],costs:[20,45,85,140,480,720,1e3,1400]},{id:`stamina`,values:[35,38,41,44,47,50,54,58,62],costs:[15,35,70,120,420,680,980,1350]}];function m(e){let t=p.find(t=>t.id===e);if(!t)throw Error(`Unknown upgrade ${e}`);return t}var h=(e,t,n,r,i)=>({id:`${e}-${t===`catch`?i:t}${n}`,lake:e,kind:t,target:n,reward:r,...i?{item:i}:{}}),g=[h(`pond`,`bestLoop`,6,10),h(`pond`,`streak`,3,15),h(`pond`,`loops`,6,15),h(`mountain`,`bestLoop`,8,20),h(`mountain`,`streak`,4,20),h(`mountain`,`cleanLoops`,4,25),h(`forest`,`catch`,5,25,`amber`),h(`forest`,`loops`,7,25),h(`forest`,`bestLoop`,9,30),h(`fjord`,`catch`,2,30,`fish`),h(`fjord`,`bestLoop`,10,35),h(`fjord`,`streak`,4,35),h(`glacier`,`catch`,12,35,`gem`),h(`glacier`,`cleanLoops`,5,40),h(`glacier`,`bestLoop`,10,40),h(`canal`,`loops`,9,45),h(`canal`,`streak`,4,45),h(`canal`,`catch`,4,50,`amber`),h(`aurora`,`catch`,3,50,`orb`),h(`aurora`,`bestLoop`,10,55),h(`aurora`,`cleanLoops`,4,55),h(`crater`,`cleanLoops`,4,60),h(`crater`,`catch`,2,60,`fish`),h(`crater`,`bestLoop`,12,80)];function _(e){let t=g.find(t=>t.id===e);if(!t)throw Error(`Unknown mission ${e}`);return t}function v(e){return g.filter(t=>t.lake===e)}var ee={pond:[`key-round`,`bell`,`coffee`],mountain:[`compass`,`tent`,`mountain-snow`],forest:[`feather`,`leaf`,`trees`],fjord:[`anchor`,`ship-wheel`,`fish`],glacier:[`telescope`,`snowflake`,`gem`],canal:[`lamp`,`watch`,`bike`],aurora:[`moon-star`,`sparkles`,`orbit`],crater:[`crown`,`medal`,`hourglass`]},y=Object.values(ee).flat(),te=[{id:`classic`,coat:[`#4d6b8c`,`#14233a`],hat:`#f2ede6`,scarf:`#ff6b4a`,unlock:{coins:0}},{id:`pine`,coat:[`#4f7a62`,`#16302a`],hat:`#efe6d2`,scarf:`#e8b04a`,unlock:{coins:120}},{id:`arctic`,coat:[`#eef4fa`,`#9fb4c8`],hat:`#7ee8ff`,scarf:`#3f7fd6`,unlock:{lake:`mountain`}},{id:`ember`,coat:[`#3a3a42`,`#121216`],hat:`#ff9b3d`,scarf:`#ff9b3d`,unlock:{coins:260}},{id:`plum`,coat:[`#6d4f8c`,`#2a1840`],hat:`#ffd86b`,scarf:`#ffd86b`,unlock:{lake:`fjord`}},{id:`midnight`,coat:[`#1f2a36`,`#05080c`],hat:`#7ee8ff`,scarf:`#2fd3c2`,unlock:{coins:480}},{id:`aurora`,coat:[`#2a5a6c`,`#1a1440`],hat:`#b9a3ff`,scarf:`#6effc8`,unlock:{lake:`aurora`}},{id:`gilded`,coat:[`#f3d27a`,`#9c6a14`],hat:`#fff6d8`,scarf:`#fff6d8`,unlock:{album:!0}}],ne=[{id:`frost`,colors:[`#7ee8ff`,`#b9a3ff`,`#ffd86b`],cost:0},{id:`mint`,colors:[`#6effc8`,`#7ee8ff`,`#fff2a8`],cost:350},{id:`ember`,colors:[`#ff9b3d`,`#ff6b4a`,`#ffd86b`],cost:600},{id:`rose`,colors:[`#ff8fc8`,`#d79bff`,`#ffe0f0`],cost:900},{id:`aurora`,colors:[`#6effc8`,`#b9a3ff`,`#ff8fc8`],cost:1300},{id:`sun`,colors:[`#ffd86b`,`#ffb347`,`#fff6d8`],cost:1800},{id:`violet`,colors:[`#9d8bff`,`#c77dff`,`#7ee8ff`],cost:2400},{id:`prism`,colors:[`#ff6b6b`,`#ffd86b`,`#6effc8`],cost:3200}];function re(e){let t=ne.find(t=>t.id===e);if(!t)throw Error(`Unknown trail ${e}`);return t}function ie(e){let t=te.find(t=>t.id===e);if(!t)throw Error(`Unknown outfit ${e}`);return t}function ae(){return{circling:0,lastHeading:0,target:null,retargetAt:0}}function oe(e){let t=null,n=-1/0;for(let r of e.items){let i=0,o=0,s=0,c=0;for(let t of e.items)Math.hypot(t.x-r.x,t.y-r.y)>=52*.9||(o++,i+=a[t.kind],s+=t.x,c+=t.y);let l={x:s/o,y:c/o},u=e.cracks.some(e=>Math.hypot(e.x-l.x,e.y-l.y)<62.4),d=e.zones.some(e=>e.kind===`hole`&&Math.hypot(e.x-l.x,e.y-l.y)<104+e.radius),f=Math.hypot(l.x-e.skater.x,l.y-e.skater.y),p=(o+i)*20-f*.25-(u?400:0)-(d?250:0);p>n&&(n=p,t=l)}return t}function se(e,t,n){if(!e.started)return{left:!0,right:!1};let r=e.skater,i=r.heading-t.lastHeading;t.lastHeading=r.heading,Math.abs(i)>1&&(i=0),(e.time>=t.retargetAt||!t.target)&&(t.target=oe(e),t.retargetAt=e.time+.6);let a=t.target;if(!a)return{left:!1,right:!1};for(let i of e.zones){if(i.kind!==`hole`)continue;let e=i.x-r.x,a=i.y-r.y,o=e*Math.cos(r.heading)+a*Math.sin(r.heading),s=e*Math.sin(r.heading)-a*Math.cos(r.heading);if(o>0&&o<120&&Math.abs(s)<i.radius+14)return t.circling=0,s<0||n===`one-button`?{left:!0,right:!1}:{left:!1,right:!0}}if(t.circling>0){if(t.circling+=Math.abs(i),t.circling>Math.PI*2.4||e.trail.length<=2)t.circling=0;else return{left:!0,right:!1}}let o=Math.cos(r.heading),s=Math.sin(r.heading),c=a.x-r.x,l=a.y-r.y,u=c*o+l*s,d=c*s-l*o,f=r.x+52*Math.cos(r.heading-Math.PI/2),p=r.y+52*Math.sin(r.heading-Math.PI/2);if(Math.hypot(f-a.x,p-a.y)<52*.45)return t.circling=1e-4,{left:!0,right:!1};if(n===`two-halves`){let e=d-52;return Math.abs(e)<8&&u>0?{left:!1,right:!1}:e>0?{left:!0,right:!1}:{left:!1,right:!0}}return u<0||d>54.6?{left:!0,right:!1}:{left:!1,right:!1}}function ce(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}var le=[`goldRush`,`longBlade`,`swift`,`crowded`,`calm`],ue={pond:80,mountain:110,forest:150,fjord:170,glacier:180,canal:200,aurora:190,crater:260};function de(e){return new Date(e).toISOString().slice(0,10)}function fe(e){let t=0x811c9dc5;for(let n of e)t=Math.imul(t^n.charCodeAt(0),16777619);return t>>>0}function pe(e){let t=f(e.lake);switch(e.twist){case`goldRush`:return{...t,mix:{...t.mix,gem:(t.mix.gem??0)+.3}};case`crowded`:return{...t,itemTarget:t.itemTarget+6};case`calm`:return{...t,hazards:t.hazards.slice(0,1),wind:null};case`longBlade`:case`swift`:return t}}function me(e){return de(Date.parse(`${e}T00:00:00Z`)-864e5)}function he(e){return 40+10*Math.min(Math.max(e-1,0),7)}d.map(e=>e.id);var ge=.45,b=58,_e=2.6;function et(e,t){let n=(t-e)%(Math.PI*2);return n<=-Math.PI?n+=Math.PI*2:n>Math.PI&&(n-=Math.PI*2),n}function tt(e,t,n,r,i=b){let a=t.x-e.x,o=t.y-e.y,s=Math.hypot(a,o);if(s<34)return n;let c=Math.atan2(o,a),l=et(e.heading,c),u=Math.abs(l)<.2&&n!==0?Math.sign(n):l<0?-1:1,d=i>0?Math.asin(Math.min(1,i/s))+Math.max(0,(i-s)/i)*.6:0;return nt(e.heading,c-u*d,n,r)}function nt(e,t,n,r){let i=et(e,t),a=Math.max(-1,Math.min(1,i/ge));Math.abs(i)>_e&&n!==0&&(a=Math.sign(n));let o=7*r;return n+Math.max(-o,Math.min(o,a-n))}var rt=1.2,it=3,at=3,ot=b,st=92,ct=.4,lt=1,ut=300;function dt(){return{target:null,lastLoopAt:0,nudgedAt:-1/0,nudges:0,show:!1}}function ft(e,t){return!t&&e<3}function pt(e){let t=new Map;for(let n of e.items){if(n.cluster<0||e.time<n.bornAt)continue;let r=t.get(n.cluster)??{x:0,y:0,n:0,reach:0};r.x+=n.x,r.y+=n.y,r.n++,t.set(n.cluster,r)}for(let n of e.items){let e=t.get(n.cluster);if(!e)continue;let r=Math.hypot(n.x-e.x/e.n,n.y-e.y/e.n)+o[n.kind];r>e.reach&&(e.reach=r)}return t}function mt(e,t){let n=pt(e),r=(t,n,r)=>{let i={x:n.x/n.n,y:n.y/n.n};return{cluster:t,centre:i,radius:Math.max(ot,Math.min(st,n.reach+16)),side:r??function(e,t){let n=e.skater;return et(n.heading,Math.atan2(t.y-n.y,t.x-n.x))>=0?1:-1}(e,i)}};if(t){let i=n.get(t.cluster);if(i&&i.n>=Math.min(at,2)){let n=Math.hypot(i.x/i.n-e.skater.x,i.y/i.n-e.skater.y)>2*t.radius;return r(t.cluster,i,n?null:t.side)}}let i=e.skater,a=null,o=1/0,{width:s,height:c}=e.setup;for(let[e,t]of n){if(t.n<at)continue;let n=t.x/t.n,r=t.y/t.n,l=Math.max(ot,Math.min(st,t.reach+16))+12;if(n<l||r<l||n>s-l||r>c-l)continue;let u=Math.hypot(t.x/t.n-i.x,t.y/t.n-i.y),d=(u+(u>ut?400:0))/(1+.08*Math.min(10,t.n));d<o&&(o=d,a=[e,t])}return a?r(a[0],a[1],null):null}function ht(e,t){let n=e.skater,r=t.centre.x-n.x,i=t.centre.y-n.y,a=Math.hypot(r,i),o=Math.atan2(i,r),s=a>t.radius?Math.asin(t.radius/a):Math.PI/2+(t.radius-a)/t.radius*.6,c=Math.max(0,1-Math.abs(a-t.radius)/(.5*t.radius))*Math.min(lt,n.speed/t.radius*ct);return o-t.side*s+t.side*c}function gt(e,t,n=1/0){let r=e.trail,i=0,a=0,o=Math.atan2(e.skater.y-t.y,e.skater.x-t.x),s=e.skater;for(let e=r.length-1;e>=0&&a<n;e--){let n=r[e],c=Math.atan2(n.y-t.y,n.x-t.x),l=o-c;l>Math.PI?l-=Math.PI*2:l<-Math.PI&&(l+=Math.PI*2),i+=l,o=c,a+=Math.hypot(n.x-s.x,n.y-s.y),s=n}return i}function _t(e,t,n){for(let r of n)r.type===`loop`&&(e.lastLoopAt=t.time,e.nudgedAt=-1/0,e.target=null);if(!t.started||t.ended)return e.show=!1,!1;e.target=mt(t,e.target);let r=t.time-e.lastLoopAt,i=!1;r>=8&&t.time-e.nudgedAt>=8&&e.target&&(e.nudgedAt=t.time,e.nudges++,i=!0);let a=t.time<t.skater.fallenUntil,o=t.time-e.nudgedAt<8,s=t.setup.tutorial===!0&&t.loops===0;return e.show=e.target!==null&&!a&&!s&&!t.closing&&r>=rt&&(t.loops<it||o),i}function en(){return{version:5,coins:0,upgrades:{blade:0,speed:0,stamina:0},missions:[],lake:`pond`,runsPlayed:0,bestRun:0,bestByLake:{},topRuns:{},relics:[],outfit:`classic`,outfits:[`classic`],trail:`frost`,trails:[`frost`],daily:{day:null,best:0,lastDone:null,streak:0},settings:{control:`follow`,shake:1,sound:!0,music:!0,reduceFlash:!1},unlocked:[`pond`]}}function tn(e,t){return v(t).filter(t=>e.missions.includes(t.id)).length}function nn(e,t){return(e.topRuns[t]??[]).reduce((e,t)=>e+t,0)}function rn(e,t){return function(e,t){return e.stars.filter(e=>t>=e).length}(f(t),nn(e,t))}function an(e,t){let n=f(t).unlockedBy;return n===null||tn(e,n)>=2&&rn(e,n)>=2}function on(e,t){return e.unlocked.includes(t)||an(e,t)}function sn(e){return d.filter(t=>on(e,t.id)).map(e=>e.id)}function cn(e,t){return m(t).values[e.upgrades[t]]}function ln(e,t){return m(t).costs[e.upgrades[t]]??null}function un(e){let t=null;for(let n of[`blade`,`speed`,`stamina`]){let r=ln(e,n);r!==null&&(t===null||r<t.cost)&&(t={id:n,cost:r})}return t}function dn(e,t){let n=ie(t).unlock;return`coins`in n?!0:`lake`in n?tn(e,n.lake)===v(n.lake).length:y.every(t=>e.relics.includes(t))}function fn(e,t){if(e.outfits.includes(t))return{...e,outfit:t};let n=ie(t).unlock;if(!dn(e,t))return null;let r=`coins`in n?n.coins:0;return e.coins<r?null:{...e,coins:e.coins-r,outfits:[...e.outfits,t],outfit:t}}function pn(e,t){if(e.trails.includes(t))return{...e,trail:t};let n=ne.find(e=>e.id===t);return!n||e.coins<n.cost?null:{...e,coins:e.coins-n.cost,trails:[...e.trails,t],trail:t}}function mn(e){return c[e]??0}function hn(e,t,n,r,i=null){let a=cn(e,`blade`),o=cn(e,`speed`);return i?{lake:pe(i),width:t,height:n,duration:cn(e,`stamina`),trailLength:i.twist===`longBlade`?a+250:a,speed:i.twist===`swift`?o+25:o,seed:i.seed,relic:null}:{lake:f(e.lake),width:t,height:n,duration:e.runsPlayed===0?30:cn(e,`stamina`),trailLength:a,speed:o,seed:r,relic:e.runsPlayed<2?null:function(e,t){return ee[t].find(t=>!e.relics.includes(t))??null}(e,e.lake),assist:mn(e.runsPlayed),tutorial:e.runsPlayed<2,coach:ft(e.runsPlayed,!1)}}function gn(e,t=null){return{lake:t?t.lake:e.setup.lake.id,coins:e.coins,loops:e.loops,breaks:e.breaks,collapses:e.collapses,bestLoop:e.bestLoop,bestStreak:e.bestStreak,cleanLoops:e.cleanLoops,caught:{...e.caught},relics:[...e.relics],daily:t}}function _n(e,t){let n=_(e);switch(n.kind){case`bestLoop`:return t.bestLoop;case`runCoins`:return t.coins;case`streak`:return t.bestStreak;case`loops`:return t.loops;case`cleanLoops`:return t.cleanLoops;case`catch`:return n.item?t.caught[n.item]:0}}function er(e,t){return e.lastDone!==null&&t<=e.lastDone}function tr(e,t){let n=t.daily?[]:v(t.lake).filter(n=>!e.missions.includes(n.id)&&_n(n.id,t)>=n.target).map(e=>e.id),r=n.reduce((e,t)=>e+_(t).reward,0),i=t.relics.filter(t=>!e.relics.includes(t)),a=e.bestByLake[t.lake]??0,o=!t.daily&&a>0&&t.coins>a,s=e.daily,c=0,l=!1;if(t.daily){let e=t.daily.day;if((s.day===null||e>=s.day)&&(s={...s,day:e,best:s.day===e?Math.max(s.best,t.coins):t.coins}),t.coins>=t.daily.target&&!er(s,e)){let t=s.lastDone===me(e)?s.streak+1:1;s={...s,lastDone:e,streak:t},c=he(t),l=!0}}let u={...e,coins:e.coins+t.coins+r+c,missions:[...e.missions,...n],runsPlayed:e.runsPlayed+1,bestRun:Math.max(e.bestRun,t.coins),bestByLake:t.daily?e.bestByLake:{...e.bestByLake,[t.lake]:Math.max(a,t.coins)},topRuns:t.daily?e.topRuns:{...e.topRuns,[t.lake]:function(e,t){return[...e,t].sort((e,t)=>t-e).slice(0,3)}(e.topRuns[t.lake]??[],t.coins)},relics:[...e.relics,...i],daily:s},f=d.filter(t=>!on(e,t.id)&&on(u,t.id)).map(e=>e.id);u.unlocked=sn(u);let{progress:p,granted:m}=function(e){let t=te.filter(t=>!(`coins`in t.unlock)&&!e.outfits.includes(t.id)&&dn(e,t.id)).map(e=>e.id);return{progress:t.length?{...e,outfits:[...e.outfits,...t]}:e,granted:t}}(u),h=f[f.length-1]??p.lake;return{progress:{...p,lake:h},completed:n,unlocked:f,newRelics:i,outfits:m,bonus:r+c,personalBest:o,dailyDone:l,starsBefore:t.daily?0:rn(e,t.lake),starsAfter:t.daily?0:rn(p,t.lake)}}var nr={"pond-loop5":`pond-bestLoop5`,"pond-earn40":`pond-runCoins40`,"mountain-loop8":`mountain-bestLoop8`,"fjord-loop10":`fjord-bestLoop10`,"forest-loops9":`forest-loops7`,"canal-loops11":`canal-loops9`},x=e=>typeof e==`object`&&!!e&&!Array.isArray(e);function S(e,t=2**53-1){return typeof e==`number`&&Number.isFinite(e)?Math.min(t,Math.max(0,Math.floor(e))):0}var rr=e=>Array.isArray(e)?[...new Set(e.filter(e=>typeof e==`string`))]:[],ir=e=>d.some(t=>t.id===e),ar=/^\d{4}-\d{2}-\d{2}$/,or=e=>typeof e==`string`&&ar.test(e)?e:null;function sr(e){let t=x(e)?e:{},n={blade:0,speed:0,stamina:0};for(let e of[`blade`,`speed`,`stamina`])n[e]=S(t[e],m(e).costs.length);return n}function cr(e){let t={};if(!x(e))return t;for(let n of d){let r=S(e[n.id]);r>0&&(t[n.id]=r)}return t}function lr(e){let t={},n=x(e.topRuns)?e.topRuns:{},r=x(e.bestByLake)?e.bestByLake:{};for(let e of d){let i=n[e.id],a=(Array.isArray(i)?i:e.id in r?[r[e.id]]:[]).map(e=>S(e)).filter(e=>e>0);a.length&&(t[e.id]=a.sort((e,t)=>t-e).slice(0,3))}return t}var ur=[`follow`,`drag`,`joystick`,`two-halves`,`one-button`];function dr(e,t){let n=en().settings;if(!x(e))return n;let r=ur.find(t=>t===e.control)??n.control;t<3&&r===`two-halves`&&(r=`follow`),t<4&&r===`joystick`&&(r=`drag`);let i=(e,t)=>typeof e==`boolean`?e:t;return{control:r,shake:typeof e.shake==`number`&&Number.isFinite(e.shake)?Math.min(1,Math.max(0,e.shake)):n.shake,sound:i(e.sound,n.sound),music:i(e.music,n.music),reduceFlash:i(e.reduceFlash,n.reduceFlash)}}var fr={mountain:[`pond-loop5`,`pond-earn40`],fjord:[`mountain-loop8`,`mountain-streak4`]},pr=2,mr=2;function hr(e,t,n){let r=rr(e.missions),i=e=>r.filter(t=>t.startsWith(`${e}-`)).length;return t===5?rr(e.unlocked).filter(ir):d.filter(e=>{if(i(e.id)>0)return!0;if(t===1)return fr[e.id]?.every(e=>r.includes(e))===!0;let a=e.unlockedBy;return a===null||i(a)<pr?!1:t<4||rn(n,a)>=mr}).map(e=>e.id)}var gr=[1,2,3,4,5];function _r(e){return x(e)&&typeof e.version==`number`&&gr.includes(e.version)}function ei(e){var t;let n=en();if(!_r(e))return n;let r=e.version,i=rr(e.outfits).filter(e=>e!==`classic`&&te.some(t=>t.id===e)),a=rr(e.trails).filter(e=>e!==`frost`&&ne.some(t=>t.id===e)),o={version:5,coins:S(e.coins),upgrades:sr(e.upgrades),missions:[...new Set(rr(e.missions).map(e=>nr[e]??e))].filter(e=>g.some(t=>t.id===e)),lake:ir(e.lake)?e.lake:`pond`,runsPlayed:S(e.runsPlayed),bestRun:S(e.bestRun),bestByLake:cr(e.bestByLake),topRuns:lr(e),relics:rr(e.relics).filter(e=>y.includes(e)),outfits:[`classic`,...i],outfit:i.find(t=>t===e.outfit)??`classic`,trails:[`frost`,...a],trail:a.find(t=>t===e.trail)??`frost`,daily:(t=e.daily,x(t)?{day:or(t.day),best:S(t.best),lastDone:or(t.lastDone),streak:S(t.streak)}:en().daily),settings:dr(e.settings,r),unlocked:[]},s=hr(e,r,o);return o.unlocked=d.filter(e=>s.includes(e.id)||an(o,e.id)).map(e=>e.id),on(o,o.lake)||(o.lake=`pond`),o}function ti(e,t,n,r){let i=t.x-e.x,a=t.y-e.y,o=r.x-n.x,s=r.y-n.y,c=i*s-a*o;if(c===0)return null;let l=n.x-e.x,u=n.y-e.y,d=(l*s-u*o)/c,f=(l*a-u*i)/c;return d<0||d>1||f<0||f>1?null:{x:e.x+d*i,y:e.y+d*a}}function ni(e,t){let n=!1;for(let r=0,i=t.length-1;r<t.length;i=r++){let a=t[r],o=t[i];a.y>e.y!=o.y>e.y&&e.x<(o.x-a.x)*(e.y-a.y)/(o.y-a.y)+a.x&&(n=!n)}return n}function ri(e,t,n){let r=n.x-t.x,i=n.y-t.y,a=r*r+i*i,o=a===0?0:Math.max(0,Math.min(1,((e.x-t.x)*r+(e.y-t.y)*i)/a));return Math.hypot(e.x-(t.x+o*r),e.y-(t.y+o*i))}function ii(e){let t=0,n=0;for(let r of e)t+=r.x,n+=r.y;return{x:t/e.length,y:n/e.length}}function ai(e,t,n){if(ni(e,n))return!0;for(let r=0,i=n.length-1;r<n.length;i=r++)if(ri(e,n[i],n[r])<t)return!0;return!1}var C=1/60,oi=12,si=1.2,ci=8,li=.45,ui=100,di=1.5,fi=62,pi=22,mi=[66,76],hi=6,gi=85,_i=1.2,ea=1.2,ta=2.5,na=Math.PI*.7,ra=190,ia=92,aa=1,oa=6;function sa(e){return Math.round(e-Math.max(110,e*.36))}function ca(e){let t=ce(e.seed),{width:n,height:r,lake:i}=e,a={setup:e,started:!1,time:0,accumulator:0,ended:!1,skater:{x:n/2,y:sa(r),heading:-Math.PI/2,speed:e.speed,fallenUntil:0,turning:0,inDrift:!1},trail:[],trailSpan:0,items:[],hazards:[],pendingHazards:0,cracks:[],zones:[],twins:[],gust:null,nextGustAt:i.wind?i.wind.every*.7:1/0,relicSpawned:!1,coins:0,loops:0,breaks:0,collapses:0,streak:0,bestStreak:0,bestLoop:0,cleanLoops:0,clean:!0,caught:{coin:0,gem:0,amber:0,orb:0,fish:0,relic:0},relics:[],nextId:1,nextCluster:1,spawnCooldown:.8,openings:[{x:n/2-52,y:sa(r)},{x:n/2+52,y:sa(r)}],closing:null,closingOrbit:b,closingAim:NaN,trailEpoch:0,closingEpoch:-1,vetoEpoch:-1,random:t};a.trail.push({x:a.skater.x,y:a.skater.y});for(let e=0;e<i.cracks;e++)mo(a,_o(a,70,170),-1);for(let e=0;e<i.drifts;e++)ho(a,`drift`,42+t()*14);for(let e=0;e<i.holes;e++)ho(a,`hole`,18+t()*4);for(let[e,t]of a.openings.entries()){let n=e===0?-1:1,r={x:a.skater.x+n*fi,y:t.y};for(let e of uo(a,r,4,`coin`,pi))e.bornAt=-1}for(let e=0;e<i.fish;e++)fo(a,`fish`);for(let e=0;e<i.orbs;e++)fo(a,`orb`);return a}function la(e,t,n){let r=[];for(e.accumulator+=Math.min(t,C*ci);e.accumulator>=.016666665666666667&&!e.ended;)e.accumulator-=C,ua(e,n(e.time),r);return r}function ua(e,t,n){if(!e.ended){if(!e.started){if(!t.left&&!t.right&&!t.target&&t.aim===void 0&&!t.press)return;e.started=!0}if(e.time+=C,e.time>=e.setup.duration)e.ended=!0,n.push({type:`end`});else{if(fa(e,n),e.closing&&e.closingEpoch!==e.trailEpoch&&(e.closing=null),e.setup.coach&&!e.closing&&e.vetoEpoch!==e.trailEpoch&&Math.round(e.time/.016666666666666666)%oa===0){let n=pa(e);n&&(e.closing=n,e.closingEpoch=e.trailEpoch,e.closingOrbit=Math.max(b,Math.min(ia,Math.hypot(n.x-e.skater.x,n.y-e.skater.y))),e.closingAim=ma(e.skater,t)??NaN)}_a(e,t,n),ro(e,n),ao(e),oo(e),so(e,n),co(e,n)}}}function da(e){let t=e.gust,n=e.setup.lake.wind;if(!t||!n||e.time<t.startAt||e.time>=t.endAt)return{x:0,y:0};let r=Math.sin((e.time-t.startAt)/(t.endAt-t.startAt)*Math.PI);return{x:Math.cos(t.angle)*n.strength*r,y:Math.sin(t.angle)*n.strength*r}}function fa(e,t){let n=e.setup.lake.wind;if(n&&(e.gust&&e.time>=e.gust.endAt&&(e.gust=null),!e.gust&&e.time>=e.nextGustAt)){let r=e.time+_i;e.gust={angle:e.random()*Math.PI*2,warnAt:e.time,startAt:r,endAt:r+n.duration},e.nextGustAt=e.time+n.every,t.push({type:`gustWarn`,gust:e.gust})}}function pa(e){let t=e.skater;if(e.trail.length<8||e.time<t.fallenUntil)return null;let n=new Map;for(let t of e.items){if(t.cluster<0||e.time<t.bornAt)continue;let r=n.get(t.cluster)??{x:0,y:0,n:0};r.x+=t.x,r.y+=t.y,r.n++,n.set(t.cluster,r)}let r=null,i=na;for(let a of n.values()){let n={x:a.x/a.n,y:a.y/a.n},o=Math.hypot(n.x-t.x,n.y-t.y);if(o>ra)continue;let s=Math.max(b,Math.min(ia,o))+12,{width:c,height:l}=e.setup;if(n.x<s||n.y<s||n.x>c-s||n.y>l-s)continue;let u=gt(e,n);(t.turning===0||Math.sign(u)===Math.sign(t.turning))&&Math.abs(u)>=i&&(i=Math.abs(u),r=n)}return r}function ma(e,t){return t.target?Math.atan2(t.target.y-e.y,t.target.x-e.x):t.aim??null}function ha(e,t){let n=new Map;for(let t of e.items){if(t.bornAt!==-1)continue;let e=n.get(t.cluster)??{x:0,y:0,n:0};e.x+=t.x,e.y+=t.y,e.n++,n.set(t.cluster,e)}let r=null;for(let e of n.values()){let n={x:e.x/e.n,y:e.y/e.n};(!r||Math.hypot(n.x-t.x,n.y-t.y)<Math.hypot(r.x-t.x,r.y-t.y))&&(r=n)}return r}function ga(e,t){let n=e.skater;if(t.left!==t.right)return t.left?-1:1;if(e.setup.tutorial&&e.loops===0&&(t.target||t.coast||t.press||t.aim!==void 0)){let r=ha(e,t.target??n);if(r&&(t.aim===void 0||Math.abs(et(t.aim,Math.atan2(r.y-n.y,r.x-n.x)))<ea||e.time>ta))return tt(n,r,n.turning,C,b)}if(e.closing&&(t.target||t.coast||t.aim!==void 0)){let r=tt(n,e.closing,n.turning,C,e.closingOrbit),i=ma(n,t),a=Math.sign(r)||1,o=i===null?0:Number.isNaN(e.closingAim)?1/0:-et(e.closingAim,i)*a;if(o<aa)return i!==null&&o<0&&(e.closingAim=i),r;e.closing=null,e.vetoEpoch=e.trailEpoch}return t.target?tt(n,t.target,n.turning,C,t.direct?0:b*Math.max(0,Math.min(1,e.setup.assist??0))):t.aim===void 0?t.coast?n.turning:0:nt(n.heading,t.aim,n.turning,C)}function _a(e,t,n){let r=e.skater,{width:i,height:a}=e.setup,c=e.time<r.fallenUntil;r.inDrift=e.zones.some(e=>e.kind===`drift`&&Math.hypot(e.x-r.x,e.y-r.y)<e.radius);let u=(c?r.speed*.25:r.speed)*(r.inDrift?l:1);r.turning=c?0:ga(e,t),r.heading+=r.turning*r.speed*C/52;let d=da(e);r.x+=(Math.cos(r.heading)*u+d.x)*C,r.y+=(Math.sin(r.heading)*u+d.y)*C;let f=!1;if((r.x<12||r.x>i-12)&&(r.x=Math.max(12,Math.min(i-12,r.x)),r.heading=Math.PI-r.heading,f=!0),(r.y<12||r.y>a-12)&&(r.y=Math.max(12,Math.min(a-12,r.y)),r.heading=-r.heading,f=!0),f&&n.push({type:`wall`,at:{x:r.x,y:r.y}}),c)return;for(let t of e.zones){if(t.kind!==`hole`||Math.hypot(r.x-t.x,r.y-t.y)>=t.radius)continue;let i=Math.atan2(r.y-t.y,r.x-t.x);r.x=t.x+Math.cos(i)*(t.radius+12),r.y=t.y+Math.sin(i)*(t.radius+12),r.heading=i,r.fallenUntil=e.time+s,n.push({type:`fall`,at:{x:r.x,y:r.y},cause:`hole`}),no(e,n,{x:r.x,y:r.y});return}for(let t of e.items)e.time-t.nudgedAt<di||Math.hypot(t.x-r.x,t.y-r.y)<12+o[t.kind]&&(t.nudgedAt=e.time,n.push({type:`passOver`,item:t}));let p=e.trail[e.trail.length-1];if(Math.hypot(r.x-p.x,r.y-p.y)<7)return;let m={x:r.x,y:r.y};eo(e,p,m,n)||(e.trail.push(m),e.trailSpan+=Math.hypot(m.x-p.x,m.y-p.y),function(e){let t=e.trail;for(;e.trailSpan>e.setup.trailLength&&t.length>2;)e.trailSpan-=Math.hypot(t[1].x-t[0].x,t[1].y-t[0].y),t.shift()}(e))}function eo(e,t,n,r){let i=e.trail;for(let a=i.length-3;a>=0;a--){let o=ti(i[a],i[a+1],t,n);if(o)return to(e,[o,...i.slice(a+1)],r),e.trail=[n],e.trailEpoch++,e.trailSpan=0,!0}return!1}function to(e,t,n){var r;let i=ii(t),s=function(e,t){return e.filter(e=>ai(e,o[e.kind]+8,t))}(e.items,t);if(e.cracks.some(e=>ni(e,t))){e.items=e.items.filter(e=>!s.includes(e)),e.streak=0,e.collapses+=1,e.clean=!1,n.push({type:`collapse`,polygon:t,items:s,centre:i});for(let t of s)(t.kind===`fish`||t.kind===`orb`)&&fo(e,t.kind);return}if(s.length===0){n.push({type:`emptyLoop`,polygon:t});return}let c=(r=s.length)>=10?5:r>=6?3:r>=3?2:1,l=s.reduce((e,t)=>e+a[t.kind],0)*c;e.items=e.items.filter(e=>!s.includes(e)),e.coins+=l,e.loops+=1,e.clean&&(e.cleanLoops+=1),e.streak+=1,e.bestStreak=Math.max(e.bestStreak,e.streak),e.bestLoop=Math.max(e.bestLoop,s.length),n.push({type:`loop`,polygon:t,items:s,multiplier:c,gained:l,centre:i,streak:e.streak});for(let t of s)e.caught[t.kind]+=1,t.relic&&e.relics.push(t.relic),(t.kind===`fish`||t.kind===`orb`)&&fo(e,t.kind)}function no(e,t,n){let r=e.skater;t.push({type:`trailBreak`,trail:e.trail,at:n}),e.trail=[{x:r.x,y:r.y}],e.trailEpoch++,e.trailSpan=0,e.streak=0,e.breaks+=1,e.clean=!1}function ro(e,t){let{width:n,height:r}=e.setup,i=e.setup.lake.hazards;for(;e.pendingHazards<i.length&&e.time>=i[e.pendingHazards].appearsAt;){let n=po(e,i[e.pendingHazards]);e.pendingHazards+=1,t.push({type:`hazardIn`,hazard:n})}let a=e.skater,o=da(e);for(let i of e.hazards){let c=i.kind===`snowball`?.6:0;if(i.x+=(i.vx+o.x*c)*C,i.y+=(i.vy+o.y*c)*C,(i.x<i.radius||i.x>n-i.radius)&&(i.vx=-i.vx),(i.y<i.radius||i.y>r-i.radius)&&(i.vy=-i.vy),i.x=Math.max(i.radius,Math.min(n-i.radius,i.x)),i.y=Math.max(i.radius,Math.min(r-i.radius,i.y)),e.time>=a.fallenUntil&&Math.hypot(i.x-a.x,i.y-a.y)<i.radius+12){a.fallenUntil=e.time+s,i.vx=-i.vx,i.vy=-i.vy,t.push({type:`fall`,at:{x:a.x,y:a.y},cause:`hazard`}),no(e,t,{x:a.x,y:a.y});continue}let l=io(e.trail,i);l<i.radius?no(e,t,{x:i.x,y:i.y}):l<i.radius+oi&&e.time>=i.nearMissReadyAt&&e.trail.length>4&&(i.nearMissReadyAt=e.time+si,t.push({type:`nearMiss`,at:{x:i.x,y:i.y}}))}}function io(e,t){let n=1/0;for(let r=0;r<e.length-1;r++)n=Math.min(n,ri(t,e[r],e[r+1]));return n}function ao(e){let{width:t,height:n}=e.setup;for(let r of e.items){if(r.kind!==`fish`&&r.kind!==`orb`)continue;let i=r.kind===`fish`?.6:.35,a=Math.sin(e.time*.7+r.id)*i*C,o=r.vx*Math.cos(a)-r.vy*Math.sin(a),s=r.vx*Math.sin(a)+r.vy*Math.cos(a);r.vx=o,r.vy=s,r.x+=r.vx*C,r.y+=r.vy*C,(r.x<40||r.x>t-40)&&(r.vx=-r.vx),(r.y<40||r.y>n-40)&&(r.vy=-r.vy)}}function oo(e){if(!e.cracks.some(e=>e.cluster>=0))return;let t=new Set(e.items.map(e=>e.cluster));e.cracks=e.cracks.filter(e=>e.cluster<0||t.has(e.cluster))}function so(e,t){e.spawnCooldown-=C;let n=e.setup.lake,r=e.items.filter(e=>e.cluster>=0).length;if(e.spawnCooldown>0||r>=n.itemTarget)return;e.spawnCooldown=.9;let[i,a]=n.clusterSize,o=i+Math.floor(e.random()*(a-i+1)),s=_o(e,70,150),c=uo(e,s,o,null),l=c[0].cluster,u=null;if(e.random()<li){let t=e.random()*Math.PI*2,n={x:s.x+Math.cos(t)*ui,y:s.y+Math.sin(t)*ui},{width:r,height:i}=e.setup;if(n.x>60&&n.x<r-60&&n.y>60&&n.y<i-60&&go(e,n)){let r=uo(e,n,3+Math.floor(e.random()*3),null);c.push(...r),e.twins.push([l,r[0].cluster]),u=t}}if(e.cracks.length<hi&&e.random()<n.edgeCrackChance){let t=(u===null?e.random()*Math.PI*2:u+Math.PI)+(e.random()-.5)*1.2,n=mi[0]+e.random()*(mi[1]-mi[0]);mo(e,{x:s.x+Math.cos(t)*n,y:s.y+Math.sin(t)*n},l)}e.twins=e.twins.filter(([t,n])=>e.items.some(e=>e.cluster===t)&&e.items.some(e=>e.cluster===n)),t.push({type:`spawn`,items:c})}function co(e,t){let n=e.setup.relic;if(n===null||e.relicSpawned||e.time<7)return;e.relicSpawned=!0;let r=_o(e,80,160),i={id:e.nextId++,kind:`relic`,x:r.x,y:r.y,vx:0,vy:0,bornAt:e.time,nudgedAt:-1/0,cluster:-1,relic:n};e.items.push(i),t.push({type:`relicIn`,item:i})}function lo(e){let t=e.setup.lake.mix,n=e.random();for(let e of[`gem`,`amber`]){let r=t[e]??0;if(n<r)return e;n-=r}return`coin`}function uo(e,t,n,r,i=26){let a=[],o=e.nextCluster++;for(let s=0;s<n;s++){let n=s*2.399963,c=i*.62*Math.sqrt(s+.4),l={id:e.nextId++,kind:r??lo(e),x:t.x+Math.cos(n)*c,y:t.y+Math.sin(n)*c,vx:0,vy:0,bornAt:e.time,nudgedAt:-1/0,cluster:o};e.items.push(l),a.push(l)}return a}function fo(e,t){let n=_o(e,60,120),r=e.random()*Math.PI*2,i=t===`fish`?38:22;e.items.push({id:e.nextId++,kind:t,x:n.x,y:n.y,vx:Math.cos(r)*i,vy:Math.sin(r)*i,bornAt:e.time,nudgedAt:-1/0,cluster:-1})}function po(e,t){let{width:n,height:r}=e.setup,i=e.skater.y>r/2,a=n*(.2+e.random()*.6),o=i?t.radius+2:r-t.radius-2,s=(i?Math.PI/2:-Math.PI/2)+(e.random()-.5)*1.2,c={id:e.nextId++,kind:t.kind,radius:t.radius,x:a,y:o,vx:Math.cos(s)*t.speed,vy:Math.sin(s)*t.speed,nearMissReadyAt:0};return e.hazards.push(c),c}function mo(e,t,n){let{width:r,height:i}=e.setup,a=[],o=5+Math.floor(e.random()*3);for(let t=0;t<o;t++){let n=t/o*Math.PI*2+e.random()*.5,r=14+e.random()*18;a.push({x:Math.cos(n)*r,y:Math.sin(n)*r})}let s=Math.max(30,Math.min(r-30,t.x)),c=Math.max(30,Math.min(i-30,t.y));e.cracks.push({id:e.nextId++,x:s,y:c,radius:16,shape:a,cluster:n,bornAt:e.time})}function ho(e,t,n){let r=_o(e,80,200);e.zones.push({id:e.nextId++,kind:t,radius:n,x:r.x,y:r.y})}function go(e,t){return e.cracks.every(e=>Math.hypot(e.x-t.x,e.y-t.y)>=gi)&&e.zones.every(e=>Math.hypot(e.x-t.x,e.y-t.y)>=e.radius+50)}function _o(e,t,n){let{width:r,height:i}=e.setup,a={x:r/2,y:i/2},o=-1/0;for(let s=0;s<14;s++){let s={x:t+e.random()*(r-t*2),y:t+e.random()*(i-t*2)},c=Math.hypot(s.x-e.skater.x,s.y-e.skater.y),l=1/0;for(let t of[...e.items,...e.cracks,...e.zones])l=Math.min(l,Math.hypot(s.x-t.x,s.y-t.y));let u=Math.min(l,160)+(c>n?200:0)-(go(e,s)?0:1e3);u>o&&(o=u,a=s)}return a}function es(e){let{width:t,height:n}=e.setup,r=e=>{let n=e.y;e.y=t-e.x,e.x=n},i=e=>{let t=e.vy;e.vy=-e.vx,e.vx=t};e.setup={...e.setup,width:n,height:t},r(e.skater),e.skater.heading-=Math.PI/2,e.gust&&(e.gust.angle-=Math.PI/2);for(let t of e.trail)r(t);for(let t of e.openings)r(t);e.closing&&r(e.closing),Number.isNaN(e.closingAim)||(e.closingAim-=Math.PI/2);for(let t of e.zones)r(t);for(let t of e.items)r(t),i(t);for(let t of e.hazards)r(t),i(t);for(let t of e.cracks){r(t);for(let e of t.shape){let t=e.y;e.y=-e.x,e.x=t}}}var ts=e=>1-(1-e)**3,ns=e=>1+2.70158*(e-1)**3+1.70158*(e-1)**2;function rs(e,t){let n=0;for(let r=0;r<e.length;r++){let i=e[r];i.life>0?e[n++]=i:t?.(i)}e.length=n}var is=260,as=class{particles=[];rings=[];flashes=[];popups=[];flyers=[];shards=[];trauma=0;hitStop=0;shakeClock=0;spareParticles=[];shaken={x:0,y:0,roll:0};flown={pos:{x:0,y:0},scale:1};reduceFlash=!1;shakeStrength=1;reduceMotion=!1;addTrauma(e){this.trauma=Math.min(1,this.trauma+e)}shake(){let e=this.trauma*this.trauma*this.shakeStrength,t=this.shakeClock*30;return this.shaken.x=14*e*Math.sin(t*1.7),this.shaken.y=10*e*Math.sin(t*2.3),this.shaken.roll=.025*e*Math.sin(t*1.1),this.shaken}burst(e,t,n,r,i=`spark`,a=2.4){let o=Math.max(0,is-this.particles.length),s=Math.min(o,this.reduceMotion?Math.ceil(t/3):t);for(let t=0;t<s;t++){let t=Math.random()*Math.PI*2,o=r*(.35+Math.random()*.65),s=.35+Math.random()*.45;this.particle(e,Math.cos(t)*o,Math.sin(t)*o,s,a*(.6+Math.random()*.8),n,i,Math.random()*Math.PI,(Math.random()-.5)*10,i===`snow`?3.2:2.2)}}particle(e,t,n,r,i,a,o,s,c,l){let u=this.spareParticles.pop()??{};u.x=e.x,u.y=e.y,u.vx=t,u.vy=n,u.life=r,u.max=r,u.size=i,u.color=a,u.kind=o,u.rot=s,u.vr=c,u.drag=l,this.particles.push(u)}spray(e,t,n){if(this.particles.length>is)return;let r=t+Math.PI/2*n+(Math.random()-.5)*.8,i=40+Math.random()*60;this.particle(e,Math.cos(r)*i,Math.sin(r)*i,.3+Math.random()*.3,1.6+Math.random()*2,`#ffffff`,`snow`,0,0,4)}ring(e,t,n,r,i=.45,a=3,o=!1){this.rings.push({x:e.x,y:e.y,from:t,to:n,life:i,max:i,color:r,width:a,dashed:o})}flash(e,t,n=.5){this.flashes.push({polygon:e,life:n,max:n,tone:t})}popup(e,t,n,r,i=0,a=.9){this.popups.push({x:e.x,y:e.y,text:t,life:a,max:a,size:n,color:r,delay:i})}shatter(e,t){for(let n=0;n<e.length-1;n+=2){let r=e[n],i=e[n+1],a=.5+Math.random()*.4,o=Math.random()*Math.PI*2,s=30+Math.random()*70;this.shards.push({a:{x:r.x,y:r.y},b:{x:i.x,y:i.y},vx:Math.cos(o)*s,vy:Math.sin(o)*s,vr:(Math.random()-.5)*12,rot:0,life:a,max:a,color:t})}}update(e){this.shakeClock+=e,this.trauma=Math.max(0,this.trauma-1.4*e),this.hitStop=Math.max(0,this.hitStop-e);for(let t of this.particles){t.life-=e;let n=Math.exp(-t.drag*e);t.vx*=n,t.vy*=n,t.x+=t.vx*e,t.y+=t.vy*e,t.rot+=t.vr*e}rs(this.particles,e=>this.spareParticles.push(e));for(let t of this.rings)t.life-=e;rs(this.rings);for(let t of this.flashes)t.life-=e;rs(this.flashes);for(let t of this.popups)t.delay>0?t.delay-=e:t.life-=e;rs(this.popups);for(let t of this.shards){t.life-=e,t.rot+=t.vr*e;let n=Math.exp(-2.5*e);t.vx*=n,t.vy*=n;let r=t.vx*e,i=t.vy*e;t.a.x+=r,t.a.y+=i,t.b.x+=r,t.b.y+=i}rs(this.shards);for(let t of this.flyers)t.delay>0?t.delay-=e:t.t=Math.min(1,t.t+e/t.duration)}collectArrivals(){let e=0,t=0;for(let n=0;n<this.flyers.length;n++){let r=this.flyers[n];r.t>=1&&!r.arrived&&(r.arrived=!0,e++),r.arrived||(this.flyers[t++]=r)}return this.flyers.length=t,e}flyerPosition(e){let t=ts(e.t),n=(e.from.x+e.to.x)/2+(e.from.y-e.to.y)*.25,r=Math.min(e.from.y,e.to.y)-60,i=1-t,a=this.flown;return a.pos.x=i*i*e.from.x+2*i*t*n+t*t*e.to.x,a.pos.y=i*i*e.from.y+2*i*t*r+t*t*e.to.y,a.scale=e.delay>0?1:1+Math.sin(e.t*Math.PI)*.5-e.t*.35,a}},os=`rgba(0, 4, 10, 0.45)`;function ss(e,t,n,r,i,a){typeof e.roundRect==`function`?e.roundRect(t,n,r,i,a):(e.moveTo(t+a,n),e.arcTo(t+r,n,t+r,n+i,a),e.arcTo(t+r,n+i,t,n+i,a),e.arcTo(t,n+i,t,n,a),e.arcTo(t,n,t+r,n,a),e.closePath())}function w(e,t,n,r){e.save(),e.globalCompositeOperation=`lighter`;let i=e.createRadialGradient(0,0,t*.4,0,0,t*r);i.addColorStop(0,n),i.addColorStop(1,`rgba(0, 0, 0, 0)`),e.fillStyle=i,e.fillRect(-t*r,-t*r,t*r*2,t*r*2),e.restore()}var cs={coin:(e,t)=>{w(e,t,`rgba(255, 190, 70, 0.34)`,2),e.fillStyle=os,e.beginPath(),e.ellipse(2,4,t,t*.8,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.35,-t*.4,t*.1,0,0,t);n.addColorStop(0,`#fffbe0`),n.addColorStop(.32,`#ffd86b`),n.addColorStop(.78,`#d99222`),n.addColorStop(1,`#7d4c0b`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 240, 190, 0.7)`,e.lineWidth=t*.1,e.beginPath(),e.arc(0,0,t*.62,0,Math.PI*2),e.stroke(),e.strokeStyle=`rgba(140, 80, 10, 0.45)`,e.lineWidth=t*.08,e.lineCap=`round`;for(let n=0;n<3;n++){let r=n/3*Math.PI;e.beginPath(),e.moveTo(Math.cos(r)*t*.38,Math.sin(r)*t*.38),e.lineTo(-Math.cos(r)*t*.38,-Math.sin(r)*t*.38),e.stroke()}e.save(),e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.clip(),e.globalCompositeOperation=`lighter`,e.fillStyle=`rgba(255, 255, 255, 0.45)`,e.rotate(.55),e.fillRect(-t*.45,-t*2,t*.26,t*4),e.restore()},gem:(e,t)=>{w(e,t,`rgba(110, 210, 255, 0.36)`,2),e.fillStyle=os,e.beginPath(),e.ellipse(2,5,t*.9,t*.6,0,0,Math.PI*2),e.fill();let n=e.createLinearGradient(-t,-t,t,t);n.addColorStop(0,`#e6fdff`),n.addColorStop(.45,`#58c9ff`),n.addColorStop(1,`#5137d8`),e.fillStyle=n,e.beginPath(),e.moveTo(-t*.55,-t),e.lineTo(t*.55,-t),e.lineTo(t,-t*.25),e.lineTo(0,t*1.05),e.lineTo(-t,-t*.25),e.closePath(),e.fill(),e.fillStyle=`rgba(255, 255, 255, 0.45)`,e.beginPath(),e.moveTo(-t*.55,-t),e.lineTo(t*.55,-t),e.lineTo(t*.3,-t*.25),e.lineTo(-t*.3,-t*.25),e.closePath(),e.fill(),e.strokeStyle=`rgba(235, 252, 255, 0.75)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),e.moveTo(-t,-t*.25),e.lineTo(t,-t*.25),e.moveTo(-t*.3,-t*.25),e.lineTo(0,t*1.05),e.lineTo(t*.3,-t*.25),e.stroke()},amber:(e,t)=>{w(e,t,`rgba(255, 150, 40, 0.38)`,2),e.fillStyle=os,e.beginPath(),e.ellipse(2,4,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.3,-t*.35,t*.1,0,0,t*1.1);n.addColorStop(0,`#fff1c8`),n.addColorStop(.35,`#ffb347`),n.addColorStop(.8,`#c4570e`),n.addColorStop(1,`#6a2806`),e.fillStyle=n,e.beginPath();for(let n=0;n<6;n++){let r=n/6*Math.PI*2+Math.PI/6,i=t*(n%2?.92:1.02);n===0?e.moveTo(Math.cos(r)*i,Math.sin(r)*i):e.lineTo(Math.cos(r)*i,Math.sin(r)*i)}e.closePath(),e.fill(),e.strokeStyle=`rgba(90, 30, 4, 0.55)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),e.moveTo(-t*.35,t*.35),e.quadraticCurveTo(0,0,t*.3,-t*.4),e.stroke(),e.fillStyle=`rgba(255, 255, 255, 0.55)`,e.beginPath(),e.ellipse(-t*.35,-t*.45,t*.28,t*.12,-.6,0,Math.PI*2),e.fill()},orb:(e,t)=>{w(e,t,`rgba(120, 255, 210, 0.38)`,3),w(e,t,`rgba(170, 120, 255, 0.25)`,2);let n=e.createRadialGradient(-t*.3,-t*.35,t*.05,0,0,t);n.addColorStop(0,`#ffffff`),n.addColorStop(.3,`#b8fff0`),n.addColorStop(.75,`#6ad6ff`),n.addColorStop(1,`rgba(150, 110, 255, 0.85)`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t*.85,0,Math.PI*2),e.fill()},relic:(e,t)=>{w(e,t,`rgba(255, 200, 110, 0.36)`,2.8);let n=t*1.05;e.rotate(-.18),e.fillStyle=os,e.fillRect(-n+3,-n+5,n*2,n*2);let r=e.createRadialGradient(-n*.3,-n*.3,1,0,0,n*.9);r.addColorStop(0,`rgba(255, 220, 150, 0.35)`),r.addColorStop(1,`rgba(120, 70, 10, 0.25)`),e.fillStyle=r,e.fillRect(-n,-n,n*2,n*2);let i=e.createLinearGradient(-n,-n,n,n);i.addColorStop(0,`rgba(220, 245, 255, 0.45)`),i.addColorStop(.5,`rgba(160, 220, 255, 0.12)`),i.addColorStop(1,`rgba(200, 235, 255, 0.3)`),e.fillStyle=i,e.strokeStyle=`rgba(230, 250, 255, 0.8)`,e.lineWidth=Math.max(1,t*.08),e.beginPath(),ss(e,-n,-n,n*2,n*2,n*.3),e.fill(),e.stroke(),e.strokeStyle=`rgba(255, 255, 255, 0.75)`,e.lineWidth=Math.max(1,t*.1),e.beginPath(),e.moveTo(-n*.7,-n*.78),e.lineTo(n*.2,-n*.78),e.stroke()},snowball:(e,t)=>{e.fillStyle=os,e.beginPath(),e.ellipse(t*.3,t*.45,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.4,-t*.45,t*.1,0,0,t);n.addColorStop(0,`#ffffff`),n.addColorStop(.6,`#d3e4f3`),n.addColorStop(1,`#7c98b6`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.fillStyle=`rgba(120, 150, 180, 0.35)`;for(let n=0;n<6;n++)e.beginPath(),e.arc(Math.cos(n*1.7)*t*.55,Math.sin(n*2.2)*t*.5,t*.1,0,Math.PI*2),e.fill()},stone:(e,t)=>{e.fillStyle=os,e.beginPath(),e.ellipse(t*.3,t*.45,t,t*.75,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.3,-t*.3,1,0,0,t);n.addColorStop(0,`#d0d6dd`),n.addColorStop(1,`#46505c`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 255, 255, 0.25)`,e.lineWidth=t*.12,e.beginPath(),e.arc(0,0,t*.78,0,Math.PI*2),e.stroke()},puck:(e,t)=>{e.fillStyle=os,e.beginPath(),e.ellipse(t*.25,t*.4,t*1.05,t*.8,0,0,Math.PI*2),e.fill();let n=e.createRadialGradient(-t*.4,-t*.4,0,0,0,t);n.addColorStop(0,`#5a6370`),n.addColorStop(.6,`#1b1f26`),n.addColorStop(1,`#07080b`),e.fillStyle=n,e.beginPath(),e.arc(0,0,t,0,Math.PI*2),e.fill(),e.strokeStyle=`rgba(255, 120, 90, 0.9)`,e.lineWidth=t*.16,e.beginPath(),e.arc(0,0,t*.62,0,Math.PI*2),e.stroke()},glow:(e,t)=>w(e,t,`rgba(126, 232, 255, 0.24)`,2.7),warning:(e,t)=>w(e,t*.6,`rgba(255, 80, 60, 0.65)`,4.2)},ls={coin:2.05,gem:2.05,amber:2.05,orb:3.1,relic:3,snowball:1.6,stone:1.6,puck:1.6,glow:2.8,warning:2.6},us=new Map;function ds(e,t,n,r,i,a){let o=Math.max(2,Math.round(i*a*2)/2),s=`${t}:${o}`,c=us.get(s);if(!c){let e=ls[t],n=Math.ceil(o*e*2);c=document.createElement(`canvas`),c.width=n,c.height=n;let r=c.getContext(`2d`);r&&(r.translate(n/2,n/2),cs[t](r,o)),us.size>400&&us.clear(),us.set(s,c)}let l=c.width/2/a;e.drawImage(c,n-l,r-l,l*2,l*2)}var fs=[`#7ee8ff`,`#b9a3ff`,`#ffd86b`];function ps(e,t=fs){return e>=4?t[2]:e>=2?t[1]:t[0]}function ms(e,t,n,r,i=0){e.beginPath();for(let r=0;r<n.length;r++){let a=t.at(n[r].x,n[r].y,i);r===0?e.moveTo(a.x,a.y):e.lineTo(a.x,a.y)}r&&e.closePath()}function T(e,t,n,r,i,a=0,o=i,s=0){let c=Math.max(16,Math.min(48,Math.round(i/2))),l=Math.cos(s),u=Math.sin(s);e.beginPath();for(let s=0;s<=c;s++){let d=s/c*Math.PI*2,f=Math.cos(d)*o,p=Math.sin(d)*i,m=t.at(n+f*l-p*u,r+f*u+p*l,a);s===0?e.moveTo(m.x,m.y):e.lineTo(m.x,m.y)}e.closePath()}function hs(e,t){let n=Math.abs(t),r=Math.abs(e);if(n===0&&r===0)return 0;let i=Math.min(n,r)/Math.max(n,r),a=i*i,o=((-.0464964749*a+.15931422)*a-.327622764)*a*i+i;return r>n&&(o=Math.PI/2-o),t<0&&(o=Math.PI-o),e<0?-o:o}function gs(e,t,n){let r=0,i=hs(e[0].y-n.y,e[0].x-n.x);for(let a=1;a<=e.length;a++){let o=a<e.length?e[a]:t,s=hs(o.y-n.y,o.x-n.x),c=s-i;c>Math.PI?c-=Math.PI*2:c<-Math.PI&&(c+=Math.PI*2),r+=c,i=s}return r}var _s=Math.PI*1.55;function ec(e,t=new Set){let n=t;n.clear();let r=e.trail;if(r.length<24)return n;let i=e.skater,a=i.x,o=i.y,s=i.x,c=i.y;for(let e of r)e.x<a?a=e.x:e.x>s&&(s=e.x),e.y<o?o=e.y:e.y>c&&(c=e.y);for(let t of e.items)t.x>a&&t.x<s&&t.y>o&&t.y<c&&Math.abs(gs(r,i,t))>_s&&n.add(t.id);for(let t of e.cracks)t.x>a&&t.x<s&&t.y>o&&t.y<c&&Math.abs(gs(r,i,t))>_s&&n.add(t.id);return n}function tc(e,t,n,r,i,a,s){e.setTransform(a,0,0,a,0,0),e.clearRect(0,0,n.width,n.height);for(let r of t.zones)r.kind===`hole`&&_c(e,n,r.x,r.y,r.radius,i+r.id*.6);for(let r of t.cracks){if(!s.enclosed.has(r.id))continue;let t=n.toScreen(r.x,r.y);e.save(),e.globalAlpha=.6+Math.sin(i*14)*.4,ds(e,`warning`,t.x,t.y,15*t.scale,a),e.restore()}if(pc(e,n,t,i),s.guide===`hold`&&t.loops===0)for(let r of t.openings)nc(e,n,r,56,i);if(s.guide===`follow`&&t.loops===0)for(let r of rc(t))ic(e,n,r,i);s.coach&&!t.ended&&ac(e,n,t,s.coach,i),s.target&&!t.ended&&cc(e,n,s.target,i),s.cue&&!t.ended&&fc(e,n,t,s.cue,i),mc(e,n,t,i,ps(t.streak,s.trail));for(let r of t.items){if(r.kind===`relic`){let t=i*.6%1,a=o.relic*s.itemScale;e.save(),e.globalAlpha=(1-t)*.8,e.strokeStyle=`#ffcf6a`,e.lineWidth=2.5,T(e,n,r.x,r.y,a*(1.4+t*2.6)),e.stroke(),e.restore()}if(r.kind===`gem`||r.kind===`coin`){let t=Math.max(0,Math.sin(i*2.2+r.id*1.7));if(t>.9){let i=o[r.kind]*s.itemScale,a=n.at(r.x+i*.5,r.y,i*2.2);hc(e,a.x,a.y,(t-.9)*90*a.scale)}}}for(let r of t.hazards)gc(e,n,r.x,r.y,r.vx,r.vy,r.radius,r.kind===`puck`);el(e,n,t,i),nl(e,n,r),al(e,n,r,a);for(let t of r.flyers){let{pos:n,scale:i}=r.flyerPosition(t),s=o[t.kind]*i*1.15;t.kind===`fish`?ds(e,`coin`,n.x,n.y,s,a):ds(e,t.kind,n.x,n.y,s,a)}}function nc(e,t,n,r,i){e.save(),e.strokeStyle=`rgba(255, 255, 255, 0.95)`,e.lineWidth=2.5,e.setLineDash([7,8]),e.lineDashOffset=-i*30,e.shadowColor=`rgba(20, 60, 140, 0.6)`,e.shadowBlur=4,T(e,t,n.x,n.y,r),e.stroke(),e.restore()}function rc(e){let t=new Map;for(let n of e.items){if(n.bornAt!==-1)continue;let e=t.get(n.cluster)??{x:0,y:0,n:0};e.x+=n.x,e.y+=n.y,e.n++,t.set(n.cluster,e)}return[...t.values()].map(e=>({x:e.x/e.n,y:e.y/e.n}))}function ic(e,t,n,r){nc(e,t,n,b,r);let i=r*.8%1;e.save(),e.strokeStyle=`rgba(255, 255, 255, ${.9*(1-i)})`,e.lineWidth=2.5,T(e,t,n.x,n.y,10+i*22),e.stroke(),e.restore()}function ac(e,t,n,r,i){let{centre:a,radius:o,side:s}=r.target,c=r.nudgeAge<1.4?1-r.nudgeAge/1.4:0;e.save(),e.globalAlpha=r.alpha;let l=.5+.5*Math.sin(i*4);e.fillStyle=`rgba(255, 206, 84, ${.14+.1*l+.2*c})`,T(e,t,a.x,a.y,o*(.62+.06*l)),e.fill();for(let n=0;n<2;n++){let s=(i*.9+n*.5)%1;e.globalAlpha=r.alpha*(1-s)*(.9+c*.1),e.strokeStyle=`#ffd25a`,e.lineWidth=3+c*2,T(e,t,a.x,a.y,12+s*(o*.75+c*30)),e.stroke()}e.globalAlpha=r.alpha,e.strokeStyle=`rgba(255, 255, 255, 0.95)`,e.lineWidth=3+c*1.5,e.shadowColor=`rgba(20, 60, 140, 0.55)`,e.shadowBlur=4,e.setLineDash([10,9]),e.lineDashOffset=-s*i*40,T(e,t,a.x,a.y,o),e.stroke(),e.setLineDash([]);for(let n=0;n<3;n++){let r=s*i*1.3+n*Math.PI*2/3;oc(e,t,a.x+Math.cos(r)*o,a.y+Math.sin(r)*o,-Math.sin(r)*s,Math.cos(r)*s,9+c*4)}let u=n.skater,d=Math.hypot(u.x-a.x,u.y-a.y);if(d>o+14){let n=Math.atan2(u.y-a.y,u.x-a.x),c=Math.acos(o/d),l={x:0,y:0};for(let e of[n+c,n-c]){let t={x:a.x+Math.cos(e)*o,y:a.y+Math.sin(e)*o};(t.x-u.x)*-Math.sin(e)*s+(t.y-u.y)*Math.cos(e)*s>0&&(l=t)}let f=Math.hypot(l.x-u.x,l.y-u.y),p=(l.x-u.x)/f,m=(l.y-u.y)/f,h=i*40%18;e.shadowBlur=0,e.fillStyle=`#ffffff`,e.strokeStyle=`rgba(18, 48, 96, 0.5)`,e.lineWidth=1.2;for(let n=26+h;n<f;n+=18){let i=t.at(u.x+p*n,u.y+m*n,1);e.globalAlpha=r.alpha*.85*Math.min(1,(n-26)/14),e.beginPath(),e.arc(i.x,i.y,Math.max(2,3*i.scale),0,Math.PI*2),e.fill(),e.stroke()}}e.restore(),r.thumb&&sc(e,r.thumb.x,r.thumb.y,i,c,r.alpha)}function oc(e,t,n,r,i,a,o){let s=t.toScreen(n-i*o-a*o*.8,r-a*o+i*o*.8,1),c=t.toScreen(n,r,1),l=t.toScreen(n-i*o+a*o*.8,r-a*o-i*o*.8,1);e.lineCap=`round`,e.lineJoin=`round`,e.beginPath(),e.moveTo(s.x,s.y),e.lineTo(c.x,c.y),e.lineTo(l.x,l.y),e.stroke()}function sc(e,t,n,r,i,a){let o=17*(1+i*.35),s=r*1.6%1;e.save(),e.globalAlpha=a*(1-s)*.8,e.strokeStyle=`#ffffff`,e.lineWidth=2.5,e.beginPath(),e.arc(t,n,o+s*22,0,Math.PI*2),e.stroke(),e.globalAlpha=a*(.62+i*.3),e.fillStyle=`rgba(255, 255, 255, 0.85)`,e.strokeStyle=`rgba(18, 48, 96, 0.55)`,e.lineWidth=2,e.beginPath(),e.ellipse(t,n+o*.15,o*.82,o,0,0,Math.PI*2),e.fill(),e.stroke(),e.fillStyle=`rgba(18, 48, 96, 0.18)`,e.beginPath(),e.ellipse(t,n-o*.32,o*.42,o*.36,0,0,Math.PI*2),e.fill(),e.restore()}function cc(e,t,n,r){e.save(),e.strokeStyle=`rgba(255, 255, 255, 0.8)`,e.lineWidth=2.5,T(e,t,n.x,n.y,12+Math.sin(r*6)*1.5),e.stroke(),e.restore()}var lc=22,uc=15,dc=150;function fc(e,t,n,r,i){let a=n.skater,o=r.x-a.x,s=r.y-a.y,c=Math.hypot(o,s),l=Math.min(dc,c-18);if(l<37)return;let u=o/c,d=s/c,f=i*30%uc;e.save(),e.fillStyle=`#ffffff`,e.strokeStyle=`rgba(18, 48, 96, 0.5)`,e.lineWidth=1.2;for(let n=lc+f;n<l-8;n+=uc){let r=Math.min(1,(n-lc)/12)*(1-n/l*.4),i=t.at(a.x+u*n,a.y+d*n,1);e.globalAlpha=.9*r,e.beginPath(),e.arc(i.x,i.y,Math.max(2.2,3.4*i.scale),0,Math.PI*2),e.fill(),e.stroke()}let p={x:a.x+u*l,y:a.y+d*l},m=t.toScreen(p.x-u*11-d*9,p.y-d*11+u*9,1),h=t.toScreen(p.x,p.y,1),g=t.toScreen(p.x-u*11+d*9,p.y-d*11-u*9,1),_=Math.max(2.4,3.4*h.scale);e.lineCap=`round`,e.lineJoin=`round`,e.beginPath(),e.moveTo(m.x,m.y),e.lineTo(h.x,h.y),e.lineTo(g.x,g.y),e.globalAlpha=.45,e.strokeStyle=`rgb(18, 48, 96)`,e.lineWidth=_+2.4,e.stroke(),e.globalAlpha=.95,e.strokeStyle=`#ffffff`,e.lineWidth=_,e.stroke(),e.restore()}function pc(e,t,n,r){for(let[i,a]of n.twins){let o=n.items.filter(e=>e.cluster===i||e.cluster===a),s=o.find(e=>e.cluster===i),c=o.find(e=>e.cluster===a);if(!s||!c)continue;let l=0,u=0;for(let e of o)l+=e.x,u+=e.y;l/=o.length,u/=o.length;let d=Math.atan2(c.y-s.y,c.x-s.x),f=0,p=0;for(let e of o){let t=e.x-l,n=e.y-u;f=Math.max(f,Math.abs(t*Math.cos(d)+n*Math.sin(d))),p=Math.max(p,Math.abs(-t*Math.sin(d)+n*Math.cos(d)))}let m=Math.min(1,(n.time-Math.max(0,s.bornAt))/.6),h=.75+Math.sin(r*2.4)*.25;e.save(),T(e,t,l,u,p+24,0,f+26,d),e.globalAlpha=.3*m*h,e.strokeStyle=`#ffb22e`,e.lineWidth=9,e.stroke(),e.globalAlpha=.95*m*h,e.strokeStyle=`#fff3c4`,e.lineWidth=2.2,e.setLineDash([4,9]),e.lineDashOffset=r*14,e.stroke(),e.restore()}}function mc(e,t,n,r,i){let a=n.trail;if(a.length<32)return;let o=n.skater,s=1/0,c=null;for(let e=0;e<a.length-30;e++){let t=Math.hypot(a[e].x-o.x,a[e].y-o.y);t<s&&(s=t,c=a[e])}if(!c||s>=83.2)return;let l=1-s/83.2;e.save(),e.globalAlpha=.4+.6*l,e.strokeStyle=i,e.lineWidth=3,T(e,t,c.x,c.y,8+5*Math.sin(r*10),1),e.stroke(),e.restore()}function hc(e,t,n,r){e.save(),e.globalCompositeOperation=`lighter`,e.fillStyle=`#ffffff`,e.beginPath(),e.moveTo(t,n-r),e.lineTo(t+r*.2,n),e.lineTo(t,n+r),e.lineTo(t-r*.2,n),e.closePath(),e.moveTo(t-r,n),e.lineTo(t,n+r*.2),e.lineTo(t+r,n),e.lineTo(t,n-r*.2),e.closePath(),e.fill(),e.restore()}function gc(e,t,n,r,i,a,o,s){let c=Math.hypot(i,a)||1,l=i/c,u=a/c;e.save(),e.strokeStyle=s?`rgba(255, 120, 90, 0.5)`:`rgba(255, 255, 255, 0.75)`,e.lineCap=`round`,e.lineWidth=2.5;for(let i=0;i<3;i++){let a=(i-1)*o*.6,s=t.toScreen(n-l*o*1.3-u*a,r-u*o*1.3+l*a,2),c=t.toScreen(n-l*o*(2.6+i%2)-u*a,r-u*o*(2.6+i%2)+l*a,2);e.beginPath(),e.moveTo(s.x,s.y),e.lineTo(c.x,c.y),e.stroke()}e.restore()}function _c(e,t,n,r,i,a){let o=a*.5%1;e.save(),e.strokeStyle=`rgba(190, 235, 255, ${.6*(1-o)})`,e.lineWidth=1.5,T(e,t,n,r,i*(.3+o*.6),.5),e.stroke(),e.restore()}function el(e,t,n,r){let i=n.gust;if(!i)return;let{width:a,height:o}=n.setup,s=n.time,c=s<i.startAt?(s-i.warnAt)/(i.startAt-i.warnAt)*.5:s<i.endAt?1-(s-i.startAt)/(i.endAt-i.startAt)*.6:0;if(c<=0)return;let l=Math.cos(i.angle),u=Math.sin(i.angle);e.save(),e.lineCap=`round`,e.strokeStyle=`#ffffff`,e.lineWidth=2;let d=Math.hypot(a,o);for(let n=0;n<26;n++){let i=n*97.13,s=i*7.31%1*d-d/2,f=(r*.55+i%1)%1*d*1.4-d*.7,p=a/2+l*f-u*s,m=o/2+u*f+l*s,h=26+n%4*12;e.globalAlpha=c*(.35+n%3*.12);let g=t.toScreen(p-l*h,m-u*h,18),_=t.toScreen(p,m,18);e.beginPath(),e.moveTo(g.x,g.y),e.lineTo(_.x,_.y),e.stroke()}e.restore()}var tl=e=>1-(1-e)**3;function nl(e,t,n){for(let r of n.flashes){let i=r.life/r.max;if(e.save(),ms(e,t,r.polygon,!0,1),e.lineJoin=`round`,r.tone===`water`)e.strokeStyle=`rgba(160, 210, 255, ${.7*i})`,e.lineWidth=2.5,e.stroke();else if(r.tone===`gold`){e.globalCompositeOperation=`lighter`;let t=n.reduceFlash?.35:1;for(let[n,r]of[[22,.16],[10,.4]])e.strokeStyle=`rgba(255, 180, 60, ${r*i*t})`,e.lineWidth=n,e.stroke();e.globalCompositeOperation=`source-over`,e.strokeStyle=`rgba(255, 250, 230, ${i})`,e.lineWidth=2.6+2*i,e.stroke()}else e.strokeStyle=`rgba(255, 255, 255, ${.8*i})`,e.lineWidth=2+4*i,e.stroke();e.restore()}e.save();for(let r of n.rings){let n=1-r.life/r.max,i=r.from+(r.to-r.from)*tl(n);e.strokeStyle=r.color,e.globalAlpha=1-n,e.lineWidth=(r.width+.5)*(1-n*.6),e.setLineDash(r.dashed?[6,7]:[]),T(e,t,r.x,r.y,i,1),e.stroke()}e.setLineDash([]),e.globalAlpha=1;for(let r of n.shards){let n=r.life/r.max,i=(r.a.x+r.b.x)/2,a=(r.a.y+r.b.y)/2,o=Math.cos(r.rot),s=Math.sin(r.rot),c=(r.a.x-i)*o-(r.a.y-a)*s+i,l=(r.a.x-i)*s+(r.a.y-a)*o+a,u=t.toScreen(c,l,4),d=t.toScreen(2*i-c,2*a-l,4);e.strokeStyle=r.color,e.globalAlpha=n,e.lineWidth=3,e.lineCap=`round`,e.beginPath(),e.moveTo(u.x,u.y),e.lineTo(d.x,d.y),e.stroke()}for(let r of n.particles){let n=r.life/r.max,i=t.at(r.x,r.y,r.kind===`spark`?14:3),a=r.size*i.scale*1.15;if(e.globalAlpha=Math.min(1,n*1.5),e.fillStyle=r.color,r.kind===`spark`){let t=a*(.6+n),o=Math.cos(r.rot),s=Math.sin(r.rot),c=i.x,l=i.y,u=o*t*2,d=s*t*2,f=-s*t*.4,p=o*t*.4;e.beginPath(),e.moveTo(c+f*5,l+p*5),e.lineTo(c+u*.2,l+d*.2),e.lineTo(c-f*5,l-p*5),e.lineTo(c-u*.2,l-d*.2),e.closePath(),e.moveTo(c-u,l-d),e.lineTo(c+f,l+p),e.lineTo(c+u,l+d),e.lineTo(c-f,l-p),e.closePath(),e.fill()}else e.beginPath(),e.arc(i.x,i.y,Math.max(1,a*(r.kind===`bubble`?1+(1-n):n+.3)),0,Math.PI*2),e.fill(),r.kind===`snow`&&(e.strokeStyle=`rgba(40, 90, 170, 0.5)`,e.lineWidth=1,e.stroke())}e.restore()}var rl=40,il=`800 ${rl}px ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;function al(e,t,n,r){if(n.popups.length!==0){e.save(),e.textAlign=`center`,e.textBaseline=`middle`,e.font=il,e.lineWidth=rl*.2,e.strokeStyle=`rgba(20, 30, 80, 0.85)`,e.lineJoin=`round`;for(let i of n.popups){if(i.delay>0)continue;let n=1-i.life/i.max,a=n<.25?ns(n/.25):1,o=n>.7?1-(n-.7)/.3:1,s=t.at(i.x,i.y,40+n*30),c=i.size*a*Math.max(.9,Math.min(1.5,s.scale*1.25));if(c<=.5)continue;let l=c/rl*r;e.setTransform(l,0,0,l,s.x*r,s.y*r),e.globalAlpha=Math.max(0,o),e.strokeText(i.text,0,0),e.fillStyle=i.color,e.fillText(i.text,0,0)}e.restore()}}var ol=40*Math.PI/180,sl=class e{pose;width;height;lakeWidth;lakeHeight;eye;tanV;tanH;fwd;up;scratch={x:0,y:0,scale:1,depth:1};constructor(e,t,n){this.pose=e,this.width=t.width,this.height=t.height,this.lakeWidth=n.width,this.lakeHeight=n.height;let r=Math.cos(e.pitch),i=Math.sin(e.pitch);this.eye=[e.tx,e.distance*r,e.tz+e.distance*i],this.fwd=[0,-r,-i],this.up=[0,i,-r],this.tanV=Math.tan(e.fov*Math.PI/360),this.tanH=this.tanV*(t.width/t.height)}toScreen(e,t,n=0){return this.project({x:0,y:0,scale:1,depth:1},e,t,n)}at(e,t,n=0){return this.project(this.scratch,e,t,n)}project(e,t,n,r){let i=t-this.lakeWidth/2-this.eye[0],a=r-this.eye[1],o=n-this.lakeHeight/2-this.eye[2],s=i*this.fwd[0]+a*this.fwd[1]+o*this.fwd[2],c=a*this.up[1]+o*this.up[2],l=i/(s*this.tanH),u=c/(s*this.tanV);return e.x=(l+1)/2*this.width,e.y=(1-u)/2*this.height,e.scale=this.height/(2*this.tanV*s),e.depth=s,e}toWorld(e,t){let n=e/this.width*2-1,r=1-t/this.height*2,i=this.fwd[0]+n*this.tanH,a=this.fwd[1]+this.up[1]*r*this.tanV,o=this.fwd[2]+this.up[2]*r*this.tanV;if(a>=0)return null;let s=-this.eye[1]/a;return{x:this.eye[0]+i*s+this.lakeWidth/2,y:this.eye[2]+o*s+this.lakeHeight/2}}withTarget(t,n=this.pose.tx){return new e({...this.pose,tx:n,tz:t},{width:this.width,height:this.height},{width:this.lakeWidth,height:this.lakeHeight})}},cl=.3,ll=6;function ul(e,t,n,r){for(let i=0;i<40;i++){let i=(n+r)/2;e(i)<t?n=i:r=i}return(n+r)/2}function dl(e){let{screen:t,lake:n,band:r,fov:i}=e,a=(e,r)=>new sl({tx:0,tz:r,distance:e,pitch:ol,fov:i},t,n),o=n.height+ll,s=e=>{let i=a(e,0);return i.toScreen(-6,o).x>=r.side&&i.toScreen(n.width+ll,o).x<=t.width-r.side},c=t.height-r.top-r.bottom,l=e=>{let t=a(e,0);return t.toScreen(n.width/2,o).y-t.toScreen(n.width/2,-6).y},u=50,d=2e4;for(let t=0;t<40;t++){let t=(u+d)/2;s(t)&&(!e.whole||l(t)<=c)?d=t:u=t}let f=e.whole?d:d/(e.zoom??1.2),p=e=>t=>-a(f,t).toScreen(n.width/2,e).y,m=n.height*2,h=ul(p(-6),-r.top,-m,m);if(e.whole){let n=ul(p(o),-(t.height-r.bottom),-m,m),i=e.align===`bottom`?n:(h+n)/2;return{base:a(f,i),tzMin:i,tzMax:i,txMin:0,txMax:0,offset:{x:0,z:0}}}let g=a(f,0),_=t.height*(e.anchor??.44),v=g.toWorld(t.width/2,_),ee={x:-(v.x-n.width/2),z:-(v.y-n.height/2)},y=ul(p(-6),-Math.max(r.top,Math.min(_,t.height*cl)),-m,m),te=ul(p(o),-Math.max(_,t.height*(e.nearEdge??.62)),-m,m),ne=g.toWorld(0,_),re=g.toWorld(t.width,_).x-ne.x,ie=Math.max(0,n.width/2+ll-re*.28);return{base:a(f,y),tzMin:y,tzMax:Math.max(y,te),txMin:-ie,txMax:ie,offset:ee}}function fl(e,t){let n=e.base,r=t.x-n.lakeWidth/2+e.offset.x,i=t.y-n.lakeHeight/2+e.offset.z;return{tx:Math.min(e.txMax,Math.max(e.txMin,r)),tz:Math.min(e.tzMax,Math.max(e.tzMin,i))}}var pl=`smycka.progress.v1`,ml=`smycka.progress.backup`;function hl(){try{return globalThis.localStorage??null}catch{return null}}function gl(e,t){let n=hl();if(!n)return!1;try{return n.setItem(e,t),!0}catch{return!1}}function _l(e){try{return hl()?.getItem(e)??null}catch{return null}}function eu(e){_l(`smycka.progress.backup`)===null&&gl(ml,e)}var tu={title:`Frostloop`,tagline:`Close the loop. Keep the treasure.`,play:`Skate`,again:`Skate again`,upgrades:`Upgrades`,lakes:`Lakes`,album:`Album`,daily:`Daily`,settings:`Settings`,close:`Close`,back:`Back`,skater:`Skater`,hold:`Hold to turn`,holdLeft:`Hold left`,holdRight:`Hold right`,keysHint:`← → or A D to turn`,steerHint:`Hold anywhere: the skater heads for your finger`,followHint:`Drag anywhere to steer`,followSub:`Or just hold still: the skater circles the coins`,mouseHint:`Click: the skater heads for the cursor`,mouseSub:`← → also turn`,fingerHint:`The skater follows your finger`,runComplete:`Run complete`,dailyComplete:`Daily lake`,coinsEarned:`Coins earned`,loops:`Loops`,bestLoop:`Best loop`,breaks:`Breaks`,missions:`Missions`,missionDone:`Mission complete`,newLake:`New lake unlocked`,personalBest:`New best on this lake`,relicFound:`Relic for the album`,relicSurfaced:`A relic surfaced`,outfitUnlocked:`New outfit`,toNext:`{n} coins to {upgrade} {level}`,upgradeReady:`You can buy {upgrade} {level}`,allUpgrades:`Every upgrade bought`,doubleCoins:`Double coins`,continue:`Continue`,completeToUnlock:`Get 2 stars and 2 missions on {lake}`,missionsOf:`{n} of 3 missions`,max:`Max`,level:`Level {n}`,paused:`Paused`,noWebgl:`This browser cannot draw the 3D lake. Try an up-to-date Chrome, Edge, Firefox or Safari, or turn on hardware acceleration.`,resume:`Resume`,quit:`End run`,control:`Steering`,controlFollow:`Toward finger`,controlDrag:`Drag`,controlStick:`Finger`,controlOne:`One button`,controlHalves:`Two halves`,"controlHelp.follow":`Hold anywhere and the skater heads for your finger; the dotted arrow shows the way. With a mouse he heads for the cursor.`,"controlHelp.drag":`Drag anywhere and the skater turns the way you drag. With a mouse the skater heads for the cursor.`,"controlHelp.joystick":`The skater follows your fingertip itself (or the mouse cursor).`,"controlHelp.two-halves":`Hold the left or right side of the screen to turn that way.`,"controlHelp.one-button":`Hold anywhere to turn left, let go to skate straight.`,shake:`Screen shake`,sound:`Sound`,music:`Music`,musicToggle:`Music on or off`,circleIt:`Circle it`,reduceFlash:`Reduce flashing`,on:`On`,off:`Off`,iceCollapsed:`Ice cracked`,gust:`Gust`,wear:`Wear`,wearing:`Wearing`,outfitLake:`All missions on {lake}`,outfitAlbum:`Complete the album`,albumHint:`One frozen relic surfaces per run. Loop it to keep it. The full album earns the Gilded outfit.`,notFound:`Not found yet`,dailyTitle:`Daily lake`,dailyHint:`Same lake and twist for everyone today. Reach the target to keep your streak.`,dailyLocked:`Opens after your first lake`,dailyTarget:`Target {n} coins`,targetLabel:`Target`,bestLabel:`Today's best`,dailyDoneToday:`Done today`,dailyBest:`Today's best {n}`,dailyStreak:`{n}-day streak`,dailyDone:`Done today · +{n}`,dailyReward:`Reward {n} coins`,dailyNext:`Next lake in {h} h {m} min`,dailyPlay:`Skate the daily lake`,saveFailed:`This browser is not saving progress (private mode). Your coins last until you close the tab.`,"lake.pond":`Village Pond`,"lake.mountain":`Mountain Lake`,"lake.forest":`Pine Lake`,"lake.fjord":`Night Fjord`,"lake.glacier":`Glacier Bay`,"lake.canal":`Frozen Canal`,"lake.aurora":`Aurora Lake`,"lake.crater":`Star Crater`,"lakeDesc.pond":`Coins and crystals. Snowballs roll across your trail.`,"lakeDesc.mountain":`Thin ice: keep the cracks outside your loop.`,"lakeDesc.forest":`Snowdrifts slow you down. Amber is worth 4.`,"lakeDesc.fjord":`Golden fish glide under the ice. Mind the curling stone.`,"lakeDesc.glacier":`Gusts push you off your line. Crystals everywhere.`,"lakeDesc.canal":`Fishing holes trip you up. Pucks fly fast.`,"lakeDesc.aurora":`Aurora orbs drift across the ice, worth 5 each.`,"lakeDesc.crater":`Everything at once. The last lake.`,"upgrade.blade":`Blade`,"upgrade.blade.desc":`Longer trail for bigger loops`,"upgrade.speed":`Skates`,"upgrade.speed.desc":`Faster gliding`,"upgrade.stamina":`Stamina`,"upgrade.stamina.desc":`Longer runs`,"mission.bestLoop":`Catch {n} treasures in one loop`,"mission.runCoins":`Earn {n} coins in one run`,"mission.streak":`Close {n} loops in a row without a break`,"mission.loops":`Close {n} loops in one run`,"mission.cleanLoops":`Close {n} loops before your first break`,"mission.catch.gem":`Catch {n} crystals in one run`,"mission.catch.amber":`Catch {n} amber in one run`,"mission.catch.fish":`Catch {n} golden fish in one run`,"mission.catch.orb":`Catch {n} aurora orbs in one run`,"twist.goldRush":`Crystal rush`,"twist.longBlade":`Long blade`,"twist.swift":`Swift skates`,"twist.crowded":`Treasure field`,"twist.calm":`Calm ice`,"twistDesc.goldRush":`Far more crystals than usual.`,"twistDesc.longBlade":`Your trail is much longer today.`,"twistDesc.swift":`You skate faster today.`,"twistDesc.crowded":`More treasure on the ice at once.`,"twistDesc.calm":`Fewer hazards, no wind.`,"outfit.classic":`Classic`,"outfit.pine":`Pine`,"outfit.arctic":`Arctic`,"outfit.ember":`Ember`,"outfit.plum":`Plum`,"outfit.midnight":`Midnight`,"outfit.aurora":`Aurora`,"outfit.gilded":`Gilded`,"relic.key-round":`Cottage key`,"relic.bell":`Sleigh bell`,"relic.coffee":`Tin cup`,"relic.compass":`Brass compass`,"relic.tent":`Camp lantern`,"relic.mountain-snow":`Summit badge`,"relic.feather":`Owl feather`,"relic.leaf":`Silver leaf`,"relic.trees":`Carved pine`,"relic.anchor":`Ship anchor`,"relic.ship-wheel":`Helm wheel`,"relic.fish":`Golden lure`,"relic.telescope":`Spyglass`,"relic.snowflake":`Ice crystal`,"relic.gem":`Blue diamond`,"relic.lamp":`Street lamp`,"relic.watch":`Pocket watch`,"relic.bike":`Tin bicycle`,"relic.moon-star":`Moon charm`,"relic.sparkles":`Star dust`,"relic.orbit":`Orrery`,"relic.crown":`Ice crown`,"relic.medal":`Old medal`,"relic.hourglass":`Hourglass`,trails:`Trails`,followSubSolo:`Now you draw the loop round the coins`,mouseSubSolo:`Circle the coins with the cursor · ← → also turn`,starNext:`{n} more for the next star`,starsAll:`All three stars`,starsHint:`Lake score: your 3 best runs added up`,newStar:`New star`,"trail.frost":`Frost`,"trail.mint":`Mint`,"trail.ember":`Ember`,"trail.rose":`Rose`,"trail.aurora":`Aurora`,"trail.sun":`Sunrise`,"trail.violet":`Violet`,"trail.prism":`Prism`},nu={title:`Frostloop`,tagline:`Uzavři smyčku. Poklad je tvůj.`,play:`Bruslit`,again:`Znovu na led`,upgrades:`Vylepšení`,lakes:`Jezera`,album:`Album`,daily:`Denní`,settings:`Nastavení`,close:`Zavřít`,back:`Zpět`,skater:`Bruslař`,hold:`Drž a zatáčej`,holdLeft:`Drž vlevo`,holdRight:`Drž vpravo`,keysHint:`← → nebo A D zatáčí`,steerHint:`Drž prst kdekoli: bruslař jede jeho směrem`,followHint:`Táhni kdekoli a zatáčej`,followSub:`Nebo jen drž prst: bruslař objede mince`,mouseHint:`Klikni: bruslař jede ke kurzoru`,mouseSub:`Zatáčí i ← →`,fingerHint:`Bruslař jede za prstem`,runComplete:`Jízda skončila`,dailyComplete:`Denní jezero`,coinsEarned:`Získané mince`,loops:`Smyčky`,bestLoop:`Nejlepší smyčka`,breaks:`Přetržení`,missions:`Mise`,missionDone:`Mise splněna`,newLake:`Nové jezero odemčeno`,personalBest:`Nový rekord na tomto jezeře`,relicFound:`Relikvie do alba`,relicSurfaced:`Vynořila se relikvie`,outfitUnlocked:`Nový oblek`,toNext:`Ještě {n} mincí na {upgrade} {level}`,upgradeReady:`Můžeš koupit {upgrade} {level}`,allUpgrades:`Všechna vylepšení koupená`,doubleCoins:`Dvojnásobek mincí`,continue:`Pokračovat`,completeToUnlock:`Získej 2 hvězdy a 2 mise na jezeře {lake}`,missionsOf:`{n} ze 3 misí`,max:`Max`,level:`Úroveň {n}`,paused:`Pauza`,noWebgl:`Tento prohlížeč neumí vykreslit 3D jezero. Zkus aktuální Chrome, Edge, Firefox nebo Safari, nebo zapni hardwarovou akceleraci.`,resume:`Pokračovat`,quit:`Ukončit jízdu`,control:`Řízení`,controlFollow:`Směr k prstu`,controlDrag:`Tažení`,controlStick:`Za prstem`,controlOne:`Jedno tlačítko`,controlHalves:`Dvě poloviny`,"controlHelp.follow":`Drž prst kdekoli a bruslař jede jeho směrem, tečkovaná šipka ukazuje kudy. S myší jede ke kurzoru.`,"controlHelp.drag":`Táhni kdekoli a bruslař zatáčí směrem tahu. S myší jede ke kurzoru.`,"controlHelp.joystick":`Bruslař jede přímo za špičkou prstu (nebo za kurzorem myši).`,"controlHelp.two-halves":`Drž levou nebo pravou stranu obrazovky a zatáčíš tím směrem.`,"controlHelp.one-button":`Drž kdekoli a zatáčíš doleva, pusť a jedeš rovně.`,shake:`Otřesy obrazovky`,sound:`Zvuk`,music:`Hudba`,musicToggle:`Zapnout nebo vypnout hudbu`,circleIt:`Objeď ji`,reduceFlash:`Omezit blikání`,on:`Zap.`,off:`Vyp.`,iceCollapsed:`Led praskl`,gust:`Poryv`,wear:`Obléct`,wearing:`Na sobě`,outfitLake:`Všechny mise na jezeře {lake}`,outfitAlbum:`Dokonči album`,albumHint:`V každé jízdě se vynoří jedna zamrzlá relikvie. Objeď ji a je tvoje. Celé album přinese zlatý oblek.`,notFound:`Zatím nenalezeno`,dailyTitle:`Denní jezero`,dailyHint:`Dnes pro všechny stejné jezero i zvláštnost. Dosáhni cíle a udržíš sérii.`,dailyLocked:`Otevře se po prvním jezeře`,dailyTarget:`Cíl {n} mincí`,targetLabel:`Cíl`,bestLabel:`Dnešní maximum`,dailyDoneToday:`Dnes splněno`,dailyBest:`Dnešní maximum {n}`,dailyStreak:`Série {n} dní`,dailyDone:`Dnes splněno · +{n}`,dailyReward:`Odměna {n} mincí`,dailyNext:`Další jezero za {h} h {m} min`,dailyPlay:`Bruslit na denním jezeře`,saveFailed:`Tento prohlížeč neukládá postup (anonymní režim). Mince vydrží, dokud kartu nezavřeš.`,"lake.pond":`Rybník u vsi`,"lake.mountain":`Horské jezero`,"lake.forest":`Borové jezero`,"lake.fjord":`Noční fjord`,"lake.glacier":`Ledovcová zátoka`,"lake.canal":`Zamrzlý kanál`,"lake.aurora":`Jezero polární záře`,"lake.crater":`Hvězdný kráter`,"lakeDesc.pond":`Mince a krystaly. Přes stopu se valí sněhové koule.`,"lakeDesc.mountain":`Tenký led: praskliny nech mimo smyčku.`,"lakeDesc.forest":`Závěje tě zpomalí. Jantar má hodnotu 4.`,"lakeDesc.fjord":`Pod ledem plují zlaté ryby. Pozor na curlingový kámen.`,"lakeDesc.glacier":`Poryvy větru tě vychýlí. Krystaly všude.`,"lakeDesc.canal":`Rybářské díry tě podrazí. Puky létají rychle.`,"lakeDesc.aurora":`Po ledu plují koule polární záře, každá za 5.`,"lakeDesc.crater":`Všechno najednou. Poslední jezero.`,"upgrade.blade":`Čepel`,"upgrade.blade.desc":`Delší stopa na větší smyčky`,"upgrade.speed":`Brusle`,"upgrade.speed.desc":`Rychlejší jízda`,"upgrade.stamina":`Výdrž`,"upgrade.stamina.desc":`Delší jízdy`,"mission.bestLoop":`Chyť {n} pokladů do jedné smyčky`,"mission.runCoins":`Získej {n} mincí v jedné jízdě`,"mission.streak":`Uzavři {n} {loopWord} za sebou bez přetržení`,"mission.loops":`Uzavři {n} {loopWord} v jedné jízdě`,"mission.cleanLoops":`Uzavři {n} {loopWord} před prvním přetržením`,"mission.catch.gem":`Chyť {n} krystalů v jedné jízdě`,"mission.catch.amber":`Chyť {n} jantarů v jedné jízdě`,"mission.catch.fish":`Chyť {n} zlaté ryby v jedné jízdě`,"mission.catch.orb":`Chyť {n} koule polární záře v jedné jízdě`,"twist.goldRush":`Krystalová horečka`,"twist.longBlade":`Dlouhá čepel`,"twist.swift":`Rychlé brusle`,"twist.crowded":`Pole pokladů`,"twist.calm":`Klidný led`,"twistDesc.goldRush":`Mnohem víc krystalů než obvykle.`,"twistDesc.longBlade":`Dnes máš mnohem delší stopu.`,"twistDesc.swift":`Dnes jezdíš rychleji.`,"twistDesc.crowded":`Na ledě je víc pokladů najednou.`,"twistDesc.calm":`Méně nebezpečí, žádný vítr.`,"outfit.classic":`Klasika`,"outfit.pine":`Borovice`,"outfit.arctic":`Arktida`,"outfit.ember":`Žhavé uhlí`,"outfit.plum":`Švestka`,"outfit.midnight":`Půlnoc`,"outfit.aurora":`Polární záře`,"outfit.gilded":`Zlatý`,"relic.key-round":`Klíč od chalupy`,"relic.bell":`Rolnička ze saní`,"relic.coffee":`Plecháček`,"relic.compass":`Mosazný kompas`,"relic.tent":`Táborová lucerna`,"relic.mountain-snow":`Odznak z vrcholu`,"relic.feather":`Soví pero`,"relic.leaf":`Stříbrný list`,"relic.trees":`Vyřezávaná borovice`,"relic.anchor":`Lodní kotva`,"relic.ship-wheel":`Kormidlo`,"relic.fish":`Zlatá třpytka`,"relic.telescope":`Dalekohled`,"relic.snowflake":`Ledový krystal`,"relic.gem":`Modrý diamant`,"relic.lamp":`Pouliční lampa`,"relic.watch":`Kapesní hodinky`,"relic.bike":`Plechové kolo`,"relic.moon-star":`Měsíční přívěsek`,"relic.sparkles":`Hvězdný prach`,"relic.orbit":`Planetárium`,"relic.crown":`Ledová koruna`,"relic.medal":`Stará medaile`,"relic.hourglass":`Přesýpací hodiny`,trails:`Stopy`,followSubSolo:`Teď smyčku kolem mincí kreslíš ty`,mouseSubSolo:`Krouž kurzorem kolem mincí · zatáčí i ← →`,starNext:`Ještě {n} na další hvězdu`,starsAll:`Všechny tři hvězdy`,starsHint:`Skóre jezera: součet tvých 3 nejlepších jízd`,newStar:`Nová hvězda`,"trail.frost":`Mráz`,"trail.mint":`Máta`,"trail.ember":`Žhavá`,"trail.rose":`Růže`,"trail.aurora":`Polární záře`,"trail.sun":`Svítání`,"trail.violet":`Fialka`,"trail.prism":`Duha`},ru=tu,iu=`en`;function E(e,t={}){let n=Number(t.n);return t={loopWord:n>=2&&n<=4?`smyčky`:`smyček`,...t},ru[e].replace(/\{(\w+)\}/g,(e,n)=>String(t[n]??``))}function D(e){return String(Math.round(e)).replace(/\B(?=(\d{3})+(?!\d))/g,` `)}var au=`https://sdk.crazygames.com/crazygames-sdk-v3.js`,ou=18e4,su=6e3;function cu(){return new Promise((e,t)=>{let n=document.createElement(`script`);n.src=au,n.onload=()=>e(window.CrazyGames?.SDK??null),n.onerror=()=>t(Error(`CrazyGames SDK failed to load`)),document.head.append(n)})}function lu(e,t){let n,r=new Promise((e,r)=>{n=setTimeout(()=>r(Error(`CrazyGames SDK not ready after ${t} ms`)),t)});return Promise.race([e,r]).finally(()=>clearTimeout(n))}var uu=`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,du=`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,fu={arrowUpCircle:`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,hourglass:uu,joystick:`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,snowflake:du,star:`<!-- @license lucide-static v1.94.0 - ISC -->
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
`},pu={"key-round":`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,snowflake:du,gem:`<!-- @license lucide-static v1.94.0 - ISC -->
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
`,hourglass:uu},mu=new Map;function hu(e){let t=mu.get(e);if(!t){let n=(pu[e]??``).replace(`stroke="currentColor"`,`stroke="#ffd58a"`).replace(`stroke-width="2"`,`stroke-width="2.2"`);t=new Image,t.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(n)}`,mu.set(e,t)}return t.complete&&t.naturalWidth>0?t:null}var gu={pond:{iceCentre:`#d4f6ff`,iceEdge:`#6cc3ec`,iceDeep:`58, 150, 210`,lights:[`255, 196, 100`,`255, 176, 90`,`110, 225, 255`],skyTop:`#4f6fd0`,skyMid:`#9a8ad8`,skyHorizon:`#ffd8c2`,aurora:[`120, 230, 255`],auroraStrength:.45,hills:[`#9a9ad6`,`#c4c4ee`],snow:`#eef0fb`,ambientSky:`#e6efff`,ambientGround:`#b9b0dc`,sun:`#ffe6cc`,decor:[`pines`,`reeds`],pine:`#2c6f6a`,rock:`#8d8fb8`,outside:`#9fbde6`,accent:`#ffcf5a`},mountain:{iceCentre:`#e3defe`,iceEdge:`#8a8fe6`,iceDeep:`96, 100, 210`,lights:[`255, 160, 210`,`180, 160, 255`,`110, 225, 255`],skyTop:`#3c3b98`,skyMid:`#8a6cc6`,skyHorizon:`#ffbccc`,aurora:[`255, 170, 220`,`170, 150, 255`],auroraStrength:.7,hills:[`#7c74c4`,`#b3a8e6`],snow:`#efe8fc`,ambientSky:`#ece6ff`,ambientGround:`#b6a4dc`,sun:`#ffd8e4`,decor:[`rocks`,`pines`],pine:`#3c5a78`,rock:`#8a83b6`,outside:`#a79bd8`,accent:`#ff9fd0`},forest:{iceCentre:`#d2fbef`,iceEdge:`#5dbdbb`,iceDeep:`50, 150, 150`,lights:[`130, 255, 196`,`255, 186, 100`,`110, 225, 255`],skyTop:`#2f6f96`,skyMid:`#7fb0c0`,skyHorizon:`#ffe4b0`,aurora:[`120, 255, 196`],auroraStrength:.55,hills:[`#5f9a9a`,`#9cc8c2`],snow:`#eef6f4`,ambientSky:`#e8fff8`,ambientGround:`#a8c8c0`,sun:`#fff0cc`,decor:[`pines`],pine:`#1f6450`,rock:`#7f9a98`,outside:`#9cd0c8`,accent:`#ffb347`},fjord:{iceCentre:`#cfeaff`,iceEdge:`#5a92dc`,iceDeep:`50, 100, 200`,lights:[`255, 196, 100`,`110, 225, 255`,`150, 130, 255`],skyTop:`#23306e`,skyMid:`#3f5aa6`,skyHorizon:`#8fe8d8`,aurora:[`90, 255, 200`,`150, 110, 255`,`90, 255, 200`],auroraStrength:1.1,hills:[`#46558f`,`#7d8cc4`],snow:`#e8eefb`,ambientSky:`#e0ecff`,ambientGround:`#9eaad8`,sun:`#d8f4ff`,decor:[`rocks`,`pines`],pine:`#28566e`,rock:`#6a76a6`,outside:`#7f9ad0`,accent:`#7ee8ff`},glacier:{iceCentre:`#ebfdff`,iceEdge:`#82d2ee`,iceDeep:`80, 180, 225`,lights:[`150, 240, 255`,`100, 205, 255`,`225, 250, 255`],skyTop:`#5f90dc`,skyMid:`#9cc0ee`,skyHorizon:`#f4f9ff`,aurora:[`150, 240, 255`],auroraStrength:.5,hills:[`#9cc0e6`,`#d4e8f8`],snow:`#f4f8ff`,ambientSky:`#f0f8ff`,ambientGround:`#bcd4ec`,sun:`#ffffff`,decor:[`iceblocks`,`rocks`],pine:`#3a6e80`,rock:`#9ab4d0`,outside:`#b8daf2`,accent:`#8ff3ff`},canal:{iceCentre:`#e8ebfa`,iceEdge:`#93a2d0`,iceDeep:`110, 120, 190`,lights:[`255, 206, 130`,`255, 176, 100`,`255, 226, 170`],skyTop:`#46508e`,skyMid:`#9a88b8`,skyHorizon:`#ffcc98`,aurora:[`255, 196, 130`],auroraStrength:.3,hills:[`#8c84b0`,`#b8aed0`],snow:`#f2eef6`,ambientSky:`#f4eeff`,ambientGround:`#c0b0c8`,sun:`#ffdcb0`,decor:[`lamps`,`pines`],pine:`#3c5e5a`,rock:`#9a8ea8`,outside:`#b4a8cc`,accent:`#ffc978`},aurora:{iceCentre:`#e2d8ff`,iceEdge:`#7468d6`,iceDeep:`96, 80, 200`,lights:[`180, 140, 255`,`120, 255, 214`,`255, 150, 226`],skyTop:`#1f1d5c`,skyMid:`#3e3a9a`,skyHorizon:`#7af0cc`,aurora:[`110, 255, 210`,`180, 120, 255`,`255, 130, 220`,`110, 255, 210`],auroraStrength:1.5,hills:[`#4a4596`,`#7a74c4`],snow:`#ece8fc`,ambientSky:`#e6e0ff`,ambientGround:`#a49ad8`,sun:`#dcfff2`,decor:[`pines`,`rocks`],pine:`#2c4e6e`,rock:`#7a74ae`,outside:`#8c84d0`,accent:`#b9a3ff`},crater:{iceCentre:`#f1e6fa`,iceEdge:`#9a86c4`,iceDeep:`130, 100, 180`,lights:[`255, 206, 100`,`255, 166, 70`,`150, 130, 255`],skyTop:`#3a2f6a`,skyMid:`#8a5c9a`,skyHorizon:`#ffb070`,aurora:[`255, 206, 120`,`150, 130, 255`],auroraStrength:.7,hills:[`#7a6090`,`#a888b0`],snow:`#f0e8f2`,ambientSky:`#f6ecff`,ambientGround:`#c0a4c4`,sun:`#ffd4a8`,decor:[`rocks`],pine:`#4a4a64`,rock:`#8a7896`,outside:`#b49cc4`,accent:`#ffd86b`}};function O(e,t={},...n){let r=document.createElement(e);for(let[e,n]of Object.entries(t))r.setAttribute(e,n);for(let e of n)e&&r.append(e);return r}function k(e){let t=O(`span`,{class:`icon`,"aria-hidden":`true`});return t.innerHTML=fu[e],t}function A(e,t,n,r={}){let i=O(`button`,{class:e,type:`button`,...r},...t);return i.addEventListener(`click`,n),i}function _u(){return O(`span`,{class:`coin-dot`,"aria-hidden":`true`})}function ed(e,t){return O(`span`,{class:`pill`,"data-testid":t},_u(),D(e))}function j(e){return E(`lake.${e}`)}function td(e){return E(`upgrade.${e}`)}function nd(e){return E(e.kind===`catch`?`mission.catch.${e.item}`:`mission.${e.kind}`,{n:e.target})}function rd(e,t,...n){return O(`div`,{class:`scrim`},O(`div`,{class:`panel`,role:`dialog`,"aria-modal":`true`,"aria-label":e,"data-testid":t},...n))}function M(e,t,...n){return O(`div`,{class:`panel-head`},O(`h2`,{},e),...n,function(e){return A(`icon-btn`,[k(`x`)],e,{"aria-label":E(`close`),"data-testid":`close`})}(t))}function id(e){return O(`div`,{class:`track`,"aria-hidden":`true`},...d.map(t=>O(`i`,{class:`${tn(e,t.id)>=2?`done`:on(e,t.id)?`open`:``}${t.id===e.lake?` here`:``}`})))}function ad(e,t,n){let r=un(e),i=r!==null&&r.cost<=e.coins,a=(e,t,n,r,i=!1,a)=>A(`tile`,[k(e),O(`span`,{},t),a?O(`small`,{},a):null,i?O(`b`,{class:`badge`,"aria-hidden":`true`}):null],n,{"data-testid":r});return O(`div`,{class:`title-screen`},O(`div`,{class:`title-top`},ed(e.coins,`title-coins`),O(`div`,{class:`row`},A(`icon-btn`,[k(e.settings.music?`music`:`volumeX`)],n.toggleMusic,{"aria-label":E(`musicToggle`),"aria-pressed":String(e.settings.music),"data-testid":`music-toggle`}),A(`icon-btn`,[k(`settings`)],n.settings,{"aria-label":E(`settings`),"data-testid":`open-settings`}))),O(`div`,{class:`logo`},O(`h1`,{},`Frost`,O(`span`,{},`loop`)),O(`p`,{},E(`tagline`))),O(`div`,{class:`title-actions`},O(`div`,{class:`progress-line`},O(`span`,{},j(e.lake)),id(e)),A(`btn btn-primary`,[k(`play`),E(`play`),O(`small`,{},`· ${j(e.lake)}`)],n.play,{"data-testid":`play`}),O(`div`,{class:`tiles`},a(`arrowUpCircle`,E(`upgrades`),n.shop,`open-shop`,i),a(`map`,E(`lakes`),n.lakes,`open-lakes`),a(`bookOpen`,E(`album`),n.album,`open-album`,!1,`${e.relics.length}/${y.length}`),t.dailyOpen?a(`calendar`,E(`daily`),n.daily,`open-daily`,!t.dailyDoneToday,e.daily.streak>0?`${e.daily.streak}×`:void 0):null),t.saveFailed?O(`p`,{class:`note`},E(`saveFailed`)):null))}function od(e,t,n){let r=t?`+${e.reward}`:n===null?`0/${e.target}`:`${Math.min(n,e.target)}/${e.target}`;return O(`div`,{class:`mission${t?` done`:``}`},k(t?`check`:`target`),O(`span`,{},nd(e)),O(`span`,{class:`muted num`},r))}function sd(e,t,n=!1){let r=rn(e,t),i=nn(e,t),a=f(t).stars[r],o=O(`span`,{class:`stars`,role:`img`,"aria-label":`${r}/3`},...[0,1,2].map(e=>O(`span`,{class:e<r?`on`:``},k(`star`))));if(n)return o;let s=a===void 0?1:Math.min(1,i/a);return O(`div`,{class:`star-line`,"data-testid":`stars`},o,O(`span`,{class:`muted small`},a===void 0?E(`starsAll`):E(`starNext`,{n:D(a-i)})),O(`i`,{style:`--k:${s.toFixed(3)}`,title:E(`starsHint`)}))}function cd(e,t,n){let r=t.progress,i=t.unlocked[t.unlocked.length-1],a=O(`span`,{"data-testid":`earned`},`0`),o=[];for(let e of t.completed){let t=_(e);o.push(O(`div`,{class:`reward`},k(`check`),O(`span`,{},`${E(`missionDone`)}: ${nd(t)}`),O(`b`,{class:`num`},`+${t.reward}`)))}t.dailyDone&&o.push(O(`div`,{class:`reward`},k(`flame`),O(`span`,{},E(`dailyStreak`,{n:r.daily.streak})),O(`b`,{class:`num`},`+${t.bonus}`)));for(let e of t.newRelics)o.push(ud(e));for(let e of t.outfits)o.push(O(`div`,{class:`reward`},k(`shirt`),O(`span`,{},`${E(`outfitUnlocked`)}: ${E(`outfit.${e}`)}`)));t.starsAfter>t.starsBefore&&o.push(O(`div`,{class:`reward star-won`},k(`star`),O(`span`,{},`${E(`newStar`)}: ${j(e.lake)}`),sd(r,e.lake,!0)));for(let e of t.unlocked)o.push(O(`div`,{class:`banner`},k(`snowflake`),`${E(`newLake`)}: ${j(e)}`));let s=un(r),c;if(s===null)c=O(`div`,{class:`hook`},E(`allUpgrades`));else{let e=r.upgrades[s.id]+2,t=r.coins>=s.cost,n=Math.min(1,r.coins/s.cost);c=O(`div`,{class:`hook${t?` ready`:``}`,"data-testid":`next-upgrade`},O(`span`,{},t?E(`upgradeReady`,{upgrade:td(s.id),level:e}):E(`toNext`,{n:s.cost-r.coins,upgrade:td(s.id),level:e})),O(`i`,{style:`--k:${n.toFixed(3)}`}))}let l=e.daily?null:O(`div`,{class:`list compact`},...v(e.lake).map(t=>od(t,r.missions.includes(t.id),_n(t.id,e)))),u=A(`btn btn-primary`,i?[k(`play`),j(i)]:[k(`play`),E(`again`)],n.again,{"data-testid":`again`}),d=A(`btn btn-secondary`,[k(`arrowUpCircle`),E(`upgrades`)],n.shop,{"data-testid":`results-shop`}),f=[O(`div`,{class:`row lead`},d,u)];if(n.doubleCoins&&e.coins>0){let t=n.doubleCoins,r=A(`btn btn-offer`,[k(`film`),E(`doubleCoins`)],async()=>{r.disabled=!0;let n=!1;try{n=await t()}finally{n?(a.textContent=D(e.coins*2),r.remove()):r.disabled=!1}},{"data-testid":`double-coins`});f=[O(`div`,{class:`row lead`},r,u),O(`div`,{class:`row lead`},d)]}let p=O(`div`,{class:`panel results`,role:`dialog`,"aria-modal":`true`,"aria-label":E(`runComplete`),"data-testid":`results`},M(e.daily?E(`dailyComplete`):E(`runComplete`),n.home),O(`div`,{class:`big-number`},_u(),a),O(`div`,{class:`muted center`},t.personalBest?O(`span`,{class:`best`},k(`star`),E(`personalBest`)):E(`coinsEarned`)),O(`div`,{class:`stats`},O(`div`,{class:`stat`},O(`b`,{},String(e.loops)),O(`span`,{},E(`loops`))),O(`div`,{class:`stat`},O(`b`,{},String(e.bestLoop)),O(`span`,{},E(`bestLoop`))),O(`div`,{class:`stat`},O(`b`,{},String(e.breaks+e.collapses)),O(`span`,{},E(`breaks`)))),...o,e.daily?null:sd(r,e.lake),l,c,...f),m=[...p.querySelectorAll(`button`)];for(let e of m)e.disabled=!0;setTimeout(()=>{for(let e of m)e.disabled=!1},700);let h=performance.now(),g=Math.min(1200,300+e.coins*6),ee=t=>{let n=Math.min(1,(t-h)/g);a.textContent=D(e.coins*(1-(1-n)**3)),n<1&&requestAnimationFrame(ee)};return requestAnimationFrame(ee),O(`div`,{class:`scrim`},p)}function ld(e){let t=O(`span`,{class:`glyph`,"aria-hidden":`true`});return t.innerHTML=pu[e]??``,t}function ud(e){return O(`div`,{class:`reward relic-found`},O(`span`,{class:`relic-tile found`},ld(e)),O(`span`,{},`${E(`relicFound`)}: ${E(`relic.${e}`)}`))}var dd={blade:`ruler`,speed:`gauge`,stamina:`hourglass`},fd=null,pd=new Map;function md(e){let t=document.createElement(`canvas`),n=Math.min(2,devicePixelRatio||1);t.width=64*n,t.height=64*n,t.className=`outfit-preview`;let r=te.find(t=>t.id===e);if(!r||!fd)return t;let i=pd.get(e);return i||(i=fd(r,128),pd.set(e,i)),t.getContext(`2d`)?.drawImage(i,0,0,t.width,t.height),t}function hd(e,t,n){let r=O(`div`,{class:`segmented tabs`,role:`tablist`},A(``,[E(`upgrades`)],()=>n.tab(`upgrades`),{role:`tab`,"aria-selected":String(t===`upgrades`),"aria-pressed":String(t===`upgrades`),"data-testid":`tab-upgrades`}),A(``,[E(`skater`)],()=>n.tab(`skater`),{role:`tab`,"aria-selected":String(t===`skater`),"aria-pressed":String(t===`skater`),"data-testid":`tab-skater`}),A(``,[E(`trails`)],()=>n.tab(`trails`),{role:`tab`,"aria-selected":String(t===`trails`),"aria-pressed":String(t===`trails`),"data-testid":`tab-trails`})),i=O(`div`,{class:`list`},...p.map(t=>{let r=e.upgrades[t.id],i=ln(e,t.id),a=O(`div`,{class:`pips`},...t.costs.map((e,t)=>O(`i`,{class:t<r?`on`:``}))),o=i===null?O(`span`,{class:`muted`},E(`max`)):A(`buy${e.coins>=i?` ready`:``}`,[_u(),D(i)],()=>n.buy(t.id),{"data-testid":`buy-${t.id}`,"aria-label":`${td(t.id)} ${E(`level`,{n:r+2})}, ${i}`,...e.coins<i?{disabled:``}:{}});return O(`div`,{class:`card`},k(dd[t.id]),O(`div`,{},O(`h3`,{},td(t.id)),O(`div`,{class:`muted`},E(`upgrade.${t.id}.desc`)),a),o)})),a=O(`div`,{class:`grid outfits`},...te.map(t=>{let r=e.outfits.includes(t.id),i=e.outfit===t.id,a=t.unlock,o,s=!0;return i?o=O(`span`,{class:`muted`},E(`wearing`)):r?o=O(`span`,{},E(`wear`)):`coins`in a?(o=O(`span`,{class:`price`},_u(),D(a.coins)),s=e.coins>=a.coins):(o=O(`span`,{class:`muted small`},k(`lock`),`lake`in a?E(`outfitLake`,{lake:j(a.lake)}):E(`outfitAlbum`)),s=dn(e,t.id)),A(`outfit${i?` selected`:``}${r?``:` locked`}`,[md(t.id),O(`b`,{},E(`outfit.${t.id}`)),o],()=>n.outfit(t.id),{"data-testid":`outfit-${t.id}`,...s&&!i?{}:{disabled:``}})})),o=O(`div`,{class:`grid outfits trails`},...ne.map(t=>{let r=e.trails.includes(t.id),i=e.trail===t.id,a=i?O(`span`,{class:`muted`},E(`wearing`)):r?O(`span`,{},E(`wear`)):O(`span`,{class:`price`},_u(),D(t.cost)),o=!i&&(r||e.coins>=t.cost),s=O(`span`,{class:`trail-swatch`,style:`--t0:${t.colors[0]};--t1:${t.colors[1]};--t2:${t.colors[2]}`,"aria-hidden":`true`});return A(`outfit${i?` selected`:``}${r?``:` locked`}`,[s,O(`b`,{},E(`trail.${t.id}`)),a],()=>n.trail(t.id),{"data-testid":`trail-${t.id}`,...o?{}:{disabled:``}})}));return rd(E(`upgrades`),`shop`,M(E(`upgrades`),n.close,ed(e.coins,`shop-coins`)),r,t===`upgrades`?i:t===`skater`?a:o)}function gd(e){let t=gu[e];return O(`span`,{class:`lake-thumb`,style:`--a:${t.iceCentre};--b:${t.iceEdge};--c:${t.accent}`,"aria-hidden":`true`})}function _d(e,t,n){return rd(E(`lakes`),`lakes`,M(E(`lakes`),n),O(`div`,{class:`list`},...d.map((n,r)=>{let i=on(e,n.id),a=tn(e,n.id),o=[`lake-card`,e.lake===n.id?`selected`:``,i?``:`locked`].join(` `),s=i?O(`div`,{class:`lake-body`},O(`div`,{class:`muted`},E(`lakeDesc.${n.id}`)),O(`div`,{class:`list compact`},...v(n.id).map(t=>od(t,e.missions.includes(t.id),null)))):O(`div`,{class:`muted`},E(`completeToUnlock`,{lake:j(d[r-1].id)}));return A(o,[gd(n.id),O(`div`,{class:`lake-text`},O(`h3`,{},i?null:k(`lock`),`${r+1}. ${j(n.id)}`,i?O(`small`,{class:`muted`},E(`missionsOf`,{n:a})):null),i?sd(e,n.id):null,s)],()=>{i&&t(n.id)},{"data-testid":`lake-${n.id}`,...i?{}:{"aria-disabled":`true`}})})))}function ef(e,t){return rd(E(`album`),`album`,M(E(`album`),t,O(`span`,{class:`pill`},`${e.relics.length}/${y.length}`)),O(`p`,{class:`muted`},E(`albumHint`)),O(`div`,{class:`album`},...d.map(t=>O(`div`,{class:`album-row`},O(`span`,{class:`album-lake`},gd(t.id),j(t.id)),...ee[t.id].map(t=>{let n=e.relics.includes(t);return O(`span`,{class:`relic-tile${n?` found`:``}`,title:E(n?`relic.${t}`:`notFound`),"aria-label":E(n?`relic.${t}`:`notFound`),role:`img`},n?ld(t):k(`snowflake`))})))))}function tf(e,t,n,r){let i=e.daily,a=er(i,t.day),o=i.day===t.day?i.best:0,s=Math.floor(n/36e5),c=Math.floor(n%36e5/6e4);return rd(E(`dailyTitle`),`daily`,M(E(`dailyTitle`),r.close,i.streak>0?O(`span`,{class:`pill streak-pill`},k(`flame`),E(`dailyStreak`,{n:i.streak})):null),O(`div`,{class:`daily-card`},gd(t.lake),O(`div`,{},O(`h3`,{},j(t.lake)),O(`div`,{class:`twist`},k(`star`),O(`b`,{},E(`twist.${t.twist}`)),O(`span`,{class:`muted`},E(`twistDesc.${t.twist}`))))),O(`div`,{class:`stats`},O(`div`,{class:`stat`},O(`b`,{},D(t.target)),O(`span`,{},E(`targetLabel`))),O(`div`,{class:`stat`},O(`b`,{},D(o)),O(`span`,{},E(`bestLabel`)))),O(`p`,{class:`muted`},E(`dailyHint`)),O(`p`,{class:`muted small`},a?E(`dailyDoneToday`):E(`dailyReward`,{n:he(i.lastDone===me(t.day)?i.streak+1:1)}),` · `,E(`dailyNext`,{h:s,m:c})),A(`btn btn-primary`,[k(`play`),E(`dailyPlay`)],r.play,{"data-testid":`daily-play`}))}function nf(e,t,n){let r=(e,t,n)=>O(`div`,{class:`segmented`,role:`group`},...t.map(([t,r])=>A(``,[r],()=>n(t),{"aria-pressed":String(t===e),"data-testid":`opt-${t}`}))),i=(e,t)=>r(e?`on`:`off`,[[`on`,E(`on`)],[`off`,E(`off`)]],e=>t(e===`on`)),a=O(`input`,{type:`range`,min:`0`,max:`100`,value:String(Math.round(e.shake*100)),"aria-label":E(`shake`)});return a.addEventListener(`change`,()=>t({...e,shake:Number(a.value)/100})),rd(E(`settings`),`settings`,M(E(`settings`),n),O(`div`,{class:`setting`},O(`span`,{},E(`control`))),O(`div`,{class:`segmented controls`},...[[`follow`,E(`controlFollow`)],[`drag`,E(`controlDrag`)],[`joystick`,E(`controlStick`)],[`two-halves`,E(`controlHalves`)],[`one-button`,E(`controlOne`)]].map(([n,r])=>A(``,[r],()=>t({...e,control:n}),{"aria-pressed":String(n===e.control),"data-testid":`opt-${n}`}))),O(`p`,{class:`muted small`},E(`controlHelp.${e.control}`)),O(`div`,{class:`setting`},O(`span`,{},E(`music`)),i(e.music,n=>t({...e,music:n}))),O(`div`,{class:`setting`},O(`span`,{},E(`sound`)),i(e.sound,n=>t({...e,sound:n}))),O(`div`,{class:`setting`},O(`span`,{},E(`shake`)),a),O(`div`,{class:`setting`},O(`span`,{},E(`reduceFlash`)),i(e.reduceFlash,n=>t({...e,reduceFlash:n}))))}function rf(e,t){return rd(E(`paused`),`pause-menu`,M(E(`paused`),e),O(`div`,{class:`row lead`},A(`btn btn-secondary`,[E(`quit`)],t,{"data-testid":`quit`}),A(`btn btn-primary`,[k(`play`),E(`resume`)],e,{"data-testid":`resume`})))}function af(){let e=O(`span`,{class:`cue-icon`,"aria-hidden":`true`});return e.innerHTML=`<svg viewBox="0 0 52 22" width="52" height="22"><circle cx="6" cy="11" r="4.5" fill="currentColor"/><g fill="currentColor" opacity="0.7"><circle cx="15" cy="11" r="1.7"/><circle cx="21" cy="11" r="1.7"/><circle cx="27" cy="11" r="1.7"/></g><path d="M31 6.5 35.5 11 31 15.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="45" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="45" cy="11" r="2.2" fill="currentColor"/></svg>`,e}function of(e,t,n=!1){if((e===`follow`||e===`drag`)&&t)return O(`div`,{class:`hold-hint stacked`},k(`mousePointer`),O(`span`,{},O(`b`,{},E(`mouseHint`)),O(`small`,{},E(n?`mouseSubSolo`:`mouseSub`))));if(e===`follow`){let e=O(`b`,{},E(`steerHint`));return n?O(`div`,{class:`hold-hint stacked steer`},af(),O(`span`,{},e,O(`small`,{},E(`followSubSolo`)))):O(`div`,{class:`hold-hint steer`,"data-testid":`steer-hint`},af(),e)}return e===`drag`?O(`div`,{class:`hold-hint stacked`},k(`joystick`),O(`span`,{},O(`b`,{},E(`followHint`)),O(`small`,{},E(n?`followSubSolo`:`followSub`)))):t?O(`div`,{class:`key-hint`},E(e===`one-button`?`hold`:`keysHint`)):e===`joystick`?O(`div`,{class:`hold-hint`},k(`hand`),E(`fingerHint`)):e===`two-halves`?O(`div`,{class:`halves`},O(`div`,{},O(`span`,{},`←`),E(`holdLeft`)),O(`div`,{},E(`holdRight`),O(`span`,{},`→`))):O(`div`,{class:`hold-hint`},k(`hand`),E(`hold`))}var sf=`modulepreload`,cf=function(e,t){return new URL(e,t).href},lf={},uf={},df=function(e){return e.pathname.endsWith(`.css`)},ff=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},pf=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=cf(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=df(i);return ff(lf,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?uf[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:sf,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete uf[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(uf[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},N=document.querySelector(`#game`),mf=N.getContext(`2d`),hf=document.querySelector(`#stage`),gf=document.querySelector(`#hud`),P=document.querySelector(`#hint`),_f=document.querySelector(`#screen`),ep=document.querySelector(`#stick`),tp=ep.querySelector(`span`),np=!1,rp=void 0,ip=void 0,F=function(e,t={}){let{initTimeoutMs:n=su,now:r=Date.now}=t,i=t.loadSdk??cu,a=null,o=!1,s=0,c=[],l=()=>a!==null&&(a.environment===`crazygames`||a.environment===`local`),u=(e,t)=>new Promise(n=>{if(!l()||!a){n(!1);return}let r=!1,i=!1,o=e=>{i||(i=!0,r&&t.ended(),n(e))};try{a.ad.requestAd(e,{adStarted:()=>{i||r||(r=!0,t.started())},adFinished:()=>o(!0),adError:()=>o(!1)})}catch{o(!1)}});return{name:`crazygames`,adsEnabled:e,async init(){s=r();try{let e=await lu(i().then(async e=>(await e?.init(),e)),n);e?.game.addSettingsChangeListener(e=>{for(let t of c)t(e.muteAudio===!0)}),a=e}catch{a=null}},locale:()=>l()?a?.user.systemInfo?.locale??null:null,device:()=>{let e=l()?a?.user.systemInfo?.device?.type:void 0;return e===`desktop`||e===`tablet`||e===`mobile`?e:null},forcedMute:()=>l()?a?.game.settings.muteAudio===!0:!1,onForcedMuteChange:e=>{c.push(e)},loadingStop:()=>{l()&&a?.game.loadingStop()},gameplayStart:()=>{!o&&l()&&(o=!0,a?.game.gameplayStart())},gameplayStop:()=>{o&&l()&&(o=!1,a?.game.gameplayStop())},happytime:()=>{l()&&a?.game.happytime()},async midgame(t){!e||r()-s<ou||(s=r(),await u(`midgame`,t))},rewarded:t=>e?u(`rewarded`,t):Promise.resolve(!1)}}(!1),I=new i,L=new as,ap=document.querySelector(`#world`),op=null,sp=matchMedia(`(prefers-reduced-motion: reduce)`),cp=.75,lp=1.5,up=6,dp=20,fp=[1,.8,.65,.5],pp=0,mp=1/60,hp=0,R=function(e=ei){let t=_l(pl),n;if(!t)return en();try{n=JSON.parse(t)}catch{return eu(t),en()}if(!_r(n))return eu(t),en();try{return e(n)}catch{return eu(t),en()}}(),gp=!1,z=`title`,B=hm(),V=null,_p=ae(),H=mm(B),em=0,tm=!1,nm=!1,rm=!1,im=!1,am=performance.now(),om={left:!1,right:!1},U=dt(),sm=!1,cm=0,W=null,lm=null,G=new Map,K=null,q=!1,J=new Set;gm(R.settings);function um(){return innerWidth<700?64:70}function dm(){let e=innerWidth-20,t=(innerHeight-um()-10)/e;return t>=1?{width:500,height:Math.round(Math.min(960,500*t))}:{width:Math.round(Math.min(960,500/t)),height:500}}function fm(e,t){return t>=e}function pm(e){pp>=fp.length-1||(mp=mp*.97+e*.03,++hp>90&&mp>1/55&&(hp=0,mp=1/60,pp++,H=mm(B)))}function mm(e){let t=fp[pp],n=Math.min(2,devicePixelRatio||1),r=z===`title`,i=function(){let e=F.device();return e?e!==`desktop`:matchMedia(`(pointer: coarse)`).matches}(),a=r?cp*t:n*t,o=(r?1:Math.min(lp,n))*t,s=dl({screen:{width:innerWidth,height:innerHeight},lake:{width:e.setup.width,height:e.setup.height},band:r?{top:innerHeight*(innerHeight>innerWidth?.26:.14),bottom:innerHeight*.06,side:-10}:{top:um()+(i?46:2),bottom:10,side:6},fov:dp,whole:r||!i,align:r?`centre`:`bottom`,zoom:rp,nearEdge:ip});N.width=Math.round(innerWidth*a),N.height=Math.round(innerHeight*a),op?.setSize(innerWidth,innerHeight,o);let c=s.base.toScreen(e.setup.width/2,e.setup.height/2),l=fl(s,e.skater);return{fit:s,camera:s.base.withTarget(l.tz,l.tx),follows:!(r||!i),tx:l.tx,tz:l.tz,dpr:a,itemScale:c.scale<.9?1.3:1}}function hm(){let{width:e,height:t}=dm(),n=hn({...R,runsPlayed:3},e,t,1+Math.floor(Math.random()*1e6)),r=ca({...n,duration:1e9,relic:null,lake:{...n.lake,hazards:[],wind:null}});return r.started=!0,r}function gm(e){I.enabled=e.sound,I.music=e.music,L.shakeStrength=sp.matches?0:e.shake,L.reduceFlash=e.reduceFlash||sp.matches,L.reduceMotion=sp.matches}function Y(e){R=e,function(e){return function(e,t){return gl(e,JSON.stringify(t))}(pl,e)}(R)||(gp=!0)}function _m(){return function(e,t){let n=fe(e),r=ce(n),i=t.length>0?t:[`pond`],a=i[Math.floor(r()*i.length)];return{day:e,lake:a,twist:le[Math.floor(r()*le.length)],target:ue[a],seed:n}}(de(Date.now()),sn(R))}var eh={started:()=>I.silence(`ad`,!0),ended:()=>I.silence(`ad`,!1)};function X(e){_f.replaceChildren(...e?[e]:[]);let t=e?.querySelector(`[data-testid="play"]`)??e?.querySelector(`[data-testid="again"]`)??e?.querySelector(`button`);e&&t&&document.activeElement!==t&&!(`ontouchstart`in window)&&t.focus({preventScroll:!0})}function Z(){z=`title`,F.gameplayStop(),gf.hidden=!0,P.hidden=!0,V=null,B=hm(),_p=ae(),H=mm(B),L.flyers=[];let e=_m();X(ad(R,{dailyOpen:tn(R,`pond`)>=2,dailyDoneToday:er(R.daily,e.day),saveFailed:gp},{play:()=>ah(null),shop:()=>th(`upgrades`,Z),lakes:nh,album:()=>X(ef(R,Z)),daily:rh,settings:()=>ih(Z),toggleMusic:()=>{I.unlock();let e={...R.settings,music:!R.settings.music};Y({...R,settings:e}),gm(e),Z()}}))}function th(e,t){X(hd(R,e,{buy:n=>{let r=function(e,t){let n=ln(e,t);return n===null||e.coins<n?null:{...e,coins:e.coins-n,upgrades:{...e.upgrades,[t]:e.upgrades[t]+1}}}(R,n);r&&(Y(r),I.buy(),th(e,t))},outfit:n=>{let r=fn(R,n);r&&(R.outfits.includes(n)?I.tap():I.buy(),Y(r),th(e,t))},trail:n=>{let r=pn(R,n);r&&(R.trails.includes(n)?I.tap():I.buy(),Y(r),th(e,t))},tab:e=>{I.tap(),th(e,t)},close:t}))}function nh(){X(_d(R,e=>{Y({...R,lake:e}),I.tap(),Z()},Z))}function rh(){let e=_m(),t=Date.parse(`${e.day}T00:00:00Z`)+864e5;X(tf(R,e,t-Date.now(),{play:()=>ah(e),close:Z}))}function ih(e){X(nf(R.settings,t=>{Y({...R,settings:t}),gm(t),ih(e)},e))}function ah(e){I.unlock(),V=e;let{width:t,height:n}=dm();z=`run`,B=ca(hn(R,t,n,Math.floor(Math.random()*2**31),e)),H=mm(B),L.flyers=[],L.particles=[],rm=tm=!1,U=dt(),sm=ft(R.runsPlayed,e!==null),cm=0,W=null,nm=R.runsPlayed<oh,X(null),tg(),P.hidden=!1,P.replaceChildren(sh(function(){let e=F.device();return e?e===`desktop`:im||matchMedia(`(pointer: fine)`).matches}())),q=!1,t_()}var oh=4;function sh(e){return of(R.settings.control,e,!V&&mn(R.runsPlayed)<1)}async function ch(e){try{F.adsEnabled&&R.runsPlayed>=3&&(X(null),await F.midgame(eh))}finally{ah(e)}}function lh(){if(F.gameplayStart(),nm)return;let e=B;setTimeout(()=>{B===e&&z===`run`&&P.replaceChildren()},1200)}function uh(){z===`run`&&(z=`paused`,F.gameplayStop(),t_(),X(rf(()=>{X(null),z=`run`,am=performance.now(),B.started&&F.gameplayStart()},()=>{X(null),dh()})))}function dh(){F.gameplayStop();let e=gn(B,V),t=V,n=tr(R,e);Y(n.progress),(n.completed.length>0||n.dailyDone)&&I.mission(),n.newRelics.length>0&&I.relicCaught(),n.unlocked.length>0&&F.happytime(),z=`results`,gf.hidden=!0,P.hidden=!0,X(cd(e,n,{again:()=>void ch(t),shop:()=>th(`upgrades`,Z),home:Z,doubleCoins:F.adsEnabled?async()=>{let t=await F.rewarded(eh);return t&&Y(function(e,t){return{...e,coins:e.coins+t.coins}}(R,e)),t}:void 0}))}var Q,fh,ph,mh,hh,gh,_h,eg=0;function tg(){gf.hidden=!1,eg=0,fh=document.createElement(`span`),fh.textContent=`0`,Q=document.createElement(`div`),Q.className=`pill`,Q.dataset.testid=`hud-coins`;let e=document.createElement(`span`);e.className=`coin-dot`,Q.append(e,fh),ph=document.createElement(`div`),ph.className=`pill timer`,mh=document.createElement(`span`),mh.className=`num`,hh=document.createElement(`span`),hh.className=`timer-bar`,gh=document.createElement(`span`),gh.className=`streak`,ph.append(mh,gh,hh);let t=document.createElement(`button`);t.className=`pill hud-button icon`,t.setAttribute(`aria-label`,E(`paused`)),t.dataset.testid=`pause`,t.innerHTML=fu.pause,t.addEventListener(`pointerdown`,e=>e.stopPropagation()),t.addEventListener(`click`,uh),_h=function(){let e=O(`span`,{}),t=O(`b`,{class:`num`}),n=O(`div`,{class:`pill mission-chip`,"data-testid":`mission-chip`},k(`target`),e,t);return{node:n,update:(r,i,a)=>{e.textContent!==r&&(e.textContent=r),t.textContent!==i&&(t.textContent=i),n.classList.toggle(`done`,a)}}}(),ng.clear(),ig=0,gf.replaceChildren(Q,ph,t,_h.node)}var ng=new Map;function rg(e,t){ng.get(e)!==t&&(ng.set(e,t),e.textContent=t)}var ig=0;function ag(){let e=Math.max(0,B.setup.duration-B.time),t=Math.ceil(e);if(rg(mh,`${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)}`),hh.style.transform=`scaleX(${(e/B.setup.duration).toFixed(3)})`,ph.classList.toggle(`low`,e<5),rg(gh,B.streak>=2?`· ×${B.streak}`:``),gh.style.color=ps(B.streak,re(R.trail).colors),rg(fh,D(eg)),ig++%6!=0)return;if(V){_h.node.hidden=P.childElementCount>0,_h.update(E(`dailyTarget`,{n:V.target}),`${D(Math.min(B.coins,V.target))}/${D(V.target)}`,B.coins>=V.target);return}let n=gn(B),r=v(B.setup.lake.id).find(e=>!R.missions.includes(e.id));if(!r||P.childElementCount>0){_h.node.hidden=!0;return}_h.node.hidden=!1;let i=_n(r.id,n);_h.update(nd(r),`${Math.min(i,r.target)}/${r.target}`,i>=r.target)}function og(){let e=Q?.getBoundingClientRect();return{x:e?e.left+22:30,y:e?e.top+e.height/2:30}}function sg(e){navigator.vibrate&&navigator.vibrate(e)}var cg=112;function lg(e){let t=z===`run`&&sm&&U.show&&U.target!==null;if((cm=Math.max(0,Math.min(1,cm+(t?e*3:-e*4))))<=0||!U.target)return W=null,null;let n=null;if(H.follows){let t=B.skater,r=H.camera.toScreen(t.x,t.y),i=ht(B,U.target),a=cg/Math.max(.1,r.scale),o=H.camera.toScreen(t.x+Math.cos(i)*a,t.y+Math.sin(i)*a),s=W?1-Math.exp(-e*9):1;W??={x:o.x,y:o.y},W.x+=(o.x-W.x)*s,W.y+=(o.y-W.y)*s,n=W}return{target:U.target,thumb:n,nudgeAge:B.time-U.nudgedAt,alpha:cm}}function ug(e){let t=z===`run`;for(let n of e)switch(n.type){case`loop`:{let e=n.multiplier>=3;L.flash(n.polygon,`gold`,e?.7:.5),L.ring(n.centre,10,90+n.multiplier*20,`#ffe08a`,.55,4),e&&L.ring(n.centre,20,150+n.multiplier*20,`#fff2c0`,.8,2),L.burst(n.centre,14+n.multiplier*6,`#fff2c0`,260,`spark`,2.6),L.addTrauma(.18+n.multiplier*.09),e&&!L.reduceMotion&&(L.hitStop=.06);let r=og();n.items.forEach((e,t)=>{L.burst(e,3,`#ffe9a8`,90,`spark`,1.6);let n=H.camera.toScreen(e.x,e.y,14);L.flyers.push({kind:e.kind,from:{x:n.x,y:n.y},to:r,t:0,delay:.08+t*.03,duration:.55,arrived:!1})}),L.popup({x:n.centre.x,y:n.centre.y+8},`+${n.gained}`,26,`#ffffff`,.05),n.multiplier>1&&L.popup({x:n.centre.x,y:n.centre.y-24},`×${n.multiplier}`,24+n.multiplier*6,n.multiplier>=5?`#ffc93c`:n.multiplier>=3?`#ffd86b`:`#fff4c2`,0,1.1),I.collect(n.items.length,n.multiplier),t&&(sg(e?[18,30,24]:12),n.multiplier>=5&&F.happytime(),tm||(tm=!0,P.replaceChildren()));break}case`emptyLoop`:L.flash(n.polygon,`empty`,.3),I.emptyLoop();break;case`collapse`:L.flash(n.polygon,`water`,1.1),L.ring(n.centre,6,70,`#9fd8ff`,.8,2),L.ring(n.centre,6,110,`#9fd8ff`,1.1,1.5);for(let e of n.items)L.burst(e,4,`#bfe6ff`,40,`bubble`,1.6);L.popup(n.centre,E(`iceCollapsed`),18,`#cfe9ff`,0,1.2),L.addTrauma(.45),I.collapse(),t&&sg([40,40,40]);break;case`trailBreak`:L.shatter(n.trail,ps(B.streak,re(R.trail).colors)),L.burst(n.at,10,`#e8f6ff`,140,`snow`,2),L.addTrauma(.22),I.shatter(),t&&sg(20);break;case`fall`:L.burst(n.at,18,n.cause===`hole`?`#9fd8ff`:`#e8f6ff`,160,n.cause===`hole`?`bubble`:`snow`,2.4),L.addTrauma(.35),I.fall();break;case`nearMiss`:L.burst(n.at,6,`#bff3ff`,120,`spark`,1.8),I.nearMiss();break;case`wall`:L.burst(n.at,6,`#e8f6ff`,90,`snow`,1.6);break;case`hazardIn`:L.ring(n.hazard,4,40,`#ffffff`,.6,2);break;case`relicIn`:L.ring(n.item,10,120,`#ffd58a`,1.2,2),L.ring(n.item,10,80,`#ffd58a`,.9,3),t&&(L.popup({x:n.item.x,y:n.item.y-36},E(`relicSurfaced`),15,`#ffe9b8`,0,1.6),I.relicIn());break;case`gustWarn`:t&&(L.popup({x:B.skater.x,y:B.skater.y-40},E(`gust`),16,`#e6f6ff`,0,1),I.gust());break;case`passOver`:L.ring(n.item,26,58,`#bff3ff`,.9,2,!0),t&&R.runsPlayed<2&&!tm&&L.popup({x:n.item.x,y:n.item.y-30},E(`circleIt`),15,`#dff6ff`,0,1.1),I.tick();break;case`spawn`:break;case`end`:t&&(z=`ending`,em=.9,t_(),F.gameplayStop(),I.end())}}var dg=40,fg=36,pg=12,mg=48;function hg(e,t){return H.camera.toWorld(e,t)??{x:B.skater.x,y:B.skater.y}}function gg(){let e=null;for(let t of G.values())(!e||t.downAt>e.downAt)&&(e=t);return e}function $(){let e=R.settings.control,t=J.has(`ArrowLeft`)||J.has(`KeyA`),n=J.has(`ArrowRight`)||J.has(`KeyD`);if(e===`one-button`)t=J.size>0||G.size>0,n=!1;else if(e===`two-halves`)for(let e of G.values())e.startX<innerWidth/2?t=!0:n=!0;let r={left:t,right:n},i=gg();if(lm=null,e===`follow`){r.coast=!0;let e=i??(K&&q?K:null);e&&_g(r,e),i&&H.follows&&(r.direct=!0)}else e===`drag`?(r.coast=!0,i?(r.press=!0,Math.hypot(i.x-i.startX,i.y-i.startY)>=pg&&(r.aim=Math.atan2(i.y-i.startY,i.x-i.startX))):K&&q&&_g(r,K)):e===`joystick`&&(r.coast=!0,i?r.target=hg(i.x,i.y-dg):K&&q&&(r.target=hg(K.x,K.y)));om=r,e_(e===`drag`?i:null)}function _g(e,t){e.press=!0;let n=B.skater,r=H.camera.toScreen(n.x,n.y);Math.hypot(t.x-r.x,t.y-r.y)<fg||(e.target=hg(t.x,t.y),lm=e.target)}function e_(e){if(ep.hidden=!e,!e)return;let t=e.x-e.startX,n=e.y-e.startY,r=Math.min(1,mg/Math.max(1,Math.hypot(t,n)));ep.style.transform=`translate(${e.startX}px, ${e.startY}px)`,tp.style.transform=`translate(${t*r}px, ${n*r}px)`}function t_(){G.clear(),J.clear(),$()}N.addEventListener(`pointerdown`,e=>{z===`run`&&(e.preventDefault(),e.pointerType===`mouse`&&(R.settings.control===`follow`||R.settings.control===`drag`||R.settings.control===`joystick`)?(K={x:e.clientX,y:e.clientY},q=!0,$()):(N.setPointerCapture(e.pointerId),G.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,downAt:performance.now()}),$()))}),N.addEventListener(`pointermove`,e=>{let t=G.get(e.pointerId);if(t)t.x=e.clientX,t.y=e.clientY;else if(e.pointerType===`mouse`)K={x:e.clientX,y:e.clientY};else return;$()}),N.addEventListener(`pointerleave`,e=>{e.pointerType===`mouse`&&(K=null,$())});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])N.addEventListener(e,e=>{G.delete(e.pointerId)&&$()});N.addEventListener(`contextmenu`,e=>e.preventDefault());var n_=e=>e.target instanceof Element&&e.target.closest(`.panel`)!==null;addEventListener(`touchmove`,e=>n_(e)||e.preventDefault(),{passive:!1}),addEventListener(`wheel`,e=>n_(e)||e.preventDefault(),{passive:!1});var r_=new Set([`Space`,`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`,`KeyA`,`KeyD`,`Enter`]);addEventListener(`keydown`,e=>{e.code===`Escape`||e.code===`KeyP`?z===`run`&&uh():z!==`run`||!r_.has(e.code)?[`Space`,`ArrowUp`,`ArrowDown`].includes(e.code)&&e.target===document.body&&e.preventDefault():(e.preventDefault(),im||(im=!0,!B.started&&!F.device()&&P.replaceChildren(sh(!0))),J.add(e.code),q=!1,$())}),addEventListener(`keyup`,e=>{J.delete(e.code),$()}),addEventListener(`blur`,()=>{t_(),uh()}),document.addEventListener(`visibilitychange`,()=>{document.hidden?(uh(),I.suspend()):I.resume()}),addEventListener(`pointerdown`,()=>I.unlock()),addEventListener(`touchend`,()=>I.unlock()),addEventListener(`keydown`,()=>I.unlock(),{once:!0}),sp.addEventListener(`change`,()=>gm(R.settings)),addEventListener(`resize`,()=>{if(z===`title`)B=hm(),_p=ae();else{let e=dm();fm(e.width,e.height)!==fm(B.setup.width,B.setup.height)&&(es(B),uh())}H=mm(B)});var i_=0,a_=new Set,o_=0;function s_(e){performance.now();let t=Math.min(.1,(e-am)/1e3);if(am=e,(z===`run`||z===`title`)&&pm(t),z===`run`||z===`title`){if(z===`run`&&(G.size>0||q)&&$(),L.hitStop<=0){let e=la(B,t,z===`title`?()=>se(B,_p,`two-halves`):()=>om);ug(e),z===`run`&&sm&&_t(U,B,e)&&(I.nudge(),sg([16,50,16]),U.target&&L.ring(U.target.centre,14,U.target.radius+40,`#ffd25a`,.9,3,!0))}z===`run`&&B.started&&!rm&&(rm=!0,lh()),I.intensity=+(z===`run`&&B.streak>=2)}z===`ending`&&(em-=t)<=0&&dh();let n=B.skater;i_+=t,Math.abs(n.turning)>.2&&B.time>=n.fallenUntil&&i_>.03&&(z===`run`||z===`title`)&&(i_=0,L.spray(n,n.heading,-Math.sign(n.turning))),I.skate(z===`run`,Math.abs(n.turning)>.2),L.update(t);let r=L.collectArrivals();if(r>0){let e=B.coins-eg;eg+=Math.ceil(e*r/(L.flyers.length+r)),Q?.classList.remove(`bump`),Q?.offsetWidth,Q?.classList.add(`bump`)}L.flyers.length===0&&(eg=B.coins),(z===`run`||z===`ending`||z===`paused`)&&ag();let i=L.shake();hf.style.transform=i.x||i.y?`translate(${i.x.toFixed(1)}px, ${i.y.toFixed(1)}px) rotate(${i.roll.toFixed(4)}rad)`:``;let a=fl(H.fit,B.skater),o=1-Math.exp(-t*up);H.tx+=(a.tx-H.tx)*o,H.tz+=(a.tz-H.tz)*o,H.camera=H.fit.base.withTarget(H.tz,H.tx),o_++%3==0&&(a_=ec(B,a_));let s=z===`title`?ne[0].colors:re(R.trail).colors;op?.render(B,H.camera,L,e/1e3,{outfit:ie(R.outfit),trail:s,enclosed:a_,reduceMotion:sp.matches,itemScale:H.itemScale}),tc(mf,B,H.camera,L,e/1e3,H.dpr,{guide:z===`title`||R.runsPlayed>0||V?`none`:R.settings.control===`follow`||R.settings.control===`drag`?`follow`:`hold`,target:z===`run`&&om.target&&!lm?om.target:null,cue:z===`run`?lm:null,enclosed:a_,trail:s,itemScale:H.itemScale,coach:lg(t)}),requestAnimationFrame(s_)}(async function(){let[,e]=await Promise.all([F.init(),pf(()=>import(`./world-BH8oQ59u.js`),[],import.meta.url)]);if(function(e){let t=e??globalThis.navigator?.language??`en`;iu=/^cs\b/i.test(t)?`cs`:`en`,ru=iu===`cs`?nu:tu,document.documentElement.lang=iu}(F.locale()),!(op=e.createLakeWorld(ap,np))){F.loadingStop(),X(O(`div`,{class:`scrim`},O(`div`,{class:`panel`,role:`alert`,"data-testid":`no-webgl`},O(`h2`,{},E(`title`)),O(`p`,{class:`muted`},E(`noWebgl`)))));return}let t=op;(function(e){fd=e,pd.clear()})((e,n)=>t.outfitPortrait(e,n)),H=mm(B),I.silence(`portal`,F.forcedMute()),F.onForcedMuteChange(e=>I.silence(`portal`,e)),Z(),F.loadingStop(),requestAnimationFrame(s_)})();export{o as i,hu as n,ol as r,gu as t};