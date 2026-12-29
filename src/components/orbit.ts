// Orthographic view of an inclined accretion disk. The far side is
// approximated by two curved images above and below the photon ring.
const fragment = `#version 300 es
precision highp float;
uniform vec2 resolution, pointer;
uniform float time;
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float stars(vec2 p, float density) {
  vec2 cell = p*density;
  float h = hash(floor(cell));
  return smoothstep(.90,1.,h) * exp(-length(fract(cell)-.5)*14.);
}
float plasma(float r, float angle) {
  // Sample closed orbits so the texture crosses the angular seam smoothly.
  // Blend layers at fixed speeds to keep the filaments from winding up over time.
  float inner = angle - time*2.8 + r*1.8;
  float outer = angle - time*1.15 + r*1.2;
  vec2 fast = vec2(cos(inner),sin(inner));
  vec2 slow = vec2(cos(outer),sin(outer));
  float falloff = smoothstep(1.15,2.7,r);
  float waves = mix(noise(fast*2.4+r*5.), noise(slow*2.8+r*5.), falloff);
  float lane = r + .009*waves;
  float threads = noise(vec2(lane*49.,fast.y*3.+slow.x*2.))*.65
                + noise(vec2(lane*152.,slow.y*5.+fast.x*3.))*.35;
  float flare = pow(max(0.,fast.x),8.) * exp(-abs(r-1.36)*4.);
  return .14 + (threads*threads*2.1+.12)*(waves*1.55+.22+flare*1.75);
}
void main(){
  vec2 uv = (gl_FragCoord.xy/resolution-.5)*vec2(8.,5.);
  vec2 p = uv-pointer*.075;
  float tilt = .32 + .025*sin(time*.47) + pointer.x*.055;
  p = mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p;
  float r = length(p);
  float a = atan(p.y,p.x);
  float edge = r-1.;
  float incline = .155 + .018*sin(time*.63) + pointer.y*.05;
  // Intersect the view ray with the foreground plane in disk space.
  float z = -p.y/incline;
  float radius = length(vec2(p.x,z));
  float nearSide = smoothstep(-.45,.25,z);
  float gas = plasma(radius,atan(max(z,0.),p.x));
  float disk = nearSide*smoothstep(1.07,1.25,radius)*exp(-.97*(radius-1.25))*gas;
  float width = mix(.13,.42,smoothstep(-.2,.3,p.y));
  float bend = edge/width;
  float arc = smoothstep(-.06,.08,bend)*exp(-max(bend,0.)*1.45)
              *plasma(1.+max(bend,0.)*.55,-abs(a));
  float beam = 1.-.37*cos(a);
  float line = abs(p.y+incline*sqrt(max(0.,1.44-p.x*p.x)));
  float light = disk*2.25 + arc*1.65 + .62*exp(-abs(edge)*75.);
  light += (.48*exp(-abs(edge)*6.) + .16*exp(-abs(edge)*1.7))*smoothstep(-.13,.14,edge);
  light += (1.25*exp(-line*36.)+.23*exp(-line*8.))*exp(-abs(p.x)*.52);
  // A tight secondary image just inside the main ring.
  light += exp(-abs(edge+.028)*230.)*(.42+.27*cos(3.*a-6.*time));
  light *= beam;
  vec2 sky = uv-pointer*.018;
  float dust = noise(p*2.)*.53 + noise(p*6.)*.3 + noise(p*18.)*.17;
  light += pow(dust,3.)*exp(-abs(p.y)*1.8)*.75*smoothstep(.95,1.2,r);
  vec3 rgb = 1.-exp(-vec3(1.52,.52,.21)*light);
  rgb += vec3(.04,.28,.48)*smoothstep(.68,2.7,light);
  rgb += (stars(sky,12.)+stars(sky,31.)*.72+stars(sky,57.)*.45)
         *smoothstep(.98,1.1,r)*vec3(1.,.92,.84);
  rgb += (hash(gl_FragCoord.xy)-.5)*(.023+.09*min(light,1.));
  color=vec4(rgb+vec3(.023,.022,.025),1.);
}`;

export function startOrbit(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!context) return;
  const gl = context;
  const program = gl.createProgram();
  function attach(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `#version 300 es
    void main() {
      gl_Position = vec4(gl_VertexID==1 ? 3. : -1., gl_VertexID==2 ? 3. : -1., 0., 1.);
    }`);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const size = gl.getUniformLocation(program, "resolution");
  const pointer = gl.getUniformLocation(program, "pointer");
  const time = gl.getUniformLocation(program, "time");
  let x = 0, y = 0, targetX = 0, targetY = 0;
  let frame = 0, last = 0;
  function move(event: PointerEvent) {
    targetX = event.clientX / innerWidth * 2 - 1;
    targetY = event.clientY / innerHeight * 2 - 1;
  }
  function render(now: number) {
    frame = requestAnimationFrame(render);
    if (now - last < (innerWidth < 768 ? 32 : 15)) return;
    const damping = 1 - Math.exp((last - now) / 300);
    last = now;
    x += (targetX - x) * damping;
    y += (targetY - y) * damping;
    gl.uniform2f(pointer, x, y);
    gl.uniform1f(time, now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const resize = new ResizeObserver(() => {
    canvas.width = Math.min(innerWidth < 768 ? 1024 : 1920, canvas.clientWidth * devicePixelRatio);
    canvas.height = canvas.width * 5 / 8;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
  });
  resize.observe(canvas);
  window.addEventListener("pointermove", move);
  frame = requestAnimationFrame(render);
  return () => {
    window.removeEventListener("pointermove", move);
    resize.disconnect();
    cancelAnimationFrame(frame);
    gl.deleteProgram(program);
  };
}
