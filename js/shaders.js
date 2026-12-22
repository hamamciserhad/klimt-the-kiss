const GLSL_COMMON = `precision highp float;
` + GLSL_SNOISE + `
uniform float uT, uReveal, uRad, uAmp, uBlush, uCalm;
uniform vec2 uCam, uHalf, uKiss;
uniform vec3 uLight;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.7)); }
// Nefes alma ve çayırdaki rüzgâr
vec2 sway(vec2 p){
  float m=smoothstep(800.,1040.,p.y);
  vec2 d=vec2(snoise(vec2(p.x*.0035-uT*.16,p.y*.002+uT*.05))*11.,0.)*m;
  vec2 q=(p-vec2(500.,430.))/vec2(330.,520.);
  float w=exp(-dot(q,q)*1.4)*(1.-m);
  d+=(p-vec2(500.,820.))*.0042*sin(uT*.85)*w;
  return d*uCalm;
}
float wave(vec2 p){ float d=(length(p-uKiss)-uRad)/55.; return exp(-d*d)*uAmp; }
vec4 toClip(vec2 p){ return vec4((p-uCam)/uHalf*vec2(1.,-1.),0.,1.); }
// Parlak uçları yumuşatır, beyaza patlamayı önler
vec3 knee(vec3 c){ vec3 o=max(c-.78,0.); return min(c,.78)+.22*(1.-exp(-o/.3)); }
// Varağın ışığı
vec3 gild(vec3 c, vec3 n, vec2 p, float metal, float s){
  vec3 L=normalize(vec3(uLight.xy-p,uLight.z));
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float dif=max(dot(n,L),0.), nh=max(dot(n,H),0.);
  float fall=exp(-dot(p-uLight.xy,p-uLight.xy)/230000.);
  vec3 matte=c*(.8+.27*dif);
  vec3 gold=c*(.7+.4*dif)+vec3(1.,.8,.4)*(pow(nh,30.)*.13+pow(nh,150.)*.3)*(.15+fall)+c*fall*.12;
  float tw=pow(.5+.5*sin(uT*(.6+s*2.)+s*60.),24.)*step(.965,s);
  gold+=vec3(1.,.88,.55)*tw*.7;
  return mix(matte,gold,metal);
}`;

const FULL_VERT = GLSL_COMMON + `
attribute vec2 aXY; varying vec2 vP;
void main(){ vP=aXY; gl_Position=toClip(aXY); }`;

const PAINT_FRAG = GLSL_COMMON + `
varying vec2 vP;
uniform sampler2D tCol,tMat,tSke; uniform vec4 uRect; uniform vec2 uPx;
uniform float uHead, uAng, uSketch, uFace; uniform vec2 uPivot;
void main(){
  vec2 p=vP-sway(vP);
  if(uHead>.5){ vec2 q=p-uPivot; float c=cos(-uAng), s=sin(-uAng); p=uPivot+vec2(c*q.x-s*q.y,s*q.x+c*q.y); }
  vec2 uv=(p-uRect.xy)/uRect.zw;
  if(uHead>.5&&(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)) discard;
  vec4 col=texture2D(tCol,uv); if(uHead>.5){ if(col.a<.01) discard; col.rgb/=col.a; }
  vec3 m=texture2D(tMat,uv).rgb;
  float hx=texture2D(tMat,uv+vec2(uPx.x,0.)).g-texture2D(tMat,uv-vec2(uPx.x,0.)).g;
  float hy=texture2D(tMat,uv+vec2(0.,uPx.y)).g-texture2D(tMat,uv-vec2(0.,uPx.y)).g;
  // varak parçaları
  vec2 g=p/15., id=floor(g), best; float d1=9.,d2=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); vec2 r=o+h2(id+o)-fract(g); float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;best=id+o;}else if(d<d2)d2=d; }
  float r=h1(best), grain=h1(floor(p*2.2));
  vec2 tilt=(h2(best+4.)-.5)*.16+(h2(floor(p*1.6))-.5)*.2;
  vec3 n=normalize(vec3(-vec2(hx,hy)*1.5+tilt*m.r,1.));
  // yaldızın üstünde ağır ağır akan parıltı
  float flow=snoise(p*.0045+vec2(uT*.045,-uT*.03)*uCalm);
  n=normalize(n+vec3(flow*.07,snoise(p*.004+7.)*.07,0.)*m.r);
  vec3 lit=gild(col.rgb,n,p,m.r,grain)*(1.+m.r*.1*flow);
  float w=wave(p); lit+=lit*w*(.04+m.r*.4)+vec3(1.,.75,.3)*w*m.r*.08;
  // öpücükle kızaran yanak
  if(uFace>.5){ vec2 b=(p-vec2(569.,163.))/vec2(13.,10.); lit=mix(lit,lit*vec3(1.1,.74,.68),exp(-dot(b,b))*uBlush*.75); }
  // karakalem taslaktan altına
  float ske=texture2D(tSke,uv).r;
  float draw=smoothstep(0.,.25,uSketch*1.3-h1(best+9.)*.6-length(p-uKiss)/2600.);
  vec3 raw=vec3(.105,.075,.045)+(h1(floor(p*1.3))-.5)*.014+vec3(.75,.58,.33)*ske*draw*.75;
  float when=m.b*.86+r*.14, a=smoothstep(when,when+.022,uReveal);
  float edge=smoothstep(.0,.12,sqrt(d2)-sqrt(d1)), age=(uReveal-when)/.09;
  a*=mix(edge,1.,smoothstep(.1,1.,age));
  float flash=a*exp(-max(age,0.)*3.)*step(uReveal,1.19);
  vec3 c=mix(raw,lit+vec3(1.,.74,.3)*flash*.6,a);
  vec2 vg=(vP-uCam)/uHalf; c*=1.-dot(vg,vg)*.1;
  c=knee(c); gl_FragColor=vec4(c,uHead>.5?col.a*max(a,smoothstep(.2,.8,uSketch)):1.);
}`;

