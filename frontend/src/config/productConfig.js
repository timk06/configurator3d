/**
 * Product Configuration
 * Zentrale Konfiguration für den 3D-Figurenkonfigurator
 *
 * KUNDENFREUNDLICHE VERSION - nur relevante Optionen für Endkunden
 */

export const productConfig = {
  /**
   * VERFÜGBARE MODELLE / FIGURTYPEN
   */
  models: [
    {
      id: 'soldier',
      name: 'Vanguard Soldier',
      description: 'Moderner Soldat mit Rüstung und Helm',
      filePath: '/src/assets/models/Soldier.fbx',
      basePrice: 29.99,
      dimensions: { height: 18, width: 8, depth: 6 },
      available: false
    },
    {
      id: 'footballer',
      name: 'Pro Striker',
      description: 'Dynamischer Fußballspieler in Trikot-Garnitur',
      filePath: '/src/assets/models/Footballer.fbx',
      basePrice: 29.99,
      dimensions: { height: 18, width: 7, depth: 5 },
      available: true
    },
    {
      id: 'archer',
      name: 'Archer',
      description: 'Präziser Bogenschütze',
      filePath: '/src/assets/models/Archer.fbx',
      basePrice: 29.99,
      dimensions: { height: 18, width: 8, depth: 6 },
      available: false
    },
    {
      id: 'ganfaul',
      name: 'Ganfaul',
      description: 'Mächtiger Zauberer',
      filePath: '/src/assets/models/Ganfaul.fbx',
      basePrice: 34.99,
      dimensions: { height: 19, width: 9, depth: 7 },
      available: false
    },
    {
      id: 'car',
      name: 'Sportwagen',
      description: 'High-Performance Fahrzeug',
      filePath: '/src/assets/models/car.glb',
      basePrice: 49.99,
      dimensions: { height: 5, width: 10, depth: 20 },
      available: false
    }
  ],

  /**
   * GRÖSSEN-OPTIONEN
   */
  sizes: [
    {
      id: 'sm',
      label: '12 cm',
      heightCm: 12,
      scaleFactor: 0.667,
      basePrice: 24.99,
      popular: false,
      description: 'Kompakt - ideal für den Schreibtisch'
    },
    {
      id: 'md',
      label: '18 cm',
      heightCm: 18,
      scaleFactor: 1.0,
      basePrice: 34.99,
      popular: true,
      recommended: true,
      description: 'Standard - beste Preis-Leistung'
    },
    {
      id: 'lg',
      label: '25 cm',
      heightCm: 25,
      scaleFactor: 1.389,
      basePrice: 49.99,
      popular: true,
      description: 'Groß - beeindruckendes Sammlerstück'
    },
    {
      id: 'xl',
      label: '35 cm',
      heightCm: 35,
      scaleFactor: 1.944,
      basePrice: 79.99,
      popular: false,
      description: 'Premium - maximale Detaildarstellung'
    }
  ],

  /**
   * MATERIAL-OPTIONEN (vereinfacht für Kunden)
   */
  materials: [
    {
      id: 'standard',
      name: 'Standard',
      description: 'Hochwertiger Kunststoff, langlebig und farbecht',
      priceModifier: 1.0,
      recommended: true
    },
    {
      id: 'premium',
      name: 'Premium Resin',
      description: 'Ultra-feine Details, glatte Oberfläche, Sammlerqualität',
      priceModifier: 1.8
    }
  ],

  /**
   * OBERFLÄCHEN-FINISH
   * materialProps werden auf das 3D-Modell angewendet (Three.js MeshStandardMaterial)
   */
  finishes: [
    {
      id: 'natural',
      name: 'Natur',
      description: 'Originale Farben, natürlicher Look',
      price: 0,
      materialProps: { metalness: 0.05, roughness: 0.6 }
    },
    {
      id: 'satin',
      name: 'Seidenmatt',
      description: 'Eleganter, dezenter Glanz',
      price: 4.99,
      recommended: true,
      materialProps: { metalness: 0.15, roughness: 0.4 }
    },
    {
      id: 'glossy',
      name: 'Hochglanz',
      description: 'Brillanter Glanz, polierte Optik',
      price: 7.99,
      materialProps: { metalness: 0.35, roughness: 0.1 }
    },
    {
      id: 'metallic',
      name: 'Metallic',
      description: 'Metallischer Schimmer, Premium-Look',
      price: 12.99,
      materialProps: { metalness: 0.8, roughness: 0.2 }
    }
  ],

  /**
   * SOCKEL / BASE
   */
  bases: [
    {
      id: 'none',
      name: 'Ohne Sockel',
      description: 'Figur steht frei',
      price: 0
    },
    {
      id: 'round',
      name: 'Runder Sockel',
      description: 'Eleganter runder Standfuß',
      price: 5.99,
      recommended: true
    },
    {
      id: 'square',
      name: 'Quadratischer Sockel',
      description: 'Klassischer quadratischer Standfuß',
      price: 5.99
    },
    {
      id: 'nameplate',
      name: 'Sockel mit Gravur',
      description: 'Personalisierte Namensplakette',
      price: 12.99,
      allowsText: true,
      maxCharacters: 25
    }
  ],

  /**
   * VERPACKUNG
   */
  packaging: [
    {
      id: 'standard',
      name: 'Sicher verpackt',
      description: 'Stoßsichere Verpackung mit Schaumstoff',
      price: 0
    },
    {
      id: 'gift',
      name: 'Geschenkverpackung',
      description: 'Edle Box mit Sichtfenster',
      price: 9.99
    },
    {
      id: 'display',
      name: 'Vitrine',
      description: 'Transparente Acryl-Vitrine zum Ausstellen',
      price: 24.99
    }
  ],

  /**
   * VERSAND-OPTIONEN
   */
  shipping: [
    {
      id: 'standard',
      name: 'Standard',
      description: '5-7 Werktage',
      price: 4.99,
      duration: '5-7 Tage'
    },
    {
      id: 'express',
      name: 'Express',
      description: '2-3 Werktage',
      price: 9.99,
      duration: '2-3 Tage'
    }
  ],

  /**
   * MENGENRABATT
   */
  quantityDiscounts: [
    { quantity: 1, discount: 0 },
    { quantity: 2, discount: 0.10 },
    { quantity: 3, discount: 0.15 },
    { quantity: 5, discount: 0.20 }
  ],

  /**
   * DEFAULT-KONFIGURATION
   */
  defaults: {
    modelId: 'footballer',
    sizeId: 'md',
    materialId: 'standard',
    finishId: 'satin',
    baseId: 'round',
    packagingId: 'standard',
    shippingId: 'standard',
    quantity: 1
  },

  /**
   * MESH-NAMEN MAPPING
   * Übersetzt technische Mesh-Namen in benutzerfreundliche deutsche Namen
   */
  meshNameMappings: {
    // Pattern-basierte Transformationen (entfernt Präfixe)
    patterns: [
      { match: '^Ch38\\s*(.+)$', replace: '$1' },
      { match: '^Ch\\d+\\s*(.+)$', replace: '$1' },
      { match: '^CH_\\d+_(.+)$', replace: '$1' },
      { match: '^SK_(.+)$', replace: '$1' },
      { match: '^Mesh_(.+)$', replace: '$1' },
    ],
    // Deutsche Übersetzungen
    translations: {
      // Kleidung
      'Shorts': 'Hose',
      'Short': 'Hose',
      'Pants': 'Hose',
      'Shirt': 'Trikot',
      'Jersey': 'Trikot',
      'Socks': 'Stutzen',
      'Boots': 'Schuhe',
      'Shoes': 'Schuhe',
      'Gloves': 'Handschuhe',
      'Belt': 'Gürtel',
      'Cape': 'Umhang',
      'Cloak': 'Mantel',
      'Robe': 'Robe',
      'Helmet': 'Helm',
      'Armor': 'Rüstung',
      'Hat': 'Hut',
      // Körperteile
      'Hair': 'Haare',
      'Head': 'Kopf',
      'Face': 'Gesicht',
      'Body': 'Körper',
      'Torso': 'Oberkörper',
      'Skin': 'Haut',
      'Arms': 'Arme',
      'Arm': 'Arm',
      'Legs': 'Beine',
      'Leg': 'Bein',
      'Hands': 'Hände',
      'Hand': 'Hand',
      'Feet': 'Füße',
      'Foot': 'Fuß',
      'Eyes': 'Augen',
      'Eyelashes': 'Wimpern',
      'Beard': 'Bart',
      // Ausrüstung
      'Weapon': 'Waffe',
      'Sword': 'Schwert',
      'Shield': 'Schild',
      'Bow': 'Bogen',
      'Arrow': 'Pfeil',
      'Quiver': 'Köcher',
      'Staff': 'Stab',
      'Ball': 'Ball',
    },
    // Modell-spezifische Overrides
    footballer: {
      'Ch38 Eyelashes': 'Wimpern',
      'Ball': 'Fußball',
    },
    soldier: {},
    archer: {},
    ganfaul: {
      'Staff': 'Zauberstab',
    },
    car: {}
  },

  /**
   * FINISH-KATEGORIEN
   * Definiert welche Mesh-Typen welches Finish erhalten
   * 'clothing' = Kleidung/Schuhe (bekommt Finish)
   * 'skin' = Haut (immer natürlich, kein Metallic)
   * 'hair' = Haare (eigene Werte)
   * 'equipment' = Ausrüstung (bekommt Finish)
   */
  meshFinishCategories: {
    // Kategorien mit festen Material-Werten (ignorieren Finish-Auswahl)
    skin: {
      meshNames: ['Body', 'Körper', 'Skin', 'Haut', 'Face', 'Gesicht', 'Head', 'Kopf', 'Arms', 'Arme', 'Legs', 'Beine', 'Hands', 'Hände', 'Feet', 'Füße'],
      materialProps: { metalness: 0.1, roughness: 0.7 }  // Immer matt, hautähnlich
    },
    hair: {
      meshNames: ['Hair', 'Haare', 'Beard', 'Bart', 'Eyelashes', 'Wimpern'],
      materialProps: { metalness: 0.2, roughness: 0.5 }  // Leichter Glanz
    },
    eyes: {
      meshNames: ['Eyes', 'Augen'],
      materialProps: { metalness: 0.3, roughness: 0.1 }  // Glänzend
    },
    // Kategorien die das gewählte Finish erhalten
    clothing: ['Shirt', 'Trikot', 'Shorts', 'Hose', 'Socks', 'Stutzen', 'Jersey', 'Pants', 'Robe', 'Cape', 'Umhang', 'Cloak', 'Mantel'],
    footwear: ['Boots', 'Schuhe', 'Shoes'],
    equipment: ['Helmet', 'Helm', 'Armor', 'Rüstung', 'Sword', 'Schwert', 'Shield', 'Schild', 'Bow', 'Bogen', 'Staff', 'Stab', 'Zauberstab', 'Weapon', 'Waffe', 'Ball', 'Fußball', 'Gloves', 'Handschuhe', 'Belt', 'Gürtel', 'Hat', 'Hut']
  }
};

