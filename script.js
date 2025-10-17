// Инициализация сцены, камеры и рендерера
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000);
document.body.appendChild(renderer.domElement);

// Настройка камеры
camera.position.z = 50;

// Создание частиц
const particleCount = 300;
const particles = new THREE.Group();
scene.add(particles);

// Геометрия и материал для частиц
const particleGeometry = new THREE.SphereGeometry(0.4, 8, 8);
const particleMaterials = [
  new THREE.MeshBasicMaterial({ color: 0xff00ff, transparent: true, opacity: 0.9 }),
  new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.9 }),
  new THREE.MeshBasicMaterial({ color: 0xffff00, transparent: true, opacity: 0.9 }),
  new THREE.MeshBasicMaterial({ color: 0xff44ff, transparent: true, opacity: 0.9 }),
  new THREE.MeshBasicMaterial({ color: 0x44ffff, transparent: true, opacity: 0.9 })
];

// Функция для создания пути сердца
function createHeartPath(particleIndex, totalParticles) {
  const t = (particleIndex / totalParticles) * Math.PI * 2;
  const scale = 2.2;
  let x = 16 * Math.pow(Math.sin(t), 3);
  let y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  const finalX = x * scale;
  const finalY = y * scale;
  const z = Math.sin(t * 4) * 2;
  return new THREE.Vector3(finalX, finalY, z);
}

// Состояния анимации
let animationState = 'idle';
let animationProgress = 0;

// Создание частиц и установка их начальных позиций
const targetPositions = [];
const startPositions = [];

for (let i = 0; i < particleCount; i++) {
  const materialIndex = Math.floor(Math.random() * particleMaterials.length);
  const particle = new THREE.Mesh(particleGeometry, particleMaterials[materialIndex]);

  const targetPosition = createHeartPath(i, particleCount);
  targetPositions.push(targetPosition);

  const startPosition = new THREE.Vector3(
    (Math.random() - 0.5) * 100,
    (Math.random() - 0.5) * 100,
    (Math.random() - 0.5) * 100
  );
  startPositions.push(startPosition);

  particle.position.copy(startPosition);
  particle.userData = {
    index: i,
    speed: 0.8 + Math.random() * 0.4,
    delay: Math.random() * 2,
    materialIndex: materialIndex
  };

  particles.add(particle);
}

// Добавление свечения
const glowGeometry = new THREE.SphereGeometry(12, 32, 32);
const glowMaterial = new THREE.MeshBasicMaterial({
  color: 0xff00ff,
  transparent: true,
  opacity: 0.05,
  side: THREE.BackSide
});
const glowSphere = new THREE.Mesh(glowGeometry, glowMaterial);
scene.add(glowSphere);

// Функции управления
function startAssembly() {
  if (animationState === 'idle' || animationState === 'disassembling') {
    animationState = 'assembling';
    animationProgress = 0;
  }
}

function resetParticles() {
  if (animationState === 'assembled' || animationState === 'assembling') {
    animationState = 'disassembling';
    animationProgress = 1;
  }
}

// Анимация
let time = 0;
function animate() {
  requestAnimationFrame(animate);
  time += 0.016;

  if (animationState === 'assembling') {
    animationProgress += 0.01;
    if (animationProgress >= 1) {
      animationProgress = 1;
      animationState = 'assembled';
    }
  } else if (animationState === 'disassembling') {
    animationProgress -= 0.01;
    if (animationProgress <= 0) {
      animationProgress = 0;
      animationState = 'idle';
    }
  }

  particles.children.forEach((particle, index) => {
    const userData = particle.userData;
    const startPos = startPositions[index];
    const targetPos = targetPositions[index];

    let progress = animationProgress;

    if (animationState === 'assembling') {
      progress = Math.max(0, animationProgress - userData.delay * 0.3);
    } else if (animationState === 'disassembling') {
      progress = Math.min(1, animationProgress + userData.delay * 0.3);
    }
    progress = THREE.MathUtils.smoothstep(progress, 0, 1);

    particle.position.lerpVectors(startPos, targetPos, progress);

    if (animationState === 'assembled') {
      const pulse = Math.sin(time * userData.speed + index * 0.1) * 0.1;
      particle.position.x = targetPos.x + pulse;
      particle.position.y = targetPos.y + pulse;
      particle.position.z = targetPos.z + Math.sin(time * 2 + index) * 0.2;
    }

    const hueShift = (time * 20 + index * 0.05) % 360;
    const pulseScale = 1 + Math.sin(time * userData.speed * 2) * 0.2;
    particle.scale.setScalar(pulseScale);

    const hue = (userData.materialIndex * 72 + hueShift) % 360;
    const saturation = animationState === 'assembled' ? 1 : 0.7;
    const lightness = animationState === 'assembled' ? 0.7 : 0.5;

    particle.material.color.setHSL(hue / 360, saturation, lightness);
  });

  if (animationState === 'assembled') {
    particles.rotation.y = time * 0.1;
    particles.rotation.x = Math.sin(time * 0.05) * 0.1;
  } else {
    particles.rotation.y = time * 0.05;
  }

  if (animationState === 'assembled') {
    glowSphere.visible = true;
    glowSphere.scale.setScalar(1 + Math.sin(time) * 0.1);
    glowMaterial.opacity = 0.05 + Math.sin(time * 0.5) * 0.03;
  } else {
    glowSphere.visible = false;
  }

  renderer.render(scene, camera);
}

// Обработка изменения размера окна
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Запуск анимации
animate();
setTimeout(startAssembly, 1000);
