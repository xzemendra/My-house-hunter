// js/property.js
"use strict";

document.addEventListener("DOMContentLoaded", function () {
  if (typeof seedData === "function") {
    seedData();
  }
  initProperty();
});

function initProperty() {
  const params = getUrlParams();
  const id = params.get("id");
  const container = document.getElementById("propertyContent");
  const relatedSection = document.getElementById("relatedSection");
  const backLink = document.getElementById("backLink");

  if (!id) {
    container.innerHTML = `
      <div class="property-not-found">
        <span class="emoji">🔍</span>
        <h2>No property specified</h2>
        <p>Please select a property from the listings page.</p>
        <a href="listings.html" class="btn-primary" style="margin-top:1rem;">Browse Listings</a>
      </div>
    `;
    relatedSection.innerHTML = "";
    return;
  }

  const property = getProperty(id);
  if (!property) {
    container.innerHTML = `
      <div class="property-not-found">
        <span class="emoji">🏠</span>
        <h2>Property Not Found</h2>
        <p>The property you're looking for doesn't exist or may have been removed.</p>
        <a href="listings.html" class="btn-primary" style="margin-top:1rem;">Back to Listings</a>
      </div>
    `;
    relatedSection.innerHTML = "";
    return;
  }

  // Render property detail
  renderPropertyDetail(property, container);

  // Render related listings
  renderRelated(property, relatedSection);

  // Back link
  if (backLink) {
    backLink.addEventListener("click", function (e) {
      e.preventDefault();
      history.back();
    });
  }
}

function renderPropertyDetail(property, container) {
  const landlord = getLandlord(property.landlordId);
  const statusClass =
    property.status === "vacant"
      ? "badge-status-vacant"
      : "badge-status-occupied";
  const statusLabel = property.status === "vacant" ? "Vacant" : "Occupied";
  const bedLabel = property.bedrooms
    ? property.bedrooms + (property.bedrooms > 1 ? " bedrooms" : " bedroom")
    : "—";
  const bathLabel = property.bathrooms
    ? property.bathrooms + (property.bathrooms > 1 ? " bathrooms" : " bathroom")
    : "—";
  const sizeLabel = property.size ? property.size + " sqm" : "—";
  const floorLabel = property.floor || "—";
  const parkingLabel = property.parking ? "✅ Yes" : "❌ No";
  const furnishedLabel = property.furnished ? "✅ Yes" : "❌ No";

  container.innerHTML = `
    <img class="property-detail-hero" src="${property.photoUrl || "https://picsum.photos/seed/" + property.id + "/800/500"}" 
         alt="${property.title}" onerror="handleImageError(this)" />
    
    <h1 class="property-detail-title">${property.title}</h1>
    <div class="property-detail-location">${property.location || "Nairobi"}</div>
    <div class="property-detail-rent">${formatCurrency(property.rent)} <span style="font-size:1rem;font-weight:400;color:var(--muted);">/ month</span></div>
    
    <div class="property-detail-badges">
      <span class="badge badge-type">${property.type || "Property"}</span>
      <span class="badge ${statusClass}">${statusLabel}</span>
    </div>

    <p class="property-detail-description">${property.description || "No description provided."}</p>

    <div class="property-detail-grid">
      <div class="detail-item"><span class="label">Bedrooms</span><span class="value">${bedLabel}</span></div>
      <div class="detail-item"><span class="label">Bathrooms</span><span class="value">${bathLabel}</span></div>
      <div class="detail-item"><span class="label">Size</span><span class="value">${sizeLabel}</span></div>
      <div class="detail-item"><span class="label">Floor</span><span class="value">${floorLabel}</span></div>
      <div class="detail-item"><span class="label">Parking</span><span class="value">${parkingLabel}</span></div>
      <div class="detail-item"><span class="label">Furnished</span><span class="value">${furnishedLabel}</span></div>
    </div>

    <div class="landlord-card">
      <div class="landlord-info">
        <span class="landlord-name">${landlord ? landlord.name : "Landlord"}</span>
        <span class="landlord-meta">Listed ${property.createdAt ? timeAgo(property.createdAt) : "recently"}</span>
      </div>
      <button class="btn-whatsapp" id="contactWaBtn">💬 Contact on WhatsApp</button>
    </div>
  `;

  // WhatsApp contact
  const waBtn = document.getElementById("contactWaBtn");
  if (waBtn && landlord) {
    waBtn.addEventListener("click", function () {
      contactLandlord(property);
    });
  } else if (waBtn) {
    waBtn.addEventListener("click", function () {
      showToast("Landlord contact not available", "error");
    });
  }
}

function renderRelated(property, container) {
  const allProps = getProperties();
  const related = allProps
    .filter(
      (p) =>
        p.id !== property.id &&
        p.location === property.location &&
        p.status === "vacant",
    )
    .slice(0, 3);

  if (related.length === 0) {
    container.innerHTML = "";
    return;
  }

  let html = `<div class="related-section"><h3>Similar Properties in ${property.location}</h3><div class="related-grid">`;
  related.forEach((p) => {
    const bedLabel = p.bedrooms
      ? p.bedrooms + (p.bedrooms > 1 ? " beds" : " bed")
      : "";
    html += `
      <div class="property-card">
        <img class="card-img" src="${p.photoUrl || "https://picsum.photos/seed/" + p.id + "/800/500"}" 
             alt="${p.title}" loading="lazy" onerror="handleImageError(this)" />
        <div class="card-body">
          <h3 class="card-title">${truncate(p.title, 40)}</h3>
          <div class="card-location">${p.location}</div>
          <div class="card-rent">${formatCurrency(p.rent)}<span style="font-size:0.8rem;font-weight:400;color:var(--muted);">/mo</span></div>
          ${bedLabel ? '<div class="card-detail">🛏 ' + bedLabel + "</div>" : ""}
          <div class="card-actions">
            <a href="property.html?id=${p.id}" class="btn-primary" style="flex:1;padding:0.4rem 1rem;font-size:0.9rem;">View</a>
          </div>
        </div>
      </div>
    `;
  });
  html += "</div></div>";
  container.innerHTML = html;
}

// ---- contactLandlord (global for listings.js and property.js) ----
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
