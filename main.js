import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  increment,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-storage.js";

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
const storage = getStorage(app);

const yearSpan = document.getElementById("year");
if (yearSpan) yearSpan.textContent = new Date().getFullYear();

window.scrollToSection = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth" });
};

window.openWhatsApp = () => {
  const phone = "0501591326";
  const message = encodeURIComponent("السلام عليكم، بخصوص طلب من متجر nox shop 👋");
  window.open(`https://wa.me/966501591326?text=${message}`, "_blank");
};

const productsList = document.getElementById("products-list");
const modalRoot = document.createElement("div");
document.body.appendChild(modalRoot);

function renderProducts(products) {
  productsList.innerHTML = "";
  products.forEach((p) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-header">
        <img src="${p.imageUrl || "https://via.placeholder.com/150"}" class="card-image" alt="${p.name}" />
        <div>
          <div class="card-title">${p.name}</div>
          <div class="card-desc">${p.description || ""}</div>
        </div>
      </div>
      <div class="card-meta">
        <div>
          <div class="price">${p.price.toFixed(2)} ر.س</div>
          <div class="small-note">مباع: <span data-purchases="${p.id}">${p.purchaseCount || 0}</span> مرة</div>
        </div>
        <span class="badge">تويك احترافي</span>
      </div>
      <div class="card-actions">
        <button class="btn-primary btn-small" data-buy="${p.id}">شراء الآن</button>
      </div>
    `;
    productsList.appendChild(card);
  });

  productsList.querySelectorAll("[data-buy]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-buy");
      const p = products.find((x) => x.id === id);
      if (p) openOrderModal(p);
    })
  );
}

function openOrderModal(product) {
  modalRoot.innerHTML = "";
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <h2>طلب: ${product.name}</h2>
    <p class="small-note">بعد تعبئة الطلب وتحويل المبلغ، سيتم التأكيد عبر الواتساب.</p>
    <form id="order-form">
      <div class="form-row">
        <label>اسمك الكامل</label>
        <input required name="name" />
      </div>
      <div class="form-row">
        <label>رقم الواتساب</label>
        <input required name="whatsapp" placeholder="05xxxxxxxx" />
      </div>
      <div class="form-row">
        <label>ملاحظات (اختياري)</label>
        <textarea name="notes" rows="3" placeholder="مثال: جهاز i5-14400F + RTX 3050 ..."></textarea>
      </div>
      <div class="form-row">
        <label>صورة إيصال التحويل (إجباري)</label>
        <input required name="receipt" type="file" accept="image/*" />
        <p class="small-note">حوّل على حساب شذى ابراهيم علي الكديسي ثم ارفع صورة الإيصال هنا.</p>
      </div>
      <div class="modal-actions">
        <button type="submit" class="btn-primary">إرسال الطلب</button>
        <button type="button" class="btn-ghost" id="cancel-btn">إلغاء</button>
      </div>
      <p id="order-error" class="error-text"></p>
      <p id="order-success" class="small-note"></p>
    </form>
  `;
  backdrop.appendChild(modal);
  modalRoot.appendChild(backdrop);

  const form = modal.querySelector("#order-form");
  const cancelBtn = modal.querySelector("#cancel-btn");
  const errorEl = modal.querySelector("#order-error");
  const successEl = modal.querySelector("#order-success");

  cancelBtn.addEventListener("click", () => {
    modalRoot.innerHTML = "";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.textContent = "";
    successEl.textContent = "";

    const formData = new FormData(form);
    const name = formData.get("name").trim();
    const whatsapp = formData.get("whatsapp").trim();
    const notes = formData.get("notes").trim();
    const receiptFile = formData.get("receipt");

    if (!name || !whatsapp || !receiptFile || !receiptFile.name) {
      errorEl.textContent = "تأكد من تعبئة البيانات ورفع صورة الإيصال.";
      return;
    }

    try {
      const storageRef = ref(
        storage,
        `receipts/${product.id}/${Date.now()}_${receiptFile.name}`
      );
      await uploadBytes(storageRef, receiptFile);
      const receiptUrl = await getDownloadURL(storageRef);

      await addDoc(collection(db, "orders"), {
        productId: product.id,
        productName: product.name,
        price: product.price,
        customerName: name,
        whatsapp,
        notes,
        receiptUrl,
        createdAt: new Date().toISOString(),
        status: "pending",
      });

      await updateDoc(doc(db, "products", product.id), {
        purchaseCount: increment(1),
      });

      const countSpan = document.querySelector(
        `[data-purchases="${product.id}"]`
      );
      if (countSpan) {
        const current = parseInt(countSpan.textContent || "0", 10);
        countSpan.textContent = current + 1;
      }

      successEl.textContent =
        "تم إرسال الطلب بنجاح ✅ الآن تواصل معنا على الواتساب لتأكيد وتسليم المنتج.";
      const whatsappMsg = encodeURIComponent(
        `السلام عليكم، أنا ${name}.
قدمت طلب على منتج: ${product.name}
وسعره: ${product.price.toFixed(
          2
        )} ر.س
وهذا الإيصال مرفوع في الموقع.
رقم طلبي في المتجر مسجل في لوحة التحكم.`
      );
      window.open(`https://wa.me/966501591326?text=${whatsappMsg}`, "_blank");
    } catch (err) {
      console.error(err);
      errorEl.textContent = "صار خطأ غير متوقع، حاول مرة ثانية.";
    }
  });
}

async function loadProducts() {
  try {
    const snap = await getDocs(collection(db, "products"));
    const products = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.active !== false) {
        products.push({
          id: docSnap.id,
          name: data.name || "",
          price: Number(data.price || 0),
          imageUrl: data.imageUrl || "",
          description: data.description || "",
          purchaseCount: data.purchaseCount || 0,
        });
      }
    });
    products.sort((a, b) => b.price - a.price);
    renderProducts(products);
  } catch (e) {
    console.error(e);
    productsList.innerHTML =
      '<p class="small-note">ما قدرنا نحمل المنتجات، تأكد من إعدادات Firebase.</p>';
  }
}

loadProducts();
