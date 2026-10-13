/* =====================================================================
   TWIN PARADOX LAB — SCRIPT.JS
   Scientific Spacetime Fabric Visualization & Special Relativity Engine
   ===================================================================== */

/* ---------- 1. TwinMath: Pure Idealized Special Relativity ---------- */
const TwinMath = {
  MAX_BETA: 0.99,
  MIN_TIME: 1,
  MAX_TIME: 100,
  MIN_DIST: 0.1,
  MAX_DIST: 50,

  /* Lorentz factor gamma = 1 / sqrt(1 - beta^2) */
  gamma(beta) {
    if (beta >= 1) return Infinity;
    if (beta <= 0) return 1;
    return 1 / Math.sqrt(1 - beta * beta);
  },

  /* travelerTime = earthTime * sqrt(1 - beta^2) (proper time tau) */
  travelerTime(earthTime, beta) {
    if (earthTime <= 0) return 0;
    if (beta <= 0) return earthTime;
    return earthTime * Math.sqrt(Math.max(0, 1 - beta * beta));
  },

  /* Age difference between twins: Delta t = earthTime - travelerTime */
  ageDifference(earthTime, beta) {
    return earthTime - TwinMath.travelerTime(earthTime, beta);
  },

  /* Position from Earth (light-years) at Earth-frame coordinate time t (years) */
  position(t, totalTime, beta) {
    if (totalTime <= 0 || beta <= 0) return 0;
    const half = totalTime / 2;
    return t <= half ? beta * t : beta * (totalTime - t);
  },

  /* Max turnaround distance from Earth (light-years): d = beta * totalTime / 2 */
  maxDistance(totalTime, beta) {
    return (beta * totalTime) / 2;
  },

  /* Calculate Earth-frame journey duration from turnaround distance d and beta:
     Since d = beta * T / 2, T = 2 * d / beta */
  totalTimeFromDistance(distance, beta) {
    if (beta <= 0) return 0;
    return (2 * distance) / beta;
  },

  /* Spacetime coordinates of the Turnaround Event: (t, x) in Earth frame */
  turnaroundEvent(totalTime, beta) {
    return {
      t: totalTime / 2,
      x: (beta * totalTime) / 2
    };
  },

  /* Spacetime coordinates of the Reunion Event: (t, x) in Earth frame */
  reunionEvent(totalTime) {
    return {
      t: totalTime,
      x: 0
    };
  },

  /* Validation helpers */
  validateBeta(raw) {
    const text = String(raw).trim();
    const v = Number(text);
    if (text === "" || !Number.isFinite(v)) {
      return { ok: false, message: "Please enter a valid numeric velocity between 0 and 0.99." };
    }
    if (v < 0 || v > TwinMath.MAX_BETA) {
      return { ok: false, message: "Velocity ratio must be between 0 and 0.99 (v/c). Physical matter cannot attain c." };
    }
    return { ok: true, value: v };
  },

  validateTime(raw) {
    const text = String(raw).trim();
    const v = Number(text);
    if (text === "" || !Number.isFinite(v)) {
      return { ok: false, message: "Please enter a valid journey duration in years." };
    }
    if (v < TwinMath.MIN_TIME || v > TwinMath.MAX_TIME) {
      return { ok: false, message: "Journey time must be between " + TwinMath.MIN_TIME + " and " + TwinMath.MAX_TIME + " years." };
    }
    return { ok: true, value: v };
  },

  validateDistance(raw) {
    const text = String(raw).trim();
    const v = Number(text);
    if (text === "" || !Number.isFinite(v)) {
      return { ok: false, message: "Please enter a valid numeric turnaround distance in light-years." };
    }
    if (v < TwinMath.MIN_DIST || v > TwinMath.MAX_DIST) {
      return { ok: false, message: "Turnaround distance must be between " + TwinMath.MIN_DIST + " and " + TwinMath.MAX_DIST + " light-years." };
    }
    return { ok: true, value: v };
  }
};

/* Export for Node.js automated unit testing */
if (typeof module !== "undefined" && module.exports) {
  module.exports = TwinMath;
}

