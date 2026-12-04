/* =============================================================
   NÚCLEO DO PORTAL DO ALUNO (modo demonstração)
   Tudo que as páginas do portal compartilham:
   sessão, dados do aluno fictício, notas, mensalidades,
   requerimentos, janela de documento, avisos e menu lateral.

   Nada sai do navegador: o que o visitante faz no portal
   (requerimentos, pagamentos simulados, dados) fica salvo no
   localStorage, com chaves que começam com "hz_portal_".

   As páginas usam tudo pelo objeto global HZP.
   Ex.: HZP.dinheiro(1406) → "R$ 1.406,00"
   ============================================================= */
window.HZP = (function () {
  "use strict";

  /* -----------------------------------------------------------
     1. ARMAZENAMENTO
     ----------------------------------------------------------- */
  const PREFIXO = "hz_portal_";
  function ler(chave, padrao) {
    try {
      const v = localStorage.getItem(PREFIXO + chave);
      return v === null ? padrao : JSON.parse(v);
    } catch (e) { return padrao; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(PREFIXO + chave, JSON.stringify(valor)); } catch (e) { /* sem armazenamento */ }
  }


  /* -----------------------------------------------------------
     2. SESSÃO E GUARDA DAS PÁGINAS
     Sem "login": o botão da entrada só marca a sessão. Quem abre
     uma página do portal sem entrar volta para a entrada, que
     depois leva de volta à página pedida (?voltar=...).
     ----------------------------------------------------------- */
  const PAGINA = document.body.dataset.portal || "";
  const logado = ler("sessao", false) === true;

  // só aceita voltar para páginas do próprio portal (evita redirecionar para outro site)
  function destinoSeguro(v) {
    return v && /^[a-z]+\.html(\?tipo=[a-z-]+)?(#[a-z-]+)?$/.test(v) ? v : null;
  }

  if (PAGINA !== "entrada" && !logado) {
    const atual = location.pathname.split("/").pop() + location.search + location.hash;
    location.replace("index.html?voltar=" + encodeURIComponent(atual));
  }

  function entrar(voltar) {
    gravar("sessao", true);
    location.href = destinoSeguro(voltar) || "painel.html";
  }
  function sair() {
    try { localStorage.removeItem(PREFIXO + "sessao"); } catch (e) { /* nada */ }
    location.href = "index.html";
  }
  function reiniciar() {
    try {
      Object.keys(localStorage).filter(k => k.startsWith(PREFIXO)).forEach(k => localStorage.removeItem(k));
    } catch (e) { /* nada */ }
    location.href = "index.html";
  }


  /* -----------------------------------------------------------
     3. DATAS E DINHEIRO
     Datas como texto "AAAA-MM-DD" (sem fuso horário no meio).
     ----------------------------------------------------------- */
  const dd = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`;
  const data = t => { const [a, m, d] = t.split("-").map(Number); return new Date(a, m - 1, d); };
  const agora = new Date();
  const HOJE = iso(agora);

  function br(t, curta) {
    const d = typeof t === "string" ? data(t) : t;
    return curta ? `${dd(d.getDate())}/${dd(d.getMonth() + 1)}` : `${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  const diasEntre = (a, b) => Math.round((data(b) - data(a)) / 86400000);

  // dias úteis (seg a sex) depois de "t" até hoje, contando hoje
  function diasUteisDesde(t) {
    let n = 0;
    const d = data(t);
    while (iso(d) < HOJE) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) n++;
    }
    return n;
  }
  function somarDiasUteis(t, n) {
    const d = data(t);
    while (n > 0) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) n--;
    }
    return iso(d);
  }
  const dinheiro = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const nota = v => (v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 }));

  // escapar texto digitado antes de montar HTML com ele
  const escapar = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));


  /* -----------------------------------------------------------
     4. O ALUNO DE DEMONSTRAÇÃO
     O que ele muda em "Meus dados" fica em hz_portal_dados.
     ----------------------------------------------------------- */
  const ALUNO_BASE = {
    nome: "Aluno Demonstração",
    matricula: "2024100137",
    curso: "Ciência da Computação",
    turno: "Noite",
    semestre: 6,
    periodo: "2026.2",
    ingresso: "2024.1",
    email: "aluno.demo@horizonte.edu",
    telefone: "(84) 90000-0000",
    endereco: "Rua das Constelações, 77",
    bairro: "Horizonte",
    cidade: "Natal",
    uf: "RN",
    cep: "59000-000"
  };
  const aluno = () => Object.assign({}, ALUNO_BASE, ler("dados", {}));
  const iniciais = nome => nome.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join("");


  /* -----------------------------------------------------------
     5. DISCIPLINAS DE 2026.2, NOTAS E FALTAS
     Regras da base: média = (A1+A2)/2; aprovado com 7,0;
     prova final entre 4,0 e 6,9; frequência mínima de 75%.
     A nota só aparece depois da data de "liberada" (a base diz
     que sai em até 7 dias após a avaliação).
     ----------------------------------------------------------- */
  const AULAS = 40;
  const DISCIPLINAS = [
    { codigo: "CC601", nome: "Inteligência Artificial", professor: "Profa. Marina Teles",
      horario: "Seg e Qua · 19h às 20h40", sala: "Bloco C · sala 204", faltas: 4,
      a1: { data: "2026-09-28", nota: 8.5, liberada: "2026-10-02" },
      a2: { data: "2026-11-30", nota: 9.0, liberada: "2026-12-02" } },
    { codigo: "CC602", nome: "Sistemas Embarcados", professor: "Prof. Ricardo Lins",
      horario: "Ter · 19h às 22h20", sala: "Laboratório de Sistemas Espaciais", faltas: 8,
      a1: { data: "2026-09-29", nota: 5.0, liberada: "2026-10-05" },
      a2: { data: "2026-12-01", nota: 6.0, liberada: "2026-12-04" } },
    { codigo: "CC603", nome: "Redes de Computadores", professor: "Profa. Ana Beatriz Rocha",
      horario: "Qua · 20h50 às 22h30 e Sex · 19h às 20h40", sala: "Bloco C · sala 110", faltas: 2,
      a1: { data: "2026-09-30", nota: 7.0, liberada: "2026-10-06" },
      a2: { data: "2026-12-02", nota: 7.5, liberada: "2026-12-07" } },
    { codigo: "CC604", nome: "Engenharia de Software", professor: "Prof. Paulo Vieira",
      horario: "Qui · 19h às 22h20", sala: "Bloco C · sala 203", faltas: 6,
      a1: { data: "2026-10-01", nota: 6.5, liberada: "2026-10-07" },
      a2: { data: "2026-12-04", nota: 8.0, liberada: "2026-12-09" } },
    { codigo: "CC605", nome: "Projeto de Extensão – IA Conversacional", professor: "Profa. Júlia Campos",
      horario: "Seg · 20h50 às 22h30", sala: "Bloco A · Laboratório de IA", faltas: 0,
      a1: { data: "2026-10-05", nota: 9.0, liberada: "2026-10-09" },
      a2: { data: "2026-12-03", nota: 10.0, liberada: "2026-12-08", descricao: "Apresentação do projeto final" } }
  ];

  const liberada = av => HOJE >= av.liberada;

  function resultado(disc) {
    const a1 = liberada(disc.a1) ? disc.a1.nota : null;
    const a2 = liberada(disc.a2) ? disc.a2.nota : null;
    const frequencia = (AULAS - disc.faltas) / AULAS;
    let media = null, situacao;

    if (a1 == null || a2 == null) situacao = { texto: "Em andamento", classe: "info" };
    else {
      media = (a1 + a2) / 2;
      if (frequencia < 0.75)  situacao = { texto: "Reprovado por falta", classe: "ruim" };
      else if (media >= 7)    situacao = { texto: "Aprovado", classe: "ok" };
      else if (media >= 4)    situacao = { texto: "Prova final", classe: "atencao" };
      else                    situacao = { texto: "Reprovado", classe: "ruim" };
    }
    return { a1, a2, media, frequencia, faltas: disc.faltas, limiteFaltas: AULAS * 0.25, situacao };
  }


  /* -----------------------------------------------------------
     6. MATRIZ DO CURSO (Ciência da Computação, 8 semestres)
     ----------------------------------------------------------- */
  const MATRIZ = [
    ["Algoritmos e Programação I", "Cálculo I", "Matemática Discreta", "Introdução à Ciência da Computação", "Comunicação e Expressão"],
    ["Algoritmos e Programação II", "Cálculo II", "Álgebra Linear", "Arquitetura de Computadores", "Física para Computação"],
    ["Estruturas de Dados", "Probabilidade e Estatística", "Banco de Dados", "Programação Orientada a Objetos", "Sistemas Digitais"],
    ["Projeto e Análise de Algoritmos", "Sistemas Operacionais", "Teoria da Computação", "Desenvolvimento Web", "Computação Gráfica"],
    ["Compiladores", "Segurança da Informação", "Engenharia de Requisitos", "Ciência de Dados", "Interação Humano-Computador"],
    DISCIPLINAS.map(d => d.nome),
    ["TCC I", "Computação em Nuvem", "Sistemas Distribuídos", "Telemetria e Sistemas Espaciais", "Optativa I"],
    ["TCC II", "Ética e Computação", "Empreendedorismo em Tecnologia", "Optativa II"]
  ];
  const ESTAGIO_A_PARTIR = 5;     // estágio obrigatório: a partir do 5º semestre (metade do curso)
  const HORAS_EXIGIDAS = 200;     // horas complementares exigidas neste curso

  // nota "histórica" fixa para disciplinas já cursadas (sempre a mesma para o mesmo nome)
  function notaHistorica(nome) {
    let h = 0;
    for (const c of nome) h = (h * 31 + c.charCodeAt(0)) % 997;
    return Math.round((7 + (h % 28) / 10) * 10) / 10;   // entre 7,0 e 9,7
  }


  /* -----------------------------------------------------------
     7. MENSALIDADES
     Regras da base: vence todo dia 10; 5% de desconto pagando até
     o vencimento; depois, multa de 2% e juros de 1% ao mês,
     proporcionais aos dias de atraso.
     ----------------------------------------------------------- */
  const VALOR = 1480;
  const MENSALIDADES = [
    { id: "2026-07", ref: "Julho/2026",    venc: "2026-07-10", pagoEm: "2026-07-07", forma: "Pix" },
    { id: "2026-08", ref: "Agosto/2026",   venc: "2026-08-10", pagoEm: "2026-08-09", forma: "Boleto" },
    { id: "2026-09", ref: "Setembro/2026", venc: "2026-09-10", pagoEm: "2026-09-10", forma: "Cartão" },
    { id: "2026-10", ref: "Outubro/2026",  venc: "2026-10-10", pagoEm: "2026-10-14", forma: "Boleto" },
    { id: "2026-11", ref: "Novembro/2026", venc: "2026-11-10", pagoEm: "2026-11-08", forma: "Pix" },
    { id: "2026-12", ref: "Dezembro/2026", venc: "2026-12-10" }
  ];

  function valorEm(venc, diaPagamento) {
    if (diaPagamento <= venc) return Math.round(VALOR * 0.95 * 100) / 100;
    const dias = diasEntre(venc, diaPagamento);
    return Math.round((VALOR * 1.02 + VALOR * 0.01 * dias / 30) * 100) / 100;
  }

  function mensalidades() {
    const extras = ler("pagamentos", {});
    return MENSALIDADES.map(m => {
      const pago = m.pagoEm ? { pagoEm: m.pagoEm, forma: m.forma } : extras[m.id];
      const item = Object.assign({}, m, pago || {});
      if (pago) {
        item.situacao = { texto: "Paga", classe: "ok" };
        item.valorPago = valorEm(m.venc, pago.pagoEm);
      } else if (HOJE <= m.venc) {
        item.situacao = { texto: "Em aberto", classe: "info" };
      } else {
        item.situacao = { texto: "Vencida", classe: "ruim" };
      }
      item.valorHoje = valorEm(m.venc, HOJE);
      return item;
    });
  }
  const emDia = () => mensalidades().every(m => m.situacao.texto !== "Vencida");

  function pagar(id, forma) {
    const extras = ler("pagamentos", {});
    extras[id] = { pagoEm: HOJE, forma };
    gravar("pagamentos", extras);
  }

  /* Horas complementares: certificados já aprovados + os enviados
     pelo portal (que ficam "em análise"). Limites por tipo vêm do
     regulamento (a base diz que cada tipo tem um limite máximo). */
  const CERTIFICADOS_APROVADOS = [
    { titulo: "Semana de Astronomia do Instituto Horizonte", tipoAtividade: "Palestras", horas: 4,  enviadoEm: "2024-05-20" },
    { titulo: "Curso online de Python",                      tipoAtividade: "Cursos",    horas: 40, enviadoEm: "2024-08-12" },
    { titulo: "Monitoria de Algoritmos e Programação I",     tipoAtividade: "Monitoria", horas: 60, enviadoEm: "2025-07-03" },
    { titulo: "Hackathon Espacial Horizonte",                tipoAtividade: "Eventos",   horas: 20, enviadoEm: "2025-11-18" }
  ];
  const REGULAMENTO_HORAS = [
    { tipo: "Cursos",               exemplos: "Cursos com certificado, inclusive online", limite: 80 },
    { tipo: "Palestras",            exemplos: "Palestras e seminários",                   limite: 40 },
    { tipo: "Eventos",              exemplos: "Congressos, semanas acadêmicas, hackathons", limite: 40 },
    { tipo: "Monitoria",            exemplos: "Monitoria de disciplinas",                 limite: 80 },
    { tipo: "Iniciação científica", exemplos: "Projetos de pesquisa com orientador",      limite: 100 },
    { tipo: "Projetos de extensão", exemplos: "Projetos com a comunidade",                limite: 100 },
    { tipo: "Voluntariado",         exemplos: "Trabalho voluntário com certificado",      limite: 40 }
  ];
  function horasComplementares() {
    const enviados = requerimentos().filter(r => r.tipo === "certificado");
    const aprovadas = CERTIFICADOS_APROVADOS.reduce((s, c) => s + c.horas, 0);
    const emAnalise = enviados.reduce((s, r) => s + (Number(r.horas) || 0), 0);
    return { aprovadas, emAnalise, exigidas: HORAS_EXIGIDAS, faltam: Math.max(0, HORAS_EXIGIDAS - aprovadas), enviados };
  }

  // totais pagos por ano, para a declaração de Imposto de Renda
  function totalPagoNoAno(ano) {
    if (ano === 2024) return 15390;
    if (ano === 2025) return 15960;
    if (ano === 2026) {
      const primeiroSemestre = 6 * valorEm("2026-01-10", "2026-01-10");
      return primeiroSemestre + mensalidades().filter(m => m.valorPago && m.pagoEm.startsWith("2026")).reduce((s, m) => s + m.valorPago, 0);
    }
    return 0;
  }


  /* -----------------------------------------------------------
     8. REQUERIMENTOS (tudo que o aluno pede pelo portal)
     ----------------------------------------------------------- */
  const requerimentos = () => ler("requerimentos", []);

  // dados: { tipo, titulo, resumo, prazo, ...qualquer outro campo útil (ex.: horas) }
  function criarRequerimento(dados) {
    const protocolo = "HZ-" + agora.getFullYear() + "-" + String(Math.floor(100000 + Math.random() * 900000));
    const novo = Object.assign({ resumo: "", prazo: "", status: "Em análise" }, dados, { protocolo, criadoEm: new Date().toISOString() });
    const lista = requerimentos();
    lista.unshift(novo);
    gravar("requerimentos", lista);
    return novo;
  }


  /* -----------------------------------------------------------
     9. JANELA DE DOCUMENTO
     Abre um "papel" com marca d'água de documento fictício e
     botões de imprimir/fechar.
     ----------------------------------------------------------- */
  const LOGO = `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M8 32a16 16 0 0 1 32 0" stroke="#1E9E5A" stroke-width="3" stroke-linecap="round"/><path d="M3 36h42" stroke="#23272E" stroke-width="3" stroke-linecap="round"/><ellipse cx="24" cy="24" rx="20" ry="7" stroke="#1E9E5A" stroke-width="1.8" opacity="0.6" transform="rotate(-18 24 24)"/><circle cx="40" cy="14" r="2.6" fill="#23272E"/></svg>`;

  const codigoAutenticidade = () => "HZ-" + [0, 0, 0].map(() => Math.random().toString(16).slice(2, 6).toUpperCase().padEnd(4, "0")).join("-");

  function abrirDocumento(titulo, corpoHTML, opcoes = {}) {
    const anterior = document.activeElement;
    const fundo = document.createElement("div");
    fundo.className = "doc-fundo";
    fundo.setAttribute("role", "dialog");
    fundo.setAttribute("aria-modal", "true");
    fundo.setAttribute("aria-label", titulo);
    const codigo = opcoes.codigo || codigoAutenticidade();
    fundo.innerHTML = `
      <div class="doc-janela">
        <div class="doc-acoes">
          <button type="button" class="btn btn-secundario btn-pequeno" data-imprimir>Imprimir ou salvar em PDF</button>
          <button type="button" class="btn btn-primario btn-pequeno" data-fechar>Fechar</button>
        </div>
        <article class="doc-papel">
          <header class="doc-cabeca">
            <span class="doc-marca">${LOGO}<span>Instituto Horizonte<small>Instituição fictícia · documento de demonstração</small></span></span>
            <span style="font-size:.8rem;color:#6A717C">${br(HOJE)}</span>
          </header>
          <h2>${escapar(titulo)}</h2>
          ${corpoHTML}
          <p class="doc-rodape">Código de autenticidade: <strong>${codigo}</strong> · Gerado em ${br(HOJE)} pelo Portal do Aluno (demonstração). Este documento não tem validade.</p>
        </article>
      </div>`;

    function fechar() {
      fundo.remove();
      document.removeEventListener("keydown", tecla);
      if (anterior && anterior.focus) anterior.focus();
    }
    function tecla(e) { if (e.key === "Escape") fechar(); }

    fundo.addEventListener("click", e => {
      if (e.target === fundo || e.target.closest("[data-fechar]")) fechar();
      if (e.target.closest("[data-imprimir]")) {
        document.body.classList.add("imprimindo-doc");
        window.print();
        document.body.classList.remove("imprimindo-doc");
      }
    });
    document.addEventListener("keydown", tecla);
    document.body.appendChild(fundo);
    fundo.querySelector("[data-fechar]").focus();
    return codigo;
  }


  /* -----------------------------------------------------------
     10. AVISO FLUTUANTE E MENSAGENS DE FORMULÁRIO
     ----------------------------------------------------------- */
  let toast, timerToast;
  function avisar(texto) {
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = texto;
    toast.classList.add("visivel");
    clearTimeout(timerToast);
    timerToast = setTimeout(() => toast.classList.remove("visivel"), 3800);
  }

  // caixa de resultado abaixo de um formulário (html montado pelo próprio código)
  function mensagem(el, tipo, html) {
    el.className = "form-msg " + tipo;
    el.innerHTML = html;
    el.hidden = false;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  const nomeArquivo = input => (input && input.files && input.files[0] ? input.files[0].name : "");


  /* -----------------------------------------------------------
     11. MENU LATERAL
     Os nomes são os mesmos que a Voyager usa nos caminhos
     ("Portal do Aluno > Financeiro > Boletos").
     ----------------------------------------------------------- */
  const MENU = [
    { id: "painel",        texto: "Início",                    href: "painel.html" },
    { id: "disciplinas",   texto: "Minhas Disciplinas",        href: "disciplinas.html" },
    { id: "boletim",       texto: "Boletim",                   href: "boletim.html" },
    { id: "matriz",        texto: "Minha matriz",              href: "matriz.html" },
    { id: "financeiro",    texto: "Financeiro",                href: "financeiro.html",
      filhos: [["Boletos", "#boletos"], ["Pagar com cartão", "#cartao"], ["Bolsas e descontos", "#bolsas"], ["Negociação", "#negociacao"], ["Declarações", "#declaracoes"]] },
    { id: "requerimentos", texto: "Requerimentos",             href: "requerimentos.html",
      filhos: [["Novo requerimento", "#novo"], ["Meus requerimentos", "#meus"]] },
    { id: "documentos",    texto: "Documentos",                href: "documentos.html",
      filhos: [["Declaração de matrícula", "#declaracao-matricula"], ["Histórico", "#historico"], ["Calendário Acadêmico", "#calendario-academico"], ["Modelos de TCC", "#modelos-tcc"]] },
    { id: "estagios",      texto: "Estágios",                  href: "estagios.html" },
    { id: "atividades",    texto: "Atividades Complementares", href: "atividades.html",
      filhos: [["Enviar certificado", "#enviar-certificado"], ["Regulamento", "#regulamento"]] },
    { id: "tcc",           texto: "TCC",                       href: "tcc.html", filhos: [["Proposta", "#proposta"]] },
    { id: "rematricula",   texto: "Rematrícula",               href: "rematricula.html" },
    { id: "dados",         texto: "Meus dados",                href: "dados.html" }
  ];

  function montarMenu() {
    const lugar = document.getElementById("portal-menu");
    if (!lugar) return;
    const a = aluno();
    const atual = MENU.find(m => m.id === PAGINA);

    const itens = MENU.map(m => {
      const ativo = m.id === PAGINA ? ' aria-current="page"' : "";
      const filhos = m.id === PAGINA && m.filhos
        ? `<ul class="filhos">${m.filhos.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join("")}</ul>` : "";
      return `<li><a href="${m.href}"${ativo}>${m.texto}</a>${filhos}</li>`;
    }).join("");

    lugar.className = "portal-lateral";
    lugar.innerHTML = `
      <div class="aluno-cartao">
        <span class="aluno-avatar" aria-hidden="true">${escapar(iniciais(a.nome))}</span>
        <span><strong>${escapar(a.nome)}</strong><span class="linha-aluno">${a.curso}</span><span class="linha-aluno">${a.semestre}º semestre · ${a.turno}</span><span class="selo-demo">Demonstração</span></span>
      </div>
      <button type="button" class="portal-nav-botao" aria-expanded="false">Menu do Portal${atual ? " · " + atual.texto : ""}</button>
      <ul class="portal-nav" aria-label="Menu do Portal do Aluno">${itens}</ul>
      <div class="portal-sair">
        <button type="button" data-sair>Sair</button>
        <button type="button" data-reiniciar title="Apaga requerimentos, pagamentos simulados e dados alterados">Reiniciar demonstração</button>
      </div>`;

    const botao = lugar.querySelector(".portal-nav-botao");
    botao.addEventListener("click", () => {
      const aberto = lugar.classList.toggle("aberto");
      botao.setAttribute("aria-expanded", String(aberto));
    });
    lugar.querySelector("[data-sair]").addEventListener("click", sair);
    lugar.querySelector("[data-reiniciar]").addEventListener("click", () => {
      if (window.confirm("Reiniciar a demonstração? Requerimentos, pagamentos simulados e dados alterados serão apagados deste navegador.")) reiniciar();
    });
  }

  if (PAGINA !== "entrada") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montarMenu);
    else montarMenu();
  }


  /* -----------------------------------------------------------
     12. O QUE AS PÁGINAS PODEM USAR
     ----------------------------------------------------------- */
  return {
    // sessão
    entrar, sair, reiniciar, destinoSeguro,
    // datas e formatação
    HOJE, iso, data, br, diasEntre, diasUteisDesde, somarDiasUteis, dinheiro, nota, escapar,
    // aluno e acadêmico
    aluno, ALUNO_BASE, iniciais, gravarDados: d => gravar("dados", d),
    DISCIPLINAS, AULAS, resultado, liberada, MATRIZ, ESTAGIO_A_PARTIR, HORAS_EXIGIDAS, notaHistorica,
    // financeiro
    VALOR, mensalidades, emDia, pagar, valorEm, totalPagoNoAno,
    // requerimentos, horas e estados
    requerimentos, criarRequerimento, ler, gravar,
    CERTIFICADOS_APROVADOS, REGULAMENTO_HORAS, horasComplementares,
    // interface
    abrirDocumento, codigoAutenticidade, avisar, mensagem, nomeArquivo
  };
})();
