import * as THREE from './assets/three.module.js';
// Surface detail and trees. Every surface texture is generated locally on a canvas; the only image
// assets used here are the CC0 Poly Haven pine twig and bark.
let sd=731;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
function canvas(size=512){const c=document.createElement('canvas');c.width=c.height=size;return c}
// Detail maps stay linear so that mid-grey (128) is exactly 0.5; colour maps pass srgb=true.
function texture(c,srgb=false){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t}
// Detail maps are centred on mid-grey: the shader multiplies the material colour by 2 x texel, so the
// colours chosen in app.js keep their average value and only gain variation.
function noise(c,base,spread){const x=c.getContext('2d'),im=x.createImageData(c.width,c.height);for(let i=0;i<im.data.length;i+=4){const n=(rnd()-.5)*spread;im.data[i]=base[0]+n;im.data[i+1]=base[1]+n;im.data[i+2]=base[2]+n;im.data[i+3]=255}x.putImageData(im,0,0);return c}
// Soft stains drawn nine times so they wrap across the tile edges.
function blotches(x,S,count,rMin,rMax,alpha,dark='40,38,34',light='255,255,250'){for(let i=0;i<count;i++){const cx=rnd()*S,cy=rnd()*S,r=rMin+rnd()*(rMax-rMin),col=rnd()<.6?dark:light,a=alpha*(.4+rnd()*.6);for(const ox of [-S,0,S])for(const oy of [-S,0,S]){if(cx+ox+r<0||cx+ox-r>S||cy+oy+r<0||cy+oy-r>S)continue;const g=x.createRadialGradient(cx+ox,cy+oy,0,cx+ox,cy+oy,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(cx+ox-r,cy+oy-r,2*r,2*r)}}}
function cracks(x,S,count,alpha){for(let k=0;k<count;k++){let px=rnd()*S,py=rnd()*S,a=rnd()*6.28;x.strokeStyle=`rgba(38,36,32,${alpha})`;x.lineWidth=.8+rnd()*.8;x.beginPath();x.moveTo(px,py);for(let i=0;i<30+rnd()*50;i++){a+=(rnd()-.5)*.9;px+=Math.cos(a)*6;py+=Math.sin(a)*6;x.lineTo(px,py)}x.stroke()}}
function specks(x,S,count,colours,max=1.4){for(let i=0;i<count;i++){x.fillStyle=colours[Math.floor(rnd()*colours.length)];const r=.4+rnd()*max;x.fillRect(rnd()*S,rnd()*S,r,r)}}
// Cast concrete yard: one tile is 8 m with a 4 m slab joint grid, stains, aggregate and a few hairline cracks.
const concrete=(()=>{const S=1024,c=noise(canvas(S),[128,128,126],15),x=c.getContext('2d');blotches(x,S,70,60,230,.085);blotches(x,S,160,8,40,.07);specks(x,S,9000,['rgba(60,58,52,.28)','rgba(235,232,222,.25)','rgba(96,90,78,.22)']);cracks(x,S,5,.3);
 for(const v of [0,S/2]){x.fillStyle='rgba(52,50,45,.62)';x.fillRect(v,0,3,S);x.fillRect(0,v,S,3);x.fillStyle='rgba(255,255,248,.13)';x.fillRect(v+3,0,2,S);x.fillRect(0,v+3,S,2)}return texture(c)})();
// Asphalt: one tile is 4 m of dark binder with pale aggregate, worn patches and cracks.
const asphalt=(()=>{const S=512,c=noise(canvas(S),[128,128,130],50),x=c.getContext('2d');blotches(x,S,40,30,140,.1);specks(x,S,5200,['rgba(230,228,220,.5)','rgba(200,196,186,.4)','rgba(30,30,32,.4)'],1.8);cracks(x,S,7,.5);return texture(c)})();
// Lawn: one tile is 3 m; blades in several greens and yellows plus worn and lush patches.
const grass=(()=>{const S=512,c=noise(canvas(S),[124,132,108],42),x=c.getContext('2d');blotches(x,S,36,30,120,.16,'70,84,38','196,190,120');const cols=['rgba(74,104,44,.55)','rgba(150,170,92,.5)','rgba(104,134,60,.55)','rgba(188,182,112,.35)','rgba(56,86,40,.5)'];for(let i=0;i<26000;i++){const px=rnd()*S,py=rnd()*S;x.strokeStyle=cols[Math.floor(rnd()*cols.length)];x.lineWidth=.5+rnd()*.9;x.beginPath();x.moveTo(px,py);x.lineTo(px+(rnd()-.5)*5,py-2-rnd()*7);x.stroke()}return texture(c)})();
// Small precast kerb/step concrete.
const paving=(()=>{const S=512,c=noise(canvas(S),[128,128,126],20),x=c.getContext('2d');blotches(x,S,50,20,90,.08);specks(x,S,4000,['rgba(60,58,52,.3)','rgba(236,232,222,.3)']);return texture(c)})();
// Clay pavers in a running bond for the service court.
const pavers=(()=>{const S=512,c=noise(canvas(S),[128,126,124],18),x=c.getContext('2d');for(let row=0;row<16;row++)for(let col=-1;col<9;col++){const px=col*64+(row%2)*32,py=row*32,n=Math.floor((rnd()-.5)*46);x.fillStyle=`rgba(${128+n},${122+n*.8},${116+n*.7},.75)`;x.fillRect(px+1,py+1,62,30);x.strokeStyle='rgba(58,52,46,.6)';x.lineWidth=1.4;x.strokeRect(px+.7,py+.7,62.6,30.6)}blotches(x,S,24,30,110,.08);return texture(c)})();
const plaster=(()=>{const S=256,c=noise(canvas(S),[128,128,128],13),x=c.getContext('2d');blotches(x,S,26,14,70,.05);return texture(c)})();
// Interlocking clay roof tiles: courses with a shadow line and rounded pans.
const roof=(()=>{const S=512,c=noise(canvas(S),[128,124,120],14),x=c.getContext('2d');for(let y=0;y<S;y+=32)for(let col=0;col<S;col+=16){const n=(rnd()-.5)*40,g=x.createLinearGradient(col,0,col+16,0);g.addColorStop(0,`rgba(${70+n},${62+n},${56+n},.85)`);g.addColorStop(.3,`rgba(${172+n},${160+n},${150+n},.85)`);g.addColorStop(.75,`rgba(${136+n},${126+n},${118+n},.85)`);g.addColorStop(1,`rgba(${62+n},${56+n},${50+n},.85)`);x.fillStyle=g;x.fillRect(col,y,16,32);x.fillStyle='rgba(40,34,30,.55)';x.fillRect(col,y+29,16,3)}blotches(x,S,26,24,100,.1);return texture(c)})();
const sand=(()=>{const S=512,c=noise(canvas(S),[128,128,126],40),x=c.getContext('2d');blotches(x,S,50,14,70,.1);specks(x,S,3000,['rgba(70,62,48,.3)','rgba(245,240,224,.35)']);return texture(c)})();
// Dry earth gets aggregate, faint compacted traces and low-contrast mottling rather than slab joints.
// The detail map stays neutral: the region's colour is read separately from the satellite samples.
const earth=(()=>{const S=512,c=noise(canvas(S),[128,128,128],34),x=c.getContext('2d');blotches(x,S,95,12,85,.075,'65,65,65','205,205,205');specks(x,S,11000,['rgba(35,35,35,.24)','rgba(235,235,235,.25)','rgba(120,120,120,.3)'],1.35);cracks(x,S,3,.14);return texture(c)})();
// World-space triplanar detail: no UVs are needed, so it works on batched boxes and extruded shapes alike.
function worldMap(material,map,scale,gain=2,macro=.5,strength=.85){material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,{surfaceMap:{value:map},surfaceScale:{value:scale},surfaceGain:{value:gain},surfaceMacro:{value:macro},surfaceStrength:{value:strength}});shader.vertexShader='varying vec3 vSurfacePos;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec4 swp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nswp=instanceMatrix*swp;\n#endif\nvSurfacePos=(modelMatrix*swp).xyz;\n#include <project_vertex>`);shader.fragmentShader='varying vec3 vSurfacePos; uniform sampler2D surfaceMap; uniform float surfaceScale; uniform float surfaceGain; uniform float surfaceMacro; uniform float surfaceStrength;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nvec3 sn=abs(normalize(cross(dFdx(vSurfacePos),dFdy(vSurfacePos))));sn=pow(sn,vec3(6.0));sn/=max(sn.x+sn.y+sn.z,0.001);vec3 sp=vSurfacePos*surfaceScale;vec3 surf=texture2D(surfaceMap,sp.yz).rgb*sn.x+texture2D(surfaceMap,sp.xz).rgb*sn.y+texture2D(surfaceMap,sp.xy).rgb*sn.z;float big=texture2D(surfaceMap,vSurfacePos.xz*surfaceScale*0.0713+0.31).g*2.0;diffuseColor.rgb*=mix(vec3(1.0),surf*surfaceGain,surfaceStrength)*mix(1.0,big,surfaceMacro);`)};material.customProgramCacheKey=()=>'world-detail-v2';material.needsUpdate=true;return material;}
const GLASS=['#718e92','#526d6d','#758c8c','#49686a','#698281','#536f70','#5b8587','#718789'];
const ASPHALT=['#bdb59a','#85898a','#9a9c98','#989e91','#b3b5a3'];
const CONCRETE=['#c8c6af','#c6c8aa','#c9c6ab','#d9d7c1'];
const KERB=['#dfdecb','#c2c1ac','#c4c6ba','#b9b8a6','#d2d0bf','#b4302a','#ece9dc'];
const GRASS=['#779457','#47774a','#60855a','#7f9561','#80965e','#9ca372','#adb58a','#718b4c','#789452','#758e50','#4e7753','#718749','#38645b'];
const ROOF=['#986d59','#967b67','#b66452','#aa6351','#9c6e58','#b65b4d','#b35f52','#bc6656','#b96151','#b35c4d','#b45b50','#aa5d4f','#b46b50'];
export function applyRealism(materials){for(const m of materials){if(!m.isMeshStandardMaterial||!m.color)continue;const hex='#'+m.color.getHexString();
 if(m.userData.groundKind){m.roughness=1;const k=m.userData.groundKind;if(k==='earth'||k==='dry-grass-earth')worldMap(m,earth,.42,2,.14,.82);else worldMap(m,k==='paving'?pavers:concrete,k==='paving'?.625:.125,2,.16,.75);continue}
 if(GLASS.includes(hex)){m.roughness=.16;m.metalness=.45;m.envMapIntensity=2.4;continue}
 if(ASPHALT.includes(hex))worldMap(m,asphalt,.25,2,.45);else if(CONCRETE.includes(hex))worldMap(m,concrete,.125,2,.4);else if(KERB.includes(hex))worldMap(m,paving,.6,2,.3);else if(hex==='#d6bba6'||hex==='#b86a55')worldMap(m,pavers,.625,2,.35);else if(hex==='#c5c4a4')worldMap(m,paving,.11,2,.7,.6);
 else if(GRASS.includes(hex)){m.roughness=1;worldMap(m,grass,.333,2,.6)}else if(ROOF.includes(hex))worldMap(m,roof,.32,2,.35,.8);else if(hex==='#d6c39a')worldMap(m,sand,1.1,2,.3);
 else if(m.color.r>.4&&m.color.g>.35&&!m.transparent)worldMap(m,plaster,.7,2,.25,.7)}}
// ---------------------------------------------------------------------------------------------
// Trees. The school's court and garden photographs show tall stone pines (fıstık çamı): a bare,
// slightly leaning trunk and a broad umbrella crown. Positions come from app.js (green areas only);
// individual height, lean and crown shape are illustrative.
function crownGeometry(detail){const g=new THREE.IcosahedronGeometry(1,detail),pos=g.attributes.position,col=new Float32Array(pos.count*3),nor=g.attributes.normal,v=new THREE.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).normalize();const r=1+.2*Math.sin(v.x*5.1+1.3)*Math.sin(v.y*4.3+.7)+.13*Math.sin(v.z*7+v.x*3);nor.setXYZ(i,v.x,v.y,v.z);const shade=(.3+.7*THREE.MathUtils.smoothstep(v.y,-.8,.6))*(.86+.2*Math.sin(v.x*9+v.z*7)*Math.sin(v.y*8+1));col[i*3]=col[i*3+1]=col[i*3+2]=shade;pos.setXYZ(i,v.x*r,v.y*r,v.z*r)}
 g.setAttribute('color',new THREE.BufferAttribute(col,3));return g}
function foliageTexture(){const S=256,c=noise(canvas(S),[224,230,212],44),x=c.getContext('2d');for(let i=0;i<5200;i++){const px=rnd()*S,py=rnd()*S,a=rnd()*6.28,l=3+rnd()*7;x.strokeStyle=['rgba(120,150,100,.5)','rgba(255,255,236,.5)','rgba(150,176,120,.5)','rgba(84,112,76,.45)'][Math.floor(rnd()*4)];x.lineWidth=.6+rnd()*.7;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}const t=texture(c,true);t.repeat.set(3,2);return t}
export function realisticTrees(group,positions,P){
 group.clear();const loader=new THREE.TextureLoader(),realBark=loader.load('assets/pine-bark_diff.jpg');realBark.colorSpace=THREE.SRGBColorSpace;realBark.wrapS=realBark.wrapT=THREE.RepeatWrapping;
 // Needle tuft card: a fan of the Poly Haven twig, composed once the image has loaded.
 const tc=canvas(512),tuft=new THREE.CanvasTexture(tc);tuft.colorSpace=THREE.SRGBColorSpace;tuft.anisotropy=4;
 const img=new Image();img.onload=()=>{const x=tc.getContext('2d');x.clearRect(0,0,512,512);for(let k=0;k<13;k++){x.save();x.translate(256,306);x.rotate((k/12-.5)*Math.PI*1.55+(k%2?.07:-.05));const s=.5+((k*37)%10)*.012;x.scale(s,s);x.drawImage(img,-137,-456);x.restore()}tuft.needsUpdate=true};img.src='assets/pine-needles.png';
 const trunkGeo=new THREE.CylinderGeometry(.6,1,1,9,1);trunkGeo.translate(0,.5,0);
 const trunkMat=worldMap(new THREE.MeshStandardMaterial({color:'#a89c88',roughness:1}),realBark,.55,2.5,.2,1);
 const crownMat=new THREE.MeshStandardMaterial({vertexColors:true,map:foliageTexture(),roughness:1,emissive:'#1b2a12',emissiveIntensity:.35});
 const cardMat=new THREE.MeshStandardMaterial({map:tuft,alphaTest:.33,side:THREE.DoubleSide,roughness:.95,emissive:'#20301a',emissiveIntensity:.3});cardMat.shadowSide=THREE.DoubleSide;
 const Y=new THREE.Vector3(0,1,0),limbs=[],puffs=[],domes=[],cards=[];
 const limb=(a,b,r)=>{const d=b.clone().sub(a),len=d.length();limbs.push({p:a.clone(),q:new THREE.Quaternion().setFromUnitVectors(Y,d.normalize()),s:[r,len,r]})};
 for(const [px,py,size=1,type=0] of positions){const base=P(px,py),la=rnd()*6.283;
  if(type===0){
   const H=(11+rnd()*4.5)*size,th=H*(.56+rnd()*.08),cr=(3.5+rnd()*1.7)*size,ct=cr*(.42+rnd()*.12),lean=(rnd()-.2)*.07*th,rb=(.21+rnd()*.08)*size;
   const top=new THREE.Vector3(base.x+Math.cos(la)*lean,th,base.z+Math.sin(la)*lean),C=top.clone().add(new THREE.Vector3(0,ct*.42,0)),tone=new THREE.Color().setHSL(.27+rnd()*.03,.42+rnd()*.1,.3+rnd()*.06);
   limb(new THREE.Vector3(base.x,0,base.z),top,rb);
   const n=4+Math.floor(rnd()*3);for(let k=0;k<n;k++){const a=la+k/n*6.283+rnd()*.5,rr=cr*(.42+rnd()*.3),from=new THREE.Vector3().lerpVectors(new THREE.Vector3(base.x,0,base.z),top,.74+rnd()*.2);limb(from,new THREE.Vector3(C.x+Math.cos(a)*rr,th+ct*(.18+rnd()*.2),C.z+Math.sin(a)*rr),rb*(.3+rnd()*.14))}
   domes.push({p:[C.x,C.y+ct*.18,C.z],s:[cr*.8,ct*.82,cr*.8],ry:rnd()*6,c:tone});
   const m=6+Math.floor(rnd()*2);for(let k=0;k<m;k++){const a=k/m*6.283+rnd()*.4,rr=cr*(.56+rnd()*.1),sr=cr*(.4+rnd()*.1);puffs.push({p:[C.x+Math.cos(a)*rr,C.y+(rnd()-.5)*ct*.28,C.z+Math.sin(a)*rr],s:[sr,ct*(.52+rnd()*.2),sr],ry:rnd()*6,c:tone.clone().offsetHSL((rnd()-.5)*.02,0,(rnd()-.5)*.05)})}
   for(let k=0;k<30;k++){const a=rnd()*6.283,up=-.35+rnd()*1.35,hr=Math.sqrt(Math.max(.05,1-Math.min(1,Math.abs(up))**2)),out=new THREE.Vector3(Math.cos(a)*hr,up*.8,Math.sin(a)*hr).normalize(),h=(2.1+rnd()*.9)*size,S=new THREE.Vector3(C.x+Math.cos(a)*hr*cr*1.04,C.y+up*ct*.95,C.z+Math.sin(a)*hr*cr*1.04);
    cards.push({p:S.addScaledVector(out,h*.2),q:new THREE.Quaternion().setFromUnitVectors(Y,out).multiply(new THREE.Quaternion().setFromAxisAngle(Y,rnd()*6.283)),s:[h*1.05,h,1],c:tone.clone().offsetHSL(0,.02,.2+rnd()*.1)})}
  }else{
   // Smaller broad-crowned garden tree.
   const H=(7.5+rnd()*2.6)*size,th=Math.max(3.3,H*(.46+rnd()*.06)),cr=(2.1+rnd()*.8)*size,rb=(.13+rnd()*.05)*size,top=new THREE.Vector3(base.x,th,base.z),C=new THREE.Vector3(base.x,th+cr*.72,base.z),tone=new THREE.Color().setHSL(.235+rnd()*.04,.4+rnd()*.1,.37+rnd()*.07);
   limb(new THREE.Vector3(base.x,0,base.z),top,rb);for(let k=0;k<4;k++){const a=la+k*1.571+rnd()*.5;limb(top.clone().setY(th*.9),new THREE.Vector3(C.x+Math.cos(a)*cr*.5,C.y-cr*.1,C.z+Math.sin(a)*cr*.5),rb*.42)}
   domes.push({p:[C.x,C.y+cr*.14,C.z],s:[cr*.86,cr*.84,cr*.86],ry:rnd()*6,c:tone});for(let k=0;k<6;k++){const a=k/7*6.283+rnd()*.4,sr=cr*(.46+rnd()*.14);puffs.push({p:[C.x+Math.cos(a)*cr*.5,C.y+(rnd()-.35)*cr*.4,C.z+Math.sin(a)*cr*.5],s:[sr,sr*(.8+rnd()*.25),sr],ry:rnd()*6,c:tone.clone().offsetHSL((rnd()-.5)*.02,0,(rnd()-.5)*.06)})}
  }
 }
 const dummy=new THREE.Object3D(),shadowed=m=>{m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;group.add(m);return m};
 const ti=shadowed(new THREE.InstancedMesh(trunkGeo,trunkMat,limbs.length));limbs.forEach((t,i)=>{dummy.position.copy(t.p);dummy.quaternion.copy(t.q);dummy.scale.set(...t.s);dummy.updateMatrix();ti.setMatrixAt(i,dummy.matrix)});
 for(const [list,detail] of [[puffs,1],[domes,2]]){const pi=shadowed(new THREE.InstancedMesh(crownGeometry(detail),crownMat,list.length));list.forEach((t,i)=>{dummy.position.set(...t.p);dummy.rotation.set(0,t.ry,0);dummy.scale.set(...t.s);dummy.updateMatrix();pi.setMatrixAt(i,dummy.matrix);pi.setColorAt(i,t.c)})}
 const ci=shadowed(new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),cardMat,cards.length));ci.userData.leafCards=true;cards.forEach((t,i)=>{dummy.position.copy(t.p);dummy.quaternion.copy(t.q);dummy.scale.set(...t.s);dummy.updateMatrix();ci.setMatrixAt(i,dummy.matrix);ci.setColorAt(i,t.c)});
 return {treeCount:positions.length,crownParts:puffs.length+domes.length,leafCards:cards.length};
}
export function createSandMaterial(){return worldMap(new THREE.MeshStandardMaterial({color:'#d6c39a',roughness:1}),sand,.9,2,.3)}
// Soft fair-weather cloud layer for the sky dome; purely atmospheric.
export function cloudLayer(){const S=1024,c=canvas(S),x=c.getContext('2d');x.clearRect(0,0,S,S);for(let k=0;k<26;k++){const cx=rnd()*S,cy=rnd()*S,n=7+Math.floor(rnd()*9),sp=40+rnd()*70;for(let i=0;i<n;i++){const px=cx+(rnd()-.5)*sp*2.6,py=cy+(rnd()-.5)*sp,r=22+rnd()*46;for(const ox of [-S,0,S])for(const oy of [-S,0,S]){const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,r);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.6,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(px+ox-r,py+oy-r,2*r,2*r)}}}
 const t=texture(c,true);t.repeat.set(3,3);const m=new THREE.Mesh(new THREE.PlaneGeometry(30000,30000),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.85,depthWrite:false,fog:true,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=1100;m.visible=false;m.renderOrder=-250;m.frustumCulled=false;return m}
