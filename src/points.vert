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
uniform sampler2D stroke;
uniform float ripple;
uniform vec2 origin;

vec4 pen(float u) {
  int n=textureSize(stroke,0).x-1;
  float i=clamp(u,0.,1.)*float(n);
  return mix(texelFetch(stroke,ivec2(int(i),0),0),texelFetch(stroke,ivec2(min(n,int(i)+1),0),0),fract(i));
}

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
    float slim=1.-smoothstep(1.6,1.85,view.x);
    float up=smoothstep(1.75,3.15,view.y);
    p.xy*=rot(-.86*up);
    p.xy+=vec2(.1*slim+.12*up,.08*up);
    p*=1.-.04*slim+.10*up+.20*up*up;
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
  float theta = floor(s*36.)/36.*6.28318;
  float f = (p.x+q.x)*.74 + theta;
  float k = smoothstep(0.,.46,min(u,1.-u));
  float d=sin(3.14159265*u);
  float v=f+u*2.4+sin(phase)*.65;
  float wave=sin(v*3.+phase);
  float R=.91+.41*wave+.075*sin(theta*5.+phase);
  vec3 knot=vec3(R*cos(v*2.),.67*sin(v*2.)*R,.43*cos(v*3.+phase));
  knot.y+=.33*knot.z;
  knot.yz*=rot(.34*cos(phase));
  knot.xy*=rot(.36*sin(phase)+.031*sin(theta*9.));
  knot+=.019*vec3(sin(v*11.),sin(v*12.),cos(v*7.))*(r-.5);
  vec3 base=mix(p,q,u);
  base.xy+=d*vec2(.21*cos(v+phase),.41*sin(v*1.45+phase));
  base.xy*=rot(.29*d*sin(theta));
  return mix(base,knot,k*.973);
}

vec3 amulet(vec2 v, int i){
  if (i==0) return pose(vec3(vec2(.121,-.035)+v*.074,.43),1.,i);
  if (i==1) return pose(vec3(vec2(.42,.066)+rot(-.25)*v*.074,.287),1.,i);
  return pose(vec3(vec2(-.016,.26)+v*.053,.087),1.,i);
}

void main(){
  float id=float(gl_VertexID);
  float r=hash(id),s=hash(id+143.33),j=hash(id+716.932);
  float t=time;
  vec3 p, pigment;
  float blur=0., opt=1.;
  if(layer==0){
    vec3 start=pose(a,ka.z,first);
    vec3 finish=pose(b,kb.z,last);
    float loc=clamp(.49+.072*(start.x+finish.x)+.26*(s-.5),.0,1.);
    float u=smoothstep(.0,.63,blend-.37*loc);
    float bell=sin(3.14159265*u);
    p=passage(start,finish,r,s,id,u);
    vec3 att=mix(ka,kb,u);
    float isFace=mix(float(first==0),float(last==0),u);
    float isTree=mix(float(first==2),float(last==2),u);
    float l=att.x*(.295+isTree*.063+isFace*.64);
    vec2 pos=p.xy;
    float glint=pow(max(0.,sin(t*(.82+1.4*j)+s*67.+pos.x*5.)),8.);
    float twinkle=.73+.26*cos(t*1.4+6.*p.z+p.x*6.+r*2.)+.47*glint;
    float flow=sin(5.*pos.x-4.*pos.y+6.*p.z-t*1.43);
    vec3 warm = spectrum(att.y+.026*flow+.025*sin(t*.7+p.z*9.));
    {
      float wander=smoothstep(.895,.999,j)*(1.-att.z*.85);
      p+=wander*(.15+.14*r)*vec3(sin(t*.32+11.*pos.y),cos(t*.74+11.*s),2.*r);
      vec2 rel=(p.xy/view-cursor)*view;
      float radius=length(rel);
      float force=motion*strength*exp(-radius*radius*15.)*(1.-.55*att.z);
      p.xy+=force*rot(.63)*rel*(.86+.52*j);
      l*=1.+force*2.0;
      warm=mix(warm,vec3(1.44,.57,.18),.7*force);
      warm=mix(warm,spectrum(.04+.88*(.5+.5*sin(4.*p.x+2.4*p.y+t*.74+.43*s))),.99*bell);
      l=mix(l,.047+.066*r,.95*bell);
      l*=twinkle*(1.+.18*flow)*(1.-wander*.47);
      float jewel=step(.988,s);
      opt=(.69+1.35*r)*(1.+.4*jewel);
      blur=max(0.,abs(p.z-.12)-.45)*2.2;
      l*=density*(1.+jewel*glint*3.);
      float front=length(p.xy-origin*view)-ripple*1.18;
      float echo=exp(-front*front*117.)*(1.-smoothstep(.0,2.9,ripple))*motion;
      p.xy+=.076*echo*normalize(p.xy-origin*view+vec2(.00001));
      l*=1.+1.9*echo;
      warm=mix(warm,spectrum(.68),echo*.74);
      if(reveal>.0){
        float along=hash(id+127.52);
        vec2 hand=pen(along).xy;
        float theta=6.283*(s+.3*sin(t*.63+12.*along));
        float size=pow(j,2.)*(.149+.05*sin(t+7.*along))+.011;
        // The visitor's mark changes its material with each passage.
        float pulse=.5+.5*cos(6.283*(along-.27*t));
        size+=pulse*.019;
        vec3 signedShape=vec3(hand*min(.684,view.x*.65),.2*sin(7.*along+t));
        float petal=sin(12.*along+3.*theta+t);
        if(first==1) size*=.72+.48*petal*petal;
        if(first==2) size*=1.+.78*petal;
        signedShape.xy+=size*vec2(cos(theta),sin(theta));
        signedShape.z+=.23*cos(theta);
        signedShape.xy*=rot(.059*sin(t*.42));
        float gather=smoothstep(.0,.83,reveal-.17*s);
        p.xy+=sin(3.14159*gather)*.56*vec2(sin(10.*along+t),cos(10.*along+t));
        p=mix(p,signedShape,gather);
        l=mix(l,density*(.032+.075*j)*(.4+.65*twinkle)*(.64+.69*pulse),gather);
        float hue=first==0 ? .69-.57*j+.13*sin(8.*along+t)
          : first==1 ? .44-.32*j+.27*pulse : .65+.22*j-.14*petal;
        warm=mix(warm,spectrum(hue),gather);
      }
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
    pigment=spectrum(.23+.5*r)*(.011+.067*s+.115*star)*(.69+.46*sin(t*1.3+r*75.));
  } else {
    float u=id/3599.;
    vec4 ink=pen(u);
    vec3 seal=mix(amulet(ink.xy,first),amulet(ink.xy,last),smoothstep(0.,1.,blend));
    vec2 delta=vec2(sin(r*6.28),cos(r*6.28))*(.0009+.013*s*s*s);
    p=mix(vec3(ink.zw*view+delta,.0),seal+vec3(delta*.29,.0),stamp);
    float bead=pow(max(0.,cos(6.283*u-t*2.5)),42.);
    pigment=spectrum(.595+.083*sin(16.*u-time*3.))*(.41+.51*bead)*(1.-.894*stamp)*(1.-reveal);
    opt=1.02+bead*.41;
  }
  float size=max(1.6,opt*2.06*dpi);
  float focused=opt*2.06*dpi;
  gl_PointSize=size+blur*dpi;
  color=pigment*(focused*focused/(gl_PointSize*gl_PointSize));
  gl_Position=vec4(p.xy/view,0.,1.);
}
