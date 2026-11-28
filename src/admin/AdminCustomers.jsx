import { useEffect, useState } from "react";

function AdminCustomers() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const response = await fetch("http://localhost:5000/api/admin/customers", {
                    credentials: "include"
                });
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Unable to fetch customers");
                }

                setCustomers(data.customers || []);
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchCustomers();
    }, []);

    return (
        <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Customers</h1>
            <p className="text-gray-500 mb-8">Manage registered customers</p>

            <div className="bg-white rounded-lg shadow-sm overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="p-4">Customer Name</th>
                            <th className="p-4">Email</th>
                            <th className="p-4">Mobile</th>
                            <th className="p-4">Address</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="4" className="p-6 text-center">Loading customers...</td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td colSpan="4" className="p-6 text-center text-red-500">{error}</td>
                            </tr>
                        ) : customers.length === 0 ? (
                            <tr>
                                <td colSpan="4" className="p-6 text-center text-gray-500">No customers available</td>
                            </tr>
                        ) : (
                            customers.map((customer) => (
                                <tr key={customer._id} className="border-t">
                                    <td className="p-4">{customer.name}</td>
                                    <td className="p-4">{customer.email}</td>
                                    <td className="p-4">{customer.mobile || "—"}</td>
                                    <td className="p-4">{customer.address || "—"}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
export default AdminCustomers;
