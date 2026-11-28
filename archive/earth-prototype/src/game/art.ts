import Phaser from 'phaser';
import type { Outfit, SceneDefinition } from './types';

// Original vector artwork. Chunky silhouettes, economical details, and a deliberately
// restrained palette give the world the visual rhythm of a hand-drawn island adventure.
const C = {
  ink: 0x263a3d, sky: 0x89c6d0, cloud: 0xd5e9df, bay: 0x4a98a5,
  hill: 0x709d94, distant: 0x79aaa5, cream: 0xefe0ae, ochre: 0xc79d52,
  orange: 0xc66c43, rust: 0x9e4f38, teal: 0x357477, deep: 0x31565d,
  wood: 0x967044, darkWood: 0x654e36, stone: 0xb3aa84, pale: 0xf6edcf,
};
const outfits: Record<Outfit, number> = { teal: 0x33929a, coral: 0xc96443, violet: 0x89779b };
class Pen {
  constructor(readonly g: Phaser.GameObjects.Graphics) {}
  box(x:number,y:number,w:number,h:number,fill:number,r=0,line=C.ink,weight=3) {
    this.g.fillStyle(fill).lineStyle(weight,line);
    if(r){this.g.fillRoundedRect(x,y,w,h,r);if(weight)this.g.strokeRoundedRect(x,y,w,h,r);}
    else{this.g.fillRect(x,y,w,h);if(weight)this.g.strokeRect(x,y,w,h);}
  }
  ellipse(x:number,y:number,w:number,h:number,fill:number,line=C.ink,weight=3) {
    this.g.fillStyle(fill).fillEllipse(x,y,w,h);if(weight)this.g.lineStyle(weight,line).strokeEllipse(x,y,w,h);
  }
  poly(points:number[],fill:number,line=C.ink,weight=3) {
    this.g.fillStyle(fill).lineStyle(weight,line).beginPath().moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)this.g.lineTo(points[i],points[i+1]);
    this.g.closePath().fillPath();if(weight)this.g.strokePath();
  }
  line(x1:number,y1:number,x2:number,y2:number,color=C.ink,weight=2) {
    this.g.lineStyle(weight,color).beginPath().moveTo(x1,y1).lineTo(x2,y2).strokePath();
  }
  path(points:number[],color=C.ink,weight=2) {
    this.g.lineStyle(weight,color).beginPath().moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)this.g.lineTo(points[i],points[i+1]);this.g.strokePath();
  }
}
function label(scene:Phaser.Scene,x:number,y:number,words:string,size=20,color='#efe0ae',rotation=0) {
  return scene.add.text(x,y,words,{fontFamily:'ClassicComic, Arial, Helvetica, sans-serif',fontSize:`${size}px`,fontStyle:'bold',
    color,stroke:'#263a3d',strokeThickness:size>30?2:0,align:'center',lineSpacing:0,letterSpacing:size>30?1:0})
    .setOrigin(.5).setRotation(rotation).setDepth(5);
}
function cloud(p:Pen,x:number,y:number,w:number) {
  p.poly([x-w*.5,y+10,x-w*.42,y-5,x-w*.2,y-5,x-w*.15,y-20,x+w*.03,y-26,x+w*.12,y-11,x+w*.32,y-11,x+w*.5,y+10],C.cloud,C.ink,0);
}
function pane(p:Pen,x:number,y:number,w:number,h:number,lit=false) {
  p.box(x-5,y-5,w+10,h+10,C.cream,0,C.ink,2.5);
  p.box(x,y,w,h,lit?0xddba67:C.deep,0,C.ink,2);
  p.poly([x+3,y+3,x+w-3,y+3,x+3,y+h-3],lit?0xf1d795:0x648d8a,C.ink,0);
  p.line(x+w*.52,y,x+w*.52,y+h,C.cream,3);
  p.line(x,y+h*.48,x+w,y+h*.48,C.cream,3);
}
function flowers(p:Pen,x:number,y:number) {
  p.poly([x-17,y-28,x+18,y-28,x+11,y,x-11,y],C.orange,C.ink,2.5);
  p.box(x-21,y-34,43,9,C.orange,1,C.ink,2.5);
  p.line(x-4,y-35,x-10,y-65,C.deep,3);p.line(x+3,y-35,x+11,y-74,C.deep,3);
  p.ellipse(x-16,y-50,22,10,0x6c8b52,C.ink,1.5);p.ellipse(x+13,y-54,23,10,0x6c8b52,C.ink,1.5);
  p.ellipse(x-10,y-66,15,15,C.ochre,C.ink,1.5);p.ellipse(x+12,y-75,17,17,C.orange,C.ink,1.5);
  p.ellipse(x+12,y-75,5,5,C.cream,C.ink,0);
}
function lamp(p:Pen,x:number,y:number) {
  p.box(x-4,y-177,8,177,C.deep,0,C.ink,2);
  p.poly([x-17,y-204,x+17,y-204,x+12,y-173,x-12,y-173],C.ochre,C.ink,2.5);
  p.poly([x-22,y-206,x,y-222,x+22,y-206],C.deep,C.ink,3);
  p.ellipse(x,y-226,7,9,C.deep,C.ink,2);
  p.box(x-12,y-5,24,5,C.deep,0,C.ink,2);
}
function bridge(p:Pen,x:number,y:number,width:number) {
  const towerH=width*.21,txs=[x+width*.24,x+width*.74];
  p.line(x,y,x+width,y,0xb5674e,7);
  for(const tx of txs){
    p.box(tx-8,y-towerH,7,towerH+28,0xb5674e,0,0xb5674e,0);
    p.box(tx+11,y-towerH,7,towerH+28,0xb5674e,0,0xb5674e,0);
    p.line(tx-5,y-towerH+16,tx+14,y-towerH+16,0xb5674e,6);
    p.line(tx-5,y-towerH+52,tx+14,y-towerH+52,0xb5674e,5);
  }
  // Smoothly sagging suspension cables, drawn as short vector segments.
  const sections=[[x,y-4,txs[0]+4,y-towerH+5],[txs[0]+4,y-towerH+5,txs[1]+4,y-towerH+5],[txs[1]+4,y-towerH+5,x+width,y-4]];
  for(let index=0;index<sections.length;index++){
    const [x1,y1,x2,y2]=sections[index];let px=x1,py=y1;
    for(let n=1;n<=18;n++){
      const t=n/18,sx=x1+(x2-x1)*t,sy=y1+(y2-y1)*t+(index===1?Math.sin(t*Math.PI)*towerH*.77:Math.sin(t*Math.PI)*towerH*.15);
      p.line(px,py,sx,sy,0xb5674e,2);if(n%2===0)p.line(sx,sy,sx,y-3,0xb5674e,1);px=sx;py=sy;
    }
  }
}
function backdrop(scene:Phaser.Scene,d:SceneDefinition) {
  const p=new Pen(scene.add.graphics().setDepth(-30));
  p.box(0,0,d.width,720,C.sky,0,C.ink,0);
  cloud(p,220,91,260);cloud(p,845,58,320);cloud(p,1450,122,350);cloud(p,2050,56,260);
  p.poly([0,302,120,267,255,294,390,237,530,279,705,234,845,293,1070,246,1300,314,1500,260,1740,290,2000,224,2200,290,2200,520,0,520],C.hill,C.ink,0);
  p.box(0,340,d.width,245,C.bay,0,C.ink,0);
  bridge(p,705,355,650);
  for(let i=0;i<d.width/130;i++){
    const x=i*130+20,y=386+(i%4)*34;p.line(x,y,x+54,y,0x7cb8b8,2);p.line(x+34,y+48,x+72,y+48,0x7cb8b8,1.5);
  }
  // Hillside streets are compressed and tilted rather than a grid of repeated houses.
  p.poly([0,335,145,252,309,286,430,226,594,316,707,284,781,340],0x6e9992,C.ink,0);
  for(const [x,y,w,h] of [[60,284,47,35],[126,244,39,55],[225,271,48,41],[371,232,39,52],[424,244,49,38],[555,287,52,40]]){
    p.box(x,y,w,h,0xb1b59b,0,0x5a827e,1);
    p.poly([x-3,y,x+w*.5,y-17,x+w+3,y],0x426c70,0x5a827e,1);
  }
  // Quiet foreground water, with one small boat instead of decorative UI motifs.
  p.poly([1423,442,1500,442,1484,461,1442,461],C.cream,C.ink,1.5);
  p.line(1464,442,1464,377,C.deep,2);p.poly([1469,381,1469,436,1506,436],C.pale,C.ink,1.5);
  p.line(952,166,961,161,C.deep,2);p.line(961,161,970,166,C.deep,2);
  p.line(978,143,985,140,C.deep,2);p.line(985,140,992,143,C.deep,2);
  return new Pen(scene.add.graphics().setDepth(0));
}
function pavement(p:Pen,d:SceneDefinition) {
  p.box(0,d.groundY,d.width,135,C.stone,0,C.ink,4);
  p.box(0,d.groundY+15,d.width,17,0x8f9275,0,C.ink,0);
  p.line(0,d.groundY+32,d.width,d.groundY+32,C.ink,1.5);
  for(let x=-10;x<d.width;x+=173)p.line(x,d.groundY+33,x-23,720,0x8f9275,1.5);
  p.line(0,d.groundY+86,d.width,d.groundY+86,0x999a7e,1);
}
function waterfront(scene:Phaser.Scene,d:SceneDefinition) {
  const p=backdrop(scene,d),g=d.groundY;
  // An exaggerated corner café: an off-center tower, giant bay window, and a
  // hand-painted sign. Individual silhouettes carry more weight than tiny detail.
  p.poly([-45,g,-45,210,19,192,32,139,93,97,159,145,168,201,448,219,451,g],C.ochre,C.ink,4.5);
  p.poly([-59,209,18,184,31,129,94,86,166,140,178,194,456,209,462,231,170,218,14,225],C.deep,C.ink,4);
  p.poly([33,141,94,105,153,146,149,189,40,184],0x8b9b78,C.ink,3);
  pane(p,65,142,51,44,true);
  p.box(-4,235,420,19,C.cream,0,C.ink,3);
  // Big decorative bay, visibly projecting from a skewed facade.
  p.poly([28,292,48,269,192,276,219,301,211,427,31,421],C.cream,C.ink,4);
  p.poly([40,306,60,292,170,296,194,315,188,404,43,400],C.deep,C.ink,2);
  p.line(85,296,84,405,C.cream,7);p.line(150,299,150,407,C.cream,7);
  p.line(42,350,191,356,C.cream,6);
  p.poly([29,425,214,431,222,444,22,438],C.cream,C.ink,3);
  p.box(268,308,102,277,C.deep,0,C.ink,4);
  p.box(279,321,80,113,0x668784,0,C.ink,2);
  p.line(318,322,318,435,C.cream,3);p.line(280,377,358,377,C.cream,3);
  p.ellipse(349,462,8,8,C.ochre,C.ink,1);
  p.poly([252,278,389,282,411,323,234,316],C.orange,C.ink,3);
  for(let i=0;i<5;i++)p.poly([254+i*29,280,267+i*29,281,272+i*30,321,253+i*30,320],C.cream,C.ink,0);
  p.line(234,317,410,324,C.ink,3);
  p.poly([-8,458,235,466,230,515,-9,507],C.rust,C.ink,3);
  label(scene,111,486,'THE FOGHORN',25);
  label(scene,112,531,'COFFEE  •  PIE',13,'#263a3d',.02);
  p.path([10,577,36,565,68,569,97,560,131,568,152,562],C.ink,1.5);
  flowers(p,408,g);flowers(p,20,g);
  // A large location sign belongs to the world, fixed to two old timber posts.
  p.box(481,105,10,235,C.darkWood,0,C.ink,2.5);p.box(779,97,10,249,C.darkWood,0,C.ink,2.5);
  p.poly([462,88,797,75,809,154,478,168],C.teal,C.ink,4);
  label(scene,635,113,'SAN FRANCISCO',29,'#efe0ae',-.04);
  label(scene,638,145,'THE WATERFRONT',13,'#efe0ae',-.04);
  p.path([476,101,786,89,793,142,489,154],C.cream,2);
  // Cable-car terminal, drawn as one characterful little vehicle/shed silhouette.
  p.poly([460,395,472,350,587,340,619,369,615,548,455,548],C.orange,C.ink,4);
  p.poly([455,351,576,329,626,365,621,379,460,370],C.deep,C.ink,4);
  p.box(476,383,42,72,C.cream,1,C.ink,2);p.box(532,383,63,72,C.cream,1,C.ink,2);
  p.box(484,391,26,56,C.deep,0,C.ink,1.5);p.box(540,391,47,56,C.deep,0,C.ink,1.5);
  p.line(563,392,563,448,C.cream,2);
  p.box(468,468,137,20,C.cream,0,C.ink,2);
  label(scene,536,479,'POWELL & BAY',12,'#263a3d');
  p.ellipse(480,552,26,24,C.deep,C.ink,3);p.ellipse(587,552,26,24,C.deep,C.ink,3);
  p.line(450,565,618,565,C.ink,3);
  // Weathered waterfront buildings behind the ascending puzzle route.
  p.poly([778,585,782,460,792,425,1029,415,1047,456,1047,585],C.rust,C.ink,4);
  pane(p,851,481,125,58,true);
  p.box(861,552,107,23,C.orange,1,C.ink,2);
  label(scene,914,564,'LOST & FOUND',12);
  p.poly([1088,585,1095,363,1137,319,1266,329,1317,376,1310,585],C.teal,C.ink,4);
  p.poly([1081,371,1129,307,1274,315,1323,372],C.deep,C.ink,4);
  pane(p,1154,412,94,91);
  p.line(1107,525,1298,529,0x5c9793,1.5);p.line(1106,553,1297,557,0x5c9793,1.5);
  // Piles of rope, pier posts, and a hand-painted repair shop make the story tangible.
  for(let x=1330;x<1490;x+=59){p.box(x,g-74,13,74,C.wood,0,C.ink,2);p.ellipse(x+6,g-76,21,9,C.cream,C.ink,2);}
  p.line(1335,g-51,1500,g-51,C.darkWood,4);p.line(1335,g-25,1500,g-25,C.darkWood,4);
  lamp(p,1470,g);
  p.poly([1490,g,1490,259,1543,241,1565,183,1632,163,1734,208,1781,267,1793,g],C.orange,C.ink,4.5);
  p.poly([1478,260,1532,232,1555,176,1633,151,1744,199,1791,260,1785,281,1630,232,1514,282],C.deep,C.ink,4);
  p.box(1512,291,245,66,C.cream,0,C.ink,3);
  label(scene,1633,316,'JUNE’S',28,'#263a3d');label(scene,1635,344,'REPAIR & RADIO',17,'#263a3d');
  p.box(1557,416,75,169,C.deep,1,C.ink,4);p.ellipse(1620,505,7,7,C.ochre,C.ink,0);
  pane(p,1663,399,84,106,true);
  p.line(1685,437,1729,468,C.deep,5);p.line(1729,437,1685,468,C.deep,5);
  p.box(1501,375,42,47,C.teal,0,C.ink,2);label(scene,1522,399,'FIX\nIT!',14);
  flowers(p,1790,g);
  p.poly([1887,g,1881,213,1934,191,1974,120,2040,163,2067,206,2208,244,2208,g],0x8b9c7c,C.ink,4);
  p.poly([1871,215,1921,177,1971,104,2054,157,2080,196,2210,229,2218,250,2059,221],C.deep,C.ink,4);
  pane(p,1926,265,71,103);pane(p,2070,312,82,111);
  p.box(1926,443,71,142,C.deep,0,C.ink,3);
  pavement(p,d);
}
function workshop(scene:Phaser.Scene,d:SceneDefinition) {
  const p=new Pen(scene.add.graphics().setDepth(0)),g=d.groundY;
  p.box(0,0,d.width,720,0xb7a276,0,C.ink,0);
  // Uneven beams and broad wall patches give the room a drawn, inhabited silhouette.
  p.poly([0,0,1280,0,1280,89,992,78,700,91,373,73,0,90],C.darkWood,C.ink,4);
  for(const x of [37,899,1234])p.poly([x,66,x+27,72,x+21,585,x-8,585],C.wood,C.ink,3);
  p.poly([70,134,308,123,323,360,78,375],C.cream,C.ink,4);
  p.box(91,145,209,210,C.sky,0,C.ink,3);p.box(92,291,207,63,C.bay,0,C.ink,0);
  bridge(p,104,301,195);p.line(192,146,192,355,C.cream,10);p.line(91,250,300,250,C.cream,9);
  p.poly([64,367,323,355,331,375,62,388],C.cream,C.ink,3);
  flowers(p,108,369);
  p.poly([366,192,814,178,829,384,358,391],0x8e8057,C.ink,4);
  for(let y=211;y<378;y+=24)for(let x=381;x<814;x+=25)p.ellipse(x,y,3,3,C.darkWood,C.ink,0);
  // A wall of oversized, readable tools rather than a regular ornament pattern.
  p.path([402,238,415,264,427,279,415,324],C.ink,12);p.path([402,238,415,264,427,279,415,324],0x78908a,7);
  p.path([483,234,472,253,482,267,506,267,514,251,502,233],C.ink,5);
  p.line(493,268,493,331,C.ink,11);p.line(493,271,493,325,0x78908a,6);
  p.path([562,243,585,275,568,329],C.ink,7);p.path([600,242,578,275,598,329],C.ink,7);
  p.line(568,296,568,326,C.orange,8);p.line(589,297,598,329,C.orange,8);
  p.ellipse(704,271,72,72,C.ochre,C.ink,4);p.ellipse(704,271,36,36,0x8e8057,C.ink,3);
  p.path([706,307,717,332,741,328,745,345],C.ink,3);
  p.poly([365,123,807,103,813,150,361,163],C.deep,C.ink,3);
  label(scene,587,132,'JUNE’S FIX-IT WORKSHOP',25,'#efe0ae',-.035);
  // A solid workbench with a crooked front apron and substantial table legs.
  p.poly([324,415,855,405,867,432,318,445],C.wood,C.ink,4);
  p.poly([344,443,370,443,367,585,339,585],C.darkWood,C.ink,3);
  p.poly([812,435,839,436,849,585,820,585],C.darkWood,C.ink,3);
  p.box(382,450,409,81,0xae8752,0,C.ink,3);
  for(const x of [398,532,666]){p.box(x,461,111,53,C.wood,1,C.ink,2);p.line(x+40,478,x+72,478,C.ink,4);}
  p.box(405,373,57,41,C.teal,1,C.ink,2.5);p.line(420,373,413,348,C.ink,4);p.line(434,373,443,342,C.orange,4);
  p.poly([497,401,563,391,578,404,510,415],C.cream,C.ink,2);
  p.ellipse(743,400,46,17,C.darkWood,C.ink,2);p.line(726,398,744,367,C.deep,4);
  p.box(936,178,243,20,C.darkWood,0,C.ink,3);p.box(938,321,246,21,C.darkWood,0,C.ink,3);
  p.box(950,118,69,58,C.wood,2,C.ink,3);p.box(1033,99,128,78,C.teal,3,C.ink,3);
  label(scene,1097,137,'ODDS\n& ENDS',16);
  for(const [x,y,w,h,fill] of [[953,232,43,87,C.orange],[1006,217,38,102,C.cream],[1056,243,48,76,C.deep],[1116,224,40,95,C.ochre]]){
    p.box(x,y,w,h,fill,2,C.ink,2);p.line(x+7,y+17,x+w-7,y+17,C.ink,1.5);
  }
  // A big, slightly lopsided old clock and its dangling weight.
  p.ellipse(1088,404,100,93,C.darkWood,C.ink,4);p.ellipse(1088,404,77,72,C.cream,C.ink,2);
  p.path([1088,382,1088,404,1107,414],C.ink,3);
  for(let n=0;n<12;n++){const a=n*Math.PI/6;p.line(1088+Math.sin(a)*28,404-Math.cos(a)*26,1088+Math.sin(a)*32,404-Math.cos(a)*30,C.ink,2);}
  p.line(1088,451,1088,487,C.ink,3);p.ellipse(1088,493,20,25,C.ochre,C.ink,2);
  p.box(1130,496,70,87,C.wood,2,C.ink,3);p.path([1137,508,1192,572,1138,572,1192,508],C.darkWood,3);
  p.poly([8,420,241,408,247,472,9,481],C.cream,C.ink,3);label(scene,128,446,'NOTHING IS\nBEYOND REPAIR!',20,'#263a3d',-.025);
  for(const x of [445,859]){
    p.line(x,0,x,126,C.ink,3);p.poly([x-48,160,x-18,121,x+17,122,x+43,160],C.deep,C.ink,4);
    p.ellipse(x-2,161,86,14,C.ochre,C.ink,2);
  }
  p.box(0,g,1280,135,0x8d7753,0,C.ink,4);
  for(let x=-110;x<1280;x+=145)p.line(x,720,x+63,g,C.darkWood,1.5);
  p.line(0,g+54,1280,g+54,C.darkWood,1);p.line(0,g+110,1280,g+110,C.darkWood,1);
}
function rooftops(scene:Phaser.Scene,d:SceneDefinition) {
  const p=backdrop(scene,d),g=d.groundY;
  // A compressed steep street disappears between asymmetrical roof silhouettes.
  p.poly([0,442,108,388,192,425,310,302,428,333,512,274,604,329,730,291,851,376,966,339,1052,406,1160,356,1295,418,1422,342,1550,389,1694,310,1800,367,1800,585,0,585],0x5e8580,C.ink,0);
  p.poly([16,585,15,369,95,342,197,384,219,585],0xa2a47c,C.ink,4);
  p.poly([3,369,92,324,206,369,215,390,86,351],C.deep,C.ink,4);
  pane(p,68,405,78,88);
  // The water tower, antenna and laundry form a strong original skyline.
  p.poly([1050,221,1183,228,1191,365,1047,360],C.wood,C.ink,4);
  p.ellipse(1118,223,134,25,0xb28d55,C.ink,3);
  p.poly([1034,214,1119,172,1201,219],C.deep,C.ink,4);
  for(const x of [1072,1168])p.line(x,364,x-13,446,C.ink,7);
  p.path([1070,377,1155,434,1082,434,1163,378],C.ink,3);
  p.line(1051,264,1186,270,C.darkWood,4);p.line(1049,322,1189,328,C.darkWood,4);
  for(let x=1070;x<1180;x+=25)p.line(x,239,x+2,350,C.darkWood,1.5);
  p.box(1388,289,63,132,C.rust,0,C.ink,3);p.box(1379,277,82,20,C.cream,0,C.ink,3);
  for(let y=311;y<419;y+=23)p.line(1390,y,1449,y,C.orange,1.5);
  p.line(1514,356,1514,151,C.ink,5);p.line(1468,191,1560,191,C.ink,3);
  p.line(1487,168,1541,168,C.ink,3);p.line(1477,215,1551,215,C.ink,3);
  p.line(1501,144,1527,144,C.ink,3);
  p.path([228,244,357,262,510,253,684,224,861,230,1008,207],C.ink,2);
  for(const [x,y,color] of [[330,258,C.cream],[430,257,C.orange],[551,244,C.teal],[701,226,C.cream],[830,231,C.ochre]]){
    p.poly([x-12,y,x-29,y+12,x-18,y+30,x-8,y+24,x-6,y+64,x+26,y+63,x+24,y+24,x+33,y+29,x+44,y+12,x+27,y],color,C.ink,2);
    p.box(x-4,y-4,5,13,C.darkWood,0,C.ink,1);p.box(x+18,y-4,5,13,C.darkWood,0,C.ink,1);
  }
  p.box(1242,376,9,176,C.darkWood,0,C.ink,2);p.box(1592,368,10,183,C.darkWood,0,C.ink,2);
  p.poly([1212,318,1615,306,1610,390,1218,404],C.orange,C.ink,4);
  label(scene,1414,350,'BAY CITY RADIO',33,'#efe0ae',-.027);
  label(scene,1416,383,'A LITTLE SIGNAL. A BIG NEIGHBORHOOD.',11,'#efe0ae',-.027);
  p.poly([0,g,0,604,1800,611,1800,g],C.cream,C.ink,4);
  p.box(0,g+24,1800,112,0x8d7354,0,C.ink,0);
  for(let x=0;x<1800;x+=108)p.line(x,g+24,x+15,720,C.darkWood,1.5);
  p.line(0,g+70,1800,g+70,C.darkWood,1.5);
  flowers(p,1712,g);flowers(p,1759,g);
}

