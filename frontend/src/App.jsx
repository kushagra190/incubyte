import { BrowserRouter, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import AdminPage from "./pages/AdminPage";
import EventsPage from "./pages/EventsPage";
import LoginPage from "./pages/LoginPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import RegisterPage from "./pages/RegisterPage";
import CheckoutPage from "./pages/CheckoutPage";
import EventDetailsPage from "./pages/EventDetailsPage";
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
              <Route path="/events/:eventId" element={<EventDetailsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute candidateOnly>
                    <CustomerDashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<CustomerOverview />} />
                <Route path="discover" element={<EventsPage />} />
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
          <footer className="mt-12 border-t border-line bg-surface py-6 text-center text-xs text-muted">
            Riwayaat <span aria-hidden="true">·</span> Made for memorable nights
          </footer>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
