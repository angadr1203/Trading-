/* ar15.nq Studio: living backdrops, complete looks, colour pad, fonts, surfaces, motion, stage view, search and widget layout.
   Settings live in App.S next to the themes, so Export, Import and Reset look cover them. */
(function () {
"use strict";
var STEL=document.getElementById("studio");var A=window.App,NQ=A.NQ,h=NQ.h,add=NQ.add,clear=NQ.clear,ST=NQ.ST,toast=A.toast,$=function(id){return document.getElementById(id)};
Object.assign(ST,{open:false,tab:"looks",undo:[],redo:[],key:"",kt:0,lock:{},tx:.5,ty:.5,mx:.5,my:.5,rip:[],hue:null,chroma:.16,harm:"near",dark:.12});
var ST_FX={scene:"silk",speed:50,power:70,grain:20,dim:22,touch:true,motion:"full",light:true,roll:true,haptic:true,sound:false};
var rm=matchMedia("(prefers-reduced-motion:reduce)");
var ST_SCENES=[["silk","Silk"],["tide","Liquidity"],["cycles","Cycles"],["sky","Session sky"],["ridge","Order flow"],["void","Event horizon"]];
var ST_SCENE_NOTE={silk:"Your theme as folded cloth. Touch it and the folds bend.",tide:"Contour lines of a moving pool. Touch adds depth where you press.",cycles:"The day, 6-hour, 90-minute and micro cycles as orbits, running on New York time.",sky:"The sun follows New York time. Night for Asia, dawn for London, day for New York.",ridge:"A field of price ridges that rises under your finger.",void:"A slow accretion disk around a dark centre."};
var ST_SURFS=[["glass","Glass"],["solid","Solid"],["line","Line"],["lit","Lit edge"],["deep","Deep"]];
var ST_SPACE=[["tight","Tight"],["normal","Normal"],["airy","Airy"]];
/* single families: [css stack, label, google query] */
var F=A.XFONTS={
  cinzel:['"Cinzel",Georgia,serif',"Cinzel","Cinzel:wght@500;600;700"],sora:['"Sora",sans-serif',"Sora","Sora:wght@400;500;600;700"],manrope:['"Manrope",sans-serif',"Manrope","Manrope:wght@400;500;600;700"],
  dmsans:['"DM Sans",sans-serif',"DM Sans","DM+Sans:wght@400;500;700"],outfit:['"Outfit",sans-serif',"Outfit","Outfit:wght@400;500;600;700"],jbmono:['"JetBrains Mono",monospace',"JetBrains Mono","JetBrains+Mono:wght@500;600;700"],plex:['"IBM Plex Mono",monospace',"IBM Plex Mono","IBM+Plex+Mono:wght@500;600;700"],
  syne:['"Syne","Sora",sans-serif',"Syne","Syne:wght@400;600;700;800"],archivo:['"Archivo",system-ui,sans-serif',"Archivo","Archivo:wght@400;500;600;700;800"],
  chakra:['"Chakra Petch",sans-serif',"Chakra Petch","Chakra+Petch:wght@400;500;600;700"],rajdhani:['"Rajdhani",sans-serif',"Rajdhani","Rajdhani:wght@400;500;600;700"],
  michroma:['"Michroma",sans-serif',"Michroma","Michroma"],marcellus:['"Marcellus",Georgia,serif',"Marcellus","Marcellus"],italiana:['"Italiana",Georgia,serif',"Italiana","Italiana"],
  fraunces:['"Fraunces",Georgia,serif',"Fraunces","Fraunces:wght@400;600;700"],bodoni:['"Bodoni Moda",Georgia,serif',"Bodoni Moda","Bodoni+Moda:wght@400;600;700"],
  instrument:['"Instrument Serif",Georgia,serif',"Instrument Serif","Instrument+Serif"],fraktur:['"UnifrakturCook",serif',"Fraktur","UnifrakturCook:wght@700"],
  spacemono:['"Space Mono",monospace',"Space Mono","Space+Mono:wght@400;700"],martian:['"Martian Mono",monospace',"Martian Mono","Martian+Mono:wght@400;600;700"]
};
/* name, theme, scene, headings, text, numbers, surface, corners, panel opacity. "" keeps the theme's own font */
var LOOKS=[
  ["Violet Hour","obsidian","silk","","","","glass",18,84],["Midnight Open","midnightink","cycles","sora","manrope","jbmono","lit",16,82],["Judas Swing","ronin","void","bodoni","dmsans","spacemono","glass",4,84],
  ["Liquidity Pool","obsidianteal","tide","archivo","archivo","martian","line",10,80],["London Fog","storm","sky","marcellus","outfit","plex","glass",18,82],["Killzone","lava","ridge","chakra","chakra","chakra","lit",6,84],
  ["Asia Range","deepspace","sky","syne","manrope","jbmono","glass",20,82],["True Open","onyx","cycles","italiana","dmsans","plex","deep",12,86],["Black Mass","noir","void","fraktur","dmsans","spacemono","solid",2,92],
  ["Order Block","platinum","ridge","michroma","outfit","jbmono","solid",8,90],["Ivory Ledger","ivory","silk","fraunces","dmsans","plex","deep",12,88],["Pine Desk","forest","tide","instrument","outfit","plex","glass",18,84],
  ["Neon Tape","cyber","ridge","michroma","rajdhani","martian","lit",4,86],["Outrun","synthwave","sky","syne","outfit","spacemono","glass",16,80],["Green Screen","matrix","tide","spacemono","plex","spacemono","line",2,88],
  ["South Beach","miami","silk","syne","dmsans","jbmono","glass",22,80],["Northern Lights","northern","sky","sora","manrope","martian","glass",20,82],["Glacier","banff","tide","outfit","outfit","plex","glass",18,82],
  ["Desert Close","desert","sky","fraunces","dmsans","plex","deep",14,86],["Royal Session","royal","cycles","cinzel","manrope","jbmono","lit",10,86],["Bordeaux Room","bordeaux","silk","bodoni","dmsans","plex","deep",12,88],
  ["Marble Floor","blackmarble","void","cinzel","outfit","plex","solid",8,92],["Rose Hour","rosegold","silk","italiana","manrope","plex","glass",22,82],["Eclipse","eclipse","void","michroma","sora","martian","lit",10,86],
  ["High Voltage","electric","ridge","chakra","rajdhani","jbmono","lit",6,84],["Tokyo Close","tokyo","ridge","chakra","outfit","jbmono","lit",8,84],["Gold Vault","gold","void","cinzel","dmsans","plex","deep",10,88],
  ["Ocean Floor","ocean","tide","outfit","manrope","jbmono","glass",18,82],["Sakura","sakura","silk","italiana","dmsans","plex","glass",22,82],["Slate Desk","slate","cycles","sora","manrope","jbmono","solid",12,92],
  ["Cloud Desk","cloud","silk","sora","manrope","jbmono","solid",16,94],["Paper","paperwhite","tide","instrument","dmsans","plex","line",6,96],["Sandstone","sand","sky","fraunces","outfit","plex","deep",14,92],
  ["Lilac","lavender","silk","syne","manrope","martian","glass",20,86]
];
function hexRgb(c){c=String(c||"").trim();var m=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);if(!m)return[120,120,140];var s=m[1];if(s.length===3)s=s[0]+s[0]+s[1]+s[1]+s[2]+s[2];return[parseInt(s.slice(0,2),16),parseInt(s.slice(2,4),16),parseInt(s.slice(4,6),16)]}
function rgbHex(a){return"#"+a.map(function(v){v=Math.max(0,Math.min(255,Math.round(v)));return(v<16?"0":"")+v.toString(16)}).join("")}
function okHex(L,C,H){
  function rgb(c){var a=c*Math.cos(H*Math.PI/180),b=c*Math.sin(H*Math.PI/180),l=Math.pow(L+.3963377774*a+.2158037573*b,3),m=Math.pow(L-.1055613458*a-.0638541728*b,3),s=Math.pow(L-.0894841775*a-1.291485548*b,3);
    return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]}
  var c=C,v=rgb(c);for(var i=0;i<24&&v.some(function(x){return x<-.001||x>1.001});i++){c*=.9;v=rgb(c)}
  return rgbHex(v.map(function(x){x=Math.max(0,Math.min(1,x));return 255*(x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055)}));
}
function okOf(hex){var v=hexRgb(hex).map(function(x){x/=255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)}),l=Math.cbrt(.4122214708*v[0]+.5363325363*v[1]+.0514459929*v[2]),m=Math.cbrt(.2119034982*v[0]+.6806995451*v[1]+.1073969566*v[2]),s=Math.cbrt(.0883024619*v[0]+.2817188376*v[1]+.6299787005*v[2]);
  var a=1.9779984951*l-2.428592205*m+.4505937099*s,b=.0259040371*l+.7827717662*m-.808675766*s;return {L:.2104542553*l+.793617785*m-.0040720468*s,C:Math.hypot(a,b),H:(Math.atan2(b,a)*180/Math.PI+360)%360}}
