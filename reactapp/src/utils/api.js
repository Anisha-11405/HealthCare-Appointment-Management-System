import axios from "axios";

const api = axios.create({
  baseURL: "https://healthcare-backend-pehb.onrender.com", 
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("jwtToken") || 
                localStorage.getItem("authToken") || 
                localStorage.getItem("token");
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log(`🔑 Adding auth token to ${config.method?.toUpperCase()} ${config.url}`);
  } else {
    console.warn(`⚠️ No auth token found for ${config.method?.toUpperCase()} ${config.url}`);
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    console.log(`✅ ${response.config.method?.toUpperCase()} ${response.config.url} - ${response.status}`);
    return response;
  },
  (error) => {
    const method = error.config?.method?.toUpperCase();
    const url = error.config?.url;
    const status = error.response?.status;
    
    console.error(`❌ ${method} ${url} - ${status}`);
    console.error("Error details:", error.response?.data);
    
    if (error.response?.status === 401) {
      console.warn("🔐 Unauthorized - token invalid or expired");
      console.log("Request headers:", error.config?.headers);
      console.log("Response data:", error.response?.data);
      
      localStorage.removeItem("jwtToken");
      localStorage.removeItem("authToken");
      localStorage.removeItem("token");
      
    } else if (error.response?.status === 403) {
      console.warn("🚫 Forbidden - you don't have permission");
      console.log("User role might be insufficient for:", url);
    } else if (error.response?.status === 500) {
      console.error("💥 Server error:", error.response?.data);
    } else if (error.code === "ECONNABORTED") {
      console.error("⏰ Request timeout");
    }
    
    return Promise.reject(error);
  }
);

export default api;
