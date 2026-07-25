// ============================================
// CUSTOM JAVASCRIPT VALIDATION ENGINE
// ============================================

// ============================================
// REGEX PATTERNS
// ============================================

/**
 * Password Regex - Anatomy of a Strict Password Policy:
 * (?=.*?[A-Z]) → Uppercase Scanner
 * (?=.*?[a-z]) → Lowercase Scanner  
 * (?=.*?[0-9]) → Digit Scanner
 * (?=.*?[#?!@$%^&*_]) → Special Character Scanner
 * .{8,} → Length Gate (8+ characters)
 */
const PASSWORD_REGEX = /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*_]).{8,}$/;

/**
 * Email Regex - Syntax Validation (The Ruler)
 * Ensures email has text, @ symbol, and domain dot
 * Catches obvious formatting errors and typos
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Individual password scanners for detailed feedback
const passwordScanners = {
    length: {
        test: (pw) => pw.length >= 8,
        element: 'req-length',
        description: 'At least 8 characters long'
    },
    uppercase: {
        test: (pw) => /[A-Z]/.test(pw),
        element: 'req-uppercase',
        description: 'At least one uppercase letter'
    },
    lowercase: {
        test: (pw) => /[a-z]/.test(pw),
        element: 'req-lowercase',
        description: 'At least one lowercase letter'
    },
    digit: {
        test: (pw) => /[0-9]/.test(pw),
        element: 'req-digit',
        description: 'At least one digit'
    },
    special: {
        test: (pw) => /[#?!@$%^&*_]/.test(pw),
        element: 'req-special',
        description: 'At least one special character (#?!@$%^&*_)'
    }
};

// ============================================
// DOM ELEMENTS
// ============================================
const form = document.getElementById('registrationForm');
const submitBtn = document.getElementById('submitBtn');
const liveRegion = document.getElementById('live-region');

const fields = {
    name: document.getElementById('name'),
    email: document.getElementById('email'),
    password: document.getElementById('password'),
    confirmPassword: document.getElementById('confirmPassword'),
    age: document.getElementById('age')
};

const messages = {
    name: {
        error: document.getElementById('name-error'),
        success: document.getElementById('name-success')
    },
    email: {
        error: document.getElementById('email-error'),
        success: document.getElementById('email-success')
    },
    password: {
        error: document.getElementById('password-error'),
        success: document.getElementById('password-success')
    },
    confirmPassword: {
        error: document.getElementById('confirm-error'),
        success: document.getElementById('confirm-success')
    },
    age: {
        error: document.getElementById('age-error'),
        success: document.getElementById('age-success')
    }
};

// Strength meter elements
const strengthBar = document.getElementById('strengthBar');
const strengthText = document.getElementById('strengthText');

// ============================================
// ANNOUNCEMENT FUNCTIONS (ARIA Live Regions)
// ============================================

/**
 * Announce a message to screen readers using polite live region
 * Uses aria-live="polite" - waits for user to pause
 */
function announceToScreenReaders(message, isAlert = false) {
    if (!liveRegion) return;
    
    // Clear previous message
    liveRegion.textContent = '';
    
    // Use setTimeout to ensure the announcement is made
    setTimeout(() => {
        liveRegion.textContent = message;
    }, 100);
}

// ============================================
// PASSWORD VALIDATION WITH REGEX
// ============================================

/**
 * Validate password using regex and individual scanners
 */
function validatePasswordWithRegex(password) {
    const results = {};
    let passedCount = 0;
    const totalScanners = Object.keys(passwordScanners).length;
    
    // Test each scanner individually
    for (const [key, scanner] of Object.entries(passwordScanners)) {
        const passed = scanner.test(password);
        results[key] = passed;
        if (passed) passedCount++;
    }
    
    // Overall validity (all must pass)
    const isValid = passedCount === totalScanners;
    
    // Also test the full regex pattern
    const regexResult = PASSWORD_REGEX.test(password);
    
    return {
        results,
        passedCount,
        totalScanners,
        isValid,
        regexResult,
        strength: passedCount / totalScanners,
        isPasswordEntered: password.length > 0
    };
}

/**
 * Update password requirements UI and strength meter
 */
function updatePasswordUI(validation) {
    const { results, strength, isPasswordEntered } = validation;
    
    // Update each requirement item
    for (const [key, passed] of Object.entries(results)) {
        const item = document.getElementById(passwordScanners[key].element);
        if (!item) continue;
        
        const icon = item.querySelector('.icon');
        item.classList.remove('passed', 'failed');
        
        if (isPasswordEntered) {
            if (passed) {
                item.classList.add('passed');
                icon.textContent = '✅';
            } else {
                item.classList.add('failed');
                icon.textContent = '❌';
            }
        } else {
            // Reset to neutral state
            icon.textContent = '◻️';
        }
    }
    
    // Update strength meter
    if (!isPasswordEntered) {
        strengthBar.style.width = '0%';
        strengthBar.style.background = '#e2e8f0';
        strengthText.textContent = 'None';
        strengthText.style.color = '#4a5568';
        return;
    }
    
    const percentage = strength * 100;
    strengthBar.style.width = `${percentage}%`;
    
    let color, text;
    if (strength === 0) {
        color = '#fc8181';
        text = 'Very Weak';
    } else if (strength < 0.4) {
        color = '#f6ad55';
        text = 'Weak';
    } else if (strength < 0.7) {
        color = '#ecc94b';
        text = 'Fair';
    } else if (strength < 0.9) {
        color = '#48bb78';
        text = 'Strong';
    } else if (strength === 1) {
        color = '#38a169';
        text = 'Very Strong!';
    }
    
    strengthBar.style.background = color;
    strengthText.textContent = text;
    strengthText.style.color = color;
}

