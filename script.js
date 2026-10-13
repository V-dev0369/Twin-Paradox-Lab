/* =====================================================================
   Twin Paradox Lab  -  script.js
   Sections:
     1. TwinMath      - pure calculation functions (no page access)
     2. Storage       - safe localStorage helpers
     3. Stars, nav
     4. Roadmap       - 10 stages with saved status
     5. Simulation    - controls, animation loop, readouts
     6. Diagram       - SVG spacetime diagram
     7. Notes         - saved text areas
   ===================================================================== */

/* ---------- 1. TwinMath: idealized special relativity ---------- */
const TwinMath = {
  MAX_BETA: 0.99,
  MIN_TIME: 1,
  MAX_TIME: 100,

  /* Lorentz factor gamma = 1 / sqrt(1 - beta^2) */
  gamma(beta) {
    return 1 / Math.sqrt(1 - beta * beta);
  },

  /* travelerTime = earthTime * sqrt(1 - beta^2)  (proper time of the traveler) */
  travelerTime(earthTime, beta) {
    return earthTime * Math.sqrt(1 - beta * beta);
  },

  /* How much older the Earth twin is */
  ageDifference(earthTime, beta) {
    return earthTime - TwinMath.travelerTime(earthTime, beta);
  },

  /* Distance from Earth (light-years) at Earth-frame time t (years).
     Constant speed out for the first half, constant speed back for the second half. */
  position(t, totalTime, beta) {
    const half = totalTime / 2;
    return t <= half ? beta * t : beta * (totalTime - t);
  },

  /* Input checks. Return { ok, value } or { ok:false, message } */
  validateBeta(raw) {
    const text = String(raw).trim();
    const v = Number(text);
    if (text === "" || !Number.isFinite(v)) {
      return { ok: false, message: "Enter a number between 0 and 0.99 for the velocity." };
    }
    if (v < 0 || v > TwinMath.MAX_BETA) {
      return { ok: false, message: "Velocity must be between 0 and 0.99 (as a fraction of c). Light speed itself cannot be reached." };
    }
    return { ok: true, value: v };
  },

  validateTime(raw) {
    const text = String(raw).trim();
    const v = Number(text);
    if (text === "" || !Number.isFinite(v)) {
      return { ok: false, message: "Enter a number of years for the journey time." };
    }
    if (v < TwinMath.MIN_TIME || v > TwinMath.MAX_TIME) {
      return { ok: false, message: "Journey time must be between " + TwinMath.MIN_TIME + " and " + TwinMath.MAX_TIME + " years." };
    }
    return { ok: true, value: v };
  }
};

/* Allow the maths to be tested outside the browser (e.g. with Node) */
if (typeof module !== "undefined" && module.exports) {
  module.exports = TwinMath;
}

