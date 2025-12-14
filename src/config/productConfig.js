/**
 * Product Configuration
 * Zentrale Konfiguration für den 3D-Figurenkonfigurator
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
      dimensions: {
        height: 18,
        width: 8,
        depth: 6
      }
    },
    {
      id: 'footballer',
      name: 'Pro Striker',
      description: 'Dynamischer Fußballspieler in Trikot-Garnitur',
      filePath: '/src/assets/models/Footballer.fbx',
      basePrice: 29.99,
      dimensions: {
        height: 18,
        width: 7,
        depth: 5
      }
    },
    {
      id: 'archer',
      name: 'Archer',
      description: 'Präziser Bogenschütze',
      filePath: '/src/assets/models/Archer.fbx',
      basePrice: 29.99,
      dimensions: {
        height: 18,
        width: 8,
        depth: 6
      }
    },
    {
      id: 'ganfaul',
      name: 'Ganfaul',
      description: 'Mächtiger Zauberer',
      filePath: '/src/assets/models/Ganfaul.fbx',
      basePrice: 34.99,
      dimensions: {
        height: 19,
        width: 9,
        depth: 7
      }
    },
    {
      id: 'car',
      name: 'Sportwagen',
      description: 'High-Performance Fahrzeug',
      filePath: '/src/assets/models/car.glb',
      basePrice: 49.99,
      dimensions: {
        height: 5,
        width: 10,
        depth: 20
      }
    }
  ],

  /**
   * GRÖSSEN-OPTIONEN
   */
  sizes: [
    {
      id: 'xs',
      label: '10 cm',
      heightCm: 10,
      scaleFactor: 0.556, // 10/18 (basierend auf Soldier Standard-Höhe)
      basePrice: 19.99,
      popular: false
    },
    {
      id: 'sm',
      label: '15 cm',
      heightCm: 15,
      scaleFactor: 0.833,
      basePrice: 24.99,
      popular: true
    },
    {
      id: 'md',
      label: '20 cm',
      heightCm: 20,
      scaleFactor: 1.111,
      basePrice: 32.99,
      popular: false
    },
    {
      id: 'lg',
      label: '30 cm',
      heightCm: 30,
      scaleFactor: 1.667,
      basePrice: 49.99,
      popular: true
    },
    {
      id: 'xl',
      label: '40 cm',
      heightCm: 40,
      scaleFactor: 2.222,
      basePrice: 79.99,
      popular: false
    }
  ],

  /**
   * FARB-PALETTEN (Tiers)
   */
  colorPalettes: {
    basic: {
      id: 'basic',
      name: 'Basic-Farben',
      description: 'Standard-Farbpalette',
      pricePerLayer: 0, // Kostenlos
      colors: [
        { hex: '#000000', name: 'Schwarz' },
        { hex: '#FFFFFF', name: 'Weiß' },
        { hex: '#FF0000', name: 'Rot' },
        { hex: '#0000FF', name: 'Blau' },
        { hex: '#00FF00', name: 'Grün' },
        { hex: '#FFFF00', name: 'Gelb' },
        { hex: '#808080', name: 'Grau' }
      ]
    },
    premium: {
      id: 'premium',
      name: 'Premium-Farben',
      description: 'Erweiterte Farbpalette mit Metallic-Effekten',
      pricePerLayer: 2.99,
      colors: [
        { hex: '#FFD700', name: 'Gold' },
        { hex: '#C0C0C0', name: 'Silber' },
        { hex: '#CD7F32', name: 'Bronze' },
        { hex: '#E91E63', name: 'Pink' },
        { hex: '#9C27B0', name: 'Lila' },
        { hex: '#00BCD4', name: 'Cyan' },
        { hex: '#FF9800', name: 'Orange' },
        { hex: '#795548', name: 'Braun' }
      ]
    },
    special: {
      id: 'special',
      name: 'Special-Farben',
      description: 'Leuchtend, Neon, Glitter-Effekte',
      pricePerLayer: 4.99,
      colors: [
        { hex: '#00FF00', name: 'Neon Grün', effect: 'glow' },
        { hex: '#FF00FF', name: 'Neon Pink', effect: 'glow' },
        { hex: '#00FFFF', name: 'Neon Cyan', effect: 'glow' },
        { hex: '#FFD700', name: 'Glitter Gold', effect: 'sparkle' },
        { hex: '#C0C0C0', name: 'Glitter Silber', effect: 'sparkle' },
        { hex: '#FF1493', name: 'Glitter Pink', effect: 'sparkle' }
      ]
    }
  },

  /**
   * MATERIAL-OPTIONEN
   */
  materials: [
    {
      id: 'pla',
      name: 'PLA (Standard)',
      description: 'Umweltfreundlich, Standard-Qualität',
      priceModifier: 1.0, // Multiplikator
      quality: 'standard',
      recommended: true
    },
    {
      id: 'abs',
      name: 'ABS (Robust)',
      description: 'Widerstandsfähiger, hitzebeständig',
      priceModifier: 1.3,
      quality: 'high'
    },
    {
      id: 'petg',
      name: 'PETG (Premium)',
      description: 'Sehr robust, lebensmittelecht',
      priceModifier: 1.5,
      quality: 'premium'
    },
    {
      id: 'resin',
      name: 'Resin (Ultra Detail)',
      description: 'Höchste Detailgenauigkeit',
      priceModifier: 2.0,
      quality: 'ultra',
      minSize: 'xs', // Nur für kleine Größen empfohlen
      maxSize: 'md'
    }
  ],

  /**
   * OBERFLÄCHEN-FINISH
   */
  finishes: [
    {
      id: 'matte',
      name: 'Matt',
      description: 'Matte Oberfläche, keine Reflexionen',
      price: 0
    },
    {
      id: 'glossy',
      name: 'Glänzend',
      description: 'Hochglanz-Finish',
      price: 4.99
    },
    {
      id: 'textured',
      name: 'Strukturiert',
      description: 'Raue, realistische Textur',
      price: 6.99
    }
  ],

  /**
   * SOCKEL / BASE
   */
  bases: [
    {
      id: 'none',
      name: 'Kein Sockel',
      description: 'Figur ohne Base',
      price: 0,
      dimensions: null
    },
    {
      id: 'round_small',
      name: 'Runder Sockel (Klein)',
      description: 'Ø 5cm, Höhe 0.5cm',
      price: 3.99,
      dimensions: { diameter: 5, height: 0.5 }
    },
    {
      id: 'round_medium',
      name: 'Runder Sockel (Mittel)',
      description: 'Ø 8cm, Höhe 0.8cm',
      price: 5.99,
      dimensions: { diameter: 8, height: 0.8 }
    },
    {
      id: 'square_small',
      name: 'Quadratischer Sockel (Klein)',
      description: '5x5cm, Höhe 0.5cm',
      price: 4.99,
      dimensions: { width: 5, depth: 5, height: 0.5 }
    },
    {
      id: 'square_medium',
      name: 'Quadratischer Sockel (Mittel)',
      description: '8x8cm, Höhe 0.8cm',
      price: 6.99,
      dimensions: { width: 8, depth: 8, height: 0.8 }
    }
  ],

  /**
   * PERSONALISIERUNG
   */
  personalization: {
    enabled: true,
    options: [
      {
        id: 'base_text',
        name: 'Text auf Sockel',
        description: 'Gravierter Text auf dem Sockel',
        price: 4.99,
        maxCharacters: 20,
        requiresBase: true
      },
      {
        id: 'body_text',
        name: 'Text auf Figur',
        description: 'Geprägter Text direkt auf der Figur',
        price: 7.99,
        maxCharacters: 15,
        positions: ['chest', 'back', 'arm']
      }
    ]
  },

  /**
   * DRUCK-QUALITÄT
   */
  printQuality: [
    {
      id: 'draft',
      name: 'Entwurf',
      description: 'Schnell, grobe Details (0.3mm Layer)',
      priceModifier: 0.8,
      layerHeight: 0.3,
      printTime: 'Kurz'
    },
    {
      id: 'standard',
      name: 'Standard',
      description: 'Gute Balance (0.2mm Layer)',
      priceModifier: 1.0,
      layerHeight: 0.2,
      printTime: 'Mittel',
      recommended: true
    },
    {
      id: 'high',
      name: 'Hoch',
      description: 'Feine Details (0.15mm Layer)',
      priceModifier: 1.3,
      layerHeight: 0.15,
      printTime: 'Lang'
    },
    {
      id: 'ultra',
      name: 'Ultra',
      description: 'Maximale Details (0.1mm Layer)',
      priceModifier: 1.8,
      layerHeight: 0.1,
      printTime: 'Sehr lang'
    }
  ],

  /**
   * INFILL-DICHTE (Füllung)
   */
  infillDensity: [
    {
      id: 'low',
      name: 'Niedrig (15%)',
      description: 'Leicht, hohl',
      percentage: 15,
      priceModifier: 0.85
    },
    {
      id: 'medium',
      name: 'Mittel (30%)',
      description: 'Standard-Stabilität',
      percentage: 30,
      priceModifier: 1.0,
      recommended: true
    },
    {
      id: 'high',
      name: 'Hoch (60%)',
      description: 'Sehr robust',
      percentage: 60,
      priceModifier: 1.3
    },
    {
      id: 'solid',
      name: 'Vollständig (100%)',
      description: 'Komplett massiv',
      percentage: 100,
      priceModifier: 1.7
    }
  ],

  /**
   * SUPPORT-ENTFERNUNG
   */
  supportRemoval: [
    {
      id: 'basic',
      name: 'Basis (selbst entfernen)',
      description: 'Stützstrukturen bleiben dran',
      price: 0
    },
    {
      id: 'standard',
      name: 'Standard',
      description: 'Professionelle Entfernung',
      price: 8.99,
      recommended: true
    },
    {
      id: 'premium',
      name: 'Premium',
      description: 'Perfekt geschliffen und poliert',
      price: 19.99
    }
  ],

  /**
   * VERPACKUNG
   */
  packaging: [
    {
      id: 'standard',
      name: 'Standard-Verpackung',
      description: 'Sichere Luftpolsterfolie',
      price: 0
    },
    {
      id: 'gift_box',
      name: 'Geschenkbox',
      description: 'Premium-Box mit Sichtfenster',
      price: 7.99
    },
    {
      id: 'collector_case',
      name: 'Sammler-Vitrine',
      description: 'Acryl-Vitrine mit Sockel',
      price: 24.99
    }
  ],

  /**
   * MENGENRABATT
   */
  quantityDiscounts: [
    { quantity: 1, discount: 0 },
    { quantity: 2, discount: 0.10 }, // 10% Rabatt
    { quantity: 3, discount: 0.15 }, // 15% Rabatt
    { quantity: 5, discount: 0.20 }, // 20% Rabatt
    { quantity: 10, discount: 0.25 } // 25% Rabatt
  ],

  /**
   * VERSAND-OPTIONEN
   */
  shipping: [
    {
      id: 'standard',
      name: 'Standard-Versand',
      description: '5-7 Werktage',
      price: 4.99,
      duration: '5-7 Tage'
    },
    {
      id: 'express',
      name: 'Express-Versand',
      description: '2-3 Werktage',
      price: 12.99,
      duration: '2-3 Tage'
    },
    {
      id: 'overnight',
      name: 'Overnight',
      description: '1 Werktag',
      price: 24.99,
      duration: '1 Tag'
    }
  ],

  /**
   * DEFAULT-KONFIGURATION
   */
  defaults: {
    modelId: 'soldier',
    sizeId: 'sm',
    materialId: 'pla',
    finishId: 'matte',
    baseId: 'round_small',
    printQualityId: 'standard',
    infillDensityId: 'medium',
    supportRemovalId: 'standard',
    packagingId: 'standard',
    shippingId: 'standard',
    quantity: 1,
    colorPaletteId: 'basic'
  }
};

