import type { Workshop } from './houseMesh'

const brass=0xd2aa6e, dark=0x23232a, grey=0x47444a, oak=0x805844
const silver=0xabb1b4, black=0x15161a, linen=0xaa9887

function jambs(w:Workshop) {
  const {box}=w
  for(const z of [4.85,3.38,-3.38,-4.98]) {
    const color=z>4?0x522719:0x38313a
    const edge=z>4?oak:grey
    const depth=Math.abs(z)===3.38 ? .227 : .17
    const turn=z>4?-1:1
    for(const s of [-1,1]) {
      box(color,s*.634,1.111,z,.088,2.222,depth,'enamel')
      box(dark,s*.596,1.119,z+turn*.053,.015,2.205,.017,'fabric')
      for(const face of [-1,1]) {
        box(edge,s*.674,1.125,z+face*depth*.5,.125,2.246,.027,'enamel')
        box(color,s*.726,1.128,z+face*(depth*.5+.016),.018,2.254,.017,'enamel')
      }
    }
    box(color,0,2.265,z,1.39,.09,depth,'enamel')
    for(const face of [-1,1]) box(edge,0,2.267,z+face*depth*.5,1.481,.089,.027,'enamel')
    box(z>0?brass:silver,0,.002,z,1.198,.008,depth+.042,'metal')
    for(const face of [-1,1]) box(black,0,.006,z+face*.036,1.171,.003,.008,'fabric')
    for(const x of [-.54,.54]) w.rod(grey,[x,.004,z],[x,.008,z],.008)
    box(linen,.867,1.193,z+.078,.082,.117,.043,'enamel')
    box(0xefe4cf,.867,1.193,z+.101,.062,.08,.026,'enamel')
  }
  // Ворс коврика, резиновый край и пятна растаявшего снега у порога.
  box(black,0,.001,4.233,1.346,.013,.756,'enamel')
  box(0x604b42,0,.009,4.233,1.281,.007,.69,'fabric')
  for(let i=-19;i<=19;i++) box(0x3a3635,i*.032,.014,4.233,.006,.004,.676,'fabric')
  for(let i=0;i<14;i++) {
    const a=i*4.31
    w.oval(0x393030,.29*Math.sin(a),.013,4.23+.243*Math.cos(2.1*a),.026+(.021*Math.cos(a)),.004,.047,'enamel',7)
  }
  box(0xa78156,.979,1.242,4.945,.223,.114,.022,'metal')
  for(const x of [.899,1.059]) for(const y of [1.212,1.271])
    w.oval(grey,x,y,4.959,.006,.006,.003)
}

