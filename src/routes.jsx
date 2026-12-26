import Layout from './components/layout/Layout.jsx'
import Home from './pages/Home.jsx'
import RouteError from './pages/RouteError.jsx'

/** Every page except Home is loaded only when it is visited. */
const page = (load) => async () => ({ Component: (await load()).default })

export const routes = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <div className="min-h-dvh" />,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop', lazy: page(() => import('./pages/Shop.jsx')) },
      { path: 'category/:slug', lazy: page(() => import('./pages/Category.jsx')) },
      { path: 'search', lazy: page(() => import('./pages/Search.jsx')) },
      { path: 'product/:slug', lazy: page(() => import('./pages/Product.jsx')) },
      { path: 'wishlist', lazy: page(() => import('./pages/Wishlist.jsx')) },
      { path: 'cart', lazy: page(() => import('./pages/Cart.jsx')) },
      { path: 'checkout', lazy: page(() => import('./pages/Checkout.jsx')) },
      { path: 'login', lazy: page(() => import('./pages/Login.jsx')) },
      { path: 'register', lazy: page(() => import('./pages/Register.jsx')) },
      { path: 'forgot-password', lazy: page(() => import('./pages/ForgotPassword.jsx')) },
      { path: 'reset-password', lazy: page(() => import('./pages/ResetPassword.jsx')) },
      { path: 'account', lazy: page(() => import('./pages/Account.jsx')) },
      { path: 'account/orders', lazy: page(() => import('./pages/Orders.jsx')) },
      { path: 'track-order', lazy: page(() => import('./pages/TrackOrder.jsx')) },
      { path: 'contact', lazy: page(() => import('./pages/Contact.jsx')) },
      { path: 'faq', lazy: page(() => import('./pages/Faq.jsx')) },
      { path: 'privacy', lazy: page(() => import('./pages/Privacy.jsx')) },
      { path: 'terms', lazy: page(() => import('./pages/Terms.jsx')) },
      { path: 'shipping-returns', lazy: page(() => import('./pages/ShippingReturns.jsx')) },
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
      { path: 'products', lazy: page(() => import('./pages/admin/AdminProducts.jsx')) },
      { path: 'products/new', lazy: page(() => import('./pages/admin/AdminProduct.jsx')) },
      { path: 'products/:id', lazy: page(() => import('./pages/admin/AdminProduct.jsx')) },
      { path: 'stock', lazy: page(() => import('./pages/admin/AdminStock.jsx')) },
      { path: 'settings', lazy: page(() => import('./pages/admin/AdminSettings.jsx')) },
      { path: '*', lazy: page(() => import('./pages/NotFound.jsx')) },
    ],
  },
]
