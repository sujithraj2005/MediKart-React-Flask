import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './index.jsx';
import Login from './login.jsx';
import Register from './register.jsx';
import About from './About.jsx';
import Profile from './profile.jsx';
import Logout from './logout.jsx';
import AdminDashboard from './admin_dashboard.jsx';
import AdminSellBack from './admin_sell_back.jsx';
import AdminSellBackHistory from './admin_sell_back_history.jsx';
import AdminUserProfile from './admin_user_profile.jsx';
import AddProduct from './add_product.jsx';
import Order from './order.jsx';
import OrderHistory from './order_history.jsx';
import OrderSuccess from './order_success.jsx';
import SellBackHistory from './sell_back_history.jsx';
import SellBackRequest from './sell_back_request.jsx';

import { Toaster } from 'react-hot-toast';
import './App.css';

function App() {
  return (
    <>
      <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
      <Router>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/register" element={<Register />} />
          <Route path="/about" element={<About />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/logout" element={<Logout />} />

          {/* Admin */}
          <Route path="/admin_dashboard" element={<AdminDashboard />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />

          <Route path="/admin/sell_back" element={<AdminSellBack />} />
          <Route path="/admin/sell-back/requests" element={<AdminSellBack />} />
          <Route path="/admin/sell-back-requests" element={<AdminSellBack />} />

          <Route path="/admin/sell_back_history" element={<AdminSellBackHistory />} />
          <Route path="/admin/sell-back/history" element={<AdminSellBackHistory />} />
          <Route path="/admin/sell-back-history" element={<AdminSellBackHistory />} />

          <Route path="/admin/user_profile" element={<AdminUserProfile />} />
          <Route path="/admin/users/lookup" element={<AdminUserProfile />} />

          <Route path="/admin/add_product" element={<AddProduct />} />
          <Route path="/admin/products/add" element={<AddProduct />} />

          <Route path="/cart" element={<Order />} />
          <Route path="/orders" element={<OrderHistory />} />

          <Route path="/order_success" element={<OrderSuccess />} />
          <Route path="/order-success" element={<OrderSuccess />} />

          <Route path="/sell-back/history" element={<SellBackHistory />} />
          <Route path="/sell-back/new" element={<SellBackRequest />} />
        </Routes>
      </Router>
    </>
  );
}

export default App;