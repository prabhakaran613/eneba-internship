import { useEffect, useState } from 'react';

interface AdminUser {
  id: number;
  name: string;
  email: string;
  is_admin: boolean;
}

interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  image: string | null;
  category: string | null;
  stock: number;
}

interface OrderItem {
  id: number;
  product_id?: number;
  quantity: number;
  unit_price: number;
  product?: {
    id?: number;
    name: string;
    image?: string | null;
  };
}

interface Order {
  id: number;
  customer_name: string;
  customer_email: string;
  total_amount: number;
  status: string;
  created_at: string;
  items: OrderItem[];
}

interface AdminDashboardProps {
  token: string;
  user: AdminUser;
  onLogout: () => void;
}

const BACKEND_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const API = `${BACKEND_BASE_URL}/api`;

function getProductImageUrl(image: string | null): string {
  if (!image) return '';

  const cleanPath = image.replace(/^\/+/, '');

  if (/^https?:\/\//i.test(cleanPath)) {
    return cleanPath;
  }

  if (cleanPath.startsWith('storage/')) {
    return `${BACKEND_BASE_URL}/${cleanPath}`;
  }

  return `${BACKEND_BASE_URL}/storage/${cleanPath}`;
}

const emptyProduct = {
  name: '',
  description: '',
  price: '',
  category: '',
  stock: '0',
};

