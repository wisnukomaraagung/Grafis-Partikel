/* ─── RENDERER ─── */
var canvas   = document.getElementById('c');
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);

/* globals */
var scene      = null;
var camera     = null;
var animId     = null;
var pMesh      = null;
var boxMesh    = null;
var velocities = [];
var lifetimes  = [];
var magicTime  = 0;

function resize() {
  var w = window.innerWidth;
  var headerHeight = document.querySelector('header').offsetHeight || 0;
  var tabsHeight = document.querySelector('.tabs').offsetHeight || 0;
  var infoHeight = document.querySelector('.info-bar').offsetHeight || 0;
  var h = window.innerHeight - headerHeight - tabsHeight - infoHeight;
  if (h < 200) h = 200;
  renderer.setSize(w, h);
  if (camera) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
resize();

/* ─── HELPER: tekstur lingkaran ─── */
function makeCircleTexture(innerColor, outerColor) {
  var size = 64;
  var c    = document.createElement('canvas');
  c.width  = size;
  c.height = size;
  var ctx  = c.getContext('2d');
  var grad = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

function makeGradientTexture(topColor, bottomColor) {
  var w = 512, h = 512;
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  var ctx = c.getContext('2d');
  var grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  return new THREE.CanvasTexture(c);
}

var ENV_CONFIG = {
  smoke: {
    top: '#4a4a55', bottom: '#14141c',
    fog: 0x222228, fogNear: 10, fogFar: 50
  },
  explosion: {
    top: '#5c2010', bottom: '#080808',
    fog: 0x1a0800, fogNear: 15, fogFar: 80
  },
  rain: {
    top: '#6a7f96', bottom: '#1a2a3a',
    fog: 0x2a3d50, fogNear: 20, fogFar: 90,
    ground: true
  },
  magic: {
    top: '#5c3a9e', bottom: '#12061f',
    fog: 0x2a1048, fogNear: 8, fogFar: 45
  }
};

function setupEnvironment(sceneName) {
  var cfg = ENV_CONFIG[sceneName];
  scene.background = makeGradientTexture(cfg.top, cfg.bottom);
  scene.fog = new THREE.Fog(cfg.fog, cfg.fogNear, cfg.fogFar);

  if (cfg.ground) {
    var groundGeo = new THREE.PlaneGeometry(90, 90);
    var groundMat = new THREE.MeshStandardMaterial({
      color: 0x1e3344,
      roughness: 0.92,
      metalness: 0.05
    });
    var ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -8;
    scene.add(ground);
  }
}

function addBoxObject(position, color) {
  var boxGeo = new THREE.BoxGeometry(2.2, 2.2, 2.2);
  var boxMat = new THREE.MeshStandardMaterial({
    color: color || 0x4ecdc4,
    roughness: 0.45,
    metalness: 0.15
  });
  boxMesh = new THREE.Mesh(boxGeo, boxMat);
  boxMesh.position.copy(position || new THREE.Vector3(0, 1.2, 0));
  scene.add(boxMesh);

  var keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(4, 8, 6);
  scene.add(keyLight);

  var fillLight = new THREE.AmbientLight(0xffffff, 0.35);
  scene.add(fillLight);
}

/* ═══════════════════════════════
   1. ASAP
═══════════════════════════════ */
function initSmoke() {
  scene  = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
  camera.position.set(0, 4, 14);
  camera.lookAt(0, 4, 0);

  var jumlah_titik = 600;
  var pGeo         = new THREE.BufferGeometry();
  var posisi_array = [];
  velocities       = [];

  for (var i = 0; i < jumlah_titik; i++) {
    posisi_array.push(
      (Math.random() - 0.5) * 3,
      Math.random() * 10,
      (Math.random() - 0.5) * 3
    );
    velocities.push(new THREE.Vector3(
      (Math.random() - 0.5) * 0.015,
      Math.random() * 0.035 + 0.008,
      (Math.random() - 0.5) * 0.015
    ));
  }

  pGeo.setAttribute('position', new THREE.Float32BufferAttribute(posisi_array, 3));

  var smokeTex = makeCircleTexture('rgba(210,210,210,0.7)', 'rgba(180,180,180,0)');
  var pMat = new THREE.PointsMaterial({
    size: 0.6, color: 0xcccccc, map: smokeTex,
    transparent: true, depthTest: false, alphaTest: 0.01, opacity: 0.5
  });

  pMesh = new THREE.Points(pGeo, pMat);
  scene.add(pMesh);
  addBoxObject(new THREE.Vector3(0, 1.2, 0), 0x5edfff);
}

function animateSmoke() {
  animId = requestAnimationFrame(animateSmoke);
  var positions = pMesh.geometry.attributes.position.array;
  var n = positions.length / 3;
  for (var i = 0; i < n; i++) {
    positions[i*3]     += velocities[i].x;
    positions[i*3 + 1] += velocities[i].y;
    positions[i*3 + 2] += velocities[i].z;
    if (positions[i*3 + 1] > 10) {
      positions[i*3]     = (Math.random() - 0.5) * 3;
      positions[i*3 + 1] = 0;
      positions[i*3 + 2] = (Math.random() - 0.5) * 3;
    }
  }
  pMesh.geometry.attributes.position.needsUpdate = true;
  if (boxMesh) boxMesh.rotation.y += 0.01;
  renderer.render(scene, camera);
}

/* ═══════════════════════════════
   2. LEDAKAN
═══════════════════════════════ */
function initExplosion() {
  scene  = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(70, canvas.clientWidth / canvas.clientHeight, 0.1, 200);
  camera.position.set(0, 0, 22);
  camera.lookAt(0, 0, 0);
  buildBurst();
  addBoxObject(new THREE.Vector3(0, -3.5, 0), 0xffaa33);
}

function buildBurst() {
  if (pMesh) scene.remove(pMesh);
  var jumlah_titik = 1000;
  var pGeo         = new THREE.BufferGeometry();
  var posisi_array = [];
  var color_array  = [];
  velocities = [];
  lifetimes  = [];

  for (var i = 0; i < jumlah_titik; i++) {
    posisi_array.push(0, 0, 0);
    var theta = Math.random() * Math.PI * 2;
    var phi   = Math.random() * Math.PI;
    var spd   = Math.random() * 0.28 + 0.05;
    velocities.push(new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta) * spd,
      Math.sin(phi) * Math.sin(theta) * spd,
      Math.cos(phi) * spd
    ));
    lifetimes.push(1.0);
    var t = Math.random();
    color_array.push(1, t * 0.6, 0);
  }

  pGeo.setAttribute('position', new THREE.Float32BufferAttribute(posisi_array, 3));
  pGeo.setAttribute('color',    new THREE.Float32BufferAttribute(color_array, 3));

  var fireTex = makeCircleTexture('rgba(255,200,80,1)', 'rgba(255,80,0,0)');
  var pMat = new THREE.PointsMaterial({
    size: 0.35, map: fireTex,
    transparent: true, depthTest: false, vertexColors: true, opacity: 1.0
  });

  pMesh = new THREE.Points(pGeo, pMat);
  scene.add(pMesh);
}

