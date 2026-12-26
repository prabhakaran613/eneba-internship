import { useEffect, useMemo, useState } from 'react'
import './App.css'
import './admin/Admin.css'
import AdminLogin from './admin/AdminLogin'
import AdminDashboard from './admin/AdminDashboard'
import CustomerAuth from './CustomerAuth'

type Product = {
  id: number
  name: string
  description: string | null
  price: number
  image: string | null
  category: string | null
  stock: number
}

type MarketplaceFilterOption = {
  id: number
  name: string
}

type CartItem = {
  product: Product
  quantity: number
}
type AdminUser = {
  id: number
  name: string
  email: string
  is_admin: boolean
}

type CustomerUser = {
  id: number
  name: string
  email: string
}

type PendingPayment = {
  orderId: number
  paymentToken: string
  totalAmount: number
}

type CompletedPayment = {
  orderId: number
  keys: string[]
}

type CustomerOrder = {
  id: number
  customer_name: string
  customer_email: string
  total_amount: number
  status: string
  created_at: string
  items: Array<{
    id: number
    quantity: number
    unit_price: number
    product: Product | null
    digital_keys: Array<{
      id: number
      key_code: string
      status: string
    }>
  }>
}

const BACKEND_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const API_BASE_URL = `${BACKEND_BASE_URL}/api`

const API_URL = `${API_BASE_URL}/products`
const ORDERS_API_URL = `${API_BASE_URL}/orders`
const MARKETPLACE_FILTERS_API_URL = `${API_BASE_URL}/marketplace-filters`
const CUSTOMER_AUTH_API_URL = API_BASE_URL

const CART_STORAGE_KEY = 'eneba-shopping-cart'
const CUSTOMER_TOKEN_STORAGE_KEY = 'eneba-customer-token'

// Uploaded images are served by Laravel storage. Older images may still
// live in the frontend public/products folder, so the img onError handler
// below falls back to the original public path.
function getProductImageUrl(image: string | null): string {
  if (!image) return ''

  const cleanPath = image.replace(/^\/+/, '')

  if (/^https?:\/\//i.test(cleanPath)) {
    return cleanPath
  }

  if (cleanPath.startsWith('storage/')) {
    return `${BACKEND_BASE_URL}/${cleanPath}`
  }

  return `${BACKEND_BASE_URL}/storage/${cleanPath}`
}

