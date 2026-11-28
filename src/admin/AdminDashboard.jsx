import { useEffect, useState } from "react";

function AdminDashboard() {
    const [message, setMessage] = useState("");
    const [stats, setStats] = useState({
        totalRevenue: 0,
        totalOrders: 0,
        totalProducts: 0,
        totalCustomers: 0
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const response = await fetch("http://localhost:5000/api/admin/dashboard", {
                    credentials: "include"
                });
                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.message || "Unable to fetch dashboard");
                }
                setMessage(data.message || "");
                setStats(data.stats || {});
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboard();
    }, []);

    if (loading) return <p>Loading dashboard...</p>;
    if (error) return <p className="text-red-500">{error}</p>;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-800 mb-2">Dashboard</h1>
                <p className="text-gray-500">{message}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="text-gray-500">Total Revenue</h3>
                    <h2 className="text-2xl font-bold text-gray-800 mt-2">
                        ₹{Number(stats.totalRevenue || 0).toLocaleString("en-IN")}
                    </h2>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="text-gray-500">Total Orders</h3>
                    <h2 className="text-2xl font-bold text-gray-800 mt-2">
                        {Number(stats.totalOrders || 0).toLocaleString("en-IN")}
                    </h2>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="text-gray-500">Total Products</h3>
                    <h2 className="text-2xl font-bold text-gray-800 mt-2">
                        {Number(stats.totalProducts || 0).toLocaleString("en-IN")}
                    </h2>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm">
                    <h3 className="text-gray-500">Total Customers</h3>
                    <h2 className="text-2xl font-bold text-gray-800 mt-2">
                        {Number(stats.totalCustomers || 0).toLocaleString("en-IN")}
                    </h2>
                </div>
            </div>
        </div>
    );
}
export default AdminDashboard;
