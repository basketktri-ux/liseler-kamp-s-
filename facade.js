// Recessed-window wall kit shared by the generic blocks (the TOBB block has its own, more detailed
// builder in tobb.js). A wall is described by the axis it runs along, the coordinate of its outer face
// and its outward sign; parts are batched boxes in the building group's local frame.
const GLASS=['#49686a','#49686a','#536f70','#698281'];
export function facadeKit(g,localBox,{t=.14,winW=1.25,winH=1.5,frame='#f1f1e8',sillColor='#d9d8cc'}={}){
 const put=(W,a,y,inset,la,h,th,color)=>{const c=W.face-W.out*inset;if(W.axis==='x')localBox(g,a,y,c,la,h,th,color);else localBox(g,c,y,a,th,h,la,color)};
 const piece=(W,a0,a1,ya,yb,color)=>{if(a1-a0>.01&&yb-ya>.01)put(W,(a0+a1)/2,(ya+yb)/2,t/2,a1-a0,yb-ya,t,color)};
 function windowAt(W,a,ys,tone=0){put(W,a,ys+winH/2,t-.03,winW,winH,.04,GLASS[tone%GLASS.length]);
  for(const yy of [ys+.035,ys+winH-.035])put(W,a,yy,t-.075,winW,.07,.06,frame);for(const xx of [a-winW/2+.035,a+winW/2-.035])put(W,xx,ys+winH/2,t-.075,.07,winH,.06,frame);
  put(W,a,ys+winH/2,t-.075,.08,winH,.06,frame);put(W,a,ys+winH*.3,t-.075,winW,.05,.06,frame);put(W,a,ys-.03,.02,winW+.18,.06,.24,sillColor)}
 // One storey of one painted bay between a0 and a1 with windows at the given centres.
 function bay(W,a0,a1,centres,ya,yb,sill,color,seed=0){const edges=[a0,...centres.flatMap(c=>[c-winW/2,c+winW/2]),a1];for(let i=0;i<edges.length;i+=2)piece(W,edges[i],edges[i+1],ya,yb,color);
  centres.forEach((c,i)=>{piece(W,c-winW/2,c+winW/2,ya,ya+sill,color);piece(W,c-winW/2,c+winW/2,ya+sill+winH,yb,color);windowAt(W,c,ya+sill,seed+i*3)})}
 const walls=(w,d)=>({front:{axis:'x',face:-d/2,out:-1},back:{axis:'x',face:d/2,out:1},east:{axis:'z',face:w/2,out:1},west:{axis:'z',face:-w/2,out:-1}});
 return {t,put,piece,windowAt,bay,walls};
}
