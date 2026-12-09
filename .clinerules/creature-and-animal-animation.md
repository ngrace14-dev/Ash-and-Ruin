# Compiled Full-Body Animation Guardrails — Animals & Fantasy Creatures

## 1. Scope, Archetype Detection & Mandatory Pre-Code Audit
- **Strict Scope:** Applies to non-humanoid animals and fantasy creatures (quadrupeds, digitigrade/unguligrade beasts, theropods, winged creatures, serpentines, and multi-limbed/hexapod rigs).
- **Read-Only Audit First:** Before writing or executing any `bpy` animation code, MUST run a read-only inspection pass on the target `.blend` or armature and log:
  - **Scene, Scale & Engine Axes:** Unit system (meters), scene FPS, armature world scale (MUST be `1.0, 1.0, 1.0`—halt if unapplied), and target engine forward/up axes.
  - **Archetype & Limb Topology (Auto-Detected):**
    - `Locomotion Class`: `quadruped | theropod_biped | winged_flier | serpentine | multi_limbed`
    - `Foot Posture`: `plantigrade` (bears/primates: full sole), `digitigrade` (dogs/cats/dinosaurs: toes only, elevated hock), or `unguligrade` (horses/deer: hoof tips only).
    - `Appendages`: Count of legs, wings, tails, horns, mandibles, or tentacles.
  - **Rig Capability Tier:**
    - `Tier 1 (Full Anatomical)`: Floating scapulae, multi-segment spine/neck/tail, wing feather/patagium controls, phalanges/claws.
    - `Tier 2 (Standard Game)`: Basic limbs, 3–4 spine bones, 3–5 tail bones, primary wing chain.
    - `Tier 3 (Minimal/Meshy)`: Basic skeletal chains only. Apply **Degradation Fallbacks** below instead of halting on optional bones.
  - **Mass, State & Asymmetry Profile:** Declare `mass_profile` (`tiny | light | medium | heavy | kaiju`), `state` (`fresh | stalking | charging | fatigued | injured`), and `dominant_side` (`right | left`).
  - **Bone Mapping & Quaternion Safety:** Exact bone names, parent hierarchy, rest pose, bone rolls, and `rotation_mode`. Verify `root` sits at floor `Z = 0.0` distinct from `pelvis/chest_hub`.
- **Zero-Guessing Policy:** Bind every rule to verified bone names. Fail loudly with a non-zero exit code if core locomotion chains are missing or ambiguous.

---

## 2. Global Kinetics, Gait Topology & `bpy` Safety Contracts
- **Motion Spec Before Code:** Output a structured spec before generating `bpy` code:
  - `mode: in_place | root_motion`, `fps`, `frame_start`, `frame_end`, `loop: true | false`, `archetype`, `foot_posture`, `rig_tier`, `mass_profile`
  - **Gait & Phase Map:** Declare exact gait (`walk | trot | pace | canter | rotary_gallop | transverse_gallop | bound | flight_cycle | slither`) and phase-offset percentages (`0.0–1.0`) for every limb.
  - **Event Markers:** Tag contact/lift frames per limb (`FL`, `FR`, `BL`, `BR`, etc.), `airborne_start/end`, `wing_downstroke/upstroke`, and `impact/gib` frames.
- **No Synchronous Mirroring (Gait Phase Discipline):** Never lock left/right limbs in identical mirror symmetry during walks or runs (except true bounds/hops). Enforce real-world phase offsets:
  - *4-Beat Walk:* `BL -> FL -> BR -> FR` (lateral sequence, ~25% phase offset per foot).
  - *2-Beat Trot:* Diagonal pairs (`FL+BR` opposite `FR+BL`).
  - *Gallop/Canter:* Asymmetric 3- or 4-beat suspension cycles with an explicit gathered or extended flight phase.
  - *Multi-Limbed (6–8+ legs):* Use **metachronal waves** (tripod gait for hexapods; alternating wave ripples for arachnids/centipedes) so the CoM always stays supported.
