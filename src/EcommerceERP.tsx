import React, { useState, useEffect } from 'react';
import {
  Users, Package, DollarSign, ShoppingCart,
  Settings, FileText, Shield, Bell,
  Search, Plus, Edit, Trash2, LogOut, Home, Menu, X, Lock,
  Minus
} from 'lucide-react';

// API Service Functions
const API_BASE = 'https://erp-backend-7d25.onrender.com/api';

class ApiService {
  static token = localStorage.getItem('token');

  static setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  static removeToken() {
    this.token = null;
    localStorage.removeItem('token');
  }

  static async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Auth methods
  static async login(credentials) {
    return this.request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
  }

  static async register(userData) {
    return this.request('/auth/register', { method: 'POST', body: JSON.stringify(userData) });
  }

  static async getMe() {
    return this.request('/auth/me');
  }

  // Product methods
  static async getProducts(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/products${query ? `?${query}` : ''}`);
  }

  static async createProduct(productData) {
    return this.request('/products', { method: 'POST', body: JSON.stringify(productData) });
  }

  static async updateProduct(productId, productData) {
    return this.request(`/products/${productId}`, { method: 'PUT', body: JSON.stringify(productData) });
  }

  static async deleteProduct(productId) {
    return this.request(`/products/${productId}`, { method: 'DELETE' });
  }

  // Cart methods
  static async getCart() {
    return this.request('/cart');
  }

  static async addToCart(productId, quantity = 1) {
    return this.request('/cart/add', { method: 'POST', body: JSON.stringify({ productId, quantity }) });
  }

  static async updateCartItem(productId, quantity) {
    return this.request('/cart/update', { method: 'PUT', body: JSON.stringify({ productId, quantity }) });
  }

  static async removeFromCart(productId) {
    return this.request(`/cart/remove/${productId}`, { method: 'DELETE' });
  }

  static async clearCart() {
    return this.request('/cart/clear', { method: 'DELETE' });
  }

  // Order methods
  static async createOrder(orderData) {
    return this.request('/orders', { method: 'POST', body: JSON.stringify(orderData) });
  }

  static async getOrders(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/orders${query ? `?${query}` : ''}`);
  }

  static async updateOrderStatus(orderId, status) {
    return this.request(`/orders/${orderId}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
  }

  // User methods
  static async getUsers(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/users${query ? `?${query}` : ''}`);
  }

  static async updateUser(userId, userData) {
    return this.request(`/users/${userId}`, { method: 'PUT', body: JSON.stringify(userData) });
  }

  static async deleteUser(userId) {
    return this.request(`/users/${userId}`, { method: 'DELETE' });
  }
}

const Spinner = () => (
  <div className="p-6">
    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
  </div>
);

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent';

/* -------------------------
   Authentication Component
   ------------------------- */
