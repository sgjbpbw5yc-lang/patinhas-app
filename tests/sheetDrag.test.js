import test from "node:test";
import assert from "node:assert/strict";
import { dragIntent, holdsTouch, dragOffset, backdropOpacity, flickVelocity, shouldDismiss, blocksSheetDrag, exitDuration } from "../src/lib/sheetDrag.js";

test("zona morta não decide a direção", () => assert.equal(dragIntent(3, 4), null));
test("vertical para baixo é candidato a fechar", () => assert.equal(dragIntent(2, 14), "down"));
test("vertical para cima é rolagem normal", () => assert.equal(dragIntent(0, -20), "up"));
test("horizontal ou diagonal ambígua não sequestra (foto/carrossel)", () => {
  assert.equal(dragIntent(30, 10), "horizontal");
  assert.equal(dragIntent(18, 20), "horizontal");
});

test("deslocamento acompanha o dedo e nunca sobe acima do repouso", () => {
  assert.equal(dragOffset(80), 80);
  assert.equal(dragOffset(-30), 0);
});

test("fundo esmaece com o arrasto e fica entre 0 e 1", () => {
  assert.equal(backdropOpacity(0, 600), 1);
  assert.equal(backdropOpacity(300, 600), 0.5);
  assert.equal(backdropOpacity(900, 600), 0);
  assert.equal(backdropOpacity(50, 0), 1);
});

test("velocidade usa só a janela recente e é positiva descendo", () => {
  assert.equal(flickVelocity([]), 0);
  assert.equal(flickVelocity([{ y: 0, t: 0 }]), 0);
  assert.equal(flickVelocity([{ y: 0, t: 0 }, { y: 100, t: 100 }]), 1);
  // amostra antiga (500ms atrás) fica fora da janela
  assert.equal(flickVelocity([{ y: 0, t: 0 }, { y: 10, t: 500 }, { y: 70, t: 560 }]), 1);
  assert.equal(flickVelocity([{ y: 100, t: 0 }, { y: 40, t: 60 }]), -1);
});

test("solta: fecha passando de 120px ou de 25% da altura (o menor)", () => {
  assert.equal(shouldDismiss({ offset: 119, height: 700 }), false);
  assert.equal(shouldDismiss({ offset: 120, height: 700 }), true);
  assert.equal(shouldDismiss({ offset: 90, height: 300 }), true); // 25% de 300 = 75
  assert.equal(shouldDismiss({ offset: 60, height: 300 }), false);
});
test("solta: peteleco rápido fecha com arrasto curto, mas não com arrasto minúsculo", () => {
  assert.equal(shouldDismiss({ offset: 60, velocity: 0.8, height: 700 }), true);
  assert.equal(shouldDismiss({ offset: 10, velocity: 2, height: 700 }), false);
  assert.equal(shouldDismiss({ offset: 30, velocity: 1, height: 700 }), false); // puxão curto volta ao lugar
  assert.equal(shouldDismiss({ offset: 60, velocity: 0.4, height: 700 }), false);
  assert.equal(shouldDismiss({ offset: 0, velocity: 3, height: 700 }), false);
});

test("toque dentro de algo já rolado ou marcado não arrasta o sheet", () => {
  const root = { scrollTop: 0, parentElement: null, dataset: {} };
  const inner = { scrollTop: 0, parentElement: root, dataset: {} };
  assert.equal(blocksSheetDrag(inner, root), false);
  assert.equal(blocksSheetDrag({ scrollTop: 40, parentElement: root, dataset: {} }, root), true);
  assert.equal(blocksSheetDrag({ scrollTop: 0, parentElement: root, dataset: { sheetNodrag: "" } }, root), true);
  // visualizador de foto em tela cheia (data-sheet-nodrag) dentro do painel: um toque na imagem não fecha o sheet
  const viewer = { scrollTop: 0, parentElement: root, dataset: { sheetNodrag: "" } };
  assert.equal(blocksSheetDrag({ scrollTop: 0, parentElement: viewer, dataset: {} }, root), true);
  const scrolledRoot = { scrollTop: 10, parentElement: null, dataset: {} };
  assert.equal(blocksSheetDrag({ scrollTop: 0, parentElement: scrolledRoot, dataset: {} }, scrolledRoot), true);
});

test("na zona morta, só segura o toque quando o dedo desce mais na vertical", () => {
  assert.equal(holdsTouch(0, 3), true);
  assert.equal(holdsTouch(1, 4), true);
  assert.equal(holdsTouch(4, 3), false); // mais horizontal: foto/carrossel
  assert.equal(holdsTouch(0, -3), false); // subindo: rolagem normal
  assert.equal(holdsTouch(0, 0), false);
});

test("saída acompanha a velocidade do dedo, entre 200 e 360ms", () => {
  assert.equal(exitDuration(600, 0), 360);      // soltou parado: desce sem pressa
  assert.equal(exitDuration(500, 4), 200);      // peteleco forte: rápido, mas nunca instantâneo
  assert.equal(exitDuration(300, 2), 240);      // 1,6 × 300 / 2
  assert.equal(exitDuration(-10, 1), 200);
});
