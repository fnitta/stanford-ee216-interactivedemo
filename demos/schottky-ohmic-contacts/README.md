# Schottky vs. ohmic contacts

Explore when a metal on a semiconductor makes a rectifying Schottky diode and when it makes an ohmic contact. Change the doping, the metal work function, ideal vs. pinned Fermi level, and the bias, and you can see the band diagram and the barrier respond. In the Bands view, majority carriers approach the interface from both sides: teal ones go over the barrier, violet ones tunnel through it (leaving a dashed trail), and gray ones turn back. A readout above the band diagram shows the current density at the chosen bias and how it splits between carriers going over the barrier and tunneling through it (at V = 0, the equal flow in each direction).


## Model and equations

All quantities are at T = 300 K (kT = 0.025852 eV). Energies are in eV relative to the metal Fermi level. Lengths are computed in cm and shown in nm. Positive V always means forward bias. For p-type, swap N_C → N_V, (E_C − E_F) → (E_F − E_V), and electrons → holes.

**Carrier statistics and work function** 

```text
E_C − E_F = kT ln(N_C/N)
Φ_S = χ + (E_C − E_F)
```

**Barrier heights** 

```text
ideal:    qφ_Bn = Φ_M − χ
pinned:   qφ_Bn = E_C − E_CNL      Si: E_CNL ≈ E_V + E_G/3  (qφ_Bn ≈ 2E_G/3)
                                   Ge: E_CNL at E_V         (qφ_Bp ≈ 0)
holes:    qφ_Bp = E_G − qφ_Bn
built-in: qφ_bi = Φ_M − Φ_S  =  qφ_B − (E_C − E_F)
```

**Electrostatics, depletion approximation** 

```text
x_d = √[2ε_s(φ_bi − V)/(qN)]
ℰ_max = qN x_d/ε_s
φ(x) = qN(x_d − x)²/(2ε_s)
```

**Thermionic emission** 

```text
J_TE = A*T² exp(−qφ_B/kT) [exp(qV/kT) − 1],   A* ≈ 120 A cm⁻² K⁻²
```

**Tunneling** through the triangular barrier of height φ_B and field ℰ_max:

```text
J_tunn = q v n Θ,   v = √(kT/2πm*),   n = N
Θ = exp[−(4/3) √(2qm*) φ_B^{3/2} / (ħ ℰ_max)]
```

**Contact resistivity** Each path has an equilibrium current J₀ flowing each way (J₀,TE = A*T²e^(−qφ_B/kT) and J₀,tunn = qvNΘ at V = 0). Differentiating J₀[exp(qV/kT) − 1] at V = 0 gives ρ_c = (kT/q)/J₀ for each path, and the two paths act in parallel:

```text
1/ρ_c = 1/ρ_c,TE + 1/ρ_c,tunn
```

**Current vs. bias.** With a barrier, the contact is the thermionic-emission diode in parallel with the tunneling path, treated as an ohmic resistance

```text
J(V) = J_TE(V) + V/ρ_c,tunn
```

With no barrier (φ_bi ≤ 0), the contact is ohmic: J = V/ρ_c.

The dominant path is labeled thermionic when J₀,tunn < 0.1 J₀,TE, tunneling when J₀,tunn > 10 J₀,TE, and mixed (thermionic-field) in between. The contact is labeled ohmic if |J(+0.2 V)/J(−0.2 V)| < 2, leaky Schottky below 30, and Schottky above.

**Material parameters** 

| | Si | Ge |
| --- | --- | --- |
| E_G (eV) | 1.12 | 0.66 |
| χ (eV) | 4.05 | 4.0 |
| N_C, N_V (cm⁻³) | 2.86 × 10¹⁹, 3.1 × 10¹⁹ | 1.04 × 10¹⁹, 6.0 × 10¹⁸ |
| ε_r | 11.7 | 16 |
| Tunneling mass m*, electrons / holes | 0.26 m₀ / 0.39 m₀ | 0.12 m₀ / 0.21 m₀ |

Metal work functions: Al 4.28, Ti 4.33, W 4.55, Mo 4.6, Au 5.1, Ni 5.15, Pt 5.65 eV.

## Assumptions and limits

