// The children's clearing at the south end of the grove. The pines and benches are in the street bake.
export const meta = {
  id: 'parc_pinetons', name: 'Parc dels Pinetons', kind: 'landmark',
  at: [41.69361528,2.28447735], about: 'On the east bank of the Congost, children play in the shade of stone pines beside Passeig del Congost.',
  covers: [], solid: [[[-3.82,-4.32],[-2.18,-4.32],[-2.18,.78],[-3.82,.78]],[[3,-2.4],[4.57,-2.4],[4.57,.4],[3,.4]]],
};
export function build(k,detail) {
  const {box,rod,cyl,ball} = k, matte=[], metal=[], plain=[];
  const timber=0xbb8b59, blue=0x267dc0, ruby=0xbe3b25, sun=0xedb635, iron=0x526265;
  // A timber climbing platform with a ladder at the back and a slide facing the path.
  for(const s of [-1,1]) {
    const x=-3+s*.67;
    for(const z of [-3.6,-2.24]) {
      matte.push(cyl(.085,.096,3.54,timber,10,x,1.52,z),ball(.103,blue,x,3.3,z));
      metal.push(cyl(.102,.102,.41,iron,10,x,.26,z));
    }
    matte.push(box(.085,.87,1.31,ruby,x,2.13,-2.91),box(.11,.12,1.39,timber,x,2.62,-2.91));
    if(!detail) for(let j=0;j<3;j++) matte.push(cyl(.091,.091,.11,sun,12,x,2.23,-3.3+j*.37,0,0,Math.PI/2));
    matte.push(rod([x,-.15,-4.32],[x,1.62,-3.57],.06,timber),box(1.09,.12,1.84,ruby,-3+s*.46,3.51,-2.93,0,0,-s*.54));
    metal.push(rod([x,1.62,-2.24],[x,2.3,-2.24],.045,sun));
  }
  for(let j=1;j<=5;j++) metal.push(rod([-3.67,.2+j*.25,-4.18+j*.1],[-2.33,.2+j*.25,-4.18+j*.1],.047,blue));
  plain.push(box(1.56,.19,1.56,timber,-3,1.55,-2.92));
  const chute=[[-2.18,1.65],[-1.85,1.6],[-.18,.51],[.23,.37],[.79,.34]];
  for(let i=1;i<chute.length;i++){
    const [z,y]=chute[i-1],[u,v]=chute[i],a=Math.atan2(y-v,u-z),d=Math.hypot(u-z,v-y);
    matte.push(box(.96,.1,d+.025,blue,-3,(y+v)/2,(z+u)/2,a));
    for (const s of [-1,1]) matte.push(box(.086,.23,d+.06,blue,-3+s*.46,(y+v)/2+.11,(z+u)/2,a));
  }
  // Outdoor table tennis and a short run of coloured stepping stones.
  for(const z of [-2.04,.04]) metal.push(box(.96,1,.15,iron,3.78,.41,z));
  matte.push(box(1.53,.1,2.74,0x356981,3.78,.97,-1));
  metal.push(box(1.75,.16,.02,iron,3.78,1.11,-1));
  for (const x of [3.04,3.78,4.52]) plain.push(box(.018,.012,2.72,0xf5eddc,x,1.025,-1));
  for(let i=-3;i<=3;i++) matte.push(cyl(.225,.247,.26,[sun,ruby,blue][(i+3)%3],14,0,.115-i*.01,i*.54));
  return {parts:{plain,matte,metal}};
}
