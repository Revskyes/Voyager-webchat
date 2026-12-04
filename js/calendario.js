/* =============================================================
   CALENDÁRIO · status das datas, próximo vencimento e simulador
   Usado só pela calendario.html.
   ============================================================= */
(function () {
  "use strict";

  /* -----------------------------------------------------------
     1. DATAS COMO TEXTO "AAAA-MM-DD"
     Comparar texto nesse formato funciona igual a comparar datas,
     e evita confusão com fuso horário.
     ----------------------------------------------------------- */
  const doisDigitos = n => String(n).padStart(2, "0");
  const paraTexto = d => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
  const hoje = new Date();
  const hojeTexto = paraTexto(hoje);

  // diferença em dias entre hoje e uma data "AAAA-MM-DD"
  function diasAte(texto) {
    const [a, m, d] = texto.split("-").map(Number);
    const alvo = new Date(a, m - 1, d);
    const zero = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    return Math.round((alvo - zero) / 86400000);
  }


  /* -----------------------------------------------------------
     2. STATUS DE CADA EVENTO
     Encerrado · Acontecendo agora · Amanhã · Em N dias
     ----------------------------------------------------------- */
  document.querySelectorAll(".evento[data-inicio]").forEach(ev => {
    const inicio = ev.dataset.inicio;
    const fim = ev.dataset.fim || inicio;
    const selo = ev.querySelector(".selo");

    if (hojeTexto > fim) {
      ev.classList.add("passado");
      selo.textContent = "Encerrado";
    } else if (hojeTexto >= inicio) {
      ev.classList.add("agora");
      selo.classList.add("agora");
      selo.textContent = "Acontecendo agora";
    } else {
      const n = diasAte(inicio);
      selo.classList.add("futuro");
      selo.textContent = n === 1 ? "Amanhã" : `Em ${n} dias`;
    }
  });


  /* -----------------------------------------------------------
     3. PRÓXIMO VENCIMENTO (todo dia 10)
     Até o dia 10, vale o deste mês; depois, o do mês seguinte.
     ----------------------------------------------------------- */
  const vencimento = hoje.getDate() <= 10
    ? new Date(hoje.getFullYear(), hoje.getMonth(), 10)
    : new Date(hoje.getFullYear(), hoje.getMonth() + 1, 10);
  const alvoVencimento = document.getElementById("proximoVencimento");
  if (alvoVencimento) {
    const falta = diasAte(paraTexto(vencimento));
    const quando = falta === 0 ? "hoje" : falta === 1 ? "amanhã" : `em ${falta} dias`;
    alvoVencimento.textContent = `${doisDigitos(vencimento.getDate())}/${doisDigitos(vencimento.getMonth() + 1)} · ${quando}`;
  }


  /* -----------------------------------------------------------
     4. SIMULADOR DE MÉDIA
     Regras da base de conhecimento:
       média = (A1 + A2) / 2
       média >= 7,0        → aprovado
       4,0 <= média < 7,0  → prova final
       média < 4,0         → reprovado direto
       na final: (média + final) / 2 >= 5,0 → aprovado
     ----------------------------------------------------------- */
  const a1 = document.getElementById("notaA1");
  const a2 = document.getElementById("notaA2");
  const fin = document.getElementById("notaFinal");
  const caixaFinal = document.getElementById("campoFinal");
  const saida = document.getElementById("resultadoMedia");
  if (!a1 || !a2 || !saida) return;

  // aceita "6,5" e "6.5"; devolve null se não for uma nota válida
  function lerNota(campo) {
    const bruto = campo.value.trim().replace(",", ".");
    if (bruto === "") return null;
    const n = Number(bruto);
    return Number.isFinite(n) && n >= 0 && n <= 10 ? n : NaN;
  }
  const mostrar = n => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

  function resultado(classe, html) {
    saida.className = "resultado" + (classe ? " " + classe : "");
    saida.innerHTML = html;   // só textos montados aqui, nada digitado pelo usuário
  }

  function calcular() {
    const n1 = lerNota(a1), n2 = lerNota(a2);

    if (Number.isNaN(n1) || Number.isNaN(n2)) {
      caixaFinal.classList.add("oculto");
      return resultado("ruim", "As notas vão de 0 a 10. Use vírgula ou ponto para as casas decimais.");
    }
    if (n1 === null || n2 === null) {
      caixaFinal.classList.add("oculto");
      return resultado("", "Digite as duas notas, de 0 a 10.");
    }

    const media = (n1 + n2) / 2;

    if (media >= 7) {
      caixaFinal.classList.add("oculto");
      return resultado("ok", `Média <strong>${mostrar(media)}</strong>: aprovado por média.`);
    }
    if (media < 4) {
      caixaFinal.classList.add("oculto");
      return resultado("ruim", `Média <strong>${mostrar(media)}</strong>: abaixo de 4,0, a reprovação é direta.`);
    }

    // entre 4,0 e 6,9: prova final
    caixaFinal.classList.remove("oculto");
    const precisa = Math.ceil((10 - media) * 10 - 1e-9) / 10;
    const nf = lerNota(fin);

    if (nf === null) {
      return resultado("atencao", `Média <strong>${mostrar(media)}</strong>: você faz a prova final (14 a 18/12) e precisa tirar pelo menos <strong>${mostrar(precisa)}</strong>.`);
    }
    if (Number.isNaN(nf)) {
      return resultado("ruim", "A nota da final também vai de 0 a 10.");
    }
    const mediaFinal = (media + nf) / 2;
    return mediaFinal >= 5
      ? resultado("ok", `Média final <strong>${mostrar(mediaFinal)}</strong>: aprovado na prova final.`)
      : resultado("ruim", `Média final <strong>${mostrar(mediaFinal)}</strong>: abaixo de 5,0, reprovado.`);
  }

  [a1, a2, fin].forEach(c => c && c.addEventListener("input", calcular));
})();
