        // ==================== DATOS INICIALES ====================
        let currentUser = null;
        let users = JSON.parse(localStorage.getItem('users')) || [
            {
                id: 1,
                username: 'admin',
                password: 'admin123',
                name: 'Administrador',
                role: 'admin',
                campaigns: ['vodafone', 'masmovil', 'naturgy', 'endesa'],
                coordinator: null,
                email: 'admin@ventascrm.com',
                active: true,
                avatar: 'A'
            },
            {
                id: 2,
                username: 'supervisor1',
                password: 'super123',
                name: 'Carlos Supervisor',
                role: 'supervisor',
                campaigns: ['vodafone', 'masmovil'],
                coordinator: null,
                email: 'carlos@ventascrm.com',
                active: true,
                avatar: 'CS'
            },
            {
                id: 3,
                username: 'backoffice1',
                password: 'back123',
                name: 'Ana Backoffice',
                role: 'backoffice',
                campaigns: ['naturgy', 'endesa'],
                coordinator: 'supervisor1',
                email: 'ana@ventascrm.com',
                active: true,
                avatar: 'AB'
            },
            {
                id: 4,
                username: 'comercial1',
                password: 'com123',
                name: 'Juan Comercial',
                role: 'comercial',
                campaigns: ['vodafone'],
                coordinator: 'supervisor1',
                email: 'juan@ventascrm.com',
                active: true,
                avatar: 'JC'
            }
        ];

        let sales = JSON.parse(localStorage.getItem('sales')) || [];
        let clients = JSON.parse(localStorage.getItem('clients')) || [];
        let events = JSON.parse(localStorage.getItem('events')) || [];

        const campaigns = {
            'vodafone': { name: 'Vodafone', color: '#e60000', type: 'telefonia', commission: 10 },
            'masmovil': { name: 'MásMóvil', color: '#ff6b00', type: 'telefonia', commission: 12 },
            'naturgy': { name: 'Naturgy', color: '#00a9e0', type: 'energia', commission: 8 },
            'endesa': { name: 'Endesa', color: '#ffcc00', type: 'energia', commission: 9 }
        };

        const API_BASE = 'http://localhost:3000/api';

        function persistLocalState() {
            localStorage.setItem('users', JSON.stringify(users));
            localStorage.setItem('sales', JSON.stringify(sales));
            localStorage.setItem('clients', JSON.stringify(clients));
            localStorage.setItem('events', JSON.stringify(events));
        }

        async function syncWithBackend() {
            try {
                const response = await fetch(`${API_BASE}/state`);
                if (!response.ok) throw new Error('No se pudo leer el estado del backend');
                const state = await response.json();
                users = state.users || users;
                sales = state.sales || sales;
                clients = state.clients || clients;
                events = state.events || events;
                persistLocalState();
            } catch (error) {
                console.warn('Backend no disponible, usando almacenamiento local:', error.message);
            }
        }

        async function pushStateToBackend() {
            try {
                await fetch(`${API_BASE}/state`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ users, sales, clients, events })
                });
            } catch (error) {
                console.warn('No se pudo sincronizar con backend, cambios guardados en localStorage.');
            }
        }


        // ==================== INICIALIZACIÓN ====================
        document.addEventListener('DOMContentLoaded', async function() {
            createStars();
            setupLogin();
            setupNavigation();
            initializeForm();
            loadInitialData();
            await syncWithBackend();
        });

        function createStars() {
            const container = document.getElementById('stars-container');
            for (let i = 0; i < 150; i++) {
                const star = document.createElement('div');
                star.className = 'star';
                star.style.width = Math.random() * 3 + 1 + 'px';
                star.style.height = star.style.width;
                star.style.left = Math.random() * 100 + '%';
                star.style.top = Math.random() * 100 + '%';
                star.style.animationDelay = Math.random() * 3 + 's';
                container.appendChild(star);
            }
        }

        function setupLogin() {
            document.getElementById('login-form').addEventListener('submit', async function(e) {
                e.preventDefault();
                
                const username = document.getElementById('login-username').value;
                const password = document.getElementById('login-password').value;
                
                try {
                    const response = await fetch(`${API_BASE}/login`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ username, password })
                    });
                    if (response.ok) {
                        const data = await response.json();
                        login(data.user);
                        return;
                    }
                } catch (error) {
                    // fallback local
                }

                const user = users.find(u => u.username === username && u.password === password && u.active !== false);
                if (user) {
                    login(user);
                } else {
                    showNotification('Usuario o contraseña incorrectos', 'error');
                }
            });
        }

        function login(user) {
            currentUser = user;
            
            // Ocultar login, mostrar CRM
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('crm-app').style.display = 'block';
            
            // Actualizar información del usuario
            document.getElementById('user-name').textContent = user.name;
            document.getElementById('user-role').textContent = 
                user.role === 'admin' ? 'Administrador' :
                user.role === 'supervisor' ? 'Supervisor' :
                user.role === 'backoffice' ? 'Backoffice' : 'Comercial';
            document.getElementById('user-avatar').textContent = user.avatar;
            document.getElementById('dashboard-username').textContent = user.name.split(' ')[0];
            
            // Actualizar permisos según rol
            updatePermissions(user.role);
            
            // Cargar datos iniciales
            loadDashboardData();
            
            showNotification(`¡Bienvenido, ${user.name}!`, 'success');
        }

        function updatePermissions(role) {
            const menuItems = document.querySelectorAll('.menu-item');
            
            menuItems.forEach(item => {
                item.classList.remove('disabled');
                const page = item.dataset.page;
                
                if (role === 'comercial') {
                    if (['administracion', 'comerciales'].includes(page)) {
                        item.classList.add('disabled');
                    }
                } else if (role === 'backoffice') {
                    if (page === 'administracion') {
                        item.classList.add('disabled');
                    }
                }
            });
        }

        // ==================== NAVEGACIÓN ====================
        function setupNavigation() {
            document.querySelectorAll('.menu-item').forEach(item => {
                item.addEventListener('click', function() {
                    if (this.classList.contains('disabled')) {
                        showNotification('No tiene permisos para acceder a esta sección', 'error');
                        return;
                    }
                    
                    const page = this.dataset.page;
                    
                    // Actualizar menú activo
                    document.querySelectorAll('.menu-item').forEach(i => i.classList.remove('active'));
                    this.classList.add('active');
                    
                    // Mostrar página correspondiente
                    document.querySelectorAll('.page-content').forEach(p => p.style.display = 'none');
                    document.getElementById(`${page}-page`).style.display = 'block';
                    
                    // Cargar datos específicos de la página
                    switch(page) {
                        case 'dashboard':
                            loadDashboardData();
                            break;
                        case 'ventas':
                            loadSales();
                            break;
                        case 'clientes':
                            loadClients();
                            break;
                        case 'comerciales':
                            loadUsers();
                            break;
                        case 'calendario':
                            loadCalendar();
                            break;
                        case 'reportes':
                            loadReports();
                            break;
                        case 'administracion':
                            loadAdminPanel();
                            break;
                    }
                });
            });
        }

        function navigateTo(page) {
            document.querySelector(`.menu-item[data-page="${page}"]`).click();
        }

        // ==================== DASHBOARD ====================
        function loadDashboardData() {
            updateStats();
            updateTopSellers();
            updateCampaignStats();
        }

        function updateStats() {
            const totalSales = sales.reduce((sum, sale) => sum + sale.precio, 0);
            const monthSales = sales.filter(s => {
                const saleDate = new Date(s.fecha);
                const now = new Date();
                return saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear();
            }).reduce((sum, sale) => sum + sale.precio, 0);
            
            document.getElementById('total-sales').textContent = `$${totalSales.toFixed(2)}`;
            document.getElementById('month-sales').textContent = `$${monthSales.toFixed(2)}`;
            document.getElementById('total-clients').textContent = clients.length;
        }

        function updateTopSellers() {
            const sellers = {};
            
            sales.forEach(sale => {
                if (!sellers[sale.comercial]) {
                    sellers[sale.comercial] = 0;
                }
                sellers[sale.comercial] += sale.precio;
            });
            
            const topSellers = Object.entries(sellers)
                .map(([name, total]) => ({ name, total }))
                .sort((a, b) => b.total - a.total)
                .slice(0, 3);
            
            const container = document.getElementById('top-sellers-list');
            container.innerHTML = '';
            
            if (topSellers.length === 0) {
                container.innerHTML = `
                    <div style="text-align: center; padding: 30px; color: var(--gray);">
                        <i class="fas fa-chart-line fa-3x" style="margin-bottom: 15px;"></i>
                        <div>Sin ventas registradas aún</div>
                    </div>
                `;
                return;
            }
            
            topSellers.forEach((seller, index) => {
                const user = users.find(u => u.name === seller.name);
                const div = document.createElement('div');
                div.className = 'seller-item';
                div.innerHTML = `
                    <div class="seller-avatar">${user ? user.avatar : seller.name.charAt(0)}</div>
                    <div class="seller-info">
                        <h4>${seller.name}</h4>
                        <div class="seller-sales">$${seller.total.toFixed(2)}</div>
                    </div>
                    <div style="margin-left: auto; font-weight: bold; color: var(--primary);">#${index + 1}</div>
                `;
                container.appendChild(div);
            });
        }

        function updateCampaignStats() {
            Object.keys(campaigns).forEach(campaign => {
                const count = sales.filter(s => s.campana === campaign).length;
                document.getElementById(`${campaign}-stats`).textContent = `${count} ventas`;
            });
        }

        function filterByCampaign(campaign) {
            document.querySelector('.menu-item[data-page="ventas"]').click();
            setTimeout(() => {
                const filteredSales = sales.filter(s => s.campana === campaign);
                renderSalesTable(filteredSales);
                showNotification(`Mostrando ${filteredSales.length} ventas de ${campaigns[campaign].name}`, 'info');
            }, 100);
        }

        // ==================== FORMULARIO DE VENTA ====================
        function initializeForm() {
            // Establecer fecha y hora actual
            const now = new Date();
            const fecha = now.toISOString().split('T')[0];
            const hora = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
            
            document.getElementById('fecha').value = fecha;
            document.getElementById('hora').value = hora;
            
            // Cargar combobox de comerciales
            loadComercialesCombo();
            
            // Cargar selector de campañas
            loadCampaignSelector();
            
            // Configurar envío del formulario
            document.getElementById('venta-form').addEventListener('submit', function(e) {
                e.preventDefault();
                saveSale();
            });
            
            // Configurar botón limpiar
            document.getElementById('btn-limpiar').addEventListener('click', function() {
                document.getElementById('venta-form').reset();
                document.getElementById('fecha').value = fecha;
                document.getElementById('hora').value = hora;
                loadCampaignSelector();
            });
        }

        function loadComercialesCombo() {
            const comercialSelect = document.getElementById('comercial');
            comercialSelect.innerHTML = '<option value="">Seleccionar comercial</option>';
            
            const coordinadorSelect = document.getElementById('coordinador');
            coordinadorSelect.innerHTML = '<option value="">Seleccionar coordinador</option>';
            
            const supervisorSelect = document.getElementById('supervisor');
            supervisorSelect.innerHTML = '<option value="">Seleccionar supervisor</option>';
            
            users.forEach(user => {
                if (user.active && user.role === 'comercial') {
                    comercialSelect.innerHTML += `<option value="${user.username}">${user.name}</option>`;
                }
                if (user.active && user.role === 'supervisor') {
                    coordinadorSelect.innerHTML += `<option value="${user.username}">${user.name}</option>`;
                    supervisorSelect.innerHTML += `<option value="${user.username}">${user.name}</option>`;
                }
            });
        }

        function loadCampaignSelector() {
            const selector = document.getElementById('campaign-selector');
            selector.innerHTML = '';
            
            const user = users.find(u => u.username === currentUser.username);
            const availableCampaigns = user ? user.campaigns : Object.keys(campaigns);
            
            availableCampaigns.forEach(campaign => {
                const option = document.createElement('div');
                option.className = 'campaign-option';
                option.dataset.campaign = campaign;
                option.onclick = () => selectCampaign(campaign);
                option.innerHTML = `
                    <div class="campaign-icon" style="background-color: ${campaigns[campaign].color}">
                        ${campaigns[campaign].name.charAt(0)}
                    </div>
                    <div>${campaigns[campaign].name}</div>
                `;
                selector.appendChild(option);
            });
            
            // Seleccionar primera campaña por defecto
            if (availableCampaigns.length > 0) {
                selectCampaign(availableCampaigns[0]);
            }
        }

        function selectCampaign(campaign) {
            document.querySelectorAll('#campaign-selector .campaign-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            document.querySelector(`#campaign-selector .campaign-option[data-campaign="${campaign}"]`).classList.add('selected');
        }

        function saveSale() {
            const selectedCampaign = document.querySelector('#campaign-selector .campaign-option.selected')?.dataset.campaign;
            
            if (!selectedCampaign) {
                showNotification('Por favor, seleccione una campaña', 'error');
                return;
            }
            
            const sale = {
                id: sales.length > 0 ? Math.max(...sales.map(s => s.id)) + 1 : 1,
                fecha: document.getElementById('fecha').value,
                hora: document.getElementById('hora').value,
                edicion: document.getElementById('edicion').value,
                estado: document.getElementById('estado').value,
                comercial: document.getElementById('comercial').value,
                coordinador: document.getElementById('coordinador').value,
                supervisor: document.getElementById('supervisor').value,
                cliente: document.getElementById('cliente').value,
                nif: document.getElementById('nif').value,
                telefono: document.getElementById('telefono').value,
                email: document.getElementById('email').value,
                producto: document.getElementById('producto').value,
                precio: parseFloat(document.getElementById('precio_iva').value) || 0,
                campana: selectedCampaign,
                comentario: document.getElementById('comentario').value,
                documentacion: document.getElementById('documentacion').value,
                fechaCreacion: new Date().toISOString()
            };
            
            sales.unshift(sale);
            persistLocalState();
            pushStateToBackend();
            
            // Actualizar cliente si no existe
            if (!clients.find(c => c.nif === sale.nif)) {
                clients.push({
                    id: clients.length + 1,
                    nombre: sale.cliente,
                    nif: sale.nif,
                    telefono: sale.telefono,
                    email: sale.email,
                    ventas: 1,
                    ultimaCompra: sale.fecha
                });
                persistLocalState();
                pushStateToBackend();
            }
            
            showNotification('Venta registrada exitosamente!', 'success');
            document.getElementById('btn-limpiar').click();
            navigateTo('ventas');
        }

        // ==================== GESTIÓN DE VENTAS ====================
        function loadSales() {
            renderSalesTable(sales);
        }

        function renderSalesTable(salesList) {
            const tbody = document.getElementById('sales-body');
            tbody.innerHTML = '';
            
            if (salesList.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="9" style="text-align: center; padding: 40px; color: var(--gray);">
                            <i class="fas fa-shopping-cart fa-3x" style="margin-bottom: 15px;"></i>
                            <div>No hay ventas registradas</div>
                        </td>
                    </tr>
                `;
                return;
            }
            
            salesList.forEach(sale => {
                const statusClass = `status-${sale.estado}`;
                const statusText = sale.estado.charAt(0).toUpperCase() + sale.estado.slice(1);
                const campaign = campaigns[sale.campana];
                
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${sale.id}</td>
                    <td>${sale.fecha}</td>
                    <td>${sale.cliente}</td>
                    <td><span class="campaign-badge campaign-${sale.campana}">${campaign.name}</span></td>
                    <td>${sale.producto}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>${sale.comercial}</td>
                    <td>$${sale.precio.toFixed(2)}</td>
                    <td class="action-buttons">
                        <button class="action-btn btn-view" onclick="viewSale(${sale.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${currentUser.role === 'admin' || currentUser.role === 'supervisor' ? `
                        <button class="action-btn btn-edit" onclick="editSale(${sale.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        ` : ''}
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        function filterSales(filter) {
            if (filter === 'all') {
                renderSalesTable(sales);
            }
        }

        function viewSale(id) {
            const sale = sales.find(s => s.id === id);
            if (!sale) return;
            
            const campaign = campaigns[sale.campana];
            const comercial = users.find(u => u.username === sale.comercial);
            
            document.getElementById('modal-title').textContent = `Venta #${sale.id}`;
            document.getElementById('modal-body').innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">
                    <div><strong>Fecha:</strong> ${sale.fecha}</div>
                    <div><strong>Hora:</strong> ${sale.hora}</div>
                    <div><strong>Campaña:</strong> <span class="campaign-badge campaign-${sale.campana}">${campaign.name}</span></div>
                    <div><strong>Estado:</strong> <span class="status-badge status-${sale.estado}">${sale.estado.charAt(0).toUpperCase() + sale.estado.slice(1)}</span></div>
                    <div><strong>Cliente:</strong> ${sale.cliente}</div>
                    <div><strong>NIF:</strong> ${sale.nif}</div>
                    <div><strong>Teléfono:</strong> ${sale.telefono}</div>
                    <div><strong>Email:</strong> ${sale.email || 'No especificado'}</div>
                    <div><strong>Producto:</strong> ${sale.producto}</div>
                    <div><strong>Precio:</strong> $${sale.precio.toFixed(2)}</div>
                    <div><strong>Comercial:</strong> ${comercial ? comercial.name : sale.comercial}</div>
                    <div><strong>Documentación:</strong> ${sale.documentacion}</div>
                    <div><strong>Comentario:</strong> ${sale.comentario || 'Ninguno'}</div>
                    <div><strong>Fecha Creación:</strong> ${new Date(sale.fechaCreacion).toLocaleString()}</div>
                </div>
            `;
            
            openModal('modal-venta');
        }

        function editSale(id) {
            const sale = sales.find(s => s.id === id);
            if (!sale) return;

            document.getElementById('modal-title').textContent = `Editar Venta #${sale.id}`;
            document.getElementById('modal-body').innerHTML = `
                <form id="edit-sale-form" class="form-grid">
                    <div class="form-group"><label>Estado</label>
                        <select id="edit-sale-status">
                            <option value="pendiente" ${sale.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                            <option value="validando" ${sale.estado === 'validando' ? 'selected' : ''}>Validando</option>
                            <option value="finalizado" ${sale.estado === 'finalizado' ? 'selected' : ''}>Finalizado</option>
                            <option value="rechazado" ${sale.estado === 'rechazado' ? 'selected' : ''}>Rechazado</option>
                        </select>
                    </div>
                    <div class="form-group"><label>Precio</label><input id="edit-sale-price" type="number" step="0.01" value="${sale.precio}"></div>
                    <div class="form-group" style="grid-column: 1 / -1;"><label>Comentario</label><textarea id="edit-sale-comment" rows="3">${sale.comentario || ''}</textarea></div>
                    <div class="form-buttons" style="grid-column: 1 / -1;">
                        <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Guardar cambios</button>
                    </div>
                </form>
            `;
            openModal('modal-venta');

            document.getElementById('edit-sale-form').addEventListener('submit', (e) => {
                e.preventDefault();
                sale.estado = document.getElementById('edit-sale-status').value;
                sale.precio = parseFloat(document.getElementById('edit-sale-price').value) || 0;
                sale.comentario = document.getElementById('edit-sale-comment').value;
                persistLocalState();
                pushStateToBackend();
                closeModal('modal-venta');
                loadSales();
                showNotification('Venta actualizada', 'success');
            });
        }

        // ==================== GESTIÓN DE CLIENTES ====================
        function loadClients() {
            const tbody = document.getElementById('clients-body');
            tbody.innerHTML = '';
            
            if (clients.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="8" style="text-align: center; padding: 40px; color: var(--gray);">
                            <i class="fas fa-users fa-3x" style="margin-bottom: 15px;"></i>
                            <div>No hay clientes registrados</div>
                        </td>
                    </tr>
                `;
                return;
            }
            
            clients.forEach(client => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${client.id}</td>
                    <td>${client.nombre}</td>
                    <td>${client.nif}</td>
                    <td>${client.telefono}</td>
                    <td>${client.email || 'No especificado'}</td>
                    <td>${client.ventas || 0}</td>
                    <td>${client.ultimaCompra || 'Nunca'}</td>
                    <td class="action-buttons">
                        <button class="action-btn btn-view" onclick="viewClient(${client.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn btn-edit" onclick="editClient(${client.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        function showNewClientModal() {
            document.getElementById('modal-title').textContent = 'Nuevo Cliente';
            document.getElementById('modal-body').innerHTML = `
                <form id="new-client-form" class="form-grid">
                    <div class="form-group"><label>Nombre *</label><input id="new-client-name" required></div>
                    <div class="form-group"><label>NIF *</label><input id="new-client-nif" required></div>
                    <div class="form-group"><label>Teléfono</label><input id="new-client-phone"></div>
                    <div class="form-group"><label>Email</label><input id="new-client-email" type="email"></div>
                    <div class="form-buttons" style="grid-column: 1 / -1;"><button type="submit" class="btn btn-primary">Guardar cliente</button></div>
                </form>
            `;
            openModal('modal-venta');

            document.getElementById('new-client-form').addEventListener('submit', (e) => {
                e.preventDefault();
                clients.push({
                    id: clients.length ? Math.max(...clients.map(c => c.id)) + 1 : 1,
                    nombre: document.getElementById('new-client-name').value,
                    nif: document.getElementById('new-client-nif').value,
                    telefono: document.getElementById('new-client-phone').value,
                    email: document.getElementById('new-client-email').value,
                    ventas: 0,
                    ultimaCompra: 'Nunca'
                });
                persistLocalState();
                pushStateToBackend();
                closeModal('modal-venta');
                loadClients();
                showNotification('Cliente creado', 'success');
            });
        }

        function viewClient(id) {
            const client = clients.find(c => c.id === id);
            if (!client) return;
            document.getElementById('modal-title').textContent = `Cliente #${client.id}`;
            document.getElementById('modal-body').innerHTML = `
                <div style="display:grid; grid-template-columns: repeat(2,1fr); gap: 10px;">
                    <div><strong>Nombre:</strong> ${client.nombre}</div>
                    <div><strong>NIF:</strong> ${client.nif}</div>
                    <div><strong>Teléfono:</strong> ${client.telefono || '-'}</div>
                    <div><strong>Email:</strong> ${client.email || '-'}</div>
                    <div><strong>Ventas:</strong> ${client.ventas || 0}</div>
                    <div><strong>Última compra:</strong> ${client.ultimaCompra || 'Nunca'}</div>
                </div>
            `;
            openModal('modal-venta');
        }

        function editClient(id) {
            const client = clients.find(c => c.id === id);
            if (!client) return;
            document.getElementById('modal-title').textContent = `Editar Cliente #${client.id}`;
            document.getElementById('modal-body').innerHTML = `
                <form id="edit-client-form" class="form-grid">
                    <div class="form-group"><label>Nombre</label><input id="edit-client-name" value="${client.nombre}"></div>
                    <div class="form-group"><label>Teléfono</label><input id="edit-client-phone" value="${client.telefono || ''}"></div>
                    <div class="form-group" style="grid-column: 1 / -1;"><label>Email</label><input id="edit-client-email" type="email" value="${client.email || ''}"></div>
                    <div class="form-buttons" style="grid-column: 1 / -1;"><button class="btn btn-primary" type="submit">Guardar</button></div>
                </form>
            `;
            openModal('modal-venta');
            document.getElementById('edit-client-form').addEventListener('submit', (e) => {
                e.preventDefault();
                client.nombre = document.getElementById('edit-client-name').value;
                client.telefono = document.getElementById('edit-client-phone').value;
                client.email = document.getElementById('edit-client-email').value;
                persistLocalState();
                pushStateToBackend();
                closeModal('modal-venta');
                loadClients();
                showNotification('Cliente actualizado', 'success');
            });
        }

        // ==================== GESTIÓN DE USUARIOS/COMERCIALES ====================
        function loadUsers() {
            const tbody = document.getElementById('users-body');
            tbody.innerHTML = '';
            
            users.forEach(user => {
                const coordinator = users.find(u => u.username === user.coordinator);
                const userSales = sales.filter(s => s.comercial === user.username).length;
                const campaignBadges = user.campaigns.map(camp => 
                    `<span class="campaign-badge campaign-${camp}" style="margin-right: 5px; margin-bottom: 5px; display: inline-block;">${campaigns[camp].name}</span>`
                ).join('');
                
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${user.id}</td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div class="seller-avatar" style="width: 30px; height: 30px; font-size: 14px;">${user.avatar}</div>
                            <div>${user.name}</div>
                        </div>
                    </td>
                    <td>${user.username}</td>
                    <td><span class="role-badge role-${user.role}">${user.role}</span></td>
                    <td>${campaignBadges}</td>
                    <td>${coordinator ? coordinator.name : 'No asignado'}</td>
                    <td>${userSales}</td>
                    <td><span class="status-badge ${user.active ? 'status-activo' : 'status-rechazado'}">${user.active ? 'Activo' : 'Inactivo'}</span></td>
                    <td class="action-buttons">
                        <button class="action-btn btn-edit" onclick="editUser(${user.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${currentUser.role === 'admin' ? `
                        <button class="action-btn btn-assign" onclick="assignCampaigns(${user.id})">
                            <i class="fas fa-bullhorn"></i>
                        </button>
                        ` : ''}
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        function filterUsers() {
            const role = document.getElementById('filter-role').value;
            const campaign = document.getElementById('filter-campaign').value;
            
            let filteredUsers = users;
            
            if (role !== 'all') {
                filteredUsers = filteredUsers.filter(u => u.role === role);
            }
            
            if (campaign !== 'all') {
                filteredUsers = filteredUsers.filter(u => u.campaigns.includes(campaign));
            }
            
            const tbody = document.getElementById('users-body');
            tbody.innerHTML = '';
            
            filteredUsers.forEach(user => {
                const coordinator = users.find(u => u.username === user.coordinator);
                const userSales = sales.filter(s => s.comercial === user.username).length;
                const campaignBadges = user.campaigns.map(camp => 
                    `<span class="campaign-badge campaign-${camp}" style="margin-right: 5px; margin-bottom: 5px; display: inline-block;">${campaigns[camp].name}</span>`
                ).join('');
                
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${user.id}</td>
                    <td>${user.name}</td>
                    <td>${user.username}</td>
                    <td><span class="role-badge role-${user.role}">${user.role}</span></td>
                    <td>${campaignBadges}</td>
                    <td>${coordinator ? coordinator.name : 'No asignado'}</td>
                    <td>${userSales}</td>
                    <td><span class="status-badge ${user.active ? 'status-activo' : 'status-rechazado'}">${user.active ? 'Activo' : 'Inactivo'}</span></td>
                    <td class="action-buttons">
                        <button class="action-btn btn-edit" onclick="editUser(${user.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn btn-assign" onclick="assignCampaigns(${user.id})">
                            <i class="fas fa-bullhorn"></i>
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        function showNewUserModal() {
            showNotification('Use el panel de administración para crear usuarios', 'info');
            document.querySelector('.menu-item[data-page="administracion"]').click();
        }

        function editUser(id) {
            const user = users.find(u => u.id === id);
            if (!user) return;
            document.getElementById('modal-title').textContent = `Editar Usuario #${user.id}`;
            document.getElementById('modal-body').innerHTML = `
                <form id="edit-user-form" class="form-grid">
                    <div class="form-group"><label>Nombre</label><input id="edit-user-name" value="${user.name}"></div>
                    <div class="form-group"><label>Email</label><input id="edit-user-email" type="email" value="${user.email || ''}"></div>
                    <div class="form-group"><label>Rol</label>
                        <select id="edit-user-role">
                            <option value="comercial" ${user.role === 'comercial' ? 'selected' : ''}>Comercial</option>
                            <option value="backoffice" ${user.role === 'backoffice' ? 'selected' : ''}>Backoffice</option>
                            <option value="supervisor" ${user.role === 'supervisor' ? 'selected' : ''}>Supervisor</option>
                            <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrador</option>
                        </select>
                    </div>
                    <div class="form-group"><label>Activo</label><select id="edit-user-active"><option value="true" ${user.active ? 'selected' : ''}>Sí</option><option value="false" ${!user.active ? 'selected' : ''}>No</option></select></div>
                    <div class="form-buttons" style="grid-column: 1 / -1;"><button type="submit" class="btn btn-primary">Guardar</button></div>
                </form>
            `;
            openModal('modal-venta');
            document.getElementById('edit-user-form').addEventListener('submit', (e) => {
                e.preventDefault();
                user.name = document.getElementById('edit-user-name').value;
                user.email = document.getElementById('edit-user-email').value;
                user.role = document.getElementById('edit-user-role').value;
                user.active = document.getElementById('edit-user-active').value === 'true';
                persistLocalState();
                pushStateToBackend();
                closeModal('modal-venta');
                loadUsers();
                showNotification('Usuario actualizado', 'success');
            });
        }

        function assignCampaigns(id) {
            showNotification('Use el panel de administración para asignar campañas', 'info');
            document.querySelector('.menu-item[data-page="administracion"]').click();
        }

        // ==================== CALENDARIO ====================
        let currentMonth = new Date().getMonth();
        let currentYear = new Date().getFullYear();

        function loadCalendar() {
            updateCalendarHeader();
            renderCalendar();
            loadEvents();
        }

        function updateCalendarHeader() {
            const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
            document.getElementById('current-month').textContent = `${monthNames[currentMonth]} ${currentYear}`;
        }

        function renderCalendar() {
            const firstDay = new Date(currentYear, currentMonth, 1);
            const lastDay = new Date(currentYear, currentMonth + 1, 0);
            const daysInMonth = lastDay.getDate();
            const startingDay = firstDay.getDay();
            
            const grid = document.getElementById('calendar-grid');
            grid.innerHTML = '';
            
            // Días de la semana
            const weekDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
            weekDays.forEach(day => {
                const dayCell = document.createElement('div');
                dayCell.style.fontWeight = 'bold';
                dayCell.style.color = 'var(--primary)';
                dayCell.textContent = day;
                grid.appendChild(dayCell);
            });
            
            // Días vacíos al inicio
            for (let i = 0; i < startingDay; i++) {
                const emptyCell = document.createElement('div');
                grid.appendChild(emptyCell);
            }
            
            // Días del mes
            const today = new Date();
            for (let day = 1; day <= daysInMonth; day++) {
                const dayCell = document.createElement('div');
                dayCell.className = 'calendar-day';
                dayCell.textContent = day;
                
                // Marcar día actual
                if (day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear()) {
                    dayCell.classList.add('current');
                }
                
                // Marcar días con eventos
                const hasEvent = events.some(event => {
                    const eventDate = new Date(event.date);
                    return eventDate.getDate() === day && 
                           eventDate.getMonth() === currentMonth && 
                           eventDate.getFullYear() === currentYear;
                });
                
                if (hasEvent) {
                    dayCell.classList.add('event');
                }
                
                dayCell.onclick = () => showDayEvents(day);
                grid.appendChild(dayCell);
            }
        }

        function prevMonth() {
            currentMonth--;
            if (currentMonth < 0) {
                currentMonth = 11;
                currentYear--;
            }
            updateCalendarHeader();
            renderCalendar();
            loadEvents();
        }

        function nextMonth() {
            currentMonth++;
            if (currentMonth > 11) {
                currentMonth = 0;
                currentYear++;
            }
            updateCalendarHeader();
            renderCalendar();
            loadEvents();
        }

        function loadEvents() {
            const eventsList = document.getElementById('events-list');
            eventsList.innerHTML = '';
            
            const todayEvents = events.filter(event => {
                const eventDate = new Date(event.date);
                const today = new Date();
                return eventDate.getDate() === today.getDate() && 
                       eventDate.getMonth() === today.getMonth() && 
                       eventDate.getFullYear() === today.getFullYear();
            });
            
            if (todayEvents.length === 0) {
                eventsList.innerHTML = `
                    <div style="text-align: center; color: var(--gray); padding: 20px;">
                        <i class="fas fa-calendar-day fa-2x" style="margin-bottom: 10px;"></i>
                        <div>No hay eventos para hoy</div>
                    </div>
                `;
                return;
            }
            
            todayEvents.forEach(event => {
                const eventDiv = document.createElement('div');
                eventDiv.className = 'calendar-event';
                eventDiv.innerHTML = `
                    <div style="display: flex; justify-content: space-between;">
                        <div style="font-weight: bold;">${event.title}</div>
                        <div style="font-size: 12px; color: var(--gray);">${event.time}</div>
                    </div>
                    <div style="font-size: 14px; margin-top: 5px;">${event.description}</div>
                    <div style="font-size: 12px; color: var(--gray); margin-top: 5px;">Con: ${event.with}</div>
                `;
                eventsList.appendChild(eventDiv);
            });
        }

        function showDayEvents(day) {
            const selectedDate = new Date(currentYear, currentMonth, day);
            const dayEvents = events.filter(event => {
                const eventDate = new Date(event.date);
                return eventDate.getDate() === day && 
                       eventDate.getMonth() === currentMonth && 
                       eventDate.getFullYear() === currentYear;
            });
            
            if (dayEvents.length === 0) {
                showNotification(`No hay eventos para el ${day} de ${currentMonth + 1}/${currentYear}`, 'info');
            } else {
                let message = `Eventos para el ${day} de ${currentMonth + 1}/${currentYear}:\n`;
                dayEvents.forEach(event => {
                    message += `\n• ${event.time} - ${event.title}`;
                });
                alert(message);
            }
        }

        function showNewEventModal() {
            document.getElementById('modal-title').textContent = 'Nuevo Evento';
            document.getElementById('modal-body').innerHTML = `
                <form id="new-event-form" class="form-grid">
                    <div class="form-group"><label>Título *</label><input id="new-event-title" required></div>
                    <div class="form-group"><label>Con</label><input id="new-event-with"></div>
                    <div class="form-group"><label>Fecha *</label><input id="new-event-date" type="date" required></div>
                    <div class="form-group"><label>Hora</label><input id="new-event-time" type="time"></div>
                    <div class="form-group" style="grid-column: 1 / -1;"><label>Descripción</label><textarea id="new-event-description" rows="3"></textarea></div>
                    <div class="form-buttons" style="grid-column: 1 / -1;"><button type="submit" class="btn btn-primary">Guardar evento</button></div>
                </form>
            `;
            openModal('modal-venta');
            document.getElementById('new-event-form').addEventListener('submit', (e) => {
                e.preventDefault();
                events.push({
                    id: events.length ? Math.max(...events.map(ev => ev.id)) + 1 : 1,
                    title: document.getElementById('new-event-title').value,
                    description: document.getElementById('new-event-description').value,
                    date: document.getElementById('new-event-date').value,
                    time: document.getElementById('new-event-time').value || '09:00',
                    with: document.getElementById('new-event-with').value || 'Sin asignar'
                });
                persistLocalState();
                pushStateToBackend();
                closeModal('modal-venta');
                loadCalendar();
                showNotification('Evento creado', 'success');
            });
        }

        // ==================== REPORTES ====================
        function loadReports() {
            // Configurar evento para mostrar/ocultar rango personalizado
            document.getElementById('report-period').addEventListener('change', function() {
                const customRange = document.getElementById('custom-date-range');
                customRange.style.display = this.value === 'custom' ? 'block' : 'none';
            });
        }

        function updateReportFilters() {
            const reportType = document.getElementById('report-type').value;
            // Aquí podrías actualizar filtros adicionales según el tipo de reporte
        }

        function generateReport(type = null) {
            const reportType = type || document.getElementById('report-type').value;
            const period = document.getElementById('report-period').value;
            
            let filteredSales = [...sales];
            
            // Filtrar por período
            const now = new Date();
            switch(period) {
                case 'today':
                    filteredSales = filteredSales.filter(s => s.fecha === now.toISOString().split('T')[0]);
                    break;
                case 'week':
                    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    filteredSales = filteredSales.filter(s => new Date(s.fecha) >= weekAgo);
                    break;
                case 'month':
                    filteredSales = filteredSales.filter(s => {
                        const saleDate = new Date(s.fecha);
                        return saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear();
                    });
                    break;
                case 'year':
                    filteredSales = filteredSales.filter(s => {
                        const saleDate = new Date(s.fecha);
                        return saleDate.getFullYear() === now.getFullYear();
                    });
                    break;
                case 'custom':
                    const startDate = document.getElementById('start-date').value;
                    const endDate = document.getElementById('end-date').value;
                    if (startDate && endDate) {
                        filteredSales = filteredSales.filter(s => s.fecha >= startDate && s.fecha <= endDate);
                    }
                    break;
            }
            
            let reportHTML = '';
            
            switch(reportType) {
                case 'sales':
                    reportHTML = generateSalesReport(filteredSales);
                    break;
                case 'clients':
                    reportHTML = generateClientsReport(filteredSales);
                    break;
                case 'comission':
                    reportHTML = generateComissionReport(filteredSales);
                    break;
                case 'campaign':
                    reportHTML = generateCampaignReport(filteredSales);
                    break;
            }
            
            document.getElementById('report-preview').innerHTML = reportHTML;
            showNotification('Reporte generado exitosamente', 'success');
        }

        function generateSalesReport(salesData) {
            const total = salesData.reduce((sum, sale) => sum + sale.precio, 0);
            const avg = salesData.length > 0 ? total / salesData.length : 0;
            
            return `
                <div style="text-align: center; margin-bottom: 30px;">
                    <h3 style="color: var(--primary);">Reporte de Ventas</h3>
                    <div style="font-size: 14px; color: var(--gray); margin-bottom: 20px;">
                        Periodo: ${document.getElementById('report-period').options[document.getElementById('report-period').selectedIndex].text}
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px;">
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 32px; font-weight: bold; color: var(--primary);">${salesData.length}</div>
                        <div style="font-size: 14px; color: var(--gray);">Total Ventas</div>
                    </div>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 32px; font-weight: bold; color: var(--primary);">$${total.toFixed(2)}</div>
                        <div style="font-size: 14px; color: var(--gray);">Ingreso Total</div>
                    </div>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 32px; font-weight: bold; color: var(--primary);">$${avg.toFixed(2)}</div>
                        <div style="font-size: 14px; color: var(--gray);">Ticket Promedio</div>
                    </div>
                </div>
                
                <h4 style="margin-bottom: 15px; color: var(--primary);">Ventas por Campaña</h4>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 10px;">
                    ${Object.keys(campaigns).map(campaign => {
                        const campaignSales = salesData.filter(s => s.campana === campaign);
                        const campaignTotal = campaignSales.reduce((sum, sale) => sum + sale.precio, 0);
                        const percentage = total > 0 ? (campaignTotal / total * 100).toFixed(1) : 0;
                        
                        return `
                            <div style="margin-bottom: 10px;">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                                    <span style="font-weight: 600;">${campaigns[campaign].name}</span>
                                    <span>$${campaignTotal.toFixed(2)} (${percentage}%)</span>
                                </div>
                                <div style="height: 10px; background: #e0e0e0; border-radius: 5px; overflow: hidden;">
                                    <div style="height: 100%; background: ${campaigns[campaign].color}; width: ${percentage}%;"></div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        function generateClientsReport(salesData) {
            const clients = {};
            salesData.forEach(sale => {
                if (!clients[sale.cliente]) {
                    clients[sale.cliente] = { count: 0, total: 0 };
                }
                clients[sale.cliente].count++;
                clients[sale.cliente].total += sale.precio;
            });
            
            const topClients = Object.entries(clients)
                .map(([name, data]) => ({ name, ...data }))
                .sort((a, b) => b.total - a.total)
                .slice(0, 5);
            
            return `
                <div style="text-align: center; margin-bottom: 30px;">
                    <h3 style="color: var(--primary);">Reporte de Clientes</h3>
                </div>
                
                <h4 style="margin-bottom: 15px; color: var(--primary);">Top 5 Clientes</h4>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 10px;">
                    ${topClients.map((client, index) => `
                        <div style="display: flex; justify-content: space-between; padding: 10px; border-bottom: 1px solid #e0e0e0;">
                            <div>
                                <span style="font-weight: bold; color: var(--primary);">#${index + 1}</span>
                                <span style="margin-left: 10px;">${client.name}</span>
                            </div>
                            <div>
                                <span style="font-weight: 600;">$${client.total.toFixed(2)}</span>
                                <span style="font-size: 12px; color: var(--gray); margin-left: 10px;">(${client.count} compras)</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        function generateComissionReport(salesData) {
            const comissions = {};
            salesData.forEach(sale => {
                if (!comissions[sale.comercial]) {
                    comissions[sale.comercial] = 0;
                }
                const campaign = campaigns[sale.campana];
                comissions[sale.comercial] += sale.precio * (campaign.commission / 100);
            });
            
            const topComissions = Object.entries(comissions)
                .map(([name, total]) => ({ name, total }))
                .sort((a, b) => b.total - a.total);
            
            const totalComissions = topComissions.reduce((sum, c) => sum + c.total, 0);
            
            return `
                <div style="text-align: center; margin-bottom: 30px;">
                    <h3 style="color: var(--primary);">Reporte de Comisiones</h3>
                </div>
                
                <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 20px; text-align: center;">
                    <div style="font-size: 28px; font-weight: bold; color: var(--primary);">$${totalComissions.toFixed(2)}</div>
                    <div style="font-size: 14px; color: var(--gray);">Total en Comisiones</div>
                </div>
                
                <h4 style="margin-bottom: 15px; color: var(--primary);">Comisiones por Comercial</h4>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 10px;">
                    ${topComissions.map((com, index) => `
                        <div style="display: flex; justify-content: space-between; padding: 10px; border-bottom: 1px solid #e0e0e0;">
                            <div>
                                <span style="font-weight: bold; color: var(--primary);">#${index + 1}</span>
                                <span style="margin-left: 10px;">${com.name}</span>
                            </div>
                            <div style="font-weight: 600; color: var(--success);">
                                $${com.total.toFixed(2)}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        function generateCampaignReport(salesData) {
            const campaignData = {};
            Object.keys(campaigns).forEach(campaign => {
                const campaignSales = salesData.filter(s => s.campana === campaign);
                const total = campaignSales.reduce((sum, sale) => sum + sale.precio, 0);
                campaignData[campaign] = {
                    name: campaigns[campaign].name,
                    sales: campaignSales.length,
                    total: total,
                    color: campaigns[campaign].color
                };
            });
            
            return `
                <div style="text-align: center; margin-bottom: 30px;">
                    <h3 style="color: var(--primary);">Reporte de Campañas</h3>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
                    ${Object.values(campaignData).map(campaign => `
                        <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; border-left: 4px solid ${campaign.color}">
                            <h4 style="color: ${campaign.color}; margin-bottom: 10px;">${campaign.name}</h4>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                                <span>Ventas:</span>
                                <span style="font-weight: 600;">${campaign.sales}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                                <span>Ingreso:</span>
                                <span style="font-weight: 600;">$${campaign.total.toFixed(2)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between;">
                                <span>Comisión:</span>
                                <span style="font-weight: 600;">${campaigns[campaign.name.toLowerCase()]?.commission || 0}%</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        // ==================== PANEL DE ADMINISTRACIÓN ====================
        function loadAdminPanel() {
            showAdminTab('users');
            loadCoordinatorCombo();
        }

        function showAdminTab(tab) {
            document.querySelectorAll('.admin-tab').forEach(t => t.style.display = 'none');
            document.getElementById(`admin-${tab}-tab`).style.display = 'block';
            
            // Actualizar estado de botones
            document.querySelectorAll('.admin-tab').forEach((t, i) => {
                const btn = document.querySelectorAll('.admin-tab-button')[i];
                if (btn) btn.classList.remove('active');
            });
        }

        function loadCoordinatorCombo() {
            const combo = document.getElementById('new-coordinator');
            combo.innerHTML = '<option value="">Sin coordinador</option>';
            
            users.forEach(user => {
                if (user.active && user.role === 'supervisor') {
                    combo.innerHTML += `<option value="${user.username}">${user.name}</option>`;
                }
            });
        }

        function toggleCampaignSelection(campaign) {
            const option = document.querySelector(`#admin-campaign-selector .campaign-option[data-campaign="${campaign}"]`);
            option.classList.toggle('selected');
        }

        function createUser() {
            const username = document.getElementById('new-username').value;
            const password = document.getElementById('new-password').value;
            const name = document.getElementById('new-name').value;
            const email = document.getElementById('new-email').value;
            const role = document.getElementById('new-role').value;
            const coordinator = document.getElementById('new-coordinator').value;
            
            if (!username || !password || !name) {
                showNotification('Complete los campos obligatorios', 'error');
                return;
            }
            
            // Obtener campañas seleccionadas
            const selectedCampaigns = [];
            document.querySelectorAll('#admin-campaign-selector .campaign-option.selected').forEach(opt => {
                selectedCampaigns.push(opt.dataset.campaign);
            });
            
            const newUser = {
                id: users.length + 1,
                username: username,
                password: password,
                name: name,
                email: email,
                role: role,
                campaigns: selectedCampaigns,
                coordinator: coordinator,
                active: true,
                avatar: name.charAt(0) + (name.split(' ')[1] ? name.split(' ')[1].charAt(0) : name.charAt(1))
            };
            
            users.push(newUser);
            persistLocalState();
            pushStateToBackend();
            
            // Limpiar formulario
            document.getElementById('new-username').value = '';
            document.getElementById('new-password').value = '';
            document.getElementById('new-name').value = '';
            document.getElementById('new-email').value = '';
            document.getElementById('new-role').value = 'comercial';
            document.getElementById('new-coordinator').value = '';
            document.querySelectorAll('#admin-campaign-selector .campaign-option.selected').forEach(opt => {
                opt.classList.remove('selected');
            });
            
            showNotification('Usuario creado exitosamente', 'success');
            loadUsers();
        }

        function updateCampaignSettings() {
            showNotification('Configuración de campañas guardada', 'success');
        }

        function saveSystemSettings() {
            showNotification('Configuración del sistema guardada', 'success');
        }

        function createBackup() {
            const backupData = {
                users: users,
                sales: sales,
                clients: clients,
                events: events,
                timestamp: new Date().toISOString()
            };
            
            localStorage.setItem('backup', JSON.stringify(backupData));
            document.getElementById('last-backup').value = new Date().toLocaleString();
            showNotification('Backup creado exitosamente', 'success');
        }

        function restoreBackup() {
            const backup = JSON.parse(localStorage.getItem('backup'));
            if (backup) {
                if (confirm('¿Está seguro de restaurar el backup? Se perderán los datos actuales.')) {
                    users = backup.users;
                    sales = backup.sales;
                    clients = backup.clients;
                    events = backup.events;
                    
                    persistLocalState();
                    pushStateToBackend();
                    
                    showNotification('Backup restaurado exitosamente', 'success');
                    location.reload();
                }
            } else {
                showNotification('No hay backup disponible', 'error');
            }
        }

        function exportAllData() {
            const allData = {
                users: users,
                sales: sales,
                clients: clients,
                events: events,
                exportDate: new Date().toISOString()
            };
            
            const dataStr = JSON.stringify(allData, null, 2);
            const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
            const exportFileDefaultName = `ventascrm-backup-${new Date().toISOString().split('T')[0]}.json`;
            
            const linkElement = document.createElement('a');
            linkElement.setAttribute('href', dataUri);
            linkElement.setAttribute('download', exportFileDefaultName);
            linkElement.click();
            
            showNotification('Datos exportados exitosamente', 'success');
        }

        // ==================== UTILIDADES ====================
        function showNotification(message, type = 'info') {
            const notification = document.createElement('div');
            notification.className = `notification ${type}`;
            notification.innerHTML = `
                <div style="display: flex; align-items: center; gap: 10px;">
                    <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
                    <div>${message}</div>
                </div>
            `;
            document.body.appendChild(notification);
            
            setTimeout(() => {
                notification.remove();
            }, 3000);
        }

        function openModal(modalId) {
            document.getElementById(modalId).style.display = 'flex';
        }

        function closeModal(modalId) {
            document.getElementById(modalId).style.display = 'none';
        }

        function showCampaignInfo() {
            openModal('modal-campaign-info');
        }

        function exportToExcel() {
            showNotification('Exportando datos a Excel...', 'info');
            // En un sistema real, aquí implementarías la exportación a Excel
        }

        function toggleNotifications() {
            showNotification('Notificaciones: 3 pendientes', 'info');
        }

        function toggleUserMenu() {
            if (confirm('¿Desea cerrar sesión?')) {
                location.reload();
            }
        }

        // Cerrar modales al hacer click fuera
        document.addEventListener('click', function(e) {
            if (e.target.classList.contains('modal') || e.target.classList.contains('close-modal')) {
                document.querySelectorAll('.modal').forEach(modal => {
                    modal.style.display = 'none';
                });
            }
        });

        // Inicializar datos de ejemplo
        function loadInitialData() {
            if (sales.length === 0) {
                // Datos de ejemplo
                sales = [
                    {
                        id: 1,
                        fecha: '2023-10-15',
                        hora: '14:30',
                        estado: 'finalizado',
                        comercial: 'comercial1',
                        coordinador: 'supervisor1',
                        supervisor: 'supervisor1',
                        cliente: 'María López',
                        nif: '12345678A',
                        telefono: '612345678',
                        email: 'maria@email.com',
                        producto: 'Pack Fibra + Móvil',
                        precio: 45.99,
                        campana: 'vodafone',
                        comentario: 'Cliente satisfecho',
                        documentacion: 'completa'
                    },
                    {
                        id: 2,
                        fecha: '2023-10-16',
                        hora: '10:15',
                        estado: 'validando',
                        comercial: 'comercial1',
                        coordinador: 'supervisor1',
                        supervisor: 'supervisor1',
                        cliente: 'Juan Martínez',
                        nif: '87654321B',
                        telefono: '698765432',
                        email: 'juan@email.com',
                        producto: 'Solo Fibra',
                        precio: 35.50,
                        campana: 'masmovil',
                        comentario: 'Enviar documentación',
                        documentacion: 'pendiente'
                    }
                ];
                persistLocalState();
            }
            
            if (clients.length === 0) {
                clients = [
                    { id: 1, nombre: 'María López', nif: '12345678A', telefono: '612345678', email: 'maria@email.com', ventas: 1, ultimaCompra: '2023-10-15' },
                    { id: 2, nombre: 'Juan Martínez', nif: '87654321B', telefono: '698765432', email: 'juan@email.com', ventas: 1, ultimaCompra: '2023-10-16' }
                ];
                persistLocalState();
                pushStateToBackend();
            }
            
            if (events.length === 0) {
                events = [
                    { id: 1, title: 'Seguimiento cliente', description: 'Llamada de seguimiento', date: new Date().toISOString().split('T')[0], time: '10:00', with: 'María López' },
                    { id: 2, title: 'Reunión equipo', description: 'Revisión semanal', date: new Date().toISOString().split('T')[0], time: '15:00', with: 'Equipo comercial' }
                ];
                persistLocalState();
            }

            pushStateToBackend();
        }

        // Funciones globales
        window.navigateTo = navigateTo;
        window.filterByCampaign = filterByCampaign;
        window.showCampaignInfo = showCampaignInfo;
        window.exportToExcel = exportToExcel;
        window.viewSale = viewSale;
        window.editSale = editSale;
        window.viewClient = viewClient;
        window.editClient = editClient;
        window.showNewUserModal = showNewUserModal;
        window.showNewClientModal = showNewClientModal;
        window.showNewEventModal = showNewEventModal;
        window.filterUsers = filterUsers;
        window.filterSales = filterSales;
        window.prevMonth = prevMonth;
        window.nextMonth = nextMonth;
        window.generateReport = generateReport;
        window.updateReportFilters = updateReportFilters;
        window.showAdminTab = showAdminTab;
        window.toggleCampaignSelection = toggleCampaignSelection;
        window.createUser = createUser;
        window.updateCampaignSettings = updateCampaignSettings;
        window.saveSystemSettings = saveSystemSettings;
        window.createBackup = createBackup;
        window.restoreBackup = restoreBackup;
        window.exportAllData = exportAllData;
        window.toggleNotifications = toggleNotifications;
        window.toggleUserMenu = toggleUserMenu;
    
