#version 300 es
precision highp float;
in vec3 pigment;
in float glint;
out vec4 pixel;
void main(){
  vec2 q=gl_PointCoord-.5;
  float d=dot(q,q);
  float k=exp(-d*35.)+.18*exp(-d*12.);
  float ray=exp(-112.*abs(q.x*q.y))*max(0.,1.-d*4.);
  pixel=vec4(pigment*(k+ray*.65*glint),1.);
}
