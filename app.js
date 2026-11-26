import { hitsPolygon, orientedRect, visibleSegments, distanceToEdge, stripPolygon, alongLine } from './geometry-utils.js';
import * as THREE from './assets/three.module.js';
import { FontLoader } from './assets/FontLoader.js';
import { TextGeometry } from './assets/TextGeometry.js';
import { Sky } from './assets/Sky.js';
import { applyRealism, realisticTrees, createSandMaterial, cloudLayer } from './realism.js';
import { OrbitControls } from './assets/OrbitControls.js';
import { GREEN_AREAS } from './green-areas.js';
import { GROUND_PATCHES } from './ground-data.js';
import { TOSCELIK_DORM } from './toscelik-dorm-data.js';
import { SCHOOLS, GEO, ROADS, OUTLINE, AUX, EXCLUDED_AREAS, TOBB_WEST, TOBB_SERVICE_COURT, AVENUE, avenuePx, avenueStrip, avenueStripPolygons, MOSQUE, NORTH_BLOCK, COURTS, TRACK, DINING, BOYS_DORM, SAND_COURT, GIRLS_DORM, DONER, HEDGES, BADMINTON_SURROUND, avenueUV } from './campus-data.js';
import { buildTobb } from './tobb.js';
import { facadeKit } from './facade.js';
const letterFont=new FontLoader().parse(await (await fetch('./assets/helvetiker_bold.typeface.json')).json());
const $=id=>document.getElementById(id), rad=THREE.MathUtils.degToRad;
const EYE=1.74,COURT_Y=.06;
// Phone layout: narrow portrait screens and short landscape phone screens share the compact UI.
const compact=()=>innerWidth<700||(innerHeight<500&&innerWidth<1000);
// Two graphics presets. "Yüksek kalite" is the default on desktop pointers, "Performans" on touch devices; the choice
// is remembered per browser when storage is available.
const QUALITY=(()=>{let saved=null;try{saved=localStorage.getItem('osmaniye-quality')}catch{}const high=saved?saved==='high':!matchMedia('(pointer:coarse)').matches;return {high,walkShadow:high?72:110}})();
const UP=new THREE.Vector3(0,1,0),DECAL_BACK={polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:4},DECAL_FRONT={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4};
const state={poi:null,mode:'orbit',sat:false,selected:'tobb',trees:true,labels:true,zones:false,shadows:true};
const P=(x,y,h=0)=>new THREE.Vector3((x-GEO.cx)*GEO.scale,h,(y-GEO.cy)*GEO.scale);
const pix=v=>[v.x/GEO.scale+GEO.cx,v.z/GEO.scale+GEO.cy];
const scene=new THREE.Scene();scene.background=new THREE.Color('#d9e3dc');scene.fog=new THREE.FogExp2('#b5c9d2',.0001);
const camera=new THREE.PerspectiveCamera(43,innerHeight>0?innerWidth/innerHeight:1.6,.15,6000);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,QUALITY.high?2:1.25));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;$('viewport').appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.minDistance=25;controls.maxDistance=1400;controls.maxPolarAngle=Math.PI*.485;controls.target.copy(P(1060,700));controls.enablePan=true;
const hemi=new THREE.HemisphereLight('#c7dcff','#8f8a72',1.15);scene.add(hemi);
const sky=new Sky();sky.scale.setScalar(4500);const su=sky.material.uniforms;su.turbidity.value=2.6;su.rayleigh.value=1.15;su.mieCoefficient.value=.0035;su.mieDirectionalG.value=.8;scene.add(sky);
const sun=new THREE.DirectionalLight('#fff1d6',3);sun.castShadow=true;sun.shadow.mapSize.set(QUALITY.high?4096:1536,QUALITY.high?4096:1536);sun.shadow.bias=-.0004;sun.shadow.radius=2;scene.add(sun,sun.target);
const envGenerator=new THREE.PMREMGenerator(renderer);let envTarget=null;scene.environmentIntensity=.3;
// Solar position for a mid-June day at the campus latitude (x = east, z = south). The main TOBB facade
// faces north-north-east, so it only receives raking sun in the morning, as in the school's photographs.
const SUN={lat:rad(37.05),dec:rad(23.3),noon:12.6,dir:new THREE.Vector3(),hour:8.02,half:0};
function setSun(hour,env=true){SUN.hour=hour;const H=rad(15*(hour-SUN.noon)),sl=Math.sin(SUN.lat),cl=Math.cos(SUN.lat),sd=Math.sin(SUN.dec),cd=Math.cos(SUN.dec),elev=sl*sd+cl*cd*Math.cos(H);
 SUN.dir.set(-cd*Math.sin(H),Math.max(elev,.035),-(cl*sd-sl*cd*Math.cos(H))).normalize();
 const k=THREE.MathUtils.smoothstep(elev,.02,.45);sun.intensity=.5+2.7*k;sun.color.set('#ffb070').lerp(new THREE.Color('#fff3df'),k);hemi.intensity=.5+.62*k;renderer.toneMappingExposure=.9+.12*k;
 su.sunPosition.value.copy(SUN.dir);if(typeof clouds!=='undefined')clouds.material.color.set('#f3c9a2').lerp(new THREE.Color('#ffffff'),k);scene.fog.color.set('#e6c7a4').lerp(new THREE.Color('#c6d6e0'),k);
 if(env){const envScene=new THREE.Scene();envScene.add(sky.clone());const next=envGenerator.fromScene(envScene,0,.1,5000);scene.environment=next.texture;if(envTarget)envTarget.dispose();envTarget=next}}
// The shadow frustum follows the viewer: tight and sharp on foot, wide in the bird's-eye view.
function fitShadow(focus,half){if(!Number.isFinite(half)||!Number.isFinite(focus.x)||!Number.isFinite(focus.z))return;const step=half/64,x=Math.round(focus.x/step)*step,z=Math.round(focus.z/step)*step;sun.target.position.set(x,0,z);sun.position.copy(sun.target.position).addScaledVector(SUN.dir,700);
 if(half!==SUN.half){SUN.half=half;Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:60,far:1500});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=Math.max(.045,half/sun.shadow.mapSize.x*.8)}}
const clouds=cloudLayer();scene.add(clouds);setSun(SUN.hour);fitShadow(new THREE.Vector3(),640);
const model=new THREE.Group(),foliage=new THREE.Group(),zoneGroup=new THREE.Group(),terrain=new THREE.Group(),sports=new THREE.Group();scene.add(model,foliage,zoneGroup,terrain,sports);zoneGroup.visible=false;
const materials=new Map(), batches=new Map(),colliders=[], schoolMeshes=[],treePositions=[],coveredAreas=[],polygonColliders=[],visibleRoadSegments=[],noTreeAreas=[],stepZones=[];
const geometries={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,7),sphere:new THREE.IcosahedronGeometry(1,1),cone:new THREE.ConeGeometry(1,1,9)};
function mat(color,opts={}){const key=color+JSON.stringify(opts);if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.83,...opts}));return materials.get(key)}
function inst(type,color,pos,scale,ry=0,parent=model){const key=type+'|'+color+'|'+parent.uuid;if(!batches.has(key))batches.set(key,{type,color,parent,items:[]});batches.get(key).items.push({pos,scale,ry});}
function box(x,y,z,w,h,d,color,ry=0,parent=model){inst('box',color,[x,y,z],[w,h,d],ry,parent)}
function localBox(g,x,y,z,w,h,d,color){const v=new THREE.Vector3(x,y,z).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position);box(v.x,v.y,v.z,w,h,d,color,g.rotation.y)}
function mesh(geo,material,parent=model){const m=new THREE.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
let groundOrder=-150;
function poly(points,color,h=.015,parent=terrain,opacity=1){const shape=new THREE.Shape();points.forEach(([x,y],i)=>{const v=P(x,y);if(i===0)shape.moveTo(v.x,-v.z);else shape.lineTo(v.x,-v.z)});shape.closePath();const m=mesh(new THREE.ShapeGeometry(shape),mat(color,{side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:false,depthTest:false}),parent);m.rotation.x=-Math.PI/2;m.position.y=h;m.castShadow=false;m.renderOrder=groundOrder++;return m}
function groundRect(cx,cy,w,d,angle,color,h=.04,parent=terrain){const v=P(cx,cy);const m=mesh(new THREE.PlaneGeometry(w*GEO.scale,d*GEO.scale),mat(color),parent);m.rotation.set(-Math.PI/2,0,-rad(angle));m.position.set(v.x,h,v.z);m.castShadow=false;return m}
function line(points,color,width=.15,h=.08,parent=model){for(let i=1;i<points.length;i++){const a=Array.isArray(points[i-1])?P(...points[i-1],h):points[i-1],b=Array.isArray(points[i])?P(...points[i],h):points[i];const len=a.distanceTo(b);const mid=a.clone().add(b).multiplyScalar(.5);box(mid.x,h,mid.z,width,.035,len,color,Math.atan2(b.x-a.x,b.z-a.z),parent)}}
let seed=3423;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
// Terrain: traced hardscape first, then school courts and plant beds.
const base=mesh(new THREE.BoxGeometry(6000,5,6000),mat('#c5c4a4'),terrain);base.position.y=-3.1;base.renderOrder=-200;base.castShadow=false;
poly(OUTLINE,'#c6c8aa',-.07);





// School courtyards have distinct, satellite-traced outlines.
SCHOOLS.forEach(s=>{poly(s.zone,'#c8c6af',.025);poly(s.zone,s.color,.11,zoneGroup,.4);const path=[...s.zone,s.zone[0]];line(path,s.color,.48,.13,zoneGroup)});
// Region-specific soil and courtyard colours sampled from the reference image. The neutral detail maps
// add walk-level grain; no photographed roofs, trees or fixed satellite shadows are baked onto the ground.
for(const patch of GROUND_PATCHES){const m=poly(patch.points,patch.materialColor??patch.color,.03);m.name='ground-'+patch.id;m.material.userData.groundKind=patch.kind;}
// Planting beds: drawn from a lightly simplified copy of the 26 traced polygons (tolerance 1 px, less than
// the 0.8 m trunk margin, so every trunk still stands on drawn grass) and edged with a kerb. Beds in the TOBB
// garden get the red-white painted kerb seen in the school's garden photograph.
// Avenue tree strips (north, middle, school side) come from the user-confirmed cross-section in campus-data.js.
const AVENUE_STRIPS=['N','M','S'].flatMap(id=>avenueStripPolygons(id)),EXTRA_GREENS=[...AVENUE_STRIPS,(()=>{const G=MOSQUE.garden,pts=[];for(let a=G.from;a<=G.to;a+=10)pts.push([G.c[0]+Math.cos(rad(a))*G.outer/GEO.scale,G.c[1]+Math.sin(rad(a))*G.outer/GEO.scale]);for(let a=G.to;a>=G.from;a-=10)pts.push([G.c[0]+Math.cos(rad(a))*G.inner/GEO.scale,G.c[1]+Math.sin(rad(a))*G.inner/GEO.scale]);return pts})()],ALL_GREENS=[...GREEN_AREAS,...EXTRA_GREENS];
function simplifyRing(pts,tol){const dist=(p,a,b)=>distanceToEdge(p[0],p[1],a,b),dp=(arr)=>{if(arr.length<3)return arr;let mi=0,md=0;for(let i=1;i<arr.length-1;i++){const d=dist(arr[i],arr[0],arr[arr.length-1]);if(d>md){md=d;mi=i}}return md>tol?[...dp(arr.slice(0,mi+1)).slice(0,-1),...dp(arr.slice(mi))]:[arr[0],arr[arr.length-1]]};
 let far=0,fd=0;pts.forEach((p,i)=>{const d=Math.hypot(p[0]-pts[0][0],p[1]-pts[0][1]);if(d>fd){fd=d;far=i}});return [...dp(pts.slice(0,far+1)).slice(0,-1),...dp([...pts.slice(far),pts[0]]).slice(0,-1)]}
// Kerbs stop where a traced road or link crosses a planting bed, so no kerb runs across a carriageway.
function onRoadTrace(px,py,extra=.35){return ROADS.some(r=>r.p.slice(1).some((q,i)=>distanceToEdge(px,py,r.p[i],q)*GEO.scale<r.w/2+extra))||KERB_STOPS.some(p=>inside(px,py,p))}
// Footprints a planting-bed kerb must not run across (px): courts, covered pitches, building walls, the OFL letter base.
const KERB_STOPS=(()=>{const m=v=>v/GEO.scale,R=(p,w,d,a)=>orientedRect(p[0],p[1],w,d,rad(a)),wall=(p,s,a)=>R(p,s[0]-m(.9),s[1]-m(.9),a),C=COURTS;
 return [R(C.ofl,m(28),m(15),25),R(C.oal,m(26),m(14),25),R(C.hasan,m(26),m(14),25),R(C.sbl,m(26),m(14),25),R(C.oflVolley.p,m(22),m(12),C.oflVolley.angle),R(C.badminton.p,m(15.4),m(8.1),C.badminton.angle),R(BADMINTON_SURROUND.p,...BADMINTON_SURROUND.size,BADMINTON_SURROUND.angle),R(DONER.p,DONER.size[0],DONER.size[1],DONER.angle),R(C.multi.p,m(C.multi.size[0]),m(C.multi.size[1]),C.multi.angle),...C.tennis.map(t=>R(t,m(36),m(18),-65)),R(SAND_COURT.p,m(SAND_COURT.length+1.4),m(SAND_COURT.width+2*(SAND_COURT.border??.8)),SAND_COURT.angle),
  ...AUX.slice(1).map(a=>R([a[0],a[1]],a[2],a[3],a[4])),...SCHOOLS.map(s=>wall(s.p,s.size,s.angle)),...[...GIRLS_DORM,...BOYS_DORM,DINING,NORTH_BLOCK].map(b=>wall(b.p,b.size,b.angle)),...TOBB_WEST.map(w=>R(w.p,w.size[0],w.size[1],w.angle)),R([1068,742],m(4.6),m(1.1),24)]})();
function kerb(a,b,striped){const A=P(...a),B=P(...b),len=A.distanceTo(B);if(len<.3)return;const ang=Math.atan2(B.x-A.x,B.z-A.z),n=Math.max(1,Math.round(len/(striped?1:1.2)));for(let i=0;i<n;i++){const t=(i+.5)/n;if(onRoadTrace(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))continue;box(A.x+(B.x-A.x)*t,.06,A.z+(B.z-A.z)*t,.15,.14,len/n+.01,striped?(i%2?'#ece9dc':'#b4302a'):'#b9b8a6',ang,terrain)}}
{const tobbZone=SCHOOLS[0].zone,inZone=(x,y)=>{let c=false;for(let i=0,j=tobbZone.length-1;i<tobbZone.length;j=i++){const a=tobbZone[i],b=tobbZone[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))c=!c}return c};
 // Added planting areas the green-pixel trace missed: the two shaded tree rows of the main avenue and the mosque garden.
 for(const p of EXTRA_GREENS){const dry=p===EXTRA_GREENS[EXTRA_GREENS.length-1],m=poly(p,dry?GROUND_PATCHES.find(p=>p.id==='E05').materialColor:'#779457',.035);if(dry)m.material.userData.groundKind='dry-grass-earth';p.forEach((a,i)=>kerb(a,p[(i+1)%p.length],false))}
 for(const p of GREEN_AREAS){const q=simplifyRing(p,1);if(q.length<3){poly(p,'#779457',.035);continue}poly(q,'#779457',.035);const cx=q.reduce((s,v)=>s+v[0],0)/q.length,cy=q.reduce((s,v)=>s+v[1],0)/q.length,striped=inZone(cx,cy);q.forEach((a,i)=>kerb(a,q[(i+1)%q.length],striped))}}
