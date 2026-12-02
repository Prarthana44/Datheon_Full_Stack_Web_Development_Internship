
/* =========================================
   NIVORA - E-COMMERCE APPLICATION
========================================= */

// CONFIGURATION

const API_URL = "https://fakestoreapi.com/products";
const STORAGE_KEY = "nivora_cart";

const EXCHANGE_RATE = 85;
const TAX_RATE = 0.05;
const SHIPPING_CHARGE = 99;
const FREE_SHIPPING_LIMIT = 2000;

// APPLICATION STATE

let products = [];
let cart = [];

let selectedCategory = "all";
let searchTerm = "";
let sortOption = "default";

// DOM ELEMENTS

const productGrid = document.getElementById("productGrid");
const productTotal = document.getElementById("productTotal");

const searchInput = document.getElementById("searchInput");
const categoryFilters = document.getElementById("categoryFilters");
const sortSelect = document.getElementById("sortSelect");

const cartDrawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");
const cartItems = document.getElementById("cartItems");

const cartCount = document.getElementById("cartCount");
const drawerCount = document.getElementById("drawerCount");

const subtotalElement = document.getElementById("subtotal");
const taxElement = document.getElementById("tax");
const shippingElement = document.getElementById("shipping");
const totalElement = document.getElementById("total");

const shippingMessage = document.getElementById("shippingMessage");
const checkoutBtn = document.getElementById("checkoutBtn");

const checkoutModal = document.getElementById("checkoutModal");
const checkoutForm = document.getElementById("checkoutForm");
const checkoutContent = document.getElementById("checkoutContent");

const checkoutTotal = document.getElementById("checkoutTotal");
const toast = document.getElementById("toast");

// =========================================
// HELPER FUNCTIONS
// =========================================

// Convert USD into demo INR

function convertToINR(price) {
    return price * EXCHANGE_RATE;
}

// Format currency

function formatPrice(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}

// Escape HTML

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Toast notification

let toastTimer;

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// =========================================
// FETCH PRODUCTS FROM FAKESTORE API
// =========================================

async function fetchProducts() {

    productGrid.innerHTML =
        '<div class="loading">Preparing your collection...</div>';

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch products.");
        }

        products = await response.json();

        loadCart();

        renderProducts();

        updateCartUI();

        console.log("NIVORA products loaded:", products);

    } catch (error) {

        console.error("Product API error:", error);

        productGrid.innerHTML = `
            <div class="empty-products">
                <h3>Something went wrong.</h3>
                <p>We couldn't load the collection.</p>
                <button class="add-btn" id="retryBtn">
                    TRY AGAIN
                </button>
            </div>
        `;

        document.getElementById("retryBtn")
            .addEventListener("click", fetchProducts);
    }
}

// =========================================
// DISPLAY PRODUCTS
// =========================================

