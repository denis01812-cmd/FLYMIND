# FLYMIND — autonomous fly-life simulation

Three.js + Vite prototype. Mira is a small fruit fly; the player is an observer, not a directly controlled avatar.

## Run
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open the local Vite address.

## Current features
- Small fruit-fly model, visibly smaller than human NPCs.
- Autonomous behavior: exploration, food seeking, resting, and travel between the apartment and street.
- Human-sized NPCs with simple walking routes: Mira's parents, pedestrians, a courier, a shop worker, and other residents.
- Visible food sources that replenish after being eaten.
- Observer camera: drag the mouse to look around; mouse wheel zooms.
- P pauses/resumes Mira; I opens the observation explanation.
- Basic satiety/energy meters and fictional life-simulation economy values.

## Scientific boundary
The current autonomous controller is a simple game-AI approximation using needs and target selection. It is NOT a live FlyWire connectome simulation and does not model consciousness. The FlyWire-derived dataset assembled earlier is not yet loaded into this browser runtime. A genuine neural adapter needs a documented sensory encoding, network execution, motor decoding, and validation.

## Not implemented yet
A full economy with purchasing and bills, jobs as complete systems, police/laws, save/load, complex NPC schedules, mobile touch controls, collision/pathfinding, and validated connectome-driven behavior.
