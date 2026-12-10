# Trap Detective: Catch, Release, or Recombine?
EE 216 Interactive Demo Extra Credit — December 2026

## Description
Open `index.html` in a modern browser after extracting the ZIP. No server, installation, API key, or internet access is required. This interactive investigation teaches Shockley–Read–Hall (SRH) trap-assisted recombination. The user changes substrate type, net doping, excess carrier concentration, trap energy, trap density, and capture cross-section. Four case presets compare midgap defects, near-band-edge defects, doped material, and thermal equilibrium. The energy diagram visualizes the four gross transition rates, and the graph compares net recombination versus trap energy. Save a case to overlay a reference curve. A single-defect event sampler allows the user to follow a sequence of capture/emission transitions. The diagram arrows represent electron transitions (including electron motion associated with hole capture/emission), not a time-resolved particle simulation.

## Equations and assumptions
Silicon at T = 300 K, ni = 10^10 cm^-3, Eg = 1.12 eV, Ei approximated at midgap. Assume nondegenerate statistics, complete dopant ionization, uniform carrier densities, equal electron/hole capture coefficients, one defect level, and steady-state trap occupancy. Neglect trap charge in the bulk charge-neutrality calculation; this is an imposed-carrier-density model, not a self-consistent device solution. The high-trap-density settings illustrate rate scaling even where that approximation may be poor. The excess electron and hole concentrations are imposed and equal; other recombination mechanisms are neglected.

For net doping magnitude N, majority density = (N + sqrt(N^2 + 4 ni^2))/2; minority density = ni^2/majority. Intrinsic material has n0 = p0 = ni. Then n = n0 + delta and p = p0 + delta.

Let c = vth sigma, with vth = 2 x 10^7 cm/s and sigma in cm^2. c has units cm^3/s. Define n1 = ni exp[(Et - Ei)/(kT)] and p1 = ni exp[-(Et - Ei)/(kT)], in cm^-3. Here kT = 0.025852 eV. The electron and hole emission coefficients are c n1 and c p1 (s^-1).

The four gross rates (cm^-3 s^-1), using trap density NT and filled fraction fT, are:
- R1 = c n NT (1 - fT): electron capture.
- R2 = c n1 NT fT: electron emission.
- R3 = c p NT fT: hole capture.
- R4 = c p1 NT (1 - fT): hole emission.

At steady state, R1 - R2 = R3 - R4. Solving gives fT = (n + p1)/(n + p + n1 + p1). The net recombination rate is U = c NT (np - ni^2)/(n + p + n1 + p1). The implementation evaluates the numerator as delta(n0 + p0 + delta) to avoid cancellation near equilibrium. The displayed effective excess-carrier lifetime is delta/U, undefined in the dark preset (zero excess); the small-signal limiting lifetime can instead be obtained by taking delta -> 0. For a filled defect, the next-event hole capture probability is cp/(cp+cn1) = p/(p+n1); for an empty defect, the next-event electron capture probability is cn/(cn+cp1) = n/(n+p1). The single-defect sampler chooses the next event from these conditional probabilities, updates the occupancy and counts events. It does not simulate waiting times, so its event counts are not physical rates or time-weighted occupancy estimates. All displayed gross and net rates are volumetric. Arrow widths are illustrative and normalized to the largest current gross rate; the bars use a linear scale. The graph is linear in U, and both saved and current curves use the same axes.

## Physical trends to investigate
1. Compare midgap and near-conduction-band defects at the same n and p. With equal capture coefficients, n1 + p1 = 2 ni cosh[(Et-Ei)/kT] is minimized at Et = Ei, so the net rate is maximized there. Near the conduction band, electron emission competes with capture; near the valence band, hole emission competes with capture. High majority-carrier density can broaden the maximum into a plateau.
2. At thermal equilibrium, np = ni^2 and U = 0, even though the individual capture/emission processes continue. R1 = R2 and R3 = R4 separately.
3. Increase NT by 10x with all carrier densities and coefficients fixed. U increases 10x and delta/U decreases 10x, while fT is unchanged. The same scaling applies to the common capture cross-section.

## Hand calculation
Use the default Midgap suspect preset: intrinsic material, delta = 10^14 cm^-3, NT = 10^13 cm^-3, sigma = 10^-15 cm^2, Et = Ei. Then n = p = 1.0001 x 10^14 cm^-3, n1 = p1 = ni = 10^10 cm^-3, c = 2 x 10^-8 cm^3/s. Symmetry gives fT = 0.5. For n = p, the numerator and denominator simplify to U = c NT (n - ni)/2 = (2 x 10^-8)(10^13)(10^14)/2 = 10^19 cm^-3 s^-1. The effective lifetime is delta/U = 10^-5 s = 10 microseconds. Gross capture rates R1 = R3 = 1.0001 x 10^19 cm^-3 s^-1 and emission rates R2 = R4 = 10^15 cm^-3 s^-1. The default screen should show U = 1.00e19, 50.00% occupancy, and 10.0 microseconds. In the dark preset, U is exactly zero. These checks distinguish net recombination from gross capture.

## Sources and AI disclosure
- Stanford EE 216, `261006 - Recombination 2.pdf`, section “Trap-assisted recombination (also called Shockley-Read-Hall)”: four transition rates, detailed balance, equal capture coefficients, steady-state occupancy, net SRH rate, midgap trend, representative thermal velocity and capture cross-section.
- Stanford EE 216, `261001 - Recombination.pdf` and carrier statistics lecture `260929 - Carriers.pdf`: equilibrium carrier densities, excess carriers, lifetime and mass action.
- EE 216 Interactive Demo Extra Credit assignment, December 2026. The course demo site could not be accessed during preparation; the original course lecture and assignment requirements were used directly.
- OpenAI ChatGPT (GPT-6.2) assisted with concept selection, model derivation, HTML/CSS/JavaScript implementation, README, and testing.

## Test results
The HTML was loaded directly into offline Chromium. The default hand calculation matched all three displayed outputs. Across 405 combinations of substrate, doping, injection, trap energy and trap density, the model passed occupancy bounds, detailed/net rate balance, equilibrium and midgap-maximum checks. The case presets, reference overlay, prediction feedback, event sampler, reset and mobile layout were exercised; no JavaScript errors or network requests were observed. The test environment did not require a server, but direct file:// navigation was not used; open the extracted index.html locally before submission.
