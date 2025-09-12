// API Configuration
const API_CONFIG = {
  BASE_URL: 'http://localhost:5000', // Your backend server
  ENDPOINTS: {
    PROFILE: '/api/user/profile',
    PROFILE_UPDATE: '/api/user/profile/update',
    TEST: '/test',
    TEST_AUTH: '/api/user/test-auth'
  }
};

// Helper function to get JWT token from storage
function getAuthToken() {
  return localStorage.getItem('token') || 
         localStorage.getItem('authToken') || 
         sessionStorage.getItem('token') || 
         sessionStorage.getItem('authToken');
}

// Helper function to make API calls
async function apiCall(endpoint, options = {}) {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  const token = getAuthToken();
  
  const defaultOptions = {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    }
  };

  // Add Authorization header if token exists
  if (token) {
    defaultOptions.headers['Authorization'] = `Bearer ${token}`;
  }

  // If FormData is being sent, remove Content-Type header
  if (options.body instanceof FormData) {
    delete defaultOptions.headers['Content-Type'];
    // But keep the Authorization header for FormData requests
    if (token) {
      defaultOptions.headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const finalOptions = { ...defaultOptions, ...options };
  
  console.log('Making API call to:', url);
  console.log('With token:', !!token);
  console.log('Headers:', finalOptions.headers);
  
  try {
    const response = await fetch(url, finalOptions);
    
    // Handle 401 responses globally
    if (response.status === 401) {
      console.log('Authentication failed - redirecting to login');
      alert('Sesi telah berakhir. Silakan login kembali.');
      window.location.href = 'login.html';
      return;
    }
    
    return response;
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
}

// Fungsi toggle untuk sidebar
function toggleSidebar() {
  document.querySelector(".sidebar").classList.toggle("hide");
  document.querySelector(".main-content").classList.toggle("full");
}

// Auto include sidebar dan topbar modular
window.addEventListener("DOMContentLoaded", () => {
  // Debug: Check if token exists on page load
  console.log('=== TOKEN DEBUG ON PAGE LOAD ===');
  console.log('localStorage token:', localStorage.getItem('token'));
  console.log('localStorage authToken:', localStorage.getItem('authToken'));
  console.log('sessionStorage token:', sessionStorage.getItem('token'));
  console.log('sessionStorage authToken:', sessionStorage.getItem('authToken'));
  console.log('All localStorage keys:', Object.keys(localStorage));
  console.log('================================');

  // Load sidebar
  fetch("components/sidebar.html")
  .then(res => res.text())
  .then(data => {
    document.getElementById("sidebar-container").innerHTML = data;

    // Setelah sidebar dimuat, aktifkan tombol toggle
    const toggleBtn = document.querySelector(".toggle-btn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", toggleSidebar);
    }
  })
  .catch(error => {
    console.error("Error loading sidebar:", error);
  });

  // Load topbar
  fetch("components/topbar.html")
    .then(res => res.text())
    .then(data => {
      document.getElementById("topbar-container").innerHTML = data;

      // Setelah topbar dimuat, pastikan tombol toggle aktif
      const toggleBtn = document.querySelector(".hamburger");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", toggleSidebar);
      }
    })
    .catch(error => {
      console.error("Error loading topbar:", error);
    });
});

// Global functions for profile management
window.profileAPI = {
  // Get current user profile
  async getCurrentProfile() {
    try {
      const response = await apiCall(API_CONFIG.ENDPOINTS.PROFILE);
      
      if (response && response.ok) {
        return await response.json();
      } else if (response) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get profile');
      }
    } catch (error) {
      console.error('Get profile error:', error);
      throw error;
    }
  },

  // Update current user profile
  async updateProfile(formData) {
    try {
      const response = await apiCall(API_CONFIG.ENDPOINTS.PROFILE_UPDATE, {
        method: 'PUT',
        body: formData
      });
      
      if (response && response.ok) {
        return await response.json();
      } else if (response) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  },

  // Test backend connection
  async testConnection() {
    try {
      const response = await apiCall(API_CONFIG.ENDPOINTS.TEST);
      if (response) {
        return await response.json();
      }
    } catch (error) {
      console.error('Connection test failed:', error);
      throw error;
    }
  },

  // Test authentication
  async testAuth() {
    try {
      const response = await apiCall(API_CONFIG.ENDPOINTS.TEST_AUTH);
      if (response) {
        return await response.json();
      }
    } catch (error) {
      console.error('Auth test failed:', error);
      throw error;
    }
  },

  // Get image URL for profile photos
  getImageUrl(filename) {
    if (!filename || filename === 'default.png') {
      return 'assets/foto-admin.jpg'; // Default fallback
    }
    return `${API_CONFIG.BASE_URL}/uploads/${filename}`;
  }
};