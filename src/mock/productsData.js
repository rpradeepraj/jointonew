export const DEFAULT_PRODUCTS = [
  {
    id: "pradeep-vegetables",
    title: "Vegetables Online Mart",
    subtitle: "On-demand Fresh Vegetable & Fruits Delivery SaaS",
    description: "FSSAI-certified ready-to-cook fresh cut vegetables and fruits delivered to Chennai doorsteps. Featuring RO water washed, AC room processed ingredients without preservatives. Seamless ordering via WhatsApp and customizable portions.",
    category: "E-commerce",
    pricing: "₹199 Min Order",
    link: "#",
    // Photos: Unsplash (free under the Unsplash License), stored locally in public/images/products.
    images: ["vegetables-1.jpg", "vegetables-2.jpg", "vegetables-3.jpg"].map(
      (f) => `${import.meta.env.BASE_URL}images/products/${f}`
    ),
    tags: ["React", "Google Sheets", "WhatsApp API", "Tamil / English", "Live location"],
    features: [
      "FSSAI Certified processing & safety",
      "Washed in RO purified water",
      "Processed in climate-controlled AC environment",
      "Completely preservative-free food prep"
    ],
    isFeatured: true
  }
];

export const GOOGLE_SHEET_CONFIG = {
  // Template sheet ID (can be customized by user)
  spreadsheetId: "",
  // Whether to default to sheet fetching
  enabled: false
};
