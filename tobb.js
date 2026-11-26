import * as THREE from './assets/three.module.js';
import { TOBB_FACADE as F, tobbEntranceOffset } from './campus-data.js';
// TOBB Osmaniye Fen Lisesi main block.
// Evidence: 2016 + 2022 wide facade photos (bay rhythm, colours, wall units, emblem, flag poles),
// 2025 entrance photo (granite porch, black columns, bordered sign, grey dado), Esri + Yandex roofs.
// Rear and end elevations are not covered by any source photo; they repeat the front rhythm as an
// approximation. Bay 1 is the EAST end, which is +x in this group's local frame; the front faces -z.
const WHITE='#eceeea',YELLOW='#e2b648',DADO='#8d9396',CORNER='#b4b8b6',PLINTH='#9a9c97',FRAME='#f4f5f0',SILL='#dcdcd4';
const GLASS=['#49686a','#49686a','#536f70','#698281'];
function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function entranceSign(){return canvasTexture(2048,297,(x,w,h)=>{x.fillStyle='#d2552c';x.fillRect(0,0,w,h);x.fillStyle='#f6f5f0';const b=20,r=46;x.beginPath();x.moveTo(b+r,b);x.arcTo(w-b,b,w-b,h-b,r);x.arcTo(w-b,h-b,b,h-b,r);x.arcTo(b,h-b,b,b,r);x.arcTo(b,b,w-b,b,r);x.fill();
 // Ministry-style round seal, drawn generically.
 x.strokeStyle='#b8322b';x.lineWidth=9;x.beginPath();x.arc(178,h/2,84,0,Math.PI*2);x.stroke();x.lineWidth=4;x.beginPath();x.arc(178,h/2,62,0,Math.PI*2);x.stroke();x.fillStyle='#b8322b';x.beginPath();x.arc(178,h/2,30,0,Math.PI*2);x.fill();
 x.fillStyle='#2b2f33';x.textBaseline='middle';x.textAlign='left';x.font='700 44px Arial';x.fillText('OSMANİYE',318,74);x.font='800 132px Arial';x.fillText('TOBB OSMANİYE FEN LİSESİ',312,182,w-380)})}
function emblem(){return canvasTexture(512,640,(x,w,h)=>{x.clearRect(0,0,w,h);x.beginPath();x.moveTo(40,70);x.quadraticCurveTo(w/2,10,w-40,70);x.lineTo(w-40,360);x.quadraticCurveTo(w-40,520,w/2,620);x.quadraticCurveTo(40,520,40,360);x.closePath();x.fillStyle='#23307c';x.fill();x.lineWidth=14;x.strokeStyle='#c7ccdf';x.stroke();
 x.fillStyle='#eef0f8';x.textAlign='center';x.font='700 58px Arial';x.fillText('Osmaniye',w/2,150);x.font='700 56px Arial';x.fillText('Fen Lisesi',w/2,500);
 x.strokeStyle='#eef0f8';x.lineWidth=7;for(let k=0;k<3;k++){x.save();x.translate(w/2,310);x.rotate(k*Math.PI/3);x.beginPath();x.ellipse(0,0,118,42,0,0,Math.PI*2);x.stroke();x.restore()}x.beginPath();x.arc(w/2,310,16,0,Math.PI*2);x.fill()})}
