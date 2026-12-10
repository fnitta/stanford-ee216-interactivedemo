# PN Junction Lab

Open Junction.html in Edge, Chrome or Firefox. All dependencies are embedded.
See TEX document for more information on model.

## Lab workflow

Choose Variable width, view SCR and double W. The change in electron current across the shaded region doubles. The hole current change has opposite sign. Total current stays flat in each run. Compare freezes the current run as dotted traces until cleared. Select Fit after changing dimensions. Scroll to zoom, drag to pan, click to lock or release. Lock a first point, choose Measure from here and click a second point. Differences are signed in selection order. CSV uses cm, s, V, eV, C and A. SVG saves individual charts. JSON stores the edited controls. Numeric fields commit on Enter or blur.

## Analytical model

Positive x runs from P to N. Positive voltage lowers the barrier. With thermal voltage v = 8.62e−5 T, ni follows T^1.5 exp(−Eg/2v) normalized to 1.07e10 cm⁻³ at 300 K. Eg = 1.17 − 0.000473 T²/(T+636) eV. Full ionization and Boltzmann statistics are assumed. Mobility inputs are 300 K values scaled by (300/T)^2.2. The optional empirical doping factor is 0.08 + 0.92/[1+(N/1e17)^0.72]. D = μv.

Vbi = v ln(NA ND/ni²). W² = 2 ε (1/NA + 1/ND)(Vbi − V)/q with ε = 11.7 × 8.85e−14 F/cm and q = 1.6e−19 C. NA xp = ND xn. Lengths usually start at the depletion edges, so contacts move with bias. Fixed lengths start at zero as in EE216. Invalid barriers and contact overlap stop the calculation. Equilibrium references use the same spatial coordinates and zero bias depletion profile.

In either base the excess minority density at the edge is ni² expm1(V/v)/N. At distance d from the depletion edge, excess density is its edge value times exp(−d/L), where L = √(Dτeff). The edge injection is q D δedge/L. Analytical base lengths set the displayed window. Disabled bulk loss gives constant excess and zero minority diffusion current in the infinite-lifetime limit. Radiative and Auger losses are linearized in the bases. Displayed diffusion lengths use the entered lifetimes. Majority density follows neutrality. The small neutral field is inferred from majority current balance and omitted from the potential. Minority drift is higher order.

Depletion charge is piecewise constant. E = −φ′. The normalized parabolic potential sets the Boltzmann interpolation between injection edges with np = ni² exp(V/v). Independent manual widths decouple the electrostatic and injection barriers. Analytical drift and diffusion curves illustrate gradients and can disagree with reconstructed currents, particularly inside the SCR. Band edges assume midgap Ei and an arbitrary energy origin.

Physical U = (np−ni²)/[τp(n+ni exp(Et/v))+τn(p+ni exp(−Et/v))] for trap offset Et. Optional terms add (np−ni²)(4.73e−15 + 2.8e−31 n + 9.9e−32 p) with independently selectable radiative and Auger parts. Constant mode replaces the SCR SRH term only. Region switches gate all local losses. Positive U denotes recombination. Prescribed U may drive current even at zero bias.

Base minority fluxes are analytic integrals of the diffusion equation. Within the SCR trapezoidal integration gives Jn = Jn(left edge) + q∫U dx and Jp = Jtotal − Jn. Terminal J is the sum of both injected edge currents and the SCR integral. Bulk losses are already part of edge injection. The cumulative integral begins at the left contact.

## Numerical model and limits

Ideal contacts impose neutral mass action densities and a potential difference equal to the equilibrium contact difference minus bias. A zero-bias solve precedes continuation in steps up to 35 mV. The 841-node mesh clusters at the junction, predicted edges and contacts. A finite-volume Poisson equation uses mobile and dopant charge. Scharfetter–Gummel face currents use Bernoulli weights and log Slotboom variables. A block tridiagonal damped quasi-Newton iteration freezes transport weights, differentiates local losses numerically and limits increments to one thermal unit. The maximum correction must fall below 1e−8 in 60 iterations per step. Total current excursions above max(1e−8 A/cm², 0.001 |Jleft|) reject the run.

Currents and field are right-face samples (last face repeated at the contact). Diffusion uses face differences, drift is the remaining exponentially fitted flux. Large cancelling terms can lose precision. Numerical integrals sum interior control-volume sources. The plotted SCR is an analytical estimate used for switches and budget partitioning. Outside SCR is the terminal residual after subtracting this integral. Hover linearly interpolates nodal samples, including across discontinuities. Extreme scales require independent mesh refinement checks. The model omits degeneracy, tunneling, avalanche, heating and bandgap narrowing. Tests validate selected cases and identities, not experimental accuracy.
