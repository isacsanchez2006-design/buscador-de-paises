const searchInput = document.querySelector("#search");
const container = document.querySelector(".container");

// Los paises descargados desde la api se guardan en el array de countries
// La api deberia pedirse solo una vez
// Usar este array para crear el filtrado
const API_URL = "https://api.restcountries.com/countries/v5";
const API_KEY = "rc_live_d19b0b269f5c4623a42060a4c777aa24";
const WEATHER_API_KEY = "55e8eb2396b15c30201476cc629798aa";
let countries = [];

const getCountries = async () => {
  try {
    let allCountries = [];
    let offset = 0;
    let hasMore = true;
    let safetyCounter = 0;

    while (hasMore && safetyCounter < 20) {
      safetyCounter++;
      const url = offset === 0 ? API_URL : `${API_URL}?offset=${offset}`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${API_KEY}` },
      });
      const data = await response.json();

      if (!response.ok) {
        console.log("Respuesta de error de la API:", data);
        break;
      }

      if (Array.isArray(data?.data?.objects)) {
        const batch = data.data.objects;
        allCountries = allCountries.concat(batch);

        const meta = data.data.meta;
        if (meta && meta.more === true && batch.length > 0) {
          offset += typeof meta.count === "number" && meta.count > 0 ? meta.count : batch.length;
        } else {
          hasMore = false;
        }
      } else if (Array.isArray(data?.objects)) {
        allCountries = allCountries.concat(data.objects);
        hasMore = false;
      } else if (Array.isArray(data?.data)) {
        allCountries = allCountries.concat(data.data);
        hasMore = false;
      } else if (Array.isArray(data)) {
        allCountries = allCountries.concat(data);
        hasMore = false;
      } else {
        console.log("Respuesta inesperada de la API:", data);
        hasMore = false;
      }
    }

    countries = allCountries;
  } catch (error) {
    console.log(error);
  }
};

getCountries();

const getCountryName = (country) =>
  country?.names?.common ||
  country?.names?.official ||
  country?.name?.common ||
  country?.name ||
  "País sin nombre";

const getIso2Code = (country) => {
  const rawCode =
    country?.codes?.alpha_2 ??
    country?.codes?.["alpha 2"] ??
    country?.codes?.alpha2 ??
    country?.cca2 ??
    country?.iso2 ??
    country?.iso_2 ??
    country?.alpha2 ??
    "";

  if (typeof rawCode !== "string") return "";
  const cleaned = rawCode.trim().toLowerCase();
  return /^[a-z]{2}$/.test(cleaned) ? cleaned : "";
};

const getFlagUrl = (country) => {
  const candidates = [
    country?.flag?.png,
    country?.flag?.svg,
    country?.flag?.url,
    country?.flag?.image,
    country?.flag?.src,
    typeof country?.flag === "string" && country.flag.trim().length > 0 ? country.flag.trim() : "",
    country?.flags?.png,
    country?.flags?.svg,
    country?.flags?.url,
    country?.flags?.image,
    country?.flags?.src,
    typeof country?.flags === "string" && country.flags.trim().length > 0 ? country.flags.trim() : "",
    country?.images?.flag?.png,
    country?.images?.flag?.svg,
    country?.images?.flag?.url,
    country?.images?.flag,
    country?.media?.flag?.png,
    country?.media?.flag?.svg,
    country?.media?.flag?.url,
    country?.media?.flag,
    country?.assets?.flag?.png,
    country?.assets?.flag?.svg,
    country?.assets?.flag?.url,
    country?.assets?.flag,
  ];

  const directUrl = candidates.find((url) => typeof url === "string" && url.trim().length > 0);
  if (directUrl) {
    return directUrl.trim();
  }

  const iso2 = getIso2Code(country);
  if (iso2) {
    return `https://flagcdn.com/w320/${iso2}.png`;
  }

  return "";
};

const getCapital = (country) => {
  if (Array.isArray(country?.capitals) && country.capitals.length > 0) {
    return country.capitals[0]?.name || country.capitals[0];
  }
  if (Array.isArray(country?.capital) && country.capital.length > 0) {
    return country.capital[0];
  }
  return "No disponible";
};

const getPopulation = (country) => {
  const pop = country?.population;
  return typeof pop === "number" ? pop.toLocaleString("es-ES") : "No disponible";
};

const getRegion = (country) => country?.region || "No disponible";
const getSubregion = (country) => country?.subregion || "";
const getTimezone = (country) => {
  if (Array.isArray(country?.timezones) && country.timezones.length > 0) {
    return country.timezones[0];
  }
  return "";
};

const getCoordinates = (country) => {
  if (Array.isArray(country?.capitals) && country.capitals[0]?.coordinates) {
    const { latitude, longitude } = country.capitals[0].coordinates;
    if (latitude != null && longitude != null) return { lat: latitude, lon: longitude };
  }
  if (Array.isArray(country?.latlng) && country.latlng.length >= 2) {
    return { lat: country.latlng[0], lon: country.latlng[1] };
  }
  if (country?.coordinates?.latitude != null && country?.coordinates?.longitude != null) {
    return { lat: country.coordinates.latitude, lon: country.coordinates.longitude };
  }
  return null;
};

const getWeatherByCountry = async (country) => {
  const coords = getCoordinates(country);
  const capital = getCapital(country);
  const countryName = getCountryName(country);

  const urls = [];

  if (coords) {
    urls.push(
      `https://api.openweathermap.org/data/2.5/weather?lat=${coords.lat}&lon=${coords.lon}&units=metric&lang=es&appid=${WEATHER_API_KEY}`
    );
  }

  if (capital && capital !== "No disponible") {
    urls.push(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(capital)}&units=metric&lang=es&appid=${WEATHER_API_KEY}`
    );
  }

  if (countryName && countryName !== "País sin nombre") {
    urls.push(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(countryName)}&units=metric&lang=es&appid=${WEATHER_API_KEY}`
    );
  }

  for (const url of urls) {
    const response = await fetch(url);
    if (response.ok) {
      return response.json();
    }
  }

  throw new Error("No se pudo obtener el clima");
};

