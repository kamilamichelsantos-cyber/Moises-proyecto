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
let ventaRapidaId = null;
let calcExpression = '';
let editingComboProductos = [];
let chartInstances = {};
let cajaActual = JSON.parse(localStorage.getItem('mp_cajaActual')) || null;

function saveData(key, data) { localStorage.setItem('mp_' + key, JSON.stringify(data)); }

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
    if (!usuarios.find(u => u.rol === 'admin')) {
        usuarios.unshift({ id: '1', nombre: 'Moises', login: 'Moises1203', pass: 'Moises241224', rol: 'admin' });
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
            document.getElementById('diasPlazo').style.display = e.target.checked ? 'block' : 'none';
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

    const tamanoSelect = document.getElementById('productoTamano');
    if (tamanoSelect) {
        tamanoSelect.addEventListener('change', (e) => {
            const custom = document.getElementById('productoTamanoCustom');
            custom.style.display = e.target.value === 'personalizado' ? 'block' : 'none';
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
    });

    initImageUpload();

    const btnShowRegister = document.getElementById('btnShowRegister');
    if (btnShowRegister) btnShowRegister.addEventListener('click', mostrarRegistro);
    const btnShowLogin = document.getElementById('btnShowLogin');
    if (btnShowLogin) btnShowLogin.addEventListener('click', mostrarLogin);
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

// ==================== LOGIN SYSTEM ====================
function hacerLogin(e) {
    e.preventDefault();
    const login = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value;
    usuarios = JSON.parse(localStorage.getItem('mp_usuarios')) || [];
    const user = usuarios.find(u => u.login.toLowerCase() === login.toLowerCase() && u.pass === pass);
    if (user) {
        currentUser = user;
        localStorage.setItem('mp_currentUser', JSON.stringify(user));
        document.getElementById('loginError').style.display = 'none';
        showApp();
    } else {
        const errEl = document.getElementById('loginError');
        errEl.textContent = 'Usuario o contraseña incorrectos';
        errEl.style.display = 'block';
    }
}

function mostrarRegistro() {
    document.getElementById('loginView').style.display = 'none';
    document.getElementById('registerView').style.display = 'block';
    document.getElementById('loginSubtitle').textContent = 'Crear una cuenta nueva';
    document.getElementById('loginError').style.display = 'none';
    document.getElementById('regError').style.display = 'none';
}

function mostrarLogin() {
    document.getElementById('registerView').style.display = 'none';
    document.getElementById('loginView').style.display = 'block';
    document.getElementById('loginSubtitle').textContent = 'Sistema de Gestión de Inventario';
    document.getElementById('regError').style.display = 'none';
    document.getElementById('loginError').style.display = 'none';
}

function registrarUsuario(e) {
    e.preventDefault();
    const nombre = document.getElementById('regNombre').value.trim();
    const login = document.getElementById('regLogin').value.trim();
    const pass = document.getElementById('regPass').value;
    const email = document.getElementById('regEmail').value.trim();

    if (!nombre || !login || !pass) {
        const errEl = document.getElementById('regError');
        errEl.textContent = 'Todos los campos marcados son obligatorios';
        errEl.style.display = 'block';
        return;
    }

    const stored = JSON.parse(localStorage.getItem('mp_usuarios')) || [];
    if (stored.find(u => u.login.toLowerCase() === login.toLowerCase())) {
        const errEl = document.getElementById('regError');
        errEl.textContent = 'Este usuario ya existe';
        errEl.style.display = 'block';
        return;
    }

    const newUser = {
        id: Date.now().toString(),
        nombre: nombre,
        login: login,
        pass: pass,
        email: email,
        rol: 'vendedor'
    };
    stored.push(newUser);
    localStorage.setItem('mp_usuarios', JSON.stringify(stored));
    usuarios = stored;

    currentUser = newUser;
    localStorage.setItem('mp_currentUser', JSON.stringify(newUser));
    document.getElementById('regError').style.display = 'none';
    showToast('Cuenta creada. Bienvenido ' + nombre + '!', 'success');
    showApp();
}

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
        } catch(e) {}
    }
}

