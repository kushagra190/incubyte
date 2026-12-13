import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import AdminPage from "./pages/AdminPage";
import EventsPage from "./pages/EventsPage";
import SearchPage from "./pages/SearchPage";
import LoginPage from "./pages/LoginPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import RegisterPage from "./pages/RegisterPage";
import CheckoutPage from "./pages/CheckoutPage";
import EventDetailsPage from "./pages/EventDetailsPage";
import { PrivacyPage, TermsPage } from "./pages/LegalPages";
import {
  CustomerDashboardLayout,
  CustomerNotifications,
  CustomerOverview,
  CustomerTickets,
  ProfilePage,
  WishlistPage,
} from "./pages/CustomerDashboard";
import {
  ManagerAnalytics,
  ManagerBookings,
  ManagerDashboardLayout,
  ManagerOverview,
  ManagerTickets,
} from "./pages/ManagerDashboard";
import {
  AdminDashboardLayout,
  AdminOverview,
} from "./pages/AdminDashboard";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<EventsPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/events/:eventId" element={<EventDetailsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute candidateOnly>
                    <CustomerDashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<CustomerOverview />} />
                <Route path="discover" element={<SearchPage />} />
                <Route path="bookings" element={<MyBookingsPage embedded />} />
                <Route path="tickets" element={<CustomerTickets />} />
                <Route path="wishlist" element={<WishlistPage />} />
                <Route path="notifications" element={<CustomerNotifications />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
              <Route
                path="/manager"
                element={
                  <ProtectedRoute managerOnly>
                    <ManagerDashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<ManagerOverview />} />
                <Route path="events" element={<AdminPage embedded section="events" />} />
                <Route path="tickets" element={<ManagerTickets />} />
                <Route path="attendees" element={<ManagerBookings attendeesOnly />} />
                <Route path="bookings" element={<ManagerBookings />} />
                <Route path="analytics" element={<ManagerAnalytics />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
              <Route
                path="/checkout/:eventId"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminDashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="managers" element={<AdminPage embedded section="applications" />} />
                <Route path="events" element={<AdminPage embedded section="events" />} />
                <Route path="bookings" element={<ManagerBookings adminView />} />
                <Route path="analytics" element={<ManagerAnalytics adminView />} />
              </Route>
            </Routes>
          </div>
          <footer className="mt-12 border-t border-border bg-surface py-6">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-content-secondary sm:px-6">
              <span>Riwayaat · Event discovery and ticket booking</span>
              <nav aria-label="Footer navigation" className="flex items-center gap-4">
                <Link to="/search" className="hover:text-content-primary">Events</Link>
                <Link to="/terms" className="hover:text-content-primary">Terms</Link>
                <Link to="/privacy" className="hover:text-content-primary">Privacy</Link>
                <Link to="/login" className="hover:text-content-primary">Sign in</Link>
              </nav>
            </div>
          </footer>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