const renderMultipleCountries = (list) => {
  const cardsHtml = list
    .map((country) => {
      const name = getCountryName(country);
      const flag = getFlagUrl(country);
      const escapedName = name.replace(/"/g, "&quot;");
      return `
        <article class="country-card" data-name="${escapedName}">
          <img src="${flag}" alt="Bandera de ${escapedName}" loading="lazy" onerror="this.style.display='none'">
          <p class="country-card-name">${name}</p>
        </article>
      `;
    })
    .join("");

  container.innerHTML = `<section class="countries-grid">${cardsHtml}</section>`;

  container.querySelectorAll(".country-card").forEach((card) => {
    card.addEventListener("click", () => {
      const selectedName = card.dataset.name;
      searchInput.value = selectedName;
      searchInput.dispatchEvent(new Event("input"));
    });
  });
};

const renderSingleCountry = async (country) => {
  const name = getCountryName(country);
  const flag = getFlagUrl(country);
  const capital = getCapital(country);
  const population = getPopulation(country);
  const region = getRegion(country);
  const subregion = getSubregion(country);
  const timezone = getTimezone(country);

  container.innerHTML = `
    <article class="country-detail">
      <div class="detail-flag-box">
        <img class="flag-img" src="${flag}" alt="Bandera de ${name}" onerror="this.style.display='none'">
        <div class="weather-bar" id="weather-bar">
          <span>Cargando clima...</span>
        </div>
      </div>
      <div class="detail-info">
        <h2>${name}</h2>
        <p>${capital}</p>
        <p>${population} habitantes</p>
        <p>${region}</p>
        ${subregion ? `<p>${subregion}</p>` : ""}
        ${timezone ? `<p>${timezone}</p>` : ""}
      </div>
    </article>
  `;

  const weatherBar = document.querySelector("#weather-bar");

  try {
    const weatherData = await getWeatherByCountry(country);
    const temp = weatherData?.main?.temp != null ? Number(weatherData.main.temp).toFixed(2) : "--";
    const description = weatherData?.weather?.[0]?.description || "Clima no disponible";
    const iconCode = weatherData?.weather?.[0]?.icon;
    const iconHtml = iconCode
      ? `<img src="https://openweathermap.org/img/wn/${iconCode}@2x.png" alt="${description}">`
      : "";

    weatherBar.innerHTML = `
      ${iconHtml}
      <span>${description}</span>
      <span>|</span>
      <span>${temp} Celcius</span>
    `;
  } catch (error) {
    console.warn(error.message);
    weatherBar.innerHTML = `<span>Clima no disponible en este momento</span>`;
  }
};

searchInput.addEventListener("input", async (e) => {
  const query = e.target.value.trim().toLowerCase();

  if (!query) {
    container.innerHTML = "";
    return;
  }

  const list = Array.isArray(countries) ? countries : [];

  const filtered = list.filter((country) =>
    getCountryName(country).toLowerCase().includes(query)
  );

  if (filtered.length > 10) {
    container.innerHTML = `<p class="status-message">Demasiados paises, especifica mejor tu busqueda</p>`;
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = `<p class="status-message">No se encontraron países con "${e.target.value.trim()}"</p>`;
    return;
  }

  if (filtered.length > 1) {
    renderMultipleCountries(filtered);
    return;
  }

  await renderSingleCountry(filtered[0]);
});