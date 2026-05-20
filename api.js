const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

function criarUrl(base, parametros) {
    const url = new URL(base);

    Object.entries(parametros).forEach(([chave, valor]) => {
        url.searchParams.set(chave, valor);
    });

    return url.toString();
}

async function buscarJson(url) {
    const resposta = await fetch(url);

    if (!resposta.ok) {
        throw new Error(`Resposta inesperada: ${resposta.status}`);
    }

    return resposta.json();
}

function formatarPrevisao(dadosDiarios) {
    return dadosDiarios.time.map((data, indice) => ({
        data,
        codigo: dadosDiarios.weathercode[indice],
        minima: Math.round(dadosDiarios.temperature_2m_min[indice]),
        maxima: Math.round(dadosDiarios.temperature_2m_max[indice]),
        chuva: dadosDiarios.precipitation_probability_max?.[indice] ?? 0,
        vento: Math.round(dadosDiarios.windspeed_10m_max?.[indice] ?? 0),
        nascerDoSol: dadosDiarios.sunrise?.[indice],
        porDoSol: dadosDiarios.sunset?.[indice]
    }));
}

export async function buscarDadosClima(cidade) {
    const termo = cidade.trim();

    if (!termo) {
        return null;
    }

    try {
        const urlGeocoding = criarUrl(GEOCODING_URL, {
            name: termo,
            count: 1,
            language: "pt",
            format: "json"
        });

        const dadosGeocoding = await buscarJson(urlGeocoding);
        const local = dadosGeocoding.results?.[0];

        if (!local) {
            return null;
        }

        const urlClima = criarUrl(FORECAST_URL, {
            latitude: local.latitude,
            longitude: local.longitude,
            current_weather: true,
            daily: "weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,windspeed_10m_max,sunrise,sunset",
            timezone: "auto"
        });

        const dadosClima = await buscarJson(urlClima);
        const atual = dadosClima.current_weather;
        const previsao = formatarPrevisao(dadosClima.daily);
        const hoje = previsao[0];

        return {
            cidade: local.name,
            regiao: local.admin1 || local.country || "Regiao nao informada",
            pais: local.country || "",
            latitude: local.latitude,
            longitude: local.longitude,
            temperaturaAtual: Math.round(atual?.temperature ?? hoje.maxima),
            codigoAtual: atual?.weathercode ?? hoje.codigo,
            ventoAtual: Math.round(atual?.windspeed ?? hoje.vento),
            atualizadoEm: atual?.time,
            hoje,
            previsao
        };
    } catch (erro) {
        console.error("Falha ao consultar clima:", erro);
        return undefined;
    }
}

export function buscarClimaMultiplasCidades(cidades) {
    return Promise.all(cidades.map((cidade) => buscarDadosClima(cidade)));
}