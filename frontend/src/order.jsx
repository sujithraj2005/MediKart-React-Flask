// src/pages/Cart.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PaymentModal from './PaymentModal';
import toast from 'react-hot-toast';

export default function Cart() {
  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState([]);
  const [scheduleInterval, setScheduleInterval] = useState('0');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [orderType, setOrderType] = useState('place');

  useEffect(() => {
    const fetchCart = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/cart', {
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });

        if (!res.ok) {
          if (res.status === 401) {
            navigate('/login');
            return;
          }
          throw new Error('Failed to load cart');
        }

        const data = await res.json();
        setCartItems(Array.isArray(data.items) ? data.items : []);
      } catch (err) {
        setError(err.message || 'Could not load your cart');
      } finally {
        setLoading(false);
      }
    };

    fetchCart();
  }, [navigate]);

  const grandTotal = cartItems.reduce((sum, item) => sum + Number(item.total), 0);

  const handleCheckoutClick = (e) => {
    e.preventDefault();
    if (cartItems.length === 0) return;
    setOrderType('place');
    setShowPaymentModal(true);
  };

  const processActualOrder = async () => {
    setProcessing(true);
    setError(null);

    try {
      const res = await fetch('/api/orders/place', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to place order');
      }

      // Success → redirect to success page
      const orderData = await res.json();
      navigate('/order-success', { state: { order: orderData } });
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setProcessing(false);
    }
  };

  const handleScheduleClick = (e) => {
    e.preventDefault();
    if (cartItems.length === 0 || scheduleInterval === '0') {
      setError('Please select a valid schedule interval');
      return;
    }
    setOrderType('schedule');
    setShowPaymentModal(true);
  };

  const processScheduledOrder = async () => {
    setProcessing(true);
    setError(null);

    try {
      const res = await fetch('/api/orders/schedule', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schedule_interval: Number(scheduleInterval),
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to schedule order');
      }

      toast.success('Order scheduled successfully!');
      navigate('/orders'); // or refresh cart / go to scheduled orders
    } catch (err) {
      setError(err.message || 'Failed to schedule order');
    } finally {
      setProcessing(false);
    }
  };

  const handleRemoveItem = async (productId) => {
    try {
      const res = await fetch(`/api/cart/remove/${productId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!res.ok) throw new Error('Failed to remove item');

      setCartItems((prev) => prev.filter((item) => item.product_id !== productId));
    } catch (err) {
      toast.error(err.message || 'Could not remove item');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-blue-600 text-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-3xl font-bold tracking-tight">Medikart</h1>
            <nav>
              <ul className="flex items-center space-x-8">
                <li><Link to="/home" className="hover:text-blue-100 transition">Home</Link></li>
                <li><Link to="/about" className="hover:text-blue-100 transition">About Us</Link></li>
                <li><Link to="/cart" className="font-medium text-white">Cart</Link></li>
                <li><Link to="/orders" className="hover:text-blue-100 transition">My Orders</Link></li>
                <li><Link to="/sell-back/new" className="hover:text-blue-100 transition">Sell Back Medicine</Link></li>
                <li><Link to="/sell-back/history" className="hover:text-blue-100 transition">Sell Back History</Link></li>
                <li><Link to="/profile" className="hover:text-blue-100 transition">My Profile</Link></li>
                <li><Link to="/logout" className="hover:text-red-200 transition">Logout</Link></li>
              </ul>
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center md:text-left">
          Your Shopping Cart
        </h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r">
            {error}
          </div>
        )}

        {cartItems.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-10 text-center">
            <div className="text-6xl mb-6">🛒</div>
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">
              Your cart is empty
            </h2>
            <p className="text-gray-600 mb-8">
              Looks like you haven't added anything yet.
            </p>
            <Link
              to="/home"
              className="inline-block bg-blue-600 text-white px-8 py-4 rounded-xl font-medium hover:bg-blue-700 transition shadow-md"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <>
            {/* Cart Table */}
            <div className="bg-white rounded-xl shadow overflow-hidden mb-10">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Image</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Product</th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Price</th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Quantity</th>
                      <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {cartItems.map((item) => (
                      <tr key={item.product_id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <img
                            src={item.image || 'https://via.placeholder.com/80'}
                            alt={item.name}
                            className="w-16 h-16 object-cover rounded-md mx-auto"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-gray-900">{item.name}</div>
                        </td>
                        <td className="px-6 py-4 text-center text-gray-700">
                          ₹{Number(item.price).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-center text-gray-700">
                          {item.quantity}
                        </td>
                        <td className="px-6 py-4 text-right font-medium text-gray-900">
                          ₹{Number(item.total).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Summary & Actions */}
            <div className="bg-white rounded-xl shadow p-6 md:p-8">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-6 mb-6">
                <div className="text-2xl font-bold text-gray-900">
                  Grand Total: <span className="text-blue-700">₹{grandTotal.toFixed(2)}</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                  <div className="w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleCheckoutClick}
                      disabled={processing || cartItems.length === 0}
                      className={`w-full sm:w-48 py-3 px-6 text-white font-medium rounded-xl transition shadow-md
                        ${processing
                          ? 'bg-green-400 cursor-wait'
                          : 'bg-green-600 hover:bg-green-700'
                        }`}
                    >
                      {processing ? 'Processing...' : 'Place Order Now'}
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                    <div className="flex-1 min-w-[180px]">
                      <label htmlFor="schedule_interval" className="block text-sm font-medium text-gray-700 mb-1">
                        Schedule Order
                      </label>
                      <select
                        id="schedule_interval"
                        value={scheduleInterval}
                        onChange={(e) => setScheduleInterval(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="0">None</option>
                        <option value="1">Every 1 minute</option>
                        <option value="21600">Every 15 days</option>
                        <option value="43200">Every 30 days</option>
                        <option value="64800">Every 45 days</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleScheduleClick}
                      disabled={processing || scheduleInterval === '0'}
                      className={`w-full sm:w-48 py-3 px-6 text-white font-medium rounded-xl transition shadow-md mt-6 sm:mt-0
                        ${processing || scheduleInterval === '0'
                          ? 'bg-cyan-400 cursor-not-allowed'
                          : 'bg-cyan-600 hover:bg-cyan-700'
                        }`}
                    >
                      Schedule Order
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Mock Payment Gateway Modal */}
        <PaymentModal 
          isOpen={showPaymentModal}
          amount={grandTotal}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={() => {
            setShowPaymentModal(false);
            if (orderType === 'schedule') {
              processScheduledOrder();
            } else {
              processActualOrder();
            }
          }}
        />
      </main>
    </div>
  );
}