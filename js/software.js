/* WebGL 미지원 기기 전용. Three.js의 실제 장면, 카메라, 광원, 관절 모델을
   그대로 사용하고 삼각형 투영과 깊이 검사는 작은 캔버스 크기로 계산한다. */
window.SchoolSoftwareRenderer = function (canvas) {
 const T=THREE, C=T.Color, vec=()=>new T.Vector3();
 const ctx=canvas.getContext('2d',{alpha:false});
 const textures=new WeakMap(), groups=new WeakMap();
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 let W,H,img,pix,zbuf,f,hemi,lights,up,S,sun,keyLight;
 this.setPixelRatio=()=>{};
 this.setSize=(w,h)=>{
   const k=Math.min(1,Math.sqrt((this.preview?260000:50000)/(w*h)));
   W=canvas.width=Math.max(1,Math.round(w*k));
   H=canvas.height=Math.max(1,Math.round(h*k));
   img=ctx.createImageData(W,H);
   pix=img.data;
   zbuf=new Float32Array(W*H);
 };
 function texture(t){
   if(!t?.image?.width)return null;
   if(!textures.has(t)){
     const im=t.image,cn=document.createElement('canvas');
     cn.width=im.width;cn.height=im.height;
     const cx=cn.getContext('2d');
     cx.drawImage(im,0,0);
     textures.set(t,cx.getImageData(0,0,im.width,im.height).data);
   }
   return textures.get(t);
 }
 // 합쳐진 가구를 작은 묶음으로 나눠 한 번만 경계 계산
 function chunks(geo){
   if(!groups.has(geo)){
     const pos=geo.attributes.position, result=[];
     const count=geo.index?geo.index.count:pos.count;
     const size=geo.index?count:180;
     for(let start=0;start<count;start+=size){
       const end=Math.min(start+size,count), box=new T.Box3(), v=vec();
       for(let i=start;i<end;i++)box.expandByPoint(v.fromBufferAttribute(pos,geo.index?geo.index.getX(i):i));
       result.push({start,end,sphere:box.getBoundingSphere(new T.Sphere())});
     }
     groups.set(geo,result);
   }
   return groups.get(geo);
 }
 function tri(a,b,c,mat,col,compress) {
   let x0=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),x1=Math.min(W-1,Math.ceil(Math.max(a.x,b.x,c.x)))
   let y0=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),y1=Math.min(H-1,Math.ceil(Math.max(a.y,b.y,c.y)))
   if(x0>x1||y0>y1)return
   const ar=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y)
   if(!ar||ar>0&&mat.side!==T.DoubleSide)return
   let tex=mat.map,px=texture(tex), cc=new C(),N=vec(),L=vec(),p=vec(),light=new C()
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    let i=y*W+x, u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/ar, v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/ar,w=1-u-v
    if(u< -1e-7||v< -1e-7||w< -1e-7)continue
    let z=1/(u/a.z+v/b.z+w/c.z)
    if(z>=zbuf[i])continue
    u*=z/a.z;v*=z/b.z;w*=z/c.z
    cc.copy(col)
    let alph=mat.opacity;
    if(px){
     let tx=(u*a.u+v*b.u+w*c.u)*tex.repeat.x,ty=(u*a.v+v*b.v+w*c.v)*tex.repeat.y,iw=tex.image.width,ih=tex.image.height
     const t=4*((Math.floor(tx*iw)%iw+iw)%iw+iw*((Math.floor((1-ty)*ih)%ih+ih)%ih))
     alph*=px[t+3]/255;if(alph<.01)continue;
     cc.r*=px[t]/255;cc.g*=px[t+1]/255;cc.b*=px[t+2]/255
    }
    if(!mat.isMeshBasicMaterial){
     N.set(0,0,0).addScaledVector(a.n,u).addScaledVector(b.n,v).addScaledVector(c.n,w).normalize()
     if(ar>0)N.negate()
     p.set((x-W/2)*z/f,(H/2-y)*z/f,-z)
     light.copy(hemi.groundColor).lerp(hemi.color,.5+.5*N.dot(up)).multiplyScalar(hemi.intensity)
     if(sun){
      const amount=Math.max(0,N.dot(sun))*keyLight.intensity;
      light.r+=amount*keyLight.color.r;light.g+=amount*keyLight.color.g;light.b+=amount*keyLight.color.b;
     }
     for(const l of lights){
      L.subVectors(l.pos,p);let d=L.length();if(d>=l.distance)continue;L.divideScalar(d)
      let amt=L.dot(N); if(amt<=0)continue; amt*=l.falloff[(d*64)|0]
      if(l.isSpotLight){amt*=smooth((-L.dot(l.dir)-l.outer)*l.edge)}
      light.r+=l.color.r*amt;light.g+=l.color.g*amt;light.b+=l.color.b*amt
     }
     cc.multiply(light)
     if(compress){
       const pk=Math.max(cc.r,cc.g,cc.b),ex=Math.max(0,pk-.50);cc.multiplyScalar((.50+.45*ex/(.45+ex))/Math.max(.50,pk))
     }
    }
    cc.lerp(S.fog.color,smooth((z-S.fog.near)/(S.fog.far-S.fog.near)))
    let j=i*4
    pix[j]=cc.r*255*alph+pix[j]*(1-alph)
    pix[j+1]=cc.g*255*alph+pix[j+1]*(1-alph)
    pix[j+2]=cc.b*255*alph+pix[j+2]*(1-alph)
    if(mat.depthWrite)zbuf[i]=z
   }
 }

 this.render=(scene,cam)=>{
   if(!(G.day && (G.state==='title'||G.state==='intro')) && G.state!=='pause' && G.state!=='play'&&G.state!=='dying'&&G.state!=='unlocking'&&G.state!=='tutorial')return;
   // 멈춰 있는 첫 화면 한 장만 선명하게 그린다.
   const preview=G.day && (G.state==='title'||G.state==='intro');
   if(!!this.preview!==preview){this.preview=preview;this.setSize(innerWidth,innerHeight);}
   S=scene;
   S.updateMatrixWorld(true);
   const view=cam.matrixWorldInverse, frustum=new T.Frustum().setFromProjectionMatrix(cam.projectionMatrix);
   up=vec().set(0,1,0).transformDirection(view);
   f=H*.5*cam.projectionMatrix.elements[5];
   zbuf.fill(S.fog.far);
   new Uint32Array(pix.buffer).fill(G.day ? 0xffeef5e2 : 0xff070605);
   lights=[];sun=null;
   const sprites=[], translucent=[], sphere=new T.Sphere(), m=new T.Matrix4(), instance=new T.Matrix4();
   S.traverseVisible(o=>{
     if(o.isHemisphereLight)hemi=o;
     if(o.isDirectionalLight&&o.intensity){sun=vec().copy(o.position).transformDirection(view);keyLight=o;}
     if(!(o.isSpotLight||o.isPointLight)||!o.intensity)return;
     const pos=vec().setFromMatrixPosition(o.matrixWorld).applyMatrix4(view);
     if(pos.length()>S.fog.far+o.distance)return;
     const l={pos,color:o.color,distance:o.distance,isSpotLight:o.isSpotLight};
     if(o.isSpotLight){
       l.dir=vec().setFromMatrixPosition(o.target.matrixWorld).applyMatrix4(view).sub(pos).normalize();
       l.outer=Math.cos(o.angle);
       l.edge=1/(Math.cos(o.angle*(1-o.penumbra))-l.outer);
     }
     l.falloff=new Float32Array(Math.ceil(l.distance*64));
     for(let i=0;i<l.falloff.length;i++)l.falloff[i]=o.intensity*(1-i/(64*l.distance))**o.decay;
     lights.push(l);
   });
   function project(p){
     return {x:W/2+f*p.x/p.z,y:H/2-f*p.y/p.z,z:p.z,n:p.n,u:p.u,v:p.v};
   }
   S.traverseVisible(o=>{
     if(o.isSprite){sprites.push(o);return;}
     if(!o.isMesh)return;
     const geo=o.geometry,a=geo.attributes,idx=geo.index,mat=o.material;
     const compress=mat.vertexColors&&mat.onBeforeCompile!==T.Material.prototype.onBeforeCompile;
     const ranges=chunks(geo);
     for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
       m.multiplyMatrices(view,o.matrixWorld);
       if(o.isInstancedMesh){o.getMatrixAt(j,instance);m.multiply(instance);}
       for(const range of ranges){
         sphere.copy(range.sphere).applyMatrix4(m);
         if(sphere.center.z+sphere.radius< -S.fog.far||!frustum.intersectsSphere(sphere))continue;
         const col=mat.color.clone();
         if(o.instanceColor){const ci=new C();o.getColorAt(j,ci);col.multiply(ci);}
         const verts=[];
         function vertex(i){
           if(idx&&verts[i])return verts[i];
           const v=vec().fromBufferAttribute(a.position,i).applyMatrix4(m);
           v.z=-v.z;v.n=vec().fromBufferAttribute(a.normal,i).transformDirection(m);
           v.u=a.uv?.getX(i)||0;v.v=a.uv?.getY(i)||0;
           if(v.z>=.05)v.screen=project(v);
           if(idx)verts[i]=v;
           return v;
         }
         for(let i=range.start;i<range.end;i+=3){
           const first=idx?idx.getX(i):i;
           const A=vertex(first),B=vertex(idx?idx.getX(i+1):i+1),D=vertex(idx?idx.getX(i+2):i+2);
           if(!A.screen&&!B.screen&&!D.screen)continue;
           const tint=a.color?new C().fromBufferAttribute(a.color,first).multiply(col):col;
           const emit=(a,b,c)=>mat.transparent?translucent.push([a,b,c,mat,tint,compress]):tri(a,b,c,mat,tint,compress);
           if(A.screen&&B.screen&&D.screen){emit(A.screen,B.screen,D.screen);continue;}
           // 근평면에 걸친 삼각형은 보이는 쪽만 남긴다.
           const vs=[A,B,D],P=[];
           for(let q=0;q<3;q++){
             const a=vs[q],b=vs[(q+1)%3];
             if(a.screen)P.push(a.screen);
             if(!!a.screen!==!!b.screen){
               const t=(.05-a.z)/(b.z-a.z);
               P.push(project(Object.assign(a.clone().lerp(b,t),{u:a.u+t*(b.u-a.u),v:a.v+t*(b.v-a.v),n:a.n})));
             }
           }
           for(let n=2;n<P.length;n++)emit(P[0],P[n-1],P[n]);
         }
       }
     }
   });
   for(const args of translucent)tri(...args);
   ctx.putImageData(img,0,0);
   for(const o of sprites){
     const pt=vec().setFromMatrixPosition(o.matrixWorld).applyMatrix4(view);
     pt.z=-pt.z;
     if(pt.z<.05||pt.z>S.fog.far||!o.material.map?.image)continue;
     const {x,y,z}=project(pt), scale=vec().setFromMatrixScale(o.matrixWorld);
     if(o.material.depthTest&&z>zbuf[Math.floor(y)*W+Math.floor(x)]+.02)continue;
     const w=scale.x*f/z,h=scale.y*f/z;
     ctx.globalAlpha=1-smooth((z-S.fog.near)/(S.fog.far-S.fog.near));
     ctx.drawImage(o.material.map.image,x-w/2,y-h/2,w,h);
   }
   ctx.globalAlpha=1;
 };
};
