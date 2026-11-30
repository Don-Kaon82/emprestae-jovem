
/* =========================================
   EMPRESTAÊ JOVEM
   Gerenciamento de defeitos
========================================= */

// Dados temporários.
// A integração com o Supabase será feita posteriormente.
const defeitos = [];

const usuario = {
    nome: "Gestão Escolar",
    perfil: "Gestão"
};

document.addEventListener("DOMContentLoaded", () => {

    const elementos = {
        total: document.getElementById("totalDefects"),
        pendentes: document.getElementById("pendingDefects"),
        afetados: document.getElementById("affectedEquipment"),
        resolvidos: document.getElementById("resolvedDefects"),
        tabela: document.getElementById("defectTableBody"),
        busca: document.getElementById("defectSearch"),
        filtroTipo: document.getElementById("defectTypeFilter"),
        filtroSituacao: document.getElementById("defectStatusFilter"),
        contador: document.getElementById("defectCount"),
        rodape: document.getElementById("tableFooterText"),
        vazio: document.getElementById("defectsEmpty"),
        modal: document.getElementById("defectModal"),
        modalConteudo: document.getElementById("defectModalContent"),
        fecharModal: document.getElementById("closeDefectModal")
    };

    // Identificação do usuário.
    const primeiroNome = usuario.nome.split(" ")[0];

    const identificacoes = {
        userName: usuario.nome,
        userRole: usuario.perfil,
        headerUserName: usuario.nome,
        headerUserRole: usuario.perfil
    };

    Object.entries(identificacoes).forEach(([id, valor]) => {
        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = valor;
        }
    });

    // Atualiza os indicadores.
    function atualizarIndicadores(lista) {

        const pendentes = lista.filter(
            defeito => defeito.situacao === "Pendente"
        );

        const resolvidos = lista.filter(
            defeito => defeito.situacao === "Resolvido"
        );

        const equipamentos = new Set(
            lista.map(defeito => defeito.etiqueta)
        );

        elementos.total.textContent = lista.length;
        elementos.pendentes.textContent = pendentes.length;
        elementos.afetados.textContent = equipamentos.size;
        elementos.resolvidos.textContent = resolvidos.length;
    }

    // Cria uma linha da tabela.
    function criarLinha(defeito) {

        const linha = document.createElement("tr");

        const professor = document.createElement("td");
        professor.textContent = defeito.professor;

        const equipamento = document.createElement("td");
        equipamento.textContent = defeito.equipamento;

        const etiqueta = document.createElement("td");
        etiqueta.textContent = defeito.etiqueta;

        const tipo = document.createElement("td");
        const tipoEtiqueta = document.createElement("span");

        tipoEtiqueta.className = "defect-type";
        tipoEtiqueta.textContent = defeito.tipo;
        tipo.appendChild(tipoEtiqueta);

        const data = document.createElement("td");
        data.textContent = defeito.data;

        const situacao = document.createElement("td");
        const status = document.createElement("span");

        status.className = defeito.situacao === "Resolvido"
            ? "defect-status resolved"
            : "defect-status pending";

        status.textContent = defeito.situacao;
        situacao.appendChild(status);

        const acoes = document.createElement("td");
        const botao = document.createElement("button");

        botao.type = "button";
        botao.className = "view-defect-button";
        botao.textContent = "Detalhes";

        botao.addEventListener("click", () => {
            abrirDetalhes(defeito);
        });

        acoes.appendChild(botao);

        linha.append(
            professor,
            equipamento,
            etiqueta,
            tipo,
            data,
            situacao,
            acoes
        );

        return linha;
    }

    // Exibe os detalhes da ocorrência.
    function abrirDetalhes(defeito) {

        const campos = [
            ["Professor responsável", defeito.professor],
            ["Equipamento", defeito.equipamento],
            ["Número da etiqueta", defeito.etiqueta],
            ["Tipo de defeito", defeito.tipo],
            ["Data do registro", defeito.data],
            ["Situação", defeito.situacao],
            ["Descrição", defeito.descricao || "Sem descrição informada."]
        ];

        elementos.modalConteudo.replaceChildren();

        campos.forEach(([titulo, valor]) => {

            const item = document.createElement("div");
            item.className = "detail-item";

            const rotulo = document.createElement("span");
            rotulo.textContent = titulo;

            const conteudo = document.createElement("p");
            conteudo.textContent = valor;

            item.append(rotulo, conteudo);
            elementos.modalConteudo.appendChild(item);

        });

        elementos.modal.classList.add("open");
        elementos.modal.setAttribute("aria-hidden", "false");
    }

    // Fecha o modal.
    function fecharDetalhes() {

        elementos.modal.classList.remove("open");
        elementos.modal.setAttribute("aria-hidden", "true");
    }

    // Aplica os filtros.
    function filtrarDefeitos() {

        const termo = elementos.busca.value
            .trim()
            .toLowerCase();

        const tipoSelecionado = elementos.filtroTipo.value;
        const situacaoSelecionada = elementos.filtroSituacao.value;

        const filtrados = defeitos.filter(defeito => {

            const correspondeBusca =
                defeito.professor.toLowerCase().includes(termo) ||
                defeito.equipamento.toLowerCase().includes(termo) ||
                defeito.etiqueta.toLowerCase().includes(termo);

            const correspondeTipo =
                !tipoSelecionado || defeito.tipo === tipoSelecionado;

            const correspondeSituacao =
                !situacaoSelecionada ||
                defeito.situacao === situacaoSelecionada;

            return correspondeBusca &&
                correspondeTipo &&
                correspondeSituacao;
        });

        renderizarTabela(filtrados);
    }

    // Renderiza a tabela.
    function renderizarTabela(lista) {

        elementos.tabela.replaceChildren();

        lista.forEach(defeito => {
            elementos.tabela.appendChild(criarLinha(defeito));
        });

        const possuiRegistros = lista.length > 0;

        elementos.vazio.classList.toggle("visible", !possuiRegistros);

        elementos.contador.textContent = possuiRegistros
            ? `${lista.length} ocorrência(s) encontrada(s)`
            : "Nenhuma ocorrência encontrada";

        elementos.rodape.textContent =
            `${lista.length} ocorrência(s)`;

        atualizarIndicadores(defeitos);
    }

    // Eventos dos filtros.
    elementos.busca.addEventListener("input", filtrarDefeitos);
    elementos.filtroTipo.addEventListener("change", filtrarDefeitos);
    elementos.filtroSituacao.addEventListener("change", filtrarDefeitos);

    // Eventos do modal.
    elementos.fecharModal.addEventListener("click", fecharDetalhes);

    elementos.modal.addEventListener("click", evento => {

        if (evento.target === elementos.modal) {
            fecharDetalhes();
        }
    });

    document.addEventListener("keydown", evento => {

        if (evento.key === "Escape") {
            fecharDetalhes();
        }
    });

    // Estado inicial.
    renderizarTabela(defeitos);

});
