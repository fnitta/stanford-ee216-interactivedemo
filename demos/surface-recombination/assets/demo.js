// Demo-specific controls and presentation. The shared runtime draws the UI.
const demoConfig = {
  id: 'diffusion',
  defaults: { logTau: 0, logS: 4, zero: false },
  controls: [
    {
      id: 'logS',
      label: 'Surface velocity S',
      min: 0,
      max: Math.log10(2e5),
      step: 0.01,
      hint: 'Log scale · choose Ideal surface for S = 0.',
      onInput(state) {
        state.zero = false;
      },
    },
    {
      id: 'logTau',
      label: 'Bulk lifetime τ',
      min: -1,
      max: 2,
      step: 0.01,
      hint: 'Log scale · 0.1 to 100 µs.',
    },
  ],
  presets: [
    ['Unpassivated', { logTau: 0, logS: Math.log10(2e5), zero: false }],
    ['Passivated', { logTau: 0, logS: Math.log10(50), zero: false }],
    ['Ideal surface', { logTau: 0, logS: 0, zero: true }],
  ],

  render(state) {
    const S = state.zero ? 0 : 10 ** state.logS;
    const tau = 10 ** state.logTau;
    const model = diffusion({ D: 12.4, tau, S });

    return {
      controls: {
        logS: { value: concise(S) + ' cm/s', min: '1 cm/s', max: '200,000 cm/s' },
        logTau: { value: concise(tau) + ' µs', min: '0.1 µs', max: '100 µs' },
      },
      metrics: [
        ['Diffusion length L', model.L.toFixed(2), 'µm', 'L = √(Dτ)'],
        ['Surface retention', pct(model.surfaceFraction * 100), '', 'Relative to bulk excess Gτ'],
        [
          'Surface competition α',
          concise(S * (tau * 1e-6) / (model.L * 1e-4)),
          '',
          'α = Sτ/L · dimensionless',
        ],
      ],
      plotTitle: 'Excess minority carriers near the surface',
      plotOptions: {
        xMin: 0,
        xMax: 5 * model.L,
        yMin: 0,
        yMax: 1.1,
        xLabel: 'Depth into semiconductor x (µm)',
        yLabel: 'Normalized excess Δp / (Gτ)',
        series: [
          { name: 'Excess-hole concentration', data: model.profile, color: colors.teal },
          {
            name: 'Bulk value Gτ',
            data: [{ x: 0, y: 1 }, { x: 5 * model.L, y: 1 }],
            color: colors.violet,
            dashed: true,
          },
        ],
        vertical: model.L,
        dot: { x: 0, y: model.surfaceFraction },
        title: 'Normalized excess holes vs depth',
        description: `Diffusion length ${model.L.toFixed(3)} µm; surface retention ${pct(model.surfaceFraction * 100)}. The curve approaches 1 far from the surface.`,
      },
      plotNote: 'The surface is at x = 0; the dotted line marks one diffusion length L. The horizontal axis rescales to 5L when lifetime changes. Normalization isolates the profile shape, rather than absolute carrier density.',
      summary: `D = 12.4 cm²/s · τ = ${concise(tau)} µs · S = ${concise(S)} cm/s`,
      csv: {
        metadata: { D_cm2_s: model.D, tau_us: model.tau, S_cm_s: model.S },
        headers: ['depth_um', 'normalized_excess_holes'],
        rows: model.profile.map(point => [point.x, point.y]),
      },
    };
  },
};