for(const patch of GROUND_PATCHES.filter(p=>/^E0[4-7]$/.test(p.id))){const m=poly(patch.points,patch.materialColor??patch.color,.037);m.name='ground-'+patch.id+'-garden';m.material.userData.groundKind=patch.kind;}
function buildRoads(){
 for(const r of ROADS){const pad=(r.w/2+.5)/GEO.scale,holes=[...EXCLUDED_AREAS];
  for(const c of [...colliders,...coveredAreas]){const q=pix(new THREE.Vector3(c.x,0,c.z));holes.push(orientedRect(q[0],q[1],(c.w*2+r.w+1)/GEO.scale,(c.d*2+r.w+1)/GEO.scale,-c.angle))}
  for(const p of polygonColliders){const pp=p.map(([x,z])=>pix(new THREE.Vector3(x,0,z)));holes.push(pp);for(let j=0;j<pp.length;j++){const a=pp[j],b=pp[(j+1)%pp.length],dx=b[0]-a[0],dy=b[1]-a[1];holes.push(orientedRect((a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(dx,dy)+pad,2*pad,Math.atan2(dy,dx)))}}
  for(let i=1;i<r.p.length;i++)for(const [pa,pb] of visibleSegments(r.p[i-1],r.p[i],OUTLINE,holes)){
   const a=P(...pa),b=P(...pb),mid=a.clone().add(b).multiplyScalar(.5),len=a.distanceTo(b),ang=Math.atan2(b.x-a.x,b.z-a.z);if(len<.1)continue;visibleRoadSegments.push({p:[pa,pb],main:r.main,w:r.w});
   {const ox=Math.cos(ang)*(r.w/2+.35),oz=-Math.sin(ang)*(r.w/2+.35);for(const sgn of [-1,1])box(mid.x+sgn*ox,.045,mid.z+sgn*oz,.7,.15,len+.08,'#dfdecb',ang,terrain)}box(mid.x,-.025,mid.z,r.w,.13,len,r.color??(r.main?'#85898a':'#9a9c98'),ang,terrain);
   if(r.main)for(let k=4;k<len;k+=8){const t=k/len;box(a.x+(b.x-a.x)*t,.046,a.z+(b.z-a.z)*t,.12,.012,3,'#e6e5c9',ang,terrain)}
  }
 }
}
// Roof geometry, including proper pitched ridges.
function hipRoof(w,d,h){const v=[-w/2,0,-d/2,w/2,0,-d/2,w/2,0,d/2,-w/2,0,d/2,-w/2+d*.48,h,0,w/2-d*.48,h,0];const ix=[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0];const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();return geo}
function barrelRoof(w,d,rise){const positions=[],indices=[],steps=32;for(let i=0;i<=steps;i++){const z=-d/2+i/steps*d,y=rise*Math.sqrt(Math.max(0,1-(z/(d/2))**2));positions.push(-w/2,y,z,w/2,y,z);if(i<steps){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2)}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();return geo}
function sign(text,w,h,bg='#f0eee2',fg='#26392d',accent=false){const c=document.createElement('canvas');c.width=2048;c.height=Math.round(2048*h/w);const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);if(accent){ctx.strokeStyle='#d77e4b';ctx.lineWidth=16;ctx.strokeRect(8,8,c.width-16,c.height-16)}ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${Math.min(c.height*.58,2048/(text.length*.65))}px Arial`;ctx.fillText(text,c.width/2,c.height*.53,c.width*.94);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide})}
let contactTex=null;
function contactShadow(g,w,d){if(!contactTex){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),gr=x.createRadialGradient(64,64,10,64,64,64);x.fillStyle='rgba(0,0,0,0)';x.fillRect(0,0,128,128);for(let i=0;i<12;i++){x.fillStyle=`rgba(0,0,0,${.07})`;const m=i*4.5;x.beginPath();x.roundRect?x.roundRect(m,m,128-2*m,128-2*m,40-m*.6):x.rect(m,m,128-2*m,128-2*m);x.fill()}contactTex=new THREE.CanvasTexture(c)}
 const p=new THREE.Mesh(new THREE.PlaneGeometry(w+3.2,d+3.2),new THREE.MeshBasicMaterial({map:contactTex,transparent:true,opacity:QUALITY.high?.55:.4,depthWrite:false,color:'#1d2418'}));p.rotation.x=-Math.PI/2;p.position.y=.07;p.renderOrder=-90;g.add(p)}
function addCollider(g,w,d,margin=.7){colliders.push({x:g.position.x,z:g.position.z,w:w/2+margin,d:d/2+margin,angle:g.rotation.y})}
let tobbInfo=null;
function building(s,isAux=false){if(s.id==='tobb'){tobbInfo=buildTobb({model,P,GEO,mat,mesh,inst,localBox,addCollider,colliders,schoolMeshes,hipRoof,stepZones},s);return tobbInfo.group}const g=new THREE.Group();g.position.copy(P(...s.p));g.rotation.y=-rad(s.angle);model.add(g);const w=s.size[0]*GEO.scale-.9,d=s.size[1]*GEO.scale-.9,h=s.height;
 // Generic block: painted wall skin with recessed windows around a slightly smaller core. Bay rhythm,
 // colours and storey heights are the earlier approximations; only the wall construction changed.
 const kit=facadeKit(g,localBox),t=kit.t,W=kit.walls(w,d);
 contactShadow(g,w,d);const shell=mesh(new THREE.BoxGeometry(w-2*t,h-.02,d-2*t),mat('#cfd1cb'),g);shell.position.y=(h-.02)/2;shell.userData.school=s.id;if(s.id)schoolMeshes.push(shell);addCollider(g,w,d,s.collisionMargin??.7);
 localBox(g,0,.45,0,w+.18,.9,d+.18,'#c2c1ac');localBox(g,0,h-.18,0,w+.6,.3,d+.6,'#f5ecdb');
 if(s.flat){localBox(g,0,h+.1,0,w+.3,.2,d+.3,s.roof);for(const z of [-d/2,d/2])localBox(g,0,h+.4,z,w+.3,.5,.18,s.roof);for(const x of [-w/2,w/2])localBox(g,x,h+.4,0,.18,.5,d+.3,s.roof)}else{const roof=mesh(s.barrel?barrelRoof(w+1.1,d+1.1,4):hipRoof(w+1.1,d+1.1,Math.min(3.5,d*.23)),mat(s.roof,{side:THREE.DoubleSide}),g);roof.position.y=h;roof.userData.school=s.id}
 const n=Math.max(4,Math.round(w/(isAux?4.5:3.7))),floorH=h/s.floors,sill=floorH*.56-.75;
 for(let k=0;k<n;k++){const x0=k/n*w-w/2,x1=(k+1)/n*w-w/2,stripe=s.id==='spor'?(k%5===1):s.id==='hasan'?(k%5===0):(k%4===1),color=s.palette[stripe?0:1];
  for(let f=0;f<s.floors;f++)for(const side of ['front','back'])kit.bay(W[side],x0,x1,[(x0+x1)/2],f*floorH,(f+1)*floorH,sill,color,k+f*2+(side==='back'?1:0))}
 const endCentres=d>12?[-d*.26,0,d*.26]:d>7?[-d*.22,d*.22]:[0];
 for(let f=0;f<s.floors;f++)for(const side of ['east','west'])kit.bay(W[side],-d/2+t,d/2-t,endCentres,f*floorH,(f+1)*floorH,sill,s.palette[1],f+(side==='east'?2:5));
 if(!isAux){const front=s.id==='spor'?1:-1,sz=front*(d/2+2.1);if(s.id==='anadolu'){
   // Osmaniye Anadolu (MEB ARGE photo): timber portico on four posts under a tiled front gable, yellow name board.
   const wood='#6e4b31',tile=mat('#8f4c38',{side:THREE.DoubleSide});for(const x of [-3.7,-1.25,1.25,3.7])localBox(g,x,1.7,sz+front*1.9,.32,3.4,.32,wood);
   localBox(g,0,3.42,sz+front*1.9,8.4,.28,.36,wood);for(const x of [-3.7,3.7])localBox(g,x,3.42,sz,.3,.26,4.6,wood);
   const rise=1.5,half=4.6,sl=Math.hypot(half,rise),ang=Math.atan2(rise,half);for(const side of [-1,1]){const r=mesh(new THREE.BoxGeometry(sl+.25,.12,5.2),tile,g);r.position.set(side*half/2,3.56+rise/2,sz+front*.2);r.rotation.z=-side*ang}
   const tri=new THREE.Shape();tri.moveTo(-half,0);tri.lineTo(half,0);tri.lineTo(0,rise);tri.closePath();const ped=mesh(new THREE.ShapeGeometry(tri),mat('#7a5236',{side:THREE.DoubleSide}),g);ped.position.set(0,3.56,sz+front*2.75)}
  else{localBox(g,0,3.15,sz,7.7,.42,4.6,s.id==='tobb'?'#555d58':s.id==='agsl'?'#4c5452':'#e7e2cf');for(const x of [-3.35,3.35])localBox(g,x,1.65,sz+front*1.65,.54,3.3,.54,s.id==='tobb'?'#515a57':s.id==='agsl'?'#3f4644':s.id==='hasan'?'#99715b':'#dbd6c5')}localBox(g,0,1.35,front*(d/2+.12),3.5,2.7,.18,'#243e3d');for(let j=0;j<4;j++)localBox(g,0,.12+j*.095,sz+front*(2-j*.6),8.2,.2,.7,'#c4c6ba');const sg=mesh(new THREE.PlaneGeometry(8.2,.78),sign(s.id==='tobb'?'TOBB OSMANİYE FEN LİSESİ':s.name.toLocaleUpperCase('tr-TR'),8.2,.78,s.id==='hasan'||s.id==='anadolu'?'#eec23e':'#efeee0','#344438',s.id==='tobb'),g);sg.position.set(0,s.id==='anadolu'?3.05:3.46,sz+front*(s.id==='anadolu'?2.08:2.33));if(front<0)sg.rotation.y=Math.PI;
  // Rain downpipes and facade cornices.
  for(const x of [-w/2+.3,w/2-.3])localBox(g,x,h/2,front*(d/2+.17),.13,h,.13,'#b3b7aa');
 }
 return g;
}
const schoolGroups=new Map();SCHOOLS.forEach(s=>schoolGroups.set(s.id,building(s)));building({p:[818,511],size:[37,26],angle:-66,height:11.5,floors:3,palette:['#f0eee3','#e8e9df'],roof:'#697a7c'},true);
for(const [x,y,w,d,a,h,c,r,barrel] of AUX){if(!barrel)building({p:[x,y],size:[w,d],angle:a,height:h,floors:h>9?3:2,palette:[c,c],roof:r},true);}
// Tosçelik's Atatürk girls' boarding house: one concave shell from the satellite trace.
const dormOutline=TOSCELIK_DORM.outline.map(([x,y])=>{const p=P(x,y);return [p.x,p.z]});polygonColliders.push(dormOutline);
{
 const shape=new THREE.Shape();dormOutline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const shell=mesh(new THREE.ExtrudeGeometry(shape,{depth:7.7,bevelEnabled:false,steps:1}),mat('#e9e5d5'));shell.rotation.x=-Math.PI/2;shell.position.y=.08;
 const roof=mesh(new THREE.ShapeGeometry(shape),mat('#e9ecdf'));roof.rotation.x=-Math.PI/2;roof.position.y=7.85;
 let signed=0;dormOutline.forEach((a,i)=>{const b=dormOutline[(i+1)%dormOutline.length];signed+=a[0]*b[1]-b[0]*a[1]});
 for(let i=0;i<dormOutline.length;i++){
  const a=dormOutline[i],b=dormOutline[(i+1)%dormOutline.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.7)continue;const tx=dx/len,tz=dz/len,nx=tz*Math.sign(signed),nz=-tx*Math.sign(signed),angle=Math.atan2(-dz,dx),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
  box(cx,7.94,cz,len,.32,.24,'#d6ddcf',angle);box(cx,.56,cz,len,1.1,.08,'#d1c7b7',angle);
  const count=Math.floor(len/3.45);for(let k=0;k<count;k++){const t=(k+.5)/count,x=a[0]+dx*t,z=a[1]+dz*t;
   for(let f=0;f<2;f++){const yy=2.5+f*3.2,projection=f===1&&k%2===0?.36:.09;
    if(projection>.1)box(x+nx*.15,yy,z+nz*.15,2.7,3.05,.42,'#eee9d9',angle);
    box(x+nx*projection,yy,z+nz*projection,1.7,1.82,.12,'#b58d92',angle);box(x+nx*(projection+.07),yy,z+nz*(projection+.07),1.42,1.56,.035,'#718e92',angle);box(x+nx*(projection+.095),yy,z+nz*(projection+.095),.055,1.58,.035,'#e0e1cf',angle);
    box(x+nx*(projection+.10),yy+.36,z+nz*(projection+.10),1.44,.05,.04,'#d4d9c9',angle);
   }
   if(k%2===0){box(x+nx*.085,.65,z+nz*.085,.85,.44,.1,'#bd9998',angle);box(x+nx*.14,.65,z+nz*.14,.68,.3,.04,'#758c8c',angle)}
  }
 }
 // Wide stair and sheltered entrance on the southeast spine, as in the MEB photo.
 const q=P(1151.4,651.3),nx=.906,nz=.423,tx=-.423,tz=.906,angle=Math.atan2(-tz,tx);
 const bx=q.x+nx*1.4,bz=q.z+nz*1.4;box(bx,3.45,bz,7,.3,3.1,'#dedbc9',angle);
 for(const side of [-1,1])box(q.x+nx*2.7+tx*side*2.8,2.05,q.z+nz*2.7+tz*side*2.8,.3,2.8,.3,'#c8c8b3',angle);
 box(q.x+nx*.12,2.2,q.z+nz*.12,3,2.6,.16,'#526d6d',angle);
 for(let k=0;k<6;k++)box(q.x+nx*(2.8+k*.42),1.18-k*.17,q.z+nz*(2.8+k*.42),7.5,.2,.53,'#bdbdaf',angle);
 const label=mesh(new THREE.PlaneGeometry(8,.62),sign('TOSÇELİK ATATÜRK KIZ ÖĞRENCİ PANSİYONU',8,.62,'#e9e5ce','#536b51'));label.position.set(q.x+nx*3.02,3.7,q.z+nz*3.02);label.rotation.y=Math.atan2(nx,nz);
 // The dark strips visible along the southeast rooftop.
 for(let k=0;k<13;k++){const v=P(1168-k*3.0,608+k*6.3,7.94);box(v.x,v.y,v.z,1.65,.12,2.3,'#657b78',rad(65))}
}
// Dormitory footprints checked against imagery and the user's on-site corrections.
const AMENITIES=[
 {photo:'assets/dorms.jpg',id:'girls',name:'Kız yurdu',p:[1169.1,833.95],walk:[1148,848],height:14.1,note:'Hasan Aybaba’nın hemen solundaki L blok · Erkek yurdundan bir kat yüksek'},
 {photo:'assets/boys-entrance-2018.jpg',id:'boys',name:'Erkek yurdu',p:[1141,885],walk:[1128,903],height:10.6,note:'Ayrı L blok · Yurtlar arasındaki açık geçiş korunmuştur'},
 {photo:'assets/dining.jpg',id:'dining',name:'Yemekhane',p:[1099,849],walk:[1110,809],height:6.6,note:'Köşedeki ayrı bina'},
 {photo:'assets/beach.jpg',id:'beach',name:'Plaj voleybolu',p:[1115.4,867.9],walk:[1108.6,882.4],height:1,note:'Yemekhane ile erkek yurdu arasındaki kum saha. Boyutu uydudaki boşluğa ve 2025 fotoğraflarına göre yaklaşık; standart saha ölçüsü değildir.'},
 {photo:'assets/tobb.jpg',id:'ofl-sign',name:'OFL yazısı',p:[1068,742],walk:[1071,733],height:1.5,note:'Basketbol sahasının ilerisindeki üç boyutlu OFL harfleri. Konum, yerinde açıklamana göre düzeltildi.'},
 {photo:'assets/basket.jpg',id:'basket',name:'OFL basketbol sahası',p:[1060,768],walk:[1072,782],height:3,note:'İki potalı tam saha; potalar doğu–batı uçlarında (yerinde bilgiyle doğrulandı). Şeffaf pano, mavi-kırmızı çerçeve ve turuncu çember okul fotoğraflarından.'},
 {photo:'assets/toscelik-dorm.jpg',id:'sbl-dorm',name:'Tosçelik öğrenci pansiyonu',p:[1138,645],walk:[1165,659],height:8,note:'A ve B halı sahaları arasındaki Atatürk Kız Öğrenci Pansiyonu. Girintili çatı izi ve krem–pembe cephe resmî fotoğrafla eşleştirildi.'},
 {photo:'assets/spor.jpg',id:'pitch',name:'Atletizm yanı halı sahalar',p:[970,585],walk:[944,574],height:8,note:'Sentetik çim, kaleler ve tel örgü. Yan açıklıktan yürüyerek girilebilir; kapalı duvarlı okul binası değildir.'},
 {photo:'assets/spor.jpg',id:'eastpitch',name:'Tosçelik tarafı halı sahalar',p:[1174,482],walk:[1150,472],height:8,note:'Tosçelik tarafındaki tel örgülü sentetik sahalar. Yapı kullanımı kullanıcı açıklamasıyla düzeltildi.'},
 {photo:'assets/seating.jpg',id:'canteen',name:'OFL kantin oturma alanı',p:[953.7,756.6],walk:[962,739],height:4,note:'OFL ile Osmaniye Anadolu arasındaki kırmızı çatılı kare alan; yerini uydu üzerinde sen doğruladın. OAL’ye yakın bölüm Anadolu Lisesi kantini. Direk aralığı ve masalar yaklaşık.'}
];
{const [u,v]=avenueUV(...DONER.p);AMENITIES.push({photo:'assets/seating.jpg',id:'doner',name:'Döner mutfağı',p:DONER.p,walk:avenuePx(u-12.8,v-5.5),height:4,note:'OFL ana bloğunun batı cephesinin ortasına bitişik, önü açık geniş döner mutfağı; oturma çardağıyla tek parça. Fotoğraf bulunamadı; görünüş tarife göre yaklaşık. Kart fotoğrafı oturma alanınındır.'})}
// Two wings per L; satellite roof alignment keeps the inner courtyard and independent dorm gap.
// A 45 cm wall margin allows comfortable walking through the 2.2 m physical gap without touching a wall.
for(const wing of GIRLS_DORM)building({...wing,height:14.1,floors:4,collisionMargin:.45,palette:['#e3aca6','#efc4bd'],roof:'#aa6351'},true);
for(const wing of BOYS_DORM)building({...wing,height:10.6,floors:3,collisionMargin:.45,palette:['#e3aca6','#efc4bd'],roof:'#aa6351'},true);
building({...DINING,height:6.6,floors:2,palette:['#e3aca6','#ecbdb6'],roof:'#986d59'},true);
// Dining hall entrance after the school's 2022 photograph: terracotta porch on square piers under a tiled
// lean-to roof, gold lettering on the band, glazed doors and a clay-paver forecourt. Which face carries
// the entrance is kept from the earlier model; pier count and porch size are approximate.
{const g=new THREE.Group();g.position.copy(P(...DINING.p));g.rotation.y=-rad(DINING.angle);model.add(g);const zf=-(DINING.size[1]*GEO.scale-.9)/2,terr='#b0634e',pw=9,pd=3.2;
 localBox(g,0,1.8,zf-.05,pw,3.6,.1,terr);localBox(g,0,.09,zf-pd/2,pw+.8,.18,pd+.6,'#c4c6ba');
 for(const x of [-4.1,-1.4,1.4,4.1]){localBox(g,x,1.6,zf-pd,.5,3.2,.5,terr);const v=new THREE.Vector3(x,0,zf-pd).applyAxisAngle(UP,g.rotation.y).add(g.position);colliders.push({x:v.x,z:v.z,w:.3,d:.3,angle:g.rotation.y})}
 localBox(g,0,3.42,zf-pd,pw,.5,.52,terr);
 const lean=mesh(new THREE.BoxGeometry(pw+1,.14,pd+1.1),mat('#986d59'),g);lean.position.set(0,4.1,zf-pd/2-.25);lean.rotation.x=-.24;
 // The official 2018 and 2022 photographs show a broad, white-framed glazed frontage, not just a
 // narrow central door. Frame rhythm is approximate; the retained entrance-side orientation is unverified.
 localBox(g,0,1.4,zf-.13,8,2.5,.06,'#49686a');
 for(const x of [-4,-2.66,-1.33,0,1.33,2.66,4])localBox(g,x,1.4,zf-.19,.075,2.5,.07,'#e9e6da');
 for(const y of [.15,.96,1.79,2.65])localBox(g,0,y,zf-.20,8.1,.075,.07,'#e9e6da');
 for(const x of [-.16,.16])localBox(g,x,1.34,zf-.26,.035,.46,.045,'#d6d7ce');
 const label=mesh(new THREE.PlaneGeometry(7.2,.42),sign('OSMANİYE FEN LİSESİ MUTFAK · YEMEKHANE',7.2,.42,terr,'#ecc56d'),g);label.position.set(0,3.42,zf-pd-.27);label.rotation.y=Math.PI;
 const apron=mesh(new THREE.PlaneGeometry(13,8.5),mat('#b86a55',DECAL_BACK),g);apron.rotation.x=-Math.PI/2;apron.position.set(0,.05,zf-pd-4.5);apron.castShadow=false;
 {const v=new THREE.Vector3(0,0,zf-pd-4.5).applyAxisAngle(UP,g.rotation.y).add(g.position),q=pix(v);noTreeAreas.push({p:q,w:14,d:9.5,angle:25})}
 for(const x of [-5.4,5.4]){const v=new THREE.Vector3(x,0,zf-pd-1.4).applyAxisAngle(UP,g.rotation.y).add(g.position);bench(v.x,v.z,g.rotation.y)}
}
// Uses are identified in the navigation UI; no unverified freestanding dorm signboards are added.
// The social sciences school's curved glazed central entry, visible in its photo.
{const g=schoolGroups.get('sbl'),w=5.8,h=13;const m=mesh(new THREE.CylinderGeometry(w,w,h,24,1,false,0,Math.PI),mat('#5b8587'),g);m.position.set(0,h/2,-10.4);m.rotation.y=Math.PI/2;for(let f=0;f<5;f++){const r=mesh(new THREE.CylinderGeometry(w+.18,w+.18,.95,32,1,false,0,Math.PI),mat('#df7434',{roughness:.6}),g);r.position.set(0,f*3.15+.45,-10.4);r.rotation.y=Math.PI/2}}
{const g=schoolGroups.get('sbl'),pts=[];for(let k=0;k<=16;k++){const a=k/16*Math.PI,v=new THREE.Vector3(5.86*Math.cos(a),0,-10.4-5.86*Math.sin(a)).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position);pts.push([v.x,v.z])}polygonColliders.push(pts);}
// Vertical glazing divisions and the entry at the curved social-sciences frontage.
{const g=schoolGroups.get('sbl'),r=5.86;for(let k=0;k<=12;k++){const a=k/12*Math.PI;localBox(g,r*Math.cos(a),6.5,-10.4-r*Math.sin(a),.075,13,.075,'#7c9998')}localBox(g,0,1.6,-16.3,3.8,2.8,.12,'#3f6468');localBox(g,0,1.6,-16.4,.07,2.8,.04,'#c3c4ad');for(const x of [-.2,.2])localBox(g,x,1.4,-16.5,.04,.5,.04,'#d7d7c0');for(let k=0;k<3;k++)localBox(g,0,.1+k*.1,-17.0+k*.6,5,.18,.7,'#cac8b2');}
// Campus mosque with its semicircular garden, ablution fountain and flat-roofed annex. Positions, the garden
// arcs and the annex footprint follow the satellite image; the elevations are a conventional small domed
// mosque and are NOT taken from a photograph.
{const M=MOSQUE,g=new THREE.Group();g.position.copy(P(...M.p));g.rotation.y=-rad(M.angle);model.add(g);const w=M.size*GEO.scale,h=7.2,stone='#efe9da',trimc='#e2dbc8',lead=mat('#8f9c9b',{roughness:.45,metalness:.35});
 localBox(g,0,h/2,0,w,h,w,stone);localBox(g,0,.35,0,w+.5,.7,w+.5,'#d9d2bf');localBox(g,0,h+.15,0,w+.5,.3,w+.5,trimc);addCollider(g,w,w);
 // Round-headed windows on all four walls (none behind the entrance door), a string course and corner turrets.
 const surround=mat('#dcd5c2'),pane=mat('#49686a'),arch=(x,z,ry)=>{const o=new THREE.Vector3(Math.sin(ry),0,Math.cos(ry));for(const [r,m,off] of [[.75,surround,.075],[.55,pane,.105]]){const a=mesh(new THREE.CircleGeometry(r,18,0,Math.PI),m,g);a.position.set(x+o.x*off,5.2,z+o.z*off);a.rotation.y=ry;a.castShadow=false}};
 for(const side of [-1,1])for(const k of [-1,0,1]){if(!(side<0&&k===0)){localBox(g,k*5.2,3.75,side*(w/2+.03),1.5,2.9,.08,'#dcd5c2');localBox(g,k*5.2,3.75,side*(w/2+.07),1.1,2.9,.06,'#49686a');arch(k*5.2,side*w/2,side>0?0:Math.PI)}localBox(g,side*(w/2+.03),3.75,k*5.2,.08,2.9,1.5,'#dcd5c2');localBox(g,side*(w/2+.07),3.75,k*5.2,.06,2.9,1.1,'#49686a');arch(side*w/2,k*5.2,side>0?Math.PI/2:-Math.PI/2)}
 localBox(g,0,1.95,0,w+.14,.16,w+.14,trimc);for(const sx of [-1,1])for(const sz of [-1,1]){const t=mesh(new THREE.CylinderGeometry(.55,.6,1.5,10),mat(stone),g);t.position.set(sx*(w/2-.6),h+1.05,sz*(w/2-.6));const td=mesh(new THREE.SphereGeometry(.62,14,8,0,Math.PI*2,0,Math.PI/2),lead,g);td.position.set(sx*(w/2-.6),h+1.8,sz*(w/2-.6))}
 const drum=mesh(new THREE.CylinderGeometry(6.6,6.9,1.8,16),mat(stone),g);drum.position.y=h+1.2;const dome=mesh(new THREE.SphereGeometry(6.5,32,16,0,Math.PI*2,0,Math.PI/2),lead,g);dome.position.y=h+2.1;
 const fin=mesh(new THREE.ConeGeometry(.16,1.6,8),mat('#c9b26b',{metalness:.6,roughness:.35}),g);fin.position.y=h+9.3;
 // Portico on the garden side with three small domes.
 for(const x of [-6.4,-2.15,2.15,6.4]){localBox(g,x,2.1,-w/2-3.4,.45,4.2,.45,stone);const v=new THREE.Vector3(x,0,-w/2-3.4).applyAxisAngle(UP,g.rotation.y).add(g.position);colliders.push({x:v.x,z:v.z,w:.3,d:.3,angle:g.rotation.y})}
 localBox(g,0,4.4,-w/2-1.85,w*.74,.4,3.9,trimc);localBox(g,0,.16,-w/2-1.85,w*.74,.32,3.9,'#d9d2bf');for(const x of [-4.3,0,4.3]){const d=mesh(new THREE.SphereGeometry(1.75,20,10,0,Math.PI*2,0,Math.PI/2),lead,g);d.position.set(x,4.6,-w/2-1.85)}
 localBox(g,0,1.55,-w/2-.06,1.9,3.1,.1,'#5a4634');
 // Minaret at the north-west corner (its true corner is not legible in the image; the north-east corner holds a small tiled-roof structure).
 const mx=-w/2-1.3,mz=-w/2-1.3;localBox(g,mx,2,mz,2,4,2,stone);const shaft=mesh(new THREE.CylinderGeometry(.72,.86,19,14),mat(stone),g);shaft.position.set(mx,13.5,mz);
 const gal=mesh(new THREE.CylinderGeometry(1.3,.9,.7,14),mat(trimc),g);gal.position.set(mx,19.3,mz);const rail=mesh(new THREE.CylinderGeometry(1.32,1.32,.9,14,1,true),mat('#d5cdb8',{side:THREE.DoubleSide}),g);rail.position.set(mx,20.1,mz);
 const up2=mesh(new THREE.CylinderGeometry(.6,.66,3.6,14),mat(stone),g);up2.position.set(mx,21.4,mz);for(const yy of [4.3,9,14]){const band=mesh(new THREE.CylinderGeometry(.95,.95,.22,14),mat(trimc),g);band.position.set(mx,yy,mz)}const orb=mesh(new THREE.SphereGeometry(.2,10,8),mat('#c9b26b',{metalness:.6,roughness:.35}),g);orb.position.set(mx,27.6,mz);const cap=mesh(new THREE.ConeGeometry(.76,4.2,14),lead,g);cap.position.set(mx,25.3,mz);
 {const v=new THREE.Vector3(mx,0,mz).applyAxisAngle(UP,g.rotation.y).add(g.position);colliders.push({x:v.x,z:v.z,w:1.15,d:1.15,angle:g.rotation.y})}
 // Garden: paved round plaza, clipped hedge, half-ring lawn (drawn with the planting areas) and paths.
 const G=M.garden,c=P(...G.c),flat=(geo,color,y,off)=>{const m=mesh(geo,mat(color,off),terrain);m.rotation.x=-Math.PI/2;m.position.set(c.x,y,c.z);m.castShadow=false;return m};
 flat(new THREE.CircleGeometry(G.plaza,48),GROUND_PATCHES.find(p=>p.id==='P06').materialColor,.05,DECAL_BACK);flat(new THREE.RingGeometry(G.plaza,G.plaza+1.2,64,1,rad(360-G.to),rad(G.to-G.from)),'#5d7d4c',.052,DECAL_BACK);const dryBed=flat(new THREE.RingGeometry(G.plaza+1.2,G.inner,64,1,rad(360-G.to),rad(G.to-G.from)),GROUND_PATCHES.find(p=>p.id==='E05').materialColor,.052,DECAL_BACK);dryBed.material.userData.groundKind='dry-grass-earth';flat(new THREE.RingGeometry(G.outer,G.outer+2.2,64,1,rad(360-G.to),rad(G.to-G.from)),'#d9d7c1',.056,DECAL_FRONT);
 for(let a=G.from+4;a<G.to;a+=5.2){const r=G.plaza+1,x=c.x+Math.cos(rad(a))*r,z=c.z+Math.sin(rad(a))*r;box(x,.5,z,1.25,1,.9,'#4f6f43',-rad(a)+Math.PI/2,model)}
 line([M.path[0],M.path[1]],'#d9d7c1',3.6,.05,terrain);{const e=new THREE.Vector3(0,.05,-w/2-4.5).applyAxisAngle(UP,g.rotation.y).add(g.position);line([c.clone().setY(.05),e],'#d9d7c1',3,.05,terrain)}
 // Ablution fountain (şadırvan).
 const f=P(...M.fountain),fb=mesh(new THREE.CylinderGeometry(2.3,2.5,.7,8),mat(stone),model);fb.position.set(f.x,.35,f.z);for(let k=0;k<8;k++){const a=k/8*Math.PI*2;box(f.x+Math.cos(a)*2.1,1.75,f.z+Math.sin(a)*2.1,.16,2.2,.16,stone,0,model)}const fr=mesh(new THREE.ConeGeometry(3,1.5,8),lead,model);fr.position.set(f.x,3.55,f.z);colliders.push({x:f.x,z:f.z,w:2.3,d:2.3,angle:0});
 building({...M.annex,palette:['#ece8dd','#ece8dd'],roof:'#e3e2d8',flat:true},true);building({...M.lodge,palette:['#ece4d2','#ece4d2'],roof:'#986d59'},true);
 // Only the individual red-roofed structure requested by the user, not the separate sports complex.
 building({...M.diagonal,palette:['#e4d6c3','#e4d6c3'],roof:'#ad5145'},true);
}
// Single-storey red-roofed block between the covered pitches, present in the satellite image; its use is not confirmed.
building({...NORTH_BLOCK,palette:['#e9e2d2','#e9e2d2'],roof:'#b35c4d'},true);
// Asphalt paths and painted sports facilities.
// Courts lie almost flush with the yard (y0); painted areas are offset decals and lines are thin raised strips.
function rectCourt(px,py,w,d,a,color,kind='basket',y0=COURT_Y){noTreeAreas.push({p:[px,py],w:w+1,d:d+1,angle:a});const g=new THREE.Group();g.position.copy(P(px,py));g.rotation.y=-rad(a);sports.add(g);const plane=mesh(new THREE.PlaneGeometry(w,d),mat(color,DECAL_BACK),g);plane.rotation.x=-Math.PI/2;plane.position.y=y0;plane.castShadow=false;
 const toWorld=(x,y,z)=>new THREE.Vector3(x,y,z).applyAxisAngle(UP,g.rotation.y).add(g.position);
 const edge=(x,z,ww,dd)=>{const v=toWorld(x,y0+.02,z);box(v.x,v.y,v.z,ww,.02,dd,'#eeead1',g.rotation.y,sports)};if(kind!=='tennis'){edge(0,-d/2+.7,w-1.4,.12);edge(0,d/2-.7,w-1.4,.12);edge(-w/2+.7,0,.12,d-1.4);edge(w/2-.7,0,.12,d-1.4);edge(0,0,.1,d-1.4);}
 const ring=(cx,cz,r)=>{const pts=[];for(let i=0;i<=48;i++)pts.push(toWorld(cx+Math.cos(i/48*Math.PI*2)*r,y0+.022,cz+Math.sin(i/48*Math.PI*2)*r));line(pts,'#eeeacf',.11,y0+.022,sports)};if(kind!=='tennis'&&kind!=='multi')ring(0,0,kind==='minifootball'?3:kind==='football'?4:1.7);
 const decal=(geo,col,x,z)=>{const m=mesh(geo,mat(col,DECAL_FRONT),g);m.rotation.x=-Math.PI/2;m.position.set(x,y0+.004,z);m.castShadow=false;return m};
 if(kind==='basket'){
 // Red acrylic surface with dark teal keys and centre circle, as on the satellite image.
 const sx=(w-1.4)/28,sz=(d-1.4)/15;
 function courtLine(pts,width=.1){line(pts.map(([x,z])=>toWorld(x*sx,y0+.022,z*sz)),'#efeee4',width,y0+.022,sports)}
 decal(new THREE.CircleGeometry(1.7,40),'#3d6b63',0,0);
 for(const side of [-1,1]){
 const base=side*14,free=side*8.2;
 decal(new THREE.PlaneGeometry(5.8*sx,4.9*sz),'#3d6b63',side*(14-2.9)*sx,0);
 courtLine([[base,-2.45],[free,-2.45],[free,2.45],[base,2.45]]);
 const circle=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI*2;circle.push([free+Math.cos(a)*1.8,Math.sin(a)*1.8])}courtLine(circle);
 const arc=[];for(let i=0;i<=80;i++){const angle=-Math.acos((14-12.425)/6.75)+i/80*2*Math.acos((14-12.425)/6.75);arc.push([side*(12.425-6.75*Math.cos(angle)),6.75*Math.sin(angle)])}courtLine([[base,-6.55],...arc,[base,6.55]]);
 const v=toWorld(side*(w/2-.4),0,0);basket(v.x,v.z,g.rotation.y+side*Math.PI/2,y0);
 }
 }
 if(kind==='tennis'){
 decal(new THREE.PlaneGeometry(23.77,10.97),'#4f8fc0',0,0);
 for(const x of [-11.885,11.885])edge(x,0,.09,10.97);for(const z of [-5.485,5.485])edge(0,z,23.77,.09);for(const z of [-4.115,4.115])edge(0,z,23.77,.09);for(const x of [-6.4,6.4])edge(x,0,.09,8.23);edge(0,0,12.8,.09);
 for(const z of [-6.3,6.3])localBox(g,0,.72,z,.075,1.44,.075,'#738774');for(let k=0;k<=50;k++)localBox(g,0,.85,-6.3+k*.252,.014,.92,.014,'#5d6e5b');for(let k=0;k<5;k++)localBox(g,0,.4+k*.2,0,.014,.014,12.6,'#5d6e5b');localBox(g,0,1.32,0,.04,.04,12.6,'#e2dfcd');
 }
 if(kind==='football'||kind==='minifootball'){for(const side of [-1,1]){edge(side*(w/2-8),0,.12,d*.5);for(const z of [-d*.25,d*.25])edge(side*(w/2-4.4),z,7.5,.12);const v=toWorld(side*(w/2),0,0);goal(v.x,v.z,g.rotation.y+Math.PI/2,kind==='minifootball'?4:6.8,kind==='minifootball'?2:2.4,y0)}}return g;}
// These four white covered structures are synthetic football pitches, not walled halls.
function coveredPitch(px,py,wp,dp,angle){const w=wp*GEO.scale-.9,d=dp*GEO.scale-.9,h=5.8,g=new THREE.Group();g.position.copy(P(px,py));g.rotation.y=-rad(angle);sports.add(g);coveredAreas.push({x:g.position.x,z:g.position.z,w:w/2,d:d/2,angle:g.rotation.y});
 const roof=mesh(barrelRoof(w+1.1,d+1.1,4),mat('#d9e0da',{side:THREE.DoubleSide,roughness:.55}),g);roof.position.y=h;
 rectCourt(px,py,w-2.8,d-2.0,angle,'#47774a','minifootball');
 // Curved steel ribs, columns and open mesh fencing.
 const rods=[];const rod=(a,b,r=.055)=>rods.push({a:new THREE.Vector3(...a),b:new THREE.Vector3(...b),r});
 for(let x=-w/2+.4;x<=w/2;x+=6.5){for(const z of [-d/2,d/2])rod([x,0,z],[x,h,z],.085);for(let k=0;k<20;k++){const z1=-d/2+k/20*d,z2=-d/2+(k+1)/20*d;rod([x,h+4*Math.sqrt(Math.max(0,1-(z1/(d/2))**2)),z1],[x,h+4*Math.sqrt(Math.max(0,1-(z2/(d/2))**2)),z2],.07)}}
 const dummy=new THREE.Object3D(),im=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6),mat('#becac2'),rods.length);rods.forEach((r,i)=>{dummy.position.copy(r.a).add(r.b).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),r.b.clone().sub(r.a).normalize());dummy.scale.set(r.r,r.a.distanceTo(r.b),r.r);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix)});im.castShadow=true;im.receiveShadow=true;g.add(im);
 const wire=[];function seg(a,b){wire.push(...a,...b)}
 for(const z of [-d/2,d/2]){for(let x=-w/2;x<=w/2;x+=.55){if(z<0&&Math.abs(x)<2.25)continue;seg([x,.2,z],[x,5.2,z])}for(let y=.2;y<=5.3;y+=.45){if(z<0){seg([-w/2,y,z],[-2.25,y,z]);seg([2.25,y,z],[w/2,y,z])}else seg([-w/2,y,z],[w/2,y,z])}}
 for(const x of [-w/2,w/2]){for(let z=-d/2;z<=d/2;z+=.55)seg([x,.2,z],[x,5.2,z]);for(let y=.2;y<=5.3;y+=.45)seg([x,y,-d/2],[x,y,d/2])}
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));g.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:'#7f9686',transparent:true,opacity:.6})));
 function barrier(x,z,bw,bd){const v=new THREE.Vector3(x,0,z).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position);colliders.push({x:v.x,z:v.z,w:bw/2+.12,d:bd/2+.12,angle:g.rotation.y})}
 barrier(0,d/2,w,.1);for(const x of [-w/2,w/2])barrier(x,0,.1,d);const wing=(w-4.5)/2;for(const side of [-1,1])barrier(side*(wing/2+2.25),-d/2,wing,.1);
 for(const x of [-w*.3,w*.3])for(const z of [-d/2+.3,d/2-.3]){localBox(g,x,5.0,z,1.1,.4,.45,'#dce1d2');localBox(g,x,4.98,z+(z<0?.25:-.25),.8,.23,.03,'#b6cad0')}
 const sg=mesh(new THREE.PlaneGeometry(3.8,.6),sign('HALI SAHA',3.8,.6,'#31543c','#f4f1dd'),g);sg.position.set(0,3,-d/2-.1);sg.rotation.y=Math.PI;
}
// Hoop after the school's court photographs: black square post, twin cantilever arms with a brace,
// clear backboard with blue top/bottom and red side rails, white target, orange rim, "FEN LİSESİ" lettering.
let hoopLabel=null;
function basket(x,z,a,y0=COURT_Y){const g=new THREE.Group();g.position.set(x,y0,z);g.rotation.y=a;sports.add(g);const steel='#1f2123',pz=.6,bz=-1.5,by=3.575;
 localBox(g,0,1.98,pz,.14,3.96,.14,steel);localBox(g,0,.05,pz,.5,.1,.5,'#8d8f89');
 for(const yy of [3.3,3.9])localBox(g,0,yy,(bz+pz+.4)/2,.085,.085,pz+.4-bz,steel);
 {const dy=.78,dz=bz+.7-pz,len=Math.hypot(dy,dz),br=mesh(new THREE.BoxGeometry(.06,.06,len),mat(steel),g);br.position.set(0,2.52+dy/2,pz+dz/2);br.rotation.x=Math.atan2(-dy,dz)}
 const board=mesh(new THREE.PlaneGeometry(1.8,1.05),mat('#bcd4d6',{transparent:true,opacity:.3,roughness:.08,metalness:.3,side:THREE.DoubleSide,depthWrite:false}),g);board.position.set(0,by,bz);board.castShadow=false;
 for(const yy of [by-.525,by+.525])localBox(g,0,yy,bz,1.88,.06,.07,'#2f58a8');for(const xx of [-.91,.91])localBox(g,xx,by,bz,.06,1.05,.07,'#b5382e');localBox(g,0,by-.58,bz,1.8,.08,.1,'#22262b');
 for(const xx of [-.295,.295])localBox(g,xx,by-.3,bz-.012,.045,.45,.012,'#f2f2ee');for(const yy of [by-.525+.02,by-.075])localBox(g,0,yy,bz-.012,.635,.045,.012,'#f2f2ee');
 if(!hoopLabel){const c=document.createElement('canvas');c.width=768;c.height=96;const t=c.getContext('2d');t.font='800 78px Arial';t.textAlign='center';t.textBaseline='middle';t.lineWidth=5;t.strokeStyle='#f4f4ee';t.strokeText('FEN LİSESİ',384,52);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;hoopLabel=new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.25,side:THREE.DoubleSide})}
 const lab=mesh(new THREE.PlaneGeometry(1.5,.19),hoopLabel,g);lab.position.set(0,by+.36,bz-.014);lab.rotation.y=Math.PI;lab.castShadow=false;
 const rz=bz-.15-.225,rim=mesh(new THREE.TorusGeometry(.225,.017,8,28),mat('#de5a22',{roughness:.5}),g);rim.rotation.x=Math.PI/2;rim.position.set(0,3.05,rz);localBox(g,0,3.04,bz-.09,.12,.09,.18,'#de5a22');
 const net=mesh(new THREE.CylinderGeometry(.225,.13,.42,12,3,true),new THREE.MeshBasicMaterial({color:'#ecece4',wireframe:true}),g);net.position.set(0,2.84,rz);net.castShadow=false;
 const pv=new THREE.Vector3(0,0,pz).applyAxisAngle(UP,a);colliders.push({x:x+pv.x,z:z+pv.z,w:.16,d:.16,angle:0});}
// Outdoor volleyball court in line with the OFL basketball court (user, 11 Nov 2026). The satellite shows a pale
// three-band surface about 18 m long, read here as salmon back zones with a blue-green front zone; net and posts are standard.
function volleyCourt(px,py,a,y0=COURT_Y){noTreeAreas.push({p:[px,py],w:24,d:14,angle:a});const g=new THREE.Group();g.position.copy(P(px,py));g.rotation.y=-rad(a);sports.add(g);const toWorld=(x,y,z)=>new THREE.Vector3(x,y,z).applyAxisAngle(UP,g.rotation.y).add(g.position);
 const pad=mesh(new THREE.PlaneGeometry(22,12),mat('#d9a894',DECAL_BACK),g);pad.rotation.x=-Math.PI/2;pad.position.y=y0;pad.castShadow=false;const mid=mesh(new THREE.PlaneGeometry(6,9),mat('#5f9c9a',DECAL_FRONT),g);mid.rotation.x=-Math.PI/2;mid.position.y=y0+.004;mid.castShadow=false;
 const strip=(x,z,w,d)=>{const v=toWorld(x,y0+.02,z);box(v.x,v.y,v.z,w,.02,d,'#f1efe6',g.rotation.y,sports)};strip(0,-4.5,18,.07);strip(0,4.5,18,.07);for(const x of [-9,-3,0,3,9])strip(x,0,.07,9);
 for(const z of [-5.3,5.3]){localBox(g,0,1.3,z,.09,2.6,.09,'#30363a');const v=toWorld(0,0,z);colliders.push({x:v.x,z:v.z,w:.12,d:.12,angle:0})}
 const net=mesh(new THREE.PlaneGeometry(10.6,1,42,4),new THREE.MeshBasicMaterial({color:'#e9e9e2',wireframe:true}),g);net.rotation.y=Math.PI/2;net.position.set(0,1.93,0);net.castShadow=false;localBox(g,0,2.43,0,.03,.06,10.6,'#f4f4ee');}
// Badminton court (doubles 13.4 x 6.1 m) on a green acrylic pad, net 1.55 m at the posts.
function badmintonCourt(px,py,a,y0=COURT_Y){noTreeAreas.push({p:[px,py],w:17,d:10,angle:a});const g=new THREE.Group();g.position.copy(P(px,py));g.rotation.y=-rad(a);sports.add(g);const toWorld=(x,y,z)=>new THREE.Vector3(x,y,z).applyAxisAngle(UP,g.rotation.y).add(g.position);
 const pad=mesh(new THREE.PlaneGeometry(15.4,8.1),mat('#3d7a62',DECAL_BACK),g);pad.rotation.x=-Math.PI/2;pad.position.y=y0;pad.castShadow=false;
 const L=(x,z,w,d)=>{const v=toWorld(x,y0+.02,z);box(v.x,v.y,v.z,w,.02,d,'#f1efe6',g.rotation.y,sports)};
 for(const z of [-3.05,3.05,-2.59,2.59])L(0,z,13.4,.04);for(const x of [-6.7,6.7,-5.94,5.94,-1.98,1.98])L(x,0,.04,6.1);for(const s of [-1,1])L(s*4.34,0,4.72,.04);
 for(const z of [-3.15,3.15]){localBox(g,0,.78,z,.05,1.56,.05,'#2c3236');const v=toWorld(0,0,z);colliders.push({x:v.x,z:v.z,w:.08,d:.08,angle:0})}
 const net=mesh(new THREE.PlaneGeometry(6.3,.76,30,4),new THREE.MeshBasicMaterial({color:'#e9e9e2',wireframe:true}),g);net.rotation.y=Math.PI/2;net.position.set(0,1.17,0);net.castShadow=false;localBox(g,0,1.54,0,.02,.04,6.3,'#f4f4ee');}
function goal(x,z,a,w=6.8,h=2.4,y0=COURT_Y){const g=new THREE.Group();g.position.set(x,y0,z);g.rotation.y=a;sports.add(g);for(const px of [-w/2,w/2])localBox(g,px,h/2,0,.10,h,.10,'#edecdf');localBox(g,0,h,0,w+.1,.1,.1,'#edecdf');for(let x=-w/2;x<=w/2;x+=.35)localBox(g,x,h/2,.9,.02,h,.02,'#c3c9b7');for(let y=.25;y<=h;y+=.3)localBox(g,0,y,.9,w,.02,.02,'#c3c9b7')}
for(const [px,py,w,d,a,h,c,r,covered] of AUX){if(covered)coveredPitch(px,py,w,d,a);}
// Oval track: straight sides and semicircular ends rather than an ellipse.
{const g=new THREE.Group();g.position.copy(P(...TRACK.p));g.rotation.y=-rad(TRACK.angle);sports.add(g);const len=TRACK.straight,r=TRACK.outer;function oval(radius,color,y){const sh=new THREE.Shape();sh.moveTo(-len/2,radius);sh.lineTo(len/2,radius);sh.absarc(len/2,0,radius,Math.PI/2,-Math.PI/2,true);sh.lineTo(-len/2,-radius);sh.absarc(-len/2,0,radius,-Math.PI/2,Math.PI/2,true);const m=mesh(new THREE.ShapeGeometry(sh,50),mat(color),g);m.rotation.x=-Math.PI/2;m.position.y=y;m.castShadow=false;}oval(r,'#b97359',.13);oval(TRACK.inner,'#718749',.15);for(let k=0;k<9;k++){const rr=r-k*1.22;const pts=[];for(let i=0;i<=50;i++){const a=Math.PI/2-i/50*Math.PI;pts.push(new THREE.Vector3(len/2+Math.cos(a)*rr,.19,-Math.sin(a)*rr).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position))}for(let i=0;i<=50;i++){const a=-Math.PI/2-i/50*Math.PI;pts.push(new THREE.Vector3(-len/2+Math.cos(a)*rr,.19,-Math.sin(a)*rr).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position))}pts.push(pts[0]);line(pts,'#d7b998',.10,.19,sports)}
 const field=rectCourt(922,424,100,64,24,'#758e50','football',.18);for(let i=0;i<10;i++){const v=new THREE.Vector3((i-4.5)*9.86,.17,0).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position);box(v.x,.166,v.z,9.86,.01,62.6,i%2?'#789452':'#718b4c',g.rotation.y,sports)}
 for(const [x,z] of [[-92,-52],[92,-52],[-92,52],[92,52]]){const v=new THREE.Vector3(x,0,z).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position);box(v.x,13,v.z,.35,26,.35,'#9fa89a',0,sports);box(v.x,26,v.z,3.4,.8,.5,'#e6e6d6',g.rotation.y,sports)}}
for(const t of COURTS.tennis)rectCourt(...t,36,18,-65,'#3f6f96','tennis');
rectCourt(...COURTS.oal,26,14,25,'#c06a58');rectCourt(...COURTS.ofl,28,15,25,'#c06a58');rectCourt(...COURTS.hasan,26,14,25,'#c06a58');rectCourt(...COURTS.sbl,26,14,25,'#c06a58');
// Green hard court west of Tosçelik SBL (about 42 x 22 m in the image); its markings are not legible, so only the outline is drawn.
rectCourt(...COURTS.multi.p,...COURTS.multi.size,COURTS.multi.angle,'#7fa37a','multi');volleyCourt(...COURTS.oflVolley.p,COURTS.oflVolley.angle);badmintonCourt(...COURTS.badminton.p,COURTS.badminton.angle);
{const B=BADMINTON_SURROUND,w=B.size[0]*GEO.scale,d=B.size[1]*GEO.scale,v=P(...B.p),pv=mesh(new THREE.PlaneGeometry(w,d),mat(GROUND_PATCHES.find(p=>p.id==='P01').materialColor),terrain);pv.rotation.set(-Math.PI/2,0,-rad(B.angle));pv.position.set(v.x,.02,v.z);pv.castShadow=false;noTreeAreas.push({p:B.p,w:w+.5,d:d+.5,angle:B.angle})}
// Doner kitchen (user description; no photograph found): wide, open towards the seating pavilion and built as one piece
// with it - same paving, posts, red roof and white trim - while its back rests against the middle of the OFL block's
// west end. Kitchen behind a long serving counter: vertical doner spits with radiant grills, hood, menu board, drinks fridge.
{const D=DONER,g=new THREE.Group();g.position.copy(P(...D.p));g.rotation.y=-rad(D.angle);model.add(g);const w=D.size[0]*GEO.scale,d=D.size[1]*GEO.scale,h=D.height,fx=-w/2,bx=w/2,post='#4d4038',steel='#c4c9cb',tile=mat('#a63a30',{side:THREE.DoubleSide,roughness:.55});
 noTreeAreas.push({p:D.p,w:w+1,d:d+1,angle:D.angle});const W=(x,z)=>new THREE.Vector3(x,0,z).applyAxisAngle(UP,g.rotation.y).add(g.position);
 localBox(g,0,.07,0,w+.6,.14,d,'#c9c6ab');
 localBox(g,bx-.08,h/2+.05,0,.16,h,d,'#eef0ec');localBox(g,bx-.17,1.3,0,.02,.95,d-.6,'#cdd2d3');
 for(const sz of [-1,1]){localBox(g,0,h/2+.05,sz*(d/2-.08),w,h,.16,'#f1eee6');localBox(g,0,.42,sz*(d/2-.08),w+.02,.7,.18,'#b8b4a6')}
 localBox(g,bx-1.6,1.12,-d/2-.01,.95,2.1,.05,'#5a4634');localBox(g,fx+2.2,1.75,-d/2-.01,1.6,.9,.05,'#2f4a4c');
 for(const z of [-d/2+.25,-d/6,d/6,d/2-.25]){localBox(g,fx+.15,h/2+.07,z,.18,h,.18,post);const v=W(fx+.15,z);colliders.push({x:v.x,z:v.z,w:.16,d:.16,angle:0})}
 localBox(g,fx+.15,h-.12,0,.2,.24,d,post);
 localBox(g,fx+1.55,.5,0,.6,.86,d-1.4,'#b5302a');localBox(g,fx+1.55,.98,0,.78,.08,d-1.2,steel);
 {const gl=mesh(new THREE.BoxGeometry(.02,.42,d-1.6),new THREE.MeshStandardMaterial({color:'#cfe3e6',transparent:true,opacity:.35,roughness:.1,metalness:.2}),g);gl.position.set(fx+1.32,1.25,0);gl.castShadow=false}
 localBox(g,bx-.55,.48,0,.72,.9,d-1.2,'#d5d9da');localBox(g,bx-.55,.95,0,.76,.06,d-1.1,steel);
 const glow=new THREE.MeshStandardMaterial({color:'#5a2a12',emissive:'#ff6a1e',emissiveIntensity:1.4,roughness:.6});
 for(const z of [-3.2,0,3.2]){localBox(g,bx-1.55,1.02,z,.5,.05,.5,steel);localBox(g,bx-1.55,1.55,z,.03,1.1,.03,'#9aa0a3');
  const meat=mesh(new THREE.CylinderGeometry(.2,.3,.8,14),mat('#8a5a34',{roughness:.85}),g);meat.position.set(bx-1.55,1.5,z);
  localBox(g,bx-1.1,1.5,z,.1,1.0,.75,'#3b3b3b');const gp=mesh(new THREE.PlaneGeometry(.6,.85),glow,g);gp.position.set(bx-1.16,1.5,z);gp.rotation.y=-Math.PI/2;gp.castShadow=false}
 localBox(g,bx-1.25,2.62,0,1.5,.42,9.2,'#c3c8ca');localBox(g,bx-.45,3.55,-2.8,.5,1.5,.5,'#b7bcbe');
 {const menu=mesh(new THREE.PlaneGeometry(4.2,.8),sign('DÖNER · DÜRÜM · AYRAN',4.2,.8,'#20262a','#f3d27a'),g);menu.position.set(bx-.2,2.05,-d/2+3.2);menu.rotation.y=-Math.PI/2}
 localBox(g,bx-.5,1.0,d/2-1.15,.8,2,1.25,'#e8eef0');localBox(g,bx-.92,1.05,d/2-1.15,.04,1.7,1.05,'#3d5d63');
 {const run=w+.35,rise=.6,r=mesh(new THREE.BoxGeometry(Math.hypot(run,rise),.14,d+.3),tile,g);r.position.set(-.17,h+.07+rise/2,0);r.rotation.z=Math.atan2(rise,run);
  localBox(g,fx-.33,h+.02,0,.07,.22,d+.32,'#efede4')}
 {const sg=mesh(new THREE.PlaneGeometry(6.4,.5),sign('DÖNER MUTFAĞI',6.4,.5,'#b5302a','#f6f1e2'),g);sg.position.set(fx+.04,h-.42,0);sg.rotation.y=-Math.PI/2}
 for(const z of [-4,0,4]){const lp=mesh(new THREE.PlaneGeometry(.9,.25),new THREE.MeshBasicMaterial({color:'#fff6df'}),g);lp.position.set(fx+1.9,h-.02,z);lp.rotation.x=Math.PI/2;lp.castShadow=false}
 {const v=W(.6,0);colliders.push({x:v.x,z:v.z,w:(w-1.2)/2+.15,d:d/2,angle:g.rotation.y});for(const sz of [-1,1]){const e=W(fx+.6,sz*(d/2-.08));colliders.push({x:e.x,z:e.z,w:.7,d:.12,angle:g.rotation.y})}}}
// Hedge marking the boundary between the OAL and OFL grounds, beside the OAL-OFL link.
for(const line of HEDGES)for(let i=1;i<line.length;i++){const A=P(...line[i-1]),Bv=P(...line[i]),len=A.distanceTo(Bv),n=Math.ceil(len/1.1),ang=Math.atan2(Bv.x-A.x,Bv.z-A.z);
 for(let k=0;k<n;k++){const t=(k+.5)/n,x=A.x+(Bv.x-A.x)*t,z=A.z+(Bv.z-A.z)*t,hh=1.05+rand()*.2;box(x,hh/2,z,.85,hh,len/n+.15,k%3?'#4f6f43':'#5a7a49',ang,model);inst('sphere',k%2?'#4f6f43':'#47663f',[x,hh-.05,z],[.5,.28,.62],ang,model)}
 colliders.push({x:(A.x+Bv.x)/2,z:(A.z+Bv.z)/2,w:.55,d:len/2,angle:ang})}
// Fence posts and rails around pitches, with open paths through the campus.
function fence(points,height=1.2,color='#9ba78c'){for(let i=1;i<points.length;i++){const a=P(...points[i-1]),b=P(...points[i]),dist=a.distanceTo(b),ang=Math.atan2(b.x-a.x,b.z-a.z);for(let j=0;j<=dist;j+=4){const t=j/dist;box(a.x+(b.x-a.x)*t,height/2,a.z+(b.z-a.z)*t,.12,height,.12,color,0,sports)}const m=a.clone().add(b).multiplyScalar(.5);box(m.x,height*.88,m.z,.07,.07,dist,color,ang,sports);box(m.x,height*.35,m.z,.05,.05,dist,color,ang,sports)}}
fence([[1098.4,421.4],[1160,450.2],[1134.6,504.6],[1073,475.8]],3,'#8ca18b');
// The sand court is BETWEEN THE DINING HALL AND THE BOYS' DORM, per the user's correction. It fills the gap seen in
// the satellite image and the 2025 photographs (net across the middle, painted tyres at one end, pallet seats at
// the other); it is not a regulation court.
{const C=SAND_COURT,L=C.length,Wd=C.width,B=C.border??.8,g=new THREE.Group();g.position.copy(P(...C.p));g.rotation.y=-rad(C.angle);sports.add(g);noTreeAreas.push({p:C.p,w:L+3,d:Wd+2*B+.9,angle:C.angle});
 const outer=mesh(new THREE.PlaneGeometry(L+1.4,Wd+2*B),mat('#60855a',DECAL_BACK),g);outer.rotation.x=-Math.PI/2;outer.position.y=.05;outer.castShadow=false;
 const sand=mesh(new THREE.PlaneGeometry(L,Wd),createSandMaterial(),g);sand.rotation.x=-Math.PI/2;sand.position.y=.075;sand.castShadow=false;
 const edges=[[-L/2+.3,-Wd/2+.3],[L/2-.3,-Wd/2+.3],[L/2-.3,Wd/2-.3],[-L/2+.3,Wd/2-.3],[-L/2+.3,-Wd/2+.3]].map(([x,z])=>new THREE.Vector3(x,.1,z).applyAxisAngle(UP,g.rotation.y).add(g.position));line(edges,'#e9e6d4',.05,.1,sports);
 for(const z of [-Wd/2-.3,Wd/2+.3]){localBox(g,0,1.3,z,.09,2.6,.09,'#e6e4cf');const v=new THREE.Vector3(0,0,z).applyAxisAngle(UP,g.rotation.y).add(g.position);colliders.push({x:v.x,z:v.z,w:.12,d:.12,angle:0})}
 const net=mesh(new THREE.PlaneGeometry(Wd+.6,1,36,4),new THREE.MeshBasicMaterial({color:'#e4e4d8',wireframe:true}),g);net.rotation.y=Math.PI/2;net.position.set(0,1.93,0);net.castShadow=false;localBox(g,0,2.43,0,.04,.05,Wd+.6,'#eeeada');
 const n=Math.floor(Wd/.52);for(let k=0;k<n;k++){const tyre=mesh(new THREE.TorusGeometry(.19,.07,6,16),mat(k%2?'#dfddcc':'#a64636'),g);tyre.rotation.x=Math.PI/2;tyre.position.set(-L/2-.5,.2,-Wd/2+.3+k*(Wd-.6)/(n-1))}
 for(let k=0;k<6;k++){const z=-Wd/2+.6+k*(Wd-1.2)/5;for(let j=0;j<4;j++){localBox(g,L/2+.75+(j-1.5)*.12,.45,z,.10,.055,.9,'#dedccb');localBox(g,L/2+1.02,.7+j*.12,z,.055,.065,.9,'#dedccb')}for(const zz of [-.34,.34])localBox(g,L/2+.78,.25,z+zz,.5,.5,.09,'#dedccb')}
 const ofl=mesh(new THREE.PlaneGeometry(1,.4),sign('O F L',1,.4,'#dedccb','#6f735f'),g);ofl.position.set(L/2+1.06,.9,0);ofl.rotation.y=-Math.PI/2;
}
function picnic(x,z,a=0,y=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=a;model.add(g);for(let j=0;j<6;j++)localBox(g,0,.76,(j-2.5)*.14,1.6,.045,.13,'#927659');for(const side of [-1,1]){localBox(g,0,.45,side*.65,1.6,.07,.28,'#9c7b57');for(const xx of [-.6,.6]){localBox(g,xx,.36,side*.55,.07,.7,.07,'#596650')}}}
// OFL canteen seating is the red-roofed square between OFL and OAL (confirmed by the user on the marked
// satellite crop). The leg nearer OAL is the Anadolu Lisesi canteen. The open sides, post spacing and tables
// are approximate; the large red-roofed open pavilion with tables follows the school's seating photograph.
{const [A,B]=TOBB_WEST,redRoof=mat('#a63a30',{side:THREE.DoubleSide,roughness:.55}),Y=new THREE.Vector3(0,1,0);
 const pavilion=(a,rise,nx,nz)=>{const g=new THREE.Group();g.position.copy(P(...a.p));g.rotation.y=-rad(a.angle);model.add(g);const w=a.size[0]*GEO.scale,d=a.size[1]*GEO.scale,h=a.height;
  noTreeAreas.push({p:a.p,w:w+3,d:d+3,angle:a.angle});localBox(g,0,.07,0,w+.6,.14,d+.6,'#c9c6ab');
  const r=mesh(hipRoof(w+1.2,d+1.2,rise),redRoof,g);r.position.y=h;
  for(const z of [-(d+1.2)/2,(d+1.2)/2])localBox(g,0,h-.09,z,w+1.24,.2,.06,'#efede4');for(const x of [-(w+1.2)/2,(w+1.2)/2])localBox(g,x,h-.09,0,.06,.2,d+1.24,'#efede4');
  for(let j=0;j<nz;j++){const z=-d/2+.25+j*(d-.5)/(nz-1);localBox(g,0,h-.12,z,w,.16,.1,'#4d4038');for(let i=0;i<nx;i++){const x=-w/2+.25+i*(w-.5)/(nx-1);localBox(g,x,h/2,z,.16,h,.16,'#4d4038');const v=new THREE.Vector3(x,0,z).applyAxisAngle(Y,g.rotation.y).add(g.position);colliders.push({x:v.x,z:v.z,w:.2,d:.2,angle:g.rotation.y})}}
  return {g,w,d}};
 const a=pavilion(A,2.1,5,4);
 for(const x of [-7.3,-2.4,2.4,7.3])for(const z of [-5.2,0,5.2]){const v=new THREE.Vector3(x,0,z).applyAxisAngle(Y,a.g.rotation.y).add(a.g.position);picnic(v.x,v.z,a.g.rotation.y,.14);colliders.push({x:v.x,z:v.z,w:.85,d:.8,angle:a.g.rotation.y})}
 const b=pavilion(B,1.3,3,2),k=new THREE.Group();k.position.copy(b.g.position);k.rotation.y=b.g.rotation.y;model.add(k);
 localBox(k,0,1.5,.9,6,2.72,4,'#d3bd9b');localBox(k,0,1.75,-1.16,4.8,1.1,.12,'#49686a');localBox(k,0,1.15,-1.55,5.5,.12,1,'#b6aa8a');const si=mesh(new THREE.PlaneGeometry(5,.5),sign('OAL KANTİN',5,.5,'#42604a','#eee8d0'),k);si.position.set(0,2.62,-1.12);si.rotation.y=Math.PI;
 {const v=new THREE.Vector3(0,0,.9).applyAxisAngle(Y,k.rotation.y).add(k.position);colliders.push({x:v.x,z:v.z,w:3.1,d:2.1,angle:k.rotation.y})}
 const c=TOBB_SERVICE_COURT,v=P(...c.p),m=mesh(new THREE.PlaneGeometry(c.size[0]*GEO.scale,c.size[1]*GEO.scale),mat('#d6bba6'),terrain);m.rotation.set(-Math.PI/2,0,-rad(c.angle));m.position.set(v.x,.05,v.z);m.castShadow=false;noTreeAreas.push({p:c.p,w:c.size[0]*GEO.scale+1,d:c.size[1]*GEO.scale+1,angle:c.angle});
}
// TOBB courtyard details: OFL landmark, flag, dark entrance, paving, seating.
const tg=schoolGroups.get('tobb');
{const letterGeo=new TextGeometry('O F L',{font:letterFont,size:1,depth:.2,curveSegments:8,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1});letterGeo.computeBoundingBox();letterGeo.translate(-(letterGeo.boundingBox.max.x-letterGeo.boundingBox.min.x)/2,0,0);const letters=mesh(letterGeo,[mat('#b5392b'),mat('#d9dacf')],tg);const letterAnchor=P(1068,742).sub(tg.position).applyAxisAngle(new THREE.Vector3(0,1,0),-tg.rotation.y);letters.position.set(letterAnchor.x,.26,letterAnchor.z+.1);letters.rotation.y=Math.PI;localBox(tg,letterAnchor.x,.13,letterAnchor.z,4.4,.26,.9,'#e4e2d6');
 // The yard in front of the entrance is open concrete in the 2016/2022 photos: no planters or paved walk.
 // Two flag poles stand just west of the porch (Turkish flag, then a shorter pole with a white flag).
 for(const [dx,h,plain] of [[-6.6,8.6,false],[-11.2,6.8,true]]){const fv=new THREE.Vector3(tobbInfo.entranceX+dx,0,tobbInfo.frontZ-3.2).applyAxisAngle(new THREE.Vector3(0,1,0),tg.rotation.y).add(tg.position);flag(fv.x,fv.z,h,plain);colliders.push({x:fv.x,z:fv.z,w:.12,d:.12,angle:0})}
}
function flag(x,z,h,plain=false){box(x,h/2,z,.1,h,.1,'#c3c6b5');box(x,.12,z,.5,.24,.5,'#b4b5a8');if(plain){const m=mesh(new THREE.PlaneGeometry(1.5,1),mat('#f1f0e8',{side:THREE.DoubleSide}));m.position.set(x+.75,h-.7,z);m.rotation.y=-.5;return}const c=document.createElement('canvas');c.width=300;c.height=200;const t=c.getContext('2d');t.fillStyle='#b6372d';t.fillRect(0,0,300,200);t.fillStyle='#f9f4e2';t.beginPath();t.arc(120,100,48,0,Math.PI*2);t.fill();t.fillStyle='#b6372d';t.beginPath();t.arc(134,100,39,0,Math.PI*2);t.fill();t.fillStyle='#f9f4e2';t.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?9:23;t.lineTo(184+Math.cos(a)*r,100+Math.sin(a)*r)}t.fill();const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=mesh(new THREE.PlaneGeometry(2.5,1.66),new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,roughness:.9}));m.position.set(x+1.25,h-1,z);m.rotation.y=-.5;}
function bench(x,z,a=0){box(x,.6,z,2,.13,.6,'#937958',a);for(const dx of [-.7,.7]){const p=new THREE.Vector3(dx,.3,0).applyAxisAngle(new THREE.Vector3(0,1,0),a);box(x+p.x,.3,z+p.z,.12,.6,.4,'#596954',a)}const off=new THREE.Vector3(0,0,.28).applyAxisAngle(new THREE.Vector3(0,1,0),a);box(x+off.x,1,z+off.z,2,.5,.1,'#9b805d',a)}
buildRoads();
// Low boundary wall with a railing along the campus outline, open where a traced road crosses it.
// The outline is the approximate walkable limit, not a surveyed parcel; wall form and gate positions are illustrative.
{const near=(px,py)=>ROADS.some(r=>r.p.slice(1).some((b,i)=>distanceToEdge(px,py,r.p[i],b)*GEO.scale<r.w/2+2.4));
 OUTLINE.forEach((a,i)=>{const b=OUTLINE[(i+1)%OUTLINE.length],A=P(...a),B=P(...b),len=A.distanceTo(B),n=Math.max(1,Math.round(len/2.6)),ang=Math.atan2(B.x-A.x,B.z-A.z),seg=len/n;
  for(let k=0;k<n;k++){const t=(k+.5)/n,px=a[0]+(b[0]-a[0])*t,py=a[1]+(b[1]-a[1])*t;if(near(px,py))continue;const x=A.x+(B.x-A.x)*t,z=A.z+(B.z-A.z)*t;
   box(x,.3,z,.24,.6,seg+.02,'#d2d0bf',ang,terrain);box(x,.62,z,.3,.06,seg+.02,'#c2c1ac',ang,terrain);for(const y of [.95,1.35,1.75])box(x,y,z,.035,.035,seg,'#3f5a48',ang,terrain);
   const e=A.clone().lerp(B,k/n);box(e.x,1.22,e.z,.07,1.2,.07,'#3f5a48',ang,terrain);for(let j=1;j<6;j++){const q=A.clone().lerp(B,(k+j/6)/n);box(q.x,1.35,q.z,.022,.82,.022,'#3f5a48',ang,terrain)}}})}
// Trees are placed along visible green corridors; individual crowns are illustrative.
function inside(x,y,polygon){let c=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))c=!c}return c}
function isCampusPoint(x,y){return inside(x,y,OUTLINE)&&!EXCLUDED_AREAS.some(p=>inside(x,y,p))}
function blocked(x,z,margin=0){if(polygonColliders.some(p=>hitsPolygon(x,z,p,margin+.25)))return true;if(treePositions.some(([px,py])=>{const t=P(px,py);return Math.hypot(t.x-x,t.z-z)<.3+margin}))return true;return colliders.some(c=>{const dx=x-c.x,dz=z-c.z;const lx=dx*Math.cos(c.angle)-dz*Math.sin(c.angle),lz=dx*Math.sin(c.angle)+dz*Math.cos(c.angle);return Math.abs(lx)<c.w+margin&&Math.abs(lz)<c.d+margin})}
function onGreen(px,py){
 if(!ALL_GREENS.some(p=>inside(px,py,p)&&p.every((a,i)=>distanceToEdge(px,py,a,p[(i+1)%p.length])*GEO.scale>=.8)))return false;
 if(noTreeAreas.some(c=>{const a=rad(c.angle),dx=(px-c.p[0])*GEO.scale,dz=(py-c.p[1])*GEO.scale;return Math.abs(dx*Math.cos(a)+dz*Math.sin(a))<c.w/2&&Math.abs(-dx*Math.sin(a)+dz*Math.cos(a))<c.d/2}))return false;
 if(visibleRoadSegments.some(r=>distanceToEdge(px,py,r.p[0],r.p[1])*GEO.scale<r.w/2+1.0))return false;
 return true;
}
function tree(px,py,size=1,type=0){if(!onGreen(px,py))return;if(!isCampusPoint(px,py))return;if(EXCLUDED_AREAS.some(p=>inside(px,py,p)))return;if(Math.hypot(px-1068,py-742)<13)return;const tv=P(px,py);if(coveredAreas.some(c=>{const dx=tv.x-c.x,dz=tv.z-c.z,lx=dx*Math.cos(c.angle)-dz*Math.sin(c.angle),lz=dx*Math.sin(c.angle)+dz*Math.cos(c.angle);return Math.abs(lx)<c.w+1&&Math.abs(lz)<c.d+1}))return;if(px>1110&&px<1205&&py>820&&py<907)return;const v=P(px,py);if(blocked(v.x,v.z,1.7))return;
 // Keep the crown out of building walls too: big colliders are buildings (their half sizes already include .7 m).
 {const cr=(type===1?2.5:4.4)*size*.85-.7;if(cr>0&&(colliders.some(c=>c.w>3&&c.d>3&&(()=>{const dx=v.x-c.x,dz=v.z-c.z,lx=dx*Math.cos(c.angle)-dz*Math.sin(c.angle),lz=dx*Math.sin(c.angle)+dz*Math.cos(c.angle);return Math.abs(lx)<c.w+cr&&Math.abs(lz)<c.d+cr})())||polygonColliders.some(q=>hitsPolygon(v.x,v.z,q,cr+.7))))return}treePositions.push([px,py,size,type]);const h=(5.5+rand()*2.8)*size;inst('cyl','#776d4d',[v.x,h*.27,v.z],[.23*size,h*.55,.23*size],0,foliage);if(type===0){const col=['#56704b','#607c50','#6f854e','#4c6848'][Math.floor(rand()*4)];for(let j=0;j<3;j++)inst('cone',col,[v.x,h*(.52+j*.16),v.z],[(2.6-j*.48)*size,h*.65,(2.6-j*.48)*size],rand()*6,foliage)}else{for(let j=0;j<4;j++){const a=j*2.4;inst('sphere',['#708953','#7e9458','#637f4d'][j%3],[v.x+Math.cos(a)*1.25*size,h*.75+rand()*1.4*size,v.z+Math.sin(a)*1.25*size],[2.0*size,2.4*size,1.9*size],rand()*5,foliage)}}}
const corridors=[[[660,561],[1157,745]],[[691,604],[1160,783]],[[696,685],[1100,852]],[[733,551],[1100,689]],[[750,462],[1090,588]],[[695,561],[628,692]],[[811,642],[771,710]],[[904,698],[867,774]],[[1151,706],[1095,831]],[[620,770],[1020,935]],[[873,823],[851,882]],[[1244,750],[1190,891]],[[1200,528],[1325,574]],[[1050,516],[1142,552]],[[930,320],[1344,470]],[[1255,926],[1510,924]]];
// Regular rows first: the avenue pines about 7.5 m apart, then small ornamental trees round the mosque garden.
// Avenue strips: regular lanes about 7.5 m apart along the strip and one lane per ~9.5 m of strip width.
// The young trees on the Spor side of the north strip in the west are drawn smaller, as in the image.
for(const id of ['N','M','S']){let k=0;for(let u=AVENUE.range[0]+4;u<AVENUE.stripEnd[id];u+=11.6,k++){const [a,b]=avenueStrip(id,u),w=(b-a)*GEO.scale;if(w<3.2)continue;const n=Math.max(1,Math.round(w/9.5)),small=id==='N'&&u<-130; const size0=small?.6:(id==='M'?1.1:1),r=6.9*size0*(u<-140?.95:.5),lo=Math.min(a+r,(a+b)/2),hi=Math.max(b-r,(a+b)/2);
  // In the west the satellite shows the roads open beside the strips, so lanes keep their crowns inside the strip;
  // further east the crowns are allowed to overhang the carriageways, as they do in the image.
  for(let j=0;j<n;j++){const v=n===1?(lo+hi)/2:lo+(hi-lo)*j/(n-1),[x,y]=avenuePx(u+((j+k)%2?5.8:0)+(rand()-.5)*1.6,v+(rand()-.5)*1.2);tree(x,y,size0+rand()*(small?.14:.2),small?1:0)}}}
{const G=MOSQUE.garden;for(let a=G.from+12;a<G.to;a+=21)for(const r of [G.inner+4,G.outer-4])tree(G.c[0]+Math.cos(rad(a+(r>G.inner+5?10:0)))*r/GEO.scale,G.c[1]+Math.sin(rad(a+(r>G.inner+5?10:0)))*r/GEO.scale,.55,1)}
for(const [a,b] of corridors){const dist=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let j=0;j<dist;j+=10+rand()*4){const t=j/dist;tree(a[0]+(b[0]-a[0])*t+(rand()-.5)*10,a[1]+(b[1]-a[1])*t+(rand()-.5)*10,.8+rand()*.35,rand()>.68?1:0)}}
for(let i=0;i<280;i++){const x=640+rand()*620,y=480+rand()*430;if(inside(x,y,[[700,541],[1196,724],[1125,901],[622,730]])&&rand()>.25){const roadNear=ROADS.some(r=>r.p.slice(1).some((b,i)=>{const a=r.p[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<11}));if(!roadNear)tree(x,y,.65+rand()*.5,rand()>.6?1:0)}}
// Fill only the traced planting areas; the same polygons are drawn as grass above.
for(const area of GREEN_AREAS){const xs=area.map(p=>p[0]),ys=area.map(p=>p[1]);for(let y=Math.min(...ys)+2;y<Math.max(...ys);y+=7)for(let x=Math.min(...xs)+2;x<Math.max(...xs);x+=7){const px=x+(rand()-.5)*2,py=y+(rand()-.5)*2;if(onGreen(px,py))tree(px,py,.75+rand()*.3,0)}}
// Regular street trees, low planting, lamps, parked cars and seats.
for(let i=0;i<32;i++){const t=i/31;tree(595+t*580,843+t*428,.8,1)}
for(let i=0;i<25;i++){const t=i/24;tree(830+t*870,188+t*300,.7,1)}
for(const s of SCHOOLS){if(s.id==='tobb')continue;const v=P(...s.walk);for(const dx of [-8,8]){box(v.x+dx,2.4,v.z,.1,4.8,.1,'#707f69');box(v.x+dx,4.8,v.z,.65,.18,.65,'#e4e7ce');}flag(v.x+10,v.z,8)}

// Distant ridges all round for horizon depth, taller to the east/south-east; shape and height are illustrative.
{const verts=[],ids=[],count=180,R=3200;for(let i=0;i<=count;i++){const a=i/count*Math.PI*2,h=60+120*Math.sin(a*3+1)**2+260*Math.max(0,Math.sin(a*.5+1.42))**3+55*Math.sin(a*11+.7)**2+30*Math.sin(a*23)**2;verts.push(Math.cos(a)*R,-8,Math.sin(a)*R,Math.cos(a)*(R+220),h,Math.sin(a)*(R+220));if(i<count){const j=i*2;ids.push(j,j+1,j+2,j+1,j+3,j+2)}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(ids);geo.computeVertexNormals();const m=mesh(geo,new THREE.MeshBasicMaterial({color:'#9fb1bb',side:THREE.DoubleSide,fog:false}),scene);m.castShadow=false;m.receiveShadow=false;}
function finalizeBatches(){const dummy=new THREE.Object3D();for(const {type,color,parent,items} of batches.values()){const m=new THREE.InstancedMesh(geometries[type],mat(color),items.length);items.forEach((it,i)=>{dummy.position.set(...it.pos);dummy.scale.set(...it.scale);dummy.rotation.set(0,it.ry,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});m.castShadow=true;m.receiveShadow=true;m.instanceMatrix.needsUpdate=true;parent.add(m)}batches.clear()}
finalizeBatches();
const treeStats=realisticTrees(foliage,treePositions,P,blocked);applyRealism(materials.values());
// Satellite comparison preserves identical ground coordinates.
const satTexture=new THREE.TextureLoader().load('assets/satellite.jpg');satTexture.colorSpace=THREE.SRGBColorSpace;satTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();const satPlane=mesh(new THREE.PlaneGeometry(1800*GEO.scale,1560*GEO.scale),new THREE.MeshBasicMaterial({map:satTexture,toneMapped:false,fog:false}),scene);satPlane.rotation.x=-Math.PI/2;satPlane.position.copy(P(900,780,.29));satPlane.castShadow=false;satPlane.receiveShadow=false;satPlane.visible=false;
const traceGroup=new THREE.Group();scene.add(traceGroup);traceGroup.visible=false;
line([...OUTLINE,OUTLINE[0]],'#b6d48a',1.1,.65,traceGroup);line([...TOSCELIK_DORM.outline,TOSCELIK_DORM.outline[0]],'#e8f5ad',.7,.65,traceGroup);
SCHOOLS.forEach(s=>{const a=rad(s.angle),w=s.size[0]/2,d=s.size[1]/2;const pts=[[-w,-d],[w,-d],[w,d],[-w,d],[-w,-d]].map(([x,y])=>[s.p[0]+x*Math.cos(a)-y*Math.sin(a),s.p[1]+x*Math.sin(a)+y*Math.cos(a)]);line(pts,'#e8f5ad',.8,.6,traceGroup)}); // finalize new trace batches
finalizeBatches();
// DOM labels remain sharp at any zoom level.
const labelData=SCHOOLS.map((s,i)=>{const el=document.createElement('button');el.className='world-label';el.tabIndex=-1;el.innerHTML=`<b>0${i+1}</b>${s.short}`;el.onclick=()=>selectSchool(s.id,true);$('labels').appendChild(el);return {el,point:P(...s.p,s.height+8),id:s.id}});
for(const [name,x,y] of [['Atletizm pisti',921,423],['Tenis kortları',1115,462]]){const el=document.createElement('span');el.className='world-label sport';el.textContent=name;$('labels').appendChild(el);labelData.push({el,point:P(x,y,5)})}
for(const a of AMENITIES){const el=document.createElement('button');el.className='world-label sport';el.tabIndex=-1;el.textContent=a.name;el.onclick=()=>selectAmenity(a.id);$('labels').appendChild(el);labelData.push({el,point:P(...a.p,a.height+5)})}
$('schoolList').innerHTML=SCHOOLS.map((s,i)=>`<button class="school-row" data-id="${s.id}"><span class="school-num">0${i+1}</span><span class="school-name">${s.short}</span><i class="school-dot" style="background:${s.color}"></i><span class="arrow">↗</span></button>`).join('');document.querySelectorAll('.school-row').forEach(el=>el.onclick=()=>selectSchool(el.dataset.id,true));
const poiMenu=document.createElement('details');poiMenu.className='amenity-menu';poiMenu.innerHTML='<summary>Yurtlar, kantin ve sahalar <span>＋</span></summary><div>'+AMENITIES.map(a=>`<button data-poi="${a.id}">${a.name}<span>↗</span></button>`).join('')+'</div>';$('schoolList').after(poiMenu);poiMenu.querySelectorAll('button').forEach(b=>b.onclick=()=>selectAmenity(b.dataset.poi));
function selectAmenity(id){const a=AMENITIES.find(a=>a.id===id);if(!a)return;if(state.mode==='walk')exitWalk(false);state.poi=id;poiMenu.open=false;$('schoolCard').innerHTML=`<div class="photo-wrap"><img src="${a.photo}" alt="${a.name} için okulun yayımladığı dış mekân referansı"><span class="photo-chip">Yerinde bilgi + fotoğraf referansı</span><span class="photo-credit">MEB dış mekân referansı</span></div><div class="school-info"><span class="eyebrow">YERLEŞKE · DIŞ MEKÂN</span><h2>${a.name}</h2><p>${a.note}</p><button class="visit-button" id="visitSchool">Burada yürümeye başla <span>↗</span></button></div>`;$('visitSchool').onclick=()=>enterWalk('tobb');$('sceneLabel').textContent=a.name.toLocaleUpperCase('tr-TR');$('locationText').textContent=a.name;$('coordsText').textContent='Uydu izi · Konum yaklaşık';const v=P(...a.p,2);flyTo(v.clone().add(new THREE.Vector3(40,67,95)),v);$('sidebar').classList.remove('mobile-open');}
$('sourceLinks').innerHTML=`<a href="https://osmaniyesbl.meb.k12.tr/tema/dosyadetay.php?KATEGORINO=349417" target="_blank" rel="noopener">Tosçelik öğrenci pansiyonu · MEB fotoğrafları <span>↗</span></a>`+`<a href="https://osmaniyefenlisesi.meb.k12.tr/icerikler/geri-donusumle-tribun-keyfi_16614877.html" target="_blank" rel="noopener">Plaj voleybolu · 2025 fotoğrafları <span>↗</span></a><a href="https://osmaniyefenlisesi.meb.k12.tr/icerikler/beslenmedostuveokulsagligifaaliyetleri_8473848.html" target="_blank" rel="noopener">Basketbol potaları · Cephe ve bahçe <span>↗</span></a><a href="https://polyhaven.com/a/pine_tree_01" target="_blank" rel="noopener">Çam dalı ve kabuk dokuları · CC0 <span>↗</span></a>`+`<a href="https://yandex.com.tr/maps/103880/osmaniye/satellite/?ll=36.226500%2C37.053900&z=18" target="_blank" rel="noopener">Yandex Uydu · Yerleşim karşılaştırması <span>↗</span></a>`+SCHOOLS.map(s=>`<a href="${s.url}tema/iletisim.php" target="_blank" rel="noopener">${s.name} · MEB konumu <span>↗</span></a>`).join('')+`<a href="https://osmaniyefenlisesi.meb.k12.tr/icerikler/20212022egitimogretimyilikarnetoreni_13073455.html" target="_blank" rel="noopener">TOBB Fen · 2022 geniş cephe fotoğrafı <span>↗</span></a><a href="https://osmaniyefenlisesi.meb.k12.tr/icerikler/20242025egitimogretimyilicoskulubirkarnetoreniilesonaerdi_16450646.html" target="_blank" rel="noopener">TOBB Fen · 2025 giriş fotoğrafları <span>↗</span></a><a href="https://okuldisiogrenme.eba.gov.tr/mekan-detay/osmaniye-abdurrahman-keskiner-guzel-sanatlar-lisesi-2248" target="_blank" rel="noopener">Güzel Sanatlar · EBA dış cephe <span>↗</span></a><a href="https://osmaniyesbl.meb.k12.tr/tema/dosyadetay.php?KATEGORINO=349417" target="_blank" rel="noopener">Tosçelik · MEB bina galerisi <span>↗</span></a>`;
let flight=null;const overviewTarget=P(1035,640),overviewPosition=overviewTarget.clone().add(new THREE.Vector3(190,390,430));
function flyTo(pos,target,duration=1300){$('viewport').dataset.cameraMoving='true';flight={start:performance.now(),duration,from:camera.position.clone(),to:pos.clone(),fromTarget:controls.target.clone(),target:target.clone()};controls.enabled=false;}
function selectSchool(id,fly=false){const s=SCHOOLS.find(s=>s.id===id);if(!s)return;state.selected=id;state.poi=null;document.querySelectorAll('.school-row').forEach(el=>el.classList.toggle('active',el.dataset.id===id));labelData.forEach(l=>l.el.classList.toggle('active',l.id===id));$('schoolCard').innerHTML=`<div class="photo-wrap"><img src="${s.photo}" alt="${s.name} dış cephe referans fotoğrafı"><span class="photo-chip">${s.confidence}</span><span class="photo-credit">MEB / EBA referansı</span></div><div class="school-info"><span class="eyebrow">${id==='tobb'?'ÖNCELİKLİ AYRINTI ALANI':'YERLEŞKE OKULU'}</span><h2>${s.name}</h2><p>${s.about}</p><button class="visit-button" id="visitSchool">Okul bahçesine git <span>↗</span></button></div>`;$('visitSchool').onclick=()=>enterWalk(s.id);$('locationText').textContent=s.short;$('coordsText').textContent=`${s.lat.toFixed(5)}° K · ${s.lon.toFixed(5)}° D`;$('sceneLabel').textContent=s.short.toLocaleUpperCase('tr-TR');if(fly){if(state.mode==='walk')exitWalk(false);const v=P(...s.p,3);const off=new THREE.Vector3(70,96,135);flyTo(v.clone().add(off),v);$('sidebar').classList.remove('mobile-open')}drawMap()}
function getOverviewPosition(){return overviewTarget.clone().add(overviewPosition.clone().sub(overviewTarget).multiplyScalar(compact()?Math.max(1.25,.95/(camera.aspect||1.6)):1))}
function overview(){if(state.mode==='walk')exitWalk(false);flyTo(getOverviewPosition(),overviewTarget);$('sceneLabel').textContent='YERLEŞKE GENEL GÖRÜNÜMÜ'}
function isMobileTop(){return innerHeight<500?56:82}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');document.body.classList.add('showing-toast');clearTimeout(toast.timer);toast.timer=setTimeout(()=>{$('toast').classList.remove('visible');document.body.classList.remove('showing-toast')},3800)}
function satellite(on){if(state.mode==='walk')exitWalk(false);state.sat=on;satPlane.visible=on;traceGroup.visible=on;terrain.visible=!on;model.visible=!on;sports.visible=!on;foliage.visible=!on&&state.trees;zoneGroup.visible=!on&&state.zones;$('satNotice').classList.toggle('hidden',!on);$('modelBtn').classList.toggle('selected',!on);$('satBtn').classList.toggle('selected',on);$('modelBtn').setAttribute('aria-pressed',!on);$('satBtn').setAttribute('aria-pressed',on);labelData.forEach(l=>{if(l.id){const s=SCHOOLS.find(s=>s.id===l.id);l.point=P(...s.p,on?3:s.height+8)}});if(on){const t=P(1070,690);flyTo(t.clone().add(new THREE.Vector3(0,630,80)),t)}else overview()}
$('modelBtn').onclick=()=>satellite(false);$('satBtn').onclick=()=>satellite(true);$('resetBtn').onclick=overview;document.querySelector('.brand').onclick=e=>{e.preventDefault();overview()};$('walkBtn').onclick=()=>enterWalk(state.selected);$('exitWalk').onclick=()=>exitWalk();$('layersBtn').onclick=()=>$('layerPanel').classList.toggle('hidden');$('treesToggle').onchange=e=>{state.trees=e.target.checked;foliage.visible=state.trees&&!state.sat};$('labelsToggle').onchange=e=>{state.labels=e.target.checked;$('labels').style.display=state.labels?'':'none'};$('zonesToggle').onchange=e=>{state.zones=e.target.checked;zoneGroup.visible=state.zones&&!state.sat};$('shadowToggle').onchange=e=>{state.shadows=e.target.checked;renderer.shadowMap.enabled=state.shadows;scene.traverse(o=>{if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.needsUpdate=true)}})};const sunHour=()=>5.5+$('sunRange').value/100*14,showSunTime=()=>{const h=sunHour();$('sunTime').textContent=String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0')};$('sunRange').oninput=()=>{setSun(sunHour(),false);showSunTime()};$('sunRange').onchange=()=>setSun(sunHour());showSunTime();$('qualitySelect').value=QUALITY.high?'high':'balanced';$('qualitySelect').onchange=e=>{applyQuality(e.target.value==='high');toast(QUALITY.high?'Yüksek kalite: keskin gölgeler, yüksek çözünürlük, tam ağaç dokusu.':'Performans: daha hafif gölge ve çözünürlük, daha akıcı gezinti.')};$('zoomIn').onclick=()=>{const d=camera.position.clone().sub(controls.target);flyTo(controls.target.clone().add(d.multiplyScalar(.76)),controls.target,400)};$('zoomOut').onclick=()=>{const d=camera.position.clone().sub(controls.target);flyTo(controls.target.clone().add(d.multiplyScalar(1.28)),controls.target,400)};$('mapToggle').onclick=()=>$('miniMap').classList.toggle('hidden');$('mobileSchools').onclick=()=>$('sidebar').classList.toggle('mobile-open');$('fullscreenBtn').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>toast('Bu tarayıcıda tam ekran kullanılamıyor.'))};$('sourcesBtn').onclick=()=>{if(state.mode==='walk'&&document.pointerLockElement)document.exitPointerLock();$('sourcesModal').showModal()};document.querySelector('.close-modal').onclick=()=>$('sourcesModal').close();$('sourcesModal').onclick=e=>{if(e.target===$('sourcesModal')){const r=$('sourcesModal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('sourcesModal').close()}};
// First-person walk with drag look, optional pointer lock, keyboard and touch joystick.
const touchControls=()=>matchMedia('(any-pointer:coarse)').matches||compact();let yaw=0,pitch=0,walkTime=0,drag=null,joystick={x:0,y:0};const keys=new Set(),up=new THREE.Vector3(0,1,0);
function orientAt(target){const d=target.clone().sub(camera.position);yaw=Math.atan2(-d.x,-d.z);pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));updateWalkRotation()}
function updateWalkRotation(){camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0)}
function safePosition(p){if(!blocked(p.x,p.z,1.2)&&isCampusPoint(...pix(p)))return p;for(let r=3;r<35;r+=3)for(let a=0;a<Math.PI*2;a+=.4){const v=p.clone().add(new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*r));if(!blocked(v.x,v.z,1.2)&&isCampusPoint(...pix(v)))return v}return P(1020,730,EYE)}
function setProjection(){controls.maxDistance=compact()?3000:1600;camera.clearViewOffset();if(state.mode==='orbit'&&!compact()){const shift=innerWidth<1000?115:145;camera.setViewOffset(innerWidth,innerHeight,-shift,0,innerWidth,innerHeight)}camera.updateProjectionMatrix()}
function enterWalk(id){const s=SCHOOLS.find(s=>s.id===id)||SCHOOLS[0];if(state.sat){state.sat=false;satPlane.visible=false;traceGroup.visible=false;terrain.visible=true;model.visible=true;sports.visible=true;foliage.visible=state.trees;$('satNotice').classList.add('hidden');$('satBtn').classList.remove('selected');$('modelBtn').classList.add('selected');$('modelBtn').setAttribute('aria-pressed','true');$('satBtn').setAttribute('aria-pressed','false')}$('layerPanel').classList.add('hidden');flight=null;$('viewport').dataset.cameraMoving='false';controls.enabled=false;state.mode='walk';clouds.visible=true;scene.fog.density=.0006;camera.fov=62;vel.set(0,0);setProjection();const poi=AMENITIES.find(a=>a.id===state.poi);camera.position.copy(safePosition(P(...(poi?poi.walk:s.walk),EYE)));orientAt(P(...(poi?poi.p:s.look),poi&&(poi.id==='beach'||poi.id==='ofl-sign')?1.5:4));document.body.classList.add('walking');$('walkHud').classList.remove('hidden');keys.clear();$('lookHelpText').textContent=touchControls()?'Soldaki çubukla yürü · Ekranı sürükleyerek etrafına bak':'Tıkla: FPS fare kontrolü · Kilit yoksa sürükle';toast(touchControls()?'Soldaki çubukla yürü. Ekranı sürükleyerek etrafına bak.':'WASD: yürü · Shift: hızlan · Tıkla: FPS fare kontrolü · Esc: çık');}
function exitWalk(go=true){if(state.mode!=='walk')return;state.mode='orbit';touchRun=false;runBtn.classList.remove('on');runBtn.setAttribute('aria-pressed','false');clouds.visible=false;scene.fog.density=.0001;vel.set(0,0);keys.clear();joystick={x:0,y:0};camera.fov=43;setProjection();if(document.pointerLockElement)document.exitPointerLock();document.body.classList.remove('walking');$('walkHud').classList.add('hidden');controls.target.copy(camera.position.clone().add(new THREE.Vector3(0,0,-15).applyAxisAngle(up,yaw)));controls.target.y=0;controls.enabled=true;if(go)overview()}
let hadPointerLock=false;document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===renderer.domElement;if(hadPointerLock&&!locked&&state.mode==='walk')exitWalk();hadPointerLock=locked});renderer.domElement.addEventListener('pointercancel',()=>drag=null);
renderer.domElement.addEventListener('pointerdown',e=>{if(state.mode!=='walk')return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener('pointermove',e=>{if(state.mode!=='walk')return;let dx=0,dy=0;if(document.pointerLockElement){dx=e.movementX;dy=e.movementY}else if(drag&&e.pointerId===drag.id){dx=e.clientX-drag.x;dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY}else return;yaw-=dx*.003;pitch=THREE.MathUtils.clamp(pitch-dy*.003,-1.3,1.3);updateWalkRotation()});
renderer.domElement.addEventListener('pointerup',()=>{if(state.mode==='walk'&&matchMedia('(pointer:fine)').matches&&!document.pointerLockElement){try{renderer.domElement.requestPointerLock?.()?.catch?.(()=>{})}catch{}}drag=null});renderer.domElement.addEventListener('dblclick',e=>{if(state.mode==='walk'){renderer.domElement.requestPointerLock?.()?.catch?.(()=>{});return}const mouse=new THREE.Vector2(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);const ray=new THREE.Raycaster();ray.setFromCamera(mouse,camera);const hit=ray.intersectObjects(schoolMeshes)[0];if(hit)selectSchool(hit.object.userData.school,true)});
window.addEventListener('keydown',e=>{if($('sourcesModal').open)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' '].includes(k)){keys.add(k);if(state.mode==='walk')e.preventDefault()}if(e.repeat)return;if(k==='escape'){if(state.mode==='walk')exitWalk();else $('layerPanel').classList.add('hidden')}if(k==='r')overview();if(k==='m'&&state.mode==='orbit')satellite(!state.sat);if(k==='enter'&&state.mode==='orbit')enterWalk(state.selected)});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();joystick={x:0,y:0};drag=null;if(joyPointer!==null){joyPointer=null;joy.firstElementChild.style.transform=''}});
let touchRun=false;const runBtn=$('runBtn');runBtn.onclick=()=>{touchRun=!touchRun;runBtn.classList.toggle('on',touchRun);runBtn.setAttribute('aria-pressed',touchRun)};
const joy=$('touchJoystick');let joyPointer=null;joy.onpointerdown=e=>{e.preventDefault();joyPointer=e.pointerId;try{joy.setPointerCapture(e.pointerId)}catch{}moveJoy(e)};joy.onpointermove=e=>{if(joyPointer===e.pointerId)moveJoy(e)};function moveJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.hypot(dx,dy),f=Math.min(1,32/(len||1));joystick={x:dx*f/32,y:dy*f/32};joy.firstElementChild.style.transform=`translate(${dx*f}px,${dy*f}px)`}joy.onpointerup=joy.onpointercancel=()=>{joyPointer=null;joystick={x:0,y:0};joy.firstElementChild.style.transform=''};
// Mini map uses the same pixel coordinates as the scene. Clicks are reversible teleports.
const mc=$('mapCanvas'),ctx=mc.getContext('2d'),mapBounds={x:620,y:220,w:800,h:730};function mapP(x,y){return [(x-mapBounds.x)/mapBounds.w*520,(y-mapBounds.y)/mapBounds.h*360]}
function drawMap(){ctx.fillStyle='#e6e8d8';ctx.fillRect(0,0,520,360);ctx.lineCap='round';for(const r of visibleRoadSegments){ctx.beginPath();r.p.forEach(([x,y],i)=>{const p=mapP(x,y);i?ctx.lineTo(...p):ctx.moveTo(...p)});ctx.strokeStyle=r.main?'#aeb7a0':'#b8c2a7';ctx.lineWidth=r.main?3:1.5;ctx.stroke()}for(const s of SCHOOLS){const [x,y]=mapP(...s.p);ctx.save();ctx.translate(x,y);ctx.rotate(rad(s.angle));ctx.fillStyle=s.id===state.selected?'#55784a':s.color;ctx.fillRect(-s.size[0]/mapBounds.w*260,-s.size[1]/mapBounds.h*180,s.size[0]/mapBounds.w*520,s.size[1]/mapBounds.h*360);ctx.restore()}ctx.strokeStyle='#b98065';ctx.lineWidth=3;ctx.beginPath();const tr=mapP(922,424);ctx.ellipse(tr[0],tr[1],58,24,rad(24),0,Math.PI*2);ctx.stroke();const v=state.mode==='walk'?camera.position:controls.target;const p=mapP(...pix(v));ctx.fillStyle='#f7fbe8';ctx.beginPath();ctx.arc(...p,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#426c3e';ctx.beginPath();ctx.arc(...p,4,0,Math.PI*2);ctx.fill();if(state.mode==='walk'){ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(p[0]-Math.sin(yaw)*15,p[1]-Math.cos(yaw)*15);ctx.strokeStyle='#426c3e';ctx.lineWidth=2;ctx.stroke()}}
mc.onclick=e=>{const r=mc.getBoundingClientRect(),px=mapBounds.x+(e.clientX-r.left)/r.width*mapBounds.w,py=mapBounds.y+(e.clientY-r.top)/r.height*mapBounds.h;if(!isCampusPoint(px,py)){toast('Kampüs sınırları içindeki bir noktayı seç.');return}if(state.mode==='walk')camera.position.copy(safePosition(P(px,py,EYE)));else{const v=P(px,py);flyTo(v.clone().add(new THREE.Vector3(50,100,130)),v);toast('Haritada seçilen bölüme yaklaşılıyor.')}};
function groundLift(x,z){for(const s of stepZones){const dx=x-s.x,dz=z-s.z,lx=dx*Math.cos(s.angle)-dz*Math.sin(s.angle),lz=dx*Math.sin(s.angle)+dz*Math.cos(s.angle),k=Math.ceil(Math.max(Math.abs(lx)-s.w/2,-s.d/2-lz,0)/s.tread-1e-6);if(k<s.steps)return s.h-k*s.rise}return 0}
let lift=0;const vel=new THREE.Vector2();
function walk(dt){lift=THREE.MathUtils.lerp(lift,groundLift(camera.position.x,camera.position.z),Math.min(1,dt*12));let forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-joystick.y;let side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joystick.x;const len=Math.hypot(forward,side);if(len>1){forward/=len;side/=len}
 // Ease into and out of motion instead of snapping to full speed.
 const run=keys.has('shift')||touchRun,speed=run?5.8:2.2,tx=(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*speed,tz=(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*speed,ease=1-Math.exp(-dt*(len>0?8:11));vel.x+=(tx-vel.x)*ease;vel.y+=(tz-vel.y)*ease;
 if(vel.lengthSq()>1e-4){const nextX=new THREE.Vector3(camera.position.x+vel.x*dt,0,camera.position.z);if(isCampusPoint(...pix(nextX))&&!blocked(nextX.x,nextX.z,.27))camera.position.x=nextX.x;else vel.x=0;const nextZ=new THREE.Vector3(camera.position.x,0,camera.position.z+vel.y*dt);if(isCampusPoint(...pix(nextZ))&&!blocked(nextZ.x,nextZ.z,.27))camera.position.z=nextZ.z;else vel.y=0}
 const sp=vel.length();if(sp>.2)walkTime+=dt*(6+sp*2.6);camera.position.y=THREE.MathUtils.lerp(camera.position.y,EYE+lift+Math.sin(walkTime)*.02*Math.min(1,sp/2.2),Math.min(1,dt*18));
 const fov=62+(run&&sp>3.5?5:0);if(Math.abs(camera.fov-fov)>.05){camera.fov=THREE.MathUtils.lerp(camera.fov,fov,Math.min(1,dt*6));camera.updateProjectionMatrix()}
 updateWalkRotation();let nearest=null,d=Infinity;SCHOOLS.forEach(s=>{const dd=P(...s.p).distanceTo(new THREE.Vector3(camera.position.x,0,camera.position.z));if(dd<d){d=dd;nearest=s}});if(d<65){$('nearby').innerHTML=`${nearest.name}<small>${d<30?'Okul bahçesindesin':'Yakınındaki okul'} · Dış mekân keşfi</small>`;$('nearby').classList.remove('hidden')}else $('nearby').classList.add('hidden');let nearPoi=null,pd=Infinity;AMENITIES.forEach(a=>{const dd=P(...a.p).distanceTo(new THREE.Vector3(camera.position.x,0,camera.position.z));if(dd<pd){pd=dd;nearPoi=a}});if(pd<24){$('nearby').innerHTML=nearPoi.name+'<small>Kampüs dış mekânı</small>';$('nearby').classList.remove('hidden')}}
let last=performance.now(),frames=0,rateStart=performance.now(),rateFrames=0;function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;rateFrames++;if(now-rateStart>1200){$('fpsReadout').textContent='Görüntü hızı: '+Math.round(rateFrames*1000/(now-rateStart))+' kare/sn';rateStart=now;rateFrames=0}if(flight){const f=flight,t=Math.min(1,(now-f.start)/f.duration),k=t*t*(3-2*t);camera.position.lerpVectors(f.from,f.to,k);controls.target.lerpVectors(f.fromTarget,f.target,k);camera.lookAt(controls.target);if(t===1){flight=null;$('viewport').dataset.cameraMoving='false';controls.enabled=state.mode==='orbit'}}else if(state.mode==='walk')walk(dt);else controls.update();
 if(state.mode==='walk')fitShadow(camera.position,QUALITY.walkShadow);else fitShadow(controls.target,Math.min(640,Math.max(160,Math.ceil(camera.position.distanceTo(controls.target)*.8/40)*40)));
 if(state.mode==='orbit'){const dir=camera.position.clone().sub(controls.target);$('compassArrow').style.transform=`rotate(${Math.atan2(dir.x,dir.z)*180/Math.PI}deg)`;const rects=[];for(const l of labelData){const v=l.point.clone().project(camera),x=(v.x*.5+.5)*innerWidth,y=(-v.y*.5+.5)*innerHeight;let vis=v.z<1&&v.z>-1&&x>0&&x<innerWidth&&y>(isMobileTop())&&y<innerHeight-60&&camera.position.distanceTo(l.point)<(compact()?3600:1800);const isMobile=compact();if(vis&&isMobile&&(x<85||x>innerWidth-85)&&l.id!==state.selected)vis=false;if(vis&&!isMobile&&x<(innerWidth>=1500?345:innerWidth<1000?285:327))vis=false;if(vis){const overlap=rects.some(r=>Math.abs(r.x-x)<95&&Math.abs(r.y-y)<24);if(overlap&&l.id!==state.selected)vis=false;else rects.push({x,y})}l.el.style.display=vis?'':'none';l.el.style.left=x+'px';l.el.style.top=y+'px'}}if(frames++%10===0)drawMap();renderer.render(scene,camera)}
function applyQuality(high){QUALITY.high=high;QUALITY.walkShadow=high?72:110;try{localStorage.setItem('osmaniye-quality',high?'high':'balanced')}catch{}
 renderer.setPixelRatio(Math.min(devicePixelRatio,high?2:1.25));const n=high?4096:1536;sun.shadow.mapSize.set(n,n);sun.shadow.radius=high?2.5:1.5;renderer.shadowMap.type=high?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}SUN.half=0;
 const aniso=high?renderer.capabilities.getMaxAnisotropy():4;scene.traverse(o=>{if(o.isInstancedMesh&&o.material&&o.material.alphaTest>0&&o.userData.leafCards)o.visible=high;const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms){if(m.map){m.map.anisotropy=aniso;m.map.needsUpdate=true}m.needsUpdate=true}});renderer.setSize(innerWidth,innerHeight)}
applyQuality(QUALITY.high);
window.addEventListener('resize',()=>{camera.aspect=innerHeight>0?innerWidth/innerHeight:1.6;setProjection();renderer.setSize(innerWidth,innerHeight)});
if(compact())$('miniMap').classList.add('hidden');
$('viewport').dataset.cameraMoving='false';setProjection();selectSchool('tobb');camera.position.copy(getOverviewPosition());controls.target.copy(overviewTarget);camera.lookAt(overviewTarget);$('sceneLabel').textContent='YERLEŞKE GENEL GÖRÜNÜMÜ';requestAnimationFrame(animate);setTimeout(()=>{$('loader').style.opacity=0;setTimeout(()=>$('loader').remove(),550)},500);
function standAt(from,to,eye=EYE,targetH=3){if(state.mode!=='walk')enterWalk(state.selected);vel.set(0,0);camera.position.copy(P(from[0],from[1],eye));lift=groundLift(camera.position.x,camera.position.z);camera.position.y=eye+lift;orientAt(P(to[0],to[1],targetH))}
window.__campus={THREE,sun,layers:{model,foliage,terrain,sports,zoneGroup},standAt,groundLift,fitShadow,setSun,stepZones,trees:treePositions,state,camera,controls,renderer,scene,colliders,schools:SCHOOLS,enterWalk,exitWalk,selectSchool,overview,blocked,pix,P,stats:()=>({drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,trees:treePositions.length})};
