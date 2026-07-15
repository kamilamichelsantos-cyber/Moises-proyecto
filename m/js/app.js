// ==================== UTILITIES ====================
function debounce(fn, ms) { let t; return function() { clearTimeout(t); t = setTimeout(() => fn.apply(this, arguments), ms); }; }
function escHtml(s) { const d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML; }
let debouncedRenderCatalogo, debouncedRenderInventario, debouncedRenderVenta;

// ==================== DATA VARIABLES ====================
let productos = JSON.parse(localStorage.getItem('mp_productos')) || [];
let combos = JSON.parse(localStorage.getItem('mp_combos')) || [];
let ventas = JSON.parse(localStorage.getItem('mp_ventas')) || [];
let deudas = JSON.parse(localStorage.getItem('mp_deudas')) || [];
let categorias = JSON.parse(localStorage.getItem('mp_categorias')) || ['General'];
let usuarios = JSON.parse(localStorage.getItem('mp_usuarios')) || [{ id: '1', nombre: 'Moises', login: 'Moises1203', pass: 'Moises241224', rol: 'admin' }];
let clientes = JSON.parse(localStorage.getItem('mp_clientes')) || [];
let gastos = JSON.parse(localStorage.getItem('mp_gastos')) || [];
let cajas = JSON.parse(localStorage.getItem('mp_cajas')) || [];
let carrito = [];
let currentUser = null;
let reservas = JSON.parse(localStorage.getItem('mp_reservas')) || [];
let devoluciones = JSON.parse(localStorage.getItem('mp_devoluciones')) || [];
let ajustesInventario = JSON.parse(localStorage.getItem('mp_ajustesInventario')) || [];
let historialPrecios = JSON.parse(localStorage.getItem('mp_historialPrecios')) || [];
let ventaRapidaId = null;
let calcExpression = '';
let editingComboProductos = [];
let chartInstances = {};
let cajaActual = JSON.parse(localStorage.getItem('mp_cajaActual')) || null;
let editingProductImages = [];
let batchSelected = [];
let presentationProducts = [];
let presentationIndex = 0;
let presentationAutoPlayInterval = null;

function saveData(key, data) { localStorage.setItem('mp_' + key, JSON.stringify(data)); }

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
    const adminIdx = usuarios.findIndex(u => u.login === 'Moises1203');
    if (adminIdx === -1) {
        usuarios.unshift({ id: '1', nombre: 'Moises', login: 'Moises1203', pass: 'Moises241224', rol: 'admin' });
    } else {
        if (usuarios[adminIdx].pass !== 'Moises241224') usuarios[adminIdx].pass = 'Moises241224';
        if (usuarios[adminIdx].rol !== 'admin') usuarios[adminIdx].rol = 'admin';
    }
    localStorage.setItem('mp_usuarios', JSON.stringify(usuarios));
    const savedUser = localStorage.getItem('mp_currentUser');
    if (savedUser) { currentUser = JSON.parse(savedUser); showApp(); }
    const darkMode = localStorage.getItem('mp_darkMode') === 'true';
    if (darkMode) { document.body.classList.add('dark'); const sw = document.getElementById('darkModeSwitch'); if (sw) sw.checked = true; const icon = document.querySelector('#themeToggle i'); if (icon) icon.className = 'fas fa-sun'; }

    document.getElementById('menuBtn').addEventListener('click', () => {
        document.getElementById('sidebar').classList.add('open');
    });
    document.getElementById('closeSidebar').addEventListener('click', () => {
        document.getElementById('sidebar').classList.remove('open');
    });
    document.getElementById('notifBtn').addEventListener('click', () => {
        const panel = document.getElementById('notifPanel');
        panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });

    const ventaCreditoCheck = document.getElementById('ventaCredito');
    if (ventaCreditoCheck) {
        ventaCreditoCheck.addEventListener('change', (e) => {
            const dp = document.getElementById('diasPlazo');
            if (dp) dp.style.display = e.target.checked ? 'block' : 'none';
        });
    }

    populateClientSelect();

    const ventaRapidaCantidad = document.getElementById('ventaRapidaCantidad');
    if (ventaRapidaCantidad) {
        ventaRapidaCantidad.addEventListener('input', () => {
            const prod = productos.find(p => p.id === ventaRapidaId);
            if (prod) {
                const qty = parseInt(ventaRapidaCantidad.value) || 0;
                document.getElementById('ventaRapidaTotal').textContent = `$${(prod.precio * qty).toFixed(2)}`;
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        const calcSection = document.getElementById('seccionCalculadora');
        if (calcSection && calcSection.classList.contains('active')) {
            if (e.key >= '0' && e.key <= '9') { calcInput(e.key); }
            else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') { calcInput(e.key); }
            else if (e.key === '.' || e.key === ',') { calcInput('.'); }
            else if (e.key === '(' || e.key === ')') { calcInput(e.key); }
            else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); calcEquals(); }
            else if (e.key === 'Backspace') { calcBackspace(); }
            else if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') { calcClear(); }
        }

        if (currentUser && currentUser.rol === 'admin') {
            const isInput = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT';
            if (e.ctrlKey || e.metaKey) {
                switch(e.key.toLowerCase()) {
                    case 'n': e.preventDefault(); document.querySelector('[data-section="ventas"]')?.click(); break;
                    case 'i': e.preventDefault(); document.querySelector('[data-section="inventario"]')?.click(); break;
                    case 'h': e.preventDefault(); document.querySelector('[data-section="historial"]')?.click(); break;
                    case 'd': e.preventDefault(); document.querySelector('[data-section="dashboard"]')?.click(); break;
                    case 'k': e.preventDefault(); document.querySelector('[data-section="caja"]')?.click(); break;
                    case 'r': e.preventDefault(); document.querySelector('[data-section="reportes"]')?.click(); break;
                }
            }
            if (!isInput) {
                switch(e.key) {
                    case 'F2': e.preventDefault(); abrirModalProducto(); break;
                    case 'F3': e.preventDefault(); if(carrito.length > 0) completarVenta(); break;
                    case 'F4': e.preventDefault(); limpiarCarrito(); break;
                    case '/': e.preventDefault(); document.getElementById('buscarVenta')?.focus(); break;
                }
            }
        }
    });

    initImageUpload();
    debouncedRenderCatalogo = debounce(renderCatalogo, 300);
    debouncedRenderInventario = debounce(renderizarInventario, 300);
    debouncedRenderVenta = debounce(renderizarProductosVenta, 300);
});

// ==================== TOAST NOTIFICATIONS ====================
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };
    toast.innerHTML = `<i class="fas ${icons[type] || icons.success}"></i><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.classList.add('show'); }, 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==================== MODALS ====================
function abrirModal(id) {
    document.getElementById(id).style.display = 'flex';
    setTimeout(() => document.getElementById(id).classList.add('show'), 10);
}

function cerrarModal(id) {
    const modal = document.getElementById(id);
    modal.classList.remove('show');
    setTimeout(() => { modal.style.display = 'none'; }, 300);
}

// ==================== PERSISTENCE ====================
function guardarDatos() {
    localStorage.setItem('mp_productos', JSON.stringify(productos));
    localStorage.setItem('mp_combos', JSON.stringify(combos));
    localStorage.setItem('mp_ventas', JSON.stringify(ventas));
    localStorage.setItem('mp_deudas', JSON.stringify(deudas));
    localStorage.setItem('mp_categorias', JSON.stringify(categorias));
    localStorage.setItem('mp_usuarios', JSON.stringify(usuarios));
    localStorage.setItem('mp_clientes', JSON.stringify(clientes));
    localStorage.setItem('mp_gastos', JSON.stringify(gastos));
    localStorage.setItem('mp_cajas', JSON.stringify(cajas));
    localStorage.setItem('mp_devoluciones', JSON.stringify(devoluciones));
    localStorage.setItem('mp_ajustesInventario', JSON.stringify(ajustesInventario));
    localStorage.setItem('mp_historialPrecios', JSON.stringify(historialPrecios));
    localStorage.setItem('mp_reservas', JSON.stringify(reservas));
}

// ==================== HELPERS ====================
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function initDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const el = document.getElementById('dateDisplay');
    if (el) el.textContent = capitalize(now.toLocaleDateString('es-ES', options));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function formatCurrency(amount) {
    return `$${parseFloat(amount || 0).toFixed(2)}`;
}

// ==================== APP INIT ====================
function showApp() {
    document.getElementById('loginScreen').style.display = 'none';

    if (currentUser.rol !== 'admin') {
        document.getElementById('catalogView').style.display = 'block';
        document.getElementById('appWrapper').style.display = 'none';
        document.getElementById('catalogUserName').textContent = currentUser.nombre;
        renderCatalogo();
    } else {
        document.getElementById('catalogView').style.display = 'none';
        document.getElementById('appWrapper').style.display = 'block';

        document.getElementById('sidebarUserName').textContent = currentUser.nombre;
        const roles = { admin: 'Administrador', vendedor: 'Vendedor', consultor: 'Consultor' };
        document.getElementById('sidebarUserRole').textContent = roles[currentUser.rol] || currentUser.rol;
        document.querySelector('.sidebar-avatar').textContent = currentUser.nombre.charAt(0).toUpperCase();

        initNavigation();
        initDate();
        verificarNotificaciones();
        solicitarPermisoNotificaciones();

        const navLinks = document.querySelectorAll('.nav-link');
        if (navLinks.length > 0) {
            const firstLink = navLinks[0];
            firstLink.click();
        }

        applyRoleRestrictions();

        try {
            const { lowStock, outOfStock } = checkStockAlerts();
            if (outOfStock.length > 0) showToast(`${outOfStock.length} producto(s) agotados`, 'error');
            else if (lowStock.length > 0) showToast(`${lowStock.length} producto(s) con stock bajo`, 'warning');
            updateCajaUI();
            renderizarGanancias();
        } catch(e) { console.warn('Init warning:', e.message); }
    }
}


let catalogCategoriaActual = 'Todas';
let catalogFavFilter = false;
let catalogReserveCart = [];

function renderCatalogo() {
    const search = (document.getElementById('catalogSearch')?.value || '').toLowerCase();
    const sort = document.getElementById('catalogSort')?.value || 'default';
    const priceMin = parseFloat(document.getElementById('catalogPriceMin')?.value) || 0;
    const priceMax = parseFloat(document.getElementById('catalogPriceMax')?.value) || Infinity;
    const catBtns = document.getElementById('catalogCategoryBtns');
    const grid = document.getElementById('catalogProducts');
    const combosSection = document.getElementById('catalogCombosSection');
    const combosGrid = document.getElementById('catalogCombos');
    if (!grid) return;

    const favs = JSON.parse(localStorage.getItem('mp_favoritos') || '[]');

    const cats = ['Todas', ...new Set(productos.map(p => p.categoria).filter(Boolean))];
    catBtns.innerHTML = cats.map(c => `<button class="btn btn-sm ${catalogCategoriaActual === c ? 'btn-primary' : 'btn-secondary'}" onclick="catalogCategoriaActual='${c}'; renderCatalogo();">${c}</button>`).join('');

    let filtered = productos.filter(p => p.cantidad > 0);
    if (search) filtered = filtered.filter(p => p.nombre.toLowerCase().includes(search) || (p.descripcion || '').toLowerCase().includes(search));
    if (catalogCategoriaActual !== 'Todas') filtered = filtered.filter(p => p.categoria === catalogCategoriaActual);
    if (catalogFavFilter) filtered = filtered.filter(p => favs.includes(p.id));
    filtered = filtered.filter(p => p.precio >= priceMin && p.precio <= priceMax);

    if (sort === 'price-asc') filtered.sort((a, b) => a.precio - b.precio);
    else if (sort === 'price-desc') filtered.sort((a, b) => b.precio - a.precio);
    else if (sort === 'name-asc') filtered.sort((a, b) => a.nombre.localeCompare(b.nombre));
    else if (sort === 'name-desc') filtered.sort((a, b) => b.nombre.localeCompare(a.nombre));

    const counter = document.getElementById('catalogCounter');
    if (counter) {
        counter.textContent = `Mostrando ${filtered.length} de ${productos.filter(p => p.cantidad > 0).length} productos`;
    }

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><h3>No hay productos disponibles</h3><p>Prueba con otra búsqueda o categoría</p></div>';
    } else {
        grid.innerHTML = filtered.map((p, idx) => {
            const isFav = favs.includes(p.id);
            const imgs = (p.imagenes && p.imagenes.length > 0) ? p.imagenes : (p.imagen ? [p.imagen] : []);
            const hasGallery = imgs.length > 1;
            return `
            <div class="catalog-card" style="animation-delay:${Math.min(idx * 0.05, 0.4)}s;">
                <div class="catalog-card-img" onclick="abrirDetalleProducto('${p.id}')" style="cursor:pointer; position:relative; overflow:hidden;">
                    ${hasGallery ?
                        `<div class="catalog-gallery-wrapper" id="gallery_${p.id}">
                            <img src="${imgs[0]}" alt="${p.nombre}" class="catalog-gallery-img">
                            <div class="gallery-arrows">
                                <button class="gallery-arrow" onclick="event.stopPropagation(); navegarGaleria('${p.id}', -1)"><i class="fas fa-chevron-left"></i></button>
                                <button class="gallery-arrow" onclick="event.stopPropagation(); navegarGaleria('${p.id}', 1)"><i class="fas fa-chevron-right"></i></button>
                            </div>
                            <span class="product-image-count"><i class="fas fa-images"></i> ${imgs.length}</span>
                        </div>` :
                        (imgs.length === 1 ? `<img src="${imgs[0]}" alt="${p.nombre}">` : `<div class="catalog-card-placeholder"><i class="fas fa-box"></i></div>`)
                    }
                    <button class="catalog-fav-btn ${isFav ? 'active' : ''}" onclick="event.stopPropagation(); toggleFavorito('${p.id}')" title="Favorito"><i class="fas fa-heart"></i></button>
                </div>
                <div class="catalog-card-body">
                    <span class="catalog-card-category">${escHtml(p.categoria || 'General')}</span>
                    <h3>${escHtml(p.nombre)}</h3>
                    ${p.color ? `<p class="catalog-card-size"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${p.colorHex || p.color};border:1px solid var(--border);vertical-align:middle;margin-right:4px;"></span>${escHtml(p.color)}</p>` : ''}
                    ${p.descripcion ? `<p class="catalog-card-desc">${escHtml(p.descripcion)}</p>` : ''}
                    <div class="catalog-card-footer">
                        <span class="catalog-card-price">${formatCurrency(p.precio)}</span>
                        <span class="catalog-card-stock ${p.cantidad <= (p.stockMinimo || 5) ? 'low' : ''}"><i class="fas fa-cube"></i> ${p.cantidad} disp.</span>
                    </div>
                    <div class="catalog-card-actions">
                        <button class="btn btn-success btn-reservar" onclick="abrirModalReserva('${p.id}')"><i class="fas fa-calendar-check"></i> Reservar</button>
                        <button class="btn btn-secondary btn-sm catalog-add-cart" onclick="toggleReserveCartItem('${p.id}')" title="Agregar al carrito de reservas"><i class="fas fa-cart-plus"></i></button>
                        <button class="btn btn-secondary btn-sm catalog-share-btn" onclick="compartirWhatsApp('${p.id}')" title="Compartir por WhatsApp"><i class="fab fa-whatsapp"></i></button>
                    </div>
                </div>
            </div>`;
        }).join('');
    }

    if (combos.length > 0) {
        combosSection.style.display = 'block';
        combosGrid.innerHTML = combos.map(c => {
            const isFav = favs.includes('combo_' + c.id);
            return `
            <div class="catalog-card combo">
                <div class="catalog-card-img" onclick="abrirDetalleCombo('${c.id}')" style="cursor:pointer;">
                    ${c.imagen ? `<img src="${c.imagen}" alt="${c.nombre}">` : `<div class="catalog-card-placeholder combo"><i class="fas fa-layer-group"></i></div>`}
                    <button class="catalog-fav-btn ${isFav ? 'active' : ''}" onclick="event.stopPropagation(); toggleFavorito('combo_${c.id}')" title="Favorito"><i class="fas fa-heart"></i></button>
                </div>
                <div class="catalog-card-body">
                    <span class="catalog-card-category combo">Combo</span>
                    <h3>${escHtml(c.nombre)}</h3>
                    ${c.descripcion ? `<p class="catalog-card-desc">${escHtml(c.descripcion)}</p>` : ''}
                    <p class="catalog-card-includes"><i class="fas fa-list"></i> ${escHtml(c.productos.map(p => p.nombre).join(', '))}</p>
                    <div class="catalog-card-footer">
                        <span class="catalog-card-old-price">${formatCurrency(c.productos.reduce((s, p) => s + (p.precio * p.cantidad), 0))}</span>
                        <span class="catalog-card-price combo">${formatCurrency(c.precio)}</span>
                    </div>
                    <div class="catalog-card-actions">
                        <button class="btn btn-secondary btn-sm catalog-share-btn" onclick="compartirComboWhatsApp('${c.id}')" title="Compartir por WhatsApp"><i class="fab fa-whatsapp"></i></button>
                    </div>
                </div>
            </div>`;
        }).join('');
    } else {
        combosSection.style.display = 'none';
    }

    renderReserveCart();
}

function toggleCatalogFavFilter() {
    catalogFavFilter = !catalogFavFilter;
    const btn = document.getElementById('catalogFavFilter');
    btn.classList.toggle('active-filter', catalogFavFilter);
    renderCatalogo();
}

function toggleFavorito(id) {
    let favs = JSON.parse(localStorage.getItem('mp_favoritos') || '[]');
    if (favs.includes(id)) favs = favs.filter(f => f !== id);
    else favs.push(id);
    localStorage.setItem('mp_favoritos', JSON.stringify(favs));
    renderCatalogo();
}

function toggleReserveCartItem(id) {
    const idx = catalogReserveCart.indexOf(id);
    if (idx > -1) catalogReserveCart.splice(idx, 1);
    else catalogReserveCart.push(id);
    renderReserveCart();
}

function renderReserveCart() {
    const cartEl = document.getElementById('catalogReserveCart');
    const countEl = document.getElementById('reserveCartCount');
    const itemsEl = document.getElementById('reserveCartItems');
    if (!cartEl) return;
    if (catalogReserveCart.length === 0) { cartEl.style.display = 'none'; return; }
    cartEl.style.display = 'block';
    countEl.textContent = catalogReserveCart.length;
    itemsEl.innerHTML = catalogReserveCart.map(id => {
        const p = productos.find(x => x.id === id);
        if (!p) return '';
        return `<div class="reserve-cart-item"><span>${p.nombre}</span><span style="color:var(--success);font-weight:700;">${formatCurrency(p.precio)}</span><button onclick="toggleReserveCartItem('${p.id}')"><i class="fas fa-times"></i></button></div>`;
    }).join('');
}

function limpiarCarritoReserva() {
    catalogReserveCart = [];
    renderReserveCart();
}

function abrirModalMultiReserva() {
    if (catalogReserveCart.length === 0) return;
    const prods = catalogReserveCart.map(id => productos.find(p => p.id === id)).filter(Boolean);
    const total = prods.reduce((s, p) => s + p.precio, 0);
    document.getElementById('reservaProductoId').value = 'multi';
    document.getElementById('reservaProductoNombre').value = prods.map(p => p.nombre).join(', ');
    document.getElementById('reservaProductoPrecio').value = total;
    document.getElementById('reservaCantidad').value = 1;
    document.getElementById('reservaCantidad').max = 1;
    document.getElementById('reservaNombre').value = '';
    document.getElementById('reservaTelefono').value = '';
    document.getElementById('reservaEmail').value = '';
    document.getElementById('reservaNotas').value = '';
    document.getElementById('reservaProductoInfo').innerHTML = prods.map(p => `
        <div style="display:flex; gap:10px; align-items:center; padding:10px; background:var(--gray-50); border-radius:8px; border:1px solid var(--border); margin-bottom:8px;">
            <div style="width:44px; height:44px; border-radius:8px; overflow:hidden; flex-shrink:0; background:var(--gray-200);">
                ${p.imagen ? `<img src="${p.imagen}" style="width:100%; height:100%; object-fit:cover;">` : `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:var(--gray-400);"><i class="fas fa-box"></i></div>`}
            </div>
            <div style="flex:1;"><strong style="font-size:0.85rem;">${p.nombre}</strong><br><span style="color:var(--success); font-weight:700; font-size:0.85rem;">${formatCurrency(p.precio)}</span></div>
        </div>`).join('');
    document.getElementById('reservaTotal').innerHTML = `Total: <strong>${formatCurrency(total)}</strong>`;
    document.getElementById('reservaCantidad').closest('.form-group').style.display = 'none';
    abrirModal('modalReservar');
}

function abrirDetalleProducto(id) {
    const p = productos.find(x => x.id === id);
    if (!p) return;
    const favs = JSON.parse(localStorage.getItem('mp_favoritos') || '[]');
    const isFav = favs.includes(p.id);
    const imgs = (p.imagenes && p.imagenes.length > 0) ? p.imagenes : (p.imagen ? [p.imagen] : []);
    document.getElementById('detalleProdTitle').innerHTML = `<i class="fas fa-box"></i> ${p.nombre}`;
    document.getElementById('detalleProdBody').innerHTML = `
        <div class="detalle-prod-img" style="position:relative; overflow:hidden; ${imgs.length > 0 ? 'cursor:zoom-in;' : ''}" onclick="${imgs.length > 0 ? `abrirZoomImagen('${imgs[0]}')` : ''}">
            ${imgs.length > 0 ?
                `<div id="detailGallery_${p.id}">
                    <img src="${imgs[0]}" alt="${p.nombre}" id="detailGalleryImg_${p.id}" style="width:100%; border-radius:12px;">
                    ${imgs.length > 1 ? `<div class="gallery-arrows"><button class="gallery-arrow" onclick="event.stopPropagation(); navegarGaleriaDetalle('${p.id}', -1)"><i class="fas fa-chevron-left"></i></button><button class="gallery-arrow" onclick="event.stopPropagation(); navegarGaleriaDetalle('${p.id}', 1)"><i class="fas fa-chevron-right"></i></button></div>` : ''}
                </div>` :
                `<div class="catalog-card-placeholder" style="height:250px;border-radius:12px;"><i class="fas fa-box" style="font-size:4rem;"></i></div>`
            }
        </div>
        ${imgs.length > 1 ? `<div class="catalog-gallery-nav" style="margin-top:10px;">${imgs.map((_, i) => `<span class="gallery-dot ${i === 0 ? 'active' : ''}" onclick="event.stopPropagation(); navegarGaleriaDetalle('${p.id}', 0, ${i})" data-idx="${i}"></span>`).join('')}</div>` : ''}
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin:14px 0;">
            <span class="catalog-card-category">${p.categoria || 'General'}</span>
            ${p.color ? `<span class="catalog-card-size" style="margin:0;"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${p.colorHex || p.color};border:1px solid var(--border);vertical-align:middle;margin-right:4px;"></span>${p.color}</span>` : ''}
        </div>
        ${p.descripcion ? `<p style="color:var(--text-secondary); line-height:1.6; margin-bottom:14px;">${p.descripcion}</p>` : ''}
        <div style="display:flex; justify-content:space-between; align-items:center; padding:16px; background:var(--gray-50); border-radius:12px; margin-bottom:16px;">
            <div><span style="font-size:0.8rem; color:var(--text-muted); display:block;">Precio</span><span style="font-size:1.5rem; font-weight:800; color:var(--primary);">${formatCurrency(p.precio)}</span></div>
            <div style="text-align:right;"><span style="font-size:0.8rem; color:var(--text-muted); display:block;">Stock</span><span style="font-size:1.1rem; font-weight:700; color:${p.cantidad <= (p.stockMinimo || 5) ? 'var(--danger)' : 'var(--success)'};">${p.cantidad} unidades</span></div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-success" style="flex:1; justify-content:center;" onclick="cerrarModal('modalDetalleProducto'); abrirModalReserva('${p.id}')"><i class="fas fa-calendar-check"></i> Reservar</button>
            <button class="btn ${isFav ? 'btn-danger' : 'btn-secondary'}" onclick="toggleFavorito('${p.id}'); abrirDetalleProducto('${p.id}');"><i class="fas fa-heart"></i> ${isFav ? 'Quitar favorito' : 'Favorito'}</button>
            <button class="btn btn-secondary catalog-share-btn" onclick="compartirWhatsApp('${p.id}')"><i class="fab fa-whatsapp"></i> Compartir</button>
        </div>`;
    abrirModal('modalDetalleProducto');
}

function abrirDetalleCombo(id) {
    const c = combos.find(x => x.id === id);
    if (!c) return;
    document.getElementById('detalleProdTitle').innerHTML = `<i class="fas fa-layer-group"></i> ${c.nombre}`;
    document.getElementById('detalleProdBody').innerHTML = `
        <div class="catalog-card-placeholder combo" style="height:180px; border-radius:12px; margin-bottom:16px;"><i class="fas fa-layer-group" style="font-size:3rem;"></i></div>
        <span class="catalog-card-category combo" style="margin-bottom:10px; display:inline-block;">Combo</span>
        ${c.descripcion ? `<p style="color:var(--text-secondary); line-height:1.6; margin-bottom:14px;">${c.descripcion}</p>` : ''}
        <div style="padding:14px; background:var(--gray-50); border-radius:12px; margin-bottom:14px;">
            <p style="font-size:0.82rem; font-weight:600; color:var(--text-muted); margin-bottom:8px;"><i class="fas fa-list"></i> Productos incluidos:</p>
            ${c.productos.map(p => `<div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border); font-size:0.88rem;"><span>${p.nombre} x${p.cantidad}</span><span style="font-weight:600;">${formatCurrency(p.precio * p.cantidad)}</span></div>`).join('')}
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; padding:16px; background:var(--gray-50); border-radius:12px; margin-bottom:16px;">
            <div><span style="font-size:0.8rem; color:var(--text-muted); display:block; text-decoration:line-through;">Precio normal</span><span style="font-size:1rem; color:var(--gray-400);">${formatCurrency(c.productos.reduce((s, p) => s + (p.precio * p.cantidad), 0))}</span></div>
            <div style="text-align:right;"><span style="font-size:0.8rem; color:var(--text-muted); display:block;">Precio combo</span><span style="font-size:1.5rem; font-weight:800; color:var(--accent);">${formatCurrency(c.precio)}</span></div>
        </div>
        <p style="text-align:center; color:var(--success); font-weight:700; margin-bottom:16px;">Ahorras ${formatCurrency(c.productos.reduce((s, p) => s + (p.precio * p.cantidad), 0) - c.precio)}</p>`;
    abrirModal('modalDetalleProducto');
}

function abrirZoomImagen(src) {
    document.getElementById('zoomImage').src = src;
    abrirModal('modalImageZoom');
}

function compartirWhatsApp(id) {
    const p = productos.find(x => x.id === id);
    if (!p) return;
    const text = encodeURIComponent(`Mira este producto: ${p.nombre} - ${formatCurrency(p.precio)}\n${p.imagen || ''}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
}

