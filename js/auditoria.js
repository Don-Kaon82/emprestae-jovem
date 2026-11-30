
/* =========================================
   EMPRESTAÊ JOVEM
   Página de Auditoria
========================================= */

// Os registros serão carregados do Supabase
// durante a etapa de integração.
const auditoria = [];

// Usuário temporário para a demonstração visual.
const usuarioLogado = {
    nome: "Gestão Escolar",
    perfil: "Gestão"
};

document.addEventListener("DOMContentLoaded", () => {

    // Elementos da página.
    const elementos = {
        userName: document.getElementById("userName"),
        userRole: document.getElementById("userRole"),
        headerUserName: document.getElementById("headerUserName"),
        headerUserRole: document.getElementById("headerUserRole"),

        totalEvents: document.getElementById("totalEvents"),
        insertEvents: document.getElementById("insertEvents"),
        updateEvents: document.getElementById("updateEvents"),
        deleteEvents: document.getElementById("deleteEvents"),

        auditSearch: document.getElementById("auditSearch"),
        operationFilter: document.getElementById("operationFilter"),
        startDate: document.getElementById("startDate"),
        endDate: document.getElementById("endDate"),
        clearFilters: document.getElementById("clearFilters"),

        auditTableBody: document.getElementById("auditTableBody"),
        auditEmpty: document.getElementById("auditEmpty"),
        auditCount: document.getElementById("auditCount"),

        auditModal: document.getElementById("auditModal"),
        auditDetails: document.getElementById("auditDetails"),
        closeAuditModal: document.getElementById("closeAuditModal")
    };

    // Exibe os dados temporários do usuário.
    function carregarUsuario() {
        const primeiroNome = usuarioLogado.nome.split(" ")[0];

        elementos.userName.textContent = usuarioLogado.nome;
        elementos.userRole.textContent = usuarioLogado.perfil;

        elementos.headerUserName.textContent = primeiroNome;
        elementos.headerUserRole.textContent = usuarioLogado.perfil;
    }

    // Retorna as iniciais de um nome.
    function obterIniciais(nome) {
        return nome
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map(parte => parte.charAt(0).toUpperCase())
            .join("");
    }

    // Formata a data e o horário.
    function formatarData(data) {
        if (!data) return "Não informado";

        const dataValida = new Date(data);

        if (Number.isNaN(dataValida.getTime())) {
            return "Não informado";
        }

        return dataValida.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    // Traduz as operações para exibição.
    function traduzirOperacao(operacao) {
        const traducoes = {
            INSERT: "Inserção",
            UPDATE: "Atualização",
            DELETE: "Exclusão"
        };

        return traducoes[operacao] || operacao || "Não informado";
    }

    // Atualiza os indicadores.
    function atualizarIndicadores(registros) {
        elementos.totalEvents.textContent = registros.length;

        elementos.insertEvents.textContent =
            registros.filter(item => item.operacao === "INSERT").length;

        elementos.updateEvents.textContent =
            registros.filter(item => item.operacao === "UPDATE").length;

        elementos.deleteEvents.textContent =
            registros.filter(item => item.operacao === "DELETE").length;
    }

    // Abre o modal com os detalhes do evento.
    function abrirDetalhes(registro) {
        elementos.auditDetails.innerHTML = "";

        const detalhes = [
            ["Usuário", registro.usuario],
            ["Operação", traduzirOperacao(registro.operacao)],
            ["Tabela afetada", registro.tabela],
            ["Data e horário", formatarData(registro.data)],
            ["Descrição", registro.descricao]
        ];

        detalhes.forEach(([titulo, valor]) => {
            const item = document.createElement("div");
            item.className = "audit-detail-item";

            const label = document.createElement("span");
            label.textContent = titulo;

            const conteudo = document.createElement("p");
            conteudo.textContent = valor || "Não informado";

            item.append(label, conteudo);
            elementos.auditDetails.appendChild(item);
        });

        elementos.auditModal.classList.add("active");
    }

    // Fecha o modal.
    function fecharDetalhes() {
        elementos.auditModal.classList.remove("active");
    }

    // Renderiza os registros na tabela.
    function renderizarTabela(registros) {
        elementos.auditTableBody.innerHTML = "";

        elementos.auditEmpty.style.display =
            registros.length === 0 ? "flex" : "none";

        elementos.auditTableBody.style.display =
            registros.length === 0 ? "none" : "table-row-group";

        elementos.auditCount.textContent =
            `${registros.length} ${registros.length === 1 ? "registro encontrado" : "registros encontrados"}`;

        registros.forEach(registro => {
            const linha = document.createElement("tr");

            const usuario = document.createElement("td");

            const usuarioContainer = document.createElement("div");
            usuarioContainer.className = "audit-user";

            const avatar = document.createElement("div");
            avatar.className = "audit-avatar";
            avatar.textContent = obterIniciais(registro.usuario || "Sistema");

            const nome = document.createElement("strong");
            nome.textContent = registro.usuario || "Sistema";

            usuarioContainer.append(avatar, nome);
            usuario.appendChild(usuarioContainer);

            const operacao = document.createElement("td");

            const etiqueta = document.createElement("span");
            etiqueta.className = "operation-tag";

            const classes = {
                INSERT: "operation-insert",
                UPDATE: "operation-update",
                DELETE: "operation-delete"
            };

            etiqueta.classList.add(
                classes[registro.operacao] || "operation-update"
            );

            etiqueta.textContent = traduzirOperacao(registro.operacao);
            operacao.appendChild(etiqueta);

            const tabela = document.createElement("td");
            tabela.textContent = registro.tabela || "Não informado";

            const data = document.createElement("td");
            data.textContent = formatarData(registro.data);

            const detalhes = document.createElement("td");

            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "details-button";
            botao.textContent = "Visualizar";

            botao.addEventListener("click", () => {
                abrirDetalhes(registro);
            });

            detalhes.appendChild(botao);

            linha.append(usuario, operacao, tabela, data, detalhes);
            elementos.auditTableBody.appendChild(linha);
        });
    }

    // Aplica os filtros selecionados.
    function aplicarFiltros() {
        const pesquisa = elementos.auditSearch.value
            .trim()
            .toLowerCase();

        const operacao = elementos.operationFilter.value;
        const dataInicial = elementos.startDate.value;
        const dataFinal = elementos.endDate.value;

        const filtrados = auditoria.filter(registro => {

            const textoPesquisa = [
                registro.usuario,
                registro.operacao,
                registro.tabela,
                registro.descricao
            ].join(" ").toLowerCase();

            const correspondePesquisa =
                textoPesquisa.includes(pesquisa);

            const correspondeOperacao =
                !operacao || registro.operacao === operacao;

            const dataRegistro = registro.data
                ? new Date(registro.data)
                : null;

            const correspondeDataInicial =
                !dataInicial ||
                (dataRegistro && dataRegistro >= new Date(`${dataInicial}T00:00:00`));

            const correspondeDataFinal =
                !dataFinal ||
                (dataRegistro && dataRegistro <= new Date(`${dataFinal}T23:59:59`));

            return (
                correspondePesquisa &&
                correspondeOperacao &&
                correspondeDataInicial &&
                correspondeDataFinal
            );
        });

        atualizarIndicadores(filtrados);
        renderizarTabela(filtrados);
    }

    // Limpa os filtros.
    function limparFiltros() {
        elementos.auditSearch.value = "";
        elementos.operationFilter.value = "";
        elementos.startDate.value = "";
        elementos.endDate.value = "";

        aplicarFiltros();
    }

    // Eventos dos filtros.
    elementos.auditSearch.addEventListener("input", aplicarFiltros);
    elementos.operationFilter.addEventListener("change", aplicarFiltros);
    elementos.startDate.addEventListener("change", aplicarFiltros);
    elementos.endDate.addEventListener("change", aplicarFiltros);

    elementos.clearFilters.addEventListener("click", limparFiltros);

    // Eventos do modal.
    elementos.closeAuditModal.addEventListener("click", fecharDetalhes);

    elementos.auditModal.addEventListener("click", evento => {
        if (evento.target === elementos.auditModal) {
            fecharDetalhes();
        }
    });

    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape") {
            fecharDetalhes();
        }
    });

    // Inicialização.
    carregarUsuario();
    atualizarIndicadores(auditoria);
    renderizarTabela(auditoria);

});