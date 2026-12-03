# Litha Coffee Loader

Composant JavaScript réutilisable, personnalisable et distribué sur **npm** affichant une **machine à café Litha Espresso en 3D interactive** (WebGL natif, zéro dépendance, repli SVG automatique) qui remplit progressivement un verre tulipe double paroi jusqu’à ce que le café soit prêt à être dégusté.

Réalisé pour le défi **Litha Coffee Loading – Faites couler le café, pas les performances !** (20ᵉ édition de la Nuit de l'Info 2026 — *Musée des Réussites de l'Humanité 2006–2046*).

- **Démo interactive en ligne** : https://leafy-heliotrope-7b1ac8.netlify.app
- **Paquet npm** : https://www.npmjs.com/package/litha-coffee-loader-3d

## Points forts

- **Zéro dépendance & ultra-léger** : moteur WebGL PBR intégré + Web Component natif (`<litha-coffee-loader>`) encapsulé en Shadow DOM, sans aucune librairie tierce.
- **Deux modes d’affichage** : **fenêtre modale (popup)** par défaut (`variant: 'modal'`) ou **page de chargement plein écran** (`variant: 'fullscreen'`).
- **Machine Litha Espresso 3D interactive** : rotation 360° à la souris et au tactile, finition micro-anodisée biseautée, écran OLED temps réel (`%`, `9.0 BAR · 93°C`, `PRÊT`), manomètre analogique 3D, rambarde chauffe-tasses, verre tulipe double paroi rempli progressivement de café et de *crema* dorée, vapeur 3D et androïde 2046 annonçant le café prêt.
- **Performance & accessibilité** : la boucle WebGL s’arrête automatiquement à la fermeture, respect de `prefers-reduced-motion`, `role="dialog"`, `aria-modal="true"`, `role="progressbar"`, `aria-live="polite"`, piège de focus (`Tab`), fermeture `Escape` et restauration du focus.

## Design inspiré de Litha Espresso

Le thème par défaut `litha` reprend l'identité de [litha-espresso.fr](https://www.litha-espresso.fr/nos-agences/machine-a-cafe-professionnelle-chartres/) :

- **Couleurs** : vert Litha `#006638`, blanc, mur vert sauge, bois de noyer ; typographies **Poppins** et **Open Sans**.
- **Machine 3D** : machine professionnelle grain-tasse type Jura GIGA X8, comme celles installées par Litha en entreprise : carrosserie noir laqué, double trémie à grains fumée, écran couleur affichant l'extraction, bec verseur chromé réglable avec badge Litha, grille égouttoir inox.
- **Verre** : verre double paroi Litha posé sous le bec, logo « Litha · ESPRESSO · MADE WITH RESPECT » imprimé en blanc.
- **Café réaliste** : volume épousant le verre, crema tigrée, coulée « queue de souris » qui blondit en fin d'extraction, gouttes finales, vapeur, art latte pour le cappuccino.
- **Interface** : popup blanche, boutons verts arrondis, assistant BARISTA-IA aux couleurs Litha. Tous les jetons de style (`dialogBg`, `ctaBg`, `stageBg`, `font`…) sont personnalisables via `colors`.

## Installation

```bash
npm install litha-coffee-loader-3d
```

## Utilisation rapide

### 1. Fenêtre modale popup (défaut) ou plein écran (JS / Vite / React / Vue)

```js
import { createCoffeeLoader } from 'litha-coffee-loader-3d';

const loader = createCoffeeLoader({
  variant: 'modal', // 'modal' (popup) ou 'fullscreen'
  theme: 'litha', // 'litha' (charte officielle) | 'classic' | 'dark' | 'eco'
  drink: 'espresso', // 'espresso' | 'lungo' | 'cappuccino'
  messages: [
    'Préchauffage de la chaudière à 93 °C...',
    'Montée en pression à 9 bars...',
    'Extraction de la crema dorée...'
  ],
  readyText: 'Votre café est prêt à être dégusté !',
  buttonText: 'Déguster & continuer'
});

loader.open();
loader.setProgress(50);
loader.complete();
```

### 2. Mode automatique avec `wrap()` (recommandé pour `fetch`)

```js
const data = await loader.wrap(
  () => fetch('/api/exhibits').then((res) => res.json()),
  { variant: 'modal', drink: 'lungo' }
);
```

### 3. Balise Web Component HTML

```html
<litha-coffee-loader
  id="coffee"
  variant="modal"
  theme="litha"
  drink="cappuccino"
  auto-close="true"
></litha-coffee-loader>

<script type="module">
  import 'litha-coffee-loader-3d';
  const el = document.getElementById('coffee');
  el.open();
  el.setProgress(100);
</script>
```

### 4. Exemples React, Vue.js 3 et Angular

**React :**

