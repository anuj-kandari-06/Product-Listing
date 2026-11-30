import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Toast from "./Toast";
import { useCart } from "../Context/CartContext";
import { getRelatedProducts } from "../data/relatedProducts";
import { formatPrice } from "../Utils/Currency";

function ProductDetails() {
    const { slug } = useParams();
    const [products, setProduct] = useState(null);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [selectedImage, setSelectedImage] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [cartMessage, setCartMessage] = useState("");
    const [priceCurrency, setPriceCurrency] = useState("USD");
    const { addToCart, wishlistItems, toggleWishlist } = useCart();
    const isWishlisted = wishlistItems.some((item) => item.id === products?.id);

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                const [dummyResponse, mongoResponse] = await Promise.all([
                    fetch("https://dummyjson.com/products?limit=0"),
                    fetch("http://localhost:5000/api/products")
                ]);
                if (!dummyResponse.ok || !mongoResponse.ok) {
                    throw new Error("Unable to fetch products");
                }
                const dummyData = await dummyResponse.json();
                const mongoData = await mongoResponse.json();

                const dummyProducts = dummyData.products || [];
                const mongoProducts = mongoData.products || [];
              

                const createSlug = (title) => title.toLowerCase()
                    .replace(/[^a-z0-9]+/g, "_")
                    .replace(/(^_+|_+$)/g, "");

                    
                let product = mongoProducts.find(
                    (item) => createSlug(item.title) === slug
                );
                if (product) {
                    product = {
                        ...product,
                        id: product.id || product._id,
                        images: product.images?.length ? product.images : [product.thumbnail].filter(Boolean), rating: product.rating || 0, discountPercentage: product.discountPercentage || 0
                    };
                    const related = mongoProducts.filter((item) =>
                        item._id !== product._id && item.category === product.category)
                        .slice(0, 8)
                        .map((item) => ({
                            ...item,
                            id: item.id || item._id,
                            images: item.images?.length ? item.images
                                : [item.thumbnail].filter(Boolean),
                            rating: item.rating || 0,
                            discountPercentage: item.discountPercentage || 0
                        }));
                    setProduct(product);
                    setPriceCurrency("INR");
                    setRelatedProducts(related);
                    setSelectedImage(product.images[0] || product.thumbnail);
                    return;
                }

                product = dummyProducts.find(
                    (item) => createSlug(item.title) === slug
                );
                if (product) {
                    setProduct(product);
                    setPriceCurrency("USD");
                    setSelectedImage(product.images[0] || product.thumbnail);
                    setRelatedProducts(
                        getRelatedProducts(product, dummyProducts)
                    );
                } else {
                    setProduct(false);
                    setRelatedProducts([]);
                }
            } catch (error) {
                console.error("products fetch error:", error);
                setProduct(false);
            }
        };
        fetchProduct();
    }, [slug]);

    if (products === null) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-xl font-semibold text-gray-600">Loading....</p>
            </div>
        );
    }

    if (products === false) {
        return <div className="p-6 text-center">Product not found</div>;
    }

    return (
        <div className="mx-auto max-w-6xl min-w-0 px-3 py-5 sm:p-6">
            {cartMessage && (
                <Toast message={cartMessage} onClose={() => setCartMessage("")} />
            )}
            <Helmet>
                <title>{products.title} | ShopMart</title>
                <meta name="description" content={`${products.description} Buy ${products.title} at ShopMart.`} />
                <meta property="og:title" content={`${products.title} | ShopMart`} />
                <meta property="og:description" content={products.description} />
                <meta property="og:image" content={products.thumbnail} />
            </Helmet>
            <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:gap-8">
                <div className={`flex min-w-0 gap-2 sm:gap-3 ${products.images.length <= 1 ? "justify-center" : ""}`}>
                    {products.images.length > 1 && (
                        <div className="flex shrink-0 flex-col gap-2 sm:gap-3">
                            {products.images.map((image, index) => (
                                <img
                                    key={index}
                                    src={image}
                                    alt={`${products.title} ${index + 1}`}
                                    onClick={() => setSelectedImage(image)}
                                    className={`h-16 w-16 cursor-pointer rounded-md border object-contain sm:h-20 sm:w-20 ${selectedImage === image ? "border-blue-500" : "border-gray-300"}`}
                                />
                            ))}
                        </div>
                    )}
                    <div className={`flex min-w-0 w-full items-center justify-center rounded-lg border ${products.images.length <= 1 ? "h-64 max-w-lg sm:h-[450px]" : "h-72 max-w-md sm:h-96"}`}>
                        <img
                            src={selectedImage || products.thumbnail}
                            alt={products.title}
                            className="h-full w-full object-contain"
                        />
                    </div>
                </div>
                <div className="min-w-0">
                    <h1 className="break-words text-2xl font-bold text-gray-800 sm:text-3xl">
                        {products.title}
                    </h1>
                    <div className="mt-3 flex items-center gap-2">
                        <span className="text-yellow-500">⭐</span>
                        <span className="font-medium">{products.rating}</span>
                        <span>Rating</span>
                    </div>
                    <div className="mt-5">
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                            <span className="text-3xl font-bold text-blue-600">
                                {formatPrice(products.price, priceCurrency)}
                            </span>
                            <span className="rounded-md bg-red-100 px-2 py-1 text-sm font-semibold text-red-600">
                                {products.discountPercentage}% OFF
                            </span>
                        </div>
                        <p className="mt-1 text-gray-400 line-through">
                            {formatPrice(products.price / (1 - products.discountPercentage / 100), priceCurrency)}
                        </p>
                    </div>
                    <p className="mt-4 break-words text-gray-600">
                        <span className="font-semibold">Category:</span>{" "}
                        {products.category}
                    </p>
                    <p className="mt-2 break-words text-gray-600">
                        <span className="font-semibold">Brand:</span>{" "}
                        {products.brand}
                    </p>
                    <p className="mt-2 text-gray-600">
                        <span className="font-semibold">Stock:</span>{" "}
                        {products.stock}
                    </p>
                    <div className="mt-6">
                        <h2 className="text-lg font-bold">Description</h2>
                        <p className="mt-2 break-words leading-6 text-gray-600">
                            {products.description}
                        </p>
                    </div>
                    <div className="mt-6">
                        <p className="mb-2 font-semibold">Quantity</p>
                        <div className="flex w-fit items-center rounded-md border border-gray-300">
                            <button
                                type="button"
                                onClick={() => setQuantity(quantity > 1 ? quantity - 1 : 1)}
                                className="px-4 py-2 text-lg hover:bg-gray-100"
                                aria-label="Decrease quantity"
                            >
                                -
                            </button>
                            <span className="border-x border-gray-300 px-5 py-2">
                                {quantity}
                            </span>
                            <button
                                type="button"
                                onClick={() => setQuantity(quantity + 1)}
                                className="px-4 py-2 text-lg hover:bg-gray-100"
                                aria-label="Increase quantity"
                            >
                                +
                            </button>
                        </div>
                    </div>
                    <div className="mt-8 flex flex-col items-start gap-4">
                        <div className="flex w-full flex-wrap items-center gap-3 sm:gap-4">
                            <button
                                type="button"
                                onClick={() => {
                                    addToCart(products, quantity);
                                    setCartMessage("Added to Cart");
                                }}
                                className="w-full shrink-0 rounded-md bg-blue-600 px-5 py-3 text-white hover:bg-blue-700 sm:w-40 sm:px-6"
                            >
                                ADD TO CART
                            </button>
                            <button
                                type="button"
                                onClick={() => toggleWishlist(products)}
                                className="w-full rounded-md border border-gray-300 px-5 py-3 hover:bg-gray-100 sm:w-auto sm:px-6"
                            >
                                <i className={isWishlisted ? "fa-solid fa-heart mr-2 text-pink-600" : "fa-regular fa-heart mr-2"}></i>
                                WISHLIST
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            {relatedProducts.length > 0 && (
                <section className="mt-16 border-t border-gray-200 pt-8">
                    <h2 className="mb-6 text-xl font-bold text-gray-800">You May Also Like</h2>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                        {relatedProducts.map((item) => {
                            const productSlug = item.title
                                .toLowerCase()
                                .replace(/[^a-z0-9]+/g, '-')
                                .replace(/(^-|-$)/g, '');
                            return (
                                <Link key={item.id} to={`/products/${productSlug}`} className="group overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg">
                                    <div className="flex h-40 items-center justify-center bg-gray-50 p-3 sm:h-52">
                                        <img src={item.thumbnail} alt={item.title} className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105" />
                                    </div>
                                    <div className="p-3">
                                        <h3 className="line-clamp-2 min-h-10 font-semibold text-gray-800 text-center">
                                            {item.title}
                                        </h3>
                                        <p className="mt-2 font-bold text-blue-600 text-center">
                                            {formatPrice(item.price, priceCurrency)}
                                        </p>
                                        <p className="mt-1 text-sm text-gray-400 line-through text-center">
                                            {formatPrice(item.price / (1 - item.discountPercentage / 100), priceCurrency)}
                                        </p>
                                        <div className="mt-2 text-sm text-gray-800 text-center">
                                            <span><i className="fa-solid fa-star text-yellow-500 mr-2"></i></span>
                                            {item.rating}
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>
            )}
        </div>
    );
}
export default ProductDetails;