function App() {
    // Admin authentication state
  const [isAdminMode, setIsAdminMode] = useState(false)
  const [adminToken, setAdminToken] = useState('')
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)

  // Customer authentication state
  const [customerToken, setCustomerToken] = useState(
    () => localStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY) || ''
  )
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(null)
  const [isCustomerAuthOpen, setIsCustomerAuthOpen] = useState(false)
  const [customerAuthLoading, setCustomerAuthLoading] = useState(
    Boolean(localStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY))
  )
  const [isOrdersView, setIsOrdersView] = useState(false)
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null)

  function handleAdminLogin(token: string, user: AdminUser) {
    setAdminToken(token)
    setAdminUser(user)
  }

  function handleAdminLogout() {
    setAdminToken('')
    setAdminUser(null)
    setIsAdminMode(false)
  }
  function handleCustomerAuth(token: string, user: CustomerUser) {
    localStorage.setItem(CUSTOMER_TOKEN_STORAGE_KEY, token)
    setCustomerToken(token)
    setCustomerUser(user)
    setCustomerName(user.name)
    setCustomerEmail(user.email)
    setIsCustomerAuthOpen(false)
  }

  async function handleCustomerLogout() {
    const token = customerToken
    localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY)
    setCustomerToken('')
    setCustomerUser(null)
    setCustomerAuthLoading(false)
    setIsOrdersView(false)
    setCustomerOrders([])
    setExpandedOrderId(null)

    try {
      if (token) {
        await fetch(`${CUSTOMER_AUTH_API_URL}/logout`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })
      }
    } catch {
      // Local logout is complete; the server token can no longer be used here.
    }
  }

  async function loadCustomerOrders() {
    if (!customerToken) {
      setIsCustomerAuthOpen(true)
      return
    }

    setOrdersLoading(true)
    setOrdersError('')
    setIsOrdersView(true)

    try {
      const response = await fetch(`${CUSTOMER_AUTH_API_URL}/my-orders`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
      })
      const data = await response.json()

      if (!response.ok || !data.success || !Array.isArray(data.orders)) {
        throw new Error(data.message || 'Unable to load your orders.')
      }

      setCustomerOrders(data.orders as CustomerOrder[])
    } catch (err) {
      setOrdersError(
        err instanceof Error ? err.message : 'Unable to load your orders.'
      )
    } finally {
      setOrdersLoading(false)
    }
  }

  // Restore and verify a saved customer session with Laravel.
  useEffect(() => {
    const savedToken = localStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY)

    if (!savedToken) {
      setCustomerAuthLoading(false)
      return
    }

    let cancelled = false

    async function restoreCustomerSession() {
      try {
        const response = await fetch(`${CUSTOMER_AUTH_API_URL}/me`, {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${savedToken}`,
          },
        })

        if (!response.ok) {
          throw new Error('Customer session is no longer valid.')
        }

        const data = await response.json()
        if (!data.success || !data.user) {
          throw new Error('Invalid customer profile response.')
        }

        if (!cancelled) {
          setCustomerToken(savedToken as string)
          setCustomerUser(data.user as CustomerUser)
          setCustomerName(data.user.name)
          setCustomerEmail(data.user.email)
        }
      } catch {
        localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY)
        if (!cancelled) {
          setCustomerToken('')
          setCustomerUser(null)
        }
      } finally {
        if (!cancelled) setCustomerAuthLoading(false)
      }
    }

    void restoreCustomerSession()
    return () => { cancelled = true }
  }, [])

  const [products, setProducts] = useState<Product[]>([])
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [platformOptions, setPlatformOptions] = useState<MarketplaceFilterOption[]>([])
  const [regionOptions, setRegionOptions] = useState<MarketplaceFilterOption[]>([])
  const [selectedPlatformId, setSelectedPlatformId] = useState('')
  const [selectedRegionId, setSelectedRegionId] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState('desc')
  const [filterOptionsError, setFilterOptionsError] = useState('')
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY)
      return savedCart ? JSON.parse(savedCart) as CartItem[] : []
    } catch {
      return []
    }
  })
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [orderSuccess, setOrderSuccess] = useState('')
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'paypal' | 'bank_transfer'>('card')
  const [isPaying, setIsPaying] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [completedPayment, setCompletedPayment] = useState<CompletedPayment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Refresh products after order creation or payment expiry so the UI
  // reflects the stock reserved or restored by Laravel.
  async function refreshProducts() {
    const refreshParams = new URLSearchParams()
    if (selectedPlatformId) refreshParams.set('platform_id', selectedPlatformId)
    if (selectedRegionId) refreshParams.set('region_id', selectedRegionId)
    refreshParams.set('sort_by', sortBy)
    refreshParams.set('sort_order', sortOrder)
    const refreshUrl = refreshParams.toString()
      ? `${API_URL}?${refreshParams.toString()}`
      : API_URL
    const response = await fetch(refreshUrl, {
      headers: { Accept: 'application/json' },
    })

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`)
    }

    const data = await response.json()
    if (!data.success || !Array.isArray(data.products)) {
      throw new Error('Invalid product API response')
    }

    const latestProducts = data.products as Product[]
    setProducts(latestProducts)
    setCart((currentCart) => currentCart.map((item) => {
      const latestProduct = latestProducts.find(
        (product) => product.id === item.product.id
      )
      return latestProduct ? { ...item, product: latestProduct } : item
    }))
  }

  // Load platform and region options directly from the Laravel database.
  useEffect(() => {
    let cancelled = false

    async function fetchMarketplaceFilters() {
      try {
        setFilterOptionsError('')
        const response = await fetch(MARKETPLACE_FILTERS_API_URL, {
          headers: { Accept: 'application/json' },
        })

        if (!response.ok) {
          throw new Error(`Server returned ${response.status}`)
        }

        const data = await response.json()
        if (
          !data.success ||
          !Array.isArray(data.platforms) ||
          !Array.isArray(data.regions)
        ) {
          throw new Error('Invalid marketplace filter response')
        }

        if (!cancelled) {
          setPlatformOptions(data.platforms as MarketplaceFilterOption[])
          setRegionOptions(data.regions as MarketplaceFilterOption[])
        }
      } catch (err) {
        if (!cancelled) {
          setFilterOptionsError(
            err instanceof Error ? err.message : 'Unable to load filter options'
          )
        }
      }
    }

    void fetchMarketplaceFilters()
    return () => { cancelled = true }
  }, [])

  // Retrieve products from Laravel whenever platform, region, or sorting changes.
  useEffect(() => {
    let cancelled = false

    async function fetchProducts() {
      try {
        setLoading(true)
        setError('')

        const params = new URLSearchParams()
        if (selectedPlatformId) params.set('platform_id', selectedPlatformId)
        if (selectedRegionId) params.set('region_id', selectedRegionId)
        params.set('sort_by', sortBy)
        params.set('sort_order', sortOrder)

        const response = await fetch(`${API_URL}?${params.toString()}`, {
          headers: { Accept: 'application/json' },
        })

        if (!response.ok) {
          throw new Error(`Server returned ${response.status}`)
        }

        const data = await response.json()
        if (!data.success || !Array.isArray(data.products)) {
          throw new Error('Invalid API response')
        }

        if (!cancelled) {
          setProducts(data.products as Product[])
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load products')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void fetchProducts()
    return () => { cancelled = true }
  }, [selectedPlatformId, selectedRegionId, sortBy, sortOrder])

  // Save cart whenever it changes
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
  }, [cart])

  // Generate categories from database products
  const categories = useMemo(() => {
    const availableCategories = products
      .map((product) => product.category)
      .filter((category): category is string => Boolean(category))

    return ['All', ...new Set(availableCategories)]
  }, [products])

  // Search across product names, categories, and descriptions.
  // Normalise case and whitespace so searches are not sensitive to
  // capitalisation or accidental extra spaces. Every typed word must match.
  const filteredProducts = useMemo(() => {
    const searchTerms = search
      .trim()
      .toLocaleLowerCase()
      .split(/\s+/)
      .filter(Boolean)

    return products.filter((product) => {
      const searchableText = [
        product.name,
        product.category || '',
        product.description || '',
      ]
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLocaleLowerCase()

      const matchesSearch = searchTerms.every((term) =>
        searchableText.includes(term)
      )

      const matchesCategory =
        activeCategory === 'All' ||
        product.category === activeCategory

      return matchesSearch && matchesCategory
    })
  }, [products, search, activeCategory])

  // Feature a small selection of in-stock products returned by Laravel.
  // These are not labelled as best sellers because the database has no sales ranking.
  const featuredProducts = useMemo(() => {
    return products.filter((product) => product.stock > 0).slice(0, 4)
  }, [products])

  // Calculate total number of items
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  // Calculate cart subtotal
  const cartSubtotal = cart.reduce(
    (total, item) =>
      total + Number(item.product.price) * item.quantity,
    0
  )

  // Open the details page for one selected product.
  function openProductDetails(product: Product) {
    setSelectedProduct(product)
    setIsOrdersView(false)
    setIsCartOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Return from the details page to the catalogue.
  function closeProductDetails() {
    setSelectedProduct(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Add a product to the cart
  function addToCart(product: Product) {
    if (product.stock <= 0) return

    setOrderSuccess('')
    setCheckoutError('')

    setCart((currentCart) => {
      const existingItem = currentCart.find(
        (item) => item.product.id === product.id
      )

      if (existingItem) {
        if (existingItem.quantity >= product.stock) {
          return currentCart
        }

        return currentCart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [...currentCart, { product, quantity: 1 }]
    })

    setIsCartOpen(true)
  }

  // Increase product quantity
  function increaseQuantity(productId: number) {
    setCart((currentCart) =>
      currentCart.map((item) =>
        item.product.id === productId &&
        item.quantity < item.product.stock
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    )
  }

  // Decrease product quantity
  function decreaseQuantity(productId: number) {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  // Remove a product completely
  function removeFromCart(productId: number) {
    setCart((currentCart) =>
      currentCart.filter(
        (item) => item.product.id !== productId
      )
    )
  }

  // Send the cart to Laravel and create an order
  async function submitOrder() {
    if (cart.length === 0 || isSubmitting) return

    setIsSubmitting(true)
    setCheckoutError('')
    setOrderSuccess('')

    try {
      const response = await fetch(ORDERS_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(customerToken
            ? { Authorization: `Bearer ${customerToken}` }
            : {}),
        },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_email: customerEmail.trim(),
          items: cart.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
        }),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        const validationMessages = data.errors
          ? Object.values(data.errors).flat().join(' ')
          : ''

        throw new Error(
          validationMessages || data.message || 'Unable to place your order.'
        )
      }

      if (!data.payment_token || !data.order?.id) {
        throw new Error('The order was created, but the payment session was not returned. Contact support before trying again.')
      }

      // Keep the cart until the simulated payment is completed.
      setPendingPayment({
        orderId: Number(data.order.id),
        paymentToken: data.payment_token,
        totalAmount: Number(data.order.total_amount),
      })
      setPaymentError('')

      // Laravel reserves stock when the order is created, not when it is paid.
      void refreshProducts().catch(() => {
        // The order session remains valid even if this optional refresh fails.
      })
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // Run a simulated payment. Failed payments remain retryable; expired
  // sessions return the customer to the cart while keeping the cart contents.
  async function completeDemoPayment(outcome: 'successful' | 'failed' = 'successful') {
    if (!pendingPayment || isPaying) return

    setIsPaying(true)
    setPaymentError('')

    try {
      const response = await fetch(
        `${CUSTOMER_AUTH_API_URL}/orders/${pendingPayment.orderId}/simulate-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            payment_token: pendingPayment.paymentToken,
            payment_method: paymentMethod,
            outcome,
          }),
        }
      )

      const data = await response.json()

      // The backend commits expiry and restores stock before returning 422.
      if (
        data.order?.status === 'expired' ||
        /payment window expired/i.test(data.message || '')
      ) {
        setPendingPayment(null)
        setPaymentError('')
        setCheckoutError(
          'This payment session has expired. Your cart is still saved. Review the available stock and place a new order.'
        )
        void refreshProducts().catch(() => {
          // Keep the cart available even if the stock refresh fails.
        })
        return
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'The simulated payment could not be completed.')
      }

      // A failed demo payment does not clear the cart or payment session.
      // The customer can retry while the payment window remains valid.
      if (data.order?.payment_status === 'failed') {
        setPaymentError(data.message || 'Simulated payment failed. You can try again.')
        return
      }

      if (data.order?.payment_status !== 'successful') {
        throw new Error(data.message || 'The payment status could not be confirmed.')
      }

      const keys: string[] = (data.order.items || []).flatMap(
        (item: { digital_keys?: Array<{ key_code: string }> }) =>
          (item.digital_keys || []).map((key) => key.key_code)
      )

      setCompletedPayment({ orderId: pendingPayment.orderId, keys })
      setOrderSuccess(`Order #${pendingPayment.orderId} was paid successfully.`)
      setCart([])
      setCustomerName('')
      setCustomerEmail('')
      setPendingPayment(null)

      // Stock was already reserved at order creation. Fetch the authoritative
      // value instead of subtracting the cart quantity a second time.
      void refreshProducts().catch(() => {
        // Payment is complete; a later catalogue refresh can update stock.
      })
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : 'Payment failed. Please try again.'
      )
    } finally {
      setIsPaying(false)
    }
  }

  // Show the admin interface when admin mode is active
  if (isAdminMode) {
    if (adminToken && adminUser) {
      return (
        <AdminDashboard
          token={adminToken}
          user={adminUser}
          onLogout={handleAdminLogout}
        />
      )
    }

    return (
      <AdminLogin onLogin={handleAdminLogin} />
    )
  }
  return (
    <div className="app">
      <div className="top-bar">
        Gaming deals, digital keys and more. All in one place.
      </div>

      <header className="header">
        <a className="logo" href="#">
          eneba<span>.</span>
        </a>

        <div className="search-box">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search games, gift cards and more..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <span className="search-shortcut">⌘ K</span>
        </div>

        <nav className="header-actions">
          <button className="header-link">♡ Wishlist</button>

          <button
            className="cart-button"
            onClick={() => setIsCartOpen(true)}
          >
            🛒 Cart <span>{cartCount}</span>
          </button>

          {customerUser && (
            <button
              className="header-link"
              onClick={() => void loadCustomerOrders()}
            >
              My Orders
            </button>
          )}

          {customerUser ? (
            <>
              <span className="header-link">Hi, {customerUser.name}</span>
              <button
                className="login-button"
                onClick={() => void handleCustomerLogout()}
                disabled={customerAuthLoading}
              >
                Sign out
              </button>
            </>
          ) : (
            <button
              className="login-button"
              onClick={() => setIsCustomerAuthOpen(true)}
              disabled={customerAuthLoading}
            >
              {customerAuthLoading ? 'Checking...' : 'Sign in'}
            </button>
          )}
          <button
  className="login-button"
  onClick={() => setIsAdminMode(true)}
>
  Admin
</button>
        </nav>
      </header>

      {isOrdersView ? (
        <main className="orders-page">
          <section className="products-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">YOUR ACCOUNT</span>
                <h2>My Orders</h2>
                <p>View your previous purchases and order details.</p>
              </div>
              <button
                className="continue-shopping"
                onClick={() => setIsOrdersView(false)}
              >
                Back to marketplace
              </button>
            </div>

            {ordersLoading ? (
              <div className="empty-state">
                <h3>Loading your orders...</h3>
              </div>
            ) : ordersError ? (
              <div className="empty-state" role="alert">
                <h3>Unable to load orders</h3>
                <p>{ordersError}</p>
                <button onClick={() => void loadCustomerOrders()}>
                  Try again
                </button>
              </div>
            ) : customerOrders.length === 0 ? (
              <div className="empty-state">
                <span>📦</span>
                <h3>You haven't placed any orders yet</h3>
                <p>Your completed checkouts will appear here.</p>
                <button onClick={() => setIsOrdersView(false)}>
                  Explore games
                </button>
              </div>
            ) : (
              <div className="customer-orders-list">
                {customerOrders.map((order) => (
                  <article
                    className="customer-order-card"
                    key={order.id}
                    style={{
                      background: '#20202b',
                      color: '#ffffff',
                      border: '1px solid #3b3b4a',
                      borderRadius: '12px',
                      padding: '20px',
                      marginBottom: '16px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <h3 style={{ margin: '0 0 6px', color: '#ffffff' }}>Order #{order.id}</h3>
                        <p style={{ margin: 0, color: '#b8b8c5' }}>
                          {new Date(order.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right', color: '#ffffff' }}>
                        <strong style={{ color: '#ffffff' }}>€{Number(order.total_amount).toFixed(2)}</strong>
                        <p style={{ margin: '6px 0 0', textTransform: 'capitalize', color: '#c4b5fd' }}>
                          {order.status}
                        </p>
                      </div>
                    </div>

                    <button
                      className="continue-shopping"
                      style={{
                        marginTop: '16px',
                        background: '#303040',
                        color: '#ffffff',
                        border: '1px solid #66667a',
                      }}
                      onClick={() =>
                        setExpandedOrderId(
                          expandedOrderId === order.id ? null : order.id
                        )
                      }
                    >
                      {expandedOrderId === order.id
                        ? 'Hide items'
                        : 'View items'}
                    </button>

                    {expandedOrderId === order.id && (
                      <div style={{ marginTop: '16px' }}>
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: '12px',
                              padding: '10px 0',
                              borderTop: '1px solid #eee',
                            }}
                          >
                            <div>
                              <strong style={{ color: '#ffffff' }}>{item.product?.name || 'Product unavailable'}</strong>
                              <p style={{ margin: '4px 0 0', color: '#b8b8c5' }}>
                                Quantity: {item.quantity}
                              </p>

                              {item.digital_keys && item.digital_keys.length > 0 && (
                                <div
                                  style={{
                                    marginTop: '12px',
                                    padding: '12px',
                                    background: '#171721',
                                    border: '1px solid #51466f',
                                    borderRadius: '8px',
                                  }}
                                >
                                  <strong style={{ color: '#c4b5fd' }}>
                                    Your digital key{item.digital_keys.length > 1 ? 's' : ''}
                                  </strong>
                                  {item.digital_keys.map((digitalKey) => (
                                    <div
                                      key={digitalKey.id}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        flexWrap: 'wrap',
                                        gap: '10px',
                                        marginTop: '8px',
                                      }}
                                    >
                                      <code
                                        style={{
                                          color: '#ffffff',
                                          background: '#303040',
                                          padding: '8px 10px',
                                          borderRadius: '6px',
                                          overflowWrap: 'anywhere',
                                        }}
                                      >
                                        {digitalKey.key_code}
                                      </code>
                                      <span style={{ color: '#a7f3d0', fontSize: '12px' }}>
                                        {digitalKey.status}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {(!item.digital_keys || item.digital_keys.length === 0) && (
                                <p style={{ margin: '8px 0 0', color: '#b8b8c5', fontSize: '13px' }}>
                                  No digital key has been generated for this item.
                                </p>
                              )}
                            </div>
                            <strong style={{ color: '#ffffff' }}>
                              €{(Number(item.unit_price) * item.quantity).toFixed(2)}
                            </strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      ) : selectedProduct ? (
        <main className="product-details-page">
          <button className="back-to-catalogue" onClick={closeProductDetails}>
            ← Back to catalogue
          </button>

          <section className="product-details-layout">
            <div className="product-details-image">
              {selectedProduct.image ? (
                <img
                  src={getProductImageUrl(selectedProduct.image)}
                  alt={selectedProduct.name}
                  onError={(event) => {
                    const imagePath = selectedProduct.image?.replace(/^\/+/, '')
                    if (imagePath && !/^https?:\/\//i.test(imagePath)) {
                      event.currentTarget.onerror = null
                      event.currentTarget.src = `/${imagePath}`
                    }
                  }}
                />
              ) : (
                <span className="product-details-placeholder">🎮</span>
              )}
            </div>

            <div className="product-details-info">
              <span className="eyebrow">DIGITAL GAME KEY</span>
              <h1>{selectedProduct.name}</h1>
              <p className="product-details-category">
                {selectedProduct.category || 'Digital product'}
              </p>
              <p className="product-details-description">
                {selectedProduct.description || 'No product description is available yet.'}
              </p>

              <div className="product-details-price">
                €{Number(selectedProduct.price).toFixed(2)}
              </div>
              <p className={selectedProduct.stock > 0 ? 'stock-available' : 'stock-unavailable'}>
                {selectedProduct.stock > 0
                  ? `${selectedProduct.stock} in stock`
                  : 'Currently out of stock'}
              </p>

              <button
                className="product-details-add"
                onClick={() => addToCart(selectedProduct)}
                disabled={selectedProduct.stock <= 0}
              >
                {selectedProduct.stock > 0 ? 'Add to cart' : 'Out of stock'}
              </button>
            </div>
          </section>

          <section className="seller-offers-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">COMPARE OFFERS</span>
                <h2>Available offers</h2>
              </div>
            </div>

            <div className="seller-demo-notice">
              Seller comparison is a demonstration only. Only the marketplace price and stock above
              come from your database; the other seller rows are sample data, not live offers.
            </div>

            <div className="seller-offers-table">
              <div className="seller-offer-row seller-offer-header">
                <span>Seller</span>
                <span>Availability</span>
                <span>Price</span>
                <span></span>
              </div>
              <div className="seller-offer-row">
                <strong>Your Marketplace</strong>
                <span>{selectedProduct.stock > 0 ? 'In stock' : 'Out of stock'}</span>
                <strong>€{Number(selectedProduct.price).toFixed(2)}</strong>
                <button
                  onClick={() => addToCart(selectedProduct)}
                  disabled={selectedProduct.stock <= 0}
                >
                  Select
                </button>
              </div>
              <div className="seller-offer-row">
                <strong>Demo Seller A</strong>
                <span>Sample offer</span>
                <strong>€{(Number(selectedProduct.price) + 1.50).toFixed(2)}</strong>
                <button disabled title="Seller integration is not implemented">
                  Demo only
                </button>
              </div>
              <div className="seller-offer-row">
                <strong>Demo Seller B</strong>
                <span>Sample offer</span>
                <strong>€{(Number(selectedProduct.price) + 2.75).toFixed(2)}</strong>
                <button disabled title="Seller integration is not implemented">
                  Demo only
                </button>
              </div>
            </div>
          </section>
        </main>
      ) : (
      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="hero-label">
              YOUR GAMING DESTINATION
            </span>

            <h1>
              Level up your
              <br />
              gaming experience.
            </h1>

            <p>
              Discover amazing games and digital deals
              without paying full price.
            </p>

            <a className="hero-button" href="#products">
              Explore deals →
            </a>
          </div>

          <div className="hero-art">
            <div className="hero-circle">🎮</div>
            <span className="floating-icon icon-one">⚡</span>
            <span className="floating-icon icon-two">🎯</span>
            <span className="floating-icon icon-three">🕹️</span>
          </div>
        </section>

        <section className="benefits">
          <div>⚡ Instant digital delivery</div>
          <div>🔒 Secure checkout</div>
          <div>🎮 Amazing game deals</div>
          <div>🌐 Multiple platforms</div>
        </section>

        {!loading && !error && featuredProducts.length > 0 && (
          <section className="featured-games-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">HANDPICKED FROM OUR CATALOGUE</span>
                <h2>Featured games</h2>
              </div>
              <button
                className="featured-view-all"
                onClick={() => {
                  setActiveCategory('All')
                  document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                View all games →
              </button>
            </div>

            <div className="featured-games-grid">
              {featuredProducts.map((product) => (
                <article className="featured-game-card" key={product.id}>
                  <button
                    className="featured-game-image"
                    onClick={() => openProductDetails(product)}
                    aria-label={`View ${product.name} details`}
                  >
                    {product.image ? (
                      <img
                        src={getProductImageUrl(product.image)}
                        alt={product.name}
                        onError={(event) => {
                          const imagePath = product.image?.replace(/^\/+/, '')
                          if (imagePath && !/^https?:\/\//i.test(imagePath)) {
                            event.currentTarget.onerror = null
                            event.currentTarget.src = `/${imagePath}`
                          }
                        }}
                      />
                    ) : (
                      <span>🎮</span>
                    )}
                  </button>
                  <div className="featured-game-info">
                    <span>{product.category || 'Digital product'}</span>
                    <h3>{product.name}</h3>
                    <div className="featured-game-bottom">
                      <strong>€{Number(product.price).toFixed(2)}</strong>
                      <button
                        onClick={() => addToCart(product)}
                        disabled={product.stock <= 0}
                        aria-label={`Add ${product.name} to cart`}
                      >
                        Add to cart
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="category-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                FIND YOUR NEXT GAME
              </span>
              <h2>Explore categories</h2>
            </div>
          </div>

          <div className="categories">
            {categories.map((category) => (
              <button
                key={category}
                className={
                  activeCategory === category
                    ? 'category active'
                    : 'category'
                }
                onClick={() => setActiveCategory(category)}
              >
                {category === 'All' ? '🎮 ' : '🎯 '}
                {category}
              </button>
            ))}
          </div>
        </section>

        <section className="products-section" id="products">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                GREAT GAMES, BETTER PRICES
              </span>
              <h2>Best deals for you</h2>
            </div>

            <span className="product-count">
              {filteredProducts.length} products
            </span>
          </div>

          <div className="marketplace-filters">
            <label className="filter-control">
              <span>Platform</span>
              <select
                value={selectedPlatformId}
                onChange={(event) => setSelectedPlatformId(event.target.value)}
              >
                <option value="">All platforms</option>
                {platformOptions.map((platform) => (
                  <option key={platform.id} value={platform.id}>
                    {platform.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-control">
              <span>Region</span>
              <select
                value={selectedRegionId}
                onChange={(event) => setSelectedRegionId(event.target.value)}
              >
                <option value="">All regions</option>
                {regionOptions.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="filter-control">
              <span>Sort by</span>
              <select
                value={`${sortBy}:${sortOrder}`}
                onChange={(event) => {
                  const [nextSortBy, nextSortOrder] = event.target.value.split(':')
                  setSortBy(nextSortBy)
                  setSortOrder(nextSortOrder)
                }}
              >
                <option value="created_at:desc">Newest first</option>
                <option value="price:asc">Price: low to high</option>
                <option value="price:desc">Price: high to low</option>
                <option value="name:asc">Name: A to Z</option>
                <option value="name:desc">Name: Z to A</option>
              </select>
            </label>

            <button
              className="clear-marketplace-filters"
              onClick={() => {
                setSelectedPlatformId('')
                setSelectedRegionId('')
                setSortBy('created_at')
                setSortOrder('desc')
                setSearch('')
                setActiveCategory('All')
              }}
            >
              Clear all
            </button>
          </div>
          {filterOptionsError && (
            <p className="filter-error">Filter options could not be loaded: {filterOptionsError}</p>
          )}

          {loading ? (
            <div className="empty-state">
              <h3>Loading products...</h3>
              <p>Connecting to the Eneba database.</p>
            </div>
          ) : error ? (
            <div className="empty-state">
              <h3>Unable to load products</h3>
              <p>{error}</p>
              <button onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="product-grid">
              {filteredProducts.map((product) => (
                <article className="product-card" key={product.id}>
                  <div
                    className={`product-art ${
                      product.category?.toLowerCase() || ''
                    }`}
                  >
                    {product.image ? (
                      <img
                        src={getProductImageUrl(product.image)}
                        alt={product.name}
                        className="product-cover"
                        onError={(event) => {
                          const imagePath = product.image?.replace(/^\/+/, '')
                          if (imagePath && !/^https?:\/\//i.test(imagePath)) {
                            event.currentTarget.onerror = null
                            event.currentTarget.src = `/${imagePath}`
                          }
                        }}
                      />
                    ) : (
                      <span className="game-icon">🎮</span>
                    )}

                    <span className="game-title">
                      {product.name}
                    </span>
                  </div>

                  <div className="product-info">
                    <div className="platform">
                      {product.category || 'Digital product'}
                      {' · '}
                      Digital key
                    </div>

                    <h3>{product.name}</h3>

                    <button
                      className="view-details-button"
                      onClick={() => openProductDetails(product)}
                    >
                      View details
                    </button>

                    <div className="price-row">
                      <div>
                        <div className="current-price">
                          €{Number(product.price).toFixed(2)}
                        </div>

                        <span className="platform">
                          Stock: {product.stock}
                        </span>
                      </div>

                      <button
                        className="add-button"
                        onClick={() => addToCart(product)}
                        aria-label={`Add ${product.name} to cart`}
                        disabled={product.stock <= 0}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span>🔎</span>
              <h3>No products found</h3>
              <p>
                Try another search or choose a different category.
              </p>

              <button
                onClick={() => {
                  setSearch('')
                  setActiveCategory('All')
                  setSelectedPlatformId('')
                  setSelectedRegionId('')
                  setSortBy('created_at')
                  setSortOrder('desc')
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
      </main>
      )}

      <footer className="footer">
        <a className="logo" href="#">
          eneba<span>.</span>
        </a>

        <p>
          A gaming marketplace project built for the Eneba internship assignment.
        </p>

        <p>© 2026 Marketplace Demo</p>
      </footer>

      {/* Shopping cart panel */}
      {isCartOpen && (
        <div className="cart-overlay">
          <button
            className="cart-backdrop"
            aria-label="Close shopping cart"
            onClick={() => setIsCartOpen(false)}
          />

          <aside className="cart-panel">
            <div className="cart-header">
              <div>
                <h2>Your Cart</h2>
                <span>{cartCount} items</span>
              </div>

              <button
                className="cart-close"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close cart"
              >
                ×
              </button>
            </div>

            {completedPayment ? (
              <div className="cart-empty payment-complete">
                <span>✓</span>
                <h3>Demo payment successful!</h3>
                <p>Order #{completedPayment.orderId} is confirmed. Your generated demo key(s) are below.</p>
                {completedPayment.keys.length > 0 ? (
                  <div className="demo-key-list">
                    {completedPayment.keys.map((key, index) => (
                      <code key={`${completedPayment.orderId}-${index}`}>{key}</code>
                    ))}
                  </div>
                ) : (
                  <p>No digital key was returned. Check the order in the backend.</p>
                )}
                <p className="demo-payment-note">These are generated test keys only. They are not valid game activation codes and no real money was charged.</p>
                <button onClick={() => { setCompletedPayment(null); setIsCartOpen(false) }}>
                  Continue shopping
                </button>
              </div>
            ) : pendingPayment ? (
              <div className="payment-step">
                <span className="eyebrow">ORDER CREATED</span>
                <h3>Complete demo payment</h3>
                <p>Order #{pendingPayment.orderId}</p>
                <div className="cart-subtotal">
                  <span>Order total</span>
                  <strong>€{pendingPayment.totalAmount.toFixed(2)}</strong>
                </div>
                <label htmlFor="demo-payment-method">Demo payment method</label>
                <select
                  id="demo-payment-method"
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value as 'card' | 'paypal' | 'bank_transfer')}
                  disabled={isPaying}
                >
                  <option value="card">Card (demo)</option>
                  <option value="paypal">PayPal (demo)</option>
                  <option value="bank_transfer">Bank transfer (demo)</option>
                </select>
                <p className="demo-payment-note">This is a simulated transaction. No real card or PayPal payment will be taken.</p>
                {paymentError && <p className="checkout-error" role="alert">{paymentError}</p>}
                <button className="checkout-button" onClick={() => void completeDemoPayment('successful')} disabled={isPaying}>
                  {isPaying ? 'Processing demo payment...' : `Pay €${pendingPayment.totalAmount.toFixed(2)} (demo)`}
                </button>
                <button
                  className="continue-shopping"
                  onClick={() => void completeDemoPayment('failed')}
                  disabled={isPaying}
                  style={{ width: '100%', marginTop: '10px' }}
                >
                  Simulate failed payment (testing)
                </button>
              </div>
            ) : cart.length === 0 ? (
              <div className="cart-empty">
                {orderSuccess ? (
                  <>
                    <span>✓</span>
                    <h3>Order confirmed!</h3>
                    <p>{orderSuccess}</p>
                    <button onClick={() => setIsCartOpen(false)}>
                      Continue shopping
                    </button>
                  </>
                ) : (
                  <>
                    <span>🛒</span>
                    <h3>Your cart is empty</h3>
                    <p>Add some games to get started.</p>
                    <button onClick={() => setIsCartOpen(false)}>
                      Continue shopping
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div
                      className="cart-item"
                      key={item.product.id}
                    >
                      {item.product.image ? (
                        <img
                          src={getProductImageUrl(item.product.image)}
                          alt={item.product.name}
                          onError={(event) => {
                            const imagePath = item.product.image?.replace(/^\/+/, '')
                            if (imagePath && !/^https?:\/\//i.test(imagePath)) {
                              event.currentTarget.onerror = null
                              event.currentTarget.src = `/${imagePath}`
                            }
                          }}
                        />
                      ) : (
                        <div className="cart-item-placeholder">
                          🎮
                        </div>
                      )}

                      <div className="cart-item-details">
                        <h3>{item.product.name}</h3>

                        <span>
                          €{Number(item.product.price).toFixed(2)}
                        </span>

                        <div className="quantity-controls">
                          <button
                            onClick={() =>
                              decreaseQuantity(item.product.id)
                            }
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            onClick={() =>
                              increaseQuantity(item.product.id)
                            }
                            disabled={
                              item.quantity >= item.product.stock
                            }
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-right">
                        <strong>
                          €{(
                            Number(item.product.price) *
                            item.quantity
                          ).toFixed(2)}
                        </strong>

                        <button
                          className="remove-item"
                          onClick={() =>
                            removeFromCart(item.product.id)
                          }
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-footer">
                  <div className="cart-subtotal">
                    <span>Subtotal</span>
                    <strong>€{cartSubtotal.toFixed(2)}</strong>
                  </div>

                  <p>Taxes and delivery costs, if applicable, are calculated at checkout.</p>

                  <form
                    className="checkout-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void submitOrder()
                    }}
                  >
                    <h3>Customer details</h3>

                    <input
                      type="text"
                      placeholder="Full name"
                      value={customerName}
                      onChange={(event) => setCustomerName(event.target.value)}
                      maxLength={255}
                      autoComplete="name"
                      required
                    />

                    <input
                      type="email"
                      placeholder="Email address"
                      value={customerEmail}
                      onChange={(event) => setCustomerEmail(event.target.value)}
                      maxLength={255}
                      autoComplete="email"
                      required
                    />

                    {checkoutError && (
                      <p className="checkout-error" role="alert">
                        {checkoutError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="checkout-button"
                      disabled={isSubmitting || cart.length === 0}
                    >
                      {isSubmitting ? 'Processing...' : 'Place Order'}
                    </button>
                  </form>

                  <button
                    className="continue-shopping"
                    onClick={() => setIsCartOpen(false)}
                    disabled={isSubmitting}
                  >
                    Continue shopping
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {isCustomerAuthOpen && (
        <CustomerAuth
          onAuth={handleCustomerAuth}
          onClose={() => setIsCustomerAuthOpen(false)}
        />
      )}
    </div>
  )
}

export default App
