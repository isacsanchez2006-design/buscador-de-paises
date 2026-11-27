const searchInput = document.querySelector("#search");
const form = document.querySelector("form");
const container = document.querySelector(".container");

const API_URL =
  "https://raw.githubusercontent.com/mledoze/countries/master/countries.json";
const WEATHER_API_KEY = "55e8eb2396b15c30201476cc629798aa";

const POPULATIONS = {
  VE: 28435940,
  ES: 47351567,
  CO: 50882891,
  AR: 45376763,
  MX: 128932753,
  PE: 32971854,
  CL: 19116201,
  EC: 17643054,
  BO: 11673021,
  UY: 3473730,
  PY: 7132538,
  BR: 212559417,
  PA: 4314767,
  CR: 5094118,
  NI: 6624554,
  HN: 9904607,
  SV: 6486205,
  GT: 16858333,
  CU: 11326616,
  DO: 10847910,
  PR: 3194034,
  US: 331449281,
  CA: 38005238,
  FR: 67391582,
  DE: 83240525,
  IT: 59554023,
  GB: 67215293,
  PT: 10298252,
  NL: 17441139,
  BE: 11555997,
  CH: 8636896,
  AT: 8917205,
  SE: 10379295,
  NO: 5379475,
  DK: 5831404,
  FI: 5530719,
  PL: 37958138,
  RO: 19286123,
  GR: 10715549,
  IE: 4994724,
  HU: 9749763,
  CZ: 10698896,
  UA: 44134693,
  RU: 144104080,
  JP: 125836021,
  CN: 1411778724,
  KR: 51780579,
  KP: 25778816,
  IN: 1380004385,
  ID: 273523615,
  PK: 220892340,
  BD: 164689383,
  PH: 109581078,
  VN: 97338579,
  TH: 69799978,
  MY: 32365999,
  SG: 5685807,
  TR: 84339067,
  SA: 34813871,
  AE: 9890402,
  IL: 9217200,
  EG: 102334404,
  MA: 36910560,
  DZ: 43851044,
  NG: 206139589,
  ZA: 59308690,
  KE: 53771296,
  AU: 25687041,
  NZ: 5084300,
};

let countries = [];
let lastFiltered = [];

if (form) {
  form.addEventListener("submit", function (e) {
    e.preventDefault();
  });
}

function getFlag(item) {
  if (item.cca2) {
    return "https://flagcdn.com/" + item.cca2.toLowerCase() + ".svg";
  }
  return "";
}

function getCapital(item) {
  if (Array.isArray(item.capital) && item.capital.length > 0) {
    return item.capital[0];
  }
  return "Sin capital";
}

function getPopulation(item) {
  const code = item.cca2 ? item.cca2.toUpperCase() : "";
  if (POPULATIONS[code]) {
    return POPULATIONS[code];
  }
  if (typeof item.population === "number" && item.population > 0) {
    return item.population;
  }
  return null;
}

function formatCountry(item) {
  const commonName = item.name && item.name.common ? item.name.common : "País";
  const spanishName =
    item.translations && item.translations.spa && item.translations.spa.common
      ? item.translations.spa.common
      : "";

  return {
    name: commonName,
    spanishName: spanishName,
    displayName: spanishName || commonName,
    flag: getFlag(item),
    capital: getCapital(item),
    population: getPopulation(item),
    region: item.region || "Sin región",
    subregion: item.subregion || "",
    timezone:
      Array.isArray(item.timezones) && item.timezones.length > 0
        ? item.timezones[0]
        : "",
    coords: Array.isArray(item.latlng) ? item.latlng : [],
  };
}

async function getCountries() {
  try {
    const res = await fetch(API_URL);
    const data = await res.json();
    countries = data.map(formatCountry);

    if (searchInput.value.trim() !== "") {
      renderResults(filterCountries(searchInput.value));
    }
  } catch (error) {
    console.log(error);
    container.innerHTML =
      '<p class="status-msg">Error al cargar los países desde la API.</p>';
  }
}

function filterCountries(query) {
  const text = query.trim().toLowerCase();
  return countries.filter(function (country) {
    return (
      country.name.toLowerCase().includes(text) ||
      country.spanishName.toLowerCase().includes(text)
    );
  });
}

