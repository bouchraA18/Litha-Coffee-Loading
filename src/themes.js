/**
 * Built-in visual themes for Litha Coffee Loader.
 * Default theme `litha` follows the Litha Espresso brand identity (litha-espresso.fr):
 * Litha green #006638, white, sage-green walls, walnut, Poppins typography, and the
 * piano-black professional bean-to-cup machines Litha installs in offices.
 */
export const THEMES = {
  litha: {
    bg: '#f4f1ea',
    bgGlow: 'rgba(0, 102, 56, 0.12)',
    surface: '#ffffff',
    text: '#12261b',
    muted: '#56695e',
    accent: '#006638',
    accentHover: '#00804a',
    accentContrast: '#ffffff',
    warmAccent: '#2f8a5b',
    machine: '#111312',
    machineDark: '#050606',
    chrome: '#e9e6e1',
    chromeLight: '#fafafa',
    coffeeTop: '#6e2b0c',
    coffeeBottom: '#260b03',
    crema: '#e49638',
    cremaLight: '#f6c77a',
    milkFoam: '#fbf4ea',
    glassBorder: 'rgba(18, 38, 27, 0.4)',
    ledHeat: '#f59e0b',
    ledReady: '#3ccf86',
    lightMode: true,
    // Brand / UI tokens
    brand: '#006638',
    screenAccent: '#3ccf86',
    rimLight: '#9cc8b0',
    accentRgb: '0, 102, 56',
    highlightRgb: '0, 102, 56',
    tintRgb: '0, 70, 40',
    chipText: '#006638',
    font: "'Poppins', 'Open Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
    backdropBg: 'rgba(12, 32, 22, 0.55)',
    dialogBg:
      'radial-gradient(ellipse at 85% 0%, rgba(0, 102, 56, 0.07), transparent 55%), linear-gradient(160deg, #ffffff 0%, #f6f3ed 100%)',
    stageBg: 'transparent',
    stageRadius: '0px',
    sceneMask: 'none',
    shadowRgb: '6, 40, 22',
    titleGrad: 'linear-gradient(180deg, #006638 0%, #0b4a2a 100%)',
    barGrad: 'linear-gradient(90deg, #0b4a2a 0%, #006638 60%, #3ccf86 100%)',
    statusGrad: 'linear-gradient(90deg, #0b4a2a 0%, #006638 100%)',
    ctaBg: 'linear-gradient(135deg, #00804a 0%, #005a32 100%)',
    ctaText: '#ffffff',
    ctaIconBg: '#ffffff',
    ctaIconText: '#006638',
    bot1: '#1f7a4d',
    bot2: '#0f5232',
    bot3: '#0a3320',
    glow1: '#bff0d3',
    glow2: '#3ccf86'
  },
  classic: {
    bg: '#120a06',
    bgGlow: 'rgba(224, 147, 72, 0.22)',
    surface: 'rgba(26, 15, 9, 0.92)',
    text: '#fbf4ec',
    muted: '#c4ab96',
    accent: '#e39649',
    accentHover: '#f0a65b',
    accentContrast: '#1a0d05',
    warmAccent: '#d97b34',
    machine: '#201510',
    machineDark: '#120b08',
    chrome: '#dfd5cb',
    chromeLight: '#faf5ef',
    coffeeTop: '#6e2b0c',
    coffeeBottom: '#260b03',
    crema: '#e89b3c',
    cremaLight: '#f8cb7e',
    milkFoam: '#fbf3e7',
    glassBorder: 'rgba(248, 232, 212, 0.5)',
    ledHeat: '#f59e0b',
    ledReady: '#f2b974',
    lightMode: false
  },
  dark: {
    bg: '#0c0806',
    bgGlow: 'rgba(198, 125, 62, 0.18)',
    surface: 'rgba(20, 14, 11, 0.92)',
    text: '#f5ece4',
    muted: '#b39d8d',
    accent: '#d98a43',
    accentHover: '#e89b54',
    accentContrast: '#140b06',
    warmAccent: '#c46c2b',
    machine: '#1c1816',
    machineDark: '#0f0c0b',
    chrome: '#d4ccc6',
    chromeLight: '#f4efea',
    coffeeTop: '#6b290b',
    coffeeBottom: '#220902',
    crema: '#e69839',
    cremaLight: '#f7c87a',
    milkFoam: '#f8efe3',
    glassBorder: 'rgba(242, 226, 210, 0.48)',
    ledHeat: '#f59e0b',
    ledReady: '#e8a85a',
    lightMode: false
  },
  eco: {
    bg: '#f7f1e8',
    bgGlow: 'rgba(194, 109, 45, 0.15)',
    surface: 'rgba(255, 251, 245, 0.94)',
    text: '#26160d',
    muted: '#6e5240',
    accent: '#b86224',
    accentHover: '#9f511a',
    accentContrast: '#ffffff',
    warmAccent: '#d98b44',
    machine: '#2a1d16',
    machineDark: '#19100c',
    chrome: '#dcd2c8',
    chromeLight: '#f7f1ea',
    coffeeTop: '#6e2b0c',
    coffeeBottom: '#260b03',
    crema: '#e49638',
    cremaLight: '#f6c77a',
    milkFoam: '#fbf4ea',
    glassBorder: 'rgba(110, 82, 64, 0.45)',
    ledHeat: '#d97706',
    ledReady: '#b86224',
    lightMode: true
  }
};

