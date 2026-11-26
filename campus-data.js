export const SCHOOLS = [
 {id:'tobb',name:'TOBB Osmaniye Fen Lisesi',short:'TOBB Fen Lisesi',color:'#c9a758',p:[1015.1,800.9],size:[95,29.5],angle:24,height:10.85,floors:3,photo:'assets/tobb.jpg',lat:37.053463205,lon:36.2264754452,url:'https://osmaniyefenlisesi.meb.k12.tr/',about:'Üç katlı ana blok: ikişer pencereli, dönüşümlü beyaz–sarı 11 cephe bölmesi. Giriş doğudan dördüncü bölmede, basketbol sahası ve OFL yazısıyla aynı hizada. Ölçüler uydu ve fotoğraftan yaklaşık çıkarıldı.',palette:['#e2b648','#eceeea'],roof:'#986d59',walk:[1056,760],look:[1037,792],zone:[[895,675],[1150,770],[1120,875],[875,770]],confidence:'Konum + cephe fotoğrafı'},
 {id:'anadolu',name:'Osmaniye Anadolu Lisesi',short:'Osmaniye Anadolu Lisesi',color:'#a99379',p:[860,722],size:[101,28],angle:25,height:14,floors:4,photo:'assets/anadolu.jpg',lat:37.0539769473,lon:36.2250324167,url:'https://osmaniyeanadolu.meb.k12.tr/',about:'Kampüsün batı kesimindeki uzun derslik bloğu ve önündeki açık okul bahçesi. Cephe ve yükseklikler yaklaşık yorumlandı.',palette:['#e3b8ac','#eacbc0'],roof:'#967b67',walk:[857,665],look:[856,721],zone:[[780,620],[975,705],[903,790],[755,713]],confidence:'Konum + dış görünüş'},
 {id:'agsl',name:'Abdurrahman Keskiner Güzel Sanatlar Lisesi',short:'Abdurrahman Keskiner GSL',color:'#91ae8a',p:[744,650],size:[97,32],angle:29,height:10.8,floors:3,photo:'assets/agsl.jpg',lat:37.0543521197,lon:36.2243477382,url:'https://osmaniyeagsl.meb.k12.tr/',about:'Açık yeşil–beyaz cephe, uzun okul kütlesi ve ön bahçe. Resim ve müzik eğitimi veren okulun dış mimarisi referans alındı.',palette:['#e7edce','#f4f1e6'],roof:'#b66452',walk:[752,612],look:[742,644],zone:[[658,566],[818,630],[779,712],[665,650]],confidence:'Konum + cephe fotoğrafı'},
 {id:'spor',name:'Samet Aybaba Spor Lisesi',short:'Samet Aybaba Spor Lisesi',color:'#b46d59',p:[813,532],size:[98,33],angle:24,height:11.5,floors:3,photo:'assets/spor.jpg',lat:37.0549100086,lon:36.2248546458,url:'https://osmaniyesametaybabasporlisesi.meb.k12.tr/',about:'Beyaz cephede kırmızı düşey bantlar, koyu çatı ve kuzeyindeki atletizm pisti. Hava fotoğrafı ile uydu görüntüsü eşleştirildi.',palette:['#ebeadf','#b5534c'],roof:'#697a7c',walk:[802,578],look:[813,535],zone:[[735,460],[912,527],[888,617],[699,540]],confidence:'Konum + hava fotoğrafı'},
 {id:'sbl',name:'Tosçelik Sosyal Bilimler Lisesi',short:'Tosçelik Sosyal Bilimler',color:'#cf9b73',p:[1248,692],size:[94,33],angle:-63,height:14.2,floors:4,photo:'assets/sbl.jpg',lat:37.0541310694,lon:36.2285052596,url:'https://osmaniyesbl.meb.k12.tr/',about:'Krem ve şeftali tonları, turuncu bantlarla çevrili yuvarlak camlı giriş. Resmî konum işareti okul bahçesindedir.',palette:['#efd8bb','#dcbba7'],roof:'#9c6e58',walk:[1193,647],look:[1253,679],zone:[[1160,530],[1320,601],[1265,775],[1129,708]],confidence:'Bahçe konumu + cephe fotoğrafı'},
 {id:'hasan',name:'Hasan Aybaba Anadolu Lisesi',short:'Hasan Aybaba Anadolu',color:'#8e9893',p:[1200,784],size:[75,33],angle:-63,height:11.2,floors:3,photo:'assets/hasan.jpg',lat:37.053531738607,lon:36.2276650619,url:'https://hasanaybaba.meb.k12.tr/',about:'Koyu gri–beyaz cephe, üç katlı ana blok ve tuğla kaplı giriş kolonları. Kampüsün doğu kesimindeki okul.',palette:['#e9e7df','#6d7374'],roof:'#aa6351',walk:[1143,792],look:[1195,797],zone:[[1150,718],[1278,769],[1220,904],[1090,847]],confidence:'Konum + cephe fotoğrafı'}
];
// Trace coordinates refer to the 1800×1560 World Imagery export, north up.
// Scale is the local ground scale, not Web Mercator metres.
export const GEO={cx:1060,cy:720,scale:.642,lat:37.0539,lon:36.2265};
export const ROADS=[{"p":[[872,165],[816,260],[735,400],[653,550],[568,706],[530,776],[572,840],[720,955],[915,1098],[1140,1275],[1255,1330],[1314,1285],[1400,1152],[1545,934],[1662,736],[1774,524]],"w":11,"main":true},{"p":[[777,166],[1024,247],[1260,330],[1500,415],[1780,515]],"w":14,"main":true},{"p":[[1171,900],[1247,906],[1390,910],[1538,917]],"w":5.3},{"p":[[1269,737],[1338,610],[1391,513]],"w":4},{"p":[[1254,1001],[1163,1113]],"w":4}];
// ---- Main avenue: user-confirmed cross-section (12 Nov 2026) ----
// From the schools towards the covered pitches: SCHOOL -> TREES -> ROAD -> TREES -> ROAD -> TREES -> PITCHES.
// Two one-way carriageways ("gidis-gelis"), three parallel tree strips and three narrow links perpendicular to the
// avenue between the schools: (1) GSL-OAL, (2) OAL-OFL, (3) the east end of OFL towards Hasan Aybaba / the dorms.
// Geometry lives on one axis through (947,665) at 24 deg: u runs along it, v across it (px; v > 0 = school side).
// Road centre lines and strip edges were read from gamma-brightened cross-sections of the same satellite image:
// in the west both roads are visible (bright strip in front of GSL, narrow light gap north of the big band); in the
// middle the north road shows as a grey strip and the south road only through one crown gap; in the east two narrow
// light strips cross the canopy. Stretches hidden under the crowns are interpolated, so their exact line is
// approximate. The north and south strips coincide with two of the original 26 traced planting polygons; the shaded
// middle strip is the one the green-pixel trace missed. Widths are image readings, not a survey.
// Surface: the visible stretches read as light, warm weathered paving in the image (lit median about rgb 186,185,154),
// so the avenue and its links use a lighter surface than the dark default asphalt.
export const AVENUE={axis:{c:[947,665],angle:24},roadWidth:5.5,verge:.5,linkWidth:3.5,surface:'#bdb59a',
 //          u   roadN  roadS  north edge  south edge
 stations:[[-312,-23,31,-40,46],[-230,-23,31,-40,47],[-160,-22.5,30.5,-40.5,47.5],[-125,-21,22,-41.5,40],[-90,-19,15,-42.5,32],
  [-50,-17,14,-42,32],[10,-12,13.5,-41,32],[60,-8,13,-38.5,32.5],[110,-6,12,-36,33],[160,-9,9,-36,30.5],[190,-12,6,-36,28]],
 range:[-300,186],stripEnd:{N:184,M:178,S:174},
 southGaps:[[-131,-119],[-11,0]],            // where links 1 and 2 cross the school-side strip (u ranges, px)
 links:{gslOal:-125,oalOfl:-5.5,oflEast:181}};
