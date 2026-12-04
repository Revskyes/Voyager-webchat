/* =============================================================
   WIDGET DA VOYAGER
   Cria o botão, o balão de dica e a janela do chat em qualquer
   página que carregue config.js + este arquivo + voyager.css.

   Novidades em relação ao site de página única:
   - a conversa fica salva no navegador, então trocar de página
     ou recarregar não apaga o que está na tela;
   - a janela continua aberta ao trocar de página (na mesma aba);
   - as sugestões mudam conforme a página (data-pagina no <body>);
   - qualquer elemento com data-abrir-voyager abre o chat, e
     qualquer elemento com data-perguntar="..." abre e já envia
     a pergunta.
   ============================================================= */
(function () {
  "use strict";

  /* -----------------------------------------------------------
     1. CONFIGURAÇÃO
     O endereço do webhook vem do config.js.
     ----------------------------------------------------------- */
  const CFG = window.HZ_CONFIG || {};
  const WEBHOOK_URL = CFG.WEBHOOK_URL || "";
  const TIMEOUT_MS  = CFG.TIMEOUT_MS || 30000;
  const DICA_APOS_MS = 1500;
  const MAX_MENSAGENS_SALVAS = 60;

  const BOAS_VINDAS = "Olá! Eu sou a Voyager, assistente da Central de Atendimento do Instituto Horizonte. Como posso te ajudar hoje?";

  // Sugestões por página. São perguntas que existem na base de
  // conhecimento, então a Voyager sabe responder todas.
  const SUGESTOES = {
    inicio: [
      "Quando começam as aulas?",
      "Como tiro a segunda via do boleto?",
      "Como envio meus certificados de horas complementares?"
    ],
    calendario: [
      "Qual a nota mínima para ser aprovado?",
      "Perdi uma prova. Tem segunda chamada?",
      "Quantas faltas eu posso ter?"
    ],
    cursos: [
      "Quais bolsas e financiamentos existem?",
      "Como faço transferência de outra faculdade?",
      "Posso trocar de curso ou de turno?"
    ],
    atendimento: [
      "Como pego uma declaração de matrícula?",
      "Paguei, mas o boleto continua em aberto. E agora?",
      "Quero negociar uma mensalidade atrasada"
    ],
    portal: [
      "Como faço a rematrícula?",
      "Como pego meu histórico escolar?",
      "Como tranco a matrícula?"
    ],
    // áreas do portal (data-voy-contexto no <body>)
    academico: [
      "Perdi uma prova. Tem segunda chamada?",
      "Minha nota está errada. O que eu faço?",
      "Quantas faltas eu posso ter?"
    ],
    financeiro: [
      "Como tiro a segunda via do boleto?",
      "Paguei atrasado. Tem multa?",
      "Quero negociar uma mensalidade atrasada"
    ],
    estagio: [
      "Como formalizo um estágio?",
      "Quais atividades valem como horas complementares?",
      "Como escolho meu orientador de TCC?"
    ]
  };
  const contexto = document.body.dataset.voyContexto || document.body.dataset.pagina || "inicio";
  const sugestoesDaPagina = SUGESTOES[contexto] || SUGESTOES.inicio;


  /* -----------------------------------------------------------
     2. GUARDAR NO NAVEGADOR (com proteção)
     Alguns navegadores bloqueiam o armazenamento (modo anônimo
     restrito, por exemplo). Nesses casos o chat funciona do
     mesmo jeito, só não lembra da conversa.
     ----------------------------------------------------------- */
  function ler(armazem, chave) {
    try { return window[armazem].getItem(chave); } catch (e) { return null; }
  }
  function gravar(armazem, chave, valor) {
    try { window[armazem].setItem(chave, valor); } catch (e) { /* sem armazenamento */ }
  }
  function apagar(armazem, chave) {
    try { window[armazem].removeItem(chave); } catch (e) { /* sem armazenamento */ }
  }

  const CHAVE_SESSAO   = "voyager_session_id";  // mesma chave do web chat original
  const CHAVE_CONVERSA = "voyager_conversa";    // mensagens que aparecem na tela
  const CHAVE_ABERTO   = "voyager_aberto";      // janela aberta nesta aba?
  const CHAVE_DICA     = "voyager_dica_vista";  // balão já apareceu nesta aba?


  /* -----------------------------------------------------------
     3. ID DA CONVERSA (sessionId)
     Um UUID guardado no navegador. É o mesmo id que o N8N usa
     para buscar o histórico e gravar em conversas/mensagens.
     ----------------------------------------------------------- */
  function gerarUUID() {
    if (window.crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  let sessionId = ler("localStorage", CHAVE_SESSAO);
  if (!sessionId) {
    sessionId = gerarUUID();
    gravar("localStorage", CHAVE_SESSAO, sessionId);
  }


  /* -----------------------------------------------------------
     4. MEMÓRIA DA CONVERSA NA TELA
     Guarda {sessionId, mensagens:[{texto, tipo}], pendente}.
     Só vale se o sessionId bater com o atual. "pendente" marca
     uma pergunta enviada cuja resposta ainda não tinha chegado
     quando o aluno trocou de página.
     ----------------------------------------------------------- */
  function carregarConversa() {
    try {
      const dados = JSON.parse(ler("localStorage", CHAVE_CONVERSA) || "null");
      if (dados && dados.sessionId === sessionId && Array.isArray(dados.mensagens)) return dados;
    } catch (e) { /* conteúdo inválido: começa do zero */ }
    return { sessionId, mensagens: [], pendente: false };
  }
  let conversa = carregarConversa();

  function salvarConversa() {
    conversa.mensagens = conversa.mensagens.slice(-MAX_MENSAGENS_SALVAS);
    gravar("localStorage", CHAVE_CONVERSA, JSON.stringify(conversa));
  }


  /* -----------------------------------------------------------
     5. ESTRUTURA DO WIDGET
     Botão com a sonda + balão de dica + janela do chat.
     ----------------------------------------------------------- */
  const SONDA = `
    <ellipse cx="16" cy="13" rx="12.5" ry="5" transform="rotate(-12 16 13)" fill="currentColor"/>
    <path d="M6 13.5L15 4M26.5 9.5L15 4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="15" cy="4" r="1.6" fill="currentColor"/>
    <path d="M17 16.5v2" stroke="currentColor" stroke-width="2"/>
    <rect x="13" y="18" width="8" height="6" rx="1" fill="currentColor"/>
    <path d="M21 21l16 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="37" cy="33" r="1.7" fill="currentColor"/>
    <path d="M13 22l-7 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <rect x="1.8" y="26.2" width="6" height="3.4" rx="1" transform="rotate(-38 4.8 27.9)" fill="currentColor"/>
    <path d="M17 24l-2 13" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`;

  const raizWidget = document.createElement("div");
  raizWidget.className = "voy-raiz";
  raizWidget.innerHTML = `
    <button class="voy-launcher" id="voyBotao" type="button" aria-label="Abrir o chat com a Voyager" aria-expanded="false" aria-controls="voyPainel">
      <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">${SONDA}</svg>
    </button>

    <div class="voy-dica" id="voyDica" role="status">
      Dúvidas? Conecte-se com a Voyager
      <button type="button" id="voyDicaFechar" aria-label="Fechar dica">×</button>
    </div>

    <div class="voy-painel" id="voyPainel" role="dialog" aria-label="Chat com a Voyager" aria-hidden="true">
      <div class="voy-topo">
        <svg class="logo" viewBox="0 0 40 40" fill="none" aria-hidden="true">${SONDA}</svg>
        <div class="voy-titulo">
          <strong>Voyager</strong>
          <span><span class="voy-status"></span>Central de Atendimento · online</span>
        </div>
        <button type="button" class="voy-icone" id="voyNova" title="Nova conversa" aria-label="Começar uma nova conversa">↺</button>
        <button type="button" class="voy-icone" id="voyFechar" title="Fechar" aria-label="Fechar o chat">×</button>
      </div>
      <div class="voy-mensagens" id="voyMensagens" aria-live="polite"></div>
      <div class="voy-sugestoes" id="voySugestoes"></div>
      <form class="voy-entrada" id="voyForm">
        <textarea id="voyCampo" rows="1" placeholder="Digite sua dúvida..." aria-label="Sua mensagem" maxlength="1000"></textarea>
        <button type="submit" id="voyEnviar">Enviar</button>
      </form>
    </div>`;
  document.body.appendChild(raizWidget);

  const botao     = document.getElementById("voyBotao");
  const painel    = document.getElementById("voyPainel");
  const dica      = document.getElementById("voyDica");
  const lista     = document.getElementById("voyMensagens");
  const sugestoes = document.getElementById("voySugestoes");
  const formulario = document.getElementById("voyForm");
  const campo     = document.getElementById("voyCampo");
  const btnEnviar = document.getElementById("voyEnviar");

  let aguardando = false;


  /* -----------------------------------------------------------
     6. ABRIR E FECHAR
     ----------------------------------------------------------- */
  function abrirChat(focar = true) {
    painel.classList.add("aberto");
    painel.setAttribute("aria-hidden", "false");
    botao.setAttribute("aria-expanded", "true");
    botao.setAttribute("aria-label", "Fechar o chat com a Voyager");
    gravar("sessionStorage", CHAVE_ABERTO, "1");
    esconderDica();
    lista.scrollTop = lista.scrollHeight;
    if (focar) setTimeout(() => campo.focus(), 150);
  }

  function fecharChat() {
    painel.classList.remove("aberto");
    painel.setAttribute("aria-hidden", "true");
    botao.setAttribute("aria-expanded", "false");
    botao.setAttribute("aria-label", "Abrir o chat com a Voyager");
    gravar("sessionStorage", CHAVE_ABERTO, "0");
    botao.focus();
  }

  function esconderDica() {
    gravar("sessionStorage", CHAVE_DICA, "1");
    dica.classList.remove("visivel");
  }


  /* -----------------------------------------------------------
     7. FORMATAÇÃO SEGURA DO TEXTO
     Escapa o HTML primeiro (proteção contra XSS), transforma os
     caminhos do portal em links, troca os espaços especiais do
     modelo por espaço normal e só então aplica **negrito** e
     quebras de linha.
     ----------------------------------------------------------- */
  function escaparHTML(texto) {
    return texto
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Caminhos como "Portal do Aluno > Financeiro > Boletos" viram links
  // para a página certa do portal (js/caminhos.js). Roda depois de
  // escapar o HTML, então só cria as tags <a> que ele mesmo monta.
  function linkificar(html) {
    return window.HZ_CAMINHOS ? window.HZ_CAMINHOS.linkificarHTML(html) : html;
  }

  function formatar(texto) {
    return linkificar(escaparHTML(texto))
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/[    ]/g, " ")
      .replace(/\n/g, "<br>");
  }


  /* -----------------------------------------------------------
     8. DESENHAR NA TELA
     "salvar" = guardar a mensagem na memória da conversa.
     Mensagens de erro e a boas-vindas não são guardadas.
     ----------------------------------------------------------- */
  function adicionarMensagem(texto, tipo, opcoes = {}) {
    const div = document.createElement("div");
    div.className = `voy-msg ${tipo}` + (opcoes.restaurada ? " restaurada" : "");
    if (tipo === "aluno") div.textContent = texto;
    else div.innerHTML = formatar(texto);
    lista.appendChild(div);
    lista.scrollTop = lista.scrollHeight;

    if (opcoes.salvar) {
      conversa.mensagens.push({ texto, tipo });
      salvarConversa();
    }
  }

  function mostrarDigitando() {
    const div = document.createElement("div");
    div.className = "voy-msg bot voy-digitando";
    div.id = "voyDigitando";
    div.innerHTML = "<span></span><span></span><span></span>";
    lista.appendChild(div);
    lista.scrollTop = lista.scrollHeight;
  }

  function esconderDigitando() {
    const div = document.getElementById("voyDigitando");
    if (div) div.remove();
  }

  function mostrarSugestoes() {
    sugestoes.innerHTML = "";
    sugestoesDaPagina.forEach(texto => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = texto;
      b.addEventListener("click", () => enviar(texto));
      sugestoes.appendChild(b);
    });
  }

  function bloquear(sim) {
    aguardando = sim;
    btnEnviar.disabled = sim;
  }


  /* -----------------------------------------------------------
     9. CONVERSA COM O N8N
     Envia {sessionId, mensagem} e espera {resposta} de volta.
     ----------------------------------------------------------- */
  async function perguntarAoN8N(mensagem) {
    const controle = new AbortController();
    const timer = setTimeout(() => controle.abort(), TIMEOUT_MS);
    try {
      const r = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, mensagem }),
        signal: controle.signal
      });
      if (!r.ok) throw new Error(`O N8N respondeu com status ${r.status}`);
      const dados = await r.json();
      const item = Array.isArray(dados) ? dados[0] : dados;
      if (!item || typeof item.resposta !== "string") throw new Error("Resposta sem o campo 'resposta'");
      return item.resposta;
    } finally {
      clearTimeout(timer);
    }
  }


  /* -----------------------------------------------------------
     10. FLUXO DE ENVIO
     ----------------------------------------------------------- */
  async function enviar(textoDireto) {
    const texto = (textoDireto ?? campo.value).trim();
    if (!texto || aguardando) return;

    adicionarMensagem(texto, "aluno", { salvar: true });
    campo.value = "";
    ajustarAltura();
    sugestoes.innerHTML = "";
    bloquear(true);
    mostrarDigitando();
    conversa.pendente = true;
    salvarConversa();

    try {
      if (!WEBHOOK_URL) throw new Error("WEBHOOK_URL não configurada em js/config.js");
      const resposta = await perguntarAoN8N(texto);
      esconderDigitando();
      adicionarMensagem(resposta, "bot", { salvar: true });
    } catch (erro) {
      esconderDigitando();
      console.error("[Voyager] Falha ao falar com o N8N:", erro);
      adicionarMensagem(
        erro.name === "AbortError"
          ? "A resposta está demorando mais que o normal. Tente de novo em instantes."
          : "Não consegui me conectar agora. Tente novamente em alguns instantes.",
        "erro"
      );
    } finally {
      conversa.pendente = false;
      salvarConversa();
      bloquear(false);
      if (painel.classList.contains("aberto")) campo.focus();
    }
  }


  /* -----------------------------------------------------------
     11. EVENTOS
     ----------------------------------------------------------- */
  botao.addEventListener("click", () => painel.classList.contains("aberto") ? fecharChat() : abrirChat());
  document.getElementById("voyFechar").addEventListener("click", fecharChat);
  document.getElementById("voyDicaFechar").addEventListener("click", e => { e.stopPropagation(); esconderDica(); });
  dica.addEventListener("click", () => abrirChat());

  // Delegação: funciona também para botões que entram na página
  // depois (como o do rodapé, montado pelo layout.js).
  document.addEventListener("click", e => {
    const abrir = e.target.closest("[data-abrir-voyager]");
    if (abrir) { e.preventDefault(); abrirChat(); return; }
    const perguntar = e.target.closest("[data-perguntar]");
    if (perguntar) {
      e.preventDefault();
      abrirChat(false);
      enviar(perguntar.dataset.perguntar);
    }
  });

  // Esc fecha o chat
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && painel.classList.contains("aberto")) fecharChat();
  });

  formulario.addEventListener("submit", e => { e.preventDefault(); enviar(); });
  campo.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(); }
  });

  function ajustarAltura() {
    campo.style.height = "auto";
    campo.style.height = campo.scrollHeight + "px";
  }
  campo.addEventListener("input", ajustarAltura);

  // Nova conversa: outro sessionId e tela limpa
  document.getElementById("voyNova").addEventListener("click", () => {
    if (aguardando) return;
    sessionId = gerarUUID();
    gravar("localStorage", CHAVE_SESSAO, sessionId);
    apagar("localStorage", CHAVE_CONVERSA);
    conversa = { sessionId, mensagens: [], pendente: false };
    iniciar();
    campo.focus();
  });


  /* -----------------------------------------------------------
     12. INÍCIO
     Mostra a boas-vindas, restaura a conversa salva e, se a
     janela estava aberta na página anterior, reabre sem animação.
     ----------------------------------------------------------- */
  function iniciar() {
    lista.innerHTML = "";
    adicionarMensagem(BOAS_VINDAS, "bot", { restaurada: true });
    conversa.mensagens.forEach(m => adicionarMensagem(m.texto, m.tipo, { restaurada: true }));

    if (conversa.pendente) {
      adicionarMensagem("Sua última pergunta foi enviada enquanto a página mudava. Se a resposta não apareceu, é só perguntar de novo.", "erro");
      conversa.pendente = false;
      salvarConversa();
    }

    if (conversa.mensagens.length === 0) mostrarSugestoes();
    else sugestoes.innerHTML = "";
  }

  iniciar();

  if (ler("sessionStorage", CHAVE_ABERTO) === "1") {
    painel.classList.add("sem-animacao");
    abrirChat(false);
    requestAnimationFrame(() => requestAnimationFrame(() => painel.classList.remove("sem-animacao")));
  } else if (ler("sessionStorage", CHAVE_DICA) !== "1") {
    // Primeira página da visita: o botão pulsa e o balão aparece
    botao.classList.add("voy-pulsando");
    setTimeout(() => {
      if (!painel.classList.contains("aberto") && ler("sessionStorage", CHAVE_DICA) !== "1") {
        dica.classList.add("visivel");
        gravar("sessionStorage", CHAVE_DICA, "1");
      }
    }, DICA_APOS_MS);
  }
})();
