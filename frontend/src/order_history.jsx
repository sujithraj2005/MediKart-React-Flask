import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Orders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [scheduledOrders, setScheduledOrders] = useState([]);
  const [schedulerStatus, setSchedulerStatus] = useState({
    running: false,
    jobs: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [ordersRes, scheduledRes, statusRes] = await Promise.all([
        fetch('/api/orders/history', { credentials: 'include' }),
        fetch('/api/scheduled-orders', { credentials: 'include' }),
        fetch('/api/scheduler/status', { credentials: 'include' }),
      ]);

      if (!ordersRes.ok || !scheduledRes.ok || !statusRes.ok) {
        if ([401, 403].includes(ordersRes.status)) {
          navigate('/login');
          return;
        }
        throw new Error('Failed to load order data');
      }

      const [ordersData, scheduledData, statusData] = await Promise.all([
        ordersRes.json(),
        scheduledRes.json(),
        statusRes.json(),
      ]);

      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setScheduledOrders(Array.isArray(scheduledData) ? scheduledData : []);
      setSchedulerStatus({
        running: !!statusData.running,
        jobs: Array.isArray(statusData.jobs) ? statusData.jobs : [],
      });
    } catch (err) {
      setError(err.message || 'Could not load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const interval = setInterval(() => {
      fetch('/api/scheduler/status', { credentials: 'include' })
        .then((r) => r.json())
        .then(setSchedulerStatus)
        .catch(console.error);
    }, 8000);

    return () => clearInterval(interval);
  }, [navigate]);

  const handleStartScheduler = async () => {
    try {
      const res = await fetch('/api/scheduler/start', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to start scheduler');
      setSchedulerStatus((prev) => ({ ...prev, running: data.running }));
      fetchData();
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message || 'Failed to start scheduler');
    }
  };

  const handleStopScheduler = async () => {
    try {
      const res = await fetch('/api/scheduler/stop', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to stop scheduler');
      setSchedulerStatus((prev) => ({ ...prev, running: data.running, jobs: [] }));
      fetchData();
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message || 'Failed to stop scheduler');
    }
  };

  const handleCancelScheduled = async (scheduleId) => {
    if (!window.confirm('Are you sure you want to cancel this scheduled order?')) return;

    try {
      const res = await fetch(`/api/scheduled-orders/${scheduleId}/cancel`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!res.ok) throw new Error('Failed to cancel scheduled order');

      setScheduledOrders((prev) => prev.filter((o) => o._id !== scheduleId));
      toast.success('Scheduled order cancelled successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to cancel scheduled order');
    }
  };

  const formatInterval = (minutes) => {
    if (minutes === 0) return 'None';
    if (minutes === 1) return 'Every 1 minute';
    if (minutes === 21600) return 'Every 15 days';
    if (minutes === 43200) return 'Every 30 days';
    if (minutes === 64800) return 'Every 45 days';
    return `Every ${minutes} minutes`;
  };

  const formatDate = (dateStr) =>
    dateStr ? new Date(dateStr).toLocaleString('en-IN') : 'N/A';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-blue-600 text-white shadow">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center py-4">
          <h1 className="text-3xl font-bold">Medikart</h1>
          <nav>
            <ul className="flex space-x-8">
              <li><Link to="/home">Home</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/cart">Cart</Link></li>
              <li><Link to="/orders">My Orders</Link></li>
              <li><Link to="/logout">Logout</Link></li>
            </ul>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto px-4 py-10 w-full">
        {error && <p className="text-red-500">{error}</p>}

        <h2 className="text-2xl font-bold mb-4">Scheduler</h2>
        <button onClick={handleStartScheduler}>Start</button>
        <button onClick={handleStopScheduler}>Stop</button>

        <h2 className="text-2xl font-bold mt-6">Order History</h2>
        {orders.length === 0 ? (
          <p>No orders found</p>
        ) : (
          orders.slice().reverse().map((order) => (
            <div key={order._id}>
              <p>{order._id}</p>
              <p>₹{order.total}</p>
            </div>
          ))
        )}
      </main>
    </div>
  );
}