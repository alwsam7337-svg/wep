/**
 * Ali Ka Store (متجر علي كا) - Storefront Application Logic
 * Pure Vanilla JavaScript - Ultra-Fast Zero-Server Architecture
 */

document.addEventListener('DOMContentLoaded', () => {
  // Application State
  const state = {
    products: [],
    categories: [],
    hierarchy: {},
    selectedCategory: 'الكل',
    selectedSubCategory: 'الكل',
    searchQuery: '',
    sortBy: 'default',
    currentPage: 1,
    pageSize: 36, // Smooth responsive grid
    cart: StorageService.getCart(),
    wishlist: StorageService.getWishlist(),
    theme: localStorage.getItem('naqaa_store_theme_v1') || 'light'
  };

  // DOM Elements
  const productsGrid = document.getElementById('products-grid');
  const categoriesList = document.getElementById('categories-list');
  const subcategoriesPanel = document.getElementById('subcategories-panel');
  const subcategoriesList = document.getElementById('subcategories-list');
  const subcatParentName = document.getElementById('subcat-parent-name');
  const paginationContainer = document.getElementById('pagination-container');
  const catStatsBadge = document.getElementById('cat-stats-badge');

  const searchInput = document.getElementById('search-input');
  const searchClearBtn = document.getElementById('search-clear-btn');
  const sortSelect = document.getElementById('sort-select');
  const productsCountEl = document.getElementById('products-count');
  
  // Theme toggle
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  
  // Sidebar Drawer (Options & Categories Accordion - Right Side)
  const sidebarMenuBtn = document.getElementById('sidebar-menu-btn');
  const sidebarDrawerOverlay = document.getElementById('sidebar-drawer-overlay');
  const sidebarCloseBtn = document.getElementById('sidebar-close-btn');
  const sidebarAccordion = document.getElementById('sidebar-accordion');
  const sidebarAllBtn = document.getElementById('sidebar-all-btn');
  const sidebarWishlistBtn = document.getElementById('sidebar-wishlist-btn');
  const sidebarTotalCount = document.getElementById('sidebar-total-count');
  const sidebarWishlistCount = document.getElementById('sidebar-wishlist-count');
  const sidebarStatProds = document.getElementById('sidebar-stat-prods');
  const sidebarWhatsappContact = document.getElementById('sidebar-whatsapp-contact');
  const sidebarAdminBtn = document.getElementById('sidebar-admin-btn');

  // Cart elements
  const cartToggleBtn = document.getElementById('cart-toggle-btn');
  const cartDrawerOverlay = document.getElementById('cart-drawer-overlay');
  const cartCloseBtn = document.getElementById('cart-close-btn');
  const cartItemsList = document.getElementById('cart-items-list');
  const cartBadgeCount = document.getElementById('cart-badge-count');
  const cartSubtotalEl = document.getElementById('cart-subtotal');
  const cartTotalEl = document.getElementById('cart-total');
  const cartEmptyState = document.getElementById('cart-empty-state');
  const cartFooter = document.getElementById('cart-footer');
  const whatsappOrderBtn = document.getElementById('whatsapp-order-btn');
  const cartPiecesCount = document.getElementById('cart-pieces-count');
  const cartBadgePill = document.getElementById('cart-badge-pill');
  const cartPriceStatusHint = document.getElementById('cart-price-status-hint');

  // Wishlist elements
  const wishlistToggleBtn = document.getElementById('wishlist-toggle-btn');
  const wishlistBadgeCount = document.getElementById('wishlist-badge-count');

  // Quick View Modal
  const qvModalOverlay = document.getElementById('quickview-modal-overlay');
  const qvModalClose = document.getElementById('quickview-modal-close');
  const qvContent = document.getElementById('quickview-modal-content');

  // Toast container
  const toastContainer = document.getElementById('toast-container');

  /**
   * Initialize Storefront
   */
  function init() {
    applyTheme(state.theme);
    applyStoreSettings();
    loadStoreData();
    bindEvents();
    renderCategories();
    renderSubcategories();
    renderProducts();
    renderSidebarAccordion();
    updateSidebarCounts();
    updateCartUI();
    updateWishlistBadge();
  }

  function applyStoreSettings(settings) {
    const s = settings || StorageService.getSettings();
    const phoneEl = document.getElementById('footer-support-phone');
    const emailEl = document.getElementById('footer-support-email');
    if (phoneEl) phoneEl.textContent = s.supportPhone || '920000000';
    if (emailEl) emailEl.textContent = s.supportEmail || 'support@alika-store.com';
  }

  /**
   * Load products, categories, and hierarchy from storage service
   */
  function loadStoreData() {
    state.products = StorageService.getProducts();
    state.categories = StorageService.getCategories();
    state.hierarchy = StorageService.getHierarchy();

    if (catStatsBadge) {
      catStatsBadge.innerHTML = `إجمالي الأصناف: <strong>${state.products.length.toLocaleString()}</strong> صنف`;
    }
  }

  /**
   * Theme switcher
   */
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('naqaa_store_theme_v1', theme);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('title', theme === 'dark' ? 'التحويل للوضع الفاتح' : 'التحويل للوضع الليلي');
    }
  }

  function toggleTheme() {
    const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    showToast(nextTheme === 'dark' ? 'تم تفعيل الوضع الليلي 🌙' : 'تم تفعيل الوضع الفاتح ☀️', 'info');
  }

  /**
   * Toast notification helper
   */
  window.showToast = function(message, type = 'info') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconSvg = '';
    if (type === 'success') {
      iconSvg = `<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path></svg>`;
    } else if (type === 'error') {
      iconSvg = `<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    } else {
      iconSvg = `<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    toast.innerHTML = `
      <div style="color: ${type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : 'var(--primary)'}">${iconSvg}</div>
      <div style="flex:1;">${message}</div>
    `;

    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  };

  /**
   * Product image error fallback handler
   */
  window.handleProductImageError = function(imgEl, productCode) {
    if (!imgEl) return;
    if (productCode && window.StorageService) {
      const cached = window.StorageService.getCachedImageData(productCode);
      if (cached && imgEl.src !== cached) {
        imgEl.src = cached;
        return;
      }
    }
    imgEl.src = 'assets/no-image.svg';
  };

  // Clean SVG Icons for Main Categories
  const DEFAULT_CAT_SVG = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>';
  const CATEGORY_ICONS = {
    'الكل': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>',
    'أقلام وأدوات الكتابة والتصحيح': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>',
    'أدوات مكتبية وقرطاسية': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/></svg>',
    'دفاتر وأوراق ومطبوعات': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>',
    'فنون ورسم وأشغال يدوية': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"/></svg>',
    'حفلات وهدايا وتوزيعات': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/></svg>',
    'ألعاب وهوايات وتنمية مهارات': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"/></svg>',
    'إلكترونيات ومعدات مكتبية': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>',
    'حقائب ومستلزمات مدرسية': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>',
    'كتب ومناهج وتعليم': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>',
    'المفضلة': '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>'
  };

  /**
   * Render Main Category Tabs (Redesigned with Icons & Badges)
   */
  function renderCategories() {
    if (!categoriesList) return;
    categoriesList.innerHTML = '';

    state.categories.forEach(category => {
      let count = 0;
      if (category === 'الكل') {
        count = state.products.length;
      } else {
        count = state.products.filter(p => p.mainCategory === category || p.category === category).length;
      }

      const icon = CATEGORY_ICONS[category] || DEFAULT_CAT_SVG;
      const btn = document.createElement('button');
      btn.className = `category-pill ${state.selectedCategory === category ? 'active' : ''}`;
      btn.innerHTML = `
        <span class="pill-icon">${icon}</span>
        <span class="pill-name">${category}</span>
        <span class="pill-count">${count.toLocaleString()}</span>
      `;

      btn.addEventListener('click', () => {
        state.selectedCategory = category;
        state.selectedSubCategory = 'الكل';
        state.currentPage = 1;
        renderCategories();
        renderSubcategories();
        renderProducts();
      });

      categoriesList.appendChild(btn);
    });
  }

  /**
   * Render Subcategories Panel (Redesigned Modern Ribbon)
   */
  function renderSubcategories() {
    if (!subcategoriesPanel || !subcategoriesList) return;

    if (state.selectedCategory === 'المفضلة') {
      subcategoriesPanel.style.display = 'none';
      return;
    }

    let subcategories = {};
    if (state.selectedCategory === 'الكل') {
      // Gather all subcategories across the entire store
      state.products.forEach(p => {
        if (p.subCategory) {
          subcategories[p.subCategory] = (subcategories[p.subCategory] || 0) + 1;
        }
      });
      if (subcatParentName) subcatParentName.textContent = 'كل الأقسام الرئيسية';
    } else {
      // Specific main category subcategories
      const mainCat = state.selectedCategory;
      if (state.hierarchy && state.hierarchy[mainCat] && state.hierarchy[mainCat].subcategories) {
        subcategories = state.hierarchy[mainCat].subcategories;
      } else {
        state.products
          .filter(p => p.mainCategory === mainCat || p.category === mainCat)
          .forEach(p => {
            if (p.subCategory) {
              subcategories[p.subCategory] = (subcategories[p.subCategory] || 0) + 1;
            }
          });
      }
      if (subcatParentName) subcatParentName.textContent = mainCat;
    }

    const subKeys = Object.keys(subcategories);
    if (subKeys.length === 0) {
      subcategoriesPanel.style.display = 'none';
      return;
    }

    subcategoriesPanel.style.display = 'block';
    subcategoriesList.innerHTML = '';

    // "All Subcategories" chip
    const totalInSelectedMain = state.selectedCategory === 'الكل' 
      ? state.products.length 
      : state.products.filter(p => p.mainCategory === state.selectedCategory || p.category === state.selectedCategory).length;

    const allChip = document.createElement('button');
    allChip.className = `subcategory-chip ${state.selectedSubCategory === 'الكل' ? 'active' : ''}`;
    allChip.innerHTML = `
      <span>كل الأصناف</span>
      <span class="chip-count">${totalInSelectedMain.toLocaleString()}</span>
    `;
    allChip.addEventListener('click', () => {
      state.selectedSubCategory = 'الكل';
      state.currentPage = 1;
      renderSubcategories();
      renderProducts();
    });
    subcategoriesList.appendChild(allChip);

    // Each subcategory chip
    subKeys.forEach(sub => {
      const count = subcategories[sub] || 0;
      const chip = document.createElement('button');
      chip.className = `subcategory-chip ${state.selectedSubCategory === sub ? 'active' : ''}`;
      chip.innerHTML = `
        <span>• ${sub}</span>
        <span class="chip-count">${count.toLocaleString()}</span>
      `;
      chip.addEventListener('click', () => {
        state.selectedSubCategory = sub;
        state.currentPage = 1;
        renderSubcategories();
        renderProducts();
      });
      subcategoriesList.appendChild(chip);
    });
  }

  /**
   * Filter and Sort Products
   */
  function getFilteredProducts() {
    let result = [...state.products];

    // Filter by Wishlist
    if (state.selectedCategory === 'المفضلة') {
      result = result.filter(p => state.wishlist.includes(p.id));
    } else {
      // Filter by Main Category
      if (state.selectedCategory && state.selectedCategory !== 'الكل') {
        result = result.filter(p => p.mainCategory === state.selectedCategory || p.category === state.selectedCategory);
      }
      // Filter by Subcategory
      if (state.selectedSubCategory && state.selectedSubCategory !== 'الكل') {
        result = result.filter(p => p.subCategory === state.selectedSubCategory);
      }
    }

    // Filter by Search Query
    if (state.searchQuery.trim()) {
      const q = state.searchQuery.toLowerCase().trim();
      result = result.filter(p => 
        p.name.toLowerCase().includes(q) || 
        (p.code && String(p.code).toLowerCase().includes(q)) ||
        (p.subCategory && p.subCategory.toLowerCase().includes(q)) ||
        (p.mainCategory && p.mainCategory.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    }

    // Sort Products
    switch (state.sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        break;
      default:
        break;
    }

    return result;
  }

  /**
   * Render Products Grid with Pagination / Load More
   */
  function renderProducts() {
    if (!productsGrid) return;
    const filtered = getFilteredProducts();

    if (productsCountEl) {
      productsCountEl.textContent = `${filtered.length.toLocaleString()} صنف`;
    }

    if (filtered.length === 0) {
      productsGrid.innerHTML = `
        <div class="empty-state">
          <svg fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"></path>
          </svg>
          <h3>لم نجد أي أصناف تطابق اختيارك!</h3>
          <p>جرب البحث بكلمات أخرى أو اختر قسماً فرعياً أو رئيسياً آخر.</p>
          <button class="btn-primary" id="btn-reset-filter" style="margin: 0 auto;">عرض كل الأصناف</button>
        </div>
      `;
      if (paginationContainer) paginationContainer.innerHTML = '';

      const resetBtn = document.getElementById('btn-reset-filter');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.selectedCategory = 'الكل';
          state.selectedSubCategory = 'الكل';
          state.searchQuery = '';
          state.currentPage = 1;
          if (searchInput) searchInput.value = '';
          if (searchClearBtn) searchClearBtn.style.display = 'none';
          renderCategories();
          renderSubcategories();
          renderProducts();
        });
      }
      return;
    }

    // Slice to current page size
    const totalToDisplay = state.currentPage * state.pageSize;
    const displayed = filtered.slice(0, totalToDisplay);

    productsGrid.innerHTML = '';
    displayed.forEach(product => {
      const card = createProductCard(product);
      productsGrid.appendChild(card);
    });

    renderPagination(filtered.length, displayed.length);
  }

  /**
   * Render Pagination / Load More buttons
   */
  function renderPagination(totalCount, displayedCount) {
    if (!paginationContainer) return;
    paginationContainer.innerHTML = '';

    if (totalCount <= state.pageSize) {
      paginationContainer.innerHTML = `
        <div class="pagination-info">
          تم عرض جميع النتائج (${totalCount.toLocaleString()} صنف)
        </div>
      `;
      return;
    }

    const remaining = totalCount - displayedCount;

    if (remaining > 0) {
      paginationContainer.innerHTML = `
        <div class="pagination-info">
          يتم عرض <strong>${displayedCount.toLocaleString()}</strong> من أصل <strong>${totalCount.toLocaleString()}</strong> صنف في المخزون
        </div>
        <div class="pagination-actions">
          <button class="btn-load-more" id="btn-load-more">
            <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>
            </svg>
            عرض المزيد من الأصناف (المتبقي: ${remaining.toLocaleString()})
          </button>
          <button class="btn-show-all" id="btn-show-all">عرض الكل (${totalCount.toLocaleString()})</button>
        </div>
      `;

      const loadMoreBtn = document.getElementById('btn-load-more');
      if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', () => {
          state.currentPage++;
          renderProducts();
        });
      }

      const showAllBtn = document.getElementById('btn-show-all');
      if (showAllBtn) {
        showAllBtn.addEventListener('click', () => {
          state.currentPage = Math.ceil(totalCount / state.pageSize);
          renderProducts();
        });
      }
    } else {
      paginationContainer.innerHTML = `
        <div class="pagination-info" style="color: var(--success); font-weight: 600;">
          ✓ تم عرض كافة الأصناف المتوفرة بالكامل (${totalCount.toLocaleString()} صنف)
        </div>
      `;
    }
  }

  /**
   * Create Product Card Element
   */
  function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.setAttribute('data-id', product.id);

    const isWishlisted = state.wishlist.includes(product.id);
    const hasDiscount = product.oldPrice && product.oldPrice > product.price;
    const discountPercent = hasDiscount 
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100) 
      : 0;

    let badgeHtml = '';
    if (product.badge) {
      const isSale = product.badge.includes('خصم') || product.badge.includes('عرض');
      const isNew = product.badge.includes('جديد');
      badgeHtml += `<span class="badge-tag ${isSale ? 'sale' : isNew ? 'new' : ''}">${product.badge}</span>`;
    }
    if (hasDiscount) {
      badgeHtml += `<span class="discount-tag">-${discountPercent}%</span>`;
    }

    const imgSrc = StorageService.getProductImage(product);
    const isPriceZero = !product.price || Number(product.price) === 0;
    const isStockZero = !product.stock || Number(product.stock) === 0;

    let priceHtml = '';
    if (isPriceZero) {
      priceHtml = `
        <div class="price-current is-zero">
          <span class="price-zero-val">0 ${window.RIYAL_SVG}</span>
          <span class="price-notice-pill">السعر يحدد عند الطلب</span>
        </div>
      `;
    } else {
      priceHtml = `
        <div class="price-current">${product.price} ${window.RIYAL_SVG}</div>
        ${hasDiscount ? `<div class="price-old">${product.oldPrice} ${window.RIYAL_SVG}</div>` : ''}
      `;
    }

    const stockHtml = isStockZero
      ? `<div class="product-stock-tag is-zero"><span class="stock-dot"></span>الكمية: 0 (بانتظار التحديث)</div>`
      : `<div class="product-stock-tag in-stock"><span class="stock-dot"></span>متوفر في المخزون (${product.stock} حبة)</div>`;

    card.innerHTML = `
      <div class="product-image-box" data-action="quickview">
        <img src="${imgSrc}" alt="${product.name}" loading="lazy" onerror="window.handleProductImageError ? window.handleProductImageError(this, '${product.code || product.id}') : (this.src='assets/no-image.svg')">
        <div class="card-badges">${badgeHtml}</div>
        <button class="card-wishlist-btn ${isWishlisted ? 'active' : ''}" title="إضافة للمفضلة" data-action="wishlist">
          <svg width="18" height="18" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
          </svg>
        </button>
        <button class="quick-view-btn" data-action="quickview">
          <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
          معاينة وتفاصيل
        </button>
      </div>
      <div class="product-content">
        <div class="product-meta-header">
          <span class="product-subcat-badge" title="${product.subCategory || product.category}">${product.subCategory || product.category}</span>
          <span class="product-code-pill" title="رقم الصنف">${product.code || product.id}</span>
        </div>
        <h3 class="product-title" data-action="quickview" title="${product.name}">${product.name}</h3>
        <div class="product-rating">
          <span class="stars">⭐⭐⭐⭐⭐</span>
          <span class="rating-num">${product.rating || 5.0}</span>
          <span class="reviews-count">(${product.reviewsCount || 0})</span>
        </div>
        ${stockHtml}
        <div class="product-card-footer">
          <div class="product-prices">
            ${priceHtml}
          </div>
          <button class="btn-add-cart" data-action="add-cart" title="إضافة للسلة">
            <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path>
            </svg>
            أضف للسلة
          </button>
        </div>
      </div>
    `;

    // Bind card action buttons
    card.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;
      const action = actionBtn.getAttribute('data-action');

      if (action === 'wishlist') {
        e.stopPropagation();
        toggleWishlist(product.id, actionBtn);
      } else if (action === 'quickview') {
        e.stopPropagation();
        openQuickView(product);
      } else if (action === 'add-cart') {
        e.stopPropagation();
        addToCart(product, 1, actionBtn);
      }
    });

    return card;
  }

  /**
   * Wishlist logic
   */
  function toggleWishlist(productId, btnEl) {
    const isAdded = StorageService.toggleWishlist(productId);
    state.wishlist = StorageService.getWishlist();
    if (btnEl) {
      btnEl.classList.toggle('active', isAdded);
      const svg = btnEl.querySelector('svg');
      if (svg) svg.setAttribute('fill', isAdded ? 'currentColor' : 'none');
    }
    updateWishlistBadge();
    showToast(isAdded ? 'تمت إضافة الصنف للمفضلة ❤️' : 'تمت إزالة الصنف من المفضلة', 'info');
  }

  function updateWishlistBadge() {
    if (wishlistBadgeCount) {
      wishlistBadgeCount.textContent = state.wishlist.length;
      wishlistBadgeCount.style.display = state.wishlist.length > 0 ? 'flex' : 'none';
    }
  }

  /**
   * Cart Management
   */
  function addToCart(product, quantity = 1, triggerBtn = null) {
    const existingIndex = state.cart.findIndex(item => String(item.id) === String(product.id));
    if (existingIndex > -1) {
      state.cart[existingIndex].quantity += quantity;
    } else {
      state.cart.push({
        id: product.id,
        code: product.code || '',
        name: product.name,
        price: Number(product.price) || 0,
        image: StorageService.getProductImage(product),
        category: product.category,
        subCategory: product.subCategory,
        quantity: quantity
      });
    }

    StorageService.saveCart(state.cart);
    updateCartUI();

    if (triggerBtn) {
      triggerBtn.classList.add('added');
      const originalHtml = triggerBtn.innerHTML;
      triggerBtn.innerHTML = `✓ تمت الإضافة`;
      setTimeout(() => {
        triggerBtn.classList.remove('added');
        triggerBtn.innerHTML = originalHtml;
      }, 1200);
    }

    showToast(`تمت إضافة "${product.name}" إلى السلة 🛒`, 'success');
  }

  function updateCartQuantity(productId, delta) {
    const index = state.cart.findIndex(item => String(item.id) === String(productId));
    if (index > -1) {
      state.cart[index].quantity += delta;
      if (state.cart[index].quantity <= 0) {
        state.cart.splice(index, 1);
      }
      StorageService.saveCart(state.cart);
      updateCartUI();
    }
  }

  function removeFromCart(productId) {
    state.cart = state.cart.filter(item => String(item.id) !== String(productId));
    StorageService.saveCart(state.cart);
    updateCartUI();
    showToast('تم حذف الصنف من السلة', 'info');
  }

  function updateCartUI() {
    const totalPieces = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    if (cartBadgeCount) {
      cartBadgeCount.textContent = totalPieces;
      cartBadgeCount.style.display = totalPieces > 0 ? 'flex' : 'none';
    }

    if (cartBadgePill) {
      cartBadgePill.textContent = `${state.cart.length} أصناف`;
    }
    if (cartPiecesCount) {
      cartPiecesCount.textContent = `${totalPieces} قطعة`;
    }

    if (cartSubtotalEl) {
      cartSubtotalEl.innerHTML = `${subtotal.toLocaleString()} ${window.RIYAL_SVG}`;
    }
    if (cartTotalEl) {
      if (subtotal === 0) {
        cartTotalEl.innerHTML = `0 ${window.RIYAL_SVG} <span class="zero-price-badge">يحدد عند الطلب</span>`;
        if (cartPriceStatusHint) cartPriceStatusHint.textContent = 'الأسعار صفرية حالياً لحين التحديد والتسعير';
      } else {
        cartTotalEl.innerHTML = `${subtotal.toLocaleString()} ${window.RIYAL_SVG}`;
        if (cartPriceStatusHint) cartPriceStatusHint.textContent = 'شامل التجهيز والضريبة وكافة الرسوم';
      }
    }

    if (!cartItemsList) return;

    if (state.cart.length === 0) {
      if (cartEmptyState) cartEmptyState.style.display = 'flex';
      if (cartFooter) cartFooter.style.display = 'none';
      cartItemsList.innerHTML = '';
      return;
    }

    if (cartEmptyState) cartEmptyState.style.display = 'none';
    if (cartFooter) cartFooter.style.display = 'block';

    cartItemsList.innerHTML = '';
    state.cart.forEach(item => {
      const itemEl = document.createElement('div');
      itemEl.className = 'cart-item';
      itemEl.innerHTML = `
        <img src="${item.image || 'assets/no-image.svg'}" alt="${item.name}" class="cart-item-img" onerror="window.handleProductImageError ? window.handleProductImageError(this, '${item.code || item.id}') : (this.src='assets/no-image.svg')">
        <div class="cart-item-details" style="flex: 1;">
          <div class="cart-item-title">${item.name}</div>
          <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:4px;">
            ${item.code ? `كود: ${item.code} • ` : ''}${item.subCategory || item.category || ''}
          </div>
          <div class="cart-item-price">
            ${Number(item.price) === 0 ? `0 ${window.RIYAL_SVG} <small style="color:var(--text-light); font-size:0.75rem;">(يحدد عند الطلب)</small>` : `${(item.price * item.quantity).toLocaleString()} ${window.RIYAL_SVG} <small style="color:var(--text-light); font-size:0.75rem;">(${item.price} للقطعة)</small>`}
          </div>
          <div class="cart-item-actions">
            <div class="quantity-stepper">
              <button class="step-btn" data-step="-1" title="إنقاص">-</button>
              <span class="quantity-value">${item.quantity}</span>
              <button class="step-btn" data-step="1" title="زيادة">+</button>
            </div>
            <button class="cart-remove-btn" title="حذف من السلة">
              <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              <span>حذف</span>
            </button>
          </div>
        </div>
      `;

      // Stepper events
      const stepBtns = itemEl.querySelectorAll('[data-step]');
      stepBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const delta = parseInt(btn.getAttribute('data-step'), 10);
          updateCartQuantity(item.id, delta);
        });
      });

      const removeBtn = itemEl.querySelector('.cart-remove-btn');
      removeBtn.addEventListener('click', () => removeFromCart(item.id));

      cartItemsList.appendChild(itemEl);
    });
  }

  function openCart() {
    if (cartDrawerOverlay) cartDrawerOverlay.classList.add('active');
  }

  function closeCart() {
    if (cartDrawerOverlay) cartDrawerOverlay.classList.remove('active');
  }

  /**
   * Quick View Modal Logic
   */
  function openQuickView(product) {
    if (!qvModalOverlay || !qvContent) return;

    const hasDiscount = product.oldPrice && product.oldPrice > product.price;
    const discountPercent = hasDiscount 
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100) 
      : 0;
    const savingsAmount = hasDiscount ? (product.oldPrice - product.price) : 0;
    let qty = 1;
    const isWishlisted = state.wishlist.includes(product.id);

    let badgeHtml = '';
    if (product.badge) {
      const isSale = product.badge.includes('خصم') || product.badge.includes('عرض');
      const isNew = product.badge.includes('جديد');
      badgeHtml += `<span class="badge-tag ${isSale ? 'sale' : isNew ? 'new' : ''}">${product.badge}</span>`;
    }
    if (hasDiscount) {
      badgeHtml += `<span class="discount-tag">-${discountPercent}%</span>`;
    }

    const imgSrc = StorageService.getProductImage(product);
    const isPriceZero = !product.price || Number(product.price) === 0;
    const isStockZero = !product.stock || Number(product.stock) === 0;

    let priceHtml = '';
    if (isPriceZero) {
      priceHtml = `
        <div class="price-current is-zero">
          <span class="price-zero-val">0 ${window.RIYAL_SVG}</span>
          <span class="price-notice-pill">السعر يحدد عند الطلب</span>
        </div>
      `;
    } else {
      priceHtml = `
        <span class="price-current" id="qv-unit-price">${product.price} ${window.RIYAL_SVG}</span>
        ${hasDiscount ? `<span class="price-old">${product.oldPrice} ${window.RIYAL_SVG}</span>` : ''}
      `;
    }

    const stockHtml = isStockZero
      ? `<div class="qv-stock is-zero"><span class="stock-dot"></span>الكمية: 0 (غير محددة حالياً لحين التعديل)</div>`
      : `<div class="qv-stock in-stock"><span class="stock-dot"></span>متوفر في المخزن (${product.stock} حبة)</div>`;

    qvContent.innerHTML = `
      <div class="quick-view-grid">
        <div class="qv-image-column">
          <div class="qv-image-box">
            <img src="${imgSrc}" alt="${product.name}" onerror="window.handleProductImageError ? window.handleProductImageError(this, '${product.code || product.id}') : (this.src='assets/no-image.svg')">
            <div class="qv-badges">${badgeHtml}</div>
          </div>
        </div>
        <div class="qv-details">
          <div class="qv-top-meta">
            <div class="qv-breadcrumb">
              <span class="qv-category">${product.mainCategory || product.category || 'عام'}</span>
              ${product.subCategory ? `<span class="qv-sep">/</span><span class="qv-subcategory">${product.subCategory}</span>` : ''}
            </div>
            <span class="qv-sku-pill">كود الصنف: <strong>${product.code || product.id}</strong></span>
          </div>
          <h2 class="qv-title">${product.name}</h2>

          <div class="qv-price-row">
            <div class="qv-price-box">
              ${priceHtml}
            </div>
            ${hasDiscount ? `<span class="qv-saving-badge">وفر ${savingsAmount} ريال</span>` : ''}
          </div>
          ${stockHtml}
          <div class="qv-desc-box">
            <p class="qv-desc">${product.description || 'صنف أصلي ومميز بجودة عالية متوفر بمتجر علي كا.'}</p>
          </div>

          <!-- Quantity and Total Preview -->
          <div class="qv-controls-row">
            <div class="qv-qty-group">
              <span class="qty-label">الكمية:</span>
              <div class="qv-qty-selector">
                <button class="step-btn" id="qv-qty-minus" type="button" aria-label="إنقاص الكمية">−</button>
                <span class="quantity-value" id="qv-qty-val">1</span>
                <button class="step-btn" id="qv-qty-plus" type="button" aria-label="زيادة الكمية">+</button>
              </div>
            </div>
            <div class="qv-subtotal-info">
              <span class="subtotal-label">الإجمالي:</span>
              <span class="qv-subtotal-val" id="qv-subtotal-val">${isPriceZero ? `0 ${window.RIYAL_SVG} (يحدد لاحقاً)` : `${product.price} ${window.RIYAL_SVG}`}</span>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="qv-actions-group">
            <button class="btn-primary qv-add-btn" id="qv-add-cart-btn">
              <svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
              إضافة إلى السلة
            </button>
            <div class="qv-secondary-actions">
              <button class="btn-secondary qv-whatsapp-btn" id="qv-whatsapp-btn">
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.174.086.275.072.376-.043.101-.116.433-.506.549-.68.116-.173.231-.144.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824z"/></svg>
                <span>طلب سريع عبر واتساب</span>
              </button>
              <button class="btn-secondary qv-wish-btn ${isWishlisted ? 'active' : ''}" id="qv-wish-btn" title="إضافة للمفضلة">
                <svg width="20" height="20" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path></svg>
              </button>
            </div>
            <!-- Quick Edit in Admin Panel -->
            <button type="button" class="btn-secondary qv-admin-edit-btn" id="qv-admin-edit-btn" title="تعديل السعر والكمية وإضافة صورة لهذا الصنف في لوحة الإدارة">
              تعديل السعر وإضافة صورة لهذا الصنف
            </button>
          </div>
        </div>
      </div>
    `;

    // Quantity selector logic
    const minusBtn = document.getElementById('qv-qty-minus');
    const plusBtn = document.getElementById('qv-qty-plus');
    const qtyVal = document.getElementById('qv-qty-val');
    const subtotalVal = document.getElementById('qv-subtotal-val');

    function updateQVSubtotal() {
      qtyVal.textContent = qty;
      const total = qty * (Number(product.price) || 0);
      subtotalVal.innerHTML = total === 0 ? `0 ${window.RIYAL_SVG} (يحدد لاحقاً)` : `${total.toLocaleString()} ${window.RIYAL_SVG}`;
    }

    minusBtn.addEventListener('click', () => {
      if (qty > 1) {
        qty--;
        updateQVSubtotal();
      }
    });

    plusBtn.addEventListener('click', () => {
      const maxAllowed = product.stock > 0 ? product.stock : 99;
      if (qty < maxAllowed) {
        qty++;
        updateQVSubtotal();
      } else {
        showToast('وصلت للحد الأقصى للكمية المطلوبة', 'info');
      }
    });

    // Add to cart from modal
    const addCartBtn = document.getElementById('qv-add-cart-btn');
    addCartBtn.addEventListener('click', () => {
      addToCart(product, qty, addCartBtn);
      setTimeout(() => closeQuickView(), 400);
    });

    // Wishlist from modal
    const wishBtn = document.getElementById('qv-wish-btn');
    wishBtn.addEventListener('click', () => {
      toggleWishlist(product.id, wishBtn);
    });

    // WhatsApp Direct from modal
    const waBtn = document.getElementById('qv-whatsapp-btn');
    waBtn.addEventListener('click', () => {
      const itemPrice = Number(product.price) || 0;
      const isPriceZero = itemPrice === 0;

      const settings = StorageService.getSettings();
      let msg = `مرحبا ${settings.storeName}\n`;
      msg += `────────────────────\n`;
      msg += `*قائمة الطلبات:*\n\n`;
      msg += `1. *${product.name}*\n`;
      msg += `   • الكمية: *${qty} حبة*\n`;
      if (product.code) {
        msg += `   • كود الصنف: \`${product.code}\`\n`;
      }
      if (product.subCategory || product.mainCategory) {
        msg += `   • القسم: ${product.mainCategory || product.category || ''} > ${product.subCategory || ''}\n`;
      }
      if (!isPriceZero) {
        msg += `   • السعر: ${(itemPrice * qty).toLocaleString()} ر.س (${itemPrice.toLocaleString()} ر.س للقطعة)\n`;
      } else {
        msg += `   • السعر: يحدد عند الطلب\n`;
      }
      msg += `\n────────────────────\n`;
      if (!isPriceZero) {
        msg += `*الإجمالي:* *${(itemPrice * qty).toLocaleString()} ر.س*\n`;
      } else {
        msg += `*الإجمالي:* *يحدد عند الطلب*\n`;
      }
      msg += `────────────────────\n`;
      msg += `أرجو تأكيد توفر الصنف وإفادتي بطريقة الاستلام والتوصيل. شكراً لكم!`;

      const encoded = encodeURIComponent(msg);
      const phone = settings.whatsappNumber || '966500000000';
      window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
    });

    // Quick Admin Edit from modal
    const adminEditBtn = document.getElementById('qv-admin-edit-btn');
    if (adminEditBtn) {
      adminEditBtn.addEventListener('click', () => {
        closeQuickView();
        if (typeof window.openAdminEdit === 'function') {
          window.openAdminEdit(product.id);
        } else {
          showToast('لوحة التحكم غير مهيأة بعد، يمكنك الضغط على Ctrl + Shift + A', 'info');
        }
      });
    }

    qvModalOverlay.classList.add('active');
  }

  function closeQuickView() {
    if (qvModalOverlay) qvModalOverlay.classList.remove('active');
  }

  /**
   * Professional WhatsApp Cart Order Formatting
   */
  function sendWhatsAppOrder() {
    if (state.cart.length === 0) {
      showToast('سلة المشتريات فارغة!', 'error');
      return;
    }

    const totalPieces = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = state.cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * item.quantity), 0);
    const isPriceZero = subtotal === 0;

    const settings = StorageService.getSettings();
    let msg = `مرحبا ${settings.storeName}\n`;
    msg += `────────────────────\n`;
    msg += `*قائمة الطلبات:*\n\n`;

    state.cart.forEach((item, idx) => {
      const price = Number(item.price) || 0;
      const itemTotal = price * item.quantity;
      const priceText = price > 0 ? `${itemTotal.toLocaleString()} ر.س` : 'يحدد عند الطلب';

      msg += `${idx + 1}. *${item.name}*\n`;
      msg += `   • الكمية: *${item.quantity} حبة*\n`;
      if (item.code) {
        msg += `   • كود الصنف: \`${item.code}\`\n`;
      }
      if (price > 0) {
        msg += `   • السعر: ${priceText} (${price.toLocaleString()} ر.س للقطعة)\n`;
      } else {
        msg += `   • السعر: يحدد عند الطلب\n`;
      }
      msg += `\n`;
    });

    msg += `────────────────────\n`;
    if (!isPriceZero) {
      msg += `*الإجمالي:* *${subtotal.toLocaleString()} ر.س*\n`;
    } else {
      msg += `*الإجمالي:* *يحدد عند الطلب*\n`;
    }
    msg += `*عدد الأصناف:* ${state.cart.length} صنف (إجمالي ${totalPieces} قطعة)\n`;
    msg += `────────────────────\n`;
    msg += `يرجى تأكيد توفر الطلب والكميات وموعد الاستلام. شكراً لكم!`;

    const encodedMsg = encodeURIComponent(msg);
    const phone = settings.whatsappNumber || '966500000000';
    window.open(`https://wa.me/${phone}?text=${encodedMsg}`, '_blank');
  }

  /**
   * Sidebar Drawer (Options & Categories Accordion Tree)
   */
  function openSidebarDrawer() {
    if (sidebarDrawerOverlay) sidebarDrawerOverlay.classList.add('active');
  }

  function closeSidebarDrawer() {
    if (sidebarDrawerOverlay) sidebarDrawerOverlay.classList.remove('active');
  }

  function updateSidebarCounts() {
    if (sidebarTotalCount) sidebarTotalCount.textContent = state.products.length.toLocaleString();
    if (sidebarWishlistCount) sidebarWishlistCount.textContent = state.wishlist.length.toLocaleString();
    if (sidebarStatProds) sidebarStatProds.textContent = state.products.length.toLocaleString();
  }

  function scrollToProducts() {
    const el = document.getElementById('products-showcase');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function renderSidebarAccordion() {
    if (!sidebarAccordion) return;
    sidebarAccordion.innerHTML = '';

    const mainCats = state.categories.filter(c => c !== 'الكل');

    mainCats.forEach(mainCat => {
      const icon = CATEGORY_ICONS[mainCat] || DEFAULT_CAT_SVG;
      const mainProds = state.products.filter(p => p.mainCategory === mainCat || p.category === mainCat);
      const count = mainProds.length;

      // Subcategories
      let subcategories = {};
      if (state.hierarchy && state.hierarchy[mainCat] && state.hierarchy[mainCat].subcategories) {
        subcategories = state.hierarchy[mainCat].subcategories;
      } else {
        mainProds.forEach(p => {
          if (p.subCategory) {
            subcategories[p.subCategory] = (subcategories[p.subCategory] || 0) + 1;
          }
        });
      }
      const subKeys = Object.keys(subcategories);

      const group = document.createElement('div');
      group.className = 'sidebar-acc-group';

      const header = document.createElement('div');
      header.className = `sidebar-acc-header ${state.selectedCategory === mainCat ? 'active' : ''}`;
      header.innerHTML = `
        <div class="sidebar-acc-header-info">
          <span class="acc-icon">${icon}</span>
          <span class="acc-title">${mainCat}</span>
        </div>
        <div class="sidebar-acc-header-meta">
          <span class="acc-count-pill">${count.toLocaleString()}</span>
          <svg class="acc-chevron" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>
          </svg>
        </div>
      `;

      const body = document.createElement('div');
      body.className = 'sidebar-acc-body';
      if (state.selectedCategory === mainCat) {
        body.classList.add('expanded');
        header.classList.add('open');
      }

      // Top action: Filter to whole main category
      const mainCatBtn = document.createElement('button');
      mainCatBtn.className = 'sidebar-subcat-item all-main';
      mainCatBtn.innerHTML = `
        <span>عرض كامل قسم ${mainCat}</span>
        <span class="subcat-badge">${count.toLocaleString()} صنف</span>
      `;
      mainCatBtn.addEventListener('click', () => {
        state.selectedCategory = mainCat;
        state.selectedSubCategory = 'الكل';
        state.currentPage = 1;
        closeSidebarDrawer();
        renderCategories();
        renderSubcategories();
        renderProducts();
        renderSidebarAccordion();
        scrollToProducts();
        showToast(`عرض قسم: ${mainCat}`, 'info');
      });
      body.appendChild(mainCatBtn);

      // Subcategories list
      subKeys.forEach(sub => {
        const subCount = subcategories[sub] || 0;
        const subBtn = document.createElement('button');
        subBtn.className = `sidebar-subcat-item ${state.selectedCategory === mainCat && state.selectedSubCategory === sub ? 'active' : ''}`;
        subBtn.innerHTML = `
          <span class="subcat-name">• ${sub}</span>
          <span class="subcat-badge">${subCount}</span>
        `;
        subBtn.addEventListener('click', () => {
          state.selectedCategory = mainCat;
          state.selectedSubCategory = sub;
          state.currentPage = 1;
          closeSidebarDrawer();
          renderCategories();
          renderSubcategories();
          renderProducts();
          renderSidebarAccordion();
          scrollToProducts();
          showToast(`عرض: ${mainCat} > ${sub}`, 'info');
        });
        body.appendChild(subBtn);
      });

      header.addEventListener('click', () => {
        const isOpen = body.classList.contains('expanded');
        body.classList.toggle('expanded', !isOpen);
        header.classList.toggle('open', !isOpen);
      });

      group.appendChild(header);
      group.appendChild(body);
      sidebarAccordion.appendChild(group);
    });
  }

  /**
   * Bind DOM Events
   */
  function bindEvents() {
    // Theme toggle
    if (themeToggleBtn) themeToggleBtn.addEventListener('click', toggleTheme);

    // Sidebar Drawer triggers
    if (sidebarMenuBtn) sidebarMenuBtn.addEventListener('click', openSidebarDrawer);
    if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', closeSidebarDrawer);
    if (sidebarDrawerOverlay) {
      sidebarDrawerOverlay.addEventListener('click', (e) => {
        if (e.target === sidebarDrawerOverlay) closeSidebarDrawer();
      });
    }

    if (sidebarAllBtn) {
      sidebarAllBtn.addEventListener('click', () => {
        state.selectedCategory = 'الكل';
        state.selectedSubCategory = 'الكل';
        state.currentPage = 1;
        closeSidebarDrawer();
        renderCategories();
        renderSubcategories();
        renderProducts();
        renderSidebarAccordion();
        scrollToProducts();
        showToast('عرض كل الأصناف والمخزون', 'info');
      });
    }

    if (sidebarWishlistBtn) {
      sidebarWishlistBtn.addEventListener('click', () => {
        closeSidebarDrawer();
        if (wishlistToggleBtn) wishlistToggleBtn.click();
      });
    }

    if (sidebarWhatsappContact) {
      sidebarWhatsappContact.addEventListener('click', () => {
        const settings = StorageService.getSettings();
        const phone = settings.whatsappNumber || '966500000000';
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(`مرحبا ${settings.storeName}، أود الاستفسار عن الأصناف والطلبات`)}`, '_blank');
      });
    }

    if (sidebarAdminBtn) {
      sidebarAdminBtn.addEventListener('click', () => {
        closeSidebarDrawer();
        const footerTrigger = document.getElementById('secret-footer-trigger');
        if (footerTrigger) footerTrigger.click();
      });
    }

    // Wishlist Toggle in header
    if (wishlistToggleBtn) {
      wishlistToggleBtn.addEventListener('click', () => {
        if (state.selectedCategory === 'المفضلة') {
          state.selectedCategory = 'الكل';
          renderCategories();
          renderSubcategories();
          renderProducts();
          showToast('عرض جميع الأصناف', 'info');
        } else {
          if (state.wishlist.length === 0) {
            showToast('قائمة المفضلة فارغة حالياً! أضف أصنافك بالضغط على رمز القلب.', 'info');
          } else {
            state.selectedCategory = 'المفضلة';
            state.currentPage = 1;
            renderCategories();
            renderSubcategories();
            renderProducts();
            showToast(`عرض الأصناف المفضلة (${state.wishlist.length})`, 'success');
          }
        }
      });
    }

    // Search events
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        state.currentPage = 1;
        if (searchClearBtn) {
          searchClearBtn.style.display = state.searchQuery ? 'block' : 'none';
        }
        renderProducts();
      });
    }

    if (searchClearBtn) {
      searchClearBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        state.searchQuery = '';
        state.currentPage = 1;
        searchClearBtn.style.display = 'none';
        renderProducts();
      });
    }

    // Sort select
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        state.currentPage = 1;
        renderProducts();
      });
    }

    // Cart Drawer triggers
    if (cartToggleBtn) cartToggleBtn.addEventListener('click', openCart);
    if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
    if (cartDrawerOverlay) {
      cartDrawerOverlay.addEventListener('click', (e) => {
        if (e.target === cartDrawerOverlay) closeCart();
      });
    }

    // WhatsApp Order Button
    if (whatsappOrderBtn) whatsappOrderBtn.addEventListener('click', sendWhatsAppOrder);

    // Quick View Modal close
    if (qvModalClose) qvModalClose.addEventListener('click', closeQuickView);
    if (qvModalOverlay) {
      qvModalOverlay.addEventListener('click', (e) => {
        if (e.target === qvModalOverlay) closeQuickView();
      });
    }

    // Listen to Storage update events from Admin or background
    window.addEventListener('store:productsUpdated', (e) => {
      state.products = e.detail;
      renderCategories();
      renderSubcategories();
      renderProducts();
      renderSidebarAccordion();
      updateSidebarCounts();
    });

    window.addEventListener('store:categoriesUpdated', (e) => {
      state.categories = e.detail;
      renderCategories();
      renderSubcategories();
      renderSidebarAccordion();
    });

    window.addEventListener('store:hierarchyUpdated', (e) => {
      state.hierarchy = e.detail;
      renderSubcategories();
      renderSidebarAccordion();
    });

    window.addEventListener('store:settingsUpdated', (e) => {
      applyStoreSettings(e.detail);
    });

    // Keyboard escape to close modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCart();
        closeQuickView();
        closeSidebarDrawer();
      }
    });
  }

  // Start the application
  init();
});