- One-dimensional, uniform doping, complete ionization, Boltzmann statistics (less accurate above about 10¹⁹ cm⁻³, where the semiconductor becomes degenerate).
- Depletion approximation. With no barrier, the band bending is drawn qualitatively over about ten Debye lengths.
- Tunneling uses the lecture's triangular barrier at ℰ_max, with one Θ for all energies. This overestimates Θ compared with the real parabolic barrier, so ρ_c at heavy doping comes out lower than measured values (see the check below).
- The tunneling path is treated as a bias-independent resistance. No image-force lowering or series resistance.
- If the ideal barrier would exceed E_G or fall below 0, it is clipped to that range.
- Ideal and pinned are the two cases the lecture covers; there is no partial pinning.
- The animation speed is for display only. Over-the-barrier events use the real energy distribution. Tunneling events are shown at Θ^(1/3) instead of Θ so that rare events are visible; this keeps the ordering between cases, and the odds printed under the plot are the real values.

## Sources

- EE 216, `261111 - metal-semiconductor contacts.pdf`: work functions p. 2; ideal barriers p. 4; depletion electrostatics p. 5; bias p. 8; thermionic emission and A* p. 9; pinning pp. 10–13; ohmic contacts p. 13; tunneling, Θ, and contact resistivity p. 14.
- EE 216, `260929 - Carriers.pdf`: N_C, N_V, and n = N_C e^(−(E_C − E_F)/kT).
- Material constants for Ge and tunneling masses: S. M. Sze and K. K. Ng, *Physics of Semiconductor Devices*, 3rd ed.


## Verified check

I hand check the Pinned Schottky (n-Si) preset with Si, n-type, N_D = 10¹⁶ cm⁻³, pinned, 300 K. Constants: kT/q = 0.025852 V, q = 1.602 × 10⁻¹⁹ C, ε_s = 11.7 × 8.854 × 10⁻¹⁴ = 1.036 × 10⁻¹² F/cm, N_C = 2.86 × 10¹⁹ cm⁻³, E_G = 1.12 eV, A* = 120 A cm⁻² K⁻².

```text
1. Fermi level      E_C − E_F = kT ln(N_C/N_D) = 0.025852 × ln(2.86 × 10¹⁹ / 10¹⁶)        = 0.2057 eV
2. Barrier (pinned) qφ_Bn     = 2E_G/3 = 2(1.12)/3                                       = 0.7467 eV
3. Built-in         qφ_bi     = qφ_Bn − (E_C − E_F) = 0.7467 − 0.2057                    = 0.5410 eV
4. Depletion width  x_d       = √(2ε_s φ_bi / qN_D)
                              = √(2 × 1.036 × 10⁻¹² × 0.5410 / (1.602 × 10⁻¹⁹ × 10¹⁶))   = 2.645 × 10⁻⁵ cm = 264.5 nm
5. Peak field       ℰ_max     = qN_D x_d / ε_s = (1.602 × 10⁻³)(2.645 × 10⁻⁵)/(1.036 × 10⁻¹²)
                                                                                         = 4.09 × 10⁴ V/cm = 40.9 kV/cm
6. Saturation       J_S       = A*T² e^(−qφ_B/kT) = 120 × 300² × e^(−0.7467/0.025852)
                              = 1.08 × 10⁷ × e^(−28.88)                                  = 3.09 × 10⁻⁶ A/cm²
7. Contact resist.  ρ_c       = (kT/q)/J_S = 0.025852 / 3.09 × 10⁻⁶                       = 8.37 × 10³ Ω·cm²
8. Forward current  J(+0.45 V) = J_S (e^(0.45/0.025852) − 1) = 3.09 × 10⁻⁶ × 3.63 × 10⁷   = 112 A/cm²
```

| Quantity | Hand | Demo | Where it appears in the demo |
| --- | --- | --- | --- |
| E_C − E_F | 0.2057 eV | 0.206 eV | Arrow in the bulk on the Bands and Vacuum level views |
| qφ_B | 0.747 eV | 0.747 eV | First metric card |
| qφ_bi | 0.541 eV | 0.541 eV | "bending" under the depletion width; band diagram label |
| x_d | 264.5 nm | 264.5 nm | Second metric card |
| ℰ_max | 40.9 kV/cm | 40.9 kV/cm | Under the depletion width |
| J_S | 3.09 × 10⁻⁶ A/cm² | 3.1 × 10⁻⁶ A/cm² | Current readout at V = 0 ("each way"), or the I–V curve in reverse bias |
| ρ_c | 8.37 × 10³ Ω·cm² | 8.4 × 10³ Ω·cm² | Third metric card |
| J(+0.45 V) | 112 A/cm² | 1.12 × 10² A/cm² | Current readout with the Forward bias preset |


This verifies that the demo matches hand calculations.

## LLM use

The code, writeup, and page display were written with assistance from Claude (Claude Opus 5.5, Anthropic). Outputs were checked by hand against the EE 216 lecture equations.
