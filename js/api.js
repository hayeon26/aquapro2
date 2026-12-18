async function api(path, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
    };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // Create a controller to prevent infinite hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds

    let res;
    try {
        res = await fetch(`${API_URL}${path}`, { 
            ...options, 
            headers,
            signal: controller.signal 
        });
        clearTimeout(timeoutId);
    } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
            throw new Error('Request timed out. The backend is taking too long to respond. Check your MySQL connection.');
        }
        throw new Error(
            `Cannot reach the AquaPro backend at ${API_URL}. Start it from the backend folder with "npm start" and make sure MySQL is running.`
        );
    }
    
    const data = await res.json().catch(() => ({}));

    if ((res.status === 401 || res.status === 403)
        && !window.location.pathname.includes('login.html')) {
        clearAuth();
        window.location.href = 'login.html';
        throw new Error(data.error || 'Session expired');
    }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
}