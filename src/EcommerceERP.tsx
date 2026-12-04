// EcommerceERP.jsx
import React, { useState, useEffect } from 'react';

// API base (frontend will use this to call backend). You can override by setting window.__API_BASE__ before app loads.
if (!(window as any).__API_BASE__) (window as any).__API_BASE__ = 'https://erp-backend-7d25.onrender.com';

import {
  Users, Package, DollarSign, TrendingUp, AlertTriangle,
  Download, Settings, BarChart3, ShoppingCart, Eye,
  UserCheck, FileText, Shield, Bell, Calendar,
  ArrowUp, ArrowDown, Filter, Search, Plus,
  Edit, Trash2, LogOut, Home, Menu, X, Lock, User, FileText as FileTextIcon
} from 'lucide-react';

/* ===========================
   Your original mock data (kept exactly)
   =========================== */
const initialData = {
  users: [
    { id: 1, name: 'John Admin', email: 'admin@erp.com', role: 'admin', status: 'active' },
    { id: 2, name: 'Jane Vendor', email: 'vendor@erp.com', role: 'vendor', status: 'active' },
    { id: 3, name: 'Bob Customer', email: 'customer@erp.com', role: 'customer', status: 'active' }
  ],
  products: [
    { id: 1, name: 'Laptop Pro', category: 'Electronics', stock: 25, price: 999, vendorId: 2, sold: 45 },
    { id: 2, name: 'Smartphone X', category: 'Electronics', stock: 5, price: 699, vendorId: 2, sold: 89 },
    { id: 3, name: 'Headphones', category: 'Audio', stock: 50, price: 199, vendorId: 2, sold: 23 }
  ],
  orders: [
    { id: 1, customerId: 3, vendorId: 2, productId: 1, quantity: 2, total: 1998, status: 'completed', date: '2024-09-20' },
    { id: 2, customerId: 3, vendorId: 2, productId: 2, quantity: 1, total: 699, status: 'pending', date: '2024-09-22' }
  ],
  vendors: [
    { id: 2, name: 'TechStore Inc', email: 'vendor@techstore.com', commission: 15, totalSales: 25670, productsCount: 3 }
  ]
};

/* -------------------------
   Helper role-checks & scoping
   ------------------------- */
const isAdmin = (user) => user?.role === 'admin';
const isVendor = (user) => user?.role === 'vendor';
const isCustomer = (user) => user?.role === 'customer';

/**
 * Returns a view of the data scoped by the current user's role:
 * - admin: full data
 * - vendor: only vendor's products & orders (scoped)
 * - customer: customers should be able to browse ALL products
 */
const getScopedData = (user, data) => {
  if (!user) return { ...data };

  if (isAdmin(user)) {
    return { ...data };
  }

  if (isVendor(user)) {
    const vendorId = user.id; // in mock credentials vendor id is 2
    const vendorProducts = data.products.filter(p => p.vendorId === vendorId);
    const vendorOrders = data.orders.filter(o => o.vendorId === vendorId);
    const vendorInfo = data.vendors.find(v => v.id === vendorId) ? [data.vendors.find(v => v.id === vendorId)] : [];
    return {
      ...data,
      products: vendorProducts,
      orders: vendorOrders,
      vendors: vendorInfo
    };
  }

  if (isCustomer(user)) {
    const customerId = user.id;
    const customerOrders = data.orders.filter(o => o.customerId === customerId);
    // customers can browse all products (not only purchased ones)
    return {
      ...data,
      products: data.products,
      orders: customerOrders
    };
  }

  return { ...data };
};

/* ===========================
   Authentication Component
   (kept behavior but tries backend login/register optionally)
   =========================== */
