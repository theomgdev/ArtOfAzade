#version 300 es
precision highp float;
uniform vec2 view, drift, point, anchor;
uniform float time, perch, light, energy, hue;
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
float smoke(vec2 v){
  float a=.6;
  float b=0.;
  for(int i=0;i<5;i++){
    b+=a*(noise(v)-.5);
    v=mat2(1.58,1.23,-1.23,1.58)*v+3.;
    a*=.52;
  }
  return b;
}
void main(){
  vec2 p=(uv*2.-1.)*view;
  vec2 q=p+.04*drift;
  float t=time*.033;
  float v=smoke(q*vec2(2.,1.5)+t);
  float w=smoke(q*vec2(3.,2.3)-vec2(t,-t*.3)+v*3.);
  float plume=pow(smoothstep(-.43,.58,v+w),2.);
  vec3 twilight=mix(vec3(.006,.034,.059),vec3(.064,.013,.044),hue);
  vec3 c=vec3(.00062,.00152,.0039);
  c+=twilight*(.12+plume*1.18)*exp(-.64*dot(q,q));
  // Fine arcs of a lunar ephemeris, occluded by the visitor.
  float r=length(q);
  float a=atan(q.y,q.x);
  float d=abs(r-.781);
  float arc=1.-smoothstep(.0,max(fwidth(r),.001),d);
  float edge=1.-smoothstep(.0,max(fwidth(r),.001),abs(r-.806));
  float bead=pow(.5+.5*cos(144.*a+2.*t),6.);
  c+=vec3(.079,.038,.009)*(arc*.41+edge*.55*bead)*light*(.57+.42*sin(5.*a+t));
  c+=vec3(.085,.036,.009)*(.48+plume)*exp(-d*14.)*(.5+.5*sin(a*3.+t))*.31*light;
  float daylight=exp(-2.4*length((p-anchor*view)*vec2(.77,1.)));
  c+=mix(vec3(.009,.054,.058),vec3(.06,.017,.013),hue)*daylight;
  c+=vec3(.079,.034,.009)*exp(-length(p-vec2(.04,.79))*5.6)*(.36+plume);
  pixel=vec4(c,1.);
}
