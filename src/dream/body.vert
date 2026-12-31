#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 direction;
layout(location=2) in vec3 detail;
uniform mat4 matrix;
uniform float time, open, energy, dpi;

out vec3 local, normal;
out vec3 strand;
flat out int material;

vec3 alive(vec3 p) {
  // Flexible feelers move with the wings, but lag behind at their tips.
  float stem=smoothstep(.215,.69,p.y);
  float side=sign(p.x);
  float sway=sin(2.1*time+.84*side-2.*stem);
  p.x+=stem*(side*(.027*sway-.103*(1.-open))+.018*sin(time*1.74));
  p.y+=stem*.016*sin(1.6*time+side+stem);
  p.z+=stem*(.046*cos(2.4*time+side)+.16*(1.-open));
  float tail=max(0.,(-p.y-.01)*2.17);
  p.z+=tail*tail*(.060*sin(time*1.63-tail+.24*open)-.061*(1.-open));
  p.x+=tail*tail*(.034*sin(1.23*time-1.4*tail)+.018*(1.-open));
  float breath=sin(3.1*time-p.y*3.);
  p.x*=1.+(.018*breath+.021*energy)*(1.-stem);
  return p;
}
void main() {
  mat3 m=transpose(mat3(matrix));
  vec3 right=normalize(m[0]), up=normalize(m[1]), toward=-normalize(m[2]);
  vec3 p=alive(position);
  local=position;
  material=int(detail.x);
  vec3 n=normalize(direction);
  strand=vec3(0.,1.,1.);
  if(abs(detail.y)>0.) {
    vec3 tangent=alive(position+direction*.05)-p;
    vec3 across=cross(toward,tangent);
    across=dot(across,across)>1e-14 ? normalize(across) : right;
    float radius=abs(detail.y);
    float visible=max(radius,.00094/max(.05,dpi));
    p+=across*sign(detail.y)*visible;
    float sheen=detail.z;
    if(material==6 || material==4) sheen*=.22+.78*smoothstep(.04,.49,dpi);
    strand=vec3(sign(detail.y),radius/visible,sheen);
    n=toward;
  }
  normal=vec3(dot(right,n),dot(up,n),dot(toward,n));
  gl_Position=matrix*vec4(p,1.);
}
