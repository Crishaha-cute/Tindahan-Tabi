import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/protected-route'
import LedgerLayout from './components/ledger-layout'
import Customers from './pages/customers'
import CustomerFormPage from './pages/customer-form'
import CustomerDetails from './pages/customer-details'
import TransactionForm from './pages/transaction-form'
import Transactions from './pages/transactions'
import TransactionDetails from './pages/transaction-details'
import Dashboard from './pages/dashboard'
import ForgotPassword from './pages/forgot-password'
import Login from './pages/login'
import OnboardingPage from './pages/onboarding-page'
import Privacy from './pages/privacy'
import Products from './pages/products'
import ProductForm from './pages/product-form'
import Register from './pages/register'
import Reports from './pages/reports'
import Splash from './pages/splash'
import Terms from './pages/terms'
import Welcome from './pages/welcome'
import Settings from './pages/settings'
import './design-system.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route
          path="/onboarding/utang"
          element={
            <OnboardingPage
              key="utang"
              illustration="utang"
              title={'Keep Track of\nCustomer Utang'}
              description="Easily record purchases on credit and always know who owes and how much."
              step={1}
              buttonText="Next"
              nextRoute="/onboarding/payments"
            />
          }
        />
        <Route
          path="/onboarding/payments"
          element={
            <OnboardingPage
              key="payments"
              illustration="payments"
              title={'Record Payments\nwith Ease'}
              description="Update customer payments and keep their balance accurate."
              step={2}
              buttonText="Next"
              nextRoute="/onboarding/products"
            />
          }
        />
        <Route
          path="/onboarding/products"
          element={
            <OnboardingPage
              key="products"
              illustration="products"
              title={'Manage Your\nStore Products'}
              description="Add products, set prices, and even scan barcodes for faster encoding."
              step={3}
              buttonText="Get Started"
              nextRoute="/register"
            />
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ForgotPassword />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<LedgerLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/new" element={<CustomerFormPage />} />
            <Route path="/customers/:id" element={<CustomerDetails />} />
            <Route path="/customers/:id/edit" element={<CustomerFormPage />} />
            <Route
              path="/utang/new"
              element={<TransactionForm key="utang" type="UTANG" />}
            />
            <Route
              path="/payments/new"
              element={<TransactionForm key="payment" type="PAYMENT" />}
            />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/transactions/:id" element={<TransactionDetails />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/new" element={<ProductForm />} />
            <Route path="/products/:id/edit" element={<ProductForm />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
