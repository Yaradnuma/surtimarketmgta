/* 
   SURTIMARKET - LÓGICA DE CONTROL CENTRALIZADA (JAVASCRIPT)
   Gestión del catálogo, carrito de compras con persistencia, modalidad de envío
   y compilador de mensajes de WhatsApp.
*/

// --- 1. BASE DE DATOS DE PRODUCTOS LOCALES ---
const PRODUCT_DATABASE = [
    // LICORES
    {
        id: 'lic-01',
        name: 'Vodka Beluga Premium 700ml',
        category: 'licores',
        image: 'assets/hero_liquor_aisle_1778537372727.png', // Fallback premium o real
        retailPrice: 15.00,
        wholesalePrice: 11.50,
        wholesaleQty: 6,
        unit: 'Botella'
    },
    {
        id: 'lic-02',
        name: 'Whisky Highland Park 12 Años 700ml',
        category: 'licores',
        image: 'assets/hero_liquor_aisle_1778537372727.png',
        retailPrice: 45.00,
        wholesalePrice: 38.00,
        wholesaleQty: 3,
        unit: 'Botella'
    },
    {
        id: 'lic-03',
        name: 'Ron Cacique Añejo 750ml',
        category: 'licores',
        image: 'assets/product_rum_1778537690198.png',
        retailPrice: 14.99,
        wholesalePrice: 12.00,
        wholesaleQty: 6,
        unit: 'Botella'
    },
    {
        id: 'lic-04',
        name: 'Ron Surtimarket Premium Extra Añejo',
        category: 'licores',
        image: 'assets/product_rum_1778537690198.png',
        retailPrice: 22.00,
        wholesalePrice: 18.00,
        wholesaleQty: 6,
        unit: 'Botella'
    },
    
    // VÍVERES
    {
        id: 'viv-01',
        name: 'Harina de Maíz Precocida P.A.N. 1kg',
        category: 'viveres',
        image: 'assets/product_pasta_1778537731312.png', // Fallback or real
        retailPrice: 1.20,
        wholesalePrice: 0.95,
        wholesaleQty: 10,
        unit: 'Paquete'
    },
    {
        id: 'viv-02',
        name: 'Pasta Primor Spaghetti 1kg',
        category: 'viveres',
        image: 'assets/product_pasta_1778537731312.png',
        retailPrice: 1.50,
        wholesalePrice: 1.20,
        wholesaleQty: 12,
        unit: 'Paquete'
    },
    {
        id: 'viv-03',
        name: 'Arroz Primor Clásico 1kg',
        category: 'viveres',
        image: 'assets/insta_grocery_1778537971655.png',
        retailPrice: 1.30,
        wholesalePrice: 1.05,
        wholesaleQty: 12,
        unit: 'Paquete'
    },
    {
        id: 'viv-04',
        name: 'Agua Mineral Minalba Premium 1L',
        category: 'viveres',
        image: 'assets/product_water_1778537855140.png',
        retailPrice: 0.80,
        wholesalePrice: 0.65,
        wholesaleQty: 12,
        unit: 'Botella'
    },

    // FARMACIA
    {
        id: 'far-01',
        name: 'Aspirina Adulto 100mg (Caja 30 Tabletas)',
        category: 'farmacia',
        image: 'assets/product_aspirin_1778537742787.png',
        retailPrice: 3.50,
        wholesalePrice: 2.80,
        wholesaleQty: 10,
        unit: 'Caja'
    },
    {
        id: 'far-02',
        name: 'Acetaminofén Genfar 500mg (Caja 10 Tabletas)',
        category: 'farmacia',
        image: 'assets/product_aspirin_1778537742787.png',
        retailPrice: 2.00,
        wholesalePrice: 1.50,
        wholesaleQty: 10,
        unit: 'Caja'
    },
    {
        id: 'far-03',
        name: 'Alcohol Antiséptico 70% 500ml',
        category: 'farmacia',
        image: 'assets/product_aspirin_1778537742787.png',
        retailPrice: 2.50,
        wholesalePrice: 1.90,
        wholesaleQty: 6,
        unit: 'Frasco'
    }
];

// --- 2. CONFIGURACIÓN DEL SISTEMA ---
const TASA_DEL_DIA = 36.50; // Tasa oficial referencial USD a Bs.
const SHIPPNG_COST = 3.50; // Costo por delivery fijo

