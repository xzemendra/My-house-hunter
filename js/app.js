// js/app.js
"use strict";

// Shared utilities and initializations for all pages

// ---- DOM ready ----
document.addEventListener("DOMContentLoaded", function () {
  initHeader();
  initToastContainer();
  initFadeIn();
});

// ---- Header: hamburger toggle ----
function initHeader() {
  const hamburger = document.getElementById("hamburger");
  const nav = document.getElementById("mainNav");
  if (hamburger && nav) {
    hamburger.addEventListener("click", function (e) {
      e.stopPropagation();
      hamburger.classList.toggle("open");
      nav.classList.toggle("open");
    });
    // Close on outside click
    document.addEventListener("click", function (e) {
      if (
        nav.classList.contains("open") &&
        !nav.contains(e.target) &&
        !hamburger.contains(e.target)
      ) {
        hamburger.classList.remove("open");
        nav.classList.remove("open");
      }
    });
  }
}

// ---- Toast system ----
let toastContainer = null;

function initToastContainer() {
  if (!document.querySelector(".toast-container")) {
    const container = document.createElement("div");
    container.className = "toast-container";
    container.id = "toastContainer";
    document.body.appendChild(container);
    toastContainer = container;
  } else {
    toastContainer = document.querySelector(".toast-container");
  }
}

function showToast(message, type) {
  if (!toastContainer) initToastContainer();
  const toast = document.createElement("div");
  toast.className = "toast";
  if (type === "success") toast.classList.add("toast-success");
  else if (type === "error") toast.classList.add("toast-error");
  else if (type === "info") toast.classList.add("toast-info");
  toast.textContent = message;
  toastContainer.appendChild(toast);
  // Auto-dismiss after 3s
  setTimeout(() => {
    if (toast.parentNode) {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.3s ease";
      setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 300);
    }
  }, 3000);
}

window.showToast = showToast;

// ---- Fade-in on page load ----
function initFadeIn() {
  document.body.classList.add("fade-in");
}

// ---- Format currency ----
function formatCurrency(amount) {
  return "KES " + Number(amount).toLocaleString("en-KE");
}
window.formatCurrency = formatCurrency;

// ---- Get URL params ----
function getUrlParams() {
  return new URLSearchParams(window.location.search);
}
window.getUrlParams = getUrlParams;

// ---- Generate ID ----
function generateId(prefix) {
  return prefix + "-" + Date.now();
}
window.generateId = generateId;

// ---- Image fallback ----
function handleImageError(img) {
  if (!img.dataset.fallbackSet) {
    img.dataset.fallbackSet = "true";
    img.src =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="background:%23f0f0f0;font-family:sans-serif;">' +
          '<rect width="100" height="100" fill="%23f0f0f0"/>' +
          '<text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-size="40">🏠</text>' +
          '<text x="50" y="75" text-anchor="middle" dominant-baseline="central" font-size="10" fill="%2364748B">No Image</text>' +
          "</svg>",
      );
    img.style.objectFit = "contain";
    img.style.background = "#f0f0f0";
  }
}
window.handleImageError = handleImageError;

// ---- Create skeleton loader ----
function createSkeletonCard() {
  const div = document.createElement("div");
  div.className = "skeleton-card";
  div.innerHTML = `
    <div class="skeleton-img skeleton"></div>
    <div class="skeleton-body">
      <div class="skeleton-line skeleton"></div>
      <div class="skeleton-line short skeleton"></div>
      <div class="skeleton-line medium skeleton"></div>
      <div class="skeleton-line short skeleton"></div>
    </div>
  `;
  return div;
}
window.createSkeletonCard = createSkeletonCard;

// ---- Render skeletons into a container ----
function renderSkeletons(container, count) {
  container.innerHTML = "";
  for (let i = 0; i < (count || 6); i++) {
    container.appendChild(createSkeletonCard());
  }
}
window.renderSkeletons = renderSkeletons;

// ---- Get unique locations from properties ----
function getUniqueLocations(properties) {
  const locs = new Set();
  properties.forEach((p) => {
    if (p.location) locs.add(p.location);
  });
  return Array.from(locs).sort();
}
window.getUniqueLocations = getUniqueLocations;

// ---- Get property type label ----
function getTypeLabel(type) {
  return type || "Property";
}
window.getTypeLabel = getTypeLabel;

// ---- Get status label ----
function getStatusLabel(status) {
  return status === "vacant" ? "Vacant" : "Occupied";
}
window.getStatusLabel = getStatusLabel;

// ---- Truncate text ----
function truncate(text, len) {
  if (!text) return "";
  return text.length > len ? text.slice(0, len) + "…" : text;
}
window.truncate = truncate;

// ---- Get relative time ----
function timeAgo(dateStr) {
  const now = new Date();
  const then = new Date(dateStr);
  const diff = now - then;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 7) return days + " days ago";
  if (days < 30) return Math.floor(days / 7) + " weeks ago";
  return Math.floor(days / 30) + " months ago";
}
window.timeAgo = timeAgo;
