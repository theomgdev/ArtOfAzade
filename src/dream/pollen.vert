#version 300 es
precision highp float;
uniform vec2 view, drift, anchor;
uniform float dpi, light, perch, awake, turn;
uniform int layer;
out vec3 pigment;
out float glint;
// MEMBRANE
float rand(float x) {
 vec3 p=fract(vec3(x)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.x+p.y)*p.z);
}
void main(){
  float id=float(gl_VertexID)+11.;
  float a=rand(id), b=rand(id+741.36), c=rand(id+96.734),d=rand(id+3472.62);
  vec2 pos;
  float depth=.2;
  float sz=1.5;
  glint=pow(b,18.);
  vec3 ice=vec3(.37,.71,1.);
  vec3 gold=vec3(1.,.54,.14);
  float lit=.68+.51*sin(1.76*time+12.*b);
  if(layer==0){
    float z=pow(rand(id+502.47),2.);
    pos=mod(2.*vec2(c,d)+time*vec2(.006*b-.001,.01+.012*z),2.3)-1.15;
    pos+=.05*drift*z+vec2(.052*sin(.44*time+8.*c),.03*cos(.31*time+12.*a))*z;
    sz=(2.6+2.*a+4.7*glint+19.*pow(z,36.))*dpi;
    pigment=mix(ice,gold,smoothstep(.19,.74,a))*(.057+.038*a+.39*glint)*lit;
    depth=.68;
  }else if(layer==2){
    // When the moth lands, the two hands shed their lines into the air.
    // Each impression drifts continuously from recollection into variation.
    float pass=floor(b*5.);
    float age=fract(.2*pass+.081*time);
    vec4 line=recall(c);
    float glow=sin(PI*age);
    vec2 p=mix(line.xy,line.zw,.55*age);
    float haze=.0025+.095*a*a*a+.024*age*age;
    float phase=5.*c+time*.51;
    p+=haze*vec2(cos(84.*d+phase),sin(84.*d+phase));
    p=spin(side*(.16+.27*sin(.47*time))*age)*p;
    p.x+=side*(.31+.11*age);
    pos=anchor+p*(.24+age*1.09)/view;
    float spark=.36+.64*pow(.5+.5*cos(time*2.-c*6.283-pass),4.);
    sz=dpi*(2.8+1.95*a+4.6*glint);
    pigment=mix(vec3(.2,.76,1.),gold,step(0.,side))*(2.8+3.4*glint)*glow*spark*
      (.23+.77*lit)*perch*perch*(1.-a*.75);
  }else{
    // The scales escape along an older phase of the wing beat.
    float age=fract(d+time*(.096+.067*a));
    float lower=step(.56,b);
    vec2 plane;
    vec3 p=wing(vec2(1.-.21*a*a,c),lower,plane);
    p.x+=side*age*(.12+.49*b);
    p.y+=age*(.83*b-.51)+.09*age*sin(3.7*time+a*12.);
    p.z+=age*sin(4.*c+a*5.);
    vec4 clip=matrix*vec4(p,1.);
    pos=clip.xy;
    depth=clip.z;
    float f=light*(1.-age)*smoothstep(0.,.12,age);
    sz=dpi*(1.5+2.*b+4.*glint);
    pigment=mix(ice,gold,smoothstep(.1,.76,c))*(.43+.52*glint)*f*lit;
  }
  gl_PointSize=max(2.,sz);
  pigment*=pow(sz/gl_PointSize,2.);
  gl_Position=vec4(pos,depth,1.);
}
