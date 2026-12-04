/* =============================================================
   CONFIGURAÇÃO DO SITE
   O único arquivo com endereços e chaves. Todas as páginas
   carregam este arquivo antes dos outros scripts.
   ============================================================= */

window.HZ_CONFIG = {
  /* Production URL do webhook do N8N (workflow "AI Web Chat").
     Lembrete: depois de editar o workflow, faça Publish. */
  WEBHOOK_URL: "https://coolname.app.n8n.cloud/webhook/ai-chat",

  /* Supabase: usado só para LER a tabela base_conhecimento
     (perguntas frequentes). A chave publishable foi feita para
     ficar em sites públicos; quem limita o acesso é a policy de
     RLS que libera apenas o SELECT dessa tabela.
     NUNCA coloque a chave secreta (sb_secret_...) aqui. */
  SUPABASE_URL: "https://sbdgpwcxzwqiofvebgtl.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_gu9kVBG-o1beq9ifNifgsg_W9Dv1WqM",

  /* Tempo máximo esperando a resposta da Voyager */
  TIMEOUT_MS: 30000
};
