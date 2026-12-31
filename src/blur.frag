#version 300 es
precision highp float;
uniform sampler2D source;
uniform vec2 stepSize;
in vec2 uv;
out vec4 pixel;
void main(){
  vec2 h=stepSize;
  pixel=texture(source,uv)*.25;
  pixel+=(texture(source,uv+h.xy)+texture(source,uv-h.xy)
        +texture(source,uv+vec2(h.x,-h.y))+texture(source,uv+vec2(-h.x,h.y)))*.0625;
  pixel+=(texture(source,uv+vec2(0.,h.y))+texture(source,uv-vec2(0.,h.y))
        +texture(source,uv+vec2(h.x,0.))+texture(source,uv-vec2(h.x,0.)))*.125;
}
