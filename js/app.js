/**
 * CloudCare - Hospital Management System
 * Main Application Orchestrator & View Controllers
 */

const CloudCareApp = {
  currentAppointmentFilter: 'all',
  globalSearchQuery: '',
  queueAppointments: [],
  queueDemoAppointments: null,
  isDemoQueue: false,

  /**
   * Application Bootstrapper
   */
  async init() {
    console.log('🚀 Initializing CloudCare Hospital Management System...');

    // 1. Start live clock
    this.startLiveClock();

    // 2. Setup responsive sidebar & menu handlers
    this.setupLayoutControls();

    // 3. Setup global search, patient and doctor table controls
    this.setupSearchHandlers();
    this.setupPatientTableControls();
    this.setupDoctorTableControls();
    this.setupQueueControls();

    // 4. Initialize Modals and Charts
    if (window.HospitalModals) window.HospitalModals.init();
    if (window.HospitalCharts) window.HospitalCharts.init();

    // 5. Render dynamic views
    await this.refreshDashboard();

    // 6. Update Cloud Supabase connection indicators
    this.updateSupabaseBadge();

    console.log('✅ CloudCare Dashboard Ready.');
  },

  /**
   * Refreshes all metrics, tables, and widgets
   */
  async refreshDashboard() {
    await Promise.all([
      this.renderKPIStats(),
      this.renderAppointmentsTable(),
      this.renderQueue(),
      this.renderPatientsTable(),
      this.renderDoctorsTable(),
      this.renderWardOccupancy(),
      this.renderCriticalVitals(),
      this.renderActivityTimeline()
    ]);
  },

  /**
   * Digital Hospital Clock with pulsing telemetry
   */
  startLiveClock() {
    const timeDisplay = document.getElementById('liveClockText');
    const updateTime = () => {
      const now = new Date();
      const options = {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      };
      if (timeDisplay) {
        timeDisplay.textContent = now.toLocaleDateString('en-US', options);
      }
    };
    updateTime();
    setInterval(updateTime, 1000);
  },

  /**
   * Setup Mobile Sidebar Drawer & Backdrop
   */
  setupLayoutControls() {
    const sidebar = document.getElementById('appSidebar');
    const toggleBtn = document.getElementById('sidebarToggleBtn');
    const closeBtn = document.getElementById('sidebarCloseBtn');
    const backdrop = document.getElementById('sidebarBackdrop');

    const openSidebar = () => {
      sidebar.classList.add('show');
      backdrop.classList.add('active');
    };

    const closeSidebar = () => {
      sidebar.classList.remove('show');
      backdrop.classList.remove('active');
    };

    if (toggleBtn) toggleBtn.addEventListener('click', openSidebar);
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    if (backdrop) backdrop.addEventListener('click', closeSidebar);

    // Navigation active state switching
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
        e.currentTarget.closest('.nav-item').classList.add('active');
        if (window.innerWidth <= 1024) closeSidebar();
      });
    });

    // Appointment filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
      tab.addEventListener('click', async (e) => {
        document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.currentAppointmentFilter = e.currentTarget.getAttribute('data-filter');
        await this.renderAppointmentsTable();
      });
    });
  },

  setupQueueControls() {
    const form = document.getElementById('queueLookupForm');
    const tableBody = document.getElementById('queueTableBody');
    const refreshButton = document.getElementById('btnRefreshQueue');
    const callNextButton = document.getElementById('btnCallNextPatient');

    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        this.lookupQueuePosition();
      });
    }

    if (refreshButton) {
      refreshButton.addEventListener('click', () => this.renderQueue());
    }

    if (callNextButton) {
      callNextButton.addEventListener('click', () => this.callNextPatient());
    }

    if (tableBody) {
      tableBody.addEventListener('click', (event) => {
        const button = event.target.closest('[data-queue-action]');
        if (!button) return;

        const { queueAction, appointmentId } = button.dataset;
        if (queueAction === 'call') {
          this.callNextPatient();
        } else if (queueAction === 'complete') {
          this.completeQueueAppointment(appointmentId);
        }
      });
    }
  },

  /**
   * Setup Search Input with keyboard shortcuts (Ctrl+K / Cmd+K)
   */
  setupSearchHandlers() {
    const searchInput = document.getElementById('globalSearchInput');

    if (searchInput) {
      searchInput.addEventListener('input', async (e) => {
        this.globalSearchQuery = e.target.value.trim();
        await Promise.all([
          this.renderAppointmentsTable(),
          this.renderPatientsTable(),
          this.renderDoctorsTable()
        ]);
      });
    }

    // Ctrl+K or / shortcut to focus search
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
    });
  },

  /**
   * Render Top KPI Stat Cards
   */
  async renderKPIStats() {
    const stats = await window.HospitalDB.getHospitalStats();
    if (!stats) return;

    // Total Patients (Live from Supabase / real registered patients)
    const totalPatientsEl = document.getElementById('statTotalPatients');
    const liveTotal = stats.totalPatients !== undefined ? stats.totalPatients : 0;
    if (totalPatientsEl) totalPatientsEl.textContent = liveTotal;

    // Sidebar patient badge
    const sidebarBadge = document.getElementById('sidebarPatientBadge');
    if (sidebarBadge) sidebarBadge.textContent = liveTotal;

    // Available Beds
    const availableBedsEl = document.getElementById('statAvailableBeds');
    if (availableBedsEl) availableBedsEl.textContent = `${stats.availableBeds} / ${stats.totalBeds}`;

    // Today's Appointments
    const todayAppointmentsEl = document.getElementById('statTodayAppointments');
    if (todayAppointmentsEl) todayAppointmentsEl.textContent = stats.todayAppointments || 0;

    // Doctors on duty (Live from Supabase / real registered doctors)
    const doctorsEl = document.getElementById('statDoctorsDuty');
    const liveDoctors = stats.doctorsOnDuty !== undefined ? stats.doctorsOnDuty : 0;
    if (doctorsEl) doctorsEl.textContent = liveDoctors;

    // Sidebar doctors badge
    const sidebarDoctorsBadge = document.getElementById('sidebarDoctorsBadge');
    if (sidebarDoctorsBadge) sidebarDoctorsBadge.textContent = liveDoctors;

    // Emergency cases
    const emergencyEl = document.getElementById('statEmergencyCases');
    if (emergencyEl) emergencyEl.textContent = stats.emergencyCases || 0;
  },

  isTodayQueueAppointment(dateValue) {
    if (!dateValue || String(dateValue).trim().toLowerCase() === 'today') return true;

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const value = String(dateValue).trim();
    if (value === today) return true;

    const parsedDate = new Date(value);
    return !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.getFullYear() === now.getFullYear() &&
      parsedDate.getMonth() === now.getMonth() &&
      parsedDate.getDate() === now.getDate();
  },

  getQueueTimeValue(timeValue) {
    const match = String(timeValue || '').trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (!match) return Number.MAX_SAFE_INTEGER;

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = (match[3] || '').toUpperCase();
    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  },

  async renderQueue() {
    const tableBody = document.getElementById('queueTableBody');
    if (!tableBody) return;

    try {
      const appointments = await window.HospitalDB.getAppointments('all');
      const todaysAppointments = appointments
        .filter(appointment => this.isTodayQueueAppointment(appointment.date))
        .sort((a, b) => {
          const timeDifference = this.getQueueTimeValue(a.time) - this.getQueueTimeValue(b.time);
          return timeDifference || String(a.id).localeCompare(String(b.id));
        });
      const actualAppointments = todaysAppointments.filter(appointment =>
        !String(appointment.id).startsWith('DEMO-APT-')
      );
      this.isDemoQueue = actualAppointments.length === 0;

      let queueSource = actualAppointments;
      if (this.isDemoQueue) {
        if (!this.queueDemoAppointments) {
          this.queueDemoAppointments = (window.DemoQueueAppointments || []).map(appointment => ({ ...appointment }));
        }
        queueSource = this.queueDemoAppointments;
      }

      let nextQueueNumber = 0;
      this.queueAppointments = queueSource.map(appointment => {
        const status = String(appointment.status || 'Upcoming').trim();
        const cancelled = status.toLowerCase() === 'cancelled';
        if (!cancelled) nextQueueNumber += 1;
        return { ...appointment, queueNumber: cancelled ? null : nextQueueNumber };
      });

      const statusOf = appointment => String(appointment.status || 'Upcoming').trim().toLowerCase();
      const waiting = this.queueAppointments.filter(appointment => statusOf(appointment) === 'upcoming');
      const attending = this.queueAppointments.filter(appointment => statusOf(appointment) === 'in consultation');
      const attended = this.queueAppointments.filter(appointment => statusOf(appointment) === 'completed');
      const currentServing = attending[0];

      document.getElementById('queueWaitingCount').textContent = waiting.length;
      document.getElementById('queueAttendedCount').textContent = attended.length;
      document.getElementById('queueCurrentServing').textContent =
        currentServing ? `#${currentServing.queueNumber}` : '—';
      document.getElementById('queueCurrentPatient').textContent = currentServing
        ? `${currentServing.patientName} (${currentServing.id})${attending.length > 1 ? ` · +${attending.length - 1} more in consultation` : ''}`
        : 'No patient is being seen';

      const demoNotice = document.getElementById('queueDemoNotice');
      if (demoNotice) demoNotice.hidden = !this.isDemoQueue;

      const sidebarBadge = document.getElementById('sidebarQueueBadge');
      if (sidebarBadge) sidebarBadge.textContent = waiting.length;

      const callNextButton = document.getElementById('btnCallNextPatient');
      if (callNextButton) {
        callNextButton.disabled = waiting.length === 0 || attending.length > 0;
        callNextButton.title = attending.length > 0
          ? 'Mark the current consultation attended before calling the next patient.'
          : '';
      }

      if (this.queueAppointments.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="queue-empty">No appointments are scheduled for today.</td></tr>';
        return;
      }

      const nextWaitingId = attending.length === 0 && waiting.length > 0 ? waiting[0].id : null;
      tableBody.innerHTML = this.queueAppointments.map(appointment => {
        const status = statusOf(appointment);
        const statusLabel = status === 'upcoming' ? 'Waiting'
          : status === 'in consultation' ? 'Being Seen'
            : status === 'completed' ? 'Attended'
              : status === 'cancelled' ? 'Cancelled' : appointment.status;
        const badgeClass = status === 'completed' ? 'badge-success'
          : status === 'in consultation' ? 'badge-warning'
            : status === 'cancelled' ? 'badge-danger' : 'badge-primary';
        let action = '<span class="text-muted">—</span>';

        if (status === 'in consultation') {
          action = `<button class="btn btn-primary btn-sm" type="button" data-queue-action="complete" data-appointment-id="${this.escapeHTML(appointment.id)}">
            <i class="fa-solid fa-check"></i> Mark Attended
          </button>`;
        } else if (status === 'upcoming' && appointment.id === nextWaitingId) {
          action = `<button class="btn btn-outline btn-sm" type="button" data-queue-action="call" data-appointment-id="${this.escapeHTML(appointment.id)}">
            <i class="fa-solid fa-bullhorn"></i> Call Patient
          </button>`;
        }

        return `
          <tr>
            <td>${appointment.queueNumber ? `#${appointment.queueNumber}` : '—'}</td>
            <td><span class="fw-semibold">${this.escapeHTML(appointment.id)}</span></td>
            <td>${this.escapeHTML(appointment.patientName || 'Unnamed Patient')}</td>
            <td>
              <span class="fw-medium">${this.escapeHTML(appointment.time || '—')}</span>
              <div class="patient-subtext">${this.escapeHTML(appointment.doctor || '—')}</div>
            </td>
            <td><span class="badge ${badgeClass}">${this.escapeHTML(statusLabel)}</span></td>
            <td style="text-align: right;">${action}</td>
          </tr>
        `;
      }).join('');
    } catch (error) {
      console.error('Error rendering patient queue:', error);
      tableBody.innerHTML = '<tr><td colspan="6" class="queue-empty">Could not load today\'s queue. Use Refresh Queue to try again.</td></tr>';
    }
  },

  lookupQueuePosition() {
    const input = document.getElementById('queueLookupInput');
    const result = document.getElementById('queueLookupResult');
    if (!input || !result) return;

    const appointmentNumber = input.value.trim().toLowerCase();
    if (!appointmentNumber) {
      result.textContent = 'Enter your appointment number to check your queue position.';
      return;
    }

    const appointment = this.queueAppointments.find(item =>
      String(item.id).toLowerCase() === appointmentNumber
    );
    if (!appointment) {
      result.textContent = 'No appointment with that number was found in today\'s queue.';
      return;
    }

    const status = String(appointment.status || 'Upcoming').trim().toLowerCase();
    const waitingAhead = this.queueAppointments.filter(item =>
      item.queueNumber &&
      appointment.queueNumber &&
      item.queueNumber < appointment.queueNumber &&
      String(item.status || 'Upcoming').trim().toLowerCase() === 'upcoming'
    ).length;
    const statusLabel = status === 'upcoming' ? 'Waiting'
      : status === 'in consultation' ? 'Being Seen'
        : status === 'completed' ? 'Attended'
          : status === 'cancelled' ? 'Cancelled' : appointment.status;

    result.innerHTML = `
      <div class="queue-lookup-summary">
        <span>Appointment: <strong>${this.escapeHTML(appointment.id)}</strong></span>
        <span>Queue number: <strong>${appointment.queueNumber ? `#${appointment.queueNumber}` : '—'}</strong></span>
        <span>Patients waiting before you: <strong>${waitingAhead}</strong></span>
        <span>Status: <strong>${this.escapeHTML(statusLabel)}</strong></span>
      </div>
    `;
  },

  async callNextPatient() {
    const attending = this.queueAppointments.find(appointment =>
      String(appointment.status || '').trim().toLowerCase() === 'in consultation'
    );
    if (attending) {
      this.showToast(`Queue #${attending.queueNumber} is still in consultation. Mark that patient attended first.`, 'warning');
      return;
    }

    const next = this.queueAppointments.find(appointment =>
      String(appointment.status || 'Upcoming').trim().toLowerCase() === 'upcoming'
    );
    if (!next) {
      this.showToast('There are no waiting patients in today\'s queue.', 'info');
      return;
    }

    await this.updateQueueAppointmentStatus(next.id, 'In Consultation', `Calling queue #${next.queueNumber}.`);
  },

  async completeQueueAppointment(id) {
    const appointment = this.queueAppointments.find(item => String(item.id) === String(id));
    if (!appointment) {
      this.showToast('Appointment not found in today\'s queue. Refresh and try again.', 'error');
      return;
    }
    await this.updateQueueAppointmentStatus(id, 'Completed', `Queue #${appointment.queueNumber} marked attended.`);
  },

  async updateQueueAppointmentStatus(id, status, successMessage) {
    try {
      if (this.isDemoQueue) {
        const demoAppointment = this.queueDemoAppointments.find(item => String(item.id) === String(id));
        if (!demoAppointment) throw new Error('Demo appointment was not found.');
        demoAppointment.status = status;
      } else {
        await window.HospitalDB.updateAppointmentStatus(id, status);
      }
      this.showToast(successMessage, this.isDemoQueue ? 'info' : 'success');
      await Promise.all([
        this.renderQueue(),
        this.renderAppointmentsTable(),
        this.renderKPIStats()
      ]);
    } catch (error) {
      console.error('Patient queue update failed:', error);
      this.showToast(`Queue update failed: ${error.message}`, 'error');
    }
  },

  /**
   * Render Appointments Data Table
   */
  async renderAppointmentsTable() {
    const tbody = document.getElementById('appointmentsTableBody');
    if (!tbody) return;

    const appointments = await window.HospitalDB.getAppointments(
      this.currentAppointmentFilter,
      this.globalSearchQuery
    );

    if (appointments.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 2rem; color: var(--color-slate-400);">
            <i class="fa-solid fa-calendar-xmark" style="font-size: 1.75rem; margin-bottom: 0.5rem; display: block;"></i>
            No appointments found matching current filter.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = appointments.map(apt => {
      let badgeClass = 'badge-primary';
      if (apt.status === 'Completed') badgeClass = 'badge-success';
      if (apt.status === 'In Consultation') badgeClass = 'badge-warning';
      if (apt.status === 'Cancelled') badgeClass = 'badge-danger';

      return `
        <tr>
          <td>
            <div class="patient-cell">
              <div class="patient-avatar-mini">${this.getInitials(apt.patientName)}</div>
              <div class="patient-details">
                <span class="patient-name-text">${this.escapeHTML(apt.patientName)}</span>
                <span class="patient-subtext">${apt.patientAge}y, ${apt.patientGender} • ${this.escapeHTML(apt.reason || 'General Checkup')}</span>
              </div>
            </div>
          </td>
          <td>
            <div class="patient-details">
              <span class="fw-medium text-slate-800">${this.escapeHTML(apt.doctor)}</span>
              <span class="patient-subtext">${this.escapeHTML(apt.department)}</span>
            </div>
          </td>
          <td>
            <span class="fw-semibold text-slate-800">${apt.time}</span>
            <div class="patient-subtext">${apt.date}</div>
          </td>
          <td>
            <span class="badge ${badgeClass}">
              <span class="pulse-dot ${apt.status === 'In Consultation' ? 'pulse-green' : ''}"></span>
              ${apt.status}
            </span>
          </td>
          <td>
            <span class="badge badge-slate">${apt.type || 'Standard'}</span>
          </td>
          <td style="text-align: right;">
            ${apt.status !== 'Completed' ? `
              <button class="btn btn-outline btn-sm" onclick="CloudCareApp.markAppointmentComplete('${apt.id}')" title="Mark as Completed">
                <i class="fa-solid fa-check"></i> Complete
              </button>
            ` : `
              <span class="text-success fw-medium" style="font-size: var(--font-size-xs);">
                <i class="fa-solid fa-circle-check"></i> Finished
              </span>
            `}
          </td>
        </tr>
      `;
    }).join('');
  },

  /**
   * Setup controls specifically for Registered Patients table
   */
  setupPatientTableControls() {
    const tableFilter = document.getElementById('patientTableFilterInput');
    const refreshBtn = document.getElementById('btnRefreshPatients');

    if (tableFilter) {
      tableFilter.addEventListener('input', async (e) => {
        const query = e.target.value.trim();
        await this.renderPatientsTable(query);
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        const icon = refreshBtn.querySelector('i');
        if (icon) icon.classList.add('fa-spin');
        try {
          await this.refreshDashboard();
          this.showToast('✅ Patient records refreshed from database.', 'success');
        } catch (err) {
          this.showToast('Failed to refresh patients: ' + err.message, 'error');
        } finally {
          if (icon) icon.classList.remove('fa-spin');
        }
      });
    }
  },

  /**
   * Render Registered Patients Data Table
   * Requirements:
   * 4. Display all registered patients in a table
   * 5. Add Edit and Delete functionality
   * 6. Show success and error messages
   * 9. Do not use fake patient data
   */
  async renderPatientsTable(tableQuery = '') {
    const tbody = document.getElementById('patientsTableBody');
    if (!tbody) return;

    const query = tableQuery || this.globalSearchQuery;

    try {
      const patients = await window.HospitalDB.getPatients(query);

      // Update footer and subtitle counters
      const footerCount = document.getElementById('patientsFooterCount');
      if (footerCount) {
        footerCount.textContent = `Showing ${patients.length} registered patient${patients.length === 1 ? '' : 's'}`;
      }

      if (!patients || patients.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; padding: 2.5rem 1rem; color: var(--color-slate-400);">
              <i class="fa-solid fa-hospital-user" style="font-size: 2.2rem; margin-bottom: 0.75rem; display: block; color: var(--color-slate-300);"></i>
              <div class="fw-semibold text-slate-700" style="font-size: 0.95rem; margin-bottom: 0.25rem;">
                ${query ? 'No registered patients match your search.' : 'No registered patients found in database.'}
              </div>
              <p style="font-size: 0.8rem; color: var(--color-slate-500); margin-bottom: 1rem;">
                ${query ? 'Try clearing your search query.' : 'Use the Patient Registration form above or click Register Patient to add one.'}
              </p>
              <button class="btn btn-primary btn-sm" data-open-modal="modalNewPatient">
                <i class="fa-solid fa-user-plus"></i> Register Patient
              </button>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = patients.map(p => `
        <tr>
          <td>
            <div class="patient-cell">
              <div class="patient-avatar-mini" style="background-color: var(--color-primary-50); color: var(--color-primary-700);">
                ${this.getInitials(p.name)}
              </div>
              <div class="patient-details">
                <span class="patient-name-text">${this.escapeHTML(p.name)}</span>
                <span class="patient-subtext"><i class="fa-solid fa-id-card text-muted"></i> ${this.escapeHTML(p.id)}</span>
              </div>
            </div>
          </td>
          <td>
            <span class="fw-semibold text-slate-800">${this.escapeHTML(p.age)}</span>
            <span class="text-muted" style="font-size: var(--font-size-xs);"> yrs</span>
          </td>
          <td>
            <span class="text-slate-700 fw-medium">${this.escapeHTML(p.gender)}</span>
          </td>
          <td>
            <a href="tel:${this.escapeHTML(p.phone)}" class="text-primary fw-medium" style="display: inline-flex; align-items: center; gap: 0.35rem;" title="Call Patient">
              <i class="fa-solid fa-phone text-muted" style="font-size: 0.72rem;"></i>
              ${this.escapeHTML(p.phone)}
            </a>
          </td>
          <td>
            <span class="badge badge-info fw-bold">${this.escapeHTML(p.bloodGroup)}</span>
          </td>
          <td style="text-align: right;">
            <div class="d-flex gap-1 justify-content-end" style="justify-content: flex-end;">
              <button class="btn btn-outline btn-sm" onclick="CloudCareApp.openEditPatient('${p.id}')" title="Edit Patient Details">
                <i class="fa-solid fa-pen-to-square"></i> Edit
              </button>
              <button class="btn btn-outline btn-sm text-danger" style="border-color: rgba(239, 68, 68, 0.35);" onclick="CloudCareApp.openDeletePatient('${p.id}')" title="Delete Patient Record">
                <i class="fa-solid fa-trash-can"></i> Delete
              </button>
            </div>
          </td>
        </tr>
      `).join('');

    } catch (err) {
      console.error('Error rendering patients table:', err);
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="padding: 1.75rem 1rem; text-align: center; background-color: var(--color-danger-bg); color: #991b1b;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.75rem; margin-bottom: 0.5rem; display: block; color: var(--color-danger);"></i>
            <div class="fw-semibold" style="margin-bottom: 0.35rem;">Database Communication Error</div>
            <p style="font-size: var(--font-size-xs); color: #7f1d1d; max-width: 500px; margin: 0 auto 0.85rem auto;">
              ${this.escapeHTML(err.message)}
            </p>
            <button class="btn btn-secondary btn-sm" data-open-modal="modalSupabaseSetup">
              <i class="fa-solid fa-gear"></i> Verify Supabase & RLS Settings
            </button>
          </td>
        </tr>
      `;
    }
  },

  /**
   * Open Edit Patient Modal with prefilled data
   */
  async openEditPatient(id) {
    if (!id) return;
    try {
      const patient = await window.HospitalDB.getPatientById(id);
      if (!patient) {
        this.showToast('Patient record not found.', 'error');
        return;
      }

      document.getElementById('editPatientId').value = patient.id;
      document.getElementById('editPatientName').value = patient.name || '';
      document.getElementById('editPatientAge').value = patient.age !== 'N/A' ? patient.age : '';
      document.getElementById('editPatientGender').value = patient.gender || 'Male';
      document.getElementById('editPatientPhone').value = patient.phone !== 'N/A' ? patient.phone : '';
      document.getElementById('editPatientBloodGroup').value = patient.bloodGroup !== 'N/A' ? patient.bloodGroup : 'O+';

      if (window.HospitalModals) {
        window.HospitalModals.open('modalEditPatient');
      }
    } catch (err) {
      this.showToast('Failed to load patient: ' + err.message, 'error');
    }
  },

  /**
   * Open Delete Patient Confirmation Modal
   */
  async openDeletePatient(id) {
    if (!id) return;
    try {
      const patient = await window.HospitalDB.getPatientById(id);
      const name = patient ? patient.name : 'Patient';

      document.getElementById('deletePatientIdInput').value = id;
      document.getElementById('deletePatientNameDisplay').textContent = name;
      document.getElementById('deletePatientIdDisplay').textContent = id;

      if (window.HospitalModals) {
        window.HospitalModals.open('modalDeletePatient');
      }
    } catch (err) {
      this.showToast('Failed to initiate delete: ' + err.message, 'error');
    }
  },

  /**
   * Setup controls specifically for Doctors table
   */
  setupDoctorTableControls() {
    const tableFilter = document.getElementById('doctorTableFilterInput');
    const refreshBtn = document.getElementById('btnRefreshDoctors');

    if (tableFilter) {
      tableFilter.addEventListener('input', async (e) => {
        const query = e.target.value.trim();
        await this.renderDoctorsTable(query);
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        const icon = refreshBtn.querySelector('i');
        if (icon) icon.classList.add('fa-spin');
        try {
          await this.renderDoctorsTable();
          await this.renderKPIStats();
          this.showToast('✅ Doctor records refreshed from database.', 'success');
        } catch (err) {
          this.showToast('Failed to refresh doctors: ' + err.message, 'error');
        } finally {
          if (icon) icon.classList.remove('fa-spin');
        }
      });
    }
  },

  /**
   * Render Registered Doctors Data Table
   * Requirements:
   * 4. Display all doctors in a table
   * 5. Add Edit and Delete functionality
   * 6. Add search functionality
   * 7. Show success and error messages
   * 10. Do not create duplicate tables or fake database records
   */
  async renderDoctorsTable(tableQuery = '') {
    const tbody = document.getElementById('doctorsTableBody');
    if (!tbody) return;

    const query = tableQuery || this.globalSearchQuery;

    try {
      const doctors = await window.HospitalDB.getDoctors(query);

      // Update footer and subtitle counters
      const footerCount = document.getElementById('doctorsFooterCount');
      if (footerCount) {
        footerCount.textContent = `Showing ${doctors.length} registered physician${doctors.length === 1 ? '' : 's'}`;
      }

      if (!doctors || doctors.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align: center; padding: 2.5rem 1rem; color: var(--color-slate-400);">
              <i class="fa-solid fa-user-doctor" style="font-size: 2.2rem; margin-bottom: 0.75rem; display: block; color: var(--color-slate-300);"></i>
              <div class="fw-semibold text-slate-700" style="font-size: 0.95rem; margin-bottom: 0.25rem;">
                ${query ? 'No doctors match your search.' : 'No doctors registered in database.'}
              </div>
              <p style="font-size: 0.8rem; color: var(--color-slate-500); margin-bottom: 1rem;">
                ${query ? 'Try clearing your search query.' : 'Use the Add Doctor form above or click below to register a physician.'}
              </p>
              <button class="btn btn-primary btn-sm" data-open-modal="modalAddDoctor" style="background: linear-gradient(135deg, var(--color-purple), #7c3aed); border-color: #6d28d9;">
                <i class="fa-solid fa-user-plus"></i> Add Doctor
              </button>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = doctors.map(d => `
        <tr>
          <td>
            <div class="patient-cell">
              <div class="patient-avatar-mini" style="background-color: var(--color-purple-bg); color: var(--color-purple); border: 1px solid var(--color-purple-border);">
                ${this.getInitials(d.name)}
              </div>
              <div class="patient-details">
                <span class="patient-name-text">${this.escapeHTML(d.name)}</span>
                <span class="patient-subtext"><i class="fa-solid fa-id-badge text-muted"></i> ${this.escapeHTML(d.id)}</span>
              </div>
            </div>
          </td>
          <td>
            <span class="badge" style="background-color: var(--color-purple-bg); color: var(--color-purple); border: 1px solid var(--color-purple-border); font-weight: 600;">
              ${this.escapeHTML(d.specialization)}
            </span>
          </td>
          <td>
            <a href="tel:${this.escapeHTML(d.phone)}" class="text-primary fw-medium" style="display: inline-flex; align-items: center; gap: 0.35rem;" title="Call Doctor">
              <i class="fa-solid fa-phone text-muted" style="font-size: 0.72rem;"></i>
              ${this.escapeHTML(d.phone)}
            </a>
          </td>
          <td>
            <span class="badge badge-success">
              <span class="pulse-dot pulse-green"></span>
              ${this.escapeHTML(d.status || 'On Duty')}
            </span>
          </td>
          <td style="text-align: right;">
            <div class="d-flex gap-1 justify-content-end" style="justify-content: flex-end;">
              <button class="btn btn-outline btn-sm" onclick="CloudCareApp.openEditDoctor('${d.id}')" title="Edit Doctor Details">
                <i class="fa-solid fa-pen-to-square"></i> Edit
              </button>
              <button class="btn btn-outline btn-sm text-danger" style="border-color: rgba(239, 68, 68, 0.35);" onclick="CloudCareApp.openDeleteDoctor('${d.id}')" title="Delete Doctor Record">
                <i class="fa-solid fa-trash-can"></i> Delete
              </button>
            </div>
          </td>
        </tr>
      `).join('');

    } catch (err) {
      console.error('Error rendering doctors table:', err);
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="padding: 1.75rem 1rem; text-align: center; background-color: var(--color-danger-bg); color: #991b1b;">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.75rem; margin-bottom: 0.5rem; display: block; color: var(--color-danger);"></i>
            <div class="fw-semibold" style="margin-bottom: 0.35rem;">Doctors Database Communication Error</div>
            <p style="font-size: var(--font-size-xs); color: #7f1d1d; max-width: 500px; margin: 0 auto 0.85rem auto;">
              ${this.escapeHTML(err.message)}
            </p>
            <button class="btn btn-secondary btn-sm" data-open-modal="modalSupabaseSetup">
              <i class="fa-solid fa-gear"></i> Check RLS Policies
            </button>
          </td>
        </tr>
      `;
    }
  },

  /**
   * Open Edit Doctor Modal with prefilled data
   */
  async openEditDoctor(id) {
    if (!id) return;
    try {
      const doctor = await window.HospitalDB.getDoctorById(id);
      if (!doctor) {
        this.showToast('Doctor record not found.', 'error');
        return;
      }

      document.getElementById('editDoctorId').value = doctor.id;
      document.getElementById('editDoctorName').value = doctor.name || '';
      document.getElementById('editDoctorSpecialization').value = doctor.specialization || '';
      document.getElementById('editDoctorPhone').value = doctor.phone !== 'N/A' ? doctor.phone : '';

      if (window.HospitalModals) {
        window.HospitalModals.open('modalEditDoctor');
      }
    } catch (err) {
      this.showToast('Failed to load doctor details: ' + err.message, 'error');
    }
  },

  /**
   * Open Delete Doctor Confirmation Modal
   */
  async openDeleteDoctor(id) {
    if (!id) return;
    try {
      const doctor = await window.HospitalDB.getDoctorById(id);
      const name = doctor ? doctor.name : 'Doctor';

      document.getElementById('deleteDoctorIdInput').value = id;
      document.getElementById('deleteDoctorNameDisplay').textContent = name;
      document.getElementById('deleteDoctorIdDisplay').textContent = id;

      if (window.HospitalModals) {
        window.HospitalModals.open('modalDeleteDoctor');
      }
    } catch (err) {
      this.showToast('Failed to initiate delete: ' + err.message, 'error');
    }
  },

  /**
   * Render Ward Occupancy Progress Meters
   */
  async renderWardOccupancy() {
    const container = document.getElementById('wardOccupancyList');
    if (!container) return;

    const wards = await window.HospitalDB.getWards();

    container.innerHTML = wards.map(ward => {
      const percentage = Math.round((ward.occupiedBeds / ward.totalBeds) * 100);
      let fillClass = 'fill-primary';
      if (percentage >= 85) fillClass = 'fill-danger';
      else if (percentage >= 70) fillClass = 'fill-warning';

      return `
        <div class="ward-item">
          <div class="ward-info">
            <span class="ward-name">
              <i class="fa-solid ${ward.icon || 'fa-bed'} text-primary"></i>
              ${this.escapeHTML(ward.name)}
            </span>
            <span class="ward-stats">
              <strong>${ward.occupiedBeds}</strong> / ${ward.totalBeds} Beds (${percentage}%)
            </span>
          </div>
          <div class="progress-bar-container">
            <div class="progress-bar-fill ${fillClass}" style="width: ${percentage}%"></div>
          </div>
        </div>
      `;
    }).join('');
  },

  /**
   * Render Live Critical Patients Telemetry Cards
   */
  async renderCriticalVitals() {
    const container = document.getElementById('criticalVitalsContainer');
    if (!container) return;

    const vitals = await window.HospitalDB.getCriticalTelemetry();

    container.innerHTML = vitals.map(v => `
      <div class="vitals-patient-card">
        <div class="vitals-header">
          <span class="vitals-name">
            <span class="pulse-dot ${v.isWarning ? 'pulse-red' : 'pulse-green'}"></span>
            ${this.escapeHTML(v.patientName)}
          </span>
          <span class="vitals-ward-tag">${this.escapeHTML(v.ward)}</span>
        </div>
        <div class="vitals-grid">
          <div class="vital-metric">
            <span class="vital-label">Heart Rate</span>
            <span class="vital-value ${v.heartRate > 100 ? 'vital-alert' : ''}">
              ${v.heartRate} <span class="vital-unit">bpm</span>
            </span>
          </div>
          <div class="vital-metric">
            <span class="vital-label">Blood Press</span>
            <span class="vital-value">
              ${v.bp} <span class="vital-unit">mmHg</span>
            </span>
          </div>
          <div class="vital-metric">
            <span class="vital-label">Oxygen SpO2</span>
            <span class="vital-value ${v.spo2 < 95 ? 'vital-alert' : ''}">
              ${v.spo2}%
            </span>
          </div>
        </div>
      </div>
    `).join('');
  },

  /**
   * Render Activity Logs
   */
  async renderActivityTimeline() {
    const container = document.getElementById('activityTimelineList');
    if (!container) return;

    const logs = await window.HospitalDB.getActivityLogs();

    container.innerHTML = logs.slice(0, 5).map(log => {
      let dotClass = '';
      if (log.type === 'emergency') dotClass = 'dot-emergency';
      if (log.type === 'success') dotClass = 'dot-success';

      return `
        <div class="timeline-item">
          <div class="timeline-dot ${dotClass}"></div>
          <div class="timeline-title">${this.escapeHTML(log.title)}</div>
          <div class="timeline-desc">${this.escapeHTML(log.desc)}</div>
          <div class="timeline-time">${log.time}</div>
        </div>
      `;
    }).join('');
  },

  /**
   * Update Supabase Status Pill and Banner
   */
  updateSupabaseBadge() {
    const isConfigured = window.CloudCareConfig.isSupabaseConfigured();
    const badge = document.getElementById('sidebarSupabaseBadge');
    const bannerStatus = document.getElementById('supabaseBannerStatus');

    if (badge) {
      if (isConfigured) {
        badge.innerHTML = '<span class="pulse-dot pulse-green"></span> Cloud Active';
        badge.style.color = '#3ecf8e';
      } else {
        badge.innerHTML = '<span class="pulse-dot pulse-red"></span> Standby Mode';
        badge.style.color = '#cbd5e1';
      }
    }

    if (bannerStatus) {
      if (isConfigured) {
        bannerStatus.className = 'badge badge-supabase-ready';
        bannerStatus.innerHTML = '<i class="fa-solid fa-cloud-check"></i> Connected to Supabase';
      } else {
        bannerStatus.className = 'badge badge-warning';
        bannerStatus.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> Ready to Connect';
      }
    }
  },

  /**
   * Mark Appointment Complete action handler
   */
  async markAppointmentComplete(id) {
    await this.updateQueueAppointmentStatus(id, 'Completed', 'Appointment marked as attended.');
  },

  /**
   * View patient chart modal / alert
   */
  async viewPatientDetails(id) {
    const patients = await window.HospitalDB.getPatients();
    const patient = patients.find(p => p.id === id);
    if (!patient) return;

    alert(
      `Patient Chart - ${patient.name} (${patient.id})\n` +
      `---------------------------------------\n` +
      `Age/Gender: ${patient.age} / ${patient.gender}\n` +
      `Blood Group: ${patient.bloodGroup}\n` +
      `Ward / Bed: ${patient.ward} (${patient.bed || 'N/A'})\n` +
      `Attending Physician: ${patient.doctor}\n` +
      `Condition / Diagnosis: ${patient.condition || 'Under Evaluation'}\n` +
      `Emergency Contact: ${patient.emergencyContact || patient.contact}\n` +
      `Current Status: ${patient.status}`
    );
  },

  /**
   * Toast notification system
   */
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-triangle-exclamation';
    if (type === 'warning') icon = 'fa-bell';

    toast.innerHTML = `
      <i class="fa-solid ${icon} toast-icon"></i>
      <span>${this.escapeHTML(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3800);
  },

  /**
   * Utility: Initials generator
   */
  getInitials(name) {
    if (!name) return 'PT';
    return name
      .split(' ')
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  },

  /**
   * Utility: Escape HTML
   */
  escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
};

// Launch when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  CloudCareApp.init();
});

window.CloudCareApp = CloudCareApp;
