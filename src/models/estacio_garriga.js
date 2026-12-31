// The rendered station building and its platform canopy share a cadastral outline.
export const meta = {
  id: 'estacio_garriga', kind: 'landmark', name: 'Estació de la Garriga',
  about: 'The Granollers–Vic railway reached La Garriga on 8 July 1875. Railway workers once lived above the station.',
  at: [41.68458421,2.2887695],
  covers: [[[7.4,-6.6],[8.6,6.6],[.1,7.7],[-7,8.4],[-8.1,-6.7],[-1,-7.2]]],
};
export function build(k,detail) {
  const {box,plate,archPts,roof,rod,put} = k, plain=[], window=[], matte=[], metal=[], stone=[], extra=[];
  const red=0xad423a, cream=0xf2e5ce, iron=0x46534f, dark=0x463930;
  // +z looks onto Ronda del Carril. The platform is on the other side.
  plain.push(box(14.86,8.66,8.32,red,0,3.8,3.24),box(15.32,.32,8.8,cream,0,8.07,3.24),
    box(15.13,.22,8.57,cream,0,4.27,3.24),roof(15.66,9.1,1.77,0x854d38,'gable',8.23).translate(0,0,3.24));
  stone.push(box(15.02,1.16,8.48,0xbca88e,0,.07,3.24));
  for (const s of [-1,1]) {
    const face=(slot,...g)=>slot.push(...put(g,{at:[0,0,3.24+s*4.16],rot:[0,s===1?0:Math.PI,0]}));
    for (const x of [-7.2,7.2]) face(plain,box(.56,8.37,.35,cream,x,3.92,0));
    for (const x of [-4.8,0,4.8]) for(const y of [.15,5.04]){
      const door=!x&&y<1, w=door?2.45:1.55,h=door?3.38:y<1?2.18:2.26, base=y+(y<1&&!door?1.18:0);
      face(plain,plate(archPts(w+.44,h+.28,'segment'),.24,cream).translate(x,base-.12,.04),
        box(w+.58,.14,.42,cream,x,base-.06,.09),box(.37,.32,.32,cream,x,base+h+.08,.075));
      face(window,plate(archPts(w,h,'segment'),.12,dark).translate(x,base,.17));
      if (!detail) {
        face(matte,box(.08,h,.12,iron,x,base+h/2,.27),box(w,.1,.1,iron,x,base+h-.63,.24));
        if(!door) for(let j=-3;j<=3;j++) face(metal,box(.028,h-.24,.03,iron,x+j*.19,base+h/2-.09,.29));
      }
    }
    const side=(slot,...g)=>slot.push(...put(g,{at:[7.43*s,0,3.24],rot:[0,s*Math.PI/2,0]}));
    side(plain,plate([[-4.17,8.17],[0,9.92],[4.17,8.17]],.2,red),
      k.torus(.35,.099,cream,0,8.84,.14),box(.37,8.36,.44,cream,3.98,3.92,0),box(.37,8.36,.44,cream,-3.98,3.92,0));
    side(matte,k.cyl(.34,.34,.06,iron,14,0,8.84,.14,Math.PI/2));
    for(const t of [-1,1]) side(plain,box(4.79,.19,.32,cream,t*2.17,9.035,.13,0,0,-t*.376));
    face(plain,box(4.38,.69,.38,cream,0,4.27,.2));
    if(!detail) {
      const card=k.card(4.18,.59,0,4.27,.403);
      put(card,{at:[0,0,3.24+s*4.16],rot:[0,s===1?0:Math.PI,0]});
      put(card,{rot:[0,1.67,0]});
      extra.push(k.decal(card,512,80,(c,w,h)=>{
        c.fillStyle='#efe8dc'; c.fillRect(0,0,w,h); c.fillStyle='#263a42'; c.font='bold 54px sans-serif'; c.textAlign='center'; c.fillText('La Garriga',w/2,60);
      },{key:'estacio-garriga'}));
    }
  }
  metal.push(box(15.7,.18,6.33,iron,0,4.86,-3.96,-.036));
  for (const x of [-6.4,-2.14,2.14,6.4]) {
    metal.push(box(.14,5.12,.14,iron,x,2.25,-5.7),rod([x,3.28,-5.7],[x,4.78,-1.25],.065,iron),rod([x,3.68,-5.7],[x,4.62,-7.04],.06,iron));
  }
  for(const g of [plain,stone,metal,matte,window]) put(g,{rot:[0,1.67,0]});
  return {parts:{plain,stone,metal,matte,window},extra};
}
