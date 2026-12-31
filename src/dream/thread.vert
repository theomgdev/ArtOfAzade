#version 300 es
precision highp float;
uniform sampler2D stroke;
uniform vec2 view;
uniform float time,dpi,scatter,answer,fade;
out vec3 pigment;
out float glint;
float rnd(float p){
  vec3 a=fract(vec3(p)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yxz+33.33);
  return fract((a.x+a.y)*a.z);
}
void main(){
  float id=float(gl_VertexID);
  float f=mod(id,3600.)/3599.;
  float isLearned=step(3600.,id);
  float t=float(textureSize(stroke,0).x-1)*f;
  vec4 v=mix(texelFetch(stroke,ivec2(int(t),0),0),texelFetch(stroke,ivec2(int(ceil(t)),0),0),fract(t));
  float a=rnd(id),b=rnd(id+671.);
  float orbit=6.283*b+time;
  vec2 p=mix(v.xy,v.zw,isLearned);
  vec2 delta=vec2(sin(orbit),cos(orbit));
  p+=delta*(.002+.018*pow(a,4.)+.155*scatter);
  p.y+=scatter*(sin(7.*f+time)-.4)*.18;
  p.x+=(isLearned*2.-1.)*scatter*(.6+.1*cos(8.*f-time));
  glint=pow(.5+.5*cos(6.283*f-time*2.6),48.);
  vec3 c=mix(vec3(1.4,.72,.18),vec3(.15,.77,1.3),isLearned);
  float size=(2.1+2.3*glint)*dpi;
  gl_PointSize=max(1.7,size);
  gl_Position=vec4(p/view,0.,1.);
  pigment=c*(.55+.67*glint)*mix(1.,answer,isLearned)*fade*pow(size/gl_PointSize,2.);
}