function renderProducts() {

    let filteredProducts = [...products];

    // CATEGORY FILTER

    if (selectedCategory !== "all") {

        filteredProducts = filteredProducts.filter(product =>
            product.category === selectedCategory
        );
    }

    // SEARCH FILTER

    if (searchTerm) {

        filteredProducts = filteredProducts.filter(product =>
            product.title.toLowerCase().includes(
                searchTerm.toLowerCase()
            )
        );
    }

    // SORT PRODUCTS

    if (sortOption === "low") {

        filteredProducts.sort((a, b) =>
            a.price - b.price
        );
    }

    if (sortOption === "high") {

        filteredProducts.sort((a, b) =>
            b.price - a.price
        );
    }

    if (sortOption === "rating") {

        filteredProducts.sort((a, b) =>
            b.rating.rate - a.rating.rate
        );
    }

    productTotal.textContent =
        `${filteredProducts.length} PRODUCTS`;

    // EMPTY RESULT

    if (filteredProducts.length === 0) {

        productGrid.innerHTML = `
            <div class="empty-products">
                <h3>No products found.</h3>
                <p>Try another category or search term.</p>
            </div>
        `;

        return;
    }

    // PRODUCT CARDS

    productGrid.innerHTML = filteredProducts.map(product => {

        const title = escapeHTML(product.title);
        const image = escapeHTML(product.image);
        const category = escapeHTML(product.category);

        const price = convertToINR(product.price);
        const rating = Number(product.rating.rate).toFixed(1);

        let badge = "POPULAR";

        if (product.rating.rate >= 4.5) {
            badge = "BEST RATED";
        } else if (product.price < 20) {
            badge = "VALUE PICK";
        }

        return `
            <article class="product-card">

                <div class="product-image">

                    <span class="product-badge">
                        ${badge}
                    </span>

                    <img
                        src="${image}"
                        alt="${title}"
                        loading="lazy"
                    >

                </div>

                <div class="product-info">

                    <span class="product-category">
                        ${category}
                    </span>

                    <h3 title="${title}">
                        ${title}
                    </h3>

                    <div class="product-rating">
                        ★ ${rating}
                        <span>(${product.rating.count} reviews)</span>
                    </div>

                    <div class="product-bottom">

                        <span class="product-price">
                            ${formatPrice(price)}
                        </span>

                        <button
                            class="add-btn"
                            data-product-id="${product.id}"
                        >
                            + ADD
                        </button>

                    </div>

                </div>

            </article>
        `;

    }).join("");
}

// =========================================
// SEARCH PRODUCTS
// =========================================

searchInput.addEventListener("input", event => {

    searchTerm = event.target.value.trim();

    renderProducts();

});

// SEARCH ICON

document.getElementById("searchToggle")
    .addEventListener("click", () => {

        document.getElementById("collection")
            .scrollIntoView({ behavior: "smooth" });

        setTimeout(() => {
            searchInput.focus();
        }, 400);

    });

// =========================================
// CATEGORY FILTER
// =========================================

categoryFilters.addEventListener("click", event => {

    const button = event.target.closest(".filter-btn");

    if (!button) return;

    document.querySelectorAll(".filter-btn")
        .forEach(btn => btn.classList.remove("active"));

    button.classList.add("active");

    selectedCategory = button.dataset.category;

    renderProducts();

});

// =========================================
// SORT PRODUCTS
// =========================================

sortSelect.addEventListener("change", event => {

    sortOption = event.target.value;

    renderProducts();

});

// =========================================
// ADD TO CART
// =========================================

function addToCart(productId) {

    const product = products.find(
        item => item.id === Number(productId)
    );

    if (!product) return;

    const existingItem = cart.find(
        item => item.id === product.id
    );

    if (existingItem) {

        if (existingItem.quantity >= 99) {
            showToast("Maximum quantity reached.");
            return;
        }

        existingItem.quantity++;

    } else {

        cart.push({
            ...product,
            quantity: 1
        });

    }

    saveCart();

    updateCartUI();

    showToast("Added to your NIVORA bag!");
}

// ADD BUTTON EVENT

productGrid.addEventListener("click", event => {

    const button = event.target.closest(".add-btn");

    if (!button || !button.dataset.productId) return;

    addToCart(button.dataset.productId);

});

// =========================================
// LOCAL STORAGE
// =========================================

// SAVE CART

function saveCart() {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(cart)
    );

}

// LOAD CART

function loadCart() {

    try {

        const savedCart = localStorage.getItem(STORAGE_KEY);

        if (!savedCart) {
            cart = [];
            return;
        }

        const parsedCart = JSON.parse(savedCart);

        if (!Array.isArray(parsedCart)) {
            cart = [];
            return;
        }

        cart = parsedCart.filter(item => {

            return (
                Number.isInteger(item.id) &&
                Number.isInteger(item.quantity) &&
                item.quantity >= 1 &&
                item.quantity <= 99 &&
                products.some(product => product.id === item.id)
            );

        }).map(item => ({

            ...products.find(product => product.id === item.id),
            quantity: item.quantity

        }));

    } catch (error) {

        console.error("Storage error:", error);

        cart = [];

    }

}

