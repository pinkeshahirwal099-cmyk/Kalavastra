import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Lang } from './types';
import { STORAGE_KEYS } from './config';

const translations = {
  // General
  enterStore: { hi: 'स्टोर में जाएँ', en: 'Enter Store' },
  skip: { hi: 'छोड़ें', en: 'Skip' },
  search: { hi: 'कपड़े खोजें...', en: 'Search clothing...' },
  shopNow: { hi: 'अभी खरीदें', en: 'Shop Now' },
  all: { hi: 'सब', en: 'All' },
  sortNewest: { hi: 'नवीनतम', en: 'Newest' },
  sortPriceLow: { hi: 'कीमत: कम से ज़्यादा', en: 'Price: Low to High' },
  sortPriceHigh: { hi: 'कीमत: ज़्यादा से कम', en: 'Price: High to Low' },
  cart: { hi: 'कार्ट', en: 'Cart' },
  emptyCart: { hi: 'आपका कार्ट खाली है', en: 'Your cart is empty' },
  continueShopping: { hi: 'खरीदारी जारी रखें', en: 'Continue Shopping' },
  addToCart: { hi: 'कार्ट में जोड़ें', en: 'Add to Cart' },
  buyNow: { hi: 'अभी ऑर्डर करें', en: 'Buy Now' },
  addedToCart: { hi: 'कार्ट में जोड़ दिया गया', en: 'Added to cart' },
  outOfStock: { hi: 'स्टॉक खत्म', en: 'Out of Stock' },
  inStock: { hi: 'उपलब्ध', en: 'In Stock' },
  leftInStock: { hi: 'बचे हैं', en: 'left' },
  selectSize: { hi: 'साइज़ चुनें', en: 'Select Size' },
  pleaseSelectSize: { hi: 'कृपया पहले अपना साइज़ चुनें', en: 'Please select a size first' },
  quantity: { hi: 'मात्रा', en: 'Quantity' },
  subtotal: { hi: 'कुल सामान', en: 'Subtotal' },
  delivery: { hi: 'डिलीवरी चार्ज', en: 'Delivery' },
  free: { hi: 'मुफ़्त', en: 'Free' },
  freeDeliveryAboveNote: { hi: 'से ऊपर मुफ़्त डिलीवरी', en: 'free delivery above' },
  grandTotal: { hi: 'कुल भुगतान', en: 'Grand Total' },
  remove: { hi: 'हटाएँ', en: 'Remove' },
  close: { hi: 'बंद करें', en: 'Close' },
  back: { hi: 'वापस', en: 'Back' },
  noProductsFound: { hi: 'इस खोज के लिए कोई कपड़ा नहीं मिला', en: 'No matching clothing found' },
  resetFilters: { hi: 'फ़िल्टर हटाएँ', en: 'Reset Filters' },
  heroHeadline: { hi: 'हैंडलूम से मॉडर्न स्टाइल तक', en: 'Handloom warmth, modern tailoring' },
  heroSubline: {
    hi: 'आरामदायक फैब्रिक, साफ़ दाम, आसान UPI और कैश ऑन डिलीवरी के साथ।',
    en: 'Everyday Indian fashion with transparent pricing, instant UPI and Cash on Delivery.',
  },
  collectionHeading: { hi: 'हमारा कलेक्शन', en: 'Featured Collection' },
  cartIssueUnavailable: {
    hi: 'यह प्रोडक्ट अभी उपलब्ध नहीं है। कृपया इसे कार्ट से हटाएँ।',
    en: 'This product is no longer available. Please remove it from your cart.',
  },
  cartIssueStock: {
    hi: 'स्टॉक में केवल इतने पीस उपलब्ध हैं:',
    en: 'Only this many pieces available in stock:',
  },

  // Checkout & Profile
  checkout: { hi: 'चेकआउट', en: 'Checkout' },
  proceedCheckout: { hi: 'चेकआउट करें', en: 'Proceed to Checkout' },
  savedProfileUsed: { hi: 'आपका सहेजा हुआ पता भरा गया', en: 'Saved address loaded' },
  saveAddressLabel: { hi: 'अगली बार के लिए पता सेव रखें', en: 'Save address for faster checkout' },
  fullName: { hi: 'पूरा नाम', en: 'Full Name' },
  mobile: { hi: 'मोबाइल नंबर (10 अंक)', en: 'Mobile Number (10 digits)' },
  address: { hi: 'मकान नंबर / गली / मोहल्ला', en: 'House / Flat / Street' },
  areaLandmark: { hi: 'इलाका / लैंडमार्क (वैकल्पिक)', en: 'Area / Landmark (optional)' },
  city: { hi: 'शहर', en: 'City' },
  pincode: { hi: 'पिनकोड (6 अंक)', en: 'Pincode (6 digits)' },
  errName: { hi: 'कम से कम 3 अक्षरों का नाम लिखें', en: 'Enter at least 3 characters for name' },
  errPhone: { hi: 'सही 10 अंकों का मोबाइल नंबर लिखें (6-9 से शुरू)', en: 'Enter a valid 10-digit mobile number (starts 6-9)' },
  errAddress: { hi: 'कृपया पूरा पता लिखें', en: 'Please enter your delivery address' },
  errCity: { hi: 'कृपया शहर का नाम लिखें', en: 'Please enter your city' },
  errPincode: { hi: 'सही 6 अंकों का पिनकोड लिखें', en: 'Enter a valid 6-digit pincode' },
  errUtr: { hi: 'कृपया सही 12 अंकों का UPI Transaction ID (UTR) दर्ज करें', en: 'Enter a valid 12-digit UPI Transaction ID (UTR)' },
  paymentMethod: { hi: 'पेमेंट का तरीका चुनें', en: 'Payment Method' },
  payOnline: { hi: 'ऑनलाइन पेमेंट (UPI)', en: 'Pay Online (UPI)' },
  payOnlineSub: { hi: 'PhonePe, GPay, Paytm, QR से तुरंत भुगतान', en: 'Instant scan or pay via PhonePe, GPay, Paytm' },
  payCod: { hi: 'कैश ऑन डिलीवरी', en: 'Cash on Delivery' },
  payCodSub: { hi: 'सामान मिलने पर नकद पैसे दें', en: 'Pay cash when your parcel arrives' },
  payWithUpiApp: { hi: 'UPI ऐप से पेमेंट करें', en: 'Pay with UPI App' },
  upiAmountToPay: { hi: 'भुगतान राशि', en: 'Amount to Pay' },
  upiUtrLabel: { hi: 'UPI Transaction ID (UTR)', en: 'UPI Transaction ID (UTR)' },
  upiUtrHelper: {
    hi: 'पेमेंट करने के बाद अपने UPI ऐप की पेमेंट डिटेल से 12 अंकों का UTR नंबर यहाँ डालें।',
    en: 'Enter this after you pay. Find the 12-digit UTR in your UPI app payment details.',
  },
  cardPaymentNote: {
    hi: 'डेबिट/क्रेडिट कार्ड पेमेंट चालू करने के लिए मर्चेंट गेटवे (Razorpay/Cashfree) कुंजी जोड़नी होगी। अभी आप UPI या COD से तुरंत ऑर्डर कर सकते हैं।',
    en: 'Direct Debit/Credit card checkout requires a live merchant gateway (Razorpay/Cashfree). You can complete orders right now with UPI or COD.',
  },
  placeOrder: { hi: 'ऑर्डर पक्का करें', en: 'Place Order' },
  placingOrder: { hi: 'ऑर्डर सेव हो रहा है...', en: 'Placing order...' },
  orderPlaced: { hi: 'आपका ऑर्डर मिल गया है!', en: 'Order Placed Successfully!' },
  orderNumber: { hi: 'ऑर्डर नंबर', en: 'Order Number' },
  codSuccessNote: {
    hi: 'कृपया डिलीवरी के समय नकद राशि तैयार रखें। हम जल्द ही आपसे संपर्क करेंगे।',
    en: 'Please keep cash ready at delivery. We will confirm your dispatch shortly.',
  },
  onlineSuccessNote: {
    hi: 'हम आपका UPI पेमेंट सत्यापित करके जल्द ही ऑर्डर कन्फर्म करेंगे।',
    en: 'We will verify your UPI payment and confirm your order soon.',
  },
  copyOrderNumber: { hi: 'ऑर्डर नंबर कॉपी करें', en: 'Copy Order Number' },
  copied: { hi: 'कॉपी हो गया!', en: 'Copied!' },
  copyAddress: { hi: 'पता कॉपी करें', en: 'Copy Address' },
  stockShortError: {
    hi: 'माफ़ कीजिए, स्टॉक कम है:',
    en: 'Sorry, insufficient stock for:',
  },
  addressProfile: { hi: 'मेरा पता', en: 'Saved Address' },
  profileSaved: { hi: 'आपका पता सेव हो गया', en: 'Delivery address saved' },
  clearSavedAddress: { hi: 'पता हटाएँ', en: 'Clear Address' },

  // Tracking
  trackOrder: { hi: 'ऑर्डर ट्रैक करें', en: 'Track Order' },
  trackSubtitle: {
    hi: 'अपना ऑर्डर नंबर और ऑर्डर में दिया गया मोबाइल नंबर दर्ज करें।',
    en: 'Enter your order number and the mobile number used during checkout.',
  },
  useLastOrder: { hi: 'मेरा पिछला ऑर्डर भरें', en: 'Fill my last order' },
  findOrder: { hi: 'स्थिति देखें', en: 'Check Status' },
  orderNotFound: {
    hi: 'इस ऑर्डर नंबर और मोबाइल नंबर से कोई ऑर्डर नहीं मिला।',
    en: 'No order found matching this order number and mobile number.',
  },
  orderCancelledNote: {
    hi: 'यह ऑर्डर रद्द (Cancel) कर दिया गया है।',
    en: 'This order has been cancelled.',
  },

  // Status labels
  statusNew: { hi: 'नया ऑर्डर', en: 'New' },
  statusConfirmed: { hi: 'कन्फर्म', en: 'Confirmed' },
  statusShipped: { hi: 'भेजा गया', en: 'Shipped' },
  statusDelivered: { hi: 'डिलीवर हुआ', en: 'Delivered' },
  statusCancelled: { hi: 'रद्द', en: 'Cancelled' },
  paymentCodBadge: { hi: 'COD', en: 'COD' },
  paymentOnlineBadge: { hi: 'UPI ऑनलाइन', en: 'Paid Online' },
  paymentVerified: { hi: 'सत्यापित', en: 'Verified' },
  paymentPendingVerify: { hi: 'जाँच बाकी', en: 'Verify Pending' },

  // Footer
  ownerLogin: { hi: 'ओनर लॉगिन', en: 'Owner Login' },
  replayIntro: { hi: 'इंट्रो फिर देखें', en: 'Replay Intro' },
  whatsappUs: { hi: 'WhatsApp करें', en: 'WhatsApp Us' },
  callUs: { hi: 'कॉल करें', en: 'Call Us' },

  // Admin Login
  ownerName: { hi: 'ओनर नाम', en: 'Owner Name' },
  password: { hi: 'पासवर्ड', en: 'Password' },
  loginBtn: { hi: 'लॉगिन करें', en: 'Sign In' },
  backToShop: { hi: 'शॉप पर वापस जाएँ', en: 'Back to Shop' },
  wrongCredentials: {
    hi: 'नाम या पासवर्ड गलत है, कृपया फिर कोशिश करें',
    en: 'Wrong name or password, please try again',
  },
  loginLocked: {
    hi: 'बहुत ज़्यादा गलत कोशिशें। कृपया रुकें:',
    en: 'Too many wrong attempts. Please wait:',
  },
  googleAdminConnectTitle: {
    hi: 'लाइव डेटाबेस से जुड़ें',
    en: 'Connect Verified Admin Account',
  },
  googleAdminConnectDesc: {
    hi: 'ऑर्डर देखने, प्रोडक्ट बदलने और सेटिंग सेव करने के लिए अपने ओनर Google अकाउंट से साइन इन करें।',
    en: 'Sign in with your verified owner Google account to read private orders and manage products securely.',
  },
  googleSignInBtn: { hi: 'Google से जुड़ें', en: 'Sign in with Google' },
  googleConnected: { hi: 'Google एडमिन जुड़ा है', en: 'Google Admin Connected' },

  // Admin Dashboard
  welcomeOwner: { hi: 'स्वागत है, पिंकेश', en: 'Welcome, Pinkesh' },
  viewShop: { hi: 'शॉप देखें', en: 'View Shop' },
  logout: { hi: 'लॉगआउट', en: 'Logout' },
  orders: { hi: 'ऑर्डर', en: 'Orders' },
  products: { hi: 'प्रोडक्ट्स', en: 'Products' },
  categories: { hi: 'कैटेगरी', en: 'Categories' },
  settings: { hi: 'सेटिंग्स', en: 'Settings' },
  totalOrders: { hi: 'कुल ऑर्डर', en: 'Total Orders' },
  codOrders: { hi: 'COD ऑर्डर', en: 'COD Orders' },
  paidOrders: { hi: 'ऑनलाइन ऑर्डर', en: 'Online Paid' },
  newOrders: { hi: 'नए ऑर्डर (बाकी)', en: 'New Waiting' },
  totalSales: { hi: 'कुल बिक्री', en: 'Total Sales' },
  todayOrders: { hi: 'आज के ऑर्डर', en: 'Today Orders' },
  todaySales: { hi: 'आज की बिक्री', en: 'Today Sales' },
  soundOn: { hi: 'आवाज़ चालू', en: 'Sound On' },
  soundOff: { hi: 'आवाज़ बंद', en: 'Sound Off' },
  newOrderAlert: { hi: 'नया ऑर्डर आया!', en: 'New order received!' },
  exportCsv: { hi: 'CSV डाउनलोड', en: 'Export CSV' },
  filterAll: { hi: 'सब', en: 'All' },
  dateToday: { hi: 'आज', en: 'Today' },
  dateWeek: { hi: 'इस हफ्ते', en: 'This Week' },
  dateMonth: { hi: 'इस महीने', en: 'This Month' },
  searchOrders: { hi: 'नाम, नंबर या ऑर्डर ID खोजें', en: 'Search name, phone or order ID' },
  markVerified: { hi: 'पेमेंट सत्यापित करें', en: 'Mark Payment Verified' },
  paymentIsVerified: { hi: 'पेमेंट सत्यापित है', en: 'Payment Verified' },
  actionConfirm: { hi: 'कन्फर्म करें', en: 'Confirm' },
  actionShip: { hi: 'शिप करें', en: 'Ship' },
  actionDeliver: { hi: 'डिलीवर हुआ', en: 'Deliver' },
  actionCancel: { hi: 'रद्द करें', en: 'Cancel' },
  confirmCancelOrder: {
    hi: 'क्या आप इस ऑर्डर को रद्द करना चाहते हैं? स्टॉक वापस जोड़ दिया जाएगा।',
    en: 'Cancel this order? Product stock will be restored.',
  },
  confirmDeleteOrder: {
    hi: 'क्या आप इस ऑर्डर को हमेशा के लिए हटाना चाहते हैं?',
    en: 'Delete this order permanently?',
  },
  ownerNoteLabel: { hi: 'प्राइवेट नोट (केवल आपके लिए)', en: 'Owner Private Note' },
  saveNote: { hi: 'नोट सेव करें', en: 'Save Note' },
  printSlip: { hi: 'स्लिप प्रिंट', en: 'Print Slip' },
  noOrdersYet: { hi: 'अभी कोई ऑर्डर नहीं है', en: 'No orders match this filter yet' },

  // Products Admin
  addNewProduct: { hi: 'नया प्रोडक्ट जोड़ें', en: 'Add New Product' },
  editProduct: { hi: 'प्रोडक्ट बदलें', en: 'Edit Product' },
  seedSampleCatalog: { hi: '6 डेमो कपड़े जोड़ें', en: 'Add 6 Sample Products' },
  seedDone: { hi: 'डेमो कलेक्शन जुड़ गया', en: 'Sample catalog added' },
  nameEn: { hi: 'नाम (English)', en: 'Name (English)' },
  nameHi: { hi: 'नाम (हिंदी)', en: 'Name (Hindi)' },
  descEn: { hi: 'विवरण (English)', en: 'Description (English)' },
  descHi: { hi: 'विवरण (हिंदी)', en: 'Description (Hindi)' },
  priceLabel: { hi: 'बिक्री कीमत (₹)', en: 'Selling Price (₹)' },
  oldPriceLabel: { hi: 'पुरानी कीमत (MRP ₹)', en: 'Old Price / MRP (₹)' },
  categoryLabel: { hi: 'कैटेगरी', en: 'Category' },
  sizesLabel: { hi: 'उपलब्ध साइज़', en: 'Available Sizes' },
  addCustomSize: { hi: 'कस्टम साइज़ जोड़ें', en: 'Add custom size' },
  stockLabel: { hi: 'स्टॉक मात्रा', en: 'Stock Quantity' },
  imagesLabel: { hi: 'फ़ोटो (अधिकतम 5)', en: 'Photos (max 5)' },
  uploadFromGallery: { hi: 'गैलरी / कैमरा से चुनें', en: 'Choose from gallery / camera' },
  pasteImageUrl: { hi: 'इमेज लिंक पेस्ट करें', en: 'Paste image URL' },
  addUrl: { hi: 'जोड़ें', en: 'Add' },
  makeFirst: { hi: 'मुख्य फ़ोटो बनाएँ', en: 'Make primary' },
  activeLabel: { hi: 'ग्राहकों को दिखे (Active)', en: 'Visible to customers (Active)' },
  hiddenLabel: { hi: 'छुपा हुआ', en: 'Hidden' },
  save: { hi: 'सेव करें', en: 'Save' },
  saving: { hi: 'सेव हो रहा है...', en: 'Saving...' },
  cancel: { hi: 'रद्द करें', en: 'Cancel' },
  delete: { hi: 'हटाएँ', en: 'Delete' },
  edit: { hi: 'बदलें', en: 'Edit' },
  confirmDelete: {
    hi: 'क्या आप इस प्रोडक्ट को हटाना चाहते हैं? इसे वापस नहीं लाया जा सकता।',
    en: 'Delete this product? This cannot be undone.',
  },
  confirmMarkOutOfStock: {
    hi: 'क्या आप इस प्रोडक्ट का स्टॉक 0 करना चाहते हैं?',
    en: 'Set stock to 0 for this product?',
  },
  markOutOfStock: { hi: 'आउट ऑफ स्टॉक करें', en: 'Out of Stock' },
  markInStock: { hi: 'इन स्टॉक करें', en: 'Mark In Stock' },
  productMarkedOutOfStock: { hi: 'प्रोडक्ट आउट ऑफ स्टॉक हो गया', en: 'Marked as Out of Stock' },
  productRestocked: { hi: 'प्रोडक्ट फिर से उपलब्ध हो गया (+10 स्टॉक)', en: 'Marked In Stock (+10)' },
  deleteProduct: { hi: 'प्रोडक्ट हटाएँ', en: 'Delete Product' },
  productSaved: { hi: 'प्रोडक्ट सेव हो गया', en: 'Product saved' },
  productDeleted: { hi: 'प्रोडक्ट हटा दिया गया', en: 'Product deleted' },

  // Categories Admin
  addCategory: { hi: 'नई कैटेगरी जोड़ें', en: 'Add Category' },
  categoryBlockedDelete: {
    hi: 'इस कैटेगरी में प्रोडक्ट्स हैं। पहले उन्हें दूसरी कैटेगरी में ले जाएँ।',
    en: 'This category still has products. Move those products first.',
  },

  // Settings Admin
  brandNameLabel: { hi: 'ब्रांड नाम (English)', en: 'Brand Name (English)' },
  brandNameHiLabel: { hi: 'ब्रांड नाम (हिंदी)', en: 'Brand Name (Hindi)' },
  taglineEnLabel: { hi: 'टैगलाइन (English)', en: 'Tagline (English)' },
  taglineHiLabel: { hi: 'टैगलाइन (हिंदी)', en: 'Tagline (Hindi)' },
  introImageLabel: { hi: 'इंट्रो बैकग्राउंड फ़ोटो', en: 'Intro Background Image' },
  introVideoLabel: { hi: 'इंट्रो वीडियो लिंक (वैकल्पिक)', en: 'Intro Video URL (optional)' },
  logoLabel: { hi: 'दुकान का लोगो लिंक या अपलोड', en: 'Shop Logo URL or upload' },
  upiIdLabel: { hi: 'UPI ID (जैसे shop@upi)', en: 'UPI ID (e.g. shop@upi)' },
  shopPhoneLabel: { hi: 'दुकान का फोन नंबर', en: 'Shop Phone Number' },
  whatsappLabel: { hi: 'WhatsApp नंबर (91 सहित)', en: 'WhatsApp Number (with 91)' },
  shopAddressLabel: { hi: 'दुकान का पता', en: 'Shop Address' },
  deliveryChargeLabel: { hi: 'डिलीवरी चार्ज (₹)', en: 'Delivery Charge (₹)' },
  freeDeliveryAboveLabel: { hi: 'कितने ₹ के ऊपर मुफ़्त डिलीवरी?', en: 'Free Delivery Above (₹)' },
  previewIntro: { hi: 'इंट्रो देखें', en: 'Preview Intro' },
  settingsSaved: { hi: 'सेटिंग्स सेव हो गईं', en: 'Settings saved' },
  errUpiId: { hi: 'सही UPI ID डालें (उदाहरण: name@okicici)', en: 'Enter a valid UPI ID (e.g. name@okicici)' },
  passwordChangeNote: {
    hi: 'सुरक्षा नोट: ओनर लॉगिन पासवर्ड src/config.ts में OWNER ऑब्जेक्ट में रखा गया है। लाइव डेटाबेस सुरक्षा के लिए Google साइन-इन अनिवार्य है।',
    en: 'Security note: the quick-login password lives in src/config.ts under OWNER. Verified Google Sign-In protects live Firestore writes.',
  },
  errGeneric: { hi: 'कुछ गड़बड़ हो गई। कृपया फिर कोशिश करें।', en: 'Something went wrong. Please try again.' },
  setupMissingTitle: { hi: 'Firebase सेटअप पूरा नहीं हुआ', en: 'Firebase Setup Required' },
  setupMissingBody: {
    hi: 'कृपया firebase-applet-config.json में सही Firebase कुंजियाँ डालें।',
    en: 'Please configure valid Firebase keys in firebase-applet-config.json.',
  },
} as const;

export type TranslationKey = keyof typeof translations;

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: TranslationKey) => string;
  pick: (en?: string, hi?: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.lang);
      return saved === 'en' || saved === 'hi' ? saved : 'hi';
    } catch {
      return 'hi';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  const setLang = (next: Lang) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'hi' ? 'en' : 'hi'));

  const t = (key: TranslationKey): string => translations[key][lang];

  const pick = (en?: string, hi?: string): string => {
    const cleanEn = (en || '').trim();
    const cleanHi = (hi || '').trim();
    if (lang === 'hi') return cleanHi || cleanEn;
    return cleanEn || cleanHi;
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, t, pick }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within LanguageProvider');
  }
  return ctx;
}
