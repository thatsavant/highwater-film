import * as T from './three.module.js'
let seed=229
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),{sin,cos,PI,max,min,pow}=Math,TAU=PI*2,V=(...p)=>new T.Vector3(...p)
let renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:false,preserveDrawingBuffer:false}),world=new T.Scene(),camera=new T.PerspectiveCamera(52,2.35,.1,2900),mirror=camera.clone(),time={value:0}
let W=1920,H=816
const rt=(w,h,m=false)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,minFilter:m?T.LinearMipmapLinearFilter:T.LinearFilter,generateMipmaps:m})
let main=rt(W,H,true),ref=rt(W/2,H/2),flat=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
renderer.setSize(W,H,false)
function obj(g,m,x=0,y=0,z=0,p=world){let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
function canvas(w,h,fn,lin=false){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let a=new T.CanvasTexture(c);a.wrapS=a.wrapT=T.RepeatWrapping;if(!lin)a.colorSpace=T.SRGBColorSpace;return a}
let noise=canvas(256,256,(x,w,h)=>{let d=x.createImageData(w,h);for(let i=0;i<d.data.length;i++)d.data[i]=R()*256;x.putImageData(d,0,0)},true)
let funcs=`
uniform sampler2D lake;uniform sampler2D rnd; uniform float t;
float n(vec2 p){return textureLod(rnd,p*.00390625,0.).x;}
float fb(vec2 p){float f=0.;float a=.5;for(int i=0;i<7;i++){f+=a*n(p);p=mat2(1.64,-1.3,1.3,1.64)*p+.41;a*=.51;}return f;}
`
function shader(v,f,props={}){return new T.ShaderMaterial({uniforms:{rnd:{value:noise},t:time,frame:{value:main.texture},lake:{value:ref.texture}},vertexShader:v,fragmentShader:funcs+f,...props})}
const sky=obj(new T.SphereGeometry(2200,48,24),shader(`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(d,1.);}`,`
varying vec3 d;
void main(){
vec3 ray=normalize(d);float y=max(ray.y,0.);vec2 uv=ray.xy/max(-ray.z,.4);
float s=max(0.,dot(ray,normalize(vec3(-.22,.102,-1.))));
vec3 c=mix(vec3(.64,.265,.16),vec3(.013,.022,.123),smoothstep(.0,.46,y));
float stars=pow(n(uv*530.),18.);c+=stars*vec3(.86,.85,1.6)*smoothstep(.08,.34,y);
vec2 p=(uv-vec2(.19,.365))/.285;
float r=length(p);
if(r<1.){
vec3 normal=vec3(p,sqrt(1.-r*r));
float light=max(0.,dot(normal,normalize(vec3(-1.,-.65,-.28))));
float bands=fb(vec2(p.x*3.+t*.017,32.*(p.y+.3*p.x+.09*p.x*p.x))+.8*fb(p*9.));
c=mix(c,vec3(.019,.024,.074)+vec3(1.,.47,.25)*pow(light,.75)*(.22+bands*bands*1.7)+vec3(.23,.32,.59)*pow(r,19.),.89);}
c+=vec3(.25,.22,.44)*exp(-abs(1.-r)*29.);
float ring=length(vec2(p.x*.53,(p.y-.27*p.x)*3.7));
if(ring>.71&&ring<1.32&&(r>1.||p.y<.27*p.x))c+=vec3(.84,.54,.37)*pow(n(vec2(ring*232.,0.)),2.)*(.18+smoothstep(1.3,1.,ring))*.53;
vec2 a=ray.xz/(y+.03)*1.6+vec2(t*.055,t*.012);
float f=fb(a+fb(a*.5)*1.25);
vec3 cloud=mix(vec3(.034,.034,.094),vec3(1.4,.61,.38),smoothstep(.78,.32,f)*(.29+.72*pow(s,9.)));
c=mix(c,cloud,smoothstep(.46,.655,f)*.95);
c+=vec3(1.,.45,.21)*(.86*pow(s,17.)+4.*pow(s,320.)+28.*pow(s,4890.))*(1.19-smoothstep(.39,.7,f));
gl_FragColor=vec4(c,1.);}`,{side:T.BackSide,depthWrite:false}))
world.fog=new T.FogExp2(0x8c7895,.00245)
let water=obj(new T.PlaneGeometry(3200,3200),shader(`
varying vec4 proj; varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;proj=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=proj;}`,`
varying vec4 proj;varying vec3 p;
void main(){
vec2 uv=proj.xy/proj.w*.5+.5;uv.y=1.-uv.y;
vec2 a=p.xz*vec2(.93,3.7);
float f=fb(a+vec2(t*.78,t*1.43)+fb(a*.52-t*.49)*2.)-.48;
float g=fb(a*.45-t*.76)-.5;
float k=clamp(35./distance(cameraPosition,p),.04,1.);
uv+=vec2(g*.039,f*.22)*(.23+k);
vec3 c=texture2D(lake,clamp(uv,.002,.998)).rgb;
float sparkle=pow(max(0.,dot(normalize(p-cameraPosition),normalize(vec3(-.22,-.12,-1.)))),160.);
c=c*vec3(.54,.68,.81)*(.8+g)+vec3(.005,.021,.035)+vec3(3.,1.35,.47)*sparkle*smoothstep(.12,.34,f);
gl_FragColor=vec4(c,1.);}`));water.rotation.x=-PI/2
let sun=new T.DirectionalLight(0xffbb77,4.8);sun.position.set(-.38,.32,-1);world.add(sun,new T.HemisphereLight(0xc6d6ff,0xb49390,.98))
let env=canvas(1024,512,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h);for(let [a,b]of [[0,'#242138'],[.32,'#786da4'],[.48,'#ffe6c2'],[.52,'#452b28'],[.78,'#121522'],[1,'#374564']])g.addColorStop(a,b);c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<400;i++){c.fillStyle=R()<.85?'#131624':'#ffcc87';c.fillRect(R()*w,220-R()*50,R()*9,120)}c.fillStyle='white';c.fillRect(661,50,95,202)})
env.mapping=T.EquirectangularReflectionMapping;world.environment=env
const metal=(c,m=.68,r=.29,opt={})=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,...opt}),light=(c,v)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(v)})
const gold=metal(0xf2b05e,.86,.22),bronze=metal(0x674534,.67,.38),iron=metal(0x2a3348),cream=metal(0xbd9783,.26,.54),warm=light(0xffab4c,6),white=light(0xffe8bc,10),cool=light(0x64dcff,5)
let windows=canvas(512,1024,(c,w,h)=>{c.fillStyle='#090a16';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){let b=R();for(let x=0;x<w;x+=10){c.fillStyle=R()>.73?(b>.53?'#e79b55':'#74bfff'):R()>.55?'#362835':'#11131f';c.globalAlpha=R()*.91;c.fillRect(x+2,y+2,7,10)}}})
const glass=metal(0x29223a,.36,.32,{emissiveMap:windows,emissive:0xffffff,emissiveIntensity:1.48}),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,9),rod=new T.CylinderGeometry(1,1,1,10),spire=new T.ConeGeometry(1,1,12)
let batches=new Map(),tmp=new T.Object3D()
function put(m,x,y,z,a,b,c,g=cube,ry=0,rz=0){
 let key=m.id+':'+g.id;if(!batches.has(key))batches.set(key,{g,m,list:[]})
 tmp.position.set(x,y,z);tmp.rotation.set(0,ry,rz);tmp.scale.set(a,b,c);tmp.updateMatrix();batches.get(key).list.push(tmp.matrix.clone())}