function cerrarSesion() {
    currentUser = null;
    localStorage.removeItem('mp_currentUser');
    document.getElementById('appWrapper').style.display = 'none';
    document.getElementById('catalogView').style.display = 'none';
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('loginUser').value = '';
    document.getElementById('loginPass').value = '';
    mostrarLogin();
}

let catalogCategoriaActual = 'Todas';

function renderCatalogo() {
    const search = (document.getElementById('catalogSearch')?.value || '').toLowerCase();
    const catBtns = document.getElementById('catalogCategoryBtns');
    const grid = document.getElementById('catalogProducts');
    const combosSection = document.getElementById('catalogCombosSection');
    const combosGrid = document.getElementById('catalogCombos');
    if (!grid) return;

    const cats = ['Todas', ...new Set(productos.map(p => p.categoria).filter(Boolean))];
    catBtns.innerHTML = cats.map(c => `<button class="btn btn-sm ${catalogCategoriaActual === c ? 'btn-primary' : 'btn-secondary'}" onclick="catalogCategoriaActual='${c}'; renderCatalogo();">${c}</button>`).join('');

    let filtered = productos.filter(p => p.cantidad > 0);
    if (search) filtered = filtered.filter(p => p.nombre.toLowerCase().includes(search) || (p.descripcion || '').toLowerCase().includes(search));
    if (catalogCategoriaActual !== 'Todas') filtered = filtered.filter(p => p.categoria === catalogCategoriaActual);

    if (filtered.length === 0) {
        grid.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><h3>No hay productos disponibles</h3><p>Prueba con otra búsqueda o categoría</p></div>';
    } else {
        grid.innerHTML = filtered.map(p => `
            <div class="catalog-card">
                <div class="catalog-card-img">
                    ${p.imagen ? `<img src="${p.imagen}" alt="${p.nombre}">` : `<div class="catalog-card-placeholder"><i class="fas fa-box"></i></div>`}
                </div>
                <div class="catalog-card-body">
                    <span class="catalog-card-category">${p.categoria || 'General'}</span>
                    <h3>${p.nombre}</h3>
                    ${p.tamano ? `<p class="catalog-card-size"><i class="fas fa-ruler"></i> ${p.tamano}</p>` : ''}
                    ${p.descripcion ? `<p class="catalog-card-desc">${p.descripcion}</p>` : ''}
                    <div class="catalog-card-footer">
                        <span class="catalog-card-price">${formatCurrency(p.precio)}</span>
                        <span class="catalog-card-stock ${p.cantidad <= (p.stockMinimo || 5) ? 'low' : ''}"><i class="fas fa-cube"></i> ${p.cantidad} disp.</span>
                    </div>
                    <button class="btn btn-success btn-reservar" onclick="abrirModalReserva('${p.id}')"><i class="fas fa-calendar-check"></i> Reservar</button>
                </div>
            </div>
        `).join('');
    }

    if (combos.length > 0) {
        combosSection.style.display = 'block';
        combosGrid.innerHTML = combos.map(c => `
            <div class="catalog-card combo">
                <div class="catalog-card-img">
                    ${c.imagen ? `<img src="${c.imagen}" alt="${c.nombre}">` : `<div class="catalog-card-placeholder combo"><i class="fas fa-layer-group"></i></div>`}
                </div>
                <div class="catalog-card-body">
                    <span class="catalog-card-category combo">Combo</span>
                    <h3>${c.nombre}</h3>
                    ${c.descripcion ? `<p class="catalog-card-desc">${c.descripcion}</p>` : ''}
                    <p class="catalog-card-includes"><i class="fas fa-list"></i> ${c.productos.map(p => p.nombre).join(', ')}</p>
                    <div class="catalog-card-footer">
                        <span class="catalog-card-old-price">${formatCurrency(c.productos.reduce((s, p) => s + (p.precio * p.cantidad), 0))}</span>
                        <span class="catalog-card-price combo">${formatCurrency(c.precio)}</span>
                    </div>
                </div>
            </div>
        `).join('');
    } else {
        combosSection.style.display = 'none';
    }
}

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
        clienteNombre: document.getElementById('reservaNombre').value.trim(),
        clienteTelefono: document.getElementById('reservaTelefono').value.trim(),
        clienteEmail: document.getElementById('reservaEmail').value.trim(),
        notas: document.getElementById('reservaNotas').value.trim(),
        estado: 'pendiente',
        fecha: new Date().toISOString(),
        usuarioId: currentUser.id,
        usuarioNombre: currentUser.nombre
    };
    reservas.push(reserva);
    localStorage.setItem('mp_reservas', JSON.stringify(reservas));
    cerrarModal('modalReservar');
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
            <div><strong>${r.productoNombre}</strong><br><span style="font-weight:700; color:var(--success);">${formatCurrency(r.productoPrecio)}</span> x ${r.cantidad} = <strong>${formatCurrency(r.total)}</strong></div>
        </div>
        <div style="font-size:0.88rem; line-height:2;">
            <p><i class="fas fa-user" style="width:18px; color:var(--primary);"></i> <strong>${r.clienteNombre}</strong></p>
            <p><i class="fas fa-phone" style="width:18px; color:var(--primary);"></i> ${r.clienteTelefono}</p>
            ${r.clienteEmail ? `<p><i class="fas fa-envelope" style="width:18px; color:var(--primary);"></i> ${r.clienteEmail}</p>` : ''}
            ${r.notas ? `<p><i class="fas fa-sticky-note" style="width:18px; color:var(--warning);"></i> ${r.notas}</p>` : ''}
            <p><i class="fas fa-clock" style="width:18px; color:var(--text-muted);"></i> ${new Date(r.fecha).toLocaleString('es-ES')}</p>
            <p><i class="fas fa-tag" style="width:18px; color:var(--text-muted);"></i> Reservado por: ${r.usuarioNombre}</p>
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
                <i class="fas fa-user"></i> ${r.clienteNombre} · <i class="fas fa-phone"></i> ${r.clienteTelefono}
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
                <strong>${u.nombre}</strong><br>
                <small>${u.login} · ${capitalize(u.rol)}</small>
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
                reservas: 'seccionReservas',
                gastos: 'seccionGastos',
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
                combos: 'Combos', clientes: 'Clientes', deudas: 'Deudas', reservas: 'Reservas',
                gastos: 'Gastos y Egresos', caja: 'Control de Caja',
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
                reservas: renderizarReservas,
                gastos: renderizarGastos,
                caja: renderizarCaja,
                historial: renderizarHistorial,
                configuracion: renderizarUsuarios
            };
            if (renderers[section]) renderers[section]();
            if (section === 'ventas') populateClientSelect();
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
    const reader = new FileReader();
    reader.onload = (ev) => {
        const preview = document.getElementById('productoImagenPreview');
        const placeholder = document.getElementById('uploadPlaceholder');
        preview.src = ev.target.result;
        preview.style.display = 'block';
        placeholder.style.display = 'none';
    };
    reader.readAsDataURL(file);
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
    document.getElementById('productoTamanoCustom').style.display = 'none';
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
            document.getElementById('productoTamano').value = prod.tamano || 'único';
            if (prod.tamano === 'personalizado') {
                document.getElementById('productoTamanoCustom').style.display = 'block';
            }
            document.getElementById('productoCategoria').value = prod.categoria || '';
            document.getElementById('productoDescripcion').value = prod.descripcion || '';
            if (prod.imagen) {
                document.getElementById('productoImagenPreview').src = prod.imagen;
                document.getElementById('productoImagenPreview').style.display = 'block';
                document.getElementById('uploadPlaceholder').style.display = 'none';
            }
        }
    } else {
        document.getElementById('modalProductoTitle').innerHTML = '<i class="fas fa-plus"></i> Agregar Producto';
    }
    abrirModal('modalProducto');
}