function animateExplosion() {
  animId = requestAnimationFrame(animateExplosion);
  var positions = pMesh.geometry.attributes.position.array;
  var colors    = pMesh.geometry.attributes.color.array;
  var n         = positions.length / 3;
  var allDead   = true;

  for (var i = 0; i < n; i++) {
    if (lifetimes[i] > 0) {
      allDead = false;
      positions[i*3]     += velocities[i].x;
      positions[i*3 + 1] += velocities[i].y;
      positions[i*3 + 2] += velocities[i].z;
      velocities[i].x *= 0.97;
      velocities[i].y *= 0.97;
      velocities[i].y -= 0.004;
      velocities[i].z *= 0.97;
      lifetimes[i] -= 0.007;
      colors[i*3 + 1] = Math.max(0, lifetimes[i] * 0.5);
    }
  }

  pMesh.geometry.attributes.position.needsUpdate = true;
  pMesh.geometry.attributes.color.needsUpdate    = true;
  pMesh.material.opacity = Math.max(0.05, lifetimes[Math.floor(n / 2)]);

  if (allDead) buildBurst();
  if (boxMesh) {
    boxMesh.rotation.x += 0.01;
    boxMesh.rotation.y += 0.012;
  }
  renderer.render(scene, camera);
}

/* ═══════════════════════════════
   3. HUJAN
═══════════════════════════════ */
function initRain() {
  scene  = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, canvas.clientWidth / canvas.clientHeight, 0.1, 200);
  camera.position.set(0, 8, 28);
  camera.lookAt(0, 0, 0);

  var jumlah_titik = 2500;
  var pGeo         = new THREE.BufferGeometry();
  var posisi_array = [];
  velocities = [];

  for (var i = 0; i < jumlah_titik; i++) {
    posisi_array.push(
      (Math.random() - 0.5) * 40,
      Math.random() * 24 - 6,
      (Math.random() - 0.5) * 30
    );
    velocities.push(new THREE.Vector3(
      0.012,
      -(Math.random() * 0.28 + 0.18),
      0
    ));
  }

  pGeo.setAttribute('position', new THREE.Float32BufferAttribute(posisi_array, 3));
  var pMat = new THREE.PointsMaterial({
    size: 0.07, color: 0x88ccff, transparent: true, opacity: 0.75, depthTest: false
  });
  pMesh = new THREE.Points(pGeo, pMat);
  scene.add(pMesh);
  addBoxObject(new THREE.Vector3(0, -5.8, 0), 0x2c93ff);
}

function animateRain() {
  animId = requestAnimationFrame(animateRain);
  var positions = pMesh.geometry.attributes.position.array;
  var n = positions.length / 3;
  for (var i = 0; i < n; i++) {
    positions[i*3]     += velocities[i].x;
    positions[i*3 + 1] += velocities[i].y;
    if (positions[i*3 + 1] < -8) {
      positions[i*3]     = (Math.random() - 0.5) * 40;
      positions[i*3 + 1] = 16;
      positions[i*3 + 2] = (Math.random() - 0.5) * 30;
    }
  }
  pMesh.geometry.attributes.position.needsUpdate = true;
  if (boxMesh) boxMesh.rotation.y += 0.008;
  renderer.render(scene, camera);
}

