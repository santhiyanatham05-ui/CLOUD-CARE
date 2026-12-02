/**
 * CloudCare - Hospital Management System
 * Mock Seed Data & Schema Definitions
 */

const InitialHospitalData = {
  // Hospital KPI Counters
  stats: {
    totalPatients: 0,
    admittedPatients: 0,
    totalBeds: 240,
    occupiedBeds: 0,
    availableBeds: 240,
    todayAppointments: 48,
    completedAppointments: 29,
    doctorsOnDuty: 0,
    emergencyCases: 0,
    occupancyRate: 0
  },

  // Doctors on Duty (No fake data - populated strictly from Supabase doctors table)
  doctors: [],

  // Recent Appointments
  appointments: [
    {
      id: 'APT-801',
      patientName: 'DEMO ONLY - Sample Patient Alpha',
      patientAge: 42,
      patientGender: 'Female',
      doctor: 'Dr. Sample Cardiology',
      department: 'Cardiology',
      time: '09:30 AM',
      date: 'Today',
      status: 'Completed',
      type: 'Follow-up',
      reason: 'Routine follow-up'
    },
    {
      id: 'APT-802',
      patientName: 'DEMO ONLY - Sample Patient Beta',
      patientAge: 58,
      patientGender: 'Male',
      doctor: 'Dr. Sample Neurology',
      department: 'Neurology',
      time: '10:15 AM',
      date: 'Today',
      status: 'In Consultation',
      type: 'Diagnosis',
      reason: 'General clinical review'
    },
    {
      id: 'APT-803',
      patientName: 'DEMO ONLY - Sample Patient Gamma',
      patientAge: 29,
      patientGender: 'Female',
      doctor: 'Dr. Sample Pediatrics',
      department: 'Pediatrics',
      time: '11:00 AM',
      date: 'Today',
      status: 'Upcoming',
      type: 'Routine',
      reason: 'Routine care review'
    },
    {
      id: 'APT-804',
      patientName: 'DEMO ONLY - Sample Patient Delta',
      patientAge: 64,
      patientGender: 'Male',
      doctor: 'Dr. Sample Orthopedics',
      department: 'Orthopedics',
      time: '11:45 AM',
      date: 'Today',
      status: 'Upcoming',
      type: 'Pre-Op',
      reason: 'General orthopedic review'
    },
    {
      id: 'APT-805',
      patientName: 'DEMO ONLY - Sample Patient Epsilon',
      patientAge: 35,
      patientGender: 'Female',
      doctor: 'Dr. Sample General Medicine',
      department: 'General Medicine',
      time: '01:15 PM',
      date: 'Today',
      status: 'Upcoming',
      type: 'General',
      reason: 'General consultation'
    },
    {
      id: 'APT-806',
      patientName: 'DEMO ONLY - Sample Patient Zeta',
      patientAge: 51,
      patientGender: 'Male',
      doctor: 'Dr. Sample Cardiology',
      department: 'Cardiology',
      time: '02:00 PM',
      date: 'Today',
      status: 'Upcoming',
      type: 'ECG Review',
      reason: 'Routine cardiac follow-up'
    }
  ],

  // Inpatient & Registered Patients (No fake data - populated strictly from Supabase / registration form)
  patients: [],

  // Hospital Wards & Occupancy
  wards: [
    {
      id: 'WARD-ICU',
      name: 'Intensive Care Unit (ICU)',
      icon: 'fa-heart-pulse',
      totalBeds: 30,
      occupiedBeds: 26,
      color: 'danger'
    },
    {
      id: 'WARD-GWA',
      name: 'General Medical Ward A',
      icon: 'fa-bed',
      totalBeds: 80,
      occupiedBeds: 62,
      color: 'primary'
    },
    {
      id: 'WARD-GWB',
      name: 'General Medical Ward B',
      icon: 'fa-hospital-user',
      totalBeds: 70,
      occupiedBeds: 50,
      color: 'primary'
    },
    {
      id: 'WARD-PED',
      name: 'Pediatric Care Center',
      icon: 'fa-baby',
      totalBeds: 35,
      occupiedBeds: 24,
      color: 'warning'
    },
    {
      id: 'WARD-SUR',
      name: 'Surgical Recovery Ward',
      icon: 'fa-procedures',
      totalBeds: 25,
      occupiedBeds: 22,
      color: 'danger'
    }
  ],

  // Telemetry Monitor for Critical Patients
  criticalTelemetry: [
    {
      patientName: 'DEMO ONLY - Telemetry Patient Alpha',
      ward: 'ICU • Bed 04',
      heartRate: 114,
      bp: '148/96',
      spo2: 91,
      status: 'Critical Alert',
      isWarning: true
    },
    {
      patientName: 'DEMO ONLY - Telemetry Patient Beta',
      ward: 'ICU • Bed 02',
      heartRate: 102,
      bp: '135/88',
      spo2: 93,
      status: 'Monitored',
      isWarning: true
    },
    {
      patientName: 'DEMO ONLY - Telemetry Patient Gamma',
      ward: 'GW-A • Bed 12',
      heartRate: 74,
      bp: '120/78',
      spo2: 98,
      status: 'Stable',
      isWarning: false
    }
  ],

  // Audit Log & Activity Trail
  activityLogs: [
    {
      id: 'LOG-1',
      title: 'Emergency Admission',
      desc: 'DEMO ONLY - Sample patient admitted to ICU (Bed 02)',
      time: '18 minutes ago',
      type: 'emergency'
    },
    {
      id: 'LOG-2',
      title: 'Surgery Concluded',
      desc: 'DEMO ONLY - Sample surgery completed by on-duty physician',
      time: '45 minutes ago',
      type: 'success'
    },
    {
      id: 'LOG-3',
      title: 'Lab Results Uploaded',
      desc: 'DEMO ONLY - Sample laboratory results are ready',
      time: '1 hour ago',
      type: 'info'
    },
    {
      id: 'LOG-4',
      title: 'Patient Discharged',
      desc: 'DEMO ONLY - Sample patient discharged from General Ward A',
      time: '2 hours ago',
      type: 'info'
    }
  ]
};

