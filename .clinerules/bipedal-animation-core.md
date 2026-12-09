# Compiled Full-Body Animation Guardrails — Pass 13 (Final Cross-Audited Master)

## 1. Scope, Rig-Tier Detection & Mandatory Pre-Code Audit
- **Strict Scope:** Applies exclusively to bipedal humanoid rigs. Halt immediately if the target armature is quadruped, non-humanoid, or missing core bipedal chains.
- **Read-Only Audit First:** Before writing or executing any `bpy` animation code, MUST run a read-only inspection pass on the target `.blend` or armature and log:
  - **Scene, Scale & Engine Axes:** Unit system (meters), scene FPS, armature world scale (MUST be `1.0, 1.0, 1.0`—halt if unapplied), and target engine forward/up axes.
  - **Rig Capability Tier (Auto-Detected):**
    - `Tier 1 (Full Anatomical)`: Has scapulae, clavicles, twist bones, metacarpals, and muscle/corrective helpers.
    - `Tier 2 (Standard Game)`: Has clavicles, 2–3 spine bones, basic fingers, no dedicated twist/scapula/muscle helpers.
    - `Tier 3 (Minimal/Meshy)`: Basic humanoid chain only. Apply **Degradation Fallbacks** below instead of halting on optional bones.
  - **State, Mass & Asymmetry Profile:** Declare `mass_profile` (`light | standard | heavy`), `state` (`fresh | loaded | fatigued | injured`), and `dominant_side` (`right | left` for 3–7% organic variance).
  - **Bone Mapping & Quaternion Safety:** Exact bone names, hierarchy, rest pose (A-pose vs. T-pose), bone rolls, and `rotation_mode`. Verify `root` sits at floor `Z = 0.0` distinct from `pelvis`.
  - **Mesh & Clearance Bounds:** Character height, floor Z-plane offset (lowest sole vertex), exact limb segment lengths, and armor/gear collision volumes.
- **Zero-Guessing Policy:** Bind every rule to verified bone names. Fail loudly with a non-zero exit code if core bipedal bones (pelvis, spine, head, limbs) are missing or ambiguous.

---

## 2. Global Kinetics, Neuromuscular Timing & `bpy` Safety Contracts
- **Motion Spec Before Code:** Output a structured spec before generating `bpy` code:
  - `mode: in_place | root_motion`, `fps`, `frame_start`, `frame_end`, `loop: true | false`, `rig_tier`, `mass_profile`, `state`, `dominant_side`
  - **Frame-Data & Blend Windows:** Explicit frames for `pre_activation` (2–4 frames pre-contact), `anticipation`, `active_impulse`, `amortization` (SSC rebound window), `hit_stop_ready`, `recovery`, `cancel_window_start`, and entry/exit pose-matching windows.
  - **Event Markers:** Tag `L_contact`, `L_lift`, `R_contact`, `R_lift`, `airborne_start`, `airborne_end`, and `impact/gib` frames.
- **Myofascial Oblique Slings:** Couple contralateral limbs across the torso—when the left glute drives hip extension, tension and pull the right shoulder/thorax backward (Posterior Oblique Sling); reverse on cross-body strikes (Anterior Oblique Sling).
- **Feedforward Pre-Activation & SSC Rebound:** Brace the core and pre-tension landing ankles/wrists 2–4 frames *before* predicted impacts. For explosive rebounds (jumps, sprints, parries), transition from eccentric loading to concentric push-off within 4–8 frames (Stretch-Shortening Cycle) so kinetic energy does not stall.
- **Extrapolated Center of Mass (XCoM) & Mid-Air Conservation:** Project velocity-adjusted `XCoM` ahead of the support base during locomotion; settle it inside the support polygon during braking/idles. While airborne, conserve total angular momentum—torso twist MUST be offset by proportional limb counter-rotation.
- **Swing-Twist Decomposition & Quaternion Hemisphere Locking:** Decompose ball-and-socket joints (shoulders, hips) into swing + twist to prevent candy-wrapper collapse. Lock consecutive quaternion keyframes to the same hemisphere (`dot(q_prev, q_curr) >= 0`).
- **Root-Bone Projection & Zero Bone Shear:** Keep `root` on the floor plane (`Z = 0`, yaw-only) tracking smoothed horizontal CoM velocity; keep vertical bob and tilt on `pelvis`. Never animate deform-bone scale (`scale != 1.0`).
- **State-Driven Decay:**
  - `loaded`: Widen stance, flatten foot rocker, increase forward CoM lean, depress shoulders.
  - `fatigued`: Increase trunk sway, delay recovery settle, shift breathing to upper thorax.
  - `injured`: Apply antalgic gait (shorten stance time on injured side, allow compensatory pelvic drop, guard torso).
