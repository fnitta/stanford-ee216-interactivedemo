# Acoustic and Optical Phonons — EE 216

An interactive EE 216 lesson on acoustic/optical lattice vibrations,
dispersion relations, and phonon energy in carrier scattering. Optional
EE 222/242 connections are clearly labeled asides, not prerequisites.

## Run

Extract the ZIP and open index.html in a modern browser. Keep the files
together. No installation, backend server, internet connection, API key,
or LaTeX renderer is needed. External source links are optional references;
all equations, scripts, and styles needed by the demo are included locally.

## Explore

Switch branches near zero wavevector; compare equal/unequal masses; then
vary wavevector and bond stiffness. Acoustic atoms move together at long
wavelengths; optical atoms move oppositely. Stronger bonds raise frequencies.
Matching the masses closes this model's lattice-frequency gap.
Changing cell size at fixed ka changes the wavelength readout, not frequency.

## Equations and assumptions

The full A–B cell has length $a$ and neighbor spacing $a/2$.
Masses $m_A,m_B$ use kg in equations and u in controls; stiffness $\kappa$
uses N/m; displacements $u_n,v_n$ use m. The wavevector slider is $ka/\pi$.

$$
m_A\ddot u_n=\kappa(v_{n-1}+v_n-2u_n),\qquad
m_B\ddot v_n=\kappa(u_n+u_{n+1}-2v_n).
$$

With $S=\kappa(1/m_A+1/m_B)$,

$$
\omega_\pm^2=S\pm\sqrt{S^2-\frac{4\kappa^2}{m_Am_B}\sin^2(ka/2)}.
$$

Minus is acoustic, plus optical. The animation uses the corresponding
eigenvector. Outputs are $f=\omega/(2\pi)$ in THz, phonon energy
$\hbar\omega$ in meV, lattice-frequency gap in THz, and
$\lambda=2\pi/|k|$ in nm (infinite uniform cell phase at $k=0$).

Assumptions: perfect 1D harmonic lattice; identical nearest-neighbor
springs; one longitudinal displacement per atom; no damping. Parameters
are illustrative, not fitted to silicon. Equal masses close this uniform
chain's folded gap; real silicon retains optical modes because of its
3D structure. Scattering rates and mobility are not calculated.
The energy readout is one phonon quantum, not total animated energy.

## Hand check

At $m_A=28\,\mathrm{u}$, $m_B=56\,\mathrm{u}$, $\kappa=40\,\mathrm{N/m}$:

$$
f_{\mathrm{op}}(0)=\frac{\sqrt{2\kappa(1/m_A+1/m_B)}}{2\pi}
=8.085506\,\mathrm{THz}.
$$

Acoustic $f(0)=0$. Zone-edge frequencies are 4.668169 and 6.601788 THz;
the gap is 1.933619 THz. Optical energy at $k=0$ is 33.438965 meV.

## Sources

- Main course source: EE 216, 261008 - Surfaces.pdf, p. 4.
- Chain derivation: David Tong, Applications of Quantum Mechanics,
  §4.1.2, https://www.damtp.cam.ac.uk/user/tong/aqm/aqm.pdf
  (his neighbor spacing is half this model's cell length).
- Optional asides only: EE 222 L6/PS4 (wavepackets), EE 242 Lecture 5
  (photonic bands). Course PDFs are not redistributed.

## LLM disclosure and optional supporting files

OpenAI Codex helped derive/check the model, write and debug HTML/JavaScript,
typeset equations, and edit the explanations.

walkthrough.html gives a control-by-control guide. backend-validation.pdf
is a two-page equation journal; its source is validation/validation-paper.tex.
MODEL.md documents the implementation. VALIDATION.txt records the final checks.

Optional developer checks (not needed to run the demo):
node check-physics.cjs; node validation/check-interface.cjs;
python3 validation/audit-backend.py (Python/NumPy and Node required).
