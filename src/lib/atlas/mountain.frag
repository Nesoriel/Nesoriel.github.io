uniform sampler2D chart,field;
uniform vec4 layer;
uniform bool atlas,picking;
uniform float progress;
in vec2 uv;
in float wall;
in float height;
out vec4 frag;
float bands(float value){
  float delta=max(fwidth(value),.001);
  return (1.-smoothstep(.02,.04+delta,abs(fract(value)-.5)))*clamp(1.-delta,0.,1.);
}
void main(){
  vec3 info=textureLod(field,uv,0.).rgb;
  if(wall<.5 && info.b<.45)discard;
  if(picking){frag=vec4((layer.x+1.)/255.,0.,0.,1.);return;}
  vec3 ink=texture(chart,uv).rgb;
  if(atlas){
    frag=vec4(mix(ink*vec3(.39,.65,.83),ink,progress),1.);
    return;
  }
  float light=dot(ink,vec3(.29,.57,.14));
  float summit=step(layer.y-1.5,layer.x);

  float facing=clamp((textureLod(field,uv+vec2(.004,0.),1.).r-textureLod(field,uv-vec2(.004,0.),1.).r)*1.8,-.18,.16);
  float shelf=info.g;
  // Flowing contours. Low-frequency warp distinguishes successive cuts.
  vec2 p=uv*vec2(34.,29.)+vec2(layer.x*3.,layer.x*.48);
  p+=.34*sin(p.yx*1.7)+.12*sin(p.yx*3.2);
  float fold=.62*sin(p.x+.55*sin(p.y))+.56*cos(p.y+p.x*.49);
  float line=bands(height*6.+fold*2.35+shelf*1.75);
  float seam=bands(height*4.+fold*.95+shelf*2.);
  float vein=.22*line+.08*seam;
  vec3 stone=mix(vec3(.044,.23,.38),vec3(.04,.37,.35),layer.w);
  stone+=sin(layer.x*1.18)*vec3(.03,.063,.05);
  stone+=vec3(.21,.16,.033)*smoothstep(.21,.4,layer.w)*(1.-smoothstep(.41,.53,layer.w));
  vec3 paper=vec3(.98,.91,.68);
  float rim=1.-smoothstep(.025,.14,shelf);
  float shade=1.-.48*smoothstep(.15,.93,shelf)*smoothstep(.09,.31,height);
  vec3 base=stone*(.95+.19*fold+.35*light)*shade+vein*paper;
  base=mix(base,ink*1.03,summit);
  base*=1.+facing;
  base=mix(base,paper,rim*.48);
  if(layer.z>.5){
    float heat=clamp(light*.23+.14*fold+(1.-shelf)*.35+vein+rim*.27+.21,0.,1.);
    base=mix(vec3(.38,.227,.107),vec3(.98,.62,.16),heat);
    base+=vec3(.07,.24,.42)*smoothstep(.53,1.,heat);
    base=mix(base,ink*vec3(1.,.78,.55),summit*.27);
  }
  if(wall>.5){
    float grain=sin(uv.x*340.+uv.y*195.)*.09+sin(uv.x*732.)*.06;
    vec3 cliff=layer.z>.5?vec3(.97,.58,.12):mix(stone,paper,.14+summit*.33);
    base=cliff*(1.+grain-.4*(wall-1.));
    base=mix(base,paper,(1.-smoothstep(0.,.13,wall-1.))*.8);
  }
  frag=vec4(base,1.);
}
