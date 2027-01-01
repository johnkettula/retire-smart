// Legacy calculation engine copied from the old compressed build (for parity tests only).
var bu = [{ upTo: 11600, rate: 0.1 }, { upTo: 47150, rate: 0.12 }, { upTo: 100525, rate: 0.22 }, { upTo: 191950, rate: 0.24 }, { upTo: 243725, rate: 0.32 }, { upTo: 609350, rate: 0.35 }, { upTo: 1 / 0, rate: 0.37 }], so = 14600;
function hr(t) {
  if (t <= 0) return 0;
  let l = t, e = 0, a = 0;
  for (let n of bu) {
    let i = n.upTo - e, u = Math.min(l, i);
    if (u <= 0 || (a += u * n.rate, l -= u, e = n.upTo, l <= 0)) break;
  }
  return a;
}
function pr(t, l, e) {
  if (e != null) return l * (e / 100);
  let a = Math.max(0, t - so), n = Math.max(0, t + l - so);
  return hr(n) - hr(a);
}
var jv = { 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22, 79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16, 86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4 };
function Lv(t) {
  return t < 73 ? null : t > 100 ? 6 : jv[t] || 6.4;
}
var co = { preMedicarePremiumMonthly: 900, medicarePremiumMonthly: 350, outOfPocketAnnual: 5e3 }, G = { currentAge: 35, retirementAge: 65, lifeExpectancy: 90, currentSalary: 1e5, retirementIncomeMode: "pct", retirementIncomePct: 80, retirementIncomeAmt: 8e4, inflation: 3, investmentGrowth: 10, k401_balance: 5e4, k401_monthly: 1e3, ira_balance: 2e4, ira_monthly: 500, roth_balance: 15e3, roth_monthly: 500, pension_monthly: 0, pension_startAge: 65, ss_monthly: 2e3, ss_startAge: 67, hsa_enabled: false, hsa_balance: 1e4, hsa_monthly: 300, medicareStartAge: 65, preMedicarePremiumMonthly: co.preMedicarePremiumMonthly, medicarePremiumMonthly: co.medicarePremiumMonthly, outOfPocketAnnual: co.outOfPocketAnnual, medicalInflation: 5.5, withdrawalOrder: "smart", applyTaxes: true, taxMode: "bracket", flatTaxRatePct: 22, applyRMD: true, badMarketChancePct: 0, badMarketSeverityPct: 30, returnVolatilityPct: 16, mcTrials: 1e3 }, oo = "retiresmart:settings:v1";
var yr = { smart: ["k401", "ira", "roth"], "401k-ira-roth": ["k401", "ira", "roth"], "roth-first": ["roth", "ira", "k401"], proportional: null };
function ii(t, l = {}) {
  let { currentAge: e, retirementAge: a, lifeExpectancy: n, currentSalary: i, retirementIncomeMode: u, retirementIncomePct: c, retirementIncomeAmt: f, inflation: m, investmentGrowth: g, k401_balance: b, k401_monthly: h, ira_balance: y, ira_monthly: T, roth_balance: z, roth_monthly: R, pension_monthly: d, pension_startAge: r, ss_monthly: v, ss_startAge: p, withdrawalOrder: x = "smart", applyTaxes: _ = true, flatTaxRate: M = null, applyRMD: C = true, ssTaxablePct: H = 85, hsa_balance: B = 0, hsa_monthly: kt = 0, hsa_enabled: Rt = false, medicareStartAge: Fn = 65, preMedicarePremiumMonthly: te = 0, medicarePremiumMonthly: Wn = 0, outOfPocketAnnual: Ql = 0, medicalInflation: $n = 5.5 } = t, { growthOverride: al = null, marketShock: De = null } = l, Ct = Number.isFinite(e) ? e : G.currentAge, Re = Number.isFinite(a) ? Math.max(a, Ct) : Math.max(Ct, G.retirementAge), Ul = Number.isFinite(n) ? Math.max(n, Ct) : Math.max(Ct, G.lifeExpectancy), fa = Math.max(0, Re - Ct), In = (u === "pct" ? i * (c / 100) : f) * Math.pow(1 + m / 100, fa), P = (h + T + R) * 12, Za = g / 100;
  function Ce(U, gt) {
    return al && al[gt] !== void 0 ? al[gt] : De && U >= De.startAge && U < De.startAge + De.durationYears ? Za - De.dropPct / 100 : Za;
  }
  function sa(U, gt) {
    let Ot = Za / 12, Mt = fa * 12;
    return Ot === 0 ? U + gt * Mt : U * Math.pow(1 + Ot, Mt) + gt * ((Math.pow(1 + Ot, Mt) - 1) / Ot);
  }
  let pl = sa(b, h), wa = sa(y, T), Nl = sa(z, R), Pn = Rt ? sa(B, kt) : 0, ra = pl + wa + Nl, ou = Rt ? ((Re >= Fn ? Wn : te) * 12 + Ql) * Math.pow(1 + $n / 100, fa) : 0, yt = [], st = b, lt = y, Gt = z, Lt = B;
  for (let U = Ct; U <= Ul; U++) {
    let gt = U - Ct, Ot = U >= Re, Mt = Ce(U, gt);
    Ot || (st = st * (1 + Mt) + h * 12, lt = lt * (1 + Mt) + T * 12, Gt = Gt * (1 + Mt) + R * 12, Rt && (Lt = Lt * (1 + Mt) + kt * 12));
    let da = U >= r ? d * 12 : 0, ee = U >= p ? v * 12 : 0, mu = ee * (H / 100), Oe = da + ee, Va = Ot ? In * Math.pow(1 + m / 100, U - Re) : i, rt = 0, ma = 0, wl = 0;
    if (Rt && Ot) {
      let ha = U >= Fn ? Wn : te, Ja = U - Re;
      rt = (ha * 12 + Ql) * Math.pow(1 + $n / 100, Ja), ma = Math.min(Lt, rt), Lt -= ma, wl = Math.max(0, rt - ma);
    }
    let Be = 0;
    if (C && Ot) {
      let va = Lv(U);
      va && (Be = (st + lt) / va);
    }
    let Ka = 0, He = st + lt + Gt, Yl = 0, Jt = 0, ae = 0, ne = 0, ka = null;
    if (Ot) {
      let va = Math.max(0, Va - Oe) + wl, ha = da + mu;
      if (Be > 0 && He > 0) {
        let E = st + lt > 0 ? st / (st + lt) : 0, Tt = Math.min(st, Be * E), Gl = Math.min(lt, Be - Tt);
        Yl += Tt, Jt += Gl, st -= Tt, lt -= Gl;
      }
      let Ja = Yl + Jt, ya = Math.max(0, va - Ja);
      if (ya > 0 && He > 0) {
        let E = x === "proportional" ? null : yr[x] || yr.smart;
        if (x === "proportional") {
          let Tt = st + lt + Gt;
          if (Tt > 0) {
            let Gl = (st + lt) / Tt, Ft = _ ? Qv(ha, ya * Gl, M) : 0, li = _ ? ya / (1 - Ft * Gl) : ya, nl = Math.min(li, Tt) / Tt, pa = st * nl, Sl = lt * nl, Wa = Gt * nl;
            Yl += pa, Jt += Sl, ae += Wa, st -= pa, lt -= Sl, Gt -= Wa, ka = "Proportional";
          }
        } else {
          let Tt = ya, Gl = [];
          for (let Ft of E) {
            if (Tt <= 0) break;
            let Fa = { k401: st, ira: lt, roth: Gt }[Ft];
            if (!(Fa <= 0)) if (Ft === "roth") {
              let nl = Math.min(Fa, Tt);
              ae += nl, Gt -= nl, Tt -= nl, nl > 0 && Gl.push("roth");
            } else {
              let nl = _ ? Xv(ha + Yl + Jt, M) : 0, pa = _ ? Tt / (1 - nl) : Tt, Sl = Math.min(Fa, pa), Wa = _ ? Sl * (1 - nl) : Sl;
              Ft === "k401" ? (Yl += Sl, st -= Sl) : (Jt += Sl, lt -= Sl), Tt -= Wa, Sl > 0 && Gl.push(Ft);
            }
          }
          ka = Gl.map((Ft) => ({ k401: "401(k)", ira: "IRA", roth: "Roth IRA" })[Ft]).join(" + ") || "None";
        }
      } else Ja > 0 && (ka = "RMD");
      let ga = Yl + Jt;
      ne = _ ? pr(ha, ga, M) : 0, Ka = Yl + Jt + ae, st = Math.max(0, st) * (1 + Mt), lt = Math.max(0, lt) * (1 + Mt), Gt = Math.max(0, Gt) * (1 + Mt), He = st + lt + Gt;
    }
    Rt && (Lt = Math.max(0, Lt) * (1 + Mt));
    let Ue = Oe, ti = Yl + Jt - ne + ae, vu = Ot ? Math.max(0, Ue + ti) : Va;
    yt.push({ age: U, year: gt, k401: Math.round(Math.max(0, st)), ira: Math.round(Math.max(0, lt)), roth: Math.round(Math.max(0, Gt)), hsa: Math.round(Math.max(0, Lt)), totalPortfolio: Math.round(Math.max(0, st) + Math.max(0, lt) + Math.max(0, Gt)), pensionIncome: Math.round(da), ssIncome: Math.round(ee), guaranteedIncome: Math.round(Oe), portfolioWithdrawal: Math.round(Ot ? Ka : 0), drawK401: Math.round(Yl), drawIra: Math.round(Jt), drawRoth: Math.round(ae), rmdAmount: Math.round(Be), taxPaid: Math.round(ne), withdrawalSource: ka, totalIncome: Math.round(vu), incomeNeed: Math.round(Ot ? Va : 0), healthCost: Math.round(rt), hsaDraw: Math.round(ma), healthGapFromPortfolio: Math.round(wl), isRetired: Ot });
  }
  yt.length === 0 && yt.push({ age: Ct, year: 0, k401: Math.round(b), ira: Math.round(y), roth: Math.round(z), hsa: Math.round(B), totalPortfolio: Math.round(b + y + z), pensionIncome: 0, ssIncome: 0, guaranteedIncome: 0, portfolioWithdrawal: 0, drawK401: 0, drawIra: 0, drawRoth: 0, rmdAmount: 0, taxPaid: 0, withdrawalSource: null, totalIncome: 0, incomeNeed: 0, healthCost: 0, hsaDraw: 0, healthGapFromPortfolio: 0, isRetired: false });
  let Xt = yt[yt.length - 1].totalPortfolio > 0, fu = yt.find((U) => U.isRetired && U.totalPortfolio <= 0), Qt = yt.find((U) => U.isRetired && U.k401 <= 0 && pl > 0)?.age ?? null, su = yt.find((U) => U.isRetired && U.ira <= 0 && wa > 0)?.age ?? null, bl = yt.find((U) => U.isRetired && U.roth <= 0 && Nl > 0)?.age ?? null, ru = Rt ? yt.find((U) => U.isRetired && U.hsa <= 0 && Pn > 0)?.age ?? null : null, Zl = yt.reduce((U, gt) => U + gt.taxPaid, 0), du = yt.reduce((U, gt) => U + gt.healthCost, 0), Zt = yt.reduce((U, gt) => U + gt.hsaDraw, 0);
  return { data: yt, k401_depletedAt: Qt, ira_depletedAt: su, roth_depletedAt: bl, hsa_depletedAt: ru, k401_at_retire: pl, ira_at_retire: wa, roth_at_retire: Nl, hsa_at_retire: Pn, total_portfolio: ra, inflatedTarget: In, yearsToRetire: fa, portfolioSurvives: Xt, exhaustionYear: fu, annualContrib: P, withdrawalOrder: x, totalLifetimeTax: Zl, totalLifetimeHealthCost: du, totalHsaUsed: Zt, firstYearHealthCost: ou, hsa_enabled: Rt };
}
function Xv(t, l) {
  if (l != null) return l / 100;
  let e = Math.max(0, t - so);
  for (let a of bu) if (e <= a.upTo) return a.rate;
  return bu[bu.length - 1].rate;
}
function Qv(t, l, e) {
  if (e != null) return e / 100;
  if (l <= 0) return 0;
  let a = pr(t, l, null);
  return Math.min(0.45, a / l);
}
function Zv(t) {
  let l = t >>> 0;
  return function() {
    l = l + 1831565813 | 0;
    let e = Math.imul(l ^ l >>> 15, 1 | l);
    return e = e + Math.imul(e ^ e >>> 7, 61 | e) ^ e, ((e ^ e >>> 14) >>> 0) / 4294967296;
  };
}
function wv(t) {
  let l = 0, e = 0;
  for (; l === 0; ) l = t();
  for (; e === 0; ) e = t();
  return Math.sqrt(-2 * Math.log(l)) * Math.cos(2 * Math.PI * e);
}
function Vv(t, l, e = 1e3) {
  let { badMarketChancePct: a = 0, badMarketSeverityPct: n = 30, returnVolatilityPct: i = 16 } = l, u = Number.isFinite(t.currentAge) ? t.currentAge : G.currentAge, c = Number.isFinite(t.lifeExpectancy) ? Math.max(t.lifeExpectancy, u) : Math.max(u, G.lifeExpectancy), f = Math.max(1, c - u + 1), m = Zv(42), g = [], b = [], h = 0;
  for (let v = 0; v < e; v++) {
    let p = [];
    for (let _ = 0; _ < f; _++) {
      let M = m() < a / 100, C = i / 100, H = wv(m) * C, B = t.investmentGrowth / 100 + H;
      M && (B -= n / 100), p.push(B);
    }
    let x = ii(t, { growthOverride: p });
    g.push(x.data[x.data.length - 1].totalPortfolio), b.push(x.data.map((_) => _.totalPortfolio)), x.portfolioSurvives && h++;
  }
  let y = [];
  for (let v = 0; v < f; v++) {
    let p = b.map((_) => _[v]).filter((_) => _ !== void 0).sort((_, M) => _ - M);
    if (p.length === 0) continue;
    let x = (_) => p[Math.min(p.length - 1, Math.floor(_ * p.length))];
    y.push({ age: u + v, p10: x(0.1), p25: x(0.25), p50: x(0.5), p75: x(0.75), p90: x(0.9) });
  }
  let T = h / e * 100, z = [...g].sort((v, p) => v - p), R = z[Math.floor(z.length / 2)], d = z[Math.floor(z.length * 0.1)], r = z[Math.floor(z.length * 0.9)];
  return { bands: y, successRate: T, medianEnding: R, worstCase: d, bestCase: r, trials: e };
}
function gr(t) {
  let l = ii(t), e = l.data[l.data.length - 1].totalPortfolio, n = [{ key: "investmentGrowth", label: "Investment Growth", delta: 1, unit: "pt" }, { key: "inflation", label: "Inflation", delta: 1, unit: "pt" }, { key: "retirementAge", label: "Retirement Age", delta: 2, unit: "yrs" }, { key: "retirementIncomePct", label: "Retirement Income %", delta: 5, unit: "pt", onlyIf: (i) => i.retirementIncomeMode === "pct" }, { key: "ss_startAge", label: "SS Start Age", delta: 2, unit: "yrs" }, { key: "k401_monthly", label: "401(k) Monthly Contrib", delta: 0.2, unit: "pct-of-value", isMultiplicative: true }].filter((i) => !i.onlyIf || i.onlyIf(t)).map((i) => {
    let u, c;
    i.isMultiplicative ? (u = { ...t, [i.key]: t[i.key] * (1 + i.delta) }, c = { ...t, [i.key]: t[i.key] * (1 - i.delta) }) : (u = { ...t, [i.key]: t[i.key] + i.delta }, c = { ...t, [i.key]: Math.max(0, t[i.key] - i.delta) });
    let f = ii(u), m = ii(c), g = f.data[f.data.length - 1].totalPortfolio, b = m.data[m.data.length - 1].totalPortfolio;
    return { label: i.label, unit: i.unit, delta: i.delta, baselineEnding: e, upEnding: g, downEnding: b, upChange: g - e, downChange: b - e, upSurvives: f.portfolioSurvives, downSurvives: m.portfolioSurvives, swing: Math.abs(g - b) };
  });
  return n.sort((i, u) => u.swing - i.swing), { baselineEnding: e, results: n };
}
export { G as LEGACY_DEFAULTS, ii as legacyProject, Vv as legacyMonteCarlo, gr as legacySensitivity };
