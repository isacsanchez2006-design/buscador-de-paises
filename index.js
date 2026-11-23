const searchInput = document.querySelector("#search");
const form = document.querySelector("form");
const container = document.querySelector(".container");

const API_URL = "https://api.restcountries.com/countries/v5";
const API_KEY = "rc_live_d19b0b269f5c4623a42060a4c777aa24";
const WEATHER_API_KEY = "55e8eb2396b15c30201476cc629798aa";

let countries = [];
let lastFiltered = [];

if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
  });
}

function getFlagUrl(item) {
  if (!item || typeof item !== "object") {
    return "";
  }

  if (typeof item.flag === "string") {
    return item.flag;
  }

  const flagObj = item.flag || item.flags;
  if (flagObj && typeof flagObj === "object") {
    return (
      flagObj.url_svg ||
      flagObj.url_png ||
      flagObj.svg ||
      flagObj.png ||
      flagObj.url ||
      Object.values(flagObj).find(
        (v) => typeof v === "string" && v.startsWith("http"),
      ) ||
      ""
    );
  }

  return "";
}

function getFlagEmoji(item) {
  if (!item || typeof item !== "object") {
    return "";
  }
  return item?.flag?.emoji || item?.emoji || "";
}

function getCapital(item) {
  const list = Array.isArray(item?.capitals)
    ? item.capitals
    : Array.isArray(item?.capital)
      ? item.capital
      : item?.capital
        ? [item.capital]
        : [];

  for (const cap of list) {
    if (typeof cap === "string" && cap.trim()) {
      return cap.trim();
    }
    if (cap && typeof cap === "object") {
      const name =
        cap.name || cap.common || cap.title || cap.capital || cap.value;
      if (typeof name === "string" && name.trim()) {
        return name.trim();
      }
    }
  }

  return "Sin capital";
}

function getCoords(item) {
  if (item?.coordinates && typeof item.coordinates === "object") {
    const lat = item.coordinates.lat ?? item.coordinates.latitude;
    const lon =
      item.coordinates.lng ??
      item.coordinates.lon ??
      item.coordinates.longitude;
    if (typeof lat === "number" && typeof lon === "number") {
      return [lat, lon];
    }
  }

  const coords = item?.capitalInfo?.latlng || item?.latlng || [];
  if (Array.isArray(coords) && coords.length >= 2) {
    return [coords[0], coords[1]];
  }

  return [];
}

function normalizeCountry(item) {
  const namesObj = item?.names || {};
  const commonName =
    namesObj.common ||
    namesObj.official ||
    item?.name?.common ||
    item?.name ||
    "País";

  const spanishName =
    namesObj.translations?.spa?.common ||
    item?.translations?.spa?.common ||
    item?.translations?.es?.common ||
    "";

  const population =
    typeof item?.population === "number" ? item.population : null;

  return {
    raw: item,
    name: commonName,
    spanishName: spanishName,
    displayName: spanishName || commonName,
    flag: getFlagUrl(item),
    flagEmoji: getFlagEmoji(item),
    capital: getCapital(item),
    population: population,
    region: item?.region || "Sin región",
    subregion: item?.subregion || "",
    timezone: Array.isArray(item?.timezones) ? item.timezones[0] : "",
    coords: getCoords(item),
  };
}

function renderFlag(country, className) {
  if (country.flag) {
    return `<img class="${className}" src="${country.flag}" alt="Bandera de ${country.displayName}" />`;
  }

  const fallback = country.flagEmoji
    ? `<span style="font-size: 3rem;">${country.flagEmoji}</span>`
    : `<span style="font-size: 0.95rem;">Sin imagen de bandera</span>`;

  return `
    <div class="${className}" style="width: 100%; min-height: 150px; display: flex; align-items: center; justify-content: center; background-color: rgba(255, 255, 255, 0.04);">
      ${fallback}
    </div>
  `;
}

