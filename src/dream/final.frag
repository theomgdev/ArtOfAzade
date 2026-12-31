#version 300 es
precision highp float;
uniform sampler2D field,soft,haze,mist,farLight;
uniform float time;
in vec2 uv;
out vec4 pixel;
void main(){
  vec3 direct=texture(field,uv).rgb;
  vec3 bloom=texture(soft,uv).rgb*.24+texture(haze,uv).rgb*.18+
     texture(mist,uv).rgb*.24+texture(farLight,uv).rgb*.44;
  vec2 q=2.*uv-1.;
  vec3 col=direct+bloom*.49;
  col*=1.06-.295*dot(q,q);
  col=1.-exp(-max(col,vec3(0.))*1.1);
  col=pow(col,vec3(.511));
  float g=fract(52.982*fract(dot(gl_FragCoord.xy+floor(time*14.),vec2(.06711056,.00583715))));
  pixel=vec4(col+(g-.5)*.021,1.);
}
