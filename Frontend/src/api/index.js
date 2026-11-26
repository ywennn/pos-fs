import apiClient from "./axios-client.js";

export const authApi = {
  login: async (credentials) => {
    const res = await apiClient.post("/auth", credentials);
    return res.data;
  },
  logout: async () => {
    const res = await apiClient.post("/auth/logout");
    return res.data;
  },
  refreshToken: async () => {
    const res = await apiClient.post("/auth/refresh");
    return res.data;
  },
};

export const productsApi = {
  getCategories: async () => {
    const res = await apiClient.get("/categories");
    return res.data?.data?.categories || [];
  },
  createCategory: async (payload) => {
    const res = await apiClient.post("/categories", payload);
    return res.data?.data?.category;
  },
  updateCategory: async (id, payload) => {
    const res = await apiClient.put(`/categories/${id}`, payload);
    return res.data?.data?.category;
  },
  deleteCategory: async (id) => {
    const res = await apiClient.delete(`/categories/${id}`);
    return res.data?.data;
  },
  getSubCategories: async (categoryId) => {
    const url = categoryId
      ? `/subcategories/category/${categoryId}`
      : "/subcategories";
    const res = await apiClient.get(url);
    return res.data?.data?.subcategories || [];
  },
  createSubCategory: async (payload) => {
    const res = await apiClient.post("/subcategories", payload);
    return res.data?.data?.subcategory;
  },
  updateSubCategory: async (id, payload) => {
    const res = await apiClient.put(`/subcategories/${id}`, payload);
    return res.data?.data?.subcategory;
  },
  deleteSubCategory: async (id) => {
    const res = await apiClient.delete(`/subcategories/${id}`);
    return res.data?.data;
  },
  getProducts: async (params = {}) => {
    const res = await apiClient.get("/products", { params });
    return res.data?.data?.products || [];
  },
  getProductById: async (id) => {
    const res = await apiClient.get(`/products/${id}`);
    return res.data?.data?.product;
  },
  createProduct: async (payload) => {
    const res = await apiClient.post("/products", payload);
    return res.data?.data?.product;
  },
  updateProduct: async (id, payload) => {
    const res = await apiClient.put(`/products/${id}`, payload);
    return res.data?.data?.product;
  },
  deleteProduct: async (id) => {
    const res = await apiClient.delete(`/products/${id}`);
    return res.data?.data;
  },
  uploadMedia: async (file, folder = "products") => {
    const formData = new FormData();
    formData.append("image", file);
    const res = await apiClient.post(`/uploads?folder=${encodeURIComponent(folder)}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
  },
  uploadProductImage: async (productId, file, { type = "POSTER", isPrimary = false, caption = "" } = {}) => {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("type", type);
    formData.append("isPrimary", isPrimary);
    if (caption) formData.append("caption", caption);
    const res = await apiClient.post(`/products/${productId}/images/upload`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data?.image;
  },
  getProductImages: async (productId) => {
    const res = await apiClient.get(`/products/${productId}/images`);
    return res.data?.data?.images || [];
  },
  updateProductImage: async (productId, imageId, payload) => {
    const res = await apiClient.put(`/products/${productId}/images/${imageId}`, payload);
    return res.data?.data?.image;
  },
  deleteProductImage: async (productId, imageId) => {
    const res = await apiClient.delete(`/products/${productId}/images/${imageId}`);
    return res.data?.data;
  },
  getProductOptionGroups: async (productId) => {
    const res = await apiClient.get(`/products/${productId}/option-groups`);
    return res.data?.data?.optionGroups || [];
  },
  assignOptionGroup: async (productId, payload) => {
    const res = await apiClient.post(`/products/${productId}/option-groups`, payload);
    return res.data?.data;
  },
  removeOptionGroup: async (productId, groupId) => {
    const res = await apiClient.delete(`/products/${productId}/option-groups/${groupId}`);
    return res.data?.data;
  },
};

export const optionGroupsApi = {
  getAll: async () => {
    const res = await apiClient.get("/option-groups");
    return res.data?.data?.optionGroups || [];
  },
  getById: async (id) => {
    const res = await apiClient.get(`/option-groups/${id}`);
    return res.data?.data?.optionGroup;
  },
  create: async (payload) => {
    const res = await apiClient.post("/option-groups", payload);
    return res.data?.data?.optionGroup;
  },
  update: async (id, payload) => {
    const res = await apiClient.put(`/option-groups/${id}`, payload);
    return res.data?.data?.optionGroup;
  },
  delete: async (id) => {
    const res = await apiClient.delete(`/option-groups/${id}`);
    return res.data?.data;
  },
  createValue: async (groupId, payload) => {
    const res = await apiClient.post(`/option-groups/${groupId}/values`, payload);
    return res.data?.data?.optionValue;
  },
  updateValue: async (valueId, payload) => {
    const res = await apiClient.put(`/option-groups/values/${valueId}`, payload);
    return res.data?.data?.optionValue;
  },
  deleteValue: async (valueId) => {
    const res = await apiClient.delete(`/option-groups/values/${valueId}`);
    return res.data?.data;
  },
  getProductOptionGroups: async (productId) => {
    const res = await apiClient.get(`/products/${productId}/option-groups`);
    return res.data?.data?.optionGroups || [];
  },
  assignToProduct: async (productId, payload) => {
    const res = await apiClient.post(`/products/${productId}/option-groups`, payload);
    return res.data?.data;
  },
  removeFromProduct: async (productId, groupId) => {
    const res = await apiClient.delete(`/products/${productId}/option-groups/${groupId}`);
    return res.data?.data;
  },
};

export const ordersApi = {
  createOrder: async (orderPayload) => {
    const res = await apiClient.post("/orders", orderPayload);
    return res.data?.data?.order;
  },
  getOrderById: async (id) => {
    const res = await apiClient.get(`/orders/${id}`);
    return res.data?.data?.order;
  },
  getAllOrders: async (params) => {
    const res = await apiClient.get("/orders", { params });
    return res.data?.data?.orders || [];
  },
  updateOrderStatus: async (id, status) => {
    const res = await apiClient.patch(`/orders/${id}/status`, { status });
    return res.data?.data?.order;
  },
  getCustomerSuggestions: async (query = "") => {
    const res = await apiClient.get("/orders/customers/suggestions", {
      params: { q: query },
    });
    return res.data?.data?.suggestions || [];
  },
};

export const paymentsApi = {
  createPayment: async ({ orderId, paymentMethod }) => {
    const res = await apiClient.post("/payments", { orderId, paymentMethod });
    return res.data?.data?.payment;
  },
  confirmCashPayment: async (paymentId, amountTendered) => {
    const res = await apiClient.post(`/payments/${paymentId}/confirm-cash`, {
      amountTendered,
    });
    return res.data?.data;
  },
  getPaymentByOrderId: async (orderId) => {
    const res = await apiClient.get(`/payments/order/${orderId}`);
    return res.data?.data?.payment;
  },
  simulateWebhookSuccess: async ({ orderId }) => {
    const res = await apiClient.post(`/payments/${orderId}/simulate`);
    return res.data;
  },
};

export const kiosksApi = {
  getDevices: async (type) => {
    const res = await apiClient.get("/kiosks/devices", {
      params: { type, isActive: true },
    });
    return res.data?.data?.devices || [];
  },
  startSession: async ({ cashierDeviceId, customerDeviceId }) => {
    const res = await apiClient.post("/kiosks/sessions", {
      cashierDeviceId,
      customerDeviceId,
    });
    return res.data?.data?.session;
  },
  getActiveSession: async ({ deviceId, role }) => {
    const res = await apiClient.get("/kiosks/sessions/active", {
      params: { deviceId, role },
    });
    return res.data?.data?.session;
  },
  endSession: async (sessionId) => {
    const res = await apiClient.post(`/kiosks/sessions/${sessionId}/end`);
    return res.data?.data?.session;
  },
};

export const reportsApi = {
  getDashboard: async (params) => {
    const res = await apiClient.get("/reports/dashboard", { params });
    return res.data?.data;
  },
  getSalesReport: async (params) => {
    const res = await apiClient.get("/reports/sales", { params });
    return res.data?.data;
  },
  getBestSelling: async (params) => {
    const res = await apiClient.get("/reports/best-selling", { params });
    return res.data?.data;
  },
  getPayments: async (params) => {
    const res = await apiClient.get("/reports/payments", { params });
    return res.data?.data;
  },
  getTransactions: async (params) => {
    const res = await apiClient.get("/reports/transactions", { params });
    return res.data?.data;
  },
};

export const billsApi = {
  createBill: async (payload) => {
    const res = await apiClient.post("/bills", payload);
    return res.data?.data?.bill;
  },
  getBillByCode: async (billCode) => {
    const res = await apiClient.get(`/bills/code/${billCode}`);
    return res.data?.data?.bill;
  },
  getBillById: async (id) => {
    const res = await apiClient.get(`/bills/${id}`);
    return res.data?.data?.bill;
  },
  getAllBills: async (params) => {
    const res = await apiClient.get("/bills", { params });
    return res.data?.data?.bills || [];
  },
  mergeBills: async (payload) => {
    const res = await apiClient.post("/bills/merge", payload);
    return res.data?.data?.bill;
  },
  closeBill: async (id, payload) => {
    const res = await apiClient.patch(`/bills/${id}/close`, payload);
    return res.data?.data?.bill;
  },
};

export const settingsApi = {
  getSettings: async () => {
    const res = await apiClient.get("/settings");
    return res.data?.data?.settings || {};
  },
  updateSettings: async (payload) => {
    const res = await apiClient.put("/settings", payload);
    return res.data?.data?.settings;
  },
};
