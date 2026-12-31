#version 300 es
precision highp float;
layout(location=0) in vec3 a;
layout(location=1) in vec3 ka;
layout(location=2) in vec3 b;
layout(location=3) in vec3 kb;
out vec3 color;

uniform vec2 resolution, view, drift, cursor;
uniform float time, blend, strength, dpi, density, energy, motion, reveal, stamp;
uniform int first, last, layer;

float hash(float p) {
  vec3 p3=fract(vec3(p)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec3 spectrum(float w) {
  vec3 c = mix(vec3(.032,.16,.75),vec3(.044,.63,1.),smoothstep(.0,.26,w));
  c=mix(c,vec3(.62,.93,1.12),smoothstep(.24,.465,w));
  c=mix(c,vec3(1.42,.97,.51),smoothstep(.44,.595,w));
  c=mix(c,vec3(1.57,.47,.085),smoothstep(.59,.76,w));
  return mix(c,vec3(1.38,.052,.024),smoothstep(.74,1.,w));
}
mat2 rot(float x) {
  float c=cos(x),s=sin(x);
  return mat2(c,s,-s,c);
}
// ANATOMY

vec3 pose(vec3 p, float accent, int form) {
  float t=time;
  if(form==0){
    float hair=1.-smoothstep(-1.12,.29,p.x);
    p.y+=hair*(.096*sin(3.65*p.x-.8*t+4.*p.z)+.054*sin(2.9*p.y+.61*t));
    p.z+=hair*(.13*sin(4.*p.x+.64*t+3.*p.y));
    p.xy*=rot(.026*sin(.46*t)+.026);
    p.y+=.018*sin(.72*t);
    p.xz*=rot(-.12+.079*sin(.271*t)+drift.x*.095);
    p.yz*=rot(.05*cos(t*.31)+drift.y*.06);
    p.x+=.07;
    p*=mix(1.,.72,smoothstep(1.8,3.35,view.y));
  } else if(form==1){
    p=moveWhale(p,t,accent);
    p.xy*=rot(.032*sin(t*.37));
    p.xz*=rot(.12*sin(.22*t)+.15*drift.x);
    p.yz*=rot(.076*sin(.38*t)+.095*drift.y);
    p.x+=.056*sin(.306*t);
    p.y+=.034*cos(.25*t);
    p*=1.-.05*smoothstep(1.5,3.,view.y);
  } else if(form==2){
    p=moveTree(p,t,accent);
    p.xz*=rot(.19*sin(t*.24)+.22*drift.x);
    p.yz*=rot(.063*cos(.33*t)+.14*drift.y);
    p*=1.+.012*sin(.55*t);
  }
  return p;
}

// The same streams unweave and tie themselves again, in a different body.
vec3 passage(vec3 p, vec3 q, float r, float s, float id, float u) {
  float phase=float(first)*2.0944+time*.25;
  float thread=floor(s*53.)/53.;
  float theta=(thread-.5)*6.283;
  float f=(p.x+q.x)*.58+theta*.67+.08*p.z;
  float k = 1.0 - abs(2.*u-1.);
  k=k*k*(3.-2.*k);
  float d=sin(3.14159265*u);
  float v=f*1.26+phase+u*2.5;
  float wave=sin(theta*7.+phase);
  vec3 knot=vec3(1.14*sin(v+.51*sin(v*2.+phase)),
    .56*sin(v*2.+.68*wave+phase)+.215*cos(3.*v+theta),
    .85*cos(v)+.29*wave);
  knot.xy*=rot(.3*sin(phase)+.064*r);
  knot.xyz+=vec3(.6*cos(v*3.1),sin(v*2.11+theta),sin(v*3.6))*(r-.5)*(.02+.18*s);
  vec3 base=mix(p,q,u);
  base.xy+=d*.19*vec2(cos(v+phase),sin(v*1.45+phase));
  return mix(base,knot,k*.965);
}

void main(){
  float id=float(gl_VertexID);
  float r=hash(id),s=hash(id+143.33),j=hash(id+716.932);
  float t=time;
  vec3 p, pigment;
  float area=1., scale=1., blur=0., opt=1.;
  if(layer==0||layer==2){
    vec3 start=pose(a,ka.z,first);
    vec3 finish=pose(b,kb.z,last);
    float loc=clamp(.49+.15*(start.x+finish.x)+.24*(s-.5),.0,1.);
    float u=smoothstep(.0,.63,blend-.37*loc);
    float bell=sin(3.14159265*u);
    p=passage(start,finish,r,s,id,u);
    vec3 att=mix(ka,kb,u);
    float isFace=mix(float(first==0),float(last==0),u);
    float isTree=mix(float(first==2),float(last==2),u);
    float l=att.x*(1.+isTree*.06+isFace*.38);
    vec2 pos=p.xy;
    float glint=pow(max(0.,sin(t*(.82+1.4*j)+s*67.+pos.x*5.)),8.);
    float twinkle=.73+.26*cos(t*1.4+6.*p.z+p.x*6.+r*2.)+.47*glint;
    float flow=sin(5.*pos.x-4.*pos.y+6.*p.z-t*1.43);
    vec3 warm = spectrum(att.y+.026*flow+.025*sin(t*.7+p.z*9.));
    if(layer==0){
      float wander=smoothstep(.895,.999,j)*(1.-att.z*.85);
      p+=wander*(.15+.14*r)*vec3(sin(t*.32+11.*pos.y),cos(t*.74+11.*s),2.*r);
      vec2 rel=(p.xy/view-cursor)*view;
      float radius=length(rel);
      float force=motion*strength*exp(-radius*radius*15.)*(1.-.55*att.z);
      p.xy+=force*rot(.63)*rel*(.86+.52*j);
      l*=1.+force*2.0;
      warm=mix(warm,vec3(1.44,.57,.18),.7*force);
      warm=mix(warm,spectrum(.09+.73*s),.84*bell);
      l=mix(l,.255+.15*r,.57*bell);
      l*=twinkle*(1.+.18*flow)*(1.-wander*.47);
      float jewel=step(.988,s);
      opt=(.69+1.35*r)*(1.+.4*jewel);
      blur=max(0.,abs(p.z-.12)-.45)*2.2;
      l*=density*(1.+jewel*glint*3.);
      l*=1.-.81*reveal;
    } else {
      l*=stamp;
      opt=1.07;
    }
    pigment=warm*l*(1.+energy*.25);
    p.xy+=drift*.024*p.z;
    p.xy*=1.+.007*sin(t*.71)+.009*energy;
  } else if(layer==1) {
    // Dust travelling at separate depths on the glass.
    p=a;
    p.x=mod(p.x+t*(.006+.012*r)+.06*sin(t*.24+s*14.),2.)-1.;
    p.y=mod(p.y+t*(.004+.006*j)+.03*cos(t*.36+r*14.),2.)-1.;
    p.xy+=drift*.03*p.z;
    p.xy*=view;
    float star=pow(j,18.);
    opt=1.+star*2.5;
    blur=6.*smoothstep(.83,1.,p.z);
    pigment=spectrum(.23+.5*r)*(.025+.175*s+.12*star)*(.69+.46*sin(t*1.3+r*75.));
  } else {
    // A drawn stroke in screen coordinates. b is its position as a seal.
    vec3 seal=mix(pose(b,kb.z,first),pose(kb,1.,last),blend);
    p=mix(a*vec3(view,1.),seal,stamp);
    pigment=spectrum(.61+.09*sin(id*.02-time*3.))*ka.x;
  }
  float size=max(1.6,opt*2.06*dpi);
  float focused=opt*2.06*dpi;
  gl_PointSize=size+blur*dpi;
  color=pigment*(focused*focused/(gl_PointSize*gl_PointSize));
  gl_Position=vec4(p.xy/view,0.,1.);
}