function compartirComboWhatsApp(id) {
    const c = combos.find(x => x.id === id);
    if (!c) return;
    const text = encodeURIComponent(`Mira este combo: ${c.nombre} - ${formatCurrency(c.precio)} (ahorra ${formatCurrency(c.productos.reduce((s, p) => s + (p.precio * p.cantidad), 0) - c.precio)})`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
}

function contactarTienda() {
    const text = encodeURIComponent('Hola, me gustaría hacer una consulta sobre un producto.');
    window.open(`https://wa.me/?text=${text}`, '_blank');
}

function scrollToTop() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

function abrirModalReserva(productId) {
    const prod = productos.find(p => p.id === productId);
    if (!prod) return;
    document.getElementById('reservaProductoId').value = prod.id;
    document.getElementById('reservaProductoNombre').value = prod.nombre;
    document.getElementById('reservaProductoPrecio').value = prod.precio;
    document.getElementById('reservaCantidad').value = 1;
    document.getElementById('reservaCantidad').max = prod.cantidad;
    document.getElementById('reservaNombre').value = '';
    document.getElementById('reservaTelefono').value = '';
    document.getElementById('reservaEmail').value = '';
    document.getElementById('reservaNotas').value = '';
    document.getElementById('reservaProductoInfo').innerHTML = `
        <div style="display:flex; gap:12px; align-items:center; padding:12px; background:var(--gray-50); border-radius:var(--radius-xs); border:1px solid var(--border); margin-bottom:16px;">
            <div style="width:56px; height:56px; border-radius:8px; overflow:hidden; flex-shrink:0; background:var(--gray-200);">
                ${prod.imagen ? `<img src="${prod.imagen}" style="width:100%; height:100%; object-fit:cover;">` : `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:var(--gray-400);"><i class="fas fa-box"></i></div>`}
            </div>
            <div><strong>${prod.nombre}</strong><br><span style="color:var(--success); font-weight:700;">${formatCurrency(prod.precio)}</span></div>
        </div>`;
    document.getElementById('reservaTotal').innerHTML = `Total: <strong>${formatCurrency(prod.precio)}</strong>`;
    document.getElementById('reservaCantidad').oninput = function() {
        const qty = parseInt(this.value) || 1;
        document.getElementById('reservaTotal').innerHTML = `Total: <strong>${formatCurrency(prod.precio * qty)}</strong>`;
    };
    abrirModal('modalReservar');
}

function enviarReserva(e) {
    e.preventDefault();
    const productId = document.getElementById('reservaProductoId').value;
    const clienteNombre = document.getElementById('reservaNombre').value.trim();
    const clienteTelefono = document.getElementById('reservaTelefono').value.trim();
    const clienteEmail = document.getElementById('reservaEmail').value.trim();
    const notas = document.getElementById('reservaNotas').value.trim();

    if (productId === 'multi') {
        const prods = catalogReserveCart.map(id => productos.find(p => p.id === id)).filter(Boolean);
        const total = prods.reduce((s, p) => s + p.precio, 0);
        const reserva = {
            id: Date.now().toString(),
            productoId: 'multi',
            productoNombre: prods.map(p => p.nombre).join(', '),
            productoPrecio: total,
            productoImagen: '',
            cantidad: 1,
            total: total,
            clienteNombre, clienteTelefono, clienteEmail, notas,
            estado: 'pendiente',
            fecha: new Date().toISOString(),
            usuarioId: currentUser ? currentUser.id : '',
            usuarioNombre: currentUser ? currentUser.nombre : ''
        };
        reservas.push(reserva);
        localStorage.setItem('mp_reservas', JSON.stringify(reservas));
        cerrarModal('modalReservar');
        document.getElementById('reservaCantidad').closest('.form-group').style.display = '';
        catalogReserveCart = [];
        showToast(`Reserva de ${prods.length} productos enviada`, 'success');
        renderCatalogo();
        return;
    }

    const prod = productos.find(p => p.id === productId);
    if (!prod) return;
    const cantidad = parseInt(document.getElementById('reservaCantidad').value);
    if (cantidad < 1 || cantidad > prod.cantidad) {
        showToast('Cantidad no válida', 'error');
        return;
    }
    const reserva = {
        id: Date.now().toString(),
        productoId: prod.id,
        productoNombre: prod.nombre,
        productoPrecio: prod.precio,
        productoImagen: prod.imagen || '',
        cantidad: cantidad,
        total: prod.precio * cantidad,
        clienteNombre, clienteTelefono, clienteEmail, notas,
        estado: 'pendiente',
        fecha: new Date().toISOString(),
        usuarioId: currentUser ? currentUser.id : '',
        usuarioNombre: currentUser ? currentUser.nombre : ''
    };
    reservas.push(reserva);
    localStorage.setItem('mp_reservas', JSON.stringify(reservas));
    cerrarModal('modalReservar');
    document.getElementById('reservaCantidad').closest('.form-group').style.display = '';
    showToast('Reserva enviada correctamente', 'success');
    renderCatalogo();
}

let reservaSeleccionadaId = null;

function verDetalleReserva(id) {
    const r = reservas.find(x => x.id === id);
    if (!r) return;
    reservaSeleccionadaId = id;
    document.getElementById('detalleReservaContent').innerHTML = `
        <div style="display:flex; gap:12px; align-items:center; padding:14px; background:var(--gray-50); border-radius:var(--radius-xs); border:1px solid var(--border); margin-bottom:16px;">
            <div style="width:60px; height:60px; border-radius:8px; overflow:hidden; flex-shrink:0; background:var(--gray-200);">
                ${r.productoImagen ? `<img src="${r.productoImagen}" style="width:100%; height:100%; object-fit:cover;">` : `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:var(--gray-400);"><i class="fas fa-box"></i></div>`}
            </div>
            <div><strong>${escHtml(r.productoNombre)}</strong><br><span style="font-weight:700; color:var(--success);">${formatCurrency(r.productoPrecio)}</span> x ${r.cantidad} = <strong>${formatCurrency(r.total)}</strong></div>
        </div>
        <div style="font-size:0.88rem; line-height:2;">
            <p><i class="fas fa-user" style="width:18px; color:var(--primary);"></i> <strong>${escHtml(r.clienteNombre)}</strong></p>
            <p><i class="fas fa-phone" style="width:18px; color:var(--primary);"></i> ${escHtml(r.clienteTelefono)}</p>
            ${r.clienteEmail ? `<p><i class="fas fa-envelope" style="width:18px; color:var(--primary);"></i> ${escHtml(r.clienteEmail)}</p>` : ''}
            ${r.notas ? `<p><i class="fas fa-sticky-note" style="width:18px; color:var(--warning);"></i> ${escHtml(r.notas)}</p>` : ''}
            <p><i class="fas fa-clock" style="width:18px; color:var(--text-muted);"></i> ${new Date(r.fecha).toLocaleString('es-ES')}</p>
            <p><i class="fas fa-tag" style="width:18px; color:var(--text-muted);"></i> Reservado por: ${escHtml(r.usuarioNombre)}</p>
            <p><i class="fas fa-circle-info" style="width:18px; color:${r.estado === 'pendiente' ? 'var(--warning)' : r.estado === 'entregada' ? 'var(--success)' : 'var(--danger)'};"></i> Estado: <strong style="color:${r.estado === 'pendiente' ? 'var(--warning)' : r.estado === 'entregada' ? 'var(--success)' : 'var(--danger)'};">${capitalize(r.estado)}</strong></p>
        </div>`;
    const btnEntregar = document.getElementById('btnMarcarEntregada');
    const btnCancelar = document.getElementById('btnCancelarReserva');
    if (r.estado !== 'pendiente') {
        btnEntregar.style.display = 'none';
        btnCancelar.style.display = 'none';
    } else {
        btnEntregar.style.display = '';
        btnCancelar.style.display = '';
    }
    abrirModal('modalDetalleReserva');
}

function marcarReservaEntregada() {
    if (!reservaSeleccionadaId) return;
    const r = reservas.find(x => x.id === reservaSeleccionadaId);
    if (r) {
        r.estado = 'entregada';
        localStorage.setItem('mp_reservas', JSON.stringify(reservas));
        cerrarModal('modalDetalleReserva');
        renderizarReservas();
        verificarNotificaciones();
        showToast('Reserva marcada como entregada', 'success');
    }
}

function cancelarReservaAdmin() {
    if (!reservaSeleccionadaId) return;
    const r = reservas.find(x => x.id === reservaSeleccionadaId);
    if (r) {
        r.estado = 'cancelada';
        localStorage.setItem('mp_reservas', JSON.stringify(reservas));
        cerrarModal('modalDetalleReserva');
        renderizarReservas();
        verificarNotificaciones();
        showToast('Reserva cancelada', 'success');
    }
}

function renderizarReservas() {
    const container = document.getElementById('reservasList');
    if (!container) return;

    const pendientes = reservas.filter(r => r.estado === 'pendiente').length;
    const entregadas = reservas.filter(r => r.estado === 'entregada').length;
    const canceladas = reservas.filter(r => r.estado === 'cancelada').length;
    const elP = document.getElementById('totalReservasPendientes');
    const elE = document.getElementById('totalReservasEntregadas');
    const elC = document.getElementById('totalReservasCanceladas');
    if (elP) elP.textContent = pendientes;
    if (elE) elE.textContent = entregadas;
    if (elC) elC.textContent = canceladas;

    const sorted = [...reservas].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    if (sorted.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-check"></i><h3>No hay reservas</h3><p>Las reservas de clientes aparecerán aquí</p></div>';
        return;
    }
    container.innerHTML = sorted.map(r => {
        const statusClass = r.estado === 'pendiente' ? 'warning' : r.estado === 'entregada' ? 'success' : 'danger';
        return `
        <div class="deuda-card ${statusClass}" style="cursor:pointer;" onclick="verDetalleReserva('${r.id}')">
            <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom:8px;">
                <div><strong>${r.productoNombre}</strong> x${r.cantidad}</div>
                <span class="status-badge ${statusClass}">${capitalize(r.estado)}</span>
            </div>
            <div style="font-size:0.82rem; color:var(--text-secondary); margin-bottom:4px;">
                <i class="fas fa-user"></i> ${escHtml(r.clienteNombre)} · <i class="fas fa-phone"></i> ${escHtml(r.clienteTelefono)}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px;">
                <span style="font-weight:700; color:var(--success);">${formatCurrency(r.total)}</span>
                <span style="font-size:0.75rem; color:var(--text-muted);">${new Date(r.fecha).toLocaleDateString('es-ES')}</span>
            </div>
        </div>`;
    }).join('');
}

function applyRoleRestrictions() {
    if (!currentUser) return;
    const isConsultor = currentUser.rol === 'consultor';
    const isVendedor = currentUser.rol === 'vendedor';

    document.querySelectorAll('.btn-primary, .btn-danger, .btn-success').forEach(btn => {
        if (isConsultor && !btn.closest('.sidebar-footer') && !btn.closest('.login-card')) {
            btn.style.display = 'none';
        }
    });

    if (isConsultor) {
        const sectionBtns = document.querySelectorAll('.section-header .btn');
        sectionBtns.forEach(b => b.style.display = 'none');
    }

    if (isVendedor) {
        const deleteBtns = document.querySelectorAll('.btn-danger');
        deleteBtns.forEach(b => {
            if (!b.closest('.cart-actions') && !b.closest('.sidebar-footer') && !b.closest('.config-sections')) {
                b.style.display = 'none';
            }
        });
    }
}

// ==================== USERS CRUD ====================
function renderizarUsuarios() {
    const container = document.getElementById('usuariosList');
    if (!container) return;
    container.innerHTML = usuarios.map(u => `
        <div class="config-row">
            <div>
                <strong>${escHtml(u.nombre)}</strong><br>
                <small>${escHtml(u.login)} · ${escHtml(capitalize(u.rol))}</small>
            </div>
            ${currentUser.rol === 'admin' && u.id !== currentUser.id ? `<button class="btn btn-danger btn-sm" onclick="eliminarUsuario('${u.id}')"><i class="fas fa-trash"></i></button>` : ''}
        </div>
    `).join('');
}

function abrirModalUsuario() {
    document.getElementById('formUsuario').reset();
    document.getElementById('usuarioNombre').value = '';
    document.getElementById('usuarioLogin').value = '';
    document.getElementById('usuarioPass').value = '';
    document.getElementById('usuarioRol').value = 'admin';
    abrirModal('modalUsuario');
}

function guardarUsuario(e) {
    e.preventDefault();
    const nombre = document.getElementById('usuarioNombre').value.trim();
    const login = document.getElementById('usuarioLogin').value.trim();
    const pass = document.getElementById('usuarioPass').value;
    const rol = document.getElementById('usuarioRol').value;

    const exists = usuarios.find(u => u.login === login);
    if (exists) { showToast('Ya existe un usuario con ese login', 'error'); return; }

    usuarios.push({ id: generateId(), nombre, login, pass, rol });
    guardarDatos();
    cerrarModal('modalUsuario');
    renderizarUsuarios();
    showToast('Usuario creado correctamente');
}

function eliminarUsuario(id) {
    if (id === currentUser.id) { showToast('No puedes eliminarte a ti mismo', 'error'); return; }
    if (!confirm('¿Eliminar este usuario?')) return;
    usuarios = usuarios.filter(u => u.id !== id);
    guardarDatos();
    renderizarUsuarios();
    showToast('Usuario eliminado', 'warning');
}

// ==================== PASSWORD CHANGE ====================
function abrirModalCambiarPass() {
    document.getElementById('formCambiarPass').reset();
    abrirModal('modalCambiarPass');
}

function confirmarCambioPass(e) {
    e.preventDefault();
    const actual = document.getElementById('passActual').value;
    const nueva = document.getElementById('passNueva').value;
    const confirmar = document.getElementById('passConfirmar').value;

    if (!currentUser) { showToast('No hay sesión activa', 'error'); return; }
    if (currentUser.pass !== actual) { showToast('La contraseña actual es incorrecta', 'error'); return; }
    if (nueva !== confirmar) { showToast('Las contraseñas no coinciden', 'error'); return; }
    if (nueva.length < 4) { showToast('La contraseña debe tener al menos 4 caracteres', 'error'); return; }

    currentUser.pass = nueva;
    const idx = usuarios.findIndex(u => u.id === currentUser.id);
    if (idx !== -1) usuarios[idx].pass = nueva;
    localStorage.setItem('mp_usuarios', JSON.stringify(usuarios));
    localStorage.setItem('mp_currentUser', JSON.stringify(currentUser));
    cerrarModal('modalCambiarPass');
    showToast('Contraseña actualizada correctamente', 'success');
}

// ==================== CAJA HISTORY ====================
function verHistorialCajas() {
    const container = document.getElementById('historialCajasContent');
    if (cajas.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><h3>No hay cajas cerradas</h3><p>El historial de cajas cerradas aparecerá aquí</p></div>';
        abrirModal('modalHistorialCajas');
        return;
    }
    const sorted = [...cajas].sort((a, b) => new Date(b.fechaCierre || b.fechaApertura) - new Date(a.fechaCierre || a.fechaApertura));
    container.innerHTML = sorted.map(c => {
        const duracion = c.fechaCierre ? Math.round((new Date(c.fechaCierre) - new Date(c.fechaApertura)) / 3600000) : '—';
        return `
        <div style="padding:14px; border:1px solid var(--border); border-radius:var(--radius-sm); margin-bottom:10px; background:var(--card-bg);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <strong><i class="fas fa-box-open" style="color:var(--primary);"></i> ${new Date(c.fechaApertura).toLocaleDateString('es-ES')}</strong>
                <span class="deuda-status pagado" style="font-size:0.7rem;">Cerrada</span>
            </div>
            <div style="font-size:0.82rem; color:var(--text-secondary); line-height:1.8;">
                <p><i class="fas fa-door-open" style="width:16px;"></i> Apertura: ${new Date(c.fechaApertura).toLocaleTimeString('es-ES')} · Fondo: <strong>${formatCurrency(c.fondo)}</strong></p>
                <p><i class="fas fa-door-closed" style="width:16px;"></i> Cierre: ${c.fechaCierre ? new Date(c.fechaCierre).toLocaleTimeString('es-ES') : '—'} · Duración: ${duracion}h</p>
                <p><i class="fas fa-shopping-cart" style="width:16px;"></i> Ventas: <strong style="color:var(--success);">${formatCurrency(c.totalVentas || 0)}</strong></p>
                <p><i class="fas fa-receipt" style="width:16px;"></i> Gastos: <strong style="color:var(--danger);">${formatCurrency(c.totalGastos || 0)}</strong></p>
                <p><i class="fas fa-coins" style="width:16px;"></i> Esperado: <strong style="color:var(--primary);">${formatCurrency(c.efectivoEsperado || 0)}</strong></p>
            </div>
        </div>`;
    }).join('');
    abrirModal('modalHistorialCajas');
}

// ==================== NAVIGATION ====================
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
            const sectionMap = {
                dashboard: 'seccionDashboard',
                inventario: 'seccionInventario',
                ventas: 'seccionVentas',
                combos: 'seccionCombos',
                clientes: 'seccionClientes',
                deudas: 'seccionDeudas',
                facturas: 'seccionFacturas',
                reservas: 'seccionReservas',
                gastos: 'seccionGastos',
                devoluciones: 'seccionDevoluciones',
                caja: 'seccionCaja',
                calculadora: 'seccionCalculadora',
                historial: 'seccionHistorial',
                reportes: 'seccionReportes',
                configuracion: 'seccionConfiguracion'
            };
            const secId = sectionMap[section];
            if (secId) document.getElementById(secId).classList.add('active');

            const titles = {
                dashboard: 'Dashboard', inventario: 'Inventario', ventas: 'Punto de Venta',
                combos: 'Combos', clientes: 'Clientes',                 deudas: 'Deudas', facturas: 'Facturas', reservas: 'Reservas',
                gastos: 'Gastos y Egresos', devoluciones: 'Devoluciones', caja: 'Control de Caja',
                calculadora: 'Calculadora', historial: 'Historial', reportes: 'Reportes',
                configuracion: 'Configuración'
            };
            document.getElementById('pageTitle').textContent = titles[section] || capitalize(section);

            document.getElementById('sidebar').classList.remove('open');

            const renderers = {
                dashboard: renderizarDashboard,
                inventario: renderizarInventario,
                ventas: renderizarProductosVenta,
                combos: renderizarCombos,
                clientes: renderizarClientes,
                deudas: renderizarDeudas,
                facturas: renderizarFacturas,
                reservas: renderizarReservas,
                gastos: renderizarGastos,
                devoluciones: renderizarDevoluciones,
                caja: renderizarCaja,
                historial: renderizarHistorial,
                configuracion: renderizarUsuarios
            };
            if (renderers[section]) renderers[section]();
            if (section === 'ventas') populateClientSelect();
            if (section === 'reportes') { renderizarReportesAvanzados(); renderizarGanancias(); }
        });
    });
}

// ==================== DARK MODE ====================
function toggleDarkMode() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('mp_darkMode', isDark);
    const sw = document.getElementById('darkModeSwitch');
    if (sw) sw.checked = isDark;
    const icon = document.querySelector('#themeToggle i');
    if (icon) icon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
}

// ==================== IMAGE UPLOAD ====================
function initImageUpload() {
    const area = document.getElementById('imageUploadArea');
    if (!area) return;

    area.addEventListener('click', () => {
        document.getElementById('productoImagen').click();
    });

    area.addEventListener('dragover', (e) => {
        e.preventDefault();
        area.style.borderColor = 'var(--primary)';
        area.style.background = 'var(--primary-light)';
    });

    area.addEventListener('dragleave', () => {
        area.style.borderColor = '';
        area.style.background = '';
    });

    area.addEventListener('drop', (e) => {
        e.preventDefault();
        area.style.borderColor = '';
        area.style.background = '';
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            readImageFile(file);
        }
    });
}

function previewImagen(e) {
    const file = e.target.files[0];
    if (file) readImageFile(file);
}

function readImageFile(file) {
    if (file.size > 5 * 1024 * 1024) { showToast('La imagen supera los 5MB. Intenta con otra.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
        const src = ev.target.result;
        if (!editingProductImages.includes(src)) {
            editingProductImages.push(src);
        }
        const preview = document.getElementById('productoImagenPreview');
        const placeholder = document.getElementById('uploadPlaceholder');
        preview.src = src;
        preview.style.display = 'block';
        placeholder.style.display = 'none';
        renderMultiImageThumbs();
    };
    reader.readAsDataURL(file);
}

function renderMultiImageThumbs() {
    const container = document.getElementById('multiImagesThumbs');
    if (!container) return;
    container.innerHTML = editingProductImages.map((src, i) =>
        `<div class="multi-thumb ${i === 0 ? 'active' : ''}" onclick="selectProductImage(${i})">
            <img src="${src}" alt="Imagen ${i+1}">
            <button class="multi-thumb-remove" onclick="event.stopPropagation(); removeProductImage(${i})" title="Eliminar"><i class="fas fa-times"></i></button>
        </div>`
    ).join('');
}

function selectProductImage(idx) {
    const preview = document.getElementById('productoImagenPreview');
    preview.src = editingProductImages[idx];
    preview.style.display = 'block';
    document.getElementById('uploadPlaceholder').style.display = 'none';
    renderMultiImageThumbs();
}

function removeProductImage(idx) {
    editingProductImages.splice(idx, 1);
    if (editingProductImages.length > 0) {
        const preview = document.getElementById('productoImagenPreview');
        preview.src = editingProductImages[0];
    } else {
        document.getElementById('productoImagenPreview').style.display = 'none';
        document.getElementById('uploadPlaceholder').style.display = 'flex';
    }
    renderMultiImageThumbs();
}

// ==================== CATEGORIES ====================
function actualizarCategorias() {
    const select = document.getElementById('filtroCategoria');
    if (select) {
        select.innerHTML = '<option value="todas">Todas las categorías</option>' +
            categorias.map(c => `<option value="${c}">${c}</option>`).join('');
    }
    renderizarCategoriasExistentes();
}

function renderizarCategoriasExistentes() {
    const container = document.getElementById('categoriasExistentes');
    if (!container) return;
    container.innerHTML = categorias.map(c =>
        `<span class="tag" onclick="seleccionarCategoria('${c}')">${c}</span>`
    ).join('');
}

function seleccionarCategoria(cat) {
    document.getElementById('productoCategoria').value = cat;
}

function agregarCategoria() {
    const input = document.getElementById('productoCategoria');
    const cat = input.value.trim();
    if (!cat) { showToast('Escribe un nombre de categoría', 'warning'); return; }
    if (categorias.includes(cat)) { showToast('Esa categoría ya existe', 'warning'); return; }
    categorias.push(cat);
    guardarDatos();
    actualizarCategorias();
    input.value = '';
    showToast('Categoría agregada');
}

// ==================== PRODUCTS CRUD ====================
function abrirModalProducto(id = null) {
    document.getElementById('formProducto').reset();
    document.getElementById('productoId').value = '';
    document.getElementById('productoImagenPreview').style.display = 'none';
    document.getElementById('uploadPlaceholder').style.display = 'flex';
    editingProductImages = [];
    renderMultiImageThumbs();
    actualizarCategorias();

    if (id) {
        const prod = productos.find(p => p.id === id);
        if (prod) {
            document.getElementById('modalProductoTitle').innerHTML = '<i class="fas fa-edit"></i> Editar Producto';
            document.getElementById('productoId').value = prod.id;
            document.getElementById('productoNombre').value = prod.nombre;
            document.getElementById('productoPrecio').value = prod.precio;
            document.getElementById('productoCosto').value = prod.costo || '';
            document.getElementById('productoCantidad').value = prod.cantidad;
            document.getElementById('productoStockMin').value = prod.stockMinimo || 5;
            document.getElementById('productoCategoria').value = prod.categoria || '';
            document.getElementById('productoDescripcion').value = prod.descripcion || '';
            editingProductImages = (prod.imagenes && prod.imagenes.length > 0) ? [...prod.imagenes] : (prod.imagen ? [prod.imagen] : []);
            if (editingProductImages.length > 0) {
                document.getElementById('productoImagenPreview').src = editingProductImages[0];
                document.getElementById('productoImagenPreview').style.display = 'block';
                document.getElementById('uploadPlaceholder').style.display = 'none';
            }
            renderMultiImageThumbs();
            if (document.getElementById('productoColor')) document.getElementById('productoColor').value = prod.colorHex || '#000000';
            if (document.getElementById('productoColorNombre')) document.getElementById('productoColorNombre').value = prod.color || '';
        }
    } else {
        document.getElementById('modalProductoTitle').innerHTML = '<i class="fas fa-plus"></i> Agregar Producto';
    }
    abrirModal('modalProducto');
}

function guardarProducto(e) {
    e.preventDefault();
    const id = document.getElementById('productoId').value;
    const imagenEl = document.getElementById('productoImagenPreview');
    const imagen = imagenEl.style.display !== 'none' ? imagenEl.src : '';

    const data = {
        nombre: document.getElementById('productoNombre').value.trim(),
        precio: parseFloat(document.getElementById('productoPrecio').value),
        costo: parseFloat(document.getElementById('productoCosto').value) || 0,
        cantidad: parseInt(document.getElementById('productoCantidad').value),
        stockMinimo: parseInt(document.getElementById('productoStockMin').value) || 5,
        categoria: document.getElementById('productoCategoria').value.trim() || 'General',
        descripcion: document.getElementById('productoDescripcion').value.trim(),
        imagen: editingProductImages.length > 0 ? editingProductImages[0] : imagen,
        imagenes: [...editingProductImages],
        color: document.getElementById('productoColorNombre') ? document.getElementById('productoColorNombre').value.trim() : '',
        colorHex: document.getElementById('productoColor') ? document.getElementById('productoColor').value : ''
    };

    if (id) {
        const idx = productos.findIndex(p => p.id === id);
        if (idx !== -1) {
            if (productos[idx].precio !== data.precio) {
                historialPrecios.push({
                    productoId: id,
                    productoNombre: data.nombre,
                    precioAnterior: productos[idx].precio,
                    precioNuevo: data.precio,
                    fecha: new Date().toISOString(),
                    usuario: currentUser ? currentUser.nombre : 'Sistema'
                });
                saveData('historialPrecios', historialPrecios);
            }
            productos[idx] = { ...productos[idx], ...data };
        }
        showToast('Producto actualizado');
    } else {
        data.id = generateId();
        data.fechaCreacion = new Date().toISOString();
        productos.push(data);
        showToast('Producto agregado');
    }

    guardarDatos();
    cerrarModal('modalProducto');
    renderizarInventario();
}

function eliminarProducto(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    productos = productos.filter(p => p.id !== id);
    guardarDatos();
    renderizarInventario();
    showToast('Producto eliminado', 'warning');
}

function renderizarInventario() {
    const grid = document.getElementById('inventarioGrid');
    const search = (document.getElementById('buscarProducto').value || '').toLowerCase();
    const catFilterEl = document.getElementById('filtroCategoria');
    const catFilter = catFilterEl.value;
    const stockFilter = document.getElementById('filtroStock').value;
    actualizarCategorias();
    catFilterEl.value = catFilter;

    let filtered = productos.filter(p => {
        const matchSearch = p.nombre.toLowerCase().includes(search) || (p.descripcion || '').toLowerCase().includes(search);
        const matchCat = catFilter === 'todas' || p.categoria === catFilter;
        let matchStock = true;
        if (stockFilter === 'bajo') matchStock = p.cantidad <= (p.stockMinimo || 5) && p.cantidad > 0;
        if (stockFilter === 'agotado') matchStock = p.cantidad === 0;
        return matchSearch && matchCat && matchStock;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="empty-state" id="emptyInventario"><i class="fas fa-box-open"></i><h3>No hay productos</h3><p>${productos.length === 0 ? 'Agrega tu primer producto para comenzar' : 'No se encontraron productos con esos filtros'}</p>${productos.length === 0 ? '<button class="btn btn-primary" onclick="abrirModalProducto()"><i class="fas fa-plus"></i> Agregar Producto</button>' : ''}</div>`;
    } else {
        const showBatch = batchSelected.length > 0 || filtered.length > 1;
        const selectAllWrap = document.getElementById('batchSelectAllWrap');
        if (selectAllWrap) selectAllWrap.style.display = filtered.length > 1 ? 'flex' : 'none';

        grid.innerHTML = filtered.map(p => {
            const isLow = p.cantidad <= (p.stockMinimo || 5);
            const isEmpty = p.cantidad === 0;
            const totalImgs = (p.imagenes && p.imagenes.length > 0) ? p.imagenes.length : (p.imagen ? 1 : 0);
            const imgCount = totalImgs > 1 ? totalImgs : 0;
            const isBatch = batchSelected.includes(p.id);
            return `
                <div class="product-card ${isEmpty ? 'out-of-stock' : ''} ${isBatch ? 'batch-selected' : ''}">
                    <input type="checkbox" class="product-batch-check" ${isBatch ? 'checked' : ''} onchange="toggleBatchItem('${p.id}', this.checked)">
                    <div class="product-image">
                        ${p.imagen ? `<img src="${p.imagen}" alt="${p.nombre}">` : `<div class="no-image"><i class="fas fa-image"></i></div>`}
                        ${imgCount > 0 ? `<span class="product-image-count"><i class="fas fa-images"></i> ${imgCount + 1}</span>` : ''}
                    </div>
                    <div class="product-info">
                        <h4>${escHtml(p.nombre)}</h4>
                        <p class="product-category">${escHtml(p.categoria || 'General')}</p>
                        <div class="product-prices">
                            <span class="price">${formatCurrency(p.precio)}</span>
                            ${p.costo ? `<span class="cost">Costo: ${formatCurrency(p.costo)}</span>` : ''}
                        </div>
                        <div class="product-stock ${isLow ? 'low-stock' : ''}">
                            <span>Stock: <strong>${p.cantidad}</strong></span>
                            ${isLow ? '<span class="stock-badge">Bajo</span>' : ''}
                            ${isEmpty ? '<span class="stock-badge out">Agotado</span>' : ''}
                        </div>
                        <div class="product-actions">
                            <button class="btn btn-primary btn-sm" onclick="abrirVentaRapida('${p.id}')" title="Vender rápido"><i class="fas fa-shopping-cart"></i></button>
                            <button class="btn btn-secondary btn-sm" onclick="agregarAlCarrito('${p.id}')" title="Agregar al carrito"><i class="fas fa-cart-plus"></i></button>
                            <button class="btn btn-secondary btn-sm" onclick="abrirQRProducto('${p.id}')" title="Código QR"><i class="fas fa-qrcode"></i></button>
                            <button class="btn btn-secondary btn-sm" onclick="verHistorialPrecios('${p.id}')" title="Historial de precios"><i class="fas fa-chart-line"></i></button>
                            ${currentUser && currentUser.rol !== 'consultor' ? `
                                <button class="btn btn-secondary btn-sm" onclick="abrirModalProducto('${p.id}')" title="Editar"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-danger btn-sm" onclick="eliminarProducto('${p.id}')" title="Eliminar"><i class="fas fa-trash"></i></button>
                            ` : ''}
                        </div>
                    </div>
                </div>`;
        }).join('');
    }

    // Update stats
    document.getElementById('totalProductos').textContent = productos.length;
    document.getElementById('totalStock').textContent = productos.reduce((s, p) => s + p.cantidad, 0);
    document.getElementById('totalValor').textContent = formatCurrency(productos.reduce((s, p) => s + (p.precio * p.cantidad), 0));
    document.getElementById('stockBajo').textContent = productos.filter(p => p.cantidad <= (p.stockMinimo || 5)).length;
}

