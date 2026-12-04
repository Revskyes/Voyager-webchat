/* =============================================================
   CAMINHOS DO PORTAL VIRAM LINKS
   A base de conhecimento e a Voyager falam em caminhos como
   "Portal do Aluno > Financeiro > Boletos". Este arquivo acha
   esses caminhos num texto e descobre para qual página do portal
   cada um leva. Usado pelo faq.js e pelo voyager.js.

   Os nomes aqui são os mesmos do menu do portal. Se um nome
   mudar na base, mude aqui e no menu (js/portal.js).
   ============================================================= */
(function () {
  "use strict";

  /* -----------------------------------------------------------
     1. MAPA: primeira parte do caminho → página; partes seguintes
        → seção da página (#...) ou tipo de requerimento (?tipo=)
     ----------------------------------------------------------- */
  const PAGINAS = {
    "minhas disciplinas":        { arquivo: "disciplinas.html" },
    "boletim":                   { arquivo: "boletim.html" },
    "minha matriz":              { arquivo: "matriz.html" },
    "financeiro": { arquivo: "financeiro.html", sub: {
      "boletos": "#boletos", "gerar 2ª via": "#boletos", "pagar com cartão": "#cartao",
      "bolsas e descontos": "#bolsas", "negociação": "#negociacao",
      "declarações": "#declaracoes", "declaração para imposto de renda": "#declaracoes"
    } },
    "requerimentos": { arquivo: "requerimentos.html", sub: {
      "segunda chamada": "?tipo=segunda-chamada#novo", "revisão de nota": "?tipo=revisao-nota#novo",
      "trancamento": "?tipo=trancamento#novo", "aproveitamento de disciplinas": "?tipo=aproveitamento#novo",
      "comprovante de pagamento": "?tipo=comprovante#novo", "financeiro": "?tipo=comprovante#novo"
    } },
    "documentos": { arquivo: "documentos.html", sub: {
      "declaração de matrícula": "#declaracao-matricula", "histórico": "#historico",
      "calendário acadêmico": "#calendario-academico", "modelos de tcc": "#modelos-tcc"
    } },
    "estágios":                  { arquivo: "estagios.html" },
    "atividades complementares": { arquivo: "atividades.html", sub: { "enviar certificado": "#enviar-certificado" } },
    "tcc":                       { arquivo: "tcc.html", sub: { "proposta": "#proposta" } },
    "rematrícula":               { arquivo: "rematricula.html" },
    "meus dados":                { arquivo: "dados.html" }
  };

  // todos os nomes que podem aparecer num caminho (do maior para o menor,
  // para "Declaração para Imposto de Renda" ganhar de "Declarações")
  const NOMES = new Set(Object.keys(PAGINAS));
  Object.values(PAGINAS).forEach(p => Object.keys(p.sub || {}).forEach(n => NOMES.add(n)));
  const escaparRegex = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const SEGMENTO = [...NOMES].sort((a, b) => b.length - a.length).map(escaparRegex).join("|");
  const TOPO = Object.keys(PAGINAS).sort((a, b) => b.length - a.length).map(escaparRegex).join("|");

  // separador: ">" (ou "&gt;" no texto já escapado), "›" ou "→"
  const SEP = "\\s*(?:>|&gt;|›|→)\\s*";
  const FIM = "(?![\\wÀ-ÿ])";   // o nome precisa terminar ali (não pega "TCCs")

  // "Portal do Aluno" com ou sem partes, ou um caminho sem o
  // "Portal do Aluno" na frente (desde que tenha pelo menos 2 partes)
  const PADRAO = new RegExp(
    `Portal do Aluno(?:${SEP}(?:${SEGMENTO})${FIM})*|(?:${TOPO})${FIM}(?:${SEP}(?:${SEGMENTO})${FIM})+`,
    "gi"
  );


  /* -----------------------------------------------------------
     2. DE CAMINHO PARA ENDEREÇO
     ----------------------------------------------------------- */
  const RAIZ = (document.body && document.body.dataset.raiz) || "";

  function enderecoDe(caminho) {
    const partes = caminho.split(new RegExp(SEP)).map(p => p.trim().toLowerCase());
    if (partes[0] === "portal do aluno") partes.shift();
    if (partes.length === 0) return RAIZ + "portal/index.html";

    const pagina = PAGINAS[partes[0]];
    if (!pagina) return null;
    let destino = pagina.arquivo;
    for (let i = partes.length - 1; i >= 1; i--) {   // a parte mais específica decide a seção
      const s = pagina.sub && pagina.sub[partes[i]];
      if (s) { destino += s; break; }
    }
    return RAIZ + "portal/" + destino;
  }


  /* -----------------------------------------------------------
     3. FUNÇÕES PÚBLICAS
     partes(texto)       → lista de pedaços: texto puro ou {texto, href}
     linkificarHTML(html) → mesmo HTML com <a> nos caminhos
                           (use só em HTML que já foi escapado)
     ----------------------------------------------------------- */
  function partes(texto) {
    const saida = [];
    let ultimo = 0;
    texto.replace(PADRAO, (achado, posicao) => {
      const href = enderecoDe(achado);
      if (!href) return achado;
      if (posicao > ultimo) saida.push(texto.slice(ultimo, posicao));
      saida.push({ texto: achado, href });
      ultimo = posicao + achado.length;
      return achado;
    });
    if (ultimo < texto.length) saida.push(texto.slice(ultimo));
    return saida;
  }

  function linkificarHTML(html) {
    return html.replace(PADRAO, achado => {
      const href = enderecoDe(achado);
      return href ? `<a href="${href}">${achado}</a>` : achado;
    });
  }

  window.HZ_CAMINHOS = { partes, linkificarHTML, enderecoDe };
})();
