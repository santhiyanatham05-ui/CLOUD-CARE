/**
 * CloudCare - Hospital Management System
 * Interactive Charts Configuration (Powered by Chart.js)
 */

const HospitalCharts = {
  admissionChartInstance: null,
  departmentChartInstance: null,

  /**
   * Initialize all dashboard charts
   */
  init() {
    if (typeof Chart === 'undefined') {
      console.warn('Chart.js not loaded. Visual graphs skipped.');
      return;
    }

    // Set Chart.js Defaults
    Chart.defaults.font.family = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
    Chart.defaults.color = '#64748b';

    this.renderAdmissionChart('week');
    this.renderDepartmentChart();
    this.setupChartControls();
  },

  /**
   * Render Patient Admissions & Discharges Trend Chart
   */
  renderAdmissionChart(period = 'week') {
    const canvas = document.getElementById('admissionsChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    // Destroy existing instance if updating
    if (this.admissionChartInstance) {
      this.admissionChartInstance.destroy();
    }

    // Gradient background for admissions
    const gradientAdmit = ctx.createLinearGradient(0, 0, 0, 260);
    gradientAdmit.addColorStop(0, 'rgba(2, 132, 199, 0.35)');
    gradientAdmit.addColorStop(1, 'rgba(2, 132, 199, 0.0)');

    const gradientDischarge = ctx.createLinearGradient(0, 0, 0, 260);
    gradientDischarge.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
    gradientDischarge.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

    const datasetsByPeriod = {
      week: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        admissions: [24, 38, 29, 45, 32, 18, 22],
        discharges: [18, 24, 22, 31, 28, 15, 12]
      },
      month: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        admissions: [168, 194, 210, 185],
        discharges: [142, 160, 188, 170]
      }
    };

    const currentData = datasetsByPeriod[period] || datasetsByPeriod.week;

    this.admissionChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: currentData.labels,
        datasets: [
          {
            label: 'Admissions',
            data: currentData.admissions,
            borderColor: '#0284c7',
            backgroundColor: gradientAdmit,
            borderWidth: 2.5,
            fill: true,
            tension: 0.38,
            pointBackgroundColor: '#0284c7',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6
          },
          {
            label: 'Discharges',
            data: currentData.discharges,
            borderColor: '#10b981',
            backgroundColor: gradientDischarge,
            borderWidth: 2,
            fill: true,
            tension: 0.38,
            pointBackgroundColor: '#10b981',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              boxHeight: 8,
              font: { size: 12, weight: '500' }
            }
          },
          tooltip: {
            backgroundColor: '#0f172a',
            titleFont: { size: 13, weight: '600' },
            bodyFont: { size: 12 },
            padding: 10,
            cornerRadius: 8
          }
        },
        scales: {
          x: {
            grid: { display: false }
          },
          y: {
            beginAtZero: true,
            grid: { color: '#f1f5f9' },
            ticks: { precision: 0 }
          }
        }
      }
    });
  },

  /**
   * Render Departmental Patient Occupancy Doughnut
   */
  renderDepartmentChart() {
    const canvas = document.getElementById('departmentsChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (this.departmentChartInstance) {
      this.departmentChartInstance.destroy();
    }

    this.departmentChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Cardiology', 'Neurology', 'Pediatrics', 'Orthopedics', 'Emergency', 'General Med'],
        datasets: [
          {
            data: [35, 22, 18, 16, 24, 28],
            backgroundColor: [
              '#0284c7', // Brand Medical Blue
              '#0ea5e9', // Sky Blue
              '#38bdf8', // Light Blue
              '#8b5cf6', // Violet
              '#ef4444', // Red (ER)
              '#10b981'  // Emerald
            ],
            borderWidth: 2,
            borderColor: '#ffffff',
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: {
            display: false // Using custom HTML legend for sleek alignment
          },
          tooltip: {
            backgroundColor: '#0f172a',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: function (context) {
                return ` ${context.label}: ${context.raw} Patients`;
              }
            }
          }
        }
      }
    });
  },

  /**
   * Event listeners for changing chart periods
   */
  setupChartControls() {
    const tabBtns = document.querySelectorAll('.chart-tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        tabBtns.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        const period = e.currentTarget.getAttribute('data-period');
        this.renderAdmissionChart(period);
      });
    });
  }
};

window.HospitalCharts = HospitalCharts;