function stCon(a,b){function y(c){var v=hexRgb(c).map(function(x){x/=255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]}var p=y(a)+.05,q=y(b)+.05;return p>q?p/q:q/p}
function stReach(L,C,H,on,min,dir){var c=okHex(L,C,H);for(var i=0;i<40&&stCon(c,on)<min;i++){L+=dir*.02;c=okHex(L,C,H)}return c}
/* one hue in, a whole readable palette out: text at least 7:1 on panels, accent at least 4.5:1 */
function stPalette(H,C,harm,D){
  var light=D>.5,dir=light?-1:1,H2=(H+({one:0,near:38,far:180,three:120}[harm]||0))%360,H3=(H+({one:0,near:-32,far:205,three:240}[harm]||0)+360)%360;
  var bg=okHex(D,C*(light?.12:.22),H),pn=okHex(light?Math.min(.99,D+.035):D+.045,C*(light?.08:.26),H);
  var g=light?[okHex(.96,C*.14,H),okHex(.88,C*.4,H2),okHex(.78,C*.7,H3)]:[okHex(Math.max(.1,D+.03),C*.5,H),okHex(.4,C*.85,H2),okHex(.72,C,H3)];
  return {colors:{bg:bg,panel:pn,text:stReach(light?.28:.92,C*.12,H,pn,7,dir),accent:stReach(light?.52:.7,C,H,pn,4.5,dir)},grad:g};
}
/* ============ WebGL backdrops ============ */
var ST_GLSL={
silk:`vec3 scene(vec2 p,vec2 u){vec2 q=p*1.25;q+=(P-p)*exp(-5.*dot(p-P,p-P))*.5*I;
 for(float i=1.;i<5.;i++){q.x+=.62/i*sin(i*1.35*q.y+T*.32+i*1.7);q.y+=.62/i*cos(i*1.2*q.x-T*.26+i*.9);}
 float f=.5+.5*sin(q.x*1.5+q.y*1.1),b=clamp(.5+dot(p,normalize(vec2(.45,-1.)))*.62,0.,1.);
 float t=mix(b,f,.3+.3*I);float sh=pow(.5+.5*sin((q.x-q.y)*2.6+f*2.),7.);
 vec3 c=ramp(t);return Lt>.5?c-(1.-C)*sh*.22*I:c*(.72+.42*f)+C*sh*.3*I;}`,
tide:`vec3 scene(vec2 p,vec2 u){vec2 q=p*1.15+vec2(T*.03,-T*.02);float n=fbm(q+fbm(q*1.4+T*.05)*.9);n+=.36*exp(-7.*dot(p-P,p-P))*I;
 float v=n*17.,w=fwidth(v)*1.1,l=1.-smoothstep(0.,w,abs(fract(v-.5)-.5)),m=1.-smoothstep(0.,w*1.6,abs(fract(v/5.-.5)-.5)*5.);
 vec3 c=ramp(n*.95-.12);c=Lt>.5?c:c*.62;vec3 k=Lt>.5?C*.55:C;return mix(c,k,clamp(l*.26+m*.5,0.,1.)*(.35+.65*I)*smoothstep(.1,.5,n));}`,
cycles:`vec3 scene(vec2 p,vec2 u){vec3 c=ramp(.12+.3*length(p-vec2(.15,-.2)))*(Lt>.5?1.:.7);vec2 o=p-vec2(.0,.02)-P*.03*I;float r=length(o),a=fract(.25-atan(o.y,o.x)/6.2831853);
 for(int i=0;i<4;i++){float R0=.62-float(i)*.135,d=fract(Q[i]-a),e=abs(r-R0),px=1.5/min(R.x,R.y);
  float ln=smoothstep(px*2.,0.,e)*.22,tail=exp(-d*5.)*exp(-e*e*2600.),qt=step(abs(fract(a*4.+.5)-.5),.012/r)*smoothstep(.03,.0,e)*.5;
  float ha=6.2831853*(.25-Q[i]);vec2 hd=vec2(cos(ha),sin(ha))*R0;float g=exp(-dot(o-hd,o-hd)*420.);
  vec3 k=mix(C,mix(B,C,.6),float(i)/3.);if(Lt>.5)k*=.6;c=mix(c,k,clamp((ln+qt+tail*.75*(.35+.65*I)+g)*(.7+.6*Al),0.,1.));}
 return c;}`,
sky:`vec3 scene(vec2 p,vec2 u){float s=sin((D-.25)*6.2831853),hz=-.16;float day=smoothstep(-.12,.45,s),tw=exp(-s*s*9.);
 float y=p.y-hz;vec3 top=mix(A*.55,mix(A,B,.75),day),low=mix(mix(A,B,.35),mix(B,C,.6),day);vec3 c=mix(low,top,smoothstep(0.,.75,y));
 c+=C*exp(-abs(y)*7.)*(tw*.75+.12)*(.4+.6*I);vec2 sp=vec2(-cos((D-.25)*6.2831853)*.55*max(1.,R.x/R.y*.7),hz+s*.55);
 float sd=length(p-sp);c+=C*(exp(-sd*9.)*.55+smoothstep(.062,.055,sd)*.9)*step(-.12,s);
 vec2 mp=vec2(-sp.x,hz-s*.5);float md=length(p-mp);c=mix(c,mix(C,vec3(1.),.6),smoothstep(.045,.041,md)*smoothstep(.040,.046,length(p-mp-vec2(.019,.012)))*step(s,.1));
 vec2 g=floor(p*90.);float st=step(.985,hash(g))*smoothstep(.45,.0,length(fract(p*90.)-.5));c+=st*(1.-day)*(.5+.5*sin(T*1.5+hash(g+3.)*40.))*smoothstep(.02,.3,y);
 c=mix(c,mix(C,vec3(1.),.2),smoothstep(.45,.85,fbm(vec2(p.x*1.3+T*.02,p.y*5.)))*.2*I*smoothstep(0.,.2,y));
 for(float i=0.;i<4.;i++){float hh=hz-.02-i*.105+(noise(vec2(p.x*(2.6-i*.35)+i*9.+T*.012*(i+1.)+P.x*.05*(i+1.),i))-.5)*.2;float px=2./R.y;vec3 k=mix(low,A*.35,.42+i*.17);c=mix(c,k+C*.12*tw*smoothstep(.035,0.,hh-p.y),smoothstep(px,-px,p.y-hh));}
 return c;}`,
ridge:`vec3 scene(vec2 p,vec2 u){vec3 c=ramp(.05+.3*u.y)*(Lt>.5?1.:.6);float px=1.6/min(R.x,R.y);
 for(float i=0.;i<26.;i++){float k=i/25.,yb=mix(.36,-.62,k*k*.55+k*.45),z=mix(.55,1.25,k),x=p.x/z;
  float e=exp(-x*x*3.4)*.9+.1,n=noise(vec2(x*5.+i*1.7,T*.22+i*.31))*.6+noise(vec2(x*13.-i,T*.35+i))*.3;vec2 dp=vec2(p.x-P.x,yb-P.y);
  float hgt=n*n*e*.42*z*(.45+.75*I)+.09*exp(-dot(dp,dp)*26.)*I;float d=p.y-yb-hgt;
  vec3 f=ramp(.04+.16*k)*(Lt>.5?1.:.55);c=mix(c,f,smoothstep(px,-px,d));
  c=mix(c,mix(B,C,clamp(hgt*4.5+k*.3,0.,1.))*(Lt>.5?.7:1.),smoothstep(px*(1.+k),0.,abs(d))*(.3+.7*k)*.85);}
 return c;}`,
void:`vec3 scene(vec2 p,vec2 u){vec2 o=p-vec2(.12,.1)-P*.04*I;float cs=cos(-.32),sn=sin(-.32);o=mat2(cs,-sn,sn,cs)*o;float r0=length(o);
 vec3 c=ramp(.02+.12*fbm(p*2.+T*.02))*(Lt>.5?1.:.6);vec2 g=floor(p*70.);c+=step(.988,hash(g))*smoothstep(.4,0.,length(fract(p*70.)-.5))*.5*step(Lt,.5);
 vec2 q=vec2(o.x,o.y*3.1);float r=length(q),a=atan(q.y,q.x)+2.6/(r+.12)-T*.35;float n=fbm(vec2(cos(a),sin(a))*r*5.5+3.)*.65+fbm(vec2(cos(a*1.),sin(a))*r*15.)*.35;
 float disk=smoothstep(.2,.29,r)*exp(-(r-.27)*3.1)*(.35+1.35*n*n*2.)*(1.+.55*o.x/(r0+.05));vec3 k=mix(B,C,clamp(1.5-r*1.7,0.,1.));if(Lt>.5)k*=.7;
 float hole=smoothstep(.17,.155,r0),front=smoothstep(.012,-.012,o.y);float ring=exp(-pow((r0-.172)*75.,2.))*.95+exp(-abs(r0-.18)*17.)*.22;
 c=mix(c,k,clamp(disk*(1.-front)*(.5+.6*I),0.,1.));c=mix(c,mix(C,vec3(1.),.35)*(Lt>.5?.6:1.),clamp(ring*(.5+.5*I),0.,1.));c=mix(c,A*.12,hole);c=mix(c,k,clamp(disk*front*(.5+.6*I),0.,1.));return c;}`
};
var ST_HEAD=`#version 300 es
precision highp float;out vec4 O;uniform vec2 R,P;uniform float T,I,G,D,Lt,Al;uniform vec3 A,B,C;uniform vec4 Q;uniform vec3 K[4];
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 ramp(float t){t=clamp(t,0.,1.);return t<.55?mix(A,B,smoothstep(0.,1.,t/.55)):mix(B,C,smoothstep(0.,1.,(t-.55)/.45));}
`;
var ST_MAIN=`void main(){vec2 u=gl_FragCoord.xy/R,p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);float gl=0.;
 for(int i=0;i<4;i++){if(K[i].z>2.5)continue;vec2 d=p-K[i].xy;float l=length(d)+1e-4,w=exp(-pow((l-K[i].z*.55)*11.,2.))*exp(-K[i].z*1.8);p-=d/l*w*.05;gl+=w;}
 vec3 c=scene(p,u);c+=(Lt>.5?-.12:.22)*C*gl;c+=(hash(gl_FragCoord.xy+fract(T)*61.)-.5)*(.012+G*.11);O=vec4(clamp(c,0.,1.),1.);}`;
function stGL(cv){
  var g=null,pr={};
  function boot(){pr={};g=cv.getContext("webgl2",{alpha:false,antialias:false,depth:false,powerPreference:"low-power"});if(!g)return;var b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)}
  function prog(n){
    if(n in pr)return pr[n];
    function sh(t,s){var x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost())console.error("shader "+n+": "+g.getShaderInfoLog(x));return x}
    var p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,"#version 300 es\nlayout(location=0) in vec2 a;void main(){gl_Position=vec4(a,0,1);}"));g.attachShader(p,sh(g.FRAGMENT_SHADER,ST_HEAD+ST_GLSL[n]+ST_MAIN));g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS))return pr[n]=null;var u={};["R","P","T","I","G","D","Lt","Al","A","B","C","Q","K"].forEach(function(k){u[k]=g.getUniformLocation(p,k)});return pr[n]={p:p,u:u};
  }
  boot();
  cv.addEventListener("webglcontextlost",function(e){e.preventDefault()});cv.addEventListener("webglcontextrestored",function(){boot()});
  return {ok:function(){return !!g},draw:function(n,o){
    if(!g||g.isContextLost())return false;var x=prog(n);if(!x)return false;var u=x.u,c=o.cols.map(function(k){return hexRgb(k).map(function(v){return v/255})});
    g.viewport(0,0,cv.width,cv.height);g.useProgram(x.p);g.uniform2f(u.R,cv.width,cv.height);g.uniform2f(u.P,o.p[0],o.p[1]);g.uniform1f(u.T,o.t);g.uniform1f(u.I,o.i);g.uniform1f(u.G,o.g);g.uniform1f(u.D,o.d);g.uniform1f(u.Lt,o.lt?1:0);g.uniform1f(u.Al,o.al?1:0);
    g.uniform3fv(u.A,c[0]);g.uniform3fv(u.B,c[1]);g.uniform3fv(u.C,c[2]||c[1]);g.uniform4fv(u.Q,o.q);g.uniform3fv(u.K,o.k);g.drawArrays(g.TRIANGLES,0,3);return true}};
}
/* a still picture of any scene, for the studio */
function stThumb(scene,cols,light){
  var out=h("canvas",{width:200,height:124,"aria-hidden":"true"});
  requestAnimationFrame(function(){var g=out.getContext("2d"),shot=stShot(scene,cols,light,200,124);
    if(shot)g.drawImage(shot,0,0);else{var gr=g.createLinearGradient(0,0,200,124);cols.forEach(function(x,i){gr.addColorStop(i/(cols.length-1),x)});g.fillStyle=gr;g.fillRect(0,0,200,124)}});
  return out;
}
var stShotC=null,stShotG=null;
function stShot(scene,cols,light,w,hh){if(!stShotC){stShotC=document.createElement("canvas");stShotG=stGL(stShotC)}stShotC.width=w;stShotC.height=hh;var c=stCycle();
  return stShotG.draw(scene,{cols:cols,p:[.2,.1],t:scene==="void"?22:14,i:.75,g:0,d:scene==="sky"?.268:c.d,q:c.q,al:false,k:[0,0,9,0,0,9,0,0,9,0,0,9],lt:light})?stShotC:null}

