# Classic character conversion

The browser draws original SVG shapes using converted display-list matrices.
It contains no SWF runtime, AVM, Ruffle, or ActionScript interpreter. The source
is the preserved **AS2** build with char.swf SHA-256
`cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa`.
The exporter rejects changes to any of its six source binaries. All source
hashes and the actual FFDec version are recorded in `classic-avatar.json`.

Run `python3 tools/character-extract.py` to regenerate. `JAVA` and `FFDEC_JAR`
can point at existing tools; Java and FFDec are development dependencies only.
The current output was produced with JPEXS FFDec 26.5.0.

## Rig and appearance

Sprite464 supplies the original per-frame placement matrices and animation
labels. The native port uses the original walk/swing quadratic limb formulas
and head/hair spring constants. Native physical facing +1 means right; the
source art faces left at positive xscale, so the renderer reverses that sign.
The avatar's original transform is scale0.35998535 with offset(0.55,-38.1)
relative to the character's feet. Original SVG paths supply head, body, hand,
foot, hair1, shirt1 and pants1. Skin/hair colors are entries in the original
normal palettes; the fixed look is a boy, so source eyelashes are invisible.

Supported timelines include stand, walk, run, jump1/2, falling, land1/2, skid,
roll, duck, duckroll, push, climb and climbdown. The controller supplies the source label and
animationTick, including climbing stop checkpoints. The global source tick
advances springs and face state once per31Hz tick. The game loop calls
`advanceCharacter(state)` after every fixed simulation step, including catch-up
steps between rendered frames. Drawing reuses that tick's state, preserving
intermediate labels even when several simulation steps occur before one RAF.
Repeated rendering while paused does not advance state. Optional `state.id`
separates character instances. `drawCharacter` retains lazy initialization for
existing draw-only callers; those callers should use `advanceCharacter` for
complete fixed-step history.

## Eyes and face

The native renderer now separates original eye whites, mask443, outline495,
pupil447/448, and eyelids494. `state.pointer={x,y}` is a world coordinate.
An inverse transform through character facing, jump rotation, avatar scale,
head spring position and nested eye/pupil origins produces the same local
mouse coordinates used by sprite483's frame1 tracking callback. That callback's
angle convention and eyelid height/tilt formulas are translated directly.
Tracking advances at the source tick rate, including while the pointer is up.

Source setParts hides the eyelid's gray chameleon overlay for ordinary looks;
the exporter applies that visibility rule. This corrects the first prototype's
gray eyelids. Red blush overlays are likewise hidden for the selected look.

Source char.blink uses a strict `random()*120<1` test while standing with ordinary
eyes/pupils. Native idle blinking uses that probability and original eye frames
4,5,6,7,8; frame9 returns to the selected appearance's eyes. The explicit frame
scripts override eyelid positions at4,5,8, so the converter uses those script
positions rather than only the authored tween. Runtime randomness is independent
of the preserved game's RNG stream, so identical wall-clock blink times are not
expected. Deterministic tests inject RNG values.

Source movement labels run explicit face entry actions. Run/walk/stand reset the
face; jump1 changes eyes and pupils while retaining the mouth; jump2 plays laugh
frames20..26; falling/climbing plays ooh27..33. Those mouth sequences stop at
their last frame. Landing retains the prior face until a subsequent reset, just
as the source frame scripts do. Push selects angry eyes and mouth61; climbing
selects the source up/down pupil shapes. The pure face state tests cover these
transitions and blink timing. Girl eyelashes, conversations, costume abilities,
blush, eye glances and other special expression systems are outside this look.

Ordinary duck uses original frames592..601: frame592 selects open eyes, up
pupils, and the ooh mouth; frame596 stops the crouch; release resumes597..601.
Duckroll uses443..461: frame443 selects cry eyes, down pupils and ooh; frame457
opens the eyes and stops; release resumes458..461. The controller supplies these
held checkpoints through animationTick. Recovery retains the mouth/pupil state
until the next source resetFace entry. The separate source `hit._yscale=50`
changes the collision clip, not the avatar artwork, so the renderer does not
compress the character a second time.

`tests/character-render.test.ts` preserves a regression for fixed-step rendering:
it advances an entire jump/landing sequence both with and without intermediate
draws, and compares the final SVG choices and all character transforms. The
laugh's final frame26 must survive into landing. Repeated draws at the same
tick must neither change transforms nor advance blink RNG. This checks state
scheduling; it does not pretend that a mock canvas proves browser pixel parity.

## Remaining fidelity work

Visual parity and the relative order of parent/child Flash frame callbacks still
need matched reference/native captures. Head/hair springs are source formulas,
but the exact Flash scheduling order has not been established. Native catch-up
steps preserve each explicit label through `advanceCharacter`; this does not
establish the original Flash parent's versus child's callback phase. The
up/down pupil symbols replace the named tracked pupils; the port retains authored
eyelid positions when the original callback's missing targets yield NaN. That
edge behavior needs reference comparison during climbing. The current renderer
supports one fixed look, not general character customization or NPC content.
