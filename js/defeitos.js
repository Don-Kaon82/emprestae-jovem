
/* =========================================
   EMPRESTAÊ JOVEM
   Gerenciamento de defeitos
   Integração com Supabase
========================================= */

const Defeitos = {

    dados: [],
    usuario: null,

    gestao: false,
    suporte: false,

    elementos: {},

    equipamentoSelecionado: null,
    consultaEtiquetaId: 0,

    /* =====================================
       INICIALIZAÇÃO
    ===================================== */

    async iniciar() {

        this.elementos = {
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

        if (!this.elementos.tabela || !this.elementos.modal) {
            console.error("Estrutura HTML da página de defeitos não encontrada.");
            return;
        }

        this.criarEstilos();
        this.criarBotaoRegistro();
        this.criarModalRegistro();
        this.registrarEventos();

        await this.carregarUsuario();

        if (!this.usuario) return;

        await this.carregar();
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
       IDENTIFICAR USUÁRIO E PERFIS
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

            this.gestao = perfis.some(perfil => {

                const nome = this.normalizar(perfil);

                return (
                    nome === "gestao" ||
                    nome === "gestao escolar" ||
                    nome.startsWith("gestao ")
                );
            });

            this.suporte = perfis.some(perfil =>
                this.normalizar(perfil) === "suporte tecnico"
            );

            const botaoRegistro =
                document.getElementById("newDefectButton");

            if (botaoRegistro) {
                botaoRegistro.hidden = this.suporte;
            }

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
                suporte: this.suporte
            });

        } catch (erro) {

            console.error("Erro ao identificar usuário:", erro);

            this.usuario = null;

            this.mostrarErroTabela(
                "Não foi possível identificar o usuário autenticado."
            );
        }
    },

    /* =====================================
       ESTILOS ADICIONAIS
    ===================================== */

    criarEstilos() {

        if (document.getElementById("defectsDynamicStyles")) {
            return;
        }

        const estilo = document.createElement("style");

        estilo.id = "defectsDynamicStyles";

        estilo.textContent = `
            .defect-register-button {
                border: none;
                border-radius: 9px;
                padding: 11px 18px;
                background: #087fce;
                color: #fff;
                font-weight: 600;
                cursor: pointer;
            }

            .defect-register-button:hover {
                background: #0669ad;
            }

            .defect-register-button:disabled {
                opacity: .6;
                cursor: not-allowed;
            }

            .defect-register-button[hidden] {
                display: none !important;
            }

            .defect-register-modal {
                position: fixed;
                inset: 0;
                z-index: 1100;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 20px;
                background: rgba(10, 20, 38, .72);
            }

            .defect-register-modal.active {
                display: flex;
            }

            .defect-register-card {
                width: min(100%, 540px);
                max-height: 90vh;
                overflow-y: auto;
                padding: 25px;
                border-radius: 15px;
                background: #fff;
                color: #172033;
                box-shadow: 0 15px 50px rgba(0,0,0,.3);
            }

            [data-theme="dark"] .defect-register-card {
                background: #172b40;
                color: #f1f5f9;
            }

            .defect-register-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                margin-bottom: 22px;
            }

            .defect-register-header h2 {
                margin: 0;
                font-size: 21px;
            }

            .defect-register-close {
                border: none;
                background: transparent;
                color: inherit;
                font-size: 28px;
                cursor: pointer;
            }

            .defect-register-group {
                display: flex;
                flex-direction: column;
                gap: 7px;
                margin-bottom: 17px;
            }

            .defect-register-group label {
                font-size: 14px;
                font-weight: 600;
            }

            .defect-register-group input,
            .defect-register-group select,
            .defect-register-group textarea {
                width: 100%;
                box-sizing: border-box;
                padding: 12px;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                background: #fff;
                color: #172033;
                font: inherit;
            }

            [data-theme="dark"] .defect-register-group input,
            [data-theme="dark"] .defect-register-group select,
            [data-theme="dark"] .defect-register-group textarea {
                background: #102033;
                color: #f1f5f9;
                border-color: #40556b;
            }

            .defect-register-group textarea {
                min-height: 105px;
                resize: vertical;
            }

            .defect-equipment-feedback,
            .defect-form-message {
                display: block;
                margin-top: 8px;
                font-size: 13px;
                line-height: 1.5;
                white-space: pre-line;
            }

            .defect-equipment-feedback.success,
            .defect-form-message.success {
                color: #16834a;
            }

            .defect-equipment-feedback.error,
            .defect-form-message.error {
                color: #d33b3b;
            }

            .defect-equipment-feedback.info,
            .defect-form-message.info {
                color: #087fce;
            }

            .defect-register-actions {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                margin-top: 20px;
            }

            .defect-register-actions button {
                padding: 11px 17px;
                border-radius: 8px;
                cursor: pointer;
                font-weight: 600;
            }

            .defect-cancel-button {
                border: 1px solid #cbd5e1;
                background: transparent;
                color: inherit;
            }

            .defect-save-button {
                border: none;
                background: #087fce;
                color: white;
            }

            .defect-save-button:disabled {
                opacity: .6;
                cursor: not-allowed;
            }

            .defect-notification {
                position: fixed;
                right: 24px;
                bottom: 24px;
                z-index: 2000;
                max-width: 360px;
                padding: 14px 20px;
                border-radius: 10px;
                background: #16834a;
                color: white;
                font-size: 14px;
                font-weight: 600;
                box-shadow: 0 8px 25px rgba(0,0,0,.2);
                animation: defectNotificationIn .2s ease;
            }

            .defect-notification.error {
                background: #c0392b;
            }

            @keyframes defectNotificationIn {
                from {
                    opacity: 0;
                    transform: translateY(8px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

            @media (max-width: 600px) {
                .defect-register-card {
                    padding: 19px;
                }

                .defect-register-actions {
                    flex-direction: column-reverse;
                }

                .defect-register-actions button {
                    width: 100%;
                }
            }
        `;

        document.head.appendChild(estilo);
    },

    /* =====================================
       NOTIFICAÇÕES DISCRETAS
    ===================================== */

    notificar(mensagem, erro = false) {

        document.querySelector(".defect-notification")?.remove();

        const notificacao = document.createElement("div");

        notificacao.className = "defect-notification";

        if (erro) {
            notificacao.classList.add("error");
        }

        notificacao.textContent = mensagem;

        document.body.appendChild(notificacao);

        setTimeout(() => {
            notificacao.remove();
        }, 3000);
    },

    /* =====================================
       BOTÃO DE REGISTRO
    ===================================== */

    criarBotaoRegistro() {

        const cabecalho = document.querySelector(".defects-heading");

        if (!cabecalho) return;

        if (document.getElementById("newDefectButton")) return;

        const botao = document.createElement("button");

        botao.id = "newDefectButton";
        botao.type = "button";
        botao.className = "defect-register-button";
        botao.textContent = "Registrar defeito";

        cabecalho.appendChild(botao);

        botao.addEventListener("click", () => {
            this.abrirModalRegistro();
        });
    },

    /* =====================================
       MODAL DE REGISTRO
    ===================================== */

    criarModalRegistro() {

        if (document.getElementById("defectRegisterModal")) {
            return;
        }

        const modal = document.createElement("div");

        modal.id = "defectRegisterModal";
        modal.className = "defect-register-modal";
        modal.setAttribute("aria-hidden", "true");

        modal.innerHTML = `
            <div class="defect-register-card" role="dialog"
                 aria-modal="true" aria-labelledby="defectRegisterTitle">

                <div class="defect-register-header">
                    <div>
                        <span class="eyebrow">CONTROLE E MANUTENÇÃO</span>
                        <h2 id="defectRegisterTitle">Registrar defeito</h2>
                    </div>

                    <button type="button"
                            class="defect-register-close"
                            id="closeDefectRegister"
                            aria-label="Fechar">
                        ×
                    </button>
                </div>

                <form id="defectRegisterForm">

                    <div class="defect-register-group">
                        <label for="newDefectTag">Número da etiqueta</label>

                        <input
                            type="text"
                            id="newDefectTag"
                            maxlength="4"
                            inputmode="numeric"
                            placeholder="Ex.: 1001"
                            required
                        >

                        <span
                            id="newDefectEquipmentFeedback"
                            class="defect-equipment-feedback"
                            role="status">
                        </span>
                    </div>

                    <div class="defect-register-group">
                        <label for="newDefectType">Tipo de defeito</label>

                        <select id="newDefectType" required>
                            <option value="">Selecione o tipo</option>
                            <option value="Erro de memória">Erro de memória</option>
                            <option value="Tela quebrada">Tela quebrada</option>
                            <option value="Teclado quebrado">Teclado quebrado</option>
                            <option value="Não liga">Não liga</option>
                            <option value="Problema de memória">Problema de memória</option>
                            <option value="Outros">Outros</option>
                        </select>
                    </div>

                    <div class="defect-register-group">
                        <label for="newDefectDescription">Descrição do problema</label>

                        <textarea
                            id="newDefectDescription"
                            maxlength="2000"
                            placeholder="Descreva o problema identificado...">
                        </textarea>
                    </div>

                    <div
                        id="newDefectMessage"
                        class="defect-form-message"
                        role="status">
                    </div>

                    <div class="defect-register-actions">

                        <button type="button"
                                class="defect-cancel-button"
                                id="cancelDefectRegister">
                            Cancelar
                        </button>

                        <button type="submit"
                                class="defect-save-button"
                                id="saveDefectButton"
                                disabled>
                            Registrar ocorrência
                        </button>

                    </div>

                </form>
            </div>
        `;

        document.body.appendChild(modal);

        this.elementos.modalRegistro = modal;

        this.elementos.formularioRegistro =
            document.getElementById("defectRegisterForm");

        this.elementos.etiquetaRegistro =
            document.getElementById("newDefectTag");

        this.elementos.tipoRegistro =
            document.getElementById("newDefectType");

        this.elementos.descricaoRegistro =
            document.getElementById("newDefectDescription");

        this.elementos.feedbackRegistro =
            document.getElementById("newDefectEquipmentFeedback");

        this.elementos.mensagemRegistro =
            document.getElementById("newDefectMessage");

        this.elementos.botaoSalvar =
            document.getElementById("saveDefectButton");

        document.getElementById("closeDefectRegister")
            .addEventListener("click", () => this.fecharModalRegistro());

        document.getElementById("cancelDefectRegister")
            .addEventListener("click", () => this.fecharModalRegistro());

        modal.addEventListener("click", evento => {

            if (evento.target === modal) {
                this.fecharModalRegistro();
            }
        });

        this.elementos.formularioRegistro.addEventListener(
            "submit",
            evento => {
                evento.preventDefault();
                this.registrar();
            }
        );

        this.elementos.etiquetaRegistro.addEventListener("input", () => {

            this.equipamentoSelecionado = null;
            this.consultaEtiquetaId++;

            this.elementos.botaoSalvar.disabled = true;

            this.mostrarFeedbackEquipamento("", "");
            this.mostrarMensagemRegistro("", "");
        });

        this.elementos.etiquetaRegistro.addEventListener("blur", () => {
            this.consultarEquipamento();
        });

        this.elementos.etiquetaRegistro.addEventListener("keydown", evento => {

            if (evento.key === "Enter") {
                evento.preventDefault();
                this.consultarEquipamento();
            }
        });
    },

    abrirModalRegistro() {

        if (!this.usuario || this.suporte) return;

        this.elementos.formularioRegistro.reset();

        this.equipamentoSelecionado = null;
        this.consultaEtiquetaId++;

        this.elementos.botaoSalvar.disabled = true;

        this.mostrarFeedbackEquipamento("", "");
        this.mostrarMensagemRegistro("", "");

        this.elementos.modalRegistro.classList.add("active");

        this.elementos.modalRegistro.setAttribute(
            "aria-hidden",
            "false"
        );

        this.elementos.etiquetaRegistro.focus();
    },

    fecharModalRegistro() {

        if (!this.elementos.modalRegistro) return;

        this.elementos.modalRegistro.classList.remove("active");

        this.elementos.modalRegistro.setAttribute(
            "aria-hidden",
            "true"
        );

        this.equipamentoSelecionado = null;
        this.consultaEtiquetaId++;
    },

    /* =====================================
       CONSULTAR EQUIPAMENTO
    ===================================== */

    async consultarEquipamento() {

        const etiqueta =
            this.elementos.etiquetaRegistro.value.trim();

        const consultaAtual = ++this.consultaEtiquetaId;

        this.equipamentoSelecionado = null;
        this.elementos.botaoSalvar.disabled = true;

        this.mostrarFeedbackEquipamento("", "");

        if (!etiqueta) return;

        if (!/^\d{4}$/.test(etiqueta)) {

            this.mostrarFeedbackEquipamento(
                "Informe uma etiqueta numérica de quatro dígitos.",
                "error"
            );

            return;
        }

        const numero = Number(etiqueta);

        const notebook = numero >= 1001 && numero <= 1999;
        const tablet = numero >= 2001 && numero <= 2999;

        if (!notebook && !tablet) {

            this.mostrarFeedbackEquipamento(
                "Etiqueta fora dos intervalos permitidos. Notebook: 1001–1999. Tablet: 2001–2999.",
                "error"
            );

            return;
        }

        this.mostrarFeedbackEquipamento(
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

            if (consultaAtual !== this.consultaEtiquetaId) return;

            if (error) throw error;

            if (!data) {

                this.mostrarFeedbackEquipamento(
                    "Nenhum equipamento encontrado com essa etiqueta.",
                    "error"
                );

                return;
            }

            this.equipamentoSelecionado = data;

            this.mostrarFeedbackEquipamento(
                `Equipamento encontrado!\n${data.tipo_equipamento} — ${data.marca} ${data.modelo}\nStatus atual: ${data.status}`,
                "success"
            );

            this.elementos.botaoSalvar.disabled = false;

        } catch (erro) {

            if (consultaAtual !== this.consultaEtiquetaId) return;

            console.error("Erro ao consultar equipamento:", erro);

            this.mostrarFeedbackEquipamento(
                this.detalharErro(erro),
                "error"
            );
        }
    },

    mostrarFeedbackEquipamento(mensagem, tipo) {

        const elemento = this.elementos.feedbackRegistro;

        elemento.textContent = mensagem;
        elemento.className = "defect-equipment-feedback";

        if (tipo) {
            elemento.classList.add(tipo);
        }
    },

    mostrarMensagemRegistro(mensagem, tipo) {

        const elemento = this.elementos.mensagemRegistro;

        elemento.textContent = mensagem;
        elemento.className = "defect-form-message";

        if (tipo) {
            elemento.classList.add(tipo);
        }
    },

    /* =====================================
       REGISTRAR DEFEITO
    ===================================== */

    async registrar() {

        const botao = this.elementos.botaoSalvar;

        if (botao.disabled || !this.equipamentoSelecionado) {
            return;
        }

        const etiqueta = this.elementos.etiquetaRegistro.value.trim();
        const tipo = this.elementos.tipoRegistro.value;

        const descricao =
            this.elementos.descricaoRegistro.value.trim();

        if (
            String(this.equipamentoSelecionado.numero_etiqueta) !== etiqueta
        ) {

            this.equipamentoSelecionado = null;
            botao.disabled = true;

            this.mostrarMensagemRegistro(
                "A etiqueta foi alterada. Consulte novamente o equipamento.",
                "error"
            );

            return;
        }

        if (!tipo) {

            this.mostrarMensagemRegistro(
                "Selecione o tipo de defeito.",
                "error"
            );

            return;
        }

        botao.disabled = true;
        botao.textContent = "Registrando...";

        try {

            const registro = {
                id_equipamento: this.equipamentoSelecionado.id_equipamento,
                id_usuario: this.usuario.id_usuario,
                tipo_defeito: tipo,
                descricao: descricao || null,
                responsavel_nome: this.usuario.nome_completo || null,
                responsavel_email: this.usuario.email || null
            };

            const { data, error } = await supabaseClient
                .from("defeitos")
                .insert(registro)
                .select("id_defeito")
                .single();

            if (error) throw error;

            console.log("Defeito registrado:", data);

            this.mostrarMensagemRegistro(
                `Ocorrência registrada com sucesso! Número: ${data.id_defeito}.`,
                "success"
            );

            const carregou = await this.carregar();

            if (!carregou) {

                this.mostrarMensagemRegistro(
                    "Registro realizado. Recarregue a página para atualizar a tabela.",
                    "error"
                );

                return;
            }

            setTimeout(() => {
                this.fecharModalRegistro();
            }, 1000);

        } catch (erro) {

            console.error("Erro ao registrar defeito:", erro);

            this.mostrarMensagemRegistro(
                `Falha ao registrar ocorrência: ${this.detalharErro(erro)}`,
                "error"
            );

        } finally {

            botao.textContent = "Registrar ocorrência";
            botao.disabled = !this.equipamentoSelecionado;
        }
    },

    /* =====================================
       CARREGAR OCORRÊNCIAS
    ===================================== */

    async carregar() {

        this.elementos.tabela.innerHTML = `
            <tr>
                <td colspan="7" class="table-empty">
                    Carregando ocorrências...
                </td>
            </tr>
        `;

        try {

            let consulta;

            if (this.gestao || this.suporte) {

                consulta = await supabaseClient
                    .from("vw_suporte_defeitos")
                    .select("*")
                    .order("data_defeito", {
                        ascending: false
                    });

            } else {

                consulta = await supabaseClient
                    .from("defeitos")
                    .select(`
                        id_defeito,
                        id_equipamento,
                        id_usuario,
                        tipo_defeito,
                        descricao,
                        data_defeito,
                        data_conserto,
                        status,
                        responsavel_nome,
                        responsavel_email
                    `)
                    .order("data_defeito", {
                        ascending: false
                    });
            }

            const { data, error } = consulta;

            if (error) throw error;

            const registros = data || [];

            if (this.gestao || this.suporte) {

                this.dados = registros.map(item => ({
                    ...item,
                    professor:
                        item.responsavel_nome ||
                        (
                            String(item.id_usuario) ===
                            String(this.usuario.id_usuario)
                                ? this.usuario.nome_completo
                                : "Usuário responsável"
                        )
                }));

            } else {

                this.dados = await this.completarDadosEquipamentos(
                    registros
                );
            }

            this.atualizarIndicadores();
            this.renderizar();

            return true;

        } catch (erro) {

            console.error("Erro ao carregar defeitos:", erro);

            this.mostrarErroTabela(
                `Falha ao carregar ocorrências: ${this.detalharErro(erro)}`
            );

            return false;
        }
    },

    /* =====================================
       COMPLETAR DADOS DOS EQUIPAMENTOS
    ===================================== */

    async completarDadosEquipamentos(registros) {

        if (!registros.length) return [];

        const ids = [
            ...new Set(registros.map(item => item.id_equipamento))
        ];

        const { data, error } = await supabaseClient
            .from("equipamentos")
            .select(`
                id_equipamento,
                numero_etiqueta,
                tipo_equipamento,
                marca,
                modelo
            `)
            .in("id_equipamento", ids);

        if (error) throw error;

        const equipamentos = new Map(
            (data || []).map(item => [
                String(item.id_equipamento),
                item
            ])
        );

        return registros.map(item => {

            const equipamento = equipamentos.get(
                String(item.id_equipamento)
            ) || {};

            return {
                ...item,
                ...equipamento,
                professor:
                    item.responsavel_nome ||
                    this.usuario.nome_completo ||
                    "Usuário"
            };
        });
    },

    /* =====================================
       SITUAÇÃO LEGÍVEL
    ===================================== */

    situacaoLegivel(status) {

        const nome = this.normalizar(status);

        // O banco utiliza "Consertado".
        // Na interface, mostramos "Resolvido".
        if (
            nome === "consertado" ||
            nome === "resolvido" ||
            nome === "concluido" ||
            nome === "finalizado"
        ) {
            return "Resolvido";
        }

        return "Pendente";
    },

    /* =====================================
       INDICADORES
    ===================================== */

    atualizarIndicadores() {

        const total = this.dados.length;

        const resolvidos = this.dados.filter(item =>
            this.situacaoLegivel(item.status) === "Resolvido"
        ).length;

        const pendentes = total - resolvidos;

        const equipamentos = new Set(
            this.dados.map(item => item.id_equipamento)
        );

        this.elementos.total.textContent = total;
        this.elementos.pendentes.textContent = pendentes;
        this.elementos.afetados.textContent = equipamentos.size;
        this.elementos.resolvidos.textContent = resolvidos;
    },

    /* =====================================
       EVENTOS
    ===================================== */

    registrarEventos() {

        this.elementos.busca?.addEventListener("input", () => {
            this.renderizar();
        });

        this.elementos.filtroTipo?.addEventListener("change", () => {
            this.renderizar();
        });

        this.elementos.filtroSituacao?.addEventListener("change", () => {
            this.renderizar();
        });

        this.elementos.fecharModal?.addEventListener("click", () => {
            this.fecharDetalhes();
        });

        this.elementos.modal?.addEventListener("click", evento => {

            if (evento.target === this.elementos.modal) {
                this.fecharDetalhes();
            }
        });

        document.addEventListener("keydown", evento => {

            if (evento.key !== "Escape") return;

            this.fecharDetalhes();

            if (this.elementos.modalRegistro?.classList.contains("active")) {
                this.fecharModalRegistro();
            }
        });

        this.elementos.tabela?.addEventListener("click", evento => {

            const botaoResolver =
                evento.target.closest("[data-resolve-defect]");

            if (botaoResolver) {

                const defeito = this.dados.find(item =>
                    String(item.id_defeito) ===
                    String(botaoResolver.dataset.resolveDefect)
                );

                if (defeito) {
                    this.resolver(defeito, botaoResolver);
                }

                return;
            }

            const botaoDetalhes =
                evento.target.closest("[data-view-defect]");

            if (!botaoDetalhes) return;

            const defeito = this.dados.find(item =>
                String(item.id_defeito) ===
                String(botaoDetalhes.dataset.viewDefect)
            );

            if (defeito) {
                this.abrirDetalhes(defeito);
            }
        });
    },

    /* =====================================
       RENDERIZAR TABELA
    ===================================== */

    renderizar() {

        const termo = (
            this.elementos.busca?.value || ""
        ).trim().toLowerCase();

        const tipoFiltro =
            this.elementos.filtroTipo?.value || "";

        const situacaoFiltro =
            this.elementos.filtroSituacao?.value || "";

        const filtrados = this.dados.filter(item => {

            const professor = item.professor || "";

            const equipamento = [
                item.tipo_equipamento,
                item.numero_etiqueta,
                item.marca,
                item.modelo
            ].join(" ");

            const correspondeBusca = (
                `${professor} ${equipamento} ${item.tipo_defeito}`
            ).toLowerCase().includes(termo);

            const correspondeTipo =
                !tipoFiltro || item.tipo_defeito === tipoFiltro;

            const situacao = this.situacaoLegivel(item.status);

            const correspondeSituacao =
                !situacaoFiltro || situacao === situacaoFiltro;

            return (
                correspondeBusca &&
                correspondeTipo &&
                correspondeSituacao
            );
        });

        this.elementos.tabela.replaceChildren();

        if (filtrados.length === 0) {

            this.elementos.vazio?.classList.add("visible");

            this.elementos.contador.textContent =
                "Nenhuma ocorrência encontrada";

            this.elementos.rodape.textContent = "0 ocorrências";

            return;
        }

        this.elementos.vazio?.classList.remove("visible");

        filtrados.forEach(item => {

            const linha = document.createElement("tr");

            const valores = [
                item.professor || "Usuário",
                item.tipo_equipamento || "Equipamento",
                item.numero_etiqueta || "—",
                item.tipo_defeito || "Não informado",
                this.formatarData(item.data_defeito)
            ];

            valores.forEach(valor => {

                const celula = document.createElement("td");
                celula.textContent = valor;

                linha.appendChild(celula);
            });

            const celulaStatus = document.createElement("td");
            const status = document.createElement("span");

            const situacao = this.situacaoLegivel(item.status);

            status.className = situacao === "Resolvido"
                ? "defect-status resolved"
                : "defect-status pending";

            status.textContent = situacao;

            celulaStatus.appendChild(status);
            linha.appendChild(celulaStatus);

            const celulaAcoes = document.createElement("td");
            const grupoAcoes = document.createElement("div");

            grupoAcoes.className = "defect-table-actions";

            // Resolver aparece à esquerda de Detalhes.
            if (
                (this.gestao || this.suporte) &&
                situacao === "Pendente"
            ) {

                const botaoResolver = document.createElement("button");

                botaoResolver.type = "button";
                botaoResolver.className = "resolve-defect-button";
                botaoResolver.textContent = "Marcar como resolvido";
                botaoResolver.dataset.resolveDefect = item.id_defeito;

                grupoAcoes.appendChild(botaoResolver);
            }

            const botaoDetalhes = document.createElement("button");

            botaoDetalhes.type = "button";
            botaoDetalhes.className = "view-defect-button";
            botaoDetalhes.textContent = "Detalhes";
            botaoDetalhes.dataset.viewDefect = item.id_defeito;

            grupoAcoes.appendChild(botaoDetalhes);

            celulaAcoes.appendChild(grupoAcoes);
            linha.appendChild(celulaAcoes);

            this.elementos.tabela.appendChild(linha);
        });

        this.elementos.contador.textContent =
            `${filtrados.length} ocorrência(s) encontrada(s)`;

        this.elementos.rodape.textContent =
            `${filtrados.length} ocorrência(s)`;
    },

    /* =====================================
       ABRIR DETALHES
    ===================================== */

    abrirDetalhes(defeito) {

        const campos = [
            ["Número do registro", defeito.id_defeito],
            ["Professor responsável", defeito.professor || "Usuário"],
            ["Equipamento", [
                defeito.tipo_equipamento,
                defeito.marca,
                defeito.modelo
            ].filter(Boolean).join(" ") || "Não informado"],
            ["Número da etiqueta", defeito.numero_etiqueta || "—"],
            ["Tipo de defeito", defeito.tipo_defeito],
            ["Data do registro", this.formatarData(defeito.data_defeito)],
            ["Situação", this.situacaoLegivel(defeito.status)],
            ["Descrição", defeito.descricao || "Sem descrição informada."],
            [
                "Data do conserto",
                defeito.data_conserto
                    ? this.formatarData(defeito.data_conserto)
                    : "Ainda não informado"
            ]
        ];

        this.elementos.modalConteudo.replaceChildren();

        campos.forEach(([titulo, valor]) => {

            const item = document.createElement("div");
            item.className = "detail-item";

            const rotulo = document.createElement("span");
            rotulo.textContent = titulo;

            const conteudo = document.createElement("p");
            conteudo.textContent = String(valor ?? "—");

            item.append(rotulo, conteudo);

            this.elementos.modalConteudo.appendChild(item);
        });

        this.elementos.modal.classList.add("open");

        this.elementos.modal.setAttribute(
            "aria-hidden",
            "false"
        );
    },

    /* =====================================
       RESOLVER OCORRÊNCIA
       Sem confirmação: um clique resolve.
    ===================================== */

    async resolver(defeito, botao) {

        if (!this.gestao && !this.suporte) {
            this.notificar(
                "Você não tem permissão para resolver ocorrências.",
                true
            );
            return;
        }

        if (this.situacaoLegivel(defeito.status) === "Resolvido") {
            return;
        }

        botao.disabled = true;
        botao.textContent = "Salvando...";

        try {

            const dataConserto = new Date().toISOString();

            const { data, error } = await supabaseClient
                .from("defeitos")
                .update({
                    // Valor permitido pelo CHECK do banco.
                    status: "Consertado",
                    data_conserto: dataConserto
                })
                .eq("id_defeito", defeito.id_defeito)
                .select("id_defeito")
                .single();

            if (error) throw error;

            if (!data) {
                throw new Error(
                    "O banco não confirmou a atualização da ocorrência."
                );
            }

            defeito.status = "Consertado";
            defeito.data_conserto = dataConserto;

            const carregou = await this.carregar();

            if (!carregou) {
                this.notificar(
                    "Ocorrência resolvida. Atualize a página para conferir."
                );
                return;
            }

            this.notificar("Ocorrência marcada como resolvida!");

        } catch (erro) {

            console.error("Erro ao resolver ocorrência:", erro);

            this.notificar(
                `Não foi possível resolver: ${this.detalharErro(erro)}`,
                true
            );

            botao.disabled = false;
            botao.textContent = "Marcar como resolvido";
        }
    },

    /* =====================================
       FECHAR DETALHES
    ===================================== */

    fecharDetalhes() {

        this.elementos.modal.classList.remove("open");

        this.elementos.modal.setAttribute(
            "aria-hidden",
            "true"
        );
    },

    /* =====================================
       ERRO DA TABELA
    ===================================== */

    mostrarErroTabela(mensagem) {

        this.elementos.tabela.innerHTML = `
            <tr>
                <td colspan="7" class="table-empty">
                    ${this.escapar(mensagem)}
                </td>
            </tr>
        `;
    },

    detalharErro(erro) {

        if (!erro) {
            return "Ocorreu um erro desconhecido.";
        }

        return [
            erro.message,
            erro.details,
            erro.hint,
            erro.code ? `Código: ${erro.code}` : null
        ].filter(Boolean).join(" | ");
    },

    /* =====================================
       FORMATAR DATA
    ===================================== */

    formatarData(data) {

        if (!data) return "—";

        const valor = new Date(data);

        if (Number.isNaN(valor.getTime())) {
            return "—";
        }

        return valor.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "America/Sao_Paulo"
        });
    },

    /* =====================================
       ESCAPAR HTML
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

    if (document.body.dataset.page === "defeitos") {
        Defeitos.iniciar();
    }

});