- **Self-Collision Priority:** If armor or bulk threatens to clip, yield proximal joints (spine/clavicle) to preserve distal world-space contact pins (hands/feet).
- **Non-Destructive I/O:** NEVER overwrite source `.blend`, `.fbx`, or `.glb` files in place. Write to a versioned working/export path and print a run summary.

---

## 3. Cross-Audited Regional Rules & Rig-Tier Fallbacks

### A. Head & Neck
- **Regional Specialization & Translation:** Route pure nodding through upper cranio-cervical (occiput/C1), pure yaw through C1–C2, and deep bends through lower cervicals. Include subtle anterior-posterior translation (chin-jut on exertion/shock; chin-tuck on bracing) and counter-tilt upper cervicals to keep the eye-line level during side-bends.
- **VOR Lead & Whiplash:** Initiate head/eye rotation 3–6 frames *before* shoulders/pelvis. Leave Look-At IK headroom within ±70° yaw, ±45° pitch, ±35° roll; delay head reaction by 2–3 frames on heavy impacts.
- *Tier 3 Fallback:* If only 1 neck bone exists, split 45% neck / 55% head and emulate translation via subtle upper-spine pitch compensation.

### B. Shoulders, Pectorals & Scapula (Shoulder Blade)
- **Setting Phase + Non-Linear Rhythm:** Stabilize scapula during `0–30°` arm abduction, then ramp into upward rotation and posterior tilt. Past `90°`, externally rotate the humerus to clear the acromion and roll the clavicle posteriorly around the **sternoclavicular (SC) joint**.
- **Pectoral & Tissue Inertia:** Couple pectoral helpers to horizontal adduction, overhead stretch, and breathing, with 1–2 frame secondary lag on hard impacts.
- *Tier 2/3 Fallback:* If scapula/pec bones are absent, fold scapular upward rotation into clavicle elevation/retraction and compensate with upper-thoracic lateral tilt.

### C. Upper Arms, Elbows & Forearms
- **Carrying Angle & IK Pre-Bend:** Preserve `10–15°` lateral carrying angle in neutral poses; maintain `3–5°` minimum flexion pre-bend at full reach (`0°` to `~145°` flexion) to prevent IK flip singularities.
- **Radial-Head Migration & Twist:** Route pronation/supination (`~160–180°`) through forearm twist bones, accounting for subtle wrist-axis shift as the radius crosses the ulna. Snap elbow through *after* torso/shoulder peak velocity in strikes.
- *Tier 2/3 Fallback:* If no forearm twist bone exists, split axial roll 70% forearm / 30% wrist to prevent mesh candy-wrapping.

### D. Wrists, Hands & Fingers
- **Dart-Thrower's Motion (DTM) & Cupping:** Drive strikes, throws, and tool swings along the oblique radial-extension to ulnar-flexion plane (±70° flex/extend, ~20° radial / ~35° ulnar). Flex 4th/5th metacarpals forward to cup the palm during power grips.
- **Passive Tenodesis & Stagger:** Couple relaxed finger curl inversely to wrist angle. Stagger active phalanx curls (`proximal -> middle -> distal`) with 1–2 frame offsets and active thumb opposition; pin world-space grip contacts.
- *Tier 3 Fallback:* If metacarpal or individual finger bones are absent, curl available hand/finger chains uniformly with wrist-coupled tenodesis timing.

### E. Abdomen & Upper Spine
- **Lumbopelvic Rhythm & IAP Bracing:** Sequence forward bends as lumbar flexion first, then anterior pelvic tilt; reverse on rising (hip extension first). Lock lumbar shear via IAP bracing 2–3 frames *before* heavy lifts or impacts.
- **Spinal Coupling & Breathing:** Couple lateral side-bending with subtle axial rotation. Drive idle breathing via lower diaphragmatic expansion; shift to upper thoracic lift under exertion/fatigue.

