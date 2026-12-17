/* =========================================================
   괴물: 안경쌤(teacher) / 스파이크맨(volleyball)
   - 두 캐릭터 모두 관절이 있는 입체 모델을 사용합니다.
   ========================================================= */
(function () {
  const LINES = {
    teacher: {
      patrol: ['숙제 검사하자~', '거기 누구니~?', '복도에서 뛰면 안 돼요~', '수학익힘책 가져왔니?', '흠흠… 조용하구나'],
      chase: ['거기 서! 숙제 검사다!', '도망가지 마~!', '이름이 뭐니?!'],
      lost: ['어디 갔지…?', '분명 여기 있었는데…']
    },
    volleyball: {
      patrol: ['리시브! 리시브!', '공 어디 갔지…', '훈련 시간이다!', '하나, 둘! 하나, 둘!'],
      chase: ['스파이크!!!', '서브 받아라~!', '배구부 들어와라!'],
      lost: ['헉헉… 놓쳤다', '어디로 갔지…']
    }
  };

  const TAG_LINES = {
    teacher: {
      patrol: ['오늘은 내가 술래!', '준비물 챙겼니?', '어디 숨었을까?'],
      chase: ['찾았다! 따라간다~', '살짝 터치해 볼까?'],
      lost: ['어라? 빠른데!', '다음엔 꼭 찾을 거야!']
    },
    volleyball: {
      patrol: ['통통! 패스 연습!', '한 바퀴 더!', '배구 같이 할래?'],
      chase: ['나랑 달리기 시합!', '이번엔 내가 술래!'],
      lost: ['와, 잘 피한다!', '잠깐 작전 타임!']
    }
  };

  /* +Z가 캐릭터의 정면, +Y가 위. 같은 관절에 붙는 블록은 한 번에 그린다. */
  const cube = new THREE.BoxGeometry().toNonIndexed();
  // 손전등을 마주할 때 피부와 흰 옷이 너무 밝아지지 않도록 반사색을 낮춘다.
  const solid = new THREE.MeshLambertMaterial({vertexColors:true, color:0xdce1eb});
  // 밝은 부분만 부드럽게 눌러 형광등과 손전등이 겹쳐도 옷과 얼굴의 명암을 남긴다.
  solid.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>', `
      float peak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
      float excess = max(peak - 0.50, 0.0);
      outgoingLight *= (0.50 + 0.45 * excess / (0.45 + excess)) / max(peak, 0.50);
      #include <output_fragment>
    `);
  };
  const dark = 0x10131c, hair = 0x171722, chalk = 0xf8f3df, navy = 0x1a2542;
  const red = 0xd62638, maroon = 0x811a2e, seam = 0x343846;
  const clamp = THREE.MathUtils.clamp;
  function attach(parent, child, x=0, y=0, z=0) {
    child.position.set(x,y,z);
    parent.add(child);
    return child;
  }
  function joint(parent, name, x, y, z) {
    const j = attach(parent, new THREE.Group(), x,y,z);
    j.name = name;
    return j;
  }
  function blocks(parent, build) {
    const pos=[], normals=[], cols=[];
    const rot=new THREE.Matrix4(), v=new THREE.Vector3(), col=new THREE.Color();
    // 색, 중심 x/y/z, 폭/높이/깊이, 앞에서 본 회전각
    build((c,x,y,z,w,h,d,a=0)=>{
      col.setHex(c); rot.makeRotationZ(a);
      for (let i=0;i<cube.attributes.position.count;i++) {
        v.fromBufferAttribute(cube.attributes.position,i);
        v.set(v.x*w,v.y*h,v.z*d).applyMatrix4(rot);
        pos.push(v.x+x,v.y+y,v.z+z);
        v.fromBufferAttribute(cube.attributes.normal,i).applyMatrix4(rot);
        normals.push(v.x,v.y,v.z); cols.push(col.r,col.g,col.b);
      }
    });
    const geo=new THREE.BufferGeometry();
    for(const [name,data] of [['position',pos],['normal',normals],['color',cols]])
      geo.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
    return attach(parent,new THREE.Mesh(geo,solid));
  }

  // 면 6장에 굽은 패널을 3개씩 붙인 구체. 패널 경계는 별도 색으로 좁게 남긴다.
  function matchBall(radius) {
    const pos=[],colors=[],normals=[],indices=[],c=new THREE.Color(),v=new THREE.Vector3();
    const axes=[[0,1,2],[1,2,0],[2,0,1]];
    const cuts=[-1,-.98,-.341,-.321,.321,.341,.98,1];
    const grid=[-1];
    for(let k=0;k<7;k++){
      const steps=k%2?4:1;
      for(let i=1;i<=steps;i++) grid.push(cuts[k]+(cuts[k+1]-cuts[k])*i/steps);
    }
    const paint=[0x2056ad,0xffd039,0xfff7db];
    for(let f=0;f<6;f++){
      const sign=f%2 ? -1 : 1, [u,b,n]=axes[f>>1];
      for(let s=0;s<7;s++){
        const stripe = s%2===1;
        c.setHex(stripe ? paint[((s-1)/2+f)%3] : 0x313446);
        const nx=stripe?4:1, ny=grid.length-1, start=pos.length/3;
        for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
          const t=grid[j], a=cuts[s]+(cuts[s+1]-cuts[s])*i/nx;
          v.setComponent(n,sign).setComponent(b,t).setComponent(u,sign*(a+.18*(1-a*a)*(1-t*t)));
          v.normalize();
          normals.push(v.x,v.y,v.z);
          pos.push(v.x*radius,v.y*radius,v.z*radius); colors.push(c.r,c.g,c.b);
          if(i<nx && j<ny){
            const k=start+j*(nx+1)+i,l=k+nx+1;
            indices.push(k,k+1,l,l,k+1,l+1);
          }
        }
      }
    }
    const g=new THREE.BufferGeometry();
    for(const [key,arr] of [['position',pos],['normal',normals],['color',colors]])
      g.setAttribute(key,new THREE.Float32BufferAttribute(arr,3));
    g.setIndex(indices);
    const ball=new THREE.Mesh(g,solid);
    ball.name='volleyball';ball.rotation.set(-.48,.52,-.64);
    return ball;
  }

  // 낮에는 빛나는 렌즈 대신 눈동자가 보이는 안경, 운동용 선캡을 쓴다.
  function schoolHead(P){
    const h=P.head,t=P.teacher,brown=t?0x533832:0x342b37,ink=0x25374c;
    blocks(h,B=>{
      B(P.skin,0,-.02,0,.48,.444,.448);
      B(brown,0,.185,-.017,.51,.122,.493);
      B(brown,0,.03,-.201,.506,.30,.087);
      B(0xeea780,0,-.056,.23,.046,.045,.032);
      B(0x784438,0,-.146,.227,.072,.013,.008);
      for(const side of [-1,1]){
        const x=side*.117;
        B(P.skin,side*.25,-.055,0,.05,.114,.08);
        B(brown,side*.236,.09,-.051,.041,.185,.35);
        B(0xf09772,x*1.32,-.093,.227,.073,.024,.008);
        B(brown,x,.09,.231,.085,.02,.012,side*.045);
        B(ink,x,-.003,.233,.043,.069,.014);
        B(0xfffdf3,x-.009,.012,.243,.014,.016,.008);
        if(t)B(ink,.236*side,0,.131,.02,.022,.293);
      }
      if(t){
        B(ink,0,.007,.26,.058,.019,.022);
        B(0x674739,-.062,.248,.009,.36,.081,.47,.049);
        B(brown,-.132,.15,.219,.215,.076,.042,.21);
        B(brown,.15,.164,.219,.166,.073,.046,-.14);
      }else{
        B(0xff9937,0,.166,0,.524,.083,.51);
        B(0xffbb41,0,.139,.326,.509,.033,.179);
        B(chalk,0,.17,.26,.12,.026,.013);
        for(let i=0;i<5;i++)B(brown,-.193+.096*i,.242+.019*(i%2),-.02,.102,.099,.42);
      }
    });
    if(t){
      const ring=new THREE.TorusGeometry(.094,.012,6,24);
      const frame=new THREE.MeshLambertMaterial({color:ink});
      for(const side of [-1,1])attach(h,new THREE.Mesh(ring,frame),side*.117,-.003,.261);
    }
    h.scale.setScalar(1.1);
  }

  function head(P) {
    if(P.day)return schoolHead(P);
    const t=P.teacher, h=P.head, skin=P.skin;
    const warm=t?0xc69b7a:0xbf845e, shadow=t?0x88685d:0x805243;
    const z=.228;
    blocks(h, B=>{
      B(skin,0,-.025,0,.476,.434,2*z);
      B(warm,0,-.225,.005,.45,.054,.43);
      B(warm,0,.096,.229,.476,.124,.01);
      B(shadow,0,.118,.235,.475,.065,.008);
      for(const side of [-1,1]){
        B(warm,side*.247,-.047,-.007,.048,.124,.095);
        B(hair,side*.235,.102,-.051,.035,.188,.375);
        B(hair,side*.229,.045,.106,.038,.133,.072);
      }
      B(hair,0,.08,-.202,.49,.35,.093);
      B(hair,0,.194,-.004,.507,.106,.50);
      if(t) {
        // 비대칭 가르마, 각진 옆머리, 콧등
        B(0x28252b,-.083,.251,.019,.346,.092,.49,.042);
        B(hair,.18,.234,.003,.141,.081,.476,-.065);
        B(hair,-.152,.153,.226,.184,.071,.065,.13);
        B(0x55515a,.225,.106,.183,.044,.105,.123);
        B(warm,0,-.065,.249,.06,.07,.058);
        for(const side of [-1,1]){
          B(dark,.23*side,.01,.128,.022,.03,.30);
          B(dark,.118*side,.01,.267,.223,.022,.025);
        }
        B(dark,0,.023,.27,.078,.025,.026);
      } else {
        // 짧은 머리와 두꺼운 이마 밴드
        B(chalk,0,.157,.002,.517,.081,.504);
        B(0xc1c7cf,0,.118,0,.514,.013,.499);
        B(red,-.145,.159,.258,.056,.016,.009);
        for(let i=0;i<6;i++){
          const top=[.289,.331,.308,.351,.322,.274][i];
          B(i%2?0x20202c:hair,-.214+i*.085,top-.055,-.008,.086,.11,.47-.02*(i%3));
        }
        for(const side of [-1,1]){
          const x=side*.115;
          B(shadow,x,-.014,.234,.139,.127,.015);
          B(0x120f17,x,.001,.245,.113,.102,.015);
          B(0x191420,x,.061,.246,.159,.031,.021,side*.12);
          B(0xa36b53,x+side*.02,-.08,.23,.072,.021,.011);
        }
      }
      // 입을 다문 무표정. 표정은 추격 중에도 바뀌지 않는다.
      B(0x39262a, 0, t ? -.161 : -.152, .231, t ? .142 : .165, .019, .012);
    });
    P.glow=new THREE.MeshBasicMaterial({color:0xfff9db});
    for(const s of [-1,1]){
      if(t) {
        const ring=attach(h,new THREE.Mesh(new THREE.TorusGeometry(.103,.015,6,20),
          new THREE.MeshLambertMaterial({color:dark})),s*.123,.004,.276);
        const lens=new THREE.CylinderGeometry(.093,.093,.013,20);
        lens.rotateX(Math.PI/2);
        attach(ring,new THREE.Mesh(lens,P.glow),0,0,.001);
      } else {
        attach(h,new THREE.Mesh(new THREE.BoxGeometry(.027,.031,.01),P.glow),s*.113,.001,.257);
      }
    }
  }

  function upperBody(P){
    const t=P.teacher, torso=P.torso;
    const vest=P.day?0x4a98c9:0x254842, rib=P.day?0x265d8f:0x132e2f;
    const {red,maroon}=P;
    const tie=P.day?0xff9e3b:maroon;
    blocks(torso,B=>{
      if(t){
        B(vest,0,.409,0,.573,.693,.348);
        B(rib,0,.078,0,.585,.096,.357);
        B(0x3e3534,0,.025,0,.539,.062,.311);
        B(0xbb9860,0,.022,.163,.11,.049,.019);
        B(chalk,0,.691,.013,.56,.161,.349);
        B(chalk,0,.588,.176,.201,.175,.021);
        for(const side of [-1,1]){
          B(rib,side*.09,.613,.189,.043,.369,.028,-side*.53);
          B(0xe2ddc8,side*.088,.715,.21,.114,.096,.031,-side*.44);
        }
        B(tie,0,.565,.211,.071,.227,.024);
        B(P.day?0xffb545:0xae2932,0,.692,.217,.074,.073,.04,.785);
        B(0xe1bf86,0,.577,.226,.071,.014,.01,.35);
        B(0x17322e,.17,.458,.181,.147,.036,.021);
        B(0xffefd1,.169,.508,.186,.113,.05,.021);
        B(0x735e46,.169,.51,.198,.073,.012,.006);
        for(let i=0;i<3;i++)B(0x927f61,0,.153+.113*i,.179,.024,.024,.016);
      }else{
        B(navy,0,.081,0,.579,.20,.36);
        B(0x111c35,0,.161,0,.593,.065,.381);
        B(red,0,.535,0,.646,.71,.374);
        B(maroon,0,.201,0,.657,.045,.383);
        B(chalk,0,.884,0,.319,.051,.322);
        for(const s of [-1,1]){
          B(maroon,s*.314,.467,0,.026,.507,.378);
          B(chalk,s*.29,.41,.191,.026,.415,.016);
          B(chalk,s*.086,.818,.193+s*.001,.042,.211,.02,-s*.95);
          B(chalk,s*.233,.885,-.006,.174,.022,.354);
          // 등번호 앞뒤 모두 튀어나온 블록
          B(chalk,0,.502,s*.193,.083,.35,.017);
          B(chalk,-s*.052,.629,s*.195,.103,.068,.017,.56*s);
          B(chalk,0,.335,s*.194,.194,.052,.017);
        }
        B(navy,.216,.734,.194,.079,.079,.014);
        B(chalk,.216,.74,.204,.047,.016,.008);
      }
      B(P.skin,0,t ? .81:.929,0,.216,.20,.215);
    });
    P.head=joint(torso,'head',0,t?1.095:1.221,.023);
    head(P);
  }

  function leg(P,s) {
    const t=P.teacher, L=P.length/2, side=s<0?'L':'R';
    const {red,maroon}=P;
    const hip=joint(P.pelvis,'hip'+side,s*(t ? .146:.157),0,0);
    const knee=joint(hip,'knee'+side,0,-L,0);
    const foot=joint(knee,'ankle'+side,0,-L,0);
    blocks(hip,B=>{
      if(t)B(P.day?0x695a4f:0x262b38,0,-L*.49,0,.248,L+.065,.263);
      else{
        B(P.skin,0,-L*.64,0,.213,L*.80,.242);
        B(navy,0,-.111,0,.285,.31,.334);
        B(0x34456a,0,-.253,0,.292,.049,.344);
        B(chalk,s*.121,-.11,.17,.022,.232,.012);
      }
    });
    blocks(knee,B=>{
      if(t){
        B(P.day?0x695a4f:0x222633,0,-L*.51,0,.227,L+.053,.238);
        B(0x1b1f29,0,-L+.028,0,.24,.07,.25);
      }else{
        B(P.skin,0,-L*.45,0,.18,L,.202);
        B(dark,0,-.012,0,.236,.18,.253);
        B(seam,0,-.012,.118,.20,.135,.053);
        B(chalk,0,-L+.116,0,.193,.258,.215);
        B(navy,0,-L+.223,0,.20,.019,.22);
        B(red,0,-L+.187,0,.20,.016,.22);
      }
    });
    blocks(foot,B=>{
      B(t?dark:red,0,-.021,.051,.242,.124,.363);
      B(t?0x29272a:chalk,0,-.09,.054,.255,.042,.386);
      B(t?0x22232a:maroon,0,.028,-.021,.232,.084,.223);
      if(!t)for(let i=0;i<3;i++) B(chalk,0,.048,.108+i*.037,.125,.016,.018);
    });
    P['leg'+side]={hip,knee,foot};
  }

  function arm(P,s){
    const t=P.teacher, left=s<0, ball=!t&&left, side=left?'L':'R';
    const {red,maroon}=P;
    const shoulder=joint(P.torso,'shoulder'+side,s*(t ? .402:.461),t ? .667:.784,0);
    const elbow=joint(shoulder,'elbow'+side,0,t?-.417:-.479,0);
    const hand=joint(elbow,'hand'+side,0,t?-.388:(ball?-.487:-.428),0);
    blocks(shoulder,B=>{
      B(t?chalk:P.skin,0,-.205,0,t ? .215:.203,t ? .463:.58,.253);
      if(!t){
        B(red,0,-.025,0,.265,.249,.352);
        B(chalk,0,-.133,0,.269,.033,.356);
        B(maroon,0,-.163,0,.266,.028,.353);
      }else B(chalk,0,-.019,0,.223,.231,.293);
    });
    blocks(elbow,B=>{
      B(P.skin,0,t?-.177:-.205,0,.18,t ? .401:.46,.208);
      if(t){
        B(0xd3cfbb,0,-.034,0,.226,.133,.259);
        B(chalk,0,-.06,0,.233,.077,.263);
      }else{
        B(chalk,0,-.364,0,.204,.117,.23);
        B(red,0,-.355,0,.21,.022,.233);
      }
    });
    blocks(hand,B=>{
      if(ball){
        // 손바닥 위쪽 면이 y=.061, 공의 가장 아래쪽도 같은 높이
        B(P.skin,0,0,.077,.232,.122,.306);
        B(P.skin,0,.037,.278,.219,.108,.069);
        B(P.skin,.143,.040,.075,.062,.107,.098);
      }else{
        B(P.skin,0,-.068,.025,.192,.195,.21);
        B(P.skin,-s*.092,-.045,.095,.064,.111,.105);
      }
      if(t&&left&&P.day){
        // 지우개 달린 커다란 연필
        B(0xffbf25,0,-.147,.12,.084,.524,.084);
        B(0xf48837,.029,-.147,.163,.019,.524,.009);
        B(0xffe1ac,0,.142,.12,.065,.067,.065);
        B(0x39404e,0,.19,.12,.032,.044,.032);
        B(0x94cbee,0,-.403,.12,.091,.057,.09);
        B(0xff8381,0,-.462,.12,.088,.063,.09);
        B(P.skin,0,-.078,.159,.155,.089,.061);
      }else if(t&&left){
        // 나무 자를 쥔 손
        B(0xd79b48,0,-.252,.119,.099,.75,.034);
        for(let i=0;i<18;i++)B(0x613c20,-.031,-.608+.04*i,.138,i%5===0 ? .046:.023,.009,.008);
        B(P.skin,0,-.078,.141,.155,.089,.06);
      }else if(t){
        // 손에 끼워 든 양장 출석부, 책등과 종이 단면
        B(0xe2cea3,-.051,.113,.159,.327,.429,.065);
        B(P.day?0x168777:0x812335,-.052,.113,.198,.353,.454,.021);
        B(0x561e2b,-.052,.113,.119,.353,.454,.019);
        B(0x531f2b,.107,.113,.159,.045,.46,.111);
        B(0xffe9b0,-.071,.242,.212,.198,.073,.013);
        // 출석부 표지의 작은 활자도 입체 획으로 제작
        const label=[
          [0x1c,0x7f,0x14,0x63,0x7f,0x08,0x3e,0x02,0x3e,0x20,0x3e],
          [0x11,0x11,0x17,0x29,0x45,0x01,0x00,0x3f,0x01,0x01,0x01],
          [0x22,0x22,0x3e,0x22,0x3e,0x00,0x7f,0x08,0x08,0x08,0x08]
        ];
        label.forEach((rows,n)=>rows.forEach((bits,j)=>{
          for(let i=0;i<7;i++)if(bits&(64>>i))
            B(0x37252a,-.071+(n-1)*.057+(i-3)*.006,.242+(5-j)*.005,.220,.006,.005,.005);
        }));
        B(0xd5af68,-.062,-.071,.211,.282,.011,.009);
        B(P.skin,.072,.003,.216,.085,.109,.073);
      }
    });
    if(ball)P.ball=attach(hand,matchBall(.19),0,.251,.142);
    P['arm'+side]={shoulder,elbow,hand};
  }

  function makeModel(type,day=false){
    const teacher=type==='teacher';
    const group=new THREE.Group();
    const P={teacher,day,skin:day?(teacher?0xffd4aa:0xf9ba88):(teacher?0xdab79b:0xe3a574),
      red:day?0x16a9a4:red,maroon:day?0x12637c:maroon,length:teacher ? .94:1.13};
    if(day)group.scale.setScalar(.84);
    P.pelvis=joint(group,'pelvis',0,P.length+.11,0);
    P.torso=joint(P.pelvis,'spine',0,0,0);
    upperBody(P);
    for(const s of [-1,1]){leg(P,s);arm(P,s);}
    const shade=new THREE.Mesh(new THREE.CircleGeometry(.48,16),
      new THREE.MeshBasicMaterial({color:0x040610,transparent:true,opacity:.31,depthWrite:false}));
    shade.rotation.x=-Math.PI/2;shade.scale.y=.63;
    attach(group,shade,0,.014,0);
    return {group, parts:P, height:(teacher?2.45:2.84)*group.scale.y, time:0,phase:0,motion:0,alert:0,reach:0,look:0};
  }

  function Monster(type, scene, world, cfg) {
    this.type = type; this.world = world; this.cfg = cfg; this.mc = cfg.monsters[type];
    const model = makeModel(type);
    this.model = model; this.root = new THREE.Group(); this.root.add(model.group); scene.add(this.root);
    this.spawn = world.spawns[type];
    // 말풍선
    this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
    this.bubble.scale.set(2.4, 0.6, 1); this.bubble.position.y = model.height + 0.35; this.bubble.visible = false; this.bubble.renderOrder = 10;
    this.root.add(this.bubble);
    this.zone = [];
    this.reset();
  }

  // 전환은 관절 모델만 교체한다. 위치, 추격 상태와 이동 경로는 그대로 둔다.
  Monster.prototype.setDay=function(day){
    if(this.model.parts.day===day)return;
    const old=this.model;
    if(!this.nightModel)this.nightModel=old;
    if(day&&!this.dayModel)this.dayModel=makeModel(this.type,true);
    this.model=day?this.dayModel:this.nightModel;
    for(const key of ['phase','time','motion','alert','reach','look'])this.model[key]=old[key];
    this.root.remove(old.group); this.root.add(this.model.group);
    this.bubble.position.y=this.model.height+.35;
    this.bubble.visible=false; this.bubbleT=0;
    this.animate(0,this.speed,10);
  };

  // 현재 열려 있는 길에서 순찰 가능한 칸만 뽑는다. 시작 교실과 문 바로 앞은 비운다.
  Monster.placeAll = function (list, w, player) {
    const cells = [], gym = [], halls = [], court = [], seen = new Set();
    const startRoom = w.cellRoom[w.idx(...w.spawns.player)];
    // 부활 시 첫 교실 문이 닫힌 경우에도 복도에서 순찰 구역을 탐색한다.
    const firstDoor = w.doors.find(d => d.roomIndex === startRoom);
    const queue = [[firstDoor.x - firstDoor.inX, firstDoor.y - firstDoor.inZ]];
    const candidates = (x,y) => {
      const p = w.cellCenter(x,y);
      return w.cellRoom[w.idx(x,y)] !== startRoom && /[.ctsmglheTV]/.test(w.ch(x,y))
        && Math.hypot(p.x-player.x, p.z-player.z) >= 20
        && !w.lineOfSight(player.x,player.z,p.x,p.z)
        && w.doors.every(d => Math.hypot(d.x-x, d.y-y) > 2)
        && w.items.concat(w.hints).every(o => Math.hypot(o.x-x,o.y-y) > 2);
    };
    // 대각선으로 모서리를 통과하지 않으므로 네 방향 탐색으로 충분하다.
    function explore(out, patrol) {
      while (queue.length) {
        const [x,y] = queue.pop(), i = w.idx(x,y);
        if (seen.has(i) || w.isBlocked(x,y)) continue;
        seen.add(i); patrol.push([x,y]);
        if (candidates(x,y)) out.push([x,y]);
        queue.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);
      }
    }
    explore(cells, halls);
    // 체육관이 잠긴 판에는 한 명만 체육관에서 순찰할 수 있다.
    if (w.spawns.volleyball) { queue.push(w.spawns.volleyball); explore(gym, court); }
    const used = [];
    const order = Math.random() < .5 ? list : list.slice().reverse();
    order.forEach((m,i) => {
      const far = ([x,y]) => used.every(([a,b]) => Math.hypot(a-x,b-y) * w.CS >= 16);
      let options = cells.filter(far);
      if (i && gym.length && Math.random() < .5 && gym.some(far)) options = gym.filter(far);
      const fresh = options.filter(([x,y]) => x !== m.spawn[0] || y !== m.spawn[1]);
      if (fresh.length) options = fresh;
      m.spawn = options[Math.floor(Math.random()*options.length)] || w.spawns[m.type];
      used.push(m.spawn);
      m.halls = halls;
      m.zone = gym.includes(m.spawn) ? court : halls;
      m.reset();
    });
  };

  Monster.prototype.reset = function () {
    const p = this.world.cellCenter(this.spawn[0], this.spawn[1]);
    this.pos = { x: p.x, z: p.z }; this.yaw = Math.PI; this.state = 'idle'; this.path = null; this.repath = 0;
    this.lost = 0; this.wait = 0; this.talkT = 3 + Math.random() * 4; this.bubbleT = 0; this.stepAcc = 0;
    this.bubble.visible = false;
    this.dismissT = 0; this.awake = 0; this.lastSeen = null; this.speed = 0;
    this.root.position.set(this.pos.x, 0, this.pos.z);
    this.root.rotation.y=this.yaw;
    this.model.phase=this.model.motion=this.model.time=this.model.alert=this.model.reach=this.model.look=0;
    this.animate(0,0,99);
  };

  Monster.prototype.say = function (kind, danger) {
    const list = (this.model.parts.day?TAG_LINES:LINES)[this.type][kind];
    const tex = TEX.speech(list[(Math.random() * list.length) | 0], danger && !this.model.parts.day);
    if (this.bubble.material.map) this.bubble.material.map.dispose();
    this.bubble.material.map = tex; this.bubble.material.needsUpdate = true;
    this.bubble.visible = true; this.bubbleT = 2.6;
  };

  Monster.prototype.onDoorClosed = function (player, door) {
    const w = this.world;
    // 닫힌 문으로 가던 경로는 즉시 버리고, 문밖에서 잠시 기다린 뒤 멀리 순찰한다.
    if (this.path?.some(([x,y]) => x === door.x && y === door.y)) this.path = null;
    if (w.closedRoom(this.pos) === w.closedRoom(player)) return;
    if (this.state !== 'chase' && this.state !== 'search' &&
        Math.hypot(this.pos.x-door.cx,this.pos.z-door.cz) > 6) return;
    this.state = 'waiting'; this.dismissT = 3;
    this.lastSeen = this.path = null;
    this.wait = this.repath = this.lost = 0;
    this.bubble.visible = false; this.bubbleT = 0;
  };

  Monster.prototype.pickPatrol = function (player, away = false) {
    const w = this.world, [mx, my] = w.toCell(this.pos.x, this.pos.z);
    const room = w.closedRoom(this.pos);
    const pool = room >= 0 ? w.rooms[room].cells : this.zone;
    const available = ([x,y]) => !w.isBlocked(x,y) &&
      (room >= 0 || w.closedRoom(w.cellCenter(x,y)) < 0);
    let zone = pool.filter(available);
    // 체육관에서 복도로 따라 나온 뒤 체육관 문이 닫히면 복도를 순찰한다.
    if (!zone.length && room < 0) zone = this.halls.filter(available);
    if (!zone.length) return;
    const [px,py] = w.toCell(player.x,player.z);
    const far = away ? zone.filter(([x,y]) => Math.hypot(x-px,y-py) >= 7) : [];
    for (let tries = 0; tries < 6; tries++) {
      let target;
      if (far.length) target = far[(Math.random() * far.length) | 0];
      // 가끔은 플레이어 근처를 순찰(긴장감)
      if (!target && Math.random() < (this.type === 'teacher' ? 0.4 : 0.3)) {
        const near = zone.filter(([x, y]) => Math.abs(x - px) + Math.abs(y - py) < 9);
        if (near.length) target = near[(Math.random() * near.length) | 0];
      }
      if (!target) target = zone[(Math.random() * zone.length) | 0];
      const path = w.path(mx, my, target[0], target[1]);
      if (path && path.length) { this.path = path; return; }
    }
  };

  Monster.prototype.update = function (dt, G) {
    const w = this.world, P = G.player, D = G.cfg.difficulties[G.difficulty] || {}, scale = D.monsterSpeed || 1, sightK = D.monsterSight || 1;
    this.awake += dt;
    if (this.awake < this.mc.startDelay) { this.animate(dt, 0); return; }
    if (this.state === 'idle') this.state = 'patrol';

    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, dist = Math.hypot(dx, dz);
    // 보기: 시야 거리 + 시야각 + 벽에 안 가림
    const facing = Math.cos(this.yaw) * dz + Math.sin(this.yaw) * dx; // 앞쪽 성분
    const inFov = dist < 3.5 || facing / (dist || 1) > Math.cos(Math.PI * 0.4);
    const separated = w.closedRoom(P) !== w.closedRoom(this.pos);
    const sees = !separated && dist < this.mc.sight * sightK && inFov && w.lineOfSight(this.pos.x, this.pos.z, P.x, P.z);
    // 듣기: 달리기 소리, 오답 소리
    const hears = !separated && G.noise > 0 && dist < G.noise;

    if (this.state === 'waiting' && !sees) {
      this.dismissT -= dt;
      if (this.dismissT <= 0) {
        this.state = 'patrol';
        this.pickPatrol(P, true);
      }
    }
    if (sees) {
      if (this.state !== 'chase') {
        this.say('chase', true);
        if (G.day) SFX.tag();
        else if (this.type === 'teacher') SFX.chime(); else SFX.whistle();
      }
      this.state = 'chase'; this.lost = 0; this.lastSeen = { x: P.x, z: P.z };
    } else if (this.state === 'chase') {
      this.lost += dt;
      if (this.lost > this.mc.giveUp) { this.state = 'search'; this.path = null; this.say('lost'); }
    } else if (hears && this.state !== 'chase' && this.state !== 'waiting') {
      this.state = 'search'; this.lastSeen = { x: P.x, z: P.z }; this.path = null;
    }

    let speed = this.mc.walk;
    if (this.state === 'chase') speed = this.mc.chase;
    else if (this.state === 'search') speed = (this.mc.walk + this.mc.chase) / 2;
    speed *= scale * .95; // 모든 난이도에서 순찰·수색·추격 속도 5% 완화

    // 목표 정하기
    let goal = null;
    if (this.state === 'chase') {
      if (sees && dist < 2.4) goal = { x: P.x, z: P.z, direct: true };
      else {
        this.repath -= dt;
        if (this.repath <= 0 || !this.path || !this.path.length) {
          const [mx, my] = w.toCell(this.pos.x, this.pos.z), t = w.toCell(this.lastSeen.x, this.lastSeen.z);
          this.path = w.path(mx, my, t[0], t[1]); this.repath = 0.35;
        }
      }
    } else if (this.state === 'search') {
      if (!this.path) {
        const [mx, my] = w.toCell(this.pos.x, this.pos.z), t = w.toCell(this.lastSeen.x, this.lastSeen.z);
        this.path = w.path(mx, my, t[0], t[1]) || [];
      }
      if (!this.path.length) {
        this.wait += dt; this.yaw += dt * 1.5; speed = 0;
        if (this.wait > 2.5) { this.wait = 0; this.state = 'patrol'; this.path = null; }
      }
    } else if (this.state === 'patrol') {
      if (!this.path || !this.path.length) {
        this.wait += dt; speed = 0;
        if (this.wait > 1.2) { this.wait = 0; this.pickPatrol(P); }
      }
      this.talkT -= dt;
      if (this.talkT <= 0 && dist < 22) { this.say('patrol'); this.talkT = 7 + Math.random() * 7; }
    }

    if (!goal && this.path && this.path.length) {
      const c = w.cellCenter(this.path[0][0], this.path[0][1]);
      goal = c;
      if (Math.hypot(c.x - this.pos.x, c.z - this.pos.z) < 0.35) { this.path.shift(); }
    }

    // 이동
    let moved = 0;
    if (goal && speed > 0) {
      const gx = goal.x - this.pos.x, gz = goal.z - this.pos.z, gd = Math.hypot(gx, gz);
      if (gd > 0.01) {
        const step = Math.min(gd, speed * dt);
        const ox = this.pos.x, oz = this.pos.z;
        this.pos.x += gx / gd * step; this.pos.z += gz / gd * step;
        w.collide(this.pos, 0.32);
        moved = Math.hypot(this.pos.x - ox, this.pos.z - oz);
        const want = Math.atan2(gx, gz);
        let d = want - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        this.yaw += d * Math.min(1, dt * 8);
      }
    }
    if (this.state === 'chase' && sees) {
      const want = Math.atan2(dx, dz); let d = want - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.yaw += d * Math.min(1, dt * 6);
    }
    this.speed = moved / Math.max(dt, 1e-4);

    // 발소리
    this.stepAcc += moved;
    const stride = this.type === 'teacher' ? 0.9 : 1.15;
    if (this.stepAcc > stride) { this.stepAcc = 0; if(dist<20 && G.day) SFX.noise(.08,'lowpass',650,.1*(1-dist/20));
      else if (dist < 20) SFX.monsterStep(Math.max(0, 1 - dist / 20) * (this.state === 'chase' ? 1 : 0.6)); }

    this.root.position.set(this.pos.x, 0, this.pos.z);
    this.root.rotation.y = this.yaw;
    const bearing = sees ? Math.atan2(dx, dz) - this.yaw : 0;
    this.animate(dt, this.speed, dist, Math.atan2(Math.sin(bearing),Math.cos(bearing)));

    if (this.bubbleT > 0) { this.bubbleT -= dt; if (this.bubbleT <= 0) this.bubble.visible = false; }
    return separated ? undefined : dist;
  };

  // 걸음의 지지 구간에서는 발을 지면에 고정하고, 반대쪽 무릎만 굽힌다.
  function stepLeg(leg,cycle,span,hipHeight,L,move){
    const t=cycle%2, swing=t>=1, u=swing?t-1:t;
    const lift=swing?Math.sin(Math.PI*u)*move:0;
    const z=span*(swing ? 2*u*u*(3-2*u)-1 : 1-2*u);
    const y=hipHeight-.111-lift*.155;
    const bend=2*Math.acos(clamp(Math.hypot(z,y)/L,0,1));
    const a=-Math.atan2(z,y)-bend*.5;
    leg.hip.rotation.x=a;
    leg.knee.rotation.x=bend;
    leg.foot.rotation.x=-a-bend+.17*lift;
  }
  function pose(model,dt,speed,dist,chasing,yawOffset=0,duck=0) {
    const P=model.parts,t=P.teacher;
    const stride=t ? .9:1.15;
    model.motion+=(clamp(speed/1.4,0,1)-model.motion)*(1-Math.exp(-dt*15));
    const move=model.motion;
    model.time+=dt;
    model.phase=(model.phase+dt*speed/stride)%2;
    const smooth=1-Math.exp(-dt*8);
    model.alert+=((chasing?1:0)-model.alert)*smooth;
    model.reach+=((chasing?clamp((5-dist)/2.6,0,1):0)-model.reach)*smooth;
    model.look+=(clamp(yawOffset,-.75,.75)-model.look)*smooth;
    const phase=model.phase,clock=model.time,A=model.alert,R=model.reach*(1-duck)*(P.day ? .16 : 1);
    const sw=Math.cos(phase*Math.PI)*move, lift=Math.sin(phase*Math.PI)*move;
    const span=stride*.5*move*(1-.56*duck);
    const dy=(1-2*(phase%1))*span;
    const hipHeight=.111+Math.sqrt(P.length*P.length-dy*dy)-.008-duck*(t ? .085:.422);
    P.pelvis.position.y=hipHeight;
    stepLeg(P.legL,phase,span,hipHeight,P.length,move);
    stepLeg(P.legR,phase+1,span,hipHeight,P.length,move);
    const tilt=.035+.10*A+.045*R+.012*Math.sin(clock*2.4)+duck*(t ? .05:.19);
    P.torso.rotation.set(tilt,.072*sw,.028*lift);
    const stare=Math.atan2(t ? .67:1.02, Math.max(1.5,dist-.27));
    const twitch=Math.tanh(5*Math.sin(clock*1.42));
    P.head.rotation.set(A*stare-tilt+.075+.027*Math.sin(clock*2.3),
      model.look-P.torso.rotation.y+(1-A)*.33*Math.sin(clock*.87),
      (t?-.15:.09)+(t ? .082:-.067)*twitch+(t?-.12:.055)*R,'YXZ');
    if(P.day){
      P.head.rotation.x=.035+.14*A-tilt;
      P.head.rotation.z=.025*Math.sin(clock*2.7);
    }else P.glow.color.setHex(t?0x87a6af:0xf2c883).lerp(t?whiteLight:hotLight,A);
    const L=P.armL,H=P.armR;
    if(t){
      L.shoulder.rotation.set(.28*sw-.08-.34*A,0,-.108);
      L.elbow.rotation.x=-.14-.06*A;
      L.hand.rotation.set(.19,.12,-.18);
      H.shoulder.rotation.set(-.20-.13*sw-.42*A,0,.035);
      H.elbow.rotation.x=-.89-.14*A;
      H.hand.rotation.set(-H.elbow.rotation.x-H.shoulder.rotation.x-tilt,-.26,-.09);
    } else {
      // 한쪽 팔꿈치를 접어 공을 떠받친다. 손목이 어깨·팔꿈치의 회전을 상쇄한다.
      const bring=.22*A+.45*R;
      L.shoulder.rotation.set(.09+.115*sw-bring,0,-.10);
      L.elbow.rotation.x=-1.56-.055*A-.12*R-.17*duck;
      L.hand.rotation.x=-L.elbow.rotation.x-L.shoulder.rotation.x-tilt;
      H.shoulder.rotation.set(-.13-.55*sw*(1-R)-2.40*R,0,.095+.25*R);
      H.elbow.rotation.x=-.13-.35*A-.30*R;
      H.hand.rotation.x=-.15*R;
    }
  }
  const whiteLight=new THREE.Color(0xc9e4ea),hotLight=new THREE.Color(0xffebc2);
  // 검토 화면도 실제 게임과 같은 모델과 관절 계산을 사용한다.
  Monster.makeModel=makeModel;
  Monster.pose=pose;
  Monster.prototype.animate = function(dt,speed,dist,yawOffset=0){
    // 문 높이는 2.5m. 열린 문 근처에서만 무릎과 허리를 굽힌다. 이동 및 판정 좌표는 유지.
    let duck=0;
    for (const door of this.world.doors) {
      if(door.locked)continue;
      const d=Math.hypot(this.pos.x-door.cx,this.pos.z-door.cz);
      duck=Math.max(duck,1-THREE.MathUtils.smoothstep(d,1.85,3.1));
    }
    pose(this.model,dt,speed,dist,this.state==='chase',yawOffset,this.model.parts.day?0:duck);
  };

  window.Monster = Monster;
})();
