// js/data.js
"use strict";

// ============================================================
// DATA LAYER — single source of truth for localStorage access
// No other file may read/write localStorage directly.
// ============================================================

const STORAGE_KEYS = {
  PROPERTIES: "househunter_properties",
  LANDLORDS: "househunter_landlords",
  TENANTS: "househunter_tenants",
  ENQUIRIES: "househunter_enquiries",
  SESSION: "househunter_session",
  SEEDED: "househunter_seeded",
};

// ---- Helpers ----
function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ---- Properties ----
function getProperties() {
  return read(STORAGE_KEYS.PROPERTIES) || [];
}

function getProperty(id) {
  const props = getProperties();
  return props.find((p) => p.id === id) || null;
}

function saveProperty(property) {
  const props = getProperties();
  // Validate required fields
  if (
    !property.id ||
    !property.title ||
    !property.type ||
    !property.location ||
    property.rent === undefined ||
    property.rent === null ||
    !property.landlordId
  ) {
    throw new Error("Missing required property fields");
  }
  const idx = props.findIndex((p) => p.id === property.id);
  if (idx >= 0) {
    props[idx] = property;
  } else {
    props.push(property);
  }
  write(STORAGE_KEYS.PROPERTIES, props);
  return property;
}

function deleteProperty(id) {
  let props = getProperties();
  props = props.filter((p) => p.id !== id);
  write(STORAGE_KEYS.PROPERTIES, props);
}

function getFeaturedProperties(n) {
  const props = getProperties().filter((p) => p.status === "vacant");
  // Shuffle and return first n
  const shuffled = props.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n || 4);
}

// ---- Landlords ----
function getLandlords() {
  return read(STORAGE_KEYS.LANDLORDS) || [];
}

function getLandlord(id) {
  const landlords = getLandlords();
  return landlords.find((l) => l.id === id) || null;
}

function saveLandlord(landlord) {
  const landlords = getLandlords();
  if (
    !landlord.id ||
    !landlord.name ||
    !landlord.email ||
    !landlord.password ||
    !landlord.phone
  ) {
    throw new Error("Missing required landlord fields");
  }
  // Check email uniqueness
  const existing = landlords.find(
    (l) => l.email === landlord.email && l.id !== landlord.id,
  );
  if (existing) {
    throw new Error("A landlord with this email already exists");
  }
  const idx = landlords.findIndex((l) => l.id === landlord.id);
  if (idx >= 0) {
    landlords[idx] = landlord;
  } else {
    landlords.push(landlord);
  }
  write(STORAGE_KEYS.LANDLORDS, landlords);
  return landlord;
}

function getLandlordByEmail(email) {
  const landlords = getLandlords();
  return (
    landlords.find((l) => l.email.toLowerCase() === email.toLowerCase()) || null
  );
}

// ---- Tenants ----
function getTenants() {
  return read(STORAGE_KEYS.TENANTS) || [];
}

function getTenant(id) {
  const tenants = getTenants();
  return tenants.find((t) => t.id === id) || null;
}

function saveTenant(tenant) {
  const tenants = getTenants();
  if (
    !tenant.id ||
    !tenant.name ||
    !tenant.phone ||
    !tenant.propertyId ||
    !tenant.landlordId
  ) {
    throw new Error("Missing required tenant fields");
  }
  const idx = tenants.findIndex((t) => t.id === tenant.id);
  if (idx >= 0) {
    tenants[idx] = tenant;
  } else {
    tenants.push(tenant);
  }
  write(STORAGE_KEYS.TENANTS, tenants);
  return tenant;
}

function removeTenant(id) {
  let tenants = getTenants();
  tenants = tenants.filter((t) => t.id !== id);
  write(STORAGE_KEYS.TENANTS, tenants);
}

function getTenantsByLandlord(landlordId) {
  const tenants = getTenants();
  return tenants.filter((t) => t.landlordId === landlordId);
}

function getTenantsByProperty(propertyId) {
  const tenants = getTenants();
  return tenants.filter((t) => t.propertyId === propertyId);
}

