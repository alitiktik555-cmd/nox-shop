import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  doc,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCacj8s0sKEm4_agyYMB2b0jTcY_NvJI5E",
  authDomain: "my-nox-shop.firebaseapp.com",
  projectId: "my-nox-shop",
  storageBucket: "my-nox-shop.firebasestorage.app",
  messagingSenderId: "130779930122",
  appId: "1:130779930122:web:64c38ba5579046a80ac9f3",
  measurementId: "G-JP6PY5PNNV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const loginScreen = document.getElementById("login-screen");
const panelScreen = document.getElementById("panel-screen");
const loginBtn = document.getElementById("admin-login-btn");
const logoutBtn = document.getElementById("logout-btn");
const errorEl = document.getElementById("admin-error");

const ADMIN_USER = "aliibr";
const ADMIN_PASS = "zxcvb66";

function showPanel() {
  loginScreen.classList.add("hidden");
  panelScreen.classList.remove("hidden");
  loadData();
}

function logout() {
  localStorage.removeItem("nox_admin");
  loginScreen.classList.remove("hidden");
  panelScreen.classList.add("hidden");
}

if (localStorage.getItem("nox_admin") === "1") {
  showPanel();
}

loginBtn.addEventListener("click", () => {
  const u = document.getElementById("admin-username").value.trim();
  const p = document.getElementById("admin-password").value.trim();
  if (u === ADMIN_USER && p === ADMIN_PASS) {
    localStorage.setItem("nox_admin", "1");
    errorEl.textContent = "";
    showPanel();
  } else {
    errorEl.textContent = "بيانات الدخول غير صحيحة.";
  }
});

logoutBtn.addEventListener("click", logout);

const prodId = document.getElementById("prod-id");
const prodName = document.getElementById("prod-name");
const prodPrice = document.getElementById("prod-price");
const prodImage = document.getElementById("prod-image");
const prodDesc = document.getElementById("prod-desc");
const prodActive = document.getElementById("prod-active");
const saveProductBtn = document.getElementById("save-product");
const prodMsg = document.getElementById("prod-message");
const adminProducts = document.getElementById("admin-products");
const adminOrders = document.getElementById("admin-orders");

async function loadData() {
  await Promise.all([loadProducts(), loadOrders()]);
}

async function loadProducts() {
  adminProducts.innerHTML = "جاري التحميل...";
  const snap = await getDocs(collection(db, "products"));
  const items = [];
  snap.forEach((docSnap) => {
    const data = docSnap.data();
    items.push({ id: docSnap.id, ...data });
  });
  if (!items.length) {
    adminProducts.innerHTML = '<p class="small-note">لا توجد منتجات حالياً.</p>';
    return;
  }
  adminProducts.innerHTML = "";
  items.forEach((p) => {
    const div = document.createElement("div");
    div.className = "admin-item";
    div.innerHTML = `
      <div class="admin-item-header">
        <span>${p.name || p.id}</span>
        <span>${Number(p.price || 0).toFixed(2)} ر.س • مبيعات: ${p.purchaseCount || 0}</span>
      </div>
      <div class="small-note">ID: ${p.id}</div>
      <div class="admin-item-actions">
        <button class="btn-secondary btn-small" data-edit="${p.id}">تعديل</button>
        <button class="btn-ghost btn-small" data-delete="${p.id}">حذف</button>
      </div>
    `;
    adminProducts.appendChild(div);
  });

  adminProducts.querySelectorAll("[data-edit]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-edit");
      const p = items.find((x) => x.id === id);
      if (!p) return;
      prodId.value = id;
      prodName.value = p.name || "";
      prodPrice.value = p.price || "";
      prodImage.value = p.imageUrl || "";
      prodDesc.value = p.description || "";
      prodActive.checked = p.active !== false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    })
  );

  adminProducts.querySelectorAll("[data-delete]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-delete");
      if (!confirm("متأكد من حذف المنتج؟")) return;
      await deleteDoc(doc(db, "products", id));
      loadProducts();
    })
  );
}

async function loadOrders() {
  adminOrders.innerHTML = "جاري التحميل...";
  const snap = await getDocs(collection(db, "orders"));
  const items = [];
  snap.forEach((docSnap) => {
    const data = docSnap.data();
    items.push({ id: docSnap.id, ...data });
  });
  items.sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
  items.reverse();
  if (!items.length) {
    adminOrders.innerHTML = '<p class="small-note">لا توجد طلبات حالياً.</p>';
    return;
  }
  adminOrders.innerHTML = "";
  items.forEach((o) => {
    const div = document.createElement("div");
    div.className = "admin-item";
    div.innerHTML = `
      <div class="admin-item-header">
        <span>${o.customerName || "بدون اسم"} • ${o.productName || ""}</span>
        <span>${Number(o.price || 0).toFixed(2)} ر.س</span>
      </div>
      <div class="small-note">
        واتساب: ${o.whatsapp || ""}<br/>
        التاريخ: ${o.createdAt || ""}<br/>
        الحالة: ${o.status || "pending"}
      </div>
      <div class="admin-item-actions">
        ${
          o.receiptUrl
            ? `<a class="btn-secondary btn-small" href="${o.receiptUrl}" target="_blank">عرض الإيصال</a>`
            : ""
        }
      </div>
    `;
    adminOrders.appendChild(div);
  });
}

saveProductBtn.addEventListener("click", async () => {
  const id = prodId.value.trim();
  if (!id) {
    prodMsg.textContent = "اكتب معرّف للمنتج (ID).";
    return;
  }
  const data = {
    name: prodName.value.trim(),
    price: Number(prodPrice.value || 0),
    imageUrl: prodImage.value.trim(),
    description: prodDesc.value.trim(),
    active: prodActive.checked,
  };
  await setDoc(doc(db, "products", id), data, { merge: true });
  prodMsg.textContent = "تم حفظ المنتج ✅";
  setTimeout(() => (prodMsg.textContent = ""), 2000);
  loadProducts();
});
