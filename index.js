import { buscarClimaMultiplasCidades } from "./api.js";

const climaTexto = {
    0: "Ceu aberto",
    1: "Poucas nuvens",
    2: "Sol entre nuvens",
    3: "Nublado",
    45: "Nevoeiro",
    48: "Nevoeiro gelado",
    51: "Garoa leve",
    53: "Garoa moderada",
    55: "Garoa forte",
    61: "Chuva leve",
    63: "Chuva moderada",
    65: "Chuva forte",
    71: "Neve leve",
    73: "Neve moderada",
    75: "Neve forte",
    80: "Pancadas leves",
    81: "Pancadas moderadas",
    82: "Pancadas fortes",
    95: "Trovoadas"
};

const perfis = {
    passeio: {
        titulo: "Passeio",
        temperaturaIdeal: [20, 29],
        ventoLimite: 28,
        chuvaPeso: 0.75,
        dicaBoa: "Bom para caminhar sem pressa.",
        dicaRuim: "Melhor ter plano coberto por perto."
    },
    treino: {
        titulo: "Treino",
        temperaturaIdeal: [16, 25],
        ventoLimite: 22,
        chuvaPeso: 0.9,
        dicaBoa: "Boa janela para atividade ao ar livre.",
        dicaRuim: "Treino indoor pode render melhor."
    },
    viagem: {
        titulo: "Viagem",
        temperaturaIdeal: [18, 30],
        ventoLimite: 34,
        chuvaPeso: 0.6,
        dicaBoa: "Clima equilibrado para roteiro externo.",
        dicaRuim: "Vale revisar bagagem e deslocamentos."
    }
};

const form = document.getElementById("weather-form");
const campoCidade = document.getElementById("city-input");
const botaoBusca = document.getElementById("fetch-weather");
const resultado = document.getElementById("weather-result");
const melhorCidade = document.getElementById("best-city");
const riscoChuva = document.getElementById("rain-risk");
const picoCalor = document.getElementById("heat-peak");
const atalhos = document.querySelectorAll("[data-city]");

function textoClima(codigo) {
    return climaTexto[codigo] || "Clima variavel";
}

function cidadesDigitadas(valor) {
    return valor
        .split(",")
        .map((cidade) => cidade.trim())
        .filter(Boolean)
        .slice(0, 5);
}

function perfilSelecionado() {
    const marcado = document.querySelector("input[name='profile']:checked");
    return marcado?.value || "passeio";
}

function formatarData(data) {
    return new Intl.DateTimeFormat("pt-BR", {
        weekday: "short",
        day: "2-digit"
    }).format(new Date(`${data}T12:00:00`));
}

function formatarHora(dataHora) {
    if (!dataHora) {
        return "--";
    }

    return new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
    }).format(new Date(dataHora));
}

function penalidadeTemperatura(temperatura, ideal) {
    const [minima, maxima] = ideal;

    if (temperatura >= minima && temperatura <= maxima) {
        return 0;
    }

    return temperatura < minima
        ? (minima - temperatura) * 3
        : (temperatura - maxima) * 4;
}

function calcularNota(dados, perfil) {
    const hoje = dados.hoje;
    const chuva = hoje.chuva * perfil.chuvaPeso;
    const vento = Math.max(0, hoje.vento - perfil.ventoLimite) * 1.8;
    const temperatura = penalidadeTemperatura(dados.temperaturaAtual, perfil.temperaturaIdeal);
    const climaPesado = [55, 65, 80, 81, 82, 95].includes(dados.codigoAtual) ? 18 : 0;

    return Math.max(0, Math.min(100, Math.round(100 - chuva - vento - temperatura - climaPesado)));
}

function classificarNota(nota) {
    if (nota >= 82) return "excelente";
    if (nota >= 65) return "bom";
    if (nota >= 45) return "atencao";
    return "ruim";
}

function criarRecomendacao(dados, nota, perfil) {
    if (nota >= 75) {
        return perfil.dicaBoa;
    }

    if (dados.hoje.chuva >= 55) {
        return "Chuva pode atrapalhar. Leve capa ou escolha lugares fechados.";
    }

    if (dados.temperaturaAtual >= 32) {
        return "Calor forte. Hidratacao e horarios mais frescos ajudam bastante.";
    }

    if (dados.hoje.vento >= 35) {
        return "Vento acima do confortavel. Evite planos muito expostos.";
    }

    return perfil.dicaRuim;
}

function enriquecerResultado(dados, perfil) {
    const nota = calcularNota(dados, perfil);

    return {
        ...dados,
        nota,
        classeNota: classificarNota(nota),
        recomendacao: criarRecomendacao(dados, nota, perfil)
    };
}

function renderizarCarregando(total) {
    resultado.innerHTML = `
        <div class="state-card">
            <div class="pulse"></div>
            <h2>Analisando ${total} destino${total > 1 ? "s" : ""}</h2>
            <p>Coletando clima atual, chuva, vento e previsao dos proximos dias.</p>
        </div>
    `;
}