/**
 * PREIS-BERECHNUNG
 */
export function calculatePrice(configuration) {
  const model = productConfig.models.find(m => m.id === configuration.modelId);
  const size = productConfig.sizes.find(s => s.id === configuration.sizeId);
  const material = productConfig.materials.find(m => m.id === configuration.materialId);
  const finish = productConfig.finishes.find(f => f.id === configuration.finishId);
  const base = productConfig.bases.find(b => b.id === configuration.baseId);
  const printQuality = productConfig.printQuality.find(q => q.id === configuration.printQualityId);
  const infill = productConfig.infillDensity.find(i => i.id === configuration.infillDensityId);
  const support = productConfig.supportRemoval.find(s => s.id === configuration.supportRemovalId);
  const packaging = productConfig.packaging.find(p => p.id === configuration.packagingId);

  // Basis-Preis (Modell + Größe)
  let basePrice = size?.basePrice || model?.basePrice || 0;

  // Material-Multiplikator
  basePrice *= (material?.priceModifier || 1);

  // Qualitäts-Multiplikator
  basePrice *= (printQuality?.priceModifier || 1);

  // Infill-Multiplikator
  basePrice *= (infill?.priceModifier || 1);

  // Additive Kosten
  let additionalCosts = 0;
  additionalCosts += finish?.price || 0;
  additionalCosts += base?.price || 0;
  additionalCosts += support?.price || 0;
  additionalCosts += packaging?.price || 0;

  // Farb-Kosten (pro Layer)
  if (configuration.layerColors) {
    const colorPalette = productConfig.colorPalettes[configuration.colorPaletteId];
    const colorCount = Object.keys(configuration.layerColors).length;
    additionalCosts += (colorPalette?.pricePerLayer || 0) * colorCount;
  }

  // Personalisierung
  if (configuration.personalization) {
    configuration.personalization.forEach(p => {
      const option = productConfig.personalization.options.find(o => o.id === p.type);
      additionalCosts += option?.price || 0;
    });
  }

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
