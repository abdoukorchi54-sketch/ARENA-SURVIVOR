'use strict';
/* محرك رسوميات WebGL2: PBR + ظلال + أضواء نقطية + HDR + Bloom + جزيئات */
(() => {
  const STRIDE = 24, MAX_LIGHTS = 16;
  const COMMON = `#version 300 es
precision highp float;`;
  const VS_MESH = `${COMMON}
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 m3;
layout(location=6) in vec4 aCol; layout(location=7) in vec4 aEm;
uniform mat4 uVP;
out vec3 vPos; out vec3 vNor; out vec4 vCol; out vec4 vEm; out vec3 vObj;
void main(){
  mat4 M=mat4(m0,m1,m2,m3); vec4 w=M*vec4(aPos,1.);
  vec3 s=vec3(dot(m0.xyz,m0.xyz),dot(m1.xyz,m1.xyz),dot(m2.xyz,m2.xyz));
  vNor=mat3(M)*(aNor/max(s,vec3(1e-6))); vPos=w.xyz; vCol=aCol; vEm=aEm; vObj=aPos;
  gl_Position=uVP*w; }`;
  const LIGHTING = `
uniform vec3 uCam; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform mat4 uSunVP;
uniform highp sampler2DShadow uShadow; uniform sampler2D uNoise;
uniform vec4 uLPos[${MAX_LIGHTS}]; uniform vec3 uLCol[${MAX_LIGHTS}]; uniform int uNL; uniform float uTime; uniform int uShadowOn;
float shadowAt(vec3 p){
  if(uShadowOn==0) return 1.;
  vec4 q=uSunVP*vec4(p,1.); vec3 c=q.xyz/q.w*.5+.5;
  if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.) return 1.;
  float t=1./float(textureSize(uShadow,0).x), s=0.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(uShadow,vec3(c.xy+vec2(x,y)*t*1.3,c.z-.0022));
  return s/9.; }
vec3 brdf(vec3 N,vec3 V,vec3 L,vec3 alb,float rough,float metal){
  float nl=max(dot(N,L),0.); if(nl<=0.) return vec3(0.);
  vec3 H=normalize(V+L); float nh=max(dot(N,H),0.), nv=max(dot(N,V),.001), vh=max(dot(V,H),0.);
  float a=rough*rough, a2=a*a, d=nh*nh*(a2-1.)+1.; float D=a2/(3.14159*d*d+1e-6);
  float k=(rough+1.)*(rough+1.)/8.; float G=nl/(nl*(1.-k)+k)*nv/(nv*(1.-k)+k);
  vec3 F0=mix(vec3(.04),alb,metal); vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
  return (alb*(1.-metal)*(1.-F)+min(D*G*F/(4.*nl*nv+1e-4)*3.14159,vec3(12.)))*nl; }
vec3 shade(vec3 P,vec3 N,vec3 alb,float rough,float metal){
  vec3 V=normalize(uCam-P);
  vec3 c=brdf(N,V,uSunDir,alb,rough,metal)*uSunCol*shadowAt(P+N*.04);
  vec3 amb=mix(vec3(.075,.042,.038),vec3(.15,.17,.27),N.y*.5+.5);
  c+=alb*amb*(1.-metal*.7);
  vec3 R=reflect(-V,N); vec3 env=mix(vec3(.16,.07,.035),vec3(.22,.27,.45),smoothstep(-.3,.7,R.y))+vec3(1.,.42,.1)*pow(max(1.-abs(R.y-.05),0.),8.)*.35;
  c+=env*mix(vec3(.04),alb,metal)*(1.-rough*.75)*(.6+metal*1.3);
  for(int i=0;i<uNL;i++){ vec3 d=uLPos[i].xyz-P; float dist=length(d), r=uLPos[i].w; if(dist>r) continue;
    float f=1.-dist/r; c+=brdf(N,V,d/dist,alb,max(rough,.3),metal)*uLCol[i]*f*f; }
  float rim=pow(1.-max(dot(N,V),0.),3.); c+=vec3(.16,.2,.36)*rim*.55;
  return c; }
vec3 fog(vec3 c,vec3 P){
  float d=length(uCam-P); float f=1.-exp(-max(d-16.,0.)*.022);
  float n=texture(uNoise,P.xz*.022+vec2(uTime*.008,uTime*.005)).r;
  float low=smoothstep(2.2,0.,P.y)*smoothstep(.35,.8,n)*smoothstep(6.,24.,length(P.xz))*.5;
  c=mix(c,vec3(.085,.082,.13),low);
  return mix(c,vec3(.035,.032,.058),clamp(f,0.,.95)); }`;
  const FS_MESH = `${COMMON}
in vec3 vPos; in vec3 vNor; in vec4 vCol; in vec4 vEm; in vec3 vObj; out vec4 o; uniform int uStatic;
${LIGHTING}
void main(){
  vec3 N=normalize(vNor); if(dot(N,normalize(uCam-vPos))<-.15) N=-N;
  vec3 alb=vCol.rgb; float rough=vCol.a, metal=vEm.a;
  if(uStatic==1){
    vec3 w=abs(N); w/=w.x+w.y+w.z;
    float n=texture(uNoise,vPos.yz*.17).r*w.x+texture(uNoise,vPos.xz*.17).r*w.y+texture(uNoise,vPos.xy*.17).r*w.z;
    float fine=texture(uNoise,(vPos.xy+vPos.zz)*.71).g;
    float row=floor(vPos.y/.62); float u=atan(vPos.x,vPos.z)*length(vPos.xz)/1.25+row*.5;
    float mortar=(1.-smoothstep(.0,.05,abs(fract(vPos.y/.62)-.5)-.43))*0.+smoothstep(.44,.49,abs(fract(vPos.y/.62)-.5))+smoothstep(.47,.495,abs(fract(u)-.5));
    mortar=metal<.1?clamp(mortar,0.,1.)*(1.-w.y):0.;
    alb*=(.55+n*.95)*(.82+fine*.36)*(1.-mortar*.55);
    N=normalize(N+(vec3(n,fine,texture(uNoise,vPos.xz*.63).r)-.5)*.55);
  } else {
    float n=texture(uNoise,vObj.xy*1.7+vObj.z*1.3).g; alb*=.85+n*.3; rough=clamp(rough+(n-.5)*.22,.08,1.);
  }
  vec3 c=shade(vPos,N,alb,rough,metal)+vEm.rgb;
  o=vec4(fog(c,vPos),1.); }`;
  const FS_FLOOR = `${COMMON}
in vec3 vPos; in vec3 vNor; in vec4 vCol; in vec4 vEm; out vec4 o;
${LIGHTING}
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 p=vPos.xz; float r=length(p), a=atan(p.y,p.x);
  float ring=floor(r/1.9); float count=max(floor((ring+.5)*1.9*6.2832/2.3),6.);
  float seg=a/6.2832*count+hash(vec2(ring,3.))*5.;
  float er=abs(fract(r/1.9)-.5)*1.9, ea=abs(fract(seg)-.5)*(r*6.2832/count);
  float gr=.95-er, ga=(r*6.2832/count)*.5-ea;
  float n=texture(uNoise,p*.11).r, n2=texture(uNoise,p*.47).g, n3=texture(uNoise,p*.033+.3).b;
  float groove=min(gr,ga)+(n2-.5)*.09;
  float tile=smoothstep(.015,.075,groove);
  float id=hash(vec2(ring,floor(mod(seg,count))));
  vec3 alb=mix(vec3(.03,.028,.038),vec3(.082,.073,.074),id*.55+n*.6)*(.65+n2*.7);
  alb*=mix(.22,1.,tile);
  vec2 e=vec2(.06,0.);
  float hx=texture(uNoise,(p+e.xy)*.31).r-texture(uNoise,(p-e.xy)*.31).r;
  float hz=texture(uNoise,(p+e.yx)*.31).r-texture(uNoise,(p-e.yx)*.31).r;
  float bev=1.-smoothstep(.02,.2,groove);
  vec3 radial=vec3(p.x,0.,p.y)/max(r,.01), tang=vec3(-radial.z,0.,radial.x);
  vec3 toEdge=gr<ga? radial*sign(fract(r/1.9)-.5) : tang*sign(fract(seg)-.5);
  vec3 N=normalize(vec3(-hx*2.2,1.,-hz*2.2)+toEdge*bev*.6+(vec3(hash(vec2(id,1.)),0.,hash(vec2(id,2.)))-vec3(.5,0.,.5))*.08);
  float wet=smoothstep(.56,.72,n3); float rough=mix(.72,.16,wet); alb*=1.-wet*.4;
  N=normalize(mix(N,vec3(0.,1.,0.),wet*.75));
  vec3 c=shade(vPos,N,alb,rough,wet*.25);
  /* دوائر رونية متوهجة في مركز الحلبة */
  float pulse=.75+.25*sin(uTime*1.3-r*.55);
  float L=0.;
  L+=smoothstep(.07,.015,abs(r-3.6)); L+=smoothstep(.045,.01,abs(r-4.15)); L+=smoothstep(.09,.02,abs(r-9.5))*.8; L+=smoothstep(.04,.01,abs(r-9.95))*.6;
  float sa=a*12./6.2832; float glyph=step(.5,hash(floor(vec2(sa*5.,(r-3.65)*9.))));
  L+=glyph*step(3.72,r)*step(r,4.03)*step(.18,fract(sa))*.55;
  float star=abs(r*cos(mod(a+uTime*.02,6.2832/8.)-.3927)-2.9); L+=smoothstep(.04,.008,star)*step(r,3.6)*.7;
  L+=smoothstep(.035,.006,abs(fract(a*8./6.2832)-.5)*r)*step(4.2,r)*step(r,9.4)*.35;
  c+=vec3(1.,.24,.03)*L*pulse*(.28+n2*.55);
  /* تشققات تنبض بالجمر */
  float cr=texture(uNoise,p*.063+.17).a; float crack=smoothstep(.016,.0,abs(cr-.5))*smoothstep(.54,.75,texture(uNoise,p*.021+.6).r);
  c+=vec3(1.,.16,.015)*crack*smoothstep(.62,.8,n)*(.45+.3*sin(uTime*2.+r));
  c*=mix(1.,.55,smoothstep(19.,28.,r));
  o=vec4(fog(c,vPos),1.); }`;
  const VS_DEPTH = `${COMMON}
layout(location=0) in vec3 aPos;
layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 m3;
uniform mat4 uVP; void main(){ gl_Position=uVP*(mat4(m0,m1,m2,m3)*vec4(aPos,1.)); }`;
  const FS_DEPTH = `${COMMON}
void main(){}`;
  const VS_PART = `${COMMON}
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aC; layout(location=3) in vec4 aX;
uniform mat4 uVP; uniform vec3 uR; uniform vec3 uU;
out vec2 vQ; out vec4 vC; out float vT;
void main(){
  float c=cos(aX.z), s=sin(aX.z); vec2 q=vec2(aQ.x*c-aQ.y*s, aQ.x*s+aQ.y*c);
  vec3 w;
  if(aX.x>.5 && aX.x<1.5) w=aP.xyz+uR*aQ.x*aP.w+vec3(0.,1.,0.)*aQ.y*aX.y;
  else w=aP.xyz+(uR*q.x+uU*q.y)*aP.w;
  vQ=aQ; vC=aC; vT=aX.x; gl_Position=uVP*vec4(w,1.); }`;
  const FS_PART = `${COMMON}
in vec2 vQ; in vec4 vC; in float vT; out vec4 o;
void main(){
  float a;
  if(vT>.5&&vT<1.5) a=pow(max(1.-abs(vQ.x),0.),2.)*smoothstep(1.,.2,vQ.y)*smoothstep(-1.,-.55,vQ.y);
  else if(vT>1.5) a=max(1.-abs(vQ.x)-abs(vQ.y),0.)*1.6;
  else { float d=length(vQ); a=pow(max(1.-d,0.),1.8); }
  o=vec4(vC.rgb*vC.a*a,0.); }`;
  const VS_DECAL = `${COMMON}
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aC; layout(location=3) in vec4 aX;
uniform mat4 uVP; out vec2 vQ; out vec4 vC; out vec4 vX;
void main(){ vQ=aQ; vC=aC; vX=aX; gl_Position=uVP*vec4(aP.x+aQ.x*aP.w, aP.y, aP.z+aQ.y*aP.w, 1.); }`;
  const FS_DECAL = `${COMMON}
in vec2 vQ; in vec4 vC; in vec4 vX; out vec4 o; uniform float uTime; uniform sampler2D uNoise;
void main(){
  float r=length(vQ); if(r>1.) discard; float a=0.; float t=vX.x; vec3 col=vC.rgb;
  float ang=atan(vQ.x,vQ.y);
  if(t<.5){ a=smoothstep(.72,.93,r)*smoothstep(1.,.95,r)+smoothstep(.4,.95,r)*.18; }
  else if(t<1.5){ a=pow(1.-r,1.6); }
  else if(t<2.5){ /* قوس الضربة: y=زاوية المركز، z=نصف الفتحة، w=التقدم */
    float d=ang-vX.y; d=atan(sin(d),cos(d)); float u=(d/max(vX.z,.001))*.5+.5; if(u<0.||u>1.) discard;
    float head=vX.w*1.35; float tail=smoothstep(head-.75,head,u)*step(u,head);
    float n=texture(uNoise,vec2(r*2.3,u*.6-uTime*.9)).r;
    float band=smoothstep(.42,.86,r)*smoothstep(1.,.9,r);
    a=tail*band*(.55+n*1.1)*min(1.,(1.-vX.w)*3.);
    col+=vec3(1.)*smoothstep(.86,.93,r)*smoothstep(.97,.93,r)*tail*.9; }
  else if(t<3.5){ /* تحذير هجوم */
    a=.14+smoothstep(.9,.96,r)*.8+step(r,vX.w)*.22+smoothstep(.06,.0,abs(r-vX.w))*.5; }
  else { a=smoothstep(.03,0.,abs(r-.95))+smoothstep(.02,0.,abs(r-.72))+step(.72,r)*step(r,.95)*step(.6,fract(ang*3.82+uTime))*.35
        +smoothstep(.02,0.,abs(r*cos(mod(ang-uTime*1.5,1.0472)-.5236)-.6))*.8; }
  o=vec4(col*vC.a*a,0.); }`;
  const VS_FULL = `${COMMON}
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const FS_DOWN = `${COMMON}
in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uThresh;
void main(){
  vec3 c=(texture(uT,uv+uPx*vec2(-1,-1)).rgb+texture(uT,uv+uPx*vec2(1,-1)).rgb+texture(uT,uv+uPx*vec2(-1,1)).rgb+texture(uT,uv+uPx*vec2(1,1)).rgb)*.25;
  if(uThresh>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(l-uThresh,0.)/(l+1e-4); c=min(c,vec3(8.)); }
  o=vec4(c,1.); }`;
  const FS_UP = `${COMMON}
in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx;
void main(){
  vec3 c=texture(uT,uv).rgb*4.;
  c+=(texture(uT,uv+vec2(uPx.x,0)).rgb+texture(uT,uv-vec2(uPx.x,0)).rgb+texture(uT,uv+vec2(0,uPx.y)).rgb+texture(uT,uv-vec2(0,uPx.y)).rgb)*2.;
  c+=texture(uT,uv+uPx).rgb+texture(uT,uv-uPx).rgb+texture(uT,uv+vec2(uPx.x,-uPx.y)).rgb+texture(uT,uv+vec2(-uPx.x,uPx.y)).rgb;
  o=vec4(c/16.,1.); }`;
  const FS_COMP = `${COMMON}
in vec2 uv; out vec4 o; uniform sampler2D uScene; uniform sampler2D uBloom; uniform float uBloomK,uHurt,uLow,uTime,uAb; uniform int uRays;
void main(){
  vec2 d=uv-.5; vec2 off=d*uAb*.014;
  vec3 c=vec3(texture(uScene,uv+off).r,texture(uScene,uv).g,texture(uScene,uv-off).b);
  c+=texture(uBloom,uv).rgb*uBloomK;
  if(uRays==1){ /* أشعة ضوء حجمية من أعلى المشهد */
    vec2 src=vec2(.68,1.18); vec2 v=uv-src; float a=atan(v.x,-v.y);
    float s=sin(a*23.+uTime*.21)*.5+sin(a*41.-uTime*.33)*.3+sin(a*11.+uTime*.12)*.4;
    c+=vec3(.20,.25,.46)*smoothstep(.1,1.2,s)*smoothstep(1.25,.1,length(v))*.075; }
  c*=1.12; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  c=pow(c,vec3(1./2.2));
  float lum=dot(c,vec3(.299,.587,.114));
  c=mix(c,c*vec3(.93,.96,1.1),(1.-lum)*.5); c=mix(c,c*vec3(1.07,1.0,.91),lum*.6);
  float v=smoothstep(.95,.3,length(d*vec2(1.05,1.))); c*=mix(.46,1.,v);
  c=mix(c,vec3(.55,.02,.0),clamp((uHurt+uLow*(.4+.25*sin(uTime*5.)))*(1.-v+.12),0.,.85));
  c+=(fract(sin(dot(uv+fract(uTime),vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
  o=vec4(c,1.); }`;

  function noiseTexture(gl) {
    const N = 256, data = new Uint8Array(N * N * 4);
    for (let ch = 0; ch < 4; ch++) {
      const acc = new Float32Array(N * N); let amp = 1, tot = 0;
      for (const cells of [8, 16, 32, 64, 128]) {
        const g = Float32Array.from({ length: cells * cells }, Math.random);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const fx = x / N * cells, fy = y / N * cells, x0 = fx | 0, y0 = fy | 0; let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
          const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
          const a = g[y0 * cells + x0] + (g[y0 * cells + x1] - g[y0 * cells + x0]) * tx, b = g[y1 * cells + x0] + (g[y1 * cells + x1] - g[y1 * cells + x0]) * tx;
          acc[y * N + x] += (a + (b - a) * ty) * amp;
        }
        tot += amp; amp *= 0.55;
      }
      for (let i = 0; i < N * N; i++) data[i * 4 + ch] = AS.clamp((acc[i] / tot - 0.5) * 1.7 + 0.5, 0, 1) * 255;
    }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  }

  AS.QUALITY = {
    low: { scale: 0.7, shadow: 0, msaa: 0, bloom: 3, rays: 0, parts: 0.4, lights: 6, maxDpr: 1 },
    medium: { scale: 0.9, shadow: 1024, msaa: 2, bloom: 4, rays: 1, parts: 0.7, lights: 10, maxDpr: 1.25 },
    high: { scale: 1, shadow: 2048, msaa: 4, bloom: 5, rays: 1, parts: 1, lights: 16, maxDpr: 1.6 }
  };

  AS.Renderer = class {
    constructor(canvas) {
      const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance', alpha: false });
      if (!gl) throw new Error('WebGL2 غير مدعوم');
      this.gl = gl; this.canvas = canvas; this.hdr = !!gl.getExtension('EXT_color_buffer_float');
      gl.getExtension('OES_texture_float_linear');
      const P = (v, f) => this.program(v, f);
      this.pMesh = P(VS_MESH, FS_MESH); this.pFloor = P(VS_MESH, FS_FLOOR); this.pDepth = P(VS_DEPTH, FS_DEPTH);
      this.pPart = P(VS_PART, FS_PART); this.pDecal = P(VS_DECAL, FS_DECAL);
      this.pDown = P(VS_FULL, FS_DOWN); this.pUp = P(VS_FULL, FS_UP); this.pComp = P(VS_FULL, FS_COMP);
      this.noise = noiseTexture(gl);
      this.meshes = {};
      const lib = AS.Geo.library(); for (const k in lib) this.meshes[k] = this.instMesh(lib[k]);
      this.empty = gl.createVertexArray();
      this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
      this.parts = this.quadBatch(4000); this.decals = this.quadBatch(600);
      this.view = M4.create(); this.proj = M4.create(); this.vp = M4.create(); this.sunVP = M4.create();
      this.lPos = new Float32Array(MAX_LIGHTS * 4); this.lCol = new Float32Array(MAX_LIGHTS * 3); this.lights = [];
      const s = [0.42, 0.78, 0.34], l = Math.hypot(...s); this.sunDir = s.map(v => v / l);
      this.shadowTex = null; this.statics = null; this.floor = null; this.dyn = [];
      this.fx = { hurt: 0, low: 0, ab: 0 };
      this.setQuality('high');
    }
    program(vs, fs) {
      const gl = this.gl, p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    }
    instMesh(data) {
      const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
      gl.bindVertexArray(null);
      return { vao, ib, count: data.length / 6, data: new Float32Array(STRIDE * 64), n: 0 };
    }
    /* شبكة غير مُستنسخة برؤوس [pos,nor,col+rough,em+metal] — للساحة والعباءة */
    rawMesh(data, dynamic) {
      const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, data instanceof Float32Array ? data : new Float32Array(data), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [6, 4, 24], [7, 4, 40]].forEach(([loc, sz, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, 56, off); });
      gl.bindVertexArray(null);
      return { vao, vb, count: data.length / 14 };
    }
    updateRaw(mesh, data) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); }
    quadBatch(max) {
      const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
      gl.bindVertexArray(null);
      return { vao, ib, data: new Float32Array(max * 12), n: 0, max };
    }
    setQuality(name) {
      this.qName = name; this.q = AS.QUALITY[name];
      const gl = this.gl;
      if (this.shadowTex) { gl.deleteTexture(this.shadowTex); gl.deleteFramebuffer(this.shadowFB); }
      const size = this.q.shadow || 1;
      this.shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.shadowFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFB);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
      this.w = 0; // إعادة بناء الأهداف
    }
    target(w, h) {
      const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, this.hdr ? gl.RGBA16F : gl.RGBA8, w, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, fb, w, h };
    }
    resize() {
      const gl = this.gl, q = this.q, dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr);
      const cw = Math.max(2, this.canvas.clientWidth * dpr | 0), ch = Math.max(2, this.canvas.clientHeight * dpr | 0);
      const w = Math.max(2, cw * q.scale | 0), h = Math.max(2, ch * q.scale | 0);
      if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
      if (w === this.w && h === this.h) return;
      this.w = w; this.h = h;
      for (const t of [this.scene, ...(this.chain || [])]) if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.fb); }
      if (this.msFB) { gl.deleteFramebuffer(this.msFB); gl.deleteRenderbuffer(this.msC); gl.deleteRenderbuffer(this.msD); this.msFB = null; }
      this.scene = this.target(w, h);
      const samples = Math.min(q.msaa, gl.getParameter(gl.MAX_SAMPLES));
      const rb = fmt => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h); return r; };
      this.msFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.msFB);
      this.msC = rb(this.hdr ? gl.RGBA16F : gl.RGBA8); this.msD = rb(gl.DEPTH_COMPONENT24);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msC);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.msD);
      this.chain = []; let cw2 = w, ch2 = h;
      for (let i = 0; i < q.bloom; i++) { cw2 = Math.max(1, cw2 >> 1); ch2 = Math.max(1, ch2 >> 1); this.chain.push(this.target(cw2, ch2)); }
    }
    begin() { for (const k in this.meshes) this.meshes[k].n = 0; this.parts.n = 0; this.decals.n = 0; this.lights.length = 0; this.dyn.length = 0; }
    add(name, m, col, rough, metal, em) {
      const b = this.meshes[name];
      if ((b.n + 1) * STRIDE > b.data.length) { const d = new Float32Array(b.data.length * 2); d.set(b.data); b.data = d; }
      const d = b.data, o = b.n++ * STRIDE;
      d.set(m, o);
      d[o + 16] = col[0]; d[o + 17] = col[1]; d[o + 18] = col[2]; d[o + 19] = rough;
      d[o + 20] = em[0]; d[o + 21] = em[1]; d[o + 22] = em[2]; d[o + 23] = metal;
    }
    /* type: 0 دائرة ناعمة، 1 عمود ضوء، 2 شرارة */
    particle(x, y, z, size, col, alpha, type = 0, height = 0, rot = 0) {
      const b = this.parts; if (b.n >= b.max) return; const d = b.data, o = b.n++ * 12;
      d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = size; d[o + 4] = col[0]; d[o + 5] = col[1]; d[o + 6] = col[2]; d[o + 7] = alpha; d[o + 8] = type; d[o + 9] = height; d[o + 10] = rot; d[o + 11] = 0;
    }
    /* type: 0 حلقة، 1 قرص، 2 قوس ضربة، 3 تحذير، 4 دائرة سحرية */
    decal(x, y, z, radius, col, alpha, type, a = 0, b2 = 0, c = 0) {
      const b = this.decals; if (b.n >= b.max) return; const d = b.data, o = b.n++ * 12;
      d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = radius; d[o + 4] = col[0]; d[o + 5] = col[1]; d[o + 6] = col[2]; d[o + 7] = alpha; d[o + 8] = type; d[o + 9] = a; d[o + 10] = b2; d[o + 11] = c;
    }
    light(x, y, z, radius, col, k = 1) { this.lights.push({ x, y, z, radius, r: col[0] * k, g: col[1] * k, b: col[2] * k }); }
    setCamera(eye, target, fov) {
      this.eye = eye; this.target_ = target;
      const asp = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
      M4.perspective(this.proj, fov, asp, 0.3, 220); M4.lookAt(this.view, eye, target); M4.mul(this.vp, this.proj, this.view);
    }
    project(x, y, z) {
      const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 0) return null;
      return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.canvas.clientWidth, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.canvas.clientHeight];
    }
    /* تقاطع شعاع المؤشر مع مستوى الأرض */
    unprojectGround(px, py, height = 0.8) {
      const nx = px / this.canvas.clientWidth * 2 - 1, ny = 1 - py / this.canvas.clientHeight * 2, v = this.view;
      const vx = nx / this.proj[0], vy = ny / this.proj[5];
      const dx = v[0] * vx + v[1] * vy - v[2], dy = v[4] * vx + v[5] * vy - v[6], dz = v[8] * vx + v[9] * vy - v[10];
      if (dy > -0.01) return null; const t = (height - this.eye[1]) / dy;
      return [this.eye[0] + dx * t, this.eye[2] + dz * t];
    }
    uploadInstances() {
      const gl = this.gl;
      for (const k in this.meshes) { const b = this.meshes[k]; if (!b.n) continue; gl.bindBuffer(gl.ARRAY_BUFFER, b.ib); gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.n * STRIDE), gl.DYNAMIC_DRAW); }
    }
    drawInstances() {
      const gl = this.gl;
      for (const k in this.meshes) { const b = this.meshes[k]; if (!b.n) continue; gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, b.count, b.n); }
    }
    identityAttribs() {
      const gl = this.gl;
      gl.vertexAttrib4f(2, 1, 0, 0, 0); gl.vertexAttrib4f(3, 0, 1, 0, 0); gl.vertexAttrib4f(4, 0, 0, 1, 0); gl.vertexAttrib4f(5, 0, 0, 0, 1);
    }
    sceneUniforms(pr, time, nl) {
      const gl = this.gl, u = pr.u; gl.useProgram(pr.p);
      gl.uniformMatrix4fv(u.uVP, false, this.vp); gl.uniform3fv(u.uCam, this.eye); gl.uniform3fv(u.uSunDir, this.sunDir);
      gl.uniform3f(u.uSunCol, 1.25, 1.22, 1.6); gl.uniformMatrix4fv(u.uSunVP, false, this.sunVP);
      gl.uniform4fv(u.uLPos, this.lPos); gl.uniform3fv(u.uLCol, this.lCol); gl.uniform1i(u.uNL, nl); gl.uniform1f(u.uTime, time);
      gl.uniform1i(u.uShadowOn, this.q.shadow ? 1 : 0); gl.uniform1i(u.uShadow, 0); gl.uniform1i(u.uNoise, 1);
    }
    render(time, focus) {
      this.resize();
      const gl = this.gl, q = this.q;
      const tx = focus[0], tz = focus[1];
      const ls = M4.lookAt(M4.create(), [tx + this.sunDir[0] * 40, this.sunDir[1] * 40, tz + this.sunDir[2] * 40], [tx, 0, tz]);
      M4.mul(this.sunVP, M4.ortho(M4.create(), -22, 22, -22, 22, 5, 90), ls);
      // الأضواء الأقرب إلى البطل
      this.lights.sort((a, b) => (Math.hypot(a.x - tx, a.z - tz) - a.radius) - (Math.hypot(b.x - tx, b.z - tz) - b.radius));
      const nl = Math.min(this.lights.length, q.lights);
      for (let i = 0; i < nl; i++) { const L = this.lights[i]; this.lPos.set([L.x, L.y, L.z, L.radius], i * 4); this.lCol.set([L.r, L.g, L.b], i * 3); }
      this.uploadInstances();
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
      if (q.shadow) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFB); gl.viewport(0, 0, q.shadow, q.shadow); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.pDepth.p); gl.uniformMatrix4fv(this.pDepth.u.uVP, false, this.sunVP); gl.disable(gl.CULL_FACE);
        this.drawInstances();
        this.identityAttribs();
        for (const m of [this.statics, ...this.dyn]) if (m) { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.msFB); gl.viewport(0, 0, this.w, this.h);
      gl.clearColor(0.022, 0.019, 0.04, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.noise);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
      gl.disable(gl.CULL_FACE);
      this.sceneUniforms(this.pMesh, time, nl); gl.uniform1i(this.pMesh.u.uStatic, 0); this.drawInstances();
      this.identityAttribs();
      for (const m of this.dyn) { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); }
      gl.uniform1i(this.pMesh.u.uStatic, 1); gl.bindVertexArray(this.statics.vao); gl.drawArrays(gl.TRIANGLES, 0, this.statics.count);
      this.sceneUniforms(this.pFloor, time, nl); gl.bindVertexArray(this.floor.vao); gl.drawArrays(gl.TRIANGLES, 0, this.floor.count);
      // الشفافيات المضيئة
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      for (const [pr, b] of [[this.pDecal, this.decals], [this.pPart, this.parts]]) {
        if (!b.n) continue; gl.useProgram(pr.p); gl.uniformMatrix4fv(pr.u.uVP, false, this.vp);
        if (pr === this.pDecal) { gl.uniform1f(pr.u.uTime, time); gl.uniform1i(pr.u.uNoise, 1); }
        else { const v = this.view; gl.uniform3f(pr.u.uR, v[0], v[4], v[8]); gl.uniform3f(pr.u.uU, v[1], v[5], v[9]); }
        gl.bindBuffer(gl.ARRAY_BUFFER, b.ib); gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.n * 12), gl.DYNAMIC_DRAW);
        gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, b.n);
      }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msFB); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene.fb);
      gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      // التوهج
      gl.bindVertexArray(this.empty); gl.activeTexture(gl.TEXTURE0);
      const pass = (pr, src, dst, thresh) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h); gl.useProgram(pr.p);
        gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(pr.u.uT, 0); gl.uniform2f(pr.u.uPx, 1 / src.w, 1 / src.h);
        if (thresh !== undefined) gl.uniform1f(pr.u.uThresh, thresh); gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      let src = this.scene;
      this.chain.forEach((c, i) => { pass(this.pDown, src, c, i ? 0 : (this.hdr ? 0.85 : 0.7)); src = c; });
      gl.enable(gl.BLEND);
      for (let i = this.chain.length - 1; i > 0; i--) pass(this.pUp, this.chain[i], this.chain[i - 1]);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      const c = this.pComp; gl.useProgram(c.p);
      gl.bindTexture(gl.TEXTURE_2D, this.scene.t); gl.uniform1i(c.u.uScene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.chain[0].t); gl.uniform1i(c.u.uBloom, 1);
      gl.uniform1f(c.u.uBloomK, this.hdr ? 0.5 : 0.8); gl.uniform1f(c.u.uHurt, this.fx.hurt); gl.uniform1f(c.u.uLow, this.fx.low);
      gl.uniform1f(c.u.uAb, this.fx.ab); gl.uniform1f(c.u.uTime, time % 100); gl.uniform1i(c.u.uRays, q.rays);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
})();
