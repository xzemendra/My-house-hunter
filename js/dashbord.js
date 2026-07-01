// js/dashboard.js
"use strict";

document.addEventListener("DOMContentLoaded", function () {
  // First line: check session
  const session = getSession();
  if (!session) {
    window.location.href = "landlord-login.html";
    return;
  }

  if (typeof seedData === "function") {
    seedData();
  }
  initDashboard(session);
});

function initDashboard(session) {
  // ---- Set welcome ----
  document.getElementById("landlordName").textContent =
    session.name || "Landlord";

  // ---- Tabs ----
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabContents = {
    myProperties: document.getElementById("tabMyProperties"),
    addProperty: document.getElementById("tabAddProperty"),
    tenants: document.getElementById("tabTenants"),
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", function () {
      tabBtns.forEach((b) => b.classList.remove("active"));
      this.classList.add("active");
      const tab = this.dataset.tab;
      Object.keys(tabContents).forEach((key) => {
        tabContents[key].classList.toggle("active", key === tab);
      });
      // Refresh content when switching tabs
      if (tab === "myProperties") renderMyProperties(session);
      if (tab === "tenants") renderTenants(session);
    });
  });

  // ---- Logout ----
  document.getElementById("logoutBtn").addEventListener("click", function () {
    clearSession();
    showToast("Logged out", "info");
    setTimeout(() => {
      window.location.href = "landlord-login.html";
    }, 300);
  });

  // ---- Render initial stats and lists ----
  updateStats(session);
  renderMyProperties(session);
  renderTenants(session);

  // ---- Add property form ----
  const addForm = document.getElementById("addPropertyForm");
  if (addForm) {
    addForm.addEventListener("submit", function (e) {
      e.preventDefault();
      handleAddProperty(session);
    });
  }
}

// ---- Update stats ----
function updateStats(session) {
  const allProps = getProperties();
  const myProps = allProps.filter((p) => p.landlordId === session.id);
  const vacant = myProps.filter((p) => p.status === "vacant");
  const occupied = myProps.filter((p) => p.status === "occupied");
  const enquiries = getEnquiries();
  const myEnquiries = enquiries.filter((e) => {
    const prop = getProperty(e.propertyId);
    return prop && prop.landlordId === session.id;
  });

  document.getElementById("statMyListings").textContent = myProps.length;
  document.getElementById("statVacant").textContent = vacant.length;
  document.getElementById("statOccupied").textContent = occupied.length;
  document.getElementById("statEnquiries").textContent = myEnquiries.length;
}

