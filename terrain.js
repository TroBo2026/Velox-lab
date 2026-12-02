import {normalize,median,dist} from './engine.js';
export function terrain(raw){let p=raw.map((r,i)=>({...normalize(r),pressure:(r.coords??r).pressureKPa,relative:(r.coords??r).relativeAltitude,terrain:(r.coords??r).terrainElevation}));let valid=x=>typeof x==='number'&&Number.isFinite(x);let pressure=p.filter(x=>valid(x.pressure)&&x.pressure>0),rel=p.filter(x=>valid(x.relative)),gps=p.filter(x=>valid(x.alt)),dem=p.filter(x=>valid(x.terrain));let p0=pressure[0]?.pressure,rel0=rel[0]?.relative;let series=p.map(x=>({gps:x.alt,barometer:valid(x.relative)&&valid(rel0)?x.relative-rel0:valid(x.pressure)&&x.pressure>0&&p0?44330*(1-Math.pow(x.pressure/p0,.190295)):null,terrain:valid(x.terrain)?x.terrain:null}));function totals(key){let a=series.map(x=>x[key]);let gain=0,loss=0,last=null,n=0;for(let i=0;i<a.length;i++){if(!valid(a[i])){last=null;continue}n++;let h=median(a.slice(Math.max(0,i-5),i+6));if(last===null)last=h;else if(Math.abs(h-last)>=2){gain+=Math.max(0,h-last);loss+=Math.max(0,last-h);last=h}}return {count:n,gain:n>1?gain:null,loss:n>1?loss:null}}return {points:p.length,gps:totals('gps'),barometer:totals('barometer'),terrain:totals('terrain'),pressureCount:pressure.length,relativeCount:rel.length}}

export function fuseTerrain(raw,{useTerrain=false}={}){
 const valid=Number.isFinite, series=[], p=raw.map(r=>({...normalize(r),...{pressure:(r.coords??r).pressureKPa,relative:(r.coords??r).relativeAltitude,dem:(r.coords??r).terrainElevation,structure:(r.coords??r).structure}}));
 let h=null,variance=100,prev=null,source=null,gain=0,loss=0,anchor=null,count=0,absolute=false;
 for(let i=0;i<p.length;i++){let x=p[i],dt=i?(x.t-p[i-1].t)/1000:0;
 let b=valid(x.relative)?x.relative:valid(x.pressure)&&x.pressure>0?-8434*Math.log(x.pressure/101.325):null,kind=valid(x.relative)?'relative':'pressure';
 if(i&&(!valid(dt)||dt<=0||dt>30)){h=null;variance=100;prev=null;anchor=null;absolute=false}
 let used=[];if(h!==null){variance+=Math.max(1,dt)*.5;if(b!==null&&prev!==null&&kind===source){h+=b-prev;used.push('barometer')}}
 let obs=[];if(valid(x.alt)&&(!valid(x.ha)||x.ha>=0&&x.ha<=50))obs.push([x.alt,Math.max(3,x.ha??15)**2,'gps']);
 if(useTerrain&&valid(x.dem)&&!['bridge','tunnel'].includes(x.structure))obs.push([x.dem,100,'terrain']);
 for(let [z,r,n] of obs){if(h===null||!absolute){h=z;variance=r;anchor=null;absolute=true;used.push(n)}else{let k=variance/(variance+r);if(Math.abs(z-h)<=Math.max(30,4*Math.sqrt(variance+r))){h+=k*(z-h);variance*=1-k;used.push(n)}}}
 if(h===null&&b!==null){h=0;variance=25;used.push('relative origin')}
 if(!used.length){series.push({i,height:null,absolute:false,sources:[]});anchor=null;h=null;prev=b;source=kind;continue}
 if(anchor===null)anchor=h;else if(Math.abs(h-anchor)>=2){gain+=Math.max(0,h-anchor);loss+=Math.max(0,anchor-h);anchor=h}
 count++;series.push({i,height:h,absolute,sources:used,uncertainty:Math.sqrt(variance)});prev=b;source=kind;
 }return {count,gain:count>1?gain:null,loss:count>1?loss:null,series}
}
