// js/auth.js
"use strict";

document.addEventListener("DOMContentLoaded", function () {
  if (typeof seedData === "function") {
    seedData();
  }
  initAuth();
});

function initAuth() {
  const registerForm = document.getElementById("registerForm");
  const loginForm = document.getElementById("loginForm");

  if (registerForm) {
    registerForm.addEventListener("submit", handleRegister);
  }
  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
  }
}

// ---- Register ----
function handleRegister(e) {
  e.preventDefault();

  const name = document.getElementById("regName");
  const phone = document.getElementById("regPhone");
  const email = document.getElementById("regEmail");
  const password = document.getElementById("regPassword");
  const confirm = document.getElementById("regConfirm");

  const nameErr = document.getElementById("regNameError");
  const phoneErr = document.getElementById("regPhoneError");
  const emailErr = document.getElementById("regEmailError");
  const passErr = document.getElementById("regPasswordError");
  const confirmErr = document.getElementById("regConfirmError");

  // Clear previous errors
  [nameErr, phoneErr, emailErr, passErr, confirmErr].forEach(
    (el) => (el.textContent = ""),
  );

  let valid = true;

  if (!name.value.trim()) {
    nameErr.textContent = "Full name is required";
    valid = false;
  }

  const phoneVal = phone.value.trim();
  if (!phoneVal) {
    phoneErr.textContent = "Phone number is required";
    valid = false;
  } else if (!/^0\d{9}$/.test(phoneVal)) {
    phoneErr.textContent = "Enter a valid Kenyan phone (e.g. 0712345678)";
    valid = false;
  }

  const emailVal = email.value.trim();
  if (!emailVal) {
    emailErr.textContent = "Email is required";
    valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
    emailErr.textContent = "Enter a valid email address";
    valid = false;
  }

  const passVal = password.value;
  if (!passVal) {
    passErr.textContent = "Password is required";
    valid = false;
  } else if (passVal.length < 8) {
    passErr.textContent = "Password must be at least 8 characters";
    valid = false;
  }

  if (!confirm.value) {
    confirmErr.textContent = "Please confirm your password";
    valid = false;
  } else if (confirm.value !== passVal) {
    confirmErr.textContent = "Passwords do not match";
    valid = false;
  }

  if (!valid) return;

  // Check if email already exists
  const existing = getLandlordByEmail(emailVal);
  if (existing) {
    emailErr.textContent = "A landlord with this email already exists";
    return;
  }

  // Create landlord
  const landlord = {
    id: generateId("LL"),
    name: name.value.trim(),
    phone: phoneVal,
    email: emailVal.toLowerCase(),
    password: passVal,
    createdAt: new Date().toISOString(),
  };

  try {
    saveLandlord(landlord);
    setSession(landlord);
    showToast("Account created successfully! 🎉", "success");
    setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 500);
  } catch (err) {
    showToast(err.message || "Registration failed", "error");
  }
}

// ---- Login ----
function handleLogin(e) {
  e.preventDefault();

  const email = document.getElementById("loginEmail");
  const password = document.getElementById("loginPassword");
  const emailErr = document.getElementById("loginEmailError");
  const passErr = document.getElementById("loginPasswordError");

  emailErr.textContent = "";
  passErr.textContent = "";

  let valid = true;
  if (!email.value.trim()) {
    emailErr.textContent = "Email is required";
    valid = false;
  }
  if (!password.value) {
    passErr.textContent = "Password is required";
    valid = false;
  }
  if (!valid) return;

  const landlord = getLandlordByEmail(email.value.trim());
  if (!landlord || landlord.password !== password.value) {
    passErr.textContent = "Invalid email or password";
    return;
  }

  setSession(landlord);
  showToast("Welcome back, " + landlord.name + "! 👋", "success");
  setTimeout(() => {
    window.location.href = "dashboard.html";
  }, 400);
}
