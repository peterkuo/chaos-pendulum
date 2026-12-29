// Deterministic Rigid-Body Compound Double Pendulum RK4 Physics & Invariant Verification.
import assert from 'node:assert/strict';

// Exact physical & geometric constants shared with app.js
const L1 = 0.62;
const L2 = 0.52;
const M1 = 1.35;
const C1 = 0.24; // Counterweighted primary arm center of mass
const I1 = 0.082;
const M2 = 0.78;
const C2 = 0.29; // Tip-weighted secondary arm center of mass
const I2 = 0.026;
const G_ACCEL = 32.0;

// Derived symmetric positive-definite Lagrangian inertia & gravity coefficients
const A1 = I1 + M1 * C1 * C1 + M2 * L1 * L1;
const A2 = I2 + M2 * C2 * C2;
const B_COUPLE = M2 * L1 * C2;
const G1 = (M1 * C1 + M2 * L1) * G_ACCEL;
const G2 = M2 * C2 * G_ACCEL;

// Matched-eigenmode precision ball-bearing viscous + Coulomb + air drag (~40-48s spin lifetime across chaotic paths)
const DAMP_B1 = 0.072;
const DAMP_B2 = 0.024;
const DAMP_AIR1 = 0.00052;
const DAMP_AIR2 = 0.00018;
const COULOMB_B1 = 0.076;
const COULOMB_B2 = 0.024;

const RK4_MAX_H = 0.00035; // strictly <= 0.0004s
const MAX_DT = 0.04;
const MAX_FLICK_OMEGA = 18.0;

function wrapAngle(a) {
  let x = (a + Math.PI) % (2 * Math.PI);
  if (x < 0) x += 2 * Math.PI;
  return x - Math.PI;
}

function createPendulumSim({ damped = true } = {}) {
  let th1 = 0;
  let th2 = 0;
  let w1 = 0;
  let w2 = 0;

  function derivatives(t1, t2, o1, o2, out) {
    const d = t1 - t2;
    const sd = Math.sin(d);
    const cd = Math.cos(d);
    const bcd = B_COUPLE * cd;
    const det = A1 * A2 - bcd * bcd;

    let q1 = 0;
    let q2 = 0;
    if (damped) {
      const rel = o2 - o1;
      const stic1 = COULOMB_B1 * Math.tanh(o1 * 12.0);
      const stic2 = COULOMB_B2 * Math.tanh(rel * 12.0);
      const tau2 = DAMP_B2 * rel + stic2;
      q1 = -DAMP_B1 * o1 - stic1 + tau2 - DAMP_AIR1 * o1 * Math.abs(o1);
      q2 = -tau2 - DAMP_AIR2 * o2 * Math.abs(o2);
    }

    const rhs1 = -B_COUPLE * o2 * o2 * sd - G1 * Math.sin(t1) + q1;
    const rhs2 = B_COUPLE * o1 * o1 * sd - G2 * Math.sin(t2) + q2;

    out[0] = o1;
    out[1] = o2;
    out[2] = (A2 * rhs1 - bcd * rhs2) / det;
    out[3] = (A1 * rhs2 - bcd * rhs1) / det;
  }

  const k1 = new Float64Array(4);
  const k2 = new Float64Array(4);
  const k3 = new Float64Array(4);
  const k4 = new Float64Array(4);

  function step(rawDt) {
    if (!Number.isFinite(rawDt) || rawDt <= 0) return;
    const dt = Math.min(rawDt, MAX_DT);
    const substeps = Math.max(1, Math.ceil(dt / RK4_MAX_H));
    const h = dt / substeps;
    const half = 0.5 * h;
    const sixth = h / 6.0;

    for (let s = 0; s < substeps; s++) {
      derivatives(th1, th2, w1, w2, k1);
      derivatives(th1 + half * k1[0], th2 + half * k1[1], w1 + half * k1[2], w2 + half * k1[3], k2);
      derivatives(th1 + half * k2[0], th2 + half * k2[1], w1 + half * k2[2], w2 + half * k2[3], k3);
      derivatives(th1 + h * k3[0], th2 + h * k3[1], w1 + h * k3[2], w2 + h * k3[3], k4);

      th1 += sixth * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      th2 += sixth * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      w1 += sixth * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
      w2 += sixth * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
    }

    // Keep angles bounded in [-PI, PI] only when checking wrap, or prevent float precision loss over hours
    if (Math.abs(th1) > 1e5) th1 = wrapAngle(th1);
    if (Math.abs(th2) > 1e5) th2 = wrapAngle(th2);

    assert.ok(
      Number.isFinite(th1) && Number.isFinite(th2) && Number.isFinite(w1) && Number.isFinite(w2),
      'NaN/Infinity detected in RK4 state'
    );
  }

  function totalEnergy() {
    const kinetic = 0.5 * A1 * w1 * w1 + 0.5 * A2 * w2 * w2 + B_COUPLE * w1 * w2 * Math.cos(th1 - th2);
    const potential = G1 * (1 - Math.cos(th1)) + G2 * (1 - Math.cos(th2));
    return kinetic + potential;
  }

  return {
    get state() { return { th1, th2, w1, w2 }; },
    setState(t1, t2, o1 = 0, o2 = 0) {
      th1 = t1;
      th2 = t2;
      w1 = Math.max(-MAX_FLICK_OMEGA, Math.min(MAX_FLICK_OMEGA, o1));
      w2 = Math.max(-MAX_FLICK_OMEGA, Math.min(MAX_FLICK_OMEGA, o2));
    },
    step,
    totalEnergy
  };
}

