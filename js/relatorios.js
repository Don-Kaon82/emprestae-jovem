
/* =========================================
   EMPRESTAÊ JOVEM
   Central de relatórios
========================================= */

const Relatorios = {

    // Categoria selecionada.
    categoriaAtual: "geral",

    // Dados recebidos do Supabase.
    dadosOriginais: [],

    // Dados após aplicação dos filtros.
    dadosFiltrados: [],

    // Configuração dos relatórios.
    configuracoes: {

        geral: {
            titulo: "Relatório geral",
            descricao: "Resumo consolidado das informações do sistema.",
            view: "vw_gestao_resumo"
        },

        equipamentos: {
            titulo: "Relatório de equipamentos",
            descricao: "Inventário e situação dos equipamentos.",
            view: "vw_gestao_equipamentos"
        },

        emprestimos: {
            titulo: "Relatório de empréstimos",
            descricao: "Histórico de empréstimos e devoluções.",
            view: "vw_gestao_emprestimos"
        },

        defeitos: {
            titulo: "Relatório de defeitos",
            descricao: "Ocorrências e acompanhamento da manutenção.",
            view: "vw_suporte_defeitos"
        },

        usuarios: {
            titulo: "Relatório de usuários",
            descricao: "Usuários e perfis cadastrados.",
            view: "vw_gestao_usuarios"
        },

        auditoria: {
            titulo: "Relatório de auditoria",
            descricao: "Histórico de operações realizadas no sistema.",
            view: "vw_gestao_auditoria"
        }

    },

    // Inicializa a página.
    async iniciar() {

        this.elementos = {

            nomeUsuario: document.getElementById("sidebarUserName"),

            inicio: document.getElementById("filterStartDate"),
            fim: document.getElementById("filterEndDate"),
            pesquisa: document.getElementById("filterSearch"),
            status: document.getElementById("filterStatus"),

            total: document.getElementById("totalRecords"),
            categoria: document.getElementById("currentCategory"),
            dataGeracao: document.getElementById("generatedDate"),

            titulo: document.getElementById("previewTitle"),
            descricao: document.getElementById("previewDescription"),

            mensagem: document.getElementById("reportMessage"),

            cabecalho: document.getElementById("reportTableHead"),
            corpo: document.getElementById("reportTableBody"),

            rodape: document.getElementById("tableFooter")

        };

        this.configurarEventos();

        await this.verificarAcesso();

    },

    // Verifica a sessão e o perfil do usuário.
    async verificarAcesso() {

        try {

            if (typeof Auth === "undefined") {
                throw new Error("O módulo de autenticação não foi carregado.");
            }

            const sessao = await Auth.verificarSessao();

            if (!sessao || !sessao.usuario || !sessao.perfil) {
                window.location.href = "../index.html";
                return;
            }

            const perfil = sessao.perfil;

            const perfis = Array.isArray(perfil.perfis)
                ? perfil.perfis
                : [perfil.perfis || perfil.perfil].filter(Boolean);

            const ehGestao = perfis.some(item =>
                String(item).toLowerCase().includes("gestão") ||
                String(item).toLowerCase().includes("gestao")
            );

            if (!ehGestao) {

                alert("Esta página está disponível somente para a Gestão Escolar.");

                window.location.href = "dashboard.html";

                return;

            }

            this.usuarioAtual = perfil;

            this.elementos.nomeUsuario.textContent =
                perfil.nome_completo || "Gestão Escolar";

            await this.gerarRelatorio();

        } catch (erro) {

            console.error("Erro ao verificar acesso:", erro);

            this.mostrarMensagem(
                "Não foi possível verificar seu acesso. Confira a autenticação.",
                "error"
            );

        }

    },

    // Eventos da página.
    configurarEventos() {

        document.querySelectorAll("[data-report]").forEach(botao => {

            botao.addEventListener("click", async () => {

                document.querySelectorAll("[data-report]").forEach(item => {
                    item.classList.remove("active");
                });

                botao.classList.add("active");

                this.categoriaAtual = botao.dataset.report;

                await this.gerarRelatorio();

            });

        });

        document.getElementById("btnGenerateReport")
            .addEventListener("click", () => this.gerarRelatorio());

        document.getElementById("btnClearFilters")
            .addEventListener("click", () => this.limparFiltros());

        document.getElementById("btnPrint")
            .addEventListener("click", () => this.imprimir());

        document.getElementById("btnWord")
            .addEventListener("click", () => this.exportarWord());

        document.getElementById("btnExcel")
            .addEventListener("click", () => this.exportarExcel());

        document.getElementById("btnCSV")
            .addEventListener("click", () => this.exportarCSV());

        document.getElementById("btnLogout")
            .addEventListener("click", () => this.sair());

    },

    // Consulta a view selecionada.
    async buscarDados() {

        const configuracao = this.configuracoes[this.categoriaAtual];

        if (!configuracao) {
            throw new Error("Categoria de relatório inválida.");
        }

        if (typeof supabaseClient === "undefined") {
            throw new Error("A conexão com o Supabase não foi encontrada.");
        }

        const { data, error } = await supabaseClient
            .from(configuracao.view)
            .select("*");

        if (error) {
            throw error;
        }

        return data || [];

    },

    // Gera o relatório selecionado.
    async gerarRelatorio() {

        this.mostrarMensagem("Consultando informações no banco de dados...");

        this.elementos.corpo.innerHTML = `
            <tr>
                <td colspan="20" class="empty-state">
                    Carregando informações...
                </td>
            </tr>
        `;

        this.desativarExportacoes(true);

        try {

            const configuracao = this.configuracoes[this.categoriaAtual];

            this.dadosOriginais = await this.buscarDados();

            this.aplicarFiltros();

            this.elementos.titulo.textContent =
                `Prévia: ${configuracao.titulo}`;

            this.elementos.descricao.textContent =
                configuracao.descricao;

            this.elementos.categoria.textContent =
                configuracao.titulo.replace("Relatório de ", "");

            this.elementos.dataGeracao.textContent =
                new Date().toLocaleDateString("pt-BR");

            this.renderizarTabela();

            this.mostrarMensagem(
                "Relatório gerado com sucesso.",
                "success"
            );

            this.desativarExportacoes(this.dadosFiltrados.length === 0);

        } catch (erro) {

            console.error("Erro ao gerar relatório:", erro);

            this.elementos.corpo.innerHTML = `
                <tr>
                    <td colspan="20" class="empty-state">
                        Não foi possível carregar os dados.
                    </td>
                </tr>
            `;

            this.mostrarMensagem(
                `Erro ao consultar o relatório: ${erro.message || "Verifique a view e as permissões do Supabase."}`,
                "error"
            );

            this.elementos.total.textContent = "0";
            this.elementos.rodape.textContent = "Consulta não concluída.";

        }

    },

    // Aplica os filtros na consulta.
    aplicarFiltros() {

        const inicio = this.elementos.inicio.value;
        const fim = this.elementos.fim.value;
        const pesquisa = this.elementos.pesquisa.value.trim().toLowerCase();
        const status = this.elementos.status.value.toLowerCase();

        const camposData = [
            "data_retirada",
            "data_devolucao",
            "data_defeito",
            "data_conserto",
            "data_acao",
            "created_at",
            "data_cadastro"
        ];

        this.dadosFiltrados = this.dadosOriginais.filter(registro => {

            const valores = Object.values(registro);

            const correspondePesquisa = !pesquisa ||
                valores.some(valor =>
                    String(valor ?? "").toLowerCase().includes(pesquisa)
                );

            const valorStatus = Object.entries(registro).find(([chave]) =>
                chave.toLowerCase() === "status"
            )?.[1];

            const correspondeStatus = !status ||
                String(valorStatus ?? "").toLowerCase() === status;

            const campoData = camposData.find(campo => registro[campo]);

            let correspondeData = true;

            if (inicio || fim) {

                if (!campoData) {

                    correspondeData = false;

                } else {

                    const dataRegistro = new Date(registro[campoData]);

                    if (Number.isNaN(dataRegistro.getTime())) {

                        correspondeData = false;

                    } else {

                        const dataISO = dataRegistro.toISOString().slice(0, 10);

                        if (inicio && dataISO < inicio) {
                            correspondeData = false;
                        }

                        if (fim && dataISO > fim) {
                            correspondeData = false;
                        }

                    }

                }

            }

            return correspondePesquisa &&
                correspondeStatus &&
                correspondeData;

        });

    },

    // Constrói os cabeçalhos da tabela.
    renderizarTabela() {

        const dados = this.dadosFiltrados;

        this.elementos.total.textContent = dados.length;

        if (!dados.length) {

            this.elementos.cabecalho.innerHTML = `
                <th>Resultado</th>
            `;

            this.elementos.corpo.innerHTML = `
                <tr>
                    <td class="empty-state">
                        Nenhum registro encontrado com os filtros selecionados.
                    </td>
                </tr>
            `;

            this.elementos.rodape.textContent =
                "Nenhum registro encontrado.";

            return;

        }

        const colunas = Object.keys(dados[0]);

        this.elementos.cabecalho.innerHTML = colunas
            .map(coluna => `<th>${this.formatarTexto(coluna)}</th>`)
            .join("");

        this.elementos.corpo.innerHTML = dados.map(registro => {

            return `
                <tr>
                    ${colunas.map(coluna => `
                        <td>${this.escaparHTML(
                            this.formatarValor(registro[coluna])
                        )}</td>
                    `).join("")}
                </tr>
            `;

        }).join("");

        this.elementos.rodape.textContent =
            `${dados.length} registro(s) encontrado(s).`;

    },

    // Formata os nomes das colunas.
    formatarTexto(texto) {

        return String(texto)
            .replace(/_/g, " ")
            .replace(/\b\w/g, letra => letra.toUpperCase());

    },

    // Formata os valores.
    formatarValor(valor) {

        if (valor === null || valor === undefined || valor === "") {
            return "—";
        }

        if (typeof valor === "boolean") {
            return valor ? "Sim" : "Não";
        }

        if (typeof valor === "object") {
            return JSON.stringify(valor);
        }

        if (
            typeof valor === "string" &&
            /^\d{4}-\d{2}-\d{2}T/.test(valor)
        ) {

            const data = new Date(valor);

            if (!Number.isNaN(data.getTime())) {
                return data.toLocaleString("pt-BR");
            }

        }

        return String(valor);

    },

    // Evita inserir HTML vindo do banco na tabela.
    escaparHTML(valor) {

        return String(valor)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    },

    // Exibe mensagens para o usuário.
    mostrarMensagem(texto, tipo = "") {

        this.elementos.mensagem.textContent = texto;

        this.elementos.mensagem.className = "report-message";

        if (tipo) {
            this.elementos.mensagem.classList.add(tipo);
        }

    },

    // Ativa ou desativa os botões de exportação.
    desativarExportacoes(desativar) {

        [
            "btnPrint",
            "btnWord",
            "btnExcel",
            "btnCSV"
        ].forEach(id => {

            document.getElementById(id).disabled = desativar;

        });

    },

    // Limpa os filtros.
    async limparFiltros() {

        this.elementos.inicio.value = "";
        this.elementos.fim.value = "";
        this.elementos.pesquisa.value = "";
        this.elementos.status.value = "";

        await this.gerarRelatorio();

    },

    // Prepara os dados para exportação.
    prepararDadosExportacao() {

        return this.dadosFiltrados.map(registro => {

            const novoRegistro = {};

            Object.entries(registro).forEach(([chave, valor]) => {

                novoRegistro[this.formatarTexto(chave)] =
                    this.formatarValor(valor);

            });

            return novoRegistro;

        });

    },

    // Nome do arquivo.
    nomeArquivo() {

        const categoria = this.categoriaAtual;

        const data = new Date().toISOString().slice(0, 10);

        return `emprestae-relatorio-${categoria}-${data}`;

    },

    // Imprime ou salva como PDF.
    imprimir() {

        if (!this.dadosFiltrados.length) return;

        window.print();

    },

    // Exporta para Excel.
    exportarExcel() {

        if (!this.dadosFiltrados.length) return;

        if (typeof XLSX === "undefined") {

            this.mostrarMensagem(
                "A biblioteca de Excel não foi carregada.",
                "error"
            );

            return;

        }

        const dados = this.prepararDadosExportacao();

        const planilha = XLSX.utils.json_to_sheet(dados);

        const livro = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            livro,
            planilha,
            "Relatório"
        );

        XLSX.writeFile(
            livro,
            `${this.nomeArquivo()}.xlsx`
        );

        this.mostrarMensagem(
            "Arquivo Excel exportado.",
            "success"
        );

    },

    // Exporta para CSV.
    exportarCSV() {

        if (!this.dadosFiltrados.length) return;

        const dados = this.prepararDadosExportacao();

        const colunas = Object.keys(dados[0]);

        const linhas = [
            colunas,
            ...dados.map(registro =>
                colunas.map(coluna => registro[coluna] ?? "")
            )
        ];

        const csv = linhas.map(linha =>

            linha.map(valor =>
                `"${String(valor).replace(/"/g, '""')}"`
            ).join(";")

        ).join("\r\n");

        this.baixarArquivo(
            "\uFEFF" + csv,
            `${this.nomeArquivo()}.csv`,
            "text/csv;charset=utf-8;"
        );

        this.mostrarMensagem(
            "Arquivo CSV exportado.",
            "success"
        );

    },

    // Exporta um documento compatível com Microsoft Word.
    exportarWord() {

        if (!this.dadosFiltrados.length) return;

        const titulo = this.configuracoes[this.categoriaAtual].titulo;

        const dados = this.prepararDadosExportacao();

        const colunas = Object.keys(dados[0]);

        const tabela = `
            <table>
                <thead>
                    <tr>
                        ${colunas.map(coluna =>
                            `<th>${this.escaparHTML(coluna)}</th>`
                        ).join("")}
                    </tr>
                </thead>

                <tbody>
                    ${dados.map(registro => `
                        <tr>
                            ${colunas.map(coluna =>
                                `<td>${this.escaparHTML(registro[coluna])}</td>`
                            ).join("")}
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `;

        const documento = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">

                <style>
                    body {
                        font-family: Arial, sans-serif;
                        color: #26374a;
                    }

                    h1 {
                        color: #10243d;
                        font-size: 22px;
                    }

                    p {
                        font-size: 11px;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 20px;
                    }

                    th, td {
                        border: 1px solid #cccccc;
                        padding: 8px;
                        font-size: 10px;
                        text-align: left;
                    }

                    th {
                        background: #eaf3fb;
                    }
                </style>
            </head>

            <body>

                <h1>Emprestaê Jovem</h1>

                <h2>${this.escaparHTML(titulo)}</h2>

                <p>
                    Gerado em:
                    ${new Date().toLocaleString("pt-BR")}
                </p>

                <p>
                    Total de registros: ${dados.length}
                </p>

                ${tabela}

            </body>
            </html>
        `;

        this.baixarArquivo(
            "\uFEFF" + documento,
            `${this.nomeArquivo()}.doc`,
            "application/msword;charset=utf-8;"
        );

        this.mostrarMensagem(
            "Documento Word exportado.",
            "success"
        );

    },

    // Cria e baixa arquivos.
    baixarArquivo(conteudo, nome, tipo) {

        const arquivo = new Blob(
            [conteudo],
            { type: tipo }
        );

        const url = URL.createObjectURL(arquivo);

        const link = document.createElement("a");

        link.href = url;
        link.download = nome;

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

    },

    // Encerra a sessão.
    async sair() {

        if (!confirm("Deseja realmente sair do sistema?")) {
            return;
        }

        try {

            await Auth.logout();

            window.location.href = "../index.html";

        } catch (erro) {

            console.error("Erro ao sair:", erro);

            alert("Não foi possível encerrar a sessão.");

        }

    }

};

// Inicialização.
document.addEventListener("DOMContentLoaded", () => {

    Relatorios.iniciar();

});
