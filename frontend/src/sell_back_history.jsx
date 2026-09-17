// src/pages/SellBackHistory.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function SellBackHistory() {
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSellBackHistory = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/api/sell-back/my-history', {
          credentials: 'include',
          headers: {
            Accept: 'application/json',
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            navigate('/login');
            return;
          }
          throw new Error('Failed to load sell-back history');
        }

        const data = await response.json();
        setHistory(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'Could not load your sell-back history');
      } finally {
        setLoading(false);
      }
    };

    fetchSellBackHistory();
  }, [navigate]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header / Navbar */}
      <header className="bg-blue-600 text-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex-shrink-0">
              <h1 className="text-3xl font-bold tracking-tight">Medikart</h1>
            </div>

            <nav>
              <ul className="flex flex-wrap justify-end items-center gap-6 md:gap-8 text-sm md:text-base">
                <li>
                  <Link to="/home" className="hover:text-blue-100 transition">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-blue-100 transition">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/cart" className="hover:text-blue-100 transition">
                    Cart
                  </Link>
                </li>
                <li>
                  <Link to="/orders" className="hover:text-blue-100 transition">
                    My Orders
                  </Link>
                </li>
                <li>
                  <Link to="/sell-back/new" className="hover:text-blue-100 transition">
                    Sell Back Medicine
                  </Link>
                </li>
                <li>
                  <Link
                    to="/sell-back/history"
                    className="font-medium text-white hover:text-blue-100 transition"
                  >
                    Sell Back History
                  </Link>
                </li>
                <li>
                  <Link to="/profile" className="hover:text-blue-100 transition">
                    My Profile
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
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <h2 className="text-3xl font-bold text-gray-900">Your Sell Back History</h2>
          <Link
            to="/home"
            className="px-6 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition shadow-sm"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="ml-4 text-gray-600 font-medium">Loading history...</span>
          </div>
        ) : history.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-10 text-center">
            <div className="text-6xl mb-6">📜</div>
            <h3 className="text-2xl font-semibold text-gray-700 mb-3">
              No Sell Back Records Yet
            </h3>
            <p className="text-gray-600 mb-6">
              When you sell back medicine, the records will appear here.
            </p>
            <Link
              to="/sell-back/new"
              className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-blue-700 transition"
            >
              Sell Back Medicine Now
            </Link>
          </div>
        ) : (
          <div className="bg-white shadow rounded-xl overflow-hidden border border-gray-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider">
                      Price Paid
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
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {record.product_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-700">
                        {record.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium text-emerald-600">
                        ₹{Number(record.sell_back_price).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {formatDate(record.sell_back_date)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Optional minimal footer */}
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