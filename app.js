/* 
  =========================================
  AEROFROST - CLIENT INTERACTION ENGINE
  VANILLA ES6+ JAVASCRIPT & SUPABASE INTEGRATION
  =========================================
*/

// 1. IMPORT SUPABASE CLIENT VIA CDN (ESM Format)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

// 2. SUPABASE INITIALIZATION & CONFIGURATION
// Replace these with your actual Supabase Project URL and Public Anon Key in production
const SUPABASE_URL = 'https://eektbobeoprouetalmdx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVla3Rib2Jlb3Byb3VldGFsbWR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzNzA1ODYsImV4cCI6MjA5NDk0NjU4Nn0.XAAMX7xIOGsB58jIFvYgExL3VYvoRn0Qe7aueUFoMr0';

let supabase = null;
let isDemoMode = false;

// Graceful Initialization: Detect empty placeholders to run in responsive "Demo Mode"
if (
  !SUPABASE_URL || 
  !SUPABASE_ANON_KEY || 
  SUPABASE_URL.startsWith('YOUR_') || 
  SUPABASE_ANON_KEY.startsWith('YOUR_')
) {
  console.warn(
    'AeroFrost Warning: Running in local "Demo Mode" because active Supabase credentials are not configured.\n' +
    'Please replace YOUR_SUPABASE_PROJECT_URL and YOUR_SUPABASE_ANON_KEY in app.js with your actual project keys to enable real-time order saving.'
  );
  isDemoMode = true;
} else {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (error) {
    console.error('AeroFrost: Failed to initialize Supabase client. Defaulting to Demo Mode.', error);
    isDemoMode = true;
  }
}

// 3. DOM ELEMENT REFERENCES
const modalOverlay = document.getElementById('checkout-modal');
const modalProductName = document.getElementById('modal-product-name');
const modalProductPrice = document.getElementById('modal-product-price');
const closeBtn = document.getElementById('close-modal-btn');
const successCloseBtn = document.getElementById('success-close-btn');

const codForm = document.getElementById('cod-form');
const submitBtn = document.getElementById('submit-order');
const successState = document.getElementById('modal-success-state');

// Success fields
const successProductName = document.getElementById('success-product-name');
const successProductPrice = document.getElementById('success-product-price');
const successCustomerName = document.getElementById('success-customer-name');

// Current Order Context State
const currentOrder = {
  productName: '',
  productPrice: ''
};

// 4. INTERSECTION OBSERVER FOR MOBILE SCROLL REVEALS
const initScrollReveal = () => {
  const revealElements = document.querySelectorAll('.reveal-on-scroll');
  
  const observerOptions = {
    root: null,
    threshold: 0.1, // Element is 10% visible
    rootMargin: '0px 0px -50px 0px' // Offset triggers slightly before viewport bottom
  };

  const observer = new IntersectionObserver((entries, observerInstance) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('fade-up');
        observerInstance.unobserve(entry.target); // Trigger only once
      }
    });
  }, observerOptions);

  revealElements.forEach(el => observer.observe(el));
};

// 5. MODAL WORKFLOW ACTIONS
const openCheckoutModal = (name, price) => {
  currentOrder.productName = name;
  currentOrder.productPrice = price;

  // Pre-fill read-only summary badges in checkout
  modalProductName.textContent = name;
  modalProductPrice.textContent = price;

  // Show modal and freeze background scroll for fluid mobile experience
  modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
};

const closeCheckoutModal = () => {
  modalOverlay.classList.remove('active');
  document.body.style.overflow = '';
  
  // Clean up form & status fields when closed
  setTimeout(() => {
    codForm.reset();
    codForm.style.display = 'flex';
    successState.style.display = 'none';
    
    // Clear validation error highlights if any
    const inputs = codForm.querySelectorAll('.form-control');
    inputs.forEach(input => {
      input.style.borderColor = '';
      input.style.boxShadow = '';
    });
    
    // Restore button settings
    submitBtn.disabled = false;
    submitBtn.querySelector('span').textContent = 'Confirm COD Order';
  }, 400);
};

// 6. EVENT DELEGATION & CLICK LISTENERS
const initClickListeners = () => {
  // Delegate clicks on "Buy Now" buttons in product cards
  document.body.addEventListener('click', (e) => {
    const buyButton = e.target.closest('.buy-btn') || (e.target.classList.contains('buy-btn') ? e.target : null);
    
    if (buyButton) {
      // Find parent product card to pull metadata
      const productCard = buyButton.closest('.product-card');
      if (productCard) {
        const productName = productCard.getAttribute('data-product-name');
        const productPrice = productCard.getAttribute('data-product-price');
        openCheckoutModal(productName, productPrice);
      }
    }
  });

  // Modal Closing Triggers
  closeBtn.addEventListener('click', closeCheckoutModal);
  successCloseBtn.addEventListener('click', closeCheckoutModal);

  // Close modal when clicking on background backdrop (overlay only, not modal card)
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      closeCheckoutModal();
    }
  });

  // Close modal on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
      closeCheckoutModal();
    }
  });
};

