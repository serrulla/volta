// The look-out is at the north-east corner. The mosaic balcony faces Carrer de Manuel Raspall.
const house = [[-9,-7.2],[6.9,-8.3],[7.3,11.3],[3.3,11.5],[3.4,13.6],[-3.7,14],[-4,12],[-8,12]];
export const meta = {
  id: 'casa_barbey', name: 'Casa Barbey', kind: 'landmark',
  about: 'Manuel Joaquim Raspall finished this summer house in 1911. Look for its belvedere and the ceramic work on the garden wall.',
  at: [41.68329663,2.28709568], covers: [house],
  solid: [[[-14,-21],[-13.3,-6]], [[-13.2,-3],[-11.3,38]], [[-11.3,38],[15,36]]],
};

export function build(k, detail) {
  const { box, rod, plate, put, roof, cyl, torus } = k, plain=[], stone=[], window=[], matte=[], metal=[], paint=[];
  const pink=0xd6ac91, ivory=0xf0d6b3, leaf=0x5d714f, pine=0x465241, tile=0x9c5035, iron=0x303535, cream=0xeed4b0;
  // Local +z faces the street. The two open corners below the projecting upper floor are carried on piers.
  const B=(w,h,d,c,x,y,z)=>box(w,h,d,c,x,y,z);
  stone.push(B(12,3.8,14,0x948272,.7,1.52,.8),B(16,3.7,7,0xa38e79,.7,1.55,-3.4));
  plain.push(B(17,5.1,15.4,ivory,.7,5.94,.76),B(6.7,4.1,15.45,pink,.7,10.05,.77),
    B(5,7.8,6.8,ivory,11.45,3.75,1.3),B(6.75,12.25,4,pink,.7,5.9,6.95));
  const gable=[[-8.5,0],[8.5,0],[3.3,3.5],[-3.3,3.5]];
  plain.push(plate(gable,15.3,ivory).translate(.7,8.45,.76));
  for (const s of [-1,1]) {
    const x=.7+s*7.7;
    plain.push(B(.54,4.1,.54,cream,x,1.7,7.95),B(.82,.53,.82,ivory,x,3.27,7.95),
      box(6.8,.29,16.3,tile,.7+s*6.05,10.15,.74,0,0,-s*.574));
    stone.push(B(.82,.95,.82,0x938271,x,.28,7.95));
    for (const h of [3.4,8.35]) plain.push(B(17.25,.17,15.78,cream,.7,h,.75));
  }
  plain.push(roof(16.45,7.65,1.13,tile,'hip',12.04).rotateY(Math.PI/2).translate(.7,0,1.06),
    roof(7,5.9,1.34,tile,'hip',7.65).rotateY(Math.PI/2).translate(11.57,0,1.3));
  const stripes = (x,y,z,n,w=.2) => {
    for(let i=0;i<n;i++) paint.push(B(w,.21,.07,i%2?leaf:0xd9a343,x+(i-(n-1)/2)*w,y,z));
  };
  function opening(x,y,z,w,h,ang=0,shut=true) {
    const add=(slot,...g)=>slot.push(...put(g,{at:[x,y,z],rot:[0,ang,0]}));
    add(plain,B(w+.37,h+.32,.2,cream,0,h/2,.01),B(w+.52,.16,.42,0xb99674,0,-.02,.08));
    add(window,B(w,h,.09,0x594e40,0,h/2,.1));
    if(detail) return;
    add(matte,B(.07,h,.12,pine,0,h/2,.16),B(w,.08,.1,pine,0,h*.72,.16));
    if(shut) for(const s of [-1,1]){
      add(matte,B(w*.35,h,.12,0x897755,s*w*.33,h/2,.18));
      for(let j=1;j<12;j++) add(matte,B(w*.34,.032,.08,0x564f39,s*w*.33,h*j/12,.25));
    }
    for (let j=-2;j<=2;j++) add(paint,B(.18,.16,.08,j%2?0xa16436:pine,j*.21,h+.14,.12));
  }
  for(const s of [-1,1]){
    opening(.7+s*1.72,4.26,9,1.32,2.75);
    opening(.7+s*1.72,1.12,9,1.12,2.35);
    opening(.7+s*5.7,4.15,8.47,1.26,3.45);
    for(const z of [-4.6,-1.7,1.65,5.5]) opening(.7+s*8.52,4.23,z,1.15,2.75,s*Math.PI/2);
    for(const x of [3.43,4.03,7.6]) plain.push(B(.22,x>5?5.3:7.7,.34,cream,.7+s*x,x>5?6.03:7.21,8.48));
    stripes(.7+s*5.68,8.13,8.55,9);
  }
  for(let i=-1;i<=1;i++) opening(.7+i*2.08,9.24,8.99,1.03,2.07);
  for(let i=-2;i<=2;i++) opening(.7+i*2.85,4.28,-6.97,1.3,2.9,Math.PI);
  opening(13.99,4.25,1.4,1.45,2.4,Math.PI/2,false);
  // Blue and ochre ceramic panel, wrought-iron balcony and consoles.
  plain.push(B(5.5,.27,1.35,0xb69b81,.7,4.13,9.53));
  metal.push(B(5.55,.09,.09,iron,.7,5.27,10.16));
  for(const s of [-1,1]) metal.push(B(.08,.09,1.18,iron,.7+s*2.73,5.27,9.59));
  for(let i=-16;i<=16;i++) metal.push(B(.034,1,.04,iron,.7+i*.17,4.73,10.16));
  if(!detail) {
    for(let i=-4;i<=4;i++) metal.push(torus(.255,.026,iron,.7+i*.6,4.84,10.16));
    for(let i=-2;i<=2;i++) metal.push(rod([.7+1.24*i,3.12,8.93],[.7+1.24*i,4,10.1],.062,iron));
    for(let i=-4;i<=4;i++) for(let j=0;j<16;j++) {
      const col = Math.abs(i)===4 || j===0 || j===15 ? ((i+j)%2?0xe5ca84:0x608197) :
        (i===0 || j===10 && Math.abs(i)<3) ? 0x98432c : (i*i+(j-7)**2 < 13 ? 0xe7d4a9 : 0x638d9b);
      paint.push(B(.199,.199,.067,col,.7+i*.2,4.46+j*.2,9.02));
    }
    for(let i=-15;i<=15;i++) plain.push(B(.12,.25,.49,0x946549,.7+i*.23,11.92,9.07));
  }
  // Square belvedere, three tall lights on each side under a raised, curved centre.
  const tower=(slot,...gs)=>slot.push(...put(gs,{at:[-4.68,0,-4.24]}));
  tower(plain,B(6.15,16.27,5.45,pink,0,8.02,0),k.spire(3.43,16.1,17.92,tile,4,.65));
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2,d=i%2?3.08:2.75,w=i%2?2.74:3.1;
    const side=(slot,...gs)=>tower(slot,...put(gs,{rot:[0,a,0],at:[Math.sin(a)*d,0,Math.cos(a)*d]}));
    const crest=[[-w,0],[w,0],[w,.25],[1.3,1.17],[1.12,1.74],[.7,1.9],[0,2],[-.7,1.9],[-1.12,1.74],[-1.3,1.17],[-w,.25]];
    side(plain,plate(crest,.27,ivory).translate(0,16,.06),B(w*2+.22,.19,.38,cream,0,12.24,.06));
    for (const j of [-1,0,1]) {
      const h=j?2.95:3.83;
      side(plain,plate(k.archPts(1.09,h+.25),.25,cream).translate(j*1.31,12.76,.08));
      side(window,plate(k.archPts(.79,h),.16,0x433e35).translate(j*1.31,12.86,.19));
      if(!detail) side(matte,B(.06,h,.1,pine,j*1.31,12.86+h/2,.29),B(.8,.08,.1,pine,j*1.31,12.86+h*.71,.29));
    }
    for(let j=2;j<crest.length;j++){
      const [x,y]=crest[j-1],[u,v]=crest[j];
      side(plain,rod([x,16+y,.2],[u,16+v,.2],.085,0x925941));
    }
  }
  tower(metal,cyl(.036,.054,1.95,iron,8,0,18.48,0));
  for(const g of [plain,stone,window,metal,matte,paint]) put(g,{rot:[0,-Math.PI/2+.06,0]});
  // Low stone garden wall, scalloped ironwork and checkerboard caps. Leave the gate free.
  const fence=(x,z,u,v,n)=>{
    const a=Math.atan2(u-x,v-z),len=Math.hypot(u-x,v-z),span=len/n;
    const set=(slot,...gs)=>slot.push(...put(gs,{at:[x,0,z],rot:[0,a,0]}));
    set(stone,B(.37,1.25,len,0xae9f88,0,.24,len/2));
    set(metal,B(.045,.065,len,iron,0,1.82,len/2));
    for(let i=0;i<=n;i++){
      const l=i*span;
      set(stone,B(.56,2.4,.56,0xc0ad8e,0,.86,l),k.spire(.36,2.02,2.42,0xb18a57,4,.07).translate(0,0,l));
      if(detail) continue;
      for(let j=0;j<4;j++) set(paint,B(.58,.14,.145,j%2?pine:cream,0,1.86,l+(j-1.5)*.145));
      if(i<n) for(let j=1;j<16;j++) set(metal,B(.03,1.26-.26*Math.sin(j*Math.PI/16),.03,iron,0,1.41,l+j*span/16));
    }
  };
  fence(-14,-21,-13.3,-6,5); fence(-13.2,-3,-11.3,38,12); fence(-11.3,38,15,36,8);
  return {parts:{plain,stone,matte,metal,window,paint}};
}
