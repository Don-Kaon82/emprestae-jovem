# 💻 Emprestaê Jovem

**Sistema de gerenciamento de equipamentos tecnológicos, empréstimos e manutenção no ambiente escolar.**

## 📌 Sobre o projeto

O **Emprestaê Jovem** é um sistema desenvolvido com o objetivo de facilitar e organizar o gerenciamento dos equipamentos tecnológicos utilizados no ambiente escolar.

A plataforma permite controlar o inventário de equipamentos, registrar empréstimos e devoluções, acompanhar problemas técnicos e consultar o histórico de operações realizadas no sistema.

O projeto busca tornar esses processos mais organizados, acessíveis e transparentes, contribuindo para uma gestão escolar mais eficiente dos recursos tecnológicos.

## 🎯 Objetivos

- Organizar o inventário de equipamentos tecnológicos da instituição.
- Facilitar o registro e o acompanhamento de empréstimos e devoluções.
- Permitir o registro e o acompanhamento de defeitos.
- Auxiliar no controle de manutenção dos equipamentos.
- Gerenciar os usuários e seus respectivos níveis de acesso.
- Manter um histórico das operações realizadas por meio de registros de auditoria.

## ⚙️ Funcionalidades

### 📦 Gerenciamento de equipamentos
- Cadastro e consulta de equipamentos.
- Identificação por número de etiqueta.
- Classificação entre notebooks e tablets.
- Controle de disponibilidade e situação dos equipamentos.
- Acompanhamento de equipamentos em manutenção.

### 🔄 Gerenciamento de empréstimos
- Registro de empréstimos.
- Registro de devoluções.
- Identificação dos equipamentos por número de etiqueta.
- Seleção do responsável pelo empréstimo, conforme o perfil de acesso.
- Consulta ao histórico de empréstimos.

### 🔧 Gerenciamento de defeitos
- Registro de problemas técnicos.
- Classificação dos tipos de defeitos.
- Acompanhamento do andamento da manutenção.
- Atualização do status dos registros.
- Consulta aos equipamentos que apresentam problemas.

### 👥 Gerenciamento de usuários
- Cadastro de usuários pela Gestão Escolar.
- Associação de usuários aos seus respectivos perfis.
- Controle de contas ativas e inativas.
- Gerenciamento de permissões de acesso.

### 📋 Auditoria
- Registro de operações realizadas no sistema.
- Identificação de ações de inserção, atualização e exclusão.
- Consulta ao usuário responsável, quando identificado.
- Histórico de alterações para acompanhamento pela Gestão Escolar.

### 📊 Painel principal
- Indicadores gerais do sistema.
- Resumo de equipamentos e empréstimos.
- Informações sobre defeitos e manutenções.
- Exibição de informações conforme o perfil do usuário.

## 👤 Perfis de acesso

O sistema possui diferentes perfis, com permissões específicas:

| Perfil | Responsabilidade |
|---|---|
| Gestão | Gerenciamento geral do sistema, usuários, equipamentos, empréstimos e auditoria. |
| Suporte Técnico | Acompanhamento e atualização dos registros de defeitos e manutenção. |
| Professor FGB | Consulta de equipamentos e gerenciamento de seus próprios empréstimos e registros de defeitos. |
| Professor Técnico | Acesso às funcionalidades destinadas aos professores, conforme suas permissões. |
| PAEET | Acesso às funcionalidades destinadas ao seu perfil. |

## 🛠️ Tecnologias utilizadas

### Front-end Web
- HTML5
- CSS3
- JavaScript

### Banco de dados e autenticação
- Supabase
- PostgreSQL
- Supabase Auth
- Row Level Security (RLS)

### Desenvolvimento mobile
- Android Studio
- Kotlin

### Controle de versão
- Git
- GitHub

## 🗄️ Banco de dados

O projeto utiliza o PostgreSQL disponibilizado pelo Supabase para armazenar e organizar as informações.

Entre as principais tabelas estão:

- `usuarios`
- `perfis`
- `usuario_perfil`
- `equipamentos`
- `emprestimos`
- `defeitos`
- `auditoria`

O banco também utiliza funções, triggers, views e políticas de segurança para automatizar operações, manter a integridade dos dados e controlar o acesso às informações.

## 🔐 Segurança

A segurança é uma parte importante do projeto. O sistema utiliza:

- Autenticação por meio do Supabase Auth.
- Controle de acesso baseado em perfis.
- Políticas de segurança Row Level Security (RLS).
- Validação das permissões no banco de dados.
- Registro de operações para fins de auditoria.

As permissões são aplicadas conforme o perfil do usuário, respeitando as responsabilidades de cada função dentro do ambiente escolar.

## 📁 Estrutura do projeto

A versão Web utiliza HTML, CSS e JavaScript separados por responsabilidade.

```text
emprestae-jovem-web/
│
├── index.html
│
├── pages/
│   ├── dashboard.html
│   ├── equipamentos.html
│   ├── emprestimos.html
│   ├── defeitos.html
│   ├── usuarios.html
│   ├── auditoria.html
│   └── recuperar-senha.html
│
├── css/
│   ├── dashboard.css
│   ├── equipamentos.css
│   ├── emprestimos.css
│   ├── defeitos.css
│   └── auditoria.css
│
├── js/
│   ├── app.js
│   ├── auth.js
│   ├── dashboard.js
│   ├── theme.js
│   ├── theme-init.js
│   ├── supabase-config.js
│   ├── equipamentos.js
│   ├── emprestimos.js
│   ├── defeitos.js
│   ├── usuarios.js
│   └── auditoria.js
│
└── assets/
    └── icons/
```

*Observação: a estrutura apresentada representa a organização de referência da versão Web e pode sofrer alterações durante o desenvolvimento.*

## ▶️ Como executar o projeto

### 1. Clonar o repositório

```bash
git clone https://github.com/Don-Kaon82/emprestae-jovem.git
```

### 2. Acessar a pasta

```bash
cd emprestae-jovem
```

### 3. Abrir o projeto

Abra a pasta no Visual Studio Code.

É possível executar a versão Web utilizando uma extensão como **Live Server**, iniciando o arquivo `index.html`.

### 4. Configurar o Supabase

Para utilizar a integração com o banco de dados, é necessário configurar as credenciais públicas do projeto Supabase no arquivo de configuração correspondente.

Não publique chaves privadas ou credenciais administrativas no repositório.

## 🎨 Identidade visual

A interface utiliza uma identidade visual baseada em tons de azul e ciano, com elementos em azul-marinho e branco.

O projeto também conta com suporte a temas claro e escuro, buscando oferecer uma experiência consistente e acessível em diferentes dispositivos.

## 🚧 Estado do desenvolvimento

O projeto está em desenvolvimento, com implementação progressiva das funcionalidades e integração com o Supabase.

As funcionalidades são revisadas e testadas durante o desenvolvimento, visando garantir a integridade dos dados, a segurança e o funcionamento adequado dos diferentes perfis de acesso.

## 👨‍💻 Desenvolvedor

Projeto desenvolvido como parte de atividades acadêmicas do curso técnico em Desenvolvimento de Sistemas.

**Emprestaê Jovem — Tecnologia a serviço da educação.**

---

© 2026 Emprestaê Jovem. Todos os direitos reservados.