/* ---------- Browser DOM Initialization ---------- */
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const $ = (id) => document.getElementById(id);
    const fmtYears = (n) => (Number.isFinite(n) ? n.toFixed(2) : "0.00") + " yrs";
    const SVG_NS = "http://www.w3.org/2000/svg";

    /* ---------- 2. Storage Helpers (Preserve existing keys) ---------- */
    const KEYS = {
      roadmap: "relativityLab.roadmap",
      notes: "relativityLab.notes"
    };

    let storageDisabled = false;
    const store = {
      get(key, fallback) {
        try {
          const raw = localStorage.getItem(key);
          return raw === null ? fallback : JSON.parse(raw);
        } catch (e) {
          return fallback;
        }
      },
      set(key, value) {
        try {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (e) {
          storageDisabled = true;
          const warn = $("storageWarning");
          if (warn) warn.hidden = false;
          return false;
        }
      }
    };

    /* ---------- 3. Dynamic Stars & Particle Background ---------- */
    (function initStarfield() {
      const box = $("stars");
      if (!box) return;
      const count = window.innerWidth < 768 ? 60 : 120;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const star = document.createElement("div");
        star.className = "star";
        const size = Math.random() < 0.75 ? 1.5 : Math.random() < 0.9 ? 2.5 : 3.5;
        star.style.width = size + "px";
        star.style.height = size + "px";
        star.style.left = (Math.random() * 100).toFixed(2) + "%";
        star.style.top = (Math.random() * 100).toFixed(2) + "%";
        star.style.setProperty("--twinkle-dur", (2.5 + Math.random() * 4).toFixed(2) + "s");
        star.style.animationDelay = (Math.random() * 5).toFixed(2) + "s";
        frag.appendChild(star);
      }
      box.appendChild(frag);
    })();

    /* ---------- 4. Navigation & Mobile Drawer ---------- */
    (function initNavigation() {
      const navToggle = $("navToggle");
      const topNav = $("topNav");
      if (navToggle && topNav) {
        navToggle.addEventListener("click", function () {
          const isOpen = topNav.classList.toggle("open");
          navToggle.setAttribute("aria-expanded", isOpen);
        });
        topNav.querySelectorAll("a").forEach((link) => {
          link.addEventListener("click", () => {
            topNav.classList.remove("open");
            navToggle.setAttribute("aria-expanded", "false");
          });
        });
      }

      const links = Array.from(document.querySelectorAll("[data-nav]"));
      const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

      function updateNavHighlight() {
        const scrollY = window.scrollY + 140;
        let activeIdx = 0;
        sections.forEach((sec, idx) => {
          if (sec.offsetTop <= scrollY) activeIdx = idx;
        });
        if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 10) {
          activeIdx = sections.length - 1;
        }
        links.forEach((link, idx) => {
          link.classList.toggle("active", idx === activeIdx);
        });
      }
      window.addEventListener("scroll", updateNavHighlight, { passive: true });
      window.addEventListener("resize", updateNavHighlight);
      updateNavHighlight();
    })();

    /* ---------- 5. Interactive Journey Explainer (Scientific Schematic) ---------- */
    const JOURNEY_STAGES = [
      {
        id: 1,
        title: "Stage 01: Departure & Outbound Travel",
        badge: "Outbound Flight",
        text: "The Earth baseline station and the traveling spacecraft synchronize coordinate clocks at t = 0. The spacecraft accelerates away and cruises at constant relativistic speed beta = v/c. In Earth's coordinate frame, clocks onboard the moving craft accumulate proper time at rate dtau = dt * sqrt(1 - beta^2). Both observers detect symmetric Doppler frequency shifts while coasting uniformly, creating the apparent paradox.",
        draw(svg) {
          svg.innerHTML = `
            <defs>
              <radialGradient id="stageEarthGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#80d8ff"/>
                <stop offset="60%" stop-color="#2563eb"/>
                <stop offset="100%" stop-color="#0a1d3d"/>
              </radialGradient>
            </defs>
            <!-- Coordinate Grid Baseline -->
            <line x1="50" y1="110" x2="410" y2="110" stroke="#1f3a66" stroke-width="2" stroke-dasharray="4 6"/>
            <!-- Earth Station Anchor -->
            <circle cx="80" cy="110" r="30" fill="url(#stageEarthGrad)"/>
            <circle cx="80" cy="110" r="36" fill="none" stroke="#00f0ff" stroke-width="1.5" stroke-dasharray="3 3"/>
            <text x="80" y="160" text-anchor="middle" font-size="11" fill="#80d8ff" font-weight="700">Earth Baseline Station</text>
            <text x="80" y="176" text-anchor="middle" font-size="11" fill="#93abd0" font-family="var(--font-mono)">t_earth = 2.0 y</text>
            <!-- Spacecraft Traveling Outbound -->
            <g transform="translate(280 110)">
              <polygon points="-24,-4 -36,0 -24,4 -20,0" fill="#f59e0b"/>
              <polygon points="18,0 -16,-9 -10,0 -16,9" fill="#f0f6fc"/>
              <polygon points="12,0 -12,-5 -8,0 -12,5" fill="#00f0ff"/>
              <circle cx="0" cy="0" r="2.5" fill="#030712"/>
              <text x="0" y="-22" text-anchor="middle" font-size="11" fill="#f59e0b" font-weight="700">Relativistic Spacecraft (&rarr; v)</text>
              <text x="0" y="30" text-anchor="middle" font-size="11" fill="#f59e0b" font-family="var(--font-mono)">tau_proper = 1.6 y</text>
            </g>
            <!-- Outgoing Doppler Radio Signals -->
            <path d="M110 100 Q 195 80, 270 100" fill="none" stroke="#00f0ff" stroke-width="1.5" stroke-dasharray="3 3"/>
            <text x="195" y="75" text-anchor="middle" font-size="11" fill="#00f0ff">Outbound Light Signal Transmission (c = 1)</text>
          `;
        }
      },
      {
        id: 2,
        title: "Stage 02: The Turnaround Event",
        badge: "Symmetry Break",
        text: "At the destination distance d = beta * T / 2, the spacecraft decelerates and reverses direction toward Earth. This event introduces physical asymmetry: the spacecraft changes inertial reference frames. In Minkowski spacetime, an observer's plane of simultaneity has slope beta. Reversing velocity from +beta to -beta swivels the traveler's simultaneity plane across Earth's timeline, causing a jump Delta t = beta^2 * T on the Earth clock.",
        draw(svg) {
          svg.innerHTML = `
            <line x1="50" y1="110" x2="410" y2="110" stroke="#1f3a66" stroke-width="2" stroke-dasharray="4 6"/>
            <!-- Turnaround Beacon Station -->
            <g transform="translate(360 110)">
              <circle cx="0" cy="0" r="26" fill="rgba(245, 158, 11, 0.15)" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 4"/>
              <circle cx="0" cy="0" r="6" fill="#f59e0b"/>
              <text x="0" y="46" text-anchor="middle" font-size="11" fill="#f59e0b" font-weight="700">Turnaround Beacon Event</text>
            </g>
            <!-- Frame Switch Arc -->
            <path d="M360 65 A 45 45 0 0 0 360 155" fill="none" stroke="#00f0ff" stroke-width="2" stroke-dasharray="3 3"/>
            <!-- Reversing Spacecraft -->
            <g transform="translate(360 110) rotate(180)">
              <polygon points="18,0 -16,-9 -10,0 -16,9" fill="#f0f6fc"/>
              <polygon points="12,0 -12,-5 -8,0 -12,5" fill="#f59e0b"/>
            </g>
            <!-- Earth Station on Left -->
            <circle cx="70" cy="110" r="22" fill="#2563eb"/>
            <text x="70" y="150" text-anchor="middle" font-size="11" fill="#80d8ff">Earth Base</text>
            <!-- Simultaneity Plane Swivel Bracket -->
            <line x1="70" y1="75" x2="360" y2="100" stroke="#10b981" stroke-width="2" stroke-dasharray="4 4"/>
            <line x1="70" y1="145" x2="360" y2="120" stroke="#10b981" stroke-width="2" stroke-dasharray="4 4"/>
            <text x="215" y="60" text-anchor="middle" font-size="11" fill="#10b981" font-weight="700">Simultaneity Plane Shift: Delta t = beta^2 * T</text>
          `;
        }
      },
      {
        id: 3,
        title: "Stage 03: Return & Clock Comparison",
        badge: "Reunion & Proof",
        text: "The spacecraft completes its return leg at velocity -beta and rejoins the Earth station. Because both worldlines intersect at the exact same spacetime event (the Reunion Event), their clocks are directly compared locally. The traveling twin's clock reads tau = T * sqrt(1 - beta^2), which is strictly less than Earth's elapsed coordinate time T. Both reference frames fully agree on this result.",
        draw(svg) {
          svg.innerHTML = `
            <defs>
              <radialGradient id="reunionGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#10b981" stop-opacity="0.4"/>
                <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <!-- Reunion Convergence Event -->
            <circle cx="230" cy="100" r="60" fill="url(#reunionGlow)"/>
            <circle cx="230" cy="100" r="28" fill="#2563eb"/>
            <!-- Earth Station Clock Box -->
            <rect x="70" y="65" width="115" height="70" rx="8" fill="#071533" stroke="#00f0ff" stroke-width="1.5"/>
            <text x="127" y="90" text-anchor="middle" font-size="11" fill="#00f0ff" font-weight="700">Earth Clock</text>
            <text x="127" y="116" text-anchor="middle" font-size="14" fill="#00f0ff" font-weight="700" font-family="var(--font-mono)">10.00 yrs</text>
            <!-- Spacecraft Proper Time Clock Box -->
            <rect x="275" y="65" width="115" height="70" rx="8" fill="#071533" stroke="#f59e0b" stroke-width="1.5"/>
            <text x="332" y="90" text-anchor="middle" font-size="11" fill="#f59e0b" font-weight="700">Spacecraft Clock</text>
            <text x="332" y="116" text-anchor="middle" font-size="14" fill="#f59e0b" font-weight="700" font-family="var(--font-mono)">8.00 yrs</text>
            <!-- Age Difference Callout -->
            <rect x="135" y="165" width="190" height="32" rx="6" fill="#0f2042" stroke="#10b981" stroke-width="1.5"/>
            <text x="230" y="186" text-anchor="middle" font-size="12" fill="#10b981" font-weight="700">Proper Time Difference: Delta t = 2.00 yrs</text>
          `;
        }
      }
    ];

    (function initJourneyExplainer() {
      const tabs = document.querySelectorAll(".stage-tab");
      const stageSvg = $("stageSvg");
      const titleEl = $("stageDetailTitle");
      const textEl = $("stageDetailText");

      function selectStage(num) {
        tabs.forEach((tab) => {
          const isActive = Number(tab.dataset.stage) === num;
          tab.classList.toggle("active", isActive);
          tab.setAttribute("aria-selected", isActive);
        });
        const stageData = JOURNEY_STAGES.find((s) => s.id === num) || JOURNEY_STAGES[0];
        if (titleEl) titleEl.textContent = stageData.title;
        if (textEl) textEl.textContent = stageData.text;
        if (stageSvg) stageData.draw(stageSvg);
      }

      tabs.forEach((tab) => {
        tab.addEventListener("click", () => selectStage(Number(tab.dataset.stage)));
        tab.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectStage(Number(tab.dataset.stage));
          }
        });
      });

      selectStage(1);
    })();

    /* ---------- 6. Digital Relativity Simulator State & Controls ---------- */
    const BASE_SIM_SECONDS = 12; // Pacing duration at 1.0x speed

    const sim = {
      beta: 0.60,
      total: 10,       // Earth-frame duration in years
      progress: 0,     // 0 to 1 through the journey
      playing: false,
      speed: 1.0,
      lastTimestamp: 0
    };

    const simUI = {
      betaRange: $("betaRange"),
      betaNum: $("betaNum"),
      betaBadge: $("betaBadge"),
      betaHint: $("betaHint"),
      distRange: $("distRange"),
      distNum: $("distNum"),
      distBadge: $("distBadge"),
      timeRange: $("timeRange"),
      timeNum: $("timeNum"),
      timeBadge: $("timeBadge"),
      speedSelect: $("speedSelect"),
      playBtn: $("playBtn"),
      pauseBtn: $("pauseBtn"),
      resetBtn: $("resetBtn"),
      replayBtn: $("replayBtn"),
      simError: $("simError"),
      outEarth: $("outEarth"),
      outShip: $("outShip"),
      outDiff: $("outDiff"),
      outGamma: $("outGamma"),
      outDist: $("outDist"),
      outTurnEvent: $("outTurnEvent"),
      outReunionEvent: $("outReunionEvent"),
      outFinal: $("outFinal"),
      phaseDeparture: $("phaseDeparture"),
      phaseOutbound: $("phaseOutbound"),
      phaseTurnaround: $("phaseTurnaround"),
      phaseReturn: $("phaseReturn"),
      phaseReunion: $("phaseReunion"),
      hudCoords: $("hudCoords"),
      hudStageName: $("hudStageName"),
      resetCamBtn: $("resetCamBtn"),
      toggleTicksBtn: $("toggleTicksBtn"),
      toggleSimulPlaneBtn: $("toggleSimulPlaneBtn"),
      preset1Btn: $("preset1Btn"),
      preset2Btn: $("preset2Btn"),
      preset3Btn: $("preset3Btn"),
      preset4Btn: $("preset4Btn")
    };

    /* ---------- 7. 3D Spacetime Fabric Canvas Engine (Central Visual) ---------- */
    const fabricCanvas = $("fabricCanvas");
    const fabricCtx = fabricCanvas ? fabricCanvas.getContext("2d") : null;

    const fabricCam = {
      pitch: 0.52,  // radians (~30 deg tilt)
      yaw: -0.38,   // radians (~-22 deg azimuth)
      zoom: 1.0,
      isDragging: false,
      startX: 0,
      startY: 0,
      showTicks: true,
      showSimulPlane: true
    };

    function resizeFabricCanvas() {
      if (!fabricCanvas || !fabricCanvas.parentElement) return;
      const rect = fabricCanvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      fabricCanvas.width = rect.width * dpr;
      fabricCanvas.height = rect.height * dpr;
      fabricCtx.scale(dpr, dpr);
      renderFabric();
    }

    window.addEventListener("resize", resizeFabricCanvas);

    // Mouse / Touch Camera Orbit Controls
    if (fabricCanvas) {
      fabricCanvas.addEventListener("mousedown", (e) => {
        fabricCam.isDragging = true;
        fabricCam.startX = e.clientX;
        fabricCam.startY = e.clientY;
      });

      window.addEventListener("mousemove", (e) => {
        if (!fabricCam.isDragging) return;
        const dx = e.clientX - fabricCam.startX;
        const dy = e.clientY - fabricCam.startY;
        fabricCam.startX = e.clientX;
        fabricCam.startY = e.clientY;
        fabricCam.yaw += dx * 0.007;
        fabricCam.pitch = Math.max(0.12, Math.min(1.45, fabricCam.pitch - dy * 0.007));
        renderFabric();
      });

      window.addEventListener("mouseup", () => {
        fabricCam.isDragging = false;
      });

      fabricCanvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        fabricCam.zoom = Math.max(0.55, Math.min(2.2, fabricCam.zoom - e.deltaY * 0.0012));
        renderFabric();
      }, { passive: false });

      // Touch interactions
      fabricCanvas.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) {
          fabricCam.isDragging = true;
          fabricCam.startX = e.touches[0].clientX;
          fabricCam.startY = e.touches[0].clientY;
        }
      }, { passive: true });

      window.addEventListener("touchmove", (e) => {
        if (!fabricCam.isDragging || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - fabricCam.startX;
        const dy = e.touches[0].clientY - fabricCam.startY;
        fabricCam.startX = e.touches[0].clientX;
        fabricCam.startY = e.touches[0].clientY;
        fabricCam.yaw += dx * 0.007;
        fabricCam.pitch = Math.max(0.12, Math.min(1.45, fabricCam.pitch - dy * 0.007));
        renderFabric();
      }, { passive: true });

      window.addEventListener("touchend", () => {
        fabricCam.isDragging = false;
      });
    }

    if (simUI.resetCamBtn) {
      simUI.resetCamBtn.addEventListener("click", () => {
        fabricCam.pitch = 0.52;
        fabricCam.yaw = -0.38;
        fabricCam.zoom = 1.0;
        renderFabric();
      });
    }

    if (simUI.toggleTicksBtn) {
      simUI.toggleTicksBtn.addEventListener("click", () => {
        fabricCam.showTicks = !fabricCam.showTicks;
        simUI.toggleTicksBtn.classList.toggle("active", fabricCam.showTicks);
        renderFabric();
      });
    }

    if (simUI.toggleSimulPlaneBtn) {
      simUI.toggleSimulPlaneBtn.addEventListener("click", () => {
        fabricCam.showSimulPlane = !fabricCam.showSimulPlane;
        simUI.toggleSimulPlaneBtn.classList.toggle("active", fabricCam.showSimulPlane);
        renderFabric();
      });
    }

    // 3D Spacetime Perspective Projection Function
    function project3D(X, T_coord, Z) {
      const d = Math.max(0.5, (sim.beta * sim.total) / 2);
      const T = Math.max(1, sim.total);

      // Centered world coordinates
      const midX = d / 2;
      const midT = T / 2;
      const scaleX = 260 / Math.max(d, 4);
      const scaleT = 240 / Math.max(T, 10);
      const scaleZ = scaleX;

      const px = (X - midX) * scaleX;
      const py = (T_coord - midT) * scaleT; // T runs upwards!
      const pz = Z * scaleZ;

      // Yaw rotation (azimuth in X-Z plane)
      const cosY = Math.cos(fabricCam.yaw);
      const sinY = Math.sin(fabricCam.yaw);
      const xRot = px * cosY - pz * sinY;
      const zRot = px * sinY + pz * cosY;
      const yRot = py;

      // Pitch rotation (tilt towards viewer)
      const cosP = Math.cos(fabricCam.pitch);
      const sinP = Math.sin(fabricCam.pitch);
      const yCam = yRot * cosP - zRot * sinP;
      const zCam = yRot * sinP + zRot * cosP;
      const xCam = xRot;

      // Perspective transformation
      const dCam = 680;
      const perspective = dCam / (dCam + zCam);

      const rect = fabricCanvas.parentElement.getBoundingClientRect();
      const screenX = rect.width / 2 + xCam * perspective * fabricCam.zoom;
      const screenY = rect.height / 2 - yCam * perspective * fabricCam.zoom;

      return { x: screenX, y: screenY, z: zCam, p: perspective * fabricCam.zoom };
    }

    function renderFabric() {
      if (!fabricCtx || !fabricCanvas) return;
      const rect = fabricCanvas.parentElement.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      fabricCtx.clearRect(0, 0, w, h);

      const d = (sim.beta * sim.total) / 2;
      const T = sim.total;
      const beta = sim.beta;
      const gamma = TwinMath.gamma(beta);
      const halfT = T / 2;
      const tEarth = sim.progress * T;
      const curDist = TwinMath.position(tEarth, T, beta);
      const tShip = TwinMath.travelerTime(tEarth, beta);

      // 1. Draw 3D Spacetime Spatial Grid (The Luminous Fabric at T = 0)
      const gridSpanX = Math.max(6, Math.ceil(d + 2));
      const zSpan = Math.max(4, Math.ceil(d * 0.7 + 2));

      fabricCtx.lineWidth = 1;
      // Grid lines parallel to Z (constant X)
      for (let x = -2; x <= gridSpanX; x += 1) {
        const p1 = project3D(x, 0, -zSpan);
        const p2 = project3D(x, 0, zSpan);
        const isEarthLine = x === 0;
        const isTurnLine = Math.abs(x - d) < 0.2;

        fabricCtx.strokeStyle = isEarthLine
          ? "rgba(0, 240, 255, 0.55)"
          : isTurnLine
          ? "rgba(245, 158, 11, 0.45)"
          : "rgba(59, 130, 246, 0.22)";

        fabricCtx.beginPath();
        fabricCtx.moveTo(p1.x, p1.y);
        fabricCtx.lineTo(p2.x, p2.y);
        fabricCtx.stroke();

        // Distance Labels along X-axis at Z = 0
        if (x >= 0 && x <= d + 1) {
          const pt = project3D(x, 0, 0);
          fabricCtx.fillStyle = isEarthLine ? "#00f0ff" : isTurnLine ? "#f59e0b" : "#8b9ebf";
          fabricCtx.font = "10px monospace";
          fabricCtx.fillText(`${x} ly`, pt.x + 4, pt.y + 12);
        }
      }

      // Grid lines parallel to X (constant Z)
      for (let z = -zSpan; z <= zSpan; z += 1) {
        const p1 = project3D(-2, 0, z);
        const p2 = project3D(gridSpanX, 0, z);
        fabricCtx.strokeStyle = z === 0 ? "rgba(0, 240, 255, 0.35)" : "rgba(31, 58, 102, 0.35)";
        fabricCtx.beginPath();
        fabricCtx.moveTo(p1.x, p1.y);
        fabricCtx.lineTo(p2.x, p2.y);
        fabricCtx.stroke();
      }

      // 2. Upper Spacetime Cap at T = total (Reunion Time Plane)
      const pCap1 = project3D(0, T, -zSpan * 0.5);
      const pCap2 = project3D(d, T, -zSpan * 0.5);
      const pCap3 = project3D(d, T, zSpan * 0.5);
      const pCap4 = project3D(0, T, zSpan * 0.5);

      fabricCtx.strokeStyle = "rgba(59, 130, 246, 0.15)";
      fabricCtx.beginPath();
      fabricCtx.moveTo(pCap1.x, pCap1.y);
      fabricCtx.lineTo(pCap2.x, pCap2.y);
      fabricCtx.lineTo(pCap3.x, pCap3.y);
      fabricCtx.lineTo(pCap4.x, pCap4.y);
      fabricCtx.closePath();
      fabricCtx.stroke();

      // 3. Earth Twin Worldline (Vertical Cyan Beam at X = 0, Z = 0)
      const earthBase = project3D(0, 0, 0);
      const earthTop = project3D(0, T, 0);

      fabricCtx.strokeStyle = "#00f0ff";
      fabricCtx.lineWidth = 3;
      fabricCtx.shadowColor = "#00f0ff";
      fabricCtx.shadowBlur = 10;
      fabricCtx.beginPath();
      fabricCtx.moveTo(earthBase.x, earthBase.y);
      fabricCtx.lineTo(earthTop.x, earthTop.y);
      fabricCtx.stroke();
      fabricCtx.shadowBlur = 0; // reset glow

      // Proper-Time Ticks along Earth Worldline (Every 1 or 2 years)
      if (fabricCam.showTicks) {
        const stepT = T <= 15 ? 1 : T <= 40 ? 2 : 5;
        for (let t = 0; t <= T + 1e-6; t += stepT) {
          const pt = project3D(0, t, 0);
          fabricCtx.fillStyle = "#00f0ff";
          fabricCtx.beginPath();
          fabricCtx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
          fabricCtx.fill();

          if (T <= 25) {
            fabricCtx.font = "9px monospace";
            fabricCtx.fillStyle = "rgba(0, 240, 255, 0.75)";
            fabricCtx.fillText(`${t}y`, pt.x - 24, pt.y + 3);
          }
        }
      }

      // 4. Traveling Twin Outbound Worldline (Amber / Gold from (0,0) to (d, T/2))
      const turnPt = project3D(d, halfT, 0);
      fabricCtx.strokeStyle = "#f59e0b";
      fabricCtx.lineWidth = 3.5;
      fabricCtx.shadowColor = "#f59e0b";
      fabricCtx.shadowBlur = 12;
      fabricCtx.beginPath();
      fabricCtx.moveTo(earthBase.x, earthBase.y);
      fabricCtx.lineTo(turnPt.x, turnPt.y);
      fabricCtx.stroke();

      // 5. Traveling Twin Return Worldline (Emerald Green from (d, T/2) to (0, T) — Distinct Color)
      fabricCtx.strokeStyle = "#10b981";
      fabricCtx.lineWidth = 3.5;
      fabricCtx.shadowColor = "#10b981";
      fabricCtx.shadowBlur = 12;
      fabricCtx.beginPath();
      fabricCtx.moveTo(turnPt.x, turnPt.y);
      fabricCtx.lineTo(earthTop.x, earthTop.y);
      fabricCtx.stroke();
      fabricCtx.shadowBlur = 0;

      // 6. Proper-Time Ticks along Traveler Worldline
      // tau ticks occur at tau_k = 1, 2, 3... corresponding to Earth time t_k = tau_k * gamma
      if (fabricCam.showTicks && beta > 0.05) {
        const tauHalf = TwinMath.travelerTime(halfT, beta);
        const stepTau = tauHalf <= 10 ? 1 : 2;

        // Outbound proper time ticks
        for (let tau = stepTau; tau < tauHalf; tau += stepTau) {
          const tCoord = tau * gamma;
          const xCoord = beta * tCoord;
          const pt = project3D(xCoord, tCoord, 0);
          fabricCtx.fillStyle = "#f59e0b";
          fabricCtx.beginPath();
          fabricCtx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
          fabricCtx.fill();
        }

        // Return proper time ticks
        for (let tau = tauHalf + stepTau; tau < TwinMath.travelerTime(T, beta); tau += stepTau) {
          const dTauFromHalf = tau - tauHalf;
          const tCoord = halfT + dTauFromHalf * gamma;
          const xCoord = beta * (T - tCoord);
          const pt = project3D(xCoord, tCoord, 0);
          fabricCtx.fillStyle = "#10b981";
          fabricCtx.beginPath();
          fabricCtx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
          fabricCtx.fill();
        }
      }

      // 7. Active Journey Wavefront & Path Tracing
      if (sim.progress > 0) {
        fabricCtx.lineWidth = 5;
        if (sim.progress <= 0.5) {
          const currPt = project3D(curDist, tEarth, 0);
          fabricCtx.strokeStyle = "rgba(255, 255, 255, 0.9)";
          fabricCtx.shadowColor = "#f59e0b";
          fabricCtx.shadowBlur = 16;
          fabricCtx.beginPath();
          fabricCtx.moveTo(earthBase.x, earthBase.y);
          fabricCtx.lineTo(currPt.x, currPt.y);
          fabricCtx.stroke();
        } else {
          // Outbound completed, tracing return
          fabricCtx.strokeStyle = "#f59e0b";
          fabricCtx.beginPath();
          fabricCtx.moveTo(earthBase.x, earthBase.y);
          fabricCtx.lineTo(turnPt.x, turnPt.y);
          fabricCtx.stroke();

          const currPt = project3D(curDist, tEarth, 0);
          fabricCtx.strokeStyle = "rgba(255, 255, 255, 0.9)";
          fabricCtx.shadowColor = "#10b981";
          fabricCtx.shadowBlur = 16;
          fabricCtx.beginPath();
          fabricCtx.moveTo(turnPt.x, turnPt.y);
          fabricCtx.lineTo(currPt.x, currPt.y);
          fabricCtx.stroke();
        }
        fabricCtx.shadowBlur = 0;
      }

      // 8. Event Markers: Departure, Turnaround, Reunion
      // Departure Event (t=0, x=0)
      fabricCtx.fillStyle = "#ffffff";
      fabricCtx.beginPath();
      fabricCtx.arc(earthBase.x, earthBase.y, 6, 0, Math.PI * 2);
      fabricCtx.fill();
      fabricCtx.strokeStyle = "#00f0ff";
      fabricCtx.lineWidth = 2;
      fabricCtx.beginPath();
      fabricCtx.arc(earthBase.x, earthBase.y, 11, 0, Math.PI * 2);
      fabricCtx.stroke();

      fabricCtx.font = "bold 11px sans-serif";
      fabricCtx.fillStyle = "#ffffff";
      fabricCtx.fillText("Departure (0y, 0ly)", earthBase.x + 14, earthBase.y + 4);

      // Turnaround Event (t=T/2, x=d)
      fabricCtx.fillStyle = "#f59e0b";
      fabricCtx.beginPath();
      fabricCtx.arc(turnPt.x, turnPt.y, 7, 0, Math.PI * 2);
      fabricCtx.fill();
      fabricCtx.strokeStyle = "#ffffff";
      fabricCtx.lineWidth = 1.5;
      fabricCtx.stroke();

      fabricCtx.font = "bold 11px sans-serif";
      fabricCtx.fillStyle = "#f59e0b";
      fabricCtx.fillText(`Turnaround (${halfT.toFixed(1)}y, ${d.toFixed(1)}ly)`, turnPt.x + 14, turnPt.y + 4);

      // Reunion Event (t=T, x=0)
      fabricCtx.fillStyle = "#10b981";
      fabricCtx.beginPath();
      fabricCtx.arc(earthTop.x, earthTop.y, 7, 0, Math.PI * 2);
      fabricCtx.fill();
      fabricCtx.strokeStyle = "#00f0ff";
      fabricCtx.lineWidth = 2;
      fabricCtx.stroke();

      fabricCtx.font = "bold 11px sans-serif";
      fabricCtx.fillStyle = "#10b981";
      fabricCtx.fillText(`Reunion (${T.toFixed(1)}y, 0ly)`, earthTop.x + 14, earthTop.y + 4);

      // 9. Traveler Moving Coordinate Simultaneity Slice
      if (fabricCam.showSimulPlane && beta > 0.05 && sim.progress > 0 && sim.progress < 1) {
        // Plane passing through current spacecraft position (curDist, tEarth)
        // In Earth coordinates, line of simultaneity: t - tEarth = slope * (x - curDist)
        // where slope = beta during outbound, and -beta during return!
        const slope = sim.progress <= 0.5 ? beta : -beta;
        const xLeft = 0; // Earth worldline intercept
        const tAtEarth = tEarth - slope * curDist;
        const xRight = d + 2;
        const tAtRight = tEarth + slope * (xRight - curDist);

        const pSimEarth = project3D(xLeft, tAtEarth, 0);
        const pSimCraft = project3D(curDist, tEarth, 0);
        const pSimRight = project3D(xRight, tAtRight, 0);

        fabricCtx.strokeStyle = "rgba(16, 185, 129, 0.75)";
        fabricCtx.lineWidth = 2;
        fabricCtx.setLineDash([4, 4]);
        fabricCtx.beginPath();
        fabricCtx.moveTo(pSimEarth.x, pSimEarth.y);
        fabricCtx.lineTo(pSimRight.x, pSimRight.y);
        fabricCtx.stroke();
        fabricCtx.setLineDash([]);

        // Highlight simultaneity intercept on Earth
        fabricCtx.fillStyle = "#10b981";
        fabricCtx.beginPath();
        fabricCtx.arc(pSimEarth.x, pSimEarth.y, 4, 0, Math.PI * 2);
        fabricCtx.fill();
      }

      // 10. Earth Baseline Station Model (At (0, tEarth, 0))
      const pEarthNow = project3D(0, tEarth, 0);
      fabricCtx.fillStyle = "#2563eb";
      fabricCtx.beginPath();
      fabricCtx.arc(pEarthNow.x, pEarthNow.y, 8, 0, Math.PI * 2);
      fabricCtx.fill();
      fabricCtx.strokeStyle = "#00f0ff";
      fabricCtx.lineWidth = 2;
      fabricCtx.stroke();

      // 11. Relativistic Spacecraft Model (At (curDist, tEarth, 0))
      const pShipNow = project3D(curDist, tEarth, 0);
      const isReturning = sim.progress > 0.5 && beta > 0;
      const craftHeading = isReturning ? -1 : 1;

      // Draw futuristic craft shuttle
      fabricCtx.save();
      fabricCtx.translate(pShipNow.x, pShipNow.y);
      fabricCtx.scale(craftHeading, 1);

      // Engine Thruster Exhaust
      fabricCtx.fillStyle = "#f59e0b";
      fabricCtx.shadowColor = "#f59e0b";
      fabricCtx.shadowBlur = 10;
      fabricCtx.beginPath();
      fabricCtx.moveTo(-16, -3);
      fabricCtx.lineTo(-26, 0);
      fabricCtx.lineTo(-16, 3);
      fabricCtx.closePath();
      fabricCtx.fill();

      // Hull
      fabricCtx.fillStyle = "#ffffff";
      fabricCtx.shadowBlur = 0;
      fabricCtx.beginPath();
      fabricCtx.moveTo(14, 0);
      fabricCtx.lineTo(-12, -7);
      fabricCtx.lineTo(-6, 0);
      fabricCtx.lineTo(-12, 7);
      fabricCtx.closePath();
      fabricCtx.fill();

      // Core cockpit
      fabricCtx.fillStyle = isReturning ? "#10b981" : "#f59e0b";
      fabricCtx.beginPath();
      fabricCtx.arc(0, 0, 2.5, 0, Math.PI * 2);
      fabricCtx.fill();

      fabricCtx.restore();

      // Floating Clock Labels above Stations in Spacetime
      fabricCtx.font = "bold 11px monospace";
      fabricCtx.fillStyle = "#00f0ff";
      fabricCtx.fillText(`t=${tEarth.toFixed(2)}y`, pEarthNow.x - 22, pEarthNow.y - 14);

      fabricCtx.fillStyle = isReturning ? "#10b981" : "#f59e0b";
      fabricCtx.fillText(`tau=${tShip.toFixed(2)}y`, pShipNow.x - 24, pShipNow.y - 16);
    }

    /* ---------- 8. Synchronized Simulation Engine Updates ---------- */
    function updateSimulationUI() {
      const tEarth = sim.progress * sim.total;
      const tShip = TwinMath.travelerTime(tEarth, sim.beta);
      const diff = tEarth - tShip;
      const curDist = TwinMath.position(tEarth, sim.total, sim.beta);

      // Realtime Clocks
      if (simUI.outEarth) simUI.outEarth.textContent = fmtYears(tEarth);
      if (simUI.outShip) simUI.outShip.textContent = fmtYears(tShip);
      if (simUI.outDiff) simUI.outDiff.textContent = fmtYears(diff);

      // Phase Indicators
      const p = sim.progress;
      const setPhase = (el, active) => el && el.classList.toggle("active", active);
      setPhase(simUI.phaseDeparture, p === 0);
      setPhase(simUI.phaseOutbound, p > 0 && p < 0.48);
      setPhase(simUI.phaseTurnaround, p >= 0.48 && p <= 0.52);
      setPhase(simUI.phaseReturn, p > 0.52 && p < 1);
      setPhase(simUI.phaseReunion, p >= 1);

      // Fabric HUD Badges
      if (simUI.hudCoords) {
        simUI.hudCoords.textContent = `x = ${curDist.toFixed(2)} ly, t = ${tEarth.toFixed(2)} y`;
      }
      if (simUI.hudStageName) {
        if (p === 0) simUI.hudStageName.textContent = `Departure (t = 0.00 y)`;
        else if (p < 0.48) simUI.hudStageName.textContent = `Outbound Flight (v = +${sim.beta.toFixed(2)}c)`;
        else if (p <= 0.52) simUI.hudStageName.textContent = `Turnaround Event (Inertial Frame Shift)`;
        else if (p < 1) simUI.hudStageName.textContent = `Return Flight (v = -${sim.beta.toFixed(2)}c)`;
        else simUI.hudStageName.textContent = `Reunion Event (Local Comparison)`;
      }

      // Render the central 3D Spacetime Fabric & 2D Spacetime Diagram
      renderFabric();
      updateDiagramMarkers();
    }

    function updateSimulationFacts() {
      const fullTraveler = TwinMath.travelerTime(sim.total, sim.beta);
      const fullDiff = sim.total - fullTraveler;
      const gammaVal = TwinMath.gamma(sim.beta);
      const maxDist = TwinMath.maxDistance(sim.total, sim.beta);
      const turnEv = TwinMath.turnaroundEvent(sim.total, sim.beta);
      const reunionEv = TwinMath.reunionEvent(sim.total);

      if (simUI.betaBadge) simUI.betaBadge.textContent = `\u03B2 = ${sim.beta.toFixed(2)}`;
      if (simUI.distBadge) simUI.distBadge.textContent = `d = ${maxDist.toFixed(2)} ly`;
      if (simUI.timeBadge) simUI.timeBadge.textContent = `T = ${sim.total.toFixed(1)} yrs`;

      if (simUI.betaHint) {
        const kms = Math.round(sim.beta * 299792.458);
        simUI.betaHint.textContent = `v = ${sim.beta.toFixed(2)}c (${kms.toLocaleString()} km/s)`;
      }

      if (simUI.outGamma) simUI.outGamma.textContent = Number.isFinite(gammaVal) ? gammaVal.toFixed(3) : "\u221E";
      if (simUI.outDist) simUI.outDist.textContent = `${maxDist.toFixed(2)} light-years`;
      if (simUI.outTurnEvent) simUI.outTurnEvent.textContent = `(${turnEv.t.toFixed(1)} y, ${turnEv.x.toFixed(1)} ly)`;
      if (simUI.outReunionEvent) simUI.outReunionEvent.textContent = `(${reunionEv.t.toFixed(1)} y, ${reunionEv.x.toFixed(1)} ly)`;

      if (simUI.outFinal) {
        if (sim.progress >= 1) {
          simUI.outFinal.textContent = `Reunion Complete: Earth ${sim.total.toFixed(2)} y, Traveler ${fullTraveler.toFixed(2)} y (\u0394t = ${fullDiff.toFixed(2)} y)`;
        } else {
          simUI.outFinal.textContent = `Projected Outcome: Earth ${sim.total.toFixed(2)} y, Traveler ${fullTraveler.toFixed(2)} y (\u0394t = ${fullDiff.toFixed(2)} y)`;
        }
      }
    }

    function setSimulationButtons() {
      if (simUI.playBtn) {
        simUI.playBtn.disabled = sim.playing;
        simUI.playBtn.textContent = sim.progress > 0 && sim.progress < 1 ? "Resume" : "Play";
      }
      if (simUI.pauseBtn) {
        simUI.pauseBtn.disabled = !sim.playing;
      }
    }

    function showSimError(msg, inputEl) {
      if (simUI.simError) simUI.simError.textContent = msg || "";
      [simUI.betaNum, simUI.distNum, simUI.timeNum].forEach((inp) => inp && inp.classList.remove("invalid"));
      if (msg && inputEl) inputEl.classList.add("invalid");
    }

    function applySimulationParameters() {
      updateSimulationFacts();
      renderSpacetimeDiagram();
      updateSimulationUI();
    }

    function setBeta(val) {
      sim.beta = val;
      if (simUI.betaRange) simUI.betaRange.value = val;
      if (simUI.betaNum && document.activeElement !== simUI.betaNum) simUI.betaNum.value = val;

      // Update distance slider to reflect new beta
      const d = TwinMath.maxDistance(sim.total, sim.beta);
      if (simUI.distRange) simUI.distRange.value = d;
      if (simUI.distNum && document.activeElement !== simUI.distNum) simUI.distNum.value = d.toFixed(2);

      updatePresetButtons();
      applySimulationParameters();
    }

    function setDistance(dist) {
      if (sim.beta > 0) {
        sim.total = TwinMath.totalTimeFromDistance(dist, sim.beta);
        if (simUI.timeRange) simUI.timeRange.value = sim.total;
        if (simUI.timeNum && document.activeElement !== simUI.timeNum) simUI.timeNum.value = sim.total.toFixed(1);
      }
      if (simUI.distRange) simUI.distRange.value = dist;
      if (simUI.distNum && document.activeElement !== simUI.distNum) simUI.distNum.value = dist;

      updatePresetButtons();
      applySimulationParameters();
    }

    function setTotalTime(val) {
      sim.total = val;
      if (simUI.timeRange) simUI.timeRange.value = val;
      if (simUI.timeNum && document.activeElement !== simUI.timeNum) simUI.timeNum.value = val;

      const d = TwinMath.maxDistance(sim.total, sim.beta);
      if (simUI.distRange) simUI.distRange.value = d;
      if (simUI.distNum && document.activeElement !== simUI.distNum) simUI.distNum.value = d.toFixed(2);

      updatePresetButtons();
      applySimulationParameters();
    }

    function setPreset(beta, dist) {
      showSimError("");
      sim.beta = beta;
      sim.total = TwinMath.totalTimeFromDistance(dist, beta);

      if (simUI.betaRange) simUI.betaRange.value = beta;
      if (simUI.betaNum) simUI.betaNum.value = beta;
      if (simUI.distRange) simUI.distRange.value = dist;
      if (simUI.distNum) simUI.distNum.value = dist;
      if (simUI.timeRange) simUI.timeRange.value = sim.total;
      if (simUI.timeNum) simUI.timeNum.value = sim.total;

      updatePresetButtons();
      applySimulationParameters();
    }

    function updatePresetButtons() {
      const presets = [
        { btn: simUI.preset1Btn, b: 0.40, d: 4.0 },
        { btn: simUI.preset2Btn, b: 0.60, d: 3.0 },
        { btn: simUI.preset3Btn, b: 0.80, d: 4.0 },
        { btn: simUI.preset4Btn, b: 0.99, d: 4.95 }
      ];
      const curD = TwinMath.maxDistance(sim.total, sim.beta);
      presets.forEach(({ btn, b, d }) => {
        if (!btn) return;
        const isActive = Math.abs(sim.beta - b) < 0.015 && Math.abs(curD - d) < 0.15;
        btn.classList.toggle("active", isActive);
      });
    }

    // Input Listeners
    if (simUI.betaRange) {
      simUI.betaRange.addEventListener("input", () => {
        showSimError("");
        setBeta(Number(simUI.betaRange.value));
      });
    }

    if (simUI.betaNum) {
      simUI.betaNum.addEventListener("input", () => {
        const res = TwinMath.validateBeta(simUI.betaNum.value);
        if (res.ok) {
          showSimError("");
          setBeta(res.value);
        } else {
          showSimError(res.message, simUI.betaNum);
        }
      });
      simUI.betaNum.addEventListener("change", () => {
        const res = TwinMath.validateBeta(simUI.betaNum.value);
        if (!res.ok) {
          simUI.betaNum.value = sim.beta;
          showSimError("");
        }
      });
    }

    if (simUI.distRange) {
      simUI.distRange.addEventListener("input", () => {
        showSimError("");
        setDistance(Number(simUI.distRange.value));
      });
    }

    if (simUI.distNum) {
      simUI.distNum.addEventListener("input", () => {
        const res = TwinMath.validateDistance(simUI.distNum.value);
        if (res.ok) {
          showSimError("");
          setDistance(res.value);
        } else {
          showSimError(res.message, simUI.distNum);
        }
      });
      simUI.distNum.addEventListener("change", () => {
        const res = TwinMath.validateDistance(simUI.distNum.value);
        if (!res.ok) {
          simUI.distNum.value = TwinMath.maxDistance(sim.total, sim.beta).toFixed(2);
          showSimError("");
        }
      });
    }

    if (simUI.timeRange) {
      simUI.timeRange.addEventListener("input", () => {
        showSimError("");
        setTotalTime(Number(simUI.timeRange.value));
      });
    }

    if (simUI.timeNum) {
      simUI.timeNum.addEventListener("input", () => {
        const res = TwinMath.validateTime(simUI.timeNum.value);
        if (res.ok) {
          showSimError("");
          setTotalTime(res.value);
        } else {
          showSimError(res.message, simUI.timeNum);
        }
      });
      simUI.timeNum.addEventListener("change", () => {
        const res = TwinMath.validateTime(simUI.timeNum.value);
        if (!res.ok) {
          simUI.timeNum.value = sim.total;
          showSimError("");
        }
      });
    }

    // Presets Click Bindings
    if (simUI.preset1Btn) simUI.preset1Btn.addEventListener("click", () => setPreset(0.40, 4.0));
    if (simUI.preset2Btn) simUI.preset2Btn.addEventListener("click", () => setPreset(0.60, 3.0));
    if (simUI.preset3Btn) simUI.preset3Btn.addEventListener("click", () => setPreset(0.80, 4.0));
    if (simUI.preset4Btn) simUI.preset4Btn.addEventListener("click", () => setPreset(0.99, 4.95));

    if (simUI.speedSelect) {
      simUI.speedSelect.addEventListener("change", () => {
        const val = Number(simUI.speedSelect.value);
        sim.speed = Number.isFinite(val) && val > 0 ? val : 1.0;
      });
    }

    // Single rAF Simulation Animation Loop
    function simFrame(timestamp) {
      if (!sim.playing) return;
      const dt = Math.min((timestamp - sim.lastTimestamp) / 1000, 0.1);
      sim.lastTimestamp = timestamp;

      sim.progress = Math.min(1, sim.progress + (dt * sim.speed) / BASE_SIM_SECONDS);
      updateSimulationUI();

      if (sim.progress >= 1) {
        sim.playing = false;
        setSimulationButtons();
        updateSimulationFacts();
        return;
      }
      requestAnimationFrame(simFrame);
    }

    if (simUI.playBtn) {
      simUI.playBtn.addEventListener("click", () => {
        if (sim.playing) return;
        if (sim.progress >= 1) sim.progress = 0;
        sim.playing = true;
        sim.lastTimestamp = performance.now();
        setSimulationButtons();
        requestAnimationFrame(simFrame);
      });
    }

    if (simUI.pauseBtn) {
      simUI.pauseBtn.addEventListener("click", () => {
        sim.playing = false;
        setSimulationButtons();
      });
    }

    if (simUI.resetBtn) {
      simUI.resetBtn.addEventListener("click", () => {
        sim.playing = false;
        sim.progress = 0;
        showSimError("");
        setSimulationButtons();
        updateSimulationUI();
        updateSimulationFacts();
      });
    }

    if (simUI.replayBtn) {
      simUI.replayBtn.addEventListener("click", () => {
        sim.progress = 0;
        sim.playing = true;
        sim.lastTimestamp = performance.now();
        setSimulationButtons();
        requestAnimationFrame(simFrame);
      });
    }

    /* ---------- 9. Minkowski Spacetime 2D Diagram (Section 4) ---------- */
    const DIAGRAM_CONFIG = { left: 90, top: 40, size: 400 };

    function calculateStep(range, targetTicks) {
      const raw = range / targetTicks;
      const power = Math.pow(10, Math.floor(Math.log10(raw)));
      const frac = raw / power;
      const stepVal = frac < 1.5 ? 1 : frac < 3.5 ? 2 : frac < 7.5 ? 5 : 10;
      return stepVal * power;
    }

    function toDiagramX(x, totalTime) {
      return DIAGRAM_CONFIG.left + ((x + totalTime / 2) * DIAGRAM_CONFIG.size) / totalTime;
    }

    function toDiagramY(t, totalTime) {
      return DIAGRAM_CONFIG.top + DIAGRAM_CONFIG.size - (t * DIAGRAM_CONFIG.size) / totalTime;
    }

    let showSimultaneity = true;
    const toggleSimul = $("toggleSimultaneity");
    if (toggleSimul) {
      toggleSimul.addEventListener("change", () => {
        showSimultaneity = toggleSimul.checked;
        renderSpacetimeDiagram();
      });
    }

    function renderSpacetimeDiagram() {
      const svg = $("diagramSvg");
      if (!svg) return;

      const T = sim.total;
      const beta = sim.beta;
      const halfT = T / 2;
      const xTurn = TwinMath.maxDistance(T, beta);
      const tau = TwinMath.travelerTime(T, beta);
      const step = calculateStep(T, 5);

      const bottomY = DIAGRAM_CONFIG.top + DIAGRAM_CONFIG.size;
      const rightX = DIAGRAM_CONFIG.left + DIAGRAM_CONFIG.size;

      let html = "";

      // Time Grid (Horizontal lines)
      for (let t = 0; t <= T + 1e-9; t += step) {
        const y = toDiagramY(t, T);
        html += `<line x1="${DIAGRAM_CONFIG.left}" y1="${y}" x2="${rightX}" y2="${y}" stroke="#1f3a66" stroke-opacity="0.45" stroke-width="1"/>`;
        html += `<text x="${DIAGRAM_CONFIG.left - 12}" y="${y + 4}" text-anchor="end" font-size="12" fill="#8b9ebf" font-family="var(--font-mono)">${t.toFixed(1)}</text>`;
      }

      // Space Grid (Vertical lines)
      const maxK = Math.floor(halfT / step + 1e-9);
      for (let k = -maxK; k <= maxK; k++) {
        const xv = k * step;
        const x = toDiagramX(xv, T);
        html += `<line x1="${x}" y1="${DIAGRAM_CONFIG.top}" x2="${x}" y2="${bottomY}" stroke="#1f3a66" stroke-opacity="0.45" stroke-width="1"/>`;
        html += `<text x="${x}" y="${bottomY + 20}" text-anchor="middle" font-size="12" fill="#8b9ebf" font-family="var(--font-mono)">${xv.toFixed(1)}</text>`;
      }

      // Frame Boundary & Axis Labels
      html += `<rect x="${DIAGRAM_CONFIG.left}" y="${DIAGRAM_CONFIG.top}" width="${DIAGRAM_CONFIG.size}" height="${DIAGRAM_CONFIG.size}" fill="none" stroke="#2d5591" stroke-width="1.5"/>`;
      html += `<text x="${DIAGRAM_CONFIG.left + DIAGRAM_CONFIG.size / 2}" y="${bottomY + 48}" text-anchor="middle" font-size="13" font-weight="600" fill="#f0f6fc">Position x in Earth Frame (light-years)</text>`;
      html += `<text transform="translate(24 ${DIAGRAM_CONFIG.top + DIAGRAM_CONFIG.size / 2}) rotate(-90)" text-anchor="middle" font-size="13" font-weight="600" fill="#f0f6fc">Time t in Earth Frame (years)</text>`;

      // Light Cone (45-degree rays from departure)
      html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(halfT, T)}" y2="${toDiagramY(halfT, T)}" stroke="#93abd0" stroke-dasharray="4 5" stroke-width="1.5"/>`;
      html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(-halfT, T)}" y2="${toDiagramY(halfT, T)}" stroke="#93abd0" stroke-dasharray="4 5" stroke-width="1.5"/>`;
      html += `<text x="${toDiagramX(-halfT * 0.5, T) - 8}" y="${toDiagramY(halfT * 0.5, T) - 8}" text-anchor="end" font-size="11" fill="#93abd0">Light Ray (c = 1)</text>`;

      // Earth Twin Worldline (Vertical Cyan Line at x = 0)
      html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(0, T)}" y2="${toDiagramY(T, T)}" stroke="#00f0ff" stroke-width="3.5"/>`;

      // Traveler Worldline (Outbound: Amber, Return: Emerald Green)
      html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(xTurn, T)}" y2="${toDiagramY(halfT, T)}" stroke="#f59e0b" stroke-width="3.5"/>`;
      html += `<line x1="${toDiagramX(xTurn, T)}" y1="${toDiagramY(halfT, T)}" x2="${toDiagramX(0, T)}" y2="${toDiagramY(T, T)}" stroke="#10b981" stroke-width="3.5"/>`;

      // Traveler Moving Coordinate Lines of Simultaneity
      if (showSimultaneity && beta > 0.05) {
        const numLines = 4;
        for (let i = 1; i <= numLines; i++) {
          const tOut = (halfT / (numLines + 1)) * i;
          const xOut = beta * tOut;
          const yOut = toDiagramY(tOut, T);
          const xOutPx = toDiagramX(xOut, T);
          const tAtEarth = tOut - beta * xOut;
          const yAtEarth = toDiagramY(tAtEarth, T);
          const xAtEarthPx = toDiagramX(0, T);

          html += `<line x1="${xAtEarthPx}" y1="${yAtEarth}" x2="${xOutPx + 30}" y2="${yOut - 30 * beta}" stroke="#10b981" stroke-width="1" stroke-dasharray="3 4" opacity="0.7"/>`;

          const tRet = halfT + (halfT / (numLines + 1)) * i;
          const xRet = beta * (T - tRet);
          const yRet = toDiagramY(tRet, T);
          const xRetPx = toDiagramX(xRet, T);
          const tAtEarthRet = tRet + beta * xRet;
          const yAtEarthRet = toDiagramY(tAtEarthRet, T);

          html += `<line x1="${xAtEarthPx}" y1="${yAtEarthRet}" x2="${xRetPx + 30}" y2="${yRet + 30 * beta}" stroke="#10b981" stroke-width="1" stroke-dasharray="3 4" opacity="0.7"/>`;
        }
      }

      // Event Markers: Departure, Turnaround, Reunion
      html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(0, T)}" r="5.5" fill="#ffffff" stroke="#00f0ff" stroke-width="2"/>`;
      html += `<text x="${toDiagramX(0, T) + 12}" y="${toDiagramY(0, T) - 6}" font-size="12" fill="#ffffff" font-weight="600">Departure (0, 0)</text>`;

      html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(T, T)}" r="5.5" fill="#ffffff" stroke="#10b981" stroke-width="2"/>`;
      html += `<text x="${toDiagramX(0, T) + 12}" y="${toDiagramY(T, T) + 16}" font-size="12" fill="#ffffff" font-weight="600">Reunion (0, T)</text>`;

      html += `<circle cx="${toDiagramX(xTurn, T)}" cy="${toDiagramY(halfT, T)}" r="6.5" fill="#f59e0b" stroke="#ffffff" stroke-width="1.5"/>`;
      const labelRight = xTurn < halfT * 0.45;
      html += `<text x="${toDiagramX(xTurn, T) + (labelRight ? 14 : -14)}" y="${toDiagramY(halfT, T) + 4}" text-anchor="${labelRight ? "start" : "end"}" font-size="12" fill="#f59e0b" font-weight="600">Turnaround (${xTurn.toFixed(1)} ly, ${halfT.toFixed(1)} y)</text>`;

      // Synchronized Live Simulation Markers
      html += `<line id="dSimulNow" x1="${DIAGRAM_CONFIG.left}" y1="${bottomY}" x2="${rightX}" y2="${bottomY}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 4" opacity="0.8"/>`;
      html += `<circle id="dMarkerEarth" cx="${toDiagramX(0, T)}" cy="${bottomY}" r="6.5" fill="#00f0ff" stroke="#030712" stroke-width="2"/>`;
      html += `<circle id="dMarkerShip" cx="${toDiagramX(0, T)}" cy="${bottomY}" r="6.5" fill="#f59e0b" stroke="#030712" stroke-width="2"/>`;

      svg.innerHTML = html;
      updateDiagramMarkers();
    }

    function updateDiagramMarkers() {
      const dNow = $("dSimulNow");
      const dEarth = $("dMarkerEarth");
      const dShip = $("dMarkerShip");
      if (!dNow || !dEarth || !dShip) return;

      const T = sim.total;
      const t = sim.progress * T;
      const y = toDiagramY(t, T);
      const x = toDiagramX(TwinMath.position(t, T, sim.beta), T);

      dNow.setAttribute("y1", y);
      dNow.setAttribute("y2", y);
      dEarth.setAttribute("cy", y);
      dShip.setAttribute("cx", x);
      dShip.setAttribute("cy", y);
      dShip.setAttribute("fill", sim.progress <= 0.5 ? "#f59e0b" : "#10b981");
    }

    /* ---------- 10. Ten-Stage Project Roadmap (Preserved) ---------- */
    const ROADMAP_STATUSES = ["Not Started", "In Progress", "Completed"];
    const ROADMAP_STAGES = [
      { title: "Understand the Twin Paradox", desc: "Master the relativistic principles, inertial reference frames, and explain why the traveling twin returns younger." },
      { title: "Study the physics and equations", desc: "Derive time dilation, Lorentz factor gamma, spacetime invariants, and proper time integral tau = int sqrt(1 - v^2/c^2) dt." },
      { title: "Design the physical model", desc: "Draft engineering schematics for the mechanical moving coordinate-system fabric demonstrating turnaround and return." },
      { title: "Select materials and components", desc: "Source motorized rollers, flexible grid fabric, microcontroller, position encoders, and structural aluminum frame." },
      { title: "Build the mechanical structure", desc: "Assemble the rigid chassis, guide rails, roller bearings, and tensioned fabric grid with strict precision." },
      { title: "Implement movement and controls", desc: "Program stepper motor drivers, outbound acceleration profiles, turnaround deceleration, and return travel." },
      { title: "Create the spacetime visualization", desc: "Design the digital Minkowski coordinate graph, simultaneity angle indicator, and synchronize with physical motion." },
      { title: "Test the physical model", desc: "Execute repeated mechanical stress trials, verify motor synchronization, eliminate belt slip, and document safety." },
      { title: "Validate the calculations", desc: "Perform mathematical unit testing against established theoretical benchmarks and experimental relativistic data." },
      { title: "Prepare the final demonstration", desc: "Author comprehensive laboratory report, finalize visual presentation slides, and rehearse academic defense." }
    ];

    let roadmapStatuses = (function loadRoadmapData() {
      const saved = store.get(KEYS.roadmap, []);
      return ROADMAP_STAGES.map((_, i) =>
        Array.isArray(saved) && ROADMAP_STATUSES.includes(saved[i]) ? saved[i] : ROADMAP_STATUSES[0]
      );
    })();

    function renderRoadmap() {
      const list = $("roadmapList");
      if (!list) return;
      list.innerHTML = "";

      ROADMAP_STAGES.forEach((stage, i) => {
        const li = document.createElement("li");
        li.className = "stage-item";
        li.dataset.status = roadmapStatuses[i];

        const num = document.createElement("div");
        num.className = "stage-num";
        num.textContent = i + 1;
        num.setAttribute("aria-label", `Stage ${i + 1}`);

        const content = document.createElement("div");
        content.className = "stage-content";
        const h3 = document.createElement("h3");
        h3.textContent = stage.title;
        const p = document.createElement("p");
        p.textContent = stage.desc;
        content.append(h3, p);

        const selectWrap = document.createElement("div");
        selectWrap.className = "stage-select";
        const select = document.createElement("select");
        select.id = `status-stage-${i}`;
        select.setAttribute("aria-label", `Status for stage ${i + 1}: ${stage.title}`);

        ROADMAP_STATUSES.forEach((statusName) => {
          const opt = document.createElement("option");
          opt.value = statusName;
          opt.textContent = statusName;
          if (statusName === roadmapStatuses[i]) opt.selected = true;
          select.appendChild(opt);
        });

        select.addEventListener("change", () => {
          roadmapStatuses[i] = select.value;
          li.dataset.status = select.value;
          store.set(KEYS.roadmap, roadmapStatuses);
          updateRoadmapProgress();
        });

        selectWrap.appendChild(select);
        li.append(num, content, selectWrap);
        list.appendChild(li);
      });

      updateRoadmapProgress();
    }

    function updateRoadmapProgress() {
      const completedCount = roadmapStatuses.filter((s) => s === "Completed").length;
      const inProgressCount = roadmapStatuses.filter((s) => s === "In Progress").length;
      const percent = Math.round((completedCount / ROADMAP_STAGES.length) * 100);

      const textEl = $("progressText");
      const pctEl = $("progressPercent");
      const fillEl = $("progressFill");
      const barEl = $("progressBar");

      if (textEl) {
        textEl.textContent = `${completedCount} of ${ROADMAP_STAGES.length} stages completed` +
          (inProgressCount ? ` (${inProgressCount} in progress)` : "");
      }
      if (pctEl) pctEl.textContent = `${percent}%`;
      if (fillEl) fillEl.style.width = `${percent}%`;
      if (barEl) barEl.setAttribute("aria-valuenow", completedCount);
    }

    const resetRoadmapBtn = $("resetRoadmap");
    if (resetRoadmapBtn) {
      resetRoadmapBtn.addEventListener("click", () => {
        if (window.confirm("Reset all 10 roadmap stages to 'Not Started'?")) {
          roadmapStatuses = ROADMAP_STAGES.map(() => ROADMAP_STATUSES[0]);
          store.set(KEYS.roadmap, roadmapStatuses);
          renderRoadmap();
        }
      });
    }

    renderRoadmap();

    /* ---------- 11. Engineering Notes Journal (Preserved) ---------- */
    const NOTE_CATEGORIES = [
      { key: "ideas", label: "Project Ideas & Theoretical Concepts", hint: "Core conceptual insights, physical analogies, and research goals..." },
      { key: "components", label: "Required Hardware & Electronics", hint: "Motors, rollers, fabric weave, microcontrollers, wiring, frame materials..." },
      { key: "budget", label: "Budget & Sourcing Estimates", hint: "Component quotations, procurement links, vendor costs, and project spending..." },
      { key: "problems", label: "Encountered Technical Challenges", hint: "Mechanical friction, sensor drift, timing discrepancies, calibration issues..." },
      { key: "solutions", label: "Engineered Solutions & Fixes", hint: "Hardware adaptations, code revisions, calibration routines that resolved bugs..." },
      { key: "next", label: "Next Action Items & Presentation Prep", hint: "Upcoming testing sessions, slide drafts, presentation rehearsal milestones..." }
    ];

    let userNotes = (function loadNotesData() {
      const saved = store.get(KEYS.notes, {});
      const result = {};
      NOTE_CATEGORIES.forEach((cat) => {
        result[cat.key] = saved && typeof saved[cat.key] === "string" ? saved[cat.key] : "";
      });
      return result;
    })();

    const noteStatusEl = $("noteStatus");
    let noteDebounceTimer = null;

    function persistNotes() {
      if (store.set(KEYS.notes, userNotes)) {
        if (noteStatusEl) {
          const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          noteStatusEl.textContent = `All notes saved automatically at ${timeStr}.`;
        }
      } else {
        if (noteStatusEl) noteStatusEl.textContent = "Storage error: could not save notes to browser.";
      }
    }

    (function initNotesUI() {
      const grid = $("notesGrid");
      if (!grid) return;
      grid.innerHTML = "";

      NOTE_CATEGORIES.forEach((cat) => {
        const card = document.createElement("div");
        card.className = "panel note-card";

        const label = document.createElement("label");
        label.htmlFor = `note-field-${cat.key}`;
        label.textContent = cat.label;

        const textarea = document.createElement("textarea");
        textarea.id = `note-field-${cat.key}`;
        textarea.placeholder = cat.hint;
        textarea.value = userNotes[cat.key];

        textarea.addEventListener("input", () => {
          userNotes[cat.key] = textarea.value;
          if (noteStatusEl) noteStatusEl.textContent = "Saving changes...";
          clearTimeout(noteDebounceTimer);
          noteDebounceTimer = setTimeout(persistNotes, 350);
        });

        card.append(label, textarea);
        grid.appendChild(card);
      });

      if (NOTE_CATEGORIES.some((cat) => userNotes[cat.key])) {
        if (noteStatusEl) noteStatusEl.textContent = "Loaded your existing saved notes.";
      }

      window.addEventListener("beforeunload", () => {
        if (noteDebounceTimer) {
          clearTimeout(noteDebounceTimer);
          store.set(KEYS.notes, userNotes);
        }
      });
    })();

    const clearNotesBtn = $("clearNotes");
    const clearModal = $("clearModal");
    const cancelClearBtn = $("cancelClearModal");
    const confirmClearBtn = $("confirmClearModal");

    if (clearNotesBtn && clearModal) {
      clearNotesBtn.addEventListener("click", () => clearModal.classList.add("open"));
    }
    if (cancelClearBtn && clearModal) {
      cancelClearBtn.addEventListener("click", () => clearModal.classList.remove("open"));
    }
    if (confirmClearBtn && clearModal) {
      confirmClearBtn.addEventListener("click", () => {
        NOTE_CATEGORIES.forEach((cat) => {
          userNotes[cat.key] = "";
          const el = $(`note-field-${cat.key}`);
          if (el) el.value = "";
        });
        clearTimeout(noteDebounceTimer);
        persistNotes();
        clearModal.classList.remove("open");
        if (noteStatusEl) noteStatusEl.textContent = "All notes have been cleared.";
      });
    }

    /* ---------- 12. Startup Initialization ---------- */
    resizeFabricCanvas();
    updatePresetButtons();
    applySimulationParameters();
    setSimulationButtons();
  });
}
