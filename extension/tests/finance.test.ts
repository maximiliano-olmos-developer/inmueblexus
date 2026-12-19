import { describe, expect, test } from 'vitest';
import {
  FinanceInputError, acquisitionCost, annualDebtService, flipAnalysis, flipScenarios, holdAnalysis, interestPaid, irr, loanBalance,
  maxPurchasePriceForFlip, missingAssumptions, monthlyPayment, npv, rentalAnalysis, rentalScenarios, requireAssumption, round2, totalInvestment,
  type AcquisitionInput, type FlipInput, type LoanInput, type RentalInput,
} from '../src/core/finance';
import { declared, unavailable } from '../src/core/evidence';

// DATOS SINTÉTICOS: las tasas (6 %, 1 %, 20 %…) son números de prueba, NO tasas vigentes de ninguna comunidad.
const acq: AcquisitionInput = { price: 100000, taxRate: 0.06, notary: 1000, registry: 500, gestoria: 400, agencyRate: 0.01, other: 100 };
const loan: LoanInput = { principal: 80000, annualRate: 0.03, years: 25 };
const rent: RentalInput = { monthlyRent: 700, vacancyRate: 0.05, fixedOpexAnnual: 1500, variableOpexRate: 0.08 };
const flip: FlipInput = { acquisition: acq, reform: 20000, reformContingencyRate: 0.1, holdingMonths: 6, holdingCostMonthly: 200, salePrice: 170000, saleCostRate: 0.03, capitalGainsRate: 0.2 };

describe('adquisición e inversión', () => {
  test('desglose y total', () => {
    const a = acquisitionCost(acq);
    expect(a.taxes).toBeCloseTo(6000, 6); expect(a.agency).toBeCloseTo(1000, 6);
    expect(a.closingCosts).toBeCloseTo(9000, 6); expect(a.total).toBeCloseTo(109000, 6);
  });
  test('inversión total y capital propio', () => {
    const i = totalInvestment({ acquisition: acq, reform: 10000, otherUpfront: 1000, loan });
    expect(i.totalInvestment).toBeCloseTo(120000, 6); expect(i.equity).toBeCloseTo(40000, 6);
  });
  test('el préstamo no puede superar la inversión', () => {
    expect(() => totalInvestment({ acquisition: acq, loan: { ...loan, principal: 500000 } })).toThrow(FinanceInputError);
  });
});

describe('préstamo', () => {
  test('cuota francesa conocida (100 000 € al 3 % a 25 años ≈ 474,21 €)', () => {
    expect(monthlyPayment({ principal: 100000, annualRate: 0.03, years: 25 })).toBeCloseTo(474.21, 2);
  });
  test('saldo final 0 e intereses coherentes', () => {
    const l = { principal: 100000, annualRate: 0.03, years: 25 };
    expect(loanBalance(l, 300)).toBeCloseTo(0, 4); expect(loanBalance(l, 0)).toBeCloseTo(100000, 6);
    expect(interestPaid(l, 300)).toBeCloseTo(monthlyPayment(l) * 300 - 100000, 6);
    expect(interestPaid(l, 12)).toBeCloseTo(monthlyPayment(l) * 12 - (100000 - loanBalance(l, 12)), 6);
    expect(annualDebtService(l)).toBeCloseTo(monthlyPayment(l) * 12, 9);
  });
  test('tipo 0 %', () => {
    const l = { principal: 120000, annualRate: 0, years: 10 };
    expect(monthlyPayment(l)).toBeCloseTo(1000, 9); expect(loanBalance(l, 60)).toBeCloseTo(60000, 6); expect(interestPaid(l, 60)).toBeCloseTo(0, 9);
  });
  test('principal 0 y validación de plazo', () => {
    expect(monthlyPayment({ principal: 0, annualRate: 0.03, years: 10 })).toBe(0);
    expect(() => monthlyPayment({ principal: 1000, annualRate: 0.03, years: 0 })).toThrow(FinanceInputError);
  });
});

describe('TIR y VAN', () => {
  test('casos conocidos', () => {
    expect(irr([-100, 110])).toBeCloseTo(0.1, 6);
    const r = irr([-100, 50, 50, 50])!; expect(npv(r, [-100, 50, 50, 50])).toBeCloseTo(0, 6); expect(r).toBeCloseTo(0.2337, 3);
  });
  test('sin cambio de signo → null', () => { expect(irr([100, 50])).toBeNull(); expect(irr([-100, -5])).toBeNull(); });
});

