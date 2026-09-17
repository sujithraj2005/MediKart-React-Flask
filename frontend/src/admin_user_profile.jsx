// src/components/admin/UserProfileLookup.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function UserProfileLookup() {
  const [username, setUsername] = useState('');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError('');
    setNotFound(false);
    setProfile(null);

    try {
      const response = await fetch('/api/admin/user/profile', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: username.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 404) {
          setNotFound(true);
          return;
        }
        throw new Error(data.message || 'Failed to fetch user profile');
      }

      setProfile(data);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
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
                  <Link
                    to="/admin/users/lookup"
                    className="font-medium text-white hover:text-blue-100 transition"
                  >
                    User Profile Lookup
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
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="p-8 md:p-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
              User Profile Lookup
            </h2>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="max-w-md mx-auto">
              <div className="mb-6">
                <label
                  htmlFor="username"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Username
                </label>
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username to search"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 px-6 text-white font-medium rounded-lg shadow transition
                  ${loading 
                    ? 'bg-blue-400 cursor-not-allowed' 
                    : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
                  }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin h-5 w-5 mr-2 text-white" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path fill="currentColor" d="M4 12a8 8 0 018-8v8h8a8 8 0 01-8 8 8 8 0 01-8-8z" />
                    </svg>
                    Searching...
                  </span>
                ) : (
                  'Lookup Profile'
                )}
              </button>
            </form>

            {/* Result Area */}
            {(profile || notFound) && (
              <div className="mt-10 border-t pt-8">
                <h3 className="text-xl font-semibold text-gray-800 mb-6 text-center">
                  Profile Details
                </h3>

                {notFound ? (
                  <div className="bg-yellow-50 border-l-4 border-yellow-400 p-6 rounded-r text-center">
                    <p className="text-yellow-700 font-medium">
                      No profile found for username: <strong>{username}</strong>
                    </p>
                  </div>
                ) : profile ? (
                  <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 max-w-2xl mx-auto">
                    <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Username</dt>
                        <dd className="mt-1 text-base font-semibold text-gray-900">
                          {profile.username}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-sm font-medium text-gray-500">Phone Number</dt>
                        <dd className="mt-1 text-base text-gray-900">
                          {profile.phone_no || '—'}
                        </dd>
                      </div>

                      <div className="sm:col-span-2">
                        <dt className="text-sm font-medium text-gray-500">Address</dt>
                        <dd className="mt-1 text-base text-gray-900 whitespace-pre-line">
                          {profile.address || 'Not provided'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to Admin Dashboard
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