// lib/ModelLoader.js
import * as THREE from 'three';

export function createModelLoader(sceneManager) {
    let baseScale = 1;
    const originalColors = new Map();

    function normalizeModelSize(model, targetHeight = 2.5) {
        model.scale.setScalar(1);
        model.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);

        const maxDimension = Math.max(size.x, size.y, size.z);
        if (maxDimension === 0) return;

        const scale = targetHeight / maxDimension;
        baseScale = scale;

        model.scale.setScalar(scale);

        box.setFromObject(model);
        const center = new THREE.Vector3();
        box.getCenter(center);

        model.position.x = -center.x;
        model.position.z = -center.z;
        model.position.y = -box.min.y;

        console.log(`Model normalized. MaxDim: ${maxDimension}, BaseScale: ${scale}`);
    }

    function applySize(sizeFactor) {
        const model = sceneManager.getCurrentModel();
        if (!model) return;

        const finalScale = baseScale * sizeFactor;
        model.scale.setScalar(finalScale);
        console.log(`Size applied. Base: ${baseScale}, Factor: ${sizeFactor}, Final: ${finalScale}`);
    }

    async function loadModel(modelConfig) {
        originalColors.clear();

        const data = await sceneManager.loadModel(modelConfig.filePath);
        const model = data.scene;

        model.scale.setScalar(1);
        model.updateMatrixWorld(true);

        const extractedLayers = [];
        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;

                if (child.material) {
                    child.material = child.material.clone();
                    if (child.material.map) {
                        child.material.map.colorSpace = THREE.SRGBColorSpace;
                    }
                    child.material.emissive = child.material.emissive || new THREE.Color(0x000000);
                    child.material.emissiveIntensity = 0;
                }

                extractedLayers.push({
                    name: child.name,
                    displayName: child.name.replace(/_/g, ' '),
                    meshRef: child,
                    visible: child.visible,
                    currentColor: '#' + (child.material.color ? child.material.color.getHexString() : 'ffffff')
                });
            }
        });

        sceneManager.setModel(model);
        normalizeModelSize(model, 2.5);
        sceneManager.fitCameraToModel(model, 1.8);
        return extractedLayers;
    }

    function getOriginalColors() {
        return originalColors;
    }

    function getBaseScale() {
        return baseScale;
    }

    return {
        loadModel,
        applySize,
        getOriginalColors,
        getBaseScale
    };
}