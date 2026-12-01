import { useEffect, useState } from "react";
import { formatPrice } from "../Utils/Currency";

function AdminProducts() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editProductId, setEditProductId] = useState(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [formData, setFormData] = useState({
        title: "",
        brand: "",
        price: "",
        discountPercentage: "",
        category: "",
        stock: "",
        thumbnail: "",
        description: ""
    });
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");

    const term = searchTerm.trim().toLowerCase();

    const matchingCategoryNames = categories
        .filter(category =>
            category._id?.toLowerCase().includes(term)
        )
        .map(category => category.name.toLowerCase());

    const filteredProducts = products.filter(product => {
        if (!term) return true;

        return [
            product.title,
            product.brand,
            product.category,
            product.productId,
            product._id,
            product.id
        ].some(value =>
            String(value ?? "").toLowerCase().includes(term)
        ) || matchingCategoryNames.includes(
            product.category?.toLowerCase()
        );
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const resetForm = () => {
        setEditProductId(null);
        setFormError("");
        setFormData({
            title: "",
            brand: "",
            price: "",
            discountPercentage: "",
            category: "",
            stock: "",
            thumbnail: "",
            description: ""
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError("");

        const isEditing = Boolean(editProductId);

        try {
            const response = await fetch(
                isEditing
                    ? `http://localhost:5000/api/admin/products/${editProductId}`
                    : "http://localhost:5000/api/admin/products",
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify(formData)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save product");
            }

            if (isEditing) {
                setProducts(prev => prev.map(product =>
                    product._id === editProductId ? data.product : product
                ));
            } else {
                setProducts(prev => [data.product, ...prev]);
            }

            setIsModalOpen(false);
            resetForm();
        } catch (error) {
            setFormError(error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (product) => {
        setEditProductId(product._id);
        setFormData({
            title: product.title || "",
            brand: product.brand || "",
            price: product.price ?? "",
            discountPercentage: product.discountPercentage ?? "",
            category: product.category || "",
            stock: product.stock ?? "",
            thumbnail: product.thumbnail || "",
            description: product.description || ""
        });
        setFormError("");
        setIsModalOpen(true);
    };

    const handleDelete = async (productId) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this product?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(
                `http://localhost:5000/api/admin/products/${productId}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete this product");
            }

            setProducts(prev =>
                prev.filter(product => product._id !== productId)
            );
        } catch (error) {
            alert(error.message);
        }
    };

    const handleCancel = () => {
        setIsModalOpen(false);
        resetForm();
    };

    const handleCopyId = async (id) => {
        try {
            await navigator.clipboard.writeText(String(id));
        } catch (error) {
            alert("Unable to copy ID");
        }
    };

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const [
                    dummyResponse,
                    mongoResponse,
                    categoryResponse
                ] = await Promise.all([
                    fetch("https://dummyjson.com/products?limit=0"),
                    fetch("http://localhost:5000/api/admin/products", {
                        credentials: "include"
                    }),
                    fetch("http://localhost:5000/api/admin/categories", {
                        credentials: "include"
                    })
                ]);

                const dummyData = await dummyResponse.json();
                const mongoData = await mongoResponse.json();
                const categoryData = await categoryResponse.json();

                if (!dummyResponse.ok) {
                    throw new Error("Unable to fetch DummyJSON products");
                }

                if (!mongoResponse.ok) {
                    throw new Error(
                        mongoData.message || "Unable to fetch MongoDB products"
                    );
                }

                if (!categoryResponse.ok) {
                    throw new Error(
                        categoryData.message || "Unable to fetch categories"
                    );
                }

                setCategories(categoryData.categories || []);

                setProducts([
                    ...(mongoData.products || []),
                    ...(dummyData.products || [])
                ]);
            } catch (error) {
                console.error("Error fetching products:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    if (loading) return <p>Loading products...</p>;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Products</h1>
                    <p className="text-gray-500 mt-1">Manage your products</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className={`flex items-center transition-all duration-300 overflow-hidden ${searchOpen ? "w-64 opacity-100" : "w-11 opacity-100"}`}>
                        {searchOpen && (
                            <input
                                type="text"
                                autoFocus
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                placeholder="Search by Product ID, Category ID, name..."
                                className="w-full px-4 py-3 border border-gray-200 rounded-lg outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 text-sm"
                            />
                        )}

                        <button
                            type="button"
                            onClick={() => setSearchOpen(!searchOpen)}
                            className={`shrink-0 w-11 h-11 flex items-center justify-center rounded-lg border transition-all duration-200 ${searchOpen ? "hidden" : "border-gray-200 text-gray-600 hover:bg-purple-50 hover:text-purple-600"}`}
                            title="Search products"
                        >
                            <i className="fa-solid fa-magnifying-glass"></i>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            resetForm();
                            setIsModalOpen(true);
                        }}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-md transition-colors"
                    >
                        Add product
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="p-4">Product</th>
                            <th className="p-4">Category</th>
                            <th className="p-4">Price</th>
                            <th className="p-4">Stock</th>
                            <th className="p-4">Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {filteredProducts.length > 0 ? (
                            filteredProducts.map(product => {
                                const productId =
                                    product.productId || product._id || product.id;

                                return (
                                    <tr key={product._id || product.id} className="border-t">
                                        <td className="p-4">
                                            <div className="flex items-center gap-3 min-w-53">
                                                <img
                                                    src={product.images?.[0] || product.thumbnail}
                                                    alt={product.title}
                                                    onError={e => {
                                                        e.currentTarget.onerror = null;
                                                        e.currentTarget.src = "https://placehold.co/100x100?text=No+Image";
                                                    }}
                                                    className="w-12 h-12 object-contain"
                                                />

                                                <div>
                                                    <span className="font-medium">
                                                        {product.title}
                                                    </span>

                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-xs text-gray-500">
                                                            ID: {productId}
                                                        </span>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopyId(productId)}
                                                            title="Copy Product ID"
                                                            className="text-gray-400 hover:text-purple-600"
                                                        >
                                                            <i className="fa-regular fa-copy"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="p-4 capitalize">
                                            {product.category}
                                        </td>
                                        <td className="p-4">
                                            {formatPrice(
                                                product.price,
                                                product._id ? "INR" : "USD"
                                            )}
                                        </td>
                                        <td className="p-4">
                                            {product.stock ?? product.stockQuantity ?? "—"}
                                        </td>

                                        <td className="p-4">
                                            {product._id ? (
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEdit(product)}
                                                        className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-md text-sm"
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(product._id)}
                                                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-md text-sm"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400 text-sm">
                                                    External
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan="5" className="text-center py-12">
                                    <i className="fa-solid fa-box-open text-4xl text-gray-300 mb-3"></i>
                                    <p className="text-gray-600 font-medium">
                                        No products found
                                    </p>
                                    <p className="text-gray-400 text-sm mt-1">
                                        Try searching with another Product ID, Category ID, name or brand.
                                    </p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-800">
                                {editProductId ? "Edit Product" : "Add New Product"}
                            </h2>

                            <button
                                type="button"
                                onClick={handleCancel}
                                className="text-gray-500 text-2xl"
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block mb-2 font-medium">Product Name</label>
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    placeholder="Enter product name"
                                    className="w-full border rounded-md p-3"
                                />
                            </div>

                            <div>
                                <label className="block mb-2 font-medium">Brand</label>
                                <input
                                    type="text"
                                    name="brand"
                                    value={formData.brand}
                                    onChange={handleChange}
                                    placeholder="Enter brand"
                                    className="w-full border rounded-md p-3"
                                />
                            </div>

                            <div>
                                <label className="block mb-2 font-medium">Price (₹)</label>
                                <input
                                    type="number"
                                    name="price"
                                    value={formData.price}
                                    onChange={handleChange}
                                    placeholder="Enter price in INR"
                                    className="w-full border rounded-md p-3"
                                />
                            </div>

                            <div>
                                <label className="block mb-2 font-medium">Discount Percentage</label>
                                <input
                                    type="number"
                                    name="discountPercentage"
                                    value={formData.discountPercentage}
                                    onChange={handleChange}
                                    placeholder="Enter discount"
                                    className="w-full border rounded-md p-3"
                                />
                            </div>

                            <div>
                                <label className="block mb-2 font-medium">Category</label>
                                <input
                                    type="text"
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    placeholder="Enter category"
                                    className="w-full border rounded-md p-3"
                                />
                            </div>

                            <div>
                                <label className="block mb-2 font-medium">Stock</label>
                                <input
                                    type="number"
                                    name="stock"
                                    value={formData.stock}
                                    onChange={handleChange}
                                    placeholder="Enter stock"
                                    className="w-full border rounded-md p-3"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block mb-2 font-medium">Product Image URL</label>
                                <input
                                    type="url"
                                    name="thumbnail"
                                    value={formData.thumbnail}
                                    onChange={handleChange}
                                    placeholder="Enter image URL"
                                    className="w-full border rounded-md p-3"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block mb-2 font-medium">Description</label>
                                <textarea
                                    rows="4"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Enter product description"
                                    className="w-full border rounded-md p-3 resize-none"
                                />
                            </div>

                            <div className="md:col-span-2 flex justify-end gap-3">
                                {formError && (
                                    <p className="text-red-500">{formError}</p>
                                )}

                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    className="px-5 py-3 border rounded-md"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-3 bg-purple-600 text-white rounded-md"
                                >
                                    {saving ? "Saving..." : "Save Product"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AdminProducts;