/**
 * MESH-NAMEN HELPER
 */
export function getMeshDisplayName(meshName, modelId) {
  const mappings = productConfig.meshNameMappings;

  // 1. Modell-spezifischer direkter Override (exakter Match)
  if (modelId && mappings[modelId]?.[meshName]) {
    return mappings[modelId][meshName];
  }

  // 2. Pattern-basierte Transformation anwenden
  let processedName = meshName;
  for (const pattern of mappings.patterns) {
    const regex = new RegExp(pattern.match);
    if (regex.test(processedName)) {
      processedName = processedName.replace(regex, pattern.replace);
      break;
    }
  }

  // 3. Underscores durch Leerzeichen ersetzen
  processedName = processedName.replace(/_/g, ' ').trim();

  // 4. Deutsche Übersetzung anwenden (falls vorhanden)
  if (mappings.translations[processedName]) {
    return mappings.translations[processedName];
  }

  return processedName;
}

/**
 * PREIS-BERECHNUNG (vereinfacht)
 */
export function calculatePrice(configuration) {
  const size = productConfig.sizes.find(s => s.id === configuration.sizeId);
  const material = productConfig.materials.find(m => m.id === configuration.materialId);
  const finish = productConfig.finishes.find(f => f.id === configuration.finishId);
  const base = productConfig.bases.find(b => b.id === configuration.baseId);
  const packaging = productConfig.packaging.find(p => p.id === configuration.packagingId);

  // Basis-Preis (Größe)
  let basePrice = size?.basePrice || 34.99;

  // Material-Multiplikator
  basePrice *= (material?.priceModifier || 1);

  // Additive Kosten
  let additionalCosts = 0;
  additionalCosts += finish?.price || 0;
  additionalCosts += base?.price || 0;
  additionalCosts += packaging?.price || 0;

  // Gesamt ohne Mengenrabatt
  let subtotal = basePrice + additionalCosts;

  // Mengenrabatt
  const quantity = configuration.quantity || 1;
  const discount = productConfig.quantityDiscounts
    .filter(d => d.quantity <= quantity)
    .sort((a, b) => b.quantity - a.quantity)[0];

  const discountAmount = subtotal * (discount?.discount || 0);
  subtotal = (subtotal - discountAmount) * quantity;

  // Versand
  const shipping = productConfig.shipping.find(s => s.id === configuration.shippingId);
  const shippingCost = shipping?.price || 0;

  return {
    basePrice,
    additionalCosts,
    subtotal: subtotal / quantity,
    discount: discountAmount,
    quantity,
    shipping: shippingCost,
    total: subtotal + shippingCost
  };
}
