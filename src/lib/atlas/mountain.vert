layout(location=0) in vec3 point;
uniform sampler2D field;
uniform float progress;
uniform vec4 layer;
uniform bool atlas;
out vec2 uv;
out float wall;
out float height;
void main(){
  uv=point.xy/1254.;
  vec2 topo=textureLod(field,uv,0.).rg;
  height=topo.r;
  wall=point.z;
  float tilt=progress*1.570796;
  if(atlas){
    // Project from a grazing angle to the orthographic map.
    float y=(uv.y-.5)*sin(tilt)+(.08-height*.23)*cos(tilt);
    float perspective=1.+(.5-uv.y)*cos(tilt)*.48;
    gl_Position=vec4(2.*uv.x-1.,-2.*y,.4-uv.y*.8,perspective);
  } else {
    float summit=step(layer.y-1.5,layer.x);
    float thick=mix(18.,12.,layer.w)*min(1.,6./layer.y);
    float base=850.-layer.w*605.;
    float z=wall>0. ? -(wall-1.)*thick : height*mix(9.,124.,summit);
    float y=mix(315.,base,progress)+(point.y-380.)*mix(.76,.285,progress)-z*progress;
    gl_Position=vec4(((point.x-591.)*(1.-.077*progress*sin(3.14159*layer.w)))/500.,1.-y/500.,.55-uv.y-z*.001,1.);
  }
}