// ==================== QUICK SALE ====================
function abrirVentaRapida(id) {
    const prod = productos.find(p => p.id === id);
    if (!prod) return;
    if (prod.cantidad <= 0) { showToast('Producto agotado', 'error'); return; }
    ventaRapidaId = id;
    document.getElementById('ventaRapidaNombre').textContent = prod.nombre;
    document.getElementById('ventaRapidaStock').textContent = `Stock disponible: ${prod.cantidad}`;
    document.getElementById('ventaRapidaCantidad').value = 1;
    document.getElementById('ventaRapidaCantidad').max = prod.cantidad;
    document.getElementById('ventaRapidaTotal').textContent = formatCurrency(prod.precio);
    abrirModal('modalVentaRapida');
}

function confirmarVentaRapida() {
    const prod = productos.find(p => p.id === ventaRapidaId);
    if (!prod) return;
    const qty = parseInt(document.getElementById('ventaRapidaCantidad').value);
    if (qty <= 0 || qty > prod.cantidad) { showToast('Cantidad inválida', 'error'); return; }

    prod.cantidad -= qty;
    const venta = {
        id: generateId(),
        fecha: new Date().toISOString(),
        tipo: 'contado',
        productos: [{ id: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad: qty, subtotal: prod.precio * qty }],
        total: prod.precio * qty,
        vendedor: currentUser ? currentUser.nombre : 'Sistema'
    };
    ventas.push(venta);
    guardarDatos();
    cerrarModal('modalVentaRapida');
    showToast(`Venta realizada: ${formatCurrency(venta.total)}`);
    mostrarTicket(venta);
    renderizarInventario();
    verificarNotificaciones();
}

// ==================== POINT OF SALE ====================
function renderizarProductosVenta() {
    const grid = document.getElementById('ventasGrid');
    const search = (document.getElementById('buscarVenta').value || '').toLowerCase();
    const available = productos.filter(p => p.cantidad > 0 && (p.nombre.toLowerCase().includes(search) || (p.categoria || '').toLowerCase().includes(search)));

    if (available.length === 0) {
        grid.innerHTML = `<div class="empty-state"><i class="fas fa-box-open"></i><h3>No hay productos disponibles</h3><p>Agrega productos al inventario primero</p></div>`;
    } else {
        grid.innerHTML = available.map(p => `
            <div class="sale-product" onclick="agregarAlCarrito('${p.id}')">
                <div class="sale-product-img">
                    ${p.imagen ? `<img src="${p.imagen}" alt="${p.nombre}">` : `<div class="no-image"><i class="fas fa-image"></i></div>`}
                </div>
                <div class="sale-product-info">
                    <h4>${p.nombre}</h4>
                    <p>${formatCurrency(p.precio)} · Stock: ${p.cantidad}</p>
                </div>
            </div>
        `).join('');
    }
    renderizarCarrito();
}

function agregarAlCarrito(id) {
    const prod = productos.find(p => p.id === id);
    if (!prod || prod.cantidad <= 0) { showToast('Producto agotado', 'error'); return; }
    const existing = carrito.find(c => c.id === id);
    if (existing) {
        if (existing.cantidad >= prod.cantidad) { showToast('No hay más stock disponible', 'warning'); return; }
        existing.cantidad++;
    } else {
        carrito.push({ id: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad: 1, imagen: prod.imagen });
    }
    renderizarCarrito();
}