const AV_RAD=AVENUE.axis.angle*Math.PI/180;
export function avenuePx(u,v){const [cx,cy]=AVENUE.axis.c;return [cx+u*Math.cos(AV_RAD)-v*Math.sin(AV_RAD),cy+u*Math.sin(AV_RAD)+v*Math.cos(AV_RAD)]}
export function avenueUV(x,y){const [cx,cy]=AVENUE.axis.c,dx=x-cx,dy=y-cy;return [dx*Math.cos(AV_RAD)+dy*Math.sin(AV_RAD),-dx*Math.sin(AV_RAD)+dy*Math.cos(AV_RAD)]}
// Interpolated cross-section at u; `half` is half a carriageway plus its verge, in px.
export function avenueAt(u){const S=AVENUE.stations;let i=0;while(i<S.length-2&&u>S[i+1][0])i++;const a=S[i],b=S[i+1],t=Math.max(0,Math.min(1,(u-a[0])/(b[0]-a[0]))),L=k=>a[k]+(b[k]-a[k])*t;
 return {roadN:L(1),roadS:L(2),northEdge:L(3),southEdge:L(4),half:(AVENUE.roadWidth/2+AVENUE.verge)/GEO.scale}}
// [inner, outer] v edges of a tree strip at u (north strip N, middle strip M, school-side strip S).
export function avenueStrip(id,u){const s=avenueAt(u),h=s.half;return id==='N'?[s.northEdge,s.roadN-h]:id==='M'?[s.roadN+h,s.roadS-h]:[s.roadS+h,s.southEdge]}
export function avenueStripPolygons(id,step=6){const u0=AVENUE.range[0],u1=AVENUE.stripEnd[id],gaps=id==='S'?AVENUE.southGaps:[],spans=[];let a=u0;
 for(const [g0,g1] of gaps){if(g0>a)spans.push([a,g0]);a=Math.max(a,g1)}if(a<u1)spans.push([a,u1]);
 return spans.map(([p,q])=>{const us=[];for(let u=p;u<q;u+=step)us.push(u);us.push(q);return [...us.map(u=>avenuePx(u,avenueStrip(id,u)[0])),...us.reverse().map(u=>avenuePx(u,avenueStrip(id,u)[1]))]})}
{const line=k=>AVENUE.stations.map(s=>avenuePx(s[0],s[k])),L=AVENUE.links,at=u=>avenueAt(u);
 ROADS.push(
  {id:'avenue-south',color:AVENUE.surface,p:[...line(2),[1180,762]],w:AVENUE.roadWidth},
  {id:'avenue-north',color:AVENUE.surface,p:line(1),w:AVENUE.roadWidth},
  // East end: the two carriageways meet the north-south road at the dorm corner.
  {id:'avenue-east-crossing',color:AVENUE.surface,p:[avenuePx(186,at(186).roadS),avenuePx(188,at(188).roadN)],w:AVENUE.roadWidth},
  {id:'north-south',p:[avenuePx(188,at(188).roadN),[1145,710],[1189,609],[1230,533],[1262,502]],w:5.5},
  // (1) between GSL and OAL, up to the edge of the excluded residential compound.
  {id:'link-gsl-oal',color:AVENUE.surface,p:[avenuePx(L.gslOal,at(L.gslOal).roadS),avenuePx(L.gslOal,97)],w:AVENUE.linkWidth,link:true},
  // (2) between OAL and the OFL canteen square: it passes west of the OAL court, steps round OAL's north-east
  // corner and continues as the existing narrow path along OAL's east end.
  {id:'link-oal-ofl',color:AVENUE.surface,p:[avenuePx(L.oalOfl,at(L.oalOfl).roadS),avenuePx(L.oalOfl,61),avenuePx(3,73),[911,758],[881,812],[869,875]],w:AVENUE.linkWidth,link:true},
  // (3) east end of OFL, between the OFL main block and the dining hall, towards Hasan Aybaba and the dorms.
  {id:'link-ofl-east',color:AVENUE.surface,p:[avenuePx(L.oflEast,at(L.oflEast).roadS),avenuePx(L.oflEast,140)],w:AVENUE.linkWidth,link:true});}