function guardarProducto(e) {
    e.preventDefault();
    const id = document.getElementById('productoId').value;
    let tamano = document.getElementById('productoTamano').value;
    if (tamano === 'personalizado') {
        tamano = document.getElementById('productoTamanoCustom').value.trim() || 'Personalizado';
    }
    const imagenEl = document.getElementById('productoImagenPreview');
    const imagen = imagenEl.style.display !== 'none' ? imagenEl.src : '';

    const data = {
        nombre: document.getElementById('productoNombre').value.trim(),
        precio: parseFloat(document.getElementById('productoPrecio').value),
        costo: parseFloat(document.getElementById('productoCosto').value) || 0,
        cantidad: parseInt(document.getElementById('productoCantidad').value),
        stockMinimo: parseInt(document.getElementById('productoStockMin').value) || 5,
        tamano,
        categoria: document.getElementById('productoCategoria').value.trim() || 'General',
        descripcion: document.getElementById('productoDescripcion').value.trim(),
        imagen
    };

    if (id) {
        const idx = productos.findIndex(p => p.id === id);
        if (idx !== -1) productos[idx] = { ...productos[idx], ...data };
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
    const catFilter = document.getElementById('filtroCategoria').value;
    const stockFilter = document.getElementById('filtroStock').value;
    actualizarCategorias();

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
        grid.innerHTML = filtered.map(p => {
            const isLow = p.cantidad <= (p.stockMinimo || 5);
            const isEmpty = p.cantidad === 0;
            return `
                <div class="product-card ${isEmpty ? 'out-of-stock' : ''}">
                    <div class="product-image">
                        ${p.imagen ? `<img src="${p.imagen}" alt="${p.nombre}">` : `<div class="no-image"><i class="fas fa-image"></i></div>`}
                    </div>
                    <div class="product-info">
                        <h4>${p.nombre}</h4>
                        <p class="product-category">${p.categoria || 'General'} · ${p.tamano || 'Único'}</p>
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
        vendedor: currentUser ? currentUser.nombre : 'Sistema'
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
    content.innerHTML = `
        <div class="ticket">
            <div class="ticket-header">
                <h3>Moises Proyecto</h3>
                <p>Sistema de Gestión de Inventario</p>
                <p>${fecha}</p>
            </div>
            <div class="ticket-body">
                <p><strong>Tipo:</strong> ${venta.tipo === 'credito' ? 'Crédito' : 'Contado'}</p>
                <p><strong>Vendedor:</strong> ${venta.vendedor}</p>
                <hr>
                <table class="ticket-table">
                    <thead><tr><th>Producto</th><th>Cant.</th><th>Subtotal</th></tr></thead>
                    <tbody>
                        ${venta.productos.map(p => `<tr><td>${p.nombre}</td><td>${p.cantidad}</td><td>${formatCurrency(p.subtotal)}</td></tr>`).join('')}
                    </tbody>
                </table>
                <hr>
                <p class="ticket-total"><strong>TOTAL: ${formatCurrency(venta.total)}</strong></p>
            </div>
            <div class="ticket-footer">
                <p>¡Gracias por su compra!</p>
            </div>
        </div>`;
    abrirModal('modalTicket');
}

function imprimirTicket() {
    window.print();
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
    showToast(`Combo vendido: ${formatCurrency(combo.total || combo.precio)}`);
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
                        <h3><i class="fas fa-layer-group"></i> ${c.nombre}</h3>
                        <div class="combo-actions">
                            ${currentUser && currentUser.rol !== 'consultor' ? `
                                <button class="btn btn-secondary btn-sm" onclick="abrirModalCombo('${c.id}')"><i class="fas fa-edit"></i></button>
                                <button class="btn btn-danger btn-sm" onclick="eliminarCombo('${c.id}')"><i class="fas fa-trash"></i></button>
                            ` : ''}
                        </div>
                    </div>
                    ${c.descripcion ? `<p class="combo-desc">${c.descripcion}</p>` : ''}
                    <div class="combo-products">
                        ${c.productos.map(item => `<span class="combo-product-tag">${item.nombre} × ${item.cantidad}</span>`).join('')}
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

    if (sorted.length === 0) {
        container.innerHTML = `<div class="empty-state" id="emptyDeudas"><i class="fas fa-hand-holding-dollar"></i><h3>No hay deudas</h3><p>Las deudas aparecerán aquí cuando vendas a crédito</p></div>`;
    } else {
        container.innerHTML = sorted.map(d => {
            const isOverdue = d.estado !== 'pagado' && new Date(d.fechaVencimiento) < today;
            const remaining = d.total - d.pagado;
            const progress = (d.pagado / d.total) * 100;
            return `
                <div class="deuda-card ${d.estado === 'pagado' ? 'paid' : isOverdue ? 'overdue' : ''}">
                    <div class="deuda-header">
                        <h4><i class="fas fa-user"></i> ${d.cliente}</h4>
                        <span class="deuda-status ${d.estado}">${d.estado === 'pagado' ? 'Pagado' : isOverdue ? 'Vencido' : 'Pendiente'}</span>
                    </div>
                    <div class="deuda-details">
                        <p><strong>Total:</strong> ${formatCurrency(d.total)} · <strong>Pagado:</strong> ${formatCurrency(d.pagado)} · <strong>Pendiente:</strong> ${formatCurrency(remaining)}</p>
                        <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>
                        <p><small>Fecha: ${new Date(d.fecha).toLocaleDateString('es-ES')} · Vence: ${new Date(d.fechaVencimiento).toLocaleDateString('es-ES')}</small></p>
                        ${d.notas ? `<p><small>${d.notas}</small></p>` : ''}
                    </div>
                    ${d.estado !== 'pagado' ? `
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
    const remaining = deuda.total - deuda.pagado;
    const amount = prompt(`Monto a pagar (pendiente: ${formatCurrency(remaining)}):`, remaining);
    if (amount === null) return;
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) { showToast('Monto inválido', 'error'); return; }
    deuda.pagado = Math.min(deuda.pagado + parsed, deuda.total);
    if (deuda.pagado >= deuda.total) { deuda.estado = 'pagado'; showToast('Deuda completamente pagada'); }
    else { showToast(`Pago registrado: ${formatCurrency(parsed)}`); }
    guardarDatos();
    renderizarDeudas();
    verificarNotificaciones();
}

function extenderDeuda(id) {
    const deuda = deudas.find(d => d.id === id);
    if (!deuda) return;
    const days = prompt('Días adicionales para el plazo:', 7);
    if (days === null) return;
    const parsed = parseInt(days);
    if (isNaN(parsed) || parsed <= 0) { showToast('Días inválidos', 'error'); return; }
    const newDate = new Date(deuda.fechaVencimiento);
    newDate.setDate(newDate.getDate() + parsed);
    deuda.fechaVencimiento = newDate.toISOString();
    guardarDatos();
    renderizarDeudas();
    showToast(`Plazo extendido ${parsed} días`);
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
                    ${v.productos.map(p => `<span>${p.nombre} × ${p.cantidad}</span>`).join(', ')}
                </div>
                <div class="history-footer">
                    <span class="history-total">${formatCurrency(v.total)}</span>
                    ${v.clienteNombre ? `<span class="history-vendedor"><i class="fas fa-user"></i> ${v.clienteNombre}</span>` : ''}
                    <span class="history-vendedor"><i class="fas fa-user-tie"></i> ${v.vendedor || 'N/A'}</span>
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
    const pendingDebtTotal = deudas.filter(d => d.estado !== 'pagado').reduce((s, d) => s + (d.total - d.pagado), 0);

    document.getElementById('dashVentasHoy').textContent = formatCurrency(todayTotal);
    document.getElementById('dashProductos').textContent = productos.length;
    document.getElementById('dashStockBajo').textContent = lowStockCount;
    document.getElementById('dashDeudasPend').textContent = formatCurrency(pendingDebtTotal);

    renderChartVentasSemana();
    renderChartTopProductos();
    renderChartTipoVenta();
    renderChartIngresosMes();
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
    const headers = ['Nombre', 'Precio', 'Costo', 'Cantidad', 'Stock Mínimo', 'Tamaño', 'Categoría', 'Descripción'];
    const rows = productos.map(p => [p.nombre, p.precio, p.costo || 0, p.cantidad, p.stockMinimo || 5, p.tamano || 'Único', p.categoria || 'General', p.descripcion || ''].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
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

function exportarTodoJSON() {
    const backup = { productos, combos, ventas, deudas, categorias, usuarios, clientes, gastos, cajas, exportDate: new Date().toISOString() };
    const json = JSON.stringify(backup, null, 2);
    downloadFile(json, `backup_moises_proyecto_${new Date().toISOString().substring(0, 10)}.json`, 'application/json');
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
    localStorage.removeItem('mp_productos');
    localStorage.removeItem('mp_combos');
    localStorage.removeItem('mp_ventas');
    localStorage.removeItem('mp_deudas');
    localStorage.removeItem('mp_categorias');
    localStorage.removeItem('mp_clientes');
    localStorage.removeItem('mp_gastos');
    localStorage.removeItem('mp_cajas');
    localStorage.removeItem('mp_cajaActual');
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
    let lines = ['*Moises Proyecto*', 'Sistema de Gestión de Inventario', '', fecha];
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
function playSound(type) {
    if (!soundEnabled) return;
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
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
            <h4><i class="fas fa-user" style="color:var(--primary);"></i> ${c.nombre}</h4>
            ${c.telefono ? `<p><i class="fas fa-phone"></i> ${c.telefono}</p>` : ''}
            ${c.email ? `<p><i class="fas fa-envelope"></i> ${c.email}</p>` : ''}
            ${c.direccion ? `<p><i class="fas fa-location-dot"></i> ${c.direccion}</p>` : ''}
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

    document.getElementById('detalleClienteTitle').innerHTML = `<i class="fas fa-user"></i> ${cliente.nombre}`;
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
        ${cliente.telefono ? `<p style="margin-bottom:6px; font-size:0.85rem;"><i class="fas fa-phone" style="width:18px;"></i> ${cliente.telefono}</p>` : ''}
        ${cliente.email ? `<p style="margin-bottom:6px; font-size:0.85rem;"><i class="fas fa-envelope" style="width:18px;"></i> ${cliente.email}</p>` : ''}
        ${cliente.direccion ? `<p style="margin-bottom:14px; font-size:0.85rem;"><i class="fas fa-location-dot" style="width:18px;"></i> ${cliente.direccion}</p>` : ''}
        ${cliente.notas ? `<p style="margin-bottom:14px; font-size:0.82rem; color:var(--text-muted); font-style:italic;"><i class="fas fa-sticky-note" style="width:18px;"></i> ${cliente.notas}</p>` : ''}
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
            <div class="history-info"><strong>${g.concepto}</strong><small>${g.categoria} · ${g.fecha}${g.notas ? ' · ' + g.notas : ''}</small></div>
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
    gastos.forEach(g => { csv += `"${g.concepto}",${g.monto},"${g.categoria}","${g.fecha}","${g.notas || ''}"\n`; });
    downloadFile(csv, 'gastos.csv', 'text/csv');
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
            const prod = productos.find(x => x.id === p.productoId);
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
                tamano: 'único', descripcion: '', imagen: '', stockMinimo: 5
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
        document.querySelector('.nav-separator').style.display = 'none';
        document.querySelector('[data-section="ventas"]').click();
        document.querySelector('.sidebar-footer').style.display = 'none';
        showToast('Modo Kiosco activado: solo punto de venta', 'info');
    } else {
        document.querySelectorAll('.nav-link').forEach(l => { l.closest('li').style.display = ''; });
        document.querySelectorAll('.nav-separator').forEach(s => { s.style.display = ''; });
        document.querySelector('.sidebar-footer').style.display = '';
        showToast('Modo Kiosco desactivado', 'info');
    }
}

function initKiosco() {
    const isKiosco = localStorage.getItem('mp_kiosco') === 'true';
    const sw = document.getElementById('kioscoSwitch');
    if (sw) sw.checked = isKiosco;
    if (isKiosco) toggleKiosco();
}
