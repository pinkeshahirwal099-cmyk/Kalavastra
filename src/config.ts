import type { Category, StoreSettings } from './types';
import firebaseAppletConfig from '../firebase-applet-config.json';

/**
 * Simple starter owner credentials.
 * NOTE: This local gate is for quick getting-started access on the owner's phone.
 * For real production security, Firestore rules strictly require Firebase Google
 * Sign-In with the verified admin email below (ADMIN_EMAIL).
 */
export const OWNER = {
  name: 'Pinkesh',
  password: 'pinkeshdon99on',
};

export const ADMIN_EMAIL = 'pinkeshahirwal099@gmail.com';

// Single config object sourced from AI Studio provisioned firebase-applet-config.json
export const firebaseConfig = firebaseAppletConfig;

export const isFirebaseConfigured = Boolean(
  firebaseConfig &&
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.includes('YOUR_') &&
    !firebaseConfig.projectId.includes('YOUR_')
);

// Generated local boutique photography assets (saved in /src/assets/images)
export const HERO_INTRO_IMAGE = '/src/assets/images/intro_fashion_hero_1797693000013.jpg';
export const IMG_COTTON_SHIRT = '/src/assets/images/prod_cotton_shirt_1797693000109.jpg';
export const IMG_FESTIVE_KURTA = '/src/assets/images/prod_festive_kurta_1797693000883.jpg';
export const IMG_BANARASI_SAREE = '/src/assets/images/prod_banarasi_saree_1797693001497.jpg';
export const IMG_OVERSIZED_HOODIE = '/src/assets/images/prod_oversized_hoodie_1797693000982.jpg';
export const IMG_DENIM_JEANS = '/src/assets/images/prod_denim_jeans_1797693001251.jpg';