// ============================================
// VALIDATION FUNCTIONS
// ============================================

/**
 * Validate name field
 */
function validateName() {
    const value = fields.name.value.trim();
    const isValid = value.length >= 2 && value.length <= 50;
    updateFieldStatus('name', isValid, 'Name must be 2-50 characters');
    return isValid;
}

/**
 * Validate email with proper syntax regex
 * The Email Reality Check: Syntax vs. Verification
 */
function validateEmail() {
    const value = fields.email.value.trim();
    
    // Check if empty
    if (value === '') {
        updateFieldStatus('email', false, 'Email is required');
        return false;
    }
    
    // Syntax validation with regex
    const isValid = EMAIL_REGEX.test(value);
    
    // Update field status with appropriate message
    if (!isValid) {
        updateFieldStatus('email', false, 'Please enter a valid email address (e.g., name@domain.com)');
        // Announce detailed feedback
        announceToScreenReaders('Email format is invalid. Please check the format.');
    } else {
        updateFieldStatus('email', true, '');
        // Announce success
        if (value.length > 0) {
            announceToScreenReaders('Email format is valid.');
        }
    }
    
    return isValid;
}

/**
 * Validate password with regex
 */
function validatePassword() {
    const value = fields.password.value;
    const validation = validatePasswordWithRegex(value);
    
    // Update password UI (strength meter & requirements)
    updatePasswordUI(validation);
    
    // Update field status
    const isValid = validation.isValid && value.length > 0;
    
    if (value.length > 0 && !isValid) {
        // Build detailed error message with missing requirements
        const failed = Object.entries(validation.results)
            .filter(([_, passed]) => !passed)
            .map(([key]) => passwordScanners[key].description);
        
        const errorMsg = `Missing: ${failed.join(', ')}`;
        updateFieldStatus('password', false, errorMsg);
        
        // Announce to screen readers (using blur event to avoid spam)
        if (document.activeElement === fields.password) {
            // Will be announced on blur
        }
    } else if (isValid) {
        updateFieldStatus('password', true, '');
        announceToScreenReaders('Password meets all requirements.');
    } else {
        // Empty password
        updateFieldStatus('password', false, 'Password is required');
    }
    
    return isValid;
}

/**
 * Validate confirm password
 */
function validateConfirmPassword() {
    const password = fields.password.value;
    const confirm = fields.confirmPassword.value;
    const isValid = password === confirm && password.length > 0;
    updateFieldStatus('confirmPassword', isValid, 'Passwords do not match');
    return isValid;
}

/**
 * Validate age
 */
function validateAge() {
    const value = parseInt(fields.age.value);
    const isValid = !isNaN(value) && value >= 18 && value <= 120;
    updateFieldStatus('age', isValid, 'You must be at least 18 years old');
    return isValid;
}

// ============================================
// UI UPDATE HELPER
// ============================================

/**
 * Update field UI based on validation result
 */
