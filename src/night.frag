#version 300 es
precision highp float;
uniform sampler2D light, nearGlow, mist, glow, horizon;
uniform vec2 view, resolution, drift;
uniform vec3 weights;
uniform float time, energy;
in vec2 uv;
out vec4 pixel;

float h(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 v){
  vec2 i=floor(v),f=fract(v);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
float clouds(vec2 p){
  float f=0.;
  mat2 turn=mat2(1.91,1.03,-1.03,1.91);
  for(int i=0;i<5;i++){
    f+=(noise(p)-.5)*exp2(-float(i));
    p=turn*p+2.93;
  }
  return f;
}

vec3 firmament(vec2 p) {
  float t=time*.033;
  vec2 q=p+drift*.046;
  float vapor=clouds(q*1.72+vec2(t,0.));
  float haze=clouds(q*vec2(2.75,5.4)-vec2(t,.02*time)+vapor*.76);
  vec3 cold=vec3(.018,.087,.19);
  vec3 warm=vec3(.24,.076,.013);
  float a=weights.x,b=weights.y,c=weights.z;
  vec2 axis=vec2(.13*a-.35*b,-.02+.27*b+.17*c);
  vec2 v=q-axis;
  float R=length(v), angle=atan(v.y,v.x);
  float d=R-.715-.066*b-.022*sin(t*4.);
  float sunSide=pow(max(0.,.5+.5*cos(angle-.37-t*.65)),4.);
  float veil=smoothstep(-.59,.69,vapor*.98+haze*.72);
  vec3 dust=mix(cold,warm,clamp(sunSide*.98+c*.37-b*.29,0.,1.));
  vec3 sky=vec3(.0014,.0025,.0075);
  sky+=dust*(.017+.49*veil*veil)*exp(-1.08*dot(q,q));
  float glow=exp(-abs(d)*9.)*(.05+.24*sunSide)*(.21+.79*veil);
  float arc=.14*exp(-abs(d)*440.)*(.12+sunSide);
  sky+=dust*(glow+arc)*(.85-b*.34);
  sky+=vec3(.10,.037,.012)*sunSide*.24*exp(-abs(d)*3.5);
  return sky;
}

void main() {
  vec2 p=(uv*2.-1.)*view;
  vec3 src=texture(light,uv).rgb;
  vec3 shine=texture(nearGlow,uv).rgb*.72+texture(mist,uv).rgb*.57
    +texture(glow,uv).rgb*.67+texture(horizon,uv).rgb*.89;
  vec3 col=firmament(p)+src*1.64+shine*.82;
  col*=1.12-.32*dot(uv-.5,uv-.5)*4.;
  col=1.-exp(-col*1.24);
  col=pow(max(vec3(.0),col),vec3(.58));
  float grain=h(gl_FragCoord.xy+floor(time*13.));
  col+=(grain-.5)*.026;
  pixel=vec4(col,1.);
}