function equipment(w:Workshop) {
  const {box,rod,oval,wire}=w
  // Слева от прохода — транспортный кофр, на полке над ним чёрный ящик.
  box(dark,-1.953,.44,-3.973,.612,.593,.896,'enamel')
  for(const x of [-2.208,-1.71]) for(const z of [-4.326,-3.629]) {
    rod(silver,[x,.087,z],[x,.178,z],.023)
    rod(black,[x-.024,.063,z],[x+.024,.063,z],.059,'enamel')
    rod(silver,[x-.028,.063,z],[x+.028,.063,z],.021)
  }
  for(const x of [-2.246,-1.658]) for(const z of [-4.412,-3.531]) {
    box(silver,x,.437,z,.046,.584,.046,'metal')
    for(const y of [.157,.714]) oval(silver,x,y,z,.037,.034,.037)
  }
  for(const y of [.162,.586,.718]) box(silver,-1.952,y,-3.971,.632,.036,.918,'metal')
  for(const z of [-4.301,-3.648]) {
    box(silver,-1.618,.589,z,.038,.151,.074,'metal')
    box(grey,-1.59,.603,z,.027,.072,.048,'enamel')
  }
  box(black,-1.633,.375,-3.971,.038,.185,.278,'metal')
  rod(silver,[-1.59,.369,-4.082],[-1.59,.369,-3.86],.018)
  for(const z of [-4.082,-3.86]) rod(silver,[-1.628,.369,z],[-1.584,.369,z],.012)
  box(oak,-1.967,.912,-3.935,.651,.036,1.258,'enamel')
  for(const z of [-4.417,-3.452]) {
    box(grey,-2.27,.782,z,.032,.247,.04,'metal')
    rod(grey,[-2.259,.688,z],[-1.879,.899,z],.014)
  }
  box(black,-1.965,1.159,-3.888,.459,.454,.545,'enamel')
  box(0x363139,-1.965,1.344,-3.888,.466,.014,.553,'enamel')
  for(const z of [-4.113,-3.659]) {
    box(brass,-1.727,1.342,z,.023,.102,.047,'metal')
    box(brass,-2.198,1.342,z,.018,.093,.036,'metal')
    oval(black,-1.712,1.341,z,.005,.013,.006)
  }
  // Справа — штанга, гнутые плечики, свернутые шнуры и короб проводки.
  rod(silver,[2.001,1.952,-4.692],[2.001,1.952,-3.318],.021)
  for(const z of [-4.66,-3.353]) rod(silver,[2,1.95,z],[2.308,1.95,z],.018)
  for(const z of [-4.434,-4.31,-4.165,-3.773]) {
    wire(silver,[[2.001,1.806,z],[2.003,1.881,z],[1.957,1.922,z],[1.968,1.975,z],[2.01,1.985,z],[2.039,1.95,z]],.006)
    wire(oak,[[1.787,1.721,z],[1.867,1.755,z],[2.001,1.821,z],[2.136,1.755,z],[2.217,1.721,z]],.018,'enamel')
    rod(oak,[1.786,1.713,z],[2.214,1.713,z],.009,'enamel')
  }
  box(0x504335,2.002,2.123,-3.993,.603,.047,1.426,'enamel')
  for(const z of [-4.452,-3.544]) {
    box(grey,2.253,.801,z,.101,.059,.065)
    for(let k=0;k<6;k++) {
      const p:[number,number,number][]=[]
      for(let i=0;i<=12;i++) {
        const a=Math.PI*i/6
        p.push([2.189-.014*k,.617+.205*Math.cos(a),z+(.164+.004*k)*Math.sin(a)])
      }
      wire(k===2 ? grey:black,p,.009,'enamel',24)
    }
    box(0x89202c,2.148,.449,z,.136,.047,.041,'fabric')
  }
  box(grey,2.256,.193,-4,.073,.096,1.65,'enamel')
  box(silver,2.201,.195,-3.912,.056,.129,.312,'enamel')
  for(const z of [-3.98,-3.836]) rod(black,[2.165,.192,z],[2.182,.192,z],.047)
  box(0x413f39,0,2.542,-4.131,.896,.087,.286,'enamel')
  box(0xffe7cc,0,2.492,-4.131,.822,.018,.224,'screen')
  for(let i=-4;i<=4;i++) box(grey,i*.084,2.478,-4.131,.013,.014,.222,'metal')
}

function officeWalls(w:Workshop) {
  const {box}=w
  // Акустические панели слева от входа и решётка вытяжной вентиляции.
  box(0x78695d,-2.277,1.311,-6.061,.037,2.575,2.026,'fabric')
  for(let i=0;i<5;i++) {
    const z=-5.246-i*.406
    for(const [y,h] of [[.581,.964],[1.815,1.479]]) {
      box(i%2===0?0x7f6e62:0x75665d,-2.251,y,z,.023,h,.39,'fabric')
    }
  }
  box(0x51413a,-2.23,1.064,-6.061,.029,.047,2.023,'enamel')
  box(0x51413a,-2.23,.056,-6.061,.029,.109,2.023,'enamel')
  box(0x352f2a,-2.229,2.235,-5.768,.049,.311,.617,'enamel')
  for(let i=0;i<8;i++) box(0x9d9589,-2.195,2.123+.032*i,-5.768,.027,.017,.595,'metal')
  // Напольные панели с узкими швами.
  for(let i=0;i<9;i++) for(let j=0;j<4;j++) {
    box((i+j)%2?0x4f4643:0x4a4240,-2.027+i*.507,-.0025,-5.296-j*.51,.504,.006,.507,'fabric')
  }
  for(const z of [-6.846,-5.38]) box(grey,0,2.553,z,4.552,.053,.041,'metal')
}

export function fitOut(w:Workshop) {
  jambs(w)
  equipment(w)
  officeWalls(w)
  w.flush('Отделка и техническая ниша')
}
