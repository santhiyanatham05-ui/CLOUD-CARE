/**
 * CloudCare - Hospital Management System
 * Modal Dialog Handlers & Form Controllers
 */

const HospitalModals = {
  activeModal: null,

  init() {
    this.bindGlobalTriggers();
    this.bindPatientForm();
    this.bindInlinePatientForm();
    this.bindEditPatientForm();
    this.bindDeletePatientModal();
    this.bindDoctorForms();
    this.bindEditDoctorForm();
    this.bindDeleteDoctorModal();
    this.bindAppointmentForm();
    this.bindSupabaseForm();
    this.bindRlsCopyButton();
  },

  /**
   * Open modal by ID with backdrop animation
   */
  open(modalId) {
    const modalEl = document.getElementById(modalId);
    if (!modalEl) return;

    modalEl.classList.add('active');
    this.activeModal = modalEl;
    document.body.style.overflow = 'hidden';
  },

  /**
   * Close active or specified modal
   */
  close(modalId) {
    const modalEl = modalId ? document.getElementById(modalId) : this.activeModal;
    if (!modalEl) return;

    modalEl.classList.remove('active');
    this.activeModal = null;
    document.body.style.overflow = '';
  },

  /**
   * Bind overlay clicks & Escape key to close
   */
  bindGlobalTriggers() {
    // Backdrop click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          this.close(overlay.id);
        }
      });
    });

    // Close buttons inside modals
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.currentTarget.closest('.modal-overlay');
        if (modal) this.close(modal.id);
      });
    });

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeModal) {
        this.close();
      }
    });

    // Trigger buttons via data-modal attribute
    document.querySelectorAll('[data-open-modal]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = e.currentTarget.getAttribute('data-open-modal');
        this.open(targetId);
      });
    });
  },

  /**
   * Modal Patient Registration Form Submission
   * Fields: Patient Name, Age, Gender, Phone Number, Blood Group
   * Action: On clicking Save Patient, insert into Supabase patients table
   */
  bindPatientForm() {
    const form = document.getElementById('newPatientForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving Patient...';

      try {
        const formData = {
          name: document.getElementById('patientName').value.trim(),
          age: parseInt(document.getElementById('patientAge').value, 10),
          gender: document.getElementById('patientGender').value,
          phone: document.getElementById('patientContact').value.trim(),
          bloodGroup: document.getElementById('patientBloodGroup').value
        };

        const result = await window.HospitalDB.addPatient(formData);

        form.reset();
        this.close('modalNewPatient');
        window.CloudCareApp.showToast(`✅ Patient ${result.name} successfully registered!`, 'success');
        
        // Refresh dashboard views
        await window.CloudCareApp.refreshDashboard();
      } catch (err) {
        console.error('Registration failed:', err);
        window.CloudCareApp.showToast('Registration failed: ' + err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  },

  /**
   * Inline Dashboard Patient Registration Form Submission
   * Fields: Patient Name, Age, Gender, Phone Number, Blood Group
   * Action: On clicking Save Patient, insert into Supabase patients table
   */
  bindInlinePatientForm() {
    const form = document.getElementById('patientRegistrationForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('btnSavePatientInline');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving Patient...';

      try {
        const formData = {
          name: document.getElementById('regPatientName').value.trim(),
          age: parseInt(document.getElementById('regPatientAge').value, 10),
          gender: document.getElementById('regPatientGender').value,
          phone: document.getElementById('regPatientPhone').value.trim(),
          bloodGroup: document.getElementById('regPatientBloodGroup').value
        };

        const result = await window.HospitalDB.addPatient(formData);

        form.reset();
        window.CloudCareApp.showToast(`✅ Patient ${result.name} successfully saved to Supabase!`, 'success');
        
        // Refresh dashboard views
        await window.CloudCareApp.refreshDashboard();
      } catch (err) {
        console.error('Inline registration failed:', err);
        window.CloudCareApp.showToast('Registration error: ' + err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  },

  /**
   * Edit Patient Form Submission
   */
  bindEditPatientForm() {
    const form = document.getElementById('editPatientForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('btnUpdatePatient');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Updating...';

      try {
        const id = document.getElementById('editPatientId').value;
        const updatedData = {
          name: document.getElementById('editPatientName').value.trim(),
          age: parseInt(document.getElementById('editPatientAge').value, 10),
          gender: document.getElementById('editPatientGender').value,
          phone: document.getElementById('editPatientPhone').value.trim(),
          bloodGroup: document.getElementById('editPatientBloodGroup').value
        };

        const result = await window.HospitalDB.updatePatient(id, updatedData);

        this.close('modalEditPatient');
        window.CloudCareApp.showToast(`✅ Patient ${result.name} updated successfully!`, 'success');

        await window.CloudCareApp.refreshDashboard();
      } catch (err) {
        console.error('Patient update failed:', err);
        window.CloudCareApp.showToast('Update failed: ' + err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  },

  /**
   * Delete Patient Confirmation Modal
   */
  bindDeletePatientModal() {
    const confirmBtn = document.getElementById('btnConfirmDelete');
    if (!confirmBtn) return;

    confirmBtn.addEventListener('click', async () => {
      const id = document.getElementById('deletePatientIdInput').value;
      if (!id) return;

      const originalText = confirmBtn.innerHTML;
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Deleting...';

      try {
        await window.HospitalDB.deletePatient(id);

        this.close('modalDeletePatient');
        window.CloudCareApp.showToast('🗑️ Patient deleted successfully!', 'success');

        await window.CloudCareApp.refreshDashboard();
      } catch (err) {
        console.error('Patient delete failed:', err);
        window.CloudCareApp.showToast('Deletion failed: ' + err.message, 'error');
      } finally {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = originalText;
      }
    });
  },

  /**
   * 1-Click Copy Row Level Security (RLS) SQL Script
   */
  bindRlsCopyButton() {
    const copyBtn = document.getElementById('btnCopyRlsSql');
    const sqlPre = document.getElementById('rlsSqlContent');
    if (!copyBtn || !sqlPre) return;

    copyBtn.addEventListener('click', async () => {
      try {
        const sqlText = sqlPre.innerText;
        await navigator.clipboard.writeText(sqlText);
        copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        window.CloudCareApp.showToast('RLS SQL Script copied to clipboard! Paste it into Supabase SQL Editor.', 'info');
        setTimeout(() => {
          copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy SQL';
        }, 2500);
      } catch (e) {
        window.CloudCareApp.showToast('Please select and copy the SQL code manually.', 'warning');
      }
    });
  },

  /**
   * Doctor Registration Forms (Inline card + Modal form)
   * Fields: Doctor Name, Specialization, Phone Number
   */
  bindDoctorForms() {
    // 1. Inline Form
    const inlineForm = document.getElementById('addDoctorForm');
    if (inlineForm) {
      inlineForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('btnSaveDoctorInline');
        const originalText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving Doctor...';

        try {
          const doctorData = {
            name: document.getElementById('docName').value.trim(),
            specialization: document.getElementById('docSpecialization').value.trim(),
            phone: document.getElementById('docPhone').value.trim()
          };

          const result = await window.HospitalDB.addDoctor(doctorData);

          inlineForm.reset();
          window.CloudCareApp.showToast(`✅ Doctor ${result.name} saved to Supabase!`, 'success');
          await window.CloudCareApp.refreshDashboard();
        } catch (err) {
          console.error('Doctor registration error:', err);
          window.CloudCareApp.showToast('Failed to save doctor: ' + err.message, 'error');
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
        }
      });
    }

    // 2. Modal Form
    const modalForm = document.getElementById('modalAddDoctorForm');
    if (modalForm) {
      modalForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('btnSaveDoctorModal');
        const originalText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving Doctor...';

        try {
          const doctorData = {
            name: document.getElementById('modalDocName').value.trim(),
            specialization: document.getElementById('modalDocSpecialization').value.trim(),
            phone: document.getElementById('modalDocPhone').value.trim()
          };

          const result = await window.HospitalDB.addDoctor(doctorData);

          modalForm.reset();
          this.close('modalAddDoctor');
          window.CloudCareApp.showToast(`✅ Doctor ${result.name} registered successfully!`, 'success');
          await window.CloudCareApp.refreshDashboard();
        } catch (err) {
          console.error('Modal doctor registration error:', err);
          window.CloudCareApp.showToast('Failed to register doctor: ' + err.message, 'error');
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
        }
      });
    }
  },

  /**
   * Edit Doctor Form Submission
   */
  bindEditDoctorForm() {
    const form = document.getElementById('editDoctorForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('btnUpdateDoctor');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

      try {
        const id = document.getElementById('editDoctorId').value;
        const updatedData = {
          name: document.getElementById('editDoctorName').value.trim(),
          specialization: document.getElementById('editDoctorSpecialization').value.trim(),
          phone: document.getElementById('editDoctorPhone').value.trim()
        };

        const result = await window.HospitalDB.updateDoctor(id, updatedData);

        this.close('modalEditDoctor');
        window.CloudCareApp.showToast(`✅ Doctor ${result.name} updated successfully!`, 'success');
        await window.CloudCareApp.refreshDashboard();
      } catch (err) {
        console.error('Doctor update error:', err);
        window.CloudCareApp.showToast('Update failed: ' + err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  },

  /**
   * Delete Doctor Confirmation Modal
   */
  bindDeleteDoctorModal() {
    const confirmBtn = document.getElementById('btnConfirmDeleteDoctor');
    if (!confirmBtn) return;

    confirmBtn.addEventListener('click', async () => {
      const id = document.getElementById('deleteDoctorIdInput').value;
      if (!id) return;

      const originalText = confirmBtn.innerHTML;
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Deleting...';

      try {
        await window.HospitalDB.deleteDoctor(id);

        this.close('modalDeleteDoctor');
        window.CloudCareApp.showToast('🗑️ Doctor record removed successfully!', 'success');
        await window.CloudCareApp.refreshDashboard();
      } catch (err) {
        console.error('Doctor delete error:', err);
        window.CloudCareApp.showToast('Deletion failed: ' + err.message, 'error');
      } finally {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = originalText;
      }
    });
  },

  /**
   * Book Appointment Form Submission
   */
  bindAppointmentForm() {
    const form = document.getElementById('bookAppointmentForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Scheduling...';

      try {
        const formData = {
          patientName: document.getElementById('aptPatientName').value.trim(),
          patientAge: parseInt(document.getElementById('aptPatientAge').value, 10) || 30,
          patientGender: document.getElementById('aptPatientGender').value,
          doctor: document.getElementById('aptDoctor').value,
          department: document.getElementById('aptDepartment').value,
          date: document.getElementById('aptDate').value || 'Today',
          time: document.getElementById('aptTime').value || '11:00 AM',
          type: document.getElementById('aptType').value,
          reason: document.getElementById('aptReason').value.trim()
        };

        const result = await window.HospitalDB.addAppointment(formData);

        form.reset();
        this.close('modalBookAppointment');
        window.CloudCareApp.showToast(`Appointment booked for ${result.patientName}!`, 'success');

        await window.CloudCareApp.refreshDashboard();
      } catch (err) {
        console.error('Appointment booking failed:', err);
        window.CloudCareApp.showToast('Failed to book appointment: ' + err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  },

  /**
   * Supabase Cloud Database Configuration Form
   */
  bindSupabaseForm() {
    const form = document.getElementById('supabaseConfigForm');
    const testBtn = document.getElementById('btnTestSupabase');
    const resetBtn = document.getElementById('btnResetSupabase');

    // Prepopulate if exists
    if (document.getElementById('supabaseUrl')) {
      document.getElementById('supabaseUrl').value = window.CloudCareConfig.supabase.url || '';
      document.getElementById('supabaseKey').value = window.CloudCareConfig.supabase.anonKey || '';
    }

    if (testBtn) {
      testBtn.addEventListener('click', async () => {
        const url = document.getElementById('supabaseUrl').value.trim();
        const key = document.getElementById('supabaseKey').value.trim();

        if (!url || !key) {
          window.CloudCareApp.showToast('Please provide both Supabase URL and Anon Key.', 'warning');
          return;
        }

        const originalText = testBtn.innerHTML;
        testBtn.disabled = true;
        testBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing Connection...';

        try {
          await window.HospitalDB.testSupabaseConnection(url, key);
          window.CloudCareApp.showToast('✅ Connected to Supabase Cloud successfully!', 'success');
        } catch (err) {
          window.CloudCareApp.showToast('⚠️ Supabase test error: ' + err.message, 'warning');
        } finally {
          testBtn.disabled = false;
          testBtn.innerHTML = originalText;
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Clear Supabase cloud configuration and use local storage fallback?')) {
          window.CloudCareConfig.clearSupabaseCredentials();
          document.getElementById('supabaseUrl').value = '';
          document.getElementById('supabaseKey').value = '';
          window.CloudCareApp.showToast('Supabase configuration cleared.', 'info');
          window.CloudCareApp.updateSupabaseBadge();
        }
      });
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const url = document.getElementById('supabaseUrl').value.trim();
        const key = document.getElementById('supabaseKey').value.trim();

        if (!url || !key) {
          window.CloudCareApp.showToast('Please enter both Project URL and Anon API Key.', 'warning');
          return;
        }

        const saveResult = window.CloudCareConfig.saveSupabaseCredentials(url, key);
        if (!saveResult.success) {
          window.CloudCareApp.showToast(saveResult.error, 'error');
          return;
        }

        window.HospitalDB.initSupabaseClient();
        this.close('modalSupabaseSetup');
        window.CloudCareApp.showToast('🎉 Supabase Credentials Saved! Cloud database configured.', 'success');
        window.CloudCareApp.updateSupabaseBadge();
        await window.CloudCareApp.refreshDashboard();
      });
    }
  }
};

window.HospitalModals = HospitalModals;