const ORN_VERT = GLSL_COMMON + `
attribute vec2 aXY,iPos,iSize; attribute vec3 iA,iB,iC,iReg; attribute vec4 iInfo; attribute vec2 iMore;
varying vec2 vQ,vP,vS; varying vec3 vA,vB,vC,vReg; varying float vKind,vSeed,vMetal,vPop,vW;
void main(){
  float kind=iInfo.x, rot=iInfo.y, t=iInfo.z, seed=iInfo.w;
  float k=clamp((uReveal-t)/.07,0.,1.);
  float pop=k<=0.?0.:k>=1.?1.:1.+pow(2.,-9.*k)*sin((k*9.-.75)*2.094)*-1.;
  float w=wave(iPos), beat=sin(uT*(.7+seed)+seed*40.)*uCalm;
  float s=pop*(1.+w*.32);
  if(kind>.5&&kind<1.5) s*=1.+beat*.055;
  if(kind>1.5&&kind<2.5) s*=1.+beat*.03;
  if(kind>3.5&&kind<4.5) rot+=beat*.16;
  if(kind>4.5&&kind<5.5) rot+=sin(uT*1.3+iPos.y*.03)*.3*uCalm;
  if(kind>6.5) rot+=beat*.07;
  rot+=w*.35*(seed-.5);
  vec2 q=aXY*iSize*s; float c=cos(rot),n=sin(rot);
  vec2 p=iPos+vec2(c*q.x-n*q.y,n*q.x+c*q.y);
  if(kind>4.5&&kind<5.5) p.x+=sin(uT*.8+iPos.y*.02)*1.4*uCalm;
  vP=p; vQ=aXY; vS=iSize; vA=iA; vB=iB; vC=iC; vReg=iReg; vKind=kind; vSeed=seed; vMetal=iMore.x; vPop=k; vW=w;
  gl_Position=toClip(p+sway(p));
}`;

