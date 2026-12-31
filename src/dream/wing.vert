#version 300 es
precision highp float;
layout(location=0) in vec2 coords;
out vec2 uv, plane;
out vec3 world;
uniform float lower;
// MEMBRANE
void main(){
  uv=coords;
  world=wing(coords,lower,plane);
  gl_Position=matrix*vec4(world,1.);
  gl_Position.z+=lower*.125;
}
