document.addEventListener('DOMContentLoaded', () => {
    
    const USE_MOCK_API = true; 
    const API_BASE_URL = 'http://localhost:5501/api'; 
    localStorage.removeItem('ums_token');
    localStorage.removeItem('ums_user');
    let sessionToken = null;
    let currentUser = null;
    const DB_KEY_USERS = 'ums_db_users';
    const DB_KEY_AUTH = 'ums_db_auth';
    const getStoredUsers = () => {
        const stored = localStorage.getItem(DB_KEY_USERS);
        if (stored) {
            return JSON.parse(stored);
        } else {
            const defaults = [
                { id: 1, name: "Alice Johnson", email: "alice@example.com", department: "Engineering", status: "Active" },
                { id: 2, name: "Bob Smith", email: "bob@example.com", department: "Marketing", status: "Active" },
                { id: 3, name: "Carol Davis", email: "carol@example.com", department: "Sales", status: "Inactive" },
                { id: 4, name: "David Wilson", email: "david@example.com", department: "Human Resources", status: "Active" },
                { id: 5, name: "Eva Brown", email: "eva@example.com", department: "Finance", status: "Active" }
            ];
            localStorage.setItem(DB_KEY_USERS, JSON.stringify(defaults));
            return defaults;
        }
    };

    const setStoredUsers = (users) => {
        localStorage.setItem(DB_KEY_USERS, JSON.stringify(users));
    };

    const getStoredAuth = () => {
        const stored = localStorage.getItem(DB_KEY_AUTH);
        return stored ? JSON.parse(stored) : [];
    };

    const setStoredAuth = (auth) => {
        localStorage.setItem(DB_KEY_AUTH, JSON.stringify(auth));
    };
    const getNextId = (users) => {
        if (users.length === 0) return 1;
        const maxId = users.reduce((max, user) => {
            return (user.id > max) ? user.id : max;
        }, 0);
        return maxId + 1;
    };

    const getSafeValue = (value, fallback) => {
        return (value !== null && value !== undefined && value !== '') ? value : fallback;
    };
    const mockAxios = {
        get: (url) => new Promise((resolve) => {
            setTimeout(() => {
                if (url.includes('/users')) {
                    const users = getStoredUsers();
                    const sortedUsers = users.sort((a, b) => a.id - b.id);
                    resolve({ data: sortedUsers });
                } else if (url.match(/\/users\/\d+/)) {
                    const id = parseInt(url.split('/').pop());
                    const users = getStoredUsers();
                    const user = users.find(u => u.id === id);
                    resolve({ data: user ? { ...user } : null });
                } else {
                    resolve({ data: {} });
                }
            }, 500); 
        }),
        post: (url, payload) => new Promise((resolve, reject) => {
            setTimeout(() => {
                if (url.includes('/login')) {
                    if (!payload.email || !payload.password) {
                        return reject({ response: { data: { message: "Please enter email and password." } } });
                    }
                    const authList = getStoredAuth();
                    const account = authList.find(acc => acc.email === payload.email);
                    
                    if (account) {
                        if (account.password === payload.password) {
                            const userList = getStoredUsers();
                            const userDetails = userList.find(u => u.email === payload.email);
                            
                            const userToLogin = userDetails || {
                                id: account.userId,
                                name: payload.email.split('@')[0], 
                                email: account.email,
                                department: "General",
                                status: "Active"
                            };
                            resolve({ 
                                data: { 
                                    token: "fake-jwt-token-" + Date.now(), 
                                    user: { ...userToLogin } 
                                } 
                            });
                        } else {
                            reject({ response: { data: { message: "Invalid credentials (Incorrect password)." } } });
                        }
                    } else {
                        reject({ response: { data: { message: "Invalid credentials (Email not found)." } } });
                    }
                } else if (url.includes('/signup')) {
                    const authList = getStoredAuth();
                    const existingAuth = authList.find(acc => acc.email === payload.email);
                    const users = getStoredUsers();
                    const existingUser = users.find(u => u.email === payload.email);
                    if (existingAuth || existingUser) {
                        return reject({ response: { data: { message: "Email address already in use" } } });
                    }

                    const newUserId = getNextId(users);
                    authList.push({
                        email: payload.email,
                        password: payload.password,
                        userId: newUserId
                    });
                    setStoredAuth(authList);

                    const newUser = {
                        id: newUserId,
                        name: getSafeValue(payload.name, "New User"),
                        email: payload.email,
                        department: getSafeValue(payload.department, "General"), 
                        status: getSafeValue(payload.status, "Active")
                    };
                    users.push(newUser);
                    setStoredUsers(users);

                    resolve({ 
                        data: { 
                            token: "fake-jwt-token-new", 
                            user: { ...newUser } 
                        } 
                    });
                } else if (url.includes('/users')) {
                    const users = getStoredUsers();
                    const newUserId = getNextId(users);

                    const newUser = {
                        id: newUserId,
                        name: getSafeValue(payload.name, "Unknown"),
                        email: getSafeValue(payload.email, "unknown@example.com"),
                        department: getSafeValue(payload.department, "General"),
                        status: getSafeValue(payload.status, "Active")
                    };
                    users.push(newUser);
                    setStoredUsers(users);
                    resolve({ data: { ...newUser } });
                }
            }, 500);
        }),
        put: (url, payload) => new Promise((resolve, reject) => {
            setTimeout(() => {
                if (url.includes('/users')) {
                    const id = parseInt(url.split('/').pop());
                    const users = getStoredUsers();
                    const index = users.findIndex(u => u.id === id);
                    
                    if (index !== -1) {
                        users[index] = { 
                            ...users[index],
                            name: getSafeValue(payload.name, users[index].name),
                            email: getSafeValue(payload.email, users[index].email),
                            department: getSafeValue(payload.department, users[index].department),
                            status: getSafeValue(payload.status, users[index].status)
                        };
                        setStoredUsers(users); 
                        resolve({ data: { ...users[index] } });
                    } else {
                        reject({ response: { data: { message: "User not found" } } });
                    }
                }
            }, 500);
        }),
        delete: (url) => new Promise((resolve) => {
            setTimeout(() => {
                if (url.includes('/users')) {
                    const id = parseInt(url.split('/').pop());
                    let users = getStoredUsers();
                    users = users.filter(u => u.id !== id);
                    setStoredUsers(users);
                    resolve({ data: { success: true } });
                }
            }, 500);
        })
    };

    const api = USE_MOCK_API ? mockAxios : axios;
    if (!USE_MOCK_API) {
        axios.interceptors.request.use(config => {
            if (sessionToken) config.headers.Authorization = `Bearer ${sessionToken}`;
            return config;
        });
    }
    function showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) return;
        const bgClass = type === 'success' ? 'text-bg-success' : 'text-bg-danger';
        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
            <div class="toast align-items-center ${bgClass} border-0 show" role="alert">
                <div class="d-flex">
                    <div class="toast-body">${message}</div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
                </div>
            </div>`;
        toastContainer.appendChild(wrapper.firstElementChild);
        setTimeout(() => { const t = toastContainer.firstElementChild; if(t) t.remove(); }, 3000);
    }

    function setLoading(btnId, isLoading) {
        const btn = document.getElementById(btnId);
        if(!btn) return;
        const spinner = btn.querySelector('.spinner-border');
        if (isLoading) { btn.disabled = true; if(spinner) spinner.classList.remove('d-none'); } 
        else { btn.disabled = false; if(spinner) spinner.classList.add('d-none'); }
    }

    function validateForm(form) {
        if (!form.checkValidity()) { form.classList.add('was-validated'); return false; }
        return true;
    }
    const authView = document.getElementById('auth-view');
    const dashboardView = document.getElementById('dashboard-view');
    const loginSection = document.getElementById('login-section');
    const signupSection = document.getElementById('signup-section');

    if (sessionToken) showDashboard(); else showAuth();

    function showAuth() {
        authView.classList.remove('d-none'); dashboardView.classList.add('d-none');
        loginSection.classList.remove('d-none'); signupSection.classList.add('d-none');
    }
    function showDashboard() {
        authView.classList.add('d-none'); dashboardView.classList.remove('d-none');
        loadUserInfo(); fetchUsers(); showListPage();
    }
    document.getElementById('showSignupBtn').addEventListener('click', (e) => {
        e.preventDefault();
        loginSection.classList.add('d-none'); signupSection.classList.remove('d-none');
        document.getElementById('loginForm').reset(); document.getElementById('signupForm').reset();
        document.getElementById('loginForm').classList.remove('was-validated'); 
        document.getElementById('signupForm').classList.remove('was-validated');
    });

    document.getElementById('showLoginBtn').addEventListener('click', (e) => {
        e.preventDefault();
        signupSection.classList.add('d-none'); loginSection.classList.remove('d-none');
    });

    document.getElementById('signupForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validateForm(e.target)) return;

        const nameInput = document.getElementById('signupName');
        const nameValue = nameInput.value;

        // ---------------------------------------------------------
        // VALIDATION: Name must contain only alphabets and spaces
        // ---------------------------------------------------------
        const nameRegex = /^[A-Za-z\s]+$/;

        if (!nameRegex.test(nameValue)) {
            nameInput.classList.add('is-invalid');
            // We assume there is an element immediately after the input for the error message,
            // or we set the text content if it exists.
            const feedback = nameInput.nextElementSibling;
            if (feedback && feedback.classList.contains('invalid-feedback')) {
                feedback.innerText = "Name must contain only letters and spaces.";
            } else {
                // Fallback if structure differs slightly
                showToast('Name must contain only letters and spaces.', 'error');
            }
            return;
        } else {
            nameInput.classList.remove('is-invalid');
        }

        const p1 = document.getElementById('signupPassword').value;
        const p2 = document.getElementById('signupConfirmPassword').value;
        if (p1 !== p2) {
            const el = document.getElementById('signupConfirmPassword');
            el.classList.add('is-invalid'); el.nextElementSibling.innerText = "Passwords do not match."; return; 
        }
        try {
            setLoading('signupBtn', true);
            const response = await api.post(`${API_BASE_URL}/signup`, { 
                name: document.getElementById('signupName').value,
                email: document.getElementById('signupEmail').value,
                password: p1
            });
            showToast('Signup Successful! Please login.');
            e.target.reset(); e.target.classList.remove('was-validated');
            document.getElementById('showLoginBtn').click();
        } catch (error) {
            showToast(error.response?.data?.message || 'Signup failed.', 'error');
        } finally { setLoading('signupBtn', false); }
    });

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validateForm(e.target)) return;
        try {
            setLoading('loginBtn', true);
            const response = await api.post(`${API_BASE_URL}/login`, { 
                email: document.getElementById('loginEmail').value,
                password: document.getElementById('loginPassword').value
            });
            const { token, user } = response.data;
            sessionToken = token; currentUser = user;
            localStorage.setItem('ums_token', token);
            localStorage.setItem('ums_user', JSON.stringify(user));
            showToast('Login Successful!'); showDashboard();
        } catch (error) {
            showToast(error.response?.data?.message || 'Login failed.', 'error');
        } finally { setLoading('loginBtn', false); }
    });
    // 8. DASHBOARD LOGIC
    function loadUserInfo() {
        if (currentUser) {
            const el = document.getElementById('welcomeUser');
            if(el) {
                el.innerHTML = `Welcome, <strong>${currentUser.name}</strong> ID${currentUser.id}`;
            }
            const tokenStatus = document.getElementById('tokenStatus');
            if(tokenStatus) {
                tokenStatus.innerHTML = '<i class="bi bi-check-circle-fill"></i> Token Active';
                tokenStatus.style.display = 'inline-block';
            }
            const pEl = document.getElementById('profileName');
            if(pEl) pEl.value = currentUser.name;
        }
    }
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        sessionToken = null; 
        currentUser = null;
        localStorage.removeItem('ums_token'); 
        localStorage.removeItem('ums_user');
        showToast('Logged out'); 
        setTimeout(() => window.location.reload(), 1000);
    });

    window.showAddUserPage = function() {
        document.getElementById('user-list-page').classList.add('d-none');
        document.getElementById('manage-user-page').classList.remove('d-none');
        const form = document.getElementById('manageUserForm');
        form.reset(); form.classList.remove('was-validated');
        document.getElementById('manageUserId').value = '';
        document.getElementById('manageUserPageTitle').textContent = 'Add New User';
        document.querySelector('#saveUserBtn .btn-text').textContent = 'Save User';
    };

    window.showListPage = function() {
        document.getElementById('manage-user-page').classList.add('d-none');
        document.getElementById('user-list-page').classList.remove('d-none');
        fetchUsers();
    };

    window.editUserPage = function(id) {
        document.getElementById('user-list-page').classList.add('d-none');
        document.getElementById('manage-user-page').classList.remove('d-none');
        fetchUserDataAndPopulate(id);
    };

    async function fetchUserDataAndPopulate(id) {
        try {
            const response = await api.get(`${API_BASE_URL}/users/${id}`);
            const user = response.data;
            
            if (!user) { 
                showToast('User data not found', 'error'); 
                showListPage(); 
                return; 
            }

            const dbName = user.name || "User"; 
            const dbId = user.id || id; 

            document.getElementById('manageUserId').value = dbId;
            document.getElementById('manageName').value = dbName;
            document.getElementById('manageEmail').value = user.email || "";
            document.getElementById('manageDept').value = user.department || "Engineering";
            document.getElementById('manageStatus').value = user.status || "Active";
            
            document.getElementById('manageUserPageTitle').textContent = `Edit User: ${dbName} (ID: ${dbId})`;
            document.querySelector('#saveUserBtn .btn-text').textContent = 'Update User';
        } catch (error) {
            showToast('Failed to load user details', 'error'); showListPage();
        }
    }

    async function fetchUsers() {
        const tbody = document.getElementById('userTableBody');
        const emptyState = document.getElementById('emptyState');
        const loadingState = document.getElementById('loadingState');
        
        tbody.innerHTML = ''; 
        
        emptyState.classList.add('d-none'); loadingState.classList.remove('d-none');

        try {
            const response = await api.get(`${API_BASE_URL}/users`);
            const users = response.data;
            loadingState.classList.add('d-none');

            if (!users || users.length === 0) { emptyState.classList.remove('d-none'); return; }

            users.forEach(user => {
                if (!user) return;

                const tr = document.createElement('tr');
                tr.setAttribute('data-id', user.id);

                const dotClass = user.status === 'Active' ? 'active' : 'inactive';
                
                tr.innerHTML = `
                    <td class="text-muted ps-4">${user.id}</td>
                    <td class="fw-bold text-dark">${user.name}</td>
                    <td>${user.email}</td>
                    <td><span class="dept-badge">${user.department}</span></td>
                    <td>
                        <span class="status-dot ${dotClass}"></span>
                        <span class="status-text">${user.status}</span>
                    </td>
                    <td class="text-end pe-4">
                        <button class="btn btn-sm btn-outline-primary me-1" onclick="editUserPage('${user.id}')">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteUser('${user.id}')">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                `;

                const existingRow = tbody.querySelector(`tr[data-id='${user.id}']`);
                if (existingRow) {
                    tbody.replaceChild(tr, existingRow);
                } else {
                    tbody.appendChild(tr);
                }
            });
        } catch (error) {
            loadingState.classList.add('d-none'); showToast('Failed to load users', 'error');
        }
    }

    document.getElementById('saveUserBtn').addEventListener('click', async (e) => {
        e.preventDefault(); 
        const form = document.getElementById('manageUserForm');
        if (!validateForm(form)) return;

        const id = document.getElementById('manageUserId').value;
        const userData = {
            name: document.getElementById('manageName').value,
            email: document.getElementById('manageEmail').value,
            department: document.getElementById('manageDept').value,
            status: document.getElementById('manageStatus').value
        };

        try {
            setLoading('saveUserBtn', true);
            
            if (id) { 
                await api.put(`${API_BASE_URL}/users/${id}`, userData); 
                showToast('User updated successfully'); 
                fetchUsers();
                showListPage();
            } else { 
                await api.post(`${API_BASE_URL}/users`, userData); 
                showToast('User created successfully'); 
                showListPage(); 
            }
        } catch (error) { 
            showToast('Operation failed', 'error'); 
        } finally { 
            setLoading('saveUserBtn', false); 
        }
    });

    window.deleteUser = async function(id) {
        if(!confirm('Are you sure?')) return;
        try { 
            await api.delete(`${API_BASE_URL}/users/${id}`); 
            
            const rowToRemove = document.querySelector(`tr[data-id='${id}']`);
            if(rowToRemove) rowToRemove.remove();
            
            fetchUsers(); 
        } 
        catch (error) { showToast('Delete failed', 'error'); }
    };

    document.getElementById('saveProfileBtn').addEventListener('click', async () => {
        const name = document.getElementById('profileName').value;
        if(!name) return;
        try {
            await api.put(`${API_BASE_URL}/users/${currentUser.id}`, { name });
            currentUser.name = name;
            localStorage.setItem('ums_user', JSON.stringify(currentUser));
            
            if(document.getElementById('welcomeUser')) {
                document.getElementById('welcomeUser').innerHTML = `Welcome, <strong>${currentUser.name}</strong> ID${currentUser.id}`;
            }
            const modalEl = document.getElementById('editProfileModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if(modal) modal.hide();
            showToast('Profile updated');
        } catch (error) { showToast('Update failed', 'error'); }
    });
});