const ORN_FRAG = GLSL_COMMON + `
varying vec2 vQ,vP,vS; varying vec3 vA,vB,vC,vReg; varying float vKind,vSeed,vMetal,vPop,vW;
uniform sampler2D tMask; uniform vec4 uRect;
float cut(float d){ float w=fwidth(d)+1e-4; return 1.-smoothstep(-w,w,d); }
void main(){
  float reg=1.;
  if(dot(vReg,vec3(1.))>.5) reg=smoothstep(.35,.65,dot(texture2D(tMask,(vP-uRect.xy)/uRect.zw).rgb,vReg));
  vec2 q=vQ; float r=length(q), an=atan(q.y,q.x), a=1.; vec3 c=vA;
  vec2 e=abs(q)*vS; float bx=max(e.x-vS.x,e.y-vS.y);
  float sp=uT*uCalm*(vSeed>.5?1.:-1.);
  if(vKind<.5){ a=cut(bx+.4); c=mix(vA,vB,cut(bx+1.7)); c*=.94+.12*h1(floor(vP*1.5)); }
  else if(vKind<1.5){ a=cut(r-.96); float wob=r*(1.+.07*sin(an*2.+vSeed*9.)); c=mix(c,vB,cut(wob-.55)); c=mix(c,vC,cut(wob-.3)); c*=.93+.14*h1(floor(vP*2.)); }
  else if(vKind<2.5){ float k=max(3.,floor(vS.x/3.6)); float f=fract(r*k-sp*.12*(.4+vSeed)); float l=smoothstep(.0,.2,f)*(1.-smoothstep(.25,.5,f)), hi=smoothstep(.5,.65,f)*(1.-smoothstep(.7,.95,f));
    float fade=1.-smoothstep(.75,1.,r); c=mix(vA,vB,step(.5,f)); a=max(l*.75,hi*.6)*fade;
    float core=cut(r-min(.32,5.5/vS.x)); c=mix(c,vC,core); a=max(a,core); }
  else if(vKind<3.5){ float f=fract(r*3.2-an/6.28318+sp*.1); float l=smoothstep(.0,.16,f)*(1.-smoothstep(.24,.42,f)), hi=smoothstep(.45,.6,f)*(1.-smoothstep(.65,.85,f)); c=mix(vA,vB,step(.44,f)); a=max(l,hi*.7)*(1.-smoothstep(.86,1.,r)); }
  else if(vKind<4.5){ float pt=.77+.2*cos(an*5.); a=cut(r-pt); c*=.84+.3*r; c=mix(c,vB,cut(r-.34)); c=mix(c,vC,cut(r-.15)); }
  else if(vKind<5.5){ float d=max(-q.y-.62,max(q.x*.87+q.y*.5,-q.x*.87+q.y*.5)-.42); a=cut(d); c=mix(vA,vB,cut(d+.2)); }
  else if(vKind<6.5){ a=cut(bx+.3)*(1.-cut(bx+1.5)*.8); c=mix(vA,vB,cut(bx+1.6)); }
  else { a=cut(r+.1*sin(an*3.+vSeed*20.)-.86); c*=.86+.26*(q.x*.5+.5)*h1(floor(vP*1.2)+3.); }
  a*=reg*step(.001,vPop); if(a<.01) discard;
  vec2 tilt=(h2(floor(vP*1.6))-.5)*.2+(vSeed-.5)*.12;
  c=gild(c,normalize(vec3(tilt,1.)),vP,vMetal,h1(floor(vP*2.2)+5.));
  c+=(c*.45+vec3(.12,.08,.02))*vW+vec3(1.,.75,.35)*(1.-vPop)*.5;
  gl_FragColor=vec4(knee(c),a);
}`;

const DUST_VERT = GLSL_COMMON + `
attribute vec4 iSeed; uniform float uBurst, uDpr, uScale; varying float vA; varying float vS;
void main(){
  vec2 p; float s=1.;
  if(iSeed.w<.5){ // havada süzülen toz
    p=vec2(-400.+1800.*iSeed.x+snoise(vec2(iSeed.z*40.+uT*.07,iSeed.x*9.))*46., 1100.-mod(1200.*iSeed.y+uT*(6.+iSeed.z*14.),1200.));
    vA=(.25+.75*pow(.5+.5*sin(uT*(.8+iSeed.z*2.)+iSeed.x*50.),4.))*smoothstep(.25,.9,uReveal)*.75; s=.7+iSeed.z*1.6;
  } else { // öpücükten saçılan varak
    float a=iSeed.x*6.283, e=1.-pow(1.-uBurst,3.);
    p=uKiss+vec2(cos(a),sin(a))*(20.+iSeed.y*430.)*e+vec2(sin(uBurst*9.+iSeed.z*30.)*14.,uBurst*uBurst*170.*(.3+iSeed.z));
    vA=smoothstep(0.,.04,uBurst)*pow(1.-uBurst,1.4)*.7*(.4+.6*abs(sin(uBurst*22.+iSeed.z*50.))); s=1.+iSeed.z*2.6;
  }
  vS=iSeed.z; gl_Position=toClip(p); gl_PointSize=max(1.,s*uScale*2.6);
}`;
const DUST_FRAG = `precision highp float; varying float vA,vS;
void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); float a=exp(-r*r*5.)*vA; if(a<.01) discard; gl_FragColor=vec4(mix(vec3(1.,.72,.26),vec3(1.,.93,.66),vS)*a,a); }`;