async function getCountries() {
  try {
    let allItems = [];
    let offset = 0;
    const limit = 100;
    let hasMore = true;
    let pages = 0;

    while (hasMore && pages < 10) {
      const separator = API_URL.includes("?") ? "&" : "?";
      const url = `${API_URL}${separator}limit=${limit}&offset=${offset}`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status}`);
      }

      const data = await response.json();
      pages += 1;

      if (Array.isArray(data)) {
        allItems = data;
        hasMore = false;
      } else if (data?.data && Array.isArray(data.data.objects)) {
        const pageObjects = data.data.objects;
        allItems = allItems.concat(pageObjects);
        offset += pageObjects.length;
        hasMore = pageObjects.length === limit;
      } else if (Array.isArray(data?.data)) {
        allItems = data.data;
        hasMore = false;
      } else {
        hasMore = false;
      }
    }

    countries = allItems.map(normalizeCountry);
  } catch (error) {
    console.error(error);
    container.innerHTML = `<p class="status-msg">Error al cargar los países desde la API.</p>`;
  }
}

async function getWeather(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&lang=es&appid=${WEATHER_API_KEY}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status}`);
  }

  return response.json();
}

async function showWeather(weatherBox, lat, lon) {
  if (!WEATHER_API_KEY || WEATHER_API_KEY === "TU_API_KEY_DE_OPEN_WEATHER") {
    weatherBox.textContent = "Configura tu API key de OpenWeather";
    return;
  }

  if (typeof lat !== "number" || typeof lon !== "number") {
    weatherBox.textContent = "Sin coordenadas para clima";
    return;
  }

  try {
    const weather = await getWeather(lat, lon);
    const temp = weather.main?.temp;
    const description = weather.weather?.[0]?.description || "";
    const icon = weather.weather?.[0]?.icon;
    const iconHtml = icon
      ? `<img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${description}" />`
      : "";

    weatherBox.innerHTML = `
      ${iconHtml}
      <span>${description}</span>
      <span>|</span>
      <span>${temp} Celcius</span>
    `;
  } catch (error) {
    console.error(error);
    weatherBox.textContent = "Clima no disponible";
  }
}

async function renderSingleCountry(country, showBackButton = false) {
  const populationText =
    typeof country.population === "number"
      ? `${country.population.toLocaleString("es-ES")} habitantes`
      : "Sin datos";

  const [lat, lon] = Array.isArray(country.coords) ? country.coords : [];

  const backButtonHtml = showBackButton
    ? `<button type="button" id="back-to-grid" style="margin-top: 1rem; padding: 0.5rem 0.9rem; border-radius: 6px; background-color: rgba(255, 255, 255, 0.14); color: #fff; cursor: pointer;">← Volver a resultados</button>`
    : "";

  container.innerHTML = `
    <article class="country-detail">
      <div class="country-flag-box">
        ${renderFlag(country, "flag")}
        <div class="weather-strip" id="weather-box">
          <span>Cargando clima...</span>
        </div>
      </div>
      <div class="country-info">
        <h2>${country.displayName}</h2>
        <p>${country.capital}</p>
        <p>${populationText}</p>
        <p>${country.region}</p>
        ${country.subregion ? `<p>${country.subregion}</p>` : ""}
        ${country.timezone ? `<p>${country.timezone}</p>` : ""}
        ${backButtonHtml}
      </div>
    </article>
  `;

  if (showBackButton) {
    const backBtn = document.getElementById("back-to-grid");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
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

  if (!query) {
    container.innerHTML = "";
    return;
  }

  if (filtered.length > 10) {
    container.innerHTML = `<p class="status-msg">Demasiados paises, especifica mejor tu busqueda</p>`;
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = `<p class="status-msg">No se encontraron países.</p>`;
    return;
  }

  if (filtered.length > 1) {
    container.innerHTML = `
      <div class="countries-grid">
        ${filtered
          .map(
            (country, index) => `
              <article class="country-card" data-index="${index}" style="cursor: pointer;">
                ${renderFlag(country, "card-flag")}
                <h3>${country.displayName}</h3>
              </article>
            `,
          )
          .join("")}
      </div>
    `;

    document.querySelectorAll(".country-card").forEach((card) => {
      card.addEventListener("click", () => {
        const index = Number(card.getAttribute("data-index"));
        const selected = filtered[index];
        if (selected) {
          renderSingleCountry(selected, true);
        }
      });
    });

    return;
  }

  renderSingleCountry(filtered[0], false);
}

searchInput.addEventListener("input", (e) => {
  const value = e.target.value.trim().toLowerCase();

  const filtered = countries.filter((country) => {
    const common = country.name.toLowerCase();
    const spanish = country.spanishName.toLowerCase();
    return common.includes(value) || spanish.includes(value);
  });

  renderResults(filtered);
});

getCountries();
