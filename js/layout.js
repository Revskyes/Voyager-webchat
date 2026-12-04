/* =============================================================
   LAYOUT COMPARTILHADO · cabeçalho, menu e rodapé
   Todas as páginas usam este arquivo, então o menu existe num
   lugar só. Para incluir um link novo no menu, mexa em LINKS.

   Como a página usa:
     <body data-pagina="calendario" data-raiz="">
       <div id="hz-topo"></div>
       <script src="js/layout.js"></script>
       ...
       <div id="hz-rodape"></div>

   data-pagina  marca o link ativo no menu e a cor da página
   data-raiz    caminho até a pasta principal ("" na raiz,
                "../" dentro de portal/)
   ============================================================= */
(function () {
  "use strict";

  /* -----------------------------------------------------------
     1. LEITURA DA PÁGINA ATUAL
     ----------------------------------------------------------- */
  const corpo  = document.body;
  const RAIZ   = corpo.dataset.raiz || "";
  const PAGINA = corpo.dataset.pagina || "";
  const url = caminho => RAIZ + caminho;


  /* -----------------------------------------------------------
     2. DADOS DO MENU E DO RODAPÉ
     ----------------------------------------------------------- */
  // soCelular: aparece só no menu do celular (no computador o logo já leva ao início)
  const LINKS = [
    { id: "inicio",      texto: "Início",      href: "index.html", soCelular: true },
    { id: "missoes",     texto: "Missões",     href: "index.html#missoes" },
    { id: "cursos",      texto: "Cursos",      href: "cursos.html" },
    { id: "calendario",  texto: "Calendário",  href: "calendario.html" },
    { id: "atendimento", texto: "Atendimento", href: "atendimento.html" }
  ];
  const PORTAL = "portal/index.html";

  const LOGO = `
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M8 32a16 16 0 0 1 32 0" stroke="#3DFF8F" stroke-width="3" stroke-linecap="round"/>
      <path d="M3 36h42" stroke="#EAF7EF" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="24" cy="24" rx="20" ry="7" stroke="#3DFF8F" stroke-width="1.8" opacity="0.6" transform="rotate(-18 24 24)"/>
      <circle cx="40" cy="14" r="2.6" fill="#EAF7EF"/>
    </svg>`;

  const ICONE_MENU = `
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>`;


  /* -----------------------------------------------------------
     3. CABEÇALHO (faixa de aviso + logo + menu)
     ----------------------------------------------------------- */
  function montarTopo() {
    const itens = LINKS.map(l => {
      const ativo = l.id === PAGINA ? ' aria-current="page"' : "";
      const classe = l.soCelular ? ' class="so-celular"' : "";
      return `<a href="${url(l.href)}"${classe}${ativo}>${l.texto}</a>`;
    }).join("");
    const portalAtivo = PAGINA === "portal" ? ' aria-current="page"' : "";

    return `
      <a class="pular" href="#conteudo">Pular para o conteúdo</a>
      <div class="faixa">
        Rematrícula 2027.1 aberta até <strong>31 de janeiro</strong> ·
        <a href="${url("portal/rematricula.html")}">faça pelo Portal do Aluno</a>
      </div>
      <header class="topo-site">
        <div class="container topo">
          <a href="${url("index.html")}" class="marca" aria-label="Instituto Horizonte, página inicial">
            ${LOGO}
            Instituto Horizonte
          </a>
          <button class="menu-botao" type="button" aria-expanded="false" aria-controls="menuPrincipal" aria-label="Abrir o menu">
            ${ICONE_MENU}
          </button>
          <nav class="menu" id="menuPrincipal" aria-label="Principal">
            ${itens}
            <a href="${url(PORTAL)}" class="btn-portal"${portalAtivo}>Portal do Aluno</a>
          </nav>
        </div>
      </header>`;
  }


  /* -----------------------------------------------------------
     4. RODAPÉ
     O botão "Falar com a Voyager" usa data-abrir-voyager, que o
     voyager.js reconhece em qualquer lugar da página.
     ----------------------------------------------------------- */
  function montarRodape() {
    const ano = new Date().getFullYear();
    return `
      <footer class="rodape">
        <div class="container">
          <div class="rodape-colunas">
            <div>
              <a href="${url("index.html")}" class="marca">${LOGO} Instituto Horizonte</a>
              <p class="aviso-ficticio">Instituição fictícia, criada como case para o Projeto de Extensão de IA Conversacional. Missões, números, datas, cursos, endereços e regras deste site são simulados.</p>
            </div>
            <div>
              <h4>Instituto</h4>
              <ul>
                <li><a href="${url("index.html#missoes")}">Missões</a></li>
                <li><a href="${url("cursos.html")}">Cursos</a></li>
                <li><a href="${url("calendario.html")}">Calendário acadêmico</a></li>
              </ul>
            </div>
            <div>
              <h4>Atendimento</h4>
              <ul>
                <li><a href="${url("atendimento.html")}">Central de Atendimento</a></li>
                <li><a href="${url("atendimento.html#perguntas")}">Perguntas frequentes</a></li>
                <li><button type="button" data-abrir-voyager>Falar com a Voyager</button></li>
                <li><a href="${url(PORTAL)}">Portal do Aluno</a></li>
              </ul>
            </div>
            <div>
              <h4>Central presencial</h4>
              <ul>
                <li>Campus Horizonte · Bloco A, térreo</li>
                <li>Segunda a sexta, das 8h às 21h</li>
                <li>Sábado, das 8h às 12h</li>
              </ul>
            </div>
          </div>
          <div class="rodape-base">
            <span>© ${ano} Instituto Horizonte · instituição fictícia</span>
            <span>Voyager 24h · Projeto de Extensão – IA Conversacional</span>
          </div>
        </div>
      </footer>`;
  }


  /* -----------------------------------------------------------
     5. MENU DO CELULAR
     Abre e fecha pelo botão; fecha com Esc, ao clicar num link
     ou quando a tela volta a ficar larga.
     ----------------------------------------------------------- */
  function ligarMenu() {
    const botao = document.querySelector(".menu-botao");
    const menu  = document.getElementById("menuPrincipal");
    if (!botao || !menu) return;

    const definir = aberto => {
      menu.classList.toggle("aberto", aberto);
      botao.setAttribute("aria-expanded", String(aberto));
      botao.setAttribute("aria-label", aberto ? "Fechar o menu" : "Abrir o menu");
    };

    botao.addEventListener("click", () => definir(!menu.classList.contains("aberto")));
    menu.addEventListener("click", e => { if (e.target.closest("a")) definir(false); });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && menu.classList.contains("aberto")) { definir(false); botao.focus(); }
    });
    window.matchMedia("(min-width: 901px)").addEventListener("change", e => { if (e.matches) definir(false); });
  }


  /* -----------------------------------------------------------
     6. MONTAGEM
     O topo entra na hora (este script fica logo abaixo dele, então
     a página não "pisca" sem menu). O rodapé entra quando o resto
     da página terminar de carregar.
     ----------------------------------------------------------- */
  const lugarTopo = document.getElementById("hz-topo");
  if (lugarTopo) {
    lugarTopo.outerHTML = montarTopo();
    ligarMenu();
  }

  function colocarRodape() {
    const lugar = document.getElementById("hz-rodape");
    if (lugar) lugar.outerHTML = montarRodape();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", colocarRodape);
  else colocarRodape();
})();