- **Mass-to-Frequency Scaling (Square-Cube Law):** Scale stride frequency, acceleration, and recovery inversely to `mass_profile`. Heavy/kaiju creatures MUST have slower limb-swing frequencies, deeper joint compression on impact, longer deceleration windows, and zero snappy weightless pivots.
- **Extrapolated Center of Mass (XCoM) & Mid-Air Conservation:** Project velocity-adjusted `XCoM` into the direction of travel and bank into turns. While airborne (leaps, pounces, flight), conserve angular momentum—body twists MUST be offset by tail, wing, or limb counter-rotation.
- **Quaternion Hemisphere Locking & Zero Bone Shear:** Enforce `dot(q_prev, q_curr) >= 0` across consecutive quaternion keyframes. Never animate deform-bone scale (`scale != 1.0`).
- **Root-Bone Projection & Non-Destructive I/O:** Keep `root` on the floor plane (`Z = 0`, yaw-only) for ground locomotion; keep vertical bob, pitch, and roll on the pelvis/thorax. NEVER overwrite source `.blend`, `.fbx`, or `.glb` files in place.

---

## 3. Regional & Creature-Archetype Rules

### A. Spine, Ribcage & Propulsion Hub
- **Sagittal vs. Lateral Undulation:**
  - *Mammals (Dogs, Cats, Horses):* Drive high-speed propulsion through **sagittal flexion/extension** (spine coils tightly when hindlimbs gather under the chest, then snaps open into full extension).
  - *Reptiles, Amphibians & Serpentines:* Drive locomotion through **lateral S-wave undulation** (spine bends side-to-side to extend limb reach or push against ground/water).
- **Dual-Hub Load Sharing (Quadrupeds):** Treat the pelvis (hindquarters = propulsion engine) and thorax (forequarters = shock absorber and steering) as two coupled hubs linked by a flexible lumbar bridge.

### B. Forelimbs & Floating Scapula (Synsarcosis)
- **No Clavicle Lock (Quadrupeds):** Most quadrupeds lack a bony clavicle; the scapula floats in muscle along the ribcage. During weight-bearing stance, the ribcage *sinks* slightly between the shoulder blades (scapulae rise dorsally relative to the spine) and glides forward/backward to add 20–30% to stride length.
- **Knee/Elbow Orientation:** Respect anatomical hinge directions—forelimb elbows bend **backward**; hindlimb knees (stifles) bend **forward**, while the ankle/hock bends **backward**. Never invert limb hinges.
- *Tier 3 Fallback:* If no scapula bone exists, drive subtle vertical chest-sink and upper-forelimb translation/pitch to simulate scapular glide.

### C. Hindlimbs, Hocks & Foot Posture
- **Digitigrade & Unguligrade Spring Mechanics:** On digitigrade (wolves, raptors) and unguligrade (horses, stag) rigs, the **hock (ankle)** and **fetlock/metatarsals** act as elastic spring levers. Compress the hock and fetlock on footstrike (eccentric loading) before snapping open on push-off.
- **Zero-Slide World Lock & Claw/Hoof Roll:** Pin planted paws, claws, or hooves in world space during stance (zero skating, zero floor Z-penetration). Flex toes/claws during push-off and curl slightly during swing for ground clearance.

### D. Head, Neck & Predator Gaze
- **Vestibular Horizon Lock:** Keep the head and eyes stabilized on the prey/target or horizon during gallops, stalks, and leaps—counter-rotating the multi-segment cervical chain against violent shoulder and ribcage pitch.
- **Cantilever Counterbalance:** On long-necked creatures (horses, dragons, sauropods), swing the neck forward/downward to shift CoM during acceleration and pull it back/upward to brake or rear up.

### E. Tails (Counterweight, Rudder & Whip)
- **Active Inertia, Never Dead Weight:** Treat the tail as a dynamic counterbalance and aerodynamic rudder. Swing the tail *opposite* to high-speed turns to stabilize yaw, drop it on leaps, and raise/coil it for balance during tight stalks.
- **Sequential Wave Propagation:** Drive tail motion from the base (`tail_01 -> tail_N`) with a 2–4 frame delay per segment and decaying amplitude—never rotate the entire tail as a stiff rod.