/* moves the neighbours around the held widget, so the finger never loses it */
function stShift(g,w,o,after){var k=[].slice.call(g.children),a=k.indexOf(w),b=k.indexOf(o),ref=after?w:w.nextElementSibling;(after?k.slice(a+1,b+1):k.slice(b,a)).forEach(function(x){g.insertBefore(x,ref)})}
function stFlip(g,fn){var els=[].slice.call(g.children),a=els.map(function(x){return x.getBoundingClientRect()});fn();if(motion()==="off")return;els.forEach(function(x,i){var b=x.getBoundingClientRect(),dx=a[i].left-b.left,dy=a[i].top-b.top;if((dx||dy)&&x.animate)x.animate([{transform:"translate("+dx+"px,"+dy+"px)"},{transform:"none"}],{duration:240,easing:"cubic-bezier(.2,.8,.2,1)"})})}

function S(){return A.S}
function fx(){var f=Object.assign({},ST_FX),s=S().fx||{};Object.keys(f).forEach(function(k){if(typeof s[k]===typeof f[k])f[k]=s[k]});if(!ST_GLSL[f.scene])f.scene="silk";["speed","power","grain","dim"].forEach(function(k){f[k]=Math.max(0,Math.min(100,+f[k]||0))});if(["off","calm","full"].indexOf(f.motion)<0)f.motion="full";return f}
function setFx(o){S().fx=Object.assign(fx(),o)}
function motion(){return rm.matches||!S().motion?"off":fx().motion}
function live(){return S().bgStyle==="live"}
function pick(l,v){return l.some(function(x){return x[0]===v})?v:l[0][0]}
function mix(a,b,k){var x=hexRgb(a),y=hexRgb(b);return rgbHex(x.map(function(v,i){return v+(y[i]-v)*k}))}
/* three backdrop colours taken from whatever theme is active */
function ramp(t){t=t||A.theme();if(t.ramp)return t.ramp;var a=S().accent||t.acc,b=S().accent2||t.acc2;if(t.light)return [mix(t.bg2,"#ffffff",.3),mix(t.bg,a,.16),mix(t.bg,b,.34)];return [mix(t.bg,a,.07),mix(t.bg,a,.42),mix(b,t.glow3||a,.3)]}
function loadFonts(ks){ks.forEach(function(k){var f=F[k];if(!f||$("gf-"+k))return;document.head.appendChild(h("link",{id:"gf-"+k,rel:"stylesheet",href:"https://fonts.googleapis.com/css2?family="+f[2]+"&display=swap"}))})}

/* ============ backdrop loop ============ */
var main3=null,raf=0,clk=8,prev=0;
function stCycle(){var e=NQ.eff();return {d:e.sec/86400,q:NQ.CY.map(function(c){return e.since%c[2]/c[2]}),al:NQ.windows(e).some(function(w){return w.now})&&(ST.scrub!=null||NQ.market(e).open)}}
function frame(ts){raf=0;if(!live()||document.hidden)return;var f=fx(),m=motion(),gap=m==="calm"?50:33;
  if(m!=="off"&&ts-prev<gap-4){raf=requestAnimationFrame(frame);return}
  var dt=Math.min(.1,(ts-prev)/1000);prev=ts;if(m!=="off")clk+=dt*(f.speed/50)*(m==="calm"?.45:1);ST.mx+=(ST.tx-ST.mx)*.09;ST.my+=(ST.ty-ST.my)*.09;
  draw(f,m);if(m!=="off")raf=requestAnimationFrame(frame)}
function draw(f,m){var cv=$("bggl"),W=innerWidth,H=innerHeight,s=Math.min(1,Math.sqrt(420000/(W*H))),w=Math.round(W*s),hh=Math.round(H*s);if(cv.width!==w||cv.height!==hh){cv.width=w;cv.height=hh}
  var mn=Math.min(W,H),now=performance.now(),k=[];for(var i=0;i<4;i++){var r=ST.rip[i];k.push(r?r[0]:0,r?r[1]:0,r?(now-r[2])/1000:9)}var c=stCycle(),t=A.theme();
  var ok=main3.draw(f.scene,{cols:ramp(t),p:f.touch&&m!=="off"?[(ST.mx-.5)*W/mn,(.5-ST.my)*H/mn]:[.25,.1],t:clk,i:f.power/100,g:f.grain/100,d:c.d,q:c.q,al:c.al,k:k,lt:!!t.light});cv.style.display=ok?"block":"none"}
function wake(){if(!live())return;if(!main3)main3=stGL($("bggl"));if(!main3.ok()){$("bggl").style.display="none";document.body.dataset.live="0";return}if(!raf)raf=requestAnimationFrame(frame)}
NQ.wake=wake;document.addEventListener("visibilitychange",function(){if(!document.hidden)wake()});addEventListener("resize",wake);rm.addEventListener("change",function(){A.applyTheme()});
A.hooks.theme.push(function(t){
  var b=document.body,r=document.documentElement.style,s=S(),f=fx();
  b.dataset.live=live()?"1":"0";b.dataset.surf=s.glass?pick(ST_SURFS,s.surf):"solid";b.dataset.space=["tight","airy"].indexOf(s.space)>=0?s.space:"normal";b.dataset.motion=motion();b.dataset.light=t.light?"1":"0";
  r.setProperty("--pa",Math.max(30,Math.min(100,+s.panel||84))+"%");r.setProperty("--gl",Math.max(0,Math.min(100,+s.glow||0))/100);r.setProperty("--zoom",Math.max(85,Math.min(125,+s.scale||100))/100);r.setProperty("--live-o",1-f.dim/100);
  loadFonts([s.fHead,s.fBody,s.fNum]);if(live())wake();else $("bggl").style.display="none";
});
function say(k){var f=fx();if(f.haptic&&navigator.vibrate)try{navigator.vibrate(k==="big"?18:6)}catch(e){}if(!f.sound)return;try{var a=ST.ac||(ST.ac=new AudioContext()),o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.frequency.setValueAtTime(k==="big"?520:880,t);o.frequency.exponentialRampToValueAtTime(k==="big"?780:660,t+.06);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.1)}catch(e){}}
NQ.say=say;
addEventListener("pointermove",function(e){ST.tx=e.clientX/innerWidth;ST.ty=e.clientY/innerHeight;if(e.pointerType!=="mouse"||motion()==="off"||!fx().light)return;
  var c=e.target.closest&&e.target.closest(".card");if(ST.lit&&ST.lit!==c)ST.lit.style.removeProperty("--lx");ST.lit=c;if(c){var r=c.getBoundingClientRect();c.style.setProperty("--lx",(e.clientX-r.left)+"px");c.style.setProperty("--ly",(e.clientY-r.top)+"px")}},{passive:true});
