import React, { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

export default function AdminAnalytics() {
  const [data, setData] = useState({
    sales_trends: [],
    popular_products: [],
    sell_back_trends: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/admin/analytics", {
          credentials: "include"
        });
        if (!res.ok) {
          throw new Error("Failed to fetch analytics");
        }
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return <div className="text-center py-10">Loading analytics...</div>;
  }

  if (error) {
    return <div className="text-red-500 text-center py-10">Error loading analytics: {error}</div>;
  }

  return (
    <div className="space-y-8">
      {/* Overview Cards */}
      <h3 className="text-2xl font-bold text-gray-800 border-b pb-2">Business Analytics (Last 30 Days)</h3>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sales Trends Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h4 className="text-lg font-semibold text-gray-700 mb-6">Daily Sales Revenue</h4>
          <div className="h-72">
            {data.sales_trends?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.sales_trends}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{fontSize: 12, fill: '#6B7280'}} />
                  <YAxis tick={{fontSize: 12, fill: '#6B7280'}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#3B82F6" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">No recent sales data</div>
            )}
          </div>
        </div>

        {/* Popular Products Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h4 className="text-lg font-semibold text-gray-700 mb-6">Top Products (Units Sold)</h4>
          <div className="h-72">
            {data.popular_products?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.popular_products} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                  <XAxis type="number" tick={{fontSize: 12, fill: '#6B7280'}} />
                  <YAxis type="category" dataKey="name" width={100} tick={{fontSize: 12, fill: '#4B5563'}} />
                  <Tooltip 
                    cursor={{fill: '#F3F4F6'}} 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="quantity" fill="#10B981" radius={[0, 4, 4, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">No popular products data</div>
            )}
          </div>
        </div>

        {/* Sell-back Trends Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 lg:col-span-2">
          <h4 className="text-lg font-semibold text-gray-700 mb-6">Daily Sell-Back Volumes</h4>
          <div className="h-72">
            {data.sell_back_trends?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.sell_back_trends}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{fontSize: 12, fill: '#6B7280'}} />
                  <YAxis tick={{fontSize: 12, fill: '#6B7280'}} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line type="stepAfter" dataKey="quantity" name="Units Returned" stroke="#8B5CF6" strokeWidth={3} dot={{r: 4}} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">No recent sell-back activity</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
