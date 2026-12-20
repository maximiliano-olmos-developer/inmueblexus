// @vitest-environment jsdom
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Fold, resetFoldsForTests } from '../src/components/Fold';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 40)); });

let mounted: Root | null = null;
const mount = (el: React.ReactElement) => { mounted = createRoot(document.getElementById('r')!); return act(async () => { mounted!.render(el); }); };

describe('<Fold>', () => {
  beforeEach(() => { localStorage.clear(); resetFoldsForTests(); document.body.innerHTML = '<div id="r"></div>'; });
  afterEach(async () => { await act(async () => { mounted?.unmount(); }); mounted = null; });
  it('respeta defaultOpen y usa details/summary nativos', async () => {
    await mount(<><Fold id="a" title="Abierto" defaultOpen><p>x</p></Fold><Fold id="b" title="Cerrado"><p>y</p></Fold></>);
    await flush();
    const ds = document.querySelectorAll('details.fold');
    expect(ds.length).toBe(2);
    expect((ds[0] as HTMLDetailsElement).open).toBe(true);
    expect((ds[1] as HTMLDetailsElement).open).toBe(false);
    expect(ds[0].querySelector('summary h2')?.textContent).toBe('Abierto');
  });
  it('recuerda el estado que dejó el usuario', async () => {
    localStorage.setItem('ui-folds', JSON.stringify({ a: false, b: true }));
    await mount(<><Fold id="a" title="A" defaultOpen><p>x</p></Fold><Fold id="b" title="B"><p>y</p></Fold></>);
    await flush();
    const ds = document.querySelectorAll('details.fold');
    expect((ds[0] as HTMLDetailsElement).open).toBe(false);
    expect((ds[1] as HTMLDetailsElement).open).toBe(true);
  });
  it('guarda en el almacenamiento al abrir un bloque cerrado', async () => {
    await mount(<Fold id="z" title="Z"><p>y</p></Fold>);
    await flush();
    const d = document.querySelector('details.fold') as HTMLDetailsElement;
    await act(async () => { (d.querySelector('summary') as HTMLElement).click(); });
    await flush();
    expect(d.open).toBe(true);
    expect(JSON.parse(localStorage.getItem('ui-folds') ?? '{}')).toEqual({ z: true });
    await act(async () => { (d.querySelector('summary') as HTMLElement).click(); });
    await flush();
    expect(d.open).toBe(false);
    expect(JSON.parse(localStorage.getItem('ui-folds') ?? '{}')).toEqual({}); // volver al valor por defecto no deja rastro
  });
});