/* Everything below needs the web page */
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const $ = (id) => document.getElementById(id);
    const fmtYears = (n) => n.toFixed(2) + " years";
    const SVG_NS = "http://www.w3.org/2000/svg";

    /* ---------- 2. Storage ---------- */
    const KEYS = { roadmap: "relativityLab.roadmap", notes: "relativityLab.notes" };
    let storageBroken = false;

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
          storageBroken = true;
          $("storageWarning").hidden = false;
          return false;
        }
      }
    };

    /* ---------- 3. Stars and navigation ---------- */
    (function makeStars() {
      const box = $("stars");
      for (let i = 0; i < 90; i++) {
        const s = document.createElement("span");
        const size = Math.random() < 0.85 ? 1.5 : 2.5;
        s.style.width = s.style.height = size + "px";
        s.style.left = Math.random() * 100 + "%";
        s.style.top = Math.random() * 100 + "%";
        s.style.animationDelay = (Math.random() * 4).toFixed(2) + "s";
        s.style.animationDuration = (3 + Math.random() * 4).toFixed(2) + "s";
        box.appendChild(s);
      }
    })();

    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion && $("heroSvg").pauseAnimations) {
      $("heroSvg").pauseAnimations();
    }

    /* Highlight the nav link of the section currently in view */
    (function navHighlight() {
      const links = Array.from(document.querySelectorAll("[data-nav]"));
      const sections = links.map((a) => document.querySelector(a.getAttribute("href")));
      function update() {
        const y = window.scrollY + 120;
        let current = 0;
        sections.forEach((sec, i) => {
          if (sec && sec.offsetTop <= y) current = i;
        });
        if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) {
          current = sections.length - 1;
        }
        links.forEach((a, i) => a.classList.toggle("active", i === current));
      }
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      update();
    })();

    /* ---------- 4. Roadmap ---------- */
    const STATUSES = ["Not Started", "In Progress", "Completed"];
    const STAGES = [
      { title: "Understand the Twin Paradox", desc: "Read about the paradox and be able to explain why the traveling twin ends up younger." },
      { title: "Study the physics and equations", desc: "Learn time dilation, the Lorentz factor, proper time and the worldline picture." },
      { title: "Design the physical model", desc: "Sketch how a moving coordinate-system fabric will show motion, turnaround and return." },
      { title: "Select materials and components", desc: "Choose the fabric, frame, motors, sensors and controller, and check the budget." },
      { title: "Build the mechanical structure", desc: "Assemble the frame, track and fabric mounts so they are stable and safe." },
      { title: "Implement movement and controls", desc: "Add motors and controls for outbound motion, turnaround and return." },
      { title: "Create the spacetime visualization", desc: "Make the spacetime diagram and tie it to the motion of the model." },
      { title: "Test the physical model", desc: "Run the model repeatedly, record problems and fix them." },
      { title: "Validate the calculations", desc: "Compare the simulation results with hand calculations and known examples." },
      { title: "Prepare the final demonstration", desc: "Rehearse the explanation, prepare the display and write the report." }
    ];

    // Saved format: array of 10 status strings. Anything invalid falls back to Not Started.
    let statuses = (function load() {
      const saved = store.get(KEYS.roadmap, []);
      return STAGES.map((_, i) => (Array.isArray(saved) && STATUSES.includes(saved[i]) ? saved[i] : STATUSES[0]));
    })();

    function renderRoadmap() {
      const list = $("roadmap");
      list.innerHTML = "";
      STAGES.forEach((stage, i) => {
        const li = document.createElement("li");
        li.className = "stage-item";
        li.dataset.status = statuses[i];

        const num = document.createElement("div");
        num.className = "stage-num";
        num.textContent = i + 1;
        num.setAttribute("aria-label", "Stage " + (i + 1));

        const body = document.createElement("div");
        const h = document.createElement("h3");
        h.textContent = stage.title;
        const p = document.createElement("p");
        p.textContent = stage.desc;
        body.append(h, p);

        const wrap = document.createElement("div");
        wrap.className = "stage-select";
        const sel = document.createElement("select");
        sel.id = "status-" + i;
        sel.setAttribute("aria-label", "Status for stage " + (i + 1) + ": " + stage.title);
        STATUSES.forEach((s) => {
          const o = document.createElement("option");
          o.value = s;
          o.textContent = s;
          if (s === statuses[i]) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener("change", function () {
          statuses[i] = sel.value;
          li.dataset.status = sel.value;
          store.set(KEYS.roadmap, statuses);
          updateProgress();
        });
        wrap.appendChild(sel);

        li.append(num, body, wrap);
        list.appendChild(li);
      });
      updateProgress();
    }

    function updateProgress() {
      const done = statuses.filter((s) => s === "Completed").length;
      const active = statuses.filter((s) => s === "In Progress").length;
      $("progressText").textContent = done + " of " + STAGES.length + " stages completed" + (active ? " (" + active + " in progress)" : "");
      $("progressFill").style.width = (done / STAGES.length) * 100 + "%";
      $("progressBar").setAttribute("aria-valuenow", done);
    }

    $("resetRoadmap").addEventListener("click", function () {
      if (window.confirm("Set every stage back to Not Started?")) {
        statuses = STAGES.map(() => STATUSES[0]);
        store.set(KEYS.roadmap, statuses);
        renderRoadmap();
      }
    });

    renderRoadmap();

    /* ---------- 5. Simulation ---------- */
    const BASE_DURATION = 12; // seconds of real time for one full trip at "Normal" speed
    const sim = {
      beta: 0.6,
      total: 10,        // Earth-frame journey time, years
      progress: 0,      // 0 to 1 through the journey
      playing: false,
      speed: 1,         // display speed multiplier only, never used in the physics
      lastStamp: 0
    };

    const el = {
      betaRange: $("betaRange"), betaNum: $("betaNum"), betaHint: $("betaHint"),
      timeRange: $("timeRange"), timeNum: $("timeNum"),
      speed: $("speedSelect"),
      play: $("playBtn"), pause: $("pauseBtn"), reset: $("resetBtn"),
      error: $("simError"),
      outEarth: $("outEarth"), outShip: $("outShip"), outDiff: $("outDiff"),
      outGamma: $("outGamma"), outDist: $("outDist"), outFinal: $("outFinal"),
      earthClock: $("earthClock"), shipClock: $("shipClock"),
      shipGroup: $("shipGroup"), shipFlip: $("shipFlip")
    };

    const TRACK_START = 150;   // screen x of spacecraft at Earth
    const TRACK_LENGTH = 590;  // screen length used when beta = 0.99 (display scaling only)

    function renderScene() {
      const t = sim.progress * sim.total;
      const earthTime = t;
      const shipTime = TwinMath.travelerTime(t, sim.beta);
      const diff = earthTime - shipTime;

      el.outEarth.textContent = fmtYears(earthTime);
      el.outShip.textContent = fmtYears(shipTime);
      el.outDiff.textContent = fmtYears(diff);
      el.earthClock.textContent = fmtYears(earthTime);
      el.shipClock.textContent = fmtYears(shipTime);

      // Visual position: fraction of turnaround distance, scaled by beta so faster trips go further
      const maxDist = sim.beta * sim.total / 2;
      const pos = TwinMath.position(t, sim.total, sim.beta);
      const frac = maxDist > 0 ? pos / maxDist : 0;
      const x = TRACK_START + frac * (sim.beta / TwinMath.MAX_BETA) * TRACK_LENGTH;
      el.shipGroup.setAttribute("transform", "translate(" + x.toFixed(1) + " 125)");

      // Face right when going out, left when returning
      const returning = sim.progress > 0.5 && sim.beta > 0;
      el.shipFlip.setAttribute("transform", returning ? "scale(-1 1)" : "");

      updateDiagramMarkers();
    }

    function renderFacts() {
      const full = TwinMath.travelerTime(sim.total, sim.beta);
      el.betaHint.textContent = "v = " + sim.beta.toFixed(2) + "c";
      el.outGamma.textContent = TwinMath.gamma(sim.beta).toFixed(3);
      el.outDist.textContent = (sim.beta * sim.total / 2).toFixed(2) + " light-years";
      el.outFinal.textContent = "Earth " + sim.total.toFixed(2) + " y, traveler " + full.toFixed(2) + " y, difference " + (sim.total - full).toFixed(2) + " y";
    }

    function setButtons() {
      el.play.disabled = sim.playing;
      el.pause.disabled = !sim.playing;
      el.play.textContent = sim.progress > 0 && sim.progress < 1 ? "Resume" : "Play";
    }

    function showError(msg, input) {
      el.error.textContent = msg || "";
      [el.betaNum, el.timeNum].forEach((n) => n.classList.remove("invalid"));
      if (msg && input) input.classList.add("invalid");
    }

    function applyParams() {
      renderFacts();
      renderDiagram();
      renderScene();
    }

    function setBeta(v) {
      sim.beta = v;
      el.betaRange.value = v;
      if (document.activeElement !== el.betaNum) el.betaNum.value = v;
      applyParams();
    }

    function setTotal(v) {
      sim.total = v;
      el.timeRange.value = v;
      if (document.activeElement !== el.timeNum) el.timeNum.value = v;
      applyParams();
    }

    // Velocity: slider
    el.betaRange.addEventListener("input", function () {
      showError("");
      el.betaNum.value = el.betaRange.value;
      setBeta(Number(el.betaRange.value));
    });
    // Velocity: typed number
    el.betaNum.addEventListener("input", function () {
      const r = TwinMath.validateBeta(el.betaNum.value);
      if (r.ok) { showError(""); setBeta(r.value); } else { showError(r.message, el.betaNum); }
    });
    el.betaNum.addEventListener("change", function () {
      const r = TwinMath.validateBeta(el.betaNum.value);
      if (!r.ok) { el.betaNum.value = sim.beta; showError(""); }
    });

    // Journey time: slider
    el.timeRange.addEventListener("input", function () {
      showError("");
      el.timeNum.value = el.timeRange.value;
      setTotal(Number(el.timeRange.value));
    });
    // Journey time: typed number
    el.timeNum.addEventListener("input", function () {
      const r = TwinMath.validateTime(el.timeNum.value);
      if (r.ok) { showError(""); setTotal(r.value); } else { showError(r.message, el.timeNum); }
    });
    el.timeNum.addEventListener("change", function () {
      const r = TwinMath.validateTime(el.timeNum.value);
      if (!r.ok) { el.timeNum.value = sim.total; showError(""); }
    });

    el.speed.addEventListener("change", function () {
      const v = Number(el.speed.value);
      sim.speed = Number.isFinite(v) && v > 0 ? v : 1;
    });

    // Animation loop
    function frame(stamp) {
      if (!sim.playing) return;
      const dt = Math.min((stamp - sim.lastStamp) / 1000, 0.1); // seconds, capped after tab switches
      sim.lastStamp = stamp;
      sim.progress = Math.min(1, sim.progress + (dt * sim.speed) / BASE_DURATION);
      renderScene();
      if (sim.progress >= 1) {
        sim.playing = false;
        setButtons();
        return;
      }
      requestAnimationFrame(frame);
    }

    el.play.addEventListener("click", function () {
      if (sim.playing) return;
      if (sim.progress >= 1) sim.progress = 0;  // replay from the start after finishing
      sim.playing = true;
      sim.lastStamp = performance.now();
      setButtons();
      requestAnimationFrame(frame);
    });

    el.pause.addEventListener("click", function () {
      sim.playing = false;
      setButtons();
    });

    el.reset.addEventListener("click", function () {
      sim.playing = false;
      sim.progress = 0;
      showError("");
      setButtons();
      renderScene();
    });

    /* ---------- 6. Spacetime diagram ---------- */
    const D = { left: 80, top: 30, size: 380 };  // plot box in SVG units (square)

    function niceStep(range, target) {
      const raw = range / target;
      const p = Math.pow(10, Math.floor(Math.log10(raw)));
      const f = raw / p;
      const n = f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10;
      return n * p;
    }
    const tickText = (v) => String(Math.round(v * 100) / 100);

    // x runs from -T/2 to +T/2 and t from 0 to T, so both axes share one scale
    function px(x, T) { return D.left + (x + T / 2) * D.size / T; }
    function py(t, T) { return D.top + D.size - t * D.size / T; }

    function renderDiagram() {
      const T = sim.total, b = sim.beta;
      const half = T / 2;
      const xTurn = b * half;
      const tau = TwinMath.travelerTime(T, b);
      const step = niceStep(T, 5);
      const bottom = D.top + D.size;
      const right = D.left + D.size;
      let s = "";

      // Grid and ticks
      for (let t = 0; t <= T + 1e-9; t += step) {
        const y = py(t, T);
        s += '<line x1="' + D.left + '" y1="' + y + '" x2="' + right + '" y2="' + y + '" stroke="#1f3a66" stroke-opacity="0.5"/>';
        s += '<text x="' + (D.left - 10) + '" y="' + (y + 4) + '" text-anchor="end" font-size="12" fill="#93abd0">' + tickText(t) + '</text>';
      }
      const kMax = Math.floor(half / step + 1e-9);
      for (let k = -kMax; k <= kMax; k++) {
        const xv = k * step;
        const x = px(xv, T);
        s += '<line x1="' + x + '" y1="' + D.top + '" x2="' + x + '" y2="' + bottom + '" stroke="#1f3a66" stroke-opacity="0.5"/>';
        s += '<text x="' + x + '" y="' + (bottom + 18) + '" text-anchor="middle" font-size="12" fill="#93abd0">' + tickText(xv) + '</text>';
      }

      // Frame and axes
      s += '<rect x="' + D.left + '" y="' + D.top + '" width="' + D.size + '" height="' + D.size + '" fill="none" stroke="#2a4a7d"/>';
      s += '<text x="' + (D.left + D.size / 2) + '" y="' + (bottom + 44) + '" text-anchor="middle" font-size="14" fill="#e6f0ff">Position x in the Earth frame (light-years)</text>';
      s += '<text transform="translate(22 ' + (D.top + D.size / 2) + ') rotate(-90)" text-anchor="middle" font-size="14" fill="#e6f0ff">Time t in the Earth frame (years)</text>';

      // Light rays from the departure event (45 degrees)
      s += '<line x1="' + px(0, T) + '" y1="' + py(0, T) + '" x2="' + px(half, T) + '" y2="' + py(half, T) + '" stroke="#93abd0" stroke-dasharray="5 6"/>';
      s += '<line x1="' + px(0, T) + '" y1="' + py(0, T) + '" x2="' + px(-half, T) + '" y2="' + py(half, T) + '" stroke="#93abd0" stroke-dasharray="5 6"/>';
      s += '<text x="' + (px(-half * 0.55, T) - 8) + '" y="' + (py(half * 0.55, T) - 8) + '" text-anchor="end" font-size="12" fill="#93abd0">Light ray (45&#176;)</text>';

      // Worldlines
      s += '<line x1="' + px(0, T) + '" y1="' + py(0, T) + '" x2="' + px(0, T) + '" y2="' + py(T, T) + '" stroke="#3fdcff" stroke-width="3.5"/>';
      s += '<polyline points="' + px(0, T) + ',' + py(0, T) + ' ' + px(xTurn, T) + ',' + py(half, T) + ' ' + px(0, T) + ',' + py(T, T) + '" fill="none" stroke="#ffb347" stroke-width="3" stroke-linejoin="round"/>';

      // Events
      s += '<circle cx="' + px(0, T) + '" cy="' + py(0, T) + '" r="5" fill="#e6f0ff"/>';
      s += '<text x="' + (px(0, T) + 10) + '" y="' + (py(0, T) - 8) + '" font-size="12" fill="#e6f0ff">Departure</text>';
      s += '<circle cx="' + px(0, T) + '" cy="' + py(T, T) + '" r="5" fill="#e6f0ff"/>';
      s += '<text x="' + (px(0, T) + 10) + '" y="' + (py(T, T) + 16) + '" font-size="12" fill="#e6f0ff">Reunion</text>';
      s += '<circle cx="' + px(xTurn, T) + '" cy="' + py(half, T) + '" r="6" fill="#ffb347"/>';
      const turnLabelRight = xTurn < half * 0.45;
      s += '<text x="' + (px(xTurn, T) + (turnLabelRight ? 12 : -12)) + '" y="' + (py(half, T) + 4) + '" text-anchor="' + (turnLabelRight ? "start" : "end") + '" font-size="12" fill="#ffb347">Turnaround</text>';

      // Live markers (moved by updateDiagramMarkers)
      s += '<line id="dNow" x1="' + D.left + '" x2="' + right + '" y1="' + bottom + '" y2="' + bottom + '" stroke="#4be3ac" stroke-opacity="0.6" stroke-dasharray="3 5"/>';
      s += '<circle id="dEarth" cx="' + px(0, T) + '" cy="' + bottom + '" r="6" fill="#3fdcff" stroke="#060d1d" stroke-width="2"/>';
      s += '<circle id="dShip" cx="' + px(0, T) + '" cy="' + bottom + '" r="6" fill="#ffb347" stroke="#060d1d" stroke-width="2"/>';

      // Legend and values
      const lx = right + 36;
      s += '<line x1="' + lx + '" y1="60" x2="' + (lx + 34) + '" y2="60" stroke="#3fdcff" stroke-width="3.5"/><text x="' + (lx + 44) + '" y="65" font-size="13" fill="#e6f0ff">Earth twin worldline</text>';
      s += '<line x1="' + lx + '" y1="90" x2="' + (lx + 34) + '" y2="90" stroke="#ffb347" stroke-width="3"/><text x="' + (lx + 44) + '" y="95" font-size="13" fill="#e6f0ff">Traveling twin worldline</text>';
      s += '<line x1="' + lx + '" y1="120" x2="' + (lx + 34) + '" y2="120" stroke="#93abd0" stroke-dasharray="5 6"/><text x="' + (lx + 44) + '" y="125" font-size="13" fill="#e6f0ff">Light ray</text>';
      s += '<text x="' + lx + '" y="180" font-size="13" fill="#93abd0">v = ' + b.toFixed(2) + 'c</text>';
      s += '<text x="' + lx + '" y="204" font-size="13" fill="#93abd0">Turnaround: ' + xTurn.toFixed(2) + ' ly at t = ' + half.toFixed(2) + ' y</text>';
      s += '<text x="' + lx + '" y="236" font-size="13" fill="#3fdcff">Earth time at reunion: ' + T.toFixed(2) + ' y</text>';
      s += '<text x="' + lx + '" y="260" font-size="13" fill="#ffb347">Traveler time at reunion: ' + tau.toFixed(2) + ' y</text>';
      s += '<text x="' + lx + '" y="284" font-size="13" fill="#4be3ac">Difference: ' + (T - tau).toFixed(2) + ' y</text>';

      $("diagramSvg").innerHTML = s;
    }

    function updateDiagramMarkers() {
      const dNow = $("dNow");
      if (!dNow) return;
      const T = sim.total;
      const t = sim.progress * T;
      const y = py(t, T);
      const x = px(TwinMath.position(t, T, sim.beta), T);
      dNow.setAttribute("y1", y);
      dNow.setAttribute("y2", y);
      $("dEarth").setAttribute("cy", y);
      $("dShip").setAttribute("cx", x);
      $("dShip").setAttribute("cy", y);
    }

    /* ---------- 7. Notes ---------- */
    const NOTE_FIELDS = [
      { key: "ideas", label: "Project ideas", hint: "Concepts for how the model could work." },
      { key: "components", label: "Required components", hint: "Parts, tools and materials you need." },
      { key: "budget", label: "Budget", hint: "Costs, quotes and spending limit." },
      { key: "problems", label: "Problems encountered", hint: "What went wrong, and when." },
      { key: "solutions", label: "Solutions", hint: "What fixed each problem." },
      { key: "next", label: "Next steps", hint: "What to do next." }
    ];

    let notes = (function () {
      const saved = store.get(KEYS.notes, {});
      const out = {};
      NOTE_FIELDS.forEach((f) => { out[f.key] = saved && typeof saved[f.key] === "string" ? saved[f.key] : ""; });
      return out;
    })();

    const noteStatus = $("noteStatus");
    let saveTimer = null;

    function saveNotes() {
      if (store.set(KEYS.notes, notes)) {
        noteStatus.textContent = "Saved at " + new Date().toLocaleTimeString() + ".";
      } else {
        noteStatus.textContent = "Could not save: browser storage is blocked.";
      }
    }

    NOTE_FIELDS.forEach(function (f) {
      const box = document.createElement("div");
      box.className = "note-box panel";
      const label = document.createElement("label");
      label.htmlFor = "note-" + f.key;
      label.textContent = f.label;
      const ta = document.createElement("textarea");
      ta.id = "note-" + f.key;
      ta.placeholder = f.hint;
      ta.value = notes[f.key];
      ta.addEventListener("input", function () {
        notes[f.key] = ta.value;
        noteStatus.textContent = "Saving...";
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveNotes, 300);
      });
      box.append(label, ta);
      $("notesGrid").appendChild(box);
    });

    if (NOTE_FIELDS.some((f) => notes[f.key])) noteStatus.textContent = "Loaded your saved notes.";

    // Save right away if the page is closed before the delay finishes
    window.addEventListener("beforeunload", function () {
      if (saveTimer) { clearTimeout(saveTimer); store.set(KEYS.notes, notes); }
    });

    $("clearNotes").addEventListener("click", function () {
      if (!window.confirm("Delete all notes? This cannot be undone.")) return;
      NOTE_FIELDS.forEach((f) => {
        notes[f.key] = "";
        $("note-" + f.key).value = "";
      });
      clearTimeout(saveTimer);
      saveTimer = null;
      saveNotes();
      noteStatus.textContent = "All notes cleared.";
    });

    /* ---------- Start ---------- */
    applyParams();
    setButtons();
  });
}
