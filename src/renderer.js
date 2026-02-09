const form = document.getElementById('settings-form');
const resetBtn = document.getElementById('reset-btn');
const clearCacheBtn = document.getElementById('clear-cache-btn');
const cancelBtn = document.getElementById('cancel-btn');
const toast = document.getElementById('toast');

let currentSettings = null;

function showToast(message, duration = 3000) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

// Load current settings
window.electronAPI.getSettings().then(settings => {
  if (settings) {
    currentSettings = settings;
    if (settings.url) {
      cancelBtn.style.display = 'flex';
    }
    document.getElementById('url').value = settings.url || '';
    document.getElementById('name').value = settings.name || '';
    document.getElementById('userAgent').value = settings.userAgent || '';
    document.getElementById('darkMode').checked = settings.darkMode || false;
    document.getElementById('hideMenuBar').checked = settings.hideMenuBar || false;
    document.getElementById('customCSS').value = settings.customCSS || '';
    document.getElementById('customJS').value = settings.customJS || '';
  }
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const submitBtn = form.querySelector('button[type="submit"]');
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i data-lucide="loader-2" class="spin"></i> جاري الحفظ...';
  lucide.createIcons();

  const settings = {
    url: document.getElementById('url').value,
    name: document.getElementById('name').value,
    userAgent: document.getElementById('userAgent').value,
    darkMode: document.getElementById('darkMode').checked,
    hideMenuBar: document.getElementById('hideMenuBar').checked,
    customCSS: document.getElementById('customCSS').value,
    customJS: document.getElementById('customJS').value,
  };

  await window.electronAPI.saveSettings(settings);
});

resetBtn.addEventListener('click', async () => {
  if (confirm('هل أنت متأكد من رغبتك في إعادة تعيين كافة الإعدادات؟')) {
    await window.electronAPI.resetSettings();
    showToast('تمت إعادة التعيين بنجاح');
  }
});

cancelBtn.addEventListener('click', () => {
  if (currentSettings && currentSettings.url) {
    window.electronAPI.saveSettings(currentSettings);
  }
});

clearCacheBtn.addEventListener('click', async () => {
  const originalHTML = clearCacheBtn.innerHTML;
  clearCacheBtn.disabled = true;
  clearCacheBtn.innerHTML = '<i data-lucide="loader-2" class="spin"></i>';
  lucide.createIcons();

  await window.electronAPI.clearCache();

  clearCacheBtn.disabled = false;
  clearCacheBtn.innerHTML = originalHTML;
  lucide.createIcons();

  showToast('تم مسح التخزين المؤقت بنجاح');
});
