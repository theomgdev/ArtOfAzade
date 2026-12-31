#version 300 es
precision highp float;
in vec3 local, normal;
in vec3 strand;
flat in int material;
uniform float light, energy, time, hue;
out vec4 pixel;

float heartbeat(float t){
  float phase=fract(.59*t);
  float a=(phase-.16)*23., b=(phase-.295)*18.;
  return exp(-a*a)+.58*exp(-b*b);
}

// A tiny double-lobed engraving under the lens. The normal shifts
// its facets as the moth turns, the engraving stays fixed in the stone.
vec3 garnet(vec3 n,vec3 water,vec3 amber,float pulse,float spec){
  vec2 uv=(local.xy-vec2(0.,.066))/vec2(.029,.058);
  float angle=atan(uv.y,uv.x);
  float radius=length(uv);
  float cut=cos(10.*angle+2.5*radius+.3*sign(uv.y));
  float facet=smoothstep(.23,.27,cut);
  float flash=pow(.5+.5*sin(3.*angle+3.*n.x-9.*n.y+9.*radius+1.25*time),4.);
  float caustic=smoothstep(.76,.99,radius)*(.4+.6*facet);
  vec3 c=water*(.047+.2*facet+.43*flash+.76*caustic+.19*pulse);
  c+=water*(.06+.31*pulse)*pow(max(n.z,0.),6.);
  vec2 heart=uv*vec2(1.9,3.8)/(.94+.13*pulse);
  heart.y+=.12-.7*sqrt(abs(heart.x));
  float edge=length(heart);
  float ember=1.-smoothstep(.74,1.,edge);
  c+=mix(amber,vec3(1.,.82,.46),pulse)*(.10+1.39*pulse)*ember;
  return c+vec3(1.,.89,.67)*(spec*.61+pow(spec,5.)*.73);
}

void main(){
  vec3 amber=vec3(1.22,.54,.111);
  vec3 moon=vec3(1.22,.98,.61);
  vec3 water=mix(vec3(.035,.73,1.1),vec3(.58,.23,1.15),smoothstep(.0,.5,hue));
  water=mix(water,vec3(1.15,.23,.10),smoothstep(.5,1.,hue));
  float pulse=heartbeat(time-.46*max(0.,(.06-local.y)/.52));
  vec3 n=normalize(normal);
  vec3 h=normalize(vec3(-.33+.21*sin(time*.8),.46,.89));
  float rim=1.-abs(n.z);
  float shade=max(0.,dot(n,h));
  float spec=pow(shade,39.);
  float tail=pow(max(0.,dot(n,normalize(vec3(.87,-.59,.46)))),20.);
  vec3 color;
  float alpha=light;
  if(material==8){
    color=garnet(n,water,amber,pulse,spec);
  }else if(material>=4 && material<=6){
    float edge=abs(strand.x), falloff=1.-.73*edge*edge;
    alpha*=falloff*sqrt(strand.y);
    float luster=.5+.5*sin(44.*local.y+29.*abs(local.x)-time*1.56);
    if(material==4) color=mix(water,moon,luster)*.36;
    else if(material==5) color=mix(amber,moon,luster)*(.49+.27*luster+.31*pulse);
    else color=mix(water,moon,smoothstep(.2,.68,local.y))*(.42+.46*luster);
    color*=strand.z;
  }else if(material==0){
    // The wing colour returns in the blue-black enamel between the threads.
    float scales=.5+.5*cos(520.*local.y+11.*sin(169.*local.x));
    color=vec3(.003,.008,.016)+water*(.009+.036*shade+.14*rim*rim);
    color*=.69+.31*scales;
    color+=.32*moon*spec+.21*water*tail+.026*amber*pulse;
  }else if(material==1){
    color=amber*(.14+.39*shade+.27*rim)+moon*(1.42*spec+tail);
  }else if(material==2){
    float cut=sin(9.*atan(n.y,n.x)+n.z*6.)*sin(12.*n.z+time);
    float inner=pow(abs(n.z),7.);
    float fire=(.22+.78*pulse+.14*energy)*inner;
    color=water*(.10+.19*shade+.29*rim+.081*cut+1.23*fire);
    color+=moon*(.68*spec+.13*tail)+vec3(.62,1.,1.1)*fire*fire;
  }else if(material==3){
    color=vec3(.002,.004,.009)+water*(.13*rim+.017*shade+.41*tail)+.97*moon*spec;
  }else{
    color=mix(water,moon,.8)*(.87+.95*pulse);
  }
  pixel=vec4(color,alpha);
}