// --- 3. MÉTODOS DE CONTROL DEL CARRITO (ESTADO PERSISTIDO) ---

// Obtener carrito del localStorage
function getCart() {
    const cart = localStorage.getItem('surtimarket_cart');
    return cart ? JSON.parse(cart) : [];
}

// Guardar carrito en localStorage
function saveCart(cart) {
    localStorage.setItem('surtimarket_cart', JSON.stringify(cart));
    updateHeaderCartCount();
}

// Agregar producto al carrito
function addToCart(productId, quantity = 1) {
    let cart = getCart();
    const product = PRODUCT_DATABASE.find(p => p.id === productId);
    
    if (!product) return;
    
    const existingIndex = cart.findIndex(item => item.productId === productId);
    if (existingIndex > -1) {
        cart[existingIndex].quantity += quantity;
    } else {
        cart.push({
            productId: productId,
            quantity: quantity
        });
    }
    
    saveCart(cart);
    showFloatingAlert(`¡Agregado al pedido: ${product.name}!`);
}

// Modificar cantidad directamente en el carrito
function updateCartQty(productId, quantity) {
    let cart = getCart();
    const existingIndex = cart.findIndex(item => item.productId === productId);
    
    if (existingIndex > -1) {
        if (quantity <= 0) {
            cart.splice(existingIndex, 1);
        } else {
            cart[existingIndex].quantity = quantity;
        }
        saveCart(cart);
    }
}

// Eliminar producto por completo
function removeFromCart(productId) {
    let cart = getCart();
    cart = cart.filter(item => item.productId !== productId);
    saveCart(cart);
}

// Vaciar Carrito
function clearCart() {
    localStorage.removeItem('surtimarket_cart');
    updateHeaderCartCount();
}

// Obtener totales del carrito (Lógica de Detal vs Mayor integrada)
function getCartTotals() {
    const cart = getCart();
    let subtotal = 0;
    let savings = 0;
    
    const items = cart.map(cartItem => {
        const product = PRODUCT_DATABASE.find(p => p.id === cartItem.productId);
        if (!product) return null;
        
        // Detección automática de tarifa
        const isWholesale = cartItem.quantity >= product.wholesaleQty;
        const unitPrice = isWholesale ? product.wholesalePrice : product.retailPrice;
        const itemSubtotal = unitPrice * cartItem.quantity;
        
        // Cálculo del ahorro
        const standardCost = product.retailPrice * cartItem.quantity;
        const actualCost = itemSubtotal;
        const itemSavings = standardCost - actualCost;
        
        subtotal += itemSubtotal;
        savings += itemSavings;
        
        return {
            product,
            quantity: cartItem.quantity,
            isWholesale,
            unitPrice,
            subtotal: itemSubtotal,
            savings: itemSavings
        };
    }).filter(Boolean);
    
    const mode = getModality();
    const shipping = mode === 'delivery' ? SHIPPNG_COST : 0;
    const total = subtotal + shipping;
    
    return {
        items,
        subtotal,
        savings,
        shipping,
        total,
        totalVES: total * TASA_DEL_DIA
    };
}

// --- 4. MODALIDAD DE SERVICIO ---
function getModality() {
    return localStorage.getItem('surtimarket_modality') || 'delivery';
}

function setModality(mode) {
    localStorage.setItem('surtimarket_modality', mode);
    // Sincronizar UI de selector si existe en página
    updateModalityUIState();
}

// Sincronizar UI del selector visual
function updateModalityUIState() {
    const mode = getModality();
    const cards = document.querySelectorAll('.modality-card');
    if (!cards.length) return;
    
    cards.forEach(card => {
        if (card.dataset.mode === mode) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });
}

// --- 5. CAMPOS DEL CHECKOUT ---
function getBillingData() {
    const data = localStorage.getItem('surtimarket_billing');
    return data ? JSON.parse(data) : {
        name: '',
        rif: '',
        phone: '',
        address: '',
        pickupTime: ''
    };
}

function saveBillingData(data) {
    localStorage.setItem('surtimarket_billing', JSON.stringify(data));
}

// --- 6. COMUNES DE INTERFAZ (HEADER / FOOTER EN TODAS LAS PÁGINAS) ---

// Sincronizar el contador del carrito en la cabecera
function updateHeaderCartCount() {
    const cart = getCart();
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const badges = document.querySelectorAll('.cart-badge');
    badges.forEach(badge => {
        badge.textContent = totalItems;
        badge.style.display = totalItems > 0 ? 'flex' : 'none';
    });
}

