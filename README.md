# Instituto Horizonte · site com a Voyager

Site fictício do Instituto Horizonte, uma faculdade focada em exploração espacial, com a **Voyager**, a assistente virtual de atendimento ao aluno. Projeto da atividade final do Projeto de Extensão – IA Conversacional.

- Site: GitHub Pages (este repositório)
- Chat: N8N (webhook) + Groq (`openai/gpt-oss-120b`) + Supabase
- Perguntas frequentes: lidas ao vivo da tabela `base_conhecimento` do Supabase

## Estrutura

```
index.html            Início
calendario.html       Datas do semestre, simulador de média, dúvidas de provas
cursos.html           Os 4 cursos e "Como entrar"
atendimento.html      Canais, atendimento humano e perguntas frequentes
portal/index.html     Portal do Aluno (provisório)
404.html              Página de endereço inexistente
favicon.svg

css/site.css          Estilos do site
css/voyager.css       Estilos do widget (tudo com prefixo voy-)

js/config.js          Endereços e chaves: o único arquivo para trocar URLs
js/layout.js          Cabeçalho, menu (inclusive no celular) e rodapé
js/voyager.js         Widget do chat
js/faq.js             Perguntas frequentes ao vivo
js/calendario.js      Status das datas, próximo vencimento e simulador de média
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
- quadros de estágio, TCC e horas complementares da `cursos.html`.

## Rodar no computador

Basta abrir o `index.html` no navegador. O chat e as perguntas frequentes funcionam se houver internet.

## Limitações

- O N8N está no plano de teste (trial), que termina por volta de 10/12/2026. Depois disso, o chat mostra a mensagem de erro de conexão.
- Endereço e horários da Central presencial aparecem só no site, porque a base da Voyager não tem essas informações.
- Instituição, missões, números, cursos, datas e regras são fictícios.
