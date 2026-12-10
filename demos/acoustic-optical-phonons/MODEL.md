# EE 216 lattice model: implementation notes

The lesson and equation journal are centered on acoustic and optical
phonons. EE 222 and EE 242 appear only in labeled, high-level optional
asides. No wavepacket, photon, or free-electron propagation is computed.

## Conventions

A sites are at na; B sites at (n+1/2)a. The full cell length is a.
The wavevector control is q=ka/pi, ranging from -1 to 1. The frequency
axis is omega/(2pi), in THz. Mass controls use u; equations use kg.

## Backend

model.js exposes constants U (kg/u), HBAR (J s), and EV (J/eV), plus
mode(ka, branch, massA_u, massB_u, stiffness_N_per_m) and edges(...).

mode() diagonalizes the real symmetric mass-weighted dynamical matrix
given in the equation journal. It uses dimensionless masses relative
to A. The upper eigenvalue comes from a stable hypot discriminant;
the lower comes from determinant divided by the upper eigenvalue,
avoiding cancellation near zero acoustic wavevector.

The returned ea and eb form a unit mass-weighted eigenvector. The
animation converts these to relative physical displacement amplitudes,
including the B site's half-cell phase. Display displacement is rescaled
by a common factor per mode, and the animation clock is slowed.
At equal-mass zone-edge degeneracy, the code chooses a normalized basis
in the degenerate subspace; that choice is not a unique physical mode.

edges() returns the two zone-edge angular frequencies. Their difference,
divided by 2pi, is the lattice-frequency gap. The energy readout is
HBAR*omega/EV*1000 meV: one phonon quantum, not total animated energy.

## Validation

check-physics.cjs checks analytic limits, eigenvector residuals, optical
relative amplitude at zero wavevector, mass and stiffness scaling,
wavevector symmetry, equal-mass gap closure, and energy conversion.

validation/audit-backend.py independently constructs and diagonalizes
the physical 2x2 dynamical matrix with NumPy for 1230 parameter/mode
cases. JSON results include scaled frequency/eigenvector errors and
the model hash. The paper builder requires a matching passing audit.

## Physical scope

Perfect 1D harmonic lattice, identical nearest-neighbor springs, one
longitudinal displacement per atom, and illustrative parameters.
The normal modes are classical; the semiconductor connection interprets
hbar*omega as a phonon energy quantum. Electron energy conservation
during absorption/emission is explained but scattering rates and mobility
are not solved. This chain is not a quantitative model of silicon.
