// src/components/admin/AdminDashboard.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminAnalytics from './AdminAnalytics';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  // const [adminName] = useState("Admin"); // ← replace with real auth context / state

  // In real app → get from auth context / Redux / Zustand / etc.
  const isAdminLoggedIn = true;           // ← replace with real check
  const adminName = "AdminUser123";       // ← replace with real value

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError(null);

        // Replace with your real endpoint
        const res = await fetch('/api/admin/orders', {
          credentials: 'include',           // if using cookies/sessions
          headers: {
            'Accept': 'application/json',
          },
        });

        if (!res.ok) {
          if (res.status === 401) {
            navigate('/login');
            return;
          }
          throw new Error(`Error ${res.status}`);
        }

        const data = await res.json();
        // Assuming data is array of orders
        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'Failed to load orders');
      } finally {
        setLoading(false);
      }
    };

    if (isAdminLoggedIn) {
      fetchOrders();
    }
  }, [isAdminLoggedIn, navigate]);

  // Optional: clear success message after some time
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h2>
          <p className="text-gray-700 mb-6">You must be logged in as admin to view this page.</p>
          <Link
            to="/login"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header / Navbar */}
      <header className="bg-blue-600 text-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex-shrink-0">
              <h1 className="text-3xl font-bold tracking-tight">Medikart</h1>
            </div>

            <nav>
              <ul className="flex items-center space-x-8">
                <li>
                  <Link to="/admin/dashboard" className="font-medium hover:text-blue-100 transition">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/admin/products/add" className="hover:text-blue-100 transition">
                    Add Product
                  </Link>
                </li>
                <li>
                  <Link to="/admin/sell-back/requests" className="hover:text-blue-100 transition">
                    Sell Back Requests
                  </Link>
                </li>
                <li>
                  <Link to="/admin/sell-back/history" className="hover:text-blue-100 transition">
                    Sell Back History
                  </Link>
                </li>
                <li>
                  <Link to="/admin/users/lookup" className="hover:text-blue-100 transition">
                    User Lookup
                  </Link>
                </li>
                <li>
                  <Link
                    to="/logout"
                    className="text-white hover:text-red-200 font-medium transition"
                  >
                    Logout
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Admin Dashboard</h2>
          <p className="mt-2 text-gray-600">
            Logged in as: <span className="font-semibold text-gray-900">{adminName}</span>
          </p>
        </div>

        {/* Messages */}
        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 text-green-700 rounded-r">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r">
            {error}
          </div>
        )}

        {/* Quick Actions */}
        <div className="mb-10 flex flex-wrap gap-4">
          <Link
            to="/admin/products/add"
            className="inline-flex items-center px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition shadow-sm"
          >
            + Add New Product
          </Link>
          {/* Add more quick action buttons if needed */}
        </div>

        {/* Analytics Section */}
        <section className="mb-12">
          <AdminAnalytics />
        </section>

        {/* Orders Section */}
        <section>
          <h3 className="text-2xl font-semibold text-gray-800 mb-5 border-b border-gray-200 pb-3">
            All Orders
          </h3>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow text-center text-gray-500">
              No orders found.
            </div>
          ) : (
            <div className="bg-white shadow overflow-hidden rounded-lg">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-blue-600 text-white">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                        Order ID
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                        Username
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                        Total
                      </th>
                      {/* <th>Status</th> – commented in your code */}
                      <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                        Items
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {orders
                      .map((order) => (
                        <tr key={order._id} className="hover:bg-gray-50 transition">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {order._id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {order.username}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                            ₹{Number(order.total).toFixed(2)}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {order.items?.length > 0 ? (
                              <ul className="space-y-1">
                                {order.items.map((item, idx) => (
                                  <li key={idx}>
                                    {item.name} (Qty: {item.quantity}) – ₹
                                    {Number(item.total).toFixed(2)}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-gray-500 italic">No items</span>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}