// lib/api.js
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function fetchApi(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new ApiError(
        data.error || 'Ein Fehler ist aufgetreten',
        response.status,
        data
      );
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('Netzwerkfehler: Server nicht erreichbar', 0, null);
  }
}

export const customerApi = {
  async create(customerData) {
    return fetchApi('/customers', {
      method: 'POST',
      body: JSON.stringify(customerData),
    });
  },

  async getById(id) {
    return fetchApi(`/customers/${id}`);
  },

  async getByEmail(email) {
    return fetchApi(`/customers/email/${encodeURIComponent(email)}`);
  },

  async getOrCreate(email, name, phone = null) {
    try {
      return await this.getByEmail(email);
    } catch (error) {
      if (error.status === 404) {
        return await this.create({ email, name, phone });
      }
      throw error;
    }
  },
};

export const configurationApi = {
  async save(configData) {
    return fetchApi('/configurations', {
      method: 'POST',
      body: JSON.stringify(configData),
    });
  },

  async update(id, updates) {
    return fetchApi(`/configurations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  async getById(id) {
    return fetchApi(`/configurations/${id}`);
  },

  async delete(id) {
    return fetchApi(`/configurations/${id}`, {
      method: 'DELETE'
    });
  },

  async getByCustomer(customerId) {
    return fetchApi(`/customers/${customerId}/configurations`);
  },
};

export const orderApi = {
  async create(orderData) {
    return fetchApi('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  },

  async getByCustomer(customerId) {
    return fetchApi(`/customers/${customerId}/orders`);
  },

  async updateStatus(orderId, status) {
    return fetchApi(`/orders/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },
};

export { ApiError };