### F. Wings & Fantasy Flight Mechanics (Dragons, Griffins, Avians)
- **Figure-8 Aerodynamic Stroke:** Wings do NOT flap straight up and down. Drive the wingtip through an oblique **figure-8 / elliptical arc**:
  - *Downstroke (Power):* Wing fully extended, leading edge pitched slightly downward, sweeping forward-and-down to generate lift and thrust.
  - *Upstroke (Recovery):* Fold the wrist/carpal joint inward and pitch feathers/membrane to spill air and minimize drag before snapping open at the top of the arc.
- **Thoracic Lift Coupling:** The torso MUST rise slightly *after* peak downstroke impulse and dip slightly during upstroke recovery—never hover the body at a flat Z-height while flapping.
- **6-Limbed Fantasy Anatomy (Dragons/Griffins):** Ensure wing-shoulder musculature sits cleanly dorsal/posterior to the forelimb scapulae without intersecting the ribcage or front legs during ground walks.

---

## 4. Active-Ragdoll, Hit-Reaction & Detached Gibs Handoff
- **Pose-to-Physics Continuity:** Preserve continuous bone linear and angular velocities across any active-ragdoll handoff frame.
- **Immediate Gib Handoff & Recoil:** At `F_sep`, cease skeletal joint rules for the severed limb, tail, wing, or head, emit `gib_detach`, inherit parent world linear/angular velocity, add the wound-normal impulse, and apply opposite recoil to the remaining body.
- **Appendage-Specific Physics:** Severed tails and wings lose muscular lift/tone immediately upon detachment and tumble around their proximal-heavy center of mass (high air drag on feathered/membranous wings).

---

## 5. Mandatory Post-Run Verification Gate (15-Point Creature Check)
After executing any `bpy` animation script, Cline MUST run a programmatic validation pass on the output file and report pass/fail for all 15 checks:
1. **Data Integrity:** Zero `NaN` or `Inf` values in any bone transform.
2. **Quaternion Hemisphere Continuity:** Zero antipodal flips (`dot(q_prev, q_curr) < 0`) and zero gimbal-lock spikes.
3. **Bone-Length & Scale-Shear Check:** All deform bones maintain `scale == (1.0, 1.0, 1.0)` within `±0.001` tolerance.
4. **Hinge Polarity Guard:** Verify zero inverted elbow, stifle (knee), or hock bends across all frames.
5. **IK Singularity Guard:** Maintain minimum `>= 3°` pre-bend on weight-bearing legs and reaching limbs.
6. **Gait Phase Integrity:** Flag unintended synchronous mirroring on walk/trot/gallop clips (unless explicitly tagged as `bound` or `hop`).
7. **Floor Penetration:** Lowest paw/claw/hoof vertex stays at or above the floor Z-plane (`±0.005 m` tolerance) during stance.
8. **Foot-Skate Delta:** Planted contact bones stay below `0.005 m` horizontal displacement per frame during locked stance windows.
9. **Wing-Lift Coupling (if `winged_flier`):** Verify torso Z-velocity correlates with wing downstroke impulse (flag flat-Z hovering during active flapping).
10. **Tail Wave Delay (if tailed):** Verify sequential phase lag from `tail_01` to `tail_tip` (flag rigid single-block rotation).
11. **Snap/Pop Detection:** Flag single-frame bone rotation jumps `> 45°` outside tagged impact/gib frames.
12. **Jerk & Arc Smoothness:** Flag extreme 3rd-derivative spikes on paw, wingtip, or head trajectories outside impact frames.
13. **Mid-Air Phantom Torque:** During tagged `airborne` windows, flag net angular momentum changes lacking compensating tail/limb counter-rotation.
14. **Statue & Asymmetry Check:** Flag any `> 10`-frame window with `0.0` spine/head/tail delta.
15. **Loop & Root-Velocity Closure (if `loop: true`):** Start and end frame pose delta (`< 0.001 m` / `< 0.5°`) AND root velocity/tangent slope match cleanly.

---

## 6. Coordinate-Space & Neutral-Base Enforcement (Anti-Splay / Anti-Wing-T-Pose)

