/* English reading guide; preset numbers describe unedited conditions. */
window.ShortLessons = [
  [
    "Establish the reference",
    "L = 2 μm, VGS = 1.4 V, VDS = 1.2 V and nominal VT = 0.5 V. Series resistances and all three short-channel corrections are off.",
    "Read the output-curve knee at VGS − VT = 0.9 V. Both curves overlap because they use the same model here. At the selected bias, current is about 0.936 mA.",
    "The gate supplies inversion charge; drain bias drives it along the channel. Beyond the long-channel pinch-off condition, electrons still reach the drain. Saturation means weak sensitivity to additional drain voltage, not an open circuit or zero current."
  ],
  [
    "Change length before changing physics",
    "Only L changes from 2 to 0.15 μm in the standard sequence. No short-channel correction has been enabled yet.",
    "Read the vertical-axis numbers: the graph rescales. Current rises to about 12.477 mA, while the two curves still overlap.",
    "The long-channel expression contains W/L. Shortening L by a factor of about 13.3 therefore predicts that factor of current increase. This is the uncorrected prediction that the following steps test, not a reliable short-channel result."
  ],
  [
    "Separate field from speed",
    "Keep L = 0.15 μm and enable Velocity saturation. External gate and drain voltages stay at 1.4 V and 1.2 V.",
    "Compare the dashed μE line with the blue speed curve. The average field is 8 × 10⁴ V/cm; the orange critical-field guide is 2.5 × 10⁴ V/cm. The blue curve approaches vsat = 10⁷ cm/s.",
    "A shorter distance supports a larger field at the same voltage. At high field, scattering prevents drift speed from continuing to grow as μE. The dot uses VDS,int/L, an average; it is not a calculated local field or the speed of an animated particle."
  ],
  [
    "Distinguish velocity saturation from pinch-off",
    "No physical setting changes from the preceding preset. Only the observation switches from speed versus field to output current.",
    "The blue knee is near 0.528 V, below the long-channel value of 0.9 V. At the selected bias, blue current is about 4.327 mA versus 12.477 mA for the reference.",
    "A short-channel device can saturate through carrier velocity limitation before reaching the long-channel pinch-off condition. Current continues to flow. The dashed curve is the long-channel prediction for the SAME 0.15 μm length, not a second device with L = 2 μm."
  ],
  [
    "Increase charge when speed is limited",
    "Raise VGS from 1.4 to 1.9 V. Keep L = 0.15 μm, VDS = 1.2 V and velocity saturation enabled.",
    "Blue current increases from about 4.327 to 7.917 mA; its intrinsic saturation knee moves from about 0.528 to 0.716 V.",
    "Current depends on carrier charge as well as speed. A stronger gate field increases inversion charge even when speed is limited. In the strong velocity-saturation limit, saturation current approaches a linear dependence on gate overdrive rather than the long-channel square law. These finite-bias examples are not assumed to be exactly linear."
  ],
  [
    "Measure voltage at the internal source",
    "VGS resets from 1.9 to its 1.4 V default. RS changes from 0 to 500 Ω; RD remains zero. Velocity saturation stays on.",
    "Click Source / RS, then Intrinsic channel. Current is about 1.095 mA. ID RS raises the internal source to about 0.548 V, so the channel sees VGS,int ≈ 0.852 V.",
    "External source ground is not the same node as the source at the edge of the intrinsic channel. Source resistance reduces both internal gate–source and drain–source voltages. Current and voltage loss are solved together; the calculation does not subtract a drop based on an unchanged current."
  ],
  [
    "Account for both contact drops",
    "Add RD = 500 Ω while keeping RS = 500 Ω. External VGS = 1.4 V and VDS = 1.2 V do not change.",
    "Click Drain / RD and Intrinsic channel. ID ≈ 1.047 mA; internal source ≈ 0.523 V and internal drain ≈ 0.677 V. Their difference is only VDS,int ≈ 0.153 V.",
    "Most of the externally applied drain voltage is now lost in the contacts. RS directly lowers internal VGS as well as VDS; RD directly lowers internal VDS. The channel does not experience the full external 1.2 V. Use the labeled node voltages to follow the circuit."
  ],
  [
    "Isolate length-dependent threshold reduction",
    "RS and RD reset to 0 Ω. Set VGS = 0.3 V and VDS = 0.05 V. Enable threshold roll-off; DIBL remains off.",
    "On the logarithmic transfer graph, the selected curve shifts left of the reference. Effective VT falls from 0.500 to about 0.443 V. Blue and orange coincide because the selected drain bias is already 0.05 V.",
    "Source/drain depletion regions share electrostatic control with the gate when the channel is short. Less gate voltage is needed to reach inversion. This step isolates the illustrative length-dependent correction; the drain-bias-dependent DIBL correction comes next. The coefficients are teaching parameters, not a process calibration."
  ],
  [
    "Identify the direction of the band picture",
    "Lower VGS from 0.3 to 0.1 V, keep VDS = 0.05 V and enable DIBL. Roll-off remains enabled.",
    "Read left to right: source → channel → drain. Focus on the highlighted source-side barrier. VT is about 0.440 V and channel current is about 6.07 nA.",
    "The low gate voltage leaves an energy barrier to source injection. Some carriers cross it, so OFF current is not exactly zero. This is a lateral energy cartoon, unlike a gate-to-silicon depth profile in the capacitor module. Its detailed shape is not a solved 2-D band profile and should not be differentiated to obtain electric field or charge density."
  ],
  [
    "Let the drain influence the source barrier",
    "Keep VGS = 0.1 V and raise VDS from 0.05 to 1.2 V. Geometry and the enabled effects stay unchanged.",
    "Compare the source-side barrier with the previous step. Effective VT falls from about 0.440 to 0.375 V; current rises from about 6.07 to 38.1 nA.",
    "In a short channel, drain electrostatics reach toward the source and lower the injection barrier: drain-induced barrier lowering. More carriers enter without an increase in gate voltage. The current change includes the ordinary drain-bias factor as well as DIBL; the threshold change specifically reveals the DIBL correction."
  ],
  [
    "Read small currents on a logarithmic axis",
    "No physical setting changes from the preceding preset. The view switches to the transfer characteristic.",
    "Blue uses VDS = 1.2 V; orange uses 0.05 V with the same selected effects. Gray is the uncorrected reference at the selected drain bias. Compare blue and orange below threshold. A y value of −9 means 10⁻⁹ A, or 1 nA.",
    "A lower source barrier moves the transfer curve left and increases OFF current. A linear current axis would hide these small values beside ON current. The intrinsic subthreshold slope parameter is about 89.3 mV per decade here. This model excludes GIDL and gate leakage from its numeric ID."
  ],
  [
    "Keep the three leakage mechanisms separate",
    "Set VGS = −0.3 V and VDS = 2 V. Keep the short-channel length and the enabled velocity, roll-off and DIBL corrections.",
    "Click Leakage paths. The channel route connects source to drain; the GIDL path is near the drain/body region; gate tunneling crosses the insulator. Purple arrows are qualitative.",
    "Low gate bias and high drain bias favor a strong field near the gate–drain edge and band-to-band tunneling. This differs from thermally crossing the source barrier, and from tunneling through the oxide. The displayed ID contains only channel drift/diffusion. A small displayed ID does not establish that the omitted leakage currents are small."
  ],
  [
    "Switch to physical depth through the insulator",
    "VGS and VDS reset to 1.4 and 1.2 V. Roll-off and DIBL reset to OFF. Set EOT = 1.2 nm, select SiO₂, and use the independent illustration voltage Vox = 0.5 V.",
    "The horizontal axis now means depth into the insulator in nm, not lateral source–drain position. SiO₂ physical thickness is 1.2 nm. Read the tilted barrier and its WKB transmission estimate.",
    "An insulator is an energy barrier, but a thin barrier permits quantum tunneling. Vox is specified independently for this illustration; it is not silently equated to gate voltage. Transmission T is for one assumed incident electron energy, not a computed gate current. Returning to ON bias makes the channel current incomparable to the preceding OFF-leakage step as an isolated oxide experiment."
  ],
  [
    "Keep electrical thickness, increase physical thickness",
    "Keep EOT = 1.2 nm and Vox = 0.5 V. Replace SiO₂ (κ = 3.9) with illustrative HfO₂ (κ = 20).",
    "Physical thickness increases from 1.20 to about 6.15 nm while Cox stays the same. The channel-current readout also stays the same because this model holds nominal threshold and the other channel inputs fixed.",
    "High permittivity allows a physically thicker insulator at the same capacitance. Tunneling also depends on barrier height and effective mass, which differ between the two materials. The displayed transmission estimates use stated approximate offsets and masses; high κ alone is not sufficient to predict real gate leakage."
  ],
  [
    "Use a separate injection-limited estimate",
    "L becomes 0.03 μm = 30 nm. EOT resets to 3 nm, the material resets to SiO₂, and velocity saturation resets to OFF. Mean free path is 30 nm. This view uses a separate transport model.",
    "Transmission λ/(λ + L) is 0.500; the injection-current estimate is about 5.465 mA. The dashed line now denotes the ballistic limit, not the long-channel drift reference.",
    "Mean free path measures a typical distance between scattering events. When L is comparable to it, source injection and transmission become essential. This illustrative strong-inversion estimate is not added to the drift current and includes neither contact losses nor DIBL. Do not attribute its difference from step 14 solely to changing L, because EOT and the model also change."
  ],
  [
    "Approach a finite ballistic limit",
    "Reduce L from 30 to 6 nm while keeping mean free path at 30 nm and the other injection-model inputs unchanged.",
    "Transmission rises from 0.500 to 0.833; estimated current rises from about 5.465 to 9.109 mA. Watch the selected point approach the finite dashed limit.",
    "A shorter channel gives scattering fewer opportunities to reduce transmission. Current remains limited by the available injected charge and the chosen thermal injection speed, rather than diverging as 1/L. This nondegenerate estimate omits detailed subbands, confinement and self-consistent quantum electrostatics."
  ]
];
