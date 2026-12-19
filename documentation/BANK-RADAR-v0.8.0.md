# Bank Radar y módulos de inversión (v0.8.0) — estado real

Rama: `feature/bank-radar-invest`, creada sobre `main` (0623bb1). NO incluye `feature/catastro-bu-ad`; hay que reconciliar ambas (ver «Integración»).

| Módulo | Estado | Detalle |
|---|---|---|
| Catastro INSPIRE · parcelas (`sources/inspire.ts`) | VERIFICADO (respuestas reales del 19/12/2026: Arrecife, Madrid, Vilalba) y en la UI. Sin probar aún en Chrome | bbox, GetParcel, GetNeighbourParcel. Las dos últimas solo con parámetros documentados en DescribeStoredQueries, no con respuesta real propia |
| Edificios (BU) y direcciones (AD) | PENDIENTE | Es el paso 1 del prompt v3 (rama `feature/catastro-bu-ad`) |
| Validación geométrica y confianza (`core/geometry.ts`, `core/catastroMatch.ts`) | PROBADO con fixtures reales | EXACTA / PROBABLE / AMBIGUA / SIN_RESULTADO. La cercanía nunca devuelve referencia |
| Geocodificador con candidatos (CartoCiudad) | VERIFICADO con una respuesta real (Puerta del Sol) | |
| Bank Radar (`core/radar.ts`) | IMPLEMENTADO sobre expedientes locales | Banco/SAREB/fondo/servicer exigen evidencia aportada por el usuario. SAREB, bancos y servicers NO están conectados |
| Subastas BOE | Solo las que el usuario abre y guarda (v0.7.x, sin contrastar con el portal real) | |
| Market Intelligence | IMPLEMENTADO | Solo sobre la muestra local, con cobertura y aviso; CSV; informe PDF por impresión |
| Reform Estimator | IMPLEMENTADO | Sin precios por defecto: los introduce el usuario |
| Opportunity Scanner (25/20/25/15/15) | IMPLEMENTADO | La falta de datos puntúa 0. No hay fuente automática de demanda: la valora el usuario |
| Analista | IMPLEMENTADO, determinista | Sin IA ni clave. Reutiliza `finance.ts`. Sin tasas fiscales: las introduce el usuario |
| Comparador (2–5) | IMPLEMENTADO | |
| Alertas | IMPLEMENTADO (reglas locales) | Se evalúan al abrir el panel; sin `alarms`/`notifications` |
| Informes PDF | IMPLEMENTADO (`analysis.html`, impresión del navegador) | |

Tests: 141 originales + 64 nuevos = 205 en verde. Sin permisos nuevos (check-manifest OK).

No hecho: backend, Supabase/PostGIS, RLS, cuentas, IA con modelo de lenguaje, series históricas, sincronización incremental, portales bancarios, SAREB, BU/AD. La política de privacidad sigue siendo válida (todo local).

## Integración con `feature/catastro-bu-ad`
Ambas ramas parten de `main`. Conflictos previsibles: `sidepanel.tsx`, `sources/registry.ts` (aquí se divide `catastro-inspire`), `documentation/DATA_SOURCES.md`. `sources/catastroInspire.ts` (rama BU/AD) y `sources/inspire.ts` (esta) solapan en CP: conviene que el resolutor del paso 2 use el de la rama BU/AD y conserve `core/geometry.ts`.
