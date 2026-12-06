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
  const cam=new PerspectiveCamera(28,W()/H(),0.5,120), cible=new Vector3(0,1.15,0);
  const dist=()=>{const a=W()/H(); return 15.6*Math.max(1,1.45/a);};
  const az=(o.azimut||-35)*Math.PI/180, ph=(o.hauteur||78)*Math.PI/180; let d=dist();
  cam.position.set(cible.x+d*Math.sin(ph)*Math.sin(az), cible.y+d*Math.cos(ph), cible.z+d*Math.sin(ph)*Math.cos(az));
  const dalle=new Mesh(new BoxGeometry(7,0.12,5), new MeshStandardMaterial({map:beton(),roughness:0.95,metalness:0}));
  dalle.position.y=-0.06; dalle.receiveShadow=true; sc.add(dalle);
  const sun=new DirectionalLight(new Color('#ffe6cc'),2.8), sa=-125*Math.PI/180, se=55*Math.PI/180;
  sun.position.set(20*Math.cos(se)*Math.sin(sa),20*Math.sin(se),20*Math.cos(se)*Math.cos(sa)); sun.castShadow=true;
  const m=(Math.min(W(),H())<500)?2048:4096; sun.shadow.mapSize.set(m,m);
  const c=sun.shadow.camera; c.left=-5.2;c.right=5.2;c.top=4.2;c.bottom=-4.2;c.near=8;c.far=32; sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.01; sun.shadow.radius=1.5;
  sc.add(sun); sc.add(new HemisphereLight(new Color('#dfe8ff'),new Color('#cdb89c'),2.0));
  const fill=new DirectionalLight('#eef2ff',0.5); fill.position.set(8,6,10); sc.add(fill);
  const ctl=new OrbitControls(cam,cv); ctl.target.copy(cible); ctl.enablePan=false; ctl.enableZoom=false; ctl.enableDamping=true;
  ctl.minPolarAngle=5*Math.PI/180; ctl.maxPolarAngle=88*Math.PI/180; ctl.autoRotate=!!o.tourne; ctl.autoRotateSpeed=-2; ctl.update();
  cv.style.touchAction='pan-y';
  let repos=null; ctl.addEventListener('start',()=>{ctl.autoRotate=false; clearTimeout(repos);});
  ctl.addEventListener('end',()=>{ if(o.tourne) repos=setTimeout(()=>ctl.autoRotate=true,3000); });
  const et=(o.etiquettes||[]).map(e=>{const b=document.createElement('div'); b.className='et'; b.textContent=e.texte; b.style.color=e.couleur; b.style.position='absolute'; b.style.transform='translate(-50%,-50%)'; zone.appendChild(b); return {b,p:new Vector3(...e.position)};});
  const v=new Vector3();
  function taille(){ r.setSize(W(),H()); cam.aspect=W()/H(); cam.updateProjectionMatrix();
    const n=dist(), dir=cam.position.clone().sub(ctl.target).normalize(); cam.position.copy(ctl.target).addScaledVector(dir,n); }
  window.addEventListener('resize',taille);
  new GLTFLoader().load(o.modele, g=>{
    g.scene.traverse(x=>{ if(x.isMesh){ const eclaire=!x.material.isMeshBasicMaterial; x.castShadow=eclaire; x.receiveShadow=eclaire;
      if(x.material.map){ x.material.map.anisotropy=r.capabilities.getMaxAnisotropy(); x.material.color.setRGB(1.12,1.12*0.97,1.12*0.93); x.material.roughness=0.8; } } });
    sc.add(g.scene); zone.insertBefore(cv,zone.firstChild);
    r.render(sc,cam); r.shadowMap.autoUpdate=false;      // scene fixe : l'ombre n'est calculee qu'une fois
    (function boucle(){ requestAnimationFrame(boucle); ctl.update(); r.render(sc,cam);
      for(const e of et){ v.copy(e.p).project(cam); e.b.style.left=((v.x+1)/2*W())+'px'; e.b.style.top=((1-v.y)/2*H())+'px'; } })();
    requestAnimationFrame(()=>{ o.pret&&o.pret(); document.title+=' '; window.__pret=true; });
  }, undefined, ()=>o.erreur&&o.erreur());
};
