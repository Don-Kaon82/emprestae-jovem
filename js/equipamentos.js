
/* =========================================
   EMPRESTAÊ JOVEM
   Gerenciamento de Equipamentos
   Integração com Supabase
========================================= */

const Equipamentos = {

    dados: [],
    elementos: {},

    /* =====================================
       INICIALIZAÇÃO
    ===================================== */

    iniciar() {

        this.elementos = {
            total: document.getElementById("totalEquipment"),
            disponiveis: document.getElementById("availableEquipment"),
            emUso: document.getElementById("inUseEquipment"),
            manutencao: document.getElementById("maintenanceEquipment"),
            contador: document.getElementById("equipmentCount"),
            rodape: document.getElementById("tableFooterText"),
            tabela: document.getElementById("equipmentTableBody"),
            pesquisa: document.getElementById("equipmentSearch"),
            filtroTipo: document.getElementById("typeFilter"),
            filtroStatus: document.getElementById("statusFilter"),
            adicionar: document.getElementById("addEquipmentButton")
        };

        this.criarEstilosModal();
        this.criarModal();
        this.registrarEventos();
        this.carregar();
    },

    /* =====================================
       EVENTOS
    ===================================== */

    registrarEventos() {

        this.elementos.pesquisa?.addEventListener("input", () => {
            this.renderizar();
        });

        this.elementos.filtroTipo?.addEventListener("change", () => {
            this.renderizar();
        });

        this.elementos.filtroStatus?.addEventListener("change", () => {
            this.renderizar();
        });

        this.elementos.adicionar?.addEventListener("click", () => {
            this.abrirModal();
        });

        document.getElementById("closeEquipmentModal")
            ?.addEventListener("click", () => this.fecharModal());

        document.getElementById("cancelEquipment")
            ?.addEventListener("click", () => this.fecharModal());

        document.getElementById("equipmentType")
            ?.addEventListener("change", () => this.atualizarFormulario());

        document.getElementById("equipmentForm")
            ?.addEventListener("submit", (evento) => {
                evento.preventDefault();
                this.cadastrar();
            });

        document.getElementById("equipmentModal")
            ?.addEventListener("click", (evento) => {

                if (evento.target.id === "equipmentModal") {
                    this.fecharModal();
                }
            });

        // Fecha o modal com a tecla ESC.
        document.addEventListener("keydown", (evento) => {

            if (
                evento.key === "Escape" &&
                document.getElementById("equipmentModal")?.classList.contains("open")
            ) {
                this.fecharModal();
            }
        });
    },

    /* =====================================
       ESTILOS DO MODAL
    ===================================== */

    criarEstilosModal() {

        if (document.getElementById("equipmentModalStyles")) return;

        const estilo = document.createElement("style");

        estilo.id = "equipmentModalStyles";

        estilo.textContent = `

            .equipment-modal {
                position: fixed;
                inset: 0;
                z-index: 9999;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 20px;
                background: rgba(5, 20, 40, .70);
                backdrop-filter: blur(4px);
            }

            .equipment-modal.open {
                display: flex;
            }

            .equipment-modal-content {
                width: 100%;
                max-width: 520px;
                max-height: 90vh;
                overflow-y: auto;
                padding: 28px;
                border-radius: 16px;
                background: #ffffff;
                color: #172b4d;
                box-shadow: 0 20px 60px rgba(0,0,0,.25);
            }

            .equipment-modal-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                margin-bottom: 22px;
            }

            .equipment-modal-header h2 {
                margin: 0 0 5px;
                font-size: 22px;
            }

            .equipment-modal-header p {
                margin: 0;
                color: #64748b;
                font-size: 14px;
            }

            .equipment-modal-close {
                border: 0;
                background: transparent;
                color: inherit;
                font-size: 25px;
                cursor: pointer;
            }

            .equipment-form-group {
                display: flex;
                flex-direction: column;
                gap: 7px;
                margin-bottom: 17px;
            }

            .equipment-form-group > label {
                font-size: 14px;
                font-weight: 600;
            }

            .equipment-form-group input,
            .equipment-form-group select,
            .equipment-form-group textarea {
                width: 100%;
                box-sizing: border-box;
                padding: 12px;
                border: 1px solid #d7e0ea;
                border-radius: 8px;
                background: #ffffff;
                color: #172b4d;
                font: inherit;
            }

            .equipment-form-group input:focus,
            .equipment-form-group select:focus,
            .equipment-form-group textarea:focus {
                outline: 2px solid #0875d1;
                outline-offset: 1px;
            }

            /* CHECKBOX DE USO TÉCNICO */

            .equipment-checkbox {
                display: inline-flex;
                align-items: center;
                gap: 10px;
                width: fit-content;
                cursor: pointer;
                user-select: none;
            }

            .equipment-checkbox input {
                appearance: auto;
                width: 17px;
                height: 17px;
                margin: 0;
                accent-color: #0875d1;
                cursor: pointer;
            }

            .equipment-checkbox span {
                color: #334155;
                font-size: 14px;
                font-weight: 500;
            }

            .equipment-tag-preview {
                padding: 12px;
                border-radius: 8px;
                background: #edf5fc;
                color: #174b78;
                font-size: 14px;
                margin-bottom: 17px;
            }

            .equipment-modal-actions {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                margin-top: 24px;
            }

            .equipment-modal-actions button {
                padding: 11px 18px;
                border: 0;
                border-radius: 8px;
                font-weight: 600;
                cursor: pointer;
            }

            .equipment-cancel {
                background: #edf1f5;
                color: #334155;
            }

            .equipment-save {
                background: #0875d1;
                color: #ffffff;
            }

            .equipment-save:hover {
                background: #0563b5;
            }

            .equipment-save:disabled {
                opacity: .6;
                cursor: wait;
            }

            .equipment-form-message {
                display: none;
                margin-top: 12px;
                padding: 11px;
                border-radius: 8px;
                font-size: 13px;
            }

            .equipment-form-message.error {
                display: block;
                background: #fee2e2;
                color: #991b1b;
            }

            .equipment-form-message.success {
                display: block;
                background: #dcfce7;
                color: #166534;
            }

            /* IDENTIFICAÇÃO DE USO TÉCNICO */

            .technical-badge {
                display: inline-block;
                padding: 5px 10px;
                border-radius: 20px;
                font-size: 12px;
                font-weight: 600;
            }

            .technical-badge.yes {
                background: #dbeafe;
                color: #1d4ed8;
            }

            .technical-badge.no {
                background: #e2e8f0;
                color: #475569;
            }

            /* STATUS */

            .equipment-status {
                display: inline-block;
                padding: 5px 10px;
                border-radius: 20px;
                background: #e2e8f0;
                color: #475569;
                font-size: 11px;
                font-weight: 700;
            }

            .equipment-status.available {
                background: #dcfce7;
                color: #166534;
            }

            .equipment-status.in-use {
                background: #ffedd5;
                color: #9a3412;
            }

            .equipment-status.maintenance {
                background: #fee2e2;
                color: #991b1b;
            }

            /* TEMA ESCURO */

            html[data-theme="dark"] .equipment-modal-content {
                background: #172b43;
                color: #f1f5f9;
            }

            html[data-theme="dark"] .equipment-modal-header p {
                color: #b8c7d8;
            }

            html[data-theme="dark"] .equipment-form-group input,
            html[data-theme="dark"] .equipment-form-group select,
            html[data-theme="dark"] .equipment-form-group textarea {
                background: #102238;
                border-color: #334b65;
                color: #f1f5f9;
            }

            html[data-theme="dark"] .equipment-checkbox span {
                color: #e2e8f0;
            }

            html[data-theme="dark"] .equipment-tag-preview {
                background: #203c59;
                color: #dbeafe;
            }

            html[data-theme="dark"] .equipment-cancel {
                background: #334b65;
                color: #f1f5f9;
            }

            html[data-theme="dark"] .technical-badge.yes {
                background: #153d60;
                color: #93c5fd;
            }

            html[data-theme="dark"] .technical-badge.no {
                background: #334b65;
                color: #e2e8f0;
            }

            html[data-theme="dark"] .equipment-status.available {
                background: #124936;
                color: #86efac;
            }

            html[data-theme="dark"] .equipment-status.in-use {
                background: #57391d;
                color: #fdba74;
            }

            html[data-theme="dark"] .equipment-status.maintenance {
                background: #572b32;
                color: #fca5a5;
            }

            @media (max-width: 520px) {

                .equipment-modal-content {
                    padding: 20px;
                }

                .equipment-modal-actions {
                    flex-direction: column-reverse;
                }

                .equipment-modal-actions button {
                    width: 100%;
                }
            }
        `;

        document.head.appendChild(estilo);
    },

    /* =====================================
       CRIAÇÃO DO MODAL
    ===================================== */

    criarModal() {

        if (document.getElementById("equipmentModal")) return;

        const modal = document.createElement("div");

        modal.id = "equipmentModal";
        modal.className = "equipment-modal";

        modal.innerHTML = `

            <div class="equipment-modal-content">

                <div class="equipment-modal-header">

                    <div>
                        <h2>Novo equipamento</h2>
                        <p>Preencha os dados do patrimônio escolar.</p>
                    </div>

                    <button
                        type="button"
                        class="equipment-modal-close"
                        id="closeEquipmentModal"
                        aria-label="Fechar"
                    >×</button>

                </div>

                <form id="equipmentForm">

                    <div class="equipment-form-group">

                        <label for="equipmentType">
                            Tipo de equipamento
                        </label>

                        <select id="equipmentType" required>

                            <option value="">Selecione o tipo</option>
                            <option value="Notebook">Notebook</option>
                            <option value="Tablet">Tablet</option>

                        </select>

                    </div>

                    <div
                        class="equipment-tag-preview"
                        id="equipmentTagPreview"
                    >
                        Selecione o tipo para gerar a próxima etiqueta.
                    </div>

                    <div class="equipment-form-group" id="brandGroup">

                        <label for="equipmentBrand">Marca</label>

                        <input
                            type="text"
                            id="equipmentBrand"
                            maxlength="100"
                            placeholder="Ex.: Lenovo"
                            required
                        >

                    </div>

                    <div class="equipment-form-group" id="modelGroup">

                        <label for="equipmentModel">Modelo</label>

                        <input
                            type="text"
                            id="equipmentModel"
                            maxlength="100"
                            placeholder="Ex.: ThinkPad"
                            required
                        >

                    </div>

                    <div class="equipment-form-group">

                        <label>Uso técnico?</label>

                        <label
                            class="equipment-checkbox"
                            for="equipmentTechnical"
                        >

                            <input
                                type="checkbox"
                                id="equipmentTechnical"
                            >

                            <span>Equipamento de uso técnico</span>

                        </label>

                    </div>

                    <div class="equipment-form-group">

                        <label for="equipmentObservation">
                            Observação (opcional)
                        </label>

                        <textarea
                            id="equipmentObservation"
                            rows="3"
                            maxlength="500"
                            placeholder="Informações adicionais..."
                        ></textarea>

                    </div>

                    <div
                        id="equipmentFormMessage"
                        class="equipment-form-message"
                        role="status"
                        aria-live="polite"
                    ></div>

                    <div class="equipment-modal-actions">

                        <button
                            type="button"
                            class="equipment-cancel"
                            id="cancelEquipment"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            class="equipment-save"
                            id="saveEquipment"
                        >
                            Cadastrar equipamento
                        </button>

                    </div>

                </form>

            </div>
        `;

        document.body.appendChild(modal);
    },

    /* =====================================
       ABRIR E FECHAR MODAL
    ===================================== */

    abrirModal() {

        const modal = document.getElementById("equipmentModal");
        const formulario = document.getElementById("equipmentForm");

        formulario.reset();

        this.mostrarMensagem("", "");

        document.getElementById("equipmentTagPreview").textContent =
            "Selecione o tipo para gerar a próxima etiqueta.";

        modal.classList.add("open");

        this.atualizarFormulario();
    },

    fecharModal() {

        document.getElementById("equipmentModal")
            ?.classList.remove("open");
    },

    /* =====================================
       FORMULÁRIO POR TIPO
    ===================================== */

    async atualizarFormulario() {

        const tipo = document.getElementById("equipmentType").value;

        const marca = document.getElementById("equipmentBrand");
        const modelo = document.getElementById("equipmentModel");

        const marcaGrupo = document.getElementById("brandGroup");
        const modeloGrupo = document.getElementById("modelGroup");

        const preview = document.getElementById("equipmentTagPreview");

        if (!tipo) {

            marca.value = "";
            modelo.value = "";

            marca.disabled = false;
            modelo.disabled = false;

            marca.required = true;
            modelo.required = true;

            marcaGrupo.style.display = "flex";
            modeloGrupo.style.display = "flex";

            preview.textContent =
                "Selecione o tipo para gerar a próxima etiqueta.";

            return;
        }

        if (tipo === "Tablet") {

            marca.value = "Não informado";
            modelo.value = "Tablet";

            marca.disabled = true;
            modelo.disabled = true;

            marca.required = false;
            modelo.required = false;

            marcaGrupo.style.display = "none";
            modeloGrupo.style.display = "none";

        } else {

            marca.value = "";
            modelo.value = "";

            marca.disabled = false;
            modelo.disabled = false;

            marca.required = true;
            modelo.required = true;

            marcaGrupo.style.display = "flex";
            modeloGrupo.style.display = "flex";
        }

        preview.textContent = "Consultando próxima etiqueta...";

        try {

            const etiqueta = await this.proximaEtiqueta(tipo);

            preview.textContent = `Próxima etiqueta: ${etiqueta}`;

        } catch (erro) {

            console.error("Erro ao consultar etiqueta:", erro);

            preview.textContent =
                erro.message || "Não foi possível consultar a próxima etiqueta.";
        }
    },

    /* =====================================
       GERAÇÃO DA ETIQUETA
    ===================================== */

    async proximaEtiqueta(tipo) {

        const inicio = tipo === "Notebook" ? 1001 : 2001;
        const limite = tipo === "Notebook" ? 1999 : 2999;

        const { data, error } = await supabaseClient
            .from("equipamentos")
            .select("numero_etiqueta")
            .eq("tipo_equipamento", tipo);

        if (error) throw error;

        const etiquetas = (data || [])
            .map(item => Number(item.numero_etiqueta))
            .filter(numero =>
                Number.isInteger(numero) &&
                numero >= inicio &&
                numero <= limite
            );

        const proxima = etiquetas.length
            ? Math.max(...etiquetas) + 1
            : inicio;

        if (proxima > limite) {
            throw new Error(
                "Limite de etiquetas atingido para esse tipo."
            );
        }

        return proxima;
    },

    /* =====================================
       CADASTRAR EQUIPAMENTO
    ===================================== */

    async cadastrar() {

        const botao = document.getElementById("saveEquipment");

        const tipo = document.getElementById("equipmentType").value;

        const marca = document.getElementById("equipmentBrand")
            .value.trim();

        const modelo = document.getElementById("equipmentModel")
            .value.trim();

        const observacao = document.getElementById("equipmentObservation")
            .value.trim();

        // Checkbox retorna diretamente um boolean.
        const usoTecnico = document
            .getElementById("equipmentTechnical").checked;

        if (!tipo) {

            this.mostrarMensagem(
                "Selecione o tipo de equipamento.",
                "error"
            );

            return;
        }

        if (tipo === "Notebook" && (!marca || !modelo)) {

            this.mostrarMensagem(
                "Informe a marca e o modelo do notebook.",
                "error"
            );

            return;
        }

        botao.disabled = true;
        botao.textContent = "Cadastrando...";

        try {

            // Consulta novamente antes de salvar.
            const etiqueta = await this.proximaEtiqueta(tipo);

            const equipamento = {

                numero_etiqueta: String(etiqueta),

                tipo_equipamento: tipo,

                marca: tipo === "Tablet"
                    ? "Não informado"
                    : marca,

                modelo: tipo === "Tablet"
                    ? "Tablet"
                    : modelo,

                uso_tecnico: usoTecnico,

                status: "Disponível",

                observacao: observacao || null
            };

            const { error } = await supabaseClient
                .from("equipamentos")
                .insert(equipamento);

            if (error) throw error;

            this.mostrarMensagem(
                `Equipamento ${etiqueta} cadastrado com sucesso!`,
                "success"
            );

            await this.carregar();

            setTimeout(() => {
                this.fecharModal();
            }, 900);

        } catch (erro) {

            console.error("Erro ao cadastrar equipamento:", erro);

            this.mostrarMensagem(
                erro.message || "Não foi possível cadastrar o equipamento.",
                "error"
            );

        } finally {

            botao.disabled = false;
            botao.textContent = "Cadastrar equipamento";
        }
    },

    /* =====================================
       MENSAGENS DO FORMULÁRIO
    ===================================== */

    mostrarMensagem(mensagem, tipo) {

        const elemento = document.getElementById("equipmentFormMessage");

        if (!elemento) return;

        elemento.textContent = mensagem;
        elemento.className = "equipment-form-message";

        if (tipo) {
            elemento.classList.add(tipo);
        }
    },

    /* =====================================
       BUSCAR EQUIPAMENTOS
    ===================================== */

    async carregar() {

        this.elementos.tabela.innerHTML = `

            <tr>
                <td colspan="7" class="table-empty">
                    Carregando equipamentos...
                </td>
            </tr>

        `;

        try {

            const { data, error } = await supabaseClient
                .from("equipamentos")
                .select(`
                    id_equipamento,
                    marca,
                    modelo,
                    numero_etiqueta,
                    tipo_equipamento,
                    uso_tecnico,
                    status,
                    observacao
                `)
                .order("numero_etiqueta", {
                    ascending: true
                });

            if (error) throw error;

            this.dados = data || [];

            this.atualizarIndicadores();
            this.renderizar();

        } catch (erro) {

            console.error("Erro ao carregar equipamentos:", erro);

            this.elementos.tabela.innerHTML = `

                <tr>
                    <td colspan="7" class="table-empty">
                        Não foi possível carregar os equipamentos.
                        Verifique sua conexão e suas permissões.
                    </td>
                </tr>

            `;
        }
    },

    /* =====================================
       INDICADORES
    ===================================== */

    atualizarIndicadores() {

        const total = this.dados.length;

        const disponiveis = this.dados.filter(
            item => item.status === "Disponível"
        ).length;

        const emUso = this.dados.filter(
            item => item.status === "Em uso"
        ).length;

        const manutencao = this.dados.filter(
            item => item.status === "Manutenção"
        ).length;

        this.elementos.total.textContent = total;
        this.elementos.disponiveis.textContent = disponiveis;
        this.elementos.emUso.textContent = emUso;
        this.elementos.manutencao.textContent = manutencao;
    },

    /* =====================================
       RENDERIZAÇÃO DA TABELA
    ===================================== */

    renderizar() {

        const pesquisa = (
            this.elementos.pesquisa?.value || ""
        ).trim().toLowerCase();

        const tipo = this.elementos.filtroTipo?.value || "";
        const status = this.elementos.filtroStatus?.value || "";

        const filtrados = this.dados.filter(item => {

            const correspondePesquisa = [

                item.numero_etiqueta,
                item.marca,
                item.modelo,
                item.tipo_equipamento

            ].some(valor =>
                String(valor || "")
                    .toLowerCase()
                    .includes(pesquisa)
            );

            const correspondeTipo =
                !tipo || item.tipo_equipamento === tipo;

            const correspondeStatus =
                !status || item.status === status;

            return correspondePesquisa &&
                correspondeTipo &&
                correspondeStatus;
        });

        this.elementos.contador.textContent =
            `${filtrados.length} ${
                filtrados.length === 1
                    ? "registro"
                    : "registros"
            }`;

        this.elementos.rodape.textContent =
            `Exibindo ${filtrados.length} equipamentos`;

        if (filtrados.length === 0) {

            this.elementos.tabela.innerHTML = `

                <tr>
                    <td colspan="7" class="table-empty">
                        Nenhum equipamento encontrado.
                    </td>
                </tr>

            `;

            return;
        }

        this.elementos.tabela.innerHTML = filtrados.map(item => {

            const etiqueta = this.escapar(item.numero_etiqueta);

            const marca = this.escapar(item.marca);

            const modelo = this.escapar(item.modelo);

            const tipoEquipamento = this.escapar(
                item.tipo_equipamento
            );

            const statusEquipamento = this.escapar(item.status);

            const usoTecnico = item.uso_tecnico
                ? `<span class="technical-badge yes">Sim</span>`
                : `<span class="technical-badge no">Não</span>`;

            let classeStatus = "";

            if (item.status === "Disponível") {
                classeStatus = "available";
            } else if (item.status === "Em uso") {
                classeStatus = "in-use";
            } else if (item.status === "Manutenção") {
                classeStatus = "maintenance";
            }

            return `

                <tr>

                    <td>
                        <strong>${etiqueta}</strong>
                    </td>

                    <td>${tipoEquipamento}</td>

                    <td>${marca}</td>

                    <td>${modelo}</td>

                    <td>${usoTecnico}</td>

                    <td>
                        <span class="equipment-status ${classeStatus}">
                            ${statusEquipamento}
                        </span>
                    </td>

                    <td>
                        <span aria-label="Ações ainda não disponíveis">
                            —
                        </span>
                    </td>

                </tr>

            `;

        }).join("");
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

    if (document.body.dataset.page === "equipamentos") {
        Equipamentos.iniciar();
    }

});