export function drawScenery(scene:Phaser.Scene,definition:SceneDefinition):void {
  if(definition.id==='waterfront')waterfront(scene,definition);
  else if(definition.id==='workshop')workshop(scene,definition);
  else rooftops(scene,definition);
  const p=new Pen(scene.add.graphics().setDepth(2));
  for(const platform of definition.platforms){
    if(platform.kind==='ground')continue;
    const {x,y,width:w,height:h}=platform;
    if(platform.kind==='roof'){
      // Deep cornice caps are the same exact surface as the physics platform.
      p.poly([x-5,y,x+w+5,y,x+w+8,y+12,x+w-4,y+h,x+2,y+h,x-7,y+12],C.cream,C.ink,3);
      p.line(x+3,y+8,x+w-2,y+8,C.darkWood,2);
      for(let sx=x+16;sx<x+w-4;sx+=29)p.line(sx,y+12,sx+2,y+h,C.wood,2);
    }else if(definition.id==='workshop'){
      p.box(x,y,w,h,C.wood,1,C.ink,3);
      p.poly([x+13,y+h,x+23,y+h,x+44,y+h+38,x+33,y+h+38],C.darkWood,C.ink,2);
      p.poly([x+w-24,y+h,x+w-14,y+h,x+w-35,y+h+38,x+w-46,y+h+38],C.darkWood,C.ink,2);
      p.line(x+6,y+6,x+w-7,y+6,0xc7a66b,1.5);
    }else{
      // Wooden dock crates and staging create an understandable climbing route.
      p.box(x,y,w,h,C.wood,1,C.ink,3.5);
      const base=Math.min(definition.groundY,y+80);
      if(base>y+h){
        p.box(x+12,y+h,12,base-y-h,C.darkWood,0,C.ink,2);
        p.box(x+w-24,y+h,12,base-y-h,C.darkWood,0,C.ink,2);
        p.line(x+23,y+h+3,x+w-23,base-5,C.darkWood,4);
      }
      p.line(x+5,y+6,x+w-6,y+6,0xc8a36a,2);
      p.ellipse(x+12,y+h*.6,3,3,C.ink,C.ink,0);p.ellipse(x+w-12,y+h*.6,3,3,C.ink,C.ink,0);
    }
  }
}

