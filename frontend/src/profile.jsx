// src/pages/Profile.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Profile() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    address: '',
    phone_no: '',
  });

  const [username, setUsername] = useState(''); // usually from auth context
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError('');

        const res = await fetch('/api/user/profile', {
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });

        if (!res.ok) {
          if (res.status === 401) {
            navigate('/login');
            return;
          }
          throw new Error('Failed to load profile');
        }

        const data = await res.json();

        setUsername(data.username || 'User');
        setFormData({
          address: data.address || '',
          phone_no: data.phone_no || '',
        });
      } catch (err) {
        setError(err.message || 'Could not load your profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    // Basic client-side validation
    if (formData.phone_no && !/^\d{10}$/.test(formData.phone_no)) {
      setError('Phone number must be exactly 10 digits');
      setSaving(false);
      return;
    }

    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address: formData.address.trim(),
          phone_no: formData.phone_no.trim(),
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to update profile');
      }

      setSuccess('Profile updated successfully!');
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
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
                <li><Link to="/cart" className="hover:text-blue-100 transition">Cart</Link></li>
                <li><Link to="/orders" className="hover:text-blue-100 transition">My Orders</Link></li>
                <li><Link to="/sell-back/new" className="hover:text-blue-100 transition">Sell Back Medicine</Link></li>
                <li><Link to="/sell-back/history" className="hover:text-blue-100 transition">Sell Back History</Link></li>
                <li>
                  <Link to="/profile" className="font-medium text-white">
                    My Profile
                  </Link>
                </li>
                <li><Link to="/logout" className="hover:text-red-200 transition">Logout</Link></li>
              </ul>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="p-8 md:p-10">
            <h2 className="text-3xl font-bold text-gray-800 mb-8 text-center">
              My Profile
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

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Username - read only */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  disabled
                  className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-lg text-gray-700 cursor-not-allowed"
                />
              </div>

              {/* Address */}
              <div>
                <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
                  Address
                </label>
                <textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Enter your full address..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition resize-y min-h-[100px]"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label htmlFor="phone_no" className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  id="phone_no"
                  name="phone_no"
                  type="tel"
                  value={formData.phone_no}
                  onChange={handleChange}
                  placeholder="Enter your 10-digit phone number"
                  maxLength={10}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                />
                <p className="mt-1 text-xs text-gray-500">
                  We'll use this for order updates and delivery coordination
                </p>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className={`w-full md:w-auto px-8 py-3 text-white font-medium rounded-lg transition focus:outline-none focus:ring-2 focus:ring-offset-2
                    ${saving
                      ? 'bg-blue-400 cursor-wait'
                      : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                    }`}
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/home"
            className="text-blue-600 hover:text-blue-800 font-medium hover:underline"
          >
            ← Back to Home
          </Link>
        </div>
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