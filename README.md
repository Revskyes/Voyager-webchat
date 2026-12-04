# Instituto Horizonte · site com a Voyager

Site fictício do Instituto Horizonte, uma faculdade focada em exploração espacial, com a **Voyager**, a assistente virtual de atendimento ao aluno. Projeto da atividade final do Projeto de Extensão – IA Conversacional.

- Site: GitHub Pages (este repositório)
- Chat: N8N (webhook) + Groq (`openai/gpt-oss-120b`) + Supabase
- Perguntas frequentes: lidas ao vivo da tabela `base_conhecimento` do Supabase
- Portal do Aluno: modo demonstração, com um aluno fictício e tudo salvo só no navegador

## Estrutura

```
index.html            Início
calendario.html       Datas do semestre, simulador de média, dúvidas de provas
cursos.html           Os 4 cursos e "Como entrar"
atendimento.html      Canais, atendimento humano e perguntas frequentes
404.html              Página de endereço inexistente
favicon.svg

portal/index.html         Entrada ("Entrar como aluno de demonstração")
portal/painel.html        Início do portal
portal/disciplinas.html   Minhas Disciplinas
portal/boletim.html       Boletim
portal/matriz.html        Minha matriz
portal/financeiro.html    Boletos, Pagar com cartão, Bolsas e descontos, Negociação, Declarações
portal/requerimentos.html Novo requerimento e Meus requerimentos
portal/documentos.html    Declaração de matrícula, Histórico, Calendário Acadêmico, Modelos de TCC
portal/estagios.html      Envio do TCE
portal/atividades.html    Atividades Complementares (certificados e regulamento)
portal/tcc.html           Proposta de TCC
portal/rematricula.html   Rematrícula 2027.1 em 4 passos
portal/dados.html         Meus dados

css/site.css          Estilos do site
css/portal.css        Estilos do portal
css/voyager.css       Estilos do widget (tudo com prefixo voy-)

js/config.js          Endereços e chaves: o único arquivo para trocar URLs
js/layout.js          Cabeçalho, menu (inclusive no celular) e rodapé
js/voyager.js         Widget do chat
js/faq.js             Perguntas frequentes ao vivo
js/calendario.js      Status das datas, próximo vencimento e simulador de média
js/caminhos.js        Transforma "Portal do Aluno > Financeiro > Boletos" em link
js/portal.js          Núcleo do portal: sessão, aluno fictício, notas, mensalidades,
                      requerimentos, janela de documento e menu lateral
```

## Como uma página é montada

Cada página tem só o conteúdo dela. O resto vem dos scripts:

```html
<body data-pagina="calendario" data-raiz="">
  <div id="hz-topo"></div>                <!-- o layout.js coloca o cabeçalho aqui -->
  <script src="js/layout.js"></script>
  <main id="conteudo"> ... </main>
  <div id="hz-rodape"></div>              <!-- e o rodapé aqui -->
  <script src="js/config.js"></script>
  <script src="js/voyager.js"></script>
</body>
```

- `data-pagina` marca o item ativo do menu, a cor da página e as sugestões do chat.
- `data-raiz` é o caminho até a pasta principal: `""` na raiz e `"../"` dentro de `portal/`.
- Qualquer elemento com `data-abrir-voyager` abre o chat. Com `data-perguntar="texto"`, abre e já envia a pergunta.
- Um elemento com `data-faq` vira uma lista de perguntas da base. Opções: `data-faq-controles="sim"` (filtros e busca), `data-faq-categoria="calendario"` e `data-faq-ids="19,20"`.
- Nas páginas do portal, `data-portal` marca a área ativa do menu lateral e `data-voy-contexto` escolhe as sugestões do chat (`academico`, `financeiro`, `estagio` ou `portal`).

## Portal do Aluno (demonstração)

- **Entrada:** não tem usuário nem senha. O botão "Entrar como aluno de demonstração" marca a sessão. Quem abre uma página do portal sem entrar vai para a entrada e, depois do clique, volta para a página que pediu.
- **Dados:** tudo que o visitante faz (requerimentos, pagamentos simulados, rematrícula, dados alterados) fica no `localStorage` do navegador, com chaves que começam com `hz_portal_`. Nada é enviado para servidor nenhum. O botão "Reiniciar demonstração" apaga tudo.
- **Regras da base aplicadas nos formulários:** segunda chamada em até 3 dias úteis, revisão de nota em até 5 dias úteis após a divulgação, trancamento e rematrícula só com mensalidades em dia, TCE com 10 dias de antecedência e no máximo 6 h/dia e 30 h/semana, boleto reconhecido em até 3 dias úteis, desconto de 5%, multa de 2% e juros de 1% ao mês.
- **Datas:** notas, status das avaliações, mensalidades vencidas e prazos são calculados pela data de hoje.
- **Documentos:** boletos, declarações e histórico abrem numa janela com a marca "documento fictício · sem validade" e podem ser impressos ou salvos em PDF. Os códigos de barras e Pix são falsos de propósito.
- **Caminhos viram links:** quando a Voyager ou uma pergunta frequente cita "Portal do Aluno > ...", o `caminhos.js` transforma o caminho em link para a área certa. Os nomes do menu do portal são exatamente os da base.

## Configuração

Tudo fica em `js/config.js`:

- `WEBHOOK_URL`: Production URL do workflow "AI Web Chat (Groq + Supabase)". Depois de editar o workflow no N8N, é preciso fazer **Publish**.
- `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`: usados só para ler `base_conhecimento`. A chave publishable foi feita para ficar em sites públicos. **A chave secreta (`sb_secret_...`) nunca entra neste repositório.**

As perguntas frequentes dependem desta policy no Supabase (SQL Editor):

```sql
create policy "Leitura publica da base"
on public.base_conhecimento
for select
to anon
using (true);
```

Ela libera apenas a leitura dessa tabela. `conversas` e `mensagens` continuam fechadas.

## O que precisa bater com a base de conhecimento

As perguntas frequentes se atualizam sozinhas. Estes textos são fixos e precisam ser atualizados à mão se a base mudar:

- datas da `calendario.html` e dos avisos da `index.html`;
- regras do simulador de média (`js/calendario.js`: 7,0 / 4,0 / 5,0);
- vencimento, desconto, multa e juros (caixa "Próximo vencimento");
- quadros de estágio, TCC e horas complementares da `cursos.html`;
- no portal (`js/portal.js` e páginas em `portal/`): prazos, valores e regras usados nas validações;
- nomes das áreas do portal: se um caminho mudar na base, mude também o menu (`js/portal.js`) e o mapa do `js/caminhos.js`.

## Rodar no computador

Basta abrir o `index.html` no navegador. O chat e as perguntas frequentes funcionam se houver internet.

## Limitações

- O N8N está no plano de teste (trial), que termina por volta de 10/12/2026. Depois disso, o chat mostra a mensagem de erro de conexão.
- Endereço e horários da Central presencial aparecem só no site, porque a base da Voyager não tem essas informações.
- A Voyager não vê os dados do portal. Se o aluno perguntar o valor do próprio boleto, ela responde a regra geral e indica o caminho no portal.
- Valores de mensalidade, notas, professores, limites de horas por tipo de atividade e a matriz do curso existem só no portal (a base não traz esses números).
- Instituição, missões, números, cursos, datas e regras são fictícios.
