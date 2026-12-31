// A pair of pleated membranes, with a second flexible joint in the hindwing.
// All the surfaces and the sloughed scales pass through the same deformation.
uniform sampler2D memory;
uniform vec4 shape, traits;
uniform float time, flap, open, side, energy;
uniform mat4 matrix;

const float PI=3.14159265;
const float TAU=2.*PI;
mat2 spin(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
float bell(float x){return exp(-x*x);}
vec4 recall(float u){
  int n=textureSize(memory,0).x-1;
  float i=clamp(u,0.,1.)*float(n);
  return mix(texelFetch(memory,ivec2(int(i),0),0),texelFetch(memory,ivec2(min(n,int(i)+1),0),0),fract(i));
}
const vec2 fore[11]=vec2[11](
  vec2(.40,-.17), vec2(.76,-.12),vec2(1.03,-.02),
  vec2(1.19,.155),vec2(1.28,.396),vec2(1.32,.62),
  vec2(1.34,.757), vec2(1.105,.767),vec2(.754,.702),
  vec2(.389,.54), vec2(.094,.202)
);
const vec2 aft[11]=vec2[11](
  vec2(.13,-.304),vec2(.217,-.484),vec2(.336,-.612),
  vec2(.452,-.666),vec2(.595,-.638),vec2(.756,-.524),
  vec2(.858,-.383),vec2(.949,-.206),vec2(.99,-.021),
  vec2(.94,.108),vec2(.408,.175)
);
vec2 edgeAt(int i,float lower){
  int j=clamp(i,0,10);
  return mix(fore[j],aft[j],lower);
}
vec2 rim(float v,float lower){
  int i=min(int(v*10.),9);
  float u=v*10.-float(i);
  vec2 a=edgeAt(i-1,lower), b=edgeAt(i,lower), c=edgeAt(i+1,lower), d=edgeAt(i+2,lower);
  vec2 p=b+.5*u*(c-a+u*(2.*a-5.*b+4.*c-d+u*(-a+3.*b-3.*c+d)));
  float tail=bell((v-.354)/.049);
  if(lower>.5){
    p+=vec2(.108+.12*shape.w,-.237-.119*traits.x)*tail;
    p.x+=.075*traits.w*sin(v*PI);
    p.y-=.063*shape.z;
  }else{
    p.y+=(.076*traits.z+.033*shape.y)*bell((v-.68)/.24);
    p.x+=.102*shape.z*bell((v-.55)/.31);
  }
  // Feed the network's remembered handwriting back into the silhouette.
  vec4 line=recall(v);
  float word=mix(line.y,line.x,.36+.29*lower);
  float cut=.5-.5*cos(v*PI*mix(21.,18.,lower));
  float lobe=(.021+.021*abs(traits.z))*cut;
  p*=1.+(.068*word+.031*line.w-lobe)*sin(v*PI);
  return p;
}
float fold(vec2 uv, float lower){
  return (uv.y+.032*sin(5.*uv.x+uv.y*4.)*uv.x*(1.-uv.x))*mix(10.5,9.,lower);
}
vec3 wing(vec2 uv, float lower, out vec2 flatWing) {
  float u=uv.x,v=uv.y;
  vec2 root=vec2(.027,.081-.060*lower);
  vec2 p=mix(root,rim(v,lower),u);
  float vein=fold(uv,lower);
  vec2 ink=recall(u).zw;
  p.y+=sin(u*PI)*(.05*sin(3.2*v)+ink.x*.031+ink.y*.027);
  flatWing=p;
  float tail=bell((v-.354)/.06)*lower;
  float crest=(.023+.015*v)*cos(TAU*vein)*smoothstep(.0,.5,u);
  float w=.072*sin(2.8*u+v*4.+.9*time)+.019*sin(13.*v+time+2.*u);
  float z=(w+.36*crest+.11*tail*sin(time*2.3+u*7.))*u;
  p-=root;
  float bend=flap*(1.-.28*lower)+.11*sin(time*1.57-2.35*u-.86*lower)+.022*side;
  p=spin(.047*sin(time*.77-.63*lower)*u+.025*lower+(1.-open)*(.87-1.32*lower))*p;
  p*=.44+.56*open;
  vec2 xz=spin(bend)*vec2(p.x,z);
  p.x=xz.x;
  z=xz.y+.037-.108*lower;
  p+=root;
  return vec3(p.x*side,p.y,z);
}
