/* Jewellery renderer: raymarched metal and exactly faceted stones, drawn live in WebGL 2.
   No libraries and no photos, so every metal, stone and cut can be combined. */
(function () {
  const PI = Math.PI, rad = d => d * PI / 180;

  /* Each cut is a list of facet planes: normal x, y, z and offset w. */
  function brilliant(h) {
    const P = [], gt = .02, hc = .32, crown = rad(34.5);
    const tableEdge = (1 - hc / Math.tan(crown)) * Math.cos(PI / 8);
    const add = (t, ph, w, up) => P.push([Math.sin(t) * Math.cos(ph), up * Math.cos(t), Math.sin(t) * Math.sin(ph), w]);
    P.push([0, 1, 0, hc + gt]);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4, b = a + PI / 8;
      add(crown, a, Math.sin(crown) * h(a) + Math.cos(crown) * gt, 1);
      let t = rad(21); add(t, b, Math.sin(t) * tableEdge * h(b) + Math.cos(t) * (hc + gt), 1);
      t = rad(40.8); add(t, a, Math.sin(t) * h(a) + Math.cos(t) * gt, -1);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i + .5) * PI / 8, k = Math.cos(PI / 16);
      let t = rad(41); add(t, a, Math.sin(t) * h(a) * k + Math.cos(t) * gt, 1);
      t = rad(42.4); add(t, a, Math.sin(t) * h(a) * k + Math.cos(t) * gt, -1);
    }
    return P;
  }
  const stretch = (P, s) => P.map(([x, y, z, w]) => { x /= s; const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, w / l]; });
  function stepCut(ax, az, ac) {
    const P = [], k = Math.SQRT1_2, dirs = [[1, 0, ax], [0, 1, az], [-1, 0, ax], [0, -1, az], [k, k, ac], [-k, k, ac], [k, -k, ac], [-k, -k, ac]];
    const tiers = (pts, up) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [e0, y0] = pts[i], [e1, y1] = pts[i + 1], dy = y1 - y0, de = e1 - e0, l = Math.hypot(dy, de);
        dirs.forEach(([x, z, A]) => P.push([x * dy / l, up * de / l, z * dy / l, (A - e0) * dy / l + y0 * de / l]));
      }
    };
    tiers([[0, .02], [.1, .14], [.22, .23], [.36, .29]], 1);
    P.push([0, 1, 0, .29]);
    tiers([[0, .02], [.16, .28], [.42, .54], [.95, .8]], -1);
    return P;
  }
  const soft = a => Math.pow(Math.pow(Math.abs(Math.cos(a)), 1.5) + Math.pow(Math.abs(Math.sin(a)), 1.5), 1 / 1.5);
  const CUTS = {
    round: { planes: brilliant(() => 1), prong: [.71, .71] },
    oval: { planes: stretch(brilliant(() => 1), 1.34), prong: [.95, .71] },
    cushion: { planes: brilliant(soft), prong: [.79, .79] },
    emerald: { planes: stepCut(1.3, .95, 1.36), prong: [.98, .94] }
  };
  const METALS = { yellow: [1.0, .74, .36], rose: [.98, .64, .50], platinum: [.86, .87, .90] };
  const STONES = {
    diamond: { abs: [.02, .02, .015], ior: 2.4 },
    sapphire: { abs: [2.6, 1.55, .22], ior: 2.05 },
    emerald: { abs: [3.0, .62, 1.75], ior: 2.0 },
    ruby: { abs: [.34, 4.2, 2.9], ior: 2.05 }
  };

  const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes,uShift,uPr;
uniform float uGlow,uYaw,uPitch,uDist,uR,uBand,uTh,uGem,uGy,uIor,uPaveN,uPaveA,uPaveS,uTxtOn,uGround;
uniform int uMode,uNp;
uniform vec3 uMetal,uAbs,uBgA,uBgB,uTgt;
uniform vec4 uPl[64];
uniform sampler2D uTxt;
const float PI=3.14159265;
vec3 toObj(vec3 v){float c=cos(uYaw),s=sin(uYaw);return vec3(c*v.x-s*v.z,v.y,s*v.x+c*v.z);}
vec3 toWorld(vec3 v){float c=cos(uYaw),s=sin(uYaw);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}