/**
 * Supported beverage profiles controlling cup fill height and crema/milk layers.
 */
export const DRINKS = {
  espresso: {
    label: 'Espresso',
    maxFillRatio: 0.72,
    cremaHeight: 12,
    milkFoamHeight: 0
  },
  lungo: {
    label: 'Café allongé',
    maxFillRatio: 0.9,
    cremaHeight: 9,
    milkFoamHeight: 0
  },
  cappuccino: {
    label: 'Cappuccino',
    maxFillRatio: 0.9,
    cremaHeight: 8,
    milkFoamHeight: 18
  }
};

/**
 * Optional humorous developer & coffee loading messages (`humor: true`).
 */
export const HUMOR_MESSAGES = [
  'Conversion de la caféine en lignes de code propres...',
  '9 bars de pression… presque autant qu’à 4h du matin à la Nuit de l’Info !',
  'Sans ce café, ce dernier bug refuse de disparaître...',
  'Torréfaction des pixels aux granulés de bois en cours...',
  'Livraison des octets par voilier-cargo écoresponsable...'
];

/**
 * Default configuration options for Litha Coffee Loader.
 */
export const DEFAULT_OPTIONS = {
  theme: 'litha',
  variant: 'modal',
  drink: 'espresso',
  title: 'Litha Espresso',
  subtitle: 'Torréfaction artisanale · Faites pivoter la machine en 3D',
  messages: [
    'Préchauffage de la chaudière à 93 °C...',
    'Montée en pression à 9 bars...',
    'Extraction de la crema dorée...'
  ],
  humor: false,
  indeterminate: false,
  sound: false,
  colors: null,
  readyText: 'Votre café est prêt à être dégusté !',
  errorText: 'Oups, la machine a rencontré un imprévu.',
  buttonText: 'Déguster & continuer',
  errorButtonText: 'Fermer',
  autoClose: false,
  autoCloseDelay: 1500,
  closeOnBackdrop: false,
  showPercent: true,
  showHotspots: false,
  showAssistant: true,
  assistantName: 'BARISTA-IA 2046',
  assistantBrewText: 'Extraction 9 bars calibrée… votre pause-café arrive.',
  assistantReadyText: 'Votre café est prêt à être dégusté ! Bienvenue en 2046.',
  messageInterval: 2200,
  onProgress: null,
  onReady: null,
  onClose: null,
  onError: null
};

/**
 * Clamp a numeric progress value into an integer between 0 and 100.
 * @param {number} value
 * @returns {number}
 */
export function clampProgress(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}