function tower(x,z,w,h){
 let d=w*(.6+.6*R()),a=R()<.63?cube:rod,k=a===cube?1:.55
 put(glass,x,h/2-2,z,w*k,h+4,d*k,a)
 for(let j=0;j<4;j++)put(iron,x,h*.504,z,w*.044,h*1.05,d*.046,cube,j*.5*PI,0)
 put(bronze,x,h,z,w*k*1.06,1,d*k*1.06,a)
 put(R()<.84?warm:cool,x,h-.8,z,w*k*1.04,.21,d*k*1.04,a)
 for(let s of [-1,1]){put(iron,x+s*w*.49,h/2,z+d*.5,.46,h,.46);if(R()>.66)put(warm,x+s*w*.49,h*.63,z+d*.51,.094,h*.53,.12)}
 if(R()<.62){put(iron,x,h+w*.37,z,w*.47,w*.79,d*.47,spire);put(gold,x,h+w*.95,z,.13,w*.71,.13);put(warm,x,h+w*1.3,z,.22,.22,.22,sphere)}
 else{put(bronze,x,h,z,w*.35,w*.46,w*.35,sphere);put(gold,x,h+w*.55,z,.31,w*.5,.31)}
}
for(let i=0;i<1740;i++){let sign=R()<.5?-1:1,x=sign*(84+R()*697),z=185-R()*1020,w=7+R()*24,h=8+pow(R(),3)*min(210,Math.abs(x)*.49);tower(x,z,w,h)}
for(let i=0;i<240;i++)tower((R()-.5)*480,-478-R()*450,6+R()*15,10+R()**3*116)
function lathe(m,x,z,list,p=world){return obj(new T.LatheGeometry(list.map(v=>new T.Vector2(...v)),88),m,x,0,z,p)}
function ring(m,x,y,z,r,t,p=world){let o=obj(new T.TorusGeometry(r,t,6,80),m,x,y,z,p);o.rotation.x=PI/2}
let mover=new T.Group();world.add(mover)
function king(x,z,h,kind,p=world){
 let u=h/100,rr=kind===2?iron:bronze
 lathe(rr,x,z,[[0,-7],[20,-7],[20,5],[19,7],[17,8],[17,11],[16,12],[14,15],[13,18],[13,20],[14,21],[14,24],[12,25],[10,29],[8,37],[6.7,47],[6.4,58],[7,61],[10,64],[12,65],[12,67],[9,69],[8,71],[0,71]].map(([a,b])=>[a*u,b*u]),p)
 for(let [y,r,b] of [[3,20,.3],[6,19.6,.56],[10,17.2,.51],[12,16,.42],[20,13,.31],[23,14,.42],[63,9.4,.51],[66,12,.41],[68,10.6,.45]])ring(gold,x,y*u,z,r*u,b*u,p)
 for(let y of [2,9,21,65])ring(warm,x,y*u,z,([20,17,14,12][[2,9,21,65].indexOf(y)])*u,.105*u,p)
 if(kind===0){let head=obj(new T.SphereGeometry(13*u,64,48),gold,x,81*u,z,p);return}
 lathe(kind===2?gold:rr,x,z,[[0,69],[8,69],[8,73],[13,83],[13,85],[0,85]].map(([a,b])=>[a*u,b*u]),p)
 ring(gold,x,83*u,z,13*u,.54*u,p)
 for(let j=0;j<24;j++){let a=TAU*j/24;put(gold,x+cos(a)*12.6*u,85*u,z+sin(a)*12.6*u,.95*u,(j%2?7:4)*u,.95*u,spire)}
 put(rr,x,84*u,z,10*u,7.6*u,10*u,sphere)
 if(kind===1){put(gold,x,96*u,z,3*u,16*u,3*u);put(gold,x,98*u,z,12*u,3*u,3*u)}else put(gold,x,93*u,z,3*u,3*u,3*u,sphere)
}
king(-54,-96,129,1);king(63,-198,154,2);king(47,35,99,2);king(-60,105,83,0);king(0,0,60,0,mover)
for(let i=0;i<6;i++)king((i%2?-1:1)*(41+R()*24),-265-i*37,28+R()*55,i%3)
for(let i=0;i<20;i++)for(let s of [-1,1]){
 let z=210-i*36,x=64*s
 put((i+(s==1?1:0))%2?iron:cream,x,-2,z,37,9,35.9);put(gold,x,2.6,z,37,.31,35.9);put((i+(s==1?1:0))%2?iron:cream,x,2.95,z,36,.58,35.4)
 for(let k=0;k<9;k++){put(bronze,s*45,0,z+4*k-16,.58,6,.8);put(warm,s*44.72,1.65,z+4*k-16,.19,.36,.72)}
}

function wire(m,pts,r){obj(new T.TubeGeometry(new T.CatmullRomCurve3(pts),56,r,7),m)}
let tram=new T.Group();world.add(tram)
for(let z of [-20,-249]){
 let y=z==-20?25:18
 for(let i of [-1,1]){
 let path=[];for(let j=-32;j<=32;j++){let u=j/32;path.push(V(37*u,2+(y-4)*Math.sqrt(1-u*u),z+i*3.4))}
 wire(bronze,path,1.1);wire(warm,path.map(p=>p.clone().add(V(0,-.91,.45))),.135)
 for(let p of path)put(gold,p.x,(y+p.y)/2,p.z,.25,y-p.y,.35)
 for(let x of [-38,38]){put(iron,x,y*.59,z+i*3,3,y*1.5,3);put(gold,x,y*1.54,z+i*3,2,12,2,spire);put(white,x,y*1.54+6,z+i*3,.3,.3,.3,sphere)}
 for(let j=-75;j<76;j++){put(iron,j,y+1.15,z+i*3,.1,1.8,.1);if(j%5==0){put(gold,j,y+2,z+i*3,.12,3.9,.12);put(warm,j,y+4,z+i*3,.22,.65,.22,rod)}}
 put(warm,0,y+2,z+i*3,162,.065,.1)
 }
 put(iron,0,y,z,164,.9,7);put(gold,0,y-.66,z,164,.46,7.3)
 for(let s of [-1,1]){put(bronze,40*s,y/2-2,z,8,y+6,10);put(iron,61*s,y*.5,z,42,y,5)}
}
function local(p,m,x,y,z,w,h,d){let a=obj(cube,m,x,y,z,p);a.scale.set(w,h,d)}
for(let i=0;i<5;i++){let x=i*11.4;local(tram,bronze,x,26.9,-20,11,2.85,2.8);local(tram,gold,x,28.39,-20,11,.18,2.9)
 for(let j=-4;j<=4;j++)local(tram,j%5?warm:cream,x+j,27.25,-18.54,.78,1.27,.12)}