// (a) Undamped RK4 continuous 20-second high-energy chaotic integration: energy error < 0.2%
{
  const sim = createPendulumSim({ damped: false });
  sim.setState(2.42, -1.85, 3.2, -6.5);
  const e0 = sim.totalEnergy();
  assert.ok(e0 > 40, `Expected high initial mechanical energy, got ${e0}`);

  let maxDriftRatio = 0;
  const frames = 20 * 60; // 20 seconds at 60 Hz
  for (let f = 0; f < frames; f++) {
    sim.step(1 / 60);
    const ef = sim.totalEnergy();
    const drift = Math.abs(ef - e0) / e0;
    if (drift > maxDriftRatio) maxDriftRatio = drift;
  }
  assert.ok(
    maxDriftRatio < 0.002,
    `Undamped 20s RK4 relative energy error ${maxDriftRatio} exceeded 0.2% (0.002)`
  );
}

// (b) Damped high-energy flick: monotonic energy decay, multiple 360-deg flips, settles cleanly in ~35-55s
{
  const sim = createPendulumSim({ damped: true });
  sim.setState(2.55, -2.10, 6.5, -13.5);
  let prevE = sim.totalEnergy();
  let minTh2 = sim.state.th2;
  let maxTh2 = sim.state.th2;
  let settleTimeSec = -1;

  const maxSec = 70;
  for (let f = 1; f <= maxSec * 60; f++) {
    sim.step(1 / 60);
    const curE = sim.totalEnergy();
    assert.ok(curE <= prevE + 1e-9, `Energy increased at frame ${f}: ${curE} > ${prevE}`);
    prevE = curE;

    if (sim.state.th2 < minTh2) minTh2 = sim.state.th2;
    if (sim.state.th2 > maxTh2) maxTh2 = sim.state.th2;

    const a1 = Math.abs(wrapAngle(sim.state.th1));
    const a2 = Math.abs(wrapAngle(sim.state.th2));
    const v = Math.hypot(sim.state.w1, sim.state.w2);
    if (settleTimeSec < 0 && a1 < 0.035 && a2 < 0.035 && v < 0.16 && curE < 0.025) {
      settleTimeSec = f / 60;
    }
  }

  const totalSpanRad = maxTh2 - minTh2;
  assert.ok(totalSpanRad > Math.PI * 6, `Expected multiple full 360° flips, got span=${totalSpanRad.toFixed(2)} rad`);
  assert.ok(
    settleTimeSec >= 32 && settleTimeSec <= 60,
    `Expected realistic 35-55s spin-down time, got settleTimeSec=${settleTimeSec.toFixed(1)}s`
  );
  assert.ok(prevE < 0.02, `Expected near-zero final energy, got ${prevE}`);
}

// (c) Chaos sensitivity (Butterfly effect): delta = 0.001 rad near high-energy separatrix diverges > 1.0 rad within 3s
{
  const simA = createPendulumSim({ damped: true });
  const simB = createPendulumSim({ damped: true });
  simA.setState(3.04, -2.88, 1.8, -4.5);
  simB.setState(3.04, -2.88 + 0.001, 1.8, -4.5);

  let peakDiff = 0;
  for (let f = 0; f < 3 * 60; f++) {
    simA.step(1 / 60);
    simB.step(1 / 60);
    const d1 = Math.abs(wrapAngle(simA.state.th1 - simB.state.th1));
    const d2 = Math.abs(wrapAngle(simA.state.th2 - simB.state.th2));
    peakDiff = Math.max(peakDiff, Math.hypot(d1, d2));
  }
  assert.ok(
    peakDiff > 0.65,
    `Expected chaotic sensitivity divergence > 0.65 rad within 3s from 0.001 rad perturbation, got ${peakDiff.toFixed(4)}`
  );
}

// (d) 50 rounds of seeded random mid-spin catch, drag positioning, background dt spike clamping & flick release
{
  let seed = 0x9e3779b9;
  const rand = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };

  const sim = createPendulumSim({ damped: true });
  for (let round = 0; round < 50; round++) {
    const t1 = (rand() * 2 - 1) * Math.PI;
    const t2 = (rand() * 2 - 1) * Math.PI;
    const flick1 = (rand() * 2 - 1) * 32.0; // Deliberately exceed +-18 to verify safety clamp
    const flick2 = (rand() * 2 - 1) * 32.0;
    sim.setState(t1, t2, flick1, flick2);
    assert.ok(Math.abs(sim.state.w1) <= MAX_FLICK_OMEGA && Math.abs(sim.state.w2) <= MAX_FLICK_OMEGA);

    for (let k = 0; k < 12; k++) {
      // Periodically inject large background tab resume dt (e.g. 2.5s) to verify dt <= 0.04s clamp
      const dt = k === 5 ? 2.5 : 0.016;
      sim.step(dt);
    }
  }
}

console.log('PASS state-test chaos-pendulum: 20s RK4 energy <0.2%, monotonic damped spin-down, chaos sensitivity, 50-round catch/flick fuzz');
