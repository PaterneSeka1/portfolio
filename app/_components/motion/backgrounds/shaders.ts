/**
 * Fragment shaders of the kit (GLSL ES 1.0, WebGL 1). Brand-neutral: colours
 * come from uniforms (u_c1 deep, u_c2 mid, u_c3 light accent).
 * Common uniforms: see engines/webgl-adapter.ts. Extra:
 *   u_progress (0…1 scene progress), u_velocity (-1…1 scroll velocity),
 *   u_intensity (0…1).
 */
const NOISE = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.02;a*=.5;}return v;}
`

const HEADER = `precision mediump float;
varying vec2 v_uv;
uniform float u_time;uniform vec2 u_res;uniform vec2 u_pointer;uniform float u_pointer_speed;
uniform float u_progress;uniform float u_velocity;uniform float u_intensity;
uniform vec3 u_c1;uniform vec3 u_c2;uniform vec3 u_c3;
${NOISE}`

/** Domain-warped mesh gradient + warped blueprint grid + pointer halo. */
export const blueprintShader = `${HEADER}
void main(){
  vec2 uv=v_uv;float aspect=u_res.x/u_res.y;vec2 p=vec2(uv.x*aspect,uv.y);
  float t=u_time*.045;
  vec2 q=vec2(fbm(p*1.3+t),fbm(p*1.3-t+3.1));
  vec2 r=vec2(fbm(p*1.15+q*2.+vec2(1.7,9.2)+t*1.4+u_progress*1.8),fbm(p*1.15+q*2.+vec2(8.3,2.8)-t));
  float f=fbm(p*1.05+r*1.6);
  vec3 col=mix(u_c1,u_c2,smoothstep(.25,.95,f)*(.75+.5*u_progress));
  col=mix(col,u_c3,smoothstep(.5,1.,f*r.x*1.3)*.5*u_intensity);
  vec2 pp=vec2(u_pointer.x*aspect,u_pointer.y);
  float d=distance(p,pp);
  float halo=exp(-d*d*7.);
  col+=u_c3*(.16+.25*u_pointer_speed)*halo*u_intensity;
  vec2 g=p*14.+(r-.5)*(.7+abs(u_velocity)*4.)+vec2(0.,u_progress*3.);
  vec2 gl=abs(fract(g)-.5);
  float line=1.-smoothstep(.0,.035,min(gl.x,gl.y));
  float mask=smoothstep(.9,.0,distance(uv,vec2(.6,.62)))*(.3+halo*1.4);
  col+=vec3(.47,.64,1.)*line*.085*mask*u_intensity;
  col*=1.-.5*smoothstep(.35,1.3,length((uv-.5)*vec2(aspect*.8,1.)));
  gl_FragColor=vec4(col,1.);
}`

/** Slow aurora ribbons. */
export const auroraShader = `${HEADER}
void main(){
  vec2 uv=v_uv;float aspect=u_res.x/u_res.y;vec2 p=vec2(uv.x*aspect,uv.y);
  float t=u_time*.08;
  vec3 col=u_c1;
  for(int i=0;i<3;i++){
    float fi=float(i);
    float y=.55+.18*sin(p.x*(1.2+fi*.4)+t*(1.+fi*.3)+fi*2.)+.08*fbm(p*2.+t+fi);
    float band=exp(-pow((uv.y-y)*(6.+fi*2.),2.));
    col+=mix(u_c2,u_c3,fi/2.)*band*(.45-fi*.1)*u_intensity;
  }
  vec2 pp=vec2(u_pointer.x*aspect,u_pointer.y);
  col+=u_c3*.12*exp(-pow(distance(p,pp),2.)*8.);
  gl_FragColor=vec4(col,1.);
}`

/** Particle-like dot field that ripples from the pointer. */
export const rippleGridShader = `${HEADER}
void main(){
  vec2 uv=v_uv;float aspect=u_res.x/u_res.y;vec2 p=vec2(uv.x*aspect,uv.y);
  vec2 pp=vec2(u_pointer.x*aspect,u_pointer.y);
  float d=distance(p,pp);
  float wave=sin(d*28.-u_time*3.)*exp(-d*3.)*(.3+u_pointer_speed);
  vec2 g=p*22.+normalize(p-pp+1e-4)*wave*.6;
  vec2 cell=fract(g)-.5;
  float dotv=1.-smoothstep(.06,.12+.08*wave,length(cell));
  vec3 col=mix(u_c1,u_c2,uv.y*.6);
  col+=mix(u_c2,u_c3,exp(-d*2.5))*dotv*(.25+.6*exp(-d*3.))*u_intensity;
  gl_FragColor=vec4(col,1.);
}`

/** Image distortion (liquid ripple from the pointer, RGB shift with speed). Needs u_tex0, u_tex1 and u_mix. */
export const liquidImageShader = `precision mediump float;
varying vec2 v_uv;
uniform float u_time;uniform vec2 u_res;uniform vec2 u_pointer;uniform float u_pointer_speed;
uniform float u_hover;uniform float u_mix;uniform vec2 u_img;
uniform sampler2D u_tex0;uniform sampler2D u_tex1;
${NOISE}
vec2 cover(vec2 uv){vec2 s=u_res/u_img;float sc=max(s.x,s.y);vec2 size=u_img*sc;vec2 off=(u_res-size)*.5/u_res;return (uv-off)*u_res/size;}
void main(){
  vec2 uv=v_uv;
  float d=distance(uv,u_pointer);
  float ripple=sin(d*40.-u_time*5.)*exp(-d*6.)*.012*u_hover;
  float n=(fbm(uv*4.+u_time*.3)-.5)*.06*u_mix*(1.-u_mix)*4.;
  vec2 dir=normalize(uv-u_pointer+1e-4);
  vec2 a=cover(uv+dir*ripple+n);
  vec2 b=cover(uv-dir*ripple-n);
  float shift=.006*u_pointer_speed*u_hover;
  vec4 c0=vec4(texture2D(u_tex0,a+vec2(shift,0.)).r,texture2D(u_tex0,a).g,texture2D(u_tex0,a-vec2(shift,0.)).b,1.);
  vec4 c1=texture2D(u_tex1,b);
  float m=u_mix*1.4-.2;float edge=smoothstep(m-.2,m+.2,uv.x+n*3.);
  gl_FragColor=mix(c1,c0,edge);
}`

export const shaderPresets = {
  blueprint: blueprintShader,
  aurora: auroraShader,
  "ripple-grid": rippleGridShader,
} as const

export type ShaderPreset = keyof typeof shaderPresets