/* ═══════════════════════════════
   4. EFEK SIHIR
═══════════════════════════════ */
function initMagic() {
  scene  = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
  camera.position.set(0, 0, 14);
  camera.lookAt(0, 0, 0);
  magicTime = 0;

  var jumlah_titik = 1500;
  var pGeo         = new THREE.BufferGeometry();
  var posisi_array = [];
  var color_array  = [];
  velocities = [];

  for (var i = 0; i < jumlah_titik; i++) {
    var angle  = (i / jumlah_titik) * Math.PI * 2 * 8;
    var radius = (i / jumlah_titik) * 5;
    var yPos   = (i / jumlah_titik) * 10 - 5;
    posisi_array.push(
      Math.cos(angle) * radius,
      yPos,
      Math.sin(angle) * radius
    );
    velocities.push({
      angle:  angle,
      radius: radius,
      speed:  0.018 + Math.random() * 0.012,
      baseY:  yPos,
      amp:    Math.random() * 0.6
    });
    var hue = (i / jumlah_titik) * 360;
    var col = new THREE.Color('hsl(' + hue + ', 100%, 65%)');
    color_array.push(col.r, col.g, col.b);
  }

  pGeo.setAttribute('position', new THREE.Float32BufferAttribute(posisi_array, 3));
  pGeo.setAttribute('color',    new THREE.Float32BufferAttribute(color_array, 3));

  var magicTex = makeCircleTexture('rgba(255,220,255,1)', 'rgba(180,100,255,0)');
  var pMat = new THREE.PointsMaterial({
    size: 0.14, map: magicTex,
    transparent: true, depthTest: false, vertexColors: true, opacity: 0.92, alphaTest: 0.01
  });

  pMesh = new THREE.Points(pGeo, pMat);
  scene.add(pMesh);
  addBoxObject(new THREE.Vector3(0, -4.2, 0), 0xb871ff);
}

function animateMagic() {
  animId = requestAnimationFrame(animateMagic);
  magicTime += 0.012;
  var positions = pMesh.geometry.attributes.position.array;
  var colors    = pMesh.geometry.attributes.color.array;
  var n         = positions.length / 3;

  for (var i = 0; i < n; i++) {
    var v = velocities[i];
    v.angle += v.speed;
    var r = v.radius + Math.sin(magicTime + i * 0.04) * 0.4;
    positions[i*3]     = Math.cos(v.angle) * r;
    positions[i*3 + 1] = v.baseY + Math.sin(magicTime * 0.8 + i * 0.012) * v.amp;
    positions[i*3 + 2] = Math.sin(v.angle) * r;
    var hue = ((i / n) * 360 + magicTime * 60) % 360;
    var col = new THREE.Color('hsl(' + hue + ', 100%, 65%)');
    colors[i*3]     = col.r;
    colors[i*3 + 1] = col.g;
    colors[i*3 + 2] = col.b;
  }

  pMesh.geometry.attributes.position.needsUpdate = true;
  pMesh.geometry.attributes.color.needsUpdate    = true;
  if (boxMesh) {
    boxMesh.rotation.x += 0.006;
    boxMesh.rotation.y += 0.014;
  }
  renderer.render(scene, camera);
}

/* ─── SWITCH SCENE ─── */
var LABELS = {
  smoke:     'Asap',
  explosion: 'Ledakan',
  rain:      'Hujan',
  magic:     'Efek Sihir'
};
var INFO = {
  smoke:     'Partikel asap bergerak ke atas dengan kecepatan acak dan menyebar ke kiri/kanan.',
  explosion: 'Partikel meledak dari satu titik ke segala arah 3D dengan perlambatan dan gravitasi.',
  rain:      'Ribuan partikel jatuh dari atas layar dengan kecepatan berbeda.',
  magic:     'Partikel berputar dalam spiral heliks 3D.'
};
var INITS = { smoke: initSmoke, explosion: initExplosion, rain: initRain, magic: initMagic };
var ANIMS = { smoke: animateSmoke, explosion: animateExplosion, rain: animateRain, magic: animateMagic };

function switchScene(name, btn) {
  if (animId !== null) {
    cancelAnimationFrame(animId);
    animId = null;
  }
  pMesh = null; boxMesh = null; velocities = []; lifetimes = [];

  document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
  btn.classList.add('active');

  document.getElementById('scene-label').textContent = LABELS[name];
  document.getElementById('info-bar').textContent    = INFO[name];

  INITS[name]();
  setupEnvironment(name);
  ANIMS[name]();
}

/* ─── TAB & START ─── */
document.querySelectorAll('.tab-btn').forEach(function(btn) {
  btn.addEventListener('click', function() {
    switchScene(btn.getAttribute('data-scene'), btn);
  });
});

var firstTab = document.querySelector('.tab-btn[data-scene="smoke"]');
switchScene('smoke', firstTab);