// =========================================
// UPDATE QUANTITY
// =========================================

function updateQuantity(productId, change) {

    const item = cart.find(
        product => product.id === Number(productId)
    );

    if (!item) return;

    const newQuantity = item.quantity + change;

    if (newQuantity <= 0) {

        removeFromCart(productId);

        return;
    }

    if (newQuantity > 99) {

        showToast("Maximum quantity is 99.");

        return;
    }

    item.quantity = newQuantity;

    saveCart();

    updateCartUI();

}

// =========================================
// REMOVE FROM CART
// =========================================

function removeFromCart(productId) {

    cart = cart.filter(
        item => item.id !== Number(productId)
    );

    saveCart();

    updateCartUI();

    showToast("Product removed from bag.");

}

// =========================================
// CART COUNT
// =========================================

function getCartCount() {

    return cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

}

// =========================================
// SUBTOTAL
// =========================================

function calculateSubtotal() {

    return cart.reduce((total, item) => {

        return total +
            convertToINR(item.price) * item.quantity;

    }, 0);

}

// =========================================
// TAX
// =========================================

function calculateTax() {

    return calculateSubtotal() * TAX_RATE;

}

// =========================================
// SHIPPING
// =========================================

function calculateShipping() {

    const subtotal = calculateSubtotal();

    if (
        subtotal === 0 ||
        subtotal >= FREE_SHIPPING_LIMIT
    ) {
        return 0;
    }

    return SHIPPING_CHARGE;

}

// =========================================
// TOTAL
// =========================================

function calculateTotal() {

    return (
        calculateSubtotal() +
        calculateTax() +
        calculateShipping()
    );

}

// =========================================
// DISPLAY CART ITEMS
// =========================================

function renderCartItems() {

    if (cart.length === 0) {

        cartItems.innerHTML = `
            <div class="empty-cart">
                <span>♡</span>
                <strong>Your bag is waiting.</strong>
                <p>Discover something worth having.</p>
            </div>
        `;

        return;
    }

    cartItems.innerHTML = cart.map(item => {

        const title = escapeHTML(item.title);
        const image = escapeHTML(item.image);

        const price = convertToINR(item.price);

        return `
            <div class="cart-item">

                <img src="${image}" alt="${title}">

                <div>

                    <h4>${title}</h4>

                    <p>${formatPrice(price)}</p>

                    <div class="quantity-control">

                        <button
                            data-action="decrease"
                            data-id="${item.id}"
                            aria-label="Decrease quantity"
                        >−</button>

                        <span>${item.quantity}</span>

                        <button
                            data-action="increase"
                            data-id="${item.id}"
                            aria-label="Increase quantity"
                        >+</button>

                    </div>

                    <button
                        class="remove-btn"
                        data-action="remove"
                        data-id="${item.id}"
                    >
                        REMOVE
                    </button>

                </div>

                <strong>
                    ${formatPrice(price * item.quantity)}
                </strong>

            </div>
        `;

    }).join("");

}

// =========================================
// CART BUTTON EVENTS
// =========================================

cartItems.addEventListener("click", event => {

    const button = event.target.closest("button");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "increase") {
        updateQuantity(id, 1);
    }

    if (action === "decrease") {
        updateQuantity(id, -1);
    }

    if (action === "remove") {
        removeFromCart(id);
    }

});

// =========================================
// UPDATE CART UI
// =========================================

function updateCartUI() {

    const count = getCartCount();

    cartCount.textContent = count;
    drawerCount.textContent = `(${count})`;

    renderCartItems();

    const subtotal = calculateSubtotal();
    const tax = calculateTax();
    const shipping = calculateShipping();
    const total = calculateTotal();

    subtotalElement.textContent = formatPrice(subtotal);

    taxElement.textContent = formatPrice(tax);

    shippingElement.textContent =
        shipping === 0 && count > 0
            ? "FREE"
            : formatPrice(shipping);

    totalElement.textContent = formatPrice(total);

    checkoutBtn.disabled = count === 0;

    // SHIPPING MESSAGE

    if (count === 0) {

        shippingMessage.textContent =
            "Your shopping bag is waiting.";

    } else if (subtotal >= FREE_SHIPPING_LIMIT) {

        shippingMessage.textContent =
            "Congratulations! You unlocked free shipping.";

    } else {

        const remaining =
            FREE_SHIPPING_LIMIT - subtotal;

        shippingMessage.textContent =
            `Add ${formatPrice(remaining)} more for free shipping.`;

    }

}

