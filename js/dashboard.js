
/* =========================================
   EMPRESTAÊ JOVEM
   Dashboard - Sessão e dados do sistema
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    const elementos = {
        userName: document.getElementById("userName"),
        userRole: document.getElementById("userRole"),
        headerUserName: document.getElementById("headerUserName"),
        headerUserRole: document.getElementById("headerUserRole"),
        welcomeName: document.getElementById("welcomeName"),

        total: document.getElementById("totalEquipamentos"),
        disponiveis: document.getElementById("equipamentosDisponiveis"),
        emUso: document.getElementById("equipamentosEmUso"),
        manutencao: document.getElementById("equipamentosManutencao"),

        recentLoans: document.getElementById("recentLoans"),
        recentActivities: document.getElementById("recentActivities")
    };

    const Dashboard = {

        usuario: null,
        perfil: null,
        idUsuario: null,

        // Evita interpretar dados do banco como HTML.
        escapar(valor) {
            return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[caractere]);
        },

        // Formata datas no padrão brasileiro.
        formatarData(data) {
            if (!data) return "—";

            const dataFormatada = new Date(data);

            if (Number.isNaN(dataFormatada.getTime())) {
                return "—";
            }

            return dataFormatada.toLocaleString("pt-BR", {
                dateStyle: "short",
                timeStyle: "short"
            });
        },

        // Exibe mensagens nas áreas de conteúdo.
        mensagemTabela(mensagem) {
            elementos.recentLoans.innerHTML = `
                <tr>
                    <td colspan="3" class="empty-cell">
                        ${this.escapar(mensagem)}
                    </td>
                </tr>
            `;
        },

        mensagemAtividades(mensagem) {
            elementos.recentActivities.innerHTML = `
                <strong>${this.escapar(mensagem)}</strong>
            `;
        },

        // Atualiza os quatro indicadores.
        atualizarIndicadores(valores, rotulos) {

            elementos.total.textContent = valores[0] ?? 0;
            elementos.disponiveis.textContent = valores[1] ?? 0;
            elementos.emUso.textContent = valores[2] ?? 0;
            elementos.manutencao.textContent = valores[3] ?? 0;

            const cards = document.querySelectorAll(".stat-card");

            cards.forEach((card, indice) => {
                const rotulo = card.querySelector(".stat-label");
                const descricao = card.querySelector("p");

                if (rotulo && rotulos[indice]) {
                    rotulo.textContent = rotulos[indice].titulo;
                }

                if (descricao && rotulos[indice]) {
                    descricao.textContent = rotulos[indice].descricao;
                }
            });
        },

        // Altera os títulos, descrições e links conforme o perfil.
        configurarTitulos(
            tituloTabela,
            descricaoTabela,
            tituloAtividades,
            descricaoAtividades,
            linkAtividades = "auditoria.html",
            textoLink = "Ver auditoria →"
        ) {

            const paineis = document.querySelectorAll(".panel");

            if (paineis[0]) {
                paineis[0].querySelector("h3").textContent = tituloTabela;
                paineis[0].querySelector("p").textContent = descricaoTabela;
            }

            if (paineis[1]) {

                paineis[1].querySelector("h3").textContent = tituloAtividades;
                paineis[1].querySelector("p").textContent = descricaoAtividades;

                const link = paineis[1].querySelector(".panel-heading a");

                if (link) {
                    link.href = linkAtividades;
                    link.textContent = textoLink;
                }
            }
        },

        // Atualiza os títulos das colunas.
        configurarColunas(colunas) {

            const cabecalhos = document.querySelectorAll(".panel table thead tr");

            if (!cabecalhos.length) return;

            cabecalhos[0].innerHTML = colunas
                .map(coluna => `<th>${this.escapar(coluna)}</th>`)
                .join("");
        },

        // Consulta os dados gerais da Gestão.
        async carregarGestao() {

            const { data: resumo, error: erroResumo } = await supabaseClient
                .from("vw_gestao_resumo")
                .select("*")
                .maybeSingle();

            if (erroResumo) throw erroResumo;

            if (resumo) {
                this.atualizarIndicadores(
                    [
                        resumo.total_equipamentos,
                        resumo.disponiveis,
                        resumo.em_uso,
                        resumo.em_manutencao
                    ],
                    [
                        { titulo: "TOTAL", descricao: "Equipamentos cadastrados" },
                        { titulo: "DISPONÍVEIS", descricao: "Prontos para empréstimo" },
                        { titulo: "EM USO", descricao: "Atualmente emprestados" },
                        { titulo: "MANUTENÇÃO", descricao: "Precisam de atenção técnica" }
                    ]
                );
            }

            const { data: emprestimos, error: erroEmprestimos } = await supabaseClient
                .from("vw_gestao_emprestimos")
                .select("*")
                .order("data_retirada", { ascending: false })
                .limit(5);

            if (erroEmprestimos) throw erroEmprestimos;

            this.configurarTitulos(
                "Empréstimos recentes",
                "Últimos registros de todos os usuários.",
                "Atividades recentes",
                "Movimentações administrativas do sistema.",
                "auditoria.html",
                "Ver auditoria →"
            );

            this.configurarColunas([
                "PROFESSOR",
                "EQUIPAMENTO",
                "STATUS"
            ]);

            this.renderizarEmprestimos(emprestimos || [], false);

            const { data: atividades, error: erroAuditoria } = await supabaseClient
                .from("vw_gestao_auditoria")
                .select("*")
                .order("data_acao", { ascending: false })
                .limit(5);

            if (erroAuditoria) throw erroAuditoria;

            this.renderizarAuditoria(atividades || []);
        },

        // Consulta os dados disponíveis para o Suporte Técnico.
        async carregarSuporte() {

            const { data: equipamentos, error: erroEquipamentos } = await supabaseClient
                .from("equipamentos")
                .select("status");

            if (erroEquipamentos) throw erroEquipamentos;

            const lista = equipamentos || [];

            const total = lista.length;
            const disponiveis = lista.filter(item => item.status === "Disponível").length;
            const emUso = lista.filter(item => item.status === "Em uso").length;
            const manutencao = lista.filter(item => item.status === "Manutenção").length;

            this.atualizarIndicadores(
                [total, disponiveis, emUso, manutencao],
                [
                    { titulo: "TOTAL", descricao: "Equipamentos cadastrados" },
                    { titulo: "DISPONÍVEIS", descricao: "Prontos para empréstimo" },
                    { titulo: "EM USO", descricao: "Atualmente emprestados" },
                    { titulo: "MANUTENÇÃO", descricao: "Equipamentos em manutenção" }
                ]
            );

            const { data: defeitos, error: erroDefeitos } = await supabaseClient
                .from("vw_suporte_defeitos")
                .select("*")
                .order("data_defeito", { ascending: false })
                .limit(5);

            if (erroDefeitos) throw erroDefeitos;

            this.configurarTitulos(
                "Registros de manutenção",
                "Defeitos registrados nos equipamentos.",
                "Atividades de manutenção",
                "Registros recentes acompanhados pelo suporte.",
                "defeitos.html",
                "Ver defeitos →"
            );

            this.configurarColunas([
                "EQUIPAMENTO",
                "DEFEITO",
                "STATUS"
            ]);

            this.renderizarDefeitos(defeitos || []);
            this.renderizarAtividadesDefeitos(defeitos || []);
        },

        // Consulta somente os empréstimos e defeitos do professor.
        async carregarProfessor() {

            const { data: emprestimos, error: erroEmprestimos } = await supabaseClient
                .from("vw_professor_emprestimos")
                .select("*")
                .eq("id_usuario", this.idUsuario)
                .order("data_retirada", { ascending: false });

            if (erroEmprestimos) throw erroEmprestimos;

            const listaEmprestimos = emprestimos || [];

            const total = listaEmprestimos.length;
            const ativos = listaEmprestimos.filter(item => item.status === "Em andamento").length;
            const devolvidos = listaEmprestimos.filter(item => item.status === "Devolvido").length;

            const { data: defeitos, error: erroDefeitos } = await supabaseClient
                .from("vw_suporte_defeitos")
                .select("*")
                .eq("id_usuario", this.idUsuario)
                .order("data_defeito", { ascending: false });

            if (erroDefeitos) throw erroDefeitos;

            const listaDefeitos = defeitos || [];

            this.atualizarIndicadores(
                [
                    total,
                    ativos,
                    devolvidos,
                    listaDefeitos.length
                ],
                [
                    { titulo: "MEUS EMPRÉSTIMOS", descricao: "Total de empréstimos registrados" },
                    { titulo: "EM ANDAMENTO", descricao: "Equipamentos sob minha responsabilidade" },
                    { titulo: "DEVOLVIDOS", descricao: "Empréstimos já finalizados" },
                    { titulo: "MEUS DEFEITOS", descricao: "Registros de manutenção realizados por mim" }
                ]
            );

            this.configurarTitulos(
                "Meu histórico de empréstimos",
                "Somente os empréstimos vinculados à sua conta.",
                "Minhas solicitações de manutenção",
                "Somente os defeitos registrados por você.",
                "defeitos.html",
                "Ver defeitos →"
            );

            this.configurarColunas([
                "EQUIPAMENTO",
                "RETIRADA",
                "STATUS"
            ]);

            this.renderizarEmprestimos(listaEmprestimos.slice(0, 5), true);
            this.renderizarAtividadesDefeitos(listaDefeitos.slice(0, 5));
        },

        // Exibe os empréstimos.
        renderizarEmprestimos(lista, professor) {

            if (!lista.length) {
                this.mensagemTabela(
                    professor
                        ? "Você ainda não possui empréstimos registrados."
                        : "Nenhum empréstimo encontrado."
                );
                return;
            }

            elementos.recentLoans.innerHTML = lista.map(item => {

                const equipamento = [
                    item.numero_etiqueta,
                    item.marca,
                    item.modelo
                ].filter(Boolean).join(" - ");

                if (professor) {
                    return `
                        <tr>
                            <td>${this.escapar(equipamento || "—")}</td>
                            <td>${this.escapar(this.formatarData(item.data_retirada))}</td>
                            <td>${this.escapar(item.status || "—")}</td>
                        </tr>
                    `;
                }

                return `
                    <tr>
                        <td>${this.escapar(item.nome_completo || "Usuário não identificado")}</td>
                        <td>${this.escapar(equipamento || "—")}</td>
                        <td>${this.escapar(item.status || "—")}</td>
                    </tr>
                `;

            }).join("");
        },

        // Exibe os defeitos registrados.
        renderizarDefeitos(lista) {

            if (!lista.length) {
                this.mensagemTabela("Nenhum registro de manutenção encontrado.");
                return;
            }

            elementos.recentLoans.innerHTML = lista.map(item => {

                const equipamento = [
                    item.numero_etiqueta,
                    item.marca,
                    item.modelo
                ].filter(Boolean).join(" - ");

                return `
                    <tr>
                        <td>${this.escapar(equipamento || "—")}</td>
                        <td>${this.escapar(item.tipo_defeito || "Outros")}</td>
                        <td>${this.escapar(item.status || "—")}</td>
                    </tr>
                `;

            }).join("");
        },

        // Exibe as atividades da auditoria.
        renderizarAuditoria(lista) {

            if (!lista.length) {
                this.mensagemAtividades("Nenhuma atividade registrada.");
                return;
            }

            elementos.recentActivities.innerHTML = lista.map(item => `
                <div class="activity-item">
                    <span class="activity-dot"></span>

                    <div class="activity-info">
                        <strong>
                            ${this.escapar(item.acao || "Movimentação")}
                            em ${this.escapar(item.tabela_afetada || "sistema")}
                        </strong>

                        <p>
                            ${this.escapar(item.nome_completo || "Usuário não identificado")}
                        </p>

                        <small>${this.escapar(this.formatarData(item.data_acao))}</small>
                    </div>
                </div>
            `).join("");
        },

        // Exibe as atividades de manutenção.
        renderizarAtividadesDefeitos(lista) {

            if (!lista.length) {
                this.mensagemAtividades("Nenhum registro de manutenção encontrado.");
                return;
            }

            elementos.recentActivities.innerHTML = lista.map(item => `
                <div class="activity-item">
                    <span class="activity-dot"></span>

                    <div class="activity-info">
                        <strong>
                            ${this.escapar(item.tipo_defeito || "Defeito registrado")}
                        </strong>

                        <p>
                            Etiqueta ${this.escapar(item.numero_etiqueta || "não informada")}
                            · ${this.escapar(item.status || "Sem status")}
                        </p>

                        <small>${this.escapar(this.formatarData(item.data_defeito))}</small>
                    </div>
                </div>
            `).join("");
        },

        // Inicializa o Dashboard.
        async iniciar() {

            const sessao = await Auth.verificarSessao();

            if (!sessao) {
                window.location.href = "../index.html";
                return;
            }

            this.usuario = sessao.usuario;
            this.perfil = sessao.perfil;
            this.idUsuario = this.perfil.id_usuario;

            const nome = this.perfil.nome_completo || "Usuário";
            const primeiroNome = nome.split(" ")[0];
            const perfis = this.perfil.perfis || [];

            const perfilTexto = perfis.join(", ");

            elementos.userName.textContent = nome;
            elementos.userRole.textContent = perfilTexto;
            elementos.headerUserName.textContent = nome;
            elementos.headerUserRole.textContent = perfilTexto;
            elementos.welcomeName.textContent = primeiroNome;

            const perfilGestao = perfis.includes("Gestão");
            const perfilSuporte = perfis.includes("Suporte Técnico");

            const perfilProfessor = perfis.some(perfil =>
                [
                    "Professor FGB",
                    "Professor Técnico",
                    "PAEET"
                ].includes(perfil)
            );

            try {

                if (perfilGestao) {
                    await this.carregarGestao();
                    return;
                }

                if (perfilSuporte) {
                    await this.carregarSuporte();
                    return;
                }

                if (perfilProfessor) {
                    await this.carregarProfessor();
                    return;
                }

                throw new Error("Seu perfil não possui acesso ao Dashboard.");

            } catch (erro) {

                console.error("Erro ao carregar Dashboard:", erro);

                this.mensagemTabela("Não foi possível carregar os dados.");
                this.mensagemAtividades("Ocorreu um erro ao consultar as informações.");

            }
        }
    };

    // Limpa os campos de identificação antes da validação.
    [
        "userName",
        "userRole",
        "headerUserName",
        "headerUserRole",
        "welcomeName"
    ].forEach(id => {
        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = "";
        }
    });

    Dashboard.iniciar().catch(erro => {
        console.error("Erro ao iniciar o Dashboard:", erro);
        window.location.href = "../index.html";
    });

});