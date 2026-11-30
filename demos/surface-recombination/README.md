# Surface Recombination

By Frederick U. Nitta

Explore the steady excess minority-hole concentration near the surface of illuminated n-type material. Hold bulk lifetime fixed and compare unpassivated, passivated, and ideal surfaces. Then vary lifetime to see how the diffusion length changes. The depth axis rescales to five diffusion lengths, so compare its numerical scale as well as the curve shape.

## Run

Open `index.html` in a web browser. All files needed to run this demo are contained in this folder. No installation or build is required.

## Model and assumptions

Let `Delta p = p - p_0`, where `p_0` is the equilibrium hole concentration. Uniform optical generation `G` gives the steady continuity equation and surface boundary condition:

```text
D d²(Delta p)/dx² - Delta p/tau + G = 0
D d(Delta p)/dx at x = 0 = S Delta p(0)
Delta p -> G tau as x -> infinity
```

The solution is:

```text
L = sqrt(D tau)
alpha = S tau/L
y(x) = Delta p(x)/(G tau) = 1 - [alpha/(1 + alpha)] exp(-x/L)
y(0) = 1/(1 + alpha)
```

The diffusivity is fixed at `D = 12.4 cm²/s`; `S` is surface recombination velocity in `cm/s`. The lifetime control displays microseconds, converted to seconds in the calculations. `L` is calculated in centimeters and displayed in micrometers. Depth `x` increases from the planar surface into the sample. Surface retention is the normalized concentration `y(0)`, not a device efficiency or an absolute carrier density.

Assumptions: steady state, low injection, uniform generation, constant `D` and bulk lifetime, negligible drift, a planar surface, and semi-infinite n-type material. The model does not describe finite-wafer effects, pulsed illumination, or injection-dependent recombination. The plot spans `0` to `5L`.

## Source

EE 216, `261022 - Diffusion 2.pdf`, pp. 4–5, for the surface boundary condition and steady diffusion/recombination profile. The course document is a reference and is not included in the public demo.

## Verified check

For `D = 12.4 cm²/s`, `tau = 1 µs = 10^-6 s`, and `S = 10^4 cm/s`, substitution gives:

```text
L = sqrt(12.4 × 10^-6) cm = 35.2136 µm
alpha = 2.83981
y(0) = 1/(1 + alpha) = 0.260430 = 26.0430%
```

The local model returns these values. At the same `D` and lifetime, the unpassivated comparison (`S = 200,000 cm/s`) retains `1.73022%` at the surface, while the passivated comparison (`S = 50 cm/s`) retains `98.6000%`. For the ideal limit `S = 0`, the solution is `y(x) = 1` everywhere.

## LLM use

ChatGPT 6.2 generated the entire demo, including the model, code, and writeup.
