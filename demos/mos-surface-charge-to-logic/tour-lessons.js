/* Detailed English guide for the original 33 complete presets. */
window.TourLessons = [
  [
    "Use flat band as the voltage reference",
    "Start with p-Si, NA = 10¹⁶ cm⁻³, tox = 10 nm, ΦMS = −0.8 V and zero fixed interface charge. These are capacitor parameters, not the later transistor threshold settings.",
    "Compare the band diagram with Surface charge and C–V curves. Flat bands mean zero DC space charge, not zero ability to change charge. A small AC perturbation redistributes carriers over a finite screening length, which explains the nonzero capacitance. Read capacitance per area, not a total device capacitance."
  ],
  [
    "Follow the signs of gate and semiconductor charge",
    "Set VG = −1.8 V; the other capacitor inputs remain at their preset defaults. Compare VG with VFB = −0.8 V, rather than deciding the regime from the sign relative to ground.",
    "Use Space charge to locate the positive mobile-hole peak and Band diagram to see upward bending near the interface. No holes cross the ideal oxide: the bulk contact supplies the responding semiconductor charge. A narrow responding charge region gives a large semiconductor capacitance, so the series combination approaches Cox."
  ],
  [
    "Separate exposed dopants from mobile electrons",
    "Increase VG to −0.6 V. Although the gate remains negative relative to ground, it is positive relative to flat band and therefore repels holes.",
    "Inspect Surface charge, Space charge, Electric field and Potential in that order. Ionized acceptors are fixed and negatively charged; they were present before depletion but were approximately neutralized by holes. Their exposure gives dE/dx = ρ/ε < 0 in silicon. E points into silicon and decays toward the bulk, while ψ decreases with depth because E = −dψ/dx."
  ],
  [
    "Distinguish band energy from electrostatic potential",
    "Increase VG to −0.3 V. This example is weakly inverted, before the conventional strong-inversion criterion.",
    "Compare the surface and neutral bulk in both Band diagram and Potential. All silicon band edges shift together by −qψ; the band gap does not change. A positive surface potential therefore lowers electron band energies. The silicon equilibrium Fermi level stays flat. Gate voltage is divided between oxide voltage, surface potential and the work-function offset; it is not all silicon band bending."
  ],
  [
    "Read threshold as an approximation, not an abrupt switch",
    "Set VG to the depletion-approximation threshold estimate, about 0.0553 V. Keep the same doping, oxide and work-function difference.",
    "The conventional criterion ψs ≈ 2φF means surface electrons are comparable in density to bulk holes. The continuous Poisson–Boltzmann solution need not hit that criterion exactly at a depletion-based voltage estimate. Carriers change smoothly; the material does not undergo a discontinuous transition. The transistor tab later uses an independent VT0 = 0.70 V, so these numerical thresholds must not be equated."
  ],
  [
    "Resolve two negative charge contributions",
    "Set VG = 1 V and keep LF equilibrium response.",
    "Compare the narrow interface spike with the wider negative depletion region in Space charge. Mobile inversion electrons dominate the sharp spike; exposed acceptors account for the broader region. The signed-log vertical spacing keeps both visible: read the tick values rather than treating equal vertical distances as equal charge-density increments. Q–V integrates these contributions into sheet charge, with units different from volume density."
  ],
  [
    "Compare voltage increments, not just absolute band position",
    "Raise VG from 1 to 2 V. A VG = 1 V reference with the same material settings is pinned.",
    "Compare ψs at the two biases and the gate-charge slope. Only about 0.038 V of the extra 1 V becomes additional silicon surface potential; most becomes oxide voltage. The inversion electron population is exponentially sensitive to ψs, so a small extra band shift supplies substantial charge. A pinned equilibrium Q–V sweep with identical material parameters overlaps the current sweep; the pin does not create a different physical curve merely by choosing a different bias."
  ],
  [
    "Establish the LF comparison point",
    "VG returns from 2 to 1 V, and the previous pinned reference is cleared. LF mode and the +5 mV AC probe are selected.",
    "Use C–V curves, AC measurement circuit and Charge Q–V. Cox and the effective semiconductor differential capacitance are in series. In slow equilibrium inversion the semiconductor response is large, so total C approaches Cox. The local AC line is a tangent approximation: δQ ≈ C δV, not a claim that the whole nonlinear curve is a straight line."
  ],
  [
    "Change the measurement response, not the DC inversion layer",
    "Switch LF → HF at the same VG = 1 V and +5 mV probe. Material parameters are unchanged.",
    "Compare Surface charge with C–V curves. The inversion sheet remains because the DC bias was established slowly. Only its incremental AC response is frozen. The smaller effective semiconductor capacitance now limits the series response. The HF tangent is not the derivative of the equilibrium DC Q–V curve; using that derivative would incorrectly recover the LF result."
  ],
  [
    "Change how the DC state is established",
    "Switch HF → Deep depletion at VG = 1 V. This changes the assumed DC branch, not merely the AC response of an existing inversion layer.",
    "The idealized fast sweep does not give minority carriers time to establish the equilibrium inversion sheet. Depletion must extend deeper to support charge; a larger effective separation lowers capacitance below the HF plateau. This is a limiting construction, not a time simulation with a specified generation lifetime. Its dashed bulk Fermi line is an energy reference, not a single equilibrium Fermi level throughout the biased semiconductor."
  ],
  [
    "Return to HF before reversing the AC perturbation",
    "The previous step was deep depletion. This step changes the mode back to HF AND reverses the probe from +5 to −5 mV, while VG stays at 1 V.",
    "Relative to step 10, the DC branch also changes as equilibrium inversion is restored. To isolate just the sign reversal, compare with step 9: both use the same HF DC state and capacitance. Only δV and therefore δQ change sign. The dashed small-signal line illustrates a local linear response, not a frequency sweep or the full trajectory of an AC cycle."
  ],
  [
    "Compare oxide thickness against the pinned reference",
    "Set tox = 30 nm. HF resets to LF and the probe resets from −5 to +5 mV. The pin is an LF 10 nm device at VG = 1 V.",
    "Compare the selected curve with its pinned 10 nm reference to isolate thickness; a direct comparison to step 11 would also include a mode change. Cox falls by a factor of three. The extra oxide voltage needed to support depletion charge raises the estimated threshold. Observe absolute capacitance units, because normalizing to Cox would hide part of this change."
  ],
  [
    "Compare doping at the same oxide thickness",
    "Set NA = 10¹⁷ cm⁻³ and reset tox from 30 to 10 nm. The pinned reference is NA = 10¹⁶ cm⁻³ at the same 10 nm thickness.",
    "Use the pin to isolate doping, rather than comparing directly with the thicker oxide of step 12. Larger doping increases the depletion charge needed per unit depth but reduces the maximum depleted depth. It also changes φF and the threshold estimate. Work-function difference is held fixed in this isolated model. The plotted LF/HF families let you compare their different incremental responses without confusing them with DC charge."
  ],
  [
    "Account for fixed interface charge explicitly",
    "Reset doping from 10¹⁷ to 10¹⁶ cm⁻³ and VG from 1 to −0.8 V. Add Nf = +5 × 10¹¹ cm⁻²; the pin has identical settings except Nf = 0.",
    "Read the leftward shift against the zero-charge pin. The old VG = −0.8 V is no longer flat band because VFB is now about −1.032 V. Fixed charge participates in DC charge balance and the displacement-field jump, but does not follow the AC probe. Even at the NEW flat-band bias, silicon can have zero field while oxide field remains nonzero because the gate must balance the fixed sheet."
  ],
  [
    "Connect electrostatics to a lateral current path",
    "Remove fixed interface charge, clear the pin and set VG = 1 V. Restore the base capacitor example.",
    "The interfacial electron population provides the physical idea of an NMOS inversion channel. Source and drain contacts then supply carriers and create a lateral transport path. The next tab starts an independent transistor example with its own threshold and geometry. Capacitor VG is not a drain bias, and the capacitor charge model alone does not calculate a MOSFET drain current."
  ],
  [
    "Begin a separate long-channel transistor example",
    "Enter Inside a MOSFET with VGS = 0.40 V, VDS = 0 and VT0 = 0.70 V. Other transistor settings reset to defaults; capacitor parameters do not define this transistor.",
    "Observe the absence of a strong inversion channel. The current is zero for two reasons in this preset: gate bias is below the model threshold, and drain bias is zero. Real subthreshold leakage requires a nonzero drain bias to give net source–drain transport. The later Short-channel comparison tab includes a weak-inversion teaching term; this original tab uses ideal hard cutoff."
  ],
  [
    "Create a conducting channel before driving it",
    "Raise VGS to 1.00 V while keeping VDS = 0.",
    "A gate field controls the electron sheet; no mechanical gate opens and no DC gate current crosses the ideal oxide. The channel is present, but there is no lateral voltage difference to create net current. The charge curve is spatially uniform because the channel potential has no source–drain variation. Channel thickness in the drawing encodes charge, not physical inversion-layer thickness."
  ],
  [
    "Add inversion charge at zero drain bias",
    "Raise VGS from 1 to 2 V while retaining VDS = 0.",
    "The overdrive increases from 0.30 to 1.30 V, so |Qi| = Cox times overdrive increases everywhere. Nevertheless ID stays zero. This separates the gate’s role in setting available charge from the drain’s role in driving transport. Read the charge-axis units and distinguish sheet charge from the volume-density plot in the capacitor tab."
  ],
  [
    "Introduce a lateral driving field",
    "Keep VGS = 2 V and raise VDS from 0 to 0.20 V.",
    "Observe the electron direction in the channel and the current operating point. Electrons move from source toward drain, while positive conventional drain current points from drain toward source. The channel remains inverted along its entire length, and low-bias current is approximately proportional to VDS. Animated dots indicate direction, not a calculated drift speed."
  ],
  [
    "Reduce drain-end gate overdrive",
    "Raise VDS from 0.20 to 1.00 V at fixed VGS = 2 V.",
    "The local channel potential rises toward the drain. The gate therefore has less local voltage available to sustain inversion there: VGS − VT − V(y) decreases. Compare Inversion charge with the highlighted drain end. The reduced charge makes the output characteristic bend; it is not a sign that the source has stopped supplying electrons."
  ],
  [
    "Identify where charge vanishes at pinch-off",
    "Set VDS = 1.30 V, equal to VGS − VT.",
    "The inversion charge reaches zero at the drain END in the ideal charge-sheet solution, not throughout the channel. Carriers arriving at the channel end still cross the drain-side high-field region. Contrast this with cutoff, where the gate has not formed a strong inversion channel. The saturation knee belongs to this long-channel approximation; velocity saturation can cause earlier saturation in short devices."
  ],
  [
    "Locate the extra drain-voltage drop",
    "Raise VDS from 1.30 to 3.00 V with channel-length modulation λ = 0.",
    "Compare Output curve and Channel potential using the Look buttons. The current stays about 0.584 mA; the plotted inversion channel ends near 1.30 V. The remaining 1.70 V lies in the drain-side high-field region outside that plotted GCA channel. Do not read the last point as the external drain potential. The depletion outline and pinch-off extent are schematic."
  ],
  [
    "Distinguish a sweep curve from its operating point",
    "Raise VGS from 2.0 to 2.5 V at VDS = 3 V. Pin the VGS = 2 V reference.",
    "On Output curve, horizontal position is VDS and each curve is drawn for a chosen VGS: changing VGS selects a new curve. On Transfer curve, horizontal position is VGS while VDS remains fixed: the point moves along an unchanged relation. This is why the two plots react differently to the same control. Read the dashed reference and current dot separately."
  ],
  [
    "Relate both the knee and current to overdrive",
    "Raise VGS from 2.5 to 3 V and replace the pin with the preceding 2.5 V condition.",
    "More gate overdrive raises the long-channel saturation current quadratically and moves the knee right to 2.30 V. The graph axes may rescale, so compare labeled current values and the pin rather than only apparent curve height. Mobility and oxide thickness are unchanged; this experiment isolates the gate-voltage dependence within the model."
  ],
  [
    "Read the PMOS voltage from its own source",
    "Enter the independent CMOS circuit with VDD = 3.3 V, Vin = 0 and Wp/Wn = 2. Both bodies are tied to their own sources.",
    "Click PMOS to inspect VSG = VDD − Vin. A low absolute gate voltage turns the PMOS on because its source is at the high rail. At settled Vout = VDD, PMOS VSD becomes zero, so the ideal static current is zero. The circuit computes DC endpoints; the physical charging process that brings the output high is not integrated in time."
  ],
  [
    "Swap which device can connect the output to a rail",
    "Raise Vin from 0 to VDD = 3.3 V.",
    "NMOS sees positive VGS and PMOS sees zero VSG. The settled output is ground. At that endpoint the conducting NMOS has zero VDS, so static current is again zero. An ON path means the device can conduct under a voltage difference; it does not guarantee current after the node has settled. Follow the output point on the voltage-transfer curve."
  ],
  [
    "Balance two conducting devices",
    "Set Vin = 1.65 V with balanced width ratio 2.",
    "Both transistors exceed their threshold magnitudes. Their currents must be equal at the solved DC output, which is 1.65 V. The supply-current peak is the current through the full VDD-to-ground path, not charge accumulating at the output. Holding the input here dissipates DC power VDD IDD. This differs from capacitive switching energy, which is outside the quasi-static model."
  ],
  [
    "Test imbalance without replacing the solved output",
    "Keep Vin = 1.65 V but set the hypothetical Vtest to 0.50 V.",
    "Compare orange IP and blue IN at the dashed Vtest line, not at their equilibrium intersection. IP − IN is positive, so an output capacitor would receive net charge and its voltage would rise. Vtest is a diagnostic probe: it does not force the reported equilibrium Vout away from 1.65 V. No capacitance or time-step integration is used here."
  ],
  [
    "Interpret current balance rather than branch dominance",
    "Reset Vtest from 0.50 to 1.65 V; Vin stays 1.65 V.",
    "At the current-curve intersection, incoming and outgoing currents are equal, so net node charging is zero even though both branch currents are nonzero. With a capacitor, C dVout/dt = IP − IN would be zero here. Calling one branch’s DC current dominant at this solved equilibrium would be incorrect. Their relative strengths determine which equilibrium voltage is reached."
  ],
  [
    "Reverse the sign of the current imbalance",
    "Increase Vtest from 1.65 to 2.80 V while leaving the actual inverter inputs unchanged.",
    "At this hypothetical high output, IN exceeds IP. The output would lose positive charge and fall. The fixed equilibrium remains 1.65 V, because Vtest changes where you inspect the current functions rather than their parameters. This establishes direction only; the model does not predict how many nanoseconds the transition would take."
  ],
  [
    "Change device strength and then solve a new equilibrium",
    "Increase Wp/Wn from 2 to 4 and reset Vtest from 2.80 to 1.65 V. Vin stays 1.65 V.",
    "The ratio 2 compensated the assumed 2:1 electron/hole mobility ratio. Increasing it doubles PMOS strength, so IP exceeds IN at the old 1.65 V output. The new solution shifts to approximately 2.994 V, where currents are again equal. The transfer curve moves right: a higher Vin is required to counter the stronger pull-up. Compare at a shared voltage before claiming which pull is stronger."
  ],
  [
    "Add a current correction to the long-channel device",
    "Return to Inside a MOSFET. Set VGS = 2 V, VDS = 3 V and λ = 0.10 V⁻¹. The pin uses identical transistor settings with λ = 0. CMOS width ratio resets in its independent state.",
    "Compare the selected sloping saturation branch with the flat pinned branch. The correction uses excess drain voltage above the knee and is continuous at that knee. Current rises to about 0.683 mA. The charge and potential panels still use the λ = 0 spatial GCA solution; they are not a self-consistent map of the corrected channel length."
  ],
  [
    "Compare body bias with the zero-body-bias pin",
    "Reset λ from 0.10 to 0 and raise VSB from 0 to 2 V. Keep VGS = 2 V and VDS = 3 V; the pin has VSB = 0.",
    "Compare against the pin to isolate body effect; a direct comparison with step 32 would include removal of channel-length modulation as well. With source at 0 V, the body is at −2 V, increasing reverse bias and depletion charge. VT rises to about 1.063 V, reducing gate overdrive, inversion charge and current. This long-channel body effect is distinct from drain-induced threshold lowering in the short-channel tab."
  ]
];
