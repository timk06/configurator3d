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
    let lastMousePosition = new THREE.Vector2(0, 0); 
    let hasMouseMoved = false; 
    let hoverCheckFunction = null;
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
        
        // WICHTIG: Mehr Freiheit beim Drehen
        controls.minPolarAngle = 0; // Ganz von oben schauen erlaubt
        controls.maxPolarAngle = Math.PI / 1.9; // Fast bis zum Boden (verhindert Kamera unter Boden)
        
        // Standard-Werte (werden später dynamisch überschrieben)
        controls.minDistance = 0.5;
        controls.maxDistance = 20;
        
        // Panning (Verschieben mit Rechtsklick) erlauben?
        controls.enablePan = true; 
        controls.panSpeed = 0.5;
    }
    function fitCameraToModel(model, offset = 1.5) {
        if (!camera || !controls) return;

        // 1. Bounding Box des Modells berechnen
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        
        box.getSize(size);
        box.getCenter(center);

        // 2. Größte Dimension finden (Höhe, Breite oder Tiefe)
        const maxDim = Math.max(size.x, size.y, size.z);

        // 3. Field of View (FOV) berücksichtigen
        // Wir berechnen, wie weit die Kamera weg sein muss, um das Objekt ganz zu sehen.
        const fov = camera.fov * (Math.PI / 180);
        let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));

        // 4. Faktor draufrechnen, damit es nicht am Rand klebt (offset)
        cameraZ *= offset; 

        // 5. Kamera-Position setzen
        // Wir positionieren die Kamera leicht erhöht (y) und zurückversetzt (z)
        const direction = new THREE.Vector3(0, 0.5, 1).normalize(); // Blickwinkel schräg von vorne
        const position = center.clone().add(direction.multiplyScalar(cameraZ));

        // Animation für weichen Übergang (Optional, hier setzen wir es hart für Instant-Fit)
        camera.position.copy(position);
        
        // 6. Controls anpassen
        controls.target.copy(center); // Drehpunkt ist exakt die Mitte des Modells
        
        // Dynamische Limits setzen (User kann nah ran, aber nicht ins Modell)
        controls.minDistance = maxDim * 0.2; 
        // User kann weit weg, aber nicht unendlich
        controls.maxDistance = maxDim * 5; 

        controls.update();
        
    }
     function setupHoverHandler(onHover, onHoverOut) {
        const raycaster = new THREE.Raycaster();
        let currentHovered = null;

        // Diese Funktion führt den eigentlichen Check durch
        // Wir speichern sie in einer Variable, damit wir sie auch von außen rufen können
        hoverCheckFunction = () => {
            // Wenn die Maus noch nie bewegt wurde (oder außerhalb ist), abbrechen
            if (!hasMouseMoved) return;

            raycaster.setFromCamera(lastMousePosition, camera);
            
            if(scene) scene.updateMatrixWorld(true);
            
            const intersects = raycaster.intersectObjects(scene.children, true);
            const meshHit = intersects.find(i => i.object.isMesh && i.object.visible);

            if (meshHit) {
                const hitObject = meshHit.object;
                if (currentHovered !== hitObject) {
                    if (currentHovered) onHoverOut?.(currentHovered);
                    currentHovered = hitObject;
                    onHover?.(hitObject);
                }
            } else {
                if (currentHovered) {
                    onHoverOut?.(currentHovered);
                    currentHovered = null;
                }
            }
        };

        // Event Listener aktualisiert nur die Position und ruft Check auf
        renderer.domElement.addEventListener('mousemove', (event) => {
            const rect = renderer.domElement.getBoundingClientRect();
            lastMousePosition.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            lastMousePosition.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            hasMouseMoved = true;
            hoverCheckFunction();
        });
    }

    // Neue Funktion für die API: Erzwingt ein sofortiges Update
    function triggerHoverCheck() {
        if (hoverCheckFunction) {
            hoverCheckFunction();
        }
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
                        if (object?.animations?.length) {
                            console.log('[FBX] animations:', object.animations.map(a => ({
                                name: a.name,
                                duration: a.duration,
                                tracks: a.tracks?.length || 0
                            })));
                        } else {
                            console.log('[FBX] no animations found');
                        }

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
            if (scene) scene.updateMatrixWorld(true);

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
  fitCameraToModel,
        // Model Management
        loadModel,
        setModel,
        removeCurrentModel,
        scaleModel,
        getCurrentModel,
        setupHoverHandler,
        // Interaction
        setupClickHandler,
 triggerHoverCheck, 
        // Direct access (falls nötig)
        getScene: () => scene,
        getCamera: () => camera,
        getRenderer: () => renderer
    };
}
