import{P as v,M as c,c as h,e as w,b as M,L as y,a as b,B as k,F as P,f as S,A as _}from"./index-BN0Wl5a8.js";const B=[[-10,1],[10,1],[-6,-6],[6,-6],[-5,8],[5,8]];function F(o,a){return Math.min(1,Math.max(0,Math.max(Math.abs(o)-12,Math.abs(a)-9,3.1-Math.hypot(Math.abs(o)-10,a+1),4.6-Math.hypot(o,a-7))+.25*Math.sin(o*2+a)*Math.sin(3*a)))}function D(o,a,l,r){const i=new Uint8Array(262144);for(let e=0;e<i.length;e++)i[e]=Math.floor(255*(Math.sin(e*78.135)*43758.5453%1+1)%255);const n=new w(i,256,256);n.wrapS=n.wrapT=M,n.minFilter=n.magFilter=y,n.needsUpdate=!0;const s=new v(62,48,240,200).rotateX(-Math.PI/2),p=s.attributes.position;for(let e=0;e<p.count;e++){const t=p.getX(e),f=p.getZ(e);p.setY(e,.32*F(t,f)+Math.max(0,-f-9)*(.6+.18*Math.cos(t*.72))-.025)}const g=new h({uniforms:{time:l,stone:{value:a.stone},wave:{value:n},low:{value:r?1:0}},vertexShader:"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",fragmentShader:`varying vec3 v;uniform float time,low;uniform sampler2D wave,stone;
 void main(){
 vec2 p=v.xz;float t=time*.32;
 vec3 rock=texture2D(stone,p*.175).rgb;
 vec2 a=texture2D(wave,p*vec2(.005,.012)+vec2(t*.05,-t*.09)).rg;
 float b=texture2D(wave,p*vec2(.016,.049)-a*.011+vec2(t*.04,t*.16)).g;
 float n=sin(1.2*p.x+.52*p.y+7.*a.x)*.5+.5;
 float h=smoothstep(.01,.29,v.y+.24*(b-.5));
 vec3 lake=mix(vec3(.029,.105,.145),vec3(.075,.24,.255),n*.38+a.y*.55);
 lake+=vec3(.23,.37,.39)*smoothstep(.62,.98,b)*.48*(.34+.66*n);
 float spark=smoothstep(.83,.99,b)*smoothstep(.45,.92,a.r);
 lake+=vec3(.28,.38,.39)*spark;
 float rim=1.-smoothstep(.02,.10,abs(v.y-.073+b*.08));
 lake+=rim*vec3(.58,.66,.56)*(.15+.42*a.x);
 vec3 land=rock*vec3(.84,.86,.84)+vec3(.14,.075,.01)*n;
 vec3 c=mix(lake,land,h);
 for(int i=0;i<3;i++){
  vec2 l=vec2(10.,1.);if(i==1)l=vec2(6.,-6.);if(i==2)l=vec2(5.,8.);
  vec2 d=vec2(abs(p.x),p.y)-l;
  float f=exp(-.28*dot(d,d));
  d.x+=(b-.43)*1.7;
  float g=exp(-d.x*d.x*1.55-abs(d.y)*.33)*step(0.,d.y);
  c+=vec3(1.,.49,.11)*(.33*f+g*(.14+spark+max(0.,b-.42)*2.9)*(1.-h)*(1.-low));
 }
 float shade=sin(p.x*.3+p.y*.6+t*.4+2.*a.x);
 c*=.96+.09*shade;c=mix(c,vec3(.28,.41,.50),smoothstep(8.,20.,-p.y));
 gl_FragColor=vec4(c,1.);}`});o.add(new c(s,g));const x=new v(7,2.7).rotateX(-Math.PI/2);a.wood.repeat.set(2,1);for(const e of[-1,1]){const t=new c(x,new b({map:a.wood,color:12166806}));t.position.set(e*9.7,.33,4.3),t.rotation.y=e*.42,o.add(t)}const d=new k,u=r?85:430;d.setAttribute("position",new P(Array.from({length:u*3},(e,t)=>t%3===0?Math.sin(t*72.73)*17:t%3===1?Math.cos(t*9.311)*2+2:Math.sin(t*35.616)*12),3));const m=new S(d,new h({uniforms:{time:l},transparent:!0,depthWrite:!1,blending:_,vertexShader:"uniform float time;varying float light;void main(){vec3 p=position;light=pow(max(0.,sin(p.x+p.z*4.+time*1.7)),3.);p.y+=sin(time+p.x)*.45;p.x+=cos(time*.7+p.z);gl_PointSize=2.+light*5.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",fragmentShader:"varying float light;void main(){gl_FragColor=vec4(1.,.71,.26,light*pow(max(0.,1.-2.*length(gl_PointCoord-.5)),2.));}"}));m.renderOrder=8,o.add(m)}function C(o,a){const l=new v(20,10).rotateX(-Math.PI/2),r={value:0},i={value:0},n=new c(l,new h({uniforms:{time:a,angle:r,phase:i},transparent:!0,depthWrite:!1,depthTest:!1,vertexShader:"varying vec2 p;void main(){p=position.xz+vec2(0.,5.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 p;uniform float time,angle,phase;
 void main(){float r=length(p);float a=abs(atan(p.x,p.y)-angle);float d=min(10.-r,(.43-a)*r);
 if(d<0.) discard;float e=1.-smoothstep(.055,.15,d);
 float wave=1.-smoothstep(.02,.15,abs(r-phase*.125));
 float f=step(.93,sin(r*5.+sin(a*36.)*1.7));
 vec3 c=vec3(1.,.12,.045)+vec3(.0,.44,.13)*(e+wave);
 gl_FragColor=vec4(c,phase>79.?max(0.,1.-(phase-80.)*.13):.39+.65*e+.24*wave+.08*f);}`}));return n.position.set(0,.42,2),n.renderOrder=1,o.add(n),s=>{r.value=s.angle,i.value=s.t%100}}export{F as bank,C as danger,B as lamps,D as terrain};
