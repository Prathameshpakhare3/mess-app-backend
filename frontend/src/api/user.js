import { api } from "./client";

export const authApi = {
  sendOTP: (data) => api.post("/otp/send", data),
  verifyOTP: (data) => api.post("/otp/verify", data),
  registerAdmin: (data) => api.post("/admin/register", data),
  loginAdmin: (data) => api.post("/admin/login", data),
  registerUser: (data) => api.post("/user/register", data),
  loginUser: (data) => api.post("/user/login", data),
};

export const publicApi = {
  health: () => api.get("/health"),
  messes: () => api.get("/messes"),
  mess: (id) => api.get(`/messes/${id}`),
  menu: (id, mealType) => api.get(`/menu/${id}`, { params: { meal_type: mealType } }),
};

export const adminApi = {
  updateProfile: (data) => api.patch("/admin/profile", data),
  uploadLogo: (file) => upload("/admin/upload/logo", file),
  uploadMenuImage: (file) => upload("/admin/upload/menu-image", file),
  menuItems: () => api.get("/admin/menu-items"),
  menuItem: (id) => api.get(`/admin/menu-items/${id}`),
  createMenuItem: (data) => api.post("/admin/menu-items", data),
  updateMenuItem: (id, data) => api.put(`/admin/menu-items/${id}`, data),
  deleteMenuItem: (id) => api.delete(`/admin/menu-items/${id}`),
  publishDailyMenu: (data) => api.post("/admin/daily-menu", data),
  orders: () => api.get("/admin/orders"),
  order: (id) => api.get(`/admin/orders/${id}`),
  updateOrderStatus: (id, status) => api.patch(`/admin/orders/${id}/status`, { status }),
};

export const customerApi = {
  placeOrder: (data) => api.post("/user/orders", data),
  orders: () => api.get("/user/orders"),
  order: (id) => api.get(`/user/orders/${id}`),
};

function upload(path, file) {
  const form = new FormData();
  form.append("image", file);
  return api.post(path, form);
}