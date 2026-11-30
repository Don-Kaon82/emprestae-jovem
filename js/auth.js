
/* =========================================
   EMPRESTAÊ JOVEM
   Autenticação com Supabase
========================================= */

const Auth = {

    // Realiza o login.
    async login(email, senha) {

        if (!email || !senha) {
            throw new Error("Preencha o e-mail e a senha.");
        }

        const { data, error } = await supabaseClient.auth
            .signInWithPassword({
                email: email.trim(),
                password: senha
            });

        if (error) {
            throw new Error("E-mail ou senha incorretos.");
        }

        try {
            const perfil = await this.buscarPerfil(data.user.id);

            if (!perfil.ativo) {
                throw new Error("Esta conta está desativada.");
            }

            return {
                usuario: data.user,
                perfil: perfil
            };

        } catch (erro) {
            await supabaseClient.auth.signOut();
            throw erro;
        }
    },

    // Consulta os dados do usuário e seus perfis.
    async buscarPerfil(idUsuario) {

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
            .eq("id_usuario", idUsuario)
            .single();

        if (error || !data) {
            throw new Error(
                "Não foi possível localizar seu cadastro."
            );
        }

        const perfis = (data.usuario_perfil || [])
            .map(item => item.perfis?.nome_perfil)
            .filter(Boolean);

        if (!perfis.length) {
            throw new Error(
                "Sua conta ainda não possui um perfil cadastrado."
            );
        }

        return {
            id_usuario: data.id_usuario,
            nome_completo: data.nome_completo,
            ativo: data.ativo,
            perfis: perfis
        };
    },

    // Verifica se existe uma sessão ativa.
    async verificarSessao() {

        const { data, error } = await supabaseClient.auth
            .getSession();

        if (error) {
            throw error;
        }

        if (!data.session) {
            return null;
        }

        try {
            const perfil = await this.buscarPerfil(
                data.session.user.id
            );

            if (!perfil.ativo) {
                await supabaseClient.auth.signOut();
                return null;
            }

            return {
                usuario: data.session.user,
                perfil: perfil
            };

        } catch (erro) {
            await supabaseClient.auth.signOut();
            return null;
        }
    },

    // Encerra a sessão.
    async logout() {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            throw error;
        }

        window.location.href = "../index.html";
    }
};

/* =========================================
   INTEGRAÇÃO COM O FORMULÁRIO DE LOGIN
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const formulario = document.getElementById("loginForm");
    const campoEmail = document.getElementById("email");
    const campoSenha = document.getElementById("password");
    const feedback = document.getElementById("loginFeedback");
    const botaoEntrar = formulario?.querySelector(
        ".login-button"
    );

    if (!formulario || !campoEmail || !campoSenha) {
        return;
    }

    // Usa captura para impedir o envio temporário antigo do theme.js.
    formulario.addEventListener("submit", async (evento) => {

        evento.preventDefault();
        evento.stopImmediatePropagation();

        if (botaoEntrar) {
            botaoEntrar.disabled = true;
            botaoEntrar.textContent = "Verificando acesso...";
        }

        if (feedback) {
            feedback.textContent = "";
            feedback.className = "";
        }

        try {

            const resultado = await Auth.login(
                campoEmail.value,
                campoSenha.value
            );

            if (feedback) {
                feedback.textContent = "Login realizado com sucesso!";
            }

            // Redireciona para o painel principal.
            window.location.href = "pages/dashboard.html";

        } catch (erro) {

            if (feedback) {
                feedback.textContent = erro.message;
                feedback.className = "error";
            }

            if (botaoEntrar) {
                botaoEntrar.disabled = false;
                botaoEntrar.textContent = "Entrar";
            }

        }

    }, true);

});