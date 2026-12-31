// The west front looks over the plaça. Nave and belfry dimensions from Campaners, attached buildings from the Cadastre.
const plan = [[-31.7,9.1],[-29.6,-11.7],[-24.5,-11.6],[-24.1,-16.6],[6.5,-16.4],[9,-13.3],[14,-13.3],[24,-11.4],[24,-5],[37.4,-5],[37.4,0],[32,0],[32,15],[-26,14],[-26,10]];
export const meta = {
  id: 'sant_esteve_garriga', kind: 'landmark', name: 'Sant Esteve de la Garriga',
  about: 'In 1737 the parish moved here from La Doma, across the Congost. The clock bells sit above the octagonal belfry.',
  at: [41.68526852, 2.28640224], covers: [plan],
  solid: [[[-31,-8],[-37,-7],[-38,5],[-31,6]]],
};

export function build(k, detail) {
  const { box, cyl, torus, rod, plate, put, archPts, roof, lathe } = k, stone = [], plain = [], matte = [], metal = [], glass = [];
  const cream = 0xe7d6b5, trim = 0xcbb89c, sill = 0x9c9081, tile = 0x99533c, iron = 0x302d28, dark = 0x302920;
  const move = (g, x, y, z) => g.translate(x, y, z);
  const arch = (w, h, x, y, z, c, rise) => move(plate(archPts(w,h,rise), .15,c), x,y,z);
  // A deep nave with lower aisles, a semicircular apse, chapels and the parish rooms behind.
  stone.push(k.prism(plan,-.5,6.6,trim), box(40,13,20,cream,-10,6,-1), box(38,19,12.2,trim,-11,9,-1),
    cyl(6.1,6.1,18.5,trim,24,8,9.25,-1), box(30,10.5,6,trim,-9,5,-13));
  plain.push(roof(39,13,2.1,tile,'gable',18.5).translate(-11,0,-1), cyl(.1,6.5,2.1,tile,24,8,19.5,-1),
    roof(40,21.5,3.8,tile,'gable',12.4).translate(-10,0,-1), roof(31,6.8,1.6,tile,'hip',10.2).translate(-9,0,-13),
    roof(22,18,2,tile,'hip',6.6).translate(21,0,5), box(33,.32,4.7,tile,-9.5,6.65,11.9));
  for (const sign of [-1,1]) for (let i=0;i<5;i++) {
    const x=-25+6.6*i;
    stone.push(box(.8,13.2,1.1,sill,x,6.5,-1+sign*10));
    glass.push(arch(1.35,2.9,0,0,0,0x423e38).rotateY(sign<0?Math.PI:0).translate(x+3.1,14.7,-1+sign*6.12));
  }
  for (let x=-23;x<32;x+=4) for (const y of [1.7,4.5]) {
    const z=14.75+x*.022;
    matte.push(box(1.15,1.55,.14,dark,x,y,z));
    if (!detail) plain.push(box(1.42,.15,.36,trim,x,y-.8,z));
  }
  for (let i=0;i<5;i++) {
    const x=-21+i*6;
    plain.push(box(.48,10.7,.48,trim,x-2.6,5,-16.13),box(5.96,.28,.46,sill,x,9.98,-16.09));
    glass.push(arch(1.37,3.8,0,0,0,0x423e38).rotateY(Math.PI).translate(x,4.75,-16.08));
    if (!detail) for (const dx of [-.4,0,.4]) metal.push(box(.04,3.4,.08,iron,x+dx,6.45,-16.19));
  }
  // The façade is a little off the axis of the church. Work in its own coordinates, facing +z.
  const face = (slot,...gs) => slot.push(...put(gs,{rot:[0,-Math.PI/2-.083,0],at:[-30.65,0,-1.25]}));
  const top = [[-10.4,14.4],[-9.5,14.4],[-6.1,15.6],[-6.1,18.9],[-5.5,18.9],[0,20.8],[5.5,18.9],[6.1,18.9],[6.1,15.6],[9.5,14.4],[10.4,14.4]];
  face(stone,plate([[-10.4,-.4],...top,[10.4,-.4]],1,cream));
  for (let i=1;i<top.length;i++) {
    const [x,y]=top[i-1],[a,b]=top[i]; if (a===x) continue;
    for (const [dy,h,d,c] of [[0,.32,1.45,sill],[-.29,.17,1.23,trim],[.2,.09,1.6,trim]])
      face(plain,box(Math.hypot(a-x,b-y)+.12,h,d,c,(x+a)/2,(y+b)/2+dy,.05,0,0,Math.atan2(b-y,a-x)));
  }
  face(metal,box(.075,1.24,.075,iron,0,21.47,0),box(1.1,.08,.08,iron,0,21.65,0));
  for (const [y,r] of [[13.4,1.32],[18.35,.24]]) {
    face(glass,cyl(r,r,.12,0x302e3a,36,0,y,.54,Math.PI/2));
    face(plain,torus(r,.11,sill,0,y,.62),torus(r*1.16,.12,trim,0,y,.62));
    if (!detail && r>1) for (let i=0;i<8;i++) face(metal,box(.035,2*r,.04,iron,0,y,.63,0,0,i*Math.PI/8));
  }
  // Split pediment, scrolls and a statue over paired oak doors.
  face(matte,arch(3.1,5,0,1.85,.62,dark,'segment'),arch(1.35,2.25,0,8.85,.62,0x625648));
  face(plain,k.pediment(5.8,1.05,.55,trim,sill).translate(0,7.36,.74),box(3.15,.28,.7,sill,0,11.07,.8));
  for (let i=0;i<13;i++) face(stone,box(10.3-i*.15,.18+i*.145,.44,sill,0,i*.0725,5.9-i*.415));
  for (const s of [-1,1]) {
    face(stone,box(1,5.7,.64,trim,s*2.35,4.65,.79),box(.43,2.42,.48,trim,s*1.12,9.76,.75),
      box(1.55,.4,.98,sill,s*2.35,7.63,.88),box(1.38,.55,1,sill,s*2.35,2.14,.86),
      k.spire(.43,7.89,9.28,trim).translate(s*2.35,0,.92));
    face(plain,box(.29,4.83,.5,sill,s*1.69,4.2,.77),box(1.25,2.25,2.1,sill,s*5.25,.78,1.6));
    if (detail) continue;
    for (let i=0;i<4;i++) face(matte,box(1.19,.87,.11,0x584739,s*.76,2.58+i*1.09,.73),box(.98,.68,.13,0x43362e,s*.76,2.58+i*1.09,.76));
    for (const [x,y,r] of [[2.93,4.15,.39],[1.38,8,.52],[1.48,9.2,.28],[.77,10.74,.22]]) face(plain,torus(r,.11,trim,s*x,y,.88));
    for (let i=0;i<5;i++) face(plain,box(1.22,.13,.86,i%2?trim:sill,s*2.35,6.8+i*.18,.83));
  }
  if (!detail) {
    face(plain,cyl(.25,.42,1.13,0xe3d8c7,10,0,9.48,.9),k.ball(.23,0xe3d8c7,0,10.24,.91),torus(.43,.11,trim,0,8.12,.95));
    for (const s of [-1,1]) for (const y of [3.7,5.45]) face(plain,box(.78,.15,.82,trim,s*2.34,y,.91));
  }
  // The cypress to the right of the portal and the pair of lanterns on stone pedestals.
  face(matte,cyl(.14,.25,3,0x584132,8,7.15,1.45,2.7));
  for (let i=0;i<9;i++) {
    const a=2.4*i,r=1.28-.087*i;
    face(matte,cyl(r*.24,r,6.8-i*.3,0x273c25+i*0x010200,8,7.15+.27*Math.sin(a),5.24+i*.98,2.7+.23*Math.cos(a)));
  }
  for(const s of [-1,1]) {
    const x=s*5.25;
    face(stone,lathe([[.49,1.9],[.37,2.26],[.22,2.36],[.36,4.2],[.44,4.27],[.44,4.5],[.2,4.6]],trim,8,x,0,1.7));
    face(metal,cyl(.24,.16,.55,iron,6,x,5.08,1.7),cyl(.04,.31,.23,iron,6,x,5.47,1.7),box(.12,.42,.12,iron,x,4.72,1.7));
  }
  // Square tower, then eight open arches. The iron frame carries the two clock bells above the 31.75 m cornice.
  const tower = (slot,...gs) => slot.push(...put(gs,{at:[12.7,0,-9.55]}));
  tower(stone,box(7.4,23.5,7.4,trim,0,11.75,0));
  for (const h of [15.1,22.9,23.42]) tower(plain,box(7.73,.27,7.73,sill,0,h,0));
  for (const h of [23.9,30.96,31.43]) tower(plain,k.spire(4.32,h-.16,h+.16,sill,8,4.32));
  tower(plain,k.spire(4.15,31.55,31.75,sill,8,.1));
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4, wall=k.wallWith(3.12,7,.42,0xaba194,[{x:0,y:1.04,w:1.62,h:4.7}]);
    tower(stone,wall.translate(0,23.9,3.53).rotateY(a));
    if (!(i%2)) tower(metal,lathe([[.65,26.8],[.63,26.94],[.43,27.23],[.35,27.85],[.1,28]],0x625746,12,0,0,2.94).rotateY(a));
    if (!detail) tower(metal,rod([1.54*Math.sin(a),31.6,1.54*Math.cos(a)],[0,35,0],.047,iron));
  }
  for (const y of [32.33,33.48]) tower(metal,cyl(.25,.49,.59,0x755b37,12,0,y,0));
  tower(metal,box(.085,4.8,.085,iron,0,33.9,0),box(1.42,.085,.085,iron,0,35.8,0));
  return { parts:{ stone,plain,matte,metal,glass } };
}