function AdminDashboard({
  token,
  user,
  onLogout,
}: AdminDashboardProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [activeSection, setActiveSection] = useState<'orders' | 'products'>('orders');

  // Search, filter, and sort controls for the management tables
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderSort, setOrderSort] = useState('newest');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [productSort, setProductSort] = useState('name-asc');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [productForm, setProductForm] = useState(emptyProduct);

  // Order details state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loadingOrderDetails, setLoadingOrderDetails] = useState(false);
  const [orderDetailsError, setOrderDetailsError] = useState('');

  const authHeaders = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };

  // Load customer orders
  const fetchOrders = async () => {
    try {
      const response = await fetch(`${API}/admin/orders`, {
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load orders.');
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load orders.'
      );
    }
  };

  // Load products
  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API}/products`, {
        headers: { Accept: 'application/json' },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load products.');
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load products.'
      );
    }
  };

  // Refresh dashboard information
  const refreshDashboard = async () => {
    setLoading(true);
    setError('');

    await Promise.all([fetchOrders(), fetchProducts()]);

    setLoading(false);
  };

  useEffect(() => {
    refreshDashboard();
  }, [token]);

  // Fetch complete information about one order
  const viewOrderDetails = async (orderId: number) => {
    setSelectedOrder(null);
    setOrderDetailsError('');
    setLoadingOrderDetails(true);

    try {
      const response = await fetch(
        `${API}/admin/orders/${orderId}`,
        {
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not load order details.');
      }

      setSelectedOrder(data.order);
    } catch (err) {
      setOrderDetailsError(
        err instanceof Error
          ? err.message
          : 'Could not load order details.'
      );
    } finally {
      setLoadingOrderDetails(false);
    }
  };

  // Close order details
  const closeOrderDetails = () => {
    setSelectedOrder(null);
    setOrderDetailsError('');
  };

  // Update order status
  const updateOrderStatus = async (orderId: number, status: string) => {
    try {
      const response = await fetch(
        `${API}/admin/orders/${orderId}/status`,
        {
          method: 'PUT',
          headers: {
            ...authHeaders,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Status update failed.');
      }

      await fetchOrders();

      // Keep the details view synchronized after a status change
      if (selectedOrder?.id === orderId) {
        await viewOrderDetails(orderId);
      }
    } catch (err) {
      alert(
        err instanceof Error ? err.message : 'Status update failed.'
      );
    }
  };

  // Open the add product form
  const openAddProductForm = () => {
    setEditingProductId(null);
    setProductForm(emptyProduct);
    setSelectedImage(null);
    setShowProductForm(true);
    setError('');
  };

  // Open the edit product form
  const openEditProductForm = (product: Product) => {
    setEditingProductId(product.id);

    setProductForm({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      category: product.category || '',
      stock: String(product.stock ?? 0),
    });

    setSelectedImage(null);
    setShowProductForm(true);
    setError('');
  };

  // Save a new product or update an existing product
  const saveProduct = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setSavingProduct(true);
    setError('');

    const payload = new FormData();

    payload.append('name', productForm.name);
    payload.append('description', productForm.description);
    payload.append('price', productForm.price);
    payload.append('category', productForm.category);
    payload.append('stock', productForm.stock);

    if (selectedImage) {
      payload.append('image', selectedImage);
    }

    try {
      const isEditing = editingProductId !== null;

      const url = isEditing
        ? `${API}/products/${editingProductId}`
        : `${API}/products`;

      if (isEditing) {
        payload.append('_method', 'PUT');
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: authHeaders,
        body: payload,
      });

      const data = await response.json();

      if (!response.ok) {
        const validationErrors = data.errors
          ? Object.values(data.errors).flat().join(' ')
          : '';

        throw new Error(
          validationErrors ||
          data.message ||
          'Could not save product.'
        );
      }

      setShowProductForm(false);
      setProductForm(emptyProduct);
      setEditingProductId(null);
      setSelectedImage(null);

      await fetchProducts();

      alert(data.message || 'Product saved successfully.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save product.'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  // Delete a product
  const deleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API}/products/${product.id}`,
        {
          method: 'DELETE',
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete product.');
      }

      await fetchProducts();

      alert(data.message || 'Product deleted successfully.');
    } catch (err) {
      alert(
        err instanceof Error ? err.message : 'Could not delete product.'
      );
    }
  };

  // Close the product form without saving
  const closeProductForm = () => {
    setShowProductForm(false);
    setEditingProductId(null);
    setProductForm(emptyProduct);
    setSelectedImage(null);
    setError('');
  };
    // Calculate dashboard statistics from the Laravel API data
  const totalOrderValue = orders.reduce(
    (total, order) => total + Number(order.total_amount),
    0
  );

  // Revenue includes completed orders only.
  const completedRevenue = orders
    .filter((order) => order.status === 'completed')
    .reduce((total, order) => total + Number(order.total_amount), 0);

  const pendingOrderCount = orders.filter(
    (order) => order.status === 'pending'
  ).length;

  // Low-stock threshold: 3 units or fewer.
  const lowStockProducts = products
    .filter((product) => Number(product.stock) <= 3)
    .sort((a, b) => Number(a.stock) - Number(b.stock));

  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .slice(0, 5);

  // Apply the selected search, filter, and sort settings to customer orders.
  const filteredOrders = orders
    .filter((order) => {
      const search = orderSearch.trim().toLowerCase();
      const matchesSearch = !search || [
        String(order.id),
        order.customer_name,
        order.customer_email,
        ...order.items.map((item) => item.product?.name || ''),
      ].some((value) => value.toLowerCase().includes(search));

      const matchesStatus =
        orderStatusFilter === 'all' || order.status === orderStatusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (orderSort === 'oldest') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (orderSort === 'total-high') {
        return Number(b.total_amount) - Number(a.total_amount);
      }
      if (orderSort === 'total-low') {
        return Number(a.total_amount) - Number(b.total_amount);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  // Apply the selected search, category filter, and sort settings to products.
  const productCategories = [...new Set(
    products.map((product) => product.category).filter(
      (category): category is string => Boolean(category && category.trim())
    )
  )].sort((a, b) => a.localeCompare(b));

  const filteredProducts = products
    .filter((product) => {
      const search = productSearch.trim().toLowerCase();
      const matchesSearch = !search || [
        String(product.id),
        product.name,
        product.description || '',
        product.category || '',
      ].some((value) => value.toLowerCase().includes(search));

      const matchesCategory =
        productCategoryFilter === 'all' || product.category === productCategoryFilter;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (productSort === 'name-desc') return b.name.localeCompare(a.name);
      if (productSort === 'price-low') return Number(a.price) - Number(b.price);
      if (productSort === 'price-high') return Number(b.price) - Number(a.price);
      if (productSort === 'stock-low') return Number(a.stock) - Number(b.stock);
      if (productSort === 'stock-high') return Number(b.stock) - Number(a.stock);
      return a.name.localeCompare(b.name);
    });

  // Export the currently visible (searched, filtered, and sorted) orders to CSV.
  const exportOrdersToCSV = () => {
    if (filteredOrders.length === 0) {
      alert('There are no orders to export.');
      return;
    }

    // Escape CSV values and neutralize spreadsheet formulas in text fields.
    const csvCell = (value: string | number) => {
      let text = String(value ?? '');

      if (/^[=+@\-\t\r]/.test(text)) {
        text = `'${text}`;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Order ID',
      'Customer Name',
      'Customer Email',
      'Order Date',
      'Status',
      'Products',
      'Total Quantity',
      'Total Amount (EUR)',
    ];

    const rows = filteredOrders.map((order) => {
      const productsText = order.items
        .map((item) => `${item.product?.name || 'Product unavailable'} x ${item.quantity}`)
        .join('; ');

      const totalQuantity = order.items.reduce(
        (total, item) => total + Number(item.quantity),
        0
      );

      return [
        order.id,
        order.customer_name,
        order.customer_email,
        order.created_at,
        order.status,
        productsText,
        totalQuantity,
        Number(order.total_amount).toFixed(2),
      ];
    });

    const csvContent = [
      headers.map(csvCell).join(','),
      ...rows.map((row) => row.map(csvCell).join(',')),
    ].join('\r\n');

    // UTF-8 BOM helps Excel display special characters correctly.
    const blob = new Blob(['\uFEFF', csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);

    link.href = downloadUrl;
    link.download = `customer-orders-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);
  };

  // Format order date
  const formatOrderDate = (date: string) => {
    if (!date) return 'Date unavailable';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Date unavailable';
    }

    return parsedDate.toLocaleString();
  };

  return (
    <div className="admin-dashboard">

      {/* Dashboard Header */}
      <header className="admin-header">
        <div>
          <h1>Marketplace Admin</h1>
          <p>Welcome, {user.name}</p>
        </div>

        <button onClick={onLogout}>Logout</button>
      </header>

      <main className="admin-content">

        <h2>Dashboard Overview</h2>

        {/* Dashboard Statistics */}
        <section className="admin-stats">
          <div className="admin-stat-card">
            <h3>Total Products</h3>
            <p>{products.length}</p>
          </div>
          <div className="admin-stat-card">
            <h3>Total Orders</h3>
            <p>{orders.length}</p>
          </div>
          <div className="admin-stat-card">
            <h3>Pending Orders</h3>
            <p>{pendingOrderCount}</p>
          </div>
          <div className="admin-stat-card">
            <h3>Completed Revenue</h3>
            <p>€{completedRevenue.toFixed(2)}</p>
          </div>
          <div className="admin-stat-card">
            <h3>Total Order Value</h3>
            <p>€{totalOrderValue.toFixed(2)}</p>
          </div>
          <div className="admin-stat-card">
            <h3>Low-Stock Products</h3>
            <p>{lowStockProducts.length}</p>
          </div>
        </section>

        {/* Low-stock alert */}
        <section className="admin-orders-section" style={{ marginBottom: '24px' }}>
          <div className="admin-section-heading">
            <h2>Low-Stock Products (3 or fewer)</h2>
          </div>
          {lowStockProducts.length === 0 ? (
            <p>There are no products at or below the low-stock threshold.</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-orders-table">
                <thead>
                  <tr><th>Product</th><th>Category</th><th>Available Stock</th></tr>
                </thead>
                <tbody>
                  {lowStockProducts.map((product) => (
                    <tr key={product.id}>
                      <td>{product.name}</td>
                      <td>{product.category || '-'}</td>
                      <td>{product.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent orders preview */}
        <section className="admin-orders-section" style={{ marginBottom: '24px' }}>
          <div className="admin-section-heading"><h2>Recent Orders</h2></div>
          {recentOrders.length === 0 ? (
            <p>No customer orders found.</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-orders-table">
                <thead>
                  <tr>
                    <th>Order ID</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>{order.customer_name}</td>
                      <td>{formatOrderDate(order.created_at)}</td>
                      <td>€{Number(order.total_amount).toFixed(2)}</td>
                      <td>{order.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Admin Navigation */}
        <nav className="admin-navigation">

          <button
            className={activeSection === 'orders' ? 'active' : ''}
            onClick={() => setActiveSection('orders')}
          >
            Customer Orders
          </button>

          <button
            className={activeSection === 'products' ? 'active' : ''}
            onClick={() => setActiveSection('products')}
          >
            Product Management
          </button>

        </nav>

        {error && (
          <p className="admin-error">{error}</p>
        )}

        {loading ? (
          <p>Loading dashboard...</p>
        ) : activeSection === 'orders' ? (

          /* Customer Orders Section */
          <section className="admin-orders-section">

            <div className="admin-section-heading">
              <h2>Customer Orders</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button onClick={exportOrdersToCSV} disabled={filteredOrders.length === 0}>
                  Export Visible Orders CSV
                </button>
                <button onClick={refreshDashboard}>Refresh</button>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', margin: '16px 0' }}>
              <input
                type="search"
                aria-label="Search orders"
                placeholder="Search by order ID, customer, email or product..."
                value={orderSearch}
                onChange={(event) => setOrderSearch(event.target.value)}
                style={{ flex: '1 1 260px', minWidth: '220px', padding: '10px' }}
              />
              <select
                aria-label="Filter orders by status"
                value={orderStatusFilter}
                onChange={(event) => setOrderStatusFilter(event.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                aria-label="Sort orders"
                value={orderSort}
                onChange={(event) => setOrderSort(event.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="total-high">Highest total</option>
                <option value="total-low">Lowest total</option>
              </select>
            </div>
            <p>{filteredOrders.length} of {orders.length} orders shown</p>

            {orders.length === 0 ? (
              <p>No customer orders found.</p>
            ) : (

              <div className="admin-table-wrapper">
                <table className="admin-orders-table">

                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Product</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Update Status</th>
                      <th>Details</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredOrders.map((order) => (

                      <tr key={order.id}>
                        <td>#{order.id}</td>

                        <td>
                          {order.customer_name}
                          <small>{order.customer_email}</small>
                        </td>

                        <td>
                          {order.items
                            .map(
                              (item) =>
                                item.product?.name || 'Product'
                            )
                            .join(', ')}
                        </td>

                        <td>
                          €{Number(order.total_amount).toFixed(2)}
                        </td>

                        <td>{order.status}</td>

                        <td>
                          <select
                            value={order.status}
                            onChange={(event) =>
                              updateOrderStatus(
                                order.id,
                                event.target.value
                              )
                            }
                          >
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>

                        <td>
                          <button
                            type="button"
                            onClick={() => viewOrderDetails(order.id)}
                          >
                            View Details
                          </button>
                        </td>
                      </tr>

                    ))}
                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan={7}>No orders match your search or selected filter.</td>
                      </tr>
                    )}
                  </tbody>

                </table>
              </div>

            )}

          </section>

        ) : (

          /* Product Management Section */
          <section className="admin-orders-section">

            <div className="admin-section-heading">
              <h2>Product Management</h2>

              <button onClick={openAddProductForm}>
                + Add Product
              </button>
            </div>
                        {/* Add/Edit Product Form */}
            {showProductForm && (

              <form
                className="admin-product-form"
                onSubmit={saveProduct}
              >

                <h3>
                  {editingProductId
                    ? 'Edit Product'
                    : 'Add New Product'}
                </h3>

                <label>Product Name</label>

                <input
                  required
                  value={productForm.name}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      name: event.target.value,
                    })
                  }
                  placeholder="Enter product name"
                />

                <label>Description</label>

                <textarea
                  value={productForm.description}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      description: event.target.value,
                    })
                  }
                  placeholder="Enter product description"
                />

                <label>Price (€)</label>

                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={productForm.price}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      price: event.target.value,
                    })
                  }
                />

                <label>Product Image</label>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/jpg,image/webp"
                  onChange={(event) =>
                    setSelectedImage(
                      event.target.files?.[0] || null
                    )
                  }
                />

                <small>
                  Select a JPG, PNG or WebP image. Maximum size: 5 MB.
                </small>

                {selectedImage && (
                  <p>
                    Selected image: {selectedImage.name}
                  </p>
                )}

                <label>Category</label>

                <input
                  value={productForm.category}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      category: event.target.value,
                    })
                  }
                  placeholder="Gaming, Action, Adventure..."
                />

                <label>Stock</label>

                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={productForm.stock}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      stock: event.target.value,
                    })
                  }
                />

                <div className="admin-form-actions">

                  <button
                    type="submit"
                    disabled={savingProduct}
                  >
                    {savingProduct
                      ? 'Saving...'
                      : editingProductId
                        ? 'Update Product'
                        : 'Create Product'}
                  </button>

                  <button
                    type="button"
                    onClick={closeProductForm}
                    disabled={savingProduct}
                  >
                    Cancel
                  </button>

                </div>

              </form>

            )}

            {/* Product search, category filter, and sorting */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', margin: '16px 0' }}>
              <input
                type="search"
                aria-label="Search products"
                placeholder="Search by product name, ID, description or category..."
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                style={{ flex: '1 1 260px', minWidth: '220px', padding: '10px' }}
              />
              <select
                aria-label="Filter products by category"
                value={productCategoryFilter}
                onChange={(event) => setProductCategoryFilter(event.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="all">All categories</option>
                {productCategories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              <select
                aria-label="Sort products"
                value={productSort}
                onChange={(event) => setProductSort(event.target.value)}
                style={{ padding: '10px' }}
              >
                <option value="name-asc">Name: A to Z</option>
                <option value="name-desc">Name: Z to A</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="stock-low">Stock: low to high</option>
                <option value="stock-high">Stock: high to low</option>
              </select>
            </div>
            <p>{filteredProducts.length} of {products.length} products shown</p>

            {/* Product Table */}
            {products.length === 0 ? (
              <p>No products found.</p>
            ) : (

              <div className="admin-table-wrapper">

                <table className="admin-orders-table">

                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Image</th>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>

                    {filteredProducts.map((product) => (

                      <tr key={product.id}>

                        <td>#{product.id}</td>

                        <td>
                          {product.image ? (
                            <img
                              src={getProductImageUrl(product.image)}
                              alt={product.name}
                              onError={(event) => {
                                const imagePath = product.image?.replace(/^\/+/, '');

                                if (
                                  imagePath &&
                                  !/^https?:\/\//i.test(imagePath)
                                ) {
                                  event.currentTarget.onerror = null;
                                  event.currentTarget.src = `/${imagePath}`;
                                }
                              }}
                              style={{
                                width: '64px',
                                height: '64px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                display: 'block',
                                background: '#252525',
                              }}
                            />
                          ) : (
                            <div
                              aria-label="No product image"
                              style={{
                                width: '64px',
                                height: '64px',
                                display: 'grid',
                                placeItems: 'center',
                                borderRadius: '8px',
                                background: '#252525',
                                color: '#aaa',
                                fontSize: '24px',
                              }}
                            >
                              🎮
                            </div>
                          )}
                        </td>

                        <td>{product.name}</td>

                        <td>{product.category || '-'}</td>

                        <td>
                          €{Number(product.price).toFixed(2)}
                        </td>

                        <td>{product.stock}</td>

                        <td>
                          <button
                            onClick={() =>
                              openEditProductForm(product)
                            }
                          >
                            Edit
                          </button>

                          <button
                            onClick={() =>
                              deleteProduct(product)
                            }
                          >
                            Delete
                          </button>
                        </td>

                      </tr>

                    ))}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={7}>No products match your search or selected category.</td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

            )}

          </section>

        )}

      </main>

      {/* Order Details Modal */}
      {(selectedOrder || loadingOrderDetails || orderDetailsError) && (

        <div
          className="order-details-overlay"
          onClick={closeOrderDetails}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px',
            zIndex: 1000,
            overflowY: 'auto',
          }}
        >

          <div
            className="order-details-modal"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '750px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#1e1e1e',
              color: '#ffffff',
              borderRadius: '12px',
              padding: '28px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
            }}
          >

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '20px',
              }}
            >
              <h2>Order Details</h2>

              <button
                type="button"
                onClick={closeOrderDetails}
              >
                Close
              </button>
            </div>

            {loadingOrderDetails ? (

              <p>Loading order details...</p>

            ) : orderDetailsError ? (

              <p className="admin-error">
                {orderDetailsError}
              </p>

            ) : selectedOrder && (

              <div>

                {/* Order Information */}
                <section style={{ marginBottom: '24px' }}>

                  <h3>Order Information</h3>

                  <p>
                    <strong>Order ID:</strong> #{selectedOrder.id}
                  </p>

                  <p>
                    <strong>Order Date:</strong>{' '}
                    {formatOrderDate(selectedOrder.created_at)}
                  </p>

                  <p>
                    <strong>Status:</strong>{' '}
                    {selectedOrder.status.toUpperCase()}
                  </p>

                </section>

                {/* Customer Information */}
                <section style={{ marginBottom: '24px' }}>

                  <h3>Customer Information</h3>

                  <p>
                    <strong>Name:</strong>{' '}
                    {selectedOrder.customer_name}
                  </p>

                  <p>
                    <strong>Email:</strong>{' '}
                    {selectedOrder.customer_email}
                  </p>

                </section>

                {/* Purchased Products */}
                <section style={{ marginBottom: '24px' }}>

                  <h3>Purchased Products</h3>

                  {selectedOrder.items.length === 0 ? (

                    <p>No products found in this order.</p>

                  ) : (

                    <div className="admin-table-wrapper">

                      <table className="admin-orders-table">

                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Quantity</th>
                            <th>Unit Price</th>
                            <th>Subtotal</th>
                          </tr>
                        </thead>

                        <tbody>

                          {selectedOrder.items.map((item) => (

                            <tr key={item.id}>

                              <td>
                                {item.product?.name || 'Product unavailable'}
                              </td>

                              <td>{item.quantity}</td>

                              <td>
                                €{Number(item.unit_price).toFixed(2)}
                              </td>

                              <td>
                                €{(
                                  Number(item.unit_price) *
                                  item.quantity
                                ).toFixed(2)}
                              </td>

                            </tr>

                          ))}

                        </tbody>

                      </table>

                    </div>

                  )}

                </section>

                {/* Order Total */}
                <section
                  style={{
                    borderTop: '1px solid #444',
                    paddingTop: '18px',
                    marginTop: '20px',
                    textAlign: 'right',
                  }}
                >

                  <h2>
                    Total: €{Number(selectedOrder.total_amount).toFixed(2)}
                  </h2>

                </section>

                {/* Update Status From Details */}
                <section style={{ marginTop: '24px' }}>

                  <label>
                    <strong>Update Order Status</strong>
                  </label>

                  <select
                    value={selectedOrder.status}
                    onChange={(event) =>
                      updateOrderStatus(
                        selectedOrder.id,
                        event.target.value
                      )
                    }
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '10px',
                      marginTop: '8px',
                    }}
                  >
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                </section>

              </div>

            )}

          </div>

        </div>

      )}

    </div>
  );
}

export default AdminDashboard;