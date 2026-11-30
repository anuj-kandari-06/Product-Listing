import connectDB from "./db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import User from "./User.js";
import session from "express-session";
import MongoStore from "connect-mongo";
import Order from "./Order.js";
import adminMiddleware from "./middleware/adminMiddleware.js";
import Product, { ProductCounter } from "./Product.js";

dotenv.config();

const app = express();

app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true,
    })
);

app.use(express.json());
app.use(
    session({
        name: "shopmart.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({
            mongoUrl: process.env.MONGO_URI,
            collectionName: "sessions",
        }),
        cookie: {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24,
        },
    })
);
app.get("/", (req, res) => {
    res.send("ShopMart Backend is running!");
});

app.post("/api/register", async (req, res) => {
    try {
        const { name, email, mobile, password } = req.body;
        if (!name || !email || !mobile || !password) {
            return res.status(400).json({
                message: "All fields are required",
            });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedMobile = mobile.trim();

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const mobilePattern = /^[6-9]\d{9}$/;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address",
            });
        }
        if (!mobilePattern.test(normalizedMobile)) {
            return res.status(400).json({
                message: "Enter a valid mobile number",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters",
            });
        }
        const existingUser = await User.findOne({
            $or: [
                { email: normalizedEmail },
                { mobile: normalizedMobile },
            ],
        });

        if (existingUser) {
            if (existingUser.email === normalizedEmail) {
                return res.status(400).json({
                    message: "Email already registered. Please login.",
                });
            }
            return res.status(400).json({
                message: "Mobile number already registered.Please login.",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const newUser = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            mobile: normalizedMobile,
            password: hashedPassword,
        });
        req.session.userId = newUser._id.toString();
        await new Promise((resolve, reject) => {
            req.session.save((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
        return res.status(200).json({
            message: "Registration Successful",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role || "user",
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already registered. Please login",
            });
        }
        console.error("Registration error:", error.message);
        return res.status(500).json({
            message: "Registration failed.Please try again.",
        });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }
        const user = await User.findOne({
            email: email.trim().toLowerCase(),
        });
        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );
        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or Password",
            });
        }
        req.session.userId = user._id.toString();
        await new Promise((resolve, reject) => {
            req.session.save((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
        return res.status(200).json({
            message: "Login Successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role || "user",
            },
        });
    } catch (error) {
        console.error("Login error:", error.message);
        return res.status(500).json({
            message: "Login failed.Please try again.",
        });
    }
});

app.get("/api/me", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Not logged in",
            });
        }
        const user = await User.findById(req.session.userId)
            .select("-password");
        if (!user) {
            return res.status(401).json({
                message: "User not found",
            });
        }
        return res.status(200).json({
            message: "User authenticated",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role || "user",
            },
        });
    } catch (error) {
        console.error("Session check error:", error.message);
        return res.status(500).json({
            message: "Unable to check session",
        });
    }
});

app.get("/api/admin/dashboard", adminMiddleware, async (req, res) => {
    try {
        const [totalOrders, totalProducts, totalCustomers, revenueData] = await Promise.all([
            Order.countDocuments(),
            Product.countDocuments(),
            User.countDocuments({ role: { $ne: "admin" } }),
            Order.aggregate([
                {
                    $group: {
                        _id: null,
                        totalRevenue: { $sum: "$totalAmount" }
                    }
                }
            ])
        ]);

        return res.status(200).json({
            success: true,
            message: "Welcome To The Admin Dashboard",
            stats: {
                totalRevenue: revenueData[0]?.totalRevenue || 0,
                totalOrders,
                totalProducts,
                totalCustomers
            }
        });
    } catch (error) {
        console.error("Dashboard error:", error);
        return res.status(500).json({
            message: "Unable to fetch dashboard data"
        });
    }
});

app.get("/api/admin/customers", adminMiddleware, async (req, res) => {
    try {
        const customers = await User.find({ role: { $ne: "admin" } })
            .select("name email mobile createdAt")
            .sort({ createdAt: -1 });

        const customerIds = customers.map(customer => customer._id);
        const orders = await Order.find({ user: { $in: customerIds } })
            .sort({ createdAt: -1 })
            .select("user shippingAddress");

        const latestOrders = {};

        orders.forEach(order => {
            const userId = order.user.toString();
            if (!latestOrders[userId]) latestOrders[userId] = order.shippingAddress;
        });

        const customersWithAddress = customers.map(customer => {
            const address = latestOrders[customer._id.toString()];
            return {
                ...customer.toObject(),
                address: address
                    ? `${address.address}, ${address.city}, ${address.state} - ${address.pincode}`
                    : ""
            };
        });

        return res.status(200).json({ success: true, customers: customersWithAddress });
    } catch (error) {
        console.error("Fetch customers error:", error);
        return res.status(500).json({ message: "Unable to fetch customers" });
    }
});