// 7. SECURE MOBILE FORM VALIDATION
const validateMobileForm = (formData) => {
  let isValid = true;
  const errors = [];

  // Reset helper border markers
  const inputs = codForm.querySelectorAll('.form-control');
  inputs.forEach(input => {
    input.style.borderColor = '';
    input.style.boxShadow = '';
  });

  // Full Name validation
  if (!formData.fullName.trim()) {
    const nameInput = document.getElementById('full-name');
    nameInput.style.borderColor = 'rgba(255, 77, 77, 0.6)';
    nameInput.style.boxShadow = '0 0 10px rgba(255, 77, 77, 0.2)';
    errors.push('Full Name is required.');
    isValid = false;
  }

  // Mobile Number validation (Exactly 10 numeric digits for Indian standard orders)
  const phonePattern = /^[0-9]{10}$/;
  const cleanPhone = formData.mobileNumber.replace(/\s+/g, ''); // strip spacing
  if (!phonePattern.test(cleanPhone)) {
    const phoneInput = document.getElementById('mobile-number');
    phoneInput.style.borderColor = 'rgba(255, 77, 77, 0.6)';
    phoneInput.style.boxShadow = '0 0 10px rgba(255, 77, 77, 0.2)';
    errors.push('Please enter a valid 10-digit mobile number.');
    isValid = false;
  }

  // Delivery Address validation
  if (!formData.address.trim()) {
    const addressInput = document.getElementById('delivery-address');
    addressInput.style.borderColor = 'rgba(255, 77, 77, 0.6)';
    addressInput.style.boxShadow = '0 0 10px rgba(255, 77, 77, 0.2)';
    errors.push('Delivery Address is required.');
    isValid = false;
  }

  // Email format verification (Only check if optional email was inputted)
  if (formData.email.trim()) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(formData.email.trim())) {
      const emailInput = document.getElementById('email-address');
      emailInput.style.borderColor = 'rgba(255, 77, 77, 0.6)';
      emailInput.style.boxShadow = '0 0 10px rgba(255, 77, 77, 0.2)';
      errors.push('Please enter a valid email address.');
      isValid = false;
    }
  }

  if (!isValid) {
    alert(errors.join('\n'));
  }

  return isValid;
};

// 8. DATABASE SUBMISSION & STATE CONTROL
const handleOrderSubmission = async (e) => {
  e.preventDefault();

  // Grab form element details
  const fullNameVal = document.getElementById('full-name').value;
  const mobileVal = document.getElementById('mobile-number').value;
  const emailVal = document.getElementById('email-address').value;
  const addressVal = document.getElementById('delivery-address').value;

  const payload = {
    fullName: fullNameVal,
    mobileNumber: mobileVal,
    email: emailVal,
    address: addressVal,
    productName: currentOrder.productName,
    productPrice: currentOrder.productPrice
  };

  // Perform client validation
  if (!validateMobileForm(payload)) {
    return;
  }

  // 1. Lock submit button to prevent double-click orders
  submitBtn.disabled = true;
  submitBtn.querySelector('span').textContent = 'Processing...';

  // 2. Perform Database Transaction
  try {
    if (isDemoMode) {
      // Simulate API latency delay in Demo Mode
      await new Promise(resolve => setTimeout(resolve, 1500));
      console.log('AeroFrost Demo: Form submitted successfully.', payload);
      revealSuccessState(payload);
    } else {
      // Direct integration into Supabase DB
      const { data, error } = await supabase
        .from('orders')
        .insert([
          {
            product_name: payload.productName,
            product_price: payload.productPrice,
            full_name: payload.fullName,
            mobile_number: payload.mobileNumber,
            email: payload.email || null,
            delivery_address: payload.address,
            status: 'pending'
          }
        ]);

      if (error) {
        throw error;
      }

      console.log('AeroFrost: Order saved successfully to Supabase.', data);
      revealSuccessState(payload);
    }
  } catch (error) {
    console.error('AeroFrost Database Error:', error);
    alert('Oops! We encountered an error processing your request. Please check your network and try again.');
    
    // Re-enable and reset button state
    submitBtn.disabled = false;
    submitBtn.querySelector('span').textContent = 'Confirm COD Order';
  }
};

// 9. REVEAL ORDER SUCCESS VIEW
const revealSuccessState = (formData) => {
  // Populate details summary panel
  successProductName.textContent = formData.productName;
  successProductPrice.textContent = formData.productPrice;
  successCustomerName.textContent = formData.fullName;

  // Swap Form layout to Success Checkmark confirmation panel smoothly
  codForm.style.display = 'none';
  successState.style.display = 'flex';
  
  // Auto scroll modal container to the top
  const container = document.querySelector('.modal-container');
  if (container) {
    container.scrollTop = 0;
  }
};

// 10. INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  initClickListeners();
  codForm.addEventListener('submit', handleOrderSubmission);
});