// ---- Enquiries ----
function getEnquiries() {
  return read(STORAGE_KEYS.ENQUIRIES) || [];
}

function saveEnquiry(enquiry) {
  const enquiries = getEnquiries();
  if (
    !enquiry.id ||
    !enquiry.propertyId ||
    !enquiry.tenantName ||
    !enquiry.tenantPhone
  ) {
    throw new Error("Missing required enquiry fields");
  }
  enquiries.push(enquiry);
  write(STORAGE_KEYS.ENQUIRIES, enquiries);
  return enquiry;
}

// ---- Session ----
function setSession(landlord) {
  if (!landlord || !landlord.id) {
    clearSession();
    return;
  }
  write(STORAGE_KEYS.SESSION, {
    id: landlord.id,
    name: landlord.name,
    email: landlord.email,
    phone: landlord.phone,
  });
}

function getSession() {
  return read(STORAGE_KEYS.SESSION) || null;
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

// ---- Seed Data ----
function seedData() {
  // Check if already seeded
  if (localStorage.getItem(STORAGE_KEYS.SEEDED) === "true") {
    return;
  }

  const seedLandlord = {
    id: "LL-SEED-001",
    name: "Nairobi Properties Ltd",
    email: "seed@househunter.co.ke",
    password: "seed1234",
    phone: "0712345678",
    createdAt: new Date().toISOString(),
  };

  // Save seed landlord
  try {
    const existing = getLandlordByEmail(seedLandlord.email);
    if (!existing) {
      saveLandlord(seedLandlord);
    }
  } catch (e) {
    // ignore
  }

  const seedProperties = [
    {
      id: "PROP-1001",
      title: "Spacious 3BR Apartment with Balcony",
      type: "Residential",
      location: "Westlands",
      rent: 85000,
      bedrooms: 3,
      bathrooms: 2,
      size: 120,
      floor: "4th",
      parking: true,
      furnished: true,
      description:
        "Beautiful 3-bedroom apartment in the heart of Westlands with a large balcony overlooking the city. Secure parking, 24/7 security, and close to shopping malls and restaurants.",
      photoUrl: "https://picsum.photos/seed/westlands1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1002",
      title: "Modern Studio in Kilimani",
      type: "Residential",
      location: "Kilimani",
      rent: 25000,
      bedrooms: 1,
      bathrooms: 1,
      size: 45,
      floor: "2nd",
      parking: false,
      furnished: true,
      description:
        "Fully furnished studio apartment in a quiet Kilimani neighborhood. Walking distance to supermarkets, cafes, and public transport. Perfect for young professionals.",
      photoUrl: "https://picsum.photos/seed/kilimani1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1003",
      title: "Executive 4BR Villa with Garden",
      type: "Residential",
      location: "Karen",
      rent: 250000,
      bedrooms: 4,
      bathrooms: 3,
      size: 280,
      floor: "Ground",
      parking: true,
      furnished: true,
      description:
        "Luxurious 4-bedroom villa in Karen with a sprawling garden, swimming pool, and staff quarters. Gated community with 24/7 security and backup generator.",
      photoUrl: "https://picsum.photos/seed/karen1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1004",
      title: "Commercial Office Space in CBD",
      type: "Commercial",
      location: "CBD",
      rent: 120000,
      bedrooms: 0,
      bathrooms: 2,
      size: 150,
      floor: "7th",
      parking: true,
      furnished: false,
      description:
        "Prime office space in the Nairobi CBD with panoramic city views. Fits 12-15 workstations, boardroom, and reception area. Elevator access and 24/7 security.",
      photoUrl: "https://picsum.photos/seed/cbd1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1005",
      title: "Cozy 2BR in Kileleshwa",
      type: "Residential",
      location: "Kileleshwa",
      rent: 55000,
      bedrooms: 2,
      bathrooms: 1,
      size: 75,
      floor: "3rd",
      parking: true,
      furnished: false,
      description:
        "Well-maintained 2-bedroom apartment in a quiet Kileleshwa estate. Ample natural light, spacious living room, and a kitchen with modern fittings.",
      photoUrl: "https://picsum.photos/seed/kileleshwa1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1006",
      title: "Retail Shop along Ngong Road",
      type: "Commercial",
      location: "Ngong Road",
      rent: 80000,
      bedrooms: 0,
      bathrooms: 1,
      size: 60,
      floor: "Ground",
      parking: false,
      furnished: false,
      description:
        "High-footfall retail shop along Ngong Road, perfect for a boutique, convenience store, or fast-food outlet. Glass frontage and good visibility.",
      photoUrl: "https://picsum.photos/seed/ngong1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1007",
      title: "Spacious 3BR in Langata",
      type: "Residential",
      location: "Langata",
      rent: 65000,
      bedrooms: 3,
      bathrooms: 2,
      size: 110,
      floor: "1st",
      parking: true,
      furnished: false,
      description:
        "Large 3-bedroom apartment in Langata with a balcony and access to a shared compound. Close to schools, hospitals, and shopping centers.",
      photoUrl: "https://picsum.photos/seed/langata1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1008",
      title: "1BR Serviced Apartment in South B",
      type: "Residential",
      location: "South B",
      rent: 28000,
      bedrooms: 1,
      bathrooms: 1,
      size: 50,
      floor: "5th",
      parking: true,
      furnished: true,
      description:
        "Fully serviced 1-bedroom apartment in South B with housekeeping included. Modern finishes, gym access, and 24-hour security.",
      photoUrl: "https://picsum.photos/seed/southb1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1009",
      title: "2BR Duplex in Runda",
      type: "Residential",
      location: "Runda",
      rent: 150000,
      bedrooms: 2,
      bathrooms: 2,
      size: 160,
      floor: "Duplex",
      parking: true,
      furnished: true,
      description:
        "Stylish 2-bedroom duplex in Runda with a private courtyard, high ceilings, and premium finishes. Gated estate with clubhouse and swimming pool.",
      photoUrl: "https://picsum.photos/seed/runda1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "PROP-1010",
      title: "Warehouse Space in Eastleigh",
      type: "Commercial",
      location: "Eastleigh",
      rent: 95000,
      bedrooms: 0,
      bathrooms: 2,
      size: 200,
      floor: "Ground",
      parking: true,
      furnished: false,
      description:
        "Large warehouse / storage space in Eastleigh with roll-up doors, 24/7 security, and easy access to major roads. Suitable for wholesale, distribution, or manufacturing.",
      photoUrl: "https://picsum.photos/seed/eastleigh1/800/500",
      status: "vacant",
      landlordId: "LL-SEED-001",
      createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  // Save seed properties
  const existingProps = getProperties();
  const existingIds = new Set(existingProps.map((p) => p.id));
  for (const prop of seedProperties) {
    if (!existingIds.has(prop.id)) {
      try {
        saveProperty(prop);
      } catch (e) {
        // ignore
      }
    }
  }

  // Mark as seeded
  write(STORAGE_KEYS.SEEDED, "true");
}

// ---- Auto-seed on load ----
(function autoSeed() {
  try {
    if (!localStorage.getItem(STORAGE_KEYS.SEEDED)) {
      seedData();
    }
  } catch (e) {
    // ignore
  }
})();

// ---- Expose to global ----
window.getProperties = getProperties;
window.getProperty = getProperty;
window.saveProperty = saveProperty;
window.deleteProperty = deleteProperty;
window.getFeaturedProperties = getFeaturedProperties;
window.getLandlords = getLandlords;
window.getLandlord = getLandlord;
window.saveLandlord = saveLandlord;
window.getLandlordByEmail = getLandlordByEmail;
window.getTenants = getTenants;
window.getTenant = getTenant;
window.saveTenant = saveTenant;
window.removeTenant = removeTenant;
window.getTenantsByLandlord = getTenantsByLandlord;
window.getTenantsByProperty = getTenantsByProperty;
window.getEnquiries = getEnquiries;
window.saveEnquiry = saveEnquiry;
window.setSession = setSession;
window.getSession = getSession;
window.clearSession = clearSession;
window.seedData = seedData;
