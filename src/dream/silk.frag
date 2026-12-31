#version 300 es
precision highp float;
in vec2 uv,plane;
in vec3 world;
uniform vec4 shape,traits;
uniform sampler2D silk,seal;
uniform float lower, time, hue, light, open, side, energy, flap;
uniform vec2 point,view;
uniform float touch;
out vec4 pixel;

const float PI=3.14159265;
const float TAU=2.*PI;
float bell(float x){return exp(-x*x);}
float hash(vec2 p) {
 vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yxz+33.33);
 return fract((a.x+a.y)*a.z);
}
float beat(float t){
  float phase=fract(.59*t);
  return bell((phase-.16)*23.)+.58*bell((phase-.295)*18.);
}
vec3 dye(float w) {
  vec3 cobalt=vec3(.035,.17,.85);
  vec3 jade=vec3(.008,.72,.49);
  vec3 iris=vec3(.42,.055,.88);
  vec3 ember=vec3(1.15,.045,.092);
  vec3 c=mix(jade,cobalt,smoothstep(.0,.35,w));
  c=mix(c,iris,smoothstep(.34,.53,w));
  c=mix(c,ember,smoothstep(.56,.82,w));
  return mix(c,vec3(1.3,.46,.04),smoothstep(.83,1.,w));
}
void main(){
  float u=uv.x,v=uv.y;
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  float facing=abs(dot(n,normalize(vec3(.4,.3,1.))));
  vec4 thread=texture(silk,vec2(u,mix(v,1.-v,lower)));
  float r1=thread.r, r2=thread.b;
  float iris=sin(34.*r1+6.*thread.a)+.65*cos(29.*r2-7.*thread.g);
  float current=sin(12.*thread.a-4.*r1+7.*v);
  float damask=sin(iris*3.+u*7.+3.*current+4.*r1);
  float ink=clamp(.42+.28*iris+.17*current+.12*damask,.04,1.);
  float pools=thread.g;
  float tracer=.5+.5*damask;
  float metal=pow(tracer,9.)*(.3+.6*thread.a)*(.46+.54*cos(14.*r1+time*.41));
  // The veins share the same folds with the underlying geometry.
  float fan=(v+.032*sin(5.*u+v*4.)*u*(1.-u))*mix(10.5,9.,lower);
  float cell=abs(fract(fan+.5)-.5);
  float nearEdge=min(1.-u,min(v,1.-v));
  float edge=1.-smoothstep(.0,.004+fwidth(nearEdge),nearEdge);
  float pulse=beat(time-.93*u);
  float lumen=.45+.34*sin(4.8*v+9.*u+time*.7)+.62*pulse;
  float veins=1.-smoothstep(.0,.011+fwidth(fan),cell);
  float rind=bell((1.-u-.031-.008*sin(39.*v))/.004);
  float thinVein=bell((cell-.069*u)/(.009+fwidth(fan)));
  float p=sin(10.*u+5.*ink+4.6*v+.5*sin(time*.41));
  float fringe=sin(fan*TAU*9.+u*6.);
  vec2 tiles=plane*vec2(490.,320.);
  tiles.y+=.5*mod(floor(tiles.x),2.);
  float fleck=hash(floor(tiles));
  float scale=.61+.62*fleck;
  float shimmer=pow(fleck,14.)*pow(.5+.5*cos(17.*u+22.*v+4.*time+fleck*19.),6.);
  // Light shifts from transmitted colour at the root to a metallic rim.
  float hueShift=hue+.126*sin(4.*v+u*6.+time*.27)+.086*lower+.22*(pools-.5);
  vec3 albedo=dye(hueShift);
  vec3 gold=vec3(1.25,.62,.134);
  vec3 pearl=vec3(.89,.935,1.);
  float iridescence=.15+.67*facing*facing+.23*pow(facing,7.);
  float breathing=.8+.2*cos(7.*u+3.6*v-time*1.14);
  float pond=smoothstep(.18,.8,pools);
  vec3 pigment=mix(albedo*.31,albedo,.53+.46*p);
  pigment=mix(pigment,pearl,pond*.37);
  vec3 c=vec3(.002,.004,.012)+pigment*(.06+.92*ink*ink)*iridescence*(.65+.35*breathing);
  c*=.48+.52*smoothstep(.002,.2,cell);
  c*=.12+.88*smoothstep(.0,.39,u);
  c*=.27+.73*smoothstep(.013,.133,1.-u);
  c*=.81+.16*fringe;
  float etched=bell((sin(39.*r1+4.*r2)+.07)/.084);
  c+=gold*(.16+.62*lumen)*metal*metal;
  c+=etched*(.36+.34*p)*gold*.36+.025*pearl*tracer;
  c+=.91*pow(ink,2.)*shimmer*pearl;
  c+=mix(gold,pearl,pond)*(.046+.53*lumen)*veins*(.44+.56*ink);
  c+=mix(albedo,gold,.34)*thinVein*(.23+.11*metal);
  c+=gold*(.39+.37*lumen)*rind;
  c+=mix(gold,pearl,.24)*edge*(.95+.78*lumen);
  c+=.029*albedo*exp(-cell*7.)*pulse;
  // A second scale of detail like gold leaf at the wing margins.
  float dotBand=1.-u-.084-.012*cos(fan*TAU);
  float diamonds=bell(dotBand/.023)*bell((cell-.48)/.105);
  c+=vec3(1.4,.95,.46)*diamonds*(1.6+1.2*lumen);
  vec2 centre=mix(vec2(.692,.323),vec2(.454,-.265),lower);
  vec2 q=(plane-centre)/mix(.153,.096,lower);
  float r=length(q);
  float ring=bell((r-1.)/.045)+.33*bell((r-1.14)/.022);
  vec4 filigree=texture(seal,.5+.5*q*vec2(side,1.));
  c*=.07+.93*smoothstep(.71,1.18,r);
  c+=albedo*.173*bell((r-.84)/.2);
  c+=mix(gold,albedo,.48)*ring*lumen;
  c+=mix(gold,pearl,.32)*mix(filigree.r,filigree.g,lower)*(1.15+.69*pulse);
  c+=albedo*mix(filigree.g,filigree.r,lower)*.2;
  c*=scale;
  c=mix(vec3(dot(c,vec3(.24,.63,.13))),c,1.12);
  float emerged=1.-smoothstep(open*1.35-.28,open*1.35+.02,u+.046*p);
  float fire=bell((open*1.35-.16-u-.046*p)/.044);
  if(emerged+fire<.002) discard;
  c=(c*emerged+fire*gold*.89)*light*(1.+.33*energy);
  pixel=vec4(c,1.);
}
