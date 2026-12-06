// Visionneuse legere des maquettes SimplyWoodPlan (three.js) : dalle, soleil, ombre des liteaux.
import {WebGLRenderer, Scene, Color, PerspectiveCamera, Vector3, Mesh, BoxGeometry, MeshStandardMaterial, CanvasTexture, SRGBColorSpace,
  DirectionalLight, HemisphereLight, PCFSoftShadowMap, NeutralToneMapping} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

function beton(){const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d'); g.fillStyle='#b4b6b8'; g.fillRect(0,0,512,512);
  let s=12345; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<200;i++){const x=rnd()*512,y=rnd()*512,rr=20+rnd()*80,a=0.02+rnd()*0.035; const gr=g.createRadialGradient(x,y,0,x,y,rr); const v=rnd()<.5?255:60; gr.addColorStop(0,`rgba(${v},${v},${v},${a})`); gr.addColorStop(1,`rgba(${v},${v},${v},0)`); g.fillStyle=gr; g.fillRect(x-rr,y-rr,2*rr,2*rr);}
  const t=new CanvasTexture(c); t.colorSpace=SRGBColorSpace; return t;}

window.lancerMaquette=function(o){
  const zone=o.zone, W=()=>zone.clientWidth||300, H=()=>zone.clientHeight||200;
  const r=new WebGLRenderer({antialias:true,preserveDrawingBuffer:!!o.capture}); r.setPixelRatio(Math.min(window.devicePixelRatio||1,2)); r.setSize(W(),H());
  r.shadowMap.enabled=true; r.shadowMap.type=PCFSoftShadowMap; r.toneMapping=NeutralToneMapping;
  const cv=r.domElement; cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block';
  const sc=new Scene(); sc.background=new Color('#f3f1ec');
  const cam=new PerspectiveCamera(28,W()/H(),0.5,120), cible=new Vector3(0,1.3,0);
  const az=(o.azimut||-35)*Math.PI/180, ph=(o.hauteur||78)*Math.PI/180;
  const dir0=new Vector3(Math.sin(ph)*Math.sin(az),Math.cos(ph),Math.sin(ph)*Math.cos(az));
  const MUR=!!o.mur, LIM=65*Math.PI/180;   // mur : pergola adossee, la camera reste devant le mur
  const LG=o.longueur||6, PR=o.profondeur||4, DXm=(LG+1)/2, Z1=PR/2+0.5, Z0=MUR?-(PR/2+0.2):-Z1;   // dimensions du modele (m) ; dalle = modele + 0,5 m autour
  const MT=o.haut?o.haut+0.6:3.3;   // dessus du mur (m) ; haut = point le plus haut du modele (toit en pente)
  const coins=[]; for(const x of [-DXm,DXm]) for(const y of [-0.12,MUR?MT:(o.haut?o.haut+0.05:2.75)]) for(const z of [Z0,Z1]) coins.push(new Vector3(x,y,z));
  if(o.tourne){ const base=coins.slice(); const a0=MUR?-65-(o.azimut||-35):30, a1=MUR?65-(o.azimut||-35):359; for(let a=a0;a<=a1;a+=MUR?13:30){ if(!a) continue; const c=Math.cos(a*Math.PI/180), n=Math.sin(a*Math.PI/180); for(const p of base) coins.push(new Vector3(p.x*c-p.z*n,p.y,p.x*n+p.z*c)); } }
  const tmp=new Vector3();
  function cadre(dir,c){ // recule la camera juste assez pour que dalle + pergola remplissent le cadre, et centre l'ensemble
    let d=20; cam.aspect=W()/H(); cam.updateProjectionMatrix();
    for(let k=0;k<4;k++){
      let lo=2, hi=80;
      for(let i=0;i<22;i++){ d=(lo+hi)/2; cam.position.copy(c).addScaledVector(dir,d); cam.lookAt(c); cam.updateMatrixWorld();
        let m=0; for(const p of coins){ tmp.copy(p).project(cam); m=Math.max(m,Math.abs(tmp.x),Math.abs(tmp.y)); if(tmp.z>1) m=9; }
        if(m>0.93) lo=d; else hi=d; }
      let y0=9,y1=-9,x0=9,x1=-9; for(const p of coins){ tmp.copy(p).project(cam); y0=Math.min(y0,tmp.y); y1=Math.max(y1,tmp.y); x0=Math.min(x0,tmp.x); x1=Math.max(x1,tmp.x); }
      const h=d*Math.tan(14*Math.PI/180), up=new Vector3(0,1,0).applyQuaternion(cam.quaternion), dr=new Vector3(1,0,0).applyQuaternion(cam.quaternion);
      c.addScaledVector(up,(y0+y1)/2*h).addScaledVector(dr,(x0+x1)/2*h*cam.aspect);
    }
    cam.position.copy(c).addScaledVector(dir,d); cam.lookAt(c); return d;
  }
  let d=cadre(dir0,cible);
  const dalle=new Mesh(new BoxGeometry(2*DXm,0.12,Z1-Z0), new MeshStandardMaterial({map:beton(),roughness:0.95,metalness:0}));
  dalle.position.set(0,-0.06,(Z0+Z1)/2); dalle.receiveShadow=true; sc.add(dalle);
  if(MUR){ const mur=new Mesh(new BoxGeometry(2*DXm,MT+0.12,0.2), new MeshStandardMaterial({color:new Color('#f2eee6'),roughness:0.95,metalness:0})); mur.position.set(0,(MT-0.12)/2,-PR/2-0.1); mur.receiveShadow=true; mur.castShadow=true; sc.add(mur); }
  const sun=new DirectionalLight(new Color('#ffe6cc'),2.8), sa=(MUR?-55:-125)*Math.PI/180, se=55*Math.PI/180;
  sun.position.set(20*Math.cos(se)*Math.sin(sa),20*Math.sin(se),20*Math.cos(se)*Math.cos(sa)); sun.castShadow=true;
  const m=(Math.min(W(),H())<500)?2048:4096; sun.shadow.mapSize.set(m,m);
  const c=sun.shadow.camera; c.left=-(DXm+1.7);c.right=DXm+1.7;c.top=4.2;c.bottom=-4.2;c.near=8;c.far=32; sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.01; sun.shadow.radius=1.5;
  sc.add(sun); sc.add(new HemisphereLight(new Color('#dfe8ff'),new Color('#cdb89c'),2.0));
  const fill=new DirectionalLight('#eef2ff',0.5); fill.position.set(8,6,10); sc.add(fill);
  const ctl=new OrbitControls(cam,cv); ctl.target.copy(cible); ctl.enablePan=false; ctl.enableZoom=true; ctl.zoomSpeed=0.8; ctl.minDistance=d*0.35; ctl.maxDistance=d*1.15; ctl.enableDamping=true;
  ctl.minPolarAngle=5*Math.PI/180; ctl.maxPolarAngle=150*Math.PI/180;   // on peut passer sous la dalle pour voir la structure par en dessous ctl.autoRotate=!!o.tourne; ctl.autoRotateSpeed=MUR?-1.5:-2;
  if(MUR){ ctl.minAzimuthAngle=-78*Math.PI/180; ctl.maxAzimuthAngle=78*Math.PI/180; }
  ctl.update();
  cv.style.touchAction='pan-y';
  let repos=null, touche=false; ctl.addEventListener('start',()=>{touche=true; ctl.autoRotate=false; clearTimeout(repos);});
  ctl.addEventListener('end',()=>{ if(o.tourne) repos=setTimeout(()=>ctl.autoRotate=true,3000); });
  // molette seule = defilement de la page ; pincement ou Ctrl+molette = zoom
  zone.addEventListener('wheel',e=>{ if(!e.ctrlKey) e.stopPropagation(); },{capture:true});
  if(!o.capture){ const bx=document.createElement('div'); bx.style.cssText='position:absolute;right:10px;bottom:10px;display:flex;gap:6px;z-index:1';
    for(const [t,f,n] of [['+',0.8,'Zoomer'],['−',1.25,'Dézoomer']]){ const b=document.createElement('button'); b.textContent=t; b.setAttribute('aria-label',n);
      b.style.cssText='width:34px;height:34px;border:0;border-radius:17px;background:rgba(255,255,255,.95);box-shadow:0 2px 6px rgba(0,0,0,.16);font:600 20px/1 system-ui,sans-serif;color:#2b2a27;cursor:pointer;padding:0';
      b.addEventListener('click',()=>{ touche=true; ctl.autoRotate=false; const v2=cam.position.clone().sub(ctl.target); const L=Math.min(ctl.maxDistance,Math.max(ctl.minDistance,v2.length()*f)); cam.position.copy(ctl.target).addScaledVector(v2.normalize(),L); ctl.update(); });
      bx.appendChild(b); }
    zone.appendChild(bx); }
  const et=(o.etiquettes||[]).map(e=>{const b=document.createElement('div'); b.className='et'; b.textContent=e.texte; b.style.color=e.couleur; b.style.position='absolute'; b.style.transform='translate(-50%,-50%)'; zone.appendChild(b); return {b,p:new Vector3(...e.position)};});
  const v=new Vector3();
  function taille(){ r.setSize(W(),H()); cam.aspect=W()/H(); cam.updateProjectionMatrix();
    if(!touche){ const n=cadre(dir0,ctl.target.set(0,1.3,0)); ctl.minDistance=n*0.35; ctl.maxDistance=n*1.15; ctl.update(); } }
  window.addEventListener('resize',taille);
  new GLTFLoader().load(o.modele, g=>{
    g.scene.traverse(x=>{ if(x.isMesh){ const eclaire=!x.material.isMeshBasicMaterial; x.castShadow=eclaire; x.receiveShadow=eclaire;
      if(x.material.map){ x.material.map.anisotropy=r.capabilities.getMaxAnisotropy(); x.material.color.setRGB(1.12,1.12*0.97,1.12*0.93); x.material.roughness=0.8; } } });
    sc.add(g.scene); zone.insertBefore(cv,zone.firstChild);
    r.render(sc,cam); r.shadowMap.autoUpdate=false;      // scene fixe : l'ombre n'est calculee qu'une fois
    (function boucle(){ requestAnimationFrame(boucle);
      if(MUR&&ctl.autoRotate){ const t=ctl.getAzimuthalAngle(); if(t>LIM) ctl.autoRotateSpeed=1.5; else if(t<-LIM) ctl.autoRotateSpeed=-1.5; }
      ctl.update(); dalle.visible=cam.position.y>-0.12;   // vue d'en dessous : la dalle s'efface
      r.render(sc,cam);
      for(const e of et){ v.copy(e.p).project(cam); e.b.style.left=((v.x+1)/2*W())+'px'; e.b.style.top=((1-v.y)/2*H())+'px'; } })();
    requestAnimationFrame(()=>{ o.pret&&o.pret(); document.title+=' '; window.__pret=true; });
  }, undefined, ()=>o.erreur&&o.erreur());
};
