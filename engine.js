export const dist=(a,b)=>{let r=Math.PI/180,x=(b.lat-a.lat)*r,y=(b.lon-a.lon)*r;return 12742000*Math.asin(Math.min(1,Math.sqrt(Math.sin(x/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(y/2)**2)))};
const num=x=>x==null||x===''?null:Number.isFinite(+x)?+x:null;
export const median=a=>{a=a.filter(Number.isFinite).sort((a,b)=>a-b);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null};
export function normalize(p){let c=p.coords||p;return {lat:num(c.latitude??c.lat),lon:num(c.longitude??c.lon??c.lng),t:num(p.timestamp??p.time??p.t??c.timestamp),acc:num(c.accuracy),alt:num(c.altitude??c.elevation??c.alt),speed:num(c.speed),ha:num(c.altitudeAccuracy??c.altAccuracy)}}
export function analyzeLegacy(raw,opt={}){let p=raw.map(normalize), rows=[], rawD=0,base=0,fused=0,move=0,gap=0,still=0,peak=0,sensorPeak=null,altGain=0,altLoss=0,prevAlt=null;let maxAcc=opt.maxAcc??35, stop=opt.stop??0.3, maxGap=opt.maxGap??15, win=opt.win??15;
for(let i=0;i<p.length;i++){let b=p[i],a=p[i-1];if(b.speed!==null&&b.speed>=0)sensorPeak=Math.max(sensorPeak??0,b.speed);let h=median(p.slice(Math.max(0,i-win),i+win+1).filter(x=>x.ha===null||x.ha<=25).map(x=>x.alt));if(h!==null){if(prevAlt!==null&&Math.abs(h-prevAlt)>=2){altGain+=Math.max(0,h-prevAlt);altLoss+=Math.max(0,prevAlt-h);prevAlt=h}else if(prevAlt===null)prevAlt=h}
if(!a)continue;let dt=(b.t-a.t)/1000, valid=[a.lat,a.lon,b.lat,b.lon,a.t,b.t].every(Number.isFinite)&&Math.abs(a.lat)<=90&&Math.abs(b.lat)<=90&&Math.abs(a.lon)<=180&&Math.abs(b.lon)<=180;let d=valid?dist(a,b):0,v=dt>0?d/dt:null;rawD+=d;let reason='accepted',f=0;let s=a.speed!==null&&b.speed!==null&&a.speed>=0&&b.speed>=0?(a.speed+b.speed)/2:null;let near=p.slice(Math.max(0,i-2),i+3).map(x=>x.speed).filter(x=>x!==null&&x>=0);let stationary=near.length>=3&&near.every(x=>x<=stop);if(!valid||dt<=0)reason='invalid';else if(dt>maxGap){reason='gap';gap+=dt}else if(Math.max(a.acc??0,b.acc??0)>maxAcc){reason='accuracy'}else {base+=d;if(stationary){reason='stationary';still+=dt}else {let uncertainty=Math.hypot(a.acc??15,b.acc??15);let w=s===null?0:Math.min(.9,Math.max(.15,uncertainty/(uncertainty+Math.max(d,1))));f=s===null?d:(1-w)*d+w*s*dt;if(s!==null&&Math.abs(v-s)*dt>Math.max(5,uncertainty)){f=s*dt;reason='sensor disagreement'}move+=dt;peak=Math.max(peak,f/dt);fused+=f}}rows.push({i,t:b.t,d,dt,v,s,f,reason,h,acc:b.acc,lat:b.lat,lon:b.lon})}return {rawD,base,fused,move,still,gap,peak,sensorPeak,altGain,altLoss,rows,points:p.length}}

export function analyze(raw,opt={}){
 const r=analyzeLegacy(raw,opt),p=raw.map(normalize);let fused=0,peak=0,move=0,still=0;
 for(const x of r.rows){
 if(!['accepted','sensor disagreement','stationary'].includes(x.reason))continue;
 const a=p[x.i-1],b=p[x.i],dt=x.dt;
 const valid=v=>Number.isFinite(v)&&v>=0;
 const near=p.slice(Math.max(0,x.i-2),x.i+3).map(v=>v.speed).filter(valid);
 const sensor=valid(a.speed)&&valid(b.speed)?(a.speed+b.speed)/2:null;
 const stationary=near.length>=3&&near.every(v=>v<=(opt.stop??.3));
 if(stationary){x.f=0;x.reason='stationary';still+=dt;continue}
 if(sensor!==null){
 const tolerance=Math.max(.8,sensor*.25);
 if(Math.abs(x.v-sensor)>tolerance){x.f=sensor*dt;x.reason='sensor disagreement'}
 else{x.f=(sensor*.8+x.v*.2)*dt;x.reason='accepted'}
 }else{
 const neighbors=r.rows.slice(Math.max(0,x.i-3),x.i+2).filter(y=>y.dt>0&&y.dt<=(opt.maxGap??15)&&Number.isFinite(y.v)&&['accepted','sensor disagreement','stationary'].includes(y.reason)).map(y=>y.v);
 const m=median(neighbors);
 if(m!==null&&x.v>m+Math.max(1,m*.5)){x.f=m*dt;x.reason='position spike'}
 }
 fused+=x.f;peak=Math.max(peak,x.f/dt);move+=dt;
 }
 return {...r,fused,peak,move,still};
}