// =========================================
// OPEN CART DRAWER
// =========================================

function openCartDrawer() {

    cartDrawer.classList.add("open");
    overlay.classList.add("show");

    cartDrawer.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

}

// =========================================
// CLOSE CART DRAWER
// =========================================

function closeCartDrawer() {

    cartDrawer.classList.remove("open");
    overlay.classList.remove("show");

    cartDrawer.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";

}

document.getElementById("openCart")
    .addEventListener("click", openCartDrawer);

document.getElementById("closeCart")
    .addEventListener("click", closeCartDrawer);

overlay.addEventListener("click", closeCartDrawer);

// =========================================
// CHECKOUT MODAL
// =========================================

checkoutBtn.addEventListener("click", () => {

    if (cart.length === 0) return;

    checkoutTotal.textContent = formatPrice(calculateTotal());

    checkoutModal.classList.add("show");

});

// CLOSE CHECKOUT MODAL

document.getElementById("closeModal")
    .addEventListener("click", () => {

        checkoutModal.classList.remove("show");

    });

checkoutModal.addEventListener("click", event => {

    if (event.target === checkoutModal) {

        checkoutModal.classList.remove("show");

    }

});

// =========================================
// PLACE DEMO ORDER
// =========================================

checkoutForm.addEventListener("submit", event => {

    event.preventDefault();

    if (cart.length === 0) return;

    const customerName =
        document.getElementById("customerName").value.trim();

    const customerEmail =
        document.getElementById("customerEmail").value.trim();

    const customerAddress =
        document.getElementById("customerAddress").value.trim();

    if (
        !customerName ||
        !customerEmail ||
        !customerAddress
    ) {
        showToast("Please complete all fields.");
        return;
    }

    // CREATE ORDER

    const orderId =
        "NIV" + Date.now().toString().slice(-8);

    const orderTotal = calculateTotal();

    const orderItems = [...cart];

    const order = {

        orderId,
        customerName,
        customerEmail,
        customerAddress,
        items: orderItems,
        total: orderTotal,
        date: new Date().toISOString()

    };

    console.log("NIVORA Demo Order:", order);

    // SHOW CONFIRMATION

    checkoutContent.innerHTML = `

        <div class="success-message">

            <div class="success-icon">✓</div>

            <span class="eyebrow">ORDER CONFIRMED</span>

            <h2>Thank you, ${escapeHTML(customerName)}.</h2>

            <p>
                Your demo order has been successfully placed.
                This is a simulated checkout, not a real purchase.
            </p>

            <div class="order-id">

                Order ID: <strong>${orderId}</strong>

                <br><br>

                Order Total:
                <strong>${formatPrice(orderTotal)}</strong>

            </div>

            <button class="checkout-btn" id="continueShopping">
                CONTINUE SHOPPING →
            </button>

        </div>

    `;

    // CLEAR CART

    cart = [];

    saveCart();

    updateCartUI();

    showToast("Your NIVORA order is confirmed!");

    // CONTINUE SHOPPING

    document.getElementById("continueShopping")
        .addEventListener("click", () => {

            checkoutModal.classList.remove("show");

            closeCartDrawer();

            checkoutForm.reset();

            window.location.reload();

        });

});

// =========================================
// KEYBOARD ACCESSIBILITY
// =========================================

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        closeCartDrawer();

        checkoutModal.classList.remove("show");

    }

});

// =========================================
// INITIALIZE APPLICATION
// =========================================

function initializeApp() {

    console.log("NIVORA Application Started!");

    fetchProducts();

}

initializeApp();