function poster(){return canvasTexture(256,512,(x,w,h)=>{x.fillStyle='#161d3f';x.fillRect(0,0,w,h);x.fillStyle='#d6b25a';x.fillRect(18,18,w-36,5);x.textAlign='center';x.font='700 19px Arial';x.fillText('TOBB OSMANİYE',w/2,54);x.fillText('FEN LİSESİ',w/2,78);const cols=['#c8a23f','#b9423a','#3f7fb5','#5c9a57','#8a5aa8'];for(let r=0;r<11;r++){x.fillStyle=cols[r%5];x.beginPath();x.arc(40,128+r*33,10,0,Math.PI*2);x.fill();x.fillStyle='rgba(235,235,245,.72)';x.fillRect(62,122+r*33,130+((r*37)%50),9)}x.fillStyle='#d6b25a';x.fillRect(18,h-26,w-36,5)})}
export function buildTobb(api,s){
 const {model,P,GEO,mat,mesh,inst,localBox,addCollider,colliders,schoolMeshes,hipRoof,stepZones}=api;
 const g=new THREE.Group();g.position.copy(P(...s.p));g.rotation.y=-THREE.MathUtils.degToRad(s.angle);model.add(g);
 const w=s.size[0]*GEO.scale-.9,d=s.size[1]*GEO.scale-.9,top=s.height,t=.14,y0=F.plinth,fh=F.floorH,sill=F.sill,ww=F.winW,wh=F.winH,m=F.cornerMargin,bw=(w-2*m)/F.bays;
 const world=(x,y,z)=>new THREE.Vector3(x,y,z).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position);
 const shell=mesh(new THREE.BoxGeometry(w-2*t,top-.02,d-2*t),mat('#cfd1cb'),g);shell.position.y=(top-.02)/2;shell.userData.school=s.id;schoolMeshes.push(shell);addCollider(g,w,d);
 localBox(g,0,y0/2,0,w+.1,y0,d+.1,PLINTH);
 // Each wall: the axis it runs along, the coordinate of its outer face and its outward sign.
 const walls={front:{axis:'x',face:-d/2,out:-1},back:{axis:'x',face:d/2,out:1},east:{axis:'z',face:w/2,out:1},west:{axis:'z',face:-w/2,out:-1}};
 // inset > 0 moves a part into the wall, inset < 0 leaves it proud of the painted face.
 const put=(W,a,y,inset,la,h,th,color)=>{const c=W.face-W.out*inset;if(W.axis==='x')localBox(g,a,y,c,la,h,th,color);else localBox(g,c,y,a,th,h,la,color)};
 const piece=(W,a0,a1,ya,yb,color)=>{if(a1-a0>.01&&yb-ya>.01)put(W,(a0+a1)/2,(ya+yb)/2,t/2,a1-a0,yb-ya,t,color)};
 const floorY=f=>y0+f*fh,floorTop=f=>f===F.floors-1?top:y0+(f+1)*fh;
 function windowAt(W,a,ys,o={}){
  if(o.louvre){put(W,a,ys+wh/2,t-.03,ww,wh,.04,'#c9ccc6');for(const sx of [-1,1])for(let k=0;k<11;k++)put(W,a+sx*ww/4,ys+.12+k*(wh-.24)/10,t-.085,ww/2-.13,.05,.045,FRAME)}
  else put(W,a,ys+wh/2,t-.03,ww,wh,.04,GLASS[o.tone||0]);
  for(const yy of [ys+.035,ys+wh-.035])put(W,a,yy,t-.075,ww,.07,.06,FRAME);for(const xx of [a-ww/2+.035,a+ww/2-.035])put(W,xx,ys+wh/2,t-.075,.07,wh,.06,FRAME);
  put(W,a,ys+wh/2,t-.075,.085,wh,.06,FRAME);if(!o.louvre)put(W,a,ys+.47,t-.075,ww,.05,.06,FRAME);
  put(W,a,ys-.03,.02,ww+.18,.06,.24,SILL);
  if(o.grille){for(let k=0;k<=5;k++)put(W,a-ww/2+.05+k*(ww-.1)/5,ys+wh/2,-.04,.026,wh+.08,.026,FRAME);for(let k=0;k<=5;k++)put(W,a,ys+k*wh/5,-.04,ww+.04,.026,.026,FRAME)}
 }
 // One painted bay of one storey: piers, spandrels and recessed windows cut around the openings.
 function bay(W,a0,a1,centres,f,color,o={}){const fy=floorY(f),ft=floorTop(f),ground=f===0,dado=fy+sill-.12;
  const span=(x0,x1,ya,yb)=>{if(ground&&ya<dado){piece(W,x0,x1,ya,Math.min(yb,dado),DADO);if(yb>dado)piece(W,x0,x1,dado,yb,color)}else piece(W,x0,x1,ya,yb,color)};
  const edges=[a0,...centres.flatMap(c=>[c-ww/2,c+ww/2]),a1];for(let i=0;i<edges.length;i+=2)span(edges[i],edges[i+1],fy,ft);
  centres.forEach((c,i)=>{span(c-ww/2,c+ww/2,fy,fy+sill);piece(W,c-ww/2,c+ww/2,fy+sill+wh,ft,color);windowAt(W,c,fy+sill,{grille:ground,louvre:o.louvre,tone:(o.seed+i*3+f*5)%GLASS.length})});
  if(f>0)put(W,(a0+a1)/2,fy,-.004,a1-a0,.04,.012,color===YELLOW?'#c79d38':'#d3d6d0');
 }
 const bayEast=b=>w/2-m-b*bw,ex=tobbEntranceOffset(w),door=F.door;
 for(const side of ['front','back']){const W=walls[side];piece(W,-w/2,-w/2+m,y0,top,CORNER);piece(W,w/2-m,w/2,y0,top,CORNER);
  for(let b=0;b<F.bays;b++){const xE=bayEast(b),xW=xE-bw,xc=(xE+xW)/2,color=b%2?YELLOW:WHITE,entry=side==='front'&&b===F.entranceBay-1;
   for(let f=0;f<F.floors;f++){
    if(entry&&f===0){const fy=floorY(0),ft=floorTop(0),dado=fy+sill-.12;for(const [x0,x1] of [[xW,xc-door.w/2],[xc+door.w/2,xE]]){piece(W,x0,x1,fy,dado,DADO);piece(W,x0,x1,dado,ft,color)}piece(W,xc-door.w/2,xc+door.w/2,fy+door.h,ft,color);continue}
    let centres=[xc-bw/4,xc+bw/4];if(side==='front'){if(F.noWindow.includes(`${b+1}-${f}-east`))centres=[xc-bw/4];if(F.noWindow.includes(`${b+1}-${f}-west`))centres=[xc+bw/4]}
    bay(W,xW,xE,centres,f,color,{louvre:entry&&f>0,seed:b*7+(side==='back'?2:0)});
   }
   // White PVC downpipes at alternate bay joints, as on the photographed front.
   if(b%2===1&&b<F.bays-1){put(W,xW,(y0+top)/2,-.07,.11,top-y0,.11,'#e9eae4');put(W,xW,top-.25,-.07,.2,.3,.16,'#e9eae4')}
  }
 }
 // End walls: no usable photograph, so two window columns per storey are an approximation.
 for(const side of ['east','west']){const W=walls[side];piece(W,-d/2,-d/2+m,y0,top,CORNER);piece(W,d/2-m,d/2,y0,top,CORNER);for(let f=0;f<F.floors;f++)bay(W,-d/2+m,d/2-m,[-d/5,d/5],f,WHITE,{seed:side==='east'?1:3})}
 // Wall-mounted split air-conditioner outdoor units.
 function ac(W,a,y){put(W,a,y,-.17,.82,.56,.3,'#e4e5df');put(W,a-.1,y,-.324,.44,.44,.012,'#a9aea9');put(W,a-.1,y,-.332,.12,.12,.012,'#7b8380');put(W,a+.3,y+.02,-.324,.14,.4,.012,'#cfd2cc');for(const dx of [-.3,.3])put(W,a+dx,y-.31,-.15,.035,.05,.3,'#c3c6c0')}
 for(const [b,f,frac,mode] of F.acFront)ac(walls.front,bayEast(b-1)-frac*bw,floorY(f)+sill+(mode==='b'?-.42:1.2));
 let sd=91;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
 for(let b=0;b<F.bays;b++)for(let f=0;f<F.floors;f++)if(rnd()<.36)ac(walls.back,bayEast(b)-(rnd()<.5?.5:.26)*bw,floorY(f)+sill+(rnd()<.5?-.42:1.2));
 // Low-pitch tiled hip roof with a boarded eave.
 const ov=.6,rw=w+2*ov,rd=d+2*ov;localBox(g,0,top+.06,0,rw,.12,rd,'#e3e1d6');
 for(const z of [-rd/2,rd/2])localBox(g,0,top+.13,z,rw+.08,.2,.08,'#5d4336');for(const x of [-rw/2,rw/2])localBox(g,x,top+.13,0,.08,.2,rd+.08,'#5d4336');
 const roof=mesh(hipRoof(rw,rd,2.6),mat(s.roof,{side:THREE.DoubleSide}),g);roof.position.y=top+.14;roof.userData.school=s.id;
 // School emblem between the upper storeys of the entrance bay, above its west window.
 {const e=mesh(new THREE.PlaneGeometry(1.16,1.45),new THREE.MeshStandardMaterial({map:emblem(),alphaTest:.5,roughness:.7}),g);e.castShadow=false;e.position.set(ex-bw/4,(floorY(1)+sill+wh+floorY(2)+sill)/2,-d/2-.02);e.rotation.y=Math.PI}
 // Small notice plate on the bay west of the entrance (content unreadable in the photos).
 put(walls.front,bayEast(4)-.28*bw,y0+2.25,-.015,1,.7,.03,'#f1f1ec');put(walls.front,bayEast(4)-.28*bw,y0+2.5,-.032,1,.16,.006,'#b8322b');
 // Entrance, 2025 state: polished grey granite porch with wrap-around steps, black granite columns,
 // flat canopy with a bordered sign fascia and a glazed aluminium doorway.
 const zf=-d/2,pf=y0,po=F.porch,ca=F.canopy;
 const granite=mat('#8f9294',{roughness:.3,metalness:.05}),black=mat('#25272a',{roughness:.16,metalness:.3}),white=mat('#f2f2ee'),trim=mat('#cf5a30'),alu=mat('#c9cdc9',{roughness:.4,metalness:.2});
 for(let k=0;k<po.steps;k++){const sw=po.w+2*po.tread*k,sdp=po.d+po.tread*k,h=pf-k*po.rise,st=mesh(new THREE.BoxGeometry(sw,h,sdp),granite,g);st.position.set(ex,h/2,zf-sdp/2)}
 {const c=world(ex,0,zf-po.d/2);stepZones.push({x:c.x,z:c.z,angle:g.rotation.y,w:po.w,d:po.d,h:pf,steps:po.steps,rise:po.rise,tread:po.tread})}
 const colX=ca.w/2-.45,colZ=zf-ca.d+.45;
 for(const sx of [-1,1]){const c=mesh(new THREE.BoxGeometry(.8,ca.clear,.8),black,g);c.position.set(ex+sx*colX,pf+ca.clear/2,colZ);const v=world(ex+sx*colX,0,colZ);colliders.push({x:v.x,z:v.z,w:.45,d:.45,angle:g.rotation.y});
  const pl=mesh(new THREE.BoxGeometry(.6,ca.clear,.34),black,g);pl.position.set(ex+sx*(door.w/2+.3),pf+ca.clear/2,zf-.17)}
 const cy=pf+ca.clear,slab=mesh(new THREE.BoxGeometry(ca.w,.14,ca.d),white,g);slab.position.set(ex,cy+.07,zf-ca.d/2);
 for(let k=1;k<8;k++){const l=mesh(new THREE.BoxGeometry(ca.w-.3,.012,.02),mat('#d5d7d2'),g);l.position.set(ex,cy-.004,zf-k*ca.d/8);l.castShadow=false}
 const fb=mesh(new THREE.BoxGeometry(ca.w,ca.fascia,.12),white,g);fb.position.set(ex,cy+ca.fascia/2,zf-ca.d+.06);
 const sg=mesh(new THREE.PlaneGeometry(ca.w,ca.fascia),new THREE.MeshStandardMaterial({map:entranceSign(),roughness:.55}),g);sg.position.set(ex,cy+ca.fascia/2,zf-ca.d-.006);sg.rotation.y=Math.PI;sg.castShadow=false;
 for(const sx of [-1,1]){const sf=mesh(new THREE.BoxGeometry(.12,ca.fascia,ca.d-.12),white,g);sf.position.set(ex+sx*(ca.w/2-.06),cy+ca.fascia/2,zf-ca.d/2+.06);for(const yy of [.05,ca.fascia-.05]){const tr=mesh(new THREE.BoxGeometry(.13,.1,ca.d-.1),trim,g);tr.position.set(ex+sx*(ca.w/2-.06),cy+yy,zf-ca.d/2+.06)}}
 const cap=mesh(new THREE.BoxGeometry(ca.w+.24,.08,ca.d+.14),mat('#7b2e26',{roughness:.5}),g);cap.position.set(ex,cy+ca.fascia+.04,zf-ca.d/2-.05);
 // Doorway: the poster panel is on the east side, as in the 2025 photograph.
 const dz=zf+t-.04,glassDoor=mat('#1d3536',{roughness:.1,metalness:.55});
 const dg=mesh(new THREE.BoxGeometry(door.w,door.h,.04),glassDoor,g);dg.position.set(ex,pf+door.h/2,dz+.03);
 const bar=(x,y,bwid,bh)=>{const b=mesh(new THREE.BoxGeometry(bwid,bh,.07),alu,g);b.position.set(x,y,dz-.02);b.castShadow=false};
 bar(ex,pf+door.h-.04,door.w,.08);bar(ex,pf+2.18,door.w,.07);bar(ex,pf+.04,door.w,.08);for(const x of [-door.w/2+.04,-.95,.02,1,door.w/2-.04])bar(ex+x,pf+door.h/2,.07,door.h);
 for(const x of [-.07,.11]){const hnd=mesh(new THREE.BoxGeometry(.035,.5,.05),alu,g);hnd.position.set(ex+x,pf+1.1,dz-.07)}
 const ps=mesh(new THREE.PlaneGeometry(1.24,2.08),new THREE.MeshStandardMaterial({map:poster(),roughness:.6}),g);ps.position.set(ex+1.675,pf+1.1,dz-.061);ps.rotation.y=Math.PI;ps.castShadow=false;
 // Clipped shrubs in a narrow bed along the bays west of the entrance (2022 photo). Shrubs only: no tree trunks on the yard.
 {const x1=bayEast(5)-.4,x0=bayEast(9)+.4,bz=zf-1.5;localBox(g,(x0+x1)/2,.11,bz,x1-x0,.22,2.1,'#b9b8a6');localBox(g,(x0+x1)/2,.24,bz,x1-x0-.3,.06,1.8,'#718b4c');
  [[.1,.95],[.3,.8],[.47,.9],[.63,.75],[.8,.85],[.94,.7]].forEach(([fx,r],i)=>{const v=world(x1-(x1-x0)*fx,.27+r*.92,bz-.05);inst('sphere',['#4f6f43','#5a7a49','#47663f'][i%3],[v.x,v.y,v.z],[r,r*.95,r],i*1.3)})}
 return {group:g,w,d,entranceX:ex,frontZ:zf};
}