function renderizarCarrito() {
    const container = document.getElementById('cartItems');
    if (carrito.length === 0) {
        container.innerHTML = '<p class="empty-cart">El carrito está vacío</p>';
    } else {
        container.innerHTML = carrito.map((item, i) => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${item.nombre}</h4>
                    <p>${formatCurrency(item.precio)} c/u</p>
                </div>
                <div class="cart-item-qty">
                    <button class="btn-icon" onclick="cambiarCantidadCarrito(${i}, -1)"><i class="fas fa-minus"></i></button>
                    <span>${item.cantidad}</span>
                    <button class="btn-icon" onclick="cambiarCantidadCarrito(${i}, 1)"><i class="fas fa-plus"></i></button>
                </div>
                <span class="cart-item-subtotal">${formatCurrency(item.precio * item.cantidad)}</span>
                <button class="btn-icon btn-danger-icon" onclick="eliminarDelCarrito(${i})"><i class="fas fa-times"></i></button>
            </div>
        `).join('');
    }
    const total = carrito.reduce((s, item) => s + item.precio * item.cantidad, 0);
    document.getElementById('cartTotal').textContent = formatCurrency(total);
}

function cambiarCantidadCarrito(index, delta) {
    const item = carrito[index];
    if (!item) return;
    const prod = productos.find(p => p.id === item.id);
    const newQty = item.cantidad + delta;
    if (newQty <= 0) { carrito.splice(index, 1); }
    else if (prod && newQty > prod.cantidad) { showToast('No hay más stock', 'warning'); return; }
    else { item.cantidad = newQty; }
    renderizarCarrito();
}

function eliminarDelCarrito(index) {
    carrito.splice(index, 1);
    renderizarCarrito();
}

function limpiarCarrito() {
    carrito = [];
    renderizarCarrito();
}

function completarVenta() {
    if (carrito.length === 0) { showToast('El carrito está vacío', 'warning'); return; }

    let total = carrito.reduce((s, item) => s + item.precio * item.cantidad, 0);
    const isCredit = document.getElementById('ventaCredito').checked;
    const clienteId = document.getElementById('ventaCliente').value;
    const cliente = clienteId ? clientes.find(c => c.id === clienteId) : null;

    const venta = {
        id: generateId(),
        fecha: new Date().toISOString(),
        tipo: isCredit ? 'credito' : 'contado',
        clienteId: clienteId || null,
        clienteNombre: cliente ? cliente.nombre : null,
        productos: carrito.map(item => ({
            id: item.id, nombre: item.nombre, precio: item.precio,
            cantidad: item.cantidad, subtotal: item.precio * item.cantidad
        })),
        total,
        vendedor: currentUser ? currentUser.nombre : 'Sistema',
        notas: (document.getElementById('ventaNotas') ? document.getElementById('ventaNotas').value.trim() : '')
    };

    // Reduce stock
    carrito.forEach(item => {
        const prod = productos.find(p => p.id === item.id);
        if (prod) prod.cantidad -= item.cantidad;
    });
    saveData('productos', productos);

    ventas.push(venta);
    saveData('ventas', ventas);

    if (isCredit) {
        const clientName = cliente ? cliente.nombre : 'Cliente sin nombre';
        const days = parseInt(document.getElementById('diasPlazo').value) || 7;
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + days);
        deudas.push({
            id: generateId(),
            cliente: clientName,
            clienteId: clienteId || null,
            total,
            pagado: 0,
            ventaId: venta.id,
            fecha: new Date().toISOString(),
            fechaVencimiento: dueDate.toISOString(),
            estado: 'pendiente',
            notas: `Venta de ${venta.productos.length} producto(s)`
        });
        saveData('deudas', deudas);
    }

    carrito = [];
    document.getElementById('ventaCredito').checked = false;
    document.getElementById('diasPlazo').style.display = 'none';
    document.getElementById('ventaCliente').value = '';
    document.getElementById('diasPlazo').value = '';
    if (document.getElementById('ventaNotas')) document.getElementById('ventaNotas').value = '';
    renderizarCarrito();
    renderizarProductosVenta();
    populateClientSelect();
    updateCajaUI();
    playSound('sale');
    showToast(`Venta completada: ${formatCurrency(total)}`);
    mostrarTicket(venta);
    verificarNotificaciones();
}

// ==================== TICKET SYSTEM ====================
function mostrarTicket(venta) {
    const content = document.getElementById('ticketContent');
    window._lastTicketVenta = venta;
    const fecha = new Date(venta.fecha).toLocaleString('es-ES');
    const ticketId = venta.id.slice(-6).toUpperCase();
    content.innerHTML = `
        <div class="ticket" id="ticketPrintable">
            <div class="ticket-header">
                <img src="img/imagen2.jpeg" style="width:50px;height:50px;border-radius:10px;object-fit:cover;margin-bottom:8px;">
                <h3>MS ZENOVA</h3>
                <p>Sistema de Gestión de Inventario</p>
                <p style="font-size:0.75rem; color:var(--text-muted);">Ticket #${ticketId}</p>
                <p>${fecha}</p>
            </div>
            <div class="ticket-body">
                <p><strong>Tipo:</strong> ${venta.tipo === 'credito' ? 'Credito' : 'Contado'}</p>
                <p><strong>Vendedor:</strong> ${escHtml(venta.vendedor)}</p>
                ${venta.clienteNombre ? `<p><strong>Cliente:</strong> ${escHtml(venta.clienteNombre)}</p>` : ''}
                <hr>
                <table class="ticket-table">
                    <thead><tr><th>Producto</th><th>Cant.</th><th>Subtotal</th></tr></thead>
                    <tbody>
                        ${venta.productos.map(p => `<tr><td>${escHtml(p.nombre)}</td><td>${p.cantidad}</td><td>${formatCurrency(p.subtotal)}</td></tr>`).join('')}
                    </tbody>
                </table>
                <hr>
                <p class="ticket-total"><strong>TOTAL: ${formatCurrency(venta.total)}</strong></p>
                ${venta.notas ? `<p style="font-size:0.82rem; margin-top:8px;"><strong>Notas:</strong> ${escHtml(venta.notas)}</p>` : ''}
            </div>
            <div class="ticket-footer">
                <p style="font-size:0.75rem;">¡Gracias por su compra!</p>
                <p style="font-size:0.7rem; color:var(--text-muted);">MS ZENOVA - Gestión de Inventario</p>
            </div>
        </div>`;
    abrirModal('modalTicket');
}

function imprimirTicket() {
    const ticketEl = document.getElementById('ticketPrintable');
    if (!ticketEl) { window.print(); return; }
    const printWin = window.open('', '_blank');
    printWin.document.write(`<html><head><title>Ticket MS ZENOVA</title>
    <style>
        @page { size: 80mm auto; margin: 2mm; }
        body { font-family: 'Courier New', monospace; font-size: 12px; width: 76mm; margin: 0 auto; padding: 4mm; color: #000; }
        .ticket { border: 1px dashed #ccc; padding: 8px; }
        .ticket-header { text-align: center; border-bottom: 1px dashed #ccc; padding-bottom: 8px; margin-bottom: 8px; }
        .ticket-header img { display: block; margin: 0 auto 6px; width: 40px; height: 40px; border-radius: 8px; }
        .ticket-header h3 { margin: 0; font-size: 14px; letter-spacing: 1px; }
        .ticket-header p { margin: 2px 0; font-size: 10px; color: #666; }
        .ticket-body { margin: 8px 0; }
        .ticket-body p { margin: 3px 0; font-size: 11px; }
        .ticket-table { width: 100%; border-collapse: collapse; font-size: 10px; }
        .ticket-table th { border-bottom: 1px solid #000; text-align: left; padding: 3px 0; font-size: 9px; text-transform: uppercase; }
        .ticket-table td { padding: 3px 0; border-bottom: 1px dotted #ddd; }
        hr { border: none; border-top: 1px dashed #ccc; margin: 6px 0; }
        .ticket-total { text-align: center; font-size: 14px; margin: 8px 0; }
        .ticket-footer { text-align: center; border-top: 1px dashed #ccc; padding-top: 8px; margin-top: 8px; }
    </style></head><body>${ticketEl.innerHTML}<script>window.onload=function(){window.print();window.close();}<\/script></body></html>`);
    printWin.document.close();
}

// ==================== HISTORIAL DE PRECIOS ====================
function verHistorialPrecios(productId) {
    const prod = productos.find(p => p.id === productId);
    if (!prod) return;
    const precios = historialPrecios.filter(h => h.productoId === productId).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    const el = document.getElementById('historialPreciosContent');
    let html = `<div style="padding:16px;"><h4 style="margin:0 0 4px;">${escHtml(prod.nombre)}</h4><p style="color:var(--text-muted);margin:0 0 12px;font-size:0.85rem;">Precio actual: <strong>${formatCurrency(prod.precio)}</strong></p>`;
    if (precios.length === 0) {
        html += '<p style="color:var(--text-muted);text-align:center;padding:20px;">No hay cambios de precio registrados</p>';
    } else {
        html += '<div style="max-height:300px;overflow-y:auto;">';
        precios.forEach(h => {
            const fecha = new Date(h.fecha).toLocaleString('es-ES');
            const diff = h.precioNuevo - h.precioAnterior;
            const color = diff > 0 ? 'var(--danger)' : diff < 0 ? 'var(--success)' : 'var(--text-muted)';
            const arrow = diff > 0 ? '↑' : diff < 0 ? '↓' : '→';
            html += `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border-bottom:1px solid var(--border);font-size:0.85rem;">
                <div><div style="font-weight:600;">${formatCurrency(h.precioAnterior)} → ${formatCurrency(h.precioNuevo)}</div><small style="color:var(--text-muted);">${fecha}</small></div>
                <span style="color:${color};font-weight:700;">${arrow} ${formatCurrency(Math.abs(diff))}</span>
            </div>`;
        });
        html += '</div>';
    }
    html += '</div>';
    el.innerHTML = html;
    abrirModal('modalHistorialPrecios');
}

// ==================== FACTURAS ====================
let facturaActualId = null;

function renderizarFacturas() {
    const search = (document.getElementById('buscarFactura') ? document.getElementById('buscarFactura').value : '').toLowerCase();
    const tipoFiltro = document.getElementById('filtroTipoFactura') ? document.getElementById('filtroTipoFactura').value : 'todos';
    const fechaFiltro = document.getElementById('filtroFechaFactura') ? document.getElementById('filtroFechaFactura').value : '';

    let filtered = ventas.slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    if (search) {
        filtered = filtered.filter(v => {
            const text = (v.clienteNombre || '') + ' ' + (v.vendedor || '') + ' ' + v.productos.map(p => p.nombre).join(' ');
            return text.toLowerCase().includes(search);
        });
    }
    if (tipoFiltro !== 'todos') filtered = filtered.filter(v => v.tipo === tipoFiltro);
    if (fechaFiltro) filtered = filtered.filter(v => v.fecha.substring(0, 10) === fechaFiltro);

    document.getElementById('totalFacturas').textContent = filtered.length;
    document.getElementById('facturasMontoTotal').textContent = formatCurrency(filtered.reduce((s, v) => s + v.total, 0));
    document.getElementById('facturasContado').textContent = filtered.filter(v => v.tipo === 'contado').length;
    document.getElementById('facturasCredito').textContent = filtered.filter(v => v.tipo === 'credito').length;

    const el = document.getElementById('facturasList');
    const empty = document.getElementById('emptyFacturas');
    if (filtered.length === 0) {
        if (empty) empty.style.display = '';
        el.innerHTML = '';
        if (empty) el.appendChild(empty);
        return;
    }
    if (empty) empty.style.display = 'none';

    el.innerHTML = filtered.map(v => {
        const fecha = new Date(v.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
        const hora = new Date(v.fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        const id = v.id.slice(-6).toUpperCase();
        const tipoClass = v.tipo === 'credito' ? 'warning' : 'success';
        const tipoLabel = v.tipo === 'credito' ? 'Crédito' : 'Contado';
        const isDeuda = v.tipo === 'credito';
        const deudaInfo = isDeuda ? deudas.find(d => d.ventaId === v.id) : null;
        const estado = deudaInfo ? deudaInfo.estado : 'pagada';
        const pendiente = deudaInfo ? (deudaInfo.total - deudaInfo.pagado) : 0;

        let estadoHtml = '';
        if (isDeuda) {
            if (estado === 'pagado') {
                estadoHtml = '<span class="factura-badge" style="background:rgba(34,197,94,0.15);color:#16a34a;"><i class="fas fa-check-circle"></i> Pagada</span>';
            } else {
                estadoHtml = `<span class="factura-badge" style="background:rgba(245,158,11,0.15);color:#d97706;"><i class="fas fa-clock"></i> Pendiente: ${formatCurrency(pendiente)}</span>`;
            }
        } else {
            estadoHtml = '<span class="factura-badge" style="background:rgba(34,197,94,0.15);color:#16a34a;"><i class="fas fa-check-circle"></i> Pagada</span>';
        }

        return `<div class="factura-card">
            <div class="factura-card-header">
                <div class="factura-id">#${id}</div>
                <div class="factura-date">${fecha} ${hora}</div>
            </div>
            <div class="factura-card-body">
                <div class="factura-info-row"><i class="fas fa-user"></i><span>${escHtml(v.clienteNombre || 'Cliente general')}</span></div>
                <div class="factura-info-row"><i class="fas fa-box"></i><span>${v.productos.length} producto(s) — ${v.productos.map(p => p.nombre).join(', ')}</span></div>
                <div class="factura-info-row"><i class="fas fa-user-tie"></i><span>${escHtml(v.vendedor || 'N/A')}</span></div>
            </div>
            <div class="factura-card-footer">
                <div class="factura-total">${formatCurrency(v.total)}</div>
                <div class="factura-actions">
                    <span class="factura-badge ${tipoClass === 'warning' ? 'factura-badge-warning' : 'factura-badge-success'}">${tipoLabel}</span>
                    ${estadoHtml}
                    <button class="btn btn-sm btn-secondary" onclick="verFactura('${v.id}')" title="Ver detalle"><i class="fas fa-eye"></i></button>
                    <button class="btn btn-sm btn-primary" onclick="imprimirFacturaById('${v.id}')" title="Imprimir"><i class="fas fa-print"></i></button>
                    <button class="btn btn-sm btn-whatsapp" onclick="enviarFacturaWhatsAppById('${v.id}')" title="WhatsApp"><i class="fab fa-whatsapp"></i></button>
                </div>
            </div>
        </div>`;
    }).join('');
}

function verFactura(ventaId) {
    const venta = ventas.find(v => v.id === ventaId);
    if (!venta) return;
    facturaActualId = ventaId;
    const fecha = new Date(venta.fecha).toLocaleString('es-ES');
    const id = venta.id.slice(-6).toUpperCase();
    const isDeuda = venta.tipo === 'credito';
    const deudaInfo = isDeuda ? deudas.find(d => d.ventaId === venta.id) : null;

    let deudaHtml = '';
    if (deudaInfo) {
        deudaHtml = `<div style="margin-top:12px; padding:12px; background:var(--gray-50); border-radius:var(--radius-sm); border:1px solid var(--border);">
            <h4 style="margin:0 0 8px; font-size:0.85rem;"><i class="fas fa-hand-holding-dollar" style="color:var(--warning);"></i> Estado de Deuda</h4>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; font-size:0.82rem;">
                <div><span style="color:var(--text-muted);">Total:</span> <strong>${formatCurrency(deudaInfo.total)}</strong></div>
                <div><span style="color:var(--text-muted);">Pagado:</span> <strong style="color:var(--success);">${formatCurrency(deudaInfo.pagado)}</strong></div>
                <div><span style="color:var(--text-muted);">Pendiente:</span> <strong style="color:var(--danger);">${formatCurrency(deudaInfo.total - deudaInfo.pagado)}</strong></div>
            </div>
            <div style="margin-top:8px;">
                <div style="background:var(--gray-200); border-radius:8px; height:8px; overflow:hidden;">
                    <div style="background:${deudaInfo.pagado >= deudaInfo.total ? 'var(--success)' : 'var(--warning)'}; height:100%; width:${Math.min(100, (deudaInfo.pagado / deudaInfo.total) * 100)}%; border-radius:8px;"></div>
                </div>
            </div>
        </div>`;
    }

    document.getElementById('facturaDetalleContent').innerHTML = `
        <div class="factura-print" id="facturaPrintable">
            <div style="text-align:center; margin-bottom:16px;">
                <img src="img/imagen2.jpeg" style="width:48px;height:48px;border-radius:10px;object-fit:cover;">
                <h3 style="margin:8px 0 2px;">MS ZENOVA</h3>
                <p style="color:var(--text-muted);font-size:0.8rem;margin:0;">Sistema de Gestión de Inventario</p>
            </div>
            <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.82rem;">
                <div><strong>Factura #${id}</strong></div>
                <div style="color:var(--text-muted);">${fecha}</div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);font-size:0.85rem;">
                <div><span style="color:var(--text-muted);">Cliente:</span><br><strong>${escHtml(venta.clienteNombre || 'Cliente general')}</strong></div>
                <div><span style="color:var(--text-muted);">Vendedor:</span><br><strong>${escHtml(venta.vendedor || 'N/A')}</strong></div>
                <div><span style="color:var(--text-muted);">Tipo:</span><br><strong>${venta.tipo === 'credito' ? 'Credito' : 'Contado'}</strong></div>
                <div><span style="color:var(--text-muted);">Estado:</span><br><strong>${deudaInfo ? (deudaInfo.estado === 'pagado' ? 'Pagada' : 'Pendiente') : 'Pagada'}</strong></div>
            </div>
            <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:0.85rem;">
                <thead><tr style="border-bottom:2px solid var(--border);"><th style="text-align:left;padding:6px 0;">Producto</th><th style="text-align:center;">Cant.</th><th style="text-align:right;">P. Unit.</th><th style="text-align:right;">Subtotal</th></tr></thead>
                <tbody>
                    ${venta.productos.map(p => `<tr style="border-bottom:1px solid var(--border);"><td style="padding:6px 0;">${escHtml(p.nombre)}</td><td style="text-align:center;">${p.cantidad}</td><td style="text-align:right;">${formatCurrency(p.precio)}</td><td style="text-align:right;">${formatCurrency(p.subtotal)}</td></tr>`).join('')}
                </tbody>
            </table>
            <div style="display:flex;justify-content:flex-end;padding:12px 0;border-top:2px solid var(--border);">
                <div style="text-align:right;"><span style="font-size:0.85rem;color:var(--text-muted);">TOTAL:</span><br><span style="font-size:1.4rem;font-weight:800;color:var(--primary);">${formatCurrency(venta.total)}</span></div>
            </div>
            ${venta.notas ? `<div style="padding:8px 12px;background:var(--gray-50);border-radius:var(--radius-sm);margin-top:8px;font-size:0.82rem;"><strong>Notas:</strong> ${escHtml(venta.notas)}</div>` : ''}
            ${deudaHtml}
        </div>`;
    abrirModal('modalFactura');
}

function imprimirFacturaById(ventaId) {
    facturaActualId = ventaId;
    imprimirFactura();
}

function imprimirFactura() {
    const venta = ventas.find(v => v.id === facturaActualId);
    if (!venta) return;
    const fecha = new Date(venta.fecha).toLocaleString('es-ES');
    const id = venta.id.slice(-6).toUpperCase();
    const isDeuda = venta.tipo === 'credito';
    const deudaInfo = isDeuda ? deudas.find(d => d.ventaId === venta.id) : null;

    let deudaTable = '';
    if (deudaInfo) {
        deudaTable = `<div style="margin-top:12px;border-top:1px dashed #ccc;padding-top:8px;">
            <p style="font-size:11px;"><strong>Deuda:</strong> ${formatCurrency(deudaInfo.total)} | Pagado: ${formatCurrency(deudaInfo.pagado)} | Pendiente: ${formatCurrency(deudaInfo.total - deudaInfo.pagado)}</p>
        </div>`;
    }

    const printWin = window.open('', '_blank');
    printWin.document.write(`<html><head><title>Factura #${id}</title>
    <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: Arial, sans-serif; font-size: 12px; color: #333; }
        .header { text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 16px; }
        .header img { width: 50px; height: 50px; border-radius: 10px; }
        .header h2 { margin: 6px 0 2px; color: #6366f1; }
        .info { display: flex; justify-content: space-between; margin: 12px 0; padding: 8px; background: #f3f4f6; border-radius: 6px; font-size: 11px; }
        .info div { flex: 1; }
        table { width: 100%; border-collapse: collapse; margin: 12px 0; }
        th { background: #6366f1; color: white; padding: 8px; text-align: left; font-size: 11px; }
        td { padding: 8px; border-bottom: 1px solid #e5e7eb; font-size: 11px; }
        .total { text-align: right; font-size: 18px; font-weight: bold; color: #6366f1; margin-top: 12px; padding-top: 12px; border-top: 2px solid #6366f1; }
        .footer { text-align: center; margin-top: 20px; padding-top: 12px; border-top: 1px dashed #ccc; font-size: 10px; color: #999; }
    </style></head><body>
        <div class="header">
            <img src="img/imagen2.jpeg" alt="Logo">
            <h2>MS ZENOVA</h2>
            <p style="margin:0;font-size:11px;color:#666;">Sistema de Gestion de Inventario</p>
        </div>
        <div style="text-align:right;font-size:11px;color:#666;margin-bottom:8px;">Factura #${id} | ${fecha}</div>
        <div class="info">
            <div><strong>Cliente:</strong> ${venta.clienteNombre || 'Cliente general'}</div>
            <div><strong>Vendedor:</strong> ${venta.vendedor || 'N/A'}</div>
            <div><strong>Tipo:</strong> ${venta.tipo === 'credito' ? 'Credito' : 'Contado'}</div>
        </div>
        <table>
            <thead><tr><th>Producto</th><th>Cant.</th><th>P. Unit.</th><th>Subtotal</th></tr></thead>
            <tbody>
                ${venta.productos.map(p => `<tr><td>${p.nombre}</td><td>${p.cantidad}</td><td>$${p.precio.toFixed(2)}</td><td>$${p.subtotal.toFixed(2)}</td></tr>`).join('')}
            </tbody>
        </table>
        <div class="total">TOTAL: $${venta.total.toFixed(2)}</div>
        ${deudaTable}
        ${venta.notas ? `<p style="font-size:11px;margin-top:8px;"><strong>Notas:</strong> ${venta.notas}</p>` : ''}
        <div class="footer">
            <p>MS ZENOVA - Gracias por su compra</p>
            <p>Documento generado automaticamente</p>
        </div>
        <script>window.onload=function(){window.print();}<\/script></body></html>`);
    printWin.document.close();
}

function enviarFacturaWhatsAppById(ventaId) {
    facturaActualId = ventaId;
    enviarFacturaWhatsApp();
}

function enviarFacturaWhatsApp() {
    const venta = ventas.find(v => v.id === facturaActualId);
    if (!venta) return;
    const fecha = new Date(venta.fecha).toLocaleDateString('es-ES');
    const id = venta.id.slice(-6).toUpperCase();
    let msg = `*MS ZENOVA - Factura #${id}*\n`;
    msg += `Fecha: ${fecha}\n`;
    msg += `Cliente: ${venta.clienteNombre || 'General'}\n`;
    msg += `Tipo: ${venta.tipo === 'credito' ? 'Credito' : 'Contado'}\n\n`;
    msg += `*Productos:*\n`;
    venta.productos.forEach(p => {
        msg += `- ${p.nombre} x${p.cantidad}: $${p.subtotal.toFixed(2)}\n`;
    });
    msg += `\n*TOTAL: $${venta.total.toFixed(2)}*\n`;
    if (venta.notas) msg += `\nNotas: ${venta.notas}`;
    const phone = clientes.find(c => c.id === venta.clienteId && c.telefono) ? clientes.find(c => c.id === venta.clienteId).telefono : null;
    const url = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
}

function exportarFacturasCSV() {
    if (ventas.length === 0) { showToast('No hay facturas para exportar', 'warning'); return; }
    const headers = ['Factura #', 'Fecha', 'Tipo', 'Estado', 'Cliente', 'Productos', 'Total', 'Vendedor'];
    const rows = ventas.map((v, i) => {
        const deudaInfo = v.tipo === 'credito' ? deudas.find(d => d.ventaId === v.id) : null;
        const estado = deudaInfo ? deudaInfo.estado : 'pagada';
        return [
            'F' + String(i + 1).padStart(4, '0'),
            new Date(v.fecha).toLocaleString('es-ES'),
            v.tipo,
            estado,
            v.clienteNombre || 'General',
            v.productos.map(p => `${p.nombre}x${p.cantidad}`).join('; '),
            v.total,
            v.vendedor || 'N/A'
        ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    downloadFile('facturas_ms_zenova.csv', csv, 'text/csv');
    showToast('Facturas exportadas');
}

// ==================== COMBOS ====================
function abrirModalCombo(id = null) {
    document.getElementById('formCombo').reset();
    document.getElementById('comboId').value = '';
    editingComboProductos = [];

    if (id) {
        const combo = combos.find(c => c.id === id);
        if (combo) {
            document.getElementById('modalComboTitle').innerHTML = '<i class="fas fa-edit"></i> Editar Combo';
            document.getElementById('comboId').value = combo.id;
            document.getElementById('comboNombre').value = combo.nombre;
            document.getElementById('comboDescripcion').value = combo.descripcion || '';
            document.getElementById('comboPrecio').value = combo.precio;
            editingComboProductos = JSON.parse(JSON.stringify(combo.productos));
        }
    } else {
        document.getElementById('modalComboTitle').innerHTML = '<i class="fas fa-plus"></i> Crear Combo';
    }
    renderizarComboProductos();
    abrirModal('modalCombo');
}

function agregarProductoAlCombo() {
    const available = productos.filter(p => p.cantidad > 0);
    if (available.length === 0) { showToast('No hay productos disponibles', 'warning'); return; }
    editingComboProductos.push({ id: available[0].id, nombre: available[0].nombre, precio: available[0].precio, cantidad: 1 });
    renderizarComboProductos();
}

function renderizarComboProductos() {
    const container = document.getElementById('comboProductosList');
    const available = productos.filter(p => p.cantidad > 0);

    container.innerHTML = editingComboProductos.map((item, i) => `
        <div class="combo-product-row">
            <select onchange="editingComboProductos[${i}].id=this.value; editingComboProductos[${i}].nombre=this.options[this.selectedIndex].text; editingComboProductos[${i}].precio=${available.find(p=>p.id===this.value)?.precio||0}; renderizarComboProductos();">
                ${available.map(p => `<option value="${p.id}" ${p.id === item.id ? 'selected' : ''}>${p.nombre} (${formatCurrency(p.precio)})</option>`).join('')}
            </select>
            <input type="number" value="${item.cantidad}" min="1" onchange="editingComboProductos[${i}].cantidad=parseInt(this.value); updateComboPrecioNormal();" style="width:60px;">
            <button type="button" class="btn-icon btn-danger-icon" onclick="editingComboProductos.splice(${i},1); renderizarComboProductos();"><i class="fas fa-times"></i></button>
        </div>
    `).join('');

    updateComboPrecioNormal();
}

function updateComboPrecioNormal() {
    const total = editingComboProductos.reduce((s, item) => {
        const prod = productos.find(p => p.id === item.id);
        return s + (prod ? prod.precio * item.cantidad : 0);
    }, 0);
    document.getElementById('comboPrecioNormal').value = formatCurrency(total);
}

function guardarCombo(e) {
    e.preventDefault();
    if (editingComboProductos.length === 0) { showToast('Agrega al menos un producto', 'warning'); return; }
    const id = document.getElementById('comboId').value;
    const data = {
        nombre: document.getElementById('comboNombre').value.trim(),
        descripcion: document.getElementById('comboDescripcion').value.trim(),
        precio: parseFloat(document.getElementById('comboPrecio').value),
        productos: editingComboProductos.map(item => {
            const prod = productos.find(p => p.id === item.id);
            return { id: item.id, nombre: prod ? prod.nombre : item.nombre, precio: prod ? prod.precio : item.precio, cantidad: item.cantidad };
        })
    };

    if (id) {
        const idx = combos.findIndex(c => c.id === id);
        if (idx !== -1) combos[idx] = { ...combos[idx], ...data };
        showToast('Combo actualizado');
    } else {
        data.id = generateId();
        data.fechaCreacion = new Date().toISOString();
        combos.push(data);
        showToast('Combo creado');
    }

    guardarDatos();
    cerrarModal('modalCombo');
    renderizarCombos();
}

function eliminarCombo(id) {
    if (!confirm('¿Eliminar este combo?')) return;
    combos = combos.filter(c => c.id !== id);
    guardarDatos();
    renderizarCombos();
    showToast('Combo eliminado', 'warning');
}

function venderCombo(comboId) {
    const combo = combos.find(c => c.id === comboId);
    if (!combo) return;

    for (const item of combo.productos) {
        const prod = productos.find(p => p.id === item.id);
        if (!prod || prod.cantidad < item.cantidad) {
            showToast(`Stock insuficiente para ${item.nombre}`, 'error');
            return;
        }
    }

    combo.productos.forEach(item => {
        const prod = productos.find(p => p.id === item.id);
        if (prod) prod.cantidad -= item.cantidad;
    });

    const venta = {
        id: generateId(),
        fecha: new Date().toISOString(),
        tipo: 'contado',
        productos: [{ id: combo.id, nombre: `Combo: ${combo.nombre}`, precio: combo.precio, cantidad: 1, subtotal: combo.precio }],
        total: combo.precio,
        vendedor: currentUser ? currentUser.nombre : 'Sistema'
    };
    ventas.push(venta);
    guardarDatos();
    showToast(`Combo vendido: ${formatCurrency(combo.precio)}`);
    renderizarCombos();
    renderizarInventario();
    mostrarTicket(venta);
    verificarNotificaciones();
}

function renderizarCombos() {
    const grid = document.getElementById('combosGrid');
    if (combos.length === 0) {
        grid.innerHTML = `<div class="empty-state" id="emptyCombos"><i class="fas fa-layer-group"></i><h3>No hay combos</h3><p>Crea combos para vender múltiples productos juntos</p><button class="btn btn-primary" onclick="abrirModalCombo()"><i class="fas fa-plus"></i> Crear Combo</button></div>`;
    } else {
        grid.innerHTML = combos.map(c => {
            const normalPrice = c.productos.reduce((s, item) => s + item.precio * item.cantidad, 0);
            const discount = normalPrice - c.precio;
            return `
                <div class="combo-card">
                    <div class="combo-header">
                        <h3><i class="fas fa-layer-group"></i> ${escHtml(c.nombre)}</h3>
                        <div class="combo-actions">
                            ${currentUser && currentUser.rol !== 'consultor' ? `
                                <button class="btn btn-secondary btn-sm" onclick="abrirModalCombo('${c.id}')"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-danger btn-sm" onclick="eliminarCombo('${c.id}')"><i class="fas fa-trash"></i></button>
                            ` : ''}
                        </div>
                    </div>
                    ${c.descripcion ? `<p class="combo-desc">${escHtml(c.descripcion)}</p>` : ''}
                    <div class="combo-products">
                        ${c.productos.map(item => `<span class="combo-product-tag">${escHtml(item.nombre)} × ${item.cantidad}</span>`).join('')}
                    </div>
                    <div class="combo-pricing">
                        <span class="combo-normal-price">${formatCurrency(normalPrice)}</span>
                        <span class="combo-discount">-${formatCurrency(discount)}</span>
                        <span class="combo-price">${formatCurrency(c.precio)}</span>
                    </div>
                    <button class="btn btn-success" onclick="venderCombo('${c.id}')" ${currentUser && currentUser.rol === 'consultor' ? 'disabled' : ''}><i class="fas fa-shopping-cart"></i> Vender Combo</button>
                </div>`;
        }).join('');
    }
}

// ==================== DEBTS ====================
function renderizarDeudas() {
    const container = document.getElementById('deudasList');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Sort: overdue first, then by date desc
    const sorted = [...deudas].sort((a, b) => {
        const aOverdue = a.estado !== 'pagado' && new Date(a.fechaVencimiento) < today;
        const bOverdue = b.estado !== 'pagado' && new Date(b.fechaVencimiento) < today;
        if (aOverdue && !bOverdue) return -1;
        if (!aOverdue && bOverdue) return 1;
        return new Date(b.fecha) - new Date(a.fecha);
    });

    // Stats
    const pending = deudas.filter(d => d.estado !== 'pagado');
    const overdue = pending.filter(d => new Date(d.fechaVencimiento) < today);
    const collected = deudas.filter(d => d.estado === 'pagado');
    const totalPending = pending.reduce((s, d) => s + (d.total - d.pagado), 0);
    const totalCollectedThisMonth = collected.filter(d => {
        const pDate = new Date(d.fecha);
        return pDate.getMonth() === today.getMonth() && pDate.getFullYear() === today.getFullYear();
    }).reduce((s, d) => s + d.total, 0);

    document.getElementById('totalDeudasPendientes').textContent = formatCurrency(totalPending);
    document.getElementById('totalDeudasVencidas').textContent = overdue.length;
    document.getElementById('totalCobrado').textContent = formatCurrency(totalCollectedThisMonth);

    function daysUntil(dateStr) {
        const target = new Date(dateStr);
        target.setHours(0, 0, 0, 0);
        return Math.ceil((target - today) / 86400000);
    }

    if (sorted.length === 0) {
        container.innerHTML = `<div class="empty-state" id="emptyDeudas"><i class="fas fa-hand-holding-dollar"></i><h3>No hay deudas</h3><p>Las deudas aparecerán aquí cuando vendas a crédito</p></div>`;
    } else {
        container.innerHTML = sorted.map(d => {
            const isOverdue = d.estado !== 'pagado' && new Date(d.fechaVencimiento) < today;
            const isPaid = d.estado === 'pagado';
            const remaining = d.total - d.pagado;
            const progress = Math.min((d.pagado / d.total) * 100, 100);
            const days = daysUntil(d.fechaVencimiento);
            let daysText = '';
            if (isPaid) {
                daysText = '<span style="color:var(--success);"><i class="fas fa-check-circle"></i> Completada</span>';
            } else if (isOverdue) {
                daysText = `<span style="color:var(--danger); font-weight:700;"><i class="fas fa-exclamation-triangle"></i> Venció hace ${Math.abs(days)} día(s)</span>`;
            } else if (days === 0) {
                daysText = '<span style="color:var(--warning); font-weight:700;"><i class="fas fa-clock"></i> Vence hoy</span>';
            } else if (days <= 3) {
                daysText = `<span style="color:var(--warning);"><i class="fas fa-clock"></i> Vence en ${days} día(s)</span>`;
            } else {
                daysText = `<span style="color:var(--text-muted);"><i class="fas fa-clock"></i> ${days} días restantes</span>`;
            }
            return `
                <div class="deuda-card ${isPaid ? 'pagada' : isOverdue ? 'vencida' : 'pendiente'}">
                    <div class="deuda-header">
                        <h4><i class="fas fa-user"></i> ${escHtml(d.cliente)}</h4>
                        <span class="deuda-status ${isPaid ? 'pagado' : isOverdue ? 'vencido' : 'pendiente'}">${isPaid ? 'Pagado' : isOverdue ? 'Vencido' : 'Pendiente'}</span>
                    </div>
                    <div class="deuda-details">
                        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; margin-bottom:10px;">
                            <div style="text-align:center; padding:8px; background:var(--gray-50); border-radius:8px;">
                                <div style="font-size:0.7rem; color:var(--text-muted);">Total</div>
                                <div style="font-weight:700; color:var(--primary);">${formatCurrency(d.total)}</div>
                            </div>
                            <div style="text-align:center; padding:8px; background:var(--gray-50); border-radius:8px;">
                                <div style="font-size:0.7rem; color:var(--text-muted);">Pagado</div>
                                <div style="font-weight:700; color:var(--success);">${formatCurrency(d.pagado)}</div>
                            </div>
                            <div style="text-align:center; padding:8px; background:var(--gray-50); border-radius:8px;">
                                <div style="font-size:0.7rem; color:var(--text-muted);">Pendiente</div>
                                <div style="font-weight:700; color:${remaining > 0 ? 'var(--danger)' : 'var(--success)'};">${formatCurrency(remaining)}</div>
                            </div>
                        </div>
                        <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; flex-wrap:wrap; gap:4px;">
                            <span style="font-size:0.78rem; color:var(--text-muted);"><i class="fas fa-calendar-day"></i> Creada: ${new Date(d.fecha).toLocaleDateString('es-ES')}</span>
                            <span style="font-size:0.78rem; color:var(--text-muted);"><i class="fas fa-calendar-xmark"></i> Vence: ${new Date(d.fechaVencimiento).toLocaleDateString('es-ES')}</span>
                            ${daysText}
                        </div>
                        ${d.notas ? `<p style="margin-top:8px; font-size:0.8rem; color:var(--text-secondary); background:var(--gray-50); padding:8px 10px; border-radius:6px;"><i class="fas fa-sticky-note" style="color:var(--warning);"></i> ${escHtml(d.notas)}</p>` : ''}
                    </div>
                    ${!isPaid ? `
                        <div class="deuda-actions">
                            <button class="btn btn-success btn-sm" onclick="pagarDeuda('${d.id}')"><i class="fas fa-check"></i> Pagar</button>
                            <button class="btn btn-secondary btn-sm" onclick="extenderDeuda('${d.id}')"><i class="fas fa-calendar-plus"></i> Extender</button>
                        </div>
                    ` : ''}
                </div>`;
        }).join('');
    }
}

function pagarDeuda(id) {
    const deuda = deudas.find(d => d.id === id);
    if (!deuda) return;
    document.getElementById('pagarDeudaId').value = id;
    const remaining = deuda.total - deuda.pagado;
    document.getElementById('pagarDeudaPendiente').textContent = formatCurrency(remaining);
    document.getElementById('pagarDeudaMonto').value = '';
    document.getElementById('pagarDeudaMonto').max = remaining;
    document.getElementById('pagarDeudaMonto').placeholder = remaining.toFixed(2);
    abrirModal('modalPagarDeuda');
}

function confirmarPagoDeuda(e) {
    e.preventDefault();
    const id = document.getElementById('pagarDeudaId').value;
    const deuda = deudas.find(d => d.id === id);
    if (!deuda) return;
    const parsed = parseFloat(document.getElementById('pagarDeudaMonto').value);
    if (isNaN(parsed) || parsed <= 0) { showToast('Monto inválido', 'error'); return; }
    deuda.pagado = Math.min(deuda.pagado + parsed, deuda.total);
    if (deuda.pagado >= deuda.total) { deuda.estado = 'pagado'; showToast('Deuda completamente pagada'); }
    else { showToast(`Pago registrado: ${formatCurrency(parsed)}`); }
    cerrarModal('modalPagarDeuda');
    guardarDatos();
    renderizarDeudas();
    verificarNotificaciones();
}

function extenderDeuda(id) {
    const deuda = deudas.find(d => d.id === id);
    if (!deuda) return;
    document.getElementById('extenderDeudaId').value = id;
    document.getElementById('extenderDeudaDias').value = 7;
    abrirModal('modalExtenderDeuda');
}

function confirmarExtenderDeuda(e) {
    e.preventDefault();
    const id = document.getElementById('extenderDeudaId').value;
    const deuda = deudas.find(d => d.id === id);
    if (!deuda) return;
    const parsed = parseInt(document.getElementById('extenderDeudaDias').value);
    if (isNaN(parsed) || parsed <= 0) { showToast('Días inválidos', 'error'); return; }
    const newDate = new Date(deuda.fechaVencimiento);
    newDate.setDate(newDate.getDate() + parsed);
    deuda.fechaVencimiento = newDate.toISOString();
    cerrarModal('modalExtenderDeuda');
    guardarDatos();
    renderizarDeudas();
    showToast(`Plazo extendido ${parsed} días`);
}

// ==================== DEUDA MANUAL ====================
function abrirModalDeudaManual() {
    document.getElementById('formDeudaManual').reset();
    document.getElementById('deudaManualAcreedorWrap').style.display = 'none';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 7);
    document.getElementById('deudaManualFecha').value = tomorrow.toISOString().split('T')[0];
    const select = document.getElementById('deudaManualClienteSelect');
    select.innerHTML = '<option value="">— Seleccionar cliente existente —</option><option value="__nuevo__">+ Agregar nuevo nombre...</option>';
    clientes.forEach(c => {
        select.innerHTML += `<option value="${c.id}">${escHtml(c.nombre)}${c.telefono ? ' (' + escHtml(c.telefono) + ')' : ''}</option>`;
    });
    abrirModal('modalDeudaManual');
}

function seleccionarClienteDeuda() {
    const val = document.getElementById('deudaManualClienteSelect').value;
    const wrap = document.getElementById('deudaManualAcreedorWrap');
    if (val === '__nuevo__') {
        wrap.style.display = '';
        document.getElementById('deudaManualAcreedor').required = true;
        document.getElementById('deudaManualAcreedor').value = '';
    } else {
        wrap.style.display = 'none';
        document.getElementById('deudaManualAcreedor').required = false;
    }
}

function guardarDeudaManual(e) {
    e.preventDefault();
    const selectVal = document.getElementById('deudaManualClienteSelect').value;
    let clienteNombre = '';
    let clienteId = null;

    if (selectVal === '__nuevo__') {
        clienteNombre = document.getElementById('deudaManualAcreedor').value.trim();
        if (!clienteNombre) { showToast('Ingresa el nombre del acreedor', 'error'); return; }
    } else if (selectVal) {
        const c = clientes.find(x => x.id === selectVal);
        if (c) { clienteNombre = c.nombre; clienteId = c.id; }
    } else {
        showToast('Selecciona un cliente o agrega uno nuevo', 'error'); return;
    }

    const monto = parseFloat(document.getElementById('deudaManualMonto').value);
    const fechaLimite = document.getElementById('deudaManualFecha').value;
    const descripcion = document.getElementById('deudaManualDescripcion').value.trim();
    const notas = document.getElementById('deudaManualNotas').value.trim();

    if (isNaN(monto) || monto <= 0 || !fechaLimite || !descripcion) {
        showToast('Completa todos los campos obligatorios', 'error');
        return;
    }

    deudas.push({
        id: generateId(),
        cliente: clienteNombre,
        clienteId: clienteId,
        total: monto,
        pagado: 0,
        ventaId: null,
        fecha: new Date().toISOString(),
        fechaVencimiento: new Date(fechaLimite).toISOString(),
        estado: 'pendiente',
        notas: descripcion + (notas ? ` - ${notas}` : '')
    });

    saveData('deudas', deudas);
    cerrarModal('modalDeudaManual');
    renderizarDeudas();
    verificarNotificaciones();
    showToast(`Deuda registrada: ${formatCurrency(monto)} — ${clienteNombre}`);
}

// ==================== NOTIFICATIONS ====================
function verificarNotificaciones() {
    const notifs = [];
    const today = new Date();

    // Overdue debts
    const overdue = deudas.filter(d => d.estado !== 'pagado' && new Date(d.fechaVencimiento) < today);
    overdue.forEach(d => notifs.push({ type: 'danger', icon: 'fa-skull-crossbones', message: `Deuda vencida: ${d.cliente} - ${formatCurrency(d.total - d.pagado)} pendiente` }));

    // Low stock
    const lowStock = productos.filter(p => p.cantidad > 0 && p.cantidad <= (p.stockMinimo || 5));
    if (lowStock.length > 0) notifs.push({ type: 'warning', icon: 'fa-exclamation-triangle', message: `${lowStock.length} producto(s) con stock bajo` });

    // Empty stock
    const emptyStock = productos.filter(p => p.cantidad === 0);
    if (emptyStock.length > 0) notifs.push({ type: 'danger', icon: 'fa-times-circle', message: `${emptyStock.length} producto(s) agotados` });

    // Pending reservations
    const pendingReservas = reservas.filter(r => r.estado === 'pendiente');
    if (pendingReservas.length > 0) notifs.push({ type: 'info', icon: 'fa-calendar-check', message: `${pendingReservas.length} reserva(s) pendiente(s) por revisar` });

    // Push notifications for critical alerts
    if (overdue.length > 0) enviarNotificacionPush('Deudas Vencidas', `${overdue.length} deuda(s) vencida(s)`);
    if (emptyStock.length > 0) enviarNotificacionPush('Sin Stock', `${emptyStock.length} producto(s) agotados`);

    const badge = document.getElementById('notifBadge');
    const list = document.getElementById('notifList');
    if (notifs.length > 0) {
        badge.style.display = 'flex';
        badge.textContent = notifs.length;
    } else {
        badge.style.display = 'none';
    }

    if (notifs.length === 0) {
        list.innerHTML = '<p style="text-align:center; color:var(--text-secondary); padding:16px;">Sin notificaciones</p>';
    } else {
        list.innerHTML = notifs.map(n => `
            <div class="notif-item notif-${n.type}">
                <i class="fas ${n.icon}"></i>
                <span>${n.message}</span>
            </div>
        `).join('');
    }
}

// ==================== HISTORY ====================
function renderizarHistorial() {
    const container = document.getElementById('historyList');
    const dateFilter = document.getElementById('filtroFecha').value;
    const typeFilter = document.getElementById('filtroTipoVenta').value;
    const clientFilter = document.getElementById('filtroClienteVenta').value;

    const clientSel = document.getElementById('filtroClienteVenta');
    if (clientSel && clientSel.options.length <= 1) {
        clientSel.innerHTML = '<option value="todos">Todos los clientes</option>' + clientes.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    }

    let filtered = [...ventas].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    if (dateFilter) {
        filtered = filtered.filter(v => v.fecha.substring(0, 10) === dateFilter);
    }
    if (typeFilter !== 'todas') {
        filtered = filtered.filter(v => v.tipo === typeFilter);
    }
    if (clientFilter !== 'todos') {
        filtered = filtered.filter(v => v.clienteId === clientFilter);
    }

    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state" id="emptyHistorial"><i class="fas fa-clock-rotate-left"></i><h3>No hay ventas registradas</h3><p>Las ventas aparecerán aquí</p></div>`;
    } else {
        container.innerHTML = filtered.map(v => `
            <div class="history-item">
                <div class="history-header">
                    <span class="history-date">${new Date(v.fecha).toLocaleString('es-ES')}</span>
                    <span class="history-type ${v.tipo}">${v.tipo === 'credito' ? 'Crédito' : 'Contado'}</span>
                </div>
                <div class="history-products">
                    ${v.productos.map(p => `<span>${escHtml(p.nombre)} x${p.cantidad}</span>`).join(', ')}
                </div>
                ${v.notas ? `<div style="font-size:0.78rem; color:var(--text-muted); margin:4px 0;"><i class="fas fa-sticky-note"></i> ${escHtml(v.notas)}</div>` : ''}
                <div class="history-footer">
                    <span class="history-total">${formatCurrency(v.total)}</span>
                    ${v.clienteNombre ? `<span class="history-vendedor"><i class="fas fa-user"></i> ${escHtml(v.clienteNombre)}</span>` : ''}
                    <span class="history-vendedor"><i class="fas fa-user-tie"></i> ${escHtml(v.vendedor || 'N/A')}</span>
                    <button class="btn btn-secondary btn-sm" onclick="abrirModalDevolucion('${v.id}')" title="Devolución" style="padding:3px 8px; font-size:0.72rem;"><i class="fas fa-rotate-left"></i></button>
                </div>
            </div>
        `).join('');
    }
}

// ==================== DASHBOARD ====================
function renderizarDashboard() {
    const today = new Date().toISOString().substring(0, 10);
    const todaySales = ventas.filter(v => v.fecha.substring(0, 10) === today);
    const todayTotal = todaySales.reduce((s, v) => s + v.total, 0);
    const lowStockCount = productos.filter(p => p.cantidad <= (p.stockMinimo || 5) && p.cantidad > 0).length;
    const outOfStockCount = productos.filter(p => p.cantidad === 0).length;
    const pendingDebtTotal = deudas.filter(d => d.estado !== 'pagado').reduce((s, d) => s + (d.total - d.pagado), 0);

    document.getElementById('dashVentasHoy').textContent = formatCurrency(todayTotal);
    document.getElementById('dashProductos').textContent = productos.length;
    document.getElementById('dashStockBajo').textContent = lowStockCount;
    document.getElementById('dashDeudasPend').textContent = formatCurrency(pendingDebtTotal);

    renderDashboardAlertBanner();
    renderChartVentasSemana();
    renderChartTopProductos();
    renderChartTipoVenta();
    renderChartIngresosMes();
}

function renderDashboardAlertBanner() {
    const el = document.getElementById('dashAlertBanner');
    if (!el) return;
    const alerts = [];
    const lowStock = productos.filter(p => p.cantidad > 0 && p.cantidad <= (p.stockMinimo || 5));
    const outOfStock = productos.filter(p => p.cantidad === 0);
    const overdueDebts = deudas.filter(d => d.estado !== 'pagado' && new Date(d.fechaVencimiento) < new Date());

    if (outOfStock.length > 0) {
        alerts.push(`<div class="dash-alert dash-alert-danger"><i class="fas fa-times-circle"></i><div><strong>${outOfStock.length} producto(s) agotados</strong><small>${outOfStock.slice(0, 3).map(p => escHtml(p.nombre)).join(', ')}${outOfStock.length > 3 ? ' y más...' : ''}</small></div></div>`);
    }
    if (lowStock.length > 0) {
        alerts.push(`<div class="dash-alert dash-alert-warning"><i class="fas fa-exclamation-triangle"></i><div><strong>${lowStock.length} producto(s) con stock bajo</strong><small>${lowStock.slice(0, 3).map(p => `${escHtml(p.nombre)} (${p.cantidad})`).join(', ')}${lowStock.length > 3 ? ' y más...' : ''}</small></div></div>`);
    }
    if (overdueDebts.length > 0) {
        alerts.push(`<div class="dash-alert dash-alert-danger"><i class="fas fa-hand-holding-dollar"></i><div><strong>${overdueDebts.length} deuda(s) vencida(s)</strong><small>${formatCurrency(overdueDebts.reduce((s, d) => s + (d.total - d.pagado), 0))} pendiente</small></div></div>`);
    }

    if (alerts.length === 0) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.innerHTML = alerts.join('');
}

function destroyChart(name) {
    if (chartInstances[name]) { chartInstances[name].destroy(); chartInstances[name] = null; }
}

function renderChartVentasSemana() {
    destroyChart('ventasSemana');
    const canvas = document.getElementById('chartVentasSemana');
    if (!canvas) return;
    const labels = [];
    const data = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().substring(0, 10);
        labels.push(d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }));
        data.push(ventas.filter(v => v.fecha.substring(0, 10) === dateStr).reduce((s, v) => s + v.total, 0));
    }
    chartInstances.ventasSemana = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Ventas ($)',
                data,
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99,102,241,0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#6366f1'
            }]
        },
        options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
}

function renderChartTopProductos() {
    destroyChart('topProductos');
    const canvas = document.getElementById('chartTopProductos');
    if (!canvas) return;
    const productSales = {};
    ventas.forEach(v => v.productos.forEach(p => {
        productSales[p.nombre] = (productSales[p.nombre] || 0) + p.cantidad;
    }));
    const sorted = Object.entries(productSales).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const labels = sorted.map(s => s[0]);
    const data = sorted.map(s => s[1]);
    const colors = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4'];
    chartInstances.topProductos = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [{ label: 'Unidades vendidas', data, backgroundColor: colors.slice(0, data.length), borderRadius: 6 }]
        },
        options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
}

function renderChartTipoVenta() {
    destroyChart('tipoVenta');
    const canvas = document.getElementById('chartTipoVenta');
    if (!canvas) return;
    const cash = ventas.filter(v => v.tipo === 'contado').length;
    const credit = ventas.filter(v => v.tipo === 'credito').length;
    chartInstances.tipoVenta = new Chart(canvas, {
        type: 'pie',
        data: {
            labels: ['Contado', 'Crédito'],
            datasets: [{ data: [cash, credit], backgroundColor: ['#22c55e', '#f59e0b'], borderWidth: 2 }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
}

function renderChartIngresosMes() {
    destroyChart('ingresosMes');
    const canvas = document.getElementById('chartIngresosMes');
    if (!canvas) return;
    const labels = [];
    const data = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const month = d.getMonth();
        const year = d.getFullYear();
        labels.push(d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }));
        data.push(ventas.filter(v => {
            const vd = new Date(v.fecha);
            return vd.getMonth() === month && vd.getFullYear() === year;
        }).reduce((s, v) => s + v.total, 0));
    }
    chartInstances.ingresosMes = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Ingresos ($)',
                data,
                borderColor: '#22c55e',
                backgroundColor: 'rgba(34,197,94,0.15)',
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#22c55e'
            }]
        },
        options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
}

// ==================== REPORTS / EXPORT ====================
function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function exportarInventarioCSV() {
    if (productos.length === 0) { showToast('No hay productos para exportar', 'warning'); return; }
    const headers = ['Nombre', 'Precio', 'Costo', 'Cantidad', 'Stock Mínimo', 'Categoría', 'Descripción'];
    const rows = productos.map(p => [p.nombre, p.precio, p.costo || 0, p.cantidad, p.stockMinimo || 5, p.categoria || 'General', p.descripcion || ''].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    downloadFile('inventario_moises_proyecto.csv', csv, 'text/csv');
    showToast('Inventario exportado');
}

function exportarVentasCSV() {
    if (ventas.length === 0) { showToast('No hay ventas para exportar', 'warning'); return; }
    const headers = ['Fecha', 'Tipo', 'Productos', 'Total', 'Vendedor'];
    const rows = ventas.map(v => [
        new Date(v.fecha).toLocaleString('es-ES'),
        v.tipo,
        v.productos.map(p => `${p.nombre}x${p.cantidad}`).join('; '),
        v.total,
        v.vendedor || 'N/A'
    ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    downloadFile('ventas_moises_proyecto.csv', csv, 'text/csv');
    showToast('Ventas exportadas');
}

function exportarDeudasCSV() {
    if (deudas.length === 0) { showToast('No hay deudas para exportar', 'warning'); return; }
    const headers = ['Cliente', 'Total', 'Pagado', 'Pendiente', 'Estado', 'Fecha', 'Vencimiento'];
    const rows = deudas.map(d => [
        d.cliente, d.total, d.pagado, d.total - d.pagado, d.estado,
        new Date(d.fecha).toLocaleDateString('es-ES'),
        new Date(d.fechaVencimiento).toLocaleDateString('es-ES')
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    downloadFile('deudas_moises_proyecto.csv', csv, 'text/csv');
    showToast('Deudas exportadas');
}

function exportarReservasCSV() {
    if (reservas.length === 0) { showToast('No hay reservas para exportar', 'warning'); return; }
    const headers = ['Producto', 'Cantidad', 'Total', 'Cliente', 'Teléfono', 'Email', 'Notas', 'Estado', 'Fecha', 'Vendedor'];
    const rows = reservas.map(r => [
        r.productoNombre, r.cantidad, r.total, r.clienteNombre, r.clienteTelefono || '', r.clienteEmail || '', r.notas || '', r.estado, new Date(r.fecha).toLocaleString('es-ES'), r.usuarioNombre || 'N/A'
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    downloadFile('reservas_moises_proyecto.csv', csv, 'text/csv');
    showToast('Reservas exportadas');
}

function exportarTodoJSON() {
    const favoritos = JSON.parse(localStorage.getItem('mp_favoritos') || '[]');
    const backup = { productos, combos, ventas, deudas, categorias, usuarios, clientes, gastos, cajas, devoluciones, ajustesInventario, historialPrecios, reservas, favoritos, exportDate: new Date().toISOString() };
    const json = JSON.stringify(backup, null, 2);
    downloadFile(`backup_moises_proyecto_${new Date().toISOString().substring(0, 10)}.json`, json, 'application/json');
    showToast('Backup completo exportado');
}

function importarJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (data.productos) productos = data.productos;
            if (data.combos) combos = data.combos;
            if (data.ventas) ventas = data.ventas;
            if (data.deudas) deudas = data.deudas;
            if (data.categorias) categorias = data.categorias;
            if (data.usuarios) usuarios = data.usuarios;
            if (data.clientes) clientes = data.clientes;
            if (data.gastos) gastos = data.gastos;
            if (data.cajas) cajas = data.cajas;
            if (data.devoluciones) devoluciones = data.devoluciones;
            if (data.ajustesInventario) ajustesInventario = data.ajustesInventario;
            if (data.historialPrecios) historialPrecios = data.historialPrecios;
            if (data.reservas) reservas = data.reservas;
            if (data.favoritos) localStorage.setItem('mp_favoritos', JSON.stringify(data.favoritos));
            guardarDatos();
            showToast('Datos importados correctamente');
            renderizarDashboard();
        } catch (err) {
            showToast('Error al importar el archivo', 'error');
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function borrarTodo() {
    if (!confirm('¿Estás seguro de que quieres borrar TODOS los datos? Esta acción no se puede deshacer.')) return;
    if (!confirm('ÚLTIMA ADVERTENCIA: Se eliminarán todos los productos, ventas, deudas y datos. ¿Continuar?')) return;
    productos = [];
    combos = [];
    ventas = [];
    deudas = [];
    categorias = ['General'];
    clientes = [];
    gastos = [];
    cajas = [];
    cajaActual = null;
    devoluciones = [];
    ajustesInventario = [];
    historialPrecios = [];
    reservas = [];
    localStorage.removeItem('mp_productos');
    localStorage.removeItem('mp_combos');
    localStorage.removeItem('mp_ventas');
    localStorage.removeItem('mp_deudas');
    localStorage.removeItem('mp_categorias');
    localStorage.removeItem('mp_clientes');
    localStorage.removeItem('mp_gastos');
    localStorage.removeItem('mp_cajas');
    localStorage.removeItem('mp_cajaActual');
    localStorage.removeItem('mp_devoluciones');
    localStorage.removeItem('mp_ajustesInventario');
    localStorage.removeItem('mp_historialPrecios');
    localStorage.removeItem('mp_reservas');
    localStorage.removeItem('mp_favoritos');
    localStorage.removeItem('mp_usuarioActual');
    currentUser = null;
    showToast('Todos los datos han sido eliminados', 'warning');
    renderizarDashboard();
}

// ==================== CALCULATOR ====================
function calcInput(val) {
    calcExpression += val;
    document.getElementById('calcResult').textContent = calcExpression;
    document.getElementById('calcHistory').textContent = calcExpression;
}

function calcClear() {
    calcExpression = '';
    document.getElementById('calcResult').textContent = '0';
    document.getElementById('calcHistory').textContent = '';
}

function calcBackspace() {
    calcExpression = calcExpression.slice(0, -1);
    document.getElementById('calcResult').textContent = calcExpression || '0';
}

function calcEquals() {
    try {
        const result = Function(`"use strict"; return (${calcExpression})`)();
        if (isNaN(result) || !isFinite(result)) throw new Error('Invalid');
        document.getElementById('calcHistory').textContent = calcExpression + ' =';
        document.getElementById('calcResult').textContent = parseFloat(result.toFixed(10));
        calcExpression = String(parseFloat(result.toFixed(10)));
    } catch (e) {
        document.getElementById('calcResult').textContent = 'Error';
        calcExpression = '';
    }
}

// ==================== VOICE SEARCH ====================
let recognition = null;
function startVoiceSearch(inputId, callback) {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showToast('Tu navegador no soporta búsqueda por voz', 'error');
        return;
    }
    if (recognition) { recognition.abort(); recognition = null; }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRec();
    recognition.lang = 'es-ES';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    const input = document.getElementById(inputId);
    const btn = input.parentElement.querySelector('.btn-voice');
    if (btn) btn.classList.add('recording');
    showToast('Escuchando... habla ahora', 'info');
    recognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;
        input.value = transcript;
        if (callback) callback();
        showToast('Búsqueda: "' + transcript + '"', 'success');
    };
    recognition.onerror = function(e) {
        if (e.error !== 'aborted') showToast('Error de voz: ' + e.error, 'error');
    };
    recognition.onend = function() {
        if (btn) btn.classList.remove('recording');
        recognition = null;
    };
    recognition.start();
}

// ==================== WHATSAPP TICKET ====================
function enviarWhatsApp() {
    const venta = window._lastTicketVenta;
    if (!venta) { showToast('No hay ticket para enviar', 'error'); return; }
    const fecha = new Date(venta.fecha).toLocaleString('es-ES');
    let lines = ['*MS ZENOVA*', 'Sistema de Gestión de Inventario', '', fecha];
    lines.push('Tipo: ' + (venta.tipo === 'credito' ? 'Crédito' : 'Contado'));
    lines.push('Vendedor: ' + venta.vendedor);
    lines.push('');
    venta.productos.forEach(p => {
        lines.push(p.nombre + ' x' + p.cantidad + ' — ' + formatCurrency(p.subtotal));
    });
    lines.push('');
    lines.push('*TOTAL: ' + formatCurrency(venta.total) + '*');
    lines.push('');
    lines.push('¡Gracias por su compra!');
    const text = encodeURIComponent(lines.join('\n'));
    window.open('https://wa.me/?text=' + text, '_blank');
}

// ==================== SOUND ALERTS ====================
let soundEnabled = localStorage.getItem('mp_soundEnabled') !== 'false';
function toggleSound() {
    soundEnabled = !soundEnabled;
    localStorage.setItem('mp_soundEnabled', soundEnabled);
    const icon = document.querySelector('#soundToggle i');
    if (icon) icon.className = soundEnabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    showToast(soundEnabled ? 'Sonido activado' : 'Sonido desactivado', 'info');
}
let _audioCtx = null;
function getAudioCtx() {
    if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (_audioCtx.state === 'suspended') _audioCtx.resume();
    return _audioCtx;
}
function playSound(type) {
    if (!soundEnabled) return;
    try {
        const ctx = getAudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.value = 0.15;
        if (type === 'sale') {
            osc.frequency.value = 523; osc.type = 'sine';
            osc.start(); osc.frequency.setValueAtTime(659, ctx.currentTime + 0.1);
            osc.frequency.setValueAtTime(784, ctx.currentTime + 0.2);
            osc.stop(ctx.currentTime + 0.35);
        } else if (type === 'alert') {
            osc.frequency.value = 440; osc.type = 'square';
            gain.gain.value = 0.08;
            osc.start();
            osc.frequency.setValueAtTime(350, ctx.currentTime + 0.15);
            osc.frequency.setValueAtTime(440, ctx.currentTime + 0.3);
            osc.frequency.setValueAtTime(350, ctx.currentTime + 0.45);
            osc.stop(ctx.currentTime + 0.6);
        } else if (type === 'error') {
            osc.frequency.value = 200; osc.type = 'sawtooth';
            gain.gain.value = 0.08;
            osc.start(); osc.stop(ctx.currentTime + 0.3);
        } else {
            osc.frequency.value = 440; osc.type = 'sine';
            osc.start(); osc.stop(ctx.currentTime + 0.15);
        }
    } catch(e) {}
}
function checkStockAlerts() {
    const lowStock = productos.filter(p => p.cantidad > 0 && p.cantidad <= (p.stockMinimo || 5));
    const outOfStock = productos.filter(p => p.cantidad === 0);
    if (lowStock.length > 0) {
        playSound('alert');
    }
    if (outOfStock.length > 0) {
        setTimeout(() => playSound('error'), 1000);
    }
    return { lowStock, outOfStock };
}

// ==================== PARTICLES ANIMATION ====================
function initParticles() {
    const canvas = document.getElementById('particlesCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let particles = [];
    let animId = null;
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);
    class Particle {
        constructor() { this.reset(); }
        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 3 + 1;
            this.speedX = (Math.random() - 0.5) * 1.2;
            this.speedY = (Math.random() - 0.5) * 1.2;
            this.opacity = Math.random() * 0.5 + 0.2;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
            if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,255,255,${this.opacity})`;
            ctx.fill();
        }
    }
    for (let i = 0; i < 80; i++) particles.push(new Particle());
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => { p.update(); p.draw(); });
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(255,255,255,${0.15 * (1 - dist / 120)})`;
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }
        animId = requestAnimationFrame(animate);
    }
    animate();
    canvas._stopParticles = function() { if (animId) cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
}

// ==================== INIT SOUND TOGGLE STATE ====================
document.addEventListener('DOMContentLoaded', () => {
    const icon = document.querySelector('#soundToggle i');
    if (icon) icon.className = soundEnabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    initParticles();
    initKiosco();
    initOfflineMode();

    window.addEventListener('scroll', () => {
        const btn = document.getElementById('scrollTopBtn');
        if (btn) btn.style.display = window.scrollY > 400 ? 'flex' : 'none';
    });
});

// ==================== CLIENTES ====================
function abrirModalCliente(id = null) {
    document.getElementById('formCliente').reset();
    document.getElementById('clienteId').value = '';
    if (id) {
        const c = clientes.find(x => x.id === id);
        if (c) {
            document.getElementById('modalClienteTitle').innerHTML = '<i class="fas fa-address-book"></i> Editar Cliente';
            document.getElementById('clienteId').value = c.id;
            document.getElementById('clienteNombre').value = c.nombre;
            document.getElementById('clienteTelefono').value = c.telefono || '';
            document.getElementById('clienteEmail').value = c.email || '';
            document.getElementById('clienteDireccion').value = c.direccion || '';
            document.getElementById('clienteNotas').value = c.notas || '';
        }
    } else {
        document.getElementById('modalClienteTitle').innerHTML = '<i class="fas fa-address-book"></i> Agregar Cliente';
    }
    abrirModal('modalCliente');
}

function guardarCliente(e) {
    e.preventDefault();
    const id = document.getElementById('clienteId').value;
    const data = {
        id: id || Date.now().toString(),
        nombre: document.getElementById('clienteNombre').value.trim(),
        telefono: document.getElementById('clienteTelefono').value.trim(),
        email: document.getElementById('clienteEmail').value.trim(),
        direccion: document.getElementById('clienteDireccion').value.trim(),
        notas: document.getElementById('clienteNotas').value.trim()
    };
    if (id) { const idx = clientes.findIndex(x => x.id === id); if (idx >= 0) clientes[idx] = { ...clientes[idx], ...data }; }
    else clientes.push(data);
    saveData('clientes', clientes);
    cerrarModal('modalCliente');
    renderizarClientes();
    populateClientSelect();
    showToast(id ? 'Cliente actualizado' : 'Cliente agregado', 'success');
}

function eliminarCliente(id) {
    if (!confirm('¿Eliminar este cliente?')) return;
    clientes = clientes.filter(x => x.id !== id);
    saveData('clientes', clientes);
    renderizarClientes();
    populateClientSelect();
    showToast('Cliente eliminado', 'success');
}

function renderizarClientes() {
    const grid = document.getElementById('clientesGrid');
    if (!grid) return;
    if (clientes.length === 0) {
        grid.innerHTML = '<div class="empty-state"><i class="fas fa-address-book"></i><h3>No hay clientes</h3><p>Registra clientes para mejor seguimiento</p></div>';
        return;
    }
    grid.innerHTML = clientes.map(c => {
        const ventasCliente = ventas.filter(v => v.clienteId === c.id);
        const totalComprado = ventasCliente.reduce((s, v) => s + v.total, 0);
        const deudasPendientes = deudas.filter(d => d.clienteId === c.id && d.estado !== 'pagado').reduce((s, d) => s + (d.total - d.pagado), 0);
        return `
        <div class="provider-card">
            <h4><i class="fas fa-user" style="color:var(--primary);"></i> ${escHtml(c.nombre)}</h4>
            ${c.telefono ? `<p><i class="fas fa-phone"></i> ${escHtml(c.telefono)}</p>` : ''}
            ${c.email ? `<p><i class="fas fa-envelope"></i> ${escHtml(c.email)}</p>` : ''}
            ${c.direccion ? `<p><i class="fas fa-location-dot"></i> ${escHtml(c.direccion)}</p>` : ''}
            <div style="margin-top:12px; padding-top:12px; border-top:1px solid var(--border); display:flex; gap:16px; font-size:0.8rem;">
                <span style="color:var(--text-muted);"><i class="fas fa-shopping-bag"></i> ${ventasCliente.length} venta(s) · ${formatCurrency(totalComprado)}</span>
                ${deudasPendientes > 0 ? `<span style="color:var(--danger);"><i class="fas fa-hand-holding-dollar"></i> ${formatCurrency(deudasPendientes)} pendiente</span>` : ''}
            </div>
            <div class="provider-actions">
                <button class="btn btn-primary btn-sm" onclick="verDetalleCliente('${c.id}')"><i class="fas fa-eye"></i> Ver</button>
                <button class="btn btn-secondary btn-sm" onclick="abrirModalCliente('${c.id}')"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-sm" onclick="eliminarCliente('${c.id}')"><i class="fas fa-trash"></i></button>
            </div>
        </div>`;
    }).join('');
}

function verDetalleCliente(id) {
    const cliente = clientes.find(c => c.id === id);
    if (!cliente) return;
    const ventasCliente = ventas.filter(v => v.clienteId === id).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    const deudasCliente = deudas.filter(d => d.clienteId === id).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    const totalComprado = ventasCliente.reduce((s, v) => s + v.total, 0);
    const totalPendiente = deudasCliente.filter(d => d.estado !== 'pagado').reduce((s, d) => s + (d.total - d.pagado), 0);
    const totalPagado = deudasCliente.reduce((s, d) => s + d.pagado, 0);

    document.getElementById('detalleClienteTitle').innerHTML = `<i class="fas fa-user"></i> ${escHtml(cliente.nombre)}`;
    let html = `
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; margin-bottom:20px;">
            <div style="text-align:center; padding:14px; background:var(--gray-50); border-radius:var(--radius-sm); border:1px solid var(--border);">
                <div style="font-size:1.3rem; font-weight:800; color:var(--primary);">${ventasCliente.length}</div>
                <div style="font-size:0.78rem; color:var(--text-muted);">Ventas</div>
            </div>
            <div style="text-align:center; padding:14px; background:var(--gray-50); border-radius:var(--radius-sm); border:1px solid var(--border);">
                <div style="font-size:1.3rem; font-weight:800; color:var(--success);">${formatCurrency(totalComprado)}</div>
                <div style="font-size:0.78rem; color:var(--text-muted);">Total comprado</div>
            </div>
            <div style="text-align:center; padding:14px; background:var(--gray-50); border-radius:var(--radius-sm); border:1px solid var(--border);">
                <div style="font-size:1.3rem; font-weight:800; color:${totalPendiente > 0 ? 'var(--danger)' : 'var(--success)'};">${formatCurrency(totalPendiente)}</div>
                <div style="font-size:0.78rem; color:var(--text-muted);">Pendiente</div>
            </div>
        </div>
        ${cliente.telefono ? `<p style="margin-bottom:6px; font-size:0.85rem;"><i class="fas fa-phone" style="width:18px;"></i> ${escHtml(cliente.telefono)}</p>` : ''}
        ${cliente.email ? `<p style="margin-bottom:6px; font-size:0.85rem;"><i class="fas fa-envelope" style="width:18px;"></i> ${escHtml(cliente.email)}</p>` : ''}
        ${cliente.direccion ? `<p style="margin-bottom:14px; font-size:0.85rem;"><i class="fas fa-location-dot" style="width:18px;"></i> ${escHtml(cliente.direccion)}</p>` : ''}
        ${cliente.notas ? `<p style="margin-bottom:14px; font-size:0.82rem; color:var(--text-muted); font-style:italic;"><i class="fas fa-sticky-note" style="width:18px;"></i> ${escHtml(cliente.notas)}</p>` : ''}
    `;

    if (deudasCliente.length > 0) {
        html += `<h4 style="margin-bottom:10px; font-size:0.95rem;"><i class="fas fa-hand-holding-dollar" style="color:var(--warning);"></i> Deudas</h4>`;
        html += deudasCliente.map(d => `
            <div style="padding:10px; background:${d.estado === 'pagado' ? 'var(--success-light)' : 'var(--gray-50)'}; border-radius:8px; margin-bottom:8px; border:1px solid var(--border); font-size:0.82rem; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>${formatCurrency(d.total)}</strong> · Pagado: ${formatCurrency(d.pagado)}
                    <span style="margin-left:6px; color:${d.estado === 'pagado' ? 'var(--success)' : d.estado === 'vencida' ? 'var(--danger)' : 'var(--warning)'}; font-weight:600;">(${d.estado})</span>
                </div>
                <span style="color:var(--text-muted); font-size:0.75rem;">${new Date(d.fecha).toLocaleDateString('es-ES')}</span>
            </div>
        `).join('');
    }

    if (ventasCliente.length > 0) {
        html += `<h4 style="margin:18px 0 10px; font-size:0.95rem;"><i class="fas fa-shopping-bag" style="color:var(--primary);"></i> Historial de Ventas</h4>`;
        html += ventasCliente.map(v => `
            <div style="padding:10px; background:var(--gray-50); border-radius:8px; margin-bottom:8px; border:1px solid var(--border); font-size:0.82rem; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>${formatCurrency(v.total)}</strong> · ${v.productos.map(p => p.nombre).join(', ')}
                    <span style="margin-left:6px; color:${v.tipo === 'credito' ? 'var(--warning)' : 'var(--success)'}; font-weight:600;">(${v.tipo})</span>
                </div>
                <span style="color:var(--text-muted); font-size:0.75rem;">${new Date(v.fecha).toLocaleDateString('es-ES')}</span>
            </div>
        `).join('');
    }

    if (ventasCliente.length === 0 && deudasCliente.length === 0) {
        html += `<p style="text-align:center; color:var(--text-muted); padding:20px;">Este cliente no tiene ventas ni deudas registradas.</p>`;
    }

    document.getElementById('detalleClienteContent').innerHTML = html;
    abrirModal('modalDetalleCliente');
}

function populateClientSelect() {
    const sel = document.getElementById('ventaCliente');
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = '<option value="">Venta general (sin cliente)</option>' + clientes.map(c => `<option value="${c.id}" ${c.id === current ? 'selected' : ''}>${c.nombre}</option>`).join('');
}

// ==================== GASTOS ====================
function abrirModalGasto(id = null) {
    document.getElementById('formGasto').reset();
    document.getElementById('gastoId').value = '';
    document.getElementById('gastoFecha').value = new Date().toISOString().split('T')[0];
    if (id) {
        const g = gastos.find(x => x.id === id);
        if (g) {
            document.getElementById('gastoId').value = g.id;
            document.getElementById('gastoConcepto').value = g.concepto;
            document.getElementById('gastoMonto').value = g.monto;
            document.getElementById('gastoCategoria').value = g.categoria;
            document.getElementById('gastoFecha').value = g.fecha;
            document.getElementById('gastoNotas').value = g.notas || '';
        }
    }
    abrirModal('modalGasto');
}

function guardarGasto(e) {
    e.preventDefault();
    const id = document.getElementById('gastoId').value;
    const data = {
        id: id || Date.now().toString(),
        concepto: document.getElementById('gastoConcepto').value.trim(),
        monto: parseFloat(document.getElementById('gastoMonto').value),
        categoria: document.getElementById('gastoCategoria').value,
        fecha: document.getElementById('gastoFecha').value || new Date().toISOString().split('T')[0],
        notas: document.getElementById('gastoNotas').value.trim()
    };
    if (id) { const idx = gastos.findIndex(x => x.id === id); if (idx >= 0) gastos[idx] = { ...gastos[idx], ...data }; }
    else gastos.push(data);
    saveData('gastos', gastos);
    cerrarModal('modalGasto');
    renderizarGastos();
    showToast(id ? 'Gasto actualizado' : 'Gasto registrado', 'success');
}

function eliminarGasto(id) {
    if (!confirm('¿Eliminar este gasto?')) return;
    gastos = gastos.filter(x => x.id !== id);
    saveData('gastos', gastos);
    renderizarGastos();
    showToast('Gasto eliminado', 'success');
}

function renderizarGastos() {
    const list = document.getElementById('gastosList');
    if (!list) return;
    const filtro = document.getElementById('filtroCategoriaGasto') ? document.getElementById('filtroCategoriaGasto').value : 'todas';
    const now = new Date();
    const mesActual = now.getMonth();
    const anioActual = now.getFullYear();
    const hoy = now.toISOString().split('T')[0];

    const gastosMes = gastos.filter(g => { const d = new Date(g.fecha); return d.getMonth() === mesActual && d.getFullYear() === anioActual; });
    const gastosHoy = gastos.filter(g => g.fecha === hoy);

    const te = document.getElementById('totalGastosMes');
    const th = document.getElementById('totalGastosHoy');
    if (te) te.textContent = formatCurrency(gastosMes.reduce((s, g) => s + g.monto, 0));
    if (th) th.textContent = formatCurrency(gastosHoy.reduce((s, g) => s + g.monto, 0));

    let filtered = filtro === 'todas' ? [...gastos] : gastos.filter(g => g.categoria === filtro);
    filtered.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    if (filtered.length === 0) {
        list.innerHTML = '<div class="empty-state"><i class="fas fa-money-bill-trend-up"></i><h3>No hay gastos</h3><p>Registra gastos para saber cuánto dinero sale del negocio</p></div>';
        return;
    }
    list.innerHTML = filtered.map(g => `
        <div class="history-item">
            <div class="history-icon credito"><i class="fas fa-arrow-up"></i></div>
            <div class="history-info"><strong>${escHtml(g.concepto)}</strong><small>${escHtml(g.categoria)} · ${g.fecha}${g.notas ? ' · ' + escHtml(g.notas) : ''}</small></div>
            <div style="display:flex; align-items:center; gap:10px;">
                <span class="history-amount" style="color:var(--danger);">-${formatCurrency(g.monto)}</span>
                <button class="btn btn-secondary btn-sm" onclick="abrirModalGasto('${g.id}')" style="padding:4px 8px;"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-sm" onclick="eliminarGasto('${g.id}')" style="padding:4px 8px;"><i class="fas fa-trash"></i></button>
            </div>
        </div>`).join('');
}

function exportarGastosCSV() {
    if (gastos.length === 0) { showToast('No hay gastos para exportar', 'warning'); return; }
    let csv = 'Concepto,Monto,Categoría,Fecha,Notas\n';
    gastos.forEach(g => { csv += `"${(g.concepto||'').replace(/"/g,'""')}",${g.monto},"${(g.categoria||'').replace(/"/g,'""')}","${g.fecha}","${(g.notas||'').replace(/"/g,'""')}"\n`; });
    downloadFile('gastos.csv', csv, 'text/csv');
    showToast('Gastos exportados', 'success');
}

// ==================== CAJA ====================
function abrirCaja() {
    if (cajaActual) { showToast('Ya hay una caja abierta', 'warning'); return; }
    document.getElementById('formAbrirCaja').reset();
    abrirModal('modalAbrirCaja');
}

function confirmarAbrirCaja(e) {
    e.preventDefault();
    const fondo = parseFloat(document.getElementById('cajaFondoInicial').value);
    cajaActual = {
        id: Date.now().toString(),
        fechaApertura: new Date().toISOString(),
        fondo: fondo,
        estado: 'abierta'
    };
    localStorage.setItem('mp_cajaActual', JSON.stringify(cajaActual));
    cerrarModal('modalAbrirCaja');
    updateCajaUI();
    showToast(`Caja abierta con fondo de ${formatCurrency(fondo)}`, 'success');
}

function cerrarCaja() {
    if (!cajaActual) return;
    if (!confirm('¿Cerrar caja del día?')) return;
    const hoy = new Date().toISOString().split('T')[0];
    const ventasHoy = ventas.filter(v => v.fecha.split('T')[0] === hoy);
    const gastosHoy = gastos.filter(g => g.fecha === hoy);
    const totalVentas = ventasHoy.reduce((s, v) => s + v.total, 0);
    const totalGastosHoy = gastosHoy.reduce((s, g) => s + g.monto, 0);
    const efectivoEsperado = cajaActual.fondo + totalVentas - totalGastosHoy;

    cajaActual.fechaCierre = new Date().toISOString();
    cajaActual.totalVentas = totalVentas;
    cajaActual.totalGastos = totalGastosHoy;
    cajaActual.efectivoEsperado = efectivoEsperado;
    cajaActual.estado = 'cerrada';

    cajas.push(cajaActual);
    saveData('cajas', cajas);
    cajaActual = null;
    localStorage.removeItem('mp_cajaActual');
    updateCajaUI();
    showToast(`Caja cerrada. Debería haber: ${formatCurrency(efectivoEsperado)}`, 'success');
}

function updateCajaUI() {
    const btnAbrir = document.getElementById('btnAbrirCaja');
    const btnCerrar = document.getElementById('btnCerrarCaja');
    if (cajaActual) {
        if (btnAbrir) btnAbrir.style.display = 'none';
        if (btnCerrar) btnCerrar.style.display = 'inline-flex';

        const hoy = new Date().toISOString().split('T')[0];
        const ventasHoy = ventas.filter(v => v.fecha.split('T')[0] === hoy);
        const gastosHoy = gastos.filter(g => g.fecha === hoy);
        const totalVentas = ventasHoy.reduce((s, v) => s + v.total, 0);
        const totalGastosHoy = gastosHoy.reduce((s, g) => s + g.monto, 0);

        const sf = document.getElementById('cajaFondo');
        const si = document.getElementById('cajaIngresos');
        const se = document.getElementById('cajaEgresos');
        const ss = document.getElementById('cajaEsperado');
        if (sf) sf.textContent = formatCurrency(cajaActual.fondo);
        if (si) si.textContent = formatCurrency(totalVentas);
        if (se) se.textContent = formatCurrency(totalGastosHoy);
        if (ss) ss.textContent = formatCurrency(cajaActual.fondo + totalVentas - totalGastosHoy);
    } else {
        if (btnAbrir) btnAbrir.style.display = 'inline-flex';
        if (btnCerrar) btnCerrar.style.display = 'none';
        const sf = document.getElementById('cajaFondo');
        const si = document.getElementById('cajaIngresos');
        const se = document.getElementById('cajaEgresos');
        const ss = document.getElementById('cajaEsperado');
        if (sf) sf.textContent = '$0';
        if (si) si.textContent = '$0';
        if (se) se.textContent = '$0';
        if (ss) ss.textContent = '$0';
    }
}

function renderizarCaja() {
    updateCajaUI();
}

// ==================== GANANCIAS / REPORTES ====================
function renderizarGanancias() {
    const now = new Date();
    const mesActual = now.getMonth();
    const anioActual = now.getFullYear();
    const ventasMes = ventas.filter(v => { const d = new Date(v.fecha); return d.getMonth() === mesActual && d.getFullYear() === anioActual; });
    const gastosMes = gastos.filter(g => { const d = new Date(g.fecha); return d.getMonth() === mesActual && d.getFullYear() === anioActual; });

    const ingresos = ventasMes.reduce((s, v) => s + v.total, 0);
    const costosProductos = ventasMes.reduce((s, v) => {
        return s + v.productos.reduce((ss, p) => {
            const prod = productos.find(x => x.id === p.id);
            return ss + ((prod ? prod.costo : 0) * p.cantidad);
        }, 0);
    }, 0);
    const gastosTotal = gastosMes.reduce((s, g) => s + g.monto, 0);
    const ganancia = ingresos - costosProductos - gastosTotal;

    const ge = document.getElementById('gananciaTotal');
    const it = document.getElementById('ingresoTotal');
    const ct = document.getElementById('costoTotal');
    if (ge) { ge.textContent = formatCurrency(ganancia); ge.style.color = ganancia >= 0 ? 'var(--success)' : 'var(--danger)'; }
    if (it) it.textContent = formatCurrency(ingresos);
    if (ct) ct.textContent = formatCurrency(costosProductos + gastosTotal);
}

// ==================== IMPORTAR CSV ====================
function importarProductosCSV(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
        const lines = ev.target.result.split('\n').filter(l => l.trim());
        if (lines.length < 2) { showToast('El CSV está vacío o no tiene datos', 'error'); return; }
        const header = lines[0].toLowerCase();
        let count = 0;
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
            if (cols.length < 2) continue;
            const nombre = cols[0] || 'Producto sin nombre';
            const precio = parseFloat(cols[1]) || 0;
            const cantidad = parseInt(cols[2]) || 0;
            const categoria = cols[3] || 'General';
            const costo = parseFloat(cols[4]) || 0;
            productos.push({
                id: Date.now().toString() + i,
                nombre, precio, cantidad, categoria, costo,
                descripcion: '', imagen: '', stockMinimo: 5
            });
            count++;
        }
        saveData('productos', productos);
        showToast(`${count} productos importados desde CSV`, 'success');
        renderizarInventario();
    };
    reader.readAsText(file);
    e.target.value = '';
}

// ==================== KIOSCO MODE ====================
function toggleKiosco() {
    const isKiosco = document.getElementById('kioscoSwitch').checked;
    localStorage.setItem('mp_kiosco', isKiosco);
    if (isKiosco) {
        document.querySelectorAll('.nav-link').forEach(l => {
            const sec = l.getAttribute('data-section');
            if (sec !== 'ventas') l.closest('li').style.display = 'none';
        });
        document.querySelectorAll('.nav-separator').forEach(s => s.style.display = 'none');
        document.querySelector('[data-section="ventas"]').click();
        document.querySelector('.sidebar-footer').style.display = 'none';
        document.querySelector('.topbar').style.display = 'none';
        showToast('Modo Kiosco activado: solo punto de venta', 'info');
    } else {
        document.querySelectorAll('.nav-link').forEach(l => { l.closest('li').style.display = ''; });
        document.querySelectorAll('.nav-separator').forEach(s => { s.style.display = ''; });
        document.querySelector('.sidebar-footer').style.display = '';
        const topbar = document.querySelector('.topbar');
        if (topbar) topbar.style.display = '';
        showToast('Modo Kiosco desactivado', 'info');
    }
}

function initKiosco() {
    try {
        const isKiosco = localStorage.getItem('mp_kiosco') === 'true';
        const sw = document.getElementById('kioscoSwitch');
        if (sw) sw.checked = isKiosco;
        if (isKiosco) toggleKiosco();
    } catch(e) {}
}

// ==================== STOCK ADJUSTMENT (13) ====================
function abrirModalAjusteStock(id) {
    const prod = productos.find(p => p.id === id);
    if (!prod) return;
    document.getElementById('ajusteProductoId').value = id;
    document.getElementById('ajusteProductoNombre').textContent = prod.nombre;
    document.getElementById('ajusteStockActual').textContent = prod.cantidad;
    document.getElementById('ajusteCantidad').value = '';
    document.getElementById('ajusteMotivo').value = '';
    abrirModal('modalAjusteStock');
}

function guardarAjusteStock(e) {
    e.preventDefault();
    const id = document.getElementById('ajusteProductoId').value;
    const prod = productos.find(p => p.id === id);
    if (!prod) return;
    const nuevaCantidad = parseInt(document.getElementById('ajusteCantidad').value);
    const motivo = document.getElementById('ajusteMotivo').value.trim();
    if (isNaN(nuevaCantidad) || nuevaCantidad < 0) { showToast('Cantidad inválida', 'error'); return; }
    if (!motivo) { showToast('Ingresa un motivo', 'warning'); return; }
    const diff = nuevaCantidad - prod.cantidad;
    prod.cantidad = nuevaCantidad;
    ajustesInventario.push({
        id: generateId(),
        productoId: id,
        productoNombre: prod.nombre,
        stockAnterior: prod.cantidad - diff,
        stockNuevo: nuevaCantidad,
        diferencia: diff,
        motivo,
        fecha: new Date().toISOString(),
        usuario: currentUser ? currentUser.nombre : 'Sistema'
    });
    saveData('productos', productos);
    saveData('ajustesInventario', ajustesInventario);
    cerrarModal('modalAjusteStock');
    renderizarInventario();
    showToast(`Stock ajustado: ${prod.nombre} → ${nuevaCantidad}`);
}

// ==================== DEVOLUCIONES / NOTAS DE CRÉDITO (9) ====================
function abrirModalDevolucion(ventaId) {
    const venta = ventas.find(v => v.id === ventaId);
    if (!venta) return;
    document.getElementById('devolucionVentaId').value = ventaId;
    const prodSelect = document.getElementById('devolucionProducto');
    prodSelect.innerHTML = venta.productos.map(p => `<option value="${p.id}" data-precio="${p.precio}" data-max="${p.cantidad}">${escHtml(p.nombre)} (max: ${p.cantidad})</option>`).join('');
    document.getElementById('devolucionCantidad').value = 1;
    document.getElementById('devolucionMotivo').value = '';
    document.getElementById('devolucionMonto').value = '';
    actualizarMaxDevolucion();
    abrirModal('modalDevolucion');
}

function actualizarMaxDevolucion() {
    const sel = document.getElementById('devolucionProducto');
    const opt = sel.options[sel.selectedIndex];
    if (!opt) return;
    const max = parseInt(opt.dataset.max) || 1;
    const precio = parseFloat(opt.dataset.precio) || 0;
    document.getElementById('devolucionCantidad').max = max;
    document.getElementById('devolucionMonto').value = precio;
}

function guardarDevolucion(e) {
    e.preventDefault();
    const ventaId = document.getElementById('devolucionVentaId').value;
    const venta = ventas.find(v => v.id === ventaId);
    if (!venta) return;
    const prodId = document.getElementById('devolucionProducto').value;
    const prod = venta.productos.find(p => p.id === prodId);
    if (!prod) return;
    const cantidad = parseInt(document.getElementById('devolucionCantidad').value) || 1;
    const motivo = document.getElementById('devolucionMotivo').value.trim();
    if (!motivo) { showToast('Ingresa un motivo', 'warning'); return; }
    if (cantidad > prod.cantidad) { showToast(`Máximo ${prod.cantidad} unidades`, 'error'); return; }
    const monto = prod.precio * cantidad;
    const inventarioProd = productos.find(p => p.id === prodId);
    if (inventarioProd) inventarioProd.cantidad += cantidad;
    devoluciones.push({
        id: generateId(),
        ventaId,
        productoId: prodId,
        productoNombre: prod.nombre,
        cantidad,
        monto,
        motivo,
        fecha: new Date().toISOString(),
        usuario: currentUser ? currentUser.nombre : 'Sistema'
    });
    saveData('devoluciones', devoluciones);
    if (inventarioProd) saveData('productos', productos);
    cerrarModal('modalDevolucion');
    showToast(`Devolución registrada: ${prod.nombre} x${cantidad} → ${formatCurrency(monto)}`, 'info');
}

function renderizarDevoluciones() {
    const list = document.getElementById('devolucionesList');
    if (!list) return;
    if (devoluciones.length === 0) {
        list.innerHTML = '<div class="empty-state"><i class="fas fa-rotate-left"></i><h3>No hay devoluciones</h3><p>Las devoluciones aparecerán aquí</p></div>';
        return;
    }
    list.innerHTML = [...devoluciones].reverse().map(d => `
        <div class="history-item">
            <div class="history-icon" style="color:var(--danger);"><i class="fas fa-rotate-left"></i></div>
            <div class="history-info">
                <strong>${escHtml(d.productoNombre)}</strong> x${d.cantidad}
                <small>Motivo: ${escHtml(d.motivo)} · ${new Date(d.fecha).toLocaleString('es-ES')}</small>
            </div>
            <span class="history-amount" style="color:var(--danger);">-${formatCurrency(d.monto)}</span>
        </div>
    `).join('');
}

// ==================== REPORTES AVANZADOS (1,2,3) ====================
function renderizarReportesAvanzados() {
    renderChartVentasPorPeriodo();
    renderChartTopProductosReporte();
    renderChartComparativaMensual();
    renderizarProductosMenosVendidos();
}

function renderChartVentasPorPeriodo() {
    destroyChart('ventasPeriodo');
    const canvas = document.getElementById('chartVentasPeriodo');
    if (!canvas) return;
    const periodo = document.getElementById('reportePeriodo') ? document.getElementById('reportePeriodo').value : 'semana';
    const labels = [];
    const data = [];
    const now = new Date();
    if (periodo === 'semana') {
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now); d.setDate(d.getDate() - i);
            const ds = d.toISOString().substring(0, 10);
            labels.push(d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }));
            data.push(ventas.filter(v => v.fecha.substring(0, 10) === ds).reduce((s, v) => s + v.total, 0));
        }
    } else if (periodo === 'mes') {
        for (let i = 29; i >= 0; i--) {
            const d = new Date(now); d.setDate(d.getDate() - i);
            const ds = d.toISOString().substring(0, 10);
            labels.push(d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }));
            data.push(ventas.filter(v => v.fecha.substring(0, 10) === ds).reduce((s, v) => s + v.total, 0));
        }
    } else {
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now); d.setMonth(d.getMonth() - i);
            labels.push(d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }));
            data.push(ventas.filter(v => {
                const vd = new Date(v.fecha);
                return vd.getMonth() === d.getMonth() && vd.getFullYear() === d.getFullYear();
            }).reduce((s, v) => s + v.total, 0));
        }
    }
    chartInstances.ventasPeriodo = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [{ label: 'Ventas ($)', data, backgroundColor: 'rgba(99,102,241,0.7)', borderRadius: 6 }]
        },
        options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
}

