// js/listings.js
"use strict";

document.addEventListener("DOMContentLoaded", function () {
  // Seed data if needed
  if (typeof seedData === "function") {
    seedData();
  }
  initListings();
});

function initListings() {
  const grid = document.getElementById("listingsGrid");
  const countEl = document.getElementById("resultsCount");
  const emptyState = document.getElementById("emptyState");
  const filterForm = document.getElementById("filterForm");
  const filterToggle = document.getElementById("filterToggle");
  const filterClose = document.getElementById("filterClose");
  const filterSidebar = document.getElementById("filterSidebar");
  const sortSelect = document.getElementById("sortSelect");
  const locationSelect = document.getElementById("filterLocation");
  const clearBtn = document.getElementById("filterClear");
  const emptyClear = document.getElementById("emptyClear");

  // Get URL params
  const params = getUrlParams();
  const urlType = params.get("type") || "";
  const urlLocation = params.get("location") || "";

  // Populate location dropdown
  function populateLocations() {
    const props = getProperties();
    const locs = getUniqueLocations(props);
    locationSelect.innerHTML = '<option value="">All Locations</option>';
    locs.forEach((loc) => {
      const opt = document.createElement("option");
      opt.value = loc;
      opt.textContent = loc;
      locationSelect.appendChild(opt);
    });
    // Set URL location if present
    if (urlLocation) {
      locationSelect.value = urlLocation;
    }
  }
  populateLocations();

  // Set initial type from URL
  if (urlType) {
    const radios = filterForm.querySelectorAll('input[name="type"]');
    radios.forEach((r) => {
      if (r.value === urlType) r.checked = true;
    });
  }

  // ---- Render listings ----
  function renderListings() {
    const formData = new FormData(filterForm);
    const type = formData.get("type") || "";
    const location = formData.get("location") || "";
    const minRent = parseInt(formData.get("minRent")) || 0;
    const maxRent = parseInt(formData.get("maxRent")) || Infinity;
    const bedrooms = formData.get("bedrooms") || "";
    const status = formData.get("status") || "vacant";
    const sort = sortSelect.value;

    let props = getProperties();

    // Apply filters
    if (type) props = props.filter((p) => p.type === type);
    if (location) props = props.filter((p) => p.location === location);
    if (minRent > 0) props = props.filter((p) => p.rent >= minRent);
    if (maxRent && maxRent !== Infinity)
      props = props.filter((p) => p.rent <= maxRent);
    if (status === "vacant") props = props.filter((p) => p.status === "vacant");
    if (bedrooms) {
      if (bedrooms === "4") props = props.filter((p) => p.bedrooms >= 4);
      else props = props.filter((p) => p.bedrooms === parseInt(bedrooms));
    }

    // Sort
    if (sort === "price-low") props.sort((a, b) => a.rent - b.rent);
    else if (sort === "price-high") props.sort((a, b) => b.rent - a.rent);
    else props.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Update count
    countEl.textContent = "Showing " + props.length + " properties";

    // Render or empty state
    if (props.length === 0) {
      grid.innerHTML = "";
      emptyState.style.display = "block";
      return;
    }
    emptyState.style.display = "none";

    grid.innerHTML = "";
    props.forEach((prop) => {
      const card = createPropertyCard(prop);
      grid.appendChild(card);
    });
  }

  // ---- Create property card ----
  function createPropertyCard(prop) {
    const div = document.createElement("div");
    div.className = "property-card fade-in";
    const statusClass =
      prop.status === "vacant"
        ? "badge-status-vacant"
        : "badge-status-occupied";
    const statusLabel = prop.status === "vacant" ? "Vacant" : "Occupied";
    const bedLabel = prop.bedrooms
      ? prop.bedrooms + (prop.bedrooms > 1 ? " beds" : " bed")
      : "";

    div.innerHTML = `
      <img class="card-img" src="${prop.photoUrl || "https://picsum.photos/seed/" + prop.id + "/800/500"}" 
           alt="${prop.title}" loading="lazy" onerror="handleImageError(this)" />
      <div class="card-body">
        <div class="card-badges">
          <span class="badge badge-type">${prop.type || "Property"}</span>
          <span class="badge ${statusClass}">${statusLabel}</span>
        </div>
        <h3 class="card-title">${truncate(prop.title, 50)}</h3>
        <div class="card-location">${prop.location || "Nairobi"}</div>
        <div class="card-rent">${formatCurrency(prop.rent)}<span style="font-size:0.8rem;font-weight:400;color:var(--muted);">/mo</span></div>
        ${bedLabel ? '<div class="card-detail">🛏 ' + bedLabel + "</div>" : ""}
        <div class="card-actions">
          <a href="property.html?id=${prop.id}" class="btn-primary">View Details</a>
          <a href="#" class="wa-icon" data-property-id="${prop.id}" aria-label="Contact on WhatsApp">💬</a>
        </div>
      </div>
    `;

    // WhatsApp quick contact
    const waBtn = div.querySelector(".wa-icon");
    waBtn.addEventListener("click", function (e) {
      e.preventDefault();
      const landlord = getLandlord(prop.landlordId);
      if (landlord) {
        contactLandlord(prop);
      } else {
        showToast("Landlord contact not available", "error");
      }
    });

    return div;
  }

  // ---- Contact landlord (from property.js spec) ----
  function contactLandlord(property) {
    const landlord = getLandlord(property.landlordId);
    if (!landlord) {
      showToast("Landlord not found", "error");
      return;
    }
    const phone = landlord.phone.replace(/\D/g, "");
    const intlPhone = phone.startsWith("0") ? "254" + phone.slice(1) : phone;
    const message = `Hello ${landlord.name}! I'm interested in your property: *${property.title}* in ${property.location}. Listed rent is ${formatCurrency(property.rent)}/month. Is it still available?`;
    const url = `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  }
  window.contactLandlord = contactLandlord;

  // ---- Filter toggle (mobile) ----
  if (filterToggle && filterSidebar) {
    filterToggle.addEventListener("click", function () {
      filterSidebar.classList.toggle("open");
    });
  }
  if (filterClose && filterSidebar) {
    filterClose.addEventListener("click", function () {
      filterSidebar.classList.remove("open");
    });
  }
  // Close filter on overlay click (if any)
  document.addEventListener("click", function (e) {
    if (filterSidebar && filterSidebar.classList.contains("open")) {
      if (!filterSidebar.contains(e.target) && e.target !== filterToggle) {
        filterSidebar.classList.remove("open");
      }
    }
  });

  // ---- Filter form submit ----
  if (filterForm) {
    filterForm.addEventListener("submit", function (e) {
      e.preventDefault();
      renderListings();
      // Close sidebar on mobile
      if (filterSidebar) filterSidebar.classList.remove("open");
    });
  }

  // ---- Clear filters ----
  function clearFilters() {
    filterForm.reset();
    // Reset type radios to "All"
    const radios = filterForm.querySelectorAll('input[name="type"]');
    radios.forEach((r) => {
      if (r.value === "") r.checked = true;
    });
    // Reset status to "vacant"
    const statusRadios = filterForm.querySelectorAll('input[name="status"]');
    statusRadios.forEach((r) => {
      if (r.value === "vacant") r.checked = true;
    });
    locationSelect.value = "";
    document.getElementById("filterMinRent").value = "";
    document.getElementById("filterMaxRent").value = "";
    document.getElementById("filterBedrooms").value = "";
    renderListings();
    if (filterSidebar) filterSidebar.classList.remove("open");
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function (e) {
      e.preventDefault();
      clearFilters();
    });
  }
  if (emptyClear) {
    emptyClear.addEventListener("click", function (e) {
      e.preventDefault();
      clearFilters();
    });
  }

  // ---- Sort change ----
  if (sortSelect) {
    sortSelect.addEventListener("change", renderListings);
  }

  // ---- Initial render with skeletons ----
  renderSkeletons(grid, 6);
  setTimeout(() => {
    renderListings();
  }, 300);
}
