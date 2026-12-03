/**
 * Shadow DOM stylesheet for `<litha-coffee-loader>`.
 * Implements an atmospheric 3D product-showcase UI with glowing 3D-tracked hotspots,
 * vertical telemetry rail, and smooth GPU transitions.
 */
export const STYLES = `
  :host {
    --lcl-bg: #120a06;
    --lcl-bg-glow: rgba(var(--lcl-accent-rgb), 0.22);
    --lcl-surface: rgba(26, 15, 9, 0.92);
    --lcl-text: #fbf4ec;
    --lcl-muted: #c4ab96;
    --lcl-accent: #e39649;
    --lcl-accent-hover: #f0a65b;
    --lcl-accent-contrast: #1a0d05;
    --lcl-warm: #d97b34;
    --lcl-machine: #201510;
    --lcl-machine-dark: #120b08;
    --lcl-chrome: #dfd5cb;
    --lcl-chrome-light: #faf5ef;
    --lcl-coffee-top: #6e2b0c;
    --lcl-coffee-bottom: #260b03;
    --lcl-crema: #e89b3c;
    --lcl-crema-light: #f8cb7e;
    --lcl-milk-foam: #fbf3e7;
    --lcl-glass-border: rgba(248, 232, 212, 0.5);
    --lcl-led-heat: #f59e0b;
    --lcl-led-ready: #f2b974;
    --lcl-radius: 26px;
    /* UI tokens (overridden per theme, see themes.js) */
    --lcl-brand: #006638;
    --lcl-accent-rgb: 227, 150, 73;
    --lcl-highlight-rgb: 248, 203, 126;
    --lcl-tint-rgb: 255, 244, 228;
    --lcl-chip-text: #f8cb7e;
    --lcl-font: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    --lcl-backdrop-bg: radial-gradient(circle at 25% 20%, rgba(255, 250, 244, 0.85), rgba(226, 202, 178, 0.78) 55%, rgba(186, 150, 118, 0.75) 100%);
    --lcl-dialog-bg:
      radial-gradient(ellipse at 64% 40%, rgba(227, 150, 73, 0.16), transparent 56%),
      radial-gradient(ellipse at 12% 88%, rgba(217, 123, 52, 0.11), transparent 48%),
      linear-gradient(145deg, rgba(38, 23, 14, 0.97) 0%, rgba(20, 11, 7, 0.98) 55%, rgba(13, 7, 4, 0.99) 100%);
    --lcl-stage-bg: transparent;
    --lcl-stage-radius: 0px;
    --lcl-scene-mask: none;
    --lcl-shadow-rgb: 58, 32, 16;
    --lcl-title-grad: linear-gradient(180deg, #fffdf9 0%, #f4cfa0 100%);
    --lcl-bar-grad: linear-gradient(90deg, #b85c1f 0%, #e39649 55%, #fde4b0 100%);
    --lcl-status-grad: linear-gradient(90deg, #fff8ee 0%, #f8cb7e 100%);
    --lcl-cta-bg: linear-gradient(135deg, rgba(227, 150, 73, 0.22) 0%, rgba(30, 17, 10, 0.92) 100%);
    --lcl-cta-text: #fff8ee;
    --lcl-cta-icon-bg: linear-gradient(135deg, #f8cb7e 0%, #d97b34 100%);
    --lcl-cta-icon-text: #1a0d05;
    --lcl-z-index: 99999;
    font-family: var(--lcl-font);
  }

  .backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--lcl-z-index);
    box-sizing: border-box;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: var(--lcl-backdrop-bg);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    opacity: 0;
    transition: opacity 280ms ease;
  }

  .backdrop[data-open="true"] {
    display: flex;
    opacity: 1;
  }

  .backdrop[data-closing="true"] {
    display: flex;
    opacity: 0;
  }

  .dialog {
    position: relative;
    width: min(94vw, 980px);
    max-height: 92vh;
    overflow: hidden;
    background: var(--lcl-dialog-bg);
    color: var(--lcl-text);
    border-radius: 30px;
    padding: clamp(26px, 3.4vw, 44px) clamp(26px, 3.8vw, 48px);
    box-shadow:
      0 38px 96px rgba(var(--lcl-shadow-rgb), 0.48),
      0 0 0 1px rgba(var(--lcl-highlight-rgb), 0.24),
      0 1px 0 rgba(var(--lcl-tint-rgb), 0.16) inset;
    box-sizing: border-box;
    border: none;
    transform: translateY(14px) scale(0.965);
    opacity: 0;
    transition:
      transform 340ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 260ms ease;
    outline: none;
  }

  .backdrop:not([data-variant="fullscreen"]) .dialog::before {
    content: "";
    position: absolute;
    top: 0;
    left: 12%;
    right: 12%;
    height: 1.5px;
    background: linear-gradient(90deg, transparent, rgba(var(--lcl-highlight-rgb), 0.85), transparent);
    pointer-events: none;
  }

  .backdrop:not([data-variant="fullscreen"]) .dialog::after {
    content: "";
    position: absolute;
    bottom: 0;
    left: 20%;
    right: 20%;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(var(--lcl-accent-rgb), 0.55), transparent);
    pointer-events: none;
  }

  /* Sleek top-right circular close icon (appears when ready/error) */
  .icon-close-btn {
    position: absolute;
    top: 16px;
    right: 16px;
    z-index: 8;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1px solid rgba(var(--lcl-highlight-rgb), 0.22);
    background: rgba(var(--lcl-tint-rgb), 0.06);
    color: var(--lcl-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0;
    pointer-events: none;
    transform: scale(0.88);
    transition: opacity 220ms ease, transform 220ms ease, background-color 150ms ease, border-color 150ms ease;
  }

  .dialog[data-phase="ready"] .icon-close-btn,
  .dialog[data-phase="error"] .icon-close-btn {
    opacity: 1;
    pointer-events: auto;
    transform: scale(1);
  }

  .icon-close-btn:hover {
    background: rgba(var(--lcl-accent-rgb), 0.18);
    border-color: rgba(var(--lcl-highlight-rgb), 0.55);
    color: var(--lcl-text);
  }

  .backdrop[data-open="true"] .dialog {
    transform: translateY(0) scale(1);
    opacity: 1;
  }

  .backdrop[data-closing="true"] .dialog {
    transform: translateY(8px) scale(0.97);
    opacity: 0;
  }

  /* Modal layout (sleek horizontal studio popup on desktop, stacked on mobile) */
  .layout-grid {
    display: grid;
    grid-template-columns: minmax(215px, 0.76fr) minmax(380px, 1.6fr);
    align-items: center;
    gap: clamp(12px, 2vw, 24px);
    width: 100%;
  }

  .info-col {
    width: 100%;
    text-align: left;
  }

  .stage-col {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .telemetry-col,
  .footer-note {
    display: none;
  }

  /* ===== Fullscreen 3D Product-Showcase Variant ===== */
  .backdrop[data-variant="fullscreen"] {
    padding: 0;
    background:
      radial-gradient(circle at 52% 46%, var(--lcl-bg-glow), transparent 48%),
      radial-gradient(circle at 20% 80%, rgba(var(--lcl-accent-rgb), 0.08), transparent 40%),
      var(--lcl-bg);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    transition: opacity 420ms ease;
  }

  .backdrop[data-variant="fullscreen"] .dialog {
    width: 100%;
    height: 100%;
    max-width: 1360px;
    max-height: none;
    background: transparent;
    border: none;
    border-radius: 0;
    box-shadow: none;
    padding: clamp(20px, 4vw, 56px);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .backdrop[data-variant="fullscreen"] .layout-grid {
    display: grid;
    grid-template-columns: minmax(260px, 1.05fr) minmax(320px, 1.45fr) auto;
    align-items: center;
    gap: clamp(16px, 3vw, 40px);
    width: 100%;
  }

  .backdrop[data-variant="fullscreen"] .info-col {
    text-align: left;
  }

  .backdrop[data-variant="fullscreen"] .telemetry-col {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .backdrop[data-variant="fullscreen"] .footer-note {
    display: block;
    position: fixed;
    right: clamp(20px, 3.5vw, 44px);
    bottom: clamp(16px, 2.5vw, 28px);
    font-size: 0.78rem;
    color: var(--lcl-warm);
    opacity: 0.85;
    letter-spacing: 0.03em;
  }

  /* Typography */
  .brand-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 12px;
    margin-bottom: 14px;
    border-radius: 999px;
    background: rgba(var(--lcl-accent-rgb), 0.12);
    border: 1px solid rgba(var(--lcl-highlight-rgb), 0.28);
    color: var(--lcl-chip-text);
    font-size: 0.7rem;
    font-weight: 740;
    letter-spacing: 0.12em;
  }

  .brand-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--lcl-accent);
    box-shadow: 0 0 10px var(--lcl-accent);
  }

  .backdrop:not([data-variant="fullscreen"]) .stage-col {
    padding-right: 68px;
    margin-left: -18px;
  }

  .title {
    margin: 0;
    font-size: clamp(1.3rem, 2.1vw, 1.68rem);
    font-weight: 820;
    letter-spacing: -0.02em;
    line-height: 1.1;
    background: var(--lcl-title-grad);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .backdrop[data-variant="fullscreen"] .title {
    font-size: clamp(1.85rem, 3.6vw, 2.8rem);
    line-height: 1.04;
    margin-bottom: 12px;
  }

  .subtitle {
    margin: 6px 0 12px;
    font-size: 0.82rem;
    line-height: 1.45;
    color: var(--lcl-muted);
    max-width: 32ch;
  }

  .subtitle:empty {
    display: none;
  }

  /* 3D Interactive Stage */
  .scene-wrap {
    position: relative;
    background: var(--lcl-stage-bg);
    border-radius: var(--lcl-stage-radius);
    width: min(425px, 84vw);
    aspect-ratio: 1 / 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .backdrop[data-variant="fullscreen"] .scene-wrap {
    width: min(540px, 50vw, 70vh);
  }

  .scene-canvas {
    width: 100%;
    height: 100%;
    display: block;
    /* Soft vignette so the walnut counter melts into any background */
    border-radius: var(--lcl-stage-radius);
    -webkit-mask-image: var(--lcl-scene-mask);
    mask-image: var(--lcl-scene-mask);
    cursor: grab;
    touch-action: none;
  }

  .scene-canvas:active {
    cursor: grabbing;
  }

  .scene-fallback {
    width: 85%;
    height: auto;
  }

  .scene-canvas[hidden],
  .scene-fallback[hidden] {
    display: none;
  }

  .drag-hint {
    margin-top: calc(var(--lcl-stage-radius) * 0.4 - 6px);
    font-size: 0.74rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--lcl-muted);
    opacity: 0.7;
  }

  /* Floating 3D-tracked glowing hotspots (like reference screenshot) */
  .hotspots-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: visible;
  }

  .hotspots-layer[hidden] {
    display: none;
  }

  .hotspot {
    position: absolute;
    left: 0;
    top: 0;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transform: translate(-50%, -50%);
    will-change: transform, opacity;
    transition: opacity 220ms ease;
    white-space: nowrap;
  }

  .hotspot-dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--lcl-accent);
    box-shadow:
      0 0 0 4px rgba(74, 222, 128, 0.22),
      0 0 14px var(--lcl-accent);
    flex-shrink: 0;
  }

  .hotspot-label {
    padding: 5px 11px;
    border-radius: 999px;
    background: rgba(8, 16, 12, 0.78);
    border: 1px solid rgba(74, 222, 128, 0.28);
    color: #eef5f0;
    font-size: 0.74rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
  }

  /* Right vertical telemetry rail */
  .telemetry-readout {
    text-align: right;
  }

  .telemetry-value {
    font-size: 1.05rem;
    font-weight: 760;
    font-variant-numeric: tabular-nums;
    color: var(--lcl-text);
  }

  .telemetry-sub {
    font-size: 0.76rem;
    color: var(--lcl-muted);
    margin-top: 2px;
  }

  .telemetry-rail {
    position: relative;
    width: 8px;
    height: 240px;
    border-radius: 999px;
    background: linear-gradient(
      180deg,
      rgba(var(--lcl-highlight-rgb), 0.35) 0%,
      rgba(var(--lcl-accent-rgb), 0.28) 50%,
      rgba(var(--lcl-accent-rgb), 0.12) 100%
    );
    overflow: visible;
  }

  .telemetry-fill {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(0deg, var(--lcl-accent), var(--lcl-led-ready));
    transform-origin: bottom center;
    transform: scaleY(0);
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .telemetry-marker {
    position: absolute;
    left: -10px;
    right: -10px;
    bottom: 0;
    height: 3px;
    border-radius: 999px;
    background: var(--lcl-accent);
    box-shadow: 0 0 12px var(--lcl-accent);
    transform: translateY(0);
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Ready pill */
  .ready-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    margin: 0 0 10px;
    padding: 5px 13px;
    border-radius: 999px;
    background: rgba(var(--lcl-accent-rgb), 0.16);
    border: 1px solid rgba(var(--lcl-accent-rgb), 0.38);
    color: var(--lcl-text);
    font-size: 0.78rem;
    font-weight: 680;
    opacity: 0;
    transform: translateY(4px) scale(0.95);
    pointer-events: none;
    transition: opacity 240ms ease, transform 240ms ease;
  }

  .ready-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--lcl-led-ready);
    box-shadow: 0 0 8px var(--lcl-led-ready);
  }

  .dialog[data-phase="ready"] .ready-pill {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  .dialog[data-phase="error"] .ready-pill {
    opacity: 1;
    transform: translateY(0) scale(1);
    background: rgba(239, 68, 68, 0.16);
    border-color: rgba(239, 68, 68, 0.4);
  }

  .dialog[data-phase="error"] .ready-dot {
    background: #ef4444;
    box-shadow: 0 0 8px #ef4444;
  }

  /* Modern Glassmorphic Progress Row */
  .progress-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 8px 0 12px;
    max-width: 320px;
  }

  .backdrop:not([data-variant="fullscreen"]) .progress-row {
    margin-left: 0;
    margin-right: 0;
  }

  .progress-track {
    position: relative;
    flex: 1;
    height: 10px;
    padding: 2px;
    background: rgba(var(--lcl-tint-rgb), 0.07);
    border: 1px solid rgba(var(--lcl-highlight-rgb), 0.24);
    border-radius: 999px;
    box-shadow: 0 2px 6px rgba(var(--lcl-shadow-rgb), 0.22) inset;
    overflow: hidden;
    box-sizing: border-box;
  }

  .progress-bar {
    position: relative;
    height: 100%;
    width: 100%;
    transform-origin: left center;
    transform: scaleX(0);
    background: var(--lcl-bar-grad);
    border-radius: 999px;
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 300ms ease;
    will-change: transform;
    overflow: hidden;
  }

  .progress-bar::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.55) 50%, transparent 100%);
    transform: translateX(-100%);
    animation: bar-shimmer 2.1s ease-in-out infinite;
  }

  .dialog[data-phase="ready"] .progress-track {
    border-color: rgba(var(--lcl-highlight-rgb), 0.52);
    box-shadow:
      0 2px 6px rgba(var(--lcl-shadow-rgb), 0.22) inset,
      0 0 18px rgba(var(--lcl-accent-rgb), 0.3);
  }

  .percent {
    padding: 3px 9px;
    border-radius: 999px;
    background: rgba(var(--lcl-highlight-rgb), 0.1);
    border: 1px solid rgba(var(--lcl-highlight-rgb), 0.25);
    font-size: 0.74rem;
    font-weight: 740;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.04em;
    color: var(--lcl-chip-text);
  }

  .dialog[data-phase="ready"] .percent {
    background: rgba(var(--lcl-accent-rgb), 0.18);
    border-color: rgba(var(--lcl-highlight-rgb), 0.48);
    color: var(--lcl-text);
    box-shadow: 0 0 14px rgba(var(--lcl-accent-rgb), 0.26);
  }

  .percent[hidden] {
    display: none;
  }

  .status {
    margin: 0 0 16px;
    min-height: 1.5em;
    font-size: 0.88rem;
    font-weight: 500;
    letter-spacing: 0.01em;
    line-height: 1.45;
    color: var(--lcl-muted);
    transition: color 240ms ease;
  }

  .dialog[data-phase="ready"] .status {
    font-size: 0.94rem;
    font-weight: 680;
    background: var(--lcl-status-grad);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  /* Modern Sleek Glass-Copper CTA Button with Animated Arrow & Sheen */
  .close-btn {
    position: relative;
    display: none;
    align-items: center;
    gap: 12px;
    padding: 8px 8px 8px 18px;
    border: 1px solid rgba(var(--lcl-highlight-rgb), 0.42);
    border-radius: 999px;
    background: var(--lcl-cta-bg);
    color: var(--lcl-cta-text);
    font-size: 0.84rem;
    font-weight: 680;
    letter-spacing: 0.015em;
    cursor: pointer;
    overflow: hidden;
    box-shadow:
      0 14px 32px rgba(var(--lcl-shadow-rgb), 0.32),
      0 0 24px rgba(var(--lcl-accent-rgb), 0.22),
      0 1px 0 rgba(var(--lcl-tint-rgb), 0.25) inset;
    transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease, background 180ms ease;
  }

  .close-btn::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(110deg, transparent 25%, rgba(255, 240, 210, 0.24) 50%, transparent 75%);
    transform: translateX(-120%);
    animation: btn-sheen 3.4s ease-in-out infinite;
    pointer-events: none;
  }

  .close-btn-icon {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--lcl-cta-icon-bg);
    color: var(--lcl-cta-icon-text);
    box-shadow: 0 4px 12px rgba(var(--lcl-accent-rgb), 0.45);
    transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .backdrop:not([data-variant="fullscreen"]) .close-btn {
    width: auto;
  }

  .close-btn:hover {
    border-color: rgba(var(--lcl-highlight-rgb), 0.85);
    background: var(--lcl-cta-bg);
    filter: brightness(1.08);
    transform: translateY(-1.5px);
    box-shadow:
      0 16px 36px rgba(var(--lcl-shadow-rgb), 0.4),
      0 0 30px rgba(var(--lcl-accent-rgb), 0.38),
      0 1px 0 rgba(var(--lcl-tint-rgb), 0.38) inset;
  }

  .close-btn:hover .close-btn-icon {
    transform: translateX(2.5px);
  }

  .close-btn:active {
    transform: scale(0.98);
  }

  .close-btn:focus {
    outline: none;
  }

  .close-btn:focus-visible {
    box-shadow:
      0 0 0 2px rgba(var(--lcl-shadow-rgb), 0.9),
      0 0 0 4px rgba(var(--lcl-highlight-rgb), 0.8);
  }

  .dialog[data-phase="ready"] .close-btn,
  .dialog[data-phase="error"] .close-btn {
    display: inline-flex;
    animation: btn-pop 280ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  @keyframes bar-shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(120%); }
  }

  @keyframes btn-sheen {
    0%, 55% { transform: translateX(-120%); }
    100% { transform: translateX(140%); }
  }

  /* ===== 2046 Pearl Humanoid AI Android + Glowing Holographic Orb (bottom-right) ===== */
  .robot-stage {
    position: fixed;
    right: 12px;
    bottom: 0;
    z-index: 5;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    pointer-events: none;
    opacity: 0;
    transform: translateY(34px) scale(0.94);
    transition:
      opacity 460ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 560ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .robot-stage[hidden] {
    display: none;
  }

  .backdrop:not([data-variant="fullscreen"]) .robot-stage {
    position: absolute;
    right: 14px;
    bottom: 0;
    transform: translateY(28px) scale(0.9);
    transform-origin: bottom right;
  }

  .dialog[data-phase="ready"] .robot-stage {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  .backdrop:not([data-variant="fullscreen"]) .dialog[data-phase="ready"] .robot-stage {
    transform: translateY(0) scale(0.9);
  }

  /* Holographic orb floating RIGHT BETWEEN BOTH HANDS */
  .holo-orb {
    position: absolute;
    left: 50%;
    bottom: 34px;
    width: 172px;
    height: 172px;
    margin-left: -86px;
    display: grid;
    place-items: center;
    z-index: 3;
    animation: holo-float 3.6s ease-in-out infinite;
  }

  .holo-rings-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    filter: drop-shadow(0 6px 18px rgba(var(--lcl-accent-rgb), 0.38));
  }

  .holo-ring,
  .holo-orbit-dots {
    transform-box: fill-box;
    transform-origin: center;
  }

  .holo-ring-1 {
    animation: holo-spin 12s linear infinite;
  }

  .holo-ring-2 {
    animation: holo-spin-rev 8.5s linear infinite;
  }

  .holo-ring-3 {
    animation: holo-spin 6s linear infinite;
  }

  .holo-orbit-dots {
    animation: holo-spin 5s linear infinite;
  }

  .robot-hands-left {
    transform-box: fill-box;
    transform-origin: right top;
    animation: hand-left-orbit 3.6s ease-in-out infinite;
  }

  .robot-hands-right {
    transform-box: fill-box;
    transform-origin: left top;
    animation: hand-right-orbit 3.6s ease-in-out infinite;
  }

  .holo-flare {
    transform-box: fill-box;
    transform-origin: center;
    animation: holo-pulse 2.2s ease-in-out infinite;
  }

  .holo-content {
    position: relative;
    z-index: 2;
    padding: 8px 16px;
    text-align: center;
    text-shadow:
      0 0 12px rgba(var(--lcl-highlight-rgb), 0.65),
      0 2px 8px rgba(0, 0, 0, 0.85);
  }

  .placard-tag {
    display: block;
    font-size: 0.56rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: #fde4b4;
    text-transform: uppercase;
    margin-bottom: 3px;
  }

  .placard-text {
    display: block;
    font-size: 0.8rem;
    font-weight: 760;
    line-height: 1.22;
    color: #fffaf2;
  }

  .robot-body-svg {
    width: 224px;
    height: auto;
    display: block;
    filter: drop-shadow(0 14px 22px rgba(var(--lcl-shadow-rgb), 0.28));
  }

  @keyframes holo-float {
    0%, 100% { transform: translate(0, 0) scale(1); }
    25% { transform: translate(-5px, -6px) scale(1.03); }
    50% { transform: translate(0, -10px) scale(1.05); }
    75% { transform: translate(5px, -5px) scale(1.02); }
  }

  @keyframes hand-left-orbit {
    0%, 100% { transform: translate(0, 0); }
    50% { transform: translate(3px, -4px); }
  }

  @keyframes hand-right-orbit {
    0%, 100% { transform: translate(0, 0); }
    50% { transform: translate(-3px, -4px); }
  }

  @keyframes holo-spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes holo-spin-rev {
    from { transform: rotate(360deg); }
    to { transform: rotate(0deg); }
  }

  @keyframes holo-pulse {
    0%, 100% { opacity: 0.78; transform: scale(0.92); }
    50% { opacity: 1; transform: scale(1.12); }
  }

  /* Responsive stacking on tablet/mobile */
  @media (max-width: 900px) {
    .backdrop {
      padding: 10px;
      align-items: center;
    }

    .dialog {
      width: min(calc(100vw - 20px), 420px);
      max-width: calc(100vw - 20px);
      max-height: 94vh;
      overflow-y: auto;
      overflow-x: hidden;
      border-radius: 22px;
      padding: 16px 14px 18px;
    }

    .layout-grid,
    .backdrop[data-variant="fullscreen"] .layout-grid {
      grid-template-columns: minmax(0, 1fr);
      text-align: center;
      gap: 8px;
    }

    .info-col,
    .backdrop[data-variant="fullscreen"] .info-col {
      text-align: center;
      order: 2;
      min-width: 0;
    }

    .title {
      font-size: clamp(1.22rem, 5.4vw, 1.5rem);
      overflow-wrap: break-word;
    }

    .subtitle {
      font-size: 0.78rem;
      margin: 4px auto 10px;
    }

    .stage-col,
    .backdrop:not([data-variant="fullscreen"]) .stage-col,
    .backdrop[data-variant="fullscreen"] .stage-col {
      order: 1;
      padding-right: 0;
      margin-left: 0;
      min-width: 0;
    }

    .scene-wrap,
    .backdrop[data-variant="fullscreen"] .scene-wrap {
      width: min(300px, 100%);
      max-width: 100%;
    }

    .progress-row,
    .backdrop:not([data-variant="fullscreen"]) .progress-row,
    .backdrop[data-variant="fullscreen"] .progress-row {
      width: 100%;
      max-width: 300px;
      margin-left: auto;
      margin-right: auto;
    }

    .close-btn {
      font-size: 0.82rem;
      padding: 7px 7px 7px 15px;
      max-width: 100%;
    }

    /* Place holographic android cleanly below the button on mobile — zero overlap! */
    .robot-stage,
    .backdrop:not([data-variant="fullscreen"]) .robot-stage {
      position: relative;
      right: auto;
      bottom: auto;
      display: none;
      justify-content: center;
      margin: 10px auto -16px;
      transform: scale(0.76);
      transform-origin: top center;
    }

    .dialog[data-phase="ready"] .robot-stage,
    .backdrop:not([data-variant="fullscreen"]) .dialog[data-phase="ready"] .robot-stage {
      display: flex;
      opacity: 1;
      transform: scale(0.76);
    }

    .backdrop[data-variant="fullscreen"] .dialog {
      justify-content: flex-start;
      padding: 20px 16px 32px;
    }

    .backdrop[data-variant="fullscreen"] .telemetry-col,
    .backdrop[data-variant="fullscreen"] .footer-note {
      display: none;
    }

    .hotspot-label {
      font-size: 0.66rem;
      padding: 4px 8px;
    }
  }

  @keyframes btn-pop {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @media (prefers-reduced-motion: reduce) {
    .backdrop,
    .dialog,
    .progress-bar,
    .telemetry-fill,
    .telemetry-marker,
    .ready-pill,
    .close-btn {
      transition: none;
    }

    .dialog[data-phase="ready"] .close-btn,
    .dialog[data-phase="error"] .close-btn,
    .progress-bar::after,
    .close-btn::after,
    .holo-ring-1,
    .holo-ring-2,
    .holo-ring-3,
    .holo-orbit-dots,
    .holo-orb,
    .robot-hand-anim,
    .robot-hands-left,
    .robot-hands-right,
    .holo-flare {
      animation: none;
    }
  }
`;