function renderChartTopProductosReporte() {
    destroyChart('topProductosReporte');
    const canvas = document.getElementById('chartTopProductosReporte');
    if (!canvas) return;
    const productSales = {};
    ventas.forEach(v => v.productos.forEach(p => {
        productSales[p.nombre] = (productSales[p.nombre] || 0) + p.cantidad;
    }));
    const sorted = Object.entries(productSales).sort((a, b) => b[1] - a[1]);
    const top5 = sorted.slice(0, 5);
    const bottom5 = sorted.slice(-5).reverse();
    chartInstances.topProductosReporte = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: [...top5.map(s => s[0]), '---', ...bottom5.map(s => s[0])],
            datasets: [{
                label: 'Unidades vendidas',
                data: [...top5.map(s => s[1]), 0, ...bottom5.map(s => s[1])],
                backgroundColor: [...top5.map(() => '#22c55e'), 'transparent', ...bottom5.map(() => '#ef4444')],
                borderRadius: 6
            }]
        },
        options: { responsive: true, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
    });
}

function renderizarProductosMenosVendidos() {
    const el = document.getElementById('productosMenosVendidos');
    if (!el) return;
    const productSales = {};
    ventas.forEach(v => v.productos.forEach(p => {
        productSales[p.nombre] = (productSales[p.nombre] || 0) + p.cantidad;
    }));
    const allProducts = productos.map(p => ({ nombre: p.nombre, vendidos: productSales[p.nombre] || 0, stock: p.cantidad }));
    allProducts.sort((a, b) => a.vendidos - b.vendidos);
    const least = allProducts.slice(0, 5);
    if (least.length === 0) { el.innerHTML = '<p style="color:var(--text-muted);">No hay datos</p>'; return; }
    el.innerHTML = least.map(p => `
        <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border); font-size:0.85rem;">
            <span>${p.nombre}</span>
            <span style="color:${p.vendidos === 0 ? 'var(--danger)' : 'var(--warning)'};">${p.vendidos} vendidos · ${p.stock} en stock</span>
        </div>
    `).join('');
}