/* Studio lighting: soft boxes around the piece. */
float lamp(vec3 d,vec3 c,vec2 s){
  c=normalize(c);float k=dot(d,c);if(k<=0.)return 0.;
  vec3 u=normalize(cross(vec3(0.,1.,.001),c)),v=cross(c,u);
  vec2 q=abs(vec2(dot(d,u),dot(d,v))/k),e=smoothstep(s+.1,s-.05,q);
  return e.x*e.y;
}
vec3 env(vec3 d){
  vec3 c=mix(vec3(.13,.125,.13),vec3(.46,.45,.47),smoothstep(-.35,.9,d.y));
  c=mix(c,uBgB*.30+vec3(.17,.16,.16),smoothstep(.05,-.8,d.y));
  c+=vec3(2.7,2.6,2.5)*lamp(d,vec3(-.75,.75,.45),vec2(.5,.42));
  c+=vec3(2.2,2.25,2.4)*lamp(d,vec3(1.,.28,.30),vec2(.11,1.0));
  c+=vec3(1.5,1.5,1.5)*lamp(d,vec3(.1,1.,-.35),vec2(.95,.28));
  c+=vec3(1.1,1.05,1.)*lamp(d,vec3(.35,.25,-1.),vec2(.9,.10));
  c+=vec3(.75)*lamp(d,vec3(-.25,.12,1.),vec2(.10,.5));
  c+=vec3(.55,.53,.5)*lamp(d,vec3(.55,-.35,.8),vec2(.5,.22));
  return c;
}
vec3 envGem(vec3 d){
  float s=cos(d.x*8.+.6)*cos(d.y*8.+1.4)*cos(d.z*8.+2.2);
  return max(env(d)*1.2-.16,0.)+vec3(3.2,3.1,3.)*smoothstep(.45,.75,s)+.03;
}

