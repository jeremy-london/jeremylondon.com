// A depth grid of luminous points. GPU projection keeps the surface interactive without a geometry download.
const vertex = `
attribute vec2 uv;
uniform float t, scale, scroll, remix, age;
uniform vec2 impulse;
uniform vec2 cursor;
varying float light;
varying float depth;
float hash(vec2 p){return fract(sin(dot(p, vec2(41.34,289.1)))*43758.54);}
void main(){
  float x=uv.x,z=uv.y;
  float u=x*(1.0+z*1.8)+cursor.x*.045*z;
  float r=hash(uv);
  float a=sin(5.*u+z*7.+t)*.09+cos(9.*u-5.*z-t*.7)*.05;
  float b=sin(u*13.+z*12.+t*.6)*.026+sin(u*21.-z*17.+t)*.013;
  float ridge=exp(-pow(abs(z-.37)*3.5,2.));
  float y=-.26-z*.86+ridge*(.51*u*u+.13+a+b)+.12*sin(8.*z+3.*u+t*.5);
  y-=.20*(1.-smoothstep(.35,1.,abs(u)));
  y+=.043*cursor.y*z+scroll*z*.35;
  y+=.09*exp(-6.*abs(u-cursor.x)-4.*abs(z-.38));
  float dust=step(.93,r);
  y+=dust*pow(hash(uv+1.),4.)*.32;
  float radius=length(vec2(u-impulse.x,(z-impulse.y)*1.4));
  y+=.14*sin(28.*radius-age*9.)*exp(-5.*abs(radius-age*.32)-age*.55);
  float angle=uv.x*3.14*(1.+z*1.78)+t*.45;
  float twist=6.28*z+angle*3.+t;
  float ring=.78+.18*cos(twist);
  vec2 orbit=vec2(ring*cos(angle),.66*ring*sin(angle)+.145*sin(twist));
  gl_Position=vec4(mix(vec2(u,y),orbit,remix),0.,1.);
  light=(.13+.86*ridge)*(.55+.45*sin(z*43.+u*4.+t+a*8.))*(.3+r*.85);
  depth=z;
  gl_PointSize=scale*(.85+z*.9+dust*r);
}`
const fragment = `
precision mediump float;
varying float light;
varying float depth;
void main(){
 float d=length(gl_PointCoord-.5);
 float alpha=(1.-smoothstep(.17,.5,d))*light;
 gl_FragColor=vec4(mix(vec3(1.,.18,.02),vec3(1.,.76,.32),light),alpha);
}`
export function startSky() {
  const root = document.querySelector<HTMLElement>('.sky')
  if (!root) return
  const sky = root
  const surface = sky.querySelector('canvas')
  if (!surface) return
  const canvas = surface
  const clock = document.querySelector<HTMLTimeElement>('.ski-bar time')
  if (!clock) return
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Denver',
    hour: 'numeric',
    minute: '2-digit',
  })
  const tick = () => {
    clock.textContent = format.format(new Date())
  }
  tick()
  setInterval(tick, 10000)
  const prepare = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      prepare.disconnect()
      mountTerrain(sky, canvas)
    },
    { rootMargin: '300px' },
  )
  prepare.observe(sky)
}

