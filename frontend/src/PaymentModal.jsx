import { useState } from 'react';

export default function PaymentModal({ isOpen, onClose, onSuccess, amount }) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cardDetails, setCardDetails] = useState({
    name: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);

    // Simulate network delay for payment gateway processing
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);

      // Give 1 second for the success animation/message to show before closing
      setTimeout(() => {
        setSuccess(false);
        onSuccess();
      }, 1000);
    }, 2000);
  };

  const handleChange = (e) => {
    setCardDetails({ ...cardDetails, [e.target.name]: e.target.value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm transition-opacity">
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all animate-bounce-in"
      >
        {/* Payment Header */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-500 p-6 flex justify-between items-center text-white">
          <div>
            <h3 className="text-xl font-bold">Secure Checkout</h3>
            <p className="text-blue-100 text-sm mt-1">MockPayment Gateway</p>
          </div>
          <p className="text-2xl font-bold tracking-tight">₹{Number(amount).toFixed(2)}</p>
        </div>

        {/* Payment Body */}
        {success ? (
          <div className="p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4 text-4xl shadow-inner">
              ✓
            </div>
            <h4 className="text-2xl font-bold text-gray-800">Payment Successful!</h4>
            <p className="text-gray-500 mt-2">Redirecting to order confirmation...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6">
            <div className="space-y-5">
              {/* Cardholder Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Name on Card</label>
                <input 
                  type="text" 
                  name="name"
                  placeholder="John Doe"
                  required
                  value={cardDetails.name}
                  onChange={handleChange}
                  className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition shadow-sm outline-none"
                />
              </div>

              {/* Card Number */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Card Number</label>
                <div className="relative">
                  <input 
                    type="text" 
                    name="cardNumber"
                    placeholder="0000 0000 0000 0000"
                    required
                    maxLength="19"
                    value={cardDetails.cardNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
                      setCardDetails({ ...cardDetails, cardNumber: val });
                    }}
                    className="w-full border border-gray-300 pl-10 pr-4 py-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition shadow-sm outline-none font-mono tracking-wider"
                  />
                  <span className="absolute left-3 top-3 text-gray-400">💳</span>
                </div>
              </div>

              {/* Expiry and CVV */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Expiry Date</label>
                  <input 
                    type="text" 
                    name="expiry"
                    placeholder="MM/YY"
                    required
                    maxLength="5"
                    value={cardDetails.expiry}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, '');
                      if (val.length >= 2) val = `${val.slice(0, 2)}/${val.slice(2, 4)}`;
                      setCardDetails({ ...cardDetails, expiry: val });
                    }}
                    className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition shadow-sm outline-none font-mono text-center"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">CVV</label>
                  <input 
                    type="password" 
                    name="cvv"
                    placeholder="•••"
                    required
                    maxLength="4"
                    value={cardDetails.cvv}
                    onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/\D/g, '') })}
                    className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition shadow-sm outline-none font-mono text-center tracking-widest"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex gap-3">
              <button 
                type="button" 
                onClick={onClose}
                disabled={loading}
                className="w-1/3 py-3 px-4 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading}
                className={`w-2/3 py-3 px-4 font-bold text-white rounded-xl shadow-md transition flex items-center justify-center
                  ${loading ? 'bg-blue-400 cursor-wait' : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg transform hover:-translate-y-0.5'}`}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                    </svg>
                    Processing...
                  </span>
                ) : (
                  `Pay ₹${Number(amount).toFixed(2)}`
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
