// src/components/admin/SellBackHistory.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function SellBackHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const fetchSellBackHistory = async () => {
      try {
        setLoading(true);
        setError(null);

        // Replace with your real API endpoint
        const response = await fetch('/api/admin/sell-back/history', {
          method: 'GET',
          credentials: 'include',           // if using session/cookies
          headers: {
            'Accept': 'application/json',
            // 'Authorization': `Bearer ${token}`   ← if using JWT
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            // redirect to login or show message
            throw new Error('Session expired. Please log in again.');
          }
          throw new Error('Failed to fetch sell-back history');
        }

        const data = await response.json();
        setHistory(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'Could not load sell back history');
      } finally {
        setLoading(false);
      }
    };

    fetchSellBackHistory();
  }, []);

  // Optional: auto-dismiss success message
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-blue-600 text-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex-shrink-0">
              <h1 className="text-3xl font-bold tracking-tight">Medikart</h1>
            </div>

            <nav>
              <ul className="flex items-center space-x-8">
                <li>
                  <Link to="/admin/dashboard" className="hover:text-blue-100 transition">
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
                  <Link
                    to="/admin/sell-back/history"
                    className="font-medium text-white hover:text-blue-100 transition"
                  >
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
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">Sell Back History</h2>

        {/* Messages */}
        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 text-green-700 rounded">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="ml-4 text-gray-600 font-medium">Loading history...</span>
          </div>
        ) : history.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-10 text-center">
            <p className="text-gray-500 text-lg">No sell back records found.</p>
          </div>
        ) : (
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      User ID
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Product Name
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Sell Back Price
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Date & Time
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {history.map((record, index) => (
                    <tr
                      key={record.id || index}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.user_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                        {record.product_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {record.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-emerald-600">
                        ₹{Number(record.sell_back_price).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(record.sell_back_date).toLocaleString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm">
            © {new Date().getFullYear()} Medikart. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}