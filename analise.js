const MINIMO = 10; // questões diferentes necessárias para avaliar o domínio

function nivelDe(total, percentual) {
  if (total === 0) return "Não iniciado";
  if (total < MINIMO) return "Poucas evidências";
  if (percentual < 60) return "Em desenvolvimento";
  if (percentual < 80) return "Em consolidação";
  return "Domínio consistente";
}

function mostrarAnalise() {
  const painel = document.getElementById("painel");
  const disciplinas = [...new Set(questoes.map((q) => q.disciplina))];
  const cartoes = disciplinas.map((nome) => {
    const respostas = tentativas.filter((t) => t.disciplina === nome);
    // Para o domínio, vale a última resposta de cada questão diferente
    const ultimas = [...new Map(respostas.map((t) => [t.questao, t])).values()];
    const acertos = ultimas.filter((t) => t.acertou).length;
    const percentual = ultimas.length ? Math.round((acertos / ultimas.length) * 100) : 0;

    const cartao = document.createElement("div");
    cartao.className = "cartao";
    cartao.style.marginBottom = "12px";
    cartao.append(criar("h2", nome), criar("strong", nivelDe(ultimas.length, percentual)));
    cartao.append(criar("p", ultimas.length
      ? `${acertos} de ${ultimas.length} questões diferentes certas (${percentual}%). Total de respostas: ${respostas.length}.`
      : "Nenhuma resposta ainda."));
    if (ultimas.length < MINIMO) {
      cartao.append(criar("p", `Faltam ${MINIMO - ultimas.length} questões diferentes para avaliar seu domínio.`));
    }
    return cartao;
  });
  painel.replaceChildren(...cartoes);
}

addEventListener("hashchange", mostrarAnalise);
mostrarAnalise();
