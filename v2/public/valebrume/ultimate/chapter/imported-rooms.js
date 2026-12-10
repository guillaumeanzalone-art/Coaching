(function(root){
'use strict';
const rectangle=[[16,48,240,240],[112,240,144,256]];
const cross=[[80,48,176,112],[16,112,240,176],[80,176,176,240],[112,240,144,256]];
// Art coordinates stay in the export's 256 px canvas. Footprints describe the
// parts at ground level. Tall furniture is drawn separately where layers exist.
const rooms={
 sunken:{name:'La Crypte engloutie',format:'combat',floor:rectangle,neck:[111,171,60],sample:[112,96],
  pieces:[[70,26,79,81,37],[7,29,77,16,48],[190,34,80,201,48],[174,104,148,179,115],[9,102,204,20,112],[179,160,237,187,176]],
  blocks:[[55,54,112,79],[17,66,33,81],[190,121,232,146],[18,116,38,202],[192,181,238,240]]},
 ossuary:{name:'La Chambre de l’ossuaire',format:'elite',floor:rectangle,neck:[102,174,60],sample:[112,109],
  blocks:[[18,46,74,89],[16,104,72,147],[207,55,238,111],[218,161,239,197],[16,211,52,239]]},
 bone:{name:'Le Carrefour des os',format:'ambush',floor:cross,neck:[82,112,119],sample:[113,126],
  blocks:[[112,62,143,80],[148,71,172,90],[18,139,44,174],[80,190,115,239]]},
 cinder:{name:'La Galerie des braises',format:'corridor',
  floor:[[16,80,240,208],[0,152,16,176],[240,152,256,176],[112,208,144,224]],neck:[111,169,91],sample:[119,130],
  pieces:[[6,42,100,16,52],[71,46,96,82,56],[4,118,168,16,129],[10,162,204,17,171],[181,170,207,178,77]],
  blocks:[[19,84,54,100],[80,82,108,96],[17,147,62,169],[25,184,55,205],[187,192,237,208],[177,84,239,128]]},
 emberforge:{name:'La Forge des braises',format:'combat',floor:rectangle,neck:[90,145,60],sample:[119,126],
  pieces:[[11,22,77,17,33],[57,13,70,67,23],[141,43,113,151,53],[8,98,155,18,108],[7,159,238,16,169],[177,172,238,186,182]],
  blocks:[[23,53,58,79],[68,51,92,70],[151,57,235,114],[19,118,98,154],[16,193,78,238],[187,199,238,239]]},
 ashstore:{name:'Les Réserves de cendre',format:'ambush',floor:rectangle,neck:[96,171,60],sample:[109,117],
  pieces:[[6,32,75,16,41],[177,16,89,187,26],[6,78,175,16,84],[153,90,161,163,98],[7,182,238,17,185],[164,187,237,174,193]],
  blocks:[[16,58,49,76],[188,58,237,89],[16,109,48,173],[165,104,234,162],[17,210,65,239],[176,211,238,239]]},
 ashforge:{name:'La Fourche des forges',format:'corridor',floor:cross,neck:[111,147,60],sample:[112,113],
  pieces:[[71,34,78,25,43],[132,28,86,142,37],[170,106,141,180,116],[204,116,145,215,127],[134,176,237,145,187],[71,194,238,25,147]],
  blocks:[[81,61,109,79],[146,62,174,86],[180,122,216,141],[215,132,237,144],[147,197,176,237],[81,212,111,239],[19,121,76,165]]},
 embervault:{name:'La Chambre de la braise',format:'elite',floor:rectangle,neck:[115,172,60],sample:[125,88],
  pieces:[[68,30,67,78,40],[177,23,85,188,37],[85,103,149,19,113],[189,87,173,199,96],[170,174,237,118,186]],
  blocks:[[81,55,111,69],[186,57,230,85],[96,125,158,150],[198,113,239,173],[177,193,237,239],[19,177,93,239]]},
};
const scale=2;
function complement(bounds,floors){
 const boundaries=[...new Set([bounds.y,bounds.y+bounds.h,...floors.flatMap(a=>[a[1],a[3]])])].sort((a,b)=>a-b);
 const walls=[];
 for(let i=1;i<boundaries.length;i++){
  const y=boundaries[i-1],end=boundaries[i];
  if(y<bounds.y||end>bounds.y+bounds.h)continue;
  const spans=floors.filter(a=>a[1]<=y&&a[3]>=end).sort((a,b)=>a[0]-b[0]);
  let x=bounds.x;
  for(const [left,,right] of spans){
   if(left>x)walls.push({x,y,w:left-x,h:end-y,wall:true});
   x=Math.max(x,right);
  }
  if(x<bounds.x+bounds.w)walls.push({x,y,w:bounds.x+bounds.w-x,h:end-y,wall:true});
 }
 return walls;
}
function compose(key){
 const room=rooms[key],x=180-128*scale,y=192-room.floor[0][1]*scale;
 const convert=([a,b,c,d])=>[x+a*scale,y+b*scale,x+c*scale,y+d*scale];
 const [left,right,join]=room.neck;
 const gallery=[[67,108,293,168],[x+left*scale,164,x+right*scale,y+join*scale]];
 const bounds={x,y:108,w:256*scale,h:y+Math.max(...room.floor.map(a=>a[3]))*scale-108};
 const blocks=complement(bounds,[...room.floor.map(convert),...gallery]);
 for(const [a,b,c,d] of room.blocks.map(convert))blocks.push({x:a,y:b,w:c-a,h:d-b,wall:true});
 const props=(room.pieces||[]).map(([a,b,foot,sx,sy],i)=>({
  piece:key+'-'+i,x:x+a*scale,y:y+foot*scale,top:y+b*scale,shadowX:x+sx*scale,shadowY:y+sy*scale,
 }));
 return {name:room.name,bounds,blocks,props,format:room.format,
  entry:[180,bounds.y+bounds.h-56],art:{key,x,y,scale,gallery,sample:room.sample}};
}
root.VBChapterImports={rooms,compose};
})(globalThis);