### F. Pelvis, Hips, Buttocks & Femurs
- **Trendelenburg Control & Femoroacetabular Clearance:** Arrest contralateral pelvic drop at `~4–6°` during healthy single-leg stance. For deep hip flexion (`> 90°`), add slight external rotation and abduction to clear the hip rim.
- **Slope IK Headroom & Glute Inertia:** Keep pelvis height slightly below max leg extension during locomotion for runtime Foot-IK slack. Couple glute helpers with hip extension and 1–3 frame secondary tissue lag on hard landings.
- *Tier 2/3 Fallback:* If glute helpers are absent, keep hip swing-twist clean to preserve mesh volume during deep squats/sits.

### G. Knees, Shins & Calves
- **Screw-Home & Polycentric Rollback:** Apply subtle external tibial rotation (or internal femoral rotation in closed-chain stance) in the final `15–20°` of extension to lock, and unlock to initiate flexion.
- **Eccentric Loading & Biarticular Calves:** Yield the knee on every footstrike; maintain `5–10°` stance micro-bend with pole targets over the toes. Drive calf helpers from *both* knee extension and ankle plantarflexion with 1–2 frame landing lag.

### H. Heels, Ankles, Balls & Toes
- **Subtalar Pronation-to-Supination & Windlass:** At heel strike, pronate/evert the subtalar joint to unlock the midfoot; supinate/invert through mid-stance to lock it. During toe-off, big-toe dorsiflexion tensions the plantar arch (**windlass mechanism**) across the **foot tripod** (heel, 1st met, 5th met).
- **Zero-Slide World Lock & Clearance:** Pin planted contact points in world/floor space throughout stance (zero skate, zero Z-penetration). Respect ankle dorsiflexion (`~20°`) and plantarflexion (`~45–50°`) limits, and clear toes cleanly during swing.

---

## 4. Active-Ragdoll, Hit-Reaction & Detached Gibs Handoff
- **Pose-to-Physics Continuity:** Preserve continuous bone linear and angular velocities across any active-ragdoll handoff frame so physics never jerks.
- **Immediate Gib Handoff & Wound-Normal Recoil:** At `F_sep`, cease skeletal joint rules for the severed segment, emit `gib_detach`, inherit parent world linear/angular velocity, add the wound-normal impulse to the gib, and apply equal-and-opposite recoil to the remaining stump/torso.
- **Proximal-Heavy Inertial Tensors & Motor-Tone Loss:** Compute gib tumble around the segment's *anatomical* center of mass (proximal-heavy). Upon severance, immediately relax distal joints toward passive tenodesis/neutral tone rather than freezing them in a death-grip.

---

## 5. Mandatory Post-Run Verification Gate (18-Point Master Check)
After executing any `bpy` animation script, Cline MUST run a programmatic validation pass on the output file and report pass/fail for all 18 checks:
1. **Data Integrity:** Zero `NaN` or `Inf` values in any bone transform.
2. **Quaternion Hemisphere & Flip Check:** Zero antipodal quaternion flips (`dot(q_prev, q_curr) < 0`) and zero gimbal-lock spikes.
3. **Swing-Twist / Candy-Wrapper Check:** Flag excessive single-bone axial twist (`> 60°`) on upper-arm/femur bones without twist-bone distribution.
4. **Bone-Length & Scale-Shear Check:** All deform bones maintain `scale == (1.0, 1.0, 1.0)` within `±0.001` tolerance.
5. **IK Singularity Guard:** Knees and elbows maintain minimum pre-bend (`>= 3°`) during weight-bearing and reach frames.
6. **Impingement & Clearance Check:** Flag overhead arm abduction (`> 90°`) lacking humeral external rotation, or deep hip flexion (`> 90°`) lacking slight abduction/external rotation.
7. **Trendelenburg Guard:** Flag contralateral pelvic drop exceeding `7°` during healthy (`state != injured`) single-leg stance.
8. **Floor Penetration:** Lowest foot/shoe vertex stays at or above the floor Z-plane (`±0.005 m` tolerance) during stance.
9. **Foot-Skate Delta:** Planted contact bone horizontal displacement stays below `0.005 m` per frame during locked stance windows.
10. **Snap/Pop Detection:** Flag any single-frame bone rotation jump exceeding `45°` (unless tagged as an impact/gib frame).
11. **Jerk & Arc Smoothness:** Flag extreme 3rd-derivative (jerk) spikes on free-moving hand/foot/head trajectories outside tagged impact frames.
12. **SSC Amortization Check:** On tagged explosive rebounds (jumps/sprints), flag eccentric-to-concentric stalls exceeding 10 frames.
13. **XCoM Dynamic Balance:** Verify velocity-adjusted `XCoM` leads the support base during acceleration/locomotion and settles inside it during braking/idles.
14. **Mid-Air Phantom Torque Check:** During tagged `airborne` windows, flag net angular momentum changes lacking compensating counter-rotation.
15. **Momentum Continuity:** Flag instantaneous CoM velocity reversals without deceleration/braking frames (unless tagged as an impact/collision).
16. **Statue & Asymmetry Check:** Flag any `> 10`-frame window with `0.0` spine/pelvis/head delta, and flag identical `0.0` mirrored left/right offsets on full idle/locomotion clips.
17. **Rig-Tier Fallback Compliance:** Confirm zero errors/missing-bone warnings for optional bones when operating on `Tier 2` or `Tier 3` rigs.
18. **Loop & Root-Velocity Closure (if `loop: true`):** Start and end frame pose delta (`< 0.001 m` / `< 0.5°`) AND root velocity/tangent slope match cleanly for seamless engine blending.

