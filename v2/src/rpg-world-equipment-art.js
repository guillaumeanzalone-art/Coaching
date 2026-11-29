// Editable original pixel-art source, 48x48 transparent component cells.
// Coordinates are deliberately integer pixels; no external art or image service.
export const CELL=48
export const PIECES=['bow-wood','bow-recurve','bow-moon','coat-back','coat-front','vest','sword','staff','charm','crown','arrow']
export const PALETTE=['#000000','#302b30','#624535','#94643e','#cc975b','#f4dba4','#c8d5ce','#40565b','#647d80','#94a6a5','#b9c9bd','#304435','#526b45','#81965c','#b5c47e','#e2ba68','#7294bf','#d0b1ef','#f5f3dd']
export function pixelAtlas(){
 const width=CELL*4,height=CELL*3,data=new Uint8Array(width*height)
 let ox=0,oy=0
 const put=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<CELL&&y<CELL)data[(oy+y)*width+ox+x]=k}
 const rect=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,k)}
 const line=(points,k,w=1)=>{for(let i=1;i<points.length;i++){let [x,y]=points[i-1], [a,b]=points[i];const n=Math.max(Math.abs(a-x),Math.abs(b-y),1);for(let j=0;j<=n;j++)rect(Math.round(x+(a-x)*j/n)-Math.floor(w/2),Math.round(y+(b-y)*j/n)-Math.floor(w/2),w,w,k)}}
 const poly=(pts,k)=>{for(let y=0;y<CELL;y++)for(let x=0;x<CELL;x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if((b>y+.5)!==(d>y+.5)&&x+.5<(c-a)*(y+.5-b)/(d-b)+a)inside=!inside}if(inside)put(x,y,k)}line([...pts,pts[0]],1)}
 const draw=(name,fn)=>{const i=PIECES.indexOf(name);ox=i%4*CELL;oy=Math.floor(i/4)*CELL;fn()}
 draw('bow-wood',()=>{const p=[[12,5],[19,10],[23,17],[24,24],[23,31],[19,38],[12,43]];line(p,1,5);line(p,3,3);line([[13,6],[19,11],[22,17],[23,22]],4);line([[12,5],[12,43]],5);rect(22,21,5,7,2);line([[23,22],[25,26]],5)})
 draw('bow-recurve',()=>{const p=[[19,3],[11,6],[13,12],[22,16],[27,24],[22,32],[13,36],[11,42],[19,45]];line(p,1,5);line(p,7,3);line([[18,4],[13,7],[15,11],[23,16],[26,22]],9,2);line([[19,3],[19,45]],5);rect(24,20,6,9,2);line([[25,21],[28,26]],15)})
 draw('bow-moon',()=>{const p=[[22,3],[10,8],[12,14],[22,17],[27,24],[22,31],[12,34],[10,40],[22,45]];line(p,1,6);line(p,7,4);line([[22,3],[12,8],[14,13],[23,18],[27,24],[23,31],[14,35],[12,40],[22,45]],16,2);line([[22,3],[22,45]],6);rect(24,20,6,9,2);poly([[27,18],[30,24],[27,30],[24,24]],15)})
 draw('coat-back',()=>{poly([[12,3],[36,3],[40,13],[43,42],[34,40],[25,45],[16,40],[5,43],[8,14]],7);poly([[12,6],[24,9],[22,40],[16,37],[8,40]],8);poly([[28,8],[35,6],[39,38],[34,37],[27,41]],9);line([[24,10],[25,40]],6);line([[7,41],[16,38],[25,43],[34,38],[41,40]],2,2)})
 draw('coat-front',()=>{poly([[12,3],[19,4],[24,11],[29,4],[36,3],[42,13],[36,18],[33,15],[34,34],[29,36],[25,18],[23,18],[19,36],[13,34],[14,15],[9,18],[6,13]],8);poly([[11,5],[20,5],[24,12],[18,17],[10,14],[6,13]],10);poly([[29,5],[37,5],[42,13],[34,15],[25,12]],10);line([[18,17],[16,34]],6);line([[29,17],[32,34]],6);rect(22,14,4,4,15)})
 draw('vest',()=>{poly([[12,5],[20,3],[24,9],[28,3],[36,5],[35,30],[32,35],[16,35],[13,30]],11);poly([[16,9],[32,9],[32,25],[24,31],[16,25]],12);line([[17,12],[24,15],[31,12]],14,2);line([[16,31],[32,31]],15)})
 draw('sword',()=>{poly([[21,4],[24,0],[27,4],[27,25],[21,25]],6);line([[24,5],[24,23]],18);line([[17,25],[31,25]],1,4);line([[17,25],[31,25]],15,2);rect(22,27,4,10,2);rect(21,37,6,3,15)})
 draw('staff',()=>{line([[24,9],[24,44]],1,5);line([[24,9],[24,44]],3,3);poly([[24,1],[31,7],[29,15],[24,18],[19,15],[17,7]],16);rect(22,5,3,4,18)})
 draw('charm',()=>{line([[16,9],[24,24],[32,9]],15);poly([[24,18],[29,24],[24,30],[19,24]],15);rect(23,23,2,2,18)})
 draw('crown',()=>{poly([[11,12],[10,2],[17,7],[24,0],[31,7],[38,2],[37,12],[33,16],[15,16]],15);line([[15,13],[33,13]],5);rect(23,8,3,3,14)})
 draw('arrow',()=>{line([[5,24],[40,24]],2,2);line([[5,24],[40,24]],5);poly([[40,20],[47,24],[40,28]],6);line([[5,20],[10,24],[5,28]],10,2)})
 return {width,height,data}
}
// Optional local exporter: node v2/scripts/export-valebrume-equipment.mjs
