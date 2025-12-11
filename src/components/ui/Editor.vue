<script setup>
import { onMounted, ref } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useModel } from '@/composables/useModel';
const canvasRef = ref(null);
const { setLayers } = useModel();
onMounted(() => {
  // Scene Setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0f0f0);

  // Camera
  const camera = new THREE.PerspectiveCamera(
    75,
    canvasRef.value.clientWidth / canvasRef.value.clientHeight,
    0.1,
    1000
  );
  camera.position.set(0, 1, 3);

  // Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(canvasRef.value.clientWidth, canvasRef.value.clientHeight);
  renderer.shadowMap.enabled = true;
  canvasRef.value.appendChild(renderer.domElement);

  // Controls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 1, 0);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(5, 10, 5);
  directionalLight.castShadow = true;
  scene.add(directionalLight);

  // Ground
  const groundGeometry = new THREE.PlaneGeometry(10, 10);
  const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x999999 });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Load Model
  const loader = new GLTFLoader();
  loader.load(
  '/src/assets/models/Soldier.glb',
  (gltf) => {
    const model = gltf.scene;
    
    // Layer dynamisch extrahieren
    const extractedLayers = [];
    model.traverse((child) => {
      if (child.isMesh) {
        extractedLayers.push({
          name: child.name,
          displayName: child.name.replace(/_/g, ' '), // "vanguard_Mesh" -> "vanguard Mesh"
          meshRef: child, // Referenz zum Mesh für spätere Änderungen
          visible: child.visible,
          currentColor: '#' + child.material.color.getHexString()
        });
      }
    });
    
    // Layers an Composable übergeben
    setLayers(extractedLayers);
    
    scene.add(model);
  }
);



  // Animation Loop
  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // Handle Resize
  window.addEventListener('resize', () => {
    camera.aspect = canvasRef.value.clientWidth / canvasRef.value.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(canvasRef.value.clientWidth, canvasRef.value.clientHeight);
  });
});
</script>

<template>
  <div ref="canvasRef" class="flex w-4/5 h-screen bg-secondary"></div>
</template>

<style scoped>
</style>