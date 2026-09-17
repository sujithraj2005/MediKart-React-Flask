// src/pages/OrderSuccess.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

export default function OrderSuccess() {
  const navigate = useNavigate();
  const location = useLocation();

  // In a real app, you would typically get this from:
  // 1. location.state (passed during navigation)
  // 2. URL query params
  // 3. Fetch from backend using order ID from URL
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Option A: Data passed via navigation state (most common & secure)
    if (location.state?.order) {
      setOrderData(location.state.order);
      setLoading(false);
      return;
    }

    // Option B: Fetch by order ID from URL query (?orderId=xxx)
    const params = new URLSearchParams(location.search);
    const orderId = params.get('orderId');

    if (orderId) {
      fetch(`/api/orders/${orderId}`, {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      })
        .then((res) => {
          if (!res.ok) throw new Error('Failed to load order details');
          return res.json();
        })
        .then((data) => {
          setOrderData(data);
        })
        .catch((err) => {
          setError(err.message || 'Could not load order information');
        })
        .finally(() => setLoading(false));
    } else {
      // No data available → redirect or show error
      setError('No order information found');
      setLoading(false);
    }
  }, [location]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error || !orderData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Oops!</h2>
          <p className="text-gray-700 mb-6">{error || 'Order details not available'}</p>
          <Link
            to="/home"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  const { items = [], total = 0, orderId, createdAt } = orderData;

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 max-w-2xl w-full">
        {/* Success Icon & Heading */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-5xl">🎉</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-3">
            Order Placed Successfully!
          </h1>
          <p className="text-gray-600 text-lg">
            Thank you for shopping with <span className="font-semibold text-blue-600">Medikart</span>
          </p>
          {orderId && (
            <p className="text-sm text-gray-500 mt-2">
              Order ID: <span className="font-mono font-medium">{orderId}</span>
            </p>
          )}
          {createdAt && (
            <p className="text-sm text-gray-500 mt-1">
              Placed on: {new Date(createdAt).toLocaleString('en-IN')}
            </p>
          )}
        </div>

        {/* Order Summary */}
        <div className="border border-gray-200 rounded-lg overflow-hidden mb-8">
          <div className="bg-gray-50 px-6 py-4 font-semibold text-gray-800">
            Order Summary
          </div>
          <div className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <p className="p-6 text-gray-500 text-center">No items in this order</p>
            ) : (
              items.map((item, index) => (
                <div
                  key={index}
                  className="px-6 py-4 flex justify-between items-center hover:bg-gray-50 transition"
                >
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{item.name}</p>
                    <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-500">
                      ₹{item.price.toFixed(2)} × {item.quantity}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="bg-gray-50 px-6 py-5 flex justify-between items-center font-bold text-lg">
            <span>Total Paid</span>
            <span className="text-blue-700">₹{Number(total).toFixed(2)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/home"
            className="flex-1 bg-blue-600 text-white text-center py-4 px-6 rounded-xl font-medium hover:bg-blue-700 transition shadow-sm"
          >
            Continue Shopping
          </Link>
          <Link
            to="/orders"
            className="flex-1 bg-gray-100 text-gray-800 text-center py-4 px-6 rounded-xl font-medium hover:bg-gray-200 transition border border-gray-300"
          >
            View My Orders
          </Link>
        </div>

        {/* Support note */}
        <p className="text-center text-sm text-gray-500 mt-8">
          Need help? Contact us at support@medikart.in
        </p>
      </div>
    </div>
  );
}