/** Browser-native textures extracted from the original vector symbols; no SWF runtime. */
export const ASSET_TEXTURES:Record<string,string>={
  'classic-headskin':'/assets/legacy/headskin.png',
  'classic-body':'/assets/legacy/body.png',
  'classic-eyes':'/assets/legacy/eyes-open.png',
  'classic-hand':'/assets/legacy/hand.png',
  'classic-foot':'/assets/legacy/foot.png',
};
type NativeParts={
  body:Phaser.GameObjects.Image;head:Phaser.GameObjects.Image;eyes:Phaser.GameObjects.Image;
  hands:Phaser.GameObjects.Image[];feet:Phaser.GameObjects.Image[];
  hair:Phaser.GameObjects.Graphics;detail:Phaser.GameObjects.Graphics;
};

/** Feet at (0,0). The head, eye, body, hand, and foot geometry are original
 * preserved vector assets, rasterized at 3x; pose and scenery run in Phaser. */
export class Traveler extends Phaser.GameObjects.Container {
  private art:Phaser.GameObjects.Graphics;
  private parts?:NativeParts;
  private outfit:Outfit;
  private facing=1;
  private lastPose={vx:0,vy:0,time:0};
  constructor(scene:Phaser.Scene,x:number,y:number,outfit:Outfit){
    super(scene,x,y);this.outfit=outfit;this.art=scene.add.graphics();this.add(this.art);
    if(Object.keys(ASSET_TEXTURES).every(key=>scene.textures.exists(key))){
      const image=(key:string,w:number,h:number)=>{const sprite=scene.add.image(0,0,key).setDisplaySize(w,h);this.add(sprite);return sprite;};
      const backFoot=image('classic-foot',16.5,5.1);
      const body=image('classic-body',30.8,38);
      const frontFoot=image('classic-foot',16.5,5.1);
      const hands=[image('classic-hand',8.5,8.5),image('classic-hand',8.5,8.5)];
      const head=image('classic-headskin',60,36);
      const hair=scene.add.graphics();this.add(hair);
      const eyes=image('classic-eyes',46.8,22.4);
      const detail=scene.add.graphics();this.add(detail);
      this.parts={body,head,eyes,hands,feet:[backFoot,frontFoot],hair,detail};
    }
    scene.add.existing(this);this.setDepth(20);this.setMotion(0,0,0);
  }
  setOutfit(outfit:Outfit):void{this.outfit=outfit;this.setMotion(this.lastPose.vx,this.lastPose.vy,this.lastPose.time);}
  setMotion(vx:number,vy:number,time:number):void{
    this.lastPose={vx,vy,time};if(Math.abs(vx)>3)this.facing=vx<0?-1:1;
    const moving=Math.abs(vx)>4,air=Math.abs(vy)>30,f=this.facing;
    const t=time*.015,step=moving?Math.sin(t):0;
    const bounce=air?-2:moving?-Math.abs(Math.cos(t))*2.5:Math.sin(time*.0023)*.55;
    const skin=this.outfit==='violet'?0xcd9369:0xbb8256,hair=0x392e26,shirt=outfits[this.outfit],p=new Pen(this.art.clear());
    if(this.parts){this.drawNative(step,bounce,air,skin);return;}
    // Understated shadow. Limbs are drawn from bent joints, never thick trousers.
    this.art.fillStyle(C.ink,air?.08:.12).fillEllipse(0,2,air?24:34,5);
    const leg=(side:number)=>{
      const hip=side*4,kneeX=air?side*14+f*7:side*5+step*side*12;
      const kneeY=air?-23:-20-Math.max(0,-step*side)*5;
      const footX=air?side*19-f*5:side*6+step*side*20;
      const footY=air?-12+side*4:-3-Math.max(0,-step*side)*9;
      p.path([hip,-35+bounce,kneeX,kneeY,footX,footY],C.ink,2.6);
      p.ellipse(footX+f*3,footY,15,5.5,C.ink,C.ink,1);
    };
    leg(-1);
    // Tiny rounded bean torso, with the shirt hem subtly narrower at the bottom.
    p.ellipse(0,-51+bounce,27,35,shirt,C.ink,2);
    p.poly([-11,-48+bounce,11,-48+bounce,9,-35+bounce,-8,-35+bounce],shirt,C.ink,0);
    p.path([-10,-41+bounce,-8,-35+bounce,9,-35+bounce,11,-42+bounce],C.ink,1.8);
    p.line(-5,-66+bounce,5,-66+bounce,C.ink,1.5);
    leg(1);
    const hands=(side:number)=>{
      const hx=side*22+(air?f*6:step*side*6),hy=-43+bounce+(air?-16:step*side*6);
      // Hands float just off the shirt, as in the classic simple illustration rig.
      p.ellipse(hx,hy,10,11,skin,C.ink,1.6);
      p.ellipse(hx-side*4,hy-2,5,6,skin,C.ink,1.2);
    };
    hands(-1);hands(1);
    const hy=-83+bounce;
    p.ellipse(0,hy,61,43,skin,C.ink,2.2);
    // Costumes include original hair and headwear, so NPCs have a readable silhouette.
    if(this.outfit==='violet'){
      p.ellipse(-f*24,hy-23,22,23,0x7b7275,C.ink,2);
      p.poly([-30,hy+1,-31,hy-16,-20,hy-25,-4,hy-25,10,hy-23,25,hy-16,29,hy-7,16,hy-13,4,hy-18,-7,hy-12,-20,hy-6,-21,hy+9],0x7b7275,C.ink,2);
    }else if(this.outfit==='coral'){
      p.poly([-28,hy-2,-29,hy-20,-17,hy-28,7,hy-28,23,hy-19,25,hy-8,9,hy-15,-11,hy-12,-22,hy+1],hair,C.ink,1.8);
      p.poly([-29,hy-20,-24,hy-31,-9,hy-35,12,hy-30,22,hy-22],C.ochre,C.ink,2);
      p.poly([-28,hy-21,22,hy-23,35*f,hy-16,8,hy-14],C.ochre,C.ink,2);
    }else{
      p.poly([-29,hy-4,-29,hy-17,-21,hy-22,-22,hy-29,-10,hy-26,-2,hy-32,7,hy-26,20,hy-26,28,hy-17,28,hy-11,15,hy-18,1,hy-15,-14,hy-12,-22,hy-3],hair,C.ink,1.8);
    }
    // The large eyes protrude above the head; the smaller far eye establishes 3/4 view.
    for(const [ex,ey,ew,eh] of [[-f*4,hy-17,19,25],[f*15,hy-15,24,30]]){
      p.ellipse(ex,ey,ew,eh,0xfffdf3,C.ink,1.8);
      p.line(ex-ew*.44,ey-eh*.23,ex+ew*.44,ey-eh*.23,C.ink,1.1);
      p.ellipse(ex+f*3.5,ey+1,4.5,5.5,C.ink,C.ink,0);
    }
    if(this.outfit==='violet'){
      p.line(-f*21,hy-14,-f*13,hy-15,C.ink,1.5);
      // Fine wire spectacles leave the unmistakable large white eyes visible.
      this.art.lineStyle(1.2,C.deep).strokeEllipse(-f*4,hy-13,22,20).strokeEllipse(f*15,hy-11,26,24);
    }
    // No nose or ears. One tiny curved mouth does all the expression work.
    p.path([-2+f*7,hy+13,3+f*7,hy+15,8+f*7,hy+13],C.ink,1.6);
  }
  private drawNative(step:number,bounce:number,air:boolean,skin:number):void{
    const parts=this.parts!,f=this.facing,p=new Pen(this.art);
    this.art.fillStyle(0x000000,air?.06:.12).fillEllipse(0,2,air?24:32,4);
    parts.body.setPosition(0,-51+bounce).setFlipX(f<0).setTint(outfits[this.outfit]);
    for(let index=0;index<2;index++){
      const side=index===0?-1:1;
      const kneeX=air?side*13+f*7:side*4+step*side*11;
      const kneeY=air?-23:-20-Math.max(0,-step*side)*5;
      const footX=air?side*19-f*5:side*6+step*side*19;
      const footY=air?-12+side*4:-3-Math.max(0,-step*side)*9;
      p.path([side*4,-35+bounce,kneeX,kneeY,footX,footY],0x161916,2.1);
      parts.feet[index].setPosition(footX+f*3,footY).setFlipX(f<0).setTint(0x191b18);
      const hx=side*22+(air?f*6:step*side*6),hy=-43+bounce+(air?-16:step*side*6);
      parts.hands[index].setPosition(hx,hy).setTint(skin);
    }
    const hy=-80+bounce;
    parts.head.setPosition(0,hy).setTint(skin);
    parts.eyes.setPosition(f*.3,hy-15).setFlipX(f<0);
    const h=new Pen(parts.hair.clear());
    if(this.outfit==='violet'){
      h.ellipse(-f*24,hy-23,22,23,0x7b7275,C.ink,1.6);
      h.poly([-30,hy+1,-31,hy-16,-20,hy-25,-4,hy-25,10,hy-23,25,hy-16,29,hy-7,16,hy-13,4,hy-18,-7,hy-12,-20,hy-6,-21,hy+9],0x7b7275,C.ink,1.5);
    }else if(this.outfit==='coral'){
      h.poly([-28,hy-2,-29,hy-20,-17,hy-28,7,hy-28,23,hy-19,25,hy-8,9,hy-15,-11,hy-12,-22,hy+1],0x392e26,C.ink,1.5);
      h.poly([-29,hy-20,-24,hy-31,-9,hy-35,12,hy-30,22,hy-22],C.ochre,C.ink,1.6);
      h.poly([-28,hy-21,22,hy-23,35*f,hy-16,8,hy-14],C.ochre,C.ink,1.6);
    }else{
      h.poly([-29,hy-4,-29,hy-17,-21,hy-22,-22,hy-29,-10,hy-26,-2,hy-32,7,hy-26,20,hy-26,28,hy-17,28,hy-11,15,hy-18,1,hy-15,-14,hy-12,-22,hy-3],0x392e26,C.ink,1.5);
    }
    const detail=new Pen(parts.detail.clear());
    detail.path([-2+f*7,hy+10,3+f*7,hy+12,8+f*7,hy+10],0x252823,1.25);
  }
}