app.get("/api/admin/products", adminMiddleware, async (req, res) => {
    try {
        const allproducts = await Product.find().sort({ createdAt: -1 });
        return res.status(200).json({
            products: allproducts
        });
    } catch (error) {
        console.error("Fetch products error:", error);
        return res.status(500).json({
            message: "Unable to fetch products"
        });
    }
});

app.post("/api/admin/products/generate-ids", adminMiddleware, async (req, res) => {
    try {
        const allProducts = await Product.find().select("title productId");

        console.log("ALL PRODUCTS:", allProducts);
        const products = await Product.find({
            $or: [
                {
                    productId: {
                        $exists: false
                    }
                },
                { productId: null },
                { productId: "" }
            ]
        }).sort({ createdAt: 1 });
        const counter = await ProductCounter.findOne({
            _id: "productId"
        });
        let seq = counter?.seq || 0;
        for (const product of products) {
            seq++;
            product.productId = `PRD-${String(seq).padStart(6, "0")}`;
            await product.save();
        }
        await
            ProductCounter.findOneAndUpdate(
                { _id: "productId" },
                { $set: { seq } },
                {
                    upsert: true,
                    returnDocument: "after"
                }
            );
        res.status(200).json({
            message: "Product IDs generated Successfully",
            count: products.length,
            products
        });
    } catch (error) {
        console.error("Generate Product IDs Error:", error);
        res.status(500).json({
            message: error.message
        });
    }
});

app.get("/api/products", async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        return res.status(200).json({
            products
        });
    } catch (error) {
        console.error("Public products fetch error:", error);
        return res.status(500).json({
            message: "Unable to fetch products"
        });
    }
});

app.post("/api/admin/products", adminMiddleware, async (req, res) => {
    try {
        const {
            title,
            brand,
            price,
            discountPercentage,
            category,
            stock,
            thumbnail,
            description
        } = req.body;

        if (!title || !category || price === undefined || !Number.isFinite(Number(price)) || Number(price) < 0) {
            return res.status(400).json({ message: "Please enter valid product details" });
        }

        const product = await Product.create({
            title,
            brand,
            price: Number(price),
            discountPercentage: Number(discountPercentage) || 0,
            category,
            stock: Number(stock) || 0,
            thumbnail,
            description
        });
        res.status(201).json({
            message: "Product added successfully",
            product
        });
    } catch (error) {
        console.error("Add product error:", error);
        res.status(500).json({ message: "Unable to add product" });
    }
});

app.put("/api/admin/products/:id", adminMiddleware, async (req, res) => {
    try {
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                returnDocument: "after",
                runValidators: true
            }
        );
        if (!updatedProduct) {
            return res.status(404).json({
                message: "Product not found"
            });
        }
        res.status(200).json({
            message: "Product updated successfully",
            product: updatedProduct
        });
    } catch (error) {
        console.error("Update product error:", error);
        res.status(500).json({
            message: "Unable to update product"
        });
    }
});

app.delete("/api/admin/products/:id", adminMiddleware, async (req, res) => {
    try {
        const deletedProduct = await Product.findByIdAndDelete(req.params.id);
        if (!deletedProduct) {
            return res.status(404).json({
                message: "Product not found"
            });
        }
        res.status(200).json({
            message: "Product deleted successfully"
        });
    } catch (error) {
        console.error("Delete product error:", error),
            res.status(500).json({
                message: "Unable to delete product"
            });
    }
});

app.get("/api/cart-wishlist", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first",
            });
        }

        const user = await User.findById(req.session.userId)
            .select("cartItems wishlistItems");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        return res.status(200).json({
            cartItems: user.cartItems,
            wishlistItems: user.wishlistItems,
        });
    } catch (error) {
        console.error("Load cart error:", error.message);

        return res.status(500).json({
            message: "Failed to load cart and wishlist",
        });
    }
});