function mountTerrain(sky: HTMLElement, canvas: HTMLCanvasElement) {
  let shape = 0,
    targetShape = 0,
    impact = -10
  const robot = sky.querySelector<HTMLButtonElement>('.pip')
  if (robot) robot.disabled = true
  let seed = 17
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const stars = document.createElement('div')
  stars.style.cssText =
    'position:absolute;inset:0;z-index:-2;pointer-events:none'
  for (let i = 0; i < 340; i++) {
    const star = document.createElement('span')
    const size = i % 45 === 0 ? 5 : random() * 1.9 + 0.5
    star.style.cssText =
      'position:absolute;left:' +
      random() * 100 +
      '%;top:' +
      random() * 83 +
      '%;width:' +
      size +
      'px;aspect-ratio:1;background:white;opacity:' +
      (random() * 0.7 + 0.18) +
      ';border-radius:50%;box-shadow:0 0 8px #ffc680'
    if (size === 5)
      star.style.clipPath =
        'polygon(50% 0,65% 35%,100% 50%,65% 65%,50% 100%,35% 65%,0 50%,35% 35%)'
    stars.append(star)
  }
  sky.prepend(stars)
  const control = sky.querySelector('button')
  if (!control) return
  const pause = control
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false })
  if (!gl) {
    pause.hidden = true
    return
  }
  const program = gl.createProgram()
  if (!program) return
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    pause.hidden = true
    return
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL method
  gl.useProgram(program)
  if (robot) {
    robot.disabled = false
    robot.onclick = () => {
      targetShape = 1 - targetShape
      if (stopped) {
        shape = targetShape
        draw()
      }
    }
  }
  pause.hidden = false
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  const attr = gl.getAttribLocation(program, 'uv')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const remix = uniform('remix'),
    impulse = uniform('impulse'),
    age = uniform('age')
  const time = uniform('t'),
    mouse = uniform('cursor'),
    scroll = uniform('scroll')
  let count = 0,
    x = 0,
    y = 0,
    targetX = 0,
    targetY = 0,
    elapsed = 0,
    last = 0,
    frame = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let stopped = reduced.matches
  function draw() {
    if (!gl) return
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1f(time, elapsed)
    gl.uniform1f(remix, shape)
    gl.uniform1f(age, (elapsed - impact) * 3)
    gl.uniform2f(mouse, x, y)
    gl.uniform1f(
      scroll,
      stopped
        ? 0
        : Math.max(-1, -sky.getBoundingClientRect().top / sky.clientHeight),
    )
    gl.drawArrays(gl.POINTS, 0, count)
  }
  function resize() {
    if (!gl) return
    const ratio = Math.min(devicePixelRatio, 2)
    canvas.width = sky.clientWidth * ratio
    canvas.height = sky.clientHeight * ratio
    gl.viewport(0, 0, canvas.width, canvas.height)
    const columns = Math.min(900, Math.round(sky.clientWidth * 0.55))
    const points = new Float32Array(columns * 215 * 2)
    let offset = 0
    for (let j = 0; j < 215; j++) {
      const z = j / 215
      for (let i = 0; i < columns; i++) {
        points[offset++] = ((2.16 * i) / columns - 1.08) / (1 + 1.78 * z)
        points[offset++] = z
      }
    }
    count = points.length / 2
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
    gl.uniform1f(uniform('scale'), ratio * 1.27)
    draw()
  }
  new ResizeObserver(resize).observe(sky)
  sky.addEventListener('pointermove', (e) => {
    targetX = (2 * e.clientX) / innerWidth - 1
    targetY = 1 - (2 * e.clientY) / innerHeight
  })
  sky.addEventListener('pointerdown', (event) => {
    if (
      stopped ||
      (event.target instanceof Element && event.target.closest('a,button'))
    )
      return
    impact = elapsed
    gl.uniform2f(
      impulse,
      (2 * event.clientX) / innerWidth - 1,
      Math.max(
        0,
        ((event.clientY - sky.getBoundingClientRect().top) / sky.clientHeight -
          0.54) *
          2,
      ),
    )
  })
  function loop(now: number) {
    if (now - last >= 15) {
      elapsed += Math.min(now - last, 60) * 0.00032
      last = now
      shape += (targetShape - shape) * 0.048
      x += (targetX - x) * 0.09
      y += (targetY - y) * 0.09
      draw()
    }
    frame = requestAnimationFrame(loop)
  }
  let visible = false
  function refresh() {
    cancelAnimationFrame(frame)
    sky.classList.toggle('still', stopped)
    pause.setAttribute('aria-label', stopped ? 'Play motion' : 'Pause motion')
    pause
      .querySelector('path')
      ?.setAttribute(
        'd',
        stopped ? 'M6 4l14 8-14 8z' : 'M6 4h4v16H6zm8 0h4v16h-4z',
      )
    if (!stopped && visible) frame = requestAnimationFrame(loop)
  }
  pause.onclick = () => {
    stopped = !stopped
    refresh()
  }
  reduced.onchange = () => {
    stopped = reduced.matches
    refresh()
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  }).observe(sky)
  refresh()
}
