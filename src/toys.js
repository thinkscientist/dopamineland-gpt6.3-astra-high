import * as T from 'three'
import { inflate } from './inflate'

const colors = {
  cream: ['8056b4', 'e3b3ee', 'fff6f2', 'fffef3'],
  lemon: ['ef5205', 'ff9500', 'ffdb0b', 'fff666'],
  coral: ['ab092d', 'fa2636', 'ff644a', 'ffae77'],
  pink: ['991168', 'ef1172', 'ff52a3', 'ff9acb'],
  lilac: ['4711b4', '7327ef', 'ad72ff', 'e3b0ff'],
  blue: ['1228a6', '154ff7', '489dff', '96e6ff'],
  mint: ['006c9f', '00b8b1', '22efd1', 'b4ffda'],
  lime: ['239146', '82c713', 'cdff18', 'f9ff98'],
  ink: ['150c29', '211430', '2c1c35', '382749'],
}
const materials = {}
export function vinyl(color) {
  if (materials[color]) return materials[color]
  const ramp = colors[color].map((hex) => new T.Color('#' + hex).convertLinearToSRGB())
  return (materials[color] = new T.ShaderMaterial({
    uniforms: {
      ramp: { value: ramp },
      pearl: { value: color === 'cream' ? 1 : 0 },
      gloss: { value: color === 'cream' ? 0.7 : color === 'ink' ? 0.12 : 1 },
    },
    vertexShader: `
      attribute float occlusion;
      varying vec3 norm; varying float ao;
      void main(){
        norm=normalMatrix*normal; ao=occlusion;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 norm; varying float ao;
      uniform vec3 ramp[4];
      uniform float gloss,pearl;
      float spot(vec2 p,vec2 size,float angle){
        float s=sin(angle),c=cos(angle);
        vec2 q=mat2(c,-s,s,c)*p/size;
        return dot(q,q);
      }
      void main(){
        vec3 n=normalize(norm);
        float k=dot(n,normalize(vec3(-.36,.84,.66)));
        float edge=pow(1.-clamp(n.z,0.,1.),2.);
        vec3 col=mix(ramp[0],ramp[1],smoothstep(-.93,-.27,k));
        col=mix(col,ramp[2],smoothstep(-.37,.48,k+.23*pearl));
        col=mix(col,ramp[3],smoothstep(.43,1.05,k));
        // Warm bounce from below and reflected skylight
        if(pearl>.5){
          float light=.64*n.y-.29*n.x+.62*n.z;
          col=mix(ramp[0],ramp[1],smoothstep(-.70,.09,light));
          col=mix(col,vec3(.96,.915,.99),smoothstep(-.06,.50,light));
          col=mix(col,ramp[2],smoothstep(.35,.73,light));
          col=mix(col,ramp[3],smoothstep(.62,1.,light));
          col+=vec3(.19,.09,.025)*exp(-abs(n.y+.72)*4.);
          col=mix(col,vec3(.33,.14,.62),ao*.92);
        }
        float bounce=exp(-pow(abs(n.y+.84)*6.,2.));
        col=mix(col,vec3(1.,.55,.67),bounce*.32*gloss);
        col+=vec3(.14,.13,.30)*pow(max(0.,dot(n,vec3(.90,.06,.42))),5.)*gloss;
        col=mix(col,vec3(1.,.85,.98),edge*.65*gloss);
        float shine=spot(n.xy-vec2(-.40,.62),vec2(.26,.125),.51);
        float spec=.46*exp(-shine*.38)+.64*(1.-smoothstep(.25,1.2,shine));
        float strip=spot(n.xy-vec2(.47,.72),vec2(.22,.055),-.62);
        spec+=.72*exp(-strip)+.16*exp(-.18*strip);
        spec+=.79*exp(-spot(n.xy-vec2(-.70,.31),vec2(.052,.085),-.36));
        spec+=.65*exp(-spot(n.xy-vec2(.82,-.23),vec2(.042,.18),-.30));
        spec+=.4*exp(-spot(n.xy-vec2(-.50,-.68),vec2(.18,.04),-.66));
        col+=vec3(.14,.17,.16)*gloss*exp(-abs(n.z-.19)*13.);
        col=mix(col,vec3(1.),min(1.,spec*gloss));
        col+=pearl*vec3(.16)*spec;
        gl_FragColor=vec4(col,1.);
      }`,
  }))
}
const ballGeo = new T.SphereGeometry(1, 56, 34)
const ringGeo = new T.TorusGeometry(0.68, 0.32, 36, 96)
function mesh(geo, color) {
  return new T.Mesh(geo, vinyl(color))
}
function ball(radius, color, x = 0, y = 0, z = 0) {
  const b = mesh(ballGeo, color)
  b.position.set(x, y, z)
  b.scale.setScalar(radius)
  return b
}
function smile() {
  const group = new T.Group()
  group.add(ball(1, 'lemon'))
  for (const s of [-1, 1]) {
    const eye = ball(0.082, 'ink', s * 0.255, 0.207, 0.95)
    eye.scale.y = 0.193
    eye.scale.z = 0.065
    eye.rotation.x = -0.19
    group.add(eye)
  }
  const curve = []
  for (let i = 0; i <= 20; i++) {
    const a = (i - 10) * 0.126,
      x = 0.55 * Math.sin(a),
      y = 0.046 - 0.56 * Math.cos(a)
    curve.push(new T.Vector3(x, y, Math.sqrt(1 - x * x - y * y) + 0.007))
  }
  group.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curve), 48, 0.051, 12, false), 'ink'))
  for (const p of [curve[0], curve[20]]) {
    const end = ball(0.075, 'ink', p.x, p.y, p.z)
    end.scale.y = 0.052
    end.rotation.z = p.x * 0.6
    group.add(end)
  }
  return group
}
function flower(color) {
  const group = new T.Group()
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7
    const petal = ball(0.32, color, 0.6 * Math.sin(a), 0.6 * Math.cos(a))
    petal.scale.y = 0.44
    petal.scale.z = 0.27
    petal.rotation.z = -a
    group.add(petal)
  }
  group.add(ball(0.43, 'lemon', 0, 0, 0.21))
  return group
}
function spring(color) {
  const path = []
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * Math.PI * 6.3
    path.push(new T.Vector3((i - 90) / 80, 0.41 * Math.sin(a), 0.41 * Math.cos(a)))
  }
  const group = new T.Group()
  group.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path), 220, 0.124, 28, false), color))
  for (const p of [path[0], path.at(-1)]) group.add(ball(0.124, color, p.x, p.y, p.z))
  return group
}
function planet(color) {
  const group = new T.Group()
  group.add(ball(0.71, color))
  const orbit = mesh(new T.TorusGeometry(0.97, 0.104, 22, 72), 'lemon')
  orbit.rotation.x = 1.2
  group.add(orbit)
  return group
}
function bubble() {
  return new T.Mesh(
    ballGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec3 N;
      void main(){
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 N;
      void main(){
        vec3 n=normalize(N);
        float f=1.-abs(n.z);
        vec3 iridescence=.76+.24*cos(vec3(0.,2.1,4.2)+n.y*4.+f*8.);
        float lobe=length((n.xy-vec2(-.42,.62))*vec2(1.,1.18));
        float shine=(1.-smoothstep(.1,.22,lobe))+.85*(1.-smoothstep(.05,.09,length(n.xy-vec2(-.72,.32))))+
          .85*exp(-abs(n.z-.35)*35.)*max(0.,n.x-n.y)+.52*exp(-abs(n.z-.18)*37.);
        gl_FragColor=vec4(mix(iridescence,vec3(1.),min(1.,shine)),min(1.,.06+f*.8+shine));
      }`,
    }),
  )
}
const library = {}
export function toy(type, color) {
  const key = type + color
  if (library[key]) return library[key].clone()
  const group = new T.Group()
  let obj
  switch (type) {
    case 'smile':
      obj = smile()
      break
    case 'flower':
      obj = flower(color)
      break
    case 'spring':
      obj = spring(color)
      break
    case 'planet':
      obj = planet(color)
      break
    case 'bubble':
      obj = bubble()
      break
    case 'ring':
      obj = mesh(ringGeo, color)
      break
    case 'ball':
      obj = ball(1, color)
      break
    default:
      obj = mesh(inflate(type), color)
      obj.scale.setScalar(1 / 76)
  }
  group.add(obj)
  library[key] = group
  return group.clone()
}

export function lettering() {
  const group = new T.Group()
  const letters = []
  function line(word, widths, heights, tilts, scale, y, depths) {
    const gap = -2
    let cursor = -(widths.reduce((a, b) => a + b, 0) + gap * (word.length - 1)) / 2
    ;[...word].forEach((name, i) => {
      const obj = new T.Group()
      const letter = mesh(inflate(name).clone(), 'cream')
      const mid = widths[i] / 2
      letter.position.set(-mid, -47, 0)
      obj.add(letter)
      obj.position.set(scale * (cursor + mid), y + heights[i], depths[i])
      obj.rotation.z = (tilts[i] * Math.PI) / 180
      obj.rotation.y = -(cursor + mid) * 0.0004
      obj.scale.set(scale, scale * 1.05, scale * 1.18)
      obj.userData.baseScale = obj.scale.clone()
      letters.push(obj)
      group.add(obj)
      cursor += widths[i] + gap
    })
  }
  line(
    'Dopamine',
    [110, 96, 94, 95, 136, 42, 94, 94],
    [-25, -3, 11, 18, 20, 15, 7, -11],
    [12, 9, 6, 2, -2, -4, -6, -10],
    1,
    55,
    [0, 12, 0, 9, -3, 8, 0, 11],
  )
  line('Land', [94, 95, 94, 95], [-4, -4, 2, 5], [8, -5, 6, -6], 1.16, -66, [0, 12, -1, 10])
  bakeOcclusion(letters)
  return { group, letters }
}

// Bake soft contact shading in title space once. Keep the same lighting
// when the letters bob, so we never need a full-screen AO pass.
function bakeOcclusion(letters) {
  const map = new Float32Array(450 * 220).fill(-200)
  const v = new T.Vector3(),
    n = new T.Vector3()
  function each(fn) {
    for (const letter of letters) {
      const obj = letter.children[0]
      obj.updateWorldMatrix(true, false)
      const { position, normal } = obj.geometry.attributes
      const values = new Float32Array(position.count)
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(obj.matrixWorld)
        n.fromBufferAttribute(normal, i).transformDirection(obj.matrixWorld)
        values[i] = fn(Math.round(v.x / 2 + 225) + 450 * Math.round(v.y / 2 + 110))
      }
      obj.geometry.setAttribute('occlusion', new T.BufferAttribute(values, 1))
    }
  }
  each((q) => {
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const k = q + j * 450 + i
        map[k] = Math.max(map[k], v.z)
      }
  })
  const offsets = Array.from({ length: 72 }, (_, i) => {
    const a = i * 2.4,
      r = 5 + (26 * i) / 72
    const x = Math.round((Math.cos(a) * r) / 2),
      y = Math.round((Math.sin(a) * r) / 2)
    return { x: x * 2, y: y * 2, q: x + y * 450 }
  })
  each((q) => {
    if (n.z < -0.25) return 0
    let shade = 0
    for (const o of offsets) {
      const dz = map[q + o.q] - v.z - 2.8
      if (dz < -30) continue
      const d2 = o.x ** 2 + o.y ** 2 + dz * dz
      shade += Math.max(0, (n.x * o.x + n.y * o.y + n.z * dz) / Math.sqrt(d2)) * (1 - d2 / 5000)
    }
    return Math.min(0.68, shade / 43)
  })
}
