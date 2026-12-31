#version 300 es
precision highp float;
uniform sampler2D nerves;
uniform float time, count, dpi, insight;
uniform vec2 view;
out vec3 pigment;
out float glint;

vec4 sumAt(float f,int row){
  float x=f*float(textureSize(nerves,0).x-1);
  return mix(texelFetch(nerves,ivec2(int(x),row),0),
    texelFetch(nerves,ivec2(int(ceil(x)),row),0),fract(x));
}
void main(){
  // One strand per hidden unit. Each strand walks from the previous
  // prediction to the next and ripples with that unit's true activation.
  int row=gl_VertexID/1200;
  float f=float(gl_VertexID%1200)/1199.;
  float j=float(row);
  vec4 h=sumAt(f,row);
  float theta=j*2.39996;
  float d=j/50.;
  float a=theta+time*.1+.33*sin(time*.3+f*6.283);
  vec2 radial=vec2(cos(a),.72*sin(a));
  float chosen=1.-step(.5,abs(j+1.-count));
  float activeUnit=step(j+.5,count);
  float off=1.-chosen;
  float wave=1.-abs(h.z);
  float signal=clamp(6.*sqrt(h.w),.08,1.);
  vec2 p=h.xy*.61;
  p+=off*radial*(.39+.15*d+.045*h.z);
  p+=off*.084*vec2(cos(f*6.283+theta),sin(f*6.283+theta));
  p.y+=.066;
  p*=.63+.37*insight;
  p+=radial*(1.-insight)*.39;
  glint=pow(.5+.5*cos(time*2.5-f*6.283-theta),17.);
  float sz=dpi*(1.6+.5*wave+1.9*chosen+glint*1.1);
  gl_PointSize=max(sz,1.75);
  vec3 tint=mix(vec3(.035,.17,.55),vec3(.089,.69,.76),.5+.5*h.z);
  tint=mix(tint,vec3(.81,.32,.046),smoothstep(.63,1.,d));
  pigment=mix(tint*(.093+.62*signal)*(.45+.55*activeUnit),vec3(1.8,.98,.27),chosen);
  pigment*=insight*(.55+.8*glint)*pow(sz/gl_PointSize,2.);
  gl_Position=vec4(p/view,0.,1.);
}