const AuthenticationComponent = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ email: '', password: '', name: '', role: 'customer' });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.email) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email format is invalid';

    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';

    if (!isLogin && !formData.name) newErrors.name = 'Name is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);

    try {
      let response;
      if (isLogin) {
        response = await ApiService.login({ email: formData.email, password: formData.password });
      } else {
        response = await ApiService.register({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role,
        });
      }
      ApiService.setToken(response.token);
      onLogin(response.user);
    } catch (error) {
      setErrors({ general: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const fieldClass = (hasError) =>
    `appearance-none relative block w-full px-3 py-3 border ${
      hasError ? 'border-red-300' : 'border-gray-300'
    } placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-blue-600 rounded-full flex items-center justify-center">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            {isLogin ? 'Sign in to ERP' : 'Create your account'}
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {isLogin
              ? 'Welcome back! Please sign in to continue.'
              : 'Join our platform and start managing your business.'}
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  id="name" name="name" type="text"
                  className={fieldClass(errors.name)}
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleInputChange}
                />
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input
                id="email" name="email" type="email" autoComplete="email"
                className={fieldClass(errors.email)}
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleInputChange}
              />
              {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                id="password" name="password" type="password" autoComplete="current-password"
                className={fieldClass(errors.password)}
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleInputChange}
              />
              {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
            </div>

            {!isLogin && (
              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">Account Type</label>
                <select
                  id="role" name="role"
                  className={fieldClass(false)}
                  value={formData.role}
                  onChange={handleInputChange}
                >
                  <option value="customer">Customer</option>
                  <option value="vendor">Vendor</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Choose your account type based on how you'll use the platform
                </p>
              </div>
            )}
          </div>

          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-600">{errors.general}</p>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition duration-200"
            >
              {isLoading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {isLogin ? 'Signing in...' : 'Creating account...'}
                </div>
              ) : (
                <>
                  <Lock className="h-4 w-4 mr-2" />
                  {isLogin ? 'Sign in' : 'Create account'}
                </>
              )}
            </button>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setFormData({ email: '', password: '', name: '', role: 'customer' });
                setErrors({});
              }}
              className="text-sm text-blue-600 hover:text-blue-500 transition duration-200"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------
   Cart Component for Customers
   ------------------------- */
const emptyCheckout = {
  shippingAddress: { street: '', city: '', state: '', zipCode: '', country: '' },
  notes: '',
};

const CartComponent = () => {
  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const [checkoutData, setCheckoutData] = useState(emptyCheckout);
  const [showCheckout, setShowCheckout] = useState(false);

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = async () => {
    try {
      const response = await ApiService.getCart();
      setCart(response.cart);
    } catch (error) {
      console.error('Error loading cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (productId, newQuantity) => {
    try {
      if (newQuantity < 1) {
        await ApiService.removeFromCart(productId);
      } else {
        await ApiService.updateCartItem(productId, newQuantity);
      }
      await loadCart();
    } catch (error) {
      alert('Failed to update cart: ' + error.message);
    }
  };

  const removeItem = async (productId) => {
    try {
      await ApiService.removeFromCart(productId);
      await loadCart();
    } catch (error) {
      alert('Failed to remove item: ' + error.message);
    }
  };

  const clearCart = async () => {
    try {
      await ApiService.clearCart();
      await loadCart();
    } catch (error) {
      alert('Failed to clear cart: ' + error.message);
    }
  };

  const handleCheckout = async () => {
    try {
      await ApiService.createOrder(checkoutData);
      alert('Order placed successfully!');
      await loadCart();
      setShowCheckout(false);
      setCheckoutData(emptyCheckout);
    } catch (error) {
      alert('Failed to place order: ' + error.message);
    }
  };

  const setAddress = (field, value) =>
    setCheckoutData((prev) => ({
      ...prev,
      shippingAddress: { ...prev.shippingAddress, [field]: value },
    }));

  // Totals are calculated here so the page never crashes if backend doesn't send them
  const validItems = (cart.items || []).filter((i) => i.productId);
  const totalAmount = validItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalItems = validItems.reduce((sum, i) => sum + i.quantity, 0);

  if (loading) return <Spinner />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Shopping Cart</h1>
        {validItems.length > 0 && (
          <button onClick={clearCart} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg">
            Clear Cart
          </button>
        )}
      </div>

      {validItems.length === 0 ? (
        <div className="text-center py-12">
          <ShoppingCart className="h-24 w-24 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">Your cart is empty</h3>
          <p className="text-gray-500">Add some products to get started!</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            {validItems.map((item) => (
              <div key={item.productId._id} className="p-6 border-b border-gray-200 last:border-b-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                      <Package className="h-8 w-8 text-gray-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{item.productId.name}</h3>
                      <p className="text-gray-500">${item.price.toFixed(2)} each</p>
                      <p className="text-sm text-gray-400">In stock: {item.productId.stock}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateQuantity(item.productId._id, item.quantity - 1)}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-12 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.productId._id, item.quantity + 1)}
                        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                        disabled={item.quantity >= item.productId.stock}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-medium text-gray-900">
                        ${(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>

                    <button onClick={() => removeItem(item.productId._id)} className="text-red-600 hover:text-red-800">
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <span className="text-lg font-medium">Total Items:</span>
              <span className="text-lg">{totalItems}</span>
            </div>
            <div className="flex justify-between items-center mb-6">
              <span className="text-xl font-bold">Total Amount:</span>
              <span className="text-xl font-bold text-blue-600">${totalAmount.toFixed(2)}</span>
            </div>
            <button
              onClick={() => setShowCheckout(true)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium"
            >
              Proceed to Checkout
            </button>
          </div>
        </>
      )}

      {showCheckout && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">Checkout</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                <input type="text" className={inputClass}
                  value={checkoutData.shippingAddress.street}
                  onChange={(e) => setAddress('street', e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input type="text" className={inputClass}
                    value={checkoutData.shippingAddress.city}
                    onChange={(e) => setAddress('city', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                  <input type="text" className={inputClass}
                    value={checkoutData.shippingAddress.state}
                    onChange={(e) => setAddress('state', e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">ZIP Code</label>
                  <input type="text" className={inputClass}
                    value={checkoutData.shippingAddress.zipCode}
                    onChange={(e) => setAddress('zipCode', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                  <input type="text" className={inputClass}
                    value={checkoutData.shippingAddress.country}
                    onChange={(e) => setAddress('country', e.target.value)} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea className={inputClass} rows={3}
                  value={checkoutData.notes}
                  onChange={(e) => setCheckoutData((prev) => ({ ...prev, notes: e.target.value }))} />
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <span className="font-medium">Total: ${totalAmount.toFixed(2)}</span>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowCheckout(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                  Cancel
                </button>
                <button onClick={handleCheckout}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  Place Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------
   Product Browse Component for Customers
   ------------------------- */
const ProductBrowseComponent = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    loadProducts();
  }, [searchTerm, selectedCategory]);

  const loadProducts = async () => {
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (selectedCategory) params.category = selectedCategory;

      const response = await ApiService.getProducts(params);
      setProducts(response.products);

      // Only rebuild category list when no category filter is applied,
      // so the dropdown doesn't collapse to a single option
      if (!selectedCategory) {
        setCategories([...new Set(response.products.map((p) => p.category))]);
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId) => {
    try {
      await ApiService.addToCart(productId, 1);
      alert('Product added to cart!');
    } catch (error) {
      alert('Failed to add to cart: ' + error.message);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Browse Products</h1>

      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <select
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((product) => (
          <div key={product._id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
            <div className="h-48 bg-gray-200 flex items-center justify-center">
              <Package className="h-16 w-16 text-gray-400" />
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-lg text-gray-900 mb-1">{product.name}</h3>
              <p className="text-sm text-gray-500 mb-1">{product.category}</p>
              {product.vendorId?.name && (
                <p className="text-xs text-gray-400 mb-2">Sold by {product.vendorId.name}</p>
              )}
              <div className="flex items-center justify-between mb-3">
                <span className="text-xl font-bold text-blue-600">${product.price}</span>
                <span className="text-sm text-gray-500">Stock: {product.stock}</span>
              </div>
              <button
                onClick={() => addToCart(product._id)}
                disabled={product.stock === 0}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg flex items-center justify-center"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-12">
          <Package className="h-24 w-24 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">No products found</h3>
          <p className="text-gray-500">Try adjusting your search or filter criteria.</p>
        </div>
      )}
    </div>
  );
};

/* -------------------------
   Vendor: My Products (list + add + edit + delete)
   ------------------------- */
const emptyProduct = { name: '', description: '', category: '', price: '', stock: '', tags: '' };

const VendorProductsComponent = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      // Backend automatically returns only this vendor's products
      const response = await ApiService.getProducts({ limit: 100 });
      setProducts(response.products);
    } catch (err) {
      console.error('Error loading products:', err);
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyProduct);
    setError('');
    setShowForm(true);
  };

  const openEdit = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name,
      description: product.description || '',
      category: product.category || '',
      price: product.price,
      stock: product.stock,
      tags: (product.tags || []).join(', '),
    });
    setError('');
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!form.name || !form.category || form.price === '' || form.stock === '') {
      setError('Name, category, price and stock are required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name,
        description: form.description,
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        tags: form.tags, // backend expects a comma-separated string
      };
      if (editingId) {
        await ApiService.updateProduct(editingId, payload);
      } else {
        await ApiService.createProduct(payload);
      }
      setShowForm(false);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (productId) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await ApiService.deleteProduct(productId);
      await loadProducts();
    } catch (err) {
      alert('Failed to delete: ' + err.message);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">My Products</h1>
        <button onClick={openAdd}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center">
          <Plus className="h-4 w-4 mr-2" />
          Add product
        </button>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-md">
          <Package className="h-24 w-24 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">No products yet</h3>
          <p className="text-gray-500 mb-4">Add your first product so customers can find it.</p>
          <button onClick={openAdd} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg">
            Add product
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Stock</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500">Sold</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {products.map((p) => (
                <tr key={p._id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{p.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{p.category}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">${Number(p.price).toFixed(2)}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{p.stock}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{p.sold || 0}</td>
                  <td className="px-6 py-4 text-right space-x-3">
                    <button onClick={() => openEdit(p)} className="text-blue-600 hover:text-blue-800" title="Edit">
                      <Edit className="h-4 w-4 inline" />
                    </button>
                    <button onClick={() => handleDelete(p._id)} className="text-red-600 hover:text-red-800" title="Delete">
                      <Trash2 className="h-4 w-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">{editingId ? 'Edit product' : 'Add product'}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input name="name" value={form.name} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea name="description" rows={3} value={form.description} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <input name="category" value={form.category} onChange={handleChange} className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Price ($)</label>
                  <input name="price" type="number" min="0" step="0.01" value={form.price} onChange={handleChange} className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
                  <input name="stock" type="number" min="0" value={form.stock} onChange={handleChange} className={inputClass} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma separated)</label>
                <input name="tags" value={form.tags} onChange={handleChange} placeholder="phone, android" className={inputClass} />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                  Cancel
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                  {saving ? 'Saving...' : 'Save product'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------
   Orders (customer: my orders, vendor/admin: manage + update status)
   ------------------------- */
const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

const OrdersComponent = ({ currentUser }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const canManage = currentUser?.role === 'vendor' || currentUser?.role === 'admin';

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const response = await ApiService.getOrders();
      setOrders(response.orders);
    } catch (err) {
      console.error('Error loading orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const changeStatus = async (orderId, status) => {
    try {
      await ApiService.updateOrderStatus(orderId, status);
      await loadOrders();
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{canManage ? 'Orders' : 'My Orders'}</h1>

      {orders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-md">
          <FileText className="h-24 w-24 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">No orders yet</h3>
          <p className="text-gray-500">
            {canManage
              ? 'Orders will show up when customers buy your products.'
              : 'Browse products and place your first order.'}
          </p>
        </div>
      ) : (
        orders.map((order) => (
          <div key={order._id} className="bg-white rounded-lg shadow-md p-6">
            <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
              <div>
                <p className="text-sm text-gray-500">Order #{order._id.slice(-6).toUpperCase()}</p>
                <p className="text-sm text-gray-500">
                  {new Date(order.createdAt).toLocaleDateString()}
                  {canManage && order.customerId && ` · ${order.customerId.name}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}`}>
                  {order.status}
                </span>
                {canManage && (
                  <select
                    value={order.status}
                    onChange={(e) => changeStatus(order._id, e.target.value)}
                    className="px-2 py-1 border border-gray-300 rounded-lg text-sm"
                  >
                    {Object.keys(statusColors).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="divide-y divide-gray-100">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between py-2 text-sm">
                  <span className="text-gray-900">{item.name} × {item.quantity}</span>
                  <span className="text-gray-700">${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between mt-4 pt-4 border-t border-gray-200">
              <span className="font-medium">Total</span>
              <span className="font-bold text-blue-600">${Number(order.totalAmount).toFixed(2)}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

/* -------------------------
   Main App
   ------------------------- */
const EcommerceERP = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeModule, setActiveModule] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      ApiService.setToken(token);
      ApiService.getMe()
        .then((response) => {
          setCurrentUser(response.user);
          setIsAuthenticated(true);
        })
        .catch(() => {
          ApiService.removeToken();
        });
    }
  }, []);

  const handleLogin = (user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    setActiveModule('dashboard');
  };

  const handleLogout = () => {
    ApiService.removeToken();
    setCurrentUser(null);
    setIsAuthenticated(false);
    setActiveModule('dashboard');
  };

  if (!isAuthenticated) {
    return <AuthenticationComponent onLogin={handleLogin} />;
  }

  const adminModules = [
    { id: 'dashboard', name: 'Dashboard', icon: Home },
    { id: 'users', name: 'User Management', icon: Users },
    { id: 'inventory', name: 'Inventory', icon: Package },
    { id: 'orders', name: 'Orders', icon: FileText },
    { id: 'sales', name: 'Sales & Revenue', icon: DollarSign },
    { id: 'settings', name: 'Settings', icon: Settings },
  ];

  const vendorModules = [
    { id: 'dashboard', name: 'Dashboard', icon: Home },
    { id: 'inventory', name: 'My Products', icon: Package },
    { id: 'orders', name: 'Orders', icon: FileText },
    { id: 'sales', name: 'My Sales', icon: DollarSign },
  ];

  const customerModules = [
    { id: 'dashboard', name: 'Dashboard', icon: Home },
    { id: 'products', name: 'Browse Products', icon: Package },
    { id: 'cart', name: 'Shopping Cart', icon: ShoppingCart },
    { id: 'orders', name: 'My Orders', icon: FileText },
  ];

  const getModulesForRole = (role) => {
    switch (role) {
      case 'admin': return adminModules;
      case 'vendor': return vendorModules;
      case 'customer': return customerModules;
      default: return adminModules;
    }
  };

  const modules = getModulesForRole(currentUser?.role);

  const denied = <div className="p-6"><h2 className="text-xl font-semibold">Access Denied</h2></div>;

  const renderContent = () => {
    switch (activeModule) {
      case 'dashboard':
        return <div className="p-6"><h2 className="text-2xl font-bold">Dashboard</h2><p>Welcome to your dashboard!</p></div>;
      case 'products':
        return currentUser?.role === 'customer' ? <ProductBrowseComponent /> : denied;
      case 'cart':
        return currentUser?.role === 'customer' ? <CartComponent /> : denied;
      case 'orders':
        return <OrdersComponent currentUser={currentUser} />;
      case 'inventory':
        if (currentUser?.role === 'vendor') return <VendorProductsComponent />;
        return <div className="p-6"><h2 className="text-2xl font-bold">Inventory</h2><p>Inventory management coming soon.</p></div>;
      case 'sales':
        return <div className="p-6"><h2 className="text-2xl font-bold">Sales</h2><p>Sales data coming soon.</p></div>;
      case 'users':
        return currentUser?.role === 'admin'
          ? <div className="p-6"><h2 className="text-2xl font-bold">User Management</h2><p>User management coming soon.</p></div>
          : denied;
      case 'settings':
        return currentUser?.role === 'admin'
          ? <div className="p-6"><h2 className="text-2xl font-bold">Settings</h2><p>Settings coming soon.</p></div>
          : denied;
      default:
        return <div className="p-6"><h2 className="text-2xl font-bold">Dashboard</h2><p>Welcome to your dashboard!</p></div>;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-white shadow-lg transition-all duration-300 flex flex-col flex-shrink-0`}>
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          {sidebarOpen && <h1 className="text-xl font-bold text-gray-800">E-commerce ERP</h1>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-gray-100">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-2">
            {modules.map((module) => {
              const IconComponent = module.icon;
              return (
                <li key={module.id}>
                  <button
                    onClick={() => setActiveModule(module.id)}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-left transition-colors ${
                      activeModule === module.id
                        ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <IconComponent className="w-5 h-5 mr-3 flex-shrink-0" />
                    {sidebarOpen && <span className="text-sm font-medium">{module.name}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-blue-600">
                {currentUser?.name?.split(' ').map((n) => n[0]).join('') || 'U'}
              </span>
            </div>
            {sidebarOpen && (
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-700">{currentUser?.name}</p>
                <p className="text-xs text-gray-500 capitalize">{currentUser?.role}</p>
              </div>
            )}
            {sidebarOpen && (
              <button onClick={handleLogout} className="p-1 text-gray-400 hover:text-gray-600" title="Logout">
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center justify-between px-6 py-4">
            <h2 className="text-lg font-semibold text-gray-800 capitalize">
              {activeModule.replace('-', ' ')}
            </h2>
            <div className="flex items-center space-x-4">
              <button className="relative p-2 text-gray-400 hover:text-gray-600">
                <Bell className="w-5 h-5" />
                <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <div className="px-3 py-1 text-sm border border-gray-300 rounded-lg bg-gray-50">
                <span className="capitalize">{currentUser?.role} View</span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-gray-100">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default EcommerceERP;