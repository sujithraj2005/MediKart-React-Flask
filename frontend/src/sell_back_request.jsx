// src/pages/SellBackRequest.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function SellBackRequest() {
  const navigate = useNavigate();

  const [sellableProducts, setSellableProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [availableQty, setAvailableQty] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch sellable products (products user owns / can sell back)
  useEffect(() => {
    const fetchSellableProducts = async () => {
      try {
        setLoading(true);
        setError('');

        const res = await fetch('/api/sell-back/eligible-products', {
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });

        if (!res.ok) {
          if (res.status === 401) {
            navigate('/login');
            return;
          }
          throw new Error('Failed to load eligible products');
        }

        const data = await res.json();
        setSellableProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'Could not load products you can sell back');
      } finally {
        setLoading(false);
      }
    };

    fetchSellableProducts();
  }, [navigate]);

  // When user selects a product
  const handleProductChange = (e) => {
    const productId = e.target.value;
    setSelectedProduct(productId);

    if (!productId) {
      setAvailableQty('');
      setQuantity(1);
      return;
    }

    const selected = sellableProducts.find((p) => p.product_id === productId);
    if (selected) {
      setAvailableQty(selected.available_quantity);
      setQuantity(1); // reset to 1
    }
  };

  // Validate quantity on change
  const handleQuantityChange = (e) => {
    const val = e.target.value;
    if (val === '') {
      setQuantity('');
      return;
    }

    const num = Number(val);
    if (num < 1) return; // prevent negative / zero

    setQuantity(num);

    if (availableQty && num > availableQty) {
      setError(`You can sell back up to ${availableQty} units of this product`);
    } else {
      setError('');
    }
  };

  const isFormValid = 
    selectedProduct && 
    quantity >= 1 && 
    (!availableQty || quantity <= availableQty);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/sell-back/request', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product_id: selectedProduct,
          quantity: Number(quantity),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit sell-back request');
      }

      setSuccess('Sell-back request submitted successfully!');
      setTimeout(() => {
        navigate('/sell-back/history');
      }, 1800);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-blue-600 text-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-3xl font-bold tracking-tight">Medikart</h1>
            <nav>
              <ul className="flex flex-wrap justify-end gap-6 md:gap-8">
                <li><Link to="/home" className="hover:text-blue-100 transition">Home</Link></li>
                <li><Link to="/about" className="hover:text-blue-100 transition">About Us</Link></li>
                <li><Link to="/cart" className="hover:text-blue-100 transition">Cart</Link></li>
                <li><Link to="/orders" className="hover:text-blue-100 transition">My Orders</Link></li>
                <li>
                  <Link to="/sell-back/new" className="font-medium text-white">
                    Sell Back Medicine
                  </Link>
                </li>
                <li><Link to="/sell-back/history" className="hover:text-blue-100 transition">Sell Back History</Link></li>
                <li><Link to="/profile" className="hover:text-blue-100 transition">My Profile</Link></li>
                <li><Link to="/logout" className="hover:text-red-200 transition">Logout</Link></li>
              </ul>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center md:text-left">
          Sell Back Medicine
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 text-green-700 rounded-r">
            {success}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="ml-4 text-gray-600">Loading available medicines...</span>
          </div>
        ) : sellableProducts.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-10 text-center">
            <p className="text-xl text-gray-600 mb-6">
              You don't have any eligible medicines to sell back at the moment.
            </p>
            <Link
              to="/home"
              className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition"
            >
              Back to Home
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-8 md:p-10">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Product Selection */}
              <div>
                <label htmlFor="product_id" className="block text-sm font-medium text-gray-700 mb-2">
                  Medicine to Sell Back
                </label>
                <select
                  id="product_id"
                  value={selectedProduct}
                  onChange={handleProductChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition bg-white"
                >
                  <option value="">Select a medicine</option>
                  {sellableProducts.map((product) => (
                    <option
                      key={product.product_id}
                      value={product.product_id}
                      data-available={product.available_quantity}
                    >
                      {product.name} (Available: {product.available_quantity})
                    </option>
                  ))}
                </select>
              </div>

              {/* Available Quantity (display only) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Available Quantity
                </label>
                <input
                  type="number"
                  value={availableQty}
                  readOnly
                  className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-lg text-gray-700 cursor-not-allowed"
                />
                <p className="mt-1 text-sm text-gray-500">
                  This is the maximum quantity you can sell back
                </p>
              </div>

              {/* Quantity to Sell */}
              <div>
                <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
                  Quantity to Sell Back
                </label>
                <input
                  id="quantity"
                  type="number"
                  value={quantity}
                  onChange={handleQuantityChange}
                  min="1"
                  max={availableQty || undefined}
                  required
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition
                    ${error ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'}`}
                />
                {error && (
                  <p className="mt-1 text-sm text-red-600">{error}</p>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-4 flex flex-col sm:flex-row gap-4">
                <button
                  type="submit"
                  disabled={submitting || !isFormValid}
                  className={`flex-1 py-3 px-6 text-white font-medium rounded-xl transition shadow-md
                    ${submitting || !isFormValid
                      ? 'bg-blue-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
                    }`}
                >
                  {submitting ? 'Submitting...' : 'Submit Sell Back Request'}
                </button>

                <Link
                  to="/home"
                  className="flex-1 py-3 px-6 bg-gray-200 text-gray-800 font-medium rounded-xl text-center hover:bg-gray-300 transition border border-gray-300"
                >
                  Back to Home
                </Link>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}