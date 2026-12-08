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
  MAX_DIST: 49.5,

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

  /* Age difference between twins: Delta tau = earthTime - travelerTime */
  ageDifference(earthTime, beta) {
    return earthTime - TwinMath.travelerTime(earthTime, beta);
  },

  /* Position from Earth (light-years) at Earth-frame coordinate time t (years) */
  position(t, totalTime, beta) {
    if (totalTime <= 0 || beta <= 0) return 0;
    const half = totalTime / 2;
    return t <= half ? beta * t : beta * (totalTime - t);
  },

  /* Max turnaround distance from Earth (light-years): D = beta * totalTime / 2 */
  maxDistance(totalTime, beta) {
    if (totalTime <= 0 || beta <= 0) return 0;
    return (beta * totalTime) / 2;
  },

  /* Calculate Earth-frame journey duration from turnaround distance D and beta:
     T = 2 * D / beta. Safely returns 0 if beta <= 0 (no division by zero). */
  totalTimeFromDistance(distance, beta) {
    if (beta <= 0 || distance <= 0) return 0;
    return (2 * distance) / beta;
  },

  /* Lorentz transformation into Outbound Traveler Frame (+beta), natural units c = 1:
     t' = gamma * (t - beta * x), x' = gamma * (x - beta * t) */
  lorentzOutbound(t, x, beta) {
    const g = TwinMath.gamma(beta);
    return {
      tPrime: g * (t - beta * x),
      xPrime: g * (x - beta * t)
    };
  },

  /* Lorentz transformation into Return Traveler Frame (-beta), natural units c = 1:
     t'' = gamma * (t + beta * x), x'' = gamma * (x + beta * t) */
  lorentzReturn(t, x, beta) {
    const g = TwinMath.gamma(beta);
    return {
      tDoublePrime: g * (t + beta * x),
      xDoublePrime: g * (x + beta * t)
    };
  },

  /* Earth-frame time t_Earth (at x = 0) simultaneous with event (tEvent, xEvent)
     in the Outbound (+beta) frame: t' = const => t_Earth = tEvent - beta * xEvent */
  simultaneousEarthTimeOutbound(tEvent, xEvent, beta) {
    return tEvent - beta * xEvent;
  },

  /* Earth-frame time t_Earth (at x = 0) simultaneous with event (tEvent, xEvent)
     in the Return (-beta) frame: t'' = const => t_Earth = tEvent + beta * xEvent */
  simultaneousEarthTimeReturn(tEvent, xEvent, beta) {
    return tEvent + beta * xEvent;
  },

  /* Spacetime coordinates of the Turnaround Event: (t, x) in Earth frame */
  turnaroundEvent(totalTime, beta) {
    return {
      t: totalTime / 2,
      x: TwinMath.maxDistance(totalTime, beta)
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
        text: "Both twins start together at Earth with synchronized clocks at t = 0. In this idealized constant-speed model, the traveling spacecraft moves away at constant velocity +beta = v/c. In Earth's inertial frame, the moving clock accumulates proper time at rate dtau = dt * sqrt(1 - beta^2). While in uniform relative motion, each frame observes the other's clock running slower.",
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
        text: "At turnaround distance D = beta * T / 2, the spacecraft instantaneously reverses direction from +beta to -beta to return to Earth. This turnaround is crucial because the traveler switches from the outbound inertial frame (t', x') to the return inertial frame (t'', x''). Because each inertial frame defines distant simultaneity differently (slope +beta vs -beta), the Earth event considered simultaneous with turnaround shifts from t = T/2 - beta*D to t = T/2 + beta*D. Earth's physical clock does not jump; the traveler's frame of reference changes.",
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
    const BASE_SIM_SECONDS = 12; // Visual playback duration at 1.0x speed (never affects physics)

    const sim = {
      mode: "speed-distance", // "speed-distance" (Mode A: T = 2D/beta) | "speed-time" (Mode B: D = beta*T/2)
      beta: 0.60,
      distance: 3.0,          // Maximum turnaround distance D (light-years)
      total: 10.0,            // Total Earth-frame journey time T (years)
      progress: 0,            // Authoritative normalized progress [0, 1]
      playing: false,
      speed: 1.0,
      lastTimestamp: 0,
      rafId: null
    };

    const simUI = {
      modeDistBtn: $("modeDistBtn"),
      modeTimeBtn: $("modeTimeBtn"),
      modeBadge: $("modeBadge"),
      modeHint: $("modeHint"),
      betaRange: $("betaRange"),
      betaNum: $("betaNum"),
      betaBadge: $("betaBadge"),
      betaHint: $("betaHint"),
      distField: $("distField"),
      distRange: $("distRange"),
      distNum: $("distNum"),
      distBadge: $("distBadge"),
      distRoleTag: $("distRoleTag"),
      distHint: $("distHint"),
      timeField: $("timeField"),
      timeRange: $("timeRange"),
      timeNum: $("timeNum"),
      timeBadge: $("timeBadge"),
      timeRoleTag: $("timeRoleTag"),
      timeHint: $("timeHint"),
      zeroBetaBanner: $("zeroBetaBanner"),
      speedSelect: $("speedSelect"),
      playBtn: $("playBtn"),
      pauseBtn: $("pauseBtn"),
      resetBtn: $("resetBtn"),
      replayBtn: $("replayBtn"),
      simError: $("simError"),
      outEarth: $("outEarth"),
      outShip: $("outShip"),
      outDiff: $("outDiff"),
      outFinalEarth: $("outFinalEarth"),
      outFinalShip: $("outFinalShip"),
      outFinalDiff: $("outFinalDiff"),
      outGamma: $("outGamma"),
      outDist: $("outDist"),
      outTurnEvent: $("outTurnEvent"),
      outReunionEvent: $("outReunionEvent"),
      outSimulJump: $("outSimulJump"),
      outTwinAges: $("outTwinAges"),
      diagramSimulExplain: $("diagramSimulExplain"),
      phaseDeparture: $("phaseDeparture"),
      phaseOutbound: $("phaseOutbound"),
      phaseTurnaround: $("phaseTurnaround"),
      phaseReturn: $("phaseReturn"),
      phaseReunion: $("phaseReunion"),
      hudCoords: $("hudCoords"),
      hudLorentzLabel: $("hudLorentzLabel"),
      hudLorentzCoords: $("hudLorentzCoords"),
      hudStageName: $("hudStageName"),
      view3dBtn: $("view3dBtn"),
      view2dBtn: $("view2dBtn"),
      frameSelect: $("frameSelect"),
      fabricViewport: $("fabricViewport"),
      stage2dWrap: $("stage2dWrap"),
      stage2dSvg: $("stage2dSvg"),
      toggleMathBtn: $("toggleMathBtn"),
      mathDerivationPanel: $("mathDerivationPanel"),
      resetCamBtn: $("resetCamBtn"),
      zoomInBtn: $("zoomInBtn"),
      zoomOutBtn: $("zoomOutBtn"),
      toggleTicksBtn: $("toggleTicksBtn"),
      toggleSimulPlaneBtn: $("toggleSimulPlaneBtn"),
      toggleMovingAxesBtn: $("toggleMovingAxesBtn"),
      toggleLightConeBtn: $("toggleLightConeBtn"),
      preset1Btn: $("preset1Btn"),
      preset2Btn: $("preset2Btn"),
      preset3Btn: $("preset3Btn"),
      preset4Btn: $("preset4Btn")
    };

    /* ---------- 7. 3D Spacetime Fabric Canvas Engine (Central Visual) ---------- */
    const fabricCanvas = $("fabricCanvas");
    const fabricCtx = fabricCanvas ? fabricCanvas.getContext("2d") : null;

    const fabricCam = {
      pitch: 0.52,
      yaw: -0.38,
      zoom: 1.0,
      isDragging: false,
      startX: 0,
      startY: 0,
      showTicks: true,
      showSimulPlane: true,
      showMovingFrame: true,
      showLightCone: true,
      viewMode: "3d",   // "3d" | "2d"
      frameMode: "auto" // "auto" | "earth" | "outbound" | "return"
    };

    function resizeFabricCanvas() {
      if (!fabricCanvas || !fabricCanvas.parentElement || !fabricCtx) return;
      const rect = fabricCanvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      fabricCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      fabricCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      renderFabric();
    }

    window.addEventListener("resize", resizeFabricCanvas);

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

      // Only zoom on Ctrl+Wheel or Shift+Wheel so normal page scrolling is never blocked
      fabricCanvas.addEventListener("wheel", (e) => {
        if (e.ctrlKey || e.shiftKey) {
          e.preventDefault();
          fabricCam.zoom = Math.max(0.55, Math.min(2.2, fabricCam.zoom - e.deltaY * 0.0015));
          renderFabric();
        }
      }, { passive: false });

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

    if (simUI.zoomInBtn) {
      simUI.zoomInBtn.addEventListener("click", () => {
        fabricCam.zoom = Math.min(2.2, fabricCam.zoom + 0.15);
        renderFabric();
      });
    }

    if (simUI.zoomOutBtn) {
      simUI.zoomOutBtn.addEventListener("click", () => {
        fabricCam.zoom = Math.max(0.55, fabricCam.zoom - 0.15);
        renderFabric();
      });
    }

    if (simUI.toggleTicksBtn) {
      simUI.toggleTicksBtn.addEventListener("click", () => {
        fabricCam.showTicks = !fabricCam.showTicks;
        simUI.toggleTicksBtn.classList.toggle("active", fabricCam.showTicks);
        simUI.toggleTicksBtn.setAttribute("aria-pressed", String(fabricCam.showTicks));
        renderFabric();
      });
    }

    if (simUI.toggleSimulPlaneBtn) {
      simUI.toggleSimulPlaneBtn.addEventListener("click", () => {
        fabricCam.showSimulPlane = !fabricCam.showSimulPlane;
        simUI.toggleSimulPlaneBtn.classList.toggle("active", fabricCam.showSimulPlane);
        simUI.toggleSimulPlaneBtn.setAttribute("aria-pressed", String(fabricCam.showSimulPlane));
        renderFabric();
      });
    }

    if (simUI.toggleMovingAxesBtn) {
      simUI.toggleMovingAxesBtn.addEventListener("click", () => {
        fabricCam.showMovingFrame = !fabricCam.showMovingFrame;
        simUI.toggleMovingAxesBtn.classList.toggle("active", fabricCam.showMovingFrame);
        simUI.toggleMovingAxesBtn.setAttribute("aria-pressed", String(fabricCam.showMovingFrame));
        renderFabric();
      });
    }

    if (simUI.toggleLightConeBtn) {
      simUI.toggleLightConeBtn.addEventListener("click", () => {
        fabricCam.showLightCone = !fabricCam.showLightCone;
        simUI.toggleLightConeBtn.classList.toggle("active", fabricCam.showLightCone);
        simUI.toggleLightConeBtn.setAttribute("aria-pressed", String(fabricCam.showLightCone));
        renderFabric();
      });
    }

    if (simUI.view3dBtn && simUI.view2dBtn) {
      const setViewMode = (mode) => {
        fabricCam.viewMode = mode;
        const is3d = mode === "3d";
        simUI.view3dBtn.classList.toggle("active", is3d);
        simUI.view2dBtn.classList.toggle("active", !is3d);
        simUI.view3dBtn.setAttribute("aria-pressed", String(is3d));
        simUI.view2dBtn.setAttribute("aria-pressed", String(!is3d));
        if (simUI.fabricViewport) simUI.fabricViewport.hidden = !is3d;
        if (simUI.stage2dWrap) simUI.stage2dWrap.hidden = is3d;
        if (is3d) resizeFabricCanvas();
        else renderSpacetimeDiagram();
      };
      simUI.view3dBtn.addEventListener("click", () => setViewMode("3d"));
      simUI.view2dBtn.addEventListener("click", () => setViewMode("2d"));
    }

    if (simUI.frameSelect) {
      simUI.frameSelect.addEventListener("change", () => {
        fabricCam.frameMode = simUI.frameSelect.value;
        updateSimulationUI();
      });
    }

    if (simUI.toggleMathBtn && simUI.mathDerivationPanel) {
      simUI.toggleMathBtn.addEventListener("click", () => {
        const isHidden = simUI.mathDerivationPanel.hidden;
        simUI.mathDerivationPanel.hidden = !isHidden;
        simUI.toggleMathBtn.setAttribute("aria-expanded", String(isHidden));
        simUI.toggleMathBtn.textContent = isHidden ? "Hide Mathematics & Derivations" : "Show Mathematics & Derivations";
      });
    }

    // Equal 1:1 numerical scaling in X (ly) and T (years) so c=1 light rays are 45 degrees
    function project3D(X, T_coord, Z) {
      const d = sim.distance;
      const T = Math.max(1, sim.total);

      const midX = d / 2;
      const midT = T / 2;
      const scale = 230 / Math.max(T, 4);

      const px = (X - midX) * scale;
      const py = (T_coord - midT) * scale;
      const pz = Z * scale;

      const cosY = Math.cos(fabricCam.yaw);
      const sinY = Math.sin(fabricCam.yaw);
      const xRot = px * cosY - pz * sinY;
      const zRot = px * sinY + pz * cosY;
      const yRot = py;

      const cosP = Math.cos(fabricCam.pitch);
      const sinP = Math.sin(fabricCam.pitch);
      const yCam = yRot * cosP - zRot * sinP;
      const zCam = yRot * sinP + zRot * cosP;
      const xCam = xRot;

      const dCam = 680;
      const perspective = dCam / (dCam + zCam);

      const rect = fabricCanvas.parentElement.getBoundingClientRect();
      const screenX = rect.width / 2 + xCam * perspective * fabricCam.zoom;
      const screenY = rect.height / 2 - yCam * perspective * fabricCam.zoom;

      return { x: screenX, y: screenY, z: zCam, p: perspective * fabricCam.zoom };
    }

    function renderFabric() {
      if (!fabricCtx || !fabricCanvas || !fabricCanvas.parentElement) return;
      const rect = fabricCanvas.parentElement.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const dpr = window.devicePixelRatio || 1;

      fabricCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fabricCtx.clearRect(0, 0, w, h);

      const d = sim.distance;
      const T = Math.max(0.1, sim.total);
      const beta = sim.beta;
      const gamma = TwinMath.gamma(beta);
      const halfT = T / 2;
      const tEarth = sim.progress * T;
      const curDist = TwinMath.position(tEarth, T, beta);
      const tShip = TwinMath.travelerTime(tEarth, beta);

      // 1. Earth-Frame Spatial Grid (Luminous Flat Minkowski Fabric at t = 0)
      const gridStepX = d <= 8 ? 1 : d <= 20 ? 2 : 5;
      const gridMaxX = Math.max(4, Math.ceil(d / gridStepX) * gridStepX + gridStepX);
      const zSpan = Math.max(3, Math.min(8, Math.ceil(d * 0.6) + 2));

      fabricCtx.lineWidth = 1;
      for (let x = -gridStepX; x <= gridMaxX; x += gridStepX) {
        const p1 = project3D(x, 0, -zSpan);
        const p2 = project3D(x, 0, zSpan);
        const isEarthLine = x === 0;
        const isTurnLine = d > 0 && Math.abs(x - d) < gridStepX * 0.25;

        fabricCtx.strokeStyle = isEarthLine
          ? "rgba(0, 240, 255, 0.55)"
          : isTurnLine
          ? "rgba(245, 158, 11, 0.45)"
          : "rgba(59, 130, 246, 0.22)";

        fabricCtx.beginPath();
        fabricCtx.moveTo(p1.x, p1.y);
        fabricCtx.lineTo(p2.x, p2.y);
        fabricCtx.stroke();

        if (x >= 0 && x <= gridMaxX) {
          const pt = project3D(x, 0, 0);
          fabricCtx.fillStyle = isEarthLine ? "#00f0ff" : isTurnLine ? "#f59e0b" : "#8b9ebf";
          fabricCtx.font = "10px monospace";
          fabricCtx.fillText(`${x} ly`, pt.x + 4, pt.y + 12);
        }
      }

      for (let z = -zSpan; z <= zSpan; z += 1) {
        const p1 = project3D(-gridStepX, 0, z);
        const p2 = project3D(gridMaxX, 0, z);
        fabricCtx.strokeStyle = z === 0 ? "rgba(0, 240, 255, 0.38)" : "rgba(31, 58, 102, 0.35)";
        fabricCtx.beginPath();
        fabricCtx.moveTo(p1.x, p1.y);
        fabricCtx.lineTo(p2.x, p2.y);
        fabricCtx.stroke();
      }

      // 2. Lorentz-Transformed Moving Coordinate Grid & Axes (Phase 7)
      // Outbound (+beta): t' = gamma(t - beta*x), x' = gamma(x - beta*t)
      // Return (-beta): t'' = gamma(t + beta*x), x'' = gamma(x + beta*t)
      const activeFrame = fabricCam.frameMode === "auto"
        ? (sim.progress > 0.5 ? "return" : "outbound")
        : fabricCam.frameMode;

      if (fabricCam.showMovingFrame && beta > 0.02 && activeFrame !== "earth") {
        const isReturnPhase = activeFrame === "return";
        const xMaxG = Math.max(4, d + gridStepX);

        fabricCtx.save();
        if (!isReturnPhase) {
          // Outbound Frame (t', x')
          // x'-axis (t' = 0 => t = beta * x)
          const ax0 = project3D(0, 0, 0);
          const ax1 = project3D(xMaxG, beta * xMaxG, 0);
          fabricCtx.strokeStyle = "rgba(245, 158, 11, 0.7)";
          fabricCtx.lineWidth = 1.6;
          fabricCtx.setLineDash([5, 4]);
          fabricCtx.beginPath();
          fabricCtx.moveTo(ax0.x, ax0.y);
          fabricCtx.lineTo(ax1.x, ax1.y);
          fabricCtx.stroke();
          fabricCtx.fillStyle = "#fbbf24";
          fabricCtx.font = "bold 10px monospace";
          fabricCtx.fillText("x' axis (t'=0)", ax1.x + 4, ax1.y + 3);

          // Moving grid lines of constant t' (simultaneity slices: t = beta * x + t'/gamma)
          const tauTotal = TwinMath.travelerTime(T, beta);
          const gridTauStep = tauTotal <= 12 ? 2 : tauTotal <= 30 ? 4 : 8;
          fabricCtx.strokeStyle = "rgba(245, 158, 11, 0.22)";
          fabricCtx.lineWidth = 1;
          fabricCtx.setLineDash([2, 3]);
          for (let tau = gridTauStep; tau <= tauTotal / 2; tau += gridTauStep) {
            const tIntercept = tau / gamma;
            const pA = project3D(0, tIntercept, 0);
            const pB = project3D(xMaxG, tIntercept + beta * xMaxG, 0);
            fabricCtx.beginPath();
            fabricCtx.moveTo(pA.x, pA.y);
            fabricCtx.lineTo(pB.x, pB.y);
            fabricCtx.stroke();
          }

          // Moving grid lines of constant x' (worldlines moving at +beta: x = beta * t + x'/gamma)
          for (let xp = gridStepX; xp <= d; xp += gridStepX) {
            const x0 = xp / gamma;
            const tTop = Math.min(halfT, (xMaxG - x0) / beta);
            if (tTop > 0) {
              const pA = project3D(x0, 0, 0);
              const pB = project3D(x0 + beta * tTop, tTop, 0);
              fabricCtx.beginPath();
              fabricCtx.moveTo(pA.x, pA.y);
              fabricCtx.lineTo(pB.x, pB.y);
              fabricCtx.stroke();
            }
          }
        } else {
          // Return Frame (t'', x'')
          // x''-axis passing through Turnaround (T/2, D): t - T/2 = -beta * (x - D)
          const tAt0 = halfT + beta * d;
          const tAtMax = halfT - beta * (xMaxG - d);
          const ax0 = project3D(0, tAt0, 0);
          const ax1 = project3D(xMaxG, tAtMax, 0);
          fabricCtx.strokeStyle = "rgba(16, 185, 129, 0.75)";
          fabricCtx.lineWidth = 1.6;
          fabricCtx.setLineDash([5, 4]);
          fabricCtx.beginPath();
          fabricCtx.moveTo(ax0.x, ax0.y);
          fabricCtx.lineTo(ax1.x, ax1.y);
          fabricCtx.stroke();
          fabricCtx.fillStyle = "#34d399";
          fabricCtx.font = "bold 10px monospace";
          fabricCtx.fillText("x'' axis (return)", ax1.x + 4, ax1.y + 3);

          // Moving grid lines of constant t'' (t = t_earth_intercept - beta * x)
          const tauTotal = TwinMath.travelerTime(T, beta);
          const gridTauStep = tauTotal <= 12 ? 2 : tauTotal <= 30 ? 4 : 8;
          fabricCtx.strokeStyle = "rgba(16, 185, 129, 0.22)";
          fabricCtx.lineWidth = 1;
          fabricCtx.setLineDash([2, 3]);
          for (let dt = gridTauStep; dt <= tauTotal / 2; dt += gridTauStep) {
            const tE = tAt0 + dt / gamma;
            if (tE <= T + 2) {
              const pA = project3D(0, tE, 0);
              const pB = project3D(xMaxG, tE - beta * xMaxG, 0);
              fabricCtx.beginPath();
              fabricCtx.moveTo(pA.x, pA.y);
              fabricCtx.lineTo(pB.x, pB.y);
              fabricCtx.stroke();
            }
          }

          // Moving grid lines of constant x'' (worldlines moving at -beta)
          for (let xStart = gridStepX; xStart <= d; xStart += gridStepX) {
            const pA = project3D(xStart, halfT, 0);
            const tEnd = Math.min(T, halfT + xStart / beta);
            const xEnd = xStart - beta * (tEnd - halfT);
            const pB = project3D(xEnd, tEnd, 0);
            fabricCtx.beginPath();
            fabricCtx.moveTo(pA.x, pA.y);
            fabricCtx.lineTo(pB.x, pB.y);
            fabricCtx.stroke();
          }
        }
        fabricCtx.restore();
      }

      // 3. Upper Spacetime Reference Cap at T = total
      const pCap1 = project3D(0, T, -zSpan * 0.45);
      const pCap2 = project3D(Math.max(1, d), T, -zSpan * 0.45);
      const pCap3 = project3D(Math.max(1, d), T, zSpan * 0.45);
      const pCap4 = project3D(0, T, zSpan * 0.45);

      fabricCtx.strokeStyle = "rgba(59, 130, 246, 0.16)";
      fabricCtx.beginPath();
      fabricCtx.moveTo(pCap1.x, pCap1.y);
      fabricCtx.lineTo(pCap2.x, pCap2.y);
      fabricCtx.lineTo(pCap3.x, pCap3.y);
      fabricCtx.lineTo(pCap4.x, pCap4.y);
      fabricCtx.closePath();
      fabricCtx.stroke();

      // 4. Optional 45-degree Light-Cone Reference Lines (x = +t and x = -t, c = 1)
      if (fabricCam.showLightCone) {
        const lcEdge = halfT;
        const lcOrigin = project3D(0, 0, 0);
        const lcPos = project3D(lcEdge, lcEdge, 0);
        const lcNeg = project3D(-lcEdge, lcEdge, 0);

        fabricCtx.save();
        fabricCtx.strokeStyle = "rgba(147, 171, 208, 0.55)";
        fabricCtx.lineWidth = 1.4;
        fabricCtx.setLineDash([4, 5]);
        fabricCtx.beginPath();
        fabricCtx.moveTo(lcOrigin.x, lcOrigin.y);
        fabricCtx.lineTo(lcPos.x, lcPos.y);
        fabricCtx.moveTo(lcOrigin.x, lcOrigin.y);
        fabricCtx.lineTo(lcNeg.x, lcNeg.y);
        fabricCtx.stroke();
        fabricCtx.setLineDash([]);
        fabricCtx.fillStyle = "#93abd0";
        fabricCtx.font = "10px monospace";
        fabricCtx.fillText("c=1 (45°)", lcPos.x + 4, lcPos.y + 3);
        fabricCtx.restore();
      }

      // 5. Earth Twin Worldline (Vertical Cyan Beam at x = 0)
      const earthBase = project3D(0, 0, 0);
      const earthTop = project3D(0, T, 0);

      fabricCtx.strokeStyle = "#00f0ff";
      fabricCtx.lineWidth = 3;
      fabricCtx.shadowColor = "#00f0ff";
      fabricCtx.shadowBlur = 8;
      fabricCtx.beginPath();
      fabricCtx.moveTo(earthBase.x, earthBase.y);
      fabricCtx.lineTo(earthTop.x, earthTop.y);
      fabricCtx.stroke();
      fabricCtx.shadowBlur = 0;

      // 6. Traveler Orange V-Shaped Worldline (Outbound: #f59e0b, Return: #fbbf24)
      const turnPt = project3D(d, halfT, 0);
      fabricCtx.strokeStyle = "#f59e0b";
      fabricCtx.lineWidth = 3.5;
      fabricCtx.shadowColor = "#f59e0b";
      fabricCtx.shadowBlur = 10;
      fabricCtx.beginPath();
      fabricCtx.moveTo(earthBase.x, earthBase.y);
      fabricCtx.lineTo(turnPt.x, turnPt.y);
      fabricCtx.stroke();

      fabricCtx.strokeStyle = "#fbbf24";
      fabricCtx.lineWidth = 3.5;
      fabricCtx.shadowColor = "#fbbf24";
      fabricCtx.shadowBlur = 10;
      fabricCtx.beginPath();
      fabricCtx.moveTo(turnPt.x, turnPt.y);
      fabricCtx.lineTo(earthTop.x, earthTop.y);
      fabricCtx.stroke();
      fabricCtx.shadowBlur = 0;

      // 6. Proper-Time Ticks (Equal proper-time intervals dTau on both worldlines, Phase 9)
      if (fabricCam.showTicks) {
        const tauTotal = TwinMath.travelerTime(T, beta);
        const tickStep = T <= 15 ? 1 : T <= 35 ? 2 : T <= 70 ? 5 : 10;

        // Earth ticks: dTauEarth = dt
        for (let t = tickStep; t < T - 1e-6; t += tickStep) {
          const pt = project3D(0, t, 0);
          fabricCtx.fillStyle = "#00f0ff";
          fabricCtx.beginPath();
          fabricCtx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
          fabricCtx.fill();
          if (T <= 25) {
            fabricCtx.font = "9px monospace";
            fabricCtx.fillStyle = "rgba(0, 240, 255, 0.78)";
            fabricCtx.fillText(`${t}y`, pt.x - 24, pt.y + 3);
          }
        }

        // Traveler ticks: dTauTraveler = dt * sqrt(1 - beta^2) => t_k = tau_k * gamma
        if (beta > 0.02) {
          const tauHalf = TwinMath.travelerTime(halfT, beta);
          for (let tau = tickStep; tau < tauTotal - 1e-6; tau += tickStep) {
            let tCoord, xCoord, color;
            if (tau <= tauHalf) {
              tCoord = tau * gamma;
              xCoord = beta * tCoord;
              color = "#f59e0b";
            } else {
              tCoord = halfT + (tau - tauHalf) * gamma;
              xCoord = beta * (T - tCoord);
              color = "#10b981";
            }
            const pt = project3D(xCoord, tCoord, 0);
            fabricCtx.fillStyle = color;
            fabricCtx.beginPath();
            fabricCtx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
            fabricCtx.fill();
          }
        }
      }

      // 7. Active Journey Worldline Highlight
      if (sim.progress > 0) {
        fabricCtx.lineWidth = 5;
        const currPt = project3D(curDist, tEarth, 0);
        if (sim.progress <= 0.5) {
          fabricCtx.strokeStyle = "rgba(255, 255, 255, 0.9)";
          fabricCtx.shadowColor = "#f59e0b";
          fabricCtx.shadowBlur = 14;
          fabricCtx.beginPath();
          fabricCtx.moveTo(earthBase.x, earthBase.y);
          fabricCtx.lineTo(currPt.x, currPt.y);
          fabricCtx.stroke();
        } else {
          fabricCtx.strokeStyle = "#f59e0b";
          fabricCtx.beginPath();
          fabricCtx.moveTo(earthBase.x, earthBase.y);
          fabricCtx.lineTo(turnPt.x, turnPt.y);
          fabricCtx.stroke();

          fabricCtx.strokeStyle = "rgba(255, 255, 255, 0.9)";
          fabricCtx.shadowColor = "#10b981";
          fabricCtx.shadowBlur = 14;
          fabricCtx.beginPath();
          fabricCtx.moveTo(turnPt.x, turnPt.y);
          fabricCtx.lineTo(currPt.x, currPt.y);
          fabricCtx.stroke();
        }
        fabricCtx.shadowBlur = 0;
      }

      // 8. Simultaneity Slice Visualization (Phase 8)
      if (fabricCam.showSimulPlane && beta > 0.02) {
        // Outbound & Return simultaneity lines anchored at Turnaround (T/2, D)
        const tEOut = TwinMath.simultaneousEarthTimeOutbound(halfT, d, beta);
        const tERet = TwinMath.simultaneousEarthTimeReturn(halfT, d, beta);

        const pTurnOutEarth = project3D(0, tEOut, 0);
        const pTurnRetEarth = project3D(0, tERet, 0);

        // Outbound turnaround simultaneity slice (amber dashed)
        fabricCtx.strokeStyle = "rgba(245, 158, 11, 0.65)";
        fabricCtx.lineWidth = 1.5;
        fabricCtx.setLineDash([4, 4]);
        fabricCtx.beginPath();
        fabricCtx.moveTo(pTurnOutEarth.x, pTurnOutEarth.y);
        fabricCtx.lineTo(turnPt.x, turnPt.y);
        fabricCtx.stroke();

        // Return turnaround simultaneity slice (emerald dashed)
        fabricCtx.strokeStyle = "rgba(16, 185, 129, 0.65)";
        fabricCtx.beginPath();
        fabricCtx.moveTo(pTurnRetEarth.x, pTurnRetEarth.y);
        fabricCtx.lineTo(turnPt.x, turnPt.y);
        fabricCtx.stroke();
        fabricCtx.setLineDash([]);

        // Intercept dots on Earth worldline
        fabricCtx.fillStyle = "#f59e0b";
        fabricCtx.beginPath();
        fabricCtx.arc(pTurnOutEarth.x, pTurnOutEarth.y, 4, 0, Math.PI * 2);
        fabricCtx.fill();

        fabricCtx.fillStyle = "#10b981";
        fabricCtx.beginPath();
        fabricCtx.arc(pTurnRetEarth.x, pTurnRetEarth.y, 4, 0, Math.PI * 2);
        fabricCtx.fill();

        // Live Earth-frame simultaneity line at current tEarth
        if (sim.progress > 0 && sim.progress < 1) {
          const pNowE = project3D(0, tEarth, 0);
          const pNowS = project3D(curDist, tEarth, 0);
          fabricCtx.strokeStyle = "rgba(0, 240, 255, 0.5)";
          fabricCtx.lineWidth = 1.2;
          fabricCtx.setLineDash([3, 3]);
          fabricCtx.beginPath();
          fabricCtx.moveTo(pNowE.x, pNowE.y);
          fabricCtx.lineTo(pNowS.x, pNowS.y);
          fabricCtx.stroke();
          fabricCtx.setLineDash([]);
        }
      }

      // 9. Event Markers: Departure, Turnaround, Reunion
      fabricCtx.fillStyle = "#ffffff";
      fabricCtx.beginPath();
      fabricCtx.arc(earthBase.x, earthBase.y, 5.5, 0, Math.PI * 2);
      fabricCtx.fill();
      fabricCtx.strokeStyle = "#00f0ff";
      fabricCtx.lineWidth = 2;
      fabricCtx.beginPath();
      fabricCtx.arc(earthBase.x, earthBase.y, 10, 0, Math.PI * 2);
      fabricCtx.stroke();

      fabricCtx.font = "bold 11px sans-serif";
      fabricCtx.fillStyle = "#ffffff";
      fabricCtx.fillText("Departure (0.0y, 0.0ly)", earthBase.x + 14, earthBase.y + 4);

      if (d > 0) {
        fabricCtx.fillStyle = "#f59e0b";
        fabricCtx.beginPath();
        fabricCtx.arc(turnPt.x, turnPt.y, 6.5, 0, Math.PI * 2);
        fabricCtx.fill();
        fabricCtx.strokeStyle = "#ffffff";
        fabricCtx.lineWidth = 1.5;
        fabricCtx.stroke();

        fabricCtx.font = "bold 11px sans-serif";
        fabricCtx.fillStyle = "#f59e0b";
        fabricCtx.fillText(`Turnaround (${halfT.toFixed(1)}y, ${d.toFixed(1)}ly)`, turnPt.x + 14, turnPt.y + 4);
      }

      fabricCtx.fillStyle = "#10b981";
      fabricCtx.beginPath();
      fabricCtx.arc(earthTop.x, earthTop.y, 6.5, 0, Math.PI * 2);
      fabricCtx.fill();
      fabricCtx.strokeStyle = "#00f0ff";
      fabricCtx.lineWidth = 2;
      fabricCtx.stroke();

      fabricCtx.font = "bold 11px sans-serif";
      fabricCtx.fillStyle = "#10b981";
      fabricCtx.fillText(`Reunion (${T.toFixed(1)}y, 0.0ly)`, earthTop.x + 14, earthTop.y + 4);

      // 10. Earth Baseline Station & Spacecraft Current Event Markers
      const pEarthNow = project3D(0, tEarth, 0);
      fabricCtx.fillStyle = "#2563eb";
      fabricCtx.beginPath();
      fabricCtx.arc(pEarthNow.x, pEarthNow.y, 7.5, 0, Math.PI * 2);
      fabricCtx.fill();
      fabricCtx.strokeStyle = "#00f0ff";
      fabricCtx.lineWidth = 2;
      fabricCtx.stroke();

      const pShipNow = project3D(curDist, tEarth, 0);
      const isReturning = sim.progress > 0.5 && beta > 0;
      const craftHeading = isReturning ? -1 : 1;

      fabricCtx.save();
      fabricCtx.translate(pShipNow.x, pShipNow.y);
      fabricCtx.scale(craftHeading, 1);

      if (beta > 0) {
        fabricCtx.fillStyle = "#f59e0b";
        fabricCtx.shadowColor = "#f59e0b";
        fabricCtx.shadowBlur = 10;
        fabricCtx.beginPath();
        fabricCtx.moveTo(-15, -3);
        fabricCtx.lineTo(-24, 0);
        fabricCtx.lineTo(-15, 3);
        fabricCtx.closePath();
        fabricCtx.fill();
      }

      fabricCtx.fillStyle = "#ffffff";
      fabricCtx.shadowBlur = 0;
      fabricCtx.beginPath();
      fabricCtx.moveTo(13, 0);
      fabricCtx.lineTo(-11, -6.5);
      fabricCtx.lineTo(-6, 0);
      fabricCtx.lineTo(-11, 6.5);
      fabricCtx.closePath();
      fabricCtx.fill();

      fabricCtx.fillStyle = isReturning ? "#10b981" : "#f59e0b";
      fabricCtx.beginPath();
      fabricCtx.arc(0, 0, 2.5, 0, Math.PI * 2);
      fabricCtx.fill();
      fabricCtx.restore();

      // Current Clock Labels
      fabricCtx.font = "bold 11px monospace";
      fabricCtx.fillStyle = "#00f0ff";
      fabricCtx.fillText(`t=${tEarth.toFixed(2)}y`, pEarthNow.x - 68, pEarthNow.y - 10);

      fabricCtx.fillStyle = isReturning ? "#10b981" : "#f59e0b";
      fabricCtx.fillText(`tau=${tShip.toFixed(2)}y`, pShipNow.x + 16, pShipNow.y - 14);
    }

    /* ---------- 8. Synchronized Simulation Engine Updates ---------- */
    function updateSimulationUI() {
      const tEarth = sim.progress * sim.total;
      const tShip = TwinMath.travelerTime(tEarth, sim.beta);
      const diff = tEarth - tShip;
      const curDist = TwinMath.position(tEarth, sim.total, sim.beta);

      if (simUI.outEarth) simUI.outEarth.textContent = fmtYears(tEarth);
      if (simUI.outShip) simUI.outShip.textContent = fmtYears(tShip);
      if (simUI.outDiff) simUI.outDiff.textContent = fmtYears(diff);

      const p = sim.progress;
      const setPhase = (el, active) => el && el.classList.toggle("active", active);
      setPhase(simUI.phaseDeparture, p === 0);
      setPhase(simUI.phaseOutbound, p > 0 && p < 0.48);
      setPhase(simUI.phaseTurnaround, p >= 0.48 && p <= 0.52);
      setPhase(simUI.phaseReturn, p > 0.52 && p < 1);
      setPhase(simUI.phaseReunion, p >= 1);

      if (simUI.hudCoords) {
        simUI.hudCoords.textContent = `t = ${tEarth.toFixed(2)} y, x = ${curDist.toFixed(2)} ly`;
      }
      if (simUI.hudLorentzCoords && simUI.hudLorentzLabel) {
        const useReturn = fabricCam.frameMode === "return" || (fabricCam.frameMode === "auto" && p > 0.5);
        if (fabricCam.frameMode === "earth") {
          simUI.hudLorentzLabel.textContent = "Earth Frame:";
          simUI.hudLorentzCoords.textContent = `t = ${tEarth.toFixed(2)} y, x = ${curDist.toFixed(2)} ly`;
        } else if (useReturn) {
          const lor = TwinMath.lorentzReturn(tEarth, curDist, sim.beta);
          simUI.hudLorentzLabel.textContent = "Return Frame:";
          simUI.hudLorentzCoords.textContent = `t'' = ${lor.tDoublePrime.toFixed(2)} y, x'' = ${lor.xDoublePrime.toFixed(2)} ly`;
        } else {
          const lor = TwinMath.lorentzOutbound(tEarth, curDist, sim.beta);
          simUI.hudLorentzLabel.textContent = "Outbound Frame:";
          simUI.hudLorentzCoords.textContent = `t' = ${lor.tPrime.toFixed(2)} y, x' = ${lor.xPrime.toFixed(2)} ly`;
        }
      }
      if (simUI.outTwinAges) {
        const initAge = 20;
        const fullTraveler = TwinMath.travelerTime(sim.total, sim.beta);
        simUI.outTwinAges.textContent = `At current progress \u2014 Earth Twin: ${(initAge + tEarth).toFixed(2)} yrs | Traveler Twin: ${(initAge + tShip).toFixed(2)} yrs (Final: ${(initAge + sim.total).toFixed(2)} vs ${(initAge + fullTraveler).toFixed(2)} yrs)`;
      }
      if (simUI.hudStageName) {
        if (sim.beta === 0) {
          simUI.hudStageName.textContent = `Stationary at Earth (beta = 0, t = ${tEarth.toFixed(2)} y)`;
        } else if (p === 0) {
          simUI.hudStageName.textContent = `Departure (t = 0.00 y)`;
        } else if (p < 0.48) {
          simUI.hudStageName.textContent = `Outbound (+${sim.beta.toFixed(2)}c) | Frame (t', x')`;
        } else if (p <= 0.52) {
          simUI.hudStageName.textContent = `Turnaround Event (Frame Shift)`;
        } else if (p < 1) {
          simUI.hudStageName.textContent = `Return (-${sim.beta.toFixed(2)}c) | Frame (t'', x'')`;
        } else {
          simUI.hudStageName.textContent = `Reunion Event (Clocks Compared)`;
        }
      }

      renderFabric();
      updateDiagramMarkers();
    }

    function updateSimulationFacts() {
      const fullTraveler = TwinMath.travelerTime(sim.total, sim.beta);
      const fullDiff = sim.total - fullTraveler;
      const gammaVal = TwinMath.gamma(sim.beta);
      const maxDist = sim.distance;
      const turnEv = TwinMath.turnaroundEvent(sim.total, sim.beta);
      const reunionEv = TwinMath.reunionEvent(sim.total);
      const tOutSimul = TwinMath.simultaneousEarthTimeOutbound(turnEv.t, turnEv.x, sim.beta);
      const tRetSimul = TwinMath.simultaneousEarthTimeReturn(turnEv.t, turnEv.x, sim.beta);

      if (simUI.betaBadge) simUI.betaBadge.textContent = `\u03B2 = ${sim.beta.toFixed(2)}`;
      if (simUI.distBadge) simUI.distBadge.textContent = `D = ${maxDist.toFixed(2)} ly`;
      if (simUI.timeBadge) simUI.timeBadge.textContent = `T = ${sim.total.toFixed(2)} yrs`;

      if (simUI.betaHint) {
        const kms = Math.round(sim.beta * 299792.458);
        simUI.betaHint.textContent = `v = ${sim.beta.toFixed(2)}c (${kms.toLocaleString()} km/s)`;
      }

      // Predicted Final Values (Phase 12)
      if (simUI.outFinalEarth) simUI.outFinalEarth.textContent = fmtYears(sim.total);
      if (simUI.outFinalShip) simUI.outFinalShip.textContent = fmtYears(fullTraveler);
      if (simUI.outFinalDiff) simUI.outFinalDiff.textContent = fmtYears(fullDiff);

      // Scientific Metrics
      if (simUI.outGamma) simUI.outGamma.textContent = Number.isFinite(gammaVal) ? gammaVal.toFixed(4) : "\u221E";
      if (simUI.outDist) simUI.outDist.textContent = `${maxDist.toFixed(2)} light-years`;
      if (simUI.outTurnEvent) simUI.outTurnEvent.textContent = `(${turnEv.t.toFixed(2)} y, ${turnEv.x.toFixed(2)} ly)`;
      if (simUI.outReunionEvent) simUI.outReunionEvent.textContent = `(${reunionEv.t.toFixed(2)} y, ${reunionEv.x.toFixed(2)} ly)`;

      if (simUI.outSimulJump) {
        if (sim.beta === 0) {
          simUI.outSimulJump.textContent = `Same inertial frame: both frames agree t_Earth = ${turnEv.t.toFixed(2)} y`;
        } else {
          const gap = tRetSimul - tOutSimul;
          simUI.outSimulJump.textContent = `Outbound: ${tOutSimul.toFixed(2)} y \u2192 Return: ${tRetSimul.toFixed(2)} y (Difference: ${gap.toFixed(2)} y \u2014 Earth clock does not physically jump)`;
        }
      }

      if (simUI.diagramSimulExplain) {
        if (sim.beta === 0) {
          simUI.diagramSimulExplain.textContent = `At \u03B2 = 0, both twins share the same inertial frame, so there is no simultaneity shift and both clocks record ${sim.total.toFixed(2)} years.`;
        } else {
          simUI.diagramSimulExplain.innerHTML = `At turnaround (t = ${turnEv.t.toFixed(2)} y, x = ${turnEv.x.toFixed(2)} ly), the outbound frame assigns t<sub>Earth</sub> = ${tOutSimul.toFixed(2)} y as simultaneous, while the return frame assigns t<sub>Earth</sub> = ${tRetSimul.toFixed(2)} y. Earth's physical clock ticks smoothly; the difference comes from switching which distant Earth event is considered "now".`;
        }
      }

      // Zero-velocity special case notice (Phase 3)
      if (simUI.zeroBetaBanner) {
        if (sim.beta === 0) {
          simUI.zeroBetaBanner.hidden = false;
          simUI.zeroBetaBanner.textContent = "At \u03B2 = 0, the spacecraft remains at Earth (D = 0.00 ly). A nonzero turnaround distance is not reachable at zero velocity, so both clocks advance identically.";
        } else {
          simUI.zeroBetaBanner.hidden = true;
        }
      }
    }

    function updateInputModeUI() {
      const isDistMode = sim.mode === "speed-distance";

      if (simUI.modeDistBtn) {
        simUI.modeDistBtn.classList.toggle("active", isDistMode);
        simUI.modeDistBtn.setAttribute("aria-pressed", String(isDistMode));
      }
      if (simUI.modeTimeBtn) {
        simUI.modeTimeBtn.classList.toggle("active", !isDistMode);
        simUI.modeTimeBtn.setAttribute("aria-pressed", String(!isDistMode));
      }
      if (simUI.modeBadge) {
        simUI.modeBadge.textContent = isDistMode ? "T = 2D / \u03B2" : "D = \u03B2T / 2";
      }
      if (simUI.modeHint) {
        simUI.modeHint.textContent = isDistMode
          ? "Choose \u03B2 and D; Earth-frame time T is calculated automatically."
          : "Choose \u03B2 and T; Turnaround distance D is calculated automatically.";
      }

      if (simUI.distField) simUI.distField.classList.toggle("field-derived", !isDistMode);
      if (simUI.timeField) simUI.timeField.classList.toggle("field-derived", isDistMode);

      if (simUI.distRange) simUI.distRange.disabled = !isDistMode;
      if (simUI.distNum) simUI.distNum.readOnly = !isDistMode;
      if (simUI.timeRange) simUI.timeRange.disabled = isDistMode;
      if (simUI.timeNum) simUI.timeNum.readOnly = isDistMode;

      if (simUI.distRoleTag) {
        simUI.distRoleTag.textContent = isDistMode ? "Input" : "Calculated";
        simUI.distRoleTag.classList.toggle("calculated", !isDistMode);
      }
      if (simUI.timeRoleTag) {
        simUI.timeRoleTag.textContent = isDistMode ? "Calculated" : "Input";
        simUI.timeRoleTag.classList.toggle("calculated", isDistMode);
      }
      if (simUI.distHint) {
        simUI.distHint.textContent = isDistMode
          ? "Maximum Earth-frame spatial distance before turnaround."
          : "Calculated from D = \u03B2 \u00D7 T / 2.";
      }
      if (simUI.timeHint) {
        simUI.timeHint.textContent = isDistMode
          ? "Calculated from T = 2D / \u03B2."
          : "Total coordinate time measured by stationary Earth clock.";
      }
    }

    function syncControlValues() {
      if (simUI.betaRange) simUI.betaRange.value = sim.beta;
      if (simUI.betaNum && document.activeElement !== simUI.betaNum) simUI.betaNum.value = sim.beta.toFixed(2);

      if (simUI.distRange) simUI.distRange.value = Math.min(49.5, Math.max(0.1, sim.distance));
      if (simUI.distNum && document.activeElement !== simUI.distNum) simUI.distNum.value = sim.distance.toFixed(2);

      if (simUI.timeRange) simUI.timeRange.value = Math.min(100, Math.max(1, sim.total));
      if (simUI.timeNum && document.activeElement !== simUI.timeNum) simUI.timeNum.value = sim.total.toFixed(2);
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
      syncControlValues();
      updateInputModeUI();
      updatePresetButtons();
      updateSimulationFacts();
      renderSpacetimeDiagram();
      updateSimulationUI();
    }

    function setBeta(val) {
      sim.beta = val;
      if (sim.beta === 0) {
        sim.distance = 0;
        // Keep sim.total valid (at least 1 year) so clocks can still run at beta = 0
        if (sim.total < TwinMath.MIN_TIME) sim.total = 10;
      } else if (sim.mode === "speed-distance") {
        if (sim.distance <= 0) sim.distance = Number(simUI.distRange ? simUI.distRange.value : 3.0) || 3.0;
        sim.total = TwinMath.totalTimeFromDistance(sim.distance, sim.beta);
      } else {
        sim.distance = TwinMath.maxDistance(sim.total, sim.beta);
      }
      applySimulationParameters();
    }

    function setDistance(dist) {
      sim.distance = dist;
      if (sim.beta > 0) {
        sim.total = TwinMath.totalTimeFromDistance(dist, sim.beta);
      }
      applySimulationParameters();
    }

    function setTotalTime(val) {
      sim.total = val;
      sim.distance = TwinMath.maxDistance(sim.total, sim.beta);
      applySimulationParameters();
    }

    function setPreset(beta, dist) {
      showSimError("");
      sim.beta = beta;
      sim.distance = dist;
      sim.total = TwinMath.totalTimeFromDistance(dist, beta);
      applySimulationParameters();
    }

    function updatePresetButtons() {
      const presets = [
        { btn: simUI.preset1Btn, b: 0.40, d: 4.0 },
        { btn: simUI.preset2Btn, b: 0.60, d: 3.0 },
        { btn: simUI.preset3Btn, b: 0.80, d: 4.0 },
        { btn: simUI.preset4Btn, b: 0.99, d: 4.95 }
      ];
      presets.forEach(({ btn, b, d }) => {
        if (!btn) return;
        const isActive = Math.abs(sim.beta - b) < 0.005 && Math.abs(sim.distance - d) < 0.05;
        btn.classList.toggle("active", isActive);
      });
    }

    // Mode Switching Listeners
    if (simUI.modeDistBtn) {
      simUI.modeDistBtn.addEventListener("click", () => {
        sim.mode = "speed-distance";
        showSimError("");
        updateInputModeUI();
      });
    }
    if (simUI.modeTimeBtn) {
      simUI.modeTimeBtn.addEventListener("click", () => {
        sim.mode = "speed-time";
        showSimError("");
        updateInputModeUI();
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
          simUI.betaNum.value = sim.beta.toFixed(2);
          showSimError("");
        }
      });
    }

    if (simUI.distRange) {
      simUI.distRange.addEventListener("input", () => {
        if (sim.mode !== "speed-distance") return;
        showSimError("");
        setDistance(Number(simUI.distRange.value));
      });
    }

    if (simUI.distNum) {
      simUI.distNum.addEventListener("input", () => {
        if (sim.mode !== "speed-distance") return;
        const res = TwinMath.validateDistance(simUI.distNum.value);
        if (res.ok) {
          showSimError("");
          setDistance(res.value);
        } else {
          showSimError(res.message, simUI.distNum);
        }
      });
      simUI.distNum.addEventListener("change", () => {
        if (sim.mode !== "speed-distance") return;
        const res = TwinMath.validateDistance(simUI.distNum.value);
        if (!res.ok) {
          simUI.distNum.value = sim.distance.toFixed(2);
          showSimError("");
        }
      });
    }

    if (simUI.timeRange) {
      simUI.timeRange.addEventListener("input", () => {
        if (sim.mode !== "speed-time") return;
        showSimError("");
        setTotalTime(Number(simUI.timeRange.value));
      });
    }

    if (simUI.timeNum) {
      simUI.timeNum.addEventListener("input", () => {
        if (sim.mode !== "speed-time") return;
        const res = TwinMath.validateTime(simUI.timeNum.value);
        if (res.ok) {
          showSimError("");
          setTotalTime(res.value);
        } else {
          showSimError(res.message, simUI.timeNum);
        }
      });
      simUI.timeNum.addEventListener("change", () => {
        if (sim.mode !== "speed-time") return;
        const res = TwinMath.validateTime(simUI.timeNum.value);
        if (!res.ok) {
          simUI.timeNum.value = sim.total.toFixed(2);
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

    // Single Authoritative rAF Simulation Animation Loop (Phase 11)
    function stopAnimationLoop() {
      sim.playing = false;
      if (sim.rafId !== null) {
        cancelAnimationFrame(sim.rafId);
        sim.rafId = null;
      }
    }

    function simFrame(timestamp) {
      if (!sim.playing) return;
      const dt = Math.min((timestamp - sim.lastTimestamp) / 1000, 0.1);
      sim.lastTimestamp = timestamp;

      sim.progress = Math.min(1, sim.progress + (dt * sim.speed) / BASE_SIM_SECONDS);
      updateSimulationUI();

      if (sim.progress >= 1) {
        stopAnimationLoop();
        setSimulationButtons();
        updateSimulationFacts();
        return;
      }
      sim.rafId = requestAnimationFrame(simFrame);
    }

    if (simUI.playBtn) {
      simUI.playBtn.addEventListener("click", () => {
        if (sim.playing) return;
        if (sim.progress >= 1) sim.progress = 0;
        sim.playing = true;
        sim.lastTimestamp = performance.now();
        setSimulationButtons();
        sim.rafId = requestAnimationFrame(simFrame);
      });
    }

    if (simUI.pauseBtn) {
      simUI.pauseBtn.addEventListener("click", () => {
        stopAnimationLoop();
        setSimulationButtons();
      });
    }

    if (simUI.resetBtn) {
      simUI.resetBtn.addEventListener("click", () => {
        stopAnimationLoop();
        sim.progress = 0;
        showSimError("");
        setSimulationButtons();
        updateSimulationUI();
        updateSimulationFacts();
      });
    }

    if (simUI.replayBtn) {
      simUI.replayBtn.addEventListener("click", () => {
        stopAnimationLoop();
        sim.progress = 0;
        sim.playing = true;
        sim.lastTimestamp = performance.now();
        setSimulationButtons();
        updateSimulationUI();
        sim.rafId = requestAnimationFrame(simFrame);
      });
    }

    /* ---------- 9. Minkowski Spacetime 2D Diagram (Phase 10) ---------- */
    const DIAGRAM_CONFIG = { left: 95, top: 36, size: 410 };

    function calculateStep(range, targetTicks) {
      const raw = Math.max(0.1, range) / targetTicks;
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
    let showDiagramTicks = true;
    let showDiagramAxes = true;

    const toggleSimul = $("toggleSimultaneity");
    if (toggleSimul) {
      toggleSimul.addEventListener("change", () => {
        showSimultaneity = toggleSimul.checked;
        renderSpacetimeDiagram();
      });
    }

    const toggleDiagTicks = $("toggleDiagramTicks");
    if (toggleDiagTicks) {
      toggleDiagTicks.addEventListener("change", () => {
        showDiagramTicks = toggleDiagTicks.checked;
        renderSpacetimeDiagram();
      });
    }

    const toggleDiagAxes = $("toggleDiagramAxes");
    if (toggleDiagAxes) {
      toggleDiagAxes.addEventListener("change", () => {
        showDiagramAxes = toggleDiagAxes.checked;
        renderSpacetimeDiagram();
      });
    }

    function renderSpacetimeDiagram() {
      const svg = $("diagramSvg");
      if (!svg) return;

      const T = Math.max(1, sim.total);
      const beta = sim.beta;
      const gamma = TwinMath.gamma(beta);
      const halfT = T / 2;
      const xTurn = sim.distance;
      const step = calculateStep(T, 5);

      const bottomY = DIAGRAM_CONFIG.top + DIAGRAM_CONFIG.size;
      const rightX = DIAGRAM_CONFIG.left + DIAGRAM_CONFIG.size;

      let html = "";

      // Time Grid (Horizontal lines)
      for (let t = 0; t <= T + 1e-9; t += step) {
        const y = toDiagramY(t, T);
        html += `<line x1="${DIAGRAM_CONFIG.left}" y1="${y}" x2="${rightX}" y2="${y}" stroke="#1f3a66" stroke-opacity="0.45" stroke-width="1"/>`;
        html += `<text x="${DIAGRAM_CONFIG.left - 12}" y="${y + 4}" text-anchor="end" font-size="11.5" fill="#8b9ebf" font-family="var(--font-mono)">${t.toFixed(1)}</text>`;
      }

      // Space Grid (Vertical lines)
      const maxK = Math.floor(halfT / step + 1e-9);
      for (let k = -maxK; k <= maxK; k++) {
        const xv = k * step;
        const x = toDiagramX(xv, T);
        html += `<line x1="${x}" y1="${DIAGRAM_CONFIG.top}" x2="${x}" y2="${bottomY}" stroke="#1f3a66" stroke-opacity="0.45" stroke-width="1"/>`;
        html += `<text x="${x}" y="${bottomY + 20}" text-anchor="middle" font-size="11.5" fill="#8b9ebf" font-family="var(--font-mono)">${xv.toFixed(1)}</text>`;
      }

      // Frame Boundary & Axis Labels
      html += `<rect x="${DIAGRAM_CONFIG.left}" y="${DIAGRAM_CONFIG.top}" width="${DIAGRAM_CONFIG.size}" height="${DIAGRAM_CONFIG.size}" fill="none" stroke="#2d5591" stroke-width="1.5"/>`;
      html += `<text x="${DIAGRAM_CONFIG.left + DIAGRAM_CONFIG.size / 2}" y="${bottomY + 48}" text-anchor="middle" font-size="13" font-weight="600" fill="#f0f6fc">Position x in Earth Frame (light-years)</text>`;
      html += `<text transform="translate(24 ${DIAGRAM_CONFIG.top + DIAGRAM_CONFIG.size / 2}) rotate(-90)" text-anchor="middle" font-size="13" font-weight="600" fill="#f0f6fc">Time t in Earth Frame (years)</text>`;

      // Light Cone (45-degree rays from departure)
      html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(halfT, T)}" y2="${toDiagramY(halfT, T)}" stroke="#93abd0" stroke-dasharray="4 5" stroke-width="1.4"/>`;
      html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(-halfT, T)}" y2="${toDiagramY(halfT, T)}" stroke="#93abd0" stroke-dasharray="4 5" stroke-width="1.4"/>`;
      html += `<text x="${toDiagramX(-halfT * 0.55, T) - 6}" y="${toDiagramY(halfT * 0.55, T) - 8}" text-anchor="end" font-size="11" fill="#93abd0">Light Ray (c = 1)</text>`;

      // Moving Coordinate Axes (t', x' and t'', x'')
      if (showDiagramAxes && beta > 0.02) {
        // Outbound x' axis (t = beta * x)
        const xEdge = halfT;
        html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(xEdge, T)}" y2="${toDiagramY(beta * xEdge, T)}" stroke="#f59e0b" stroke-width="1.3" stroke-dasharray="6 4" opacity="0.75"/>`;
        html += `<text x="${toDiagramX(xEdge, T) + 6}" y="${toDiagramY(beta * xEdge, T) + 4}" font-size="11" fill="#fbbf24" font-family="var(--font-mono)">x' (t'=0)</text>`;

        // Return x'' axis through turnaround (t = T/2 - beta*(x - xTurn))
        const tRetAtEdge = halfT - beta * (xEdge - xTurn);
        const tRetAt0 = TwinMath.simultaneousEarthTimeReturn(halfT, xTurn, beta);
        html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(tRetAt0, T)}" x2="${toDiagramX(xEdge, T)}" y2="${toDiagramY(tRetAtEdge, T)}" stroke="#10b981" stroke-width="1.3" stroke-dasharray="6 4" opacity="0.75"/>`;
        html += `<text x="${toDiagramX(xEdge, T) + 6}" y="${toDiagramY(tRetAtEdge, T) + 4}" font-size="11" fill="#34d399" font-family="var(--font-mono)">x'' (return)</text>`;
      }

      // Simultaneity Lines & Turnaround Simultaneity Gap
      if (showSimultaneity && beta > 0.02) {
        const tEOut = TwinMath.simultaneousEarthTimeOutbound(halfT, xTurn, beta);
        const tERet = TwinMath.simultaneousEarthTimeReturn(halfT, xTurn, beta);

        // Outbound simultaneity line at Turnaround
        html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(tEOut, T)}" x2="${toDiagramX(xTurn, T)}" y2="${toDiagramY(halfT, T)}" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.85"/>`;
        html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(tEOut, T)}" r="4" fill="#f59e0b"/>`;
        html += `<text x="${toDiagramX(0, T) - 10}" y="${toDiagramY(tEOut, T) + 4}" text-anchor="end" font-size="10.5" fill="#fbbf24" font-family="var(--font-mono)">t_E=${tEOut.toFixed(2)}y</text>`;

        // Return simultaneity line at Turnaround
        html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(tERet, T)}" x2="${toDiagramX(xTurn, T)}" y2="${toDiagramY(halfT, T)}" stroke="#10b981" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.85"/>`;
        html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(tERet, T)}" r="4" fill="#10b981"/>`;
        html += `<text x="${toDiagramX(0, T) - 10}" y="${toDiagramY(tERet, T) + 4}" text-anchor="end" font-size="10.5" fill="#34d399" font-family="var(--font-mono)">t_E=${tERet.toFixed(2)}y</text>`;
      }

      // Earth Twin Worldline (Vertical Cyan Line at x = 0)
      html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(0, T)}" y2="${toDiagramY(T, T)}" stroke="#00f0ff" stroke-width="3.5"/>`;

      // Traveler Worldline (Outbound: Amber, Return: Emerald Green)
      html += `<line x1="${toDiagramX(0, T)}" y1="${toDiagramY(0, T)}" x2="${toDiagramX(xTurn, T)}" y2="${toDiagramY(halfT, T)}" stroke="#f59e0b" stroke-width="3.5"/>`;
      html += `<line x1="${toDiagramX(xTurn, T)}" y1="${toDiagramY(halfT, T)}" x2="${toDiagramX(0, T)}" y2="${toDiagramY(T, T)}" stroke="#10b981" stroke-width="3.5"/>`;

      // Proper-Time Ticks on 2D Diagram
      if (showDiagramTicks) {
        const tauTotal = TwinMath.travelerTime(T, beta);
        const tickStep = T <= 15 ? 1 : T <= 35 ? 2 : T <= 70 ? 5 : 10;

        for (let t = tickStep; t < T - 1e-6; t += tickStep) {
          html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(t, T)}" r="2.8" fill="#00f0ff"/>`;
        }

        if (beta > 0.02) {
          const tauHalf = TwinMath.travelerTime(halfT, beta);
          for (let tau = tickStep; tau < tauTotal - 1e-6; tau += tickStep) {
            let tCoord, xCoord, color;
            if (tau <= tauHalf) {
              tCoord = tau * gamma;
              xCoord = beta * tCoord;
              color = "#f59e0b";
            } else {
              tCoord = halfT + (tau - tauHalf) * gamma;
              xCoord = beta * (T - tCoord);
              color = "#10b981";
            }
            html += `<circle cx="${toDiagramX(xCoord, T)}" cy="${toDiagramY(tCoord, T)}" r="3" fill="${color}"/>`;
          }
        }
      }

      // Event Markers: Departure, Turnaround, Reunion
      html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(0, T)}" r="5.5" fill="#ffffff" stroke="#00f0ff" stroke-width="2"/>`;
      html += `<text x="${toDiagramX(0, T) + 12}" y="${toDiagramY(0, T) - 6}" font-size="11.5" fill="#ffffff" font-weight="600">Departure (0, 0)</text>`;

      html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(T, T)}" r="5.5" fill="#ffffff" stroke="#10b981" stroke-width="2"/>`;
      html += `<text x="${toDiagramX(0, T) + 12}" y="${toDiagramY(T, T) + 16}" font-size="11.5" fill="#ffffff" font-weight="600">Reunion (${T.toFixed(1)}, 0)</text>`;

      if (xTurn > 0) {
        html += `<circle cx="${toDiagramX(xTurn, T)}" cy="${toDiagramY(halfT, T)}" r="6" fill="#f59e0b" stroke="#ffffff" stroke-width="1.5"/>`;
        const labelRight = xTurn < halfT * 0.45;
        html += `<text x="${toDiagramX(xTurn, T) + (labelRight ? 12 : -12)}" y="${toDiagramY(halfT, T) + 4}" text-anchor="${labelRight ? "start" : "end"}" font-size="11.5" fill="#f59e0b" font-weight="600">Turnaround (${halfT.toFixed(1)}, ${xTurn.toFixed(1)})</text>`;
      }

      // Synchronized Live Simulation Markers
      html += `<line class="dSimulNow" x1="${DIAGRAM_CONFIG.left}" y1="${bottomY}" x2="${rightX}" y2="${bottomY}" stroke="#00f0ff" stroke-width="1.3" stroke-dasharray="3 4" opacity="0.65"/>`;
      html += `<circle class="dMarkerEarth" cx="${toDiagramX(0, T)}" cy="${bottomY}" r="6" fill="#00f0ff" stroke="#030712" stroke-width="2"/>`;
      html += `<circle class="dMarkerShip" cx="${toDiagramX(0, T)}" cy="${bottomY}" r="6" fill="#f59e0b" stroke="#030712" stroke-width="2"/>`;

      svg.innerHTML = html;
      if (simUI.stage2dSvg && simUI.stage2dSvg !== svg) {
        simUI.stage2dSvg.innerHTML = html;
      }
      updateDiagramMarkers();
    }

    function updateDiagramMarkers() {
      const T = Math.max(1, sim.total);
      const t = sim.progress * T;
      const y = toDiagramY(t, T);
      const x = toDiagramX(TwinMath.position(t, T, sim.beta), T);

      document.querySelectorAll(".dSimulNow").forEach((el) => {
        el.setAttribute("y1", y);
        el.setAttribute("y2", y);
      });
      document.querySelectorAll(".dMarkerEarth").forEach((el) => {
        el.setAttribute("cy", y);
      });
      document.querySelectorAll(".dMarkerShip").forEach((el) => {
        el.setAttribute("cx", x);
        el.setAttribute("cy", y);
        el.setAttribute("fill", sim.progress <= 0.5 ? "#f59e0b" : "#fbbf24");
      });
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