// Alertas flotantes bonitas
function showFloatingAlert(message) {
    // Buscar si ya hay un contenedor de alertas
    let alertContainer = document.getElementById('floating-alerts');
    if (!alertContainer) {
        alertContainer = document.createElement('div');
        alertContainer.id = 'floating-alerts';
        alertContainer.style.position = 'fixed';
        alertContainer.style.bottom = '100px';
        alertContainer.style.right = '25px';
        alertContainer.style.zIndex = '3000';
        alertContainer.style.display = 'flex';
        alertContainer.style.flexDirection = 'column';
        alertContainer.style.gap = '10px';
        document.body.appendChild(alertContainer);
    }
    
    const alert = document.createElement('div');
    alert.style.backgroundColor = 'var(--primary-dark)';
    alert.style.color = 'var(--text-light)';
    alert.style.padding = '1rem 1.5rem';
    alert.style.borderRadius = 'var(--radius-md)';
    alert.style.boxShadow = 'var(--shadow-premium)';
    alert.style.borderLeft = '4px solid var(--accent)';
    alert.style.fontWeight = '700';
    alert.style.fontSize = '0.95rem';
    alert.style.display = 'flex';
    alert.style.alignItems = 'center';
    alert.style.gap = '0.8rem';
    alert.style.opacity = '0';
    alert.style.transform = 'translateY(20px)';
    alert.style.transition = 'var(--transition-normal)';
    
    alert.innerHTML = `<i class="fas fa-check-circle" style="color: var(--accent)"></i> <span>${message}</span>`;
    alertContainer.appendChild(alert);
    
    // Forzar reflow
    alert.offsetHeight;
    
    alert.style.opacity = '1';
    alert.style.transform = 'translateY(0)';
    
    setTimeout(() => {
        alert.style.opacity = '0';
        alert.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            alert.remove();
        }, 300);
    }, 3000);
}

// Modal de perfil demo
function setupProfileModal() {
    const profileBtns = document.querySelectorAll('.action-btn-profile');
    if (!profileBtns.length) return;
    
    // Crear el modal en el body si no existe
    let modal = document.getElementById('profile-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'profile-modal';
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-card">
                <button class="modal-close"><i class="fas fa-times"></i></button>
                <h3 class="modal-title"><i class="fas fa-user-circle text-gradient"></i> Perfil de Usuario</h3>
                <p style="color: var(--text-muted); margin-bottom: 1.5rem;">Bienvenido a la distribuidora mayorista y al detal de la Isla de Margarita.</p>
                <div style="background-color: var(--bg-main); padding: 1.2rem; border-radius: var(--radius-md); border-left: 4px solid var(--accent); margin-bottom: 1.5rem;">
                    <strong style="color: var(--primary-dark); display: block; margin-bottom: 0.2rem;">Cuenta Corporativa Activa</strong>
                    <p style="font-size: 0.9rem; color: var(--text-muted);">Los precios al mayor se aplican automáticamente en tu carrito al cumplir las cantidades requeridas.</p>
                </div>
                <div class="checkout-form">
                    <div class="form-group">
                        <label>Nombre de Usuario / Empresa</label>
                        <input type="text" class="form-control" value="Negocios Margarita C.A." disabled>
                    </div>
                    <div class="form-group">
                        <label>Cédula o RIF</label>
                        <input type="text" class="form-control" value="J-40987654-3" disabled>
                    </div>
                </div>
                <button class="btn btn-primary" style="width: 100%; margin-top: 1.5rem;" onclick="document.getElementById('profile-modal').style.display='none'">Cerrar Sesión</button>
            </div>
        `;
        document.body.appendChild(modal);
        
        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.style.display = 'none';
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.style.display = 'none';
        });
    }
    
    profileBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            modal.style.display = 'flex';
        });
    });
}

// Configurar buscador del header
function setupHeaderSearch() {
    const searchInputs = document.querySelectorAll('.search-input');
    searchInputs.forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const query = input.value.trim();
                if (query) {
                    // Redirigir a catálogo con parámetro de búsqueda
                    window.location.href = `catalogo.html?search=${encodeURIComponent(query)}`;
                }
            }
        });
    });
}

// Ejecutar al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    updateHeaderCartCount();
    setupProfileModal();
    setupHeaderSearch();
});
