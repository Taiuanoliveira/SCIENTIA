const linkAdmin = document.querySelector('a[href="#admin"]');
const caixa = document.getElementById("caixa-admin");

function lerPlanilha(texto) {
  const sep = texto.split("\n")[0].includes(";") ? ";" : ",";
  const linhas = [[""]];
  let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i], l = linhas[linhas.length - 1];
    if (c === '"') {
      if (aspas && texto[i + 1] === '"') { l[l.length - 1] += '"'; i++; } else aspas = !aspas;
    } else if (c === sep && !aspas) l.push("");
    else if (c === "\n" && !aspas) linhas.push([""]);
    else if (c !== "\r") l[l.length - 1] += c;
  }
  return linhas.filter((l) => l.some((v) => v.trim()));
}

const entradaArquivo = document.createElement("input");
entradaArquivo.type = "file";
entradaArquivo.accept = ".csv";
const retorno = criar("div", "");
const fila = criar("div", "");

entradaArquivo.onchange = async () => {
  const arquivo = entradaArquivo.files[0];
  if (!arquivo) return;
  const bytes = await arquivo.arrayBuffer();
  let texto;
  try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { texto = new TextDecoder("windows-1252").decode(bytes); }
  const [cabecalho, ...linhas] = lerPlanilha(texto.replace(/^\uFEFF/, ""));
  const nomes = cabecalho.map((n) => n.trim().toLowerCase());
  let novas = 0, repetidas = 0;
  const erros = [];
  retorno.replaceChildren(criar("p", "Enviando..."));
  for (const [n, linha] of linhas.entries()) {
    const dado = (nome) => (linha[nomes.indexOf(nome)] || "").trim();
    const letras = ["a", "b", "c", "d", "e"].filter((l) => dado(l));
    const { data, error } = await banco.rpc("importar_questao", { p: {
      area: dado("area"), disciplina: dado("disciplina"), assunto: dado("assunto"),
      dificuldade: dado("dificuldade").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
      enunciado: dado("enunciado"), opcoes: letras.map(dado), certa: letras.indexOf(dado("correta").toLowerCase()),
      fonte: dado("fonte"), autorizacao: dado("autorizacao") } });
    if (error) erros.push(`Linha ${n + 2}: ${error.message}`);
    else if (data) novas++;
    else repetidas++;
  }
  entradaArquivo.value = "";
  retorno.replaceChildren(criar("p", `${novas} enviadas para revisão, ${repetidas} repetidas, ${erros.length} com erro.`),
    ...erros.map((e) => criar("p", e)));
  mostrarFila();
};

async function mostrarFila() {
  const lista = conferir(await banco.rpc("fila_revisao"));
  const mudar = async (id, status) => {
    conferir(await banco.rpc("definir_status", { p_id: id, p_status: status }));
    mostrarFila();
  };
  fila.replaceChildren(...lista.map((q) => cartaoCom(
    criar("small", `${q.status === "revisao" ? "AGUARDANDO REVISÃO" : "Publicada"}. ${q.disciplina}. Fonte: ${q.fonte}`),
    criar("h2", q.enunciado),
    ...q.opcoes.map((o, i) => criar("p", `${"ABCDE"[i]}) ${o}${i === q.certa ? "  (correta)" : ""}`)),
    q.status === "revisao" ? botao("Aprovar e publicar", () => mudar(q.id, "publicada"))
      : botao("Retirar do ar", () => confirm("Retirar esta questão?") && mudar(q.id, "retirada")))));
}

caixa.append(cartaoCom(criar("h2", "Importar planilha CSV"), entradaArquivo, retorno), fila);

banco?.auth.onAuthStateChange((_evento, sessao) => {
  if (!sessao) return;
  setTimeout(async () => {
    const { data } = await banco.rpc("eh_admin");
    linkAdmin.hidden = !data;
    if (data) mostrarFila();
  });
});
