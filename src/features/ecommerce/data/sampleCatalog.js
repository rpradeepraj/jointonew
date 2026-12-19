// Sample rows, in exactly the same shape as the Google Sheet tabs.
// Shown only until a sheet is connected in config.js.

const P = ['id', 'name', 'gender', 'type', 'price', 'sale_price', 'sizes', 'colours', 'stock', 'images', 'description', 'featured', 'style'];
const APPAREL = 'S; M; L; XL';
const MEN_SHOES = '7; 8; 9; 10';
const WOMEN_SHOES = '4; 5; 6; 7';

export const SAMPLE_PRODUCTS = [P,
  ['men-sky-formal-shirt', 'Sky Formal Shirt', 'men', 'shirt', '1199', '899', APPAREL, 'Sky Blue; White; Lilac', '14', 'men-sky-formal-shirt.webp', 'A crisp full-sleeve shirt for office days. Sharp collar, easy to iron.', 'yes', 'plain'],
  ['men-white-classic-shirt', 'White Classic Shirt', 'men', 'shirt', '1099', '', APPAREL, 'White; Sky Blue; Black', '20', 'men-white-classic-shirt.webp', 'The one shirt that goes with everything, from interviews to weddings.', '', 'plain'],
  ['men-charcoal-check-shirt', 'Charcoal Check Shirt', 'men', 'shirt', '1499', '1199', APPAREL, 'Charcoal; Maroon; Navy', '9', 'men-charcoal-check-shirt.webp', 'Soft brushed check with two chest pockets. Wear it open over a tee.', 'yes', 'check'],
  ['men-floral-resort-shirt', 'Floral Resort Shirt', 'men', 'shirt', '1299', '', APPAREL, 'Pink; Navy; White', '4', 'men-floral-resort-shirt.webp', 'Light half-sleeve shirt in a bright floral print, made for holidays.', '', 'floral half sleeve'],
  ['women-navy-dot-shirt', 'Navy Dot Shirt', 'women', 'shirt', '1199', '949', APPAREL, 'Denim; Black; White', '11', 'women-navy-dot-shirt.webp', 'Soft cotton shirt with tiny dots and three-quarter sleeves.', 'yes', 'dots'],
  ['women-blush-shirt', 'Blush Shirt', 'women', 'shirt', '1299', '', APPAREL, 'Blush; White; Sky Blue', '8', 'women-blush-shirt.webp', 'Flowing shirt with a gathered front and full sleeves.', '', 'plain'],
  ['women-blue-stripe-shirt', 'Blue Stripe Long Shirt', 'women', 'shirt', '1599', '1279', APPAREL, 'Sky Blue; Pink; White', '6', 'women-blue-stripe-shirt.webp', 'Long striped shirt. Belt it, or leave it loose over jeans.', '', 'stripe'],
  ['women-red-vneck-blouse', 'Red V-Neck Blouse', 'women', 'shirt', '999', '', APPAREL, 'Red; Black; Emerald', '13', 'women-red-vneck-blouse.webp', 'Smooth V-neck blouse that dresses up plain trousers.', '', 'plain'],
  ['men-white-tee', 'White Everyday Tee', 'men', 'tshirt', '499', '399', APPAREL, 'White; Black; Grey', '30', 'men-white-tee.webp', 'Midweight cotton tee with a neat neckline that keeps its shape.', 'yes', 'plain'],
  ['men-navy-tee', 'Navy Crew Tee', 'men', 'tshirt', '549', '', APPAREL, 'Navy; White; Maroon', '18', 'men-navy-tee.webp', 'Slightly longer crew-neck tee with a curved hem.', '', 'plain'],
  ['men-black-tee', 'Black Fitted Tee', 'men', 'tshirt', '549', '449', APPAREL, 'Black; Navy; Olive', '3', 'men-black-tee.webp', 'Close-fitting tee with a little stretch.', '', 'plain'],
  ['men-forest-tee', 'Forest Green Tee', 'men', 'tshirt', '599', '', APPAREL, 'Forest; Sand; Black', '16', 'men-forest-tee.webp', 'Garment-washed cotton in a soft forest green.', '', 'plain'],
  ['women-white-oversized-tee', 'White Oversized Tee', 'women', 'tshirt', '699', '549', APPAREL, 'White; Black; Lilac', '22', 'women-white-oversized-tee.webp', 'Roomy, long tee with dropped shoulders.', 'yes', 'plain'],
  ['women-stripe-tee', 'Berry Stripe Tee', 'women', 'tshirt', '599', '', APPAREL, 'Berry; Navy; Black', '10', 'women-stripe-tee.webp', 'Short striped tee with a snug fit. Best with high-waist jeans.', '', 'stripe'],
  ['women-red-tee', 'Bright Red Tee', 'women', 'tshirt', '499', '', APPAREL, 'Red; White; Navy', '0', 'women-red-tee.webp', 'Clean red tee, light enough for summer.', '', 'plain'],
  ['women-sky-tee', 'Sky Melange Tee', 'women', 'tshirt', '549', '429', APPAREL, 'Sky Blue; Pink; Grey', '15', 'women-sky-tee.webp', 'Soft flecked cotton with short rolled sleeves.', '', 'plain'],
  ['men-white-sneakers', 'White Court Sneakers', 'men', 'shoes', '2499', '1999', MEN_SHOES, 'White; Black; Navy', '12', 'men-white-sneakers.webp', 'Low lace-up sneakers with a cushioned sole.', 'yes', 'sneaker'],
  ['men-brown-brogues', 'Brown Brogues', 'men', 'shoes', '3299', '', MEN_SHOES, 'Brown; Black; Tan', '7', 'men-brown-brogues.webp', 'Dress shoes with classic punched detailing.', '', 'formal'],
  ['men-chelsea-boots', 'Chelsea Boots', 'men', 'shoes', '3799', '2999', MEN_SHOES, 'Brown; Black', '5', 'men-chelsea-boots.webp', 'Pull-on ankle boots with stretch sides.', '', 'boot'],
  ['men-tan-loafers', 'Tan Loafers', 'men', 'shoes', '2799', '', MEN_SHOES, 'Tan; Black; Brown', '9', 'men-tan-loafers.webp', 'Polished slip-ons with a metal trim.', '', 'formal'],
  ['women-black-strappy-heels', 'Black Strappy Heels', 'women', 'shoes', '2299', '1799', WOMEN_SHOES, 'Black; Red; Tan', '8', 'women-black-strappy-heels.webp', 'Slim straps and a tall heel for evenings out.', 'yes', 'heel'],
  ['women-red-block-heels', 'Red Block Heels', 'women', 'shoes', '1999', '', WOMEN_SHOES, 'Red; Black; Blush', '6', 'women-red-block-heels.webp', 'A steady block heel with crossed straps.', '', 'heel'],
  ['women-black-ballet-flats', 'Black Ballet Flats', 'women', 'shoes', '1299', '999', WOMEN_SHOES, 'Black; Red; Sand', '17', 'women-black-ballet-flats.webp', 'Woven flats with a small bow. Light and easy to pack.', '', 'flat'],
  ['women-maroon-platforms', 'Maroon Platform Sandals', 'women', 'shoes', '1899', '', WOMEN_SHOES, 'Maroon; Black; Tan', '2', 'women-maroon-platforms.webp', 'Wide crossed straps on a chunky platform.', '', 'platform']
];

// items: product id @ dot position on the photo (left %, top %)
export const SAMPLE_LOOKS = [['id', 'name', 'photo', 'items'],
  ['weekend', 'Easy Weekend', 'look-weekend.webp', 'men-navy-tee@50,33; men-white-sneakers@47,88'],
  ['easy', 'Loose and Light', 'look-easy.webp', 'women-white-oversized-tee@60,32; women-black-strappy-heels@52,87'],
  ['street', 'City Walk', 'look-street.webp', 'men-white-classic-shirt@53,36; men-white-sneakers@37,92'],
  ['stripes', 'Stripe Study', 'look-stripes.webp', 'women-stripe-tee@56,34; women-black-ballet-flats@40,96'],
  ['evening', 'Evening Out', 'look-evening.webp', 'men-floral-resort-shirt@44,32; men-tan-loafers@48,93']
];

export const SAMPLE_COUPONS = [['code', 'discount', 'min_order', 'expiry'],
  ['WELCOME10', '10%', '999', ''],
  ['KVP200', '200', '2499', '']
];