addEventListener("pointerdown",function(e){ST.tx=e.clientX/innerWidth;ST.ty=e.clientY/innerHeight;if(!live()||!fx().touch)return;var W=innerWidth,H=innerHeight,m=Math.min(W,H);ST.rip.unshift([(e.clientX-W/2)/m,(H/2-e.clientY)/m,performance.now()]);ST.rip.length=Math.min(4,ST.rip.length)},{passive:true});

/* ============ widgets on Today ============ */
var NAMES={hero:"Quote and plan",next:"Next up and news",clock:"Market clock",gate:"Ready check",lesson:"Lesson of the day",brief:"Coming into the market",timeline:"Session map",kpis:"Key stats",equity:"Equity curve",week:"This week",last:"Last journal entry",lit:"LIT practice"};
var SIZE={hero:4,next:2,clock:4,gate:2,lesson:4,brief:2,timeline:6,kpis:6,equity:4,week:2,last:3,lit:3},ALL=Object.keys(NAMES);
function size(k){var v=S().wsize&&+S().wsize[k];return [2,3,4,6].indexOf(v)>=0?v:SIZE[k]}
function order(){var o=(S().widgets||[]).filter(function(k){return NAMES[k]});ALL.forEach(function(k,i){if(o.indexOf(k)<0){var p=o.indexOf(ALL[i-1]);o.splice(p<0?o.length:p+1,0,k)}});return o}
function hid(){return (S().hidden||[]).filter(function(k){return NAMES[k]})}
function refresh(){var y=scrollY;document.body.classList.add("quiet");A.route();scrollTo(0,y)}
function buildHome(main){
  var g=h("div","st-grid"),el={},H=hid();main.querySelectorAll("[data-w]").forEach(function(n){el[n.dataset.w]=n});
  order().forEach(function(k){if(!el[k]||H.indexOf(k)>=0)return;el[k].removeAttribute("data-w");el[k].classList.remove("mt","span2","spanall");g.appendChild(h("div",{"data-w":k,style:{"--w":String(size(k))}},el[k]))});
  main.querySelectorAll(":scope>.grid").forEach(function(n){n.remove()});main.appendChild(g);
  if(!g.children.length)g.appendChild(h("p","mut","Every widget is hidden. Use Arrange to bring them back."));
}
function arrange(on){ST.arr=on;if(on&&A.view!=="home"){location.hash="#home";return}refresh();if(on)toast("Drag a widget by its handle")}
function mountArr(main){
  var g=main.querySelector(".st-grid"),H=hid();g.classList.add("arr");
  g.before(h("div","st-ab",h("span",null,innerWidth>900?"Drag to move. Tap the size to change the width.":"Drag to move."),H.length?h("span","row",H.map(function(k){return h("button",{type:"button",class:"btn sm",onclick:function(){mark("arr"+k);S().hidden=H.filter(function(x){return x!==k});commit(true)}},"Add "+NAMES[k])})):null,h("button",{type:"button",class:"btn sm pri",onclick:function(){arrange(false)}},"Done")));
  [].forEach.call(g.querySelectorAll(":scope>[data-w]"),function(w){
    var k=w.dataset.w,grip=h("button",{type:"button",class:"st-grip","aria-label":"Move "+NAMES[k]+". Arrow keys move it."});grip.innerHTML=A.ICONS.grip;grip.append(NAMES[k]);
    w.appendChild(h("div","st-wb",grip,h("button",{type:"button",class:"st-w","aria-label":"Width of "+NAMES[k],onclick:function(){var o=[2,3,4,6];mark("w"+Date.now());S().wsize=Object.assign({},S().wsize);S().wsize[k]=o[(o.indexOf(size(k))+1)%4];say();commit(true)}},{2:"Third",3:"Half",4:"Two thirds",6:"Full"}[size(k)]),h("button",{type:"button","aria-label":"Hide "+NAMES[k],onclick:function(){mark("h"+k);S().hidden=H.concat(k);commit(true)}},"Hide")));
    grip.addEventListener("keydown",function(e){var d={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(!d)return;e.preventDefault();var n=d<0?w.previousElementSibling:w.nextElementSibling;if(!n)return;mark("arr");stFlip(g,function(){g.insertBefore(w,d<0?n:n.nextElementSibling)});saveOrder(g);grip.focus()});
    grip.addEventListener("pointerdown",function(e){
      e.preventDefault();try{grip.setPointerCapture(e.pointerId)}catch(x){}mark("drag"+Date.now());w.classList.add("held");say("big");var x=e.clientX,y=e.clientY,last=null,tm=setInterval(function(){if(y<90)scrollBy(0,-22);else if(y>innerHeight-150)scrollBy(0,22);chk()},32);
      function mv(v){x=v.clientX;y=v.clientY;chk()}
      function chk(){var o=null,f=g.firstElementChild,z=g.lastElementChild;document.elementsFromPoint(x,y).some(function(n){return o=n.closest(".st-grid>[data-w]")});if(!o)o=y<f.getBoundingClientRect().top?f:y>z.getBoundingClientRect().bottom?z:null;
        if(w.getAnimations().length||o&&o.getAnimations().length)return;if(!o||o===w){last=null;return}if(o===last)return;var after=w.compareDocumentPosition(o)&4,a=w.getBoundingClientRect(),b=o.getBoundingClientRect();
        /* swap only when the held widget would land under the finger, or widgets of different height swap back and forth */
        if(Math.abs(a.top-b.top)<8?(after?x<b.right-a.width:x>b.left+a.width):(after?y<b.bottom-a.height:y>b.top+a.height))return;last=o;stFlip(g,function(){stShift(g,w,o,after)});say()}
      function up(){clearInterval(tm);w.classList.remove("held");grip.removeEventListener("pointermove",mv);["pointerup","pointercancel"].forEach(function(n){grip.removeEventListener(n,up)});saveOrder(g)}
      grip.addEventListener("pointermove",mv);["pointerup","pointercancel"].forEach(function(n){grip.addEventListener(n,up)})});
  });
}
function saveOrder(g){var o=[].map.call(g.querySelectorAll(":scope>[data-w]"),function(x){return x.dataset.w});S().widgets=o.concat(order().filter(function(k){return o.indexOf(k)<0}));persist()}
function roll(el){if(!el)return;var end=el.innerHTML,m=el.querySelector(".money"),v=A.stats().net,t0=0;if(!m||!v)return;(function step(ts){if(!el.isConnected)return;if(!t0)t0=ts||performance.now();var k=Math.min(1,((ts||t0)-t0)/700);if(k<1){m.textContent=A.moneyTxt(Math.round(v*(1-Math.pow(1-k,4))));requestAnimationFrame(step)}else el.innerHTML=end})()}
A.hooks.route.push(function(v,main){
  var was=A.view;A.view=v;if(v!=="home")ST.arr=false;if(v==="home"){buildHome(main);if(ST.arr)mountArr(main);else if(was!==v&&motion()==="full"&&fx().roll)roll(main.querySelector("[data-w=kpis] .stat .v"))}
  if(was!==v)document.body.classList.remove("quiet");
  var t=main.querySelector("#stTools");if(t)[["search","Search and commands",function(){palette()}],["stage","Stage view",stage],v==="home"?["arrange","Arrange widgets",function(){arrange(!ST.arr)}]:null,["studio","Studio",openStudio]].forEach(function(x){if(!x)return;var b=h("button",{type:"button",class:"st-ib","aria-label":x[1],title:x[1],onclick:x[2]});b.innerHTML=A.ICONS[x[0]];t.appendChild(b)});
  var a=document.querySelector("#nav a.on");document.title=(a?a.title+" · ":"")+"ar15.nq";
});

/* ============ stage view ============ */
function stage(){
  if(ST.stage)return;var rings=NQ.rings(),hd=h("h2"),sub=h("p"),lock=null,row=h("div","st-sr");ST.scrub=null;
  var el=h("div",{class:"st-stage",role:"dialog","aria-modal":"true","aria-label":"Stage view"},h("div","st-sb",rings.el,h("div",null,hd,sub,row)),h("button",{type:"button",class:"btn",onclick:shut},"Close stage")),
      cells=NQ.HT.concat(NQ.CY).map(function(c){var b=h("b");row.appendChild(h("span",null,c[1],b));return b});
  function shut(){clearInterval(tm);el.remove();ST.stage=null;document.body.classList.remove("staged");if(lock)lock.release().catch(function(){});removeEventListener("keydown",key,true);if(document.fullscreenElement)document.exitFullscreen().catch(function(){})}
  function key(e){if(e.key==="Escape"){e.stopPropagation();shut()}}
  function paint(){var e=NQ.et(),open=NQ.market(e).open,W=open?NQ.windows(e):[],n=W.filter(function(w){return w.now})[0],nx=W.filter(function(w){return !w.now&&!w.past})[0];rings.paint(e,open);el.classList.toggle("hot",!!n);
    hd.textContent=n?(n.all?"All three in Q"+n.q:"90-minute and micro in Q"+n.q):nx?NQ.dur(nx.start-e.since):open?"No more windows today":"Market closed";
    sub.textContent=n?(n.all?NQ.dur(n.ne-e.since)+" left with nano":e.since<n.ns?"Nano joins in "+NQ.dur(n.ns-e.since):NQ.dur(n.end-e.since)+" left, nano has moved on"):nx?"until 90-minute and micro meet in Q"+nx.q+", "+NQ.hm(NQ.clockAt(nx.start))+" ET":"Windows start again after the 6:00pm ET open";
    NQ.HT.concat(NQ.CY).forEach(function(c,i){var q=i<3?NQ.high(c[0],e).q:open?NQ.quarter(e.since,c).q:-1;cells[i].textContent=q<0?"–":"Q"+(q+1)})}
  document.body.appendChild(el);document.body.classList.add("staged");ST.stage=el;paint();var tm=setInterval(paint,1000);addEventListener("keydown",key,true);el.querySelector("button").focus();say("big");
  if(el.requestFullscreen)el.requestFullscreen().catch(function(){});if(navigator.wakeLock)navigator.wakeLock.request("screen").then(function(l){lock=l;if(!ST.stage)l.release()},function(){});
}

/* ============ search: pages, actions, looks, themes, lessons, notes, journal days ============ */
function palette(menu){
  if(ST.pal)return;var i=0,list=[],inp=h("input",{type:"text",id:"stQ",placeholder:"Page, look, note or date","aria-label":"Search and commands",autocomplete:"off",role:"combobox","aria-expanded":"true","aria-controls":"stPl"}),ul=h("div",{class:"st-pl",id:"stPl",role:"listbox"}),
  to=function(x){return function(){location.hash=x}},look=function(fn){return function(){mark("p"+Date.now());fn();commit()}};
  var pages=A.NAV.filter(Boolean).map(function(n){return [n[1],"Page",to("#"+n[0]),n[0]]}),acts=[["Studio","Action",openStudio],["Stage view","Action",stage],["Arrange Today","Action",function(){arrange(true)}],["Sync Notion","Action",function(){A.triggerSync()}],["Hide or show amounts","Action",function(){S().privacy=!S().privacy;commit()}],["Surprise me with a look","Look",look(shuffle)],["Undo look change","Look",function(){undo(1)}],["PO3 trainer","Page",to("#learn/trainer")],["Lesson library","Page",to("#learn/library")]];
  var all=pages.concat(acts,LOOKS.map(function(l){return [l[0],"Look",look(function(){setLook(l)})]}),(S().myLooks||[]).map(function(l){return [l.name,"My look",look(function(){restore(l.set)})]}),Object.keys(A.THEMES).map(function(k){return [A.THEMES[k].name,"Theme",look(function(){setTheme(k)})]}),
    NQ.lessons.map(function(l){return [l[2],l[1]+" lesson",to("#learn/library/"+l[0])]}),(A.RAW.notes||[]).map(function(n){return [n.title,"Note",to("#lit/"+n.id)]}));
  function find(){var q=inp.value.trim().toLowerCase();if(!q){list=pages.concat(acts);i=0;return paint()}
    var w=q.split(/\s+/),r=all.filter(function(a){var t=(a[0]+" "+a[1]).toLowerCase();return w.every(function(x){return t.indexOf(x)>=0})}).slice(0,12);
    A.J.slice().reverse().filter(function(e){var t=(A.fmtDate(e.date,{weekday:"long",month:"long",day:"numeric",year:"numeric"})+" "+e.date+" "+A.fmtDate(e.date)+" "+e.title+" "+(e.model||"")+" "+e.text).toLowerCase();return w.every(function(x){return t.indexOf(x)>=0})}).slice(0,8).forEach(function(e){r.push([A.fmtDate(e.date,{month:"short",day:"numeric",year:"numeric"})+", "+(S().privacy?A.RES_LABEL[e.res]:e.title),"Journal",function(){A.openDay(e.date)}])});list=r;i=0;paint()}
  function paint(){clear(ul);if(!list.length)ul.appendChild(h("p","mut","Nothing matches. Try a page, a look, a word from your journal, or a date like Dec 2."));list.forEach(function(a,n){ul.appendChild(h("button",{type:"button",role:"option",id:"stO"+n,"aria-selected":n===i?"true":"false",class:n===i?"on":"",onclick:function(){run(n)}},h("span",null,a[0]),h("em",null,a[1])))});inp.setAttribute("aria-activedescendant",list.length?"stO"+i:"");if(i&&ul.children[i])ul.children[i].scrollIntoView({block:"nearest"})}
  function shut(){el.remove();ST.pal=null}function run(n){var a=list[n];if(!a)return;shut();say();a[2]()}
  var el=h("div",{class:"st-pal",role:"dialog","aria-modal":"true","aria-label":"Search and commands",onclick:function(e){if(e.target===el)shut()}},h("div",null,h("div","st-pi",inp,h("button",{type:"button",class:"btn sm",onclick:shut},"Close")),ul));
  inp.addEventListener("input",find);el.addEventListener("keydown",function(e){if(e.key==="Escape"){e.stopPropagation();shut()}else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();i=(i+(e.key==="ArrowDown"?1:-1)+list.length)%(list.length||1);paint()}else if(e.key==="Enter"&&e.target===inp){e.preventDefault();run(i)}});
  document.body.appendChild(el);ST.pal=el;find();if(!menu)inp.focus();
}
NQ.palette=palette;
document.addEventListener("keydown",function(e){var k=e.key.toLowerCase();if((e.metaKey||e.ctrlKey)&&k==="k"){e.preventDefault();if(!ST.stage)palette()}
  if(ST.open&&(e.metaKey||e.ctrlKey)&&k==="z"&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();undo(e.shiftKey?-1:1)}if(ST.open&&e.key==="Escape"&&!ST.pal&&!ST.stage)closeStudio()});

