'use strict';

document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('onboardingForm');
  const container = document.getElementById('onboardingContainer');
  if (!form || !container) return;

  // Stamp form loaded timestamp for spam checks
  const stamp = form.querySelector('input[name="formLoadedAt"]');
  if (stamp) stamp.value = String(Date.now());

  const MAX_SIZE = 4 * 1024 * 1024; // Keep in step with maxUploadBytes in server/config.js
  const ALLOWED_EXTS = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'];

  /** Show or clear the message under a field, and tie the two together for screen readers. */
  function setFieldError(name, msg) {
    const slot = form.querySelector('[data-error-for="' + name + '"]');
    const input = form.querySelector('[name="' + name + '"]');
    if (slot) slot.textContent = msg;
    if (!input) return;
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      if (slot) {
        slot.id = name + '-error';
        input.setAttribute('aria-describedby', slot.id);
      }
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }

  // Selected files cache
  const fileCache = {};

  // Set while a registered profile still has files to upload. A retry resumes from
  // here: registering again would be refused as a duplicate and strand the files.
  let pendingUpload = null;
  // The exact file last sent for each field, so a replacement is sent again.
  const uploadedFiles = {};
  let registeredAs = 'Employee';

  // Tab switcher action
  const tabEmployee = document.getElementById('tabEmployee');
  const tabIntern = document.getElementById('tabIntern');
  const onboardingType = document.getElementById('onboardingType');
  const onboardingRecordType = document.getElementById('onboardingRecordType');

  /** One place decides Employee or Intern: the two buttons and the hidden fields always agree. */
  function setType(type) {
    const intern = type === 'intern';
    tabEmployee.classList.toggle('active', !intern);
    tabIntern.classList.toggle('active', intern);
    tabEmployee.setAttribute('aria-pressed', String(!intern));
    tabIntern.setAttribute('aria-pressed', String(intern));
    onboardingType.value = intern ? 'intern' : 'employee';
    onboardingRecordType.value = intern ? 'Intern' : 'Employee';
  }
  // Kept with this page in the tab's history, so coming back to the form does not change the choice.
  const remembered = () => (history.state && history.state.hrType) || 'employee';
  setType(remembered());
  [[tabEmployee, 'employee'], [tabIntern, 'intern']].forEach(([button, type]) =>
    button.addEventListener('click', () => {
      setType(type);
      history.replaceState({ hrType: type }, '');
    })
  );

  // The details are only asked for, and only required, when the answer is Yes
  const expDetailsSec = document.getElementById('experienceDetailsSection');
  const EXP_FIELDS = ['previousOrganization', 'previousDesignation', 'previousStartDate', 'previousEndDate', 'previousDuration', 'keyResponsibilities'];
  function showExperience() {
    const yes = form.querySelector('input[name="previousExperience"]:checked').value === 'Yes';
    expDetailsSec.style.display = yes ? 'block' : 'none';
    EXP_FIELDS.forEach((id) => {
      const el = document.getElementById(id);
      el.required = yes;
      if (!yes) {
        el.value = '';
        setFieldError(id, '');
      }
    });
  }
  form.querySelectorAll('input[name="previousExperience"]').forEach((radio) => radio.addEventListener('change', showExperience));

  // A browser puts typed answers back after Back or Reload without saying so: read them again.
  window.addEventListener('pageshow', () => {
    setType(remembered());
    showExperience();
  });

  // A message goes as soon as the answer changes. Submit checks everything again.
  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') && e.target.type !== 'file') setFieldError(e.target.name, '');
  });

  document.getElementById('hrSubmitBtn').disabled = false;

  const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
  const NAME_RE = /^[A-Za-z\s.'-]+$/;
  const PIN_RE = /^\d{6}$/;
  const PAN_RE = /^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/;
  const IFSC_RE = /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/;
  const ACCOUNT_RE = /^\d{9,18}$/;
  const GRAD_YEAR_RE = /^(19[5-9]\d|20[0-5]\d)$/;

  function validate10DigitPhone(val) {
    if (!val) return false;
    const digits = String(val).replace(/\D/g, '');
    if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return true;
    if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) return true;
    if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) return true;
    return false;
  }

  // Real-time input formatters and limiters
  const panInput = document.getElementById('pan');
  if (panInput) {
    panInput.addEventListener('input', function() {
      panInput.value = panInput.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10);
    });
  }
  const ifscInput = document.getElementById('ifsc');
  if (ifscInput) {
    ifscInput.addEventListener('input', function() {
      ifscInput.value = ifscInput.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 11);
    });
  }
  const phoneInput = document.getElementById('phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', function() {
      phoneInput.value = phoneInput.value.replace(/\D/g, '').slice(0, 10);
    });
  }
  const emPhoneInput = document.getElementById('emergencyContactPhone');
  if (emPhoneInput) {
    emPhoneInput.addEventListener('input', function() {
      emPhoneInput.value = emPhoneInput.value.replace(/\D/g, '').slice(0, 10);
    });
  }
  const pinInput = document.getElementById('pinCode');
  if (pinInput) {
    pinInput.addEventListener('input', function() {
      pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 6);
    });
  }
  const accInput = document.getElementById('accountNumber');
  if (accInput) {
    accInput.addEventListener('input', function() {
      accInput.value = accInput.value.replace(/\D/g, '').slice(0, 18);
    });
  }
  const gradInput = document.getElementById('graduationYear');
  if (gradInput) {
    gradInput.addEventListener('input', function() {
      gradInput.value = gradInput.value.replace(/\D/g, '').slice(0, 4);
    });
  }
  const uanInput = document.getElementById('uanPfDetails');
  if (uanInput) {
    uanInput.addEventListener('input', function() {
      uanInput.value = uanInput.value.replace(/\D/g, '').slice(0, 12);
    });
  }

  // Global Validation Function
  let clientErrors = [];
  function validateAllFields() {
    let isValid = true;
    let firstErrorEl = null;
    clientErrors = [];

    function markError(input, msg) {
      setFieldError(input.name, msg);
      isValid = false;
      clientErrors.push(msg);
      if (!firstErrorEl) firstErrorEl = input;
    }

    form.querySelectorAll('[name]').forEach(input => {
      const fieldName = input.name;
      if (fieldName === 'website' || fieldName === 'formLoadedAt' || fieldName === 'type' || fieldName === 'recordType') return;

      setFieldError(fieldName, '');

      if (input.type === 'file') {
        if (input.required && !fileCache[fieldName]) {
          markError(input, 'This file is required.');
        }
        return;
      }

      if (input.type === 'checkbox') {
        if (input.required && !input.checked) {
          markError(input, 'This declaration is required.');
        }
        return;
      }

      const val = (input.value || '').trim();

      if (input.required && !val) {
        markError(input, 'This field is required.');
        return;
      }

      if (!val) return; // Optional empty field

      // Field-specific restrictions
      if (['name', 'preferredName', 'emergencyContactName', 'bankAccountHolderName'].includes(fieldName)) {
        if (!NAME_RE.test(val)) {
          markError(input, 'Name cannot contain numbers or special characters.');
          return;
        }
      }

      if (['city', 'state'].includes(fieldName)) {
        if (!NAME_RE.test(val)) {
          markError(input, 'City/State cannot contain numbers.');
          return;
        }
      }

      if (fieldName === 'emergencyContactRelationship') {
        if (!NAME_RE.test(val)) {
          markError(input, 'Relationship cannot contain numbers.');
          return;
        }
      }

      if (['phone', 'emergencyContactPhone'].includes(fieldName)) {
        if (!validate10DigitPhone(val)) {
          markError(input, 'Enter a valid 10-digit mobile number.');
          return;
        }
      }

      if (fieldName === 'personalEmail' || input.type === 'email') {
        if (!EMAIL_RE.test(val)) {
          markError(input, 'Enter a valid email address.');
          return;
        }
      }

      if (fieldName === 'pinCode') {
        if (!PIN_RE.test(val)) {
          markError(input, 'PIN code must be exactly 6 digits.');
          return;
        }
      }

      if (fieldName === 'pan') {
        if (!PAN_RE.test(val)) {
          markError(input, 'Enter a valid 10-character PAN (e.g. ABCDE1234F).');
          return;
        }
      }

      if (fieldName === 'ifsc') {
        if (!IFSC_RE.test(val)) {
          markError(input, 'Enter a valid 11-character IFSC (e.g. HDFC0000240).');
          return;
        }
      }

      if (fieldName === 'accountNumber') {
        if (!ACCOUNT_RE.test(val)) {
          markError(input, 'Account number must be 9 to 18 digits.');
          return;
        }
      }

      if (fieldName === 'graduationYear') {
        if (!GRAD_YEAR_RE.test(val)) {
          markError(input, 'Enter a valid 4-digit graduation year.');
          return;
        }
      }

      if (fieldName === 'uanPfDetails' && val) {
        if (!/^\d{12}$/.test(val)) {
          markError(input, 'UAN must be a 12-digit number.');
          return;
        }
      }

      if (input.minLength > 0 && val.length < input.minLength) {
        markError(input, 'Please enter at least ' + input.minLength + ' characters.');
        return;
      }
    });

    if (firstErrorEl) {
      firstErrorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstErrorEl.focus();
    }

    return isValid;
  }

  // Helper to format file preview
  function updateFilePreview(inputEl) {
    const fieldName = inputEl.name;
    const previewContainer = form.querySelector('[data-preview-for="' + fieldName + '"]');
    if (!previewContainer) return;
    previewContainer.innerHTML = '';

    const file = fileCache[fieldName];
    if (!file) {
      inputEl.value = ''; // Reset actual file input
      inputEl.style.display = 'block';
      return;
    }

    inputEl.style.display = 'none';

    const wrap = document.createElement('div');
    wrap.className = 'hr-file-preview-card';
    
    const info = document.createElement('span');
    info.className = 'hr-file-name-label';
    info.textContent = file.name + ' (' + (file.size / 1024 / 1024).toFixed(2) + ' MB)';
    wrap.appendChild(info);

    const actions = document.createElement('div');
    actions.className = 'hr-file-actions';

    // View option
    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'hr-view-btn';
    viewBtn.textContent = 'View';
    viewBtn.addEventListener('click', function () {
      const url = URL.createObjectURL(file);
      if (file.type.startsWith('image/') || file.type === 'application/pdf') {
        window.open(url, '_blank');
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    });
    actions.appendChild(viewBtn);

    // Remove option
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'hr-remove-btn';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', function () {
      delete fileCache[fieldName];
      updateFilePreview(inputEl);
    });
    actions.appendChild(removeBtn);

    wrap.appendChild(actions);
    previewContainer.appendChild(wrap);
  }

  // Attach listeners to file inputs
  form.querySelectorAll('input[type="file"]').forEach(function (input) {
    input.addEventListener('change', function (e) {
      const file = e.target.files[0];
      const fieldName = input.name;
      setFieldError(fieldName, '');

      if (!file) return;

      // Validate extension
      const ext = '.' + file.name.split('.').pop().toLowerCase();
      if (!ALLOWED_EXTS.includes(ext)) {
        setFieldError(fieldName, 'Invalid file type. Only PDF, DOC, DOCX, JPG, JPEG, and PNG are allowed.');
        input.value = '';
        return;
      }

      // Validate size
      if (file.size > MAX_SIZE) {
        setFieldError(fieldName, 'File is larger than the 4 MB limit.');
        input.value = '';
        return;
      }

      fileCache[fieldName] = file;
      updateFilePreview(input);
    });
  });

  // Form Submit Handler
  // A timeout answers with a web page, not JSON. Say something a person can act on.
  function readReply(res) {
    return res.json()
      .catch(() => ({ ok: false, error: 'The server did not reply properly. Please contact the HR team before trying again' }))
      .then(data => ({ status: res.status, data }));
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    
    if (!validateAllFields()) {
      const statusEl = form.querySelector('[data-form-status]');
      if (statusEl) {
        const n = clientErrors.length;
        statusEl.textContent = n === 1
          ? 'One field needs your attention. It is marked above.'
          : `${n} fields need your attention. They are marked above.`;
        statusEl.className = 'form-status is-error';
      }
      return;
    }

    const submitBtn = document.getElementById('hrSubmitBtn');
    submitBtn.disabled = true;

    if (pendingUpload) {
      // Files may have been removed, replaced or added since the last attempt.
      const remaining = Object.keys(fileCache).filter(name => uploadedFiles[name] !== fileCache[name]);
      uploadFilesSequential(pendingUpload.registration, remaining, 0);
      return;
    }

    submitBtn.textContent = 'Sending';
    
    const statusEl = form.querySelector('[data-form-status]');
    if (statusEl) {
      statusEl.textContent = 'Registering profile on secure server...';
      statusEl.className = 'form-status';
    }

    // Build registration payload
    const formData = new FormData(form);
    const metaPayload = {};
    formData.forEach((value, key) => {
      const element = form.querySelector('[name="' + key + '"]');
      if (!element) return;
      if (element.type === 'file') return; // Skip files in register call
      
      if (element.type === 'checkbox') {
        metaPayload[key] = element.checked;
      } else {
        metaPayload[key] = value;
      }
    });

    // Ensure all checkboxes in form are explicitly assigned
    form.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      if (cb.name) {
        metaPayload[cb.name] = cb.checked;
      }
    });

    // Explicitly set the type and recordType parameters from hidden tab input value
    const selectedType = onboardingType ? onboardingType.value : 'employee';
    metaPayload.type = selectedType;
    metaPayload.recordType = selectedType === 'intern' ? 'Intern' : 'Employee';

    // Set radio select
    const expRadio = form.querySelector('input[name="previousExperience"]:checked');
    metaPayload.previousExperience = expRadio ? expRadio.value : 'No';

    fetch('/api/hr/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(metaPayload)
    })
    .then(readReply)
    .then(res => {
      try {
        if (res.status !== 200 || !res.data.ok) {
          // Highlight returned field errors
          let firstErrEl = null;
          const errorDetails = [];
          if (res.data && res.data.errors && typeof res.data.errors === 'object') {
            for (const [errField, errMsg] of Object.entries(res.data.errors)) {
              errorDetails.push(errMsg);
              setFieldError(errField, errMsg);
              if (!firstErrEl) firstErrEl = form.querySelector('[name="' + errField + '"]');
            }
            if (firstErrEl) {
              firstErrEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
              firstErrEl.focus();
            }
          }
          const fullErrMsg = errorDetails.length > 0
            ? 'Please correct: ' + errorDetails.join(' | ')
            : (res.data.error || 'Please correct the highlighted fields and try again.');
          throw new Error(fullErrMsg);
        }

        const regData = res.data;
        if (regData.duplicate) {
          showDuplicateScreen();
          return;
        }
        // Without a record there is nothing to attach documents to.
        if (!regData.recordId) {
          throw new Error('Your details were not saved. Please click Submit again, or contact the HR team.');
        }

        registeredAs = metaPayload.recordType;
        const fileFields = Object.keys(fileCache);
        uploadFilesSequential(regData, fileFields, 0);
      } catch (innerErr) {
        console.error("Registration error:", innerErr);
        if (statusEl) {
          statusEl.textContent = innerErr.message;
          statusEl.className = 'form-status is-error';
        }
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit information';
      }
    })
    .catch(err => {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit information';
      if (statusEl) {
        statusEl.textContent = err.message || 'Server error. Please verify input details and try again.';
        statusEl.className = 'form-status is-error';
      }
    });
  });

  // Folder structure map matching Apps Script subfolders
  const FOLDER_MAPPING = {
    profilePhoto: 'Profile Photo',
    resume: 'Resume',
    panCard: 'Identity Documents',
    identityProof: 'Identity Documents',
    addressProof: 'Address Documents',
    educationalCertificates: 'Education Documents',
    previousEmploymentDocuments: 'Employment Documents',
    bankProof: 'Bank Documents',
    otherDocuments: 'Other Documents'
  };

  // Upload files sequentially to avoid concurrent Drive locks, using a clean status UI
  function uploadFilesSequential(registration, fields, index) {
    const statusEl = form.querySelector('[data-form-status]');
    const submitBtn = document.getElementById('hrSubmitBtn');
    
    submitBtn.textContent = 'Sending';
    if (statusEl) {
      statusEl.textContent = 'Uploading documents to secure folders. Please do not close this window...';
      statusEl.className = 'form-status';
    }

    if (index >= fields.length) {
      pendingUpload = null;
      showSuccessScreen(registration.recordId);
      return;
    }

    pendingUpload = { registration, fields, index };

    const fieldName = fields[index];
    const file = fileCache[fieldName];
    const subfolder = FOLDER_MAPPING[fieldName];

    const uData = new FormData();
    uData.append('folderId', registration.folderId);
    uData.append('uploadToken', registration.uploadToken);
    uData.append('subfolderName', subfolder);
    uData.append('file', file);

    fetch('/api/hr/upload', {
      method: 'POST',
      body: uData
    })
    .then(readReply)
    .then(res => {
      if (res.status !== 200 || !res.data.ok) {
        throw Object.assign(new Error(res.data.error || ''), { status: res.status });
      }
      uploadedFiles[fieldName] = file;
      // Proceed to next upload
      uploadFilesSequential(registration, fields, index + 1);
    })
    .catch(err => {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit information';
      // The details are already saved, so changing them here would do nothing.
      form.querySelectorAll('input:not([type="file"]), select, textarea').forEach((el) => { el.disabled = true; });
      tabEmployee.disabled = tabIntern.disabled = true;

      const refused = err.status === 400 || err.status === 403;
      const why = refused ? err.message.replace(/\.$/, '') + '.' : 'This document was not sent.';
      const next = err.status === 403 ? '' : err.status === 400 ? ' Please choose another file and press Submit again.' : ' Please check your connection and press Submit again.';
      setFieldError(fieldName, why);
      const card = form.querySelector('[data-preview-for="' + fieldName + '"]');
      const label = form.querySelector('label[for="' + fieldName + '"]').firstChild.textContent.trim();
      if (statusEl) {
        statusEl.textContent = 'Your details are saved, but one document is not: ' + label + '. ' + why + next + ' To change any of your details, contact the HR team.';
        statusEl.className = 'form-status is-error';
      }
      card.closest('.field').scrollIntoView({ behavior: 'smooth', block: 'center' });
      const remove = card.querySelector('.hr-remove-btn');
      if (remove) remove.focus({ preventScroll: true });
    });
  }

  /** Put a short message in place of the long form, and take the reader to it. */
  function showScreen(html) {
    container.innerHTML = '<div class="hr-success-screen">' + html + '</div>';
    const heading = container.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    container.scrollIntoView({ block: 'center' });
  }

  function showSuccessScreen(recordId) {
    showScreen(
      '<div class="hr-success-icon-wrap">' +
        '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>' +
      '</div>' +
      '<h2 class="hr-feedback-title">Information submitted</h2>' +
      '<p class="hr-feedback-text">Your onboarding profile and documents are registered as ' + registeredAs + ' under record ID:</p>' +
      '<div class="hr-success-record-id"></div>' +
      '<p class="hr-feedback-muted">Your details are saved in our HR records. You can close this tab.</p>'
    );
    container.querySelector('.hr-success-record-id').textContent = recordId;
  }

  function showDuplicateScreen() {
    showScreen(
      '<div class="hr-duplicate-icon-wrap">' +
        '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>' +
      '</div>' +
      '<h2 class="hr-feedback-title">We could not complete this form</h2>' +
      '<div class="hr-duplicate-box">Your details were not saved again.</div>' +
      '<p class="hr-feedback-text">Please contact the HR team. They can check your record or update your documents.</p>'
    );
  }
});
