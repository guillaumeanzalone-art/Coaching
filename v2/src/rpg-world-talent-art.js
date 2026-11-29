// Original hand-drawn 32px indexed pixel art. No external assets.
export const TALENT_ICONS=['warrior','archer','mage','w_guard','w_wall','w_stance','w_power','w_cleave','a_range','a_snare','a_stride','a_speed','a_double','m_mana','m_frost','m_power','m_burst','a_precision']
export const TALENT_COLS=4,TALENT_CELL=32,TALENT_ROWS=Math.ceil(TALENT_ICONS.length/TALENT_COLS)
export const TALENT_PALETTE=['#000000','#202a30','#4b5966','#8296a3','#cbdce0','#f6efca','#79523c','#c0935e','#ebc571','#9e4e39','#eb774e','#ffd295','#3d6044','#74a76a','#b6dc8e','#4c829e','#84d1e5','#c2f3ff','#51446e','#9165bf','#d4a6ef','#fff0ff']
export function talentAtlas(){
 const width=TALENT_COLS*32,height=TALENT_ROWS*32,data=new Uint8Array(width*height)
 let ox=0,oy=0
 const put=(x,y,k)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<32&&y>=0&&y<32)data[(oy+y)*width+ox+x]=k}
 const rect=(x,y,w,h,k)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,k)}
 const line=(p,k,w=1)=>{for(let i=1;i<p.length;i++){const [a,b]=p[i-1],[c,d]=p[i],n=Math.max(Math.abs(c-a),Math.abs(d-b),1);for(let j=0;j<=n;j++)rect(Math.round(a+(c-a)*j/n)-Math.floor(w/2),Math.round(b+(d-b)*j/n)-Math.floor(w/2),w,w,k)}}
 const poly=(p,k)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++){let inP=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[c,d]=p[j];if((b>y+.5)!==(d>y+.5)&&x+.5<(c-a)*(y+.5-b)/(d-b)+a)inP=!inP}if(inP)put(x,y,k)}line([...p,p[0]],1)}
 const ring=(x,y,r,k)=>{for(let i=0;i<32;i++)for(let j=0;j<32;j++){let d=Math.hypot(j-x,i-y);if(d>=r-1&&d<=r+.4)put(j,i,k)}}
 const arrow=(x,y,z,t,k)=>{line([[x,y],[z,t]],1,4);line([[x,y],[z,t]],k,2);poly([[z,t],[z-8,t+1],[z-1,t+8]],k);line([[x+1,y-3],[x+4,y+1],[x-2,y+4]],k,2)}
 const blade=(x=0,y=0,k=4)=>{poly([[22+x,2+y],[28+x,3+y],[27+x,10+y],[12+x,23+y],[8+x,19+y]],k);line([[24+x,5+y],[11+x,19+y]],5);line([[6+x,17+y],[15+x,26+y]],1,4);line([[6+x,17+y],[15+x,26+y]],8,2);line([[9+x,23+y],[3+x,29+y]],6,4)}
 const shield=(k=3)=>{poly([[5,5],[16,2],[27,5],[25,20],[16,29],[7,20]],k);line([[8,7],[16,5],[24,7]],4,2);line([[16,6],[16,25]],5,2);line([[9,14],[23,14]],8,2)}
 const draw=(id,fn)=>{const i=TALENT_ICONS.indexOf(id);ox=i%4*32;oy=Math.floor(i/4)*32;fn()}
 draw('warrior',()=>{blade();line([[2,13],[7,8],[14,5]],10,2);line([[18,28],[25,23],[29,17]],8,2)})
 draw('archer',()=>{ring(17,15,12,13);ring(17,15,6,14);arrow(4,28,27,5,8);rect(16,14,3,3,5)})
 draw('mage',()=>{poly([[19,1],[6,17],[15,16],[10,30],[27,11],[18,12]],16);line([[19,4],[10,15],[17,14],[14,23]],17,2)})
 draw('w_guard',()=>{shield();poly([[12,9],[20,9],[22,16],[16,23],[10,16]],2);line([[16,10],[16,21]],4)})
 draw('w_wall',()=>{for(let y=5;y<26;y+=7)for(let x=3+(y===12?4:0);x<28;x+=9){rect(x,y,8,6,1);rect(x+1,y+1,6,4,3);line([[x+1,y+1],[x+6,y+1]],4)}line([[3,27],[28,27]],8,2)})
 draw('w_stance',()=>{shield(15);ring(16,15,14,16);line([[4,22],[2,16],[3,10]],17,2);line([[28,22],[30,16],[29,10]],17,2)})
 draw('w_power',()=>{poly([[5,18],[7,10],[11,8],[14,10],[16,6],[20,7],[22,10],[26,12],[27,19],[20,27],[12,28]],7);line([[11,11],[11,17],[22,17]],6,2);line([[15,8],[15,14]],8,2);line([[20,9],[20,14]],8,2)})
 draw('w_cleave',()=>{blade(-1,0,10);line([[3,7],[11,3],[23,2],[29,7]],11,2);line([[3,12],[11,8]],8,2)})
 draw('a_range',()=>{poly([[2,16],[8,9],[16,6],[24,9],[30,16],[24,22],[16,25],[8,22]],14);ring(16,16,7,12);rect(13,13,6,6,1);rect(15,13,2,2,5)})
 draw('a_snare',()=>{arrow(5,27,27,5,14);for(const y of [16,22,28])line([[4,y],[13,y-5],[22,y]],12,2);line([[7,12],[7,28]],13,2);line([[19,9],[19,25]],13,2)})
 draw('a_stride',()=>{poly([[16,3],[24,5],[22,16],[26,21],[29,24],[28,28],[12,28],[8,24],[12,16]],6);line([[17,6],[23,7],[20,17]],8,2);line([[2,10],[10,10],[6,6]],16,2);line([[1,17],[8,17]],16,2)})
 draw('a_speed',()=>{arrow(7,27,28,6,8);line([[2,19],[10,11]],13,2);line([[2,13],[8,7]],14,2);line([[13,29],[20,22]],14,2)})
 draw('a_double',()=>{arrow(2,20,20,2,8);arrow(12,30,30,12,14)})
 draw('m_mana',()=>{poly([[10,3],[22,3],[22,8],[19,9],[19,13],[26,20],[25,27],[20,30],[12,30],[7,27],[6,20],[13,13],[13,9],[10,8]],15);poly([[10,20],[22,17],[24,24],[21,27],[11,27],[8,23]],16);rect(10,4,12,3,8);rect(11,19,2,5,17)})
 draw('m_frost',()=>{for(const p of [[[16,2],[16,30]],[[4,8],[28,24]],[[4,24],[28,8]]])line(p,16,3);for(const [x,y] of [[16,6],[16,26],[8,10],[24,22],[8,22],[24,10]]){rect(x-2,y-2,5,5,17)}rect(14,14,5,5,5)})
 draw('m_power',()=>{poly([[16,1],[27,11],[24,24],[16,30],[8,24],[5,11]],19);poly([[16,5],[23,13],[16,25],[9,13]],20);line([[16,7],[12,13],[16,20]],21,2);ring(16,15,14,18)})
 draw('m_burst',()=>{poly([[16,1],[20,10],[29,5],[24,14],[31,19],[21,20],[24,30],[16,24],[8,30],[11,20],[1,19],[8,14],[3,5],[12,10]],19);poly([[16,8],[21,14],[24,19],[17,22],[10,19],[11,13]],20);rect(14,14,5,5,21)})
 draw('a_precision',()=>{arrow(4,28,27,5,8);poly([[20,2],[29,2],[29,11],[25,8],[22,11],[22,7],[17,7]],4);line([[23,5],[27,4]],5,2);line([[3,14],[12,14]],14,2)})
 return {width,height,data}
}