// ---- Render My Properties ----
function renderMyProperties(session) {
  const container = document.getElementById("myPropertiesList");
  const empty = document.getElementById("emptyProperties");
  const allProps = getProperties();
  const myProps = allProps.filter((p) => p.landlordId === session.id);

  if (myProps.length === 0) {
    container.innerHTML = "";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";

  container.innerHTML = "";
  myProps.forEach((prop) => {
    const row = document.createElement("div");
    row.className = "property-row fade-in";
    const statusClass = prop.status === "vacant" ? "vacant" : "occupied";
    const statusLabel = prop.status === "vacant" ? "Vacant" : "Occupied";

    row.innerHTML = `
      <img class="row-img" src="${prop.photoUrl || "https://picsum.photos/seed/" + prop.id + "/200/200"}" 
           alt="${prop.title}" loading="lazy" onerror="handleImageError(this)" />
      <div class="row-info">
        <div class="row-title">${truncate(prop.title, 40)}</div>
        <div class="row-location">📍 ${prop.location}</div>
      </div>
      <div class="row-rent">${formatCurrency(prop.rent)}/mo</div>
      <span class="row-status ${statusClass}">${statusLabel}</span>
      <div class="row-actions">
        ${prop.status === "vacant" ? `<button class="btn-success add-tenant-btn" data-id="${prop.id}">Add Tenant</button>` : ""}
        ${prop.status === "occupied" ? `<button class="btn-danger vacate-btn" data-id="${prop.id}">Vacate</button>` : ""}
      </div>
    `;

    container.appendChild(row);

    // Add tenant button
    const addBtn = row.querySelector(".add-tenant-btn");
    if (addBtn) {
      addBtn.addEventListener("click", function () {
        showAddTenantModal(prop, session);
      });
    }

    // Vacate button
    const vacateBtn = row.querySelector(".vacate-btn");
    if (vacateBtn) {
      vacateBtn.addEventListener("click", function () {
        if (
          confirm(
            "Mark this property as vacant? This will remove the current tenant.",
          )
        ) {
          vacateProperty(prop.id, session);
        }
      });
    }
  });
}

// ---- Add Tenant Modal ----
function showAddTenantModal(property, session) {
  // Remove any existing modal
  document.querySelectorAll(".modal-overlay").forEach((el) => el.remove());

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay open";
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>Add Tenant — ${truncate(property.title, 30)}</h3>
        <button class="modal-close" aria-label="Close">✕</button>
      </div>
      <div class="modal-body">
        <form id="addTenantForm" novalidate>
          <div class="form-group">
            <label for="tenantName">Tenant Name *</label>
            <input type="text" id="tenantName" placeholder="e.g. John Mwangi" required />
            <span class="error-text" id="tenantNameError"></span>
          </div>
          <div class="form-group">
            <label for="tenantPhone">Phone Number *</label>
            <input type="tel" id="tenantPhone" placeholder="e.g. 0712345678" required />
            <span class="error-text" id="tenantPhoneError"></span>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button class="btn-secondary modal-cancel">Cancel</button>
        <button class="btn-primary modal-confirm">Confirm Tenant</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeBtn = overlay.querySelector(".modal-close");
  const cancelBtn = overlay.querySelector(".modal-cancel");
  const confirmBtn = overlay.querySelector(".modal-confirm");
  const nameInput = document.getElementById("tenantName");
  const phoneInput = document.getElementById("tenantPhone");
  const nameErr = document.getElementById("tenantNameError");
  const phoneErr = document.getElementById("tenantPhoneError");

  function closeModal() {
    overlay.remove();
  }

  closeBtn.addEventListener("click", closeModal);
  cancelBtn.addEventListener("click", closeModal);
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) closeModal();
  });

  confirmBtn.addEventListener("click", function () {
    nameErr.textContent = "";
    phoneErr.textContent = "";

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();

    let valid = true;
    if (!name) {
      nameErr.textContent = "Tenant name is required";
      valid = false;
    }
    if (!phone) {
      phoneErr.textContent = "Phone number is required";
      valid = false;
    } else if (!/^0\d{9}$/.test(phone)) {
      phoneErr.textContent = "Enter a valid Kenyan phone (e.g. 0712345678)";
      valid = false;
    }
    if (!valid) return;

    // Create tenant
    const tenant = {
      id: generateId("T"),
      name: name,
      phone: phone,
      propertyId: property.id,
      landlordId: session.id,
      moveInDate: new Date().toISOString(),
    };

    try {
      saveTenant(tenant);
      // Update property status
      property.status = "occupied";
      saveProperty(property);
      closeModal();
      showToast("Tenant added successfully! 🎉", "success");
      // Refresh dashboard
      updateStats(session);
      renderMyProperties(session);
      renderTenants(session);
    } catch (err) {
      showToast(err.message || "Failed to add tenant", "error");
    }
  });
}

// ---- Vacate property ----
function vacateProperty(propertyId, session) {
  const prop = getProperty(propertyId);
  if (!prop) return;

  // Remove tenant(s) associated with this property
  const tenants = getTenants();
  const propTenants = tenants.filter((t) => t.propertyId === propertyId);
  propTenants.forEach((t) => removeTenant(t.id));

  // Update property status
  prop.status = "vacant";
  saveProperty(prop);

  showToast("Property marked as vacant", "success");
  updateStats(session);
  renderMyProperties(session);
  renderTenants(session);
}