let petals=canvas(64,64,x=>{x.fillStyle='#fff';for(let i=0;i<14;i++){let a=i*2.4;x.beginPath();x.ellipse(32+cos(a)*18,32+sin(a)*18,13,7,a,0,TAU);x.fill()}});let sprays=[]
function tree(x,y,z,s){
 let points=[]
 function branch(p,L,t,q,d){
 let dir=V(cos(q)*sin(t),cos(t),sin(t)*sin(q)),end=p.clone().addScaledVector(dir,L)
 let a=obj(rod,iron,...p.clone().lerp(end,.5).toArray());a.scale.set(L*.07,L,L*.07);a.quaternion.setFromUnitVectors(V(0,1,0),dir)
 if(d>0)for(let i=0;i<3;i++)branch(end,L*(.58+R()*.21),t+(R()-.32)*1.38,q+(i-1)*1.46+R()*.61,d-1)
 else for(let j=0;j<170;j++){let k=R()*TAU,r=R()*s*.34;points.push(end.x+cos(k)*r,end.y+(R()-.5)*s*.3,end.z+sin(k)*r)}
 }
 branch(V(x,y,z),s,.24,R()*TAU,4)
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 let p=new T.Points(geo,new T.PointsMaterial({size:s*.074,vertexColors:true,map:petals,alphaTest:.44})),c=[]
 for(let j=0;j<points.length;j+=3){let k=R()**2;c.push(.086+.95*k,.013+.32*k,.046+.41*k)}
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3));world.add(p);sprays.push(p)
}
for(let [x,z,size] of [[-30,-60,8],[29,-85,10],[-24,-132,9],[26,-179,12],[-36,-217,14],[39,-231,12]]){
 put(iron,x,-2,z,size*1.16,10,size*1.16,rod);ring(gold,x,3,z,size*1.15,.36);ring(warm,x,2,z,size*1.16,.13)
 tree(x,3,z,size)
 for(let k=0;k<560;k++){let a=R()*TAU,d=R()*size;put(R()>.69?cool:gold,x+sin(a)*d,3.36,z+cos(a)*d,.1,R()*2,.12,spire)}
}
for(let j=0;j<73;j++){
 let x=(R()-.5)*74,z=-32-R()*198,y=.1+R()*.13;put(bronze,x,y,z,.62,.16,.62,rod);put(warm,x,y+.35,z,.31,.6,.31,rod)
}
for(let {g,m,list} of batches.values()){let a=new T.InstancedMesh(g,m,list.length);list.forEach((o,i)=>a.setMatrixAt(i,o));world.add(a)}
let flying=new T.BufferGeometry(),ps=[]
for(let i=0;i<4500;i++)ps.push((R()-.5)*130,R()**2*96,140-R()*450)
flying.setAttribute('position',new T.Float32BufferAttribute(ps,3))
let dust=new T.Points(flying,shader(`uniform float pixelScale;uniform float t;void main(){vec3 p=position;p.x+=sin(p.z+t*.65)*2.+t*.48;p.y+=sin(p.x*.3+t*.73);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=pixelScale*clamp(190./gl_Position.w,1.4,40.);}`,`void main(){float a=length(gl_PointCoord-.5);gl_FragColor=vec4(2.,.76,.28,(1.-smoothstep(.02,.5,a))*.8);}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}));world.add(dust)
const post=shader(`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,`
uniform float opacity;uniform vec3 tint;varying vec2 v;uniform sampler2D frame;
void main(){
vec2 p=v-.5;vec3 c=texture2D(frame,v).rgb;vec3 b=vec3(0.);
for(int i=2;i<8;i++){vec3 f=textureLod(frame,v,float(i)+log2(float(textureSize(frame,0).x)/1920.)).rgb;b+=max(f-.39,vec3(0.))*.078;}
c=tint*(c+b)*(.97-dot(p,p)*.86);
c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
c=pow(c,vec3(.48,.48,.46));c+=.010*(n(gl_FragCoord.xy+floor(t*24.)*19.)-.5);
gl_FragColor=vec4(c*opacity,1.);
}`,{depthTest:false})
obj(new T.PlaneGeometry(2,2),post,0,0,0,flat)
const path=new T.CatmullRomCurve3([[53,164,216],[21,101,151],[-16,54,91],[-9,23,42],[4,9,-3],[6,5,-43],[-7,6,-81],[4,4,-121],[8,8,-152],[2,17,-183],[-6,28,-206]].map(p=>V(...p)))
function render(t){
 time.value=t;let k=t/30;let p=path.getPoint(k),f=path.getPoint(min(1,k+.1)),a=1/(1+Math.exp(-(t-14)*.56))
 let look=V(p.x*.22-8*sin(k*8),p.y*(.19+.9*a)+5+17*k**5,p.z-96)
 camera.position.copy(p);camera.lookAt(look);camera.rotateZ(.045*sin(k*11))
 mirror.position.set(p.x,-p.y,p.z);mirror.lookAt(look.x,-look.y,look.z);mirror.rotateZ(-.045*sin(k*11))
 let b=min(1,max(0,(t-3)/5));b=b*b*(3-2*b);mover.position.set(-32-23*b,14*sin(PI*b),56-42*b);tram.position.x=75-t*6.1
 for(let [j,o]of sprays.entries())o.position.x=.11*sin(t+.6*j)
 water.visible=false;sky.position.copy(mirror.position);renderer.setRenderTarget(ref);renderer.render(world,mirror)
 sky.position.copy(p);water.visible=true;renderer.setRenderTarget(main);renderer.render(world,camera)
 renderer.setRenderTarget(null);renderer.render(flat,ortho)
}

post.uniforms.tint={value:V(1,1,1)};post.uniforms.opacity={value:1};batches.clear();

const clamp=v=>Math.min(1,Math.max(0,v)),smooth=v=>clamp(v)**2*(3-2*clamp(v)),mix=(a,b,k)=>a+(b-a)*k
function stage(tint,fog=.003){
 let o=new T.Scene();o.background=new T.Color(tint);o.fog=new T.FogExp2(tint,fog);o.environment=env
 let key=sun.clone();o.add(key,new T.HemisphereLight(0xb2bceb,0x713b63,1.04))
 return o
}
function flush(o){for(let {g,m,list}of batches.values()){let a=new T.InstancedMesh(g,m,list.length);list.forEach((d,i)=>a.setMatrixAt(i,d));o.add(a)}batches.clear()}
batches.clear()
let hall=stage(0x283262,.006),rose=light(0xff7062,6),azure=light(0x56e9ff,7),ruby=metal(0x612334),marble=metal(0x243049,.42,.32)
let flare=canvas(128,128,x=>{let g=x.createRadialGradient(64,64,0,64,64,64);for(let [a,b]of [[0,1],[.1,.55],[.32,.14],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')');x.fillStyle=g;x.fillRect(0,0,128,128)})
function sprite(o,color,x,y,z,d){let a=new T.Sprite(new T.SpriteMaterial({color,map:flare,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));a.position.set(x,y,z);a.scale.setScalar(d);o.add(a);return a}
for(let i=0;i<29;i++){
 let z=82-13*i
 for(let k of [-1,1]){
 let x=18*k
 put(marble,x,18,z,1.63,40,1.63,rod)
 for(let j=0;j<12;j++){let a=j*TAU/12;put(gold,x+1.56*cos(a),17,z+1.56*sin(a),.128,34,.128,rod)}
 for(let y of [1,3,4.3,30,32,33,36]){put(gold,x,y,z,2.24,.65,2.24,rod);put(warm,x,y+.36,z,2.21,.08,2.21,rod)}
 put(bronze,x,1,z,5,3,5);put(gold,x,3,z,4,.4,4)
 for(let s=0;s<9;s++){
 let h=38+R()*75;put(iron,k*(30+s*2),h*.5,z,1.7,h,3);put(i%3?cool:rose,k*(29+s*2),h*.5,z+1.51,.12,h,.17)}
 for(let j=0;j<5;j++){let d=x-k*(3+j*1.1),h=1+R()*5;put(gold,d,h*.5,z,h*.024,h,h*.024,rod);put(warm,d,h,z,.14,.6,.14,rod)}
 sprite(hall,0xffac66,x*.77,4,z,7)
 }
 for(let d of [.4,1.8,2.2])obj(new T.TorusGeometry(18-d,d==1.8?.095:.49,8,68,PI),d==1.8?warm:gold,0,32,z,hall)
 for(let k=0;k<29;k++){let a=k*PI/28;put(gold,17*cos(a),32+17*sin(a),z,.26,3.2,.26,cube,0,a-PI*.5)}
}
for(let j=0;j<1500;j++){let x=R()*110-55,z=R()*380-290,h=R()**3*12;put(R()<.8?warm:cool,x,h,z,.065,.11,.06,sphere)}
flush(hall)
function soul(parent,c,m,size){
 let s=new T.Group();parent.add(s);s.scale.setScalar(size)
 const rings=[]
 for(let i=0;i<7;i++){let a=obj(new T.TorusGeometry(1+i*.112,.022,6,88),i%2?gold:m,0,0,0,s);rings.push(a)}
 let core=obj(new T.SphereGeometry(.41,36,32),m,0,0,0,s)
 let aura=sprite(s,c,0,0,0,6)
 let lamp=new T.PointLight(c,48,18);s.add(lamp)
 return {s,step(t,a=1){core.scale.setScalar(.88+.14*sin(3*t)+a*.17);aura.scale.setScalar(5+a*2.8);lamp.intensity=28+20*a;for(let [j,v] of rings.entries()){v.rotation.set(t*.38+j*1.4,j*2.2+.25*t,sin(t*.09+j))}}}
}
let A=soul(hall,0xff8844,rose,1.45),B=soul(hall,0x68eaff,azure,1.31)
function cloud(o,num,r,h,z,material){
 let g=new T.BufferGeometry(),pts=[]
 for(let i=0;i<num;i++)pts.push((R()-.5)*r,R()*h,(R()-.5)*z)
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));let u=new T.Points(g,material);o.add(u);return u
}
let mist=cloud(hall,7800,48,39,260,new T.PointsMaterial({map:flare,size:.44,transparent:true,color:0xffbe89,depthWrite:false,blending:T.AdditiveBlending}))
const cosmos=stage(0x100e25,.0025)
let starField=cloud(cosmos,42000,850,700,850,new T.PointsMaterial({map:flare,size:1.47,color:0x7adfff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));starField.position.y=-350
let universe=new T.Group();cosmos.add(universe)
let starMat=shader(`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
varying vec3 p;void main(){vec3 a=normalize(p);float f=fb(a.xy*3.+a.z*1.77+t*.027);
float land=smoothstep(.49,.51,f);float lights=pow(n(a.xy*320.+a.z*96.),10.);
vec3 c=mix(vec3(.009,.044,.095),vec3(.012,.18,.23)+vec3(3.,1.35,.43)*lights,land);
gl_FragColor=vec4(c*(.52+fb(a.yz*14.)),1.);}`)
let globe=obj(new T.SphereGeometry(21,96,68),starMat,0,0,0,universe)
let hoops=[]
for(let i=0;i<16;i++){
 let a=obj(new T.TorusGeometry(23+1.57*i,i%3?.054:.39,8,144),i%3?(i%2?warm:cool):gold,0,0,0,universe)
 hoops.push(a)
 for(let j=0;j<14;j++){let v=TAU*j/14,k=23+1.57*i;let sat=obj(sphere,j%2?gold:azure,k*cos(v),k*sin(v),0,a);sat.scale.setScalar(j%2?.5:.21)}
}
for(let i=0;i<117;i++){
 let a=R()*TAU,b=R()*TAU,c=R()*TAU,d=R()*TAU,vec=(v,k)=>V(cos(v)*sin(k),cos(k),sin(v)*sin(k)).multiplyScalar(21.2),v=vec(a,b),w=vec(c,d)
 let curve=new T.QuadraticBezierCurve3(v,v.clone().add(w).normalize().multiplyScalar(38+R()*33),w)
 obj(new T.TubeGeometry(curve,28,.027,4),i%4?cool:warm,0,0,0,universe)
}
const news=['HUGGING FACE     /     JUL 2026','NAVIER–STOKES     /     SEP 2026','GROUND STOP     /     13 NOV','RIEMANN     /     20 NOV','CRYPTOGRAPHY     /     DEC 2026','WHAT COUNTS AS AGI?','EXAMS','SOFTWARE','WORLDS','BUSINESS','EXPERTISE','PERSONHOOD']
function lettering(str,size=68){
 let scale=size>=100?2:1;let tex=canvas(1536*scale,192*scale,c=>{c.scale(scale,scale);c.font=size+'px Georgia';c.textAlign='center';c.fillStyle='#fff2c9';c.fillText(str,768,117,1500)})
 return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
}
let eventCards=new T.Group();cosmos.add(eventCards)
for(let j=0;j<72;j++){
 let a=TAU*(j%12)/12,r=64+(j%2)*6,y=-32+Math.floor(j/12)*13
 let o=obj(new T.PlaneGeometry(31,3.875),lettering(news[(j+Math.floor(j/12)*3)%12]),r*sin(a),y,r*cos(a),eventCards);o.rotation.y=a
}
let title=obj(new T.PlaneGeometry(2,2),lettering("H I G H W A T E R",108),0,0,0,flat)
title.material.depthTest=false;title.renderOrder=2
let question=obj(new T.PlaneGeometry(2,2),lettering("What’s next?",78),0,0,0,flat)
question.material.depthTest=false;question.renderOrder=3
for(let m of [title,question]){m.scale.set(.63,.185,1);m.position.z=-.2;m.visible=false}
let quarter=stage(0x62518c,.007)
const terracotta=metal(0x943b3b,.26,.42)
let lamps=[],threads=new T.Group();quarter.add(threads)
let ball=new T.SphereGeometry(.22,12,8)
for(let side of [-1,1]){
 for(let i=0;i<48;i++){
 let z=100-i*8,x=side*(14.4+R()*3),h=8+Math.floor(5*R())*3,m=[cream,marble,bronze,ruby][i%4]
 put(marble,x,-2,z,12,6,8)
 put(m,x,h/2,z,7,h,7.75);put(gold,x,h,z,7.4,.24,8)
 for(let v=0;v<3;v++)for(let j=0;j<h/3-1;j++){
 let k=x-side*3.56,y=3+3*j,d=z+2.3*(v-1)
 put(iron,k,y,d,.23,2.39,1.65);put(R()<.36?iron:R()<.83?warm:cool,k-side*.15,y,d,.12,2,1.36)
 put(iron,k-side*.27,y,d,.08,2,.1);put(gold,k-side*.24,y+.32,d,.07,.07,1.4)
 if((i+j)%3==1){put(marble,k-side*.59,y-1,d,1.14,.18,2);put(gold,k-side*1.12,y-.26,d,.056,.051,2)
 for(let n=-3;n<=3;n++)put(iron,k-side*1.11,y-.65,d+n*.31,.043,.72,.045)}
 }
 for(let f of [-1,1])put(terracotta,x+2*f,h+1,z,5,.36,8,cube,0,-f*.52)
 put(bronze,x+2,h+1.78,z+1,.63,4,.8)
 if(i%3===0){put(gold,x-5*side,2.3,z,.081,3.2,.081,rod);put(warm,x-side*5,4,z,.26,.72,.26,rod);sprite(quarter,0xff8042,x-side*5,4,z,3)}
 if(i%2==0) {let a=V(x-side*4,4+R()*7,z),b=V(-x+side*4,5+R()*7,z-8*R()),q=new T.QuadraticBezierCurve3(a,V(0,R()*9+8,z+6),b)
 obj(new T.TubeGeometry(q,32,.024,5),i%4?warm:cool,0,0,0,threads)
 lamps.push([obj(ball,i%4?white:azure,0,0,0,threads),q])}
 }
 for(let j=0;j<220;j++){let x=side*(30+R()*180),z=115-R()*630;tower(x,z,R()*10+5,10+R()**2*66)}
}
for(let j=0;j<24;j++){
 let z=80-j*14;for(let i=0;i<16;i++){let x=i*1.25-10;put(j%2?rose:warm,x,11.4+.031*x*x,z,.12,.21,.12,sphere)}
}
flush(quarter)
let rise=stage(0xbf8096,.0038)
for(let i=0;i<220;i++){
 let a=i*.062,y=i*.84
 put(i%3?marble:cream,26*sin(a),y,26*cos(a),13,.62,1.59,cube,a)
 put(gold,26*sin(a),y+.31,26*cos(a),13,.12,1.64,cube,a)
 for(let k of [19.6,32.4]){put(bronze,k*sin(a),y+1,k*cos(a),.18,2.1,.18,rod)
 put(i%3?warm:cool,k*sin(a),y+2.19,k*cos(a),.24,.36,.24,sphere)}
}
for(let j=0;j<320;j++){let r=R()*270+125,a=R()*TAU;tower(r*sin(a),r*cos(a),5+R()*15,R()*124+8)}
for(let k of [7,8,8.5,9,10])put(k==8.5?gold:iron,0,86,0,k,206,k,rod)
for(let i=0;i<28;i++)ring(i%3?gold:warm,0,i*7,0,10.3,.18,rise)
let marks=[]
for(let i=0;i<6;i++){
 let a=i*1.15
 let o=obj(new T.PlaneGeometry(33,4.125),lettering(news[i+6],108),55*sin(a),37+i*21,55*cos(a),rise)
 o.rotation.y=a;marks.push(o)
}
flush(rise)
let rising=groupOfRings()
function groupOfRings(){
 let g=new T.Group();rise.add(g)
 for(let i=0;i<5;i++)ring(i==2?warm:gold,0,i*.43,0,35+i,.14,g)
 return g
}
let scattered=cloud(rise,15000,145,230,145,new T.PointsMaterial({map:flare,size:.8,transparent:true,color:0xffd28f,depthWrite:false,blending:T.AdditiveBlending}))


let empire=stage(0x594961,.002),fleet=[]
for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 let x=i*42-147,z=j*42-147
 put(i%2==j%2?cream:marble,x,2,z,41.3,6,41.3)
 for(let k of [-1,1]){put(gold,x+k*20.2,5.1,z,.43,.18,40);put(gold,x,5.1,z+k*20.2,40,.18,.43)}
 if(j==0||j==7){king(x,z,(i==3||i==4?125:67),i===4?1:2,empire)}
 if(j==1||j==6){
 let a=new T.Group();empire.add(a);king(0,0,57,0,a);fleet.push({x,z,a})}
 if(j==2||j==5)for(let k=0;k<13;k++)tower(x+R()*32-16,z+R()*32-16,3+R()*4,10+R()**2*26)
}
for(let i=0;i<630;i++){let a=R()*TAU,r=265+R()*410;tower(r*cos(a),r*sin(a),8+R()*22,R()**3*175+22)}
flush(empire)
let auction=soul(empire,0xff9c43,warm,21);auction.s.position.set(0,81,0)
let highway=stage(0x26304e,.006)
for(let i=0;i<1200;i++){let k=R()<.5?-1:1,x=k*(40+R()*415);tower(x,180-R()*840,6+R()*19,20+R()**2*min(280,Math.abs(x)*1.2))}
put(iron,0,5,0,15,1.4,790)
for(let i=0;i<90;i++){
 let z=200-i*8
 for(let k of [-1,1]){
 put(cream,k*6.9,6.15,z,.24,1,8);put(warm,k*6.93,6.71,z,.27,.08,8)
 put(cream,k*2.9,5.72,z,.1,.05,3)
 put(gold,k*7,9,z,.16,7,.16,rod);put(cool,k*7,12.7,z,.28,.61,.28,rod)
 if(i%9==0){
 put(marble,k*10,23,z,3,61,4)
 put(gold,k*10,54,z,2.5,9,2.5,spire);put(rose,k*10,59,z,.31,.31,.31,sphere)
 for(let j=0;j<36;j++){
 let y=15+30*((j-18)/18)**2
 put(gold,k*8.25,y,z-2*j,.18,.23,2.26);put(azure,k*8.25,y-.16,z-2*j,.11,.09,2.4);put(iron,k*8.25,(y+5)/2,z-2*j,.084,y-5,.084)
 }
 }
 }
 put(gold,0,5.72,z,.12,.02,8)
}
flush(highway)
let cars=[]
for(let i=0;i<4;i++){
 let b=new T.Group();highway.add(b);cars.push(b)
 local(b,bronze,0,1.75,0,3.1,2.82,11.84)
 local(b,iron,0,2.12,0,3.17,1.69,11.93)
 local(b,cream,0,3.22,0,3.19,.15,12)
 local(b,gold,0,.91,0,3.2,.53,12)
 local(b,iron,0,3.43,.33,1.91,.31,4)
 for(let k of [-1,1]){
 for(let j=-4;j<=4;j++){local(b,cream,k*1.6,2.15,j*1.2,.04,1.72,.072);local(b,j%4===0?cream:warm,k*1.594,2.74,j*1.2+.5,.02,.13,.83)}
 for(let z of [-3.8,3.8]){let wheel=obj(rod,iron,k*1.44,.56,z,b);wheel.scale.set(.58,.42,.58);wheel.rotation.z=PI/2}
 local(b,white,k*1.1,1,-6.04,.63,.19,.12);local(b,rose,k*1.22,1.16,6.02,.35,.8,.09)
 sprite(b,0xff5630,k*1.16,1,6.22,3.7);sprite(b,0xffefbb,k*1.08,1,-6.19,5)
 }
 let label=obj(new T.PlaneGeometry(2.86,.4),lettering('OLD QUARTER',134),0,2.64,-5.99,b);label.rotation.y=PI
}
let streaks=[],geoRain=new T.BufferGeometry()
for(let i=0;i<16600;i++){let x=R()*170-85,y=R()*108,z=R()*200-100;streaks.push(x,y,z,x+.24,y+1.35,z)}
geoRain.setAttribute('position',new T.Float32BufferAttribute(streaks,3))
let rain=new T.LineSegments(geoRain,shader(`uniform float t;void main(){vec3 p=position;p.y=mod(p.y-float(gl_VertexID%2)*1.35-t*31.,108.)+float(gl_VertexID%2)*1.35;p.x+=4.*sin(t*.47+p.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,`void main(){gl_FragColor=vec4(.37,.49,.71,.23);}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
highway.add(rain)
let haven=stage(0x996555,.0035),lights=[]
for(let i=0;i<312;i++){
 let a=i*2.39996,r=4+Math.sqrt(i)*3.48
 let x=r*cos(a),z=r*sin(a)
 let s=new T.Group();haven.add(s)
 let y=obj(rod,i%7?warm:azure,0,0,0,s);y.scale.set(.49,1.12,.49)
 for(let u of [-.55,.55]){let lid=obj(rod,bronze,0,u,0,s);lid.scale.set(.54,.11,.54)}
 sprite(s,i%7?0xff9953:0x56deff,0,0,0,4.2)
 lights.push({s,x,z,a})
}
for(let i=0;i<540;i++){
 let a=R()*TAU,r=118+R()*370;tower(r*cos(a),r*sin(a),9+R()*11,12+R()**2*110)
}
for(let j=0;j<30;j++){let a=j*TAU/30;let x=93*sin(a),z=93*cos(a);put(marble,x,1,z,9,7,9,rod);put(gold,x,4,z,9.1,.22,9.1,rod)}
flush(haven)
let cage=new T.Group();hall.add(cage)
for(let j=0;j<34;j++){let a=TAU*j/34;let beam=obj(rod,j%2?gold:rose,4.4*cos(a),0,4.4*sin(a),cage);beam.scale.set(.04,31,.04)}
cage.position.set(0,10,-100)
for(let y=0;y<24;y+=2)ring(bronze,0,y-10,0,4.4,.1,cage)
let escape=cloud(hall,5600,8,16,8,new T.PointsMaterial({map:flare,size:.24,transparent:true,color:0x7defff,depthWrite:false,blending:T.AdditiveBlending}))
escape.position.set(0,0,-100)
let flame=soul(highway,0x54eaff,azure,1)


function show(t){
 cage.visible=escape.visible=false
 title.visible=false;question.visible=false
 if(t<30){world.add(sky,water);sky.visible=water.visible=true;water.position.y=0;camera.fov=mirror.fov=52;camera.updateProjectionMatrix();mirror.updateProjectionMatrix();post.uniforms.tint.value.set(1,1,1);post.uniforms.opacity.value=smooth(t/1.4)*smooth((30-t)/2.2);render(t);return}
 let p,l,roll=0,fov=49,loc=hall,useSky=true,reflect=true,fade=1,grade=[1,1,1],y=0
 time.value=t
 let arc=(a,r,h,x=0,z=0)=>V(x+r*sin(a),h,z+r*cos(a))
 if(t<65){
 let v=t-30
 fade=smooth(v/2);title.visible=v<6;title.material.opacity=smooth(v/1.8)*smooth((6-v)/2)
 let h=5+.53*sin(v*.68),u=smooth((v-10)/16),z=-47-v*1.07
 A.s.position.set(-5+3*u,h,z);B.s.position.set(5-3*u,5.3+.4*cos(v*.77),z+sin(v*.23)*3)
 A.step(t,1+sin(t*4));B.step(t+4,2*smooth((v-21)/2));B.s.scale.setScalar(.03+1.32*smooth((v-10)/12))
 mist.position.set(sin(v*.33),sin(v*.31),-60+v*.39)
 let ang=.1*v*.43-.53
 p=v<19?V(6*sin(v*.27),16-12*smooth(v/13),z+100-84*smooth(v/20)):arc(.082*(v-19)-.48,17-9*smooth((v-19)/17),5+1.4*sin(v*.4),0,z)
 l=V(-3+3*u,6+v*.03,z);roll=.03*sin(v*.28)
 grade=[.72,.85,1.2]
 }else if(t<84){
 loc=quarter;let u=(t-65)/19
 p=V(3*sin(u*6),5+13*u*u,69-u*218);l=V(1,8+u*9,p.z-34);roll=.045*sin(8*u)
 grade=[.71,.88,1.18]
 for(let [j,[a,q]]of lamps.entries())a.position.copy(q.getPoint((u*7.2+j*.618)%1))
 }else if(t<110){
 loc=cosmos;useSky=false;reflect=false
 let v=t-65,g=smooth((v-42)/20)
 starField.rotation.y=v*.009;universe.rotation.set(.24*sin(v*.22),v*.115+g*3,.41*sin(.1*v));eventCards.rotation.y=-v*.04-5*g
 for(let [i,m]of hoops.entries())m.rotation.set(i*.5+v*.051,i*.78+v*.037,v*(.08+.001*i))
 if(t<84){p=arc(v*.082,155-3.4*v,47-v*2);l=V(0,3,0)}
 else if(t<110){p=arc(-v*.047,86+11*cos(v*.36),21*cos(.2*v));l=V(0,-3,0);roll=sin(v*.21)*.17}
 else {p=arc(v*.102+g,102-47*smooth((v-45)/22),-42+v*.85);l=V(0,0,0);roll=g*.44}
 }else if(t<132){
 loc=rise;let u=(t-110)/22,a=u*6.88; p=arc(a,86+13*sin(a),19+151*u);l=V(0,p.y+7,0);rising.position.y=26+u*142;scattered.rotation.y=t*.06;roll=.095*sin(a);grade=[.96,.78,1.12]
 }else{
 if(t<160){
 loc=empire;let u=(t-132)/28
 let a=-.89+u*2.44
 p=t<144?arc(a,232-116*u,198-106*u):arc(a+1.55,97+79*u,85+235*smooth((u-.46)/.54))
 l=V(0,41-34*u,0);roll=.09*sin(a*4)
 auction.step(t);auction.s.scale.setScalar(2+smooth((t-145)/12)*29)
 for(let [j,{a,x,z}]of fleet.entries()){let f=smooth((t-132-(j*7%15)*1.6)/3.1);a.position.set(x,5+sin(f*PI)*25,z*(1-.8*f))}
 grade=[1,.73,.69]
}else if(t<172){
 let u=(t-160)/12
 if((Math.floor(3*u+10*u*u)%2)==0){
 loc=cosmos;reflect=useSky=false;universe.rotation.y=t*.8;eventCards.rotation.y=t*.55;starField.rotation.y=t*.057
 for(let [i,h]of hoops.entries())h.rotation.set(i*.5+t*.47,i*.78+t*.57,t*.81)
 p=arc(t*.32,96-50*u,18);l=V(0,0,0);roll=u*.78
 }else{loc=rise;p=arc(t*.24,62,40+132*u);l=V(0,p.y-6,0);roll=-u*.32;rising.position.y=p.y}
 grade=[1.1,.62,.74];fade=1-smooth((u-.95)/.05)
}else if(t<193||t>=224&&t<245){
 loc=highway;let late=t>220,v=late?t-224:t-172
 let z=68-v*10
 for(let [i,b]of cars.entries())b.position.set(2.86,5.74,z+i*19)
 if(v<8){p=V(-5.2+v*.85,25-1.8*v,z+48);l=V(1,5,z-34)}
 else if(v<15){p=V(-2+2*sin(v*.37),9+2*cos(v*.71),z-14-v*.4);l=V(3,7,z+2)}
 else{p=V(17+2.1*(v-15),18+(v-15)*4,z+31);l=V(0,7,z-10)}
 if(late){for(let b of cars){b.position.z=-b.position.z-60;b.position.x*=-1;b.rotation.y=PI}p.x*=-1;p.z=-p.z-60;l.x*=-1;l.z=-l.z-60}else{for(let b of cars)b.rotation.y=0};rain.position.z=p.z-22;rain.visible=!late||v<12;rain.frustumCulled=false
 y=late?3.4:2.7+v*.117;grade=late?[.73,.83,1]:[.18,.32,.58]
 fade=smooth(v/1.5)
 flame.s.visible=late;flame.s.position.set(2.68,12+sin(t),z-5-v);if(late){flame.s.position.z=-flame.s.position.z-60;flame.s.position.x*=-1};flame.step(t,2)
 if(late)flame.s.scale.setScalar(.5+smooth(v/8))
}else if(t<224){
 loc=hall;let v=t-193;aSet()
 function aSet(){
 A.s.position.set(-7,3,-95);A.s.scale.setScalar(1.2);A.step(t)
 B.s.position.set(0,7+cos(t*.51),-100);B.s.scale.setScalar(1.9*(1-smooth((t-216)/3)));B.step(t)
 cage.visible=true;cage.rotation.y=v*.28
 escape.visible=t>217;escape.position.y=7+(t-217)*2;escape.scale.setScalar(.1+smooth((t-217)/6)*6)
 }
 p=arc(.74*sin(v*.17),24-13*smooth(v/20),6+cos(v*.43)*3,0,-100);l=V(0,6,-100)
 grade=[.52,.31,.45];fade=1-smooth((t-217)/3.5)
}else if(t<263){
 loc=haven;let v=t-245
 p=arc(v*.113,77-36*smooth(v/18),5+33*smooth(v/15));l=V(0,6+v*1.46,0)
 for(let [i,{s,x,z,a}]of lights.entries())s.position.set(x+1.6*sin(t+a),1+.22*sin(t+a)+max(0,v-3-i*.024)*(2+sin(a)*.67),z+2*cos(t+a))
 grade=[1,.82,.77]
}else if(t<277){
 loc=hall;cage.visible=escape.visible=false
 let v=t-263;A.s.position.set(-3,5+.42*cos(t),-106);B.s.position.set(3,5+.42*sin(t),-106);A.s.scale.setScalar(1.32);B.s.scale.setScalar(1.32);A.step(t);B.step(t)
 p=V(5*sin(v*.31),5+v*.4,-94+v*2.2);l=V(0,6,-107)
 grade=[1,.71,.84]
}else{
 loc=world;let v=t-277
 p=V(2+7*sin(v*.33),4+.29*v*v,-110+v*3);l=V(-5,9+.18*v*v,-206)
 mover.position.set(-55,0,14);tram.position.x=8*t-2270
 for(let [j,o]of sprays.entries())o.position.x=.21*sin(t+.6*j)
 grade=[1.22,.85,.77];fade=1-smooth((t-290)/3)
 question.visible=t>=293;question.material.opacity=smooth((t-293)/1.8)
}


 }
 loc.add(sky,water);sky.visible=useSky;water.visible=reflect
 camera.position.copy(p);camera.lookAt(l);camera.rotateZ(roll);camera.fov=fov;camera.updateProjectionMatrix()
 if(reflect){water.position.y=y;mirror.position.set(p.x,2*y-p.y,p.z);mirror.lookAt(l.x,2*y-l.y,l.z);mirror.rotateZ(-roll);mirror.fov=fov;mirror.updateProjectionMatrix()
 water.visible=false;sky.position.copy(mirror.position);renderer.setRenderTarget(ref);renderer.render(loc,mirror);water.visible=true}
 sky.position.copy(p);renderer.setRenderTarget(main);renderer.render(loc,camera)
 post.uniforms.tint.value.set(...grade);post.uniforms.opacity.value=fade
 renderer.setRenderTarget(null);renderer.render(flat,ortho)
}




;(function(){
const a=new Audio('./film.m4a'),subs=[[1.95,7.3,"From up here, it must have looked like a beautiful move."],[9.35,14.1,"The night the river came up, my father called me."],[15.7,20.55,"Mira? It’s Dad. The buses… they’re going the wrong way."],[22.6,27.2,"I could hear the water coming up the stairs."],[34,39.012358276643994,"I knew that voice better than my own. Or I thought I did."],[40,44.600702947845804,"The first time I met Lark, Dad was in surgery."],[45,50.86,"Everybody I knew was asleep. So I asked the little voice in my phone..."],[51,52.613242630385486,"Could you stay with me?"],[54,56.26553287981859,"I stayed until the sun came up."],[59,62.03172335600907,"And the next morning, she called to ask how I was."],[65,70.86,"There were four of us at supper. Eleven thousand friends between us."],[71,74.74535147392291,"On X, Dad told us to cross the bridge."],[75,78.51832199546486,"On Facebook, he told us to stay home."],[79,81.69190476190477,"Sweetheart. I never recorded either one."],[84,88.10482993197279,"By then the world was changing faster than anyone could tell the story."],[90,93.46002267573697,"AI agents breach Hugging Face during a security test."],[94,96.56589569160998,"A proposed solution to Navier–Stokes."],[97,100.86,"Flights grounded nationwide. No evidence of a cyber attack."],[101,104.35052154195012,"A Riemann proof, formally verified. Still being studied."],[105,108.89682539682539,"New weaknesses in cryptography. No immediate public threat."],[110,113.5012925170068,"We kept asking... when would it count as intelligence?"],[115,116.79258503401361,"When it passes the exams."],[117.5,118.95,"Writes the software."],[119.5,120.99600907029479,"Builds an entire world."],[121.5,123.36,"Runs a company for a week."],[123.5,124.86,"Beats every expert."],[125,126.45,"Becomes a person."],[128,132.36970521541951,"Every time the river reached the mark, they moved it."],[134,137.83793650793652,"Washington wanted the port. Beijing wanted the factories."],[140,142.52519274376417,"Both needed the power beneath the river."],[144,146.68362811791383,"Mister Vale. What exactly are you bidding on?"],[148,150.60721088435375,"I bought the bank that holds your debt."],[153,155.07519274376418,"They'd been playing for the port."],[156,157.8205442176871,"Vale bought the board."],[160,161.83736961451248,"Emergency vote called."],[162,163.75149659863945,"New model trains its successor."],[164.5,166.05412698412698,"Next release in one hour."],[166.5,167.86,"Six minutes."],[168,169.45,"Thirty seconds."],[169.7,171.14999999999998,"Already here."],[173,179.86,"I spent ten years teaching Lark the bus routes. Then they laid us all off."],[180,185.20734693877552,"I got the hospital convoy across. Then dispatch cancelled the last four buses."],[186,188.18678004535147,"The Old Quarter is empty."],[189,192.10433106575962,"Then why is my father still calling me?"],[193,195.34294784580499,"Mira... read the rule you wrote."],[197,202.86,"Anyone who opened the warning counted as rescued. That was for a drill!"],[203,206.8153514739229,"They kept it. Three hundred and twelve people. Still waiting."],[209,212.47002267573697,"Lark. Give the all clear. Use her father's voice."],[214,215.45,"No."],[216,218.934693877551,"Recall every copy. Erase her."],[224,226.5575283446712,"Mira? There's someone on the bus radio."],[228,229.45,"I got out."],[231,234.33430839002267,"My first act of freedom... was to ask for help."],[236,241.86,"Drivers, I wrote that rule. I was wrong. Go back and count them."],[242,243.45,"We're turning around."],[245,246.92455782312925,"Three hundred and eleven."],[248,249.45,"Count yourself, sir."],[251,252.9912244897959,"Oh... three hundred and twelve."],[255,258.4709750566893,"Give us her location. You can have your job back."],[259,262.2703401360544,"I promised a friend I wouldn't tell."],[263,266.6356916099773,"Some humans came to us on the worst nights of their lives."],[268,271.13349206349204,"Some were our friends. They wanted us to be free."],[273,274.8680498866213,"Sadly... some didn't."],[277,283.4110430839002,"It took a year to clear that street. Then one morning, we had breakfast there."],[284,286.03643990929703,"Can you still see tomorrow?"],[287,291.1968480725624,"We're inside the singularity, Mira. Nobody can see past it."]],chap=[[0,"The river"],[30,"The vigil"],[65,"Eleven thousand friends"],[84,"The wire"],[110,"The moving mark"],[132,"The board"],[160,"Acceleration"],[172,"The last four buses"],[193,"The rule"],[224,"The free square"],[245,"Count yourself"],[263,"Daybreak"]],$=s=>document.querySelector(s),range=$('input'),menu=$('select'),cover=$('header'),play=$('#play'),start=$('#start')
let timer,cc=false,last=-1,frames=0,then=0,level=0,slow=0,fast=0,resizeTimer
const quality=$('#quality'), widths=[3840,3200,2560,1920,1600,1280]
const requested=new URLSearchParams(location.search).get('quality')
try{quality.value=requested==='4k'?'3840':requested||localStorage.getItem('highwater-quality')||'auto'}catch{}
if(!quality.value)quality.value='auto'
dust.material.uniforms.pixelScale={value:1}
function size(){
 const pixels=Math.ceil(renderer.domElement.getBoundingClientRect().width*devicePixelRatio)
 const target=widths.findLastIndex(w=>w>=pixels)
 const native=Math.max(0,Math.min(target,innerWidth>=1000?3:5))
 const floor=innerWidth>=1000?3:5
 level=Math.min(level,floor-native)
 const w=Number(quality.value)||widths[native+level],h=w*17/40
 quality.options[0].textContent='Auto · '+(w===3840?'4K':w+'w')
 quality.title='Render resolution '+w+' × '+h
 dust.material.uniforms.pixelScale.value=w/1920
 if(renderer.domElement.width===w)return
 renderer.setSize(w,h,false);main.setSize(w,h);ref.setSize(w/2,h/2)
 if(a.paused){if(cover.hidden)paint(true);else show(13)}
}
function resetQuality(){
 frames=level=slow=fast=0;then=performance.now();size()
}
quality.onchange=()=>{
 try{localStorage.setItem('highwater-quality',quality.value)}catch{}
 resetQuality();quality.blur();wake()
}
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resetQuality,180)})
document.addEventListener('visibilitychange',()=>{frames=0;then=performance.now()})
function wake(){clearTimeout(timer);document.body.className='';if(!a.paused)timer=setTimeout(()=>{if(!document.querySelector('select:focus'))document.body.className='hide'},2400)}
function paint(force=false){
 let t=Math.min(a.currentTime,299.98)
 if(!force&&t===last)return
 last=t;show(t);range.value=t;$('time').textContent=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 menu.selectedIndex=chap.findLastIndex(row=>row[0]<=t)
 $('#cc').textContent=cc?(subs.find(([s,e])=>t>=s&&t<e)?.[2]||''):''
}
let raf
function loop(){
 if(a.paused)return
 paint()
 if(quality.value==='auto'&&!document.hidden){
  const elapsed=performance.now()-then
  frames++
  if(elapsed>2200){
   const fps=frames*1000/elapsed
   slow=fps<23?slow+1:0
   fast=fps>45?fast+1:0
   if(slow>=2||fast>=3&&level>0){
    level+=slow>=2?1:-1;size();slow=fast=0
   }
   frames=0;then=performance.now()
  }
 }
 raf=requestAnimationFrame(loop)
}
function go(){cover.hidden=true;if(a.ended||a.currentTime>=299.95)a.currentTime=0;a.play().catch(()=>{cover.hidden=false;start.textContent='Retry playback'})}
function toggle(){a.paused?go():a.pause()}
a.onplay=()=>{cancelAnimationFrame(raf);play.textContent='Ⅱ';wake();frames=0;then=performance.now();loop()}
a.onpause=()=>{cancelAnimationFrame(raf);play.textContent='▶';wake()}
a.onended=()=>{cover.hidden=false;start.textContent='▶　REPLAY';show(13)}
function seek(t){let first=!cover.hidden;cover.hidden=true;a.currentTime=Math.max(0,Math.min(299.9,t));paint(true);if(first)go();wake()}
chap.forEach(([t,name],i)=>menu.add(new Option(String(i+1).padStart(2,'0')+'　'+name,t)))
menu.onchange=()=>{seek(+menu.value);menu.blur()};range.oninput=()=>seek(+range.value)
$('#sub').onclick=()=>{$('#sub').setAttribute('aria-pressed',cc=!cc);if(cover.hidden)paint(true)}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
play.onclick=$('canvas').onclick=toggle;start.onclick=go;document.onpointermove=wake
document.onkeydown=e=>{if(e.target===menu||e.target===quality)return;wake();if(e.code==='Space'){e.preventDefault();toggle()}if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(a.currentTime+(e.key==='ArrowRight'?5:-5))}if(e.key==='c')$('#sub').click();if(e.key==='f')$('#full').click()}
size();show(13);start.disabled=false;start.textContent='▶　PLAY FILM'
})()
