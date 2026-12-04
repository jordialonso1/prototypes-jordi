/* Registry of reusable screens. Each screen is a self-contained module in
   screens/<id>/ (index.html + screen.css + assets/), sharing screens/_base/
   (fonts, Pintxo tokens, small behaviours). To add a screen, create its
   folder and append an entry here. */

export interface LibraryScreen {
  id: string
  title: string
  /** Module page, relative to /screens-library/. */
  src: string
}

export const SCREENS: LibraryScreen[] = [
  { id: 'checkout', title: 'Checkout', src: './screens/checkout/index.html' },
  { id: 'home-page', title: 'Home page', src: './screens/home-page/index.html' },
  { id: 'food-wall', title: 'Food wall', src: './screens/food-wall/index.html' },
  { id: 'store-view', title: 'Store view', src: './screens/store-view/index.html' },
  { id: 'product-view', title: 'Product details page', src: './screens/product-view/index.html?id=42247726041' },
  { id: 'product-view-combos', title: 'Product details page (new from combos)', src: './screens/product-view-combos/index.html?id=42247726041&qty=1&miss=%5B%22%C2%BFQu%C3%A9%20probar%C3%A1s%20hoy%3F%22%2C%20%22Esto%20es%20la%20leche%22%5D&gone=%7B%22%C2%BFQu%C3%A9%20probar%C3%A1s%20hoy%3F%22%3A%20%22Pi%C3%B1a%22%2C%20%22Esto%20es%20la%20leche%22%3A%20%22Coco%22%7D&sel=%7B%22%C2%BFQu%C3%A9%20probar%C3%A1s%20hoy%3F%22%3A%20%5B%5D%2C%20%22Dame%20doble%22%3A%20%5B%22Extra%20Matcha%22%5D%2C%20%22Esto%20es%20la%20leche%22%3A%20%5B%5D%2C%20%22A%C3%B1ade%20extra%20protein%20foam%22%3A%20%5B%5D%2C%20%22A%C3%B1ade%20un%20house-made%20flavour%22%3A%20%5B%22Vainilla%22%5D%7D' },
  { id: 'otp', title: 'OTP', src: './screens/otp/index.html' },
  { id: 'cart', title: 'Cart', src: './screens/cart/index.html' },
]