```jsx
import { useEffect, useRef } from 'react';
import { createCoffeeLoader } from 'litha-coffee-loader-3d';

export function useCoffeeLoader(options) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current = createCoffeeLoader(options);
    return () => ref.current?.destroy();
  }, []);
  return ref;
}
```

**Vue.js 3 :**

```vue
<script setup>
import { onMounted, onUnmounted } from 'vue';
import { createCoffeeLoader } from 'litha-coffee-loader-3d';

let loader;
onMounted(() => {
  loader = createCoffeeLoader({ drink: 'cappuccino', humor: true });
});
onUnmounted(() => loader?.destroy());
</script>
```

**Angular :**

```ts
import { Component, OnDestroy } from '@angular/core';
import { createCoffeeLoader, CoffeeLoaderInstance } from 'litha-coffee-loader-3d';

@Component({ selector: 'app-root', template: '<button (click)="load()">Charger</button>' })
export class AppComponent implements OnDestroy {
  private loader: CoffeeLoaderInstance = createCoffeeLoader({ theme: 'litha' });

  async load() {
    await this.loader.wrap(() => fetch('/api/data'));
  }

  ngOnDestroy() {
    this.loader.destroy();
  }
}
```

## Options de configuration

| Option | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `'modal' \| 'fullscreen'` | `'modal'` | Affiche en fenêtre modale (popup) ou plein écran |
| `theme` | `'litha' \| 'classic' \| 'dark' \| 'eco'` | `'litha'` | Charte Litha Espresso (vert #006638, mur sauge, Poppins), café torréfié, espresso noir ou crème clair |
| `drink` | `'espresso' \| 'lungo' \| 'cappuccino'` | `'espresso'` | Hauteur de remplissage, *crema* et mousse de lait |
| `title` | `string` | `'Litha Espresso'` | Titre affiché dans le loader |
| `subtitle` | `string` | `'Torréfaction artisanale · Faites pivoter la machine en 3D'` | Sous-titre optionnel |
| `messages` | `string[]` | 3 messages par défaut | Rotation des messages pendant l'extraction |
| `humor` | `boolean` | `false` | Active des messages humoristiques dev & café |
| `indeterminate` | `boolean` | `false` | Gère un chargement à durée indéterminée jusqu'à `complete()` |
| `sound` | `boolean` | `false` | Ambiance sonore Web Audio facultative (désactivée par défaut) |
| `colors` | `Record<string, string>` | `null` | Surcharge directe des couleurs (`accent`, `bg`, `crema`…) |
| `readyText` | `string` | `'Votre café est prêt à être dégusté !'` | Message affiché à 100 % |
| `errorText` | `string` | `'Oups, la machine a rencontré un imprévu.'` | Message en cas d'échec (`fail()`) |
| `buttonText` | `string` | `'Déguster & continuer'` | Texte du bouton de fermeture |
| `autoClose` | `boolean` | `false` | Ferme automatiquement après `autoCloseDelay` ms |
| `autoCloseDelay` | `number` | `1500` | Délai avant fermeture automatique (ms) |
| `closeOnBackdrop` | `boolean` | `false` | Autorise la fermeture au clic hors de la modale (une fois prêt) |
| `showPercent` | `boolean` | `true` | Affiche le pourcentage numérique |
| `showAssistant` | `boolean` | `true` | Affiche l'androïde 2046 tenant sa plaquette à 100 % |
| `assistantName` | `string` | `'BARISTA-IA 2046'` | Libellé affiché en haut de la plaquette |
| `assistantReadyText` | `string` | `'Votre café est prêt à être dégusté ! Bienvenue en 2046.'` | Texte sur la plaquette quand le café est prêt |
| `showHotspots` | `boolean` | `false` | Affiche des repères flottants suivis en 3D sur la machine |
| `onProgress` | `(pct: number) => void` | `null` | Callback à chaque mise à jour de progression |
| `onReady` | `() => void` | `null` | Callback quand le café est prêt |
| `onError` | `(msg?: string) => void` | `null` | Callback en cas d'erreur |
| `onClose` | `() => void` | `null` | Callback à la fermeture |

## Méthodes & Événements DOM

- **Méthodes** : `configure(opts)`, `open(opts?)`, `setProgress(pct, message?)`, `startAutoProgress(intervalMs?, maxCap?)`, `wrap(promiseOrFn, opts?)`, `complete(message?)`, `fail(message?)`, `close()`, `destroy()`.
- **Événements émis sur `<litha-coffee-loader>`** : `litha:open`, `litha:progress`, `litha:ready`, `litha:error`, `litha:close`.

## Personnalisation CSS

```css
litha-coffee-loader {
  --lcl-accent: #e39649;
  --lcl-bg: #120a06;
  --lcl-radius: 26px;
  --lcl-z-index: 99999;
}
```

## Développement & publication npm

```bash
npm test
npm run dev
npm pack --dry-run
npm publish --access public
```

