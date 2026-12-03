import { HOTSPOT_DEFS } from './renderer3d.js';

/**
 * Generates the accessible loader markup with an interactive 3D WebGL canvas stage,
 * 3D-tracked glowing callout pins, vertical extraction telemetry gauge, and SVG fallback.
 * @returns {string}
 */
export function createTemplateHtml() {
  const hotspotsHtml = HOTSPOT_DEFS.map(
    (hs) => `
      <div class="hotspot" data-hotspot="${hs.id}">
        <span class="hotspot-dot" aria-hidden="true"></span>
        <span class="hotspot-label">${hs.label}</span>
      </div>
    `
  ).join('');

  return `
    <div class="backdrop" data-open="false" data-closing="false" data-variant="modal">
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lcl-title"
        aria-describedby="lcl-status"
        data-phase="idle"
        tabindex="-1"
      >
        <button type="button" class="icon-close-btn" id="lcl-icon-close" aria-label="Fermer la fenêtre">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>

        <div class="layout-grid">
          <!-- Left editorial column -->
          <div class="info-col">
            <div class="brand-chip">
              <span class="brand-dot" aria-hidden="true"></span>
              <span>LITHA ESPRESSO · CHARTRES</span>
            </div>

            <h2 class="title" id="lcl-title"></h2>
            <p class="subtitle" id="lcl-subtitle"></p>

            <div class="ready-pill" id="lcl-pill" aria-hidden="true">
              <span class="ready-dot"></span>
              <span id="lcl-pill-text">Café prêt</span>
            </div>

            <div class="progress-row">
              <div
                class="progress-track"
                role="progressbar"
                id="lcl-progressbar"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow="0"
              >
                <div class="progress-bar" id="lcl-bar"></div>
              </div>
              <div class="percent" id="lcl-percent">0 %</div>
            </div>

            <p class="status" id="lcl-status" aria-live="polite"></p>
            <button type="button" class="close-btn" id="lcl-close">
              <span class="close-btn-label" id="lcl-close-label"></span>
              <span class="close-btn-icon" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </span>
            </button>
          </div>

          <!-- Center interactive 3D WebGL stage -->
          <div class="stage-col">
            <div class="scene-wrap" id="lcl-scene-wrap">
              <canvas class="scene-canvas" id="lcl-canvas" aria-hidden="true"></canvas>
              <div class="hotspots-layer" id="lcl-hotspots" aria-hidden="true">
                ${hotspotsHtml}
              </div>

              <!-- Lightweight SVG fallback if WebGL is unavailable -->
              <svg class="scene-fallback" id="lcl-fallback" viewBox="12 0 320 312" aria-hidden="true" hidden>
                <defs>
                  <clipPath id="lcl-cup-clip">
                    <path d="M 176 171 L 254 171 L 248 257 Q 247 263 241 263 L 189 263 Q 183 263 182 257 Z" />
                  </clipPath>
                  <!-- Espresso body: ruby translucent edges around a deep dark core -->
                  <linearGradient id="lcl-coffee-body" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" style="stop-color: var(--lcl-coffee-top)" />
                    <stop offset="22%" style="stop-color: var(--lcl-coffee-bottom)" />
                    <stop offset="78%" style="stop-color: var(--lcl-coffee-bottom)" />
                    <stop offset="100%" style="stop-color: var(--lcl-coffee-top)" />
                  </linearGradient>
                  <linearGradient id="lcl-coffee-depth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#000" stop-opacity="0" />
                    <stop offset="100%" stop-color="#000" stop-opacity="0.35" />
                  </linearGradient>
                  <!-- Crema: golden hazelnut fading into the dark body -->
                  <linearGradient id="lcl-crema-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" style="stop-color: var(--lcl-crema-light)" />
                    <stop offset="55%" style="stop-color: var(--lcl-crema)" />
                    <stop offset="100%" style="stop-color: var(--lcl-coffee-top)" />
                  </linearGradient>
                  <linearGradient id="lcl-glass-shine" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#fff" stop-opacity="0" />
                    <stop offset="50%" stop-color="#fff" stop-opacity="0.22" />
                    <stop offset="100%" stop-color="#fff" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <path d="M 86 38 H 238 A 28 28 0 0 1 266 66 V 70 A 28 28 0 0 1 238 98 H 174 V 272 H 60 V 64 A 26 26 0 0 1 86 38 Z" fill="var(--lcl-machine)" />
                <text x="114" y="68" fill="#faf1e6" font-size="13" font-weight="800" letter-spacing="2.4">LITHA</text>
                <rect x="158" y="268" width="134" height="11" rx="5.5" fill="var(--lcl-chrome)" />
                <g clip-path="url(#lcl-cup-clip)">
                  <g class="liquid-group" id="lcl-liquid-group">
                    <rect x="168" y="171" width="94" height="100" fill="url(#lcl-coffee-body)" />
                    <rect x="168" y="171" width="94" height="100" fill="url(#lcl-coffee-depth)" />
                    <g id="lcl-crema-group" opacity="0">
                      <rect id="lcl-crema" x="168" y="162" width="94" height="12" fill="url(#lcl-crema-grad)" />
                    </g>
                    <g id="lcl-milk-group" opacity="0">
                      <rect id="lcl-milk" x="168" y="156" width="94" height="18" fill="var(--lcl-milk-foam)" />
                    </g>
                  </g>
                </g>
                <path d="M 170 166 L 260 166 L 253 260 Q 252 268 243 268 L 187 268 Q 178 268 177 260 Z" fill="none" stroke="var(--lcl-glass-border)" stroke-width="2.6" />
                <path d="M 180 176 L 186 176 L 184 252 L 180 252 Z" fill="url(#lcl-glass-shine)" />
              </svg>
            </div>
            <div class="drag-hint" aria-hidden="true">Glissez pour faire pivoter en 3D</div>
          </div>

          <!-- Right vertical extraction telemetry rail (fullscreen showcase) -->
          <div class="telemetry-col" aria-hidden="true">
            <div class="telemetry-readout">
              <div class="telemetry-value" id="lcl-telemetry-val">0 %</div>
              <div class="telemetry-sub" id="lcl-telemetry-sub">9.0 bar · 93 °C</div>
            </div>
            <div class="telemetry-rail">
              <div class="telemetry-fill" id="lcl-telemetry-fill"></div>
              <div class="telemetry-marker" id="lcl-telemetry-marker"></div>
            </div>
          </div>
        </div>

        <!-- Taller Pearl 2046 Humanoid AI Android circulating a glowing Holographic Orb BETWEEN BOTH HANDS -->
        <div class="robot-stage" id="lcl-bot-dock" aria-hidden="true">
          <svg class="robot-body-svg" viewBox="0 0 240 270">
            <defs>
              <linearGradient id="lcl-ai-pearl" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#ffffff" />
                <stop offset="42%" stop-color="#f2e9df" />
                <stop offset="80%" stop-color="#c9b4a0" />
                <stop offset="100%" stop-color="#7c5c46" />
              </linearGradient>
              <linearGradient id="lcl-ai-choco" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color: var(--lcl-bot-1, #6e4832)" />
                <stop offset="55%" style="stop-color: var(--lcl-bot-2, #472c1c)" />
                <stop offset="100%" style="stop-color: var(--lcl-bot-3, #2c190f)" />
              </linearGradient>
              <radialGradient id="lcl-ai-flare" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#ffffff" />
                <stop offset="32%" style="stop-color: var(--lcl-glow-1, #f8cb7e)" stop-opacity="0.9" />
                <stop offset="70%" style="stop-color: var(--lcl-glow-2, #c97a3a)" stop-opacity="0.35" />
                <stop offset="100%" style="stop-color: var(--lcl-glow-2, #c97a3a)" stop-opacity="0" />
              </radialGradient>
            </defs>

            <!-- Taller sculpted pearl-white torso & light-chocolate cybernetic waist -->
            <path d="M 76 118 Q 120 104 164 118 L 156 218 Q 120 228 84 218 Z" fill="url(#lcl-ai-pearl)" stroke="rgba(124,92,70,0.35)" stroke-width="1.2" />
            <path d="M 86 210 H 154 L 160 264 H 80 Z" fill="url(#lcl-ai-choco)" style="stroke: var(--lcl-glow-2, #e39649)" stroke-opacity="0.35" stroke-width="1.1" />
            <path d="M 96 218 H 144 L 140 256 H 100 Z" fill="url(#lcl-ai-pearl)" opacity="0.92" />
            <line x1="120" y1="112" x2="120" y2="216" style="stroke: var(--lcl-glow-2, #d98943)" stroke-width="2" opacity="0.82" />
            <circle cx="120" cy="158" r="10" fill="url(#lcl-ai-choco)" style="stroke: var(--lcl-glow-1, #f8cb7e)" stroke-width="1.6" />
            <circle cx="120" cy="158" r="4" fill="#fff6e3" />

            <!-- Cybernetic neck -->
            <rect x="108" y="84" width="24" height="28" rx="6" fill="url(#lcl-ai-choco)" />
            <line x1="114" y1="87" x2="114" y2="110" stroke="url(#lcl-ai-pearl)" stroke-width="2.6" />
            <line x1="126" y1="87" x2="126" y2="110" stroke="url(#lcl-ai-pearl)" stroke-width="2.6" />

            <!-- Humanoid AI Android Head -->
            <rect x="85" y="38" width="8" height="22" rx="4" fill="url(#lcl-ai-choco)" style="stroke: var(--lcl-glow-2, #e39649)" stroke-width="0.9" />
            <rect x="147" y="38" width="8" height="22" rx="4" fill="url(#lcl-ai-choco)" style="stroke: var(--lcl-glow-2, #e39649)" stroke-width="0.9" />
            <path d="M 92 34 Q 120 4 148 34 L 145 68 Q 139 90 120 94 Q 101 90 95 68 Z" fill="url(#lcl-ai-pearl)" stroke="rgba(124,92,70,0.4)" stroke-width="1.2" />
            <path d="M 95 28 Q 120 14 145 28" fill="none" stroke="url(#lcl-ai-choco)" stroke-width="2.4" opacity="0.7" />
            <circle cx="120" cy="24" r="4.6" fill="url(#lcl-ai-choco)" style="stroke: var(--lcl-glow-1, #f8cb7e)" stroke-width="1" />
            <circle cx="120" cy="24" r="1.8" fill="#fff4dd" />
            <path d="M 120 50 L 118 63 L 122 63" fill="none" stroke="rgba(90,60,42,0.38)" stroke-width="1.3" stroke-linecap="round" />
            <path d="M 111 75 Q 120 79 129 75" fill="none" stroke="rgba(90,60,42,0.48)" stroke-width="1.6" stroke-linecap="round" />
            <!-- Luminous glowing humanoid AI eyes -->
            <ellipse cx="107" cy="48" rx="6.2" ry="3.3" fill="#2c190f" />
            <ellipse cx="133" cy="48" rx="6.2" ry="3.3" fill="#2c190f" />
            <circle cx="107" cy="48" r="2.5" fill="#fff7e6" />
            <circle cx="133" cy="48" r="2.5" fill="#fff7e6" />
            <circle cx="107" cy="48" r="5.5" fill="url(#lcl-ai-flare)" opacity="0.75" />
            <circle cx="133" cy="48" r="5.5" fill="url(#lcl-ai-flare)" opacity="0.75" />

            <!-- BOTH articulated arms & cupped hands holding/circulating the orb BETWEEN them! -->
            <g class="robot-hands-left">
              <path d="M 78 124 Q 42 140 34 176 Q 32 194 46 200" fill="none" stroke="url(#lcl-ai-choco)" stroke-width="13" stroke-linecap="round" />
              <path d="M 78 124 Q 42 140 34 176 Q 32 194 46 200" fill="none" stroke="url(#lcl-ai-pearl)" stroke-width="6" stroke-linecap="round" />
              <circle cx="46" cy="198" r="11" fill="url(#lcl-ai-pearl)" stroke="rgba(71,44,28,0.45)" stroke-width="1.2" />
              <circle class="holo-flare" cx="54" cy="194" r="18" fill="url(#lcl-ai-flare)" />
            </g>
            <g class="robot-hands-right">
              <path d="M 162 124 Q 198 140 206 176 Q 208 194 194 200" fill="none" stroke="url(#lcl-ai-choco)" stroke-width="13" stroke-linecap="round" />
              <path d="M 162 124 Q 198 140 206 176 Q 208 194 194 200" fill="none" stroke="url(#lcl-ai-pearl)" stroke-width="6" stroke-linecap="round" />
              <circle cx="194" cy="198" r="11" fill="url(#lcl-ai-pearl)" stroke="rgba(71,44,28,0.45)" stroke-width="1.2" />
              <circle class="holo-flare" cx="186" cy="194" r="18" fill="url(#lcl-ai-flare)" />
            </g>
          </svg>

          <!-- Floating Holographic Orb circulating RIGHT BETWEEN BOTH HANDS -->
          <div class="holo-orb">
            <svg class="holo-rings-svg" viewBox="0 0 220 220" aria-hidden="true">
              <defs>
                <radialGradient id="lcl-holo-core" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" style="stop-color: var(--lcl-bot-3, #3a2214)" stop-opacity="0.9" />
                  <stop offset="52%" style="stop-color: var(--lcl-bot-1, #6e4124)" stop-opacity="0.7" />
                  <stop offset="82%" style="stop-color: var(--lcl-glow-2, #d98943)" stop-opacity="0.22" />
                  <stop offset="100%" style="stop-color: var(--lcl-glow-2, #d98943)" stop-opacity="0" />
                </radialGradient>
              </defs>
              <circle cx="110" cy="110" r="102" fill="url(#lcl-holo-core)" />
              <circle class="holo-ring holo-ring-1" cx="110" cy="110" r="95" fill="none" style="stroke: var(--lcl-glow-1, #f8cb7e)" stroke-opacity="0.85" stroke-width="1.8" stroke-dasharray="16 8 4 8" />
              <ellipse class="holo-ring holo-ring-2" cx="110" cy="110" rx="86" ry="68" fill="none" stroke="rgba(255,244,224,0.72)" stroke-width="1.4" stroke-dasharray="24 10 4 10" />
              <circle class="holo-ring holo-ring-3" cx="110" cy="110" r="68" fill="none" style="stroke: var(--lcl-glow-2, #e39649)" stroke-opacity="0.78" stroke-width="1.2" stroke-dasharray="6 9" />
              <g class="holo-orbit-dots">
                <circle cx="110" cy="15" r="3.6" fill="#fff8e6" />
                <circle cx="205" cy="110" r="3" style="fill: var(--lcl-glow-1, #f8cb7e)" />
                <circle cx="110" cy="205" r="3.2" fill="#fff8e6" />
                <circle cx="15" cy="110" r="2.8" style="fill: var(--lcl-glow-2, #e39649)" />
              </g>
            </svg>
            <div class="holo-content">
              <span class="placard-tag" id="lcl-bot-name">BARISTA-IA 2046</span>
              <span class="placard-text" id="lcl-bot-msg">Votre café est prêt !</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
