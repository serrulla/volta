// Historic street and courtyard wings, with the low glazed gallery facing the gardens.
const baths = [[40.4,-14.1],[21,-9.7],[28.8,23.5],[15.5,26.6],[8.2,-4.6],[-2.5,-2.1],[.7,11.8],[-14,15.2],[-19.7,-17.5],[-10.7,-19.1],[.9,-20],[8.8,-25.2],[39.9,-27]];
const gallery = [[-14,15.2],[.7,11.8],[1.9,16.8],[-13.1,20.3]];
export const meta = {
  id: 'balneari_blancafort', name: 'Hotel Spa Balneari Blancafort', kind: 'landmark',
  at: [41.68210809,2.28643811], covers: [baths,gallery],
  about: 'Joan Blancafort opened his thermal baths on Carrer dels Banys in 1840. The family enlarged the hotel in 1875.',
};
export function build(k, detail) {
  const { box, prism, plate, archPts, put, torus } = k;
  const plain=[], stone=[], window=[], metal=[], matte=[];
  const red=0xb75f51, rose=0xc87461, cream=0xf5dfbd, trim=0xe6c6a0, iron=0x343936, wood=0x573d34;
  plain.push(prism(baths,-.7,15.25,red),prism(gallery,-.7,7.56,rose));
  stone.push(prism(baths,15.25,15.43,trim),prism(gallery,7.56,7.76,cream),prism(baths,-.65,.37,0x966759));
  // Local x runs along a façade and +z projects out into the street.
  function wall(r,i) {
    const [u,v]=r[i], [x,z]=r[(i+1)%r.length], w=Math.hypot(u-x,v-z);
    const add=(slot,...g)=>slot.push(...put(g,{at:[x,0,z],rot:[0,Math.atan2(z-v,u-x),0]}));
    const band=(y,h,d,c)=>add(plain,box(w,h,d,c,w/2,y,0));
    const rail=(x,y,len,d,c)=>{
      add(stone,box(len+.22,.17,d+.19,c,x,y,d/2));
      add(metal,box(len,.065,.065,iron,x,y+.94,d));
      if (!detail) for(let j=0;j<=10;j++) add(metal,box(.025,.88,.036,iron,x-len/2+len*j/10,y+.48,d));
      for(const s of [-1,1]) add(metal,box(.048,.93,d,iron,x+s*len/2,y+.46,d/2));
    };
    if (r===gallery) {
      band(3.83,.21,.38,cream); band(7.65,.22,.46,cream); band(8.67,.18,.39,cream);
      const n=Math.round(w/2.61), size=w/n;
      for(let j=0;j<n;j++){
        const x=size*(j+.5);
        for(const y of [.05,4.14]){
          const h=y<1?3.58:3.26;
          add(plain,plate(archPts(size-.06,h),.2,cream).translate(x,y,.035));
          add(window,plate(archPts(size-.38,h-.19),.1,wood).translate(x,y,.17));
          if(!detail) add(matte,box(.08,h-.2,.09,wood,x,y+h/2,.26),box(size-.38,.1,.1,wood,x,y+2.03,.26));
        }
        add(stone,box(.35,1.08,.38,cream,j*size,8.15,0));
        if(!detail) for(let l=1;l<8;l++) add(stone,k.cyl(.065,.092,.89,cream,6,(j+l/8)*size,8.17,0));
      }
      return;
    }
    for (const y of [3.76,7.33,10.96,14.55]) band(y,.105,.24,trim);
    band(14.86,.23,.47,cream); band(15.56,.54,.2,red); band(15.87,.12,.32,trim);
    const street=i===7, n=street?8:Math.max(1,Math.round(w/3.6));
    for(let j=0;j<n;j++){
      const x=(j+.5)*w/n;
      for(let l=0;l<4;l++){
        const y=l===0?.97:l*3.59+.25, h=l===0?1.82:2.55, width=l?1.33:1.04;
        if(l) add(plain,box(width+.25,h+.22,.17,cream,x,y+h/2,.03));
        add(window,box(width,h,.12,0x51483f,x,y+h/2,.11));
        if(!detail) {
          add(matte,box(.076,h,.11,wood,x,y+h/2,.18),box(width,.075,.11,wood,x,y+h*.76,.18));
          if(!l) for(let a=-2;a<=2;a++) add(metal,box(.027,h,.06,iron,x+a*.18,y+h/2,.23));
        }
        if(l && (street || i===6)) rail(x,y,1.62,i===6?.95:.48,i===6?cream:trim);
      }
    }
    if(street) {
      for(const s of [.25,w-.25]) add(stone,box(.39,12.25,.25,trim,s,9.78,.04));
      for(const y of [5.26,8.88,12.55]) add(matte,torus(.4,.089,trim).translate(w-4.1,y,.14),k.cyl(.36,.36,.15,wood,18).rotateX(Math.PI/2).translate(w-4.1,y,.075));
    }
    if(i===6) {
      const curve=Array.from({length:19},(_,j)=>[w*j/18,15.81+1.04*Math.sin(j*Math.PI/18)**2]);
      add(plain,plate([[0,15.4],...curve,[w,15.4]],.36,red));
      for(let j=1;j<curve.length;j++) add(stone,k.rod([...curve[j-1],.17],[...curve[j],.17],.09,cream,.09,6));
    }
  }
  for(let i=0;i<baths.length;i++) wall(baths,i);
  for(const i of [1,2,3]) wall(gallery,i);
  return {parts:{plain,stone,window,metal,matte}};
}