const AuthenticationComponent = ({ onLogin, onSignUp }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'customer'
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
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

    // Try real backend login/register if available, otherwise fallback to demo credentials/sign-up
    try {
      if (isLogin) {
        // Try backend login
        try {
          const res = await fetch((window as any).__API_BASE__ + '/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: formData.email, password: formData.password })
          });
          if (res.ok) {
            const user = await res.json();
            // backend returns { id, name, email, role, status }
            onLogin({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status });
            setIsLoading(false);
            return;
          }
          // else fallthrough to demo fallback
        } catch (e) {
          // backend unreachable -> fallback
        }

        // Demo credentials fallback
        const demoCredentials = {
          'admin@erp.com': { role: 'admin', name: 'John Admin', id: 1 },
          'vendor@erp.com': { role: 'vendor', name: 'Jane Vendor', id: 2 },
          'customer@erp.com': { role: 'customer', name: 'Bob Customer', id: 3 }
        };
        const user = demoCredentials[formData.email];
        if (user && formData.password === 'demo123') {
          onLogin(user);
        } else {
          setErrors({ general: 'Invalid credentials. Try: admin@erp.com / demo123' });
        }
      } else {
        // Signup: try backend register, else fallback to local signup
        let createdUser = null;
        try {
          const res = await fetch((window as any).__API_BASE__ + '/api/register', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: formData.name, email: formData.email, password: formData.password, role: formData.role })
          });
          if (res.ok) {
            const body = await res.json();
            createdUser = { id: body.id, name: body.name, email: body.email, role: body.role, status: body.status };
            onSignUp?.(createdUser);
          } else {
            // backend returned error: fallback to local
            const text = await res.json().catch(() => ({}));
            console.warn('Backend register failed, falling back to local:', text);
          }
        } catch (e) {
          // unreachable -> fallback
        }

        if (!createdUser) {
          const newUser = {
            id: Date.now(),
            email: formData.email,
            name: formData.name,
            role: formData.role,
            status: 'active'
          };
          onSignUp?.(newUser);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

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
            {isLogin ? 'Welcome back! Please sign in to continue.' : 'Join our platform and start managing your business.'}
          </p>
        </div>

        {isLogin && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-blue-800 mb-2">Demo Credentials:</h3>
            <div className="text-xs text-blue-700 space-y-1">
              <div>Admin: admin@erp.com / demo123</div>
              <div>Vendor: vendor@erp.com / demo123</div>
              <div>Customer: customer@erp.com / demo123</div>
            </div>
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input id="name" name="name" type="text"
                  className={`appearance-none relative block w-full px-3 py-3 border ${errors.name ? 'border-red-300' : 'border-gray-300'} placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm`}
                  placeholder="Enter your full name"
                  value={formData.name} onChange={handleInputChange} />
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input id="email" name="email" type="email" autoComplete="email"
                className={`appearance-none relative block w-full px-3 py-3 border ${errors.email ? 'border-red-300' : 'border-gray-300'} placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm`}
                placeholder="Enter your email"
                value={formData.email} onChange={handleInputChange} />
              {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input id="password" name="password" type="password" autoComplete="current-password"
                className={`appearance-none relative block w-full px-3 py-3 border ${errors.password ? 'border-red-300' : 'border-gray-300'} placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm`}
                placeholder="Enter your password"
                value={formData.password} onChange={handleInputChange} />
              {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
            </div>

            {!isLogin && (
              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">Account Type</label>
                <select id="role" name="role"
                  className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                  value={formData.role} onChange={handleInputChange}>
                  <option value="customer">Customer</option>
                  <option value="vendor">Vendor</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">Choose your account type based on how you'll use the platform</p>
              </div>
            )}
          </div>

          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-600">{errors.general}</p>
            </div>
          )}

          <div>
            <button type="submit" disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition duration-200">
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
            <button type="button" onClick={() => { setIsLogin(!isLogin); setFormData({ email: '', password: '', name: '', role: 'customer' }); setErrors({}); }}
              className="text-sm text-blue-600 hover:text-blue-500 transition duration-200">
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ===========================
   Dashboard Component
   (kept unchanged in look & logic; uses scoped data)
   =========================== */
const DashboardComponent = ({ data, currentUser }) => {
  const totalRevenue = data.orders.reduce((sum, order) => sum + order.total, 0);
  const totalOrders = data.orders.length;
  const pendingOrders = data.orders.filter(order => order.status === 'pending').length;
  const completedOrders = data.orders.filter(order => order.status === 'completed').length;
  const lowStockItems = data.products.filter(product => product.stock < 10).length;

  const monthlyRevenue = data.orders
    .filter(order => {
      const orderDate = new Date(order.date);
      const now = new Date();
      return (
        orderDate.getMonth() === now.getMonth() &&
        orderDate.getFullYear() === now.getFullYear()
      );
    })
    .reduce((sum, order) => sum + order.total, 0);

  const avgOrderValue = totalOrders ? totalRevenue / totalOrders : 0;
  const bestSellers = [...data.products]
    .sort((a, b) => (b.sold || 0) - (a.sold || 0))
    .slice(0, 3);

  const adminView = isAdmin(currentUser);

  const generateDashboardReport = (format) => {
    if (!isAdmin(currentUser) && !isVendor(currentUser)) {
      alert('You are not authorized to generate reports.');
      return;
    }

    const timestamp = new Date().toISOString().split('T')[0];

    const dashboardMetrics = {
      'Report Type': 'Executive Dashboard Report (Scoped View)',
      'Generated Date': timestamp,
      'Reporting Period': 'All Time',
      'Total Revenue': adminView ? totalRevenue.toLocaleString() : 'REDACTED',
      'Total Orders': totalOrders,
      'Pending Orders': pendingOrders,
      'Completed Orders': completedOrders,
      'Total Products': data.products.length,
      'Low Stock Alerts': lowStockItems,
      'Total Customers': data.users.filter(u => u.role === 'customer').length,
      'Active Vendors': data.vendors.length,
      'Average Order Value': adminView ? (totalRevenue / (totalOrders || 1)).toFixed(2) : 'REDACTED',
      'Total Stock Value': adminView ? data.products.reduce((sum, p) => sum + (p.stock * p.price), 0).toLocaleString() : 'REDACTED',
    };

    const bestSellersData = bestSellers.map((product, index) => ({
      Rank: index + 1,
      'Product Name': product.name,
      Category: product.category,
      'Units Sold': product.sold,
      'Unit Price': product.price,
      'Total Revenue': (product.sold * product.price).toLocaleString(),
      'Current Stock': product.stock,
      'Stock Status': product.stock < 10 ? 'Low' : 'Good',
    }));

    if (format === 'csv') {
      const csv = [
        '=== EXECUTIVE DASHBOARD REPORT ===',
        `Generated on: ${timestamp}`,
        '',
        '=== KEY BUSINESS METRICS ===',
        ...Object.entries(dashboardMetrics).map(([key, value]) => `${key},${value}`),
        '',
        '=== TOP PERFORMING PRODUCTS ===',
        bestSellersData.length ? Object.keys(bestSellersData[0]).join(',') : '',
        ...bestSellersData.map(row => Object.values(row).join(',')),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dashboard_report_${timestamp}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } else if (format === 'pdf') {
      const pdfContent = [
        'EXECUTIVE DASHBOARD REPORT',
        '========================',
        `Generated: ${timestamp}`,
        '',
        'BUSINESS OVERVIEW',
        '----------------',
        ...Object.entries(dashboardMetrics).map(([key, value]) => `${key}: ${value}`),
        '',
        'TOP PERFORMING PRODUCTS',
        '----------------------',
        ...bestSellers.map((product, index) => `${index + 1}. ${product.name} - ${product.sold} units sold ($${(product.sold * product.price).toLocaleString()} revenue)`),
      ].join('\n');

      const blob = new Blob([pdfContent], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dashboard_report_${timestamp}.txt`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Welcome back!</p>
        </div>
        <div className="flex gap-2">
          {(isAdmin(currentUser) || isVendor(currentUser)) && (
            <>
              <button onClick={() => generateDashboardReport('csv')} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center">
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </button>
              <button onClick={() => generateDashboardReport('pdf')} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center">
                <FileTextIcon className="w-4 h-4 mr-2" />
                Export Report
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {isAdmin(currentUser) && (
          <>
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <DollarSign className="w-8 h-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">${totalRevenue.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <TrendingUp className="w-8 h-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">This Month Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">${monthlyRevenue.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <BarChart3 className="w-8 h-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Avg Order Value</p>
                  <p className="text-2xl font-bold text-gray-900">${avgOrderValue.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <ShoppingCart className="w-8 h-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Completed Orders</p>
                  <p className="text-2xl font-bold text-gray-900">{completedOrders}</p>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <ShoppingCart className="w-8 h-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900">{totalOrders}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <AlertTriangle className="w-8 h-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Orders</p>
              <p className="text-2xl font-bold text-gray-900">{pendingOrders}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <Package className="w-8 h-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
              <p className="text-2xl font-bold text-gray-900">{lowStockItems}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Best Sellers */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Best Selling Products</h2>
        <div className="space-y-3">
          {bestSellers.map((product, index) => (
            <div key={product.id || product._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-bold text-blue-600">#{index + 1}</span>
                </div>
                <div className="ml-3">
                  <p className="font-medium text-gray-900">{product.name}</p>
                  <p className="text-sm text-gray-500">{product.category}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-gray-900">{product.sold} sold</p>
                <p className="text-sm text-gray-500">${product.price}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ===========================
   User Management Component
   (keeps UI + behavior; when admin adds/updates/deletes users we call backend when available)
   =========================== */
const UserManagementComponent = ({ data, currentUser, setData }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [editingUser, setEditingUser] = useState(null);

  const filteredUsers = data.users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole === 'all' || user.role === selectedRole;
    return matchesSearch && matchesRole;
  });

  const generateUserReport = (format) => {
    if (!isAdmin(currentUser) && !isVendor(currentUser)) {
      alert('You are not authorized to generate user reports.');
      return;
    }
    const timestamp = new Date().toISOString().split('T')[0];
    const userReportData = data.users.map(user => {
      const userOrders = data.orders.filter(order => order.customerId === user.id);
      const totalSpent = userOrders.reduce((sum, order) => sum + order.total, 0);

      return {
        'User ID': user.id,
        'Full Name': user.name,
        'Email Address': user.email,
        'User Role': user.role,
        'Account Status': user.status,
        'Total Orders': userOrders.length,
        'Total Spent ($)': totalSpent.toFixed(2),
        'Join Date': '2024-01-15',
        'Last Active': '2024-09-25',
        'Customer Tier': totalSpent > 1000 ? 'Premium' : totalSpent > 500 ? 'Gold' : 'Standard'
      };
    });
    const userAnalytics = {
      'Report Type': 'User Management Report',
      'Generated Date': timestamp,
      'Total Users': data.users.length,
      'Admin Users': data.users.filter(u => u.role === 'admin').length,
      'Vendor Users': data.users.filter(u => u.role === 'vendor').length,
      'Customer Users': data.users.filter(u => u.role === 'customer').length,
      'Active Users': data.users.filter(u => u.status === 'active').length,
      'Premium Customers': userReportData.filter(u => u['Customer Tier'] === 'Premium').length
    };

    if (format === 'csv') {
      const csv = [
        '=== USER MANAGEMENT REPORT ===',
        `Generated on: ${timestamp}`,
        '',
        '=== USER ANALYTICS ===',
        ...Object.entries(userAnalytics).map(([key, value]) => `${key},${value}`),
        '',
        '=== DETAILED USER DATA ===',
        Object.keys(userReportData[0]).join(','),
        ...userReportData.map(row => Object.values(row).join(','))
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user_management_report_${timestamp}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const saveUserEdits = async (updated) => {
    // If this user has a numeric id (mock) we update local only.
    // If it looks like a backend-created user (object id string), attempt backend PUT.
    const isBackendUser = typeof updated.id === 'string' && updated.id.length >= 12;

    if (isBackendUser) {
      try {
        const res = await fetch((window as any).__API_BASE__ + '/api/users/' + updated.id, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: updated.name, email: updated.email, role: updated.role, status: updated.status })
        });
        if (res.ok) {
          const body = await res.json();
          setData(prev => ({ ...prev, users: prev.users.map(u => u.id === updated.id ? { ...u, ...body } : u) }));
          setEditingUser(null);
          return;
        }
      } catch (e) {
        // ignore and fallback to local
      }
    }

    // fallback: local update for mock or on backend failure
    setData(prev => ({ ...prev, users: prev.users.map(u => u.id === updated.id ? { ...u, ...updated } : u) }));
    setEditingUser(null);
  };

  const deleteUser = async (id) => {
    if (!confirm('Are you sure you want to delete this user?')) return;

    const isBackendUser = typeof id === 'string' && id.length >= 12;
    if (isBackendUser) {
      try {
        const res = await fetch((window as any).__API_BASE__ + '/api/users/' + id, { method: 'DELETE' });
        if (res.ok) {
          setData(prev => ({ ...prev, users: prev.users.filter(u => u.id !== id) }));
          return;
        }
      } catch (e) {
        // fallback to local
      }
    }

    // fallback local removal
    setData(prev => ({ ...prev, users: prev.users.filter(u => u.id !== id) }));
  };

  const handleAddUserFromModal = async (newUser) => {
    // attempt to create on backend
    try {
      const res = await fetch((window as any).__API_BASE__ + '/api/users', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newUser.name, email: newUser.email, password: 'defaultpass123', role: newUser.role, status: newUser.status })
      });
      if (res.ok) {
        const body = await res.json();
        // backend returns id as ObjectId string
        setData(prev => ({ ...prev, users: [...prev.users, { ...body, id: body.id || body._id }] }));
        setEditingUser(null);
        return;
      }
    } catch (e) {
      // fallback
    }

    // fallback local
    const created = { ...newUser, id: Date.now() };
    setData(prev => ({ ...prev, users: [...prev.users, created] }));
    setEditingUser(null);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        <div className="flex gap-2">
          {(isAdmin(currentUser) || isVendor(currentUser)) && (
            <button onClick={() => generateUserReport('csv')} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center">
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </button>
          )}
          {isAdmin(currentUser) && (
            <button onClick={() => setEditingUser({ id: null, name: '', email: '', role: 'customer', status: 'active', isNew: true })} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center">
              <Plus className="w-4 h-4 mr-2" />
              Add User
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input type="text" placeholder="Search users..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>
          <select className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="vendor">Vendor</option>
            <option value="customer">Customer</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredUsers.map(user => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{user.name}</div>
                    <div className="text-sm text-gray-500">{user.email}</div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${user.role === 'admin' ? 'bg-purple-100 text-purple-800' : user.role === 'vendor' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>{user.role}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">{user.status}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                  {isAdmin(currentUser) && (
                    <>
                      <button onClick={() => setEditingUser(user)} className="text-blue-600 hover:text-blue-900">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => deleteUser(user.id)} className="text-red-600 hover:text-red-900">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit / Add Modal (simple) */}
      {editingUser && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-lg rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-4">{editingUser.id ? 'Edit User' : 'Add User'}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Full Name</label>
                <input type="text" className="w-full px-3 py-2 border rounded" value={editingUser.name} onChange={(e) => setEditingUser(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input type="email" className="w-full px-3 py-2 border rounded" value={editingUser.email} onChange={(e) => setEditingUser(prev => ({ ...prev, email: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Role</label>
                <select className="w-full px-3 py-2 border rounded" value={editingUser.role} onChange={(e) => setEditingUser(prev => ({ ...prev, role: e.target.value }))}>
                  <option value="customer">Customer</option>
                  <option value="vendor">Vendor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Status</label>
                <select className="w-full px-3 py-2 border rounded" value={editingUser.status} onChange={(e) => setEditingUser(prev => ({ ...prev, status: e.target.value }))}>
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setEditingUser(null)} className="px-4 py-2 rounded bg-gray-200">Cancel</button>
                <button onClick={() => {
                  if (editingUser.id && !editingUser.isNew) {
                    saveUserEdits(editingUser);
                  } else {
                    handleAddUserFromModal(editingUser);
                  }
                }} className="px-4 py-2 rounded bg-blue-600 text-white">Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ===========================
   Inventory Management Component
   (keeps UI; when adding product it tries backend first)
   =========================== */
const InventoryManagementComponent = ({ data, currentUser, setData }) => {
  const lowStockProducts = data.products.filter(product => product.stock < 10);
  const totalStockValue = data.products.reduce((sum, product) => sum + (product.stock * product.price), 0);

  const [addingProduct, setAddingProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', category: '', stock: 0, price: 0 });

  const generateInventoryReport = (format) => {
    if (!isAdmin(currentUser) && !isVendor(currentUser)) {
      alert('You are not authorized to generate inventory reports.');
      return;
    }

    const timestamp = new Date().toISOString().split('T')[0];
    const reportData = data.products.map(product => ({
      'Product ID': product.id,
      'Product Name': product.name,
      'Category': product.category,
      'Current Stock': product.stock,
      'Unit Price ($)': product.price,
      'Stock Value ($)': (product.stock * product.price).toFixed(2),
      'Units Sold': product.sold,
      'Revenue Generated ($)': (product.sold * product.price).toFixed(2),
      'Stock Status': product.stock < 10 ? 'Low Stock' : product.stock < 50 ? 'Medium Stock' : 'High Stock',
      'Vendor ID': product.vendorId || 'N/A'
    }));

    const summaryData = {
      'Report Type': 'Inventory Management Report',
      'Generated Date': timestamp,
      'Total Products': data.products.length,
      'Low Stock Items': lowStockProducts.length,
      'Total Stock Value': totalStockValue.toLocaleString()
    };

    if (format === 'csv') {
      const csv = [
        '=== INVENTORY MANAGEMENT REPORT ===',
        `Generated on: ${timestamp}`,
        '',
        '=== SUMMARY ===',
        ...Object.entries(summaryData).map(([key, value]) => `${key},${value}`),
        '',
        '=== DETAILED INVENTORY DATA ===',
        Object.keys(reportData[0]).join(','),
        ...reportData.map(row => Object.values(row).join(','))
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory_report_${timestamp}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } else if (format === 'json') {
      const jsonData = {
        reportInfo: summaryData,
        inventoryData: reportData,
        lowStockAlerts: lowStockProducts.map(p => ({ id: p.id, name: p.name, currentStock: p.stock, alertLevel: 'LOW' }))
      };

      const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory_report_${timestamp}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const handleAddProduct = async () => {
    // Validate
    if (!newProduct.name) { alert('Product name is required'); return; }

    // Try backend POST /api/products
    const payload = {
      name: newProduct.name,
      category: newProduct.category || 'General',
      stock: Number(newProduct.stock) || 0,
      price: Number(newProduct.price) || 0,
      vendorId: isVendor(currentUser) ? currentUser.id : undefined
    };

    try {
      const res = await fetch((window as any).__API_BASE__ + '/api/products', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (res.ok) {
        const body = await res.json();
        // body contains _id and id fields - map to consistent shape
        const created = {
          id: body.id || body._id || body._id,
          name: body.name,
          category: body.category,
          stock: body.stock,
          price: body.price,
          vendorId: body.vendorId,
          sold: body.sold
        };
        setData(prev => ({ ...prev, products: [...prev.products, created] }));

        // update vendors list if needed
        if (isVendor(currentUser)) {
          const existing = data.vendors.find(v => v.id === currentUser.id);
          if (!existing) {
            setData(prev => ({ ...prev, vendors: [...prev.vendors, { id: currentUser.id, name: currentUser.name, email: currentUser.email, commission: 10, totalSales: 0, productsCount: 1 }] }));
          } else {
            setData(prev => ({ ...prev, vendors: prev.vendors.map(v => v.id === currentUser.id ? { ...v, productsCount: (v.productsCount || 0) + 1 } : v) }));
          }
        }

        setAddingProduct(false);
        setNewProduct({ name: '', category: '', stock: 0, price: 0 });
        return;
      }
    } catch (e) {
      // backend unreachable -> fallback
    }

    // fallback: local creation (mock)
    const createdLocal = {
      id: Date.now(),
      name: newProduct.name,
      category: newProduct.category || 'General',
      stock: Number(newProduct.stock) || 0,
      price: Number(newProduct.price) || 0,
      vendorId: isVendor(currentUser) ? currentUser.id : (newProduct.vendorId || null),
      sold: 0
    };

    setData(prev => ({ ...prev, products: [...prev.products, createdLocal] }));

    // vendor bookkeeping local
    if (isVendor(currentUser)) {
      const existing = data.vendors.find(v => v.id === currentUser.id);
      if (!existing) {
        setData(prev => ({ ...prev, vendors: [...prev.vendors, { id: currentUser.id, name: currentUser.name, email: currentUser.email, commission: 10, totalSales: 0, productsCount: 1 }] }));
      } else {
        setData(prev => ({ ...prev, vendors: prev.vendors.map(v => v.id === currentUser.id ? { ...v, productsCount: (v.productsCount || 0) + 1 } : v) }));
      }
    }

    setAddingProduct(false);
    setNewProduct({ name: '', category: '', stock: 0, price: 0 });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">{isVendor(currentUser) ? 'My Products' : 'Inventory Management'}</h1>
        <div className="flex gap-2">
          {(isAdmin(currentUser) || isVendor(currentUser)) && (
            <>
              <button onClick={() => generateInventoryReport('csv')} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center">
                <Download className="w-4 h-4 mr-2" /> Export CSV
              </button>
              <button onClick={() => generateInventoryReport('json')} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center">
                <Download className="w-4 h-4 mr-2" /> Export JSON
              </button>
            </>
          )}
          {(isAdmin(currentUser) || isVendor(currentUser)) && (
            <button onClick={() => setAddingProduct(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center">
              <Plus className="w-4 h-4 mr-2" /> Add Product
            </button>
          )}
        </div>
      </div>

      {/* Inventory Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <Package className="w-8 h-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Products</p>
              <p className="text-2xl font-bold text-gray-900">{data.products.length}</p>
            </div>
          </div>
        </div>
        {(isAdmin(currentUser) || isVendor(currentUser)) && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <DollarSign className="w-8 h-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Stock Value</p>
                <p className="text-2xl font-bold text-gray-900">${totalStockValue.toLocaleString()}</p>
              </div>
            </div>
          </div>
        )}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <AlertTriangle className="w-8 h-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Low Stock Items</p>
              <p className="text-2xl font-bold text-gray-900">{lowStockProducts.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStockProducts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
            <h3 className="text-lg font-semibold text-red-800">Low Stock Alert</h3>
          </div>
          <p className="text-red-700 mt-1">The following products are running low on stock:</p>
          <ul className="mt-2 space-y-1">
            {lowStockProducts.map(product => (<li key={product.id} className="text-red-700">• {product.name} ({product.stock} remaining)</li>))}
          </ul>
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sold</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.products.map(product => (
              <tr key={product.id || product._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-medium text-gray-900">{product.name}</div></td>
                <td className="px-6 py-4 whitespace-nowrap"><span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">{product.category}</span></td>
                <td className="px-6 py-4 whitespace-nowrap"><span className={`text-sm font-medium ${product.stock < 10 ? 'text-red-600' : 'text-gray-900'}`}>{product.stock}</span></td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${(product.price).toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.sold}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                  {(isAdmin(currentUser) || (isVendor(currentUser) && product.vendorId === currentUser.id)) && (
                    <button className="text-blue-600 hover:text-blue-900"><Edit className="w-4 h-4" /></button>
                  )}
                  <button className="text-green-600 hover:text-green-900"><Eye className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Product Modal */}
      {addingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Add Product</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Product Name</label>
                <input type="text" className="w-full px-3 py-2 border rounded" value={newProduct.name} onChange={(e) => setNewProduct(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Category</label>
                <input type="text" className="w-full px-3 py-2 border rounded" value={newProduct.category} onChange={(e) => setNewProduct(prev => ({ ...prev, category: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Stock</label>
                  <input type="number" className="w-full px-3 py-2 border rounded" value={newProduct.stock} onChange={(e) => setNewProduct(prev => ({ ...prev, stock: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Price</label>
                  <input type="number" className="w-full px-3 py-2 border rounded" value={newProduct.price} onChange={(e) => setNewProduct(prev => ({ ...prev, price: e.target.value }))} />
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setAddingProduct(false)} className="px-4 py-2 rounded bg-gray-200">Cancel</button>
                <button onClick={handleAddProduct} className="px-4 py-2 rounded bg-blue-600 text-white">Create</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ===========================
   Shop Component
   - fetches products & cart from backend on mount; add/remove checkout use backend
   - after successful checkout, fetch orders and merge into app data (so the order shows up)
   =========================== */
/* ===========================
   Shop Component (fixed)
   =========================== */
const ShopComponent = ({ data, currentUser, setData }) => {
  const [products, setProducts] = React.useState(data.products || []);
  const [cart, setCart] = React.useState({ items: [] });
  const userId = currentUser?.id || 999;

  const normalizeId = (p) => String(p.id || p._id);

  // refresh products if global data changes
  React.useEffect(() => {
    setProducts(data.products || []);
  }, [data.products]);

  // 🔹 Add to Cart and reduce stock
  const addToCart = (product) => {
    const pid = normalizeId(product);

    // prevent adding if out of stock
    if (product.stock <= 0) {
      alert("Out of stock!");
      return;
    }

    // reduce stock in global data
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        normalizeId(p) === pid ? { ...p, stock: p.stock - 1 } : p
      ),
    }));

    // update cart
    setCart((prev) => {
      const existing = prev.items.find((it) => String(it.productId) === pid);
      if (existing) {
        return {
          items: prev.items.map((it) =>
            String(it.productId) === pid
              ? { ...it, quantity: it.quantity + 1 }
              : it
          ),
        };
      } else {
        return {
          items: [
            ...prev.items,
            {
              productId: pid,
              productName: product.name,
              price: product.price,
              quantity: 1,
            },
          ],
        };
      }
    });
  };

  // 🔹 Remove from Cart and restore stock
  const removeFromCart = (productId) => {
    const target = cart.items.find((it) => String(it.productId) === String(productId));
    if (!target) return;

    // restore stock in global data
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        normalizeId(p) === String(productId)
          ? { ...p, stock: p.stock + target.quantity }
          : p
      ),
    }));

    // remove from cart
    setCart((prev) => ({
      items: prev.items.filter((it) => String(it.productId) !== String(productId)),
    }));
  };

  // 🔹 Checkout (creates offline orders + clears cart)
  const checkout = () => {
    if (cart.items.length === 0) {
      alert("Cart is empty!");
      return;
    }

    const createdOrders = cart.items.map((it) => ({
      id: Date.now() + Math.floor(Math.random() * 1000),
      customerId: userId,
      productId: it.productId,
      quantity: it.quantity,
      total: (it.price || 0) * it.quantity,
      status: "completed",
      date: new Date().toISOString().split("T")[0],
    }));

    setData((prev) => ({
      ...prev,
      orders: [...createdOrders, ...prev.orders],
    }));

    setCart({ items: [] });
    alert("Checkout completed!");
  };

  const totalPrice = cart.items.reduce(
    (sum, it) => sum + (it.price || 0) * it.quantity,
    0
  );

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-4">Shop</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.map((p) => (
          <div key={normalizeId(p)} className="bg-white p-4 rounded shadow">
            <h3 className="font-medium">{p.name}</h3>
            <p className="text-sm text-gray-500">{p.category}</p>
            <p className="mt-2">Price: ${p.price}</p>
            <p className="text-sm text-gray-500">Stock: {p.stock}</p>
            <div className="mt-3">
              <button
                onClick={() => addToCart(p)}
                disabled={p.stock <= 0}
                className={`px-3 py-1 rounded text-white ${
                  p.stock > 0 ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-400 cursor-not-allowed"
                }`}
              >
                {p.stock > 0 ? "Add to cart" : "Out of stock"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Cart */}
      <div className="mt-6 bg-white p-4 rounded shadow">
        <h3 className="font-semibold">Your Cart</h3>
        {cart.items.length > 0 ? (
          <>
            <ul className="mt-2">
              {cart.items.map((it) => (
                <li
                  key={String(it.productId)}
                  className="flex justify-between py-1"
                >
                  <span>
                    {it.productName} (x{it.quantity})
                  </span>
                  <span>${(it.price || 0) * it.quantity}</span>
                  <button
                    onClick={() => removeFromCart(it.productId)}
                    className="ml-2 text-red-600"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 font-bold">Total: ${totalPrice}</div>
            <div className="mt-3">
              <button
                onClick={checkout}
                className="px-4 py-2 rounded bg-green-600 text-white"
              >
                Checkout
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-gray-500 mt-2">Cart is empty</p>
        )}
      </div>
    </div>
  );
};

/* ===========================
   Sales Component
   (keeps UI; uses data.orders + data.products to render; no backend calls necessary here)
   =========================== */
const SalesComponent = ({ data, currentUser }) => {
  const totalRevenue = data.orders.reduce((sum, order) => sum + order.total, 0);
  const completedOrders = data.orders.filter(order => order.status === 'completed');
  const avgOrderValue = data.orders.length ? (totalRevenue / data.orders.length) : 0;
  const monthlyRevenue = data.orders.filter(order => {
    const orderDate = new Date(order.date);
    const currentMonth = new Date().getMonth();
    return orderDate.getMonth() === currentMonth;
  }).reduce((sum, order) => sum + order.total, 0);

  const generateSalesReport = (format) => {
    if (!isAdmin(currentUser) && !isVendor(currentUser)) { alert('You are not authorized to generate sales reports.'); return; }
    const timestamp = new Date().toISOString().split('T')[0];
    const reportData = data.orders.map(order => {
      const product = data.products.find(p => p.id === order.productId || String(p.id) === String(order.productId) || String(p._id) === String(order.productId));
      const customer = data.users.find(u => u.id === order.customerId);
      const vendor = data.vendors.find(v => v.id === order.vendorId);
      return {
        'Order ID': order.id,
        'Order Date': order.date,
        'Customer Name': customer?.name || 'Unknown',
        'Customer Email': customer?.email || 'N/A',
        'Product Name': product?.name || 'Unknown',
        'Product Category': product?.category || 'N/A',
        'Vendor Name': vendor?.name || 'Unknown',
        'Quantity': order.quantity,
        'Unit Price ($)': product?.price || 0,
        'Total Amount ($)': order.total,
        'Order Status': order.status,
        'Commission Rate (%)': vendor?.commission || 0,
        'Commission Amount ($)': vendor ? ((order.total * vendor.commission) / 100).toFixed(2) : 0
      };
    });

    const analytics = {
      'Report Type': 'Sales & Revenue Report (Scoped)',
      'Generated Date': timestamp,
      'Total Orders': data.orders.length,
      'Completed Orders': completedOrders.length,
      'Pending Orders': data.orders.filter(o => o.status === 'pending').length,
      'Cancelled Orders': data.orders.filter(o => o.status === 'cancelled').length,
      'Total Revenue': isAdmin(currentUser) ? totalRevenue.toLocaleString() : 'REDACTED',
      'Monthly Revenue': isAdmin(currentUser) ? monthlyRevenue.toLocaleString() : 'REDACTED',
      'Average Order Value': isAdmin(currentUser) ? avgOrderValue.toFixed(2) : 'REDACTED'
    };

    if (format === 'csv') {
      const csv = [
        '=== SALES & REVENUE REPORT ===',
        `Generated on: ${timestamp}`,
        '',
        '=== SALES ANALYTICS ===',
        ...Object.entries(analytics).map(([key, value]) => `${key},${value}`),
        '',
        '=== DETAILED SALES DATA ===',
        Object.keys(reportData[0] || {}).join(','),
        ...reportData.map(row => Object.values(row).join(','))
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales_report_${timestamp}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } else if (format === 'excel') {
      const excelData = [
        '=== SALES DASHBOARD EXPORT ===',
        `Report Generated: ${timestamp}`,
        '',
        '=== KEY METRICS ===',
        'Metric,Value',
        ...Object.entries(analytics).map(([key, value]) => `${key},${value}`),
        '',
        '=== COMPLETE ORDER DETAILS ===',
        Object.keys(reportData[0] || {}).join(','),
        ...reportData.map(row => Object.values(row).join(','))
      ].join('\n');

      const blob = new Blob([excelData], { type: 'application/vnd.ms-excel' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales_report_${timestamp}.xls`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const generateInvoiceForOrder = (order) => {
    if (!isCustomer(currentUser) && !isAdmin(currentUser)) { alert('Only customers and admins can generate invoices.'); return; }
    if (isCustomer(currentUser) && order.customerId !== currentUser.id) { alert('You can only generate invoices for your own orders.'); return; }

    const product = data.products.find(p => p.id === order.productId);
    const timestamp = new Date().toISOString().split('T')[0];
    const invoiceContent = [
      `INVOICE`,
      `Invoice Date: ${timestamp}`,
      `Invoice No: INV-${order.id}`,
      '',
      `Customer ID: ${order.customerId}`,
      `Product: ${product?.name || 'Unknown'}`,
      `Quantity: ${order.quantity}`,
      `Unit Price: ${product?.price || 0}`,
      `Total: $${order.total}`,
      '',
      `Status: ${order.status}`,
      '',
      `Thank you for your purchase!`
    ].join('\n');

    const blob = new Blob([invoiceContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice_order_${order.id}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">{isCustomer(currentUser) ? 'My Orders' : 'Sales & Revenue'}</h1>
        <div className="flex gap-2">
          {(isAdmin(currentUser) || isVendor(currentUser)) && (
            <>
              <button onClick={() => generateSalesReport('csv')} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center">
                <Download className="w-4 h-4 mr-2" /> Export CSV
              </button>
              <button onClick={() => generateSalesReport('excel')} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center">
                <Download className="w-4 h-4 mr-2" /> Export Excel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {isAdmin(currentUser) && (
          <>
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <DollarSign className="w-8 h-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">${totalRevenue.toLocaleString()}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center">
                <TrendingUp className="w-8 h-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">This Month</p>
                  <p className="text-2xl font-bold text-gray-900">${monthlyRevenue.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <ShoppingCart className="w-8 h-8 text-purple-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed Orders</p>
              <p className="text-2xl font-bold text-gray-900">{completedOrders.length}</p>
            </div>
          </div>
        </div>

        {isAdmin(currentUser) && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <BarChart3 className="w-8 h-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Avg Order Value</p>
                <p className="text-2xl font-bold text-gray-900">${avgOrderValue.toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Orders</h2>
        </div>
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              {isCustomer(currentUser) && (<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice</th>)}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.orders.map(order => {
              const product = data.products.find(p => p.id === order.productId || String(p.id) === String(order.productId) || String(p._id) === String(order.productId));
              return (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">#{order.id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product?.name || 'Unknown'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{order.quantity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${order.total}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${order.status === 'completed' ? 'bg-green-100 text-green-800' : order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>{order.status}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{order.date}</td>
                  {isCustomer(currentUser) && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <button onClick={() => generateInvoiceForOrder(order)} className="bg-blue-600 text-white px-3 py-1 rounded-lg">Generate Invoice</button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ===========================
   Settings Component (unchanged)
   =========================== */
const SettingsComponent = () => {
  const [settings, setSettings] = useState({
    siteName: 'E-commerce ERP',
    currency: 'USD',
    taxRate: '8.5',
    lowStockAlert: '10',
    emailNotifications: true,
    smsNotifications: false,
    autoBackup: true
  });

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg">Save Changes</button>
      </div>

      {/* General Settings */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">General Settings</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Site Name</label>
            <input type="text" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" value={settings.siteName} onChange={(e) => handleSettingChange('siteName', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" value={settings.currency} onChange={(e) => handleSettingChange('currency', e.target.value)}>
              <option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="INR">INR</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tax Rate (%)</label>
            <input type="number" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" value={settings.taxRate} onChange={(e) => handleSettingChange('taxRate', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Low Stock Alert Threshold</label>
            <input type="number" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" value={settings.lowStockAlert} onChange={(e) => handleSettingChange('lowStockAlert', e.target.value)} />
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Notification Settings</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">Email Notifications</p>
              <p className="text-sm text-gray-500">Receive order and system notifications via email</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={settings.emailNotifications} onChange={(e) => handleSettingChange('emailNotifications', e.target.checked)} />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">SMS Notifications</p>
              <p className="text-sm text-gray-500">Receive critical alerts via SMS</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={settings.smsNotifications} onChange={(e) => handleSettingChange('smsNotifications', e.target.checked)} />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">Auto Backup</p>
              <p className="text-sm text-gray-500">Automatically backup system data daily</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={settings.autoBackup} onChange={(e) => handleSettingChange('autoBackup', e.target.checked)} />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===========================
   Main ERP Component
   - On mount tries to fetch backend data and MERGE with mock data
   - Passes setData into Shop so checkout updates orders in global data
   =========================== */
const EcommerceERP = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeModule, setActiveModule] = useState('dashboard');
  const [data, setData] = useState(initialData);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // On mount: try to fetch backend data (users, products, orders, vendors) and merge with mock data
  useEffect(() => {
    let mounted = true;

    const fetchAndMerge = async () => {
      try {
        // products
        const prods = await fetch((window as any).__API_BASE__ + '/api/products').then(r => r.json());
        if (Array.isArray(prods) && mounted) {
          const normalized = prods.map(p => ({ ...p, id: p.id || p._id || p._id }));
          setData(prev => {
            // merge preserving mock entries and avoiding exact duplicate ids
            const byId = new Map();
            prev.products.forEach(p => byId.set(String(p.id), p));
            normalized.forEach(p => { if (!byId.has(String(p.id))) byId.set(String(p.id), p); });
            return { ...prev, products: Array.from(byId.values()) };
          });
        }
      } catch (e) {
        // ignore - keep mock
      }

      try {
        const users = await fetch((window as any).__API_BASE__ + '/api/users').then(r => r.json());
        if (Array.isArray(users) && mounted) {
          const normalized = users.map(u => ({ id: u.id || u._id || u._id, name: u.name, email: u.email, role: u.role, status: u.status }));
          setData(prev => {
            const byEmail = new Map();
            prev.users.forEach(u => byEmail.set(u.email, u));
            normalized.forEach(u => { if (!byEmail.has(u.email)) byEmail.set(u.email, u); });
            return { ...prev, users: Array.from(byEmail.values()) };
          });
        }
      } catch (e) {
        // ignore
      }

      try {
        const vendors = await fetch((window as any).__API_BASE__ + '/api/vendors').then(r => r.json());
        if (Array.isArray(vendors) && mounted) {
          setData(prev => {
            const byId = new Map();
            prev.vendors.forEach(v => byId.set(String(v.id), v));
            vendors.forEach(v => { if (!byId.has(String(v.id))) byId.set(String(v.id), v); });
            return { ...prev, vendors: Array.from(byId.values()) };
          });
        }
      } catch (e) { /* ignore */ }

      try {
        const orders = await fetch((window as any).__API_BASE__ + '/api/orders').then(r => r.json());
        if (Array.isArray(orders) && mounted) {
          const normalized = orders.map(o => ({ id: o.id || o._id, customerId: o.customerId, vendorId: o.vendorId, productId: o.productId, quantity: o.quantity, total: o.total, status: o.status, date: o.date, items: o.items }));
          setData(prev => {
            const existingIds = new Set(prev.orders.map(o => String(o.id)));
            const merged = [...prev.orders];
            for (const o of normalized) if (!existingIds.has(String(o.id))) merged.unshift(o);
            return { ...prev, orders: merged };
          });
        }
      } catch (e) { /* ignore */ }
    };

    fetchAndMerge();

    return () => { mounted = false; };
  }, []);

  const handleLogin = (user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    setActiveModule('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsAuthenticated(false);
    setActiveModule('dashboard');
  };

  const handleSignUp = (newUser) => {
    // ensure only customer/vendor signups are allowed (frontend enforced by form)
    setData(prev => ({ ...prev, users: [...prev.users, newUser] }));
    // auto-login new signup
    handleLogin(newUser);
  };

  // Show authentication screen if not logged in
  if (!isAuthenticated) {
    return <AuthenticationComponent onLogin={handleLogin} onSignUp={handleSignUp} />;
  }

  const adminModules = [
    { id: 'dashboard', name: 'Dashboard', icon: Home },
    { id: 'users', name: 'User Management', icon: Users },
    { id: 'inventory', name: 'Inventory', icon: Package },
    { id: 'sales', name: 'Sales & Revenue', icon: DollarSign },
    { id: 'settings', name: 'Settings', icon: Settings }
  ];

  const vendorModules = [
    { id: 'dashboard', name: 'Dashboard', icon: Home },
    { id: 'inventory', name: 'My Products', icon: Package },
    { id: 'sales', name: 'My Sales', icon: DollarSign }
  ];

  const customerModules = [
    { id: 'dashboard', name: 'Dashboard', icon: Home },
    { id: 'shop', name: 'Shop', icon: ShoppingCart },
    { id: 'sales', name: 'My Orders', icon: FileTextIcon }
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

  // Scope data per current user (so components receive only permitted records)
  const scopedData = getScopedData(currentUser, data);

  const renderContent = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardComponent data={scopedData} currentUser={currentUser} />;
      case 'users':
        if (!isAdmin(currentUser)) {
          return (<div className="p-6"><h2 className="text-xl font-semibold">Access Denied</h2><p className="text-gray-600 mt-2">You are not authorized to view User Management.</p></div>);
        }
        return <UserManagementComponent data={scopedData} currentUser={currentUser} setData={setData} />;
      case 'inventory':
        return <InventoryManagementComponent data={scopedData} currentUser={currentUser} setData={setData} />;
      case 'sales':
        return <SalesComponent data={scopedData} currentUser={currentUser} />;
      case 'shop':
        return <ShopComponent data={scopedData} currentUser={currentUser} setData={setData} />;
      case 'settings':
        if (!isAdmin(currentUser)) {
          return (<div className="p-6"><h2 className="text-xl font-semibold">Access Denied</h2><p className="text-gray-600 mt-2">You are not authorized to view Settings.</p></div>);
        }
        return <SettingsComponent />;
      default:
        return <DashboardComponent data={scopedData} currentUser={currentUser} />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-white shadow-lg transition-all duration-300 flex flex-col flex-shrink-0`}>
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          {sidebarOpen && (<h1 className="text-xl font-bold text-gray-800">E-commerce ERP</h1>)}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-gray-100">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-2">
            {modules.map(module => {
              const IconComponent = module.icon;
              return (
                <li key={module.id}>
                  <button onClick={() => setActiveModule(module.id)}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-left transition-colors ${activeModule === module.id ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}>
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
              <span className="text-sm font-bold text-blue-600">{currentUser?.name?.split(' ').map(n => n[0]).join('') || 'U'}</span>
            </div>
            {sidebarOpen && (
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-700">{currentUser?.name}</p>
                <p className="text-xs text-gray-500 capitalize">{currentUser?.role}</p>
              </div>
            )}
            {sidebarOpen && (
              <button onClick={handleLogout} className="p-1 text-gray-400 hover:text-gray-600" title="Logout"><LogOut className="w-4 h-4" /></button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center space-x-4">
              <h2 className="text-lg font-semibold text-gray-800 capitalize">{activeModule.replace('-', ' ')}</h2>
            </div>
            <div className="flex items-center space-x-4">
              <button className="relative p-2 text-gray-400 hover:text-gray-600"><Bell className="w-5 h-5" /><span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span></button>
              <div className="px-3 py-1 text-sm border border-gray-300 rounded-lg bg-gray-50"><span className="capitalize">{currentUser?.role} View</span></div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-gray-100">{renderContent()}</main>
      </div>
    </div>
  );
};

export default EcommerceERP;
