/* =====================================================================
   TWIN PARADOX LAB — SCRIPT.JS
   Scientific Simulation Engine, Minkowski Visualizer, & Project Planner
   ===================================================================== */

/* ---------- 1. TwinMath: Pure Idealized Special Relativity ---------- */
const TwinMath = {
  MAX_BETA: 0.99,
  MIN_TIME: 1,
  MAX_TIME: 100,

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

  /* Max turnaround distance from Earth (light-years) */
  maxDistance(totalTime, beta) {
    return (beta * totalTime) / 2;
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

      // Active Section Highlighting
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

    /* ---------- 5. Interactive Journey Explainer (Part 7) ---------- */
    const JOURNEY_STAGES = [
      {
        id: 1,
        title: "Stage 01: Departure & Outbound Travel",
        badge: "Outbound Flight",
        text: "The twins start together on Earth with their clocks synchronized at t = 0. The traveling twin accelerates into deep space and then coasts at a constant relativistic speed beta = v/c. In Earth's inertial frame, time on the moving ship dilates by gamma = 1/sqrt(1 - beta^2). While in uniform motion, each twin observes the other's clock ticking slower, which creates the apparent paradox.",
        draw(svg) {
          svg.innerHTML = `
            <defs>
              <radialGradient id="stageEarthGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#80d8ff"/>
                <stop offset="60%" stop-color="#2563eb"/>
                <stop offset="100%" stop-color="#0a1d3d"/>
              </radialGradient>
            </defs>
            <!-- Track Line -->
            <line x1="80" y1="110" x2="380" y2="110" stroke="#1f3a66" stroke-width="2" stroke-dasharray="4 6"/>
            <!-- Earth -->
            <circle cx="80" cy="110" r="32" fill="url(#stageEarthGrad)"/>
            <text x="80" y="165" text-anchor="middle" font-size="12" fill="#80d8ff" font-weight="600">Earth Twin</text>
            <text x="80" y="182" text-anchor="middle" font-size="11" fill="#93abd0">t_earth = 2.0 y</text>
            <!-- Outbound Spacecraft moving right -->
            <g transform="translate(260 110)">
              <polygon points="-24,-4 -36,0 -24,4 -20,0" fill="#f59e0b"/>
              <polygon points="18,0 -16,-9 -10,0 -16,9" fill="#f0f6fc"/>
              <polygon points="12,0 -12,-5 -8,0 -12,5" fill="#00f0ff"/>
              <text x="0" y="-22" text-anchor="middle" font-size="12" fill="#f59e0b" font-weight="600">Traveler (&rarr; 0.6c)</text>
              <text x="0" y="32" text-anchor="middle" font-size="11" fill="#f59e0b">tau = 1.6 y</text>
            </g>
            <!-- Light Signals -->
            <path d="M90 100 Q 170 80, 250 100" fill="none" stroke="#00f0ff" stroke-width="1.5" stroke-dasharray="3 3"/>
            <text x="170" y="75" text-anchor="middle" font-size="11" fill="#00f0ff">Outgoing Doppler Radio Signals</text>
          `;
        }
      },
      {
        id: 2,
        title: "Stage 02: The Turnaround Event",
        badge: "Symmetry Break",
        text: "At the halfway point in Earth's frame, the traveler fires engines to reverse direction toward Earth. Crucially: the traveler changes inertial reference frames. In special relativity, an observer's line of simultaneity (what events across space they consider to be happening 'right now') has slope proportional to velocity. During turnaround, this line of simultaneity swivels forward across Earth's timeline. It is this frame transition—not mechanical acceleration forces ticking clocks slower—that breaks the symmetry.",
        draw(svg) {
          svg.innerHTML = `
            <!-- Turnaround Point Visual -->
            <line x1="60" y1="110" x2="380" y2="110" stroke="#1f3a66" stroke-width="2" stroke-dasharray="4 6"/>
            <!-- Turnaround Beacon -->
            <g transform="translate(360 110)">
              <circle cx="0" cy="0" r="24" fill="rgba(245, 158, 11, 0.15)" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 4"/>
              <circle cx="0" cy="0" r="6" fill="#f59e0b"/>
              <text x="0" y="45" text-anchor="middle" font-size="12" fill="#f59e0b" font-weight="600">Turnaround Beacon</text>
            </g>
            <!-- Frame Switch Arc -->
            <path d="M360 70 A 40 40 0 0 0 360 150" fill="none" stroke="#00f0ff" stroke-width="2" stroke-dasharray="3 3"/>
            <!-- Rotating Spacecraft -->
            <g transform="translate(360 110) rotate(180)">
              <polygon points="18,0 -16,-9 -10,0 -16,9" fill="#f0f6fc"/>
              <polygon points="12,0 -12,-5 -8,0 -12,5" fill="#f59e0b"/>
            </g>
            <!-- Earth Marker on Left -->
            <circle cx="60" cy="110" r="20" fill="#2563eb"/>
            <text x="60" y="150" text-anchor="middle" font-size="11" fill="#80d8ff">Earth</text>
            <!-- Simultaneity Shift Bracket -->
            <line x1="60" y1="80" x2="360" y2="100" stroke="#10b981" stroke-width="2" stroke-dasharray="4 4"/>
            <line x1="60" y1="140" x2="360" y2="120" stroke="#10b981" stroke-width="2" stroke-dasharray="4 4"/>
            <text x="210" y="65" text-anchor="middle" font-size="11" fill="#10b981" font-weight="600">Simultaneity Plane Swivel (&Delta;t gap on Earth)</text>
          `;
        }
      },
      {
        id: 3,
        title: "Stage 03: Return & Clock Comparison",
        badge: "Reunion & Proof",
        text: "The traveler returns to Earth at velocity -beta. When the twins reunite in the same reference frame at the same location, their clocks can be directly compared without any ambiguity about simultaneity. The traveler's clock displays a smaller elapsed time than the Earth twin's clock. Both twins agree that the traveling twin is biologically younger because the traveler followed a bent spacetime worldline with less integrated proper time.",
        draw(svg) {
          svg.innerHTML = `
            <defs>
              <radialGradient id="reunionGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#10b981" stop-opacity="0.4"/>
                <stop offset="100%" stop-color="#10b981" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <!-- Reunion Zone -->
            <circle cx="230" cy="110" r="60" fill="url(#reunionGlow)"/>
            <circle cx="230" cy="110" r="32" fill="#2563eb"/>
            <!-- Earth Twin -->
            <g transform="translate(190 100)">
              <circle cx="0" cy="0" r="8" fill="#00f0ff"/>
              <path d="M-6 8 c0 -4 3 -6 6 -6 s6 2 6 6 v8 h-12 z" fill="#00f0ff"/>
              <text x="0" y="-14" text-anchor="middle" font-size="11" fill="#00f0ff" font-weight="700">Earth Twin</text>
              <text x="0" y="32" text-anchor="middle" font-size="12" fill="#00f0ff" font-weight="700">10.00 yrs</text>
            </g>
            <!-- Returned Traveling Twin -->
            <g transform="translate(270 100)">
              <circle cx="0" cy="0" r="8" fill="#f59e0b"/>
              <path d="M-6 8 c0 -4 3 -6 6 -6 s6 2 6 6 v8 h-12 z" fill="#f59e0b"/>
              <text x="0" y="-14" text-anchor="middle" font-size="11" fill="#f59e0b" font-weight="700">Traveler</text>
              <text x="0" y="32" text-anchor="middle" font-size="12" fill="#f59e0b" font-weight="700">8.00 yrs</text>
            </g>
            <!-- Age Difference Callout -->
            <rect x="145" y="170" width="170" height="32" rx="6" fill="#0f2042" stroke="#10b981" stroke-width="1.5"/>
            <text x="230" y="191" text-anchor="middle" font-size="12" fill="#10b981" font-weight="700">Age Difference: 2.00 yrs younger</text>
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

    /* ---------- 6. Digital Relativity Simulator Engine (Part 8 & 9) ---------- */
    const BASE_SIM_SECONDS = 12; // Duration of visual run at 1.0x speed

    const sim = {
      beta: 0.60,
      total: 10,       // Earth-frame duration in years
      progress: 0,     // Normalized 0 to 1
      playing: false,
      speed: 1.0,
      lastTimestamp: 0
    };

    const simUI = {
      betaRange: $("betaRange"),
      betaNum: $("betaNum"),
      betaBadge: $("betaBadge"),
      betaHint: $("betaHint"),
      timeRange: $("timeRange"),
      timeNum: $("timeNum"),
      timeBadge: $("timeBadge"),
      speedSelect: $("speedSelect"),
      playBtn: $("playBtn"),
      pauseBtn: $("pauseBtn"),
      resetBtn: $("resetBtn"),
      simError: $("simError"),
      outEarth: $("outEarth"),
      outShip: $("outShip"),
      outDiff: $("outDiff"),
      outGamma: $("outGamma"),
      outDist: $("outDist"),
      outFinal: $("outFinal"),
      earthClock: $("earthClock"),
      shipClock: $("shipClock"),
      shipGroup: $("shipGroup"),
      shipFlip: $("shipFlip"),
      turnaroundMarker: $("turnaroundMarker"),
      turnDistanceLabel: $("turnDistanceLabel"),
      phaseDeparture: $("phaseDeparture"),
      phaseOutbound: $("phaseOutbound"),
      phaseTurnaround: $("phaseTurnaround"),
      phaseReturn: $("phaseReturn"),
      phaseReunion: $("phaseReunion")
    };

    // Track Geometry Scaling
    const TRACK_ORIGIN = 140; // Screen X of Earth craft position
    const TRACK_SPAN = 620;   // Max screen span when beta = 0.99

    function updateSimulationUI() {
      const tEarth = sim.progress * sim.total;
      const tShip = TwinMath.travelerTime(tEarth, sim.beta);
      const diff = tEarth - tShip;

      // Realtime Clocks
      if (simUI.outEarth) simUI.outEarth.textContent = fmtYears(tEarth);
      if (simUI.outShip) simUI.outShip.textContent = fmtYears(tShip);
      if (simUI.outDiff) simUI.outDiff.textContent = fmtYears(diff);
      if (simUI.earthClock) simUI.earthClock.textContent = fmtYears(tEarth);
      if (simUI.shipClock) simUI.shipClock.textContent = fmtYears(tShip);

      // Spacecraft Screen Position
      const maxDistance = TwinMath.maxDistance(sim.total, sim.beta);
      const curDist = TwinMath.position(tEarth, sim.total, sim.beta);
      const frac = maxDistance > 0 ? curDist / maxDistance : 0;
      const betaFactor = sim.beta > 0 ? sim.beta / TwinMath.MAX_BETA : 0;
      const shipX = TRACK_ORIGIN + frac * betaFactor * TRACK_SPAN;

      if (simUI.shipGroup) {
        simUI.shipGroup.setAttribute("transform", `translate(${shipX.toFixed(1)} 120)`);
      }

      // Spacecraft Direction Flip
      const isReturning = sim.progress > 0.5 && sim.beta > 0;
      if (simUI.shipFlip) {
        simUI.shipFlip.setAttribute("transform", isReturning ? "scale(-1 1)" : "");
      }

      // Turnaround Beacon Marker on Track
      const beaconX = TRACK_ORIGIN + betaFactor * TRACK_SPAN;
      if (simUI.turnaroundMarker) {
        simUI.turnaroundMarker.setAttribute("transform", `translate(${beaconX.toFixed(1)} 120)`);
      }
      if (simUI.turnDistanceLabel) {
        simUI.turnDistanceLabel.textContent = `Max Turnaround: ${maxDistance.toFixed(2)} ly`;
      }

      // Phase Indicators
      const p = sim.progress;
      const setPhase = (el, active) => el && el.classList.toggle("active", active);
      setPhase(simUI.phaseDeparture, p === 0);
      setPhase(simUI.phaseOutbound, p > 0 && p < 0.48);
      setPhase(simUI.phaseTurnaround, p >= 0.48 && p <= 0.52);
      setPhase(simUI.phaseReturn, p > 0.52 && p < 1);
      setPhase(simUI.phaseReunion, p >= 1);

      // Sync Spacetime Diagram Markers
      updateDiagramMarkers();
    }

    function updateSimulationFacts() {
      const fullTraveler = TwinMath.travelerTime(sim.total, sim.beta);
      const fullDiff = sim.total - fullTraveler;
      const gammaVal = TwinMath.gamma(sim.beta);
      const maxDist = TwinMath.maxDistance(sim.total, sim.beta);

      if (simUI.betaBadge) simUI.betaBadge.textContent = `\u03B2 = ${sim.beta.toFixed(2)}`;
      if (simUI.timeBadge) simUI.timeBadge.textContent = `T = ${sim.total.toFixed(1)} yrs`;
      if (simUI.betaHint) {
        const kms = Math.round(sim.beta * 299792.458);
        simUI.betaHint.textContent = `v = ${sim.beta.toFixed(2)}c (${kms.toLocaleString()} km/s)`;
      }
      if (simUI.outGamma) simUI.outGamma.textContent = Number.isFinite(gammaVal) ? gammaVal.toFixed(3) : "\u221E";
      if (simUI.outDist) simUI.outDist.textContent = `${maxDist.toFixed(2)} light-years`;

      if (simUI.outFinal) {
        if (sim.progress >= 1) {
          simUI.outFinal.textContent = `Reunion complete: Earth ${sim.total.toFixed(2)} y, Traveler ${fullTraveler.toFixed(2)} y (\u0394t = ${fullDiff.toFixed(2)} y)`;
        } else {
          simUI.outFinal.textContent = `Projected: Earth ${sim.total.toFixed(2)} y, Traveler ${fullTraveler.toFixed(2)} y (\u0394t = ${fullDiff.toFixed(2)} y)`;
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
      [simUI.betaNum, simUI.timeNum].forEach((inp) => inp && inp.classList.remove("invalid"));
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
      applySimulationParameters();
    }

    function setTotalTime(val) {
      sim.total = val;
      if (simUI.timeRange) simUI.timeRange.value = val;
      if (simUI.timeNum && document.activeElement !== simUI.timeNum) simUI.timeNum.value = val;
      applySimulationParameters();
    }

    // Input Event Bindings
    if (simUI.betaRange) {
      simUI.betaRange.addEventListener("input", function () {
        showSimError("");
        setBeta(Number(simUI.betaRange.value));
      });
    }

    if (simUI.betaNum) {
      simUI.betaNum.addEventListener("input", function () {
        const res = TwinMath.validateBeta(simUI.betaNum.value);
        if (res.ok) {
          showSimError("");
          setBeta(res.value);
        } else {
          showSimError(res.message, simUI.betaNum);
        }
      });
      simUI.betaNum.addEventListener("change", function () {
        const res = TwinMath.validateBeta(simUI.betaNum.value);
        if (!res.ok) {
          simUI.betaNum.value = sim.beta;
          showSimError("");
        }
      });
    }

    if (simUI.timeRange) {
      simUI.timeRange.addEventListener("input", function () {
        showSimError("");
        setTotalTime(Number(simUI.timeRange.value));
      });
    }

    if (simUI.timeNum) {
      simUI.timeNum.addEventListener("input", function () {
        const res = TwinMath.validateTime(simUI.timeNum.value);
        if (res.ok) {
          showSimError("");
          setTotalTime(res.value);
        } else {
          showSimError(res.message, simUI.timeNum);
        }
      });
      simUI.timeNum.addEventListener("change", function () {
        const res = TwinMath.validateTime(simUI.timeNum.value);
        if (!res.ok) {
          simUI.timeNum.value = sim.total;
          showSimError("");
        }
      });
    }

    if (simUI.speedSelect) {
      simUI.speedSelect.addEventListener("change", function () {
        const val = Number(simUI.speedSelect.value);
        sim.speed = Number.isFinite(val) && val > 0 ? val : 1.0;
      });
    }

    // Animation Loop
    function simFrame(timestamp) {
      if (!sim.playing) return;
      const dt = Math.min((timestamp - sim.lastTimestamp) / 1000, 0.1); // Cap delta on lag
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
      simUI.playBtn.addEventListener("click", function () {
        if (sim.playing) return;
        if (sim.progress >= 1) sim.progress = 0; // Restart from departure if at end
        sim.playing = true;
        sim.lastTimestamp = performance.now();
        setSimulationButtons();
        requestAnimationFrame(simFrame);
      });
    }

    if (simUI.pauseBtn) {
      simUI.pauseBtn.addEventListener("click", function () {
        sim.playing = false;
        setSimulationButtons();
      });
    }

    if (simUI.resetBtn) {
      simUI.resetBtn.addEventListener("click", function () {
        sim.playing = false;
        sim.progress = 0;
        showSimError("");
        setSimulationButtons();
        updateSimulationUI();
        updateSimulationFacts();
      });
    }

    /* ---------- 7. Minkowski Spacetime Diagram (Part 10) ---------- */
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
      toggleSimul.addEventListener("change", function () {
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

      // Traveler Worldline (Outbound to Turnaround, Return to Reunion)
      html += `<polyline points="${toDiagramX(0, T)},${toDiagramY(0, T)} ${toDiagramX(xTurn, T)},${toDiagramY(halfT, T)} ${toDiagramX(0, T)},${toDiagramY(T, T)}" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linejoin="round"/>`;

      // Traveler Moving Coordinate Lines of Simultaneity (Slope = +beta outbound, -beta return)
      if (showSimultaneity && beta > 0.05) {
        const numLines = 4;
        for (let i = 1; i <= numLines; i++) {
          // Outbound simultaneity lines: t - t0 = beta * (x - x0) => t = t0 + beta * (x - x0)
          const tOut = (halfT / (numLines + 1)) * i;
          const xOut = beta * tOut;
          const yOut = toDiagramY(tOut, T);
          const xOutPx = toDiagramX(xOut, T);

          // Line from Earth axis (x = 0) to beyond craft
          const tAtEarth = tOut - beta * xOut; // t0 * (1 - beta^2)
          const yAtEarth = toDiagramY(tAtEarth, T);
          const xAtEarthPx = toDiagramX(0, T);

          html += `<line x1="${xAtEarthPx}" y1="${yAtEarth}" x2="${xOutPx + 30}" y2="${yOut - 30 * beta}" stroke="#10b981" stroke-width="1" stroke-dasharray="3 4" opacity="0.7"/>`;

          // Return simultaneity lines: slope = -beta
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
      // Departure (0, 0)
      html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(0, T)}" r="5.5" fill="#ffffff" stroke="#00f0ff" stroke-width="2"/>`;
      html += `<text x="${toDiagramX(0, T) + 12}" y="${toDiagramY(0, T) - 6}" font-size="12" fill="#ffffff" font-weight="600">Departure (0, 0)</text>`;

      // Reunion (0, T)
      html += `<circle cx="${toDiagramX(0, T)}" cy="${toDiagramY(T, T)}" r="5.5" fill="#ffffff" stroke="#10b981" stroke-width="2"/>`;
      html += `<text x="${toDiagramX(0, T) + 12}" y="${toDiagramY(T, T) + 16}" font-size="12" fill="#ffffff" font-weight="600">Reunion (0, T)</text>`;

      // Turnaround (xTurn, halfT)
      html += `<circle cx="${toDiagramX(xTurn, T)}" cy="${toDiagramY(halfT, T)}" r="6.5" fill="#f59e0b" stroke="#ffffff" stroke-width="1.5"/>`;
      const labelRight = xTurn < halfT * 0.45;
      html += `<text x="${toDiagramX(xTurn, T) + (labelRight ? 14 : -14)}" y="${toDiagramY(halfT, T) + 4}" text-anchor="${labelRight ? "start" : "end"}" font-size="12" fill="#f59e0b" font-weight="600">Turnaround (${xTurn.toFixed(1)} ly, ${halfT.toFixed(1)} y)</text>`;

      // Dynamic Live Markers (Synchronized with simulation)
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
    }

    /* ---------- 8. Ten-Stage Project Roadmap (Part 11) ---------- */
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

    // Load saved statuses while preserving existing user data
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

        select.addEventListener("change", function () {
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
      resetRoadmapBtn.addEventListener("click", function () {
        if (window.confirm("Reset all 10 roadmap stages to 'Not Started'?")) {
          roadmapStatuses = ROADMAP_STAGES.map(() => ROADMAP_STATUSES[0]);
          store.set(KEYS.roadmap, roadmapStatuses);
          renderRoadmap();
        }
      });
    }

    renderRoadmap();

    /* ---------- 9. Engineering Notes Journal (Part 12) ---------- */
    const NOTE_CATEGORIES = [
      { key: "ideas", label: "Project Ideas & Theoretical Concepts", hint: "Core conceptual insights, physical analogies, and research goals..." },
      { key: "components", label: "Required Hardware & Electronics", hint: "Motors, rollers, fabric weave, microcontrollers, wiring, frame materials..." },
      { key: "budget", label: "Budget & Sourcing Estimates", hint: "Component quotations, procurement links, vendor costs, and project spending..." },
      { key: "problems", label: "Encountered Technical Challenges", hint: "Mechanical friction, sensor drift, timing discrepancies, calibration issues..." },
      { key: "solutions", label: "Engineered Solutions & Fixes", hint: "Hardware adaptations, code revisions, calibration routines that resolved bugs..." },
      { key: "next", label: "Next Action Items & Presentation Prep", hint: "Upcoming testing sessions, slide drafts, presentation rehearsal milestones..." }
    ];

    // Load saved notes while preserving existing user data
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

        textarea.addEventListener("input", function () {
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

      window.addEventListener("beforeunload", function () {
        if (noteDebounceTimer) {
          clearTimeout(noteDebounceTimer);
          store.set(KEYS.notes, userNotes);
        }
      });
    })();

    // Modal Confirmation for Clearing Notes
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

    /* ---------- 10. Initialization ---------- */
    applySimulationParameters();
    setSimulationButtons();
  });
}