app.put("/api/cart-wishlist", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first",
            });
        }

        const { cartItems, wishlistItems } = req.body;
        const updateData = {};

        if (Array.isArray(cartItems)) {
            updateData.cartItems = cartItems;
        }

        if (Array.isArray(wishlistItems)) {
            updateData.wishlistItems = wishlistItems;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "Cart or wishlist data is required",
            });
        }

        const user = await User.findByIdAndUpdate(
            req.session.userId,
            { $set: updateData },
            { returnDocument: "after", runValidators: true }
        ).select("cartItems wishlistItems");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        return res.status(200).json({
            message: "Cart and wishlist saved",
            cartItems: user.cartItems,
            wishlistItems: user.wishlistItems,
        });
    } catch (error) {
        console.error("Save cart error:", error.message);

        return res.status(500).json({
            message: "Failed to save cart and wishlist",
        });
    }
});


app.post("/api/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            console.error("Logout error:", error.message);
            return res.status(500).json({
                message: "Logout failed",
            });
        }
        res.clearCookie("shopmart.sid", {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            path: "/",
        });
        return res.status(200).json({
            message: " Logout Successful",
        });
    });
});

app.get("/api/profile", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }
        const user = await User.findById(req.session.userId)
            .select("-password");
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        res.json({ user });
    } catch (error) {
        console.error("Get profile error:", error);
        res.status(500).json({
            message: "Failed to fetch profile"
        });
    }
});

app.put("/api/profile", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }
        const { name, email, mobile, address, profileImage } = req.body;
        if (!name?.trim() || !email?.trim() || !mobile?.trim()) {
            return res.status(400).json({
                message: "Name, email and mobile are required"
            });
        }
        const cleanEmail = email.trim().toLowerCase();
        const cleanMobile = mobile.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: "Enter a valid email address"
            });
        }
        if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
            return res.status(400).json({
                message: "Entera valid 10-digit mobile number"
            });
        }
        const existingUser = await User.findOne({
            _id: { $ne: req.session.userId },
            $or: [
                { email: cleanEmail },
                { mobile: cleanMobile }
            ]
        });
        if (existingUser) {
            return res.status(409).json({
                message: "This email or mobile number is already registered"
            });
        }
        const user = await User.findByIdAndUpdate(
            req.session.userId, {
            name: name.trim(),
            email: cleanEmail,
            mobile: cleanMobile,
            address: address?.trim() || "",
            profileImage: profileImage?.trim() || ""
        },
            {
                returnDocument: "after",
                runValidators: true
            }
        ).select("-password");
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        res.json({
            message: "Profile updated sucessfully",
            user
        });
    } catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({
            message: "Failed to update profile"
        });
    }
});

app.post("/api/orders", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first",
            });
        }
        const { items, shippingAddress, paymentMode, } = req.body;
        if (!Array.isArray(items) || items.length === 0 || !shippingAddress || !paymentMode) {
            return res.status(400).json({
                message: "Incomplete order details",
            });
        }
        const totalAmount = items.reduce((total, item) => {
            return total + Number(item.price) * Number(item.quantity);
        }, 0);
        if (!Number.isFinite(totalAmount) || items.some(item => !Number.isFinite(Number(item.price)) || Number(item.price) < 0 || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1)
        ) {
            return res.status(400).json({
                message: "Invalid product details",
            });
        }
        const order = await Order.create({
            user: req.session.userId,
            items, shippingAddress, paymentMode, totalAmount,
        });
        res.status(201).json({
            message: "Order placed successfully", order,
        });
    } catch (error) {
        console.error("Place order error:", error);
        res.status(500).json({
            message: "Unable to place order",
        });
    }
});

app.get("/api/admin/orders", adminMiddleware, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("user", "name email mobile")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            orders,
        })
    } catch (error) {
        console.error("Admin orders error:", error);
        return res.status(500).json({
            message: "Unable to fetch orders",
        });
    }
});

app.get("/api/my-orders", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first",
            });
        }
        const orders = await Order.find({
            user: req.session.userId,
        }).sort({ createdAt: -1 });
        res.status(200).json({ orders });
    } catch (error) {
        console.error("Fetch orders error:", error);
        res.status(500).json({
            message: "Unable to fetch orders",
        });
    }
});

const PORT = 5000;

async function startServer() {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}

startServer();
