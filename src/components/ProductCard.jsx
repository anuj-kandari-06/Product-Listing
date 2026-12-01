import "./ProductCard.css";
import { formatPrice } from "../Utils/Currency";
import { useNavigate } from "react-router-dom";
import { useCart } from "../Context/CartContext";

function ProductCard({ product }) {
    const navigate = useNavigate();
    const { addToCart } = useCart();

    const slug = product.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");

    const productId = product.productId || product._id || product.id;

    const handleAddToCart = (e) => {
        e.stopPropagation();
        addToCart(product, 1);
    };

    const handleCopyId = async (e) => {
        e.stopPropagation();

        try {
            await navigator.clipboard.writeText(String(productId));
        } catch (error) {
            console.error("Unable to copy Product ID:", error);
        }
    };

    return (
        <div
            onClick={() => navigate(`/products/${slug}`)}
            onKeyDown={(e) => {
                if (e.key === "Enter") {
                    navigate(`/products/${slug}`);
                }
            }}
            role="link"
            tabIndex={0}
            className="group h-full cursor-pointer rounded-xl border border-gray-200 p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
        >
            <div className="relative">
                <img
                    src={product.thumbnail}
                    alt={`${product.title} product image`}
                    title={product.title}
                    loading="lazy"
                    className="h-48 w-full object-contain"
                />
            </div>

            <div className="mt-4">
                <h3 className="line-clamp-2 min-h-10 text-lg font-semibold text-gray-800">
                    {product.title}
                </h3>

                <div className="mt-3 flex items-center justify-center gap-2 text-sm text-gray-500">
                    <span>
                        <span className="font-semibold">Part #:</span>{" "}
                        {productId}
                    </span>

                    <button
                        type="button"
                        onClick={handleCopyId}
                        title="Copy Product ID"
                        aria-label="Copy Product ID"
                        className="text-gray-400 transition hover:text-blue-600"
                    >
                        <i className="fa-regular fa-copy"></i>
                    </button>
                </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                <span className="text-left font-bold text-blue-600">
                    {formatPrice(product.price, product.currency || "INR")}
                </span>

                <button
                    type="button"
                    onClick={handleAddToCart}
                    className="shrink-0 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                    <i className="fa-solid fa-cart-shopping mr-2"></i>
                    Add
                </button>
            </div>
        </div>
    );
}

export default ProductCard;
