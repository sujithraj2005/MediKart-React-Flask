// src/components/admin/SellBackRequests.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function SellBackRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [formPrices, setFormPrices] = useState({}); // { requestId: price }

  useEffect(() => {
    const fetchSellBackRequests = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch('/api/admin/sell-back/requests', {
          credentials: 'include',
          headers: {
            Accept: 'application/json',
          },
        });

        if (!res.ok) {
          if (res.status === 401) {
            navigate('/login');
            return;
          }
          throw new Error('Failed to load sell-back requests');
        }

        const data = await res.json();
        setRequests(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    fetchSellBackRequests();
  }, [navigate]);

  const handlePriceChange = (requestId, value) => {
    setFormPrices((prev) => ({
      ...prev,
      [requestId]: value,
    }));
  };

  const handleProcessRequest = async (e, requestId) => {
    e.preventDefault();

    const price = Number(formPrices[requestId]);
    if (!price || price < 0) {
      setError('Please enter a valid sell-back price');
      return;
    }

    if (!window.confirm(`Process this request with ₹${price.toFixed(2)}?`)) {
      return;
    }

    setProcessingId(requestId);
    setError(null);

    try {
      const res = await fetch('/api/admin/sell-back/process', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          request_id: requestId,
          sell_back_price: price,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to process request');
      }

      // Remove processed request from list
      setRequests((prev) => prev.filter((r) => r._id !== requestId));

      // Clear input
      setFormPrices((prev) => {
        const next = { ...prev };
        delete next[requestId];
        return next;
      });

      toast.success('Sell-back request processed successfully!');
    } catch (err) {
      setError(err.message || 'Failed to process sell-back request');
    } finally {
      setProcessingId(null);
    }
  };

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
                  <Link
                    to="/admin/sell-back/requests"
                    className="font-medium text-white hover:text-blue-100 transition"
                  >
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
                  <Link to="/logout" className="text-white hover:text-red-200 transition">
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
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Sell Back Requests</h2>
          <Link
            to="/admin/dashboard"
            className="px-5 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition shadow-sm"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="ml-4 text-gray-600 font-medium">Loading requests...</span>
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-10 text-center">
            <p className="text-gray-600 text-lg">No pending sell-back requests at the moment.</p>
          </div>
        ) : (
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-blue-600 text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                      Request ID
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                      Qty
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                      Requested On
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {requests.map((req) => (
                    <tr key={req._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {req._id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {req.user_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {req.product_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {req.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(req.request_date).toLocaleString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <form
                          onSubmit={(e) => handleProcessRequest(e, req._id)}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="Offer price"
                            required
                            value={formPrices[req._id] ?? ''}
                            onChange={(e) => handlePriceChange(req._id, e.target.value)}
                            className="w-32 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            disabled={processingId === req._id}
                          />
                          <button
                            type="submit"
                            disabled={processingId === req._id || !formPrices[req._id]}
                            className={`px-4 py-2 text-sm font-medium rounded-md text-white transition
                              ${
                                processingId === req._id
                                  ? 'bg-green-400 cursor-wait'
                                  : 'bg-green-600 hover:bg-green-700'
                              }`}
                          >
                            {processingId === req._id ? 'Processing...' : 'Process'}
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}