// ---- Render Tenants ----
function renderTenants(session) {
  const container = document.getElementById("tenantsList");
  const empty = document.getElementById("emptyTenants");
  const allTenants = getTenantsByLandlord(session.id);

  if (allTenants.length === 0) {
    container.innerHTML = "";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";

  container.innerHTML = "";
  allTenants.forEach((tenant) => {
    const prop = getProperty(tenant.propertyId);
    const propName = prop ? truncate(prop.title, 30) : "Unknown property";
    const initials = tenant.name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    const row = document.createElement("div");
    row.className = "tenant-row fade-in";
    row.innerHTML = `
      <div class="tenant-avatar">${initials}</div>
      <div class="tenant-info">
        <div class="tenant-name">${tenant.name}</div>
        <div class="tenant-detail">📱 ${tenant.phone}</div>
      </div>
      <span class="tenant-property">🏠 ${propName}</span>
      <span class="tenant-detail" style="font-size:0.8rem;color:var(--muted);">Move-in: ${new Date(tenant.moveInDate).toLocaleDateString()}</span>
    `;
    container.appendChild(row);
  });
}

// ---- Handle Add Property ----
function handleAddProperty(session) {
  const title = document.getElementById("propTitle");
  const type = document.getElementById("propType");
  const location = document.getElementById("propLocation");
  const rent = document.getElementById("propRent");
  const bedrooms = document.getElementById("propBedrooms");
  const bathrooms = document.getElementById("propBathrooms");
  const size = document.getElementById("propSize");
  const floor = document.getElementById("propFloor");
  const parking = document.getElementById("propParking");
  const furnished = document.getElementById("propFurnished");
  const description = document.getElementById("propDescription");
  const photoUrl = document.getElementById("propPhoto");

  const errors = {
    title: document.getElementById("propTitleError"),
    type: document.getElementById("propTypeError"),
    location: document.getElementById("propLocationError"),
    rent: document.getElementById("propRentError"),
    description: document.getElementById("propDescriptionError"),
  };

  // Clear errors
  Object.values(errors).forEach((el) => (el.textContent = ""));

  let valid = true;

  if (!title.value.trim()) {
    errors.title.textContent = "Title is required";
    valid = false;
  }
  if (!type.value) {
    errors.type.textContent = "Please select a type";
    valid = false;
  }
  if (!location.value.trim()) {
    errors.location.textContent = "Location is required";
    valid = false;
  }
  if (!rent.value || parseInt(rent.value) < 0) {
    errors.rent.textContent = "Valid rent amount is required";
    valid = false;
  }
  if (!description.value.trim()) {
    errors.description.textContent = "Description is required";
    valid = false;
  }

  if (!valid) return;

  const property = {
    id: generateId("PROP"),
    title: title.value.trim(),
    type: type.value,
    location: location.value.trim(),
    rent: parseInt(rent.value),
    bedrooms: parseInt(bedrooms.value) || 0,
    bathrooms: parseInt(bathrooms.value) || 0,
    size: parseInt(size.value) || null,
    floor: floor.value.trim() || null,
    parking: parking.checked,
    furnished: furnished.checked,
    description: description.value.trim(),
    photoUrl:
      photoUrl.value.trim() ||
      "https://picsum.photos/seed/" + Date.now() + "/800/500",
    status: "vacant",
    landlordId: session.id,
    createdAt: new Date().toISOString(),
  };

  try {
    saveProperty(property);
    showToast("Property listed successfully! 🏠", "success");
    // Reset form
    document.getElementById("addPropertyForm").reset();
    // Switch to My Properties tab
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    document.querySelector('[data-tab="myProperties"]').classList.add("active");
    document
      .querySelectorAll(".tab-content")
      .forEach((tc) => tc.classList.remove("active"));
    document.getElementById("tabMyProperties").classList.add("active");
    // Refresh
    updateStats(session);
    renderMyProperties(session);
  } catch (err) {
    showToast(err.message || "Failed to post property", "error");
  }
}
