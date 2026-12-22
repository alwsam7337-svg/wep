/**
 * Ali Ka Store (متجر علي كا) - Hidden Admin Panel Management
 * Handles secret activation, product creation, category management,
 * editing existing products, file export/import, settings, and statistics.
 * Pure Vanilla JavaScript - Zero Node.js required.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Admin State
  const adminState = {
    isOpen: false,
    isAuthenticated: false,
    pendingEditProductId: null,
    editingProductId: null,
    currentImageBase64: '',
    currentImageBlob: null,
    currentImageMeta: null,
    isNewImageSelected: false,
    activeTab: 'add-product'
  };

  // Secret Triggers
  const secretFooterTrigger = document.getElementById('secret-footer-trigger');
  const secretCornerBadge = document.getElementById('secret-corner-badge');
  
  // Modals
  const adminModalOverlay = document.getElementById('admin-modal-overlay');
  const adminCloseBtn = document.getElementById('admin-close-btn');
  const adminAuthOverlay = document.getElementById('admin-auth-overlay');
  const adminPinForm = document.getElementById('admin-pin-form');
  const adminPinInput = document.getElementById('admin-pin-input');
  const adminPinClose = document.getElementById('admin-pin-close');

  // Admin Dashboard Tabs & Panes
  const tabButtons = document.querySelectorAll('.admin-tab-btn');
  const tabPanes = {
    'add-product': document.getElementById('pane-add-product'),
    'products-list': document.getElementById('pane-products-list'),
    'categories': document.getElementById('pane-categories'),
    'files-data': document.getElementById('pane-files-data')
  };

  // Form Elements
  const productForm = document.getElementById('admin-product-form');
  const formTitle = document.getElementById('product-form-title');
  const formSubmitBtn = document.getElementById('product-form-submit-btn');
  const formCancelBtn = document.getElementById('product-form-cancel-btn');
  
  const prodNameInput = document.getElementById('prod-name');
  const prodCodeInput = document.getElementById('prod-code');
  const prodCategorySelect = document.getElementById('prod-category');
  const prodPriceInput = document.getElementById('prod-price');
  const prodOldPriceInput = document.getElementById('prod-old-price');
  const prodStockInput = document.getElementById('prod-stock');
  const prodBadgeSelect = document.getElementById('prod-badge');
  const prodDescInput = document.getElementById('prod-desc');
  
  // Image Upload Elements
  const imagePreviewBox = document.getElementById('image-preview-box');
  const imagePreviewImg = document.getElementById('image-preview-img');
  const imagePreviewPlaceholder = document.getElementById('image-preview-placeholder');
  const fileUploadInput = document.getElementById('prod-file-upload');
  const imageUrlInput = document.getElementById('prod-image-url');
  const clearImageBtn = document.getElementById('clear-image-btn');

  // Category Management Elements
  const addCategoryModal = document.getElementById('add-cat-modal-overlay');
  const openCatModalBtn = document.getElementById('btn-open-cat-modal');
  const closeCatModalBtn = document.getElementById('btn-close-cat-modal');
  const addCatForm = document.getElementById('add-category-form');
  const newCatNameInput = document.getElementById('new-cat-name-input');
  const categoriesTableBody = document.getElementById('categories-table-body');

  // Products Table Elements
  const adminProductsTableBody = document.getElementById('admin-products-table-body');
  const adminSearchInput = document.getElementById('admin-search-input');
  const adminFilterCategory = document.getElementById('admin-filter-category');

  // Stats Elements
  const statTotalProducts = document.getElementById('stat-total-products');
  const statTotalCategories = document.getElementById('stat-total-categories');
  const statTotalInventory = document.getElementById('stat-total-inventory');
  const statLowStock = document.getElementById('stat-low-stock');

  // File & Data Actions
  const btnExportJson = document.getElementById('btn-export-json');
  const btnSaveFSA = document.getElementById('btn-save-fsa');
  const btnImportJsonTrigger = document.getElementById('btn-import-json-trigger');
  const fileImportInput = document.getElementById('file-import-input');
  const btnResetDefaults = document.getElementById('btn-reset-defaults');

  /**
   * Initialize Admin Controller
   */
  function init() {
    bindSecretTriggers();
    bindFormEvents();
    bindCategoryEvents();
    bindTableEvents();
    bindDataSyncEvents();
  }

  /**
   * Secret Trigger Activation
   */
  function bindSecretTriggers() {
    // 1. Click on discrete footer copyright trigger
    if (secretFooterTrigger) {
      secretFooterTrigger.addEventListener('click', (e) => {
        e.preventDefault();
        requestAdminAccess();
      });
    }

    // 2. Click on subtle corner badge
    if (secretCornerBadge) {
      secretCornerBadge.addEventListener('click', (e) => {
        e.preventDefault();
        requestAdminAccess();
      });
    }

    // 3. Keyboard shortcut: Ctrl + Shift + A (أو Alt + M)
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) ||
          (e.altKey && (e.key === 'M' || e.key === 'm'))) {
        e.preventDefault();
        requestAdminAccess();
      }
    });

    // Close admin panel
    if (adminCloseBtn) {
      adminCloseBtn.addEventListener('click', closeAdminModal);
    }

    // PIN Authentication
    if (adminPinForm) {
      adminPinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const pin = adminPinInput ? adminPinInput.value.trim() : '';
        const expectedPassword = StorageService.getAdminPassword();
        if (pin && pin === expectedPassword) {
          adminState.isAuthenticated = true;
          closePinModal();
          openAdminModal();
          if (adminState.pendingEditProductId) {
            const pendingProd = StorageService.getProductById(adminState.pendingEditProductId);
            adminState.pendingEditProductId = null;
            if (pendingProd) loadProductIntoForm(pendingProd);
          }
          showToast('تم تسجيل الدخول إلى لوحة التحكم', 'success');
        } else {
          showToast('كلمة المرور غير صحيحة', 'error');
          if (adminPinInput) {
            adminPinInput.value = '';
            adminPinInput.focus();
          }
        }
      });
    }

    if (adminPinClose) {
      adminPinClose.addEventListener('click', () => {
        adminState.pendingEditProductId = null;
        closePinModal();
      });
    }
  }

  function requestAdminAccess() {
    if (adminState.isAuthenticated) {
      openAdminModal();
    } else {
      openPinModal();
    }
  }

  function openPinModal() {
    if (adminAuthOverlay) {
      adminAuthOverlay.classList.add('active');
      if (adminPinInput) {
        adminPinInput.value = '';
        setTimeout(() => adminPinInput.focus(), 150);
      }
    }
  }

  function closePinModal() {
    if (adminAuthOverlay) adminAuthOverlay.classList.remove('active');
  }

  function openAdminModal() {
    adminState.isOpen = true;
    if (adminModalOverlay) {
      adminModalOverlay.classList.add('active');
    }
    refreshAdminViews();
  }

  function closeAdminModal() {
    adminState.isOpen = false;
    if (adminModalOverlay) {
      adminModalOverlay.classList.remove('active');
    }
  }

  /**
   * Tab Navigation inside Admin Panel
   */
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });

  function switchTab(tabId) {
    adminState.activeTab = tabId;
    tabButtons.forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
    });

    Object.keys(tabPanes).forEach(id => {
      if (tabPanes[id]) {
        tabPanes[id].classList.toggle('active', id === tabId);
      }
    });

    if (tabId === 'products-list') {
      renderAdminProductsTable();
    } else if (tabId === 'categories') {
      renderCategoriesManager();
    }
  }

  /**
   * Refresh all views in Admin Panel
   */
  function refreshAdminViews() {
    updateAdminStats();
    populateCategoryDropdowns();
    renderAdminProductsTable();
    renderCategoriesManager();
  }

  /**
   * Update Dashboard Statistics
   */
  function updateAdminStats() {
    const products = StorageService.getProducts();
    const categories = StorageService.getCategories().filter(c => c !== 'الكل');
    
    const totalInventoryValue = products.reduce((sum, p) => sum + (p.price * (p.stock || 0)), 0);
    const lowStockCount = products.filter(p => !p.stock || p.stock <= 5).length;

    if (statTotalProducts) statTotalProducts.textContent = products.length;
    if (statTotalCategories) statTotalCategories.textContent = categories.length;
    if (statTotalInventory) statTotalInventory.innerHTML = `${totalInventoryValue.toLocaleString()} ${window.RIYAL_SVG}`;
    if (statLowStock) statLowStock.textContent = `${lowStockCount} منتج`;
  }

  /**
   * Helper: Sanitize string to safe filename across Windows and other OSes
   */
  function sanitizeFileName(name) {
    if (!name) return 'صنف';
    let clean = name.replace(/[\\/:*?"<>|#%&{}\\<>*?/$!'":@+`|=]/g, ' ').trim();
    clean = clean.replace(/\s+/g, ' ');
    return clean || 'صنف';
  }

  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function getProductCodeFileName(customCode) {
    let code = customCode;
    if (!code && prodCodeInput) {
      code = prodCodeInput.value.trim();
    }
    if (!code && adminState.editingProductId) {
      const p = StorageService.getProductById(adminState.editingProductId);
      if (p) code = p.code || p.id;
    }
    if (!code) code = 'item';
    const safe = sanitizeFileName(String(code).trim());
    return safe + '.webp';
  }

  function downloadWebPFile(dataUrlOrBlob, fileName) {
    if (!dataUrlOrBlob) return;
    const name = fileName || getProductCodeFileName();
    const link = document.createElement('a');
    if (dataUrlOrBlob instanceof Blob) {
      const url = URL.createObjectURL(dataUrlOrBlob);
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else {
      link.href = dataUrlOrBlob;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }

  /**
   * High performance client-side WebP conversion
   */
  function convertToWebP(fileOrBlobOrUrl, options = {}) {
    const {
      maxWidth = 900,
      maxHeight = 900,
      quality = 0.82
    } = options;

    return new Promise((resolve, reject) => {
      let originalSize = 0;
      if (fileOrBlobOrUrl instanceof Blob) {
        originalSize = fileOrBlobOrUrl.size;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;

          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          let webpDataUrl = canvas.toDataURL('image/webp', quality);
          let format = 'webp';
          if (!webpDataUrl.startsWith('data:image/webp')) {
            webpDataUrl = canvas.toDataURL('image/jpeg', quality);
            format = 'jpeg';
          }

          canvas.toBlob((blob) => {
            const webpBlob = blob;
            const webpSize = webpBlob ? webpBlob.size : Math.round((webpDataUrl.length - webpDataUrl.indexOf(',') - 1) * 0.75);
            const orig = originalSize || Math.round(webpSize * 1.6);
            const savings = orig > webpSize ? Math.round(((orig - webpSize) / orig) * 100) : 0;

            resolve({
              dataUrl: webpDataUrl,
              blob: webpBlob,
              originalSize: orig,
              webpSize,
              width,
              height,
              savings,
              format
            });
          }, 'image/webp', quality);
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => reject(new Error('تعذر تحميل الصورة'));

      if (fileOrBlobOrUrl instanceof Blob) {
        const reader = new FileReader();
        reader.onload = (e) => { img.src = e.target.result; };
        reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
        reader.readAsDataURL(fileOrBlobOrUrl);
      } else if (typeof fileOrBlobOrUrl === 'string') {
        img.src = fileOrBlobOrUrl;
      } else {
        reject(new Error('مصدر صورة غير معروف'));
      }
    });
  }

  async function processAndConvertImage(fileOrBlobOrUrl) {
    try {
      // Convert silently to WebP in the background without showing conversion details to the user
      const result = await convertToWebP(fileOrBlobOrUrl, { maxWidth: 900, maxHeight: 900, quality: 0.82 });
      adminState.currentImageBase64 = result.dataUrl;
      adminState.currentImageBlob = result.blob;
      adminState.currentImageMeta = result;
      adminState.isNewImageSelected = true;

      setImagePreview(result.dataUrl);
    } catch (err) {
      console.warn('Image processing fallback:', err);
      // Fallback
      if (typeof fileOrBlobOrUrl === 'string') {
        adminState.currentImageBase64 = fileOrBlobOrUrl;
        adminState.isNewImageSelected = true;
        setImagePreview(fileOrBlobOrUrl);
      } else if (fileOrBlobOrUrl instanceof Blob) {
        const reader = new FileReader();
        reader.onload = (e) => {
          adminState.currentImageBase64 = e.target.result;
          adminState.isNewImageSelected = true;
          setImagePreview(e.target.result);
        };
        reader.readAsDataURL(fileOrBlobOrUrl);
      }
    }
  }

  /**
   * Form: Image Handling (Automatic WebP conversion & naming)
   */
  function bindFormEvents() {
    // 1. File Upload (Converts PNG / JPG / Any image to optimized WebP)
    if (fileUploadInput) {
      fileUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          if (file.size > 15 * 1024 * 1024) {
            showToast('حجم الملف كبير جداً، يرجى اختيار صورة أقل من 15 ميجابايت', 'error');
            return;
          }
          processAndConvertImage(file);
          if (imageUrlInput) imageUrlInput.value = '';
        }
      });
    }

    // 2. Direct Image URL Input
    if (imageUrlInput) {
      imageUrlInput.addEventListener('input', (e) => {
        const url = e.target.value.trim();
        if (url) {
          processAndConvertImage(url);
          if (fileUploadInput) fileUploadInput.value = '';
        }
      });
    }

    // 3. Clear Image
    if (clearImageBtn) {
      clearImageBtn.addEventListener('click', () => {
        clearImagePreview();
      });
    }

    // 4. Click preview box to trigger file selector
    if (imagePreviewBox) {
      imagePreviewBox.addEventListener('click', (e) => {
        if (e.target.closest('#clear-image-btn')) return;
        if (fileUploadInput) fileUploadInput.click();
      });

      // Drag and drop image
      imagePreviewBox.addEventListener('dragover', (e) => {
        e.preventDefault();
        imagePreviewBox.classList.add('dragover');
      });
      imagePreviewBox.addEventListener('dragleave', () => {
        imagePreviewBox.classList.remove('dragover');
      });
      imagePreviewBox.addEventListener('drop', (e) => {
        e.preventDefault();
        imagePreviewBox.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          const file = e.dataTransfer.files[0];
          processAndConvertImage(file);
          if (imageUrlInput) imageUrlInput.value = '';
        }
      });
    }

    // 5. Clipboard paste support (paste image directly from clipboard)
    window.addEventListener('paste', (e) => {
      if (!adminState.isOpen || adminState.activeTab !== 'add-product') return;
      if (e.clipboardData && e.clipboardData.items) {
        for (let i = 0; i < e.clipboardData.items.length; i++) {
          const item = e.clipboardData.items[i];
          if (item.type.indexOf('image') !== -1) {
            const blob = item.getAsFile();
            processAndConvertImage(blob);
            break;
          }
        }
      }
    });

    // 8. Submit Product Form (Add OR Edit)
    if (productForm) {
      productForm.addEventListener('submit', handleProductFormSubmit);
    }

    // 9. Cancel Edit
    if (formCancelBtn) {
      formCancelBtn.addEventListener('click', resetProductForm);
    }
  }

  function setImagePreview(src) {
    adminState.currentImageBase64 = src;
    if (imagePreviewImg) {
      imagePreviewImg.src = src;
      imagePreviewImg.style.display = 'block';
    }
    if (imagePreviewPlaceholder) imagePreviewPlaceholder.style.display = 'none';
    if (clearImageBtn) clearImageBtn.style.display = 'inline-flex';
  }

  function clearImagePreview() {
    adminState.currentImageBase64 = '';
    adminState.currentImageBlob = null;
    adminState.currentImageMeta = null;
    if (imagePreviewImg) {
      imagePreviewImg.src = '';
      imagePreviewImg.style.display = 'none';
    }
    if (imagePreviewPlaceholder) imagePreviewPlaceholder.style.display = 'flex';
    if (fileUploadInput) fileUploadInput.value = '';
    if (imageUrlInput) imageUrlInput.value = '';
    if (clearImageBtn) clearImageBtn.style.display = 'none';
  }

  /**
   * Handle Product Form Submission (Add or Update)
   */
  function handleProductFormSubmit(e) {
    e.preventDefault();

    const name = prodNameInput.value.trim();
    const category = prodCategorySelect.value.trim();
    const priceVal = prodPriceInput.value.trim();
    const price = priceVal === '' ? 0 : parseFloat(priceVal);
    const oldPrice = prodOldPriceInput.value ? parseFloat(prodOldPriceInput.value) : null;
    const stockVal = prodStockInput.value.trim();
    const stock = stockVal === '' ? 0 : parseInt(stockVal, 10);
    const badge = prodBadgeSelect.value.trim();
    const description = prodDescInput.value.trim();

    if (!name) {
      showToast('يرجى كتابة اسم المنتج', 'error');
      prodNameInput.focus();
      return;
    }

    if (!category || category === 'الكل') {
      showToast('يرجى اختيار قسم المنتج أو إضافة قسم جديد', 'error');
      prodCategorySelect.focus();
      return;
    }

    if (isNaN(price) || price < 0) {
      showToast('يرجى إدخال سعر صحيح للمنتج (0 أو أكثر)', 'error');
      prodPriceInput.focus();
      return;
    }

    const existingProduct = adminState.editingProductId ? StorageService.getProductById(adminState.editingProductId) : null;

    // Product Code (رقم الصنف) - strictly used for file naming and image path
    let code = prodCodeInput ? prodCodeInput.value.trim() : '';
    if (!code && existingProduct) code = existingProduct.code || '';
    if (!code) code = '00' + Math.floor(100000 + Math.random() * 900000);
    const cleanCode = sanitizeFileName(code);
    const imageFileName = `${cleanCode}.webp`;
    const imagePath = `assets/products/${imageFileName}`;

    const hasNewImage = Boolean(adminState.isNewImageSelected && (adminState.currentImageBase64 || adminState.currentImageBlob));

    if (hasNewImage) {
      // Automatically save/download the image file strictly by product code into assets/products/
      downloadWebPFile(adminState.currentImageBlob || adminState.currentImageBase64, imageFileName);
      // Cache in StorageService
      StorageService.saveCachedImageData(cleanCode, adminState.currentImageBase64);
    }

    let finalImage = '';
    if (hasNewImage) {
      finalImage = imagePath;
    } else if (existingProduct && existingProduct.image) {
      finalImage = existingProduct.image;
    }

    const productPayload = {
      name,
      category,
      mainCategory: category,
      subCategory: existingProduct ? (existingProduct.subCategory || 'أدوات ومستلزمات عامة') : 'أدوات ومستلزمات عامة',
      code: cleanCode,
      price,
      oldPrice,
      stock,
      badge,
      description,
      image: finalImage,
      imageFileName: finalImage ? imageFileName : '',
      imageFormat: finalImage ? 'webp' : '',
      imageSize: adminState.currentImageMeta ? formatBytes(adminState.currentImageMeta.webpSize) : (existingProduct ? (existingProduct.imageSize || '') : '')
    };

    if (adminState.editingProductId) {
      productPayload.id = adminState.editingProductId;
    }

    // Save via storage service (saves to LocalStorage + IndexedDB + reactive updates)
    const result = StorageService.saveProduct(productPayload);

    if (result.isEdit) {
      showToast(`تم حفظ وتحديث بيانات "${result.product.name}" بنجاح!`, 'success');
    } else {
      showToast(`تم حفظ المنتج الجديد "${result.product.name}" في المتجر بنجاح!`, 'success');
    }

    resetProductForm();
    refreshAdminViews();
    switchTab('products-list');
  }

  /**
   * Reset Product Form back to Add mode
   */
  function resetProductForm() {
    adminState.editingProductId = null;
    adminState.isNewImageSelected = false;
    productForm.reset();
    if (prodCodeInput) prodCodeInput.value = '';
    clearImagePreview();

    if (formTitle) formTitle.textContent = 'إضافة منتج جديد للمتجر';
    if (formSubmitBtn) {
      formSubmitBtn.innerHTML = `
        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"></path></svg>
        نشر وحفظ المنتج في المتجر
      `;
    }
    if (formCancelBtn) formCancelBtn.style.display = 'none';
  }

  /**
   * Populate Category Dropdowns
   */
  function populateCategoryDropdowns() {
    const categories = StorageService.getCategories();
    
    // In product form dropdown
    if (prodCategorySelect) {
      const currentVal = prodCategorySelect.value;
      prodCategorySelect.innerHTML = '<option value="">-- اختر قسم المنتج --</option>';
      categories.forEach(cat => {
        if (cat !== 'الكل') {
          const opt = document.createElement('option');
          opt.value = cat;
          opt.textContent = cat;
          prodCategorySelect.appendChild(opt);
        }
      });
      if (currentVal && currentVal !== 'الكل') {
        prodCategorySelect.value = currentVal;
      }
    }

    // In admin table filter dropdown
    if (adminFilterCategory) {
      adminFilterCategory.innerHTML = '<option value="الكل">كل الأقسام</option>';
      categories.forEach(cat => {
        if (cat !== 'الكل') {
          const opt = document.createElement('option');
          opt.value = cat;
          opt.textContent = cat;
          adminFilterCategory.appendChild(opt);
        }
      });
    }
  }

  /**
   * Category Management Events (Add new category modal / inline)
   */
  function bindCategoryEvents() {
    if (openCatModalBtn) {
      openCatModalBtn.addEventListener('click', () => {
        if (addCategoryModal) {
          addCategoryModal.classList.add('active');
          if (newCatNameInput) {
            newCatNameInput.value = '';
            setTimeout(() => newCatNameInput.focus(), 150);
          }
        }
      });
    }

    if (closeCatModalBtn) {
      closeCatModalBtn.addEventListener('click', () => {
        if (addCategoryModal) addCategoryModal.classList.remove('active');
      });
    }

    if (addCatForm) {
      addCatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const catName = newCatNameInput.value.trim();
        if (!catName) {
          showToast('يرجى إدخال اسم القسم', 'error');
          return;
        }

        const added = StorageService.addCategory(catName);
        if (added) {
          showToast(`تمت إضافة قسم "${catName}" بنجاح!`, 'success');
          populateCategoryDropdowns();
          if (prodCategorySelect) prodCategorySelect.value = catName;
          if (addCategoryModal) addCategoryModal.classList.remove('active');
          renderCategoriesManager();
          updateAdminStats();
        } else {
          showToast('هذا القسم موجود بالفعل', 'info');
        }
      });
    }
  }

  /**
   * Render Categories Manager List (Tab 3)
   */
  function renderCategoriesManager() {
    if (!categoriesTableBody) return;
    const categories = StorageService.getCategories().filter(c => c !== 'الكل');
    const products = StorageService.getProducts();

    categoriesTableBody.innerHTML = '';
    categories.forEach((cat, index) => {
      const count = products.filter(p => p.category === cat).length;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-weight:700;">${index + 1}</td>
        <td style="font-weight:700; color:var(--primary);">${cat}</td>
        <td><span class="badge-tag">${count} منتجات</span></td>
        <td>
          <button class="btn-table-delete" data-action="delete-cat" data-name="${cat}">
            حذف القسم
          </button>
        </td>
      `;

      const deleteBtn = tr.querySelector('[data-action="delete-cat"]');
      deleteBtn.addEventListener('click', () => {
        if (count > 0) {
          if (!confirm(`تنبيه: يوجد ${count} منتجات في قسم "${cat}". هل أنت متأكد من حذف القسم؟`)) {
            return;
          }
        }
        StorageService.deleteCategory(cat);
        populateCategoryDropdowns();
        renderCategoriesManager();
        updateAdminStats();
        showToast(`تم حذف قسم "${cat}"`, 'info');
      });

      categoriesTableBody.appendChild(tr);
    });
  }

  /**
   * Products Table Management (Tab 2)
   */
  function bindTableEvents() {
    if (adminSearchInput) {
      adminSearchInput.addEventListener('input', () => renderAdminProductsTable());
    }
    if (adminFilterCategory) {
      adminFilterCategory.addEventListener('change', () => renderAdminProductsTable());
    }
  }

  function renderAdminProductsTable() {
    if (!adminProductsTableBody) return;
    let products = StorageService.getProducts();

    // Filter by category
    const catFilter = adminFilterCategory ? adminFilterCategory.value : 'الكل';
    if (catFilter && catFilter !== 'الكل') {
      products = products.filter(p => p.category === catFilter);
    }

    // Filter by search
    const query = adminSearchInput ? adminSearchInput.value.toLowerCase().trim() : '';
    if (query) {
      products = products.filter(p => 
        p.name.toLowerCase().includes(query) || 
        (p.code && String(p.code).toLowerCase().includes(query)) ||
        (p.subCategory && p.subCategory.toLowerCase().includes(query)) ||
        (p.category && p.category.toLowerCase().includes(query))
      );
    }

    if (products.length === 0) {
      adminProductsTableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-muted);">
            لا توجد أصناف مطابقة في هذا العرض
          </td>
        </tr>
      `;
      return;
    }

    // Performance optimization for 1600+ items: render top 60 with total count notice
    const limit = 60;
    const displayed = products.slice(0, limit);

    adminProductsTableBody.innerHTML = '';

    if (products.length > limit) {
      const infoRow = document.createElement('tr');
      infoRow.innerHTML = `
        <td colspan="7" style="background:var(--bg-surface-subtle); text-align:center; padding:10px; font-weight:700; color:var(--primary); font-size:0.85rem;">
          عرض أول ${limit} صنف من أصل ${products.length.toLocaleString()} صنف متوفر (استخدم مربع البحث بالأعلى لتصفية أي صنف فوراً بالاسم أو الكود)
        </td>
      `;
      adminProductsTableBody.appendChild(infoRow);
    }

    displayed.forEach(product => {
      const hasImg = Boolean((product.image && String(product.image).trim() !== '') || StorageService.getCachedImageData(product.code));
      const imgSrc = StorageService.getProductImage(product);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <img class="table-prod-img" src="${imgSrc}" alt="${product.name}" onerror="window.handleProductImageError ? window.handleProductImageError(this, '${product.code}') : (this.src='assets/no-image.svg')">
          ${hasImg ? `<span style="display:block; font-size:0.68rem; color:var(--success); font-weight:700; text-align:center; margin-top:2px;">صورة مضافة ✓</span>` : ''}
        </td>
        <td>
          <div style="font-weight: 700; color: var(--text-main);">${product.name}</div>
          <small style="color: var(--text-muted); font-size: 0.78rem;">كود: ${product.code || product.id} | ${product.subCategory || ''}</small>
        </td>
        <td>
          <span style="background: var(--bg-surface-subtle); padding: 4px 10px; border-radius: var(--radius-sm); font-size: 0.82rem; font-weight: 600;">
            ${product.category || product.mainCategory || 'عام'}
          </span>
        </td>
        <td style="font-weight: 800; color: var(--primary);">
          ${product.price} ${window.RIYAL_SVG}
          ${product.oldPrice ? `<div style="font-size:0.75rem; text-decoration:line-through; color:var(--text-light);">${product.oldPrice} ${window.RIYAL_SVG}</div>` : ''}
        </td>
        <td>
          <span style="font-weight: 700; color: ${product.stock > 5 ? 'var(--success)' : 'var(--danger)'};">
            ${product.stock || 0} قطعة
          </span>
        </td>
        <td>
          ${product.badge ? `<span class="badge-tag">${product.badge}</span>` : '<span style="color:var(--text-light);">-</span>'}
        </td>
        <td>
          <div class="table-actions">
            ${hasImg ? `
              <button class="btn-table-edit" data-action="dl-img" data-id="${product.id}" title="تحميل صورة الصنف (${(product.code || product.id)}.webp)" style="font-size:0.78rem; padding:4px 8px;">
                تحميل الصورة
              </button>
            ` : ''}
            <button class="btn-table-edit" data-id="${product.id}" title="تعديل بيانات المنتج">
              تعديل
            </button>
            <button class="btn-table-delete" data-id="${product.id}" title="حذف المنتج">
              حذف
            </button>
          </div>
        </td>
      `;

      // Download Image Button
      const dlBtn = tr.querySelector('[data-action="dl-img"]');
      if (dlBtn) {
        dlBtn.addEventListener('click', () => {
          const fn = (product.code || product.id) + '.webp';
          const src = StorageService.getCachedImageData(product.code) || product.image;
          downloadWebPFile(src, fn);
          showToast(`تم تنزيل صورة الصنف باسم "${fn}"`, 'success');
        });
      }

      // Edit Button
      const editBtn = tr.querySelector('.btn-table-edit[data-id]');
      if (editBtn) {
        editBtn.addEventListener('click', () => {
          loadProductIntoForm(product);
        });
      }

      // Delete Button
      const deleteBtn = tr.querySelector('.btn-table-delete');
      deleteBtn.addEventListener('click', () => {
        if (confirm(`هل أنت متأكد من رغبتك في حذف المنتج "${product.name}" نهائياً؟`)) {
          StorageService.deleteProduct(product.id);
          showToast(`تم حذف المنتج "${product.name}" بنجاح`, 'info');
          refreshAdminViews();
        }
      });

      adminProductsTableBody.appendChild(tr);
    });
  }

  /**
   * Load Product into Form for Editing
   */
  function loadProductIntoForm(product) {
    adminState.editingProductId = product.id;
    adminState.isNewImageSelected = false;
    
    prodNameInput.value = product.name || '';
    if (prodCodeInput) prodCodeInput.value = product.code || product.id || '';
    prodCategorySelect.value = product.category || product.mainCategory || '';
    prodPriceInput.value = product.price !== undefined ? product.price : 0;
    prodOldPriceInput.value = product.oldPrice || '';
    prodStockInput.value = product.stock !== undefined ? product.stock : 0;
    prodBadgeSelect.value = product.badge || '';
    prodDescInput.value = product.description || '';

    const imgSrc = StorageService.getProductImage(product);
    if (imgSrc && !imgSrc.includes('no-image.svg')) {
      setImagePreview(imgSrc);
      adminState.currentImageBase64 = imgSrc;
    } else {
      clearImagePreview();
    }

    if (formTitle) formTitle.textContent = `تعديل الصنف: ${product.name}`;
    if (formSubmitBtn) {
      formSubmitBtn.innerHTML = `
        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path></svg>
        حفظ وتحديث بيانات الصنف
      `;
    }
    if (formCancelBtn) formCancelBtn.style.display = 'inline-flex';

    // Switch to Form Tab
    switchTab('add-product');
    productForm.scrollIntoView({ behavior: 'smooth' });
    showToast(`جاري تعديل: "${product.name}"`, 'info');
  }

  // Global Quick Access to edit a product from Storefront (requires admin auth)
  window.openAdminEdit = function(productId) {
    const product = StorageService.getProductById(productId);
    if (!product) {
      showToast('لم يتم العثور على الصنف المطلوب', 'error');
      return;
    }
    if (!adminState.isAuthenticated) {
      adminState.pendingEditProductId = productId;
      openPinModal();
      return;
    }
    openAdminModal();
    loadProductIntoForm(product);
  };

  /**
   * Data & File Management Events (Tab 4)
   * Solves user's requirement to save files and restore them seamlessly
   */
  function bindDataSyncEvents() {
    // 1. Export products.json file
    if (btnExportJson) {
      btnExportJson.addEventListener('click', () => {
        StorageService.exportProductsJSON();
        showToast('تم تحميل وتصدير ملف products.json بنجاح! ضعه في مجلد data/ إذا رغبت.', 'success');
      });
    }

    // 2. Direct Save via File System Access API
    if (btnSaveFSA) {
      btnSaveFSA.addEventListener('click', async () => {
        try {
          const res = await StorageService.saveViaFileSystemAPI();
          if (res.success) {
            showToast('تم حفظ ملف products.json مباشرة في المجلد بنجاح!', 'success');
          } else if (res.fallback) {
            showToast('تم تحميل ملف products.json بنجاح (المتصفح لا يدعم الحفظ المباشر)', 'info');
          }
        } catch (err) {
          showToast('حدث خطأ أثناء محاولة حفظ الملف: ' + err.message, 'error');
        }
      });
    }

    // 3. Import products.json
    if (btnImportJsonTrigger && fileImportInput) {
      btnImportJsonTrigger.addEventListener('click', () => {
        fileImportInput.click();
      });

      fileImportInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
          try {
            const res = await StorageService.importProductsJSON(file);
            showToast(`تم استيراد ${res.count} منتج بنجاح من الملف!`, 'success');
            refreshAdminViews();
          } catch (err) {
            showToast('خطأ في استيراد الملف: ' + err.message, 'error');
          }
          fileImportInput.value = '';
        }
      });
    }

    // 4. Reset to Default Catalog
    if (btnResetDefaults) {
      btnResetDefaults.addEventListener('click', () => {
        if (confirm('هل أنت متأكد من استعادة المنتجات الافتراضية؟ سيتم استبدال البيانات الحالية بالمنتجات الأساسية.')) {
          StorageService.resetToDefaults();
          refreshAdminViews();
          showToast('تمت استعادة المنتجات الافتراضية بنجاح!', 'success');
        }
      });
    }

    // 5. Store Settings & Admin Password
    const settingsForm = document.getElementById('admin-settings-form');
    const settingStoreName = document.getElementById('setting-store-name');
    const settingWhatsapp = document.getElementById('setting-whatsapp');
    const settingPhone = document.getElementById('setting-support-phone');
    const settingEmail = document.getElementById('setting-support-email');

    const loadSettingsToForm = () => {
      const s = StorageService.getSettings();
      if (settingStoreName) settingStoreName.value = s.storeName || '';
      if (settingWhatsapp) settingWhatsapp.value = s.whatsappNumber || '';
      if (settingPhone) settingPhone.value = s.supportPhone || '';
      if (settingEmail) settingEmail.value = s.supportEmail || '';
    };
    loadSettingsToForm();

    if (settingsForm) {
      settingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const whatsappClean = (settingWhatsapp?.value || '').replace(/[^\d]/g, '');
        StorageService.saveSettings({
          storeName: settingStoreName?.value.trim() || 'متجر علي كا',
          whatsappNumber: whatsappClean || '966500000000',
          supportPhone: settingPhone?.value.trim() || '920000000',
          supportEmail: settingEmail?.value.trim() || 'support@alika-store.com'
        });
        showToast('تم حفظ إعدادات المتجر بنجاح', 'success');
      });
    }

    const passwordForm = document.getElementById('admin-password-form');
    const currentPwInput = document.getElementById('setting-current-password');
    const newPwInput = document.getElementById('setting-new-password');
    if (passwordForm) {
      passwordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const curr = currentPwInput ? currentPwInput.value.trim() : '';
        const next = newPwInput ? newPwInput.value.trim() : '';
        if (curr !== StorageService.getAdminPassword()) {
          showToast('كلمة المرور الحالية غير صحيحة', 'error');
          return;
        }
        if (next.length < 4) {
          showToast('يجب أن تكون كلمة المرور الجديدة 4 أحرف أو أرقام على الأقل', 'error');
          return;
        }
        StorageService.saveAdminPassword(next);
        if (currentPwInput) currentPwInput.value = '';
        if (newPwInput) newPwInput.value = '';
        showToast('تم تحديث كلمة مرور لوحة الإدارة بنجاح', 'success');
      });
    }
  }

  // Start Admin Module
  init();
});
