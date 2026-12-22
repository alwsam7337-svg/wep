/**
 * Storage Layer for Ali Ka Store (متجر علي كا)
 * Handles automatic persistence via localStorage, category management,
 * JSON export/import for files, and seamless zero-server offline capability.
 */

const STORAGE_KEYS = {
  PRODUCTS: 'naqaa_store_products_v3',
  CATEGORIES: 'naqaa_store_categories_v3',
  HIERARCHY: 'naqaa_store_hierarchy_v3',
  CART: 'naqaa_store_cart_v1',
  WISHLIST: 'naqaa_store_wishlist_v1',
  THEME: 'naqaa_store_theme_v1',
  ADMIN_AUTH: 'naqaa_store_admin_auth',
  ADMIN_PASSWORD: 'alika_store_admin_password_v1',
  SETTINGS: 'alika_store_settings_v1'
};

const StorageService = {
  _imageCache: {},

  /**
   * Helper to get cached dataUrl for a product code
   */
  getCachedImageData(code) {
    if (!code) return null;
    const clean = String(code).trim();
    if (this._imageCache[clean]) return this._imageCache[clean];
    try {
      const val = localStorage.getItem('naqaa_img_' + clean);
      if (val) {
        this._imageCache[clean] = val;
        return val;
      }
    } catch (e) {}
    return null;
  },

  /**
   * Save image data URL in memory, localStorage, and IndexedDB
   */
  saveCachedImageData(code, dataUrl) {
    if (!code || !dataUrl) return;
    const clean = String(code).trim();
    this._imageCache[clean] = dataUrl;
    try {
      localStorage.setItem('naqaa_img_' + clean, dataUrl);
    } catch (e) {
      // LocalStorage quota may be reached, safely proceed with IDB
    }
    this.saveToIDB('img_' + clean, dataUrl);
  },

  /**
   * Helper to get product image or fallback to unified "بدون صورة" placeholder
   */
  getProductImage(product) {
    if (!product) return window.NO_IMAGE_PLACEHOLDER || 'assets/no-image.svg';
    if (product.image && String(product.image).trim() !== '') {
      return product.image;
    }
    if (product.code) {
      const cached = this.getCachedImageData(product.code);
      if (cached) return cached;
    }
    return window.NO_IMAGE_PLACEHOLDER || 'assets/no-image.svg';
  },

  /**
   * Initialize local storage with default catalog if first time
   */
  async init() {
    // 1. Initialize from IndexedDB if available
    try {
      const idbProducts = await this.loadFromIDB('products');
      if (Array.isArray(idbProducts) && idbProducts.length > 0) {
        const local = this.getProducts();
        if (!local || local.length === 0 || idbProducts.length >= local.length) {
          try {
            localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(idbProducts));
          } catch (e) {
            // LocalStorage quota may be reached, data is safe in IndexedDB
          }
        }
      }
    } catch (e) {
      console.warn('IDB init check:', e);
    }

    if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
      const initialProducts = window.DEFAULT_PRODUCTS || [];
      this.saveProducts(initialProducts);
    }
    if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) {
      const initialCategories = window.DEFAULT_CATEGORIES || [
        "الكل",
        "أدوات مكتبية وقرطاسية",
        "أقلام وأدوات الكتابة والتصحيح",
        "دفاتر وأوراق ومطبوعات",
        "فنون ورسم وأشغال يدوية",
        "حقائب ومستلزمات مدرسية",
        "ألعاب وهوايات وتنمية مهارات",
        "حفلات وهدايا وتوزيعات",
        "كتب ومناهج وتعليم",
        "إلكترونيات ومعدات مكتبية"
      ];
      this.saveCategories(initialCategories);
    }
    if (!localStorage.getItem(STORAGE_KEYS.HIERARCHY)) {
      const initialHierarchy = window.DEFAULT_CATEGORIES_HIERARCHY || {};
      this.saveHierarchy(initialHierarchy);
    }

    // Attempt background sync from JSON database if running over HTTP
    this.syncFromJSONDatabase();
  },

  /**
   * IndexedDB High-Capacity Storage helpers
   */
  async initIDB() {
    if (typeof window === 'undefined' || !window.indexedDB) return null;
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open('AliKaStore_DB', 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('store_data')) {
            db.createObjectStore('store_data', { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  },

  async saveToIDB(key, value) {
    try {
      const db = await this.initIDB();
      if (!db) return false;
      return new Promise((resolve) => {
        const tx = db.transaction('store_data', 'readwrite');
        const st = tx.objectStore('store_data');
        st.put({ key, value });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  },

  async loadFromIDB(key) {
    try {
      const db = await this.initIDB();
      if (!db) return null;
      return new Promise((resolve) => {
        const tx = db.transaction('store_data', 'readonly');
        const st = tx.objectStore('store_data');
        const req = st.get(key);
        req.onsuccess = () => resolve(req.result ? req.result.value : null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  },

  /**
   * Sync from data/products.json and data/categories.json if served over HTTP
   */
  async syncFromJSONDatabase() {
    try {
      if (window.location.protocol.startsWith('http')) {
        const resp = await fetch('data/products.json');
        if (resp.ok) {
          const jsonProducts = await resp.json();
          if (Array.isArray(jsonProducts) && jsonProducts.length > 0) {
            const current = this.getProducts();
            // If local storage is empty or smaller than JSON database, update
            if (!current || current.length < jsonProducts.length) {
              this.saveProducts(jsonProducts);
            }
          }
        }
        const catResp = await fetch('data/categories.json');
        if (catResp.ok) {
          const catData = await catResp.json();
          if (catData.mainCategories) this.saveCategories(catData.mainCategories);
          if (catData.hierarchy) this.saveHierarchy(catData.hierarchy);
        }
      }
    } catch (e) {
      // Offline or file protocol, fallback to window.DEFAULT_PRODUCTS
    }
  },

  /**
   * Retrieve all products
   */
  getProducts() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (!data) return window.DEFAULT_PRODUCTS || [];
      return JSON.parse(data);
    } catch (e) {
      console.error('Error reading products from localStorage:', e);
      return window.DEFAULT_PRODUCTS || [];
    }
  },

  /**
   * Save entire products array (Dual Storage: LocalStorage + IndexedDB)
   */
  saveProducts(products) {
    // 1. Always persist to IndexedDB asynchronously (no 5MB quota limit)
    this.saveToIDB('products', products);

    // 2. Persist to LocalStorage for fast synchronous retrieval
    try {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    } catch (e) {
      console.warn('LocalStorage quota warning - data safely preserved in IndexedDB:', e);
    }

    // 3. Dispatch reactive update event to storefront and admin views
    window.dispatchEvent(new CustomEvent('store:productsUpdated', { detail: products }));
    return true;
  },

  /**
   * Find product by ID
   */
  getProductById(id) {
    const products = this.getProducts();
    return products.find(p => String(p.id) === String(id));
  },

  /**
   * Add or update a product
   */
  saveProduct(productData) {
    const products = this.getProducts();
    let isEdit = false;
    let savedProduct = null;

    const price = parseFloat(productData.price);
    const validPrice = !isNaN(price) && price >= 0 ? price : 0;
    const oldPrice = productData.oldPrice !== undefined && productData.oldPrice !== null && productData.oldPrice !== '' 
      ? parseFloat(productData.oldPrice) 
      : null;
    const stock = parseInt(productData.stock, 10);
    const validStock = !isNaN(stock) && stock >= 0 ? stock : 0;

    if (productData.id) {
      const index = products.findIndex(p => String(p.id) === String(productData.id));
      if (index !== -1) {
        // Edit existing product
        products[index] = {
          ...products[index],
          ...productData,
          price: validPrice,
          oldPrice: oldPrice,
          stock: validStock,
          image: productData.image !== undefined ? productData.image : (products[index].image || ''),
          imageFileName: productData.imageFileName || products[index].imageFileName || '',
          imageFormat: productData.imageFormat || (productData.image ? 'webp' : ''),
          imageSize: productData.imageSize || products[index].imageSize || '',
          updatedAt: new Date().toISOString()
        };
        savedProduct = products[index];
        isEdit = true;
      }
    }

    if (!isEdit) {
      // Add new product
      const newId = 'prod-' + Date.now();
      savedProduct = {
        id: newId,
        code: productData.code || ('00' + Math.floor(100000 + Math.random() * 900000)),
        name: productData.name ? productData.name.trim() : 'صنف جديد',
        category: productData.category ? productData.category.trim() : 'أدوات مكتبية وقرطاسية',
        mainCategory: productData.mainCategory || productData.category || 'أدوات مكتبية وقرطاسية',
        subCategory: productData.subCategory || 'أدوات ومستلزمات عامة',
        price: validPrice,
        oldPrice: oldPrice,
        rating: productData.rating || 5.0,
        reviewsCount: productData.reviewsCount || 1,
        image: productData.image || '',
        imageFileName: productData.imageFileName || '',
        imageFormat: productData.imageFormat || (productData.image ? 'webp' : ''),
        imageSize: productData.imageSize || '',
        description: productData.description ? productData.description.trim() : '',
        badge: productData.badge ? productData.badge.trim() : '',
        stock: validStock,
        createdAt: new Date().toISOString()
      };
      products.unshift(savedProduct);
    }

    // Ensure category exists in categories list
    if (savedProduct.category) {
      this.addCategory(savedProduct.category);
    }

    this.saveProducts(products);
    return { product: savedProduct, isEdit };
  },

  /**
   * Delete a product
   */
  deleteProduct(id) {
    const products = this.getProducts();
    const updated = products.filter(p => String(p.id) !== String(id));
    this.saveProducts(updated);
    return true;
  },

  /**
   * Retrieve categories
   */
  getCategories() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      let categories = data ? JSON.parse(data) : (window.DEFAULT_CATEGORIES || ["الكل"]);
      if (!categories.includes("الكل")) {
        categories.unshift("الكل");
      }
      return categories;
    } catch (e) {
      return window.DEFAULT_CATEGORIES || ["الكل"];
    }
  },

  /**
   * Save categories list
   */
  saveCategories(categories) {
    try {
      const unique = Array.from(new Set(categories.map(c => c.trim()).filter(Boolean)));
      if (!unique.includes("الكل")) unique.unshift("الكل");
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(unique));
      window.dispatchEvent(new CustomEvent('store:categoriesUpdated', { detail: unique }));
      return true;
    } catch (e) {
      console.error('Error saving categories:', e);
      return false;
    }
  },

  /**
   * Add a new category
   */
  addCategory(categoryName) {
    const name = categoryName.trim();
    if (!name) return false;
    const categories = this.getCategories();
    if (!categories.includes(name)) {
      categories.push(name);
      this.saveCategories(categories);
    }
    return true;
  },

  /**
   * Delete a category
   */
  deleteCategory(categoryName) {
    if (categoryName === "الكل") return false;
    const categories = this.getCategories().filter(c => c !== categoryName);
    this.saveCategories(categories);
    return true;
  },

  /**
   * Get Categories Hierarchy (Main Categories -> Subcategories)
   */
  getHierarchy() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.HIERARCHY);
      if (data) return JSON.parse(data);
      return window.DEFAULT_CATEGORIES_HIERARCHY || {};
    } catch (e) {
      return window.DEFAULT_CATEGORIES_HIERARCHY || {};
    }
  },

  /**
   * Save Categories Hierarchy
   */
  saveHierarchy(hierarchy) {
    try {
      localStorage.setItem(STORAGE_KEYS.HIERARCHY, JSON.stringify(hierarchy));
      window.dispatchEvent(new CustomEvent('store:hierarchyUpdated', { detail: hierarchy }));
      return true;
    } catch (e) {
      console.error('Error saving categories hierarchy:', e);
      return false;
    }
  },

  /**
   * Reset data to default catalog
   */
  resetToDefaults() {
    const defaultProducts = window.DEFAULT_PRODUCTS || [];
    const defaultCategories = window.DEFAULT_CATEGORIES || ["الكل"];
    this.saveProducts(defaultProducts);
    this.saveCategories(defaultCategories);
    return true;
  },

  /**
   * Export products as a JSON file download (for saving in project files)
   */
  exportProductsJSON() {
    const products = this.getProducts();
    const jsonString = JSON.stringify(products, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  },

  /**
   * Import products from JSON file
   */
  importProductsJSON(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const imported = JSON.parse(e.target.result);
          if (Array.isArray(imported)) {
            this.saveProducts(imported);
            // Re-sync categories
            const cats = new Set(this.getCategories());
            imported.forEach(p => {
              if (p.category) cats.add(p.category.trim());
            });
            this.saveCategories(Array.from(cats));
            resolve({ success: true, count: imported.length });
          } else {
            reject(new Error('الملف لا يحتوي على مصفوفة منتجات صحيحة'));
          }
        } catch (err) {
          reject(new Error('صيغة ملف JSON غير صالحة: ' + err.message));
        }
      };
      reader.onerror = () => reject(new Error('فشل قراءة الملف'));
      reader.readAsText(file);
    });
  },

  /**
   * Save directly to folder file using File System Access API if available
   */
  async saveViaFileSystemAPI() {
    if ('showSaveFilePicker' in window) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: 'products.json',
          types: [{
            description: 'JSON Files',
            accept: { 'application/json': ['.json'] }
          }]
        });
        const writable = await handle.createWritable();
        const content = JSON.stringify(this.getProducts(), null, 2);
        await writable.write(content);
        await writable.close();
        return { success: true };
      } catch (err) {
        if (err.name === 'AbortError') return { cancelled: true };
        throw err;
      }
    } else {
      // Fallback to normal download
      this.exportProductsJSON();
      return { fallback: true };
    }
  },

  /* Cart & Wishlist helpers */
  getCart() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CART)) || [];
    } catch {
      return [];
    }
  },

  saveCart(cart) {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    window.dispatchEvent(new CustomEvent('store:cartUpdated', { detail: cart }));
  },

  getWishlist() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.WISHLIST)) || [];
    } catch {
      return [];
    }
  },

  saveWishlist(wishlist) {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
    window.dispatchEvent(new CustomEvent('store:wishlistUpdated', { detail: wishlist }));
  },

  toggleWishlist(productId) {
    const list = this.getWishlist();
    const index = list.indexOf(productId);
    let added = false;
    if (index > -1) {
      list.splice(index, 1);
    } else {
      list.push(productId);
      added = true;
    }
    this.saveWishlist(list);
    return added;
  },

  /* Store Settings & Admin Password */
  getDefaultSettings() {
    return {
      storeName: 'متجر علي كا',
      whatsappNumber: '966500000000',
      supportPhone: '920000000',
      supportEmail: 'support@alika-store.com'
    };
  },

  getSettings() {
    const defaults = this.getDefaultSettings();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS));
      return saved ? { ...defaults, ...saved } : defaults;
    } catch {
      return defaults;
    }
  },

  saveSettings(settings) {
    const merged = { ...this.getDefaultSettings(), ...settings };
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent('store:settingsUpdated', { detail: merged }));
    return merged;
  },

  getAdminPassword() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ADMIN_PASSWORD);
      return saved && saved.trim() ? saved : '123456789';
    } catch {
      return '123456789';
    }
  },

  saveAdminPassword(newPassword) {
    if (!newPassword || !String(newPassword).trim()) return false;
    localStorage.setItem(STORAGE_KEYS.ADMIN_PASSWORD, String(newPassword).trim());
    return true;
  }
};

// Initialize right away
StorageService.init();
window.StorageService = StorageService;
