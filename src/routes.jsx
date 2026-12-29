import Layout from './components/layout/Layout.jsx'
import Home from './pages/Home.jsx'
import RouteError from './pages/RouteError.jsx'

const imports = {
  shop: () => import('./pages/Shop.jsx'),
  category: () => import('./pages/Category.jsx'),
  search: () => import('./pages/Search.jsx'),
  product: () => import('./pages/Product.jsx'),
  wishlist: () => import('./pages/Wishlist.jsx'),
  cart: () => import('./pages/Cart.jsx'),
  checkout: () => import('./pages/Checkout.jsx'),
  login: () => import('./pages/Login.jsx'),
  register: () => import('./pages/Register.jsx'),
  forgotPassword: () => import('./pages/ForgotPassword.jsx'),
  resetPassword: () => import('./pages/ResetPassword.jsx'),
  account: () => import('./pages/Account.jsx'),
  orders: () => import('./pages/Orders.jsx'),
  trackOrder: () => import('./pages/TrackOrder.jsx'),
  contact: () => import('./pages/Contact.jsx'),
  faq: () => import('./pages/Faq.jsx'),
  privacy: () => import('./pages/Privacy.jsx'),
  terms: () => import('./pages/Terms.jsx'),
  shippingReturns: () => import('./pages/ShippingReturns.jsx'),
}

const pending = new Map()
const preload = (load) => {
  if (!pending.has(load)) pending.set(load, load())
  return pending.get(load)
}

/** Every page except Home is loaded only when visited (or prefetched on hover/idle). */
const page = (load) => async () => ({ Component: (await preload(load)).default })

export function prefetchRoute(href) {
  if (!href || !href.startsWith('/')) return
  const path = href.split(/[?#]/)[0]
  if (path === '/shop') preload(imports.shop)
  else if (path.startsWith('/category/')) preload(imports.category)
  else if (path.startsWith('/product/')) preload(imports.product)
  else if (path === '/search') preload(imports.search)
  else if (path === '/wishlist') preload(imports.wishlist)
  else if (path === '/cart') preload(imports.cart)
  else if (path === '/checkout') preload(imports.checkout)
  else if (path === '/track-order') preload(imports.trackOrder)
  else if (path === '/account') preload(imports.account)
  else if (path === '/account/orders') preload(imports.orders)
  else if (path === '/login') preload(imports.login)
  else if (path === '/register') preload(imports.register)
  else if (path === '/contact') preload(imports.contact)
  else if (path === '/faq') preload(imports.faq)
}

export function prefetchPrimaryRoutes() {
  preload(imports.shop)
  preload(imports.category)
  preload(imports.product)
  preload(imports.cart)
  preload(imports.trackOrder)
  preload(imports.wishlist)
  preload(imports.search)
}

export const routes = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <div className="min-h-dvh" />,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop', lazy: page(imports.shop) },
      { path: 'category/:slug', lazy: page(imports.category) },
      { path: 'search', lazy: page(imports.search) },
      { path: 'product/:slug', lazy: page(imports.product) },
      { path: 'wishlist', lazy: page(imports.wishlist) },
      { path: 'cart', lazy: page(imports.cart) },
      { path: 'checkout', lazy: page(imports.checkout) },
      { path: 'login', lazy: page(imports.login) },
      { path: 'register', lazy: page(imports.register) },
      { path: 'forgot-password', lazy: page(imports.forgotPassword) },
      { path: 'reset-password', lazy: page(imports.resetPassword) },
      { path: 'account', lazy: page(imports.account) },
      { path: 'account/orders', lazy: page(imports.orders) },
      { path: 'track-order', lazy: page(imports.trackOrder) },
      { path: 'contact', lazy: page(imports.contact) },
      { path: 'faq', lazy: page(imports.faq) },
      { path: 'privacy', lazy: page(imports.privacy) },
      { path: 'terms', lazy: page(imports.terms) },
      { path: 'shipping-returns', lazy: page(imports.shippingReturns) },
      { path: '*', lazy: page(() => import('./pages/NotFound.jsx')) },
    ],
  },
  { path: '/admin/login', lazy: page(() => import('./pages/admin/AdminLogin.jsx')), errorElement: <RouteError /> },
  { path: '/admin/forgot-password', lazy: page(() => import('./pages/admin/AdminForgotPassword.jsx')), errorElement: <RouteError /> },
  { path: '/admin/reset-password', lazy: page(() => import('./pages/admin/AdminResetPassword.jsx')), errorElement: <RouteError /> },
  {
    path: '/admin',
    lazy: page(() => import('./components/admin/AdminLayout.jsx')),
    errorElement: <RouteError />,
    hydrateFallbackElement: <div className="min-h-dvh" />,
    children: [
      { index: true, lazy: page(() => import('./pages/admin/Overview.jsx')) },
      { path: 'orders', lazy: page(() => import('./pages/admin/AdminOrders.jsx')) },
      { path: 'orders/:id', lazy: page(() => import('./pages/admin/AdminOrder.jsx')) },
      { path: 'offers', lazy: page(() => import('./pages/admin/AdminOffers.jsx')) },
      { path: 'products', lazy: page(() => import('./pages/admin/AdminProducts.jsx')) },
      { path: 'products/new', lazy: page(() => import('./pages/admin/AdminProduct.jsx')) },
      { path: 'products/:id', lazy: page(() => import('./pages/admin/AdminProduct.jsx')) },
      { path: 'stock', lazy: page(() => import('./pages/admin/AdminStock.jsx')) },
      { path: 'settings', lazy: page(() => import('./pages/admin/AdminSettings.jsx')) },
      { path: '*', lazy: page(() => import('./pages/NotFound.jsx')) },
    ],
  },
]
