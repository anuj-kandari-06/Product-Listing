import { useEffect, useState } from "react";

function AdminCategories() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editCategoryIndex, setEditCategoryIndex] = useState(null);
    const [formData, setFormData] = useState({ name: "" });
    const [formError, setFormError] = useState("");

    const filteredCategories = categories.filter(category => {
        const term = searchTerm.trim().toLowerCase();

        return (
            category.name?.toLowerCase().includes(term) ||
            category._id?.toLowerCase().includes(term)
        );
    });

    const fetchCategories = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/admin/categories",
                {
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch categories");
            }

            setCategories(data.categories || []);
        } catch (error) {
            console.error("Error fetching categories:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");

        const name = formData.name.trim();

        if (!name) {
            setFormError("Please enter category name");
            return;
        }

        const alreadyExists = categories.some(category =>
            category._id !== editCategoryIndex &&
            category.name?.toLowerCase() === name.toLowerCase()
        );

        if (alreadyExists) {
            setFormError("This category already exists");
            return;
        }

        try {
            const isEditing = editCategoryIndex !== null;

            const response = await fetch(
                isEditing
                    ? `http://localhost:5000/api/admin/categories/${editCategoryIndex}`
                    : "http://localhost:5000/api/admin/categories",
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({ name })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to save category");
            }

            await fetchCategories();
            handleCancel();
        } catch (error) {
            setFormError(error.message);
        }
    };

    const handleEdit = (category) => {
        setEditCategoryIndex(category._id);
        setFormData({ name: category.name });
        setFormError("");
        setIsModalOpen(true);
    };

    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this category?"
        );

        if (!confirmDelete) return;

        try {
            const response = await fetch(
                `http://localhost:5000/api/admin/categories/${id}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to delete category");
            }

            await fetchCategories();
        } catch (error) {
            alert(error.message);
        }
    };

    const handleCopyId = async (id) => {
        try {
            await navigator.clipboard.writeText(String(id));
        } catch (error) {
            alert("Unable to copy Category ID");
        }
    };

    const handleCancel = () => {
        setIsModalOpen(false);
        setEditCategoryIndex(null);
        setFormData({ name: "" });
        setFormError("");
    };

    if (loading) return <p>Loading categories...</p>;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">
                        Categories
                    </h1>
                    <p className="text-gray-500 mt-1">
                        Manage product categories
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <div className={`flex items-center transition-all duration-300 overflow-hidden ${searchOpen ? "w-64" : "w-11"}`}>
                        {searchOpen && (
                            <input
                                type="text"
                                autoFocus
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                placeholder="Search by Category ID or name..."
                                className="w-full px-4 py-3 border border-gray-200 rounded-lg outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 text-sm"
                            />
                        )}

                        <button
                            type="button"
                            onClick={() => setSearchOpen(!searchOpen)}
                            className={`shrink-0 w-11 h-11 flex items-center justify-center rounded-lg border transition-all duration-200 ${searchOpen ? "hidden" : "border-gray-200 text-gray-600 hover:bg-purple-50 hover:text-purple-600"}`}
                            title="Search categories"
                        >
                            <i className="fa-solid fa-magnifying-glass"></i>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setFormError("");
                            setIsModalOpen(true);
                        }}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-md transition-colors"
                    >
                        <i className="fa-solid fa-plus mr-2"></i>
                        Add Category
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="p-4">S.No.</th>
                            <th className="p-4">Category Name</th>
                            <th className="p-4">Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {filteredCategories.length > 0 ? (
                            filteredCategories.map((category, index) => (
                                <tr key={category._id} className="border-t">
                                    <td className="p-4">{index + 1}</td>

                                    <td className="p-4">
                                        <div className="flex flex-col items-start">
                                            <span className="capitalize font-medium">
                                                {category.name}
                                            </span>

                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-xs text-gray-500">
                                                    ID: {category._id}
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={() => handleCopyId(category._id)}
                                                    title="Copy Category ID"
                                                    className="text-gray-400 hover:text-purple-600"
                                                >
                                                    <i className="fa-regular fa-copy"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(category)}
                                                className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-md text-sm"
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleDelete(category._id)}
                                                className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-md text-sm"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="3" className="text-center py-12">
                                    <i className="fa-solid fa-folder-open text-4xl text-gray-300 mb-3"></i>
                                    <p className="text-gray-600 font-medium">
                                        No categories found
                                    </p>
                                    <p className="text-gray-400 text-sm mt-1">
                                        Try another Category ID or name.
                                    </p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800">
                                    {editCategoryIndex !== null
                                        ? "Edit Category"
                                        : "Add New Category"}
                                </h2>

                                <p className="text-gray-500 text-sm mt-1">
                                    {editCategoryIndex !== null
                                        ? "Update category name"
                                        : "Create a new product category"}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleCancel}
                                className="text-gray-500 text-2xl"
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block mb-2 font-medium text-gray-700">
                                    Category Name
                                </label>

                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={e =>
                                        setFormData({ name: e.target.value })
                                    }
                                    placeholder="Enter category name"
                                    className="w-full border border-gray-200 rounded-md p-3 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                                />
                            </div>

                            {formError && (
                                <p className="text-red-500 text-sm">
                                    {formError}
                                </p>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    className="px-5 py-3 border border-gray-300 rounded-md hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="px-5 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-md"
                                >
                                    {editCategoryIndex !== null
                                        ? "Update Category"
                                        : "Save Category"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AdminCategories;