export const OUTLINE=[[850,240],[1005,285],[1278,432],[1390,510],[1324,646],[1295,735],[1224,907],[1170,925],[840,790],[775,733],[665,675],[635,620],[660,555],[770,375]];
export const AUX=[[909,571,48,34,25,7,"#ddd7bc","#808e7c"],[970,585,70,38,-66,8,"#e7e1ce","#d9e0da",true],[1016,608,69,38,-65,8,"#e7e1ce","#d9e0da",true],[1174,482,82,32,-65,8,"#eae4d4","#d9e0da",true],[1216,498,82,37,-65,8,"#eae4d4","#d9e0da",true]];

// The residential compound with a pool is outside the school campus, per the user.
export const EXCLUDED_AREAS=[[[632,616],[789,706],[816,754],[801,813],[749,895],[559,787],[590,685]]];

// TOBB main block facade, read from the 2016/2022 wide facade photos, the 2025 entrance photo and
// the Esri + Yandex roof outlines. The 3-storey block is ~60 m long; the old 85 m trace also covered
// the paved service court and low red-roofed structure west of it. Bays are counted FROM THE EAST END
// (left in the photos, which look south). All metric values are approximate photo/satellite readings.
export const TOBB_FACADE={bays:11,entranceBay:4,cornerMargin:.5,floors:3,plinth:.6,floorH:3.35,sill:.9,winW:1.25,winH:1.65,
 porch:{w:9.2,d:4.4,steps:4,rise:.15,tread:.32},canopy:{w:6.9,d:3.95,clear:3.1,fascia:1},door:{w:4.7,h:2.75},
 // [bay from east, floor 0-2, fraction across the bay from its east edge, b=below sill | h=high on the wall]
 acFront:[[1,2,.72,'b'],[1,1,.7,'b'],[2,2,.73,'b'],[3,1,.24,'b'],[3,0,.05,'h'],[3,0,.24,'h'],[4,2,.22,'b'],[4,1,.5,'h'],[5,2,.25,'b'],[5,1,.71,'b'],[5,0,.96,'h'],[6,2,.77,'b'],[7,0,.5,'h'],[8,2,.75,'b'],[8,0,.48,'h'],[9,2,.21,'b'],[9,0,.47,'h'],[10,2,.74,'b'],[10,1,.5,'h'],[11,2,.26,'b'],[11,0,.5,'h']],
 // Ground-floor east window of bay 3 is replaced by two wall units in the 2022 photo.
 noWindow:['3-0-east']};
