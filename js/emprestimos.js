
/* =========================================
   EMPRESTAÊ JOVEM
   Página de Empréstimos
   Integração com Supabase
   Identificação por número da etiqueta
   Seleção de responsável pela Gestão
========================================= */

const Emprestimos = {

    dados: [],
    usuario: null,

    usuariosDisponiveis: [],
    usuariosCarregados: false,
    carregandoUsuarios: null,

    equipamentoSelecionado: null,

    elementos: {},
    gestao: false,

    consultaEtiquetaId: 0,

    /* =====================================
       INICIALIZAÇÃO
    ===================================== */

    async iniciar() {

        this.elementos = {
            total: document.getElementById("totalLoans"),
            ativos: document.getElementById("activeLoans"),
            devolvidos: document.getElementById("returnedLoans"),
            contador: document.getElementById("loanCount"),
            rodape: document.getElementById("loanFooterText"),

            tabela: document.getElementById("loanTableBody"),
            pesquisa: document.getElementById("loanSearch"),
            filtroStatus: document.getElementById("loanStatusFilter"),

            adicionar: document.getElementById("newLoanButton"),

            modal: document.getElementById("loanModal"),
            formulario: document.getElementById("loanForm"),

            responsavel: document.getElementById("loanResponsible"),
            grupoResponsavel: document.getElementById("loanResponsibleGroup"),
            informacaoResponsavel: document.getElementById("loanResponsibleInfo"),

            etiqueta: document.getElementById("loanEquipmentTag"),
            feedback: document.getElementById("loanEquipmentFeedback"),

            observacao: document.getElementById("loanObservation"),
            botaoSalvar: document.getElementById("confirmLoanButton"),

            mensagem: document.getElementById("loanFormMessage")
        };

        if (!this.elementos.tabela || !this.elementos.modal) {
            console.error("Estrutura HTML da página de empréstimos não encontrada.");
            return;
        }

        this.criarAreaMensagem();
        this.registrarEventos();

        await this.carregarUsuario();

        if (!this.usuario) return;

        await this.carregar();
    },

    /* =====================================
       CRIAR ÁREA DE MENSAGENS
    ===================================== */

    criarAreaMensagem() {

        if (this.elementos.mensagem || !this.elementos.formulario) {
            return;
        }

        const mensagem = document.createElement("div");

        mensagem.id = "loanFormMessage";
        mensagem.className = "loan-form-message";
        mensagem.setAttribute("role", "status");
        mensagem.setAttribute("aria-live", "polite");

        const rodape = this.elementos.formulario.querySelector(
            ".loan-modal-footer"
        );

        if (rodape) {
            this.elementos.formulario.insertBefore(mensagem, rodape);
        } else {
            this.elementos.formulario.appendChild(mensagem);
        }

        this.elementos.mensagem = mensagem;
    },

    /* =====================================
       EVENTOS
    ===================================== */

    registrarEventos() {

        this.elementos.pesquisa?.addEventListener("input", () => {
            this.renderizar();
        });

        this.elementos.filtroStatus?.addEventListener("change", () => {
            this.renderizar();
        });

        this.elementos.adicionar?.addEventListener("click", () => {
            this.abrirModal();
        });

        document.getElementById("closeLoanModal")
            ?.addEventListener("click", () => this.fecharModal());

        document.getElementById("cancelLoanButton")
            ?.addEventListener("click", () => this.fecharModal());

        this.elementos.formulario?.addEventListener("submit", evento => {
            evento.preventDefault();
            this.cadastrar();
        });

        this.elementos.etiqueta?.addEventListener("blur", () => {
            this.consultarEtiqueta();
        });

        this.elementos.etiqueta?.addEventListener("keydown", evento => {

            if (evento.key === "Enter") {
                evento.preventDefault();
                this.consultarEtiqueta();
            }
        });

        this.elementos.etiqueta?.addEventListener("input", () => {

            this.equipamentoSelecionado = null;
            this.consultaEtiquetaId++;

            if (this.elementos.botaoSalvar) {
                this.elementos.botaoSalvar.disabled = true;
            }

            if (this.elementos.feedback) {
                this.elementos.feedback.textContent = "";
                this.elementos.feedback.className =
                    "loan-equipment-feedback";
            }

            this.mostrarMensagem("", "");
        });

        this.elementos.responsavel?.addEventListener("change", () => {
            this.mostrarMensagem("", "");
        });

        this.elementos.modal?.addEventListener("click", evento => {

            if (evento.target === this.elementos.modal) {
                this.fecharModal();
            }
        });

        document.addEventListener("keydown", evento => {

            if (
                evento.key === "Escape" &&
                this.elementos.modal?.classList.contains("active")
            ) {
                this.fecharModal();
            }
        });

        this.elementos.tabela?.addEventListener("click", evento => {

            const botao = evento.target.closest("[data-return-loan]");

            if (!botao) return;

            this.confirmarDevolucao(botao.dataset.returnLoan);
        });
    },

    /* =====================================
       USUÁRIO AUTENTICADO

       CORREÇÃO:
       Auth.buscarPerfil() retorna os perfis
       como strings, por exemplo: "Gestão".

       Esta leitura também aceita objetos,
       caso o formato seja alterado futuramente.
    ===================================== */

    async carregarUsuario() {

        try {

            const { data, error } =
                await supabaseClient.auth.getUser();

            if (error) throw error;

            if (!data.user) {
                throw new Error("Nenhum usuário autenticado.");
            }

            this.usuario = await Auth.buscarPerfil(data.user.id);

            if (!this.usuario) {
                throw new Error("Perfil do usuário não encontrado.");
            }

            // Aceita perfis em formato de texto ou objeto.
            const perfis = (this.usuario.perfis || [])
                .map(perfil => {

                    if (typeof perfil === "string") {
                        return perfil;
                    }

                    return (
                        perfil?.nome_perfil ||
                        perfil?.perfis?.nome_perfil ||
                        ""
                    );
                })
                .filter(Boolean);

            // Identifica corretamente o perfil de Gestão.
            this.gestao = perfis.some(perfil => {

                const nome = this.normalizar(perfil);

                return (
                    nome === "gestao" ||
                    nome === "gestao escolar" ||
                    nome.startsWith("gestao ")
                );
            });

            const nome = this.usuario.nome_completo || "Usuário";

            const identificacoes = {
                userName: nome.split(" ")[0],
                userRole: perfis.join(", "),
                headerUserName: nome,
                headerUserRole: perfis.join(", ")
            };

            Object.entries(identificacoes).forEach(([id, valor]) => {

                const elemento = document.getElementById(id);

                if (elemento) {
                    elemento.textContent = valor;
                }
            });

            console.log("Usuário identificado:", {
                nome,
                perfis,
                gestao: this.gestao,
                id_usuario: this.usuario.id_usuario
            });

        } catch (erro) {

            console.error("Erro ao carregar usuário:", erro);

            this.usuario = null;

            this.mostrarErroTabela(
                "Não foi possível identificar o usuário autenticado."
            );
        }
    },

    /* =====================================
       NORMALIZAR TEXTO
    ===================================== */

    normalizar(valor) {

        return String(valor || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    },

    /* =====================================
       IDENTIFICAR PERFIS DE UM USUÁRIO
    ===================================== */

    possuiPerfilProfessor(usuario) {

        const perfis = usuario.usuario_perfil || [];

        const nomes = perfis.map(relacao => {

            const perfil = Array.isArray(relacao.perfis)
                ? relacao.perfis[0]
                : relacao.perfis;

            return this.normalizar(perfil?.nome_perfil);
        });

        return nomes.some(nome => [
            "professor fgb",
            "professor tecnico",
            "paeet"
        ].includes(nome));
    },

    /* =====================================
       CARREGAR USUÁRIOS DA GESTÃO
    ===================================== */

    async carregarUsuariosDisponiveis() {

        if (this.usuariosCarregados) {
            return true;
        }

        if (this.carregandoUsuarios) {
            return this.carregandoUsuarios;
        }

        this.carregandoUsuarios = (async () => {

            try {

                const { data, error } = await supabaseClient
                    .from("usuarios")
                    .select(`
                        id_usuario,
                        nome_completo,
                        ativo,
                        usuario_perfil (
                            perfis (
                                nome_perfil
                            )
                        )
                    `)
                    .eq("ativo", true)
                    .order("nome_completo", {
                        ascending: true
                    });

                if (error) throw error;

                const usuarios = data || [];

                this.usuariosDisponiveis = usuarios.filter(usuario =>
                    this.possuiPerfilProfessor(usuario)
                );

                // A própria Gestão também pode ser responsável.
                if (
                    this.usuario &&
                    this.usuario.ativo !== false &&
                    !this.usuariosDisponiveis.some(usuario =>
                        String(usuario.id_usuario) ===
                        String(this.usuario.id_usuario)
                    )
                ) {

                    this.usuariosDisponiveis.push({
                        id_usuario: this.usuario.id_usuario,
                        nome_completo: this.usuario.nome_completo,
                        ativo: true,
                        proprio_usuario: true
                    });
                }

                this.usuariosDisponiveis.sort((a, b) =>
                    (a.nome_completo || "").localeCompare(
                        b.nome_completo || "",
                        "pt-BR"
                    )
                );

                this.usuariosCarregados = true;

                console.log(
                    "Responsáveis disponíveis:",
                    this.usuariosDisponiveis
                );

                return true;

            } catch (erro) {

                console.error(
                    "Erro ao carregar professores e usuários:",
                    erro
                );

                this.usuariosDisponiveis = [];

                // Mesmo se a consulta falhar, permite à Gestão
                // registrar um empréstimo em seu próprio nome.
                if (this.usuario) {

                    this.usuariosDisponiveis.push({
                        id_usuario: this.usuario.id_usuario,
                        nome_completo: this.usuario.nome_completo,
                        ativo: true,
                        proprio_usuario: true
                    });
                }

                this.usuariosCarregados = false;

                return false;

            } finally {

                this.carregandoUsuarios = null;
            }

        })();

        return this.carregandoUsuarios;
    },

    /* =====================================
       MONTAR CAMPO DO RESPONSÁVEL
    ===================================== */

    montarCampoResponsavel() {

        const grupo = this.elementos.grupoResponsavel;
        const informacao = this.elementos.informacaoResponsavel;

        if (!grupo || !informacao || !this.usuario) return;

        if (this.gestao) {

            grupo.hidden = false;
            informacao.hidden = true;

            const seletor = this.elementos.responsavel;

            if (!seletor) return;

            seletor.innerHTML = "";

            const opcaoInicial = document.createElement("option");

            opcaoInicial.value = "";
            opcaoInicial.textContent = "Selecione um responsável";

            seletor.appendChild(opcaoInicial);

            this.usuariosDisponiveis.forEach(usuario => {

                const opcao = document.createElement("option");

                opcao.value = usuario.id_usuario;

                opcao.textContent =
                    usuario.nome_completo +
                    (
                        String(usuario.id_usuario) ===
                        String(this.usuario.id_usuario)
                            ? " (Você - Gestão)"
                            : ""
                    );

                seletor.appendChild(opcao);
            });

            // Seleciona a própria Gestão inicialmente.
            seletor.value = this.usuario.id_usuario;

        } else {

            grupo.hidden = true;
            informacao.hidden = false;

            informacao.textContent =
                `Empréstimo em nome de: ${this.usuario.nome_completo}`;
        }
    },

    /* =====================================
       OBTER RESPONSÁVEL
    ===================================== */

    obterResponsavel() {

        if (!this.usuario) return null;

        if (!this.gestao) {
            return this.usuario.id_usuario;
        }

        const idSelecionado = this.elementos.responsavel?.value;

        if (!idSelecionado) return null;

        const usuarioSelecionado = this.usuariosDisponiveis.find(
            usuario =>
                String(usuario.id_usuario) === String(idSelecionado)
        );

        return usuarioSelecionado?.id_usuario || null;
    },

    /* =====================================
       ABRIR MODAL
    ===================================== */

    async abrirModal() {

        if (!this.usuario) return;

        this.elementos.formulario?.reset();

        this.equipamentoSelecionado = null;
        this.consultaEtiquetaId++;

        if (this.elementos.feedback) {
            this.elementos.feedback.className =
                "loan-equipment-feedback";

            this.elementos.feedback.textContent = "";
        }

        if (this.elementos.botaoSalvar) {
            this.elementos.botaoSalvar.disabled = true;
            this.elementos.botaoSalvar.textContent =
                "Registrar empréstimo";
        }

        this.mostrarMensagem("", "");

        this.elementos.modal.classList.add("active");
        this.elementos.modal.setAttribute("aria-hidden", "false");

        if (!this.gestao) {

            this.montarCampoResponsavel();

            this.elementos.etiqueta?.focus();

            return;
        }

        if (this.elementos.grupoResponsavel) {
            this.elementos.grupoResponsavel.hidden = false;
        }

        if (this.elementos.informacaoResponsavel) {
            this.elementos.informacaoResponsavel.hidden = true;
        }

        if (this.elementos.responsavel) {

            this.elementos.responsavel.disabled = true;

            this.elementos.responsavel.innerHTML = `
                <option value="">Carregando professores...</option>
            `;
        }

        const carregou = await this.carregarUsuariosDisponiveis();

        if (!this.elementos.modal.classList.contains("active")) {
            return;
        }

        this.montarCampoResponsavel();

        if (this.elementos.responsavel) {
            this.elementos.responsavel.disabled = false;
        }

        if (!carregou) {

            this.mostrarMensagem(
                "Não foi possível carregar os professores. Você ainda pode registrar empréstimos em seu próprio nome.",
                "error"
            );

        } else if (this.usuariosDisponiveis.length <= 1) {

            this.mostrarMensagem(
                "Nenhum outro professor ativo foi encontrado para seleção. Você ainda pode registrar em seu próprio nome.",
                "info"
            );
        }

        this.elementos.etiqueta?.focus();
    },

    /* =====================================
       FECHAR MODAL
    ===================================== */

    fecharModal() {

        if (!this.elementos.modal) return;

        this.elementos.modal.classList.remove("active");
        this.elementos.modal.setAttribute("aria-hidden", "true");

        this.equipamentoSelecionado = null;
        this.consultaEtiquetaId++;
    },

    /* =====================================
       CONSULTAR ETIQUETA
    ===================================== */

    async consultarEtiqueta() {

        const campo = this.elementos.etiqueta;
        const feedback = this.elementos.feedback;
        const botao = this.elementos.botaoSalvar;

        if (!campo || !feedback || !botao) return;

        const etiqueta = campo.value.trim();
        const consultaAtual = ++this.consultaEtiquetaId;

        this.equipamentoSelecionado = null;
        botao.disabled = true;

        feedback.className = "loan-equipment-feedback";
        feedback.textContent = "";

        this.mostrarMensagem("", "");

        if (!etiqueta) return;

        if (!/^\d{4}$/.test(etiqueta)) {

            this.mostrarPreview(
                "Informe uma etiqueta numérica de quatro dígitos.",
                "error"
            );

            return;
        }

        const numero = Number(etiqueta);

        const notebook = numero >= 1001 && numero <= 1999;
        const tablet = numero >= 2001 && numero <= 2999;

        if (!notebook && !tablet) {

            this.mostrarPreview(
                "Etiqueta fora dos intervalos permitidos. Notebook: 1001–1999. Tablet: 2001–2999.",
                "error"
            );

            return;
        }

        this.mostrarPreview(
            "Consultando equipamento...",
            "info"
        );

        try {

            const { data, error } = await supabaseClient
                .from("equipamentos")
                .select(`
                    id_equipamento,
                    numero_etiqueta,
                    tipo_equipamento,
                    marca,
                    modelo,
                    status
                `)
                .eq("numero_etiqueta", etiqueta)
                .maybeSingle();

            if (consultaAtual !== this.consultaEtiquetaId) {
                return;
            }

            if (error) throw error;

            if (!data) {

                this.mostrarPreview(
                    "Nenhum equipamento encontrado com essa etiqueta.",
                    "error"
                );

                return;
            }

            if (data.status !== "Disponível") {

                this.mostrarPreview(
                    `Equipamento encontrado, mas não está disponível. Status atual: ${data.status}.`,
                    "error"
                );

                return;
            }

            this.equipamentoSelecionado = data;

            this.mostrarPreview(
                `Equipamento encontrado!\nEtiqueta: ${data.numero_etiqueta}\nTipo: ${data.tipo_equipamento}\nMarca: ${data.marca}\nModelo: ${data.modelo}\nStatus: Disponível`,
                "success"
            );

            botao.disabled = false;

        } catch (erro) {

            if (consultaAtual !== this.consultaEtiquetaId) {
                return;
            }

            console.error("Erro ao consultar etiqueta:", erro);

            this.mostrarPreview(
                this.detalharErro(erro),
                "error"
            );
        }
    },

    /* =====================================
       MENSAGEM DO EQUIPAMENTO
    ===================================== */

    mostrarPreview(mensagem, tipo = "info") {

        const feedback = this.elementos.feedback;

        if (!feedback) return;

        feedback.textContent = mensagem;

        feedback.className =
            `loan-equipment-feedback ${tipo}`;
    },

    /* =====================================
       DETALHAR ERRO DO SUPABASE
    ===================================== */

    detalharErro(erro) {

        if (!erro) {
            return "Ocorreu um erro desconhecido.";
        }

        const partes = [
            erro.message,
            erro.details,
            erro.hint,
            erro.code ? `Código: ${erro.code}` : null
        ].filter(Boolean);

        return partes.join(" | ") ||
            "Não foi possível concluir a operação.";
    },

    /* =====================================
       CADASTRAR EMPRÉSTIMO
    ===================================== */

    async cadastrar() {

        const botao = this.elementos.botaoSalvar;

        if (botao?.disabled) {
            return;
        }

        const etiqueta =
            this.elementos.etiqueta?.value.trim() || "";

        const observacao =
            this.elementos.observacao?.value.trim() || "";

        const idResponsavel = this.obterResponsavel();

        if (!idResponsavel) {

            this.mostrarMensagem(
                "Selecione um usuário responsável pelo empréstimo.",
                "error"
            );

            return;
        }

        if (!this.equipamentoSelecionado) {

            this.mostrarMensagem(
                "Consulte uma etiqueta válida antes de registrar o empréstimo.",
                "error"
            );

            return;
        }

        if (
            String(this.equipamentoSelecionado.numero_etiqueta) !== etiqueta
        ) {

            this.equipamentoSelecionado = null;

            if (botao) botao.disabled = true;

            this.mostrarMensagem(
                "A etiqueta foi alterada. Consulte novamente o equipamento.",
                "error"
            );

            return;
        }

        if (botao) {
            botao.disabled = true;
            botao.textContent = "Registrando...";
        }

        try {

            // Confere novamente a disponibilidade do equipamento.
            const { data: equipamentoAtual, error: consultaError } =
                await supabaseClient
                    .from("equipamentos")
                    .select("id_equipamento, status")
                    .eq(
                        "id_equipamento",
                        this.equipamentoSelecionado.id_equipamento
                    )
                    .maybeSingle();

            if (consultaError) throw consultaError;

            if (
                !equipamentoAtual ||
                equipamentoAtual.status !== "Disponível"
            ) {
                throw new Error(
                    "Este equipamento não está mais disponível para empréstimo."
                );
            }

            let resultado;

            if (this.gestao) {

                // Gestão pode escolher um professor ou a si própria.
                resultado = await supabaseClient.rpc(
                    "registrar_emprestimo",
                    {
                        p_id_equipamento: Number(
                            equipamentoAtual.id_equipamento
                        ),

                        p_observacao: observacao || null,

                        p_id_professor: idResponsavel
                    }
                );

            } else {

                // Professor registra o empréstimo em seu próprio nome.
                resultado = await supabaseClient.rpc(
                    "registrar_emprestimo",
                    {
                        p_id_equipamento: Number(
                            equipamentoAtual.id_equipamento
                        ),

                        p_observacao: observacao || null
                    }
                );
            }

            const { data, error } = resultado;

            console.log("Retorno da RPC registrar_emprestimo:", {
                data,
                error,
                gestao: this.gestao,
                idResponsavel
            });

            if (error) throw error;

            if (data === null || data === undefined) {
                throw new Error(
                    "A função não retornou o ID do empréstimo. Verifique a função SQL."
                );
            }

            console.log("Empréstimo registrado:", {
                id_emprestimo: data,
                id_equipamento: equipamentoAtual.id_equipamento,
                numero_etiqueta: etiqueta,
                id_responsavel: idResponsavel
            });

            this.mostrarMensagem(
                `Empréstimo registrado! Número do registro: ${data}. Atualizando a tabela...`,
                "success"
            );

            const atualizou = await this.carregar();

            if (!atualizou) {

                this.mostrarMensagem(
                    `O empréstimo ${data} foi registrado, mas a tabela não conseguiu ser atualizada. Recarregue a página e verifique o registro.`,
                    "error"
                );

                return;
            }

            this.mostrarMensagem(
                `Empréstimo da etiqueta ${etiqueta} registrado com sucesso! Registro nº ${data}.`,
                "success"
            );

            setTimeout(() => {
                this.fecharModal();
            }, 1200);

        } catch (erro) {

            console.error("Erro ao registrar empréstimo:", erro);

            this.mostrarMensagem(
                `Falha ao registrar empréstimo: ${this.detalharErro(erro)}`,
                "error"
            );

        } finally {

            if (botao) {
                botao.textContent = "Registrar empréstimo";

                botao.disabled = !this.equipamentoSelecionado;
            }
        }
    },

    /* =====================================
       MENSAGENS DO FORMULÁRIO
    ===================================== */

    mostrarMensagem(mensagem, tipo = "") {

        let elemento = this.elementos.mensagem;

        if (!elemento) {
            this.criarAreaMensagem();
            elemento = this.elementos.mensagem;
        }

        if (!elemento) {
            console.warn("Área de mensagens do formulário não encontrada.");
            return;
        }

        elemento.textContent = mensagem;
        elemento.className = "loan-form-message";

        if (tipo) {
            elemento.classList.add(tipo);
        }
    },

    /* =====================================
       CARREGAR EMPRÉSTIMOS
       Relacionamento explícito com usuarios
    ===================================== */

    async carregar() {

        this.elementos.tabela.innerHTML = `
            <tr>
                <td colspan="7" class="table-empty">
                    Carregando empréstimos...
                </td>
            </tr>
        `;

        try {

            const { data, error } = await supabaseClient
                .from("emprestimos")
                .select(`
                    id_emprestimo,
                    id_usuario,
                    id_equipamento,
                    data_retirada,
                    data_devolucao,
                    status,
                    observacao,

                    usuarios!emprestimos_id_usuario_fkey (
                        nome_completo
                    ),

                    equipamentos (
                        numero_etiqueta,
                        tipo_equipamento,
                        marca,
                        modelo
                    )
                `)
                .order("data_retirada", {
                    ascending: false
                });

            if (error) throw error;

            this.dados = data || [];

            this.atualizarIndicadores();
            this.renderizar();

            console.log(
                "Empréstimos carregados:",
                this.dados.length,
                this.dados
            );

            return true;

        } catch (erro) {

            console.error("Erro ao carregar empréstimos:", erro);

            this.mostrarErroTabela(
                `Falha ao carregar empréstimos: ${this.detalharErro(erro)}`
            );

            return false;
        }
    },

    /* =====================================
       MENSAGEM DE ERRO DA TABELA
    ===================================== */

    mostrarErroTabela(mensagem) {

        if (!this.elementos.tabela) return;

        this.elementos.tabela.innerHTML = `
            <tr>
                <td colspan="7" class="table-empty">
                    ${this.escapar(mensagem)}
                </td>
            </tr>
        `;
    },

    /* =====================================
       INDICADORES
    ===================================== */

    atualizarIndicadores() {

        const total = this.dados.length;

        const ativos = this.dados.filter(
            item => item.status === "Em andamento"
        ).length;

        const devolvidos = this.dados.filter(
            item => item.status === "Devolvido"
        ).length;

        if (this.elementos.total) {
            this.elementos.total.textContent = total;
        }

        if (this.elementos.ativos) {
            this.elementos.ativos.textContent = ativos;
        }

        if (this.elementos.devolvidos) {
            this.elementos.devolvidos.textContent = devolvidos;
        }

        if (this.elementos.contador) {
            this.elementos.contador.textContent =
                `${total} ${total === 1 ? "registro" : "registros"}`;
        }

        if (this.elementos.rodape) {
            this.elementos.rodape.textContent =
                `Exibindo ${total} empréstimos`;
        }
    },

    /* =====================================
       RENDERIZAR TABELA
    ===================================== */

    renderizar() {

        const pesquisa = (
            this.elementos.pesquisa?.value || ""
        ).trim().toLowerCase();

        const statusFiltro =
            this.elementos.filtroStatus?.value || "";

        const filtrados = this.dados.filter(item => {

            const nomeProfessor =
                item.usuarios?.nome_completo || "";

            const equipamento = item.equipamentos || {};

            const textoEquipamento = [
                equipamento.tipo_equipamento,
                equipamento.numero_etiqueta,
                equipamento.marca,
                equipamento.modelo
            ].join(" ");

            const correspondePesquisa = (
                nomeProfessor + " " + textoEquipamento
            ).toLowerCase().includes(pesquisa);

            const correspondeStatus =
                !statusFiltro || item.status === statusFiltro;

            return correspondePesquisa && correspondeStatus;
        });

        if (this.elementos.contador) {
            this.elementos.contador.textContent =
                `${filtrados.length} ${
                    filtrados.length === 1 ? "registro" : "registros"
                }`;
        }

        if (this.elementos.rodape) {
            this.elementos.rodape.textContent =
                `Exibindo ${filtrados.length} empréstimos`;
        }

        if (filtrados.length === 0) {

            this.elementos.tabela.innerHTML = `
                <tr>
                    <td colspan="7" class="table-empty">
                        Nenhum empréstimo encontrado.
                    </td>
                </tr>
            `;

            return;
        }

        this.elementos.tabela.innerHTML = filtrados.map(item => {

            const nomeProfessor = this.escapar(
                item.usuarios?.nome_completo || "Usuário não identificado"
            );

            const equipamento = item.equipamentos || {};

            const tipo = this.escapar(
                equipamento.tipo_equipamento || "Equipamento"
            );

            const etiqueta = this.escapar(
                equipamento.numero_etiqueta || "—"
            );

            const dataEmprestimo = this.formatarData(
                item.data_retirada
            );

            const dataDevolucao = item.data_devolucao
                ? this.formatarData(item.data_devolucao)
                : "—";

            const devolvido = item.status === "Devolvido";

            const status = devolvido
                ? `<span class="loan-status returned">Devolvido</span>`
                : `<span class="loan-status active">Em andamento</span>`;

            const acao = devolvido
                ? "—"
                : `
                    <button
                        type="button"
                        class="loan-return-button"
                        data-return-loan="${Number(item.id_emprestimo)}"
                    >
                        Registrar devolução
                    </button>
                `;

            return `
                <tr>
                    <td>${nomeProfessor}</td>
                    <td>${tipo}</td>
                    <td><strong>${etiqueta}</strong></td>
                    <td>${dataEmprestimo}</td>
                    <td>${dataDevolucao}</td>
                    <td>${status}</td>
                    <td>${acao}</td>
                </tr>
            `;

        }).join("");
    },

    /* =====================================
       DEVOLUÇÃO
    ===================================== */

    async confirmarDevolucao(id) {

        const emprestimo = this.dados.find(
            item => String(item.id_emprestimo) === String(id)
        );

        if (!emprestimo || emprestimo.status === "Devolvido") {
            return;
        }

        const confirmar = window.confirm(
            "Deseja registrar a devolução deste equipamento?"
        );

        if (!confirmar) return;

        const botao = this.elementos.tabela.querySelector(
            `[data-return-loan="${Number(id)}"]`
        );

        if (botao) {
            botao.disabled = true;
            botao.textContent = "Registrando...";
        }

        try {

            const { error } = await supabaseClient.rpc(
                "registrar_devolucao",
                {
                    p_id_emprestimo: Number(id)
                }
            );

            if (error) throw error;

            const atualizou = await this.carregar();

            if (!atualizou) {
                window.alert(
                    "A devolução foi enviada, mas a tabela não conseguiu ser atualizada. Recarregue a página."
                );
            }

        } catch (erro) {

            console.error("Erro ao registrar devolução:", erro);

            window.alert(
                `Não foi possível registrar a devolução: ${this.detalharErro(erro)}`
            );

            if (botao) {
                botao.disabled = false;
                botao.textContent = "Registrar devolução";
            }
        }
    },

    /* =====================================
       FORMATAR DATA
    ===================================== */

    formatarData(data) {

        if (!data) return "—";

        const dataFormatada = new Date(data);

        if (Number.isNaN(dataFormatada.getTime())) {
            return "—";
        }

        return dataFormatada.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            timeZone: "America/Sao_Paulo"
        });
    },

    /* =====================================
       ESCAPE DE HTML
    ===================================== */

    escapar(valor) {

        return String(valor ?? "").replace(/[&<>"']/g, caractere => ({

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        })[caractere]);
    }

};

/* =========================================
   INICIALIZAÇÃO DA PÁGINA
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    if (document.body.dataset.page === "emprestimos") {
        Emprestimos.iniciar();
    }

});
