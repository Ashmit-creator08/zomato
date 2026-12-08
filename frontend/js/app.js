(() => {
  const SESSION_KEY = "biterank.session";
  const USERS_KEY = "biterank.users";
  const BUDGET_ACTIVE =
    "budget-btn py-2 px-3 rounded-lg font-label-sm text-label-sm bg-primary-container/15 text-primary border border-primary-container";
  const BUDGET_IDLE =
    "budget-btn py-2 px-3 rounded-lg font-label-sm text-label-sm text-on-surface-variant border border-transparent hover:text-on-surface";
  const FOOD_IMAGES = [
    "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=640&q=60",
    "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=640&q=60",
    "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=640&q=60",
    "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=640&q=60",
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=640&q=60",
    "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=640&q=60",
  ];

  const state = {
    locations: ["Bangalore"],
    cuisines: [],
    budget: "",
    topN: 5,
    selectedCuisines: new Set(),
    health: null,
    lastPayload: null,
    lastResult: null,
    elapsedTimer: null,
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function foodImage(name) {
    let hash = 0;
    for (const ch of String(name || "")) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return FOOD_IMAGES[hash % FOOD_IMAGES.length];
  }

  function session() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch {
      return null;
    }
  }

  function users() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function setSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  function route() {
    const hash = (location.hash || "#/login").replace(/^#/, "") || "/login";
    const authed = Boolean(session());
    if ((hash === "/discover" || hash === "/") && !authed) {
      location.hash = "#/login";
      return;
    }
    if ((hash === "/login" || hash === "/signup") && authed) {
      location.hash = "#/discover";
      return;
    }
    document.querySelectorAll(".view").forEach((el) => el.classList.remove("is-active"));
    if (hash === "/signup") $("view-signup").classList.add("is-active");
    else if (hash === "/discover" || hash === "/") {
      $("view-app").classList.add("is-active");
      $("session-name").textContent = session()?.name || session()?.username || "";
      loadOptions();
    } else $("view-login").classList.add("is-active");
  }

  function showFeedback(id, message, ok = false) {
    const el = $(id);
    el.textContent = message;
    el.classList.remove("hidden", "text-error", "text-primary");
    el.classList.add(ok ? "text-primary" : "text-error");
  }

  const API_BASE = String(window.BITERANK_API_BASE || "").replace(/\/$/, "");

  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    });
    let body = null;
    try {
      body = await response.json();
    } catch {
      body = { detail: await response.text() };
    }
    return { response, body };
  }

  async function loadOptions() {
    try {
      const [{ body: options }, { body: health }] = await Promise.all([
        api("/api/v1/options?limit=300"),
        api("/health"),
      ]);
      if (options?.locations) state.locations = options.locations;
      if (options?.cuisines) state.cuisines = options.cuisines;
      state.health = health;
      renderStatus();
    } catch {
      $("status-footer").textContent = "Could not reach the recommendation API.";
    }
  }

  function renderStatus() {
    const health = state.health;
    if (!health) return;
    if (health.status !== "ok") {
      $("status-footer").textContent = health.detail || "Restaurant data is not loaded.";
      return;
    }
    const llm = health.llm_enabled
      ? `${health.llm_provider || "LLM"} · ${health.llm_model || "model"}`
      : "LLM not configured (rating fallback)";
    $("status-footer").textContent = `${Number(health.restaurants || 0).toLocaleString()} restaurants · ${llm}`;
  }

  function renderLocationDropdown(query = "") {
    const q = query.toLowerCase().trim();
    const matches = state.locations
      .filter((loc) => !q || loc.toLowerCase().includes(q))
      .slice(0, 40);
    $("dropdown-location").innerHTML = matches
      .map(
        (loc) =>
          `<li class="location-option px-4 py-2.5 text-body-md text-on-surface hover:bg-surface-bright cursor-pointer">${escapeHtml(loc)}</li>`
      )
      .join("");
    $("dropdown-location").classList.toggle("hidden", matches.length === 0);
  }

  function renderCuisineDropdown(query = "") {
    const q = query.toLowerCase().trim();
    const matches = state.cuisines
      .filter((c) => !q || c.toLowerCase().includes(q))
      .filter((c) => ![...state.selectedCuisines].some((s) => s.toLowerCase() === c.toLowerCase()))
      .slice(0, 18);
    $("dropdown-cuisine").innerHTML = matches
      .map(
        (c) =>
          `<button class="cuisine-suggestion px-3 py-1 rounded-full bg-surface-container text-on-surface-variant hover:text-primary hover:border-primary-container border border-outline-variant/40 font-label-sm" type="button">${escapeHtml(c)}</button>`
      )
      .join("");
    $("dropdown-cuisine").classList.toggle("hidden", matches.length === 0);
    $("dropdown-cuisine").classList.add("flex");
  }

  function renderCuisineTags() {
    const box = $("cuisineTags");
    box.innerHTML = "";
    state.selectedCuisines.forEach((tag) => {
      const pill = document.createElement("span");
      pill.className =
        "inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-container/15 text-primary border border-primary-container font-label-sm";
      pill.innerHTML = `${escapeHtml(tag)} <button type="button" class="hover:text-on-surface leading-none" aria-label="Remove ${escapeHtml(tag)}">&times;</button>`;
      pill.querySelector("button").addEventListener("click", () => {
        state.selectedCuisines.delete(tag);
        renderCuisineTags();
      });
      box.appendChild(pill);
    });
    $("cuisineInput").placeholder = state.selectedCuisines.size ? "Add more…" : "Any cuisine";
  }

  function addCuisine(value) {
    const clean = value.trim().replace(/,$/, "");
    if (clean) state.selectedCuisines.add(clean);
    renderCuisineTags();
  }

  function updateSliderTrack() {
    const slider = $("ratingSlider");
    const pct = (parseFloat(slider.value) / 5.0) * 100;
    slider.style.background = `linear-gradient(to right, #e8c07a 0%, #e8c07a ${pct}%, #343439 ${pct}%, #343439 100%)`;
    $("ratingValue").textContent = parseFloat(slider.value).toFixed(1);
  }

  function setBudget(value) {
    state.budget = value;
    document.querySelectorAll(".budget-btn").forEach((btn) => {
      btn.className = btn.dataset.budget === value ? BUDGET_ACTIVE : BUDGET_IDLE;
    });
  }

  function ratingBadge(rating) {
    if (rating == null) {
      return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container border border-outline-variant/40 text-outline font-label-sm">Not rated</span>`;
    }
    const cls =
      rating >= 4
        ? "bg-secondary-container/80 text-on-secondary-container"
        : rating >= 3.5
          ? "bg-primary-container/20 border border-primary-container/40 text-primary"
          : "bg-surface-container border border-outline-variant/40 text-on-surface-variant";
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ${cls} font-label-sm">${Number(rating).toFixed(1)} ★</span>`;
  }

  function payloadFromForm() {
    const cuisine = [...state.selectedCuisines].join(", ");
    const minRating = parseFloat($("ratingSlider").value);
    return {
      location: $("locationInput").value.trim(),
      cuisine: cuisine || null,
      budget: state.budget || null,
      min_rating: minRating || null,
      additional_preferences: $("anythingElseInput").value.trim(),
      top_n: state.topN,
    };
  }

  function budgetLabel(value) {
    return (
      {
        "": "Any",
        low: "Low (up to ₹400)",
        medium: "Medium (₹401–₹1,000)",
        high: "High (over ₹1,000)",
      }[value] || value
    );
  }

  function renderChips(payload) {
    const chips = [];
    chips.push(
      `<span class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container border border-primary-container/50 text-primary font-label-sm"><span class="material-symbols-outlined text-base">location_on</span>${escapeHtml(payload.location)}</span>`
    );
    if (payload.cuisine) {
      chips.push(
        `<span class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container border border-primary-container/50 text-primary font-label-sm">${escapeHtml(payload.cuisine)}</span>`
      );
    }
    if (payload.budget) {
      chips.push(
        `<span class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container border border-outline-variant/50 text-on-surface-variant font-label-sm">${escapeHtml(budgetLabel(payload.budget))}</span>`
      );
    }
    if (payload.min_rating) {
      chips.push(
        `<span class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container border border-outline-variant/50 text-on-surface-variant font-label-sm">${payload.min_rating}+ ★</span>`
      );
    }
    if (payload.additional_preferences) {
      chips.push(
        `<span class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container border border-outline-variant/50 text-on-surface-variant font-label-sm">${escapeHtml(payload.additional_preferences)}</span>`
      );
    }
    $("filter-chips").innerHTML = chips.join("");
  }

  function showError(message) {
    const box = $("error-banner");
    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="rounded-xl border border-secondary/60 bg-secondary-container/20 px-5 py-4 flex items-start sm:items-center justify-between gap-4 glass-card" role="alert">
        <div class="flex items-start sm:items-center gap-3.5">
          <span class="material-symbols-outlined text-secondary text-xl shrink-0">error</span>
          <p class="font-label-lg text-label-lg text-on-surface">${escapeHtml(message)}</p>
        </div>
        <button class="shrink-0 font-label-sm text-secondary hover:text-primary px-3 py-1.5 rounded-full border border-secondary/40" id="dismiss-error" type="button">Dismiss</button>
      </div>`;
    $("dismiss-error").onclick = () => box.classList.add("hidden");
  }

  function hideError() {
    $("error-banner").classList.add("hidden");
    $("error-banner").innerHTML = "";
  }

  function formatMeta(meta) {
    const filters = (meta.filters_applied || []).join(", ");
    const totalMs = meta.timings_ms?.total;
    const time =
      totalMs == null ? "" : totalMs < 1000 ? ` · ${Math.round(totalMs)} ms` : ` · ${(totalMs / 1000).toFixed(1)} s`;
    const cached = meta.cache_hit ? " · cached" : "";
    const model = meta.model ? ` · ranked by ${meta.model}` : "";
    return `${meta.candidates_considered || 0} shortlisted from ${Number(meta.total_matches || 0).toLocaleString()} matches${filters ? ` · filtered by ${filters}` : ""}${time}${cached}${model}`;
  }

  function renderResults(result, payload) {
    state.lastResult = result;
    $("panel-loading").classList.add("hidden");
    $("panel-results").classList.remove("hidden");
    $("panel-form").classList.add("hidden");
    renderChips(payload);

    const recs = result.recommendations || [];
    const meta = result.meta || {};
    const summary = $("ai-summary");
    const notes = (meta.query_notes || []).map(
      (n) =>
        `<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container border border-outline-variant/40 text-outline font-caption"><span class="material-symbols-outlined text-sm text-primary-container">spellcheck</span>${escapeHtml(n)}</div>`
    );
    const fallback = meta.fallback_used
      ? `<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container border border-outline-variant/40 text-outline font-caption"><span class="material-symbols-outlined text-sm">info</span>${escapeHtml(meta.fallback_reason || "AI ranking unavailable")}</div>`
      : "";

    if (result.summary || notes.length || fallback) {
      summary.classList.remove("hidden");
      summary.innerHTML = `
        <div class="flex items-start gap-4">
          <div class="w-10 h-10 rounded-full bg-primary-container/15 border border-primary-container/30 flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-primary-container text-xl" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
          </div>
          <div class="space-y-2.5">
            ${result.summary ? `<p class="font-headline-md text-headline-md text-on-surface">“${escapeHtml(result.summary)}”</p>` : ""}
            <div class="flex flex-wrap gap-2">${fallback}${notes.join("")}</div>
          </div>
        </div>`;
    } else {
      summary.classList.add("hidden");
      summary.innerHTML = "";
    }

    if (!recs.length) {
      $("empty-state").classList.remove("hidden");
      $("result-cards").innerHTML = "";
      $("results-meta").textContent = result.summary || "No restaurants matched your preferences.";
      return;
    }

    $("empty-state").classList.add("hidden");
    $("result-cards").innerHTML = recs
      .map((item, index) => {
        const details = [item.cuisine, item.location, item.rest_type].filter(Boolean).join(" · ");
        const costBits = [item.estimated_cost || "N/A", item.budget_band ? `${item.budget_band} budget` : "", item.votes ? `${Number(item.votes).toLocaleString()} votes` : ""]
          .filter(Boolean)
          .join(" · ");
        return `
          <article class="obsidian-card group rounded-xl bg-surface-container-low border border-outline-variant/40 hover:border-primary-container/50 transition-colors duration-200 p-5 md:p-6 cursor-pointer" data-index="${index}">
            <div class="flex flex-col md:flex-row items-start justify-between gap-6">
              <div class="flex items-start gap-4 flex-1 min-w-0">
                <div class="w-9 h-9 rounded-full bg-primary-container text-on-primary-fixed font-label-lg flex items-center justify-center shrink-0">${item.rank}</div>
                <div class="space-y-2 flex-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-3">
                    <h2 class="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary">${escapeHtml(item.name)}</h2>
                    ${ratingBadge(item.rating)}
                  </div>
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-outline font-caption">
                    <span>${escapeHtml(details)}</span>
                    <span class="text-outline-variant">•</span>
                    <span>${escapeHtml(costBits)}</span>
                  </div>
                  <p class="font-body-md text-body-md text-on-surface-variant pt-1 leading-relaxed">${escapeHtml(item.explanation || "")}</p>
                </div>
              </div>
              <div class="w-full md:w-44 h-36 md:h-28 rounded-xl overflow-hidden shrink-0 border border-outline-variant/30">
                <img alt="" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" src="${foodImage(item.name)}"/>
              </div>
            </div>
          </article>`;
      })
      .join("");
    $("results-meta").textContent = formatMeta(meta);

    $("result-cards").querySelectorAll("article").forEach((card) => {
      card.addEventListener("click", () => openDetail(recs[Number(card.dataset.index)]));
    });
  }

  function openDetail(item) {
    $("detail-rank").textContent = `#${item.rank}`;
    $("detail-image").src = foodImage(item.name);
    const cuisines = (item.cuisine || "")
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    $("detail-body").innerHTML = `
      <div class="space-y-3">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <h1 class="font-display-lg text-display-lg text-on-surface" id="restaurant-title">${escapeHtml(item.name)}</h1>
          ${ratingBadge(item.rating)}${item.votes ? `<span class="font-caption text-caption text-outline">${Number(item.votes).toLocaleString()} votes</span>` : ""}
        </div>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-on-surface-variant font-body-lg">
          <span class="text-primary font-medium">${escapeHtml(item.estimated_cost || "N/A")}${item.budget_band ? ` · ${escapeHtml(item.budget_band)}` : ""}</span>
        </div>
        <div class="flex items-start gap-2 text-on-surface-variant font-body-md pt-1">
          <span class="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">location_on</span>
          <span>${escapeHtml(item.location || "Bangalore")}</span>
        </div>
      </div>
      ${
        cuisines.length
          ? `<div class="space-y-2.5"><h2 class="font-label-sm text-on-surface-variant uppercase tracking-wider">Cuisines</h2>
             <div class="flex flex-wrap gap-2">${cuisines.map((c) => `<span class="px-4 py-1.5 rounded-full bg-surface-container-high border border-outline-variant/40 text-on-surface font-label-sm">${escapeHtml(c)}</span>`).join("")}</div></div>`
          : ""
      }
      <section class="p-5 rounded-xl bg-surface-container border border-primary-container/35 space-y-2.5">
        <div class="flex items-center gap-2 text-primary">
          <span class="material-symbols-outlined text-[20px]" style="font-variation-settings: 'FILL' 1;">auto_awesome</span>
          <h2 class="font-title-md text-title-md text-primary">Why BiteRank picked this</h2>
        </div>
        <p class="font-body-md text-on-surface leading-relaxed">${escapeHtml(item.explanation || "")}</p>
      </section>
      ${
        item.rest_type
          ? `<div class="space-y-2.5"><h2 class="font-label-sm text-on-surface-variant uppercase tracking-wider">Type</h2>
             <p class="font-body-md text-on-surface">${escapeHtml(item.rest_type)}</p></div>`
          : ""
      }
    `;
    $("detail-overlay").classList.remove("hidden");
    $("detail-overlay").classList.add("flex");
  }

  function closeDetail() {
    $("detail-overlay").classList.add("hidden");
    $("detail-overlay").classList.remove("flex");
  }

  function startElapsed() {
    const started = Date.now();
    $("elapsed-timer").textContent = "0.0 s";
    clearInterval(state.elapsedTimer);
    state.elapsedTimer = setInterval(() => {
      $("elapsed-timer").textContent = `${((Date.now() - started) / 1000).toFixed(1)} s`;
    }, 100);
  }

  function stopElapsed() {
    clearInterval(state.elapsedTimer);
    state.elapsedTimer = null;
  }

  async function submitPreferences(event) {
    event.preventDefault();
    hideError();
    const payload = payloadFromForm();
    if (!payload.location) {
      $("locationInput").focus();
      showError("Please check location.");
      return;
    }
    state.lastPayload = payload;
    $("panel-loading").classList.remove("hidden");
    $("panel-results").classList.add("hidden");
    $("submit-btn").disabled = true;
    startElapsed();
    try {
      const { response, body } = await api("/api/v1/recommendations", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (response.status === 429) {
        const retry = response.headers.get("Retry-After") || "12";
        showError(`Too many searches. Try again in ${retry} seconds.`);
        $("panel-loading").classList.add("hidden");
        return;
      }
      if (response.status === 422) {
        const details = body.detail || [];
        const messages = Array.isArray(details)
          ? details.map((d) => d.msg || JSON.stringify(d)).join("; ")
          : String(body.detail || "Please check your inputs.");
        showError(`Please check your inputs: ${messages}`);
        $("panel-loading").classList.add("hidden");
        return;
      }
      if (!response.ok) {
        showError(body.detail || `The API returned ${response.status}.`);
        $("panel-loading").classList.add("hidden");
        return;
      }
      renderResults(body, payload);
    } catch (err) {
      showError(`Couldn't reach the recommendation API (${err.name}).`);
      $("panel-loading").classList.add("hidden");
    } finally {
      stopElapsed();
      $("submit-btn").disabled = false;
    }
  }

  function showForm() {
    $("panel-form").classList.remove("hidden");
    $("panel-results").classList.add("hidden");
    $("panel-loading").classList.add("hidden");
    hideError();
  }

  function relaxFilters() {
    $("ratingSlider").value = "0";
    updateSliderTrack();
    state.selectedCuisines.clear();
    renderCuisineTags();
    setBudget("");
    $("anythingElseInput").value = "";
    showForm();
  }

  function bindAuth() {
    $("login-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const username = $("login-username").value.trim();
      const password = $("login-password").value;
      if (!username || !password) {
        showFeedback("login-feedback", "Enter a username and password.");
        return;
      }
      const stored = users()[username.toLowerCase()];
      if (stored && stored.password !== password) {
        showFeedback("login-feedback", "That password doesn't match this username.");
        return;
      }
      setSession(stored || { username, name: username });
      location.hash = "#/discover";
    });

    $("signup-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const name = $("signup-name").value.trim();
      const email = $("signup-email").value.trim();
      const username = $("signup-username").value.trim();
      const password = $("signup-password").value;
      const confirm = $("signup-confirm").value;
      if (!name || !email || !username || !password) {
        showFeedback("signup-feedback", "Please fill in every field.");
        return;
      }
      if (password !== confirm) {
        showFeedback("signup-feedback", "Passwords do not match. Please try again.");
        return;
      }
      const all = users();
      all[username.toLowerCase()] = { username, name, email, password };
      localStorage.setItem(USERS_KEY, JSON.stringify(all));
      setSession({ username, name, email });
      showFeedback("signup-feedback", "Account created. Welcome to BiteRank.", true);
      setTimeout(() => {
        location.hash = "#/discover";
      }, 400);
    });

    document.querySelectorAll(".guest-login").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSession({ username: "guest", name: `${btn.dataset.guest} guest` });
        location.hash = "#/discover";
      });
    });

    $("forgot-password").addEventListener("click", () => {
      showFeedback("login-feedback", "Password reset isn't available in this demo — create an account instead.");
    });

    $("avatar-btn").addEventListener("click", (event) => {
      event.stopPropagation();
      $("avatar-menu").classList.toggle("hidden");
    });
    $("sign-out-btn").addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      location.hash = "#/login";
    });
    document.addEventListener("click", () => $("avatar-menu").classList.add("hidden"));
  }

  function bindForm() {
    const locationInput = $("locationInput");
    locationInput.addEventListener("focus", () => renderLocationDropdown(locationInput.value));
    locationInput.addEventListener("input", () => renderLocationDropdown(locationInput.value));
    $("dropdown-location").addEventListener("click", (event) => {
      const item = event.target.closest(".location-option");
      if (!item) return;
      locationInput.value = item.textContent;
      $("dropdown-location").classList.add("hidden");
    });

    const cuisineInput = $("cuisineInput");
    cuisineInput.addEventListener("focus", () => renderCuisineDropdown(cuisineInput.value));
    cuisineInput.addEventListener("input", () => renderCuisineDropdown(cuisineInput.value));
    cuisineInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === ",") {
        event.preventDefault();
        addCuisine(cuisineInput.value);
        cuisineInput.value = "";
        renderCuisineDropdown("");
      } else if (event.key === "Backspace" && !cuisineInput.value && state.selectedCuisines.size) {
        const last = [...state.selectedCuisines].pop();
        state.selectedCuisines.delete(last);
        renderCuisineTags();
      }
    });
    $("dropdown-cuisine").addEventListener("click", (event) => {
      const btn = event.target.closest(".cuisine-suggestion");
      if (!btn) return;
      addCuisine(btn.textContent);
      cuisineInput.value = "";
      cuisineInput.focus();
      renderCuisineDropdown("");
    });

    document.addEventListener("click", (event) => {
      if (!$("locationInput").contains(event.target) && !$("dropdown-location").contains(event.target)) {
        $("dropdown-location").classList.add("hidden");
      }
      if (
        !$("cuisineInput").contains(event.target) &&
        !$("dropdown-cuisine").contains(event.target) &&
        !$("cuisineTags").contains(event.target)
      ) {
        $("dropdown-cuisine").classList.add("hidden");
      }
    });

    document.querySelectorAll(".budget-btn").forEach((btn) => {
      btn.addEventListener("click", () => setBudget(btn.dataset.budget));
    });
    $("ratingSlider").addEventListener("input", updateSliderTrack);
    updateSliderTrack();
    $("resultsDec").addEventListener("click", () => {
      if (state.topN > 1) {
        state.topN -= 1;
        $("resultsValue").textContent = state.topN;
      }
    });
    $("resultsInc").addEventListener("click", () => {
      if (state.topN < 10) {
        state.topN += 1;
        $("resultsValue").textContent = state.topN;
      }
    });
    $("biteRankForm").addEventListener("submit", submitPreferences);
    $("edit-filters-btn").addEventListener("click", showForm);
    $("relax-filters-btn").addEventListener("click", relaxFilters);
  }

  function bindChrome() {
    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = $(btn.getAttribute("data-toggle-password"));
        const icon = btn.querySelector(".material-symbols-outlined");
        const hidden = input.type === "password";
        input.type = hidden ? "text" : "password";
        icon.textContent = hidden ? "visibility_off" : "visibility";
      });
    });
    $("detail-close").addEventListener("click", closeDetail);
    $("detail-overlay").addEventListener("click", (event) => {
      if (event.target === $("detail-overlay")) closeDetail();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeDetail();
    });
  }

  bindAuth();
  bindForm();
  bindChrome();
  window.addEventListener("hashchange", route);
  if (!location.hash) location.hash = session() ? "#/discover" : "#/login";
  else route();
})();