// Entrance centre measured along the facade from the block centre (+ = east), in metres.
export function tobbEntranceOffset(wallLength){const F=TOBB_FACADE,bw=(wallLength-2*F.cornerMargin)/F.bays;return wallLength/2-F.cornerMargin-(F.entranceBay-.5)*bw}
// Red-roofed square west of the TOBB main block (Esri + Yandex). The user confirmed on the marked crop that
// this is the OFL canteen seating; the leg nearer OAL is the Anadolu Lisesi canteen. Eave height is approximate.
export const TOBB_WEST=[{role:'ofl-seating',p:[953.7,756.6],size:[31,25],angle:24,height:3.2},{role:'oal-canteen',p:[938.9,771.3],size:[16,14],angle:24,height:3}];
export const TOBB_SERVICE_COURT={p:[956.5,784.7],size:[27,30],angle:24};

// ---- Satellite reconciliation, 11 Nov 2026 (top-down render of the model compared tile by tile with the Esri image) ----
// Mosque, its semicircular garden and the neighbouring structures (all positions in satellite pixels).
export const MOSQUE={p:[1299,592],size:30,angle:23,fountain:[1318,568],
 garden:{c:[1283,548],plaza:12.5,inner:16.5,outer:31,from:167,to:347},      // radii in metres, angles in image degrees (north side of the path)
 path:[[1196,577],[1328,546]],annex:{p:[1229,588],size:[32,22],angle:25,height:4,floors:1},
 // Small tiled-roof structure at the mosque's north-east corner (about 6 x 10 m in the image; use not confirmed).
 lodge:{p:[1331,589],size:[11,17],angle:23,height:3.2,floors:1},
 // User, 11 Nov: retain all three identified structures around the mosque. This one is outside the
 // visual campus walking boundary; including it does not include the neighbouring Tosyali complex.
 // Roof trace is visible in the same satellite image; use/storey count and elevation are unverified.
 diagonal:{p:[1397.5,634],size:[35,19],angle:-65,height:3.6,floors:1}};
