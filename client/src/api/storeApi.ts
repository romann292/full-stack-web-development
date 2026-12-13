import { Order, Product, Review, User } from '../types';

const API_BASE = '/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      payload?.message ||
      payload?.error ||
      `Request failed with status ${res.status}`;
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }

  // NestJS ResponseInterceptor wraps responses in { success: true, data }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data as T;
  }
  return payload as T;
}

export const storeApi = {
  async checkHealth(): Promise<boolean> {
    try {
      await request('/health');
      return true;
    } catch {
      return false;
    }
  },

  async getProducts(): Promise<Product[]> {
    return request<Product[]>('/products');
  },

  async getReviews(): Promise<Review[]> {
    return request<Review[]>('/store/reviews');
  },

  async createReview(
    dto: {
      name?: string;
      rating: number;
      title: string;
      comment: string;
      productId?: number;
    },
    token?: string | null,
  ): Promise<Review> {
    return request<Review>(
      '/store/reviews',
      {
        method: 'POST',
        body: JSON.stringify(dto),
      },
      token,
    );
  },

  async login(email: string, password: string): Promise<{
    user: User;
    accessToken: string;
    refreshToken: string;
  }> {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async signup(dto: {
    name: string;
    email: string;
    password: string;
  }): Promise<{
    user: User;
    accessToken: string;
    refreshToken: string;
  }> {
    return request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  async getProfile(token: string): Promise<User> {
    return request<User>('/auth/me', {}, token);
  },

  async getCart(token: string, promo?: string): Promise<{
    items: Array<{ product: Product; quantity: number }>;
  }> {
    const query = promo ? `?promo=${encodeURIComponent(promo)}` : '';
    return request(`/store/cart${query}`, {}, token);
  },

  async addToCart(
    token: string,
    productId: number,
    quantity = 1,
  ): Promise<unknown> {
    return request(
      '/store/cart/items',
      {
        method: 'POST',
        body: JSON.stringify({ productId, quantity }),
      },
      token,
    );
  },

  async updateCartItem(
    token: string,
    productId: number,
    quantity: number,
  ): Promise<unknown> {
    return request(
      `/store/cart/items/${productId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      },
      token,
    );
  },

  async removeCartItem(token: string, productId: number): Promise<unknown> {
    return request(
      `/store/cart/items/${productId}`,
      { method: 'DELETE' },
      token,
    );
  },

  async clearCart(token: string): Promise<unknown> {
    return request('/store/cart', { method: 'DELETE' }, token);
  },

  async createOrder(
    token: string,
    dto: {
      fullName: string;
      email: string;
      phone: string;
      address: string;
      city?: string;
      paymentMethod?: string;
      promoCode?: string;
    },
  ): Promise<Order> {
    return request<Order>(
      '/store/orders',
      {
        method: 'POST',
        body: JSON.stringify(dto),
      },
      token,
    );
  },

  async getOrders(token: string): Promise<Order[]> {
    return request<Order[]>('/store/orders', {}, token);
  },
};
