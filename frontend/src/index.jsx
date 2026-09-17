// src/pages/Home.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Home() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [username] = useState('User'); // ← In real app: from auth context

  // You would typically get this from auth context / Redux / localStorage
  const isLoggedIn = true; // placeholder

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/products', {
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });

        if (!res.ok) {
          if (res.status === 401) {
            navigate('/login');
            return;
          }
          throw new Error('Failed to load products');
        }

        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'Could not load products');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [navigate]);

  const categories = [
    'General Sales',
    'Pharmacy Medicines',
    'Prescription Only Medicines',
  ];

  const getProductsByCategory = (cat) =>
    products.filter((p) => p.category === cat);

  const handleAddToCart = async (productId) => {
    try {
      const res = await fetch('/api/cart/add', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, quantity: 1 }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to add to cart');
      }

      toast.success('Added to cart!');
      // Optional: update cart count in context/header
    } catch (err) {
      toast.error(err.message || 'Something went wrong');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-blue-600 text-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-center py-4 gap-4">
            <div className="flex-shrink-0">
              <h1 className="text-3xl font-bold tracking-tight">Medikart</h1>
            </div>

            <nav className="w-full sm:w-auto">
              <ul className="flex flex-wrap justify-center sm:justify-end items-center gap-6 text-sm sm:text-base">
                <li><Link to="/home" className="hover:text-blue-100 transition">Home</Link></li>
                <li><Link to="/about" className="hover:text-blue-100 transition">About Us</Link></li>
                <li><Link to="/cart" className="hover:text-blue-100 transition">Cart</Link></li>
                <li><Link to="/orders" className="hover:text-blue-100 transition">My Orders</Link></li>
                <li><Link to="/sell-back/new" className="hover:text-blue-100 transition">Sell Back Medicine</Link></li>
                <li><Link to="/sell-back/history" className="hover:text-blue-100 transition">Sell Back History</Link></li>
                <li><Link to="/profile" className="hover:text-blue-100 transition">My Profile</Link></li>
                <li>
                  <Link to="/logout" className="text-white hover:text-red-200 transition font-medium">
                    Logout
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-blue-50 to-white py-16 md:py-20 text-center">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-800 mb-4">
            Welcome{username ? `, ${username}` : ''}!
          </h2>
          <p className="text-lg md:text-xl text-gray-600">
            Your trusted online pharmacy for all health products
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        {error && (
          <div className="mb-8 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-32">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="ml-4 text-lg text-gray-600">Loading products...</span>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 text-gray-500 text-xl">
            No products available at the moment.
          </div>
        ) : (
          <>
            {/* Categorized Products */}
            {categories.map((category) => {
              const catProducts = getProductsByCategory(category);
              if (catProducts.length === 0) return null;

              return (
                <section key={category} className="mb-16">
                  <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6 border-b border-blue-200 pb-3">
                    {category}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {catProducts.map((product) => (
                      <ProductCard
                        key={product._id}
                        product={product}
                        onAddToCart={() => handleAddToCart(product._id)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}

            {/* All Products */}
            <section>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6 border-b border-blue-200 pb-3">
                All Products
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onAddToCart={() => handleAddToCart(product._id)}
                  />
                ))}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm">
            © {new Date().getFullYear()} Medikart. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

// Extracted Product Card Component
function ProductCard({ product, onAddToCart }) {
  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-gray-200">
      <div className="h-48 overflow-hidden bg-gray-100">
        <img
          src={product.image || 'https://via.placeholder.com/300x200?text=Product'}
          alt={product.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      <div className="p-5">
        <h3 className="text-lg font-semibold text-gray-800 mb-2 line-clamp-2">
          {product.name}
        </h3>

        <p className="text-sm text-gray-600 mb-4 line-clamp-3 min-h-[4.5rem]">
          {product.description || 'No description available'}
        </p>

        <div className="flex items-center justify-between mb-4">
          <span className="text-xl font-bold text-blue-600">
            ₹{Number(product.price).toFixed(2)}
          </span>
        </div>

        <button
          onClick={onAddToCart}
          className="w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Add to Cart
        </button>
      </div>
    </div>
  );
}