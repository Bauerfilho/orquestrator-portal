// A página "Painel administrativo" (administracao.js, dezembro de 2026): nasce em tempo de execução pelo
// window.financeRegistrarPagina, só tem portas para orquestrator.ai (nenhum dado dos sites passa pelo portal) e o script
// entra no index.html entre o produtos.js e o app.js. Uso: node --test testes/*.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = arquivo => readFileSync(join(raiz, arquivo), 'utf8');
const GRUPOS = ['Dinheiro', 'Planejar', 'Empresa', 'Ajuda'];

// um nó de mentira que guarda o que o script pendura nele, para conferir a página sem navegador
function no(tag) {
  const filhos = [];
  return {tag, className: '', textContent: undefined, dataset: {}, filhos, href: '', target: '', rel: '', parentElement: null,
    append(...novos) { for (const n of novos) { if (n && typeof n === 'object') n.parentElement = this; filhos.push(n); } },
    querySelector() { return null; }};
}
const todos = (raizDoNo, saida = []) => { for (const f of raizDoNo.filhos) { if (f && typeof f === 'object') { saida.push(f); todos(f, saida); } } return saida; };

// roda o administracao.js numa janela de mentira; com `nativa`, a janela se apresenta como a aba Finanças do AI Cask
function rodar({nativa = false} = {}) {
  const fila = [], ouvintes = {}, alvo = no('div'), pedidos = [];
  const window = {financeRegistrarPagina: d => fila.push(d), ...(nativa ? {webkit: {messageHandlers: {finance: {}}}} : {})};
  const document = {createElement: no, getElementById: id => (id === 'administracao-content' ? alvo : null),
    addEventListener: (nome, f) => { ouvintes[nome] = f; }};
  vm.runInNewContext(ler('administracao.js'), {window, document, console, fetch: (...a) => { pedidos.push(a); }, XMLHttpRequest: class { constructor() { pedidos.push('xhr'); } }});
  const abrir = pagina => ouvintes['financeiro:rota']({detail: {pagina}});
  return {fila, alvo, abrir, pedidos};
}

test('administracao.js registra uma página só, no grupo Empresa, com rota, título e ajuda inteira', () => {
  const {fila} = rodar();
  assert.equal(fila.length, 1);
  const p = fila[0];
  assert.equal(p.chave, 'administracao');
  assert.equal(p.rota, 'administracao');
  assert.equal(p.grupo, 'Empresa');
  assert.ok(GRUPOS.includes(p.grupo));
  assert.equal(p.titulo, 'Painel administrativo');
  assert.ok(p.descricao && p.descricao.length <= 90, 'a frase do cabeçalho cabe numa linha');
  for (const campo of ['oque', 'deonde', 'naoe']) assert.ok(p.ajuda[campo], 'ajuda.' + campo);
  assert.equal(p.depoisDe, undefined, 'sem vizinha: entra no fim do grupo');
});

test('a página só desenha quando é ela que abre, e uma vez só', () => {
  const {alvo, abrir} = rodar();
  abrir('overview');
  assert.equal(alvo.filhos.length, 0);
  abrir('administracao');
  const depois = alvo.filhos.length;
  assert.ok(depois >= 3, 'três seções');
  abrir('administracao');
  assert.equal(alvo.filhos.length, depois, 'abrir de novo não duplica');
});

test('quatro portas, todas para orquestrator.ai, em aba nova e sem levar a origem', () => {
  const {alvo, abrir} = rodar();
  abrir('administracao');
  const portas = todos(alvo).filter(n => n.tag === 'a');
  assert.deepEqual(portas.map(a => a.href), ['https://orquestrator.ai/home/#administracao', 'https://orquestrator.ai/admin/contagem/', 'https://orquestrator.ai/admin/farol/', 'https://orquestrator.ai/admin/']);
  for (const a of portas) {
    assert.equal(a.target, '_blank');
    assert.equal(a.rel, 'noopener noreferrer');
    assert.match(a.className, /^button /);
    assert.match(a.textContent, /^Abrir .+ ↗$/);
  }
  assert.equal(portas.filter(a => /button-primary/.test(a.className)).length, 1, 'uma porta principal só');
  assert.deepEqual(todos(alvo).filter(n => n.dataset.adm).map(n => n.dataset.adm), ['contagem', 'farol', 'acessos']);
});

test('a página não busca nada: nenhum pedido de rede e nenhum dado dos sites no script', () => {
  const {abrir, pedidos} = rodar();
  abrir('administracao');
  assert.equal(pedidos.length, 0);
  const js = ler('administracao.js');
  assert.doesNotMatch(js, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|import\(/);
  const enderecos = [...js.matchAll(/https?:\/\/[^"'\s)]+/g)].map(m => m[0]);
  assert.deepEqual([...new Set(enderecos)], ['https://orquestrator.ai'], 'o único endereço de fora é a casa');
});

test('na aba Finanças do AI Cask (sem abas) as portas viram endereço escrito', () => {
  const {alvo, abrir} = rodar({nativa: true});
  abrir('administracao');
  const nos = todos(alvo);
  assert.equal(nos.filter(n => n.tag === 'a').length, 0);
  const escritos = nos.filter(n => typeof n.textContent === 'string' && n.textContent.startsWith('Endereço: ')).map(n => n.textContent);
  assert.deepEqual(escritos, ['Endereço: orquestrator.ai/home/#administracao', 'Endereço: orquestrator.ai/admin/contagem/', 'Endereço: orquestrator.ai/admin/farol/', 'Endereço: orquestrator.ai/admin/']);
});

test('o index.html carrega o administracao.js entre o produtos.js e o app.js, e a política de segurança não mudou', () => {
  const html = ler('index.html');
  assert.match(html, /<script src="produtos\.js" defer><\/script><script src="administracao\.js" defer><\/script><script src="app\.js" defer>/);
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];
  assert.match(csp, /connect-src 'self' https:\/\/orquestrator-diario\.netlify\.app https:\/\/olinda\.bcb\.gov\.br;/, 'o portal continua sem falar com orquestrator.ai');
  assert.doesNotMatch(csp, /orquestrator\.ai/);
});

test('o estilo das portas existe e o cartão herda o desenho dos dois temas', () => {
  const css = ler('style.css');
  for (const seletor of ['.adm-portas{', '.adm-porta{', '.adm-porta-titulo{']) assert.ok(css.includes(seletor), seletor);
  assert.match(ler('administracao.js'), /"product-numero adm-porta"/);
});
