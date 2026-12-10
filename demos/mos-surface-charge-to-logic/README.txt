MOS, FROM SURFACE CHARGE TO LOGIC
EE 216 Interactive Demo Extra Credit

Main concept
Gate voltage controls surface charge. That charge forms a MOSFET channel,
sets drain current, and determines how a CMOS inverter pulls its output.
The short-channel tab extends this story by showing limits of gate control
and carrier transport. The core learning path is capacitor -> MOSFET -> CMOS.

Run and explore
Extract the whole ZIP and open index.html in a modern browser. Keep every
file and the fonts folder together. Relative paths and bundled assets allow
use without installation, server backend, internet access or an API key.
Select Start guided tour for the 33-step core path. Next applies a complete
preset, highlights a live observation, and explains the physics in English.
The summary separates Changed from Reset to default, including actual edited
settings, independent tab states, and pinned-reference changes. Unchanged
settings are expandable. Look buttons switch figures beside the explanation.
Previous, Jump to step and Reapply step also report the actual transition.
Exit tour returns to freely adjustable controls. The 03 - Short-channel
comparison tab has a separate 16-step guide with the same explanatory approach.

Recommended first experiments
1. Capacitor: flat band -> accumulation -> depletion -> inversion. Compare
   surface charge and band bending, then distinguish LF, HF and deep depletion.
2. MOSFET: create a channel at VDS = 0, then raise VDS to drive current.
   Follow drain-end charge to pinch-off and saturation. Saturation is not OFF.
3. CMOS: compare low, high and intermediate Vin. Use Vtest to see which branch
   would charge or discharge a hypothetical displaced output. The solved DC
   output always balances IP = IN; Vtest does not replace that output.

Equations and assumptions
Internally, electrostatics use cm, F, C and V. UI geometry and axes show their
own units; current is usually displayed in mA. Temperature is 300 K.
Capacitor: rho = q(p - n + ND+ - NA-), dE/dx = rho/epsilon,
E = -dpsi/dx, EC shifts by -q psi, and VG = VFB + psi_s - QSi/Cox,
where VFB = PhiMS - Qf/Cox includes the fixed interface charge.
A nondegenerate Poisson-Boltzmann model calculates QSi(psi_s); charge balance
is Qgate + QSi + Qf = 0. Cox = epsilonOx/tox. LF capacitance is dQgate/dVG.
HF uses a frozen-inversion depletion-envelope AC approximation with the same
DC equilibrium as LF. Deep depletion uses a separate limiting DC branch.
Long-channel MOSFET: beta = mu Cox W/L, u = VGS - VT.
ID = 0 for u <= 0; ID = beta(u VDS - VDS^2/2) for 0 <= VDS < u;
ID = beta u^2/2 * [1 + lambda(VDS - u)] for VDS >= u > 0.
Body bias: VT = VT0 + gamma[sqrt(2phiF + VSB) - sqrt(2phiF)].
CMOS: solve IN(Vin,Vout) = IP(VDD-Vin,VDD-Vout) for the DC output.
The core transistor model has constant mobility and ideal hard cutoff. Its
spatial plots are first-order GCA, even when current uses the lambda correction.
No transient delays, actual animation speeds or calibrated leakage are implied.
Short-channel comparison adds velocity-limited drift, a phenomenological
weak-inversion term, illustrative DIBL/roll-off and self-consistent contact
voltage drops. Lateral band shapes and GIDL paths are qualitative. WKB oxide
transmission and quasi-ballistic injection are separate illustrative estimates.
These are teaching approximations, not a calibrated SPICE or TCAD model.
Full equations, constants and limits: MODEL_NOTES.txt and SHORT_CHANNEL_NOTES.txt.

Reproducible hand check
In Inside a MOSFET, set mu = 400 cm^2/(V s), tox = 10 nm, W = 10 um,
L = 2 um, VT0 = 1 V, VSB = 0, lambda = 0, VGS = 2 V.
Cox = 3.45313325e-7 F/cm^2; beta = 0.690626649 mA/V^2.
At VDS = 0.2 V, ID = beta(1*0.2 - 0.2^2/2) = 0.124312797 mA.
At VDS = 2 V, ID = beta*1^2/2 = 0.345313325 mA.
The implemented model reproduces these values. Additional numerical checks
and scope limits are recorded in the two model-note files. All 33 core guide
steps were checked after the detailed explanation/transition update.

Sources
Stanford EE 216, Principles and Models of Semiconductor Devices:
261117 - MOS capacitors; 261119 - Long Channel Mosfets;
261201 - Long channel II; 261203 - Short Channel.
Figures are original interactive redrawings of lecture concepts. Original
lecture PDFs are not redistributed. Inter is bundled under SIL Open Font
License; see fonts/OFL.txt. Equations use native MathML.

AI assistance
OpenAI Codex (ChatGPT) helped review supplied material, design the interface,
implement models, write explanations, and run numerical and browser checks.
This does not claim independent student authorship or student verification.

Files
index.html and all local JS/CSS files are needed; keep the fonts folder.
tour-lessons.js supplies the expanded core explanations; short-lessons.js
supplies the expanded short-channel explanations. The TXT files document the
models. verify-short.cjs and short-validation.json are optional numerical
verification aids; Node.js is not needed to use the browser demo.

Equation typography: bundled STIX Two Math (SIL OFL; fonts/STIX-OFL.txt).
All reference equations use centered MathML with full-size fraction terms.
