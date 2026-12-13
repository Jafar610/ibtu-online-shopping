import { lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { CartProvider, useCart } from './context/CartContext'
import { WishlistProvider, useWishlist } from './context/WishlistContext'
import { AuthProvider } from './context/AuthContext'
import { CheckoutProvider } from './context/CheckoutContext'
import { LanguageProvider } from './context/LanguageContext'
import ProtectedRoute from './routes/ProtectedRoute'

import HomePage from './pages/HomePage'

const ShopPage = lazy(() => import('./pages/ShopPage'))
const ProductDetailsPage = lazy(() => import('./pages/ProductDetailsPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const WishlistPage = lazy(() => import('./pages/WishlistPage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const CustomerCarePage = lazy(() => import('./pages/CustomerCarePage'))
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))

const AccountDashboard = lazy(() => import('./pages/customer/AccountDashboard'))
const ProfilePage = lazy(() => import('./pages/customer/ProfilePage'))
const AddressesPage = lazy(() => import('./pages/customer/AddressesPage'))
const OrdersPage = lazy(() => import('./pages/customer/OrdersPage'))
const OrderDetailsPage = lazy(() => import('./pages/customer/OrderDetailsPage'))
const OrderTrackingPage = lazy(() => import('./pages/customer/OrderTrackingPage'))
const CustomerWishlistPage = lazy(() => import('./pages/customer/CustomerWishlistPage'))

const CheckoutPage = lazy(() => import('./pages/checkout/CheckoutPage'))
const PaymentPage = lazy(() => import('./pages/checkout/PaymentPage'))
const OrderConfirmationPage = lazy(() => import('./pages/checkout/OrderConfirmationPage'))

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'))
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'))
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage'))
const AdminInventoryMovementsPage = lazy(() => import('./pages/admin/AdminInventoryMovementsPage'))
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'))
const AdminOrderDetailsPage = lazy(() => import('./pages/admin/AdminOrderDetailsPage'))
const AdminPaymentsPage = lazy(() => import('./pages/admin/AdminPaymentsPage'))
const AdminPaymentDetailsPage = lazy(() => import('./pages/admin/AdminPaymentDetailsPage'))
const AdminShipmentsPage = lazy(() => import('./pages/admin/AdminShipmentsPage'))
const AdminShipmentDetailsPage = lazy(() => import('./pages/admin/AdminShipmentDetailsPage'))
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'))
const AdminCustomerDetailsPage = lazy(() => import('./pages/admin/AdminCustomerDetailsPage'))
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'))
const AdminReviewDetailsPage = lazy(() => import('./pages/admin/AdminReviewDetailsPage'))
const AdminMessagesPage = lazy(() => import('./pages/admin/AdminMessagesPage'))
const AdminMessageDetailsPage = lazy(() => import('./pages/admin/AdminMessageDetailsPage'))
const AdminCouponsPage = lazy(() => import('./pages/admin/AdminCouponsPage'))
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'))
const AdminUserDetailsPage = lazy(() => import('./pages/admin/AdminUserDetailsPage'))
const AdminRolesPage = lazy(() => import('./pages/admin/AdminRolesPage'))
const AdminRoleDetailsPage = lazy(() => import('./pages/admin/AdminRoleDetailsPage'))
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'))
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage'))
const AdminNotFound = lazy(() => import('./pages/admin/AdminNotFound'))

import { CheckCircle2 } from 'lucide-react'

function GlobalNotification() {
  const { notification: cartNotification } = useCart()
  const { notification: wishlistNotification } = useWishlist()
  const notification = cartNotification || wishlistNotification
  if (!notification) return null
  return (
    <div className="fixed top-20 right-6 z-50 bg-[#103321] text-white px-4 py-3 rounded-2xl shadow-2xl border border-[#95C623] flex items-center gap-3 animate-slideDown">
      <CheckCircle2 className="w-5 h-5 text-[#95C623] shrink-0" />
      <span className="text-xs sm:text-sm font-semibold">{notification}</span>
    </div>
  )
}

export default function App() {
  return (
    <Router>
      <LanguageProvider>
        <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <CheckoutProvider>
              <GlobalNotification />
              <Suspense
                fallback={
                  <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] text-xs font-semibold text-gray-500">
                    Loading...
                  </div>
                }
              >
                <Routes>
                {/* Public Store Pages */}
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/products" element={<ShopPage />} />
                <Route path="/categories/:slug" element={<ShopPage />} />
                <Route path="/product/:slug" element={<ProductDetailsPage />} />
                <Route path="/products/:slug" element={<ProductDetailsPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/shipping" element={<CustomerCarePage section="shipping" />} />
                <Route path="/returns" element={<CustomerCarePage section="returns" />} />
                <Route path="/size-guide" element={<CustomerCarePage section="size-guide" />} />
                <Route path="/privacy" element={<CustomerCarePage section="privacy" />} />
                <Route path="/terms" element={<CustomerCarePage section="terms" />} />

                {/* Authentication Pages */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* Customer Account Routes (Protected - Role: Customer) */}
                <Route
                  path="/account"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <AccountDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/account/profile"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/account/addresses"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <AddressesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/account/orders"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <OrdersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/account/orders/:orderId"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <OrderDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/account/orders/:orderId/tracking"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <OrderTrackingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/account/wishlist"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CustomerWishlistPage />
                    </ProtectedRoute>
                  }
                />

                {/* Checkout & Payment Routes (Phase 5 - Step 6) */}
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <CheckoutPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/checkout/payment"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <PaymentPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/checkout/confirmation/:orderId"
                  element={
                    <ProtectedRoute allowedRoles={['customer']}>
                      <OrderConfirmationPage />
                    </ProtectedRoute>
                  }
                />

                {/* ==================================================== */}
                {/* Admin Dashboard Routes  */}
                {/* ==================================================== */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'data_encoder']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'data_encoder']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Catalog & Inventory Routes (Admin & Data Encoder) */}
                <Route
                  path="/admin/products"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'data_encoder']}>
                      <AdminProductsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/categories"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'data_encoder']}>
                      <AdminCategoriesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/inventory"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'data_encoder']}>
                      <AdminInventoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/inventory/movements"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'data_encoder']}>
                      <AdminInventoryMovementsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Sales & Administration Routes (Admin Only) */}
                <Route
                  path="/admin/orders"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminOrdersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/orders/:orderId"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminOrderDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/payments"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminPaymentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/payments/:paymentId"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminPaymentDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/shipments"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminShipmentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/shipments/:shipmentId"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminShipmentDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/coupons"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminCouponsPage />
                    </ProtectedRoute>
                  }
                />
                {/* Customers & Engagement Routes (Admin Only) */}
                <Route
                  path="/admin/customers"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminCustomersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/customers/:customerId"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminCustomerDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reviews"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminReviewsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reviews/:reviewId"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminReviewDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/messages"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminMessagesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/messages/:messageId"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminMessageDetailsPage />
                    </ProtectedRoute>
                  }
                />
                {/* Administration & System Routes (Admin Only) */}
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminUsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users/:userId"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminUserDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/roles"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminRolesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/roles/:roleId"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminRoleDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminSettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminAuditLogsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Fallback 404 */}
                <Route
                  path="/admin/*"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'data_encoder']}>
                      <AdminNotFound />
                    </ProtectedRoute>
                  }
                />

                {/* Catch-all public fallback */}
                <Route path="*" element={<HomePage />} />
                </Routes>
              </Suspense>
            </CheckoutProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
      </LanguageProvider>
    </Router>
  )
}