async function showWeather(weatherBox, lat, lon) {
  if (typeof lat !== "number" || typeof lon !== "number") {
    weatherBox.textContent = "Sin coordenadas para clima";
    return;
  }

  try {
    const url =
      "https://api.openweathermap.org/data/2.5/weather?lat=" +
      lat +
      "&lon=" +
      lon +
      "&units=metric&lang=es&appid=" +
      WEATHER_API_KEY;
    const res = await fetch(url);
    const weather = await res.json();

    const description =
      weather.weather && weather.weather[0]
        ? weather.weather[0].description
        : "";
    const icon =
      weather.weather && weather.weather[0] ? weather.weather[0].icon : "";
    const temp = weather.main ? weather.main.temp : "";
    const iconHtml = icon
      ? '<img src="https://openweathermap.org/img/wn/' +
        icon +
        '@2x.png" alt="' +
        description +
        '" />'
      : "";

    weatherBox.innerHTML =
      iconHtml +
      "<span>" +
      description +
      "</span>" +
      "<span>|</span>" +
      "<span>" +
      temp +
      " Celcius</span>";
  } catch (error) {
    console.log(error);
    weatherBox.textContent = "Clima no disponible";
  }
}

async function renderSingleCountry(country, showBackButton) {
  const popText =
    typeof country.population === "number"
      ? country.population.toLocaleString("es-ES") + " habitantes"
      : "Sin datos";

  const lat = country.coords[0];
  const lon = country.coords[1];

  const backBtnHtml = showBackButton
    ? '<button type="button" id="back-to-grid" style="margin-top: 1rem; padding: 0.5rem 0.9rem; border-radius: 6px; background-color: rgba(255, 255, 255, 0.14); color: #fff; cursor: pointer;">← Volver a resultados</button>'
    : "";

  container.innerHTML =
    '<article class="country-detail">' +
    '<div class="country-flag-box">' +
    '<img class="flag" src="' +
    country.flag +
    '" alt="Bandera de ' +
    country.displayName +
    '" />' +
    '<div class="weather-strip" id="weather-box"><span>Cargando clima...</span></div>' +
    "</div>" +
    '<div class="country-info">' +
    "<h2>" +
    country.displayName +
    "</h2>" +
    "<p>" +
    country.capital +
    "</p>" +
    "<p>" +
    popText +
    "</p>" +
    "<p>" +
    country.region +
    "</p>" +
    (country.subregion ? "<p>" + country.subregion + "</p>" : "") +
    (country.timezone ? "<p>" + country.timezone + "</p>" : "") +
    backBtnHtml +
    "</div>" +
    "</article>";

  if (showBackButton) {
    const backBtn = document.getElementById("back-to-grid");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        renderResults(lastFiltered);
      });
    }
  }

  const weatherBox = document.getElementById("weather-box");
  await showWeather(weatherBox, lat, lon);
}

function renderResults(filtered) {
  lastFiltered = filtered;
  const query = searchInput.value.trim();

  if (query === "") {
    container.innerHTML = "";
    return;
  }

  if (filtered.length > 10) {
    container.innerHTML =
      '<p class="status-msg">Demasiados paises, especifica mejor tu busqueda</p>';
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = '<p class="status-msg">No se encontraron países.</p>';
    return;
  }

  if (filtered.length > 1) {
    const cardsHtml = filtered
      .map(function (country, index) {
        return (
          '<article class="country-card" data-index="' +
          index +
          '" style="cursor: pointer;">' +
          '<img class="card-flag" src="' +
          country.flag +
          '" alt="Bandera de ' +
          country.displayName +
          '" />' +
          "<h3>" +
          country.displayName +
          "</h3>" +
          "</article>"
        );
      })
      .join("");

    container.innerHTML = '<div class="countries-grid">' + cardsHtml + "</div>";

    document.querySelectorAll(".country-card").forEach(function (card) {
      card.addEventListener("click", function () {
        const index = Number(card.getAttribute("data-index"));
        if (filtered[index]) {
          renderSingleCountry(filtered[index], true);
        }
      });
    });

    return;
  }

  renderSingleCountry(filtered[0], false);
}

searchInput.addEventListener("input", function (e) {
  renderResults(filterCountries(e.target.value));
});

getCountries();