function renderChartComparativaMensual() {
    destroyChart('comparativaMensual');
    const canvas = document.getElementById('chartComparativaMensual');
    if (!canvas) return;
    const labels = [];
    const ventasData = [];
    const gastosData = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        const m = d.getMonth(), y = d.getFullYear();
        labels.push(d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }));
        ventasData.push(ventas.filter(v => { const vd = new Date(v.fecha); return vd.getMonth() === m && vd.getFullYear() === y; }).reduce((s, v) => s + v.total, 0));
        gastosData.push(gastos.filter(g => { const gd = new Date(g.fecha); return gd.getMonth() === m && gd.getFullYear() === y; }).reduce((s, g) => s + g.monto, 0));
    }
    chartInstances.comparativaMensual = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [
                { label: 'Ventas', data: ventasData, borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.1)', fill: true, tension: 0.4 },
                { label: 'Gastos', data: gastosData, borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)', fill: true, tension: 0.4 }
            ]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
    });
}

// ==================== EXPORT PDF / EXCEL (4) ====================
function exportarVentasExcel() {
    if (ventas.length === 0) { showToast('No hay ventas para exportar', 'warning'); return; }
    const esc = v => String(v || '').replace(/"/g, '""');
    let csv = '\uFEFFFecha,Tipo,Cliente,Productos,Total,Vendedor,Notas\n';
    ventas.forEach(v => {
        csv += `"${esc(new Date(v.fecha).toLocaleString('es-ES'))}","${esc(v.tipo)}","${esc(v.clienteNombre || 'General')}","${esc(v.productos.map(p => p.nombre + 'x' + p.cantidad).join('; '))}",${v.total},"${esc(v.vendedor || 'N/A')}","${esc(v.notas)}"\n`;
    });
    downloadFile('ventas_moises_proyecto.csv', csv, 'text/csv;charset=utf-8');
    showToast('Ventas exportadas a Excel (CSV)');
}

function exportarReportePDF() {
    const printWindow = window.open('', '_blank');
    const now = new Date();
    const mesActual = now.getMonth();
    const anioActual = now.getFullYear();
    const ventasMes = ventas.filter(v => { const d = new Date(v.fecha); return d.getMonth() === mesActual && d.getFullYear() === anioActual; });
    const gastosMes = gastos.filter(g => { const d = new Date(g.fecha); return d.getMonth() === mesActual && d.getFullYear() === anioActual; });
    const ingresos = ventasMes.reduce((s, v) => s + v.total, 0);
    const totalGastos = gastosMes.reduce((s, g) => s + g.monto, 0);
    const ganancia = ingresos - totalGastos;

    const productSales = {};
    ventasMes.forEach(v => v.productos.forEach(p => {
        productSales[p.nombre] = (productSales[p.nombre] || 0) + p.cantidad;
    }));
    const topProducts = Object.entries(productSales).sort((a, b) => b[1] - a[1]).slice(0, 10);

    printWindow.document.write(`<html><head><title>Reporte - ${now.toLocaleDateString('es-ES')}</title>
    <style>body{font-family:Arial,sans-serif;padding:30px;color:#333}h1{color:#6366f1;border-bottom:2px solid #6366f1;padding-bottom:10px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f3f4f6}.summary{display:flex;gap:20px;margin:16px 0}.card{flex:1;padding:16px;border:1px solid #e5e7eb;border-radius:8px;text-align:center}.card h3{margin:0;font-size:1.5rem}.card p{margin:4px 0 0;color:#666;font-size:0.85rem}</style></head><body>
    <h1>MS ZENOVA - Reporte Mensual</h1>
    <p>Periodo: ${now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</p>
    <div class="summary">
        <div class="card"><h3 style="color:#22c55e">${formatCurrency(ingresos)}</h3><p>Ingresos</p></div>
        <div class="card"><h3 style="color:#ef4444">${formatCurrency(totalGastos)}</h3><p>Gastos</p></div>
        <div class="card"><h3 style="color:${ganancia>=0?'#22c55e':'#ef4444'}">${formatCurrency(ganancia)}</h3><p>Ganancia</p></div>
    </div>
    <h2>Productos Más Vendidos</h2>
    <table><tr><th>#</th><th>Producto</th><th>Unidades</th></tr>
    ${topProducts.map((p, i) => `<tr><td>${i+1}</td><td>${p[0]}</td><td>${p[1]}</td></tr>`).join('')}
    </table>
    <h2>Resumen de Ventas (${ventasMes.length} ventas)</h2>
    <table><tr><th>Fecha</th><th>Tipo</th><th>Cliente</th><th>Total</th></tr>
    ${ventasMes.slice(0, 50).map(v => `<tr><td>${new Date(v.fecha).toLocaleString('es-ES')}</td><td>${v.tipo}</td><td>${v.clienteNombre||'General'}</td><td>${formatCurrency(v.total)}</td></tr>`).join('')}
    </table>
    <script>window.onload=function(){window.print();}</script></body></html>`);
    printWindow.document.close();
    showToast('Reporte PDF generado');
}

// ==================== NOTIFICACIONES PUSH (5) ====================
function solicitarPermisoNotificaciones() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

function enviarNotificacionPush(titulo, cuerpo, icono) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
        new Notification(titulo, {
            body: cuerpo,
            icon: icono || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📦</text></svg>'
        });
    } catch(e) {}
}

