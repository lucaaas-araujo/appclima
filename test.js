import { buscarDadosClima, buscarClimaMultiplasCidades } from "./api.js";

function validar(condicao, mensagemOk, mensagemErro) {
    if (condicao) {
        console.log(`OK: ${mensagemOk}`);
        return;
    }

    console.error(`ERRO: ${mensagemErro}`);
}

async function testarCidadeValida() {
    const dados = await buscarDadosClima("Sao Paulo");

    validar(
        dados && dados.hoje && dados.previsao.length > 0,
        "cidade valida retornou clima, dados do dia e previsao",
        "cidade valida retornou dados incompletos"
    );
}

async function testarCidadeInexistente() {
    const dados = await buscarDadosClima("cidade_sem_nome_123456");

    validar(
        dados === null,
        "cidade inexistente foi tratada com null",
        "cidade inexistente deveria retornar null"
    );
}

async function testarEntradaVazia() {
    const dados = await buscarDadosClima("");

    validar(
        dados === null,
        "entrada vazia foi bloqueada",
        "entrada vazia deveria retornar null"
    );
}

async function testarComparacao() {
    const dados = await buscarClimaMultiplasCidades(["Recife", "Curitiba", "Santos"]);

    validar(
        Array.isArray(dados) && dados.length === 3,
        "busca com multiplas cidades retornou uma lista",
        "busca multipla retornou formato inesperado"
    );
}

async function executarTestes() {
    console.log("=== Testes ClimaLab ===");
    await testarCidadeValida();
    await testarCidadeInexistente();
    await testarEntradaVazia();
    await testarComparacao();
    console.log("=== Fim dos testes ===");
}

executarTestes();
