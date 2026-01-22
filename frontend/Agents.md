# Agents.md - 3D Configurator

## Projekt-Kurzübersicht

**Stack:** Vue 3 + Three.js + Vite + Tailwind CSS
**Typ:** Web-basierter 3D-Modell-Konfigurator für Figuren (Soldier, Footballer, Archer, etc.)
**Backend:** REST API auf Port 3000 (`VITE_API_URL` in `.env`)

---

## Projektstruktur

```
src/
├── main.js                    # App Entry
├── App.vue                    # Root Layout
├── components/ui/             # Vue Komponenten
│   ├── Header.vue             # Navigation
│   ├── EditorView.vue         # HAUPT-KOMPONENTE: 3D Canvas + Controls
│   ├── ColorPicker.vue        # HSV Farbwähler
│   ├── LayerSelector.vue      # Mesh-Komponenten-Liste
│   ├── CheckoutPanel.vue      # Warenkorb/Bestellung
│   └── DesignGallery.vue      # Gespeicherte Presets
├── composables/               # State Management (Vue 3 Composition API)
│   ├── useConfiguration.js    # Produkt-Konfiguration (ZENTRAL)
│   ├── useModel.js            # Layer/Mesh-Verwaltung
│   ├── useColorPicker.js      # Farblogik (HSV)
│   ├── useCustomer.js         # Auth + localStorage
│   └── useSaveConfiguration.js# Preset speichern/laden
├── lib/                       # Core Business Logic
│   ├── api.js                 # REST Client (customers, configurations, orders)
│   ├── SceneManager.js        # Three.js Scene Setup & Interaktion
│   └── ModelLoader.js         # FBX/GLB Laden & Normalisierung
├── config/
│   └── productConfig.js       # ALLE Produktdaten & Preisberechnung
└── assets/models/             # 3D Modelle (FBX, GLB)
```

---

## Kritische Dateien

| Datei | Zweck | Wann bearbeiten |
|-------|-------|-----------------|
| `config/productConfig.js` | Alle Produkte, Preise, Optionen | Neue Produkte/Preise |
| `lib/SceneManager.js` | Three.js Szene, Kamera, Licht | 3D-Rendering ändern |
| `lib/ModelLoader.js` | Modell-Normalisierung, Layer-Extraktion | Modell-Handling |
| `composables/useConfiguration.js` | Globaler State | Neue Konfig-Optionen |
| `components/ui/EditorView.vue` | Haupt-UI, 3D-Canvas-Integration | UI-Änderungen |
| `lib/api.js` | Backend-Kommunikation | API-Änderungen |

---

## Architektur-Patterns

### State Management
- **Keine Pinia/Vuex** - nur Vue 3 Composables mit `ref()`
- Composables sind **Singletons** (Module-level refs)
- `useConfiguration()` ist die zentrale State-Quelle

### Three.js Integration
- `SceneManager` = Factory-Pattern mit `createSceneManager()`
- Modelle werden auf **2.5 Units Höhe** normalisiert
- Jedes Mesh = "Layer" mit eigenem Material (geklont)
- **Raycasting** für Click/Hover-Interaktion

### Preisberechnung
```javascript
// In productConfig.js -> calculatePrice(configuration)
Base + Material * PrintQuality * Infill + Finish + Base + Support + Packaging
- Quantity Discount
+ Shipping
= Total
```

---

## API Endpoints

```
POST   /customers                    # Kunde erstellen
GET    /customers/email/{email}      # Kunde per Email
GET    /customers/{id}/configurations
GET    /customers/{id}/orders

POST   /configurations               # Preset speichern
PUT    /configurations/{id}          # Preset updaten
GET    /configurations/{id}

POST   /orders                       # Bestellung erstellen
PUT    /orders/{id}/status
```

---

## Best Practices für Claude

### DO

1. **Immer zuerst lesen** - Vor Änderungen `useConfiguration.js` und `productConfig.js` verstehen
2. **Composables nutzen** - State IMMER über bestehende Composables ändern, nie direkt
3. **Three.js über SceneManager** - Nie direkt Three.js manipulieren
4. **Deutsche UI** - Labels in Deutsch ("Speichern", "Farbe"), Code in Englisch
5. **Tailwind nutzen** - Keine custom CSS außer für Animationen
6. **Path Alias** - `@/` = `./src/` (in imports nutzen)

### DON'T

1. **Keine neuen State-Lösungen** - Kein Pinia/Vuex einführen
2. **productConfig.js nicht zerstören** - Enthält alle Businesslogik
3. **Keine TypeScript Migration** - Projekt ist vanilla JS
4. **Keine Breaking Changes** an der Modell-Normalisierung (2.5 units)
5. **API-Calls nur über api.js** - Keine direkten fetch() Calls

---

## Häufige Tasks

### Neues Produkt/Modell hinzufügen
1. FBX/GLB nach `assets/models/` kopieren
2. In `productConfig.js` -> `models` Array eintragen
3. `filePath` relativ: `/src/assets/models/Name.fbx`

### Neue Konfig-Option hinzufügen
1. Option in `productConfig.js` definieren
2. State in `useConfiguration.js` hinzufügen
3. `calculatePrice()` in `productConfig.js` anpassen
4. UI-Komponente updaten (meist `CheckoutPanel.vue`)

### UI-Komponente ändern
- Hauptlogik ist in `EditorView.vue` (1900+ Zeilen)
- Sidebars: `LayerSelector.vue`, `ColorPicker.vue`
- Bottom-Panels: `CheckoutPanel.vue`, `DesignGallery.vue`

### API erweitern
1. Endpoint in `lib/api.js` hinzufügen
2. Gleiche Pattern wie existierende Funktionen nutzen
3. `ApiError` Class für Fehlerbehandlung

---

## Bekannte Issues

- `configurationApi.delete()` wird aufgerufen aber existiert nicht in `api.js`
- `Configurator.vue` scheint deprecated (CheckoutPanel ersetzt es)
- GSAP importiert aber nicht genutzt
- Keine Error Boundaries

---

## Schnell-Referenz

```javascript
// State abrufen
const { selectedModelId, pricing } = useConfiguration()

// Modell wechseln
selectedModelId.value = 'soldier'

// Layer-Farbe ändern (in EditorView)
meshRef.material.color.setHex(0xff0000)

// Konfiguration speichern
const { saveConfiguration } = useSaveConfiguration()
await saveConfiguration('Mein Design', 'draft')

// Preisberechnung
import { calculatePrice } from '@/config/productConfig'
const pricing = calculatePrice(getCurrentConfiguration())
```

---

## Entwicklungs-Commands

```bash
npm run dev      # Entwicklungsserver (Port 5173)
npm run build    # Produktion nach dist/
npm run preview  # Produktions-Preview
```

**Backend muss laufen auf:** `http://localhost:3000/api`
