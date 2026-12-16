const fs = require("fs");
const path = require("path");

const raiz = __dirname;

const extensoes = [".jsx", ".js", ".css", ".json"];

const pastasIgnoradas = ["node_modules", "dist", ".git", ".vite"];

const arquivos = [];

function buscarArquivos(diretorio) {
  if (!fs.existsSync(diretorio)) return;

  const itens = fs.readdirSync(diretorio, {
    withFileTypes: true,
  });

  for (const item of itens) {
    const caminho = path.join(diretorio, item.name);

    if (item.isDirectory()) {
      if (!pastasIgnoradas.includes(item.name)) {
        buscarArquivos(caminho);
      }
    } else if (item.isFile() && extensoes.includes(path.extname(item.name))) {
      arquivos.push(caminho);
    }
  }
}

// Buscar arquivos da pasta src
buscarArquivos(path.join(raiz, "src"));

// Incluir configurações principais
const configuracoes = ["package.json", "vite.config.js", "vite.config.ts"];

for (const nome of configuracoes) {
  const caminho = path.join(raiz, nome);

  if (fs.existsSync(caminho)) {
    arquivos.push(caminho);
  }
}

const saida = path.join(raiz, "ProjetoEcomJean_Codigo.txt");

let conteudo = "";

for (const arquivo of arquivos.sort()) {
  const caminhoRelativo = path.relative(raiz, arquivo);

  conteudo += "\n" + "=".repeat(70) + "\n";
  conteudo += `ARQUIVO: ${caminhoRelativo}\n`;
  conteudo += "=".repeat(70) + "\n\n";

  conteudo += fs.readFileSync(arquivo, "utf8");
  conteudo += "\n";
}

fs.writeFileSync(saida, conteudo, "utf8");

console.log("Arquivo gerado com sucesso!");
console.log(`Total de arquivos: ${arquivos.length}`);
console.log(`Local: ${saida}`);
