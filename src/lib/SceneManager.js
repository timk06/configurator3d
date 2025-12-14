// lib/SceneManager.js
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

export function createSceneManager() {
    let scene = null;
    let camera = null;
    let renderer = null;
    let controls = null;
    let gltfLoader = null;
    let fbxLoader = null;
    let currentLoadedModel = null;
    let animationFrameId = null;
    let canvas = null;

    // ============================================
    // INIT
    // ============================================
    function init(canvasContainer) {
        canvas = canvasContainer;

        setupScene();
        setupCamera();
        setupRenderer();
        setupControls();
        setupLighting();
        setupGround();

        gltfLoader = new GLTFLoader();
        fbxLoader = new FBXLoader();

        startAnimationLoop();
        window.addEventListener('resize', handleResize);

        return { scene, camera, renderer };
    }

    function dispose() {
        window.removeEventListener('resize', handleResize);
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
        }
        renderer?.dispose();
        controls?.dispose();
    }

    // ============================================
    // SETUP FUNCTIONS
    // ============================================
    function setupScene() {
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0xfafafa);
    }

    function setupCamera() {
        camera = new THREE.PerspectiveCamera(
            50,
            canvas.clientWidth / canvas.clientHeight,
            0.1,
            1000
        );
        camera.position.set(0, 1.5, 4);
    }

    function setupRenderer() {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(canvas.clientWidth, canvas.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.2;
        canvas.appendChild(renderer.domElement);
    }

    function setupControls() {
        controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;

        controls.target.set(0, 1.25, 0);
        controls.minDistance = 2;
        controls.maxDistance = 10; // Etwas mehr Zoom-Out erlauben für große Modelle
        controls.maxPolarAngle = Math.PI / 2; // Verhindert unter den Boden schauen
    }
    function setupHoverHandler(onHover, onHoverOut) {
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let currentHovered = null;

        renderer.domElement.addEventListener('mousemove', (event) => {
           const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
        
            // 1. Alle Schnittpunkte finden
            const intersects = raycaster.intersectObjects(scene.children, true);
            
            // 2. Filtern: Wir wollen nur Meshes, die sichtbar sind
            // (Der emissive Check ist hier unnötig strikt, das Mesh muss nur existieren)
            const meshHit = intersects.find(i => i.object.isMesh );

            if (meshHit) {
          
                const hitObject = meshHit.object;

                if (currentHovered !== hitObject) {
                
                    // 1. Altes Objekt deaktivieren
                    if (currentHovered) {
                        onHoverOut?.(currentHovered);
                    }
                    
                    // 2. Neues Objekt aktivieren
                    currentHovered = hitObject;
                    onHover?.(hitObject);
                }
              
                
            } else {
                
                if (currentHovered) {
                    onHoverOut?.(currentHovered);
                    currentHovered = null;
                }
            }
        });
    }
    function setupLighting() {
        // Key Light (Hauptlicht)
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
        keyLight.position.set(5, 8, 5);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 2048;
        keyLight.shadow.mapSize.height = 2048;
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 50;
        keyLight.shadow.camera.left = -10;
        keyLight.shadow.camera.right = 10;
        keyLight.shadow.camera.top = 10;
        keyLight.shadow.camera.bottom = -10;
        keyLight.shadow.bias = -0.0001;
        scene.add(keyLight);

        // Fill Light (Aufhelllicht)
        const fillLight = new THREE.DirectionalLight(0xffffff, 0.4);
        fillLight.position.set(-5, 3, -3);
        scene.add(fillLight);

        // Rim Light (Kantenlicht)
        const rimLight = new THREE.DirectionalLight(0xffffff, 0.3);
        rimLight.position.set(0, 3, -5);
        scene.add(rimLight);

        // Ambient Light (Weiches Grundlicht)
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        // Hemisphere Light (Himmelslicht für natürlichen Look)
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcccccc, 0.4);
        hemiLight.position.set(0, 50, 0);
        scene.add(hemiLight);
    }

    function setupGround() {
        const groundGeometry = new THREE.PlaneGeometry(50, 50);
        const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.1 });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = 0;
        ground.receiveShadow = true;
        scene.add(ground);
    }

    // ============================================
    // ANIMATION
    // ============================================
    function startAnimationLoop() {
        function animate() {
            animationFrameId = requestAnimationFrame(animate);
            controls?.update();
            renderer?.render(scene, camera);
        }
        animate();
    }

    function handleResize() {
        if (!camera || !renderer || !canvas) return;
        camera.aspect = canvas.clientWidth / canvas.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    }

    // ============================================
    // MODEL MANAGEMENT
    // ============================================
    function loadModel(filePath) {
        return new Promise((resolve, reject) => {
            // Bestimme Dateityp anhand der Endung
            const extension = filePath.split('.').pop().toLowerCase();

            if (extension === 'fbx') {
                // FBX Loader gibt direkt das Objekt zurück, nicht wie GLTF mit .scene
                fbxLoader.load(
                    filePath,
                    (object) => {
                        // Wrap FBX in ein GLTF-ähnliches Objekt für konsistente API
                        resolve({ scene: object });
                    },
                    undefined,
                    reject
                );
            } else {
                // GLTF/GLB Loader
                gltfLoader.load(filePath, resolve, undefined, reject);
            }
        });
    }

    function setModel(model) {
        if (currentLoadedModel) {
            scene.remove(currentLoadedModel);
        }
        currentLoadedModel = model;
        scene.add(model);
    }

    function removeCurrentModel() {
        if (currentLoadedModel) {
            scene.remove(currentLoadedModel);
            currentLoadedModel = null;
        }
    }

    function scaleModel(scaleFactor) {
        if (currentLoadedModel) {
            currentLoadedModel.scale.setScalar(scaleFactor);
        }
    }

    function getCurrentModel() {
        return currentLoadedModel;
    }

    // ============================================
    // RAYCASTING / INTERACTION
    // ============================================
    function setupClickHandler(callback) {
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();

        // WICHTIG: 'pointerdown' ist oft besser als 'click' für 3D, 
        // aber 'click' reicht hier, wenn wir die Koordinaten fixen.
        renderer.domElement.addEventListener('click', (event) => {
            // 1. Korrektes Rect holen (wie beim Hover)
            const rect = renderer.domElement.getBoundingClientRect();
            
            // 2. Präzise Mausberechnung
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
            
            // 3. Matrix Update (wichtig!)
            if(scene) scene.updateMatrixWorld(true);

            // 4. Schnittpunkte suchen
            const intersects = raycaster.intersectObjects(scene.children, true);

            // 5. Nur sichtbare Meshes filtern
            const meshHit = intersects.find(i => i.object.isMesh && i.object.visible);

            if (meshHit) {
                // Wir übergeben das gefundene Objekt an den Callback
                callback(meshHit.object);
            } else {
                // Optional: Klick ins Leere -> Callback mit null aufrufen (zum Abwählen)
                callback(null);
            }
        });
    }

    // ============================================
    // PUBLIC API
    // ============================================
    return {
        // Lifecycle
        init,
        dispose,

        // Model Management
        loadModel,
        setModel,
        removeCurrentModel,
        scaleModel,
        getCurrentModel,
        setupHoverHandler,
        // Interaction
        setupClickHandler,

        // Direct access (falls nötig)
        getScene: () => scene,
        getCamera: () => camera,
        getRenderer: () => renderer
    };
}