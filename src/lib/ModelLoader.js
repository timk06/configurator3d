// lib/ModelLoader.js
import * as THREE from 'three';
import { getMeshDisplayName, productConfig } from '@/config/productConfig';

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

                // Debug: Zeige Material-Typ
                console.log(`Mesh: "${child.name}", Material: ${child.material.type}, isMeshStandardMaterial: ${child.material.isMeshStandardMaterial}`);

                extractedLayers.push({
                    name: child.name,
                    displayName: getMeshDisplayName(child.name, modelConfig.id),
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

    // Hilfsfunktion: Bestimmt die Finish-Kategorie eines Meshes
    function getMeshFinishCategory(meshName, displayName) {
        const categories = productConfig.meshFinishCategories;

        // Prüfe feste Kategorien (skin, hair, eyes) - diese ignorieren das gewählte Finish
        for (const [catName, catData] of Object.entries(categories)) {
            if (catData.meshNames) {
                for (const name of catData.meshNames) {
                    if (meshName.includes(name) || displayName.includes(name)) {
                        return { category: catName, fixed: true, props: catData.materialProps };
                    }
                }
            }
        }

        // Prüfe variable Kategorien (clothing, footwear, equipment) - diese bekommen das gewählte Finish
        for (const [catName, meshNames] of Object.entries(categories)) {
            if (Array.isArray(meshNames)) {
                for (const name of meshNames) {
                    if (meshName.includes(name) || displayName.includes(name)) {
                        return { category: catName, fixed: false };
                    }
                }
            }
        }

        // Default: Bekommt gewähltes Finish
        return { category: 'default', fixed: false };
    }

    function applyFinish(finishConfig, modelId) {
        const model = sceneManager.getCurrentModel();
        if (!model || !finishConfig?.materialProps) return;

        model.traverse((child) => {
            if (child.isMesh && child.material) {
                const oldMat = child.material;
                const displayName = getMeshDisplayName(child.name, modelId);

                // Konvertiere zu MeshStandardMaterial falls nötig (FBX lädt oft als MeshPhongMaterial)
                if (!oldMat.isMeshStandardMaterial) {
                    const newMat = new THREE.MeshStandardMaterial({
                        color: oldMat.color ? oldMat.color.clone() : new THREE.Color(0xffffff),
                        map: oldMat.map || null,
                        normalMap: oldMat.normalMap || null,
                        emissive: oldMat.emissive ? oldMat.emissive.clone() : new THREE.Color(0x000000),
                        emissiveIntensity: oldMat.emissiveIntensity || 0,
                        transparent: oldMat.transparent,
                        opacity: oldMat.opacity,
                        side: oldMat.side,
                    });
                    child.material = newMat;
                }

                // Bestimme die Kategorie des Meshes
                const finishCategory = getMeshFinishCategory(child.name, displayName);

                let appliedProps;
                if (finishCategory.fixed) {
                    // Feste Werte für Haut, Haare, Augen
                    appliedProps = finishCategory.props;
                } else {
                    // Gewähltes Finish für Kleidung, Schuhe, Ausrüstung
                    appliedProps = finishConfig.materialProps;
                }

                child.material.metalness = appliedProps.metalness;
                child.material.roughness = appliedProps.roughness;
                child.material.needsUpdate = true;
            }
        });

        console.log(`Finish applied: ${finishConfig.name}`);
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
        applyFinish,
        getOriginalColors,
        getBaseScale
    };
}