describe('alquiler (C)', () => {
  const inv = { acquisition: acq, reform: 10000, otherUpfront: 1000 };
  test('métricas con préstamo (valores a mano)', () => {
    const r = rentalAnalysis(inv, rent, loan);
    expect(r.potentialRent).toBeCloseTo(8400, 6); expect(r.collectedRent).toBeCloseTo(7980, 6);
    expect(r.opex).toBeCloseTo(2138.4, 6); expect(r.noi).toBeCloseTo(5841.6, 6);
    expect(r.grossYield).toBeCloseTo(0.084, 9); expect(r.netYield).toBeCloseTo(5841.6 / 120000, 9); expect(r.capRate).toBeCloseTo(0.058416, 9);
    expect(r.debtService).toBeCloseTo(annualDebtService(loan), 6);
    expect(r.cashFlow).toBeCloseTo(5841.6 - annualDebtService(loan), 6);
    expect(r.cashOnCash).toBeCloseTo(r.cashFlow / 40000, 9);
  });
  test('punto de equilibrio: con esa renta o esa ocupación el cash flow es 0', () => {
    const r = rentalAnalysis(inv, rent, loan);
    const atRent = rentalAnalysis(inv, { ...rent, monthlyRent: r.breakEvenMonthlyRent! }, loan);
    expect(atRent.cashFlow).toBeCloseTo(0, 6);
    const occ = r.breakEvenOccupancy!;
    const atOcc = rentalAnalysis(inv, { ...rent, vacancyRate: 1 - occ }, loan);
    expect(atOcc.cashFlow).toBeCloseTo(0, 6);
  });
  test('sin préstamo: cash-on-cash sobre toda la inversión', () => {
    const r = rentalAnalysis(inv, rent); expect(r.debtService).toBe(0); expect(r.cashOnCash).toBeCloseTo(5841.6 / 120000, 9);
  });
  test('capital propio 0 → cashOnCash null (no inventa un valor)', () => {
    const r = rentalAnalysis({ acquisition: acq }, rent, { principal: 109000, annualRate: 0.03, years: 25 });
    expect(r.cashOnCash).toBeNull();
  });
  test('escenarios de alquiler', () => {
    const s = rentalScenarios(inv, rent, loan, [{ label: 'Renta −10 %', rentDelta: -0.1 }, { label: 'Vacancia +10 pts', vacancyDelta: 0.1 }]);
    expect(s.map((x) => x.label)).toEqual(['Base', 'Renta −10 %', 'Vacancia +10 pts']);
    expect(s[1].result.cashFlow).toBeLessThan(s[0].result.cashFlow); expect(s[2].result.cashFlow).toBeLessThan(s[0].result.cashFlow);
  });
});

describe('compra-reforma-venta (B)', () => {
  test('cifras a mano', () => {
    const r = flipAnalysis(flip);
    expect(r.reformTotal).toBeCloseTo(22000, 6); expect(r.holdingCosts).toBeCloseTo(1200, 6); expect(r.projectCost).toBeCloseTo(132200, 6);
    expect(r.grossMargin).toBeCloseTo(39000, 6); expect(r.saleCosts).toBeCloseTo(5100, 6);
    expect(r.preTaxProfit).toBeCloseTo(32700, 6); expect(r.tax).toBeCloseTo(6540, 6); expect(r.netProfit).toBeCloseTo(26160, 6);
    expect(r.roi).toBeCloseTo(26160 / 132200, 9); expect(r.annualizedRoi).toBeCloseTo(Math.pow(1 + 26160 / 132200, 2) - 1, 9);
    expect(r.netMarginOnSale).toBeCloseTo(26160 / 170000, 9); expect(r.breakEvenSalePrice).toBeCloseTo(132200 / 0.97, 6);
  });
  test('sin impuesto sobre pérdidas y con préstamo', () => {
    const loss = flipAnalysis({ ...flip, salePrice: 120000 });
    expect(loss.preTaxProfit).toBeLessThan(0); expect(loss.tax).toBe(0); expect(loss.netProfit).toBeCloseTo(loss.preTaxProfit, 9);
    const lev = flipAnalysis({ ...flip, loanPrincipal: 90000 });
    expect(lev.cashInvested).toBeCloseTo(132200 - 90000, 6); expect(lev.netProfit).toBeCloseTo(26160, 6); expect(lev.roi!).toBeGreaterThan(flipAnalysis(flip).roi!);
  });
  test('en el precio de venta de equilibrio el beneficio es 0', () => {
    const be = flipAnalysis(flip).breakEvenSalePrice!;
    expect(flipAnalysis({ ...flip, salePrice: be }).netProfit).toBeCloseTo(0, 6);
  });
  test('precio máximo de compra: reproduce el objetivo al volver a calcular', () => {
    const { acquisition, ...rest } = flip; const { price: _p, ...acqNoPrice } = acquisition; void _p;
    for (const target of [0, 0.15, 0.3]) {
      const p = maxPurchasePriceForFlip({ ...rest, acquisition: acqNoPrice, targetReturn: target })!;
      const r = flipAnalysis({ ...flip, acquisition: { ...acq, price: p } });
      expect(r.netProfit / r.projectCost).toBeCloseTo(target, 9);
    }
  });
  test('precio máximo: null si el objetivo es inalcanzable', () => {
    const { acquisition, ...rest } = flip; const { price: _p, ...acqNoPrice } = acquisition; void _p;
    expect(maxPurchasePriceForFlip({ ...rest, acquisition: acqNoPrice, salePrice: 20000, targetReturn: 0.2 })).toBeNull();
  });
  test('escenarios de riesgo empeoran el resultado y conservan la etiqueta', () => {
    const s = flipScenarios(flip, [{ label: 'Venta −10 %', salePriceDelta: -0.1 }, { label: 'Reforma +30 %', reformOverrunRate: 0.3 }, { label: '+4 meses', extraHoldingMonths: 4 }]);
    expect(s.map((x) => x.label)).toEqual(['Base', 'Venta −10 %', 'Reforma +30 %', '+4 meses']);
    for (const x of s.slice(1)) expect(x.result.netProfit).toBeLessThan(s[0].result.netProfit);
    expect(s[1].result.saleCosts).toBeCloseTo(153000 * 0.03, 6);
  });
});

