import { consultarPrevisaoEntrega } from "../services/previsaoEntregaService";

// ==========================================
// TESTAR BLOQUEIOS REAIS DO SUPABASE
// ==========================================

const testarBloqueiosEntrega = async () => {
  console.log("========== TESTE DE ENTREGAS ==========");

  // Pedido realizado em 15/12/2026 às 10h
  const dataPedido = new Date("2026-12-15T10:00:00-03:00");

  // Cidades cadastradas no Supabase
  const cidades = [
    {
      nome: "Volta Redonda",
      ibge: "3306305",
      esperado: "2027-01-02",
    },
    {
      nome: "Barra Mansa",
      ibge: "3300407",
      esperado: "2026-12-19",
    },
  ];

  for (const cidade of cidades) {
    try {
      console.log(`\nConsultando ${cidade.nome}...`);

      const resultado = await consultarPrevisaoEntrega(cidade.ibge, dataPedido);

      console.log("Resultado completo:", resultado);

      console.log("Previsão calculada:", resultado.dataEntrega);
      console.log("Previsão esperada:", cidade.esperado);

      const aprovado = resultado.dataEntrega === cidade.esperado;

      console.log(
        aprovado
          ? `✅ TESTE APROVADO: ${cidade.nome}`
          : `❌ TESTE REPROVADO: ${cidade.nome}`,
      );
    } catch (error) {
      console.error(`❌ ERRO AO CONSULTAR ${cidade.nome}:`, error);
    }
  }

  console.log("========== FIM DOS TESTES ==========");
};

testarBloqueiosEntrega();