window.InitialHospitalData = InitialHospitalData;

window.DemoQueueAppointments = [
  {
    id: 'DEMO-APT-001',
    patientName: 'DEMO ONLY - Queue Patient Alpha',
    patientAge: 42,
    patientGender: 'Female',
    doctor: 'Dr. Sample Cardiology',
    department: 'Cardiology',
    time: '09:00 AM',
    date: 'Today',
    status: 'Completed',
    type: 'Demo',
    reason: 'Frontend sample appointment'
  },
  {
    id: 'DEMO-APT-002',
    patientName: 'DEMO ONLY - Queue Patient Beta',
    patientAge: 35,
    patientGender: 'Male',
    doctor: 'Dr. Sample Cardiology',
    department: 'Cardiology',
    time: '10:00 AM',
    date: 'Today',
    status: 'In Consultation',
    type: 'Demo',
    reason: 'Frontend sample appointment'
  },
  {
    id: 'DEMO-APT-003',
    patientName: 'DEMO ONLY - Queue Patient Gamma',
    patientAge: 58,
    patientGender: 'Other',
    doctor: 'Dr. Sample Neurology',
    department: 'Neurology',
    time: '11:30 AM',
    date: 'Today',
    status: 'Upcoming',
    type: 'Demo',
    reason: 'Frontend sample appointment'
  },
  {
    id: 'DEMO-APT-004',
    patientName: 'DEMO ONLY - Queue Patient Delta',
    patientAge: 29,
    patientGender: 'Female',
    doctor: 'Dr. Sample Pediatrics',
    department: 'Pediatrics',
    time: '02:00 PM',
    date: 'Today',
    status: 'Upcoming',
    type: 'Demo',
    reason: 'Frontend sample appointment'
  },
  {
    id: 'DEMO-APT-005',
    patientName: 'DEMO ONLY - Queue Patient Epsilon',
    patientAge: 51,
    patientGender: 'Male',
    doctor: 'Dr. Sample Orthopedics',
    department: 'Orthopedics',
    time: '03:30 PM',
    date: 'Today',
    status: 'Upcoming',
    type: 'Demo',
    reason: 'Frontend sample appointment'
  }
];
