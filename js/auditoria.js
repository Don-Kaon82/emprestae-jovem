
/* =========================================
   EMPRESTAÊ JOVEM
   Página de Auditoria
   Integração com Supabase
   Acesso exclusivo da Gestão
========================================= */

const Auditoria = {

    registros: [],
    usuario: null,
    elementos: {},

    /* =====================================
       INICIALIZAÇÃO
    ===================================== */

    async iniciar() {

        this.mapearElementos();
        this.configurarEventos();

        try {

            const sessao = await Auth.verificarSessao();

            if (!sessao) {
                window.location.href = "../index.html";
                return;
            }

            const usuarioAuth = sessao.usuario;
            const perfil = sessao.perfil;

            if (!usuarioAuth || !perfil || !perfil.ativo) {
                window.location.href = "../index.html";
                return;
            }

            const perfis = Array.isArray(perfil.perfis)
                ? perfil.perfis.map(p =>
                    typeof p === "string"
                        ? p
                        : p.nome_perfil
                )
                : [];

            if (!perfis.includes("Gestão")) {
                window.location.href = "dashboard.html";
                return;
            }

            this.usuario = perfil;

            this.atualizarUsuarioLogado();

            await this.carregarRegistros();

        } catch (erro) {

            console.error("Erro ao inicializar Auditoria:", erro);

            this.exibirErro(
                "Não foi possível inicializar a página de auditoria."
            );
        }
    },


    /* =====================================
       MAPEAMENTO DOS ELEMENTOS
    ===================================== */

    mapearElementos() {

        this.elementos = {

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
            closeAuditModal: document.getElementById("closeAuditModal"),
            auditModalContent: document.getElementById("auditModalContent"),

            userName: document.getElementById("userName"),
            userRole: document.getElementById("userRole"),
            headerUserName: document.getElementById("headerUserName"),
            headerUserRole: document.getElementById("headerUserRole")
        };
    },


    /* =====================================
       EVENTOS
    ===================================== */

    configurarEventos() {

        this.elementos.auditSearch?.addEventListener("input", () => {
            this.aplicarFiltros();
        });

        this.elementos.operationFilter?.addEventListener("change", () => {
            this.aplicarFiltros();
        });

        this.elementos.startDate?.addEventListener("change", () => {
            this.aplicarFiltros();
        });

        this.elementos.endDate?.addEventListener("change", () => {
            this.aplicarFiltros();
        });

        this.elementos.clearFilters?.addEventListener("click", () => {
            this.limparFiltros();
        });

        this.elementos.closeAuditModal?.addEventListener("click", () => {
            this.fecharModal();
        });

        this.elementos.auditModal?.addEventListener("click", evento => {

            if (evento.target === this.elementos.auditModal) {
                this.fecharModal();
            }
        });

        document.addEventListener("keydown", evento => {

            if (evento.key === "Escape") {
                this.fecharModal();
            }
        });
    },


    /* =====================================
       USUÁRIO LOGADO
    ===================================== */

    atualizarUsuarioLogado() {

        const nome = this.usuario?.nome_completo || "Gestão Escolar";
        const perfil = "Gestão";

        if (this.elementos.userName) {
            this.elementos.userName.textContent = nome;
        }

        if (this.elementos.userRole) {
            this.elementos.userRole.textContent = perfil;
        }

        if (this.elementos.headerUserName) {
            this.elementos.headerUserName.textContent = nome;
        }

        if (this.elementos.headerUserRole) {
            this.elementos.headerUserRole.textContent = perfil;
        }
    },


    /* =====================================
       CARREGAR AUDITORIA
    ===================================== */

    async carregarRegistros() {

        this.exibirCarregamento();

        try {

            const { data, error } = await supabaseClient
                .from("vw_gestao_auditoria")
                .select("*")
                .order("data_acao", {
                    ascending: false
                });

            if (error) {
                throw error;
            }

            this.registros = data || [];

            this.atualizarIndicadores(this.registros);
            this.aplicarFiltros();

        } catch (erro) {

            console.error("Erro ao carregar registros:", erro);

            this.exibirErro(
                "Não foi possível carregar os registros de auditoria. Verifique sua conexão e as permissões do banco."
            );
        }
    },


    /* =====================================
       INDICADORES
    ===================================== */

    atualizarIndicadores(registros) {

        const total = registros.length;

        const insercoes = registros.filter(
            registro => this.identificarOperacao(registro.acao) === "INSERT"
        ).length;

        const atualizacoes = registros.filter(
            registro => this.identificarOperacao(registro.acao) === "UPDATE"
        ).length;

        const exclusoes = registros.filter(
            registro => this.identificarOperacao(registro.acao) === "DELETE"
        ).length;

        if (this.elementos.totalEvents) {
            this.elementos.totalEvents.textContent = total;
        }

        if (this.elementos.insertEvents) {
            this.elementos.insertEvents.textContent = insercoes;
        }

        if (this.elementos.updateEvents) {
            this.elementos.updateEvents.textContent = atualizacoes;
        }

        if (this.elementos.deleteEvents) {
            this.elementos.deleteEvents.textContent = exclusoes;
        }
    },


    /* =====================================
       IDENTIFICAR OPERAÇÃO
    ===================================== */

    identificarOperacao(acao) {

        const texto = String(acao || "").trim().toUpperCase();

        if (
            texto.includes("INSERT") ||
            texto.includes("INSER") ||
            texto.includes("CRI")
        ) {
            return "INSERT";
        }

        if (
            texto.includes("UPDATE") ||
            texto.includes("ATUALIZ")
        ) {
            return "UPDATE";
        }

        if (
            texto.includes("DELETE") ||
            texto.includes("EXCLU") ||
            texto.includes("REMOV")
        ) {
            return "DELETE";
        }

        return texto || "OUTRO";
    },


    /* =====================================
       FILTROS
    ===================================== */

    aplicarFiltros() {

        const pesquisa = (
            this.elementos.auditSearch?.value || ""
        ).trim().toLowerCase();

        const operacao =
            this.elementos.operationFilter?.value || "";

        const dataInicial =
            this.elementos.startDate?.value || "";

        const dataFinal =
            this.elementos.endDate?.value || "";

        const filtrados = this.registros.filter(registro => {

            const nome = registro.nome_completo || "";
            const tabela = registro.tabela_afetada || "";
            const acao = registro.acao || "";
            const id = registro.registro_id ?? "";

            const detalhes = this.formatarDetalhes(registro.detalhes);

            const idAuditoria = registro.id_auditoria ?? "";

            const textoPesquisa = [
                nome,
                tabela,
                acao,
                id,
                idAuditoria,
                detalhes
            ].join(" ").toLowerCase();

            const correspondePesquisa =
                !pesquisa || textoPesquisa.includes(pesquisa);

            const operacaoRegistro =
                this.identificarOperacao(registro.acao);

            const correspondeOperacao =
                !operacao || operacaoRegistro === operacao;

            const dataRegistro = registro.data_acao
                ? new Date(registro.data_acao)
                : null;

            let correspondeDataInicial = true;
            let correspondeDataFinal = true;

            if (dataInicial && dataRegistro) {

                const inicio = new Date(`${dataInicial}T00:00:00`);

                correspondeDataInicial = dataRegistro >= inicio;
            }

            if (dataFinal && dataRegistro) {

                const fim = new Date(`${dataFinal}T23:59:59.999`);

                correspondeDataFinal = dataRegistro <= fim;
            }

            return (
                correspondePesquisa &&
                correspondeOperacao &&
                correspondeDataInicial &&
                correspondeDataFinal
            );
        });

        this.renderizarTabela(filtrados);
    },


    /* =====================================
       RENDERIZAR TABELA
       Agora são exatamente 5 células,
       correspondentes aos 5 cabeçalhos.
       O ID fica junto ao usuário.
    ===================================== */

    renderizarTabela(registros) {

        const tbody = this.elementos.auditTableBody;

        if (!tbody) return;

        tbody.innerHTML = "";

        if (this.elementos.auditEmpty) {
            this.elementos.auditEmpty.style.display =
                registros.length === 0 ? "flex" : "none";
        }

        if (registros.length === 0) {

            if (this.elementos.auditCount) {
                this.elementos.auditCount.textContent = "0 registros";
            }

            return;
        }

        registros.forEach(registro => {

            const tr = document.createElement("tr");

            const operacao =
                this.identificarOperacao(registro.acao);

            const classeOperacao = operacao.toLowerCase();

            const nome =
                registro.nome_completo || "Usuário não identificado";

            const data =
                this.formatarData(registro.data_acao);

            const tabela =
                registro.tabela_afetada || "Não informada";

            const idRegistro =
                registro.registro_id ?? "—";

            tr.innerHTML = `
                <!-- 1. Usuário e ID do registro -->
                <td>
                    <div class="audit-user">

                        <div class="audit-avatar">
                            ${this.escapeHTML(this.inicial(nome))}
                        </div>

                        <span>
                            ${this.escapeHTML(nome)}
                            <small> · ID: ${this.escapeHTML(String(idRegistro))}</small>
                        </span>

                    </div>
                </td>

                <!-- 2. Operação -->
                <td>
                    <span class="operation-tag operation-${this.escapeHTML(classeOperacao)}">
                        ${this.escapeHTML(operacao)}
                    </span>
                </td>

                <!-- 3. Tabela -->
                <td>
                    ${this.escapeHTML(tabela)}
                </td>

                <!-- 4. Data e horário -->
                <td>
                    ${this.escapeHTML(data)}
                </td>

                <!-- 5. Detalhes -->
                <td>
                    <button
                        class="view-details-btn"
                        type="button"
                    >
                        Detalhes
                    </button>
                </td>
            `;

            const botao = tr.querySelector(".view-details-btn");

            botao?.addEventListener("click", () => {
                this.abrirDetalhes(registro);
            });

            tbody.appendChild(tr);
        });

        if (this.elementos.auditCount) {

            this.elementos.auditCount.textContent =
                registros.length === 1
                    ? "1 registro"
                    : `${registros.length} registros`;
        }
    },


    /* =====================================
       MODAL DE DETALHES
    ===================================== */

    abrirDetalhes(registro) {

        const modal = this.elementos.auditModal;
        const detalhes = this.elementos.auditDetails;

        if (!modal || !detalhes) return;

        const nome =
            registro.nome_completo || "Usuário não identificado";

        const operacao =
            this.identificarOperacao(registro.acao);

        const data =
            this.formatarDataCompleta(registro.data_acao);

        const tabela =
            registro.tabela_afetada || "Não informada";

        const idRegistro =
            registro.registro_id ?? "Não informado";

        const idAuditoria =
            registro.id_auditoria ?? "Não informado";

        const idUsuario =
            registro.id_usuario || "Não informado";

        detalhes.innerHTML = `

            <div class="audit-detail-item">
                <span>Usuário responsável</span>
                <strong>${this.escapeHTML(nome)}</strong>
            </div>

            <div class="audit-detail-item">
                <span>Operação</span>
                <strong>${this.escapeHTML(operacao)}</strong>
            </div>

            <div class="audit-detail-item">
                <span>Tabela afetada</span>
                <strong>${this.escapeHTML(tabela)}</strong>
            </div>

            <div class="audit-detail-item">
                <span>ID do registro</span>
                <strong>${this.escapeHTML(String(idRegistro))}</strong>
            </div>

            <div class="audit-detail-item">
                <span>ID da auditoria</span>
                <strong>${this.escapeHTML(String(idAuditoria))}</strong>
            </div>

            <div class="audit-detail-item">
                <span>ID do usuário</span>
                <strong>${this.escapeHTML(String(idUsuario))}</strong>
            </div>

            <div class="audit-detail-item">
                <span>Data e horário</span>
                <strong>${this.escapeHTML(data)}</strong>
            </div>

            <div class="audit-detail-item">
                <span>Detalhes da alteração</span>

                <div class="audit-detail-description">
                    ${this.renderizarDetalhes(registro.detalhes)}
                </div>
            </div>
        `;

        modal.classList.add("active");

        modal.setAttribute("aria-hidden", "false");
    },


    /* =====================================
       FORMATAR DETALHES JSON
    ===================================== */

    renderizarDetalhes(valor) {

        if (valor === null || valor === undefined) {
            return "<p>Nenhum detalhe adicional registrado.</p>";
        }

        if (typeof valor === "string") {
            return `<p>${this.escapeHTML(valor)}</p>`;
        }

        if (typeof valor !== "object") {
            return `<p>${this.escapeHTML(String(valor))}</p>`;
        }

        const entradas = Object.entries(valor);

        if (entradas.length === 0) {
            return "<p>Nenhum detalhe adicional registrado.</p>";
        }

        return `
            <div class="audit-json-details">

                ${entradas.map(([chave, conteudo]) => {

                    let valorFormatado;

                    if (conteudo && typeof conteudo === "object") {

                        valorFormatado = JSON.stringify(
                            conteudo,
                            null,
                            2
                        );

                    } else {

                        valorFormatado = String(
                            conteudo ?? "Não informado"
                        );
                    }

                    return `
                        <div class="audit-json-item">

                            <span>
                                ${this.escapeHTML(chave)}
                            </span>

                            <pre>${this.escapeHTML(valorFormatado)}</pre>

                        </div>
                    `;
                }).join("")}

            </div>
        `;
    },


    /* =====================================
       CONVERTER DETALHES PARA PESQUISA
    ===================================== */

    formatarDetalhes(valor) {

        if (valor === null || valor === undefined) {
            return "";
        }

        if (typeof valor === "string") {
            return valor;
        }

        try {

            return JSON.stringify(valor, null, 2);

        } catch {

            return String(valor);
        }
    },


    /* =====================================
       FECHAR MODAL
    ===================================== */

    fecharModal() {

        const modal = this.elementos.auditModal;

        if (!modal) return;

        modal.classList.remove("active");

        modal.setAttribute("aria-hidden", "true");
    },


    /* =====================================
       LIMPAR FILTROS
    ===================================== */

    limparFiltros() {

        if (this.elementos.auditSearch) {
            this.elementos.auditSearch.value = "";
        }

        if (this.elementos.operationFilter) {
            this.elementos.operationFilter.value = "";
        }

        if (this.elementos.startDate) {
            this.elementos.startDate.value = "";
        }

        if (this.elementos.endDate) {
            this.elementos.endDate.value = "";
        }

        this.aplicarFiltros();
    },


    /* =====================================
       DATA E HORÁRIO
    ===================================== */

    formatarData(valor) {

        if (!valor) return "Não informada";

        const data = new Date(valor);

        if (isNaN(data.getTime())) {
            return "Data inválida";
        }

        return data.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    },


    formatarDataCompleta(valor) {

        if (!valor) return "Não informada";

        const data = new Date(valor);

        if (isNaN(data.getTime())) {
            return "Data inválida";
        }

        return data.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
    },


    /* =====================================
       INICIAL DO NOME
    ===================================== */

    inicial(nome) {

        return String(nome || "?")
            .trim()
            .charAt(0)
            .toUpperCase();
    },


    /* =====================================
       ESCAPAR HTML
    ===================================== */

    escapeHTML(valor) {

        return String(valor ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    },


    /* =====================================
       ESTADOS DA PÁGINA
    ===================================== */

    exibirCarregamento() {

        const tbody = this.elementos.auditTableBody;

        if (!tbody) return;

        tbody.innerHTML = `
            <tr>
                <td colspan="5">
                    <div class="audit-loading">
                        Carregando registros de auditoria...
                    </div>
                </td>
            </tr>
        `;

        if (this.elementos.auditEmpty) {
            this.elementos.auditEmpty.style.display = "none";
        }
    },


    exibirErro(mensagem) {

        const tbody = this.elementos.auditTableBody;

        if (tbody) {

            tbody.innerHTML = `
                <tr>
                    <td colspan="5">
                        <div class="audit-loading">
                            ${this.escapeHTML(mensagem)}
                        </div>
                    </td>
                </tr>
            `;
        }

        if (this.elementos.auditCount) {
            this.elementos.auditCount.textContent = "Erro ao carregar";
        }
    }

};


/* =========================================
   INICIAR PÁGINA
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    Auditoria.iniciar();
});
