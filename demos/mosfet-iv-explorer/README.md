# MOSFET I–V Explorer: Long vs Short Channel

**Run:** open `index.html` in any browser (no install, no server, no internet).

## What it models
An n-channel MOSFET's drain current under gradual-channel theory, with carrier velocity limited by velocity saturation. Sliders set V_GS, V_DS, L, W, x_ox, V_T, μ_n and λ. Two plots show I_D vs V_DS (a family of V_GS curves) and I_D vs V_GS. Both compare the result against the long-channel square law.

**Trend:** when L is long (ℰ_c·L ≫ V_ov), the curves follow the square law. Spacing goes as V_ov², the device saturates at V_DS = V_GS − V_T, and I_D ∝ 1/L. When L is short, the lateral field reaches ℰ_c and electrons saturate at v_sat ≈ 10⁷ cm/s. I_D then saturates early (V_DSsat < V_ov), the curves become evenly spaced (I_D ∝ V_ov), and I_D falls far below the long-channel prediction.

## Equations
- C_ox = 3.9 ε₀ / x_ox,  V_ov = V_GS − V_T,  ℰ_c = v_sat/μ,  v(ℰ) = μℰ/(1 + ℰ/ℰ_c)
- Linear: I_D = (W/L) μ C_ox (V_ov − V_DS/2) V_DS / (1 + V_DS/ℰ_c L)
- V_DSsat = ℰ_c L [√(1 + 2V_ov/ℰ_c L) − 1]  (where dI_D/dV_DS = 0)
- Saturation: I_Dsat = W C_ox v_sat (V_ov − V_DSsat), times [1 + λ(V_DS − V_DSsat)]
- Long-channel limit: I_Dsat → (W/2L) μ C_ox V_ov²

## Assumptions
- 300 K, v_sat = 10⁷ cm/s, constant μ
- I_D = 0 below V_T (no subthreshold current)
- No series resistance, body effect, DIBL or V_T roll-off
- CLM is an optional empirical λ

## Hand check
Inputs: μ = 500 cm²/V·s, x_ox = 2 nm, W = 1 µm, L = 0.1 µm, V_ov = 1 V, λ = 0.

- C_ox = 3.9(8.854e-14)/2e-7 = 1.73 µF/cm²
- ℰ_c = 1e7/500 = 2×10⁴ V/cm (2 V/µm, the value in Lecture 10), so ℰ_c L = 0.2 V
- V_DSsat = 0.2(√11 − 1) = 0.463 V
- I_Dsat = (1e-4)(1.73e-6)(1e7)(1 − 0.463) = 0.927 mA
- The long-channel model gives (W/2L)μC_ox V_ov² = 4.32 mA

The demo shows 0.463 V, 927 µA and 4.32 mA, which match. At L = 10 µm, V_DSsat → 0.99 V ≈ V_ov, which recovers the long-channel result.

## Sources
- EE 216 lecture notes, Lectures 9–10 (long-channel MOSFET; "Short, Modern & Future MOSFETs": velocity saturation, I_Dsat = W C_ox (V_GS − V_T − V_DSsat) v_sat)
- J. del Alamo, *Integrated Microelectronic Devices*, MOSFET chapters
- Y. Taur & T. Ning, *Fundamentals of Modern VLSI Devices*, velocity-saturation I–V model

## LLM use
Claude (Anthropic, Claude Opus 5.5) wrote and debugged the HTML/JavaScript and drafted this README. I chose the concept and checked the equations and the hand calculation against the course notes.