// ==================== FOTOS CON CÁMARA (15) ====================
function abrirCamaraProducto() {
    const input = document.getElementById('productoImagen');
    if (!input) return;
    input.setAttribute('capture', 'environment');
    input.click();
}

function abrirGaleriaProducto() {
    const input = document.getElementById('productoImagen');
    if (!input) return;
    input.removeAttribute('capture');
    input.click();
}

// ==================== HELP CENTER ====================
const helpAdmin = [
    { cat: 'General', q: '¿Cómo cambio a modo oscuro?', a: 'Haz clic en el ícono de luna en la barra superior, o ve a Configuración y activa "Modo Oscuro" con el switch.' },
    { cat: 'General', q: '¿Qué son los atajos de teclado?', a: 'Ctrl+N: Ventas, Ctrl+I: Inventario, Ctrl+H: Historial, Ctrl+D: Dashboard, Ctrl+K: Caja, Ctrl+R: Reportes, F2: Nuevo producto, F3: Vender, F4: Limpiar carrito, /: Buscar.' },
    { cat: 'General', q: '¿Qué es el modo Kiosco?', a: 'El modo Kiosco oculta el menú lateral y muestra solo el punto de venta, ideal para una pantalla táctil o caja registradora. Actívalo en Configuración.' },
    { cat: 'General', q: '¿Cómo creo otro usuario?', a: 'Ve a Configuración > Usuarios y haz clic en "Agregar Usuario". Define nombre, login, contraseña y rol (admin o vendedor).' },
    { cat: 'General', q: '¿Cómo hago un backup de mis datos?', a: 'En Configuración > Datos, haz clic en "Exportar Backup". Se descargará un archivo JSON con todos tus productos, ventas, clientes y configuración. Puedes restaurarlo después con "Importar Backup".' },
    { cat: 'Inventario', q: '¿Cómo agrego un producto?', a: 'Ve a Inventario y haz clic en "Agregar Producto". Completa nombre, precio, cantidad y otros datos opcionales como categoría, color y foto. Puedes subir una imagen o tomar una foto con la cámara.' },
    { cat: 'Inventario', q: '¿Cómo ajusto el stock de un producto?', a: 'En Inventario, haz clic en el ícono de ajuste (sliders) en la tarjeta del producto. Indica la nueva cantidad y un motivo del cambio. El ajuste queda registrado.' },
    { cat: 'Inventario', q: '¿Cómo agrego un color a un producto?', a: 'Al crear o editar un producto puedes asignarle un color con picker visual. Se muestra como badge en las tarjetas.' },
    { cat: 'Inventario', q: '¿Cómo busco un producto en el inventario?', a: 'Usa el campo de búsqueda en la parte superior. También puedes filtrar por categoría o por estado de stock (bajo, agotado). También puedes buscar por voz con el micrófono.' },
    { cat: 'Ventas', q: '¿Cómo realizo una venta?', a: 'Ve a "Vender". Busca y haz clic en los productos para agregarlos al carrito. Ajusta cantidades, selecciona cliente (opcional) y haz clic en "Vender". Puedes vender al contado o a crédito.' },
    { cat: 'Ventas', q: '¿Qué es vender a crédito?', a: 'Es registrar una venta donde el cliente pagará después. Se crea automáticamente una deuda pendiente en "Deudas". Puedes definir los días de plazo para cobrar.' },
    { cat: 'Ventas', q: '¿Cómo agrego notas a una venta?', a: 'En el carrito hay un campo de "Notas de la venta" para escribir detalles adicionales. Se guardan y se muestran en el historial y el ticket.' },
    { cat: 'Ventas', q: '¿Cómo selecciono un cliente para la venta?', a: 'En el carrito, usa el selector de "Cliente" para vincular la venta a un cliente registrado. Si no existe, primero créalo en la sección Clientes.' },
    { cat: 'Clientes', q: '¿Cómo registro un cliente?', a: 'En "Clientes" haz clic en "Agregar Cliente". Ingresa nombre, teléfono y opcionalmente email y dirección.' },
    { cat: 'Clientes', q: '¿Cómo veo el historial de un cliente?', a: 'En la lista de clientes, haz clic en el ícono de "ver detalle". Ahí verás sus estadísticas, ventas, deudas y opción de WhatsApp.' },
    { cat: 'Deudas', q: '¿Cómo cobro una deuda?', a: 'En "Deudas" haz clic en "Cobrar" junto a la deuda. También puedes hacer abonos parciales.' },
    { cat: 'Reservas', q: '¿Cómo gestiono las reservas?', a: 'En "Reservas" verás las reservas de los vendedores. Puedes marcar como "Entregada" o "Cancelar" en cada una.' },
    { cat: 'Combos', q: '¿Cómo creo un combo?', a: 'En "Combos" haz clic en "Crear Combo". Selecciona productos, define cantidades y fija un precio especial con descuento.' },
    { cat: 'Reportes', q: '¿Cómo veo las gráficas de ventas?', a: 'En Reportes cambia el período (semana, mes, 6 meses) para ver gráficas de ventas, comparativa mensual y productos más/menos vendidos.' },
    { cat: 'Reportes', q: '¿Cómo exporto reportes?', a: 'En Reportes: "Exportar PDF" para un reporte imprimible, "Exportar Excel" para CSV, y tarjetas para exportar inventario, ventas, deudas y gastos.' },
    { cat: 'Reportes', q: '¿Cómo importo productos desde un archivo?', a: 'En Reportes, haz clic en "Importar Productos (CSV)". Selecciona un archivo CSV con columnas como nombre, precio, cantidad, etc.' },
    { cat: 'Caja', q: '¿Cómo abro la caja del día?', a: 'En "Caja" haz clic en "Abrir Caja" e indica el fondo inicial. Las ventas se registrarán como ingresos automáticamente.' },
    { cat: 'Caja', q: '¿Cómo cierro la caja?', a: 'Haz clic en "Cerrar Caja". El sistema calculará lo que debería haber. Compara con el efectivo real para detectar sobrantes o faltantes.' },
    { cat: 'Gastos', q: '¿Cómo registro un gasto?', a: 'En "Gastos" haz clic en "Registrar Gasto". Ingresa monto, categoría (alquiler, servicios, sueldos, etc.) y fecha.' },
    { cat: 'Configuración', q: '¿Cómo borro todos los datos?', a: 'En Configuración > Datos, haz clic en "Borrar todos los datos". Haz un backup antes de borrar.' },
];