function renderizarMensagem(titulo, texto) {
    resultado.innerHTML = `
        <div class="state-card warning">
            <h2>${titulo}</h2>
            <p>${texto}</p>
        </div>
    `;
}

function atualizarPainel(lista) {
    if (lista.length === 0) {
        melhorCidade.textContent = "--";
        riscoChuva.textContent = "--";
        picoCalor.textContent = "--";
        return;
    }

    const melhor = [...lista].sort((a, b) => b.nota - a.nota)[0];
    const chuvoso = [...lista].sort((a, b) => b.hoje.chuva - a.hoje.chuva)[0];
    const quente = [...lista].sort((a, b) => b.temperaturaAtual - a.temperaturaAtual)[0];

    melhorCidade.textContent = `${melhor.cidade} (${melhor.nota})`;
    riscoChuva.textContent = `${chuvoso.cidade} ${chuvoso.hoje.chuva}%`;
    picoCalor.textContent = `${quente.cidade} ${quente.temperaturaAtual}C`;
}

function criarLinhaPrevisao(dia) {
    const faixa = Math.max(8, Math.min(100, dia.maxima + 20));

    return `
        <li>
            <span>${formatarData(dia.data)}</span>
            <div class="bar-track" aria-hidden="true">
                <i style="width: ${faixa}%"></i>
            </div>
            <strong>${dia.minima} / ${dia.maxima}C</strong>
        </li>
    `;
}

function criarCard(dados, posicao, perfil) {
    return `
        <article class="city-card ${dados.classeNota}">
            <div class="rank">#${posicao + 1}</div>

            <header class="city-header">
                <div>
                    <p class="kicker">${dados.regiao}${dados.pais ? `, ${dados.pais}` : ""}</p>
                    <h2>${dados.cidade}</h2>
                </div>
                <div class="score">
                    <span>${dados.nota}</span>
                    <small>/100</small>
                </div>
            </header>

            <div class="temperature-row">
                <strong>${dados.temperaturaAtual}C</strong>
                <p>${textoClima(dados.codigoAtual)}</p>
            </div>

            <p class="recommendation">${dados.recomendacao}</p>

            <dl class="data-grid">
                <div>
                    <dt>Plano</dt>
                    <dd>${perfil.titulo}</dd>
                </div>
                <div>
                    <dt>Chuva</dt>
                    <dd>${dados.hoje.chuva}%</dd>
                </div>
                <div>
                    <dt>Vento</dt>
                    <dd>${dados.hoje.vento} km/h</dd>
                </div>
                <div>
                    <dt>Sol</dt>
                    <dd>${formatarHora(dados.hoje.nascerDoSol)} - ${formatarHora(dados.hoje.porDoSol)}</dd>
                </div>
            </dl>

            <ol class="forecast">
                ${dados.previsao.slice(0, 5).map(criarLinhaPrevisao).join("")}
            </ol>
        </article>
    `;
}

function criarCardErro(cidade) {
    return `
        <article class="city-card missing">
            <div class="rank">?</div>
            <h2>${cidade}</h2>
            <p>Nao foi possivel localizar essa cidade. Confira a escrita e tente novamente.</p>
        </article>
    `;
}

async function analisarClima(evento) {
    evento?.preventDefault();

    const cidades = cidadesDigitadas(campoCidade.value);
    const perfil = perfis[perfilSelecionado()];

    if (cidades.length === 0) {
        renderizarMensagem("Busca vazia", "Digite pelo menos uma cidade para iniciar a analise.");
        campoCidade.focus();
        return;
    }

    renderizarCarregando(cidades.length);
    botaoBusca.disabled = true;

    const respostas = await buscarClimaMultiplasCidades(cidades);

    botaoBusca.disabled = false;

    if (!respostas) {
        renderizarMensagem("Sem resposta da API", "A consulta nao respondeu agora. Tente novamente em alguns instantes.");
        return;
    }

    const encontrados = respostas
        .filter(Boolean)
        .map((dados) => enriquecerResultado(dados, perfil))
        .sort((a, b) => b.nota - a.nota);

    atualizarPainel(encontrados);

    const cardsValidos = encontrados.map((dados, indice) => criarCard(dados, indice, perfil));
    const cardsErro = respostas
        .map((dados, indice) => dados ? "" : criarCardErro(cidades[indice]))
        .filter(Boolean);

    resultado.innerHTML = [...cardsValidos, ...cardsErro].join("");
}

form.addEventListener("submit", analisarClima);

document.querySelectorAll("input[name='profile']").forEach((opcao) => {
    opcao.addEventListener("change", () => {
        if (campoCidade.value.trim()) {
            analisarClima();
        }
    });
});

atalhos.forEach((atalho) => {
    atalho.addEventListener("click", () => {
        campoCidade.value = atalho.dataset.city;
        analisarClima();
    });
});
