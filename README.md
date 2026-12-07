# Twin Paradox Lab

An interactive special-relativity laboratory, digital simulation, and project planning companion for the college engineering project:

> **"Hands-On Demonstration of the Twin Paradox Using a Moving Coordinate-System Space-Time Fabric to Illustrate Time Dilation in Special Relativity."**

Designed as an educational tool for college engineering students, professors, and relativity enthusiasts. Built with clean, standards-compliant HTML5, CSS3, SVG, and Vanilla JavaScript—100% offline with zero external dependencies.

---

## Table of Contents
1. [Overview & Project Objective](#overview--project-objective)
2. [Project File Structure](#project-file-structure)
3. [How to Launch the Website](#how-to-launch-the-website)
   - [Option 1: One-Click Run on Windows (run.bat)](#option-1-one-click-run-on-windows-runbat)
   - [Option 2: VS Code Task](#option-2-vs-code-task)
   - [Option 3: VS Code Live Server](#option-3-vs-code-live-server)
   - [Option 4: Direct Browser File Launch](#option-4-direct-browser-file-launch)
4. [Scientific Foundations & Calculations](#scientific-foundations--calculations)
5. [Key Features & Capabilities](#key-features--capabilities)
   - [Hero Section](#hero-section)
   - [Interactive Journey Explainer](#interactive-journey-explainer)
   - [Digital Relativity Simulator](#digital-relativity-simulator)
   - [Minkowski Spacetime Diagram](#minkowski-spacetime-diagram)
   - [Ten-Stage Project Roadmap](#ten-stage-project-roadmap)
   - [Persistent Engineering Notes](#persistent-engineering-notes)
   - [Physical Demonstration vs. Theory Matrix](#physical-demonstration-vs-theory-matrix)
6. [Testing & Verification](#testing--verification)
7. [Engineering Assumptions & Known Limitations](#engineering-assumptions--known-limitations)

---

## Overview & Project Objective

The Twin Paradox is one of the most famous thought experiments in modern physics:
One twin remains on Earth in an inertial frame, while the other travels at a high fraction of the speed of light ($\beta = v/c$) to a distant point and returns. When they reunite, the traveling twin is measurably younger than the Earth twin.

This website serves two distinct roles:
1. **Digital Simulation & Spacetime Visualizer:** Computes exact relativistic proper times, Lorentz factors ($\gamma$), turnaround distances, and plots live Minkowski spacetime worldlines with moving coordinate simultaneity slices.
2. **Project Companion:** Organizes the engineering roadmap, hardware component selection, budget, testing, and presentation for building the companion physical mechanical model (a motorized coordinate-system fabric demonstrating turnaround geometry).

---

## Project File Structure

```
Twin-Paradox-Lab/
├── index.html          # Semantic HTML5 structure for all 7 laboratory sections
├── style.css           # Premium dark space-research visual theme & responsive styles
├── script.js           # TwinMath engine, rAF animation, Minkowski visualizer & storage
├── server.py           # Python local HTTP server with automatic port & duplicate detection
├── run.bat             # One-click Windows launch script
├── test_math.js        # Automated Node.js physics validation test suite
├── .vscode/
│   └── tasks.json      # VS Code launch and testing tasks
└── README.md           # Complete academic & engineering documentation
```

---

## How to Launch the Website

### Option 1: One-Click Run on Windows (run.bat) — Recommended
1. Open the project folder in Windows File Explorer.
2. Double-click `run.bat`.
3. The script will:
   - Detect Python (`python` or `py`).
   - Check port availability starting at `8000`.
   - Prevent duplicate servers (if already running, it brings up your existing session).
   - Launch a local HTTP server bound to `127.0.0.1`.
   - Open your default web browser automatically at `http://127.0.0.1:8000/`.
4. **To Stop:** Close the command prompt window or press `Ctrl+C`.

### Option 2: VS Code Task
1. Open the project folder in VS Code (`File > Open Folder...`).
2. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on macOS) and select **Tasks: Run Task**.
3. Choose **Run Twin Paradox Lab** (or press `Ctrl+Shift+B`).
4. The local server starts and opens your browser.

### Option 3: VS Code Live Server
1. If you have the popular *Live Server* extension (by Ritwick Dey) installed:
2. Right-click `index.html` in the file explorer and select **Open with Live Server**.
3. The site opens at `http://127.0.0.1:5500/`.

### Option 4: Direct Browser File Launch (Fallback)
- You can double-click `index.html` directly from File Explorer.
- The entire application works completely offline via `file:///` URLs (storage, calculations, animations, and diagrams remain fully operational).

---

## Scientific Foundations & Calculations

The simulation implements the standard idealized Special Relativity model:
- **Reference Frame:** Earth is treated as an unaccelerated inertial frame.
- **Velocity Ratio:** $\beta = v/c$, where $0 \le \beta < 1$.
- **Earth Round-Trip Time:** $T$ years.
- **Turnaround:** Occurs at $t_{\text{Earth}} = T/2$.
- **Acceleration Duration:** Approximated as instantaneous at turnaround to isolate kinetic time dilation.

### Equations:
1. **Lorentz Factor:**
   $$\gamma = \frac{1}{\sqrt{1 - \beta^2}}$$
2. **Traveler Proper Time ($\tau$):**
   $$\tau = T \sqrt{1 - \beta^2} = \frac{T}{\gamma}$$
3. **Elapsed Age Difference ($\Delta t$):**
   $$\Delta t = T - \tau = T \left(1 - \sqrt{1 - \beta^2}\right)$$
4. **Turnaround Distance ($d$):**
   $$d = \frac{\beta \cdot c \cdot T}{2} = \frac{\beta \cdot T}{2} \text{ light-years (when } c = 1\text{)}$$
5. **Instantaneous Position at Earth Time $t$:**
   $$x(t) = \begin{cases} \beta t & \text{if } t \le T/2 \\ \beta (T - t) & \text{if } t > T/2 \end{cases}$$

---

## Key Features & Capabilities

### Hero Section
- Bold, impactful headline: **"ONE JOURNEY. TWO AGES."**
- Concise explanatory subtitle and academic project badge.
- Interactive space graphic featuring a multi-layered Earth, orbital trajectories, turnaround beacon, and an animated relativistic spacecraft.
- Quick navigation buttons: *Explore Simulation* and *Understand the Journey*.

### Interactive Journey Explainer
Breaks down the paradox into 3 interactive stages:
- **Stage 1 (Departure & Outbound Travel):** Establishes initial synchronization and shows outgoing signals.
- **Stage 2 (The Turnaround Event):** Details the symmetry-breaking frame transition and the swiveling of the traveler's simultaneity plane.
- **Stage 3 (Return & Clock Comparison):** Direct side-by-side clock readout proving that the traveler experienced less proper time.

### 3D Spacetime Fabric & Digital Relativity Simulator
- **Interactive 3D Spacetime Fabric Canvas:** Renders a luminous 3D perspective spacetime grid with spatial coordinate lines in light-years and vertical Earth coordinate time in years.
- **Pure Scientific Visualization:** Free of cartoon figurines or aging portraits; models the journey through precision scientific coordinate instrumentation, Earth baseline station, and relativistic spacecraft.
- **True Perspective 3D Orbit & Zoom:** Drag to rotate the pitch and azimuth angles in real time; scroll wheel to zoom in/out; one-click *Reset 3D View* button.
- **Dynamic Glowing Worldlines:**
  - *Earth Worldline (Electric Cyan):* Pure vertical coordinate trajectory with proper-time tick discs every 1 year.
  - *Traveler Outbound Worldline (Relativistic Amber):* Oblique trajectory out to turnaround $(d, T/2)$ with stretched proper-time ticks ($\tau_k = \gamma t_k$).
  - *Traveler Return Worldline (Radiant Emerald Green):* Oblique return trajectory to reunion $(0, T)$ with continuing proper-time ticks.
- **Input Calculation Mode Switcher:** Choose between **Speed + Distance** ($T = 2D/\beta$) and **Speed + Earth Time** ($D = \beta T/2$). The derived parameter is automatically calculated and marked read-only, with safe $\beta = 0$ handling.
- **Lorentz-Transformed Moving Frames & Simultaneity Slice:** Displays real Lorentz-transformed axes ($t', x'$ outbound; $t'', x''$ return) and simultaneity slices showing the exact Earth-clock events simultaneous with turnaround (e.g. $3.20\text{ y}$ outbound $\to$ $6.80\text{ y}$ return for $\beta = 0.60, D = 3\text{ ly}$).
- **Clear Current vs. Predicted Final Results:** Separates live elapsed times at the current simulation progress from the full round-trip reunion totals.
- **Scientific Scenario Presets:** One-click presets for standard benchmarks, including:
  - *Spec Benchmark:* $\beta = 0.40, d = 4.0\text{ ly} \implies T = 20\text{ y}, \tau \approx 18.33\text{ y}, \Delta t \approx 1.67\text{ y}$
  - *Classic Text:* $\beta = 0.60, d = 3.0\text{ ly} \implies T = 10\text{ y}, \tau = 8.00\text{ y}, \Delta t = 2.00\text{ y}$
  - *High Relativistic:* $\beta = 0.80, d = 4.0\text{ ly} \implies T = 10\text{ y}, \tau = 6.00\text{ y}, \Delta t = 4.00\text{ y}$
  - *Ultra-Relativistic:* $\beta = 0.99, d = 4.95\text{ ly} \implies T = 10\text{ y}, \tau \approx 1.41\text{ y}, \Delta t \approx 8.59\text{ y}$
- **Controls & Pacing:** Play / Pause / Reset / **Replay** (restarts from departure and plays immediately), with animation pacing multipliers ($0.5\times, 1.0\times, 2.0\times$).
- **High-Precision Metric Readouts:** Earth elapsed time, traveler proper time ($\tau$), age difference ($\Delta t$), Lorentz factor ($\gamma$), turnaround distance ($d$), and exact event coordinates:
  - *Turnaround Event:* $(t = T/2\text{ y}, x = d\text{ ly})$
  - *Reunion Event:* $(t = T\text{ y}, x = 0\text{ ly})$

### Minkowski Spacetime Diagram
- Scaled spacetime graph ($x$ horizontal in light-years, $t$ vertical in years) with $45^\circ$ light cone.
- Live marker synchronized with the simulator showing the exact spacetime coordinates of both twins.
- **Moving Coordinate System Toggle:** Displays the traveler's lines of simultaneity (slope $= +\beta$ outbound, $-\beta$ return). Visually reveals the *simultaneity jump* across Earth's timeline during turnaround.

### Ten-Stage Project Roadmap
- Covers all 10 stages from initial conceptualization to final academic demonstration.
- Status selector for each stage (*Not Started*, *In Progress*, *Completed*).
- Live percentage calculation and progress fill bar.
- Automatically saved to `localStorage` under the key `relativityLab.roadmap`.

### Persistent Engineering Notes
- Six categorized lab notebook cards:
  1. *Project Ideas & Theoretical Concepts*
  2. *Required Hardware & Electronics*
  3. *Budget & Sourcing Estimates*
  4. *Encountered Technical Challenges*
  5. *Engineered Solutions & Fixes*
  6. *Next Action Items & Presentation Prep*
- Debounced autosave (350ms) with visible timestamps.
- Clear-all action with confirmation modal to prevent accidental data loss.
- Automatically saved to `localStorage` under the key `relativityLab.notes`.

### Physical Demonstration vs. Theory Matrix
Includes an academic comparison table clarifying what the math calculates, what the simulation visualizes, what the mechanical model demonstrates, and what real-world experiments have verified.

---

## Testing & Verification

An automated physics test harness is included in `test_math.js`. It validates all requirements from Part 9 of the specification.

To execute the test suite:
```powershell
node test_math.js
```

### Verified Test Cases:
| Test Case | Inputs | Expected Values | Result |
|---|---|---|---|
| **Test 1: Stationary** | $\beta = 0$, $T = 10\text{ y}$ | $t_{\text{Earth}} = 10$, $\tau = 10$, $\Delta t = 0$, $\gamma = 1.0$, $d = 0\text{ ly}$ | **PASSED** |
| **Spec Benchmark (Req. 5)** | $\beta = 0.40$, $d = 4.0\text{ ly}$ | $T = 20\text{ y}$, $\tau \approx 18.33\text{ y}$, $\Delta t \approx 1.67\text{ y}$, Turn $(10, 4)$, Reunion $(20, 0)$ | **PASSED** |
| **Test 2: Moderate Relativistic** | $\beta = 0.6$, $T = 10\text{ y}$ | $t_{\text{Earth}} = 10$, $\tau = 8$, $\Delta t = 2$, $\gamma = 1.25$, $d = 3\text{ ly}$ | **PASSED** |
| **Test 3: High Relativistic** | $\beta = 0.8$, $T = 10\text{ y}$ | $t_{\text{Earth}} = 10$, $\tau = 6$, $\Delta t = 4$, $\gamma \approx 1.6667$, $d = 4\text{ ly}$ | **PASSED** |
| **Test 4: Ultra-Relativistic** | $\beta = 0.99$, $T = 10\text{ y}$ | $\tau \approx 1.4107$, $\Delta t \approx 8.5893$, $\gamma \approx 7.0888$, $d = 4.95\text{ ly}$, finite | **PASSED** |
| **Test 5: Zero Boundary** | $\beta = 0$, $T = 0\text{ y}$ | All elapsed times $= 0$, $\gamma = 1.0$, $d = 0$, no `NaN` or `Infinity` | **PASSED** |
| **Lorentz & Simultaneity** | $\beta = 0.60$, $D = 3\text{ ly}$, $(5, 3)$ | $t_{\text{Earth,out}} = 3.20\text{ y}$, $t_{\text{Earth,ret}} = 6.80\text{ y}$, $t' = 4.00\text{ y}$, $x' = 0$ | **PASSED** |

---

## Engineering Assumptions & Known Limitations

1. **Instantaneous Turnaround:** The simulation assumes constant velocity outbound and return, treating turnaround as instantaneous. In a physical spacecraft, gradual acceleration would occur, during which proper time accumulates via $\tau = \int \sqrt{1 - v(t)^2/c^2} \, dt$.
2. **Physical Model Scope:** The companion physical mechanical model (fabric moving on motorized rollers) illustrates coordinate transformations geometrically; it does **not** experience measurable relativistic time dilation at macroscopic motor speeds.
3. **Browser Storage Scope:** Notes and roadmap statuses persist inside your specific web browser profile using `localStorage`. Clearing browser cookies and website data will remove locally saved notes.

---

*Twin Paradox Lab &bull; College Engineering Project Prototype &bull; 100% Offline & Free Open Source*
