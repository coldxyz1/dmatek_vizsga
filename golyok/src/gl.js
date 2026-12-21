// Renderelő: gömb-imposztorok + pálcák + árnyéktérkép + végtelenített stúdióháttér. Nyers WebGL2, külső könyvtár nélkül.
import { N } from './math.js';
export const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const viewOf = (eye, R, U, F) => new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, eye), -dot(U, eye), dot(F, eye), 1]);
export const LIGHT = norm([-0.5, 0.82, 0.62]);

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;`;
const SHADE = `
uniform sampler2DShadow uSh; uniform mat4 uSM; uniform vec3 uL,uBg,uEye; uniform float uTexel;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float shadow(vec3 P,float spread){ vec4 q=uSM*vec4(P,1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s.xy,vec2(.004)))||any(greaterThan(s.xy,vec2(.996)))||s.z>1.) return 1.;
  float a=ign(gl_FragCoord.xy)*6.2832,sum=0.; for(int i=0;i<TAPS;i++){ float r=sqrt((float(i)+.5)/float(TAPS)),t=a+float(i)*2.39996; sum+=texture(uSh,vec3(s.xy+vec2(cos(t),sin(t))*r*spread,s.z-.0012)); }
  vec2 e=smoothstep(vec2(.5),vec2(.42),abs(s.xy-.5)); return mix(1.,sum/float(TAPS),e.x*e.y); }
vec3 lit(vec3 base,vec3 n,vec3 P,vec3 V,float bias,float gloss){
  float nl=dot(n,uL), sh=nl>-.1?shadow(P+n*bias,uTexel*3.):0.; float k=smoothstep(-.12,1.,nl)*sh;
  vec3 amb=mix(uBg*.62+.05,vec3(.60,.62,.66),n.y*.5+.5);
  vec3 c=base*(k*vec3(1.36,1.32,1.25)+amb*.6);
  vec3 r=reflect(-V,n), X=normalize(cross(vec3(0,1,0),uL)), Y=cross(uL,X); float z=dot(r,uL);
  vec2 b=vec2(dot(r,X),dot(r,Y))/max(z,.001); vec2 e=smoothstep(vec2(.46,.34),vec2(.38,.26),abs(b)); float box=z>0.?e.x*e.y:0.;
  float f=pow(1.-max(dot(n,V),0.),4.); float rim=smoothstep(.55,.95,dot(r,normalize(vec3(.9,.25,-.35))));
  c+=gloss*(box*(.55*mix(.35,1.,sh))+rim*.10); return mix(c,uBg*.9+.12,f*.38*gloss); }