// Single-storey red-roofed building between the western and eastern covered pitches (use not confirmed).
export const NORTH_BLOCK={p:[1062,552],size:[56,18],angle:25,height:3.6,floors:1};
// Courts read from the same image. The OFL volleyball court lies in line with the basketball court (user, 11 Nov).
export const COURTS={ofl:[1060,768],oal:[946,714],hasan:[1181,734],sbl:[1281,634],oflVolley:{p:[1025.1,748.9],angle:25},multi:{p:[1213,668],size:[40,20],angle:-65},tennis:[[1100,456],[1133,470]]};
// Athletics track at standard 400 m proportions; the earlier oval was about 38 m too short for the image.
export const TRACK={p:[922,424],angle:24,straight:84.4,outer:46.3,inner:36.5};
// Dining hall, boys' dorm and the sand court between them, re-read from the satellite image (11 Nov 2026).
// The earlier traces were shifted and oversized, which squeezed the gap to under 4 m; the image shows about 7-8 m.
// The sand court keeps the user-confirmed place (between the dining hall and the boys' dorm); its size follows
// the corrected gap and the 2025 photographs, not a regulation court.
export const DINING={p:[1099,849],size:[35,31],angle:25};
export const BOYS_DORM=[{p:[1131.5,882.2],size:[29,17],angle:25},{p:[1155.8,887.9],size:[44,27],angle:-65}];
export const SAND_COURT={p:[1115.4,867.9],angle:-65,length:16,width:5.6,border:.6};


// 11 Nov GPT pass: the six-corner visible L roof was re-read against the same satellite image.
// Wall dimensions are inset by the building builder; the two independent dorms retain a clear gap.
// Four storeys vs three is user-confirmed. Positions/roof sizes are approximate, not a ground survey.
export const GIRLS_DORM=[{p:[1169.1,833.95],size:[52,23],angle:25},{p:[1178.7,848.9],size:[42,22],angle:-65}];

// User, 12 Nov 2026: (1) a small doner kitchen ("OFL dönercisi") stands between the OFL seating pavilion and the OFL
// block; (2) the trees beside the seating area near OFL are actually a badminton court; (3) a hedge separates OFL from
// OAL. Positions follow those descriptions within the free ground; sizes and the hedge line are approximate.
// User, 12 Nov 2026: the doner kitchen is wide with an open front facing the seating area, touches both the OFL
// block and the seating pavilion (it reads as one piece with the pavilion), and sits at the middle of the OFL block's
// side (west end), attached to it. No photograph was found online, so the elevation is a reading of that description.
// The footprint is derived from the two neighbours so it stays flush with both walls (2 cm gaps for the QA audit).
export const DONER=(()=>{const t=SCHOOLS[0],seat=TOBB_WEST.find(w=>w.role==='ofl-seating'),hl=(t.size[0]*GEO.scale-.9)/2/GEO.scale,
 [tu,tv]=avenueUV(...t.p),[su]=avenueUV(...seat.p),u0=su+seat.size[0]/2+.03,u1=tu-hl-.03,width=22;
 return {p:avenuePx((u0+u1)/2,tv),size:[u1-u0,width],angle:24,height:3.2,open:'west'}})();
COURTS.badminton={p:[987.1,755.6],angle:24};
// Paved surround replacing the grass/trees of the old planting bed around the badminton court (user: no lawn there).
export const BADMINTON_SURROUND={p:avenuePx(73,67),size:[28,20],angle:24};
export const HEDGES=[[avenuePx(8,75),avenuePx(9.6,100),avenuePx(4.2,150)]];
