/* =============================================================
   PERGUNTAS FREQUENTES AO VIVO
   Lê a tabela base_conhecimento do Supabase, a mesma que os
   especialistas da Voyager usam. Mudou uma linha no Supabase,
   mudou aqui e no chat, sem mexer em código.

   Uso: um elemento com data-faq vira uma lista de perguntas.
     data-faq                       liga o componente
     data-faq-controles="sim"       mostra filtros por categoria e busca
     data-faq-categoria="calendario" mostra só uma categoria
     data-faq-ids="19,20,44"        mostra só essas linhas (pelo id)

   Precisa de: config.js (URL e chave publishable) e a policy de
   RLS que libera SELECT em base_conhecimento para o papel anon.
   ============================================================= */
(function () {
  "use strict";

  /* -----------------------------------------------------------
     1. CONFIGURAÇÃO E RÓTULOS
     ----------------------------------------------------------- */
  const CFG = window.HZ_CONFIG || {};
  const ENDERECO = `${CFG.SUPABASE_URL}/rest/v1/base_conhecimento?select=id,categoria,pergunta,resposta,updated_at&order=id.asc`;

  const CATEGORIAS = {
    calendario: "Calendário e provas",
    financeiro: "Financeiro",
    estagio:    "Estágio, TCC e horas",
    matricula:  "Matrícula e documentos"
  };


  /* -----------------------------------------------------------
     2. BUSCA NO SUPABASE
     Uma única requisição por página, mesmo com várias listas.
     A chave publishable vai só no cabeçalho "apikey": as chaves
     novas não são JWT e são recusadas no "Authorization".
     ----------------------------------------------------------- */
  let pedido = null;

  function buscarBase() {
    if (pedido) return pedido;
    const controle = new AbortController();
    const timer = setTimeout(() => controle.abort(), 15000);

    pedido = fetch(ENDERECO, {
      headers: { apikey: CFG.SUPABASE_PUBLISHABLE_KEY },
      signal: controle.signal
    })
      .then(r => {
        if (!r.ok) throw new Error(`Supabase respondeu ${r.status}`);
        return r.json();
      })
      .then(linhas => {
        if (!Array.isArray(linhas) || linhas.length === 0) throw new Error("A base veio vazia (a policy de leitura foi criada?)");
        return linhas;
      })
      .catch(erro => { pedido = null; throw erro; })   // permite tentar de novo
      .finally(() => clearTimeout(timer));

    return pedido;
  }


  /* -----------------------------------------------------------
     3. AJUDANTES
     ----------------------------------------------------------- */
  // tira acentos e deixa minúsculo, para a busca achar "calendario" em "Calendário"
  const normalizar = t => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  function dataHora(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleString("pt-BR", {
      timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    }).replace(",", " às");
  }

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto != null) el.textContent = texto;   // textContent: nunca interpreta HTML vindo do banco
    return el;
  }


  /* -----------------------------------------------------------
     4. MONTAGEM DE CADA LISTA
     ----------------------------------------------------------- */
  function montar(raiz) {
    const comControles = raiz.dataset.faqControles === "sim";
    const soCategoria  = raiz.dataset.faqCategoria || null;
    const soIds = raiz.dataset.faqIds ? raiz.dataset.faqIds.split(",").map(n => Number(n.trim())) : null;

    // estado da lista
    let todas = [];
    let categoriaAtual = "todas";
    let termo = "";

    // esqueleto: controles (opcional), linha de status e a lista
    raiz.innerHTML = "";
    const controles = criar("div", "faq-controles");
    const filtros = criar("div", "faq-filtros");
    filtros.setAttribute("role", "group");
    filtros.setAttribute("aria-label", "Filtrar por assunto");
    const busca = criar("input", "campo-texto faq-busca");
    busca.type = "search";
    busca.placeholder = "Buscar nas perguntas…";
    busca.setAttribute("aria-label", "Buscar nas perguntas frequentes");
    controles.append(filtros, busca);

    const status = criar("p", "faq-status");
    status.setAttribute("role", "status");
    const lista = criar("div", "faq-lista");

    if (comControles) raiz.append(controles);
    raiz.append(status, lista);

    // 4.1 status (carregando / ao vivo / erro)
    function mostrarStatus(tipo, texto) {
      status.className = "faq-status" + (tipo ? " " + tipo : "");
      status.innerHTML = "";
      status.append(criar("span", "ponto"), criar("span", null, texto));
    }

    // 4.2 botões de categoria com a contagem de cada uma
    function desenharFiltros() {
      filtros.innerHTML = "";
      const opcoes = [["todas", "Todas", todas.length]].concat(
        Object.keys(CATEGORIAS).map(c => [c, CATEGORIAS[c], todas.filter(l => l.categoria === c).length])
      );
      opcoes.forEach(([valor, rotulo, conta]) => {
        if (valor !== "todas" && conta === 0) return;
        const chip = criar("button", "chip", rotulo);
        chip.type = "button";
        chip.setAttribute("aria-pressed", String(valor === categoriaAtual));
        chip.append(criar("span", "conta", String(conta)));
        chip.addEventListener("click", () => { categoriaAtual = valor; desenharFiltros(); desenharLista(); });
        filtros.append(chip);
      });
    }

    // 4.3 a lista em si (perguntas abrem e fecham com <details>)
    function desenharLista() {
      const t = normalizar(termo);
      const visiveis = todas.filter(l =>
        (categoriaAtual === "todas" || l.categoria === categoriaAtual) &&
        (!t || normalizar(l.pergunta + " " + l.resposta).includes(t))
      );

      lista.innerHTML = "";
      if (visiveis.length === 0) {
        const vazio = criar("div", "faq-vazio");
        vazio.append(criar("p", null, termo ? `Nenhuma pergunta encontrada para "${termo}".` : "Nenhuma pergunta nesta categoria."));
        if (termo) {
          const perguntar = criar("button", "btn btn-secundario btn-pequeno", "Perguntar isso para a Voyager");
          perguntar.type = "button";
          perguntar.dataset.perguntar = termo;
          perguntar.style.marginTop = "12px";
          vazio.append(perguntar);
        }
        lista.append(vazio);
        return;
      }

      visiveis.forEach(l => {
        const item = criar("details", "faq-item");
        item.append(criar("summary", null, l.pergunta));
        const corpo = criar("div", "resposta");
        if (comControles && categoriaAtual === "todas") corpo.append(criar("span", "cat", CATEGORIAS[l.categoria] || l.categoria), document.createElement("br"));
        // caminhos "Portal do Aluno > ..." viram links (js/caminhos.js)
        const pedacos = window.HZ_CAMINHOS ? window.HZ_CAMINHOS.partes(l.resposta) : [l.resposta];
        pedacos.forEach(p => {
          if (typeof p === "string") corpo.append(document.createTextNode(p));
          else { const a = criar("a", null, p.texto); a.href = p.href; corpo.append(a); }
        });
        item.append(corpo);
        lista.append(item);
      });
    }

    busca.addEventListener("input", () => { termo = busca.value.trim(); desenharLista(); });

    // 4.4 carregar e tratar erro
    function carregar() {
      mostrarStatus("", "Carregando as perguntas da base de conhecimento…");
      lista.innerHTML = "";

      buscarBase()
        .then(linhas => {
          todas = linhas.filter(l =>
            (!soCategoria || l.categoria === soCategoria) &&
            (!soIds || soIds.includes(l.id))
          );
          const maisRecente = todas.reduce((max, l) => (l.updated_at > max ? l.updated_at : max), "");
          mostrarStatus("ao-vivo", `Ao vivo da base de conhecimento da Voyager · atualizada em ${dataHora(maisRecente)}`);

          // atalho: atendimento.html#perguntas-financeiro já abre filtrado
          const pedidoNaUrl = (location.hash.match(/^#perguntas-(\w+)/) || [])[1];
          if (comControles && pedidoNaUrl && CATEGORIAS[pedidoNaUrl]) categoriaAtual = pedidoNaUrl;

          if (comControles) desenharFiltros();
          desenharLista();
          if (comControles && pedidoNaUrl) raiz.scrollIntoView({ block: "start" });
        })
        .catch(erro => {
          console.error("[Perguntas frequentes]", erro);
          mostrarStatus("erro", "Não foi possível carregar as perguntas agora.");
          const acoes = criar("div", "botoes");
          const tentar = criar("button", "btn btn-secundario btn-pequeno", "Tentar de novo");
          tentar.type = "button";
          tentar.addEventListener("click", carregar);
          const voyager = criar("button", "btn btn-primario btn-pequeno", "Perguntar para a Voyager");
          voyager.type = "button";
          voyager.setAttribute("data-abrir-voyager", "");
          acoes.append(tentar, voyager);
          lista.append(acoes);
        });
    }

    carregar();
  }


  /* -----------------------------------------------------------
     5. INÍCIO
     ----------------------------------------------------------- */
  document.querySelectorAll("[data-faq]").forEach(montar);
})();