/* ============ history and saving ============ */
var LOOK=["theme","themeDaily","font","accent","accent2","bgStyle","bgImage","bgDim","radius","blur","glass","fHead","fBody","fNum","fx","surf","space","panel","glow","scale","custom","lines","bw","shadowK","hWeight","hTrack","width","compactNav"],LAY=["widgets","hidden","wsize"];
function copy(o){return o&&typeof o==="object"?JSON.parse(JSON.stringify(o)):o}
function snap(keys){var o={};keys.forEach(function(k){o[k]=k==="themeDaily"?!!S()[k]:copy(S()[k]===undefined?null:S()[k])});return o}
/* only known keys of the right type get in, so a pasted code cannot inject anything */
var HEX=/^#[0-9a-f]{6}$/i;
function restore(o){if(!o||typeof o!=="object")return;var d=A.DEFAULTS;LOOK.concat(LAY).forEach(function(k){if(!(k in o))return;var v=o[k];
  if(k==="custom"){if(v===null){S().custom=null;return}if(!v||typeof v!=="object")return;var c={},n=0;["bg","bg2","acc","acc2","glow3","ink","mut","dim","accInk","line","win","loss","be","warn","info"].forEach(function(x){if(HEX.test(v[x])){c[x]=v[x];n++}});if(!n)return;
    if(Array.isArray(v.ramp)&&v.ramp.length===3&&v.ramp.every(function(x){return HEX.test(x)}))c.ramp=v.ramp;if("light" in v)c.light=!!v.light;
    if(c.ramp&&c.bg&&c.bg2)wrap(c);else if(typeof v.grad==="string"&&/^(linear|radial)-gradient\([^;{}"\\]*\)$/.test(v.grad))c.grad=v.grad;S().custom=c;return}
  if(k==="themeDaily"){S().themeDaily=!!v;return}if(k==="theme"&&!A.THEMES[v])return;if((k==="accent"||k==="accent2")&&v&&!HEX.test(v))return;if(/^f(Head|Body|Num)$/.test(k)&&v&&!F[v])return;if(k==="font"&&v&&!A.FONTS[v])return;
  if(k==="bgStyle"&&["live","aurora","mesh","solid","image"].indexOf(v)<0)return;if(k==="bgImage"&&(typeof v!=="string"||/["\\\n]/.test(v)))return;
  if(typeof v!==typeof d[k]||Array.isArray(v)!==Array.isArray(d[k])||(typeof v==="number"&&!isFinite(v)))return;if(k==="radius")v=Math.max(0,Math.min(30,v));if(k==="blur")v=Math.max(0,Math.min(40,v));if(k==="bgDim")v=Math.max(0,Math.min(1,v));S()[k]=copy(v)})}
function wrap(c){c.grad=c.light?"linear-gradient(135deg, "+c.bg+" 0%, "+c.bg2+" 55%, "+c.bg+" 100%)":"radial-gradient(ellipse at 15% -5%, "+c.ramp[1]+" 0%, "+c.bg+" 58%)";return c}
function persist(){try{A.save()}catch(e){toast("This browser's storage is full. Use a smaller background picture.")}}
function mark(key){var n=Date.now();if(key===ST.key&&n-ST.kt<900){ST.kt=n;return}ST.key=key;ST.kt=n;ST.undo.push(snap(LOOK.concat(LAY)));if(ST.undo.length>60)ST.undo.shift();ST.redo=[]}
function undo(d){var a=d>0?ST.undo:ST.redo,b=d>0?ST.redo:ST.undo;if(!a.length){toast(d>0?"Nothing to undo":"Nothing to redo");return}var lay=JSON.stringify(snap(LAY));b.push(snap(LOOK.concat(LAY)));restore(a.pop());ST.key="";ST.hue=null;commit(JSON.stringify(snap(LAY))!==lay)}
function commit(layout){A.applyTheme();persist();if(layout&&A.view==="home")refresh();if(ST.open)build()}
function forLook(o){o=Object.assign({},o);if(/^data:/.test(o.bgImage||"")&&!/^data:image\/svg/.test(o.bgImage))delete o.bgImage;return o}

/* ============ looks ============ */
function setTheme(k){S().theme=k;S().themeDaily=false;S().accent="";S().accent2="";S().custom=null;ST.hue=null}
function setLook(l){var L=ST.lock,s=S();if(!L.colour)setTheme(l[1]);if(!L.backdrop){s.bgStyle="live";setFx({scene:l[2]})}if(!L.type){s.fHead=l[3];s.fBody=l[4];s.fNum=l[5];s.font=""}if(!L.surface){s.glass=true;s.surf=l[6];s.radius=l[7];s.panel=l[8]}}
function isLook(l){var s=S();return live()&&A.themeKey()===l[1]&&!s.custom&&!s.accent&&fx().scene===l[2]&&s.fHead===l[3]&&s.surf===l[6]}
function gen(){var p=stPalette(ST.hue,ST.chroma,ST.harm,ST.dark),c=p.colors,lt=ST.dark>.5,dir=lt?-1:1,H2=(ST.hue+({one:0,near:38,far:180,three:120}[ST.harm]||0))%360,s=S();
  s.custom=wrap({bg:c.bg,bg2:c.panel,acc:c.accent,acc2:stReach(lt?.46:.82,ST.chroma*.8,H2,c.panel,4.5,dir),glow3:p.grad[2],ink:c.text,mut:stReach(lt?.46:.68,ST.chroma*.25,ST.hue,c.panel,4.8,dir),dim:stReach(lt?.58:.54,ST.chroma*.25,ST.hue,c.panel,3.2,dir),accInk:stCon("#ffffff",c.accent)>stCon("#0b0a10",c.accent)?"#ffffff":"#0b0a10",ramp:p.grad,light:lt});s.accent="";s.accent2="";s.themeDaily=false}
function sync(){var t=A.theme(),a=okOf(S().accent||t.acc),b=okOf(t.bg).L;ST.hue=a.H;ST.chroma=Math.max(.02,Math.min(.24,a.C));ST.dark=t.light?Math.max(.82,Math.min(.97,b)):Math.max(.06,Math.min(.3,b))}
function shuffle(){var r=function(a){return a[Math.floor(Math.random()*a.length)]},L=ST.lock,s=S();setLook(r(LOOKS));
  if(!L.colour){if(Math.random()<.5)setTheme(r(Object.keys(A.THEMES)));else{ST.hue=Math.random()*360;ST.chroma=.09+Math.random()*.13;ST.harm=r(["one","near","far","three"]);ST.dark=Math.random()<.85?.09+Math.random()*.07:.95;gen()}}
  if(!L.type){var t=r(LOOKS);s.fHead=t[3];s.fBody=t[4];s.fNum=t[5]}if(!L.backdrop)setFx({scene:r(ST_SCENES)[0]});if(!L.surface){s.surf=r(ST_SURFS)[0];s.radius=r([4,6,10,14,20,26])}}
function toCode(){return "AR1:"+btoa(unescape(encodeURIComponent(JSON.stringify(forLook(snap(LOOK.filter(function(k){return k!=="bgImage"})))))))}
function fromCode(t){try{var o=JSON.parse(decodeURIComponent(escape(atob(String(t).trim().replace(/^AR1:/,"")))));return o&&typeof o==="object"&&!Array.isArray(o)?o:null}catch(e){return null}}

/* ============ studio panel ============ */
var TABS=[["looks","Looks"],["colour","Colour"],["tune","Fine-tune"],["backdrop","Backdrop"],["type","Type"],["surface","Surface"],["motion","Motion"],["layout","Layout"]];
function openStudio(){if(A.view!=="studio"||!ST.open){location.hash="#studio";return}build()}
A.VIEWS.studio=function(main){
  if(ST.arr)arrange(false);
  main.innerHTML=A.topbar("Studio","Make it yours. Every change shows across the whole dashboard straight away, with undo.")+'<div class="st-pagegrid"><div id="stHost"></div><div class="st-prev" id="stPrev"></div></div>';
  A.wireTopbar(main);STEL.classList.add("st-page");main.querySelector("#stHost").appendChild(STEL);ST.open=true;loadFonts(Object.keys(F));build();preview(main.querySelector("#stPrev"));
};
A.hooks.route.push(function(v){if(v!=="studio"){ST.back=location.hash||"#home";if(ST.open){ST.open=false;STEL.hidden=true;STEL.classList.remove("st-page");document.body.appendChild(STEL)}}});
/* a sample of every kind of panel, so a change can be judged before leaving the Studio */
function preview(el){
  if(!el)return;var s=A.stats(),c=s.curve.length>1?s.curve.slice(-60):[{date:"2026-01-02",v:0,p:0},{date:"2026-01-05",v:420,p:420},{date:"2026-01-06",v:180,p:-240},{date:"2026-01-07",v:760,p:580},{date:"2026-01-08",v:1210,p:450}];
  el.innerHTML='<div class="kicker" style="margin-bottom:10px">Preview</div>'+
   '<div class="grid g2" style="gap:12px"><div class="card stat"><div class="l">Net P&L</div><div class="v win">'+A.money(s.net||1210,{dec:0})+'</div><div class="s">all time</div></div><div class="card stat"><div class="l">Win rate</div><div class="v">'+A.pct(s.winRate||.58)+'</div><div class="s">'+(s.wins||14)+'W · '+(s.losses||10)+'L</div></div></div>'+
   '<div class="card" style="margin-top:12px"><h3>Equity curve</h3>'+A.areaChart(c,{h:170,w:520})+'</div>'+
   '<div class="card" style="margin-top:12px"><h3>Today <span class="r">ET</span></h3><p style="margin:0 0 10px">Wait for the sweep, then the 10am candle. <span class="mut">Muted text looks like this.</span></p>'+
   '<div class="chips" style="margin-bottom:12px"><span class="chip win">Win</span><span class="chip loss">Loss</span><span class="chip">Breakeven</span><span class="chip warn">Red folder</span><span class="chip info">Note</span><span class="chip acc">PO3</span></div>'+
   '<div class="row"><button class="btn primary">Primary</button><button class="btn">Button</button><button class="btn ghost">Ghost</button></div></div>'+
   '<div class="card" style="margin-top:12px"><table class="tbl"><thead><tr><th>Day</th><th class="r">Net</th></tr></thead><tbody><tr><td>Mon</td><td class="r num win">'+A.money(420)+'</td></tr><tr><td>Tue</td><td class="r num loss">'+A.money(-240)+'</td></tr><tr><td>Wed</td><td class="r num win">'+A.money(580)+'</td></tr></tbody></table></div>';
  A.bindTips(el);
}
function closeStudio(){location.hash=ST.back&&ST.back!=="#studio"?ST.back:"#home"}
NQ.openStudio=openStudio;
function build(){
  if(ST.hue==null)sync();var d=STEL,bd=d.querySelector(".st-body"),keep=bd&&ST.shown===ST.tab?bd.scrollTop:0,keepT=(d.querySelector(".st-tabs")||{}).scrollLeft||0,s=S(),f=fx();clear(d);d.hidden=false;ST.shown=ST.tab;
  var cmp=h("button",{type:"button",class:"btn sm",disabled:!ST.undo.length},"Hold to compare"),ub=h("button",{type:"button",class:"btn sm",disabled:!ST.undo.length,onclick:function(){undo(1)}},"Undo"),rb=h("button",{type:"button",class:"btn sm",disabled:!ST.redo.length,onclick:function(){undo(-1)}},"Redo");
  function ca(e){if(ST.cmp||!ST.undo.length)return;e.preventDefault();ST.cmp=snap(LOOK);var o=ST.undo[0],k={};LOOK.forEach(function(x){k[x]=o[x]});restore(k);A.applyTheme()}function cz(){if(!ST.cmp)return;restore(ST.cmp);ST.cmp=null;A.applyTheme()}
  cmp.addEventListener("pointerdown",ca);["pointerup","pointerleave","pointercancel","blur"].forEach(function(n){cmp.addEventListener(n,cz)});cmp.addEventListener("keydown",function(e){if(e.key===" "||e.key==="Enter")ca(e)});cmp.addEventListener("keyup",cz);
  var grab=h("div",{class:"st-grab","aria-hidden":"true"});grab.addEventListener("pointerdown",function(e){try{grab.setPointerCapture(e.pointerId)}catch(x){}function m(v){d.style.setProperty("--sh",Math.max(180,Math.min(innerHeight*.88,innerHeight-v.clientY))+"px")}grab.addEventListener("pointermove",m);function u(){grab.removeEventListener("pointermove",m);if(parseFloat(d.style.getPropertyValue("--sh"))<200){d.style.removeProperty("--sh");closeStudio()}}grab.addEventListener("pointerup",u,{once:true});grab.addEventListener("pointercancel",u,{once:true})});
  d.append(grab,h("div","st-head",h("h2",null,"Studio"),ub,rb,cmp,h("button",{type:"button",class:"btn sm primary",onclick:closeStudio},"Done")),h("div",{class:"st-tabs",role:"tablist"},TABS.map(function(t){return h("button",{type:"button",role:"tab","aria-selected":ST.tab===t[0]?"true":"false",class:ST.tab===t[0]?"on":"",onclick:function(){ST.tab=t[0];build()}},t[1])})));
  bd=h("div","st-body");d.appendChild(bd);d.querySelector(".st-tabs").scrollLeft=keepT;
  function P(){for(var i=0;i<arguments.length;i++)add(bd,arguments[i])}
  function H(t,n){P(h("h3",null,t));if(n)P(h("p","note",n))}
  function act(key,fn,big){return function(v){mark(key+Date.now());fn(v);say(big?"big":"");commit()}}
  function seg(l,val,fn,lab){return h("div",{class:"st-seg",role:"group","aria-label":lab},l.map(function(o){return h("button",{type:"button",class:o[0]===val?"on":"","aria-pressed":o[0]===val?"true":"false",onclick:function(){fn(o[0])}},o[1])}))}
  function slide(lab,val,mn,mx,unit,fn){var out=h("b",null,Math.round(val)+unit),i=h("input",{type:"range",min:mn,max:mx,value:String(val),"aria-label":lab});i.addEventListener("input",function(){mark("s-"+lab);ub.disabled=cmp.disabled=false;out.textContent=i.value+unit;fn(+i.value);A.applyTheme()});i.addEventListener("change",persist);return h("label","st-sl",h("span",null,lab),out,i)}
  function tog(lab,note,val,fn){return h("label","st-tg",h("span",null,lab,note?h("small",null,note):null),h("input",{type:"checkbox",role:"switch",checked:!!val,onchange:function(e){fn(e.target.checked)}}))}
  function K(k){return function(v){S()[k]=v}}function X(k){return function(v){var o={};o[k]=v;setFx(o)}}
  function pic(scene,cols,lt,label,on,fn,font){return h("button",{type:"button",class:on?"on":"","aria-pressed":on?"true":"false",onclick:fn},stThumb(scene,cols,lt),h("span",{style:{fontFamily:font||null,color:lt?"#1d1a16":"#fff",textShadow:lt?"none":null}},label))}
  var T=A.theme();
  if(ST.tab==="looks"){
    P(h("div","row",h("button",{type:"button",class:"btn primary",onclick:act("sh",shuffle,1)},"Shuffle"),h("span","note","Tap to lock before you shuffle")),h("div","st-seg wrap",["colour","backdrop","type","surface"].map(function(k){return h("button",{type:"button",class:ST.lock[k]?"on":"","aria-pressed":ST.lock[k]?"true":"false",onclick:function(){ST.lock[k]=!ST.lock[k];build()}},k)})));
    P(h("div","st-looks",LOOKS.map(function(l){var t=A.THEMES[l[1]],fp=A.FONTS[t.font]||A.FONTS.grotesk;return pic(l[2],rampOf(t),!!t.light,l[0],isLook(l),act("lk",function(){setLook(l)},1),l[3]?F[l[3]][0]:fp.display)})));
    P(h("div","row",h("button",{type:"button",class:"btn",onclick:act("sx",function(){var L=ST.lock;ST.lock={};shuffle();ST.hue=Math.random()*360;ST.chroma=.06+Math.random()*.18;ST.harm=["one","near","far","three"][Math.random()*4|0];if(Math.random()<.5)gen();ST.lock=L},1)},"Surprise me"),h("span","note",LOOKS.length+" looks")));
    P(tog("New look every morning","Picks from these looks and your saved ones, once a day",s.lookDaily,act("ld",function(v){S().lookDaily=v;S().lookDay=v?new Date().toISOString().slice(0,10):""})));
    H("My looks");var nm=h("input",{type:"text",id:"stName",placeholder:"Name this look",maxlength:"30","aria-label":"Look name"});
    P(h("div",{class:"row",style:{flexWrap:"nowrap"}},nm,h("button",{type:"button",class:"btn",onclick:function(){var n=nm.value.trim();if(!n){toast("Name the look first");nm.focus();return}s.myLooks=(s.myLooks||[]).concat({id:"l"+Date.now(),name:n,set:forLook(snap(LOOK))});persist();build();toast("Look saved")}},"Save")));
    (s.myLooks||[]).forEach(function(L){P(h("div","st-my",h("button",{type:"button",class:"btn",onclick:act("my",function(){restore(L.set);ST.hue=null},1)},L.name),h("button",{type:"button",class:"btn","aria-label":"Delete look "+L.name,onclick:function(e){if(!e.target.dataset.arm){e.target.dataset.arm=1;e.target.textContent="Delete?";return}S().myLooks=S().myLooks.filter(function(x){return x.id!==L.id});persist();build()}},"Delete")))});
    var code=h("textarea",{id:"stCode",rows:"2",placeholder:"Paste a look code","aria-label":"Look code"});H("Look code","Themes are saved separately on each device. Copy the code on your Mac and paste it on your phone to match.");
    P(code,h("div","row",h("button",{type:"button",class:"btn sm",onclick:function(){code.value=toCode();code.select();if(navigator.clipboard)navigator.clipboard.writeText(code.value).then(function(){toast("Code copied")},function(){})}},"Copy my code"),h("button",{type:"button",class:"btn sm",onclick:function(){var o=fromCode(code.value);if(!o){toast("That isn't a look code");return}act("code",function(){restore(o);ST.hue=null})()}},"Use this code")));
  }
  if(ST.tab==="colour"){
    var pad=h("canvas",{class:"st-pad",width:320,height:180,tabindex:"0",role:"slider","aria-label":"Accent colour. Left and right change hue, up and down change strength.","aria-valuenow":Math.round(ST.hue),"aria-valuemin":"0","aria-valuemax":"360"}),sw=h("div","st-sw"),con=h("p","note");
    var paintPad=function(){var g=pad.getContext("2d"),o=document.createElement("canvas");o.width=48;o.height=16;var og=o.getContext("2d");for(var x=0;x<48;x++)for(var y=0;y<16;y++){og.fillStyle=okHex(ST.dark>.5?.58:.72,.24*(1-(y+.5)/16)+.015,(x+.5)/48*360);og.fillRect(x,y,1,1)}g.imageSmoothingQuality="high";g.drawImage(o,.5,.5,47,15,0,0,320,180);g.beginPath();g.arc(ST.hue/360*320,(1-(ST.chroma-.015)/.24)*180,9,0,7);g.lineWidth=5;g.strokeStyle="#0008";g.stroke();g.lineWidth=3;g.strokeStyle="#fff";g.stroke();
      var t=A.theme();clear(sw);[["Background",t.bg],["Panel",t.bg2],["Accent",S().accent||t.acc],["Second accent",S().accent2||t.acc2],["Text",t.ink]].concat(ramp(t).map(function(c,i){return ["Backdrop "+(i+1),c]})).forEach(function(c){sw.appendChild(h("i",{title:c[0]+" "+c[1],style:{background:c[1]}}))});con.textContent="Text contrast "+stCon(t.ink,t.bg2).toFixed(1)+" to 1, accent "+stCon(S().accent||t.acc,t.bg2).toFixed(1)+" to 1."},
    regen=function(){gen();A.applyTheme();paintPad()},pt=function(e){var r=pad.getBoundingClientRect();ST.hue=Math.max(0,Math.min(359.9,(e.clientX-r.left)/r.width*360));ST.chroma=.015+.24*(1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)));regen()};
    pad.addEventListener("pointerdown",function(e){e.preventDefault();mark("pad"+Date.now());try{pad.setPointerCapture(e.pointerId)}catch(x){}pt(e);pad.addEventListener("pointermove",pt);var end=function(){pad.removeEventListener("pointermove",pt);["pointerup","pointercancel"].forEach(function(n){pad.removeEventListener(n,end)});commit()};["pointerup","pointercancel"].forEach(function(n){pad.addEventListener(n,end)})});
    pad.addEventListener("keydown",function(e){var k={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,.01],ArrowDown:[0,-.01]}[e.key];if(!k)return;e.preventDefault();mark("pad");ub.disabled=cmp.disabled=false;ST.hue=(ST.hue+k[0]+360)%360;ST.chroma=Math.max(.015,Math.min(.255,ST.chroma+k[1]));regen();persist()});
    P(h("p","note","Drag to one colour. The whole palette follows and stays readable."),pad,sw,con);paintPad();
    P(seg([["one","One hue"],["near","Neighbours"],["far","Opposites"],["three","Triad"]],ST.harm,act("harm",function(v){ST.harm=v;gen()}),"Harmony"),seg([["d","Dark"],["l","Light"]],ST.dark>.5?"l":"d",act("dl",function(v){ST.dark=v==="l"?.95:.12;gen()}),"Dark or light"),
      slide("Depth",Math.round((ST.dark>.5?(ST.dark-.82)/.16:(.3-ST.dark)/.26)*100),0,100,"%",function(v){ST.dark=ST.dark>.5?.82+v/100*.16:.3-v/100*.26;gen();paintPad()}),
      h("label","btn","Take colours from a picture",h("input",{type:"file",accept:"image/*",hidden:true,onchange:function(e){if(e.target.files[0])fromPic(e.target.files[0])}})));
    P(h("button",{type:"button",class:"btn",onclick:act("rnd",function(){ST.hue=Math.random()*360;ST.chroma=.06+Math.random()*.18;ST.harm=["one","near","far","three"][Math.random()*4|0];gen()},1)},"Random palette"));
  }
  if(ST.tab==="tune"){
    var T2=A.theme(),cs=getComputedStyle(document.documentElement),hx=function(v){v=String(v||"").trim();return /^#[0-9a-f]{6}$/i.test(v)?v:/^#[0-9a-f]{3}$/i.test(v)?rgbHex(hexRgb(v)):null};
    H("Every colour","Set any colour by hand. Text contrast is checked against the panels.");
    var grid=h("div","st-cols");
    [["bg","Background"],["bg2","Panels"],["ink","Text"],["mut","Muted text"],["acc","Accent"],["acc2","Second accent"],["glow3","Glow"],["line","Lines"],["win","Profit"],["loss","Loss"],["be","Breakeven"],["warn","Warning"],["info","Info"]].forEach(function(x){
      var k=x[0],cur=hx(k==="acc"?(s.accent||T2.acc):k==="acc2"?(s.accent2||T2.acc2):T2[k])||hx(cs.getPropertyValue("--"+k))||(T2.light?"#0f172a":"#ffffff"),
        tag=h("small",null,(k==="ink"||k==="mut")?cur+" · "+stCon(cur,T2.bg2).toFixed(1)+":1":cur),inp=h("input",{type:"color",value:cur,"aria-label":x[1]});
      inp.addEventListener("input",function(){mark("tn-"+k);ub.disabled=cmp.disabled=false;setTok(k,inp.value);tag.textContent=inp.value;A.applyTheme()});inp.addEventListener("change",function(){persist();build()});
      grid.appendChild(h("label","st-col",inp,h("span",null,x[1],tag)));
    });
    P(grid,h("button",{type:"button",class:"btn",onclick:act("tr",function(){S().custom=null;S().accent=S().accent2="";ST.hue=null},1)},"Reset colours to the look"));
    H("Lines and depth");P(slide("Line strength",s.lines==null?50:s.lines,0,100,"%",K("lines")),slide("Border width",s.bw==null?1:s.bw,0,3,"px",K("bw")),slide("Shadow depth",s.shadowK==null?50:s.shadowK,0,100,"%",K("shadowK")));
  }
  if(ST.tab==="backdrop"){
    P(h("div","st-looks",ST_SCENES.map(function(x){return pic(x[0],ramp(T),!!T.light,x[1],live()&&f.scene===x[0],act("sc",function(){S().bgStyle="live";setFx({scene:x[0]})},1))})));
    if(live())P(h("p","note",ST_SCENE_NOTE[f.scene]),slide("Speed",f.speed,0,100,"%",X("speed")),slide("Strength",f.power,0,100,"%",X("power")),slide("Darken",f.dim,0,90,"%",X("dim")),slide("Grain",f.grain,0,100,"%",X("grain")),tog("Reacts to touch","Bends toward your finger or mouse and ripples on tap",f.touch,act("t",X("touch"))));
    H("Your picture","Any photo or chart screenshot. It is resized to fit and saved on this device.");
    P(h("label","btn","Choose a picture",h("input",{type:"file",accept:"image/*",hidden:true,onchange:function(e){if(e.target.files[0])picBg(e.target.files[0])}})));
    if(A.BG_PRESETS)P(h("p","note","Or one of these"),h("div","st-pals",A.BG_PRESETS.map(function(p){return h("button",{type:"button",title:p.n,"aria-label":p.n,style:{background:p.css},onclick:act("bgp",function(){S().bgImage=A.svgBg(p);S().bgStyle="image"},1)})})));
    H("Other backdrops");P(seg([["aurora","Aurora"],["mesh","Mesh"],["solid","Plain"],["image","My picture"]],s.bgStyle,act("bg",function(v){S().bgStyle=v}),"Other backdrops"));if(s.bgStyle==="image")P(s.bgImage?slide("Picture dim",Math.round(s.bgDim*100),0,95,"%",function(v){S().bgDim=v/100}):null);
  }
  if(ST.tab==="type"){
    [["fHead","Headings","Dashboard"],["fBody","Text","Wait for the sweep"],["fNum","Numbers","+1,234.50"]].forEach(function(x){H(x[1]);P(h("div","st-fonts",[""].concat(Object.keys(F)).map(function(k){return h("button",{type:"button",class:(s[x[0]]||"")===k?"on":"","aria-pressed":(s[x[0]]||"")===k?"true":"false",onclick:act(x[0],function(){S()[x[0]]=k})},h("b",{style:{fontFamily:k?F[k][0]:null}},x[2]),h("span",null,k?F[k][1]:"From the theme"))})))});
    P(slide("Size of everything",s.scale||100,85,125,"%",K("scale")));
    H("Headings");P(seg([["400","Light"],["500","Regular"],["600","Semibold"],["700","Bold"],["800","Heavy"]],String(s.hWeight||700),act("hw",function(v){S().hWeight=+v}),"Heading weight"),slide("Letter spacing",s.hTrack==null?0:s.hTrack,-6,12,"",K("hTrack")));
  }
  if(ST.tab==="surface"){
    P(h("div","st-surfs",ST_SURFS.map(function(x){return h("button",{type:"button",class:s.glass&&s.surf===x[0]?"on":"",onclick:act("sf",function(){S().surf=x[0];S().glass=true})},h("i",{"data-s":x[0]}),x[1])})),slide("Corners",s.radius,0,30,"px",K("radius")),slide("Panel opacity",s.panel,30,100,"%",K("panel")),slide("Glow",s.glow,0,100,"%",K("glow")));
    if(!live())P(slide("Glass blur",s.blur,0,40,"px",K("blur")));H("Spacing");P(seg(ST_SPACE,s.space,act("sp",K("space")),"Spacing"));
  }
  if(ST.tab==="motion"){
    if(rm.matches)P(h("p","note","Your device asks for reduced motion, so everything stays still whatever you pick here."));
    P(seg([["off","Off"],["calm","Calm"],["full","Full"]],s.motion?f.motion:"off",act("mo",function(v){S().motion=v!=="off";setFx({motion:v})}),"Motion"),tog("Light under the pointer","Panels glow where the mouse is",f.light,act("l",X("light"))),tog("Rolling P&L","Net P&L counts up when Today opens",f.roll,act("r",X("roll"))),tog("Vibration","Small ticks when you drag. Not supported on iPhone",f.haptic,act("v",X("haptic"))),tog("Sound","Soft clicks",f.sound,act("so",X("sound"))));
  }
  if(ST.tab==="layout"){
    H("Page width");P(seg([["narrow","Narrow"],["normal","Normal"],["wide","Wide"],["full","Full"]],s.width||"normal",act("wd",K("width")),"Page width"));
    H("Sidebar");P(seg([["full","Icons and names"],["icons","Icons only"]],s.compactNav?"icons":"full",act("cn",function(v){S().compactNav=v==="icons"}),"Sidebar"));
    H("Today widgets");
    P(h("button",{type:"button",class:"btn primary",onclick:function(){closeStudio();arrange(true)}},"Arrange on the page"),h("p","note","Drag widgets on Today, change their width, hide what you don't use."));
    ALL.forEach(function(k){P(tog(NAMES[k],"",hid().indexOf(k)<0,function(v){mark("hw"+Date.now());S().hidden=hid().filter(function(x){return x!==k}).concat(v?[]:[k]);commit(true)}))});
    P(h("button",{type:"button",class:"btn",onclick:function(){mark("rl"+Date.now());S().widgets=[];S().hidden=[];S().wsize={};commit(true)}},"Reset layout"));
  }
  bd.scrollTop=keep;
}
function setTok(k,v){var s=S();if(k==="acc"){s.accent=v;return}if(k==="acc2"){s.accent2=v;return}var c=Object.assign({},s.custom||{});c[k]=v;if(k==="bg"||k==="bg2"){var t=Object.assign({},A.theme(),c);c.grad=t.light?"linear-gradient(135deg, "+t.bg+" 0%, "+t.bg2+" 55%, "+t.bg+" 100%)":"radial-gradient(ellipse at 15% -5%, "+mix(t.bg,s.accent||t.acc,.22)+" 0%, "+t.bg+" 58%)"}s.custom=c}
function picBg(file){var u=URL.createObjectURL(file),im=new Image();im.onerror=function(){URL.revokeObjectURL(u);toast("Couldn't read that picture")};im.onload=function(){var k=Math.min(1,1920/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);mark("pic"+Date.now());S().bgImage=c.toDataURL("image/jpeg",.84);S().bgStyle="image";commit();toast("Backdrop set")};im.src=u}
function rampOf(t){var s=S(),a=s.accent,b=s.accent2;s.accent=s.accent2="";try{return ramp(t)}finally{s.accent=a;s.accent2=b}}
function fromPic(file){var u=URL.createObjectURL(file),im=new Image();im.onerror=function(){URL.revokeObjectURL(u);toast("Couldn't read that picture")};im.onload=function(){
    var k=96/Math.max(im.width,im.height),c=document.createElement("canvas");c.width=Math.max(1,im.width*k|0);c.height=Math.max(1,im.height*k|0);var g=c.getContext("2d");g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);var d=g.getImageData(0,0,c.width,c.height).data,bin=[],L=0,n=0,i;for(i=0;i<36;i++)bin.push([0,i*10+5,0]);
    for(i=0;i<d.length;i+=4){var o=okOf(rgbHex([d[i],d[i+1],d[i+2]]));L+=o.L;n++;if(o.C>.03){var b=bin[Math.floor(o.H/10)%36];b[0]+=o.C;b[2]=Math.max(b[2],o.C)}}
    var top=bin.slice().sort(function(a,b){return b[0]-a[0]}),gap=function(t){var x=Math.abs(t[1]-ST.hue);return Math.min(x,360-x)};mark("pic"+Date.now());if(!top[0][0])ST.chroma=.02;else{ST.hue=top[0][1];ST.chroma=Math.max(.06,Math.min(.22,top[0][2]*.85))}
    ST.dark=L/n>.72?.95:.12;var two=top.slice(1).filter(function(t){return gap(t)>30&&t[0]>top[0][0]*.12})[0],x=two?gap(two):0;ST.harm=!two?"one":x<75?"near":x<150?"three":"far";gen();commit();toast("Colours taken from the picture")};im.src=u}

/* ============ first run: keep the look from before, then switch the animated backdrop to a living one ============ */
var had=false;try{had=!!localStorage.getItem("tradingos.v1")}catch(e){}
if(!S().studioV){
  if(had){var old=forLook(snap(LOOK));if(!(JSON.parse(localStorage.getItem("tradingos.v1"))||{}).bgStyle)old.bgStyle="aurora";S().myLooks=[{id:"before-studio",name:"My look before the Studio",set:old}].concat(S().myLooks||[]);if(S().bgStyle==="aurora")S().bgStyle="live"}
  S().studioV=1;persist();
}
(function(){var s=S(),d=new Date().toISOString().slice(0,10);if(!s.lookDaily||s.lookDay===d)return;var my=s.myLooks||[],n=LOOKS.length+my.length,i=0;for(var j=0;j<d.length;j++)i=(i*31+d.charCodeAt(j))%9973;i%=n;if(i<LOOKS.length)setLook(LOOKS[i]);else restore(my[i-LOOKS.length].set);s.lookDay=d;ST.hue=null;A.applyTheme();persist()})();
Object.assign(NQ,{studio:{palette:stPalette,con:stCon,snap:function(){return snap(LOOK.concat(LAY))},restore:restore,commit:commit,mark:mark,looks:LOOKS,toCode:toCode,fromCode:fromCode,fx:fx,order:order,gen:gen,theme:A.theme}});
})();
