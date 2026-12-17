import{p as v}from"./index-CcTW6uwX.js";function P(e,t){if(!t||e<t)return{phase:0,contact:-1/0};const o=e-t,r=o%v;return{phase:r/v,contact:(o>=v&&r<850?r:r-v)/1e3}}function z(e,t){return(e%100-80)*.05+Math.min(.05,Math.max(0,t))}function i(e,t,o){const r=Math.min(1,Math.max(0,(o-e)/(t-e)));return r*r*(3-2*r)}function _(e){const t=i(-.27,0,e),o=1-i(.075,.72,e);return{lift:i(-1.62,-.34,e)*(1-t),impact:t*o,heat:i(-1.53,-.14,e)*(1-i(.015,.48,e))}}function I(e,t,o,{z:r,y:V=0,size:j,base:C,order:D,marsh:E=!1}){const g=new e.PlaneGeometry(320,320,24,24),s=g.attributes.position,m=s.array.slice(),w=new Float32Array(s.count),d=new Float32Array(s.count);for(let a=0;a<s.count;a++){const p=m[a*3]+160,n=160-m[a*3+1];m[a*3]=p,m[a*3+1]=n,d[a]=i(193,244,p)*i(25,135,n)*(1-i(212,253+Math.max(0,p-243)*1.2,n)),w[a]=Math.max(1-i(155,247,n),d[a])}s.setUsage(e.DynamicDrawUsage),o.colorSpace=e.SRGBColorSpace;const y=new e.Color,G=new e.ShaderMaterial({transparent:!0,depthTest:!1,depthWrite:!1,uniforms:{map:{value:o},tint:{value:y}},vertexShader:`varying vec2 st;
   void main(){
    st=uv;
    vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
    gl_Position=projectionMatrix*(centre+vec4(position,0.));
   }`,fragmentShader:`uniform sampler2D map;uniform vec3 tint;varying vec2 st;
   void main(){
    vec4 c=texture2D(map,st);
    if(c.a<.02)discard;
    gl_FragColor=vec4(c.rgb*tint,c.a);
    #include <colorspace_fragment>
   }`}),h=new e.Mesh(g,G);h.frustumCulled=!1,h.renderOrder=D,h.position.set(0,V,r),t.add(h);const b=new e.Vector3(137,206,-23),S=new e.Vector3(219,123,-12),A=new e.Euler,U=new e.Euler,B=new e.Matrix4,F=new e.Matrix4,c=new e.Vector3,R=new e.Vector3,x=j/320;return(a,p)=>{const{lift:n,impact:f,heat:u}=_(p),M=Math.sin(a*2.65)*(1-n-f);B.makeRotationFromEuler(A.set(.045*M+.16*n-.24*f,0,.012*M-.082*n+.083*f)),F.makeRotationFromEuler(U.set(.23*n-.21*f,0,.022*M-.31*n+.175*f));for(let l=0;l<s.count;l++)c.fromArray(m,l*3),d[l]&&c.lerp(R.copy(c).sub(S).applyMatrix4(F).add(S),d[l]),w[l]&&c.lerp(R.copy(c).sub(b).applyMatrix4(B).add(b),w[l]),s.setXYZ(l,(c.x-160)*x,((1-C)*320-c.y)*x,c.z*x);s.needsUpdate=!0,E?y.setRGB(1.75+.47*u,1.4-.46*u,1.14-.49*u):y.setRGB(1+.17*u,1-.46*u,1-.62*u)}}export{P as a,I as j,z as m};