### A. Mandatory Neutral Base Pose (Exit Export Rest Pose First)
- NEVER treat the rig's rest pose (`0, 0, 0`) as a natural standing or flying pose.
- Before keying any locomotion or action, compute and apply an archetype-appropriate **Neutral Base Pose**:
  - *Quadrupeds & Theropods:* Pull splayed legs cleanly underneath the ribcage/pelvis so paws/hooves align vertically under the shoulders and hips. Pre-bend elbows (backward), stifles/knees (forward), and digitigrade hocks (backward) by `10–20°` so joints never start locked straight.
  - *Winged Creatures:* Fold wings into a relaxed dorsal/flank rest posture for ground idles and walks—NEVER leave wings sticking straight out in a flat horizontal T-pose on the ground.
  - *Tails & Long Necks:* Apply a subtle natural S-curve or gravity droop rather than leaving the chain as a rigid straight rod.
- All gait, flight, and combat animations MUST be layered *on top of* this Neutral Base Pose.

### B. Zero Local-Axis Guessing (Character-Space Projection Required)
- NEVER hardcode raw local Euler axes (e.g., `bone.rotation_euler.x += 0.4`) to drive leg strides, wing flaps, or tail whips.
- Every primary rotation MUST be defined in **Character Space** (`CHAR_FORWARD`, `CHAR_RIGHT`, `CHAR_UP` detected from the rig audit) and projected into each bone's local rest matrix via quaternion axis-angle conversion:
  - *Forelimb & Hindlimb Strides:* Rotate around `CHAR_RIGHT` (lateral axis) so legs swing cleanly in the sagittal plane instead of splaying outward.
  - *Wing Downstroke / Upstroke:* Rotate shoulder/wing-root around `CHAR_FORWARD` for vertical flap, combined with `CHAR_RIGHT` for sweep and local `Y` for feather/membrane pitch.
  - *Lateral Tail / Serpentine Undulation:* Rotate spine/tail segments around `CHAR_UP` (yaw); use `CHAR_RIGHT` for sagittal mammalian galloping curls.
- Alternatively, drive paws, hooves, and wingtips via **World-Space IK targets** tracing curved arcs so Blender's IK solver handles arbitrary bone rolls automatically.

### C. Creature Directional Sanity Checks (Add to Post-Run Validation)
- **Sagittal-Plane Stride Check (Quadrupeds/Theropods):** During forward walk/trot/gallop cycles, verify paw/hoof world-space displacement along `CHAR_FORWARD` is strictly greater than lateral displacement along `CHAR_RIGHT` (flag if lateral splay exceeds `25%` of forward stride length, except on sprawling reptiles/amphibians).
- **Wing-T-Pose Check:** During ground idles or ground walks on winged rigs, flag if wingtip lateral distance from the torso exceeds `60%` of full wingspan (catches wings stuck in export T-pose).
- **Hinge Polarity Check:** Verify forelimb elbows bend posteriorly (`-CHAR_FORWARD`), hindlimb stifles bend anteriorly (`+CHAR_FORWARD`), and hocks bend posteriorly (`-CHAR_FORWARD`).

### D. Mandatory `bpy` Creature Projection Helper
Include this helper in all creature animation scripts so local X, Y, or Z axes are never guessed on arbitrary Meshy/auto-rigged bone rolls:

```python
from mathutils import Quaternion, Vector

def rotate_bone_char_axis(pose_bone, char_axis: Vector, angle_rad: float):
    """
    Rotates any creature pose_bone (leg, hock, wing, tail, neck) around a
    Character-Space axis (CHAR_FORWARD, CHAR_RIGHT, or CHAR_UP), automatically
    compensating for arbitrary Meshy bone rolls.
    """
    pose_bone.rotation_mode = 'QUATERNION'
    bone_rest_mat = pose_bone.bone.matrix_local.to_3x3()
    local_axis = (bone_rest_mat.inverted() @ char_axis).normalized()
    delta_q = Quaternion(local_axis, angle_rad)
    pose_bone.rotation_quaternion = pose_bone.rotation_quaternion @ delta_q
```

- Leg stride (forward/back): `rotate_bone_char_axis(thigh_bone, CHAR_RIGHT, angle)`
- Wing flap (up/down): `rotate_bone_char_axis(wing_root, CHAR_FORWARD, angle)`
- Tail wag / serpentine S-wave: `rotate_bone_char_axis(tail_bone, CHAR_UP, angle)`