---

## 6. Coordinate-Space & Neutral-Base Enforcement (Anti-Splay / Anti-A-Pose)

### A. Mandatory Neutral Base Pose (Exit A-Pose / T-Pose First)
- NEVER treat the rig's rest pose (`0, 0, 0`) as a natural standing pose.
- Before keying any locomotion or action, compute and apply a **Relaxed Neutral Base Pose**:
  - Adduct upper arms down along the torso (`~10–15°` carrying angle clearance from hips), add a slight `5–10°` elbow bend, and rotate palms inward toward the thighs.
  - Align thighs/shins vertically under the hips with feet pointing forward along the character's Forward axis.
- All walk/run/action swings MUST be layered *on top of* this Neutral Base Pose, never on top of the raw A-pose/T-pose.

### B. Zero Local-Axis Guessing (World-to-Local Projection Required)
- NEVER hardcode raw local Euler axes (e.g., `bone.rotation_euler.x += 0.5`) to drive forward/backward swings.
- Every limb swing MUST be defined in **Character Space** (`CHAR_FORWARD`, `CHAR_RIGHT`, `CHAR_UP` detected from the rig audit) and converted into each bone's local rest matrix using a quaternion axis-angle helper:
  - Forward/backward leg & arm swings MUST rotate around `CHAR_RIGHT` (lateral axis), projected into the bone's local space.
  - Abduction/adduction MUST rotate around `CHAR_FORWARD`, projected into the bone's local space.
  - Axial twist MUST rotate around the bone's own longitudinal `Y` axis.
- Alternatively, drive feet and hands via **World-Space IK targets** tracing curved sagittal arcs so Blender's IK solver handles arbitrary bone rolls automatically.

### C. Directional Sanity Check (Add to Post-Run Validation)
- **Sagittal-Plane Swing Check:** During forward walk/run cycles, verify that the foot and hand world-space displacement along `CHAR_FORWARD` is strictly greater than lateral displacement along `CHAR_RIGHT` (flag if lateral splay exceeds `25%` of forward stride length).
- **A-Pose Arm Check:** During neutral walk/run/idle frames, flag if the wrist's lateral distance from the pelvis exceeds shoulder width by `> 0.25 m` (catches arms stuck in A-pose).

### D. Mandatory `bpy` World-Axis Projection Helper
All bipedal `bpy` animation scripts MUST establish a Relaxed Neutral Base Pose first and use `rotate_bone_world_axis` rather than raw Euler or local-axis guesswork:

```python
from mathutils import Quaternion, Vector

def rotate_bone_world_axis(pose_bone, world_axis: Vector, angle_rad: float):
    """
    Rotates a pose_bone around a Character/World-space axis (e.g., CHAR_RIGHT for forward swing),
    automatically compensating for arbitrary Meshy bone rolls and parent transforms.
    """
    pose_bone.rotation_mode = 'QUATERNION'
    # Convert world/character axis into the bone's local rest space
    bone_rest_mat = pose_bone.bone.matrix_local.to_3x3()
    local_axis = (bone_rest_mat.inverted() @ world_axis).normalized()
    delta_q = Quaternion(local_axis, angle_rad)
    pose_bone.rotation_quaternion = pose_bone.rotation_quaternion @ delta_q
```

