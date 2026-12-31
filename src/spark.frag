#version 300 es
precision highp float;
in vec3 color;
out vec4 pixel;
void main() {
  vec2 d=gl_PointCoord-.5;
  float v=max(0.,1.-4.*dot(d,d));
  pixel=vec4(color*v*v,1.);
}