// Minimal editorial SVG artwork for the 6th seed item (Kids Cotton Tee) so zero external URLs fail
export const IMG_KIDS_TEE_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" fill="none">
      <rect width="600" height="800" fill="#EFEAE1"/>
      <rect x="44" y="44" width="512" height="712" stroke="#D8CEBC" stroke-width="2"/>
      <path d="M225 220 C248 258, 352 258, 375 220 L465 268 L428 362 L378 336 L378 580 L222 580 L222 336 L172 362 L135 268 Z" fill="#FFFFFF" stroke="#C5B69B" stroke-width="3"/>
      <path d="M242 226 C265 268, 335 268, 358 226" stroke="#B8893B" stroke-width="3" fill="none"/>
      <circle cx="300" cy="390" r="34" stroke="#B8893B" stroke-width="2" stroke-dasharray="4 4"/>
      <path d="M286 390 L314 390 M300 376 L300 404" stroke="#B8893B" stroke-width="2"/>
      <text x="300" y="655" text-anchor="middle" fill="#6F6555" font-family="Georgia, serif" font-size="22" letter-spacing="4">PURE COTTON</text>
      <text x="300" y="688" text-anchor="middle" fill="#8C806C" font-family="sans-serif" font-size="14" letter-spacing="3">KIDS COLLECTION</text>
    </svg>`
  );

export const DEFAULT_SETTINGS: StoreSettings = {
  brandName: 'Ogclothes by Pinkesh',
  brandNameHi: 'Ogclothes by Pinkesh',
  taglineEn: 'Style that speaks',
  taglineHi: 'आपका स्टाइल, आपकी पहचान',
  estLabelEn: 'NEW COLLECTION · ESTD 2026',
  estLabelHi: 'नया कलेक्शन · 2026',
  introImageUrl: HERO_INTRO_IMAGE,
  introVideoUrl: '',
  logoUrl: '',
  upiId: '8982138955@fam',
  shopPhone: '',
  whatsappNumber: '',
  shopAddress: 'Ujjain, Surasa',
  deliveryCharge: 49,
  freeDeliveryAbove: 999,
};

export const SEED_CATEGORIES: Array<Omit<Category, 'id'> & { id: string }> = [
  { id: 'cat-men', nameEn: 'Men', nameHi: 'पुरुष', order: 1 },
  { id: 'cat-women', nameEn: 'Women', nameHi: 'महिलाएँ', order: 2 },
  { id: 'cat-kids', nameEn: 'Kids', nameHi: 'बच्चे', order: 3 },
];

export interface SeedProductInput {
  id: string;
  nameEn: string;
  nameHi: string;
  descriptionEn: string;
  descriptionHi: string;
  price: number;
  oldPrice: number | null;
  categoryId: string;
  sizes: string[];
  stock: number;
  images: string[];
  active: boolean;
}

export const SEED_PRODUCTS: SeedProductInput[] = [
  {
    id: 'prod-cotton-shirt',
    nameEn: 'Ivory Handloom Linen Shirt',
    nameHi: 'आइवरी हैंडलूम लिनेन शर्ट',
    descriptionEn:
      'Breathable Indian handloom cotton-linen button-down tailored for all-day comfort. Features natural mother-of-pearl buttons and a clean classic collar.',
    descriptionHi:
      'पूरे दिन आराम के लिए बेहतरीन भारतीय हैंडलूम कॉटन-लिनेन शर्ट। क्लासिक कॉलर और खूबसूरत बटन के साथ, हर मौके के लिए उपयुक्त।',
    price: 1199,
    oldPrice: 1599,
    categoryId: 'cat-men',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 18,
    images: [IMG_COTTON_SHIRT],
    active: true,
  },
  {
    id: 'prod-festive-kurta',
    nameEn: 'Antique Gold Embroidered Kurta',
    nameHi: 'एंटीक गोल्ड कढ़ाई वाला कुर्ता',
    descriptionEn:
      'Refined silk-cotton blend festive kurta with delicate antique gold threadwork along the placket and collar. Ideal for weddings and celebrations.',
    descriptionHi:
      'शादी और त्योहारों के लिए सिल्क-कॉटन ब्लेंड का शानदार कुर्ता, जिस पर हल्की गोल्ड ज़री कढ़ाई की गई है।',
    price: 1699,
    oldPrice: 2299,
    categoryId: 'cat-men',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 14,
    images: [IMG_FESTIVE_KURTA],
    active: true,
  },
  {
    id: 'prod-banarasi-saree',
    nameEn: 'Crimson Banarasi Zari Saree',
    nameHi: 'मैरून बनारसी ज़री साड़ी',
    descriptionEn:
      'Timeless deep crimson silk saree woven with rich antique gold zari floral motifs and a wide heirloom border. Includes matching unstitched blouse piece.',
    descriptionHi:
      'खूबसूरत मैरून सिल्क बनारसी साड़ी, जिस पर पारंपरिक गोल्ड ज़री बॉर्डर है। मैचिंग ब्लाउज़ पीस साथ में शामिल है।',
    price: 2499,
    oldPrice: 3499,
    categoryId: 'cat-women',
    sizes: ['Free Size'],
    stock: 9,
    images: [IMG_BANARASI_SAREE],
    active: true,
  },
  {
    id: 'prod-oversized-hoodie',
    nameEn: 'Charcoal Heavy Cotton Hoodie',
    nameHi: 'चारकोल हेवी कॉटन हुडी',
    descriptionEn:
      '400 GSM brushed fleece unisex oversized hoodie in deep ink charcoal. Soft interior, durable double-stitched hood, and spacious kangaroo pocket.',
    descriptionHi:
      '400 GSM मुलायम ब्रश्ड कॉटन से बनी ओवरसाइज़्ड यूनिसेक्स हुडी। सर्दियों और कैज़ुअल लुक के लिए परफेक्ट।',
    price: 1499,
    oldPrice: 1899,
    categoryId: 'cat-men',
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 16,
    images: [IMG_OVERSIZED_HOODIE],
    active: true,
  },
  {
    id: 'prod-denim-jeans',
    nameEn: 'Indigo Straight-Fit Raw Denim',
    nameHi: 'इंडिगो स्ट्रेट-फिट डेनिम जींस',
    descriptionEn:
      'Tailored straight-fit jeans woven from sturdy dark indigo cotton denim with subtle antique brass hardware and comfortable mid-rise waist.',
    descriptionHi:
      'मज़बूत डार्क इंडिगो कॉटन डेनिम से बनी स्ट्रेट-फिट जींस। एंटीक ब्रास बटन और आरामदायक फिट के साथ रोज़ाना पहनने के लिए बढ़िया।',
    price: 1399,
    oldPrice: 1799,
    categoryId: 'cat-men',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 20,
    images: [IMG_DENIM_JEANS],
    active: true,
  },
  {
    id: 'prod-kids-tee',
    nameEn: 'Soft Pure Cotton Kids Tee',
    nameHi: 'सॉफ्ट प्योर कॉटन किड्स टी-शर्ट',
    descriptionEn:
      'Gentle 100% combed cotton everyday t-shirt crafted for kids. Skin-friendly dyes, breathable weave, and durable stitching for active play.',
    descriptionHi:
      'बच्चों की नाज़ुक त्वचा के लिए 100% मुलायम कॉटन टी-शर्ट। हल्की, हवादार और रोज़ पहनने के लिए मजबूत।',
    price: 499,
    oldPrice: 699,
    categoryId: 'cat-kids',
    sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y'],
    stock: 25,
    images: [IMG_KIDS_TEE_SVG],
    active: true,
  },
];

export const ADULT_SIZE_CHIPS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
export const KIDS_SIZE_CHIPS = ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y'];
export const ALL_SIZE_CHIPS = [...ADULT_SIZE_CHIPS, ...KIDS_SIZE_CHIPS];

export const STORAGE_KEYS = {
  lang: 'kalavastra_lang',
  cart: 'kalavastra_cart',
  profile: 'kalavastra_profile',
  lastOrder: 'kalavastra_last_order',
  ownerLoggedIn: 'ogclothes_owner_unlocked_v2',
  loginAttempts: 'kalavastra_login_attempts',
  loginLockedUntil: 'kalavastra_login_locked_until',
  introSeen: 'kalavastra_intro_seen',
  soundEnabled: 'kalavastra_sound_enabled',
};
