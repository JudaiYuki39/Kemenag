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

// Helper function to make API calls
async function apiCall(endpoint, options = {}) {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  const defaultOptions = {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    }
  };

  // If FormData is being sent, remove Content-Type header
  if (options.body instanceof FormData) {
    delete defaultOptions.headers['Content-Type'];
  }

  const finalOptions = { ...defaultOptions, ...options };
  
  try {
    const response = await fetch(url, finalOptions);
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
      
      if (response.ok) {
        return await response.json();
      } else {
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
      
      if (response.ok) {
        return await response.json();
      } else {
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
      return await response.json();
    } catch (error) {
      console.error('Connection test failed:', error);
      throw error;
    }
  },

  // Test authentication
  async testAuth() {
    try {
      const response = await apiCall(API_CONFIG.ENDPOINTS.TEST_AUTH);
      return await response.json();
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