vec3 out3(vec3 c){ c=c/(1.+max(c-.8,0.)*.45); return pow(clamp(c,0.,1.),vec3(1./2.2))+(ign(gl_FragCoord.yx)-.5)/255.; }`;
const BALL_VS = HEAD + `
uniform sampler2D uPos,uCol; uniform mat4 uVP; uniform vec3 uEye; uniform vec3 uDir; uniform float uOrtho;
out vec2 q; flat out vec3 cR,cU,cE,cC; flat out float cr; flat out vec4 col;
void main(){ ivec2 tc=ivec2(gl_InstanceID%64,gl_InstanceID/64); vec4 p=texelFetch(uPos,tc,0); col=texelFetch(uCol,tc,0);
  vec3 E=uOrtho>.5?uDir:normalize(uEye-p.xyz); cR=normalize(cross(abs(E.y)>.99?vec3(0,0,1):vec3(0,1,0),E)); cU=cross(E,cR); cE=E; cC=p.xyz; cr=p.w;
  q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q*=1.06; vec3 w=p.xyz+(cR*q.x+cU*q.y)*p.w;
  if(uOrtho<.5){ float d=distance(uEye,p.xyz); w=uEye+(w-uEye)*(1.-min(p.w*.96/d,.5)); }
  gl_Position=p.w<.002?vec4(2,2,2,1):uVP*vec4(w,1.); }`;
const BALL_FS = HEAD + `
#define TAPS 7
` + SHADE + `
in vec2 q; flat in vec3 cR,cU,cE,cC; flat in float cr; flat in vec4 col; out vec4 o;
void main(){ float l=length(q),w=fwidth(l)*1.1; float a=smoothstep(1.+w*.3,1.-w,l); if(a<.01) discard; float z=sqrt(max(0.,1.-min(l*l,1.)));
  vec3 n=normalize(cR*q.x+cU*q.y+cE*z); vec3 P=cC+n*cr; o=vec4(out3(lit(col.rgb,n,P,normalize(uEye-P),cr*.35,col.a)),a); }`;
const DEPTH_FS = HEAD + `in vec2 q; void main(){ if(dot(q,q)>1.) discard; }`;
const ROD_VS = HEAD + `
layout(location=0) in vec4 A; layout(location=1) in vec4 B; uniform mat4 uVP; uniform vec3 uEye,uDir; uniform float uOrtho,uPx;
out float x; out vec3 wP; flat out vec3 S,D; flat out vec3 col; out float cov; flat out float rr;
void main(){ x=float(gl_VertexID&1)*2.-1.; float t=float(gl_VertexID>>1); vec3 P=mix(A.xyz,B.xyz,t); D=normalize(B.xyz-A.xyz+1e-6);
  vec3 E=uOrtho>.5?uDir:normalize(uEye-P); S=normalize(cross(D,E)+1e-6); float c=B.w; col=vec3(floor(c/65536.),mod(floor(c/256.),256.),mod(c,256.))/255.; col*=col;
  float r=A.w; cov=1.; if(uOrtho<.5){ float px=r*uPx/distance(uEye,P); if(px<.75){ cov=max(px/.75,.12); r*=.75/max(px,.05);} } rr=r; wP=P+S*x*r;
  gl_Position=A.w<.001?vec4(2,2,2,1):uVP*vec4(wP,1.); }`;
const ROD_FS = HEAD + `
#define TAPS 4
` + SHADE + `
in float x; in vec3 wP; flat in vec3 S,D; flat in vec3 col; in float cov; flat in float rr; out vec4 o;
void main(){ vec3 V=normalize(uEye-wP), F=normalize(cross(S,D)); if(dot(F,V)<0.) F=-F; vec3 n=normalize(S*x+F*sqrt(max(0.,1.-x*x))); o=vec4(out3(lit(col,n,wP,V,rr+.03,.5)),cov); }`;
const ROD_DFS = HEAD + `void main(){}`;
const BG_VS = HEAD + `out vec2 v; void main(){ v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(v,.9999,1.); }`;
const BG_FS = HEAD + `
#define TAPS 20
` + SHADE + `
in vec2 v; uniform vec3 uF,uR,uU,uTgt; uniform vec4 uPl; out vec4 o;
void main(){ vec3 d=normalize(uF+uR*v.x+uU*v.y); float dn=dot(uPl.xyz,d), t=(uPl.w-dot(uPl.xyz,uEye))/dn; vec3 c=uBg; float spot=0.;
  if(dn<-.0005&&t>0.){ vec3 H=uEye+d*t; float s=shadow(H,uTexel*7.); float far=length(H-uTgt); s=mix(s,1.,smoothstep(16.,30.,far)); spot=exp(-far*far/170.); vec3 dark=uBg*uBg*.55+uBg*.16; c=mix(dark,c,s); }
  c*=.965+.07*spot; o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(ign(gl_FragCoord.xy)-.5)/200.,1.); }`;

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const prog = (vs, fs) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p['s' + t] = h; }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER]) + gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const P = { ball: prog(BALL_VS, BALL_FS), ballD: prog(BALL_VS, DEPTH_FS), rod: prog(ROD_VS, ROD_FS), rodD: prog(ROD_VS, ROD_DFS), bg: prog(BG_VS, BG_FS) };
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 64, 33); return t; };
  const tPos = tex(), tCol = tex(); const pos = new Float32Array(64 * 33 * 4), col = new Float32Array(64 * 33 * 4);
  const MAXR = 8000, rods = new Float32Array(MAXR * 8), vaoR = gl.createVertexArray(), vaoE = gl.createVertexArray(), rb = gl.createBuffer();
  gl.bindVertexArray(vaoR); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, rods.byteLength, gl.DYNAMIC_DRAW); [0, 1].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); });
  const small = Math.min(screen.width, screen.height) < 600, SM = small ? 1536 : 2048, ts = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, ts); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM); [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, ts, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.enable(gl.DEPTH_TEST);

  function basis(cam) { const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch); const B = [sy * cp, sp, cy * cp]; const eye = cam.t.map((v, i) => v + B[i] * cam.dist); const F = B.map((v) => -v), R = norm(cross(F, [0, 1, 0])), U = cross(R, F); const T = Math.tan(cam.fov / 2), asp = canvas.width / canvas.height; return { eye, F, R, U, T, asp }; }
  function ray(cam, nx, ny) { const b = basis(cam); const x = (nx - cam.cx) * b.asp * b.T, y = (ny - cam.cy) * b.T; return { o: b.eye, d: norm(b.F.map((f, i) => f + b.R[i] * x + b.U[i] * y)) }; }
  function project(cam, p, b = basis(cam)) { const v = [p[0] - b.eye[0], p[1] - b.eye[1], p[2] - b.eye[2]], z = dot(v, b.F); return [dot(v, b.R) / (z * b.T * b.asp) + cam.cx, dot(v, b.U) / (z * b.T) + cam.cy, z]; }
  function draw(cam, plane, bg, nRods) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tPos); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 33, gl.RGBA, gl.FLOAT, pos);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tCol); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 33, gl.RGBA, gl.FLOAT, col);
    if (nRods) { gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, rods.subarray(0, nRods * 8)); }
    // fény felőli nézet
    const S = 17, LF = LIGHT.map((v) => -v), LR = norm(cross(LF, [0, 1, 0])), LU = cross(LR, LF), le = cam.t.map((v, i) => v + LIGHT[i] * 40);
    const sm = mul(new Float32Array([1 / S, 0, 0, 0, 0, 1 / S, 0, 0, 0, 0, -2 / 90, 0, 0, 0, -1, 1]), viewOf(le, LR, LU, LF));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    const dep = (p, vao, n) => { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, sm); gl.uniform1f(p.u.uOrtho, 1); gl.uniform3fv(p.u.uDir, LIGHT); if (p.u.uPos) gl.uniform1i(p.u.uPos, 0); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    dep(P.ballD, vaoE, N); if (nRods) dep(P.rodD, vaoR, nRods);
    // fő kép
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ts);
    const b = basis(cam), n = 0.5, f = 160; const pr = new Float32Array([1 / (b.T * b.asp), 0, 0, 0, 0, 1 / b.T, 0, 0, -cam.cx, -cam.cy, -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0]); const vp = mul(pr, viewOf(b.eye, b.R, b.U, b.F));
    const com = (p) => { gl.useProgram(p.p); const u = p.u; gl.uniform1i(u.uSh, 2); gl.uniformMatrix4fv(u.uSM, false, sm); gl.uniform3fv(u.uL, LIGHT); gl.uniform3fv(u.uBg, bg); gl.uniform3fv(u.uEye, b.eye); gl.uniform1f(u.uTexel, 1 / 1536); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, vp); if (u.uOrtho) gl.uniform1f(u.uOrtho, 0); return u; };
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    let u = com(P.ball); gl.uniform1i(u.uPos, 0); gl.uniform1i(u.uCol, 1); gl.bindVertexArray(vaoE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    if (nRods) { u = com(P.rod); gl.uniform1f(u.uPx, canvas.height / (2 * b.T)); gl.bindVertexArray(vaoR); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nRods); }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    u = com(P.bg); gl.uniform3fv(u.uF, b.F.map((v, i) => v - b.R[i] * cam.cx * b.asp * b.T - b.U[i] * cam.cy * b.T)); gl.uniform3fv(u.uR, b.R.map((v) => v * b.asp * b.T)); gl.uniform3fv(u.uU, b.U.map((v) => v * b.T)); gl.uniform3fv(u.uTgt, cam.t); gl.uniform4fv(u.uPl, plane); gl.bindVertexArray(vaoE); gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
  }
  return { gl, pos, col, rods, MAXR, draw, ray, project, basis };
}
