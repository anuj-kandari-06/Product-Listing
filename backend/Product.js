import mongoose, { disconnect } from "mongoose";

const counterSchema = new mongoose.Schema({
    _id: String,
    seq: {
        type: Number,
        default: 0
    }
});

const ProductCounter = mongoose.models.ProductCounter || mongoose.model("ProductCounter", counterSchema);

const productSchema = new mongoose.Schema(
    {
        productId: {
            type: String,
            unique: true,
            sparse: true,
            // immutable: true
        },
        dummyJsonId: {
            type: Number,
            unique: true,
            sparse: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        brand: {
            type: String,
            default: "",
        },
        price: {
            type: Number,
            required: true,
        },
        discountPercentage: {
            type: Number,
            default: 0,
        },
        category: {
            type: String,
            required: true,
        },
        stock: {
            type: Number,
            default: 0,
        },
        thumbnail: {
            type: String,
            default: "",
        },
        description: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

productSchema.pre("save", async function () {
    if (!this.productId) {
        const counter = await ProductCounter.findOneAndUpdate(
            { _id: "productId" },
            { $inc: { seq: 1 } },
            {
                returnDocument: "after",
                upsert: true
            }
        );
        this.productId = `PRD-${String(counter.seq).padStart(6, "0")}`;
    }
});

const Product = mongoose.model("Product", productSchema);
export { ProductCounter };
export default Product;