const helpVendedor = [
    { cat: 'General', q: '¿Cómo cierro sesión?', a: 'Haz clic en el botón "Salir" en la esquina superior derecha del catálogo.' },
    { cat: 'General', q: '¿Cómo busco un producto?', a: 'Escribe el nombre del producto en el campo de búsqueda. También puedes filtrar por categoría haciendo clic en los botones de categoría.' },
    { cat: 'Productos', q: '¿Cómo veo los precios?', a: 'Cada producto en el catálogo muestra su precio claramente. Los combos muestran el precio con descuento y el ahorro que obtienes.' },
    { cat: 'Productos', q: '¿Cómo sé si hay stock disponible?', a: 'En cada tarjeta de producto se muestra la cantidad disponible. Si el stock está bajo aparece una alerta en rojo. Si está agotado verás "Agotado".' },
    { cat: 'Productos', q: '¿Qué información veo en cada producto?', a: 'Nombre, categoría, color, descripción, precio y stock disponible. Los combos muestran también los productos incluidos y el ahorro.' },
    { cat: 'Reservas', q: '¿Cómo reservo un producto?', a: 'Haz clic en "Reservar" en la tarjeta del producto. Completa tu nombre, teléfono, cantidad deseada y opcionalmente email y notas. El admin recibirá tu solicitud.' },
    { cat: 'Reservas', q: '¿Qué pasa después de reservar?', a: 'El admin revisa tu reserva y te contactará para coordinar la entrega. Puedes ver el estado de tu reserva (pendiente, entregada o cancelada) si vuelves al catálogo.' },
    { cat: 'Reservas', q: '¿Puedo cancelar mi reserva?', a: 'Contacta directamente al admin para cancelar o modificar tu reserva. El admin puede cancelarla desde el panel de reservas.' },
    { cat: 'Reservas', q: '¿Puedo reservar más de un producto?', a: 'Sí, puedes hacer múltiples reservas de diferentes productos. Cada reserva es independiente.' },
    { cat: 'Combos', q: '¿Qué son los combos?', a: 'Son paquetes de productos que se venden juntos con descuento. Si necesitas varios productos, un combo puede ahorrarte dinero.' },
    { cat: 'Combos', q: '¿Cómo reservo un combo?', a: 'En la tarjeta del combo verás los productos incluidos y el precio especial. Haz clic en "Reservar" para solicitar el combo completo.' },
];

let helpData = [];
let helpCatActiva = 'Todas';

function abrirAyuda() {
    const user = currentUser || (function(){ try { return JSON.parse(localStorage.getItem('mp_currentUser')); } catch(e){ return null; } })();
    helpData = (user && user.rol === 'admin') ? helpAdmin : helpVendedor;
    helpCatActiva = 'Todas';
    document.getElementById('modalAyuda').style.display = 'flex';
    document.getElementById('helpSearchInput').value = '';
    document.getElementById('helpResponse').style.display = 'none';
    document.getElementById('helpQuick').style.display = 'block';
    renderHelpCategories();
    renderHelpQuestions();
    setTimeout(() => document.getElementById('helpSearchInput').focus(), 200);
}

function renderHelpCategories() {
    const cats = ['Todas', ...new Set(helpData.map(h => h.cat))];
    document.getElementById('helpCategories').innerHTML = cats.map(c =>
        `<button class="help-cat-btn${c === helpCatActiva ? ' active' : ''}" onclick="filtrarHelpCat('${c}')">${c}</button>`
    ).join('');
}

function filtrarHelpCat(cat) {
    helpCatActiva = cat;
    renderHelpCategories();
    renderHelpQuestions();
}

function renderHelpQuestions() {
    const list = helpCatActiva === 'Todas' ? helpData : helpData.filter(h => h.cat === helpCatActiva);
    document.getElementById('helpQuestions').innerHTML = list.map((h) =>
        `<button class="help-q-btn" onclick="mostrarHelpRespuesta(${helpData.indexOf(h)})"><i class="fas fa-chevron-right"></i>${h.q}</button>`
    ).join('');
}

function mostrarHelpRespuesta(idx) {
    const h = helpData[idx];
    const el = document.getElementById('helpResponse');
    el.innerHTML = `<strong>${h.q}</strong>${h.a}`;
    el.style.display = 'block';
    document.getElementById('helpQuick').style.display = 'none';
}

function buscarAyuda() {
    const q = document.getElementById('helpSearchInput').value.trim().toLowerCase();
    if (!q) {
        document.getElementById('helpResponse').style.display = 'none';
        document.getElementById('helpQuick').style.display = 'block';
        renderHelpQuestions();
        return;
    }
    const matches = helpData.filter(h =>
        h.q.toLowerCase().includes(q) || h.a.toLowerCase().includes(q) || h.cat.toLowerCase().includes(q)
    );
    if (matches.length === 1) {
        mostrarHelpRespuesta(helpData.indexOf(matches[0]));
    } else if (matches.length > 1) {
        const el = document.getElementById('helpResponse');
        el.innerHTML = `<strong>Se encontraron ${matches.length} resultados:</strong><div style="margin-top:10px;">${matches.map(m => `<button class="help-q-btn" style="margin-bottom:6px; width:100%;" onclick="mostrarHelpRespuesta(${helpData.indexOf(m)})"><i class="fas fa-chevron-right"></i>${m.q}</button>`).join('')}</div>`;
        el.style.display = 'block';
        document.getElementById('helpQuick').style.display = 'none';
    } else {
        const el = document.getElementById('helpResponse');
        el.innerHTML = `<strong>No encontré resultados para "${q}"</strong>Intenta con otras palabras o revisa las preguntas frecuentes de abajo.`;
        el.style.display = 'block';
        document.getElementById('helpQuick').style.display = 'block';
        renderHelpQuestions();
    }
}

// ==================== GALLERY NAVIGATION ====================
let galleryStates = {};

function navegarGaleria(productId, dir) {
    const p = productos.find(x => x.id === productId);
    if (!p) return;
    const imgs = (p.imagenes && p.imagenes.length > 0) ? p.imagenes : (p.imagen ? [p.imagen] : []);
    if (imgs.length <= 1) return;
    if (!galleryStates[productId]) galleryStates[productId] = 0;
    galleryStates[productId] = (galleryStates[productId] + dir + imgs.length) % imgs.length;
    const wrapper = document.getElementById('gallery_' + productId);
    if (wrapper) {
        const img = wrapper.querySelector('img');
        if (img) img.src = imgs[galleryStates[productId]];
    }
}

function navegarGaleriaDetalle(productId, dir, goToIdx) {
    const p = productos.find(x => x.id === productId);
    if (!p) return;
    const imgs = (p.imagenes && p.imagenes.length > 0) ? p.imagenes : (p.imagen ? [p.imagen] : []);
    if (imgs.length <= 1) return;
    if (!galleryStates['detail_' + productId]) galleryStates['detail_' + productId] = 0;
    if (typeof goToIdx === 'number') {
        galleryStates['detail_' + productId] = goToIdx;
    } else {
        galleryStates['detail_' + productId] = (galleryStates['detail_' + productId] + dir + imgs.length) % imgs.length;
    }
    const idx = galleryStates['detail_' + productId];
    const img = document.getElementById('detailGalleryImg_' + productId);
    if (img) {
        img.src = imgs[idx];
        img.onclick = function() { abrirZoomImagen(imgs[idx]); };
    }
    const dots = document.querySelectorAll('#modalDetalleProducto .gallery-dot');
    dots.forEach((d, i) => d.classList.toggle('active', i === idx));
}

// ==================== QR CODE ====================
function abrirQRProducto(id) {
    const p = productos.find(x => x.id === id);
    if (!p) return;
    document.getElementById('qrProductName').textContent = p.nombre + ' - ' + formatCurrency(p.precio);
    const container = document.getElementById('qrCodeContainer');
    container.innerHTML = '';
    try {
        const qrData = p.nombre + ' | ' + formatCurrency(p.precio) + ' | Stock: ' + p.cantidad + ' | ' + (p.categoria || 'General');
        const qr = qrcode(0, 'M');
        qr.addData(qrData);
        qr.make();
        const modules = qr.getModuleCount();
        const cellSize = Math.floor(200 / modules);
        const canvas = document.createElement('canvas');
        canvas.width = modules * cellSize;
        canvas.height = modules * cellSize;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#000000';
        for (let r = 0; r < modules; r++) {
            for (let c = 0; c < modules; c++) {
                if (qr.isDark(r, c)) {
                    ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
                }
            }
        }
        container.appendChild(canvas);
    } catch(e) {
        container.innerHTML = '<p style="color:var(--danger);">Error generando QR</p>';
    }
    abrirModal('modalQR');
}

function descargarQR() {
    const canvas = document.querySelector('#qrCodeContainer canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'qr-producto.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
}

// ==================== BATCH OPERATIONS ====================
function toggleBatchItem(id, checked) {
    if (checked) {
        if (!batchSelected.includes(id)) batchSelected.push(id);
    } else {
        batchSelected = batchSelected.filter(x => x !== id);
    }
    updateBatchBar();
}

function toggleSelectAll(checked) {
    const grid = document.getElementById('inventarioGrid');
    const checkboxes = grid.querySelectorAll('.product-batch-check');
    const filteredIds = [];
    checkboxes.forEach(cb => {
        const card = cb.closest('.product-card');
        if (card) {
            const editBtn = card.querySelector('[onclick*="abrirModalProducto"]');
            if (editBtn) {
                const match = editBtn.getAttribute('onclick').match(/abrirModalProducto\('([^']+)'\)/);
                if (match) filteredIds.push(match[1]);
            }
        }
    });
    if (checked) {
        filteredIds.forEach(id => { if (!batchSelected.includes(id)) batchSelected.push(id); });
    } else {
        batchSelected = [];
    }
    updateBatchBar();
    renderizarInventario();
}

function updateBatchBar() {
    const bar = document.getElementById('batchBar');
    const count = document.getElementById('batchCount');
    if (batchSelected.length > 0) {
        bar.style.display = 'flex';
        count.textContent = batchSelected.length;
    } else {
        bar.style.display = 'none';
    }
}

function limpiarSeleccionBatch() {
    batchSelected = [];
    updateBatchBar();
    renderizarInventario();
}

function batchAjustarStock() {
    if (batchSelected.length === 0) return;
    document.getElementById('batchAjusteCount').textContent = batchSelected.length;
    document.getElementById('batchAjusteCantidad').value = 0;
    document.getElementById('batchAjusteMotivo').value = '';
    abrirModal('modalBatchAjuste');
}

function confirmarBatchAjuste() {
    const op = document.getElementById('batchAjusteOp').value;
    const cant = parseInt(document.getElementById('batchAjusteCantidad').value);
    const motivo = document.getElementById('batchAjusteMotivo').value.trim();
    if (!motivo) { showToast('Escribe un motivo', 'warning'); return; }
    batchSelected.forEach(id => {
        const prod = productos.find(p => p.id === id);
        if (!prod) return;
        const old = prod.cantidad;
        if (op === 'set') prod.cantidad = cant;
        else if (op === 'add') prod.cantidad += cant;
        else if (op === 'sub') prod.cantidad = Math.max(0, prod.cantidad - cant);
        ajustesInventario.push({
            id: generateId(),
            productoId: id, productoNombre: prod.nombre,
            stockAnterior: old, stockNuevo: prod.cantidad,
            motivo, fecha: new Date().toISOString(),
            usuario: currentUser ? currentUser.nombre : 'Sistema'
        });
    });
    saveData('ajustesInventario', ajustesInventario);
    guardarDatos();
    batchSelected = [];
    updateBatchBar();
    cerrarModal('modalBatchAjuste');
    renderizarInventario();
    showToast('Stock ajustado en lote');
}

function batchCambiarCategoria() {
    if (batchSelected.length === 0) return;
    document.getElementById('batchCatCount').textContent = batchSelected.length;
    document.getElementById('batchCatNueva').value = '';
    abrirModal('modalBatchCategoria');
}

function confirmarBatchCategoria() {
    const newCat = document.getElementById('batchCatNueva').value.trim();
    if (!newCat) { showToast('Escribe una categoría', 'warning'); return; }
    batchSelected.forEach(id => {
        const prod = productos.find(p => p.id === id);
        if (prod) prod.categoria = newCat;
    });
    if (!categorias.includes(newCat)) categorias.push(newCat);
    guardarDatos();
    batchSelected = [];
    updateBatchBar();
    cerrarModal('modalBatchCategoria');
    renderizarInventario();
    showToast('Categoría actualizada en lote');
}

function batchEliminar() {
    if (batchSelected.length === 0) return;
    if (!confirm('¿Eliminar ' + batchSelected.length + ' producto(s) seleccionado(s)?')) return;
    productos = productos.filter(p => !batchSelected.includes(p.id));
    batchSelected = [];
    updateBatchBar();
    guardarDatos();
    renderizarInventario();
    showToast('Productos eliminados', 'warning');
}

// ==================== PRESENTATION MODE ====================
function iniciarPresentacion() {
    presentationProducts = productos.filter(p => p.cantidad > 0);
    if (presentationProducts.length === 0) { showToast('No hay productos con stock para mostrar', 'warning'); return; }
    presentationIndex = 0;
    presentationAutoPlayInterval = null;
    const overlay = document.getElementById('presentationOverlay');
    if (!overlay) { showToast('Error: overlay de presentación no encontrado', 'error'); return; }
    overlay.style.display = 'flex';
    renderPresentationCard();
    document.addEventListener('keydown', handlePresentationKeys);
}

function handlePresentationKeys(e) {
    if (document.getElementById('presentationOverlay').style.display !== 'flex') return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); presentacionNav(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); presentacionNav(-1); }
    else if (e.key === 'Escape') { cerrarPresentacion(); }
}

function cerrarPresentacion() {
    document.getElementById('presentationOverlay').style.display = 'none';
    if (presentationAutoPlayInterval) { clearInterval(presentationAutoPlayInterval); presentationAutoPlayInterval = null; }
    document.removeEventListener('keydown', handlePresentationKeys);
}

function presentacionNav(dir) {
    presentationIndex = (presentationIndex + dir + presentationProducts.length) % presentationProducts.length;
    renderPresentationCard();
}

function presentacionAutoPlay() {
    const btn = document.getElementById('presentationPlayBtn');
    if (presentationAutoPlayInterval) {
        clearInterval(presentationAutoPlayInterval);
        presentationAutoPlayInterval = null;
        btn.innerHTML = '<i class="fas fa-play"></i>';
        btn.classList.remove('presentation-nav-playing');
    } else {
        presentationAutoPlayInterval = setInterval(function() { presentacionNav(1); }, 3000);
        btn.innerHTML = '<i class="fas fa-pause"></i>';
        btn.classList.add('presentation-nav-playing');
    }
}

function renderPresentationCard() {
    const p = presentationProducts[presentationIndex];
    if (!p) return;
    const container = document.getElementById('presentationContent');
    const counter = document.getElementById('presentationCounter');
    counter.textContent = (presentationIndex + 1) + ' / ' + presentationProducts.length;
    const imgs = (p.imagenes && p.imagenes.length > 0) ? p.imagenes : (p.imagen ? [p.imagen] : []);
    container.innerHTML =
        '<div class="presentation-card">' +
            (imgs.length > 0 ?
                '<img src="' + imgs[0] + '" alt="Producto">' :
                '<div style="width:280px; height:280px; margin:0 auto 24px; border-radius:16px; background:rgba(255,255,255,0.05); display:flex; align-items:center; justify-content:center;"><i class="fas fa-box" style="font-size:5rem; color:rgba(255,255,255,0.2);"></i></div>') +
            '<h2>' + escHtml(p.nombre) + '</h2>' +
            '<div class="presentation-price">' + formatCurrency(p.precio) + '</div>' +
            '<div class="presentation-meta">' + escHtml(p.categoria || 'General') + (p.color ? ' · ' + escHtml(p.color) : '') + '</div>' +
            (p.descripcion ? '<div class="presentation-desc">' + escHtml(p.descripcion) + '</div>' : '') +
            '<div class="presentation-stock"><i class="fas fa-cube"></i> ' + p.cantidad + ' unidades disponibles</div>' +
        '</div>';
}

// ==================== VENDOR STATS ====================
function abrirEstadisticasVendedor() {
    const user = currentUser || (function(){ try { return JSON.parse(localStorage.getItem('mp_currentUser')); } catch(e){ return null; } })();
    if (!user) return;
    const myReservas = reservas.filter(r => r.usuarioNombre === user.nombre);
    const delivered = myReservas.filter(r => r.estado === 'entregada');
    const pending = myReservas.filter(r => r.estado === 'pendiente');
    const cancelled = myReservas.filter(r => r.estado === 'cancelada');
    const totalSpent = delivered.reduce(function(s, r) { return s + (r.total || r.precio * (r.cantidad || 1)); }, 0);
    const favs = JSON.parse(localStorage.getItem('mp_favoritos') || '[]');
    const favProducts = favs.filter(function(f) { return !f.startsWith('combo_'); }).map(function(fId) {
        const p = productos.find(function(x) { return x.id === fId; });
        return p ? p.nombre : null;
    }).filter(Boolean);

    const content = document.getElementById('vendorStatsContent');
    content.innerHTML =
        '<div class="vendor-stats-grid">' +
            '<div class="vendor-stat-card"><div class="stat-icon">&#128230;</div><div class="stat-number">' + myReservas.length + '</div><div class="stat-label">Total Reservas</div></div>' +
            '<div class="vendor-stat-card"><div class="stat-icon">&#9989;</div><div class="stat-number" style="color:var(--success);">' + delivered.length + '</div><div class="stat-label">Entregadas</div></div>' +
            '<div class="vendor-stat-card"><div class="stat-icon">&#9203;</div><div class="stat-number" style="color:var(--warning);">' + pending.length + '</div><div class="stat-label">Pendientes</div></div>' +
            '<div class="vendor-stat-card"><div class="stat-icon">&#10060;</div><div class="stat-number" style="color:var(--danger);">' + cancelled.length + '</div><div class="stat-label">Canceladas</div></div>' +
            '<div class="vendor-stat-card"><div class="stat-icon">&#128176;</div><div class="stat-number" style="color:var(--primary);">' + formatCurrency(totalSpent) + '</div><div class="stat-label">Total Gastado</div></div>' +
            '<div class="vendor-stat-card"><div class="stat-icon">&#10084;</div><div class="stat-number" style="color:var(--danger);">' + favProducts.length + '</div><div class="stat-label">Favoritos</div></div>' +
        '</div>' +
        (favProducts.length > 0 ?
            '<h4 style="margin-bottom:10px; color:var(--text);"><i class="fas fa-heart" style="color:var(--danger);"></i> Mis Productos Favoritos</h4>' +
            '<div class="vendor-fav-list">' +
                favProducts.map(function(name) {
                    return '<div class="vendor-fav-item"><i class="fas fa-box" style="color:var(--primary);"></i><span class="fav-name">' + name + '</span><i class="fas fa-heart" style="color:var(--danger); font-size:0.75rem;"></i></div>';
                }).join('') +
            '</div>'
        : '<p style="color:var(--text-muted); text-align:center; margin-top:10px;">Aún no tienes productos favoritos</p>');
    abrirModal('modalVendorStats');
}

// ==================== OFFLINE MODE ====================
function initOfflineMode() {
    function updateOnlineStatus() {
        var isOnline = navigator.onLine;
        var badge = document.getElementById('offlineBadge');
        var catBadge = document.getElementById('catalogOfflineBadge');
        if (badge) badge.style.display = isOnline ? 'none' : 'inline-flex';
        if (catBadge) catBadge.style.display = isOnline ? 'none' : 'inline-flex';
    }
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();
}
