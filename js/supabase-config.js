
/* =========================================
   EMPRESTAÊ JOVEM
   Configuração do Supabase
========================================= */

const SUPABASE_URL = "https://anmdnnfguowverkpmrcx.supabase.co";

// Substitua pelo Publishable Key do seu projeto.
const SUPABASE_ANON_KEY = "sb_publishable_XpVxKaSZV_qfrCRC6wMsbw_GJk25ja3";

// Inicializa o cliente Supabase.
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

/* Teste básico da conexão com o Supabase */
console.log(
    "Cliente Supabase inicializado:",
    Boolean(supabaseClient)
);