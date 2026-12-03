export type CoffeeLoaderTheme = 'litha' | 'classic' | 'dark' | 'eco';
export type CoffeeLoaderDrink = 'espresso' | 'lungo' | 'cappuccino';

export type CoffeeLoaderVariant = 'modal' | 'fullscreen';

export interface CoffeeLoaderOptions {
  theme?: CoffeeLoaderTheme;
  variant?: CoffeeLoaderVariant;
  drink?: CoffeeLoaderDrink;
  title?: string;
  subtitle?: string;
  messages?: string[];
  humor?: boolean;
  indeterminate?: boolean;
  sound?: boolean;
  colors?: Partial<Record<string, string>> | null;
  readyText?: string;
  errorText?: string;
  buttonText?: string;
  errorButtonText?: string;
  autoClose?: boolean;
  autoCloseDelay?: number;
  closeOnBackdrop?: boolean;
  showPercent?: boolean;
  showHotspots?: boolean;
  showAssistant?: boolean;
  assistantName?: string;
  assistantBrewText?: string;
  assistantReadyText?: string;
  messageInterval?: number;
  onProgress?: ((progress: number) => void) | null;
  onReady?: (() => void) | null;
  onClose?: (() => void) | null;
  onError?: ((errorMessage?: string) => void) | null;
}

export interface CoffeeLoaderInstance {
  element: LithaCoffeeLoaderElement;
  configure: (options?: CoffeeLoaderOptions) => void;
  open: (options?: CoffeeLoaderOptions) => void;
  setProgress: (value: number, statusMessage?: string) => void;
  startAutoProgress: (intervalMs?: number, maxCap?: number) => void;
  wrap: <T>(task: Promise<T> | (() => Promise<T>), options?: CoffeeLoaderOptions) => Promise<T>;
  complete: (readyMessage?: string) => void;
  fail: (errorMessage?: string) => void;
  close: () => void;
  destroy: () => void;
}

export declare const THEMES: Record<CoffeeLoaderTheme, Record<string, string>>;
export declare const DRINKS: Record<
  CoffeeLoaderDrink,
  { label: string; maxFillRatio: number; cremaHeight: number; milkFoamHeight: number }
>;
export declare const HUMOR_MESSAGES: string[];
export declare const DEFAULT_OPTIONS: Required<CoffeeLoaderOptions>;
export declare function clampProgress(value: number): number;

export declare class LithaCoffeeLoaderElement extends HTMLElement {
  configure(options?: CoffeeLoaderOptions): void;
  open(options?: CoffeeLoaderOptions): void;
  setProgress(value: number, statusMessage?: string): void;
  startAutoProgress(intervalMs?: number, maxCap?: number): void;
  wrap<T>(task: Promise<T> | (() => Promise<T>), options?: CoffeeLoaderOptions): Promise<T>;
  complete(readyMessage?: string): void;
  fail(errorMessage?: string): void;
  close(): void;
}

export declare function registerCoffeeLoader(tagName?: string): void;
export declare function createCoffeeLoader(options?: CoffeeLoaderOptions): CoffeeLoaderInstance;

/** Low-level WebGL scene (machine + glass) used by the loader; handy for inline hero previews. */
export declare class CoffeeScene3D {
  constructor(canvas: HTMLCanvasElement, callbacks?: { onHotspots?: (points: unknown[]) => void });
  readonly supported: boolean;
  setState(state: {
    progress?: number;
    phase?: 'idle' | 'heating' | 'pouring' | 'ready' | 'error';
    maxFillRatio?: number;
    hasMilkFoam?: boolean;
    drinkLabel?: string;
    palette?: Record<string, unknown>;
  }): void;
  start(): void;
  stop(): void;
  dispose(): void;
}
