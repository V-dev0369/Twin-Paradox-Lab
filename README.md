# Twin Paradox Lab

A small website to plan, track and present the college engineering project:

**"Hands-On Demonstration of the Twin Paradox Using a Moving Coordinate-System Space-Time Fabric to Illustrate Time Dilation in Special Relativity."**

Built with plain HTML, CSS and JavaScript (SVG for diagrams). No frameworks, no Node.js, no database, no internet needed.

## Files

```
relativity-lab/
    index.html   page structure and all six sections
    style.css    dark space-research theme, responsive layout
    script.js    calculations, roadmap, simulation, diagram, notes
    README.md    this file
```

## Run it in VS Code (Windows)

1. Install Visual Studio Code and the **Live Server** extension (by Ritwick Dey): open the Extensions panel (Ctrl+Shift+X), search "Live Server", click Install.
2. Copy the `relativity-lab` folder somewhere on your PC, for example `C:\Projects\relativity-lab`.
3. In VS Code choose **File > Open Folder...** and select the `relativity-lab` folder.
4. Open `index.html`, then right-click in the editor and choose **Open with Live Server** (or click **Go Live** in the bottom-right status bar).
5. The site opens in your browser, usually at `http://127.0.0.1:5500`.

You can also double-click `index.html` to open it directly; everything works that way too.

## What is on the site

| Section | What it does |
|---|---|
| Home | Title, introduction, objective, animated Earth and spacecraft, Start Exploring button |
| Journey | 10 project stages, each with a status selector. Progress saves in the browser |
| Simulation | Earth twin and traveling twin, velocity 0 to 0.99c, journey time, Play / Pause / Reset, elapsed times and age difference |
| Diagram | SVG spacetime diagram that updates with the velocity and journey time |
| Notes | Six note boxes (ideas, components, budget, problems, solutions, next steps) that save automatically |
| Overview | Plain-English explanation, with the physical model clearly separated from the theoretical calculation |

## The calculation

```
beta          = v / c
travelerTime  = earthTime * sqrt(1 - beta * beta)
ageDifference = earthTime - travelerTime
```

Example: beta = 0.6, Earth time = 10 years gives traveler time = 8 years and an age difference of 2 years.
At beta = 0 both twins experience the same time.

This is the idealized special-relativity result: constant speed, instant turnaround, no acceleration effects. The animation speed (Slow / Normal / Fast) only changes how quickly the picture plays and never changes the physics.

**The physical model does not show real relativistic time dilation.** Motors move at ordinary speeds, where the effect is far too small to measure. The model illustrates the geometry of moving coordinate systems; the numbers come from the formula.

## How to test the main features

1. **Navigation**: click each link in the top bar; the page scrolls to that section and the link highlights.
2. **Roadmap**: set stage 1 to Completed and stage 2 to In Progress. The progress bar updates. Refresh the page (F5): the statuses are still there.
3. **Notes**: type in any box, wait a moment until "Saved at ..." appears, refresh: the text is still there.
4. **Simulation**: leave velocity at 0.60 and journey time at 10, press Play and wait for the trip to finish. The final values should be Earth 10.00 years, traveler 8.00 years, difference 2.00 years. Pause stops it, Play resumes it, Reset returns it to the start.
5. **Zero velocity**: set velocity to 0. Both elapsed times should always be equal and the difference 0.00.
6. **Diagram**: change the velocity and the journey time. The orange worldline should lean further out at higher velocity, and the legend values should match the simulation.
7. **Invalid input**: type 1.5 or abc in the velocity box, or 0 in the journey-time box. A red message appears and the simulation keeps its last valid value.

## Still to improve

- Acceleration and the turnaround are idealized (instant). A fuller model would add them.
- The diagram shows the Earth frame only; it does not draw the traveler's own axes or simultaneity lines.
- No export of notes or progress (for example to a file). Data lives only in this browser; clearing browser data deletes it.
- The on-screen spacecraft distance is scaled for display, so it is a visual guide; use the readouts for exact distances.
- Add your own photos, build log and measurements from the physical model.
