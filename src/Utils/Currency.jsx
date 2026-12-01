export const USD_TO_INR = 92;

export const formatPrice = (price, currency = "INR") => {
    const amount = currency === "USD" ? Number(price) * USD_TO_INR : Number(price);

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(amount);
};