float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float band(vec3 p,float R,float hw,float th){
  float top=smoothstep(-.4,1.,p.y/R);
  float w=hw*mix(1.,uGem>0.&&uMode==0?.74:1.,top);
  vec2 q=abs(vec2(length(p.xy)-R,p.z))-vec2(th,w)+.04;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-.04;
}
float pave(vec3 p,float R){
  float st=2.*PI/uPaveN,a=atan(p.x,p.y),id=clamp(floor(a/st+.5),-uPaveA,uPaveA);
  if(uMode==0&&uGem>0.&&abs(id)<2.)id=id<0.?-2.:2.;
  a-=id*st;float r=length(p.xy);
  return (length(vec3(r*sin(a),(r*cos(a)-(R+uTh-.006))*1.55,p.z))-uPaveS)*.64;
}
float head(vec3 q){
  float g=uGem;vec3 s=vec3(abs(q.x),q.y,abs(q.z));vec2 c=uPr*g;
  float d=cap(s,vec3(c.x*.22,-g*.98,c.y*.22),vec3(c.x*1.01,.01,c.y*1.01),.027);
  d=min(d,cap(s,vec3(c.x*1.01,.01,c.y*1.01),vec3(c.x*.85,g*.26,c.y*.85),.030));
  vec2 e=vec2(q.x/(uPr.x*1.41),q.z/(uPr.y*1.41));
  d=min(d,length(vec2((length(e)-g*.60)*.9,q.y+g*.46))-.019);
  return d;
}
vec2 mp(vec3 p){
  float d=1e3,m=1.,k;
  if(uMode==0){
    d=band(p,uR,uBand,uTh);
    if(uPaveN>0.){k=pave(p,uR);if(k<d){d=k;m=2.;}}
    if(uGem>0.){k=head(p-vec3(0.,uGy,0.));if(k<d){d=k;m=1.;}}
  }else if(uMode==1){
    d=head(p);
    vec3 c=vec3(0.,.0,-(uPr.y*uGem*1.25+.10));
    d=min(d,length(vec2(length(p.xz-c.xz)-.075,p.y))-.022);
    vec3 a=c+vec3(0.,0.,-.06),b=c+vec3(1.55,0.,-2.7),q=vec3(abs(p.x),p.yz);
    vec3 e=b-a;float t=clamp(dot(q-a,e)/dot(e,e),0.,1.);
    d=min(d,(length(q-a-e*t)-.021-.011*cos(t*length(e)*118.))*.6);
  }else if(uMode==2){
    p.x=abs(p.x)-.66;d=head(p);
  }else{
    float s=p.x<0.?-1.:1.;p.x-=s*.74;
    float c=cos(.55),n=sin(.55);p.xz=vec2(c*p.x-n*p.z,n*p.x+c*p.z);
    d=band(p,uR,uBand,uTh);
    if(uPaveN>0.){k=pave(p,uR);if(k<d){d=k;m=2.;}}
  }
  return vec2(d,m);
}
vec3 nrm(vec3 p){
  vec2 e=vec2(1.,-1.)*.0006;
  return normalize(e.xyy*mp(p+e.xyy).x+e.yyx*mp(p+e.yyx).x+e.yxy*mp(p+e.yxy).x+e.xxx*mp(p+e.xxx).x);
}
/* Ray against the stone's facets: exact entry point, no marching. */
bool stone(vec3 ro,vec3 rd,out float t,out vec3 n){
  float a=-1e9,b=1e9;n=vec3(0.);
  for(int i=0;i<uNp;i++){
    vec4 q=uPl[i];float dn=dot(q.xyz,rd),d0=q.w-dot(q.xyz,ro);
    if(dn<0.){float k=d0/dn;if(k>a){a=k;n=q.xyz;}}else b=min(b,d0/max(dn,1e-6));
  }
  t=a;return a<b&&a>0.;
}
/* Light bounces inside the stone up to six times before it leaves. */
vec3 shadeStone(vec3 p,vec3 n,vec3 rd){
  float f0=pow((uIor-1.)/(uIor+1.),2.),f=f0+(1.-f0)*pow(1.-max(dot(-rd,n),0.),5.);
  vec3 c=env(toWorld(reflect(rd,n)))*f,T=vec3(1.-f),d=refract(rd,n,1./uIor);
  for(int b=0;b<6;b++){
    float t=1e9;vec3 m=vec3(0.);
    for(int i=0;i<uNp;i++){
      vec4 q=uPl[i];float dn=dot(q.xyz,d);
      if(dn>1e-4){float k=(q.w-dot(q.xyz,p))/dn;if(k<t){t=k;m=q.xyz;}}
    }
    p+=d*max(t,0.);T*=exp(-uAbs*max(t,0.));
    vec3 e=refract(d,-m,uIor);
    if(dot(e,e)>0.){
      float fr=f0+(1.-f0)*pow(1.-max(dot(e,m),0.),5.);
      vec3 er=refract(d,-m,uIor-.035),eb=refract(d,-m,uIor+.035);
      if(dot(er,er)==0.)er=e;if(dot(eb,eb)==0.)eb=e;
      vec3 l=vec3(envGem(toWorld(er)).r,envGem(toWorld(e)).g,envGem(toWorld(eb)).b);
      c+=T*(1.-fr)*l;T*=fr;
    }
    d=reflect(d,m);
  }
  return c+T*envGem(toWorld(d))*.6;
}
vec3 tone(vec3 x){x*=.92;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
float blob(vec2 p,vec2 s){p/=s;return exp(-dot(p,p));}

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y)*2.-uShift;
  float cp=cos(uPitch),sp=sin(uPitch);
  vec3 ro=uTgt+uDist*vec3(0.,sp,cp),rd=normalize(vec3(0.,-sp,-cp)*4.2+vec3(1.,0.,0.)*uv.x+vec3(0.,cp,-sp)*uv.y);
  vec3 O=toObj(ro),D=toObj(rd);

  vec3 bg=mix(uBgB,uBgA,smoothstep(-1.1,1.2,uv.y))*(1.+uGlow*exp(-dot(uv,uv)*.9));
  if(rd.y<0.){
    vec3 g=O+D*((uGround-ro.y)/rd.y);float s=0.;
    if(uMode==0){s=.62*blob(g.xz,vec2(.42,.13+uBand*.5))+.34*blob(g.xz,vec2(1.25,.55));}
    else if(uMode==1){
      s=.5*blob(g.xz,vec2(uGem*1.5));
      vec2 a=vec2(0.,-(uPr.y*uGem*1.25+.16)),e=vec2(1.55,-2.7),q=vec2(abs(g.x),g.z);
      float t=clamp(dot(q-a,e)/dot(e,e),0.,1.),k=length(q-a-e*t);s=max(s,.34*exp(-k*k/.006));
    }
    else if(uMode==2){vec2 q=vec2(abs(g.x)-.66,g.z);s=.62*blob(q,vec2(uGem*1.35));}
    else{float q=g.x<0.?-1.:1.;s=.5*blob(vec2(g.x-q*.74,g.z),vec2(.42,.26));}
    bg*=1.-s;
  }

  float best=1e9;vec3 col=bg;bool hit=false;
  vec3 oc=O-uTgt;float bR=uMode==1?3.4:uMode==0?uR+1.05:1.9,b=dot(oc,D),h=b*b-dot(oc,oc)+bR*bR;
  if(h>0.){
    h=sqrt(h);float t=max(-b-h,0.),tE=-b+h;vec2 m=vec2(1.);
    for(int i=0;i<110;i++){m=mp(O+D*t);if(m.x<.0007||t>tE)break;t+=m.x*.92;}
    if(m.x<.004&&t<tE){
      best=t;hit=true;vec3 p=O+D*t,n=nrm(p);
      if(m.y>1.5){
        vec3 q=normalize(floor(n*4.+.5)+n*.25);
        col=envGem(toWorld(reflect(D,q)))*.42+envGem(toWorld(refract(D,q,.5)))*.55+vec3(.17,.18,.20);
      }else{
        float r=length(p.xy),inner=uMode==0||uMode==3?smoothstep(-.03,.01,r-uR):1.;
        vec3 w=toWorld(reflect(D,n));
        vec3 e=env(w)*.5+env(normalize(w+vec3(.07,.03,-.04)))*.25+env(normalize(w+vec3(-.05,.06,.05)))*.25;
        float fr=pow(1.-max(dot(-D,n),0.),5.),ao=mix(.62,1.,inner);
        if(uMode==0&&uGem>0.)ao*=.55+.45*smoothstep(.05,.5,length(p-vec3(0.,uR+uTh,0.)));
        if(uTxtOn>.5&&uMode==0&&r<uR){
          float a=atan(p.x,-p.y);vec2 q=vec2(.5+a/2.3,.5-p.z/(uBand*2.));
          if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
            float k=texture(uTxt,q).r,j=texture(uTxt,q+vec2(.0015,.02)).r;
            e=e*(1.-.8*k)+max(j-k,0.)*1.1;
          }
        }
        col=(e+.05)*mix(uMetal*uMetal*1.05,vec3(1.),fr)*ao;
      }
    }
  }
  if(uGem>0.){
    for(int i=0;i<2;i++){
      if(i==1&&uMode!=2)break;
      vec3 c=vec3(uMode==2?(i==0?-.66:.66):0.,uGy,0.),l=(O-c)/uGem,n;float t;
      if(stone(l,D,t,n)&&t*uGem<best){best=t*uGem;hit=true;col=shadeStone(l+D*t,n,D);}
    }
  }
  o=vec4(hit?tone(col):bg,1.);
}`;

  function create(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(), vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, FS);
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('Ring renderer unavailable:', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr)); return null; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    const U = {}, u = n => U[n] || (U[n] = gl.getUniformLocation(pr, n));

    const tc = document.createElement('canvas'); tc.width = 1024; tc.height = 128;
    const cx = tc.getContext('2d'); let txt = null;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    function setText(s) {
      if (s === txt) return; txt = s;
      cx.fillStyle = '#000'; cx.fillRect(0, 0, 1024, 128);
      cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      let size = 84; cx.font = size + 'px Marcellus, Georgia, serif';
      while (cx.measureText(s).width > 960 && size > 30) { size -= 4; cx.font = size + 'px Marcellus, Georgia, serif'; }
      cx.fillText(s, 512, 68);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
    }

    let cutNow = '';
    function draw(s) {
      if (canvas.width !== s.w || canvas.height !== s.h) { canvas.width = s.w; canvas.height = s.h; }
      gl.viewport(0, 0, s.w, s.h);
      const cut = CUTS[s.cut || 'round'], st = STONES[s.stone || 'diamond'], g = s.g || 0, R = s.R || 1, th = s.th || .07;
      if (cutNow !== s.cut) {
        cutNow = s.cut; const f = new Float32Array(256); cut.planes.forEach((p, i) => f.set(p, i * 4));
        gl.uniform4fv(u('uPl'), f); gl.uniform1i(u('uNp'), cut.planes.length);
      }
      setText(s.text || '');
      const mode = s.mode || 0, gy = mode === 0 ? R + th + g * .9 : 0;
      gl.uniform2f(u('uRes'), s.w, s.h); gl.uniform2f(u('uShift'), ...(s.shift || [0, 0])); gl.uniform2f(u('uPr'), ...cut.prong);
      gl.uniform1f(u('uGlow'), s.glow || 0); gl.uniform1f(u('uYaw'), s.yaw || 0); gl.uniform1f(u('uPitch'), s.pitch); gl.uniform1f(u('uDist'), s.dist || 8);
      gl.uniform1f(u('uR'), R); gl.uniform1f(u('uBand'), s.band || .12); gl.uniform1f(u('uTh'), th);
      gl.uniform1f(u('uGem'), g); gl.uniform1f(u('uGy'), gy); gl.uniform1f(u('uIor'), st.ior);
      gl.uniform1f(u('uPaveN'), s.paveN || 0); gl.uniform1f(u('uPaveA'), s.paveA || 0); gl.uniform1f(u('uPaveS'), s.paveS || .05);
      gl.uniform1f(u('uTxtOn'), s.text ? 1 : 0); gl.uniform1f(u('uGround'), mode === 0 || mode === 3 ? -(R + th) : -g * .98 - .02);
      gl.uniform1i(u('uMode'), mode); gl.uniform1i(u('uTxt'), 0);
      gl.uniform3f(u('uMetal'), ...METALS[s.metal || 'yellow']); gl.uniform3f(u('uAbs'), ...st.abs);
      gl.uniform3f(u('uBgA'), ...s.bgA); gl.uniform3f(u('uBgB'), ...s.bgB); gl.uniform3f(u('uTgt'), ...(s.tgt || [0, .2, 0]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { draw, free() { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } };
  }
  window.Jewel = { create };
})();
