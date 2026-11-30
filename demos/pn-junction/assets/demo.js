// Demo-specific controls and presentation. The shared runtime draws the UI.
const demoConfig = {
  id: 'junction',
  defaults: { logNa: 16, logNd: 16, bias: 0 },
  controls: [
    {
      id: 'logNa',
      label: 'p-side doping Nₐ',
      min: 14,
      max: 18,
      step: 0.1,
      hint: 'Log scale · acceptors in cm⁻³',
    },
    {
      id: 'logNd',
      label: 'n-side doping Nᴅ',
      min: 14,
      max: 18,
      step: 0.1,
      hint: 'Log scale · donors in cm⁻³',
    },
    {
      id: 'bias',
      label: 'Applied bias V',
      min: -3,
      max: 0.5,
      step: 0.01,
      hint: 'Positive = forward bias. The upper limit keeps at least a 0.15 V barrier; high injection can still limit accuracy.',
    },
  ],
  presets: [
    ['Equilibrium', { logNa: 16, logNd: 16, bias: 0 }],
    ['Reverse bias', { logNa: 16, logNd: 16, bias: -2 }],
    ['Unequal doping', { logNa: 17, logNd: 15, bias: 0 }],
  ],
  plotModes: [
    ['Charge', 'rho'],
    ['Field', 'field'],
    ['Potential', 'potential'],
  ],
  defaultPlotMode: 'field',

  render(state, plotMode) {
    // Recompute the allowed forward bias whenever either doping changes.
    const preliminary = junction({
      logNa: state.logNa,
      logNd: state.logNd,
      bias: Math.min(state.bias, 0),
    });
    const maxBias = Math.floor((preliminary.maxBias + 1e-9) * 100) / 100;
    state.bias = Math.min(state.bias, maxBias);
    const model = junction(state);

    const modes = {
      rho: ['Fixed depletion charge', 'ρ (mC/cm³)', 1000, colors.violet],
      field: ['Electric field across the junction', 'E (kV/cm)', 0.001, colors.teal],
      potential: ['Electrostatic potential', 'φ (V)', 1, colors.teal],
    };
    const [title, yLabel, scale, color] = modes[plotMode];
    const series = model.x.map((x, i) => ({ x, y: model[plotMode][i] * scale }));
    const values = series.map(point => point.y);
    const low = Math.min(0, ...values);
    const high = Math.max(0, ...values);
    const span = (high - low) || 1;

    let plotNote;
    if (plotMode === 'field') {
      plotNote = 'The field points from the positive donor charge on the n side toward the negative acceptor charge on the p side. Its sign is negative for this x direction.';
    } else if (plotMode === 'rho') {
      plotNote = 'Mobile carriers are neglected inside the depletion region. The shaded widths change with doping and bias; neutral material lies outside.';
    } else {
      plotNote = 'The p-side neutral potential is the zero reference. The n-side potential is Vᵦᵢ − V; φ increases because E = −dφ/dx.';
    }

    const biasRegime = state.bias === 0
      ? 'Equilibrium'
      : state.bias < 0 ? 'Reverse bias' : 'Forward bias';

    return {
      controls: {
        logNa: { value: scientific(model.Na, 1), min: '10¹⁴', max: '10¹⁸' },
        logNd: { value: scientific(model.Nd, 1), min: '10¹⁴', max: '10¹⁸' },
        bias: {
          value: state.bias.toFixed(2) + ' V',
          min: '−3.00 V',
          max: maxBias.toFixed(2) + ' V',
          maxValue: maxBias,
        },
      },
      metrics: [
        [
          'Depletion width W',
          model.W.toFixed(3),
          'µm',
          `xₚ ${concise(model.xp)} · xₙ ${concise(model.xn)} µm`,
        ],
        [
          'Barrier Vᵦᵢ − V',
          model.barrier.toFixed(3),
          'V',
          `Built-in Vᵦᵢ ${model.Vbi.toFixed(3)} V`,
        ],
        [
          'Peak field |E|',
          (model.peakField / 1000).toFixed(2),
          'kV/cm',
          `C′ ${concise(model.capacitance * 1e9)} nF/cm²`,
        ],
      ],
      plotTitle: title,
      plotOptions: {
        xMin: -model.xp - model.W * 0.1,
        xMax: model.xn + model.W * 0.1,
        yMin: low - span * 0.14,
        yMax: high + span * 0.2,
        xLabel: 'Position x (µm)',
        yLabel,
        series: [{ name: title, data: series, color }],
        bands: [
          { x0: -model.xp, x1: 0, fill: '#ede7f7', label: 'p-side depletion' },
          { x0: 0, x1: model.xn, fill: '#def0eb', label: 'n-side depletion' },
        ],
        vertical: 0,
        title,
        description: `p-side width ${model.xp.toFixed(4)} µm; n-side width ${model.xn.toFixed(4)} µm. Potential barrier ${model.barrier.toFixed(4)} V.`,
      },
      plotNote,
      summary: `${biasRegime} · 300 K · abrupt silicon junction`,
      csv: {
        metadata: { Na_cm3: model.Na, Nd_cm3: model.Nd, bias_V: state.bias },
        headers: ['x_um', 'rho_C_per_cm3', 'E_V_per_cm', 'potential_V'],
        rows: model.x.map((x, i) => [
          x,
          model.rho[i],
          model.field[i],
          model.potential[i],
        ]),
      },
    };
  },
};