describe('comprar y mantener (A)', () => {
  const base = { investment: { acquisition: acq, reform: 10000, otherUpfront: 1000 }, rental: rent, years: 5, appreciationRate: 0, rentGrowthRate: 0, opexGrowthRate: 0, saleCostRate: 0 };
  test('sin préstamo ni crecimiento: retorno total a mano', () => {
    const h = holdAnalysis(base);
    expect(h.cumulativeCashFlow).toBeCloseTo(5 * 5841.6, 6); expect(h.netSaleProceeds).toBeCloseTo(100000, 6);
    expect(h.totalReturn).toBeCloseTo(5 * 5841.6 + 100000 - 120000, 6); expect(h.roi).toBeCloseTo(h.totalReturn / 120000, 9);
    expect(npv(h.irr!, h.flows)).toBeCloseTo(0, 5);
  });
  test('con préstamo: saldo final coherente y capital propio correcto', () => {
    const h = holdAnalysis({ ...base, loan, appreciationRate: 0.02, rentGrowthRate: 0.02, opexGrowthRate: 0.02, saleCostRate: 0.03 });
    expect(h.equity).toBeCloseTo(40000, 6); expect(h.finalLoanBalance).toBeCloseTo(loanBalance(loan, 60), 6);
    expect(h.finalValue).toBeCloseTo(100000 * Math.pow(1.02, 5), 6);
    expect(h.netSaleProceeds).toBeCloseTo(h.finalValue * 0.97 - h.finalLoanBalance, 6);
    expect(h.years[1].collectedRent).toBeCloseTo(8400 * 1.02 * 0.95, 6);
    expect(npv(h.irr!, h.flows)).toBeCloseTo(0, 5);
  });
  test('el préstamo deja de pagar cuota al acabar su plazo', () => {
    const h = holdAnalysis({ ...base, years: 3, loan: { principal: 20000, annualRate: 0.03, years: 2 } });
    expect(h.years[0].debtService).toBeGreaterThan(0); expect(h.years[2].debtService).toBe(0); expect(h.years[2].loanBalance).toBe(0);
  });
  test('validaciones', () => {
    expect(() => holdAnalysis({ ...base, years: 0 })).toThrow(FinanceInputError);
    expect(() => holdAnalysis({ ...base, years: 2.5 })).toThrow(FinanceInputError);
    expect(() => holdAnalysis({ ...base, appreciationRate: -1 })).toThrow(FinanceInputError);
  });
});

describe('supuestos con procedencia, validación y determinismo', () => {
  test('un supuesto desconocido no se convierte en 0', () => {
    expect(() => requireAssumption(unavailable<number>('sin tasa vigente'), 'ITP')).toThrow(FinanceInputError);
    expect(requireAssumption(declared(0.06), 'ITP')).toBe(0.06);
    expect(missingAssumptions({ itp: declared(0.06), notaria: unavailable<number>() })).toEqual(['notaria']);
  });
  test('entradas inválidas', () => {
    expect(() => acquisitionCost({ ...acq, price: -1 })).toThrow(FinanceInputError);
    expect(() => acquisitionCost({ ...acq, price: NaN })).toThrow(FinanceInputError);
    expect(() => acquisitionCost({ ...acq, taxRate: 1.5 })).toThrow(FinanceInputError);
    expect(() => flipAnalysis({ ...flip, saleCostRate: -0.1 })).toThrow(FinanceInputError);
  });
  test('determinista y round2', () => {
    expect(flipAnalysis(flip)).toEqual(flipAnalysis(flip));
    expect(round2(1.005)).toBe(1.01); expect(round2(2.344)).toBe(2.34);
  });
});
