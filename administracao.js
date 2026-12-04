"use strict";

// Painel administrativo (dezembro de 2026): a página do portal que reúne as ferramentas de quem administra os sites do
// Orquestrator: o painel administrativo, a contagem de visitas, o Farol dos sites e os acessos. Cada uma aparece com o
// que mostra e com a porta para abri-la. Elas moram em orquestrator.ai e pedem a conta de administrador de lá: o portal
// não busca, não lê e não guarda nenhum número delas, e nada do portal vai para lá.
// Script clássico, carregado entre o produtos.js e o app.js: registra a página em tempo de execução
// (window.financeRegistrarPagina, no fim do grupo Empresa) e a desenha quando ela abre (#administracao).
(() => {
  const CASA = "https://orquestrator.ai";
  const PAGINA = {chave: "administracao", rota: "administracao", grupo: "Empresa", titulo: "Painel administrativo",
    eyebrow: "Empresa · os sites do Orquestrator",
    descricao: "As ferramentas de quem administra os sites: visitas, estado dos sites e contas.",
    ajuda: {oque: "As portas para o painel administrativo dos sites do Orquestrator: a contagem de visitas, o Farol dos sites e os acessos.",
      deonde: "De endereços fixos de orquestrator.ai. Esta página não busca nenhum dado.",
      naoe: "Não mostra números nem dá acesso: cada ferramenta pede a conta de administrador em orquestrator.ai."}};
  const PAINEL = {url: CASA + "/home/#administracao", rotulo: "Abrir o painel administrativo"};
  const FERRAMENTAS = [
    {chave: "contagem", titulo: "Contagem de visitas",
      texto: "Quantas pessoas estão nos sites agora e o que foi visto em cada um, por dia, sem cookies de rastreamento.",
      url: CASA + "/admin/contagem/", rotulo: "Abrir a contagem"},
    {chave: "farol", titulo: "Farol dos sites",
      texto: "Se cada site está no ar e respondendo, com a hora da última checagem e os incidentes recentes.",
      url: CASA + "/admin/farol/", rotulo: "Abrir o Farol"},
    {chave: "acessos", titulo: "Acessos",
      texto: "Quem tem conta no Orquestrator, quantas entraram hoje e as últimas entradas, com o site e o método de cada uma.",
      url: CASA + "/admin/", rotulo: "Abrir os acessos"},
  ];
  const el = (tag, cls, texto) => { const node = document.createElement(tag); if (cls) node.className = cls; if (texto !== undefined) node.textContent = texto; return node; };
  // Sem abas: a aba Finanças do AI Cask (ponte nativa) não abre janela nova. Lá as portas aparecem como endereço escrito.
  const semAbas = Boolean(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.finance);

  try { window.financeRegistrarPagina(PAGINA); } catch (erro) { console.error(erro); }

  function porta(item, principal) {
    if (semAbas) return el("span", "mp-secao-texto", "Endereço: " + item.url.replace("https://", ""));
    const a = el("a", "button " + (principal ? "button-primary" : "button-outline"), item.rotulo + " ↗");
    a.href = item.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  function secao(titulo, descricao) {
    const s = el("section", "mp-secao");
    s.append(el("h3", "mp-secao-titulo", titulo));
    if (descricao) s.append(el("p", "mp-secao-texto", descricao));
    return s;
  }
  function desenhar() {
    const alvo = document.getElementById(PAGINA.chave + "-content");
    if (!alvo || alvo.dataset.montado === "1") return;
    alvo.dataset.montado = "1";
    alvo.className = "product-content";
    const cabecalho = alvo.parentElement && alvo.parentElement.querySelector(".section-heading");
    if (cabecalho && !cabecalho.querySelector(".source-status")) {
      const estado = el("div", "source-status");
      estado.append(el("p", "", "Só portas · nenhum dado dos sites passa por aqui"));
      cabecalho.append(estado);
    }
    const sobre = secao("Tudo num lugar só", "O painel administrativo junta, numa tela, as visitas de hoje em cada site, o estado dos sites e quem entrou por último. Ele mora em orquestrator.ai e abre com a conta de administrador de lá. Daqui do portal você chega a ele, e a cada ferramenta, em um clique.");
    const acoes = el("p", "product-actions");
    acoes.append(porta(PAINEL, true));
    if (!semAbas) acoes.append(el("span", "mp-secao-texto", "Abre orquestrator.ai numa aba nova."));
    sobre.append(acoes);

    const ferramentas = secao("As três ferramentas", "Cada uma continua inteira na sua página.");
    const grade = el("div", "adm-portas");
    for (const f of FERRAMENTAS) {
      const cartao = el("article", "product-numero adm-porta");
      cartao.dataset.adm = f.chave;
      cartao.append(el("h4", "adm-porta-titulo", f.titulo), el("p", "product-numero-nota", f.texto), porta(f, false));
      grade.append(cartao);
    }
    ferramentas.append(grade);

    const quem = secao("Quem abre", "A conta de administrador é a do Orquestrator (Google ou GitHub), com a concessão dada por quem opera o projeto. A senha do portal não abre o painel, e a conta do painel não abre o portal: os números da empresa continuam cifrados pela senha de cada sócio.");
    quem.append(el("p", "product-nota", "O portal não busca, não lê e não guarda os números dos sites. Eles aparecem só em orquestrator.ai."));
    alvo.append(sobre, ferramentas, quem);
  }
  document.addEventListener("financeiro:rota", (evento) => { if (evento.detail && evento.detail.pagina === PAGINA.chave) desenhar(); });
})();
