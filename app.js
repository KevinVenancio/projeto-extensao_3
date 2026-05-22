import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Configurações do Firebase
const firebaseConfig = {
    apiKey: "AIzaSyCVnvpAftql4yxEZYbStTEtW7HnWSuWwpo",
    authDomain: "ecoemprestimo.firebaseapp.com",
    projectId: "ecoemprestimo",
    storageBucket: "ecoemprestimo.firebasestorage.app",
    messagingSenderId: "400448469361",
    appId: "1:400448469361:web:2e1af04c45ba4acd9d9ed0"
};

//Inicialização do Firebase e Firestore
const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

const app = {
    currentUser: null,
    items: [],

    // --- INICIALIZAÇÃO ---
    init: function() {
        const storedUser = localStorage.getItem('ecoUser');
        if (storedUser) this.currentUser = JSON.parse(storedUser);
        
        this.checkAuth();
        
        if (this.currentUser) {
            this.loadDataRealtime();
        }
    },

    // --- LEITURA DE DADOS EM TEMPO REAL (FIREBASE) ---
    loadDataRealtime: function() {
        onSnapshot(collection(db, "items"), (snapshot) => {
            this.items = [];
            snapshot.forEach((doc) => {
                this.items.push({ id: doc.id, ...doc.data() });
            });
            
            this.items.sort((a, b) => b.createdAt - a.createdAt);
            
            const activeTab = document.querySelector('.tab-content:not(.hidden)');
            if (activeTab) {
                if (activeTab.id === 'tab-feed') this.renderFeed();
                if (activeTab.id === 'tab-my-items') this.renderMyItems();
                if (activeTab.id === 'tab-borrows') this.renderMyBorrows();
            }
        }, (error) => {
            console.error("Erro ao escutar dados:", error);
            alert("Não foi possível conectar ao Firebase. Verifique sua conexão e configurações.");
        });
    },

    // --- AUTENTICAÇÃO LOCAL & ADMIN ---
    checkAuth: function() {
        if (this.currentUser) {
            document.getElementById('onboarding-screen').classList.add('hidden');
            const layout = document.getElementById('app-layout');
            layout.classList.remove('hidden');
            layout.classList.add('flex');
            
            document.getElementById('header-username').innerText = this.currentUser.name;
            document.getElementById('profile-display-name').innerText = this.currentUser.name;
            document.getElementById('profile-user-id').innerText = this.currentUser.id;
            
            // Controle visual para o Modo Admin
            if (this.currentUser.role === 'admin') {
                document.getElementById('header-admin-badge').classList.remove('hidden');
                document.getElementById('sidebar-admin-badge').classList.remove('hidden');
                document.getElementById('profile-role-name').innerText = "Administrador Master";
                document.getElementById('feed-subtitle').innerText = "Todos os itens do sistema (Modo Gestão)";
            } else {
                document.getElementById('header-admin-badge').classList.add('hidden');
                document.getElementById('sidebar-admin-badge').classList.add('hidden');
                document.getElementById('profile-role-name').innerText = "Membro da Comunidade";
                document.getElementById('feed-subtitle').innerText = "Itens disponíveis na nuvem";
            }
            
            this.switchTab('tab-feed');
        } else {
            document.getElementById('onboarding-screen').classList.remove('hidden');
            const layout = document.getElementById('app-layout');
            layout.classList.add('hidden');
            layout.classList.remove('flex');
        }
    },
    
    login: function() {
        const nameInputRaw = document.getElementById('username-input').value.trim();
        const idInput = document.getElementById('userid-input').value.trim();
        
        if (!nameInputRaw) {
            alert('Por favor, informe seu nome para continuarmos.');
            return;
        }

        let userId = idInput;
        let userName = nameInputRaw;
        let userRole = 'user';

        // Lógica de Proteção do Master Admin via Senha
        if (nameInputRaw.toUpperCase() === 'ADMIN') {
            const pwd = prompt("Área Restrita. Digite a senha de Administrador Master:");
            // Senha definida para o Admin: "eco2026"
            if (pwd === "eco2026") {
                userId = "admin_master_001";
                userName = "Gestor do Sistema";
                userRole = "admin";
            } else {
                alert("Acesso negado. Senha incorreta.");
                return;
            }
        } else {
            // Fluxo para usuários comuns
            if (!userId) {
                userId = 'usr_' + Math.random().toString(36).substr(2, 9);
            } else if (!userId.startsWith('usr_') && !userId.startsWith('admin_')) {
                alert('O ID fornecido parece inválido. Ele deve começar com "usr_".');
                return;
            }
        }
        
        this.currentUser = {
            id: userId,
            name: userName,
            role: userRole
        };
        
        localStorage.setItem('ecoUser', JSON.stringify(this.currentUser));
        this.checkAuth();
        this.loadDataRealtime(); 
    },
    
    // --- LOGOUT SEGURO (MODAL) ---
    showLogoutModal: function() {
        document.getElementById('logout-id-display').innerText = this.currentUser.id;
        this.openModal('modal-logout');
    },

    confirmLogout: function() {
        this.currentUser = null;
        localStorage.removeItem('ecoUser');
        location.reload();
    },

    copyId: function() {
        if(this.currentUser) {
            navigator.clipboard.writeText(this.currentUser.id).then(() => {
                alert("ID copiado com sucesso! Guarde-o para acessar sua conta quando precisar.");
            }).catch(err => {
                prompt("Copie seu ID manualmente abaixo:", this.currentUser.id);
            });
        }
    },

    mockSwitchUser: function() {
        const newName = prompt('Modo Teste: Digite o nome do NOVO usuário (ex: Maria):');
        if(newName) {
            this.currentUser = {
                id: 'usr_' + Math.random().toString(36).substr(2, 9),
                name: newName,
                role: 'user'
            };
            localStorage.setItem('ecoUser', JSON.stringify(this.currentUser));
            location.reload();
        }
    },

    // --- NAVEGAÇÃO RESPONSIVA ---
    switchTab: function(tabId) {
        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
        document.getElementById(tabId).classList.remove('hidden');

        document.querySelectorAll('.nav-btn').forEach(btn => {
            const isDesktop = btn.classList.contains('desktop-btn');
            const isActive = btn.dataset.target === tabId;
            
            if (isDesktop) {
                if (isActive) {
                    btn.classList.add('bg-emerald-50', 'text-emerald-700');
                    btn.classList.remove('text-slate-500', 'hover:bg-slate-50', 'hover:text-slate-800');
                } else {
                    btn.classList.remove('bg-emerald-50', 'text-emerald-700');
                    btn.classList.add('text-slate-500', 'hover:bg-slate-50', 'hover:text-slate-800');
                }
            } else {
                if (isActive) {
                    btn.classList.add('text-emerald-600');
                    btn.classList.remove('text-gray-400');
                } else {
                    btn.classList.remove('text-emerald-600');
                    btn.classList.add('text-gray-400');
                }
            }
        });

        if (tabId === 'tab-feed') this.renderFeed();
        if (tabId === 'tab-my-items') this.renderMyItems();
        if (tabId === 'tab-borrows') this.renderMyBorrows();
    },

    openModal: function(modalId) {
        document.getElementById(modalId).classList.remove('hidden');
    },
    closeModal: function(modalId) {
        document.getElementById(modalId).classList.add('hidden');
    },

    // --- COMPRESSÃO DE IMAGENS ---
    processImageInput: function(fileInputId, callback) {
        const file = document.getElementById(fileInputId).files[0];
        if (!file) return callback(null);

        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 500; 
                const scaleSize = MAX_WIDTH / img.width;
                canvas.width = MAX_WIDTH;
                canvas.height = img.height * scaleSize;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                
                const dataUrl = canvas.toDataURL('image/jpeg', 0.6); 
                callback(dataUrl);
            }
            img.src = event.target.result;
        }
        reader.readAsDataURL(file);
    },

    // --- ESCRITA NA NUVEM (FIREBASE) ---
    saveNewItem: function() {
        const name = document.getElementById('item-name').value.trim();
        const desc = document.getElementById('item-desc').value.trim();
        
        if (!name) { alert("O nome do item é obrigatório."); return; }

        this.processImageInput('item-image', async (base64Image) => {
            const newItemData = {
                ownerId: this.currentUser.id,
                ownerName: this.currentUser.name,
                name: name,
                description: desc,
                image: base64Image || 'https://images.unsplash.com/photo-1580913428706-c311e67898b3?auto=format&fit=crop&w=500&q=80',
                status: 'AVAILABLE',
                borrowerId: null,
                borrowerName: null,
                returnImage: null,
                createdAt: Date.now()
            };
            
            try {
                await addDoc(collection(db, "items"), newItemData);
                this.closeModal('modal-add-item');
                
                document.getElementById('item-name').value = '';
                document.getElementById('item-desc').value = '';
                document.getElementById('item-image').value = '';
                
            } catch (error) {
                console.error("Erro ao salvar:", error);
                alert("Falha ao salvar no banco. Verifique as configurações.");
            }
        });
    },

    requestBorrow: async function(itemId) {
        try {
            const itemRef = doc(db, "items", itemId);
            await updateDoc(itemRef, {
                status: 'AWAITING_APPROVAL',
                borrowerId: this.currentUser.id,
                borrowerName: this.currentUser.name
            });
            alert("Solicitação enviada para a nuvem! Acompanhe na aba 'Meus Empréstimos'.");
        } catch (error) { console.error(error); }
    },

    approveBorrow: async function(itemId) {
        try {
            const itemRef = doc(db, "items", itemId);
            await updateDoc(itemRef, { status: 'BORROWED' });
        } catch (error) { console.error(error); }
    },
    
    deleteItem: async function(itemId) {
        if(confirm('Tem certeza que deseja excluir permanentemente este item da nuvem?')) {
            try {
                await deleteDoc(doc(db, "items", itemId));
            } catch (error) { console.error(error); }
        }
    },
    
    // Função exclusiva do Admin para resetar status de um item preso
    forceResetStatus: async function(itemId) {
        if(confirm('Ação Admin: Deseja forçar o status deste item de volta para "Disponível"?')) {
            try {
                const itemRef = doc(db, "items", itemId);
                await updateDoc(itemRef, {
                    status: 'AVAILABLE',
                    borrowerId: null,
                    borrowerName: null,
                    returnImage: null
                });
                alert("Item resetado com sucesso.");
            } catch (error) { console.error(error); }
        }
    },

    submitReturn: function() {
        const itemId = document.getElementById('return-item-id').value;
        const fileInput = document.getElementById('return-image');
        
        if (fileInput.files.length === 0) {
            alert('É obrigatório enviar uma foto!');
            return;
        }

        this.processImageInput('return-image', async (base64Image) => {
            try {
                const itemRef = doc(db, "items", itemId);
                await updateDoc(itemRef, {
                    status: 'RETURN_PENDING',
                    returnImage: base64Image
                });
                
                this.closeModal('modal-return-item');
                alert('Foto enviada com sucesso! O dono foi notificado.');
            } catch (error) { console.error(error); }
        });
    },

    confirmReceipt: async function() {
        const itemId = document.getElementById('review-item-id').value;
        try {
            const itemRef = doc(db, "items", itemId);
            await updateDoc(itemRef, {
                status: 'AVAILABLE',
                borrowerId: null,
                borrowerName: null,
                returnImage: null
            });
            this.closeModal('modal-review-return');
        } catch (error) { console.error(error); }
    },

    // --- RENDERIZAÇÃO DA TELA ---
    renderFeed: function() {
        const container = document.getElementById('feed-list');
        container.innerHTML = '';
        
        const isAdmin = this.currentUser.role === 'admin';
        
        // Se for admin mostra TUDO. Se for usuário, mostra só disponíveis que não são dele.
        let itemsToShow = isAdmin 
            ? this.items 
            : this.items.filter(i => i.status === 'AVAILABLE' && i.ownerId !== this.currentUser.id);
        
        if (itemsToShow.length === 0) {
            container.innerHTML = `
                <div class="col-span-full flex flex-col items-center justify-center text-slate-400 mt-20">
                    <i class="fa-solid fa-cloud text-6xl mb-4 text-slate-300"></i>
                    <p class="text-lg text-center max-w-sm">Nenhum item disponível na nuvem no momento.</p>
                </div>`;
            return;
        }

        itemsToShow.forEach(item => {
            let adminControlsHTML = '';
            let requestButtonHTML = '';
            let statusLabelHTML = `<div class="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md text-[10px] md:text-xs font-bold text-emerald-700 shadow-sm">Disponível</div>`;

            // Controle de status visual no Modo Admin
            if (isAdmin && item.status !== 'AVAILABLE') {
                let adminStatusText = item.status === 'BORROWED' ? 'Emprestado' : (item.status === 'AWAITING_APPROVAL' ? 'Pendente' : 'Devolvendo');
                statusLabelHTML = `<div class="absolute top-2 right-2 bg-yellow-400/90 backdrop-blur-sm px-2 py-1 rounded-md text-[10px] md:text-xs font-bold text-yellow-900 shadow-sm">${adminStatusText}</div>`;
            }

            // O botão de solicitar normal só aparece se o item estiver disponível
            if (item.status === 'AVAILABLE') {
                requestButtonHTML = `
                    <button onclick="app.requestBorrow('${item.id}')" class="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold py-2.5 rounded-xl text-sm transition-colors mt-4">
                        Solicitar Empréstimo
                    </button>`;
            }

            // Controles Exclusivos do Administrador Master
            if (isAdmin) {
                adminControlsHTML = `
                    <div class="mt-4 pt-4 border-t border-red-100 flex gap-2">
                        <button onclick="app.deleteItem('${item.id}')" class="flex-1 bg-red-100 text-red-700 font-bold py-2 rounded-lg text-xs hover:bg-red-200 transition">Excluir</button>
                        <button onclick="app.forceResetStatus('${item.id}')" class="flex-1 bg-slate-100 text-slate-700 font-bold py-2 rounded-lg text-xs hover:bg-slate-200 transition" title="Voltar item para disponível">Resetar</button>
                    </div>`;
            }

            container.innerHTML += `
                <div class="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-slate-100 overflow-hidden flex flex-col group">
                    <div class="relative overflow-hidden">
                        <img src="${item.image}" class="h-40 md:h-52 w-full object-cover group-hover:scale-105 transition-transform duration-300">
                        ${statusLabelHTML}
                    </div>
                    <div class="p-4 md:p-5 flex-1 flex flex-col justify-between">
                        <div>
                            <h4 class="font-bold text-base md:text-lg text-slate-800 leading-tight mb-1 truncate" title="${item.name}">${item.name}</h4>
                            <p class="text-xs md:text-sm text-slate-500 line-clamp-2 mb-3">${item.description || 'Sem descrição.'}</p>
                            <p class="text-xs font-medium text-slate-400 flex items-center"><i class="fa-solid fa-circle-user mr-1.5 text-slate-300 text-sm"></i> ${item.ownerName}</p>
                        </div>
                        ${requestButtonHTML}
                        ${adminControlsHTML}
                    </div>
                </div>
            `;
        });
    },

    renderMyItems: function() {
        const container = document.getElementById('my-items-list');
        container.innerHTML = '';
        
        const myItems = this.items.filter(i => i.ownerId === this.currentUser.id);

        if (myItems.length === 0) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center text-slate-400 mt-16 bg-white p-10 rounded-3xl border border-dashed border-slate-200">
                    <i class="fa-solid fa-boxes-packing text-5xl mb-4 text-slate-300"></i>
                    <p class="text-center">Você ainda não enviou nenhum item para a nuvem.</p>
                </div>`;
            return;
        }

        myItems.sort((a, b) => {
            if (a.status !== 'AVAILABLE' && b.status === 'AVAILABLE') return -1;
            if (a.status === 'AVAILABLE' && b.status !== 'AVAILABLE') return 1;
            return 0;
        });

        myItems.forEach(item => {
            let actionButton = '';
            let statusBadge = '';
            let highlightClass = '';

            if (item.status === 'AVAILABLE') {
                statusBadge = `<span class="bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs px-2.5 py-1 rounded-md font-bold">Na prateleira (Disponível)</span>`;
                actionButton = `
                    <button onclick="app.showQR('${item.id}')" title="Mostrar QR Code" class="text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 h-10 w-10 md:h-12 md:w-12 rounded-xl transition flex items-center justify-center"><i class="fa-solid fa-qrcode md:text-lg"></i></button>
                    <button onclick="app.deleteItem('${item.id}')" title="Excluir Item" class="text-red-500 hover:text-white bg-red-50 hover:bg-red-500 h-10 w-10 md:h-12 md:w-12 rounded-xl ml-2 transition flex items-center justify-center"><i class="fa-solid fa-trash-can md:text-lg"></i></button>
                `;
            } else if (item.status === 'AWAITING_APPROVAL') {
                highlightClass = 'ring-2 ring-yellow-400 border-transparent';
                statusBadge = `<span class="bg-yellow-100 text-yellow-800 text-xs px-2.5 py-1 rounded-md font-bold flex items-center"><span class="w-2 h-2 rounded-full bg-yellow-500 mr-1.5 animate-pulse"></span> Solicitado por ${item.borrowerName}</span>`;
                actionButton = `<button onclick="app.approveBorrow('${item.id}')" class="w-full md:w-auto bg-emerald-600 text-white px-5 py-2.5 md:py-3 rounded-xl text-sm font-bold shadow hover:bg-emerald-700 transition">Aprovar Empréstimo</button>`;
            } else if (item.status === 'BORROWED') {
                highlightClass = 'border-blue-100 bg-blue-50/30';
                statusBadge = `<span class="bg-blue-100 text-blue-700 text-xs px-2.5 py-1 rounded-md font-bold"><i class="fa-solid fa-handshake-angle mr-1"></i> Com ${item.borrowerName}</span>`;
                actionButton = `<button onclick="app.showQR('${item.id}')" class="text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 h-10 w-10 md:h-12 md:w-12 rounded-xl transition flex items-center justify-center"><i class="fa-solid fa-qrcode md:text-lg"></i></button>`;
            } else if (item.status === 'RETURN_PENDING') {
                highlightClass = 'ring-2 ring-purple-400 border-transparent';
                statusBadge = `<span class="bg-purple-100 text-purple-700 text-xs px-2.5 py-1 rounded-md font-bold flex items-center"><i class="fa-solid fa-camera mr-1.5"></i> Devolução Pendente</span>`;
                actionButton = `<button onclick="app.openReviewModal('${item.id}')" class="w-full md:w-auto bg-purple-600 text-white px-5 py-2.5 md:py-3 rounded-xl text-sm font-bold shadow hover:bg-purple-700 transition">Conferir Foto e Receber</button>`;
            }

            container.innerHTML += `
                <div class="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 md:gap-5 md:items-center transition-all ${highlightClass}">
                    <img src="${item.image}" class="w-20 h-20 md:w-28 md:h-28 object-cover rounded-xl border border-slate-100 shrink-0">
                    <div class="flex-1">
                        <h4 class="font-bold text-slate-800 text-lg md:text-xl mb-2">${item.name}</h4>
                        <div class="inline-block">${statusBadge}</div>
                    </div>
                    <div class="flex gap-2 mt-2 md:mt-0 justify-end md:justify-start">
                        ${actionButton}
                    </div>
                </div>
            `;
        });
    },

    renderMyBorrows: function() {
        const container = document.getElementById('my-borrows-list');
        container.innerHTML = '';
        
        const borrowedItems = this.items.filter(i => i.borrowerId === this.currentUser.id);

        if (borrowedItems.length === 0) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center text-slate-400 mt-16 bg-white p-10 rounded-3xl border border-dashed border-slate-200">
                    <i class="fa-solid fa-hands-holding-child text-5xl mb-4 text-slate-300"></i>
                    <p class="text-center">Você não solicitou nem possui itens emprestados no momento.</p>
                </div>`;
            return;
        }

        borrowedItems.forEach(item => {
            let actionHTML = '';
            let statusText = '';

            if (item.status === 'AWAITING_APPROVAL') {
                statusText = `<span class="text-yellow-600 bg-yellow-50 px-3 py-1 rounded-lg text-sm font-bold flex items-center w-fit"><i class="fa-solid fa-clock mr-2"></i> Aguardando aprovação</span>`;
            } else if (item.status === 'BORROWED') {
                statusText = `<span class="text-blue-600 bg-blue-50 px-3 py-1 rounded-lg text-sm font-bold flex items-center w-fit"><i class="fa-solid fa-check-circle mr-2"></i> Emprestado para você</span>`;
                actionHTML = `<button onclick="app.openReturnModal('${item.id}')" class="mt-4 md:mt-0 w-full md:w-auto bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 md:px-6 md:py-3 rounded-xl text-sm transition">Devolver Item (Tirar Foto)</button>`;
            } else if (item.status === 'RETURN_PENDING') {
                statusText = `<span class="text-purple-600 bg-purple-50 px-3 py-1 rounded-lg text-sm font-bold flex items-center w-fit"><i class="fa-solid fa-check-double mr-2"></i> Foto enviada. Aguardando confirmação.</span>`;
            }

            container.innerHTML += `
                <div class="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center gap-4 md:gap-6 md:justify-between">
                    <div class="flex gap-4 md:gap-5 items-center">
                        <img src="${item.image}" class="w-16 h-16 md:w-20 md:h-20 object-cover rounded-xl border border-slate-100 shrink-0">
                        <div>
                            <h4 class="font-bold text-slate-800 text-lg md:text-xl">${item.name}</h4>
                            <p class="text-sm text-slate-500 mb-2 mt-1"><i class="fa-solid fa-circle-user mr-1 text-slate-300"></i> Dono: <span class="font-medium text-slate-700">${item.ownerName}</span></p>
                            ${statusText}
                        </div>
                    </div>
                    ${actionHTML}
                </div>
            `;
        });
    },

    openReviewModal: function(itemId) {
        const item = this.items.find(i => i.id === itemId);
        if (item) {
            document.getElementById('review-item-id').value = item.id;
            document.getElementById('review-return-image').src = item.returnImage;
            this.openModal('modal-review-return');
        }
    },

    showQR: function(itemId) {
        const container = document.getElementById('qrcode-container');
        container.innerHTML = '';
        
        new QRCode(container, {
            text: `ecoinventario://item/${itemId}`,
            width: 180,
            height: 180,
            colorDark : "#0f172a", 
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.H
        });
        
        this.openModal('modal-qrcode');
    }
};

window.app = app;

document.addEventListener('DOMContentLoaded', () => {
    app.init();
});