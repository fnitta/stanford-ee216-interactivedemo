# From Gate to Drain
### Long-channel NMOS and PMOS — EE 216 interactive demo

Yu-Chuan Hao | Autumn 2026

## What to explore

Switch between NMOS and PMOS to see how the terminal voltages, channel carriers and current polarity change. The gate controls the inversion charge; the drain bias changes that charge along the channel. At pinch-off the ideal current stops increasing with drain bias.

The voltage sliders increase bias magnitude. For PMOS the displayed voltages and drain current are negative. Both I–V plots use magnitudes so their shapes can be compared directly. The two carrier mobilities are adjustable and remembered separately. The charge ribbon represents sheet-charge magnitude on a nonlinear visual scale, not the physical channel thickness. The arrows indicate carrier motion, not drift speed. The device drawing is not to scale.

Try the four bias presets, change the gate dielectric, or apply reverse body bias and watch the threshold shift. Click either I–V plot to select its voltage. Open `index.html` in a browser; the file is self-contained and works offline.

## Equations and units

Let s = +1 for NMOS and −1 for PMOS. The source is grounded. The gate and drain voltages have sign s; the body voltage is −s Vreverse. Vreverse is VSB for NMOS and VBS for PMOS. Only reverse body bias is modeled.

The capacitance per area is Cox = er eps0/tox [F/cm²], where eps0 = 8.854187817e−14 F/cm and er is the relative dielectric permittivity. EOT = tox(3.9/er). The silicon permittivity is 11.7 eps0.

A first-order source-referenced body-effect correction is used:

    phiF = (kBT/q) ln(Nbody/ni)
    gamma = sqrt(2 q epsSi Nbody)/Cox
    |VT| = |VT0| + gamma [sqrt(2 phiF + Vreverse) − sqrt(2 phiF)]

Here phiF is the magnitude of the bulk Fermi potential (V), gamma has units V^(1/2), q = 1.602176634e−19 C, kBT/q = 0.025852 V at 300 K, and ni is taken as 1e10 cm⁻³ for silicon. Nbody is the acceptor density for NMOS and donor density for PMOS. VT0 is an independently specified zero-body-bias threshold, rather than one calculated from a gate work function. At zero body bias, changing Nbody does not change VT in this model. Local threshold variation along the channel is not included.

Define U = max(0, |VGS| − |VT|), Veff = min(|VDS|, U), and beta = mu Cox W/L. The ideal gradual-channel model gives:

    ID = s beta [U Veff − Veff²/2]
    ID,sat = s beta U²/2
    VDS,sat = s U

For U = 0 the strong-inversion model sets the current to zero. For U > 0, the channel profile is obtained from the smaller root of

    U v(y) − v(y)²/2 = (y/L) [U Veff − Veff²/2]
    v(y) = |V(y)|
    Qinv(y) = −s Cox [U − v(y)]

The displayed transconductance is gm = dID/dVGS = beta Veff (positive for either polarity under this sign convention). The low-drain-bias on resistance is Ron = 1/(beta U) for U > 0. Current per width is |ID|/W. Internally all lengths are converted to cm, mobility is in cm²/(V s), voltages in V, and currents in A.

## Scope

This is a classical long-channel, strong-inversion, drift-only charge-sheet model with constant effective mobility. It omits subthreshold leakage, channel-length modulation, velocity saturation, DIBL, series resistance, quantum confinement and interface charge. The simple body-effect correction uses the source-end threshold throughout the channel; it is not a full distributed body-effect solution. Dielectric and zero-bias threshold are independently adjustable for a controlled comparison. Not every combination represents a manufactured transistor. The model is meant for modest lateral fields; extreme settings illustrate the ideal equations, not a prediction of short-channel behavior.

At and beyond pinch-off, the plotted channel is the ideal onset solution. The drain-side high-field region is indicated schematically; its length and field are not solved. The ideal drift velocity at the pinch-off endpoint is singular, so no velocity curve or physical infinite speed is shown. Below threshold, the channel potential profile is not computed.

## Hand checks

Default geometry: W = 10 µm, L = 3 µm, tox = 15 nm, er = 3.9. With zero body bias, |VT| = 0.60 V, |VGS| = 2.00 V and |VDS| = 0.70 V:

    Cox = 3.9(8.854187817e−14)/(15e−7) = 2.30209e−7 F/cm²
    U = 1.40 V
    NMOS (mu = 400): ID = 400 Cox (10/3)(1.4 × 0.7 − 0.7²/2)
                      = +225.60 µA
    PMOS (mu = 200): ID = −112.80 µA
    NMOS Qinv at the channel end = −0.16115 µC/cm²
    PMOS Qinv at the channel end = +0.16115 µC/cm²

With matched mobility the current magnitudes coincide. For the default geometry pinch-off is reached at +1.4 V for NMOS or −1.4 V for PMOS. The current magnitude then remains constant in the ideal model.

At Nbody = 1e16 cm⁻³ and Vreverse = 1 V, phiF is approximately 0.357 V, gamma is approximately 0.250 V^(1/2), and the threshold magnitude rises by approximately 0.116 V. This reduces the current at fixed gate and drain voltage.

## Sources

- Dan Congreve, EE 216 Lecture 9, Long-Channel MOSFETs, November 19, 2026: inversion charge, gradual-channel approximation and NMOS/PMOS polarity.
- Dan Congreve, EE 216, Long Channel II, December 1, 2026: long-channel I–V, pinch-off, body bias and small-signal transconductance.
- J. A. del Alamo, *Integrated Microelectronic Devices*, Chapter 9, The Long Metal–Oxide–Semiconductor Field-Effect Transistor.

## AI assistance

ChatGPT (OpenAI) was used to help implement and debug the HTML, CSS and JavaScript