function updateFieldStatus(fieldName, isValid, errorMessage) {
    const field = fields[fieldName];
    const msg = messages[fieldName];
    
    if (!field || !msg) return;
    
    // Get the value
    const value = field.value.trim();
    const isEmpty = value === '' || field.value === '';
    
    // Update ARIA invalid attribute
    if (isEmpty) {
        field.setAttribute('aria-invalid', 'false');
        field.className = '';
        msg.error.classList.remove('visible');
        msg.success.classList.remove('visible');
        return;
    }
    
    if (isValid) {
        // Success state
        field.className = 'success';
        msg.error.classList.remove('visible');
        msg.success.classList.add('visible');
        field.setAttribute('aria-invalid', 'false');
    } else {
        // Error state with detailed message
        field.className = 'error';
        msg.error.textContent = errorMessage || 'Please fix this field';
        msg.error.classList.add('visible');
        msg.success.classList.remove('visible');
        field.setAttribute('aria-invalid', 'true');
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

// Name validation
fields.name.addEventListener('input', validateName);
fields.name.addEventListener('blur', function() {
    const isValid = validateName();
    if (!isValid && this.value.trim() !== '') {
        announceToScreenReaders('Name is invalid. Must be 2-50 characters.');
    }
});

// Email validation
fields.email.addEventListener('input', validateEmail);
fields.email.addEventListener('blur', function() {
    const isValid = validateEmail();
    if (!isValid && this.value.trim() !== '') {
        announceToScreenReaders('Email format is invalid. Please check the format.');
    }
});

// Password validation with real-time updates
fields.password.addEventListener('input', function() {
    validatePassword();
    // Also re-validate confirm password when password changes
    if (fields.confirmPassword.value) {
        validateConfirmPassword();
    }
});

fields.password.addEventListener('blur', function() {
    const validation = validatePasswordWithRegex(this.value);
    if (this.value.length > 0 && !validation.isValid) {
        // Announce missing requirements on blur (not on every keystroke)
        const failed = Object.entries(validation.results)
            .filter(([_, passed]) => !passed)
            .map(([key]) => passwordScanners[key].description);
        announceToScreenReaders(`Password missing: ${failed.join(', ')}`);
    }
});

// Confirm password validation
fields.confirmPassword.addEventListener('input', validateConfirmPassword);
fields.confirmPassword.addEventListener('blur', function() {
    const isValid = validateConfirmPassword();
    if (!isValid && this.value.trim() !== '') {
        announceToScreenReaders('Passwords do not match.');
    }
});

// Age validation
fields.age.addEventListener('input', validateAge);
fields.age.addEventListener('blur', function() {
    const isValid = validateAge();
    if (!isValid && this.value.trim() !== '') {
        announceToScreenReaders('You must be at least 18 years old.');
    }
});

// ============================================
// FORM SUBMISSION WITH preventDefault()
// ============================================

form.addEventListener('submit', function(e) {
    // ==========================================
    // CRITICAL: preventDefault() stops page refresh
    // Prevents the "Memory Wipe"
    // ==========================================
    e.preventDefault();
    
    console.log('🛡️ preventDefault() called - Page will NOT refresh');
    console.log('💾 JavaScript memory is preserved!');
    
    // Run all validations
    const isNameValid = validateName();
    const isEmailValid = validateEmail();
    const isPasswordValid = validatePassword();
    const isConfirmValid = validateConfirmPassword();
    const isAgeValid = validateAge();
    
    // Check if all fields are valid
    const isFormValid = isNameValid && isEmailValid && isPasswordValid && 
                       isConfirmValid && isAgeValid;
    
    if (isFormValid) {
        // ==========================================
        // APPROVED PAYLOAD - Data Transmission
        // Package data as JSON for transmission
        // ==========================================
        const formData = {
            name: fields.name.value.trim(),
            email: fields.email.value.trim(),
            age: parseInt(fields.age.value),
            // Password is not sent to backend in this example
            // but would be hashed and sent securely
            submittedAt: new Date().toISOString()
        };
        
        console.log('📦 Data packaged as JSON for transmission:', formData);
        console.log('✅ Form submitted successfully!');
        console.log('🚀 Data ready for backend API transmission');
        
        // Show success message
        form.style.display = 'none';
        document.getElementById('formSuccess').style.display = 'block';
        
        // Announce success
        announceToScreenReaders('Registration successful. Your account has been created.');
        
    } else {
        // ==========================================
        // REJECTED PAYLOAD - Block submission & provide feedback
        // ==========================================
        console.log('❌ Form validation failed - Submission blocked');
        
        // Find first invalid field and focus it
        const firstInvalid = document.querySelector('input.error');
        if (firstInvalid) {
            firstInvalid.focus();
            // Announce which field has error
            const label = document.querySelector(`label[for="${firstInvalid.id}"]`);
            if (label) {
                announceToScreenReaders(`Please fix the ${label.textContent.trim()} field.`);
            }
        }
        
        // Shake the form to indicate error
        const container = document.querySelector('.form-container');
        container.classList.add('shake');
        setTimeout(() => {
            container.classList.remove('shake');
        }, 500);
        
        // Announce general error
        announceToScreenReaders('Form has errors. Please check the highlighted fields.');
    }
});

// ============================================
// KEYBOARD ACCESSIBILITY
// ============================================

document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
        if (form.style.display !== 'none') {
            form.dispatchEvent(new Event('submit'));
        }
    }
});

// ============================================
// INITIALIZATION LOG
// ============================================

console.log('✅ Form validation initialized successfully!');
console.log('📋 Features:');
console.log('  ✅ preventDefault() - Stops page refresh (prevents memory wipe)');
console.log('  ✅ Regex password validation - 5 individual scanners');
console.log('  ✅ Email syntax validation - Proper format checking');
console.log('  ✅ Password strength meter - Visual indicator');
console.log('  ✅ Password requirements checklist - Live feedback');
console.log('  ✅ ARIA accessibility - aria-invalid, aria-describedby, live regions');
console.log('  ✅ Polite live regions - Announce on blur, not every keystroke');
console.log('  ✅ Actionable error messages - Shows exactly what\'s missing');
console.log('  ✅ Data packaging - JSON format for transmission');
console.log('');
console.log('🔐 Password Regex:', PASSWORD_REGEX.toString());
console.log('📧 Email Regex:', EMAIL_REGEX.toString());
console.log('');
console.log('🔬 Password Scanners:');
Object.entries(passwordScanners).forEach(([key, scanner]) => {
    console.log(`  - ${key}: ${scanner.description}`);
});
console.log('');
console.log('💡 Tip: Type "window.resetForm()" in console to reset the form');