/**
 * CloudCare - Hospital Management System
 * Configuration & Supabase Cloud Integration Settings
 */

const CloudCareConfig = {
  // Hospital Information
  hospital: {
    name: 'CloudCare Multi-Speciality Hospital',
    branch: 'Central Medical Campus',
    unit: 'Wing A - Trauma & Inpatient Center',
    currency: '$',
    timezone: 'Asia/Kolkata'
  },

  // Active User Profile & Role-Based Access Control (Admin / Staff)
  currentUser: JSON.parse(localStorage.getItem('CLOUDCARE_CURRENT_USER') || JSON.stringify({
    name: 'Dr. Sarah Jenkins, MD',
    role: 'Admin', // 'Admin' | 'Staff'
    department: 'Hospital Administration',
    avatarInitials: 'SJ',
    email: 'admin@cloudcare.hospital'
  })),

  // Six Core Supabase Tables (Database Rules)
  // Supabase configuration – browser UI values override public env config values
  supabase: {
    url: localStorage.getItem('CLOUDCARE_SUPABASE_URL') || window.CLOUDCARE_ENV?.SUPABASE_URL || '',
    anonKey: localStorage.getItem('CLOUDCARE_SUPABASE_ANON_KEY') || window.CLOUDCARE_ENV?.SUPABASE_ANON_KEY || '',
    tables: {
      patients: 'patients',
      doctors: 'doctors',
      appointments: 'appointments',
      prescriptions: 'prescriptions',
      vitals: 'vitals',
      alerts: 'alerts'
    }
  },

  /**
   * Role-based permissions checks
   */
  isAdmin() {
    return this.currentUser && this.currentUser.role === 'Admin';
  },

  isStaff() {
    return this.currentUser && (this.currentUser.role === 'Staff' || this.currentUser.role === 'Admin');
  },

  /**
   * Set or switch active user profile & role
   */
  setCurrentUser(userData) {
    this.currentUser = {
      name: userData.name || (userData.role === 'Admin' ? 'Dr. Sarah Jenkins' : 'Nurse Jordan Miller'),
      role: userData.role || 'Admin',
      department: userData.department || (userData.role === 'Admin' ? 'Administration' : 'Clinical Ward'),
      avatarInitials: (userData.name || 'SJ').split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase(),
      email: userData.email || (userData.role === 'Admin' ? 'admin@cloudcare.hospital' : 'staff@cloudcare.hospital')
    };
    localStorage.setItem('CLOUDCARE_CURRENT_USER', JSON.stringify(this.currentUser));
    return this.currentUser;
  },

  /**
   * Validate that an API key is NOT a secret service_role key.
   * Client-side browser apps must NEVER use or expose service_role keys.
   */
  isServiceRoleKey(key) {
    if (!key || typeof key !== 'string') return false;
    try {
      const parts = key.split('.');
      if (parts.length === 3) {
        // Base64Url decode payload
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
          atob(base64)
            .split('')
            .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
        );
        const payload = JSON.parse(jsonPayload);
        if (payload.role === 'service_role') {
          return true;
        }
      }
    } catch (e) {
      // If parsing fails, key is not a standard JWT with readable service_role
    }
    return false;
  },

  /**
   * Check if Supabase credentials are configured
   */
  isSupabaseConfigured() {
    return Boolean(
      this.supabase.url &&
      this.supabase.anonKey &&
      this.supabase.url.startsWith('https://') &&
      this.supabase.anonKey.length > 20
    );
  },

  /**
   * Save Supabase configuration into localStorage with security verification
   */
  saveSupabaseCredentials(url, key) {
    if (!url || !key) {
      return { success: false, error: 'Both Supabase Project URL and Public Anon Key are required.' };
    }

    const cleanUrl = url.trim();
    const cleanKey = key.trim();

    if (!cleanUrl.startsWith('https://')) {
      return { success: false, error: 'Project URL must start with https:// (e.g. https://your-project.supabase.co)' };
    }

    // Security check: NEVER allow service_role key in browser
    if (this.isServiceRoleKey(cleanKey)) {
      return {
        success: false,
        error: 'CRITICAL SECURITY ALERT: You entered a "service_role" secret key! The service_role key bypasses Row Level Security and must NEVER be exposed in the browser. Please use your public "anon" key from Project Settings > API.'
      };
    }

    this.supabase.url = cleanUrl;
    this.supabase.anonKey = cleanKey;
    localStorage.setItem('CLOUDCARE_SUPABASE_URL', this.supabase.url);
    localStorage.setItem('CLOUDCARE_SUPABASE_ANON_KEY', this.supabase.anonKey);
    return { success: true };
  },

  /**
   * Reset / clear Supabase configuration
   */
  clearSupabaseCredentials() {
    this.supabase.url = '';
    this.supabase.anonKey = '';
    localStorage.removeItem('CLOUDCARE_SUPABASE_URL');
    localStorage.removeItem('CLOUDCARE_SUPABASE_ANON_KEY');
  }
};

window.CloudCareConfig = CloudCareConfig;
