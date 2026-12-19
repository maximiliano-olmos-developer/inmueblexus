# Motor financiero (`extension/src/core/finance.ts`)

Estado: **IMPLEMENTADO** y **PROBADO** (27 pruebas en `tests/finance.test.ts`, con datos sintéticos y cifras calculadas a mano). **No VERIFICADO** contra ningún proveedor ni asesor fiscal. Sin interfaz todavía (pestaña «Inversión» pendiente).

## Reglas
- Funciones puras y deterministas: sin red, sin IA, sin fecha ni azar. Mismas entradas → mismas salidas.
- Tasas como fracciones (0,07 = 7 %). Nada se redondea dentro del motor (`round2` solo para mostrar).
- **No hay tablas de impuestos incluidas.** ITP/IVA+AJD, notaría, registro, gestoría y fiscalidad de la venta son entradas del usuario. Si una tasa viene de una fuente, se guarda como `Field<number>` y pasa por `requireAssumption()`; un valor desconocido lanza error, nunca se trata como 0.
- Entradas inválidas (negativas, NaN, fuera de rango) lanzan `FinanceInputError`.
- Divisiones por cero devuelven `null` (p. ej. cash-on-cash con capital propio 0).

## Estrategias (mapa propuesto, el propietario puede redefinirlo)
- **A · Comprar y mantener**: `holdAnalysis` (proyección anual, revalorización, venta final, ROI total y TIR).
- **B · Comprar, reformar y vender**: `flipAnalysis`, `maxPurchasePriceForFlip`.
- **C · Comprar para alquilar**: `rentalAnalysis` (régimen anual).

## Definiciones
- Coste de adquisición = precio + impuesto + notaría + registro + gestoría + agencia + otros.
- Inversión total = adquisición + reforma + otros gastos iniciales; capital propio = inversión − préstamo.
- Yield bruto = renta potencial anual / precio. Yield neto = NOI / inversión total. Cap rate = NOI / **precio de compra** (convención de esta app).
- NOI = renta cobrada − gastos fijos − gastos variables (proporcionales a la renta cobrada).
- Cash flow = NOI − servicio de la deuda. Cash-on-cash = cash flow / capital propio.
- Punto de equilibrio: ocupación y renta mensual con cash flow = 0.
- Flip: ROI = beneficio neto / capital propio invertido; ROI anualizado compuesto por meses de tenencia; precio de venta de equilibrio y precio máximo de compra por resolución cerrada (verificado en pruebas volviendo a calcular).
- Préstamo: amortización francesa (cuota constante).

## Simplificaciones declaradas (no incluido)
- IRPF/IS sobre alquileres y plusvalía municipal. En el flip, un único tipo sobre la ganancia positiva.
- Timing intra-anual de flujos (todo se agrega por año / por proyecto).
- La revalorización se aplica al precio de compra, no al valor tras la reforma.
- Escenarios de riesgo: las magnitudes de las perturbaciones las elige quien llama; el motor no trae valores por defecto.
