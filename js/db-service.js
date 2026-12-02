/**
 * CloudCare - Hospital Management System
 * Database Service Layer (Supabase Ready + LocalStorage Fallback)
 * 
 * Provides an asynchronous abstraction layer. When Supabase credentials
 * are configured, it connects directly to the Supabase Cloud database.
 * Until then, it seamlessly operates using local storage persistence.
 */

class HospitalDatabaseService {
  constructor() {
    this.supabaseClient = null;
    this.storageKey = 'CLOUDCARE_LOCAL_DB';
    this.initLocalStore();
    this.initSupabaseClient();
  }

  /**
   * Initialize Local Storage fallback with empty patient store (no fake data)
   */
  initLocalStore() {
    let localData = null;
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) localData = JSON.parse(stored);
    } catch (e) {
      localData = null;
    }

    if (!localData) {
      const seed = JSON.parse(JSON.stringify(window.InitialHospitalData || {}));
      seed.patients = [];
      seed.doctors = [];
      seed.stats.totalPatients = 0;
      seed.stats.admittedPatients = 0;
      seed.stats.occupiedBeds = 0;
      seed.stats.availableBeds = 240;
      seed.stats.doctorsOnDuty = 0;
      localStorage.setItem(this.storageKey, JSON.stringify(seed));
    } else {
      // Purge any legacy fake mock patients (e.g. PAT-2024-001) to satisfy zero fake data requirement
      if (Array.isArray(localData.patients)) {
        localData.patients = localData.patients.filter(p => !p.id || !p.id.startsWith('PAT-2024-'));
        localData.stats = localData.stats || {};
        localData.stats.totalPatients = localData.patients.length;
        localData.stats.admittedPatients = localData.patients.length;
        localData.stats.occupiedBeds = localData.patients.length;
        localData.stats.availableBeds = Math.max(0, 240 - localData.patients.length);
      }
      // Purge any legacy fake mock doctors (e.g. DOC-101) to satisfy zero fake data requirement
      if (Array.isArray(localData.doctors)) {
        localData.doctors = localData.doctors.filter(d => !d.id || !d.id.startsWith('DOC-10'));
        localData.stats = localData.stats || {};
        localData.stats.doctorsOnDuty = localData.doctors.length;
      }
      localStorage.setItem(this.storageKey, JSON.stringify(localData));
    }
  }

  /**
   * Helper: Normalize doctor record fields across column naming conventions
   */
  normalizeDoctor(d) {
    if (!d) return null;
    return {
      id: d.id || '',
      name: d.name || d.doctor_name || d.doctorName || 'Dr. Unassigned',
      specialization: d.specialization || d.specialty || d.department || 'General Practice',
      phone: d.phone || d.contact || d.phone_number || d.phoneNumber || 'N/A',
      status: d.status || 'On Duty',
      room: d.room || 'Consultation Room',
      appointmentsCount: d.appointmentsCount || 0,
      created_at: d.created_at || new Date().toISOString()
    };
  }

  /**
   * Helper: Normalize patient record fields across column naming conventions
   */
  normalizePatient(p) {
    if (!p) return null;
    return {
      id: p.id || '',
      name: p.name || p.patient_name || p.patientName || 'Unnamed Patient',
      age: p.age !== undefined && p.age !== null ? p.age : 'N/A',
      gender: p.gender || 'N/A',
      phone: p.phone || p.contact || p.phone_number || p.phoneNumber || 'N/A',
      bloodGroup: p.bloodGroup || p.blood_group || p.bloodgroup || 'N/A',
      ward: p.ward || 'General Ward',
      bed: p.bed || 'Assigned in Ward',
      doctor: p.doctor || 'Attending Physician',
      status: p.status || 'Registered',
      condition: p.condition || 'General Evaluation',
      created_at: p.created_at || new Date().toISOString()
    };
  }

  /**
   * Read raw local database snapshot
   */
  getLocalDB() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : JSON.parse(JSON.stringify(window.InitialHospitalData));
    } catch (err) {
      console.error('Error reading local DB:', err);
      return JSON.parse(JSON.stringify(window.InitialHospitalData));
    }
  }

  /**
   * Save local database snapshot
   */
  saveLocalDB(data) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(data));
      return true;
    } catch (err) {
      console.error('Error writing local DB:', err);
      return false;
    }
  }

  /**
   * Initialize Supabase client if library and credentials are ready
   */
  initSupabaseClient() {
    const config = window.CloudCareConfig;
    this.supabaseClient = null;

    if (config && config.isSupabaseConfigured() && config.isServiceRoleKey(config.supabase.anonKey)) {
      console.error('A service_role key cannot be used in the browser. Use the public anon/publishable key.');
      return;
    }

    if (config && config.isSupabaseConfigured() && window.supabase && typeof window.supabase.createClient === 'function') {
      try {
        this.supabaseClient = window.supabase.createClient(config.supabase.url, config.supabase.anonKey);
        console.log('✅ CloudCare: Supabase Cloud Client successfully initialized.');
      } catch (err) {
        console.warn('⚠️ CloudCare: Supabase init error, running in Local Mode:', err.message);
        this.supabaseClient = null;
      }
    } else {
      console.log('ℹ️ CloudCare: Running in Local Persistence Mode (Supabase standby).');
    }
  }

  /**
   * Test Supabase connection with supplied URL and Key
   */
  async testSupabaseConnection(url, key) {
    if (!window.supabase) {
      throw new Error('Supabase client library not loaded. Please verify internet connection.');
    }
    const testClient = window.supabase.createClient(url, key);
    // Ping by attempting to query auth status or sample select
    const { data, error } = await testClient.from('patients').select('id').limit(1);
    if (error && error.code !== 'PGRST116' && !error.message.includes('relation "patients" does not exist')) {
      // If error is actual network/auth failure
      if (error.message.includes('JWT') || error.message.includes('API key')) {
        throw new Error('Invalid Supabase API Key or Project URL.');
      }
    }
    return true;
  }

  /* ==========================================================================
     STATISTICS & METRICS
     ========================================================================== */
  async getHospitalStats() {
    if (this.supabaseClient) {
      try {
        // Query live exact count from Supabase patients, appointments, and doctors tables
        const { count: patientCount } = await this.supabaseClient
          .from('patients')
          .select('*', { count: 'exact', head: true });
        const { count: aptCount } = await this.supabaseClient
          .from('appointments')
          .select('*', { count: 'exact', head: true });
        const { count: docCount } = await this.supabaseClient
          .from('doctors')
          .select('*', { count: 'exact', head: true });

        const local = this.getLocalDB().stats;
        const livePatients = patientCount !== null && patientCount !== undefined ? patientCount : 0;
        const liveDoctors = docCount !== null && docCount !== undefined ? docCount : 0;
        return {
          ...local,
          totalPatients: livePatients,
          admittedPatients: livePatients,
          occupiedBeds: livePatients,
          availableBeds: Math.max(0, 240 - livePatients),
          doctorsOnDuty: liveDoctors,
          todayAppointments: aptCount || local.todayAppointments
        };
      } catch (err) {
        console.warn('Fallback to local stats calculation:', err);
      }
    }
    const db = this.getLocalDB();
    const count = (db.patients || []).length;
    const docCount = (db.doctors || []).length;
    return {
      ...db.stats,
      totalPatients: count,
      admittedPatients: count,
      occupiedBeds: count,
      availableBeds: Math.max(0, 240 - count),
      doctorsOnDuty: docCount
    };
  }

  /* ==========================================================================
     PATIENT REPOSITORY (Supabase Cloud + Local Persistence)
     ========================================================================== */
  async getPatients(searchQuery = '') {
    if (this.supabaseClient) {
      try {
        let query = this.supabaseClient.from('patients').select('*');
        
        try {
          query = query.order('created_at', { ascending: false });
        } catch (e) {
          query = query.order('id', { ascending: false });
        }

        const { data, error } = await query;
        if (error) {
          console.error('Supabase getPatients error:', error);
          if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('row-level security'))) {
            throw new Error('Supabase RLS Policy Error: Row Level Security is enabled on "patients" without a SELECT policy. Please run the RLS policies in your Supabase SQL editor.');
          }
          throw new Error(error.message || 'Failed to fetch patients from Supabase.');
        }

        // Return real records from Supabase (empty if 0, never fake data)
        let patients = (data || []).map(p => this.normalizePatient(p));
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          patients = patients.filter(p =>
            p.name.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q) ||
            p.phone.toLowerCase().includes(q) ||
            p.bloodGroup.toLowerCase().includes(q)
          );
        }
        return patients;
      } catch (err) {
        console.error('Failed to retrieve patients from Supabase:', err);
        throw err;
      }
    }

    // Local Persistence Mode (Real registered patients only, no mock data)
    const db = this.getLocalDB();
    let patients = (db.patients || []).map(p => this.normalizePatient(p));
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      patients = patients.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.bloodGroup.toLowerCase().includes(q)
      );
    }
    return patients;
  }

  async getPatientById(id) {
    if (!id) return null;
    if (this.supabaseClient) {
      try {
        const { data, error } = await this.supabaseClient.from('patients').select('*').eq('id', id).maybeSingle();
        if (!error && data) return this.normalizePatient(data);
      } catch (err) {
        console.warn('Supabase getPatientById error:', err);
      }
    }
    const patients = await this.getPatients();
    return patients.find(p => p.id === id) || null;
  }

  async addPatient(patientData) {
    const name = (patientData.name || '').trim();
    const age = parseInt(patientData.age, 10);
    const gender = patientData.gender;
    const phone = (patientData.phone || patientData.contact || '').trim();
    const bloodGroup = patientData.bloodGroup;

    if (!name) throw new Error('Patient Name is required.');
    if (isNaN(age) || age < 0) throw new Error('Valid Patient Age is required.');
    if (!gender) throw new Error('Patient Gender is required.');
    if (!phone) throw new Error('Phone Number is required.');
    if (!bloodGroup) throw new Error('Blood Group is required.');

    const newId = `PAT-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;

    if (this.supabaseClient) {
      // Adaptive insertion to support different Supabase table schemas
      let payload = {
        id: newId,
        name: name,
        age: age,
        gender: gender,
        phone: phone,
        contact: phone,
        bloodGroup: bloodGroup,
        blood_group: bloodGroup,
        status: patientData.status || 'Registered',
        ward: patientData.ward || 'General Ward',
        bed: patientData.bed || 'Assigned in Ward',
        doctor: patientData.doctor || 'Attending Physician',
        condition: patientData.condition || 'General Evaluation'
      };

      let insertedRecord = null;
      let attempts = 0;
      let lastError = null;

      while (attempts < 6) {
        attempts++;
        const { data, error } = await this.supabaseClient.from('patients').insert([payload]).select();
        if (!error && data && data.length > 0) {
          insertedRecord = data[0];
          break;
        }

        if (error) {
          lastError = error;
          console.warn(`Supabase insert attempt ${attempts} failed:`, error.message);

          // RLS error detection
          if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('row-level security'))) {
            throw new Error('Supabase RLS Policy Error: Row Level Security is blocking INSERT on table "patients". Please configure an INSERT policy for anon/authenticated in Supabase SQL Editor.');
          }

          // Column does not exist error
          const colMatch = error.message.match(/column "([^"]+)" of relation "patients" does not exist/i);
          if (colMatch && colMatch[1]) {
            const badCol = colMatch[1];
            delete payload[badCol];
            if (badCol === 'phone' && !payload.contact) payload.contact = phone;
            if (badCol === 'contact' && !payload.phone) payload.phone = phone;
            if (badCol === 'bloodGroup' && !payload.blood_group) payload.blood_group = bloodGroup;
            if (badCol === 'blood_group' && !payload.bloodGroup) payload.bloodGroup = bloodGroup;
            continue;
          }

          // UUID syntax error
          if (error.message.includes('type uuid') || error.message.includes('uuid')) {
            payload.id = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : '00000000-0000-0000-0000-' + Date.now().toString().slice(-12).padStart(12, '0');
            continue;
          }

          // Cannot insert into generated identity column
          if (error.message.includes('cannot insert into column "id"') || error.message.includes('identity')) {
            delete payload.id;
            continue;
          }

          throw new Error(error.message || 'Failed to insert patient into Supabase.');
        }
      }

      if (!insertedRecord) {
        throw new Error(lastError ? lastError.message : 'Failed to register patient in Supabase.');
      }

      await this.addActivityLog('New Patient Registered', `${name} registered into Supabase database`, 'success');
      return this.normalizePatient(insertedRecord);
    }

    // Local Storage Mode
    const newPatient = {
      id: newId,
      name,
      age,
      gender,
      phone,
      contact: phone,
      bloodGroup,
      status: patientData.status || 'Registered',
      ward: patientData.ward || 'General Ward',
      bed: patientData.bed || 'Assigned in Ward',
      doctor: patientData.doctor || 'Attending Physician',
      condition: patientData.condition || 'General Evaluation',
      created_at: new Date().toISOString()
    };

    const db = this.getLocalDB();
    db.patients = db.patients || [];
    db.patients.unshift(newPatient);
    db.stats.totalPatients = db.patients.length;
    db.stats.admittedPatients = db.patients.length;
    this.saveLocalDB(db);

    await this.addActivityLog('New Patient Registered', `${name} registered successfully`, 'info');
    return this.normalizePatient(newPatient);
  }

  async updatePatient(id, updatedData) {
    if (!id) throw new Error('Patient ID is required for update.');

    const name = (updatedData.name || '').trim();
    const age = parseInt(updatedData.age, 10);
    const gender = updatedData.gender;
    const phone = (updatedData.phone || updatedData.contact || '').trim();
    const bloodGroup = updatedData.bloodGroup;

    if (!name) throw new Error('Patient Name is required.');
    if (isNaN(age) || age < 0) throw new Error('Valid Patient Age is required.');
    if (!gender) throw new Error('Patient Gender is required.');
    if (!phone) throw new Error('Phone Number is required.');
    if (!bloodGroup) throw new Error('Blood Group is required.');

    if (this.supabaseClient) {
      let payload = {
        name: name,
        age: age,
        gender: gender,
        phone: phone,
        contact: phone,
        bloodGroup: bloodGroup,
        blood_group: bloodGroup
      };

      let updatedRecord = null;
      let attempts = 0;
      let lastError = null;

      while (attempts < 6) {
        attempts++;
        const { data, error } = await this.supabaseClient.from('patients').update(payload).eq('id', id).select();
        if (!error) {
          updatedRecord = data && data[0] ? data[0] : { id, ...payload };
          break;
        }

        if (error) {
          lastError = error;
          console.warn(`Supabase update attempt ${attempts} failed:`, error.message);

          if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('row-level security'))) {
            throw new Error('Supabase RLS Policy Error: Row Level Security is blocking UPDATE on table "patients". Please configure an UPDATE policy for anon/authenticated in Supabase SQL Editor.');
          }

          const colMatch = error.message.match(/column "([^"]+)" of relation "patients" does not exist/i);
          if (colMatch && colMatch[1]) {
            const badCol = colMatch[1];
            delete payload[badCol];
            if (badCol === 'phone' && !payload.contact) payload.contact = phone;
            if (badCol === 'contact' && !payload.phone) payload.phone = phone;
            if (badCol === 'bloodGroup' && !payload.blood_group) payload.blood_group = bloodGroup;
            if (badCol === 'blood_group' && !payload.bloodGroup) payload.bloodGroup = bloodGroup;
            continue;
          }

          throw new Error(error.message || 'Failed to update patient in Supabase.');
        }
      }

      if (!updatedRecord) {
        throw new Error(lastError ? lastError.message : 'Failed to update patient in Supabase.');
      }

      await this.addActivityLog('Patient Record Updated', `Updated details for ${name} (${id})`, 'info');
      return this.normalizePatient(updatedRecord);
    }

    // Local Storage Mode
    const db = this.getLocalDB();
    const index = (db.patients || []).findIndex(p => p.id === id);
    if (index === -1) throw new Error('Patient record not found.');

    db.patients[index] = {
      ...db.patients[index],
      name,
      age,
      gender,
      phone,
      contact: phone,
      bloodGroup
    };
    this.saveLocalDB(db);

    await this.addActivityLog('Patient Record Updated', `Updated details for ${name} (${id})`, 'info');
    return this.normalizePatient(db.patients[index]);
  }

  async deletePatient(id) {
    if (!id) throw new Error('Patient ID is required for deletion.');

    if (this.supabaseClient) {
      const { error } = await this.supabaseClient.from('patients').delete().eq('id', id);
      if (error) {
        if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('row-level security'))) {
          throw new Error('Supabase RLS Policy Error: Row Level Security is blocking DELETE on table "patients". Please configure a DELETE policy for anon/authenticated in Supabase SQL Editor.');
        }
        throw new Error(error.message || 'Failed to delete patient from Supabase.');
      }

      await this.addActivityLog('Patient Deleted', `Deleted patient record ID: ${id}`, 'emergency');
      return true;
    }

    // Local Storage Mode
    const db = this.getLocalDB();
    const target = (db.patients || []).find(p => p.id === id);
    db.patients = (db.patients || []).filter(p => p.id !== id);
    db.stats.totalPatients = db.patients.length;
    db.stats.admittedPatients = db.patients.length;
    this.saveLocalDB(db);

    await this.addActivityLog('Patient Deleted', `Deleted patient record for ${target ? target.name : id}`, 'emergency');
    return true;
  }

  /* ==========================================================================
     APPOINTMENT REPOSITORY
     ========================================================================== */
  async getAppointments(filter = 'all', searchQuery = '') {
    if (this.supabaseClient) {
      try {
        let query = this.supabaseClient.from('appointments').select('*').order('id', { ascending: false });
        if (filter !== 'all') {
          query = query.eq('status', filter);
        }
        if (searchQuery) {
          query = query.ilike('patientName', `%${searchQuery}%`);
        }
        const { data, error } = await query;
        if (!error && data) return data;
      } catch (err) {
        console.warn('Supabase getAppointments fallback:', err);
      }
    }

    const db = this.getLocalDB();
    let appointments = db.appointments || [];

    if (filter !== 'all') {
      appointments = appointments.filter(a => a.status.toLowerCase() === filter.toLowerCase());
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      appointments = appointments.filter(a =>
        a.patientName.toLowerCase().includes(q) ||
        a.doctor.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q)
      );
    }

    return appointments;
  }

  async addAppointment(appointmentData) {
    const newId = `APT-${Math.floor(Math.random() * 900) + 100}`;
    const newAppointment = {
      id: newId,
      date: appointmentData.date || 'Today',
      status: 'Upcoming',
      ...appointmentData
    };

    if (this.supabaseClient) {
      try {
        const { data, error } = await this.supabaseClient.from('appointments').insert([newAppointment]).select();
        if (!error && data) {
          await this.addActivityLog('Appointment Booked', `Booked for ${newAppointment.patientName} with ${newAppointment.doctor}`, 'info');
          return data[0];
        }
      } catch (err) {
        console.warn('Supabase addAppointment error, saving locally:', err);
      }
    }

    const db = this.getLocalDB();
    db.appointments.unshift(newAppointment);
    db.stats.todayAppointments += 1;
    this.saveLocalDB(db);

    this.addActivityLog('Appointment Booked', `Booked for ${newAppointment.patientName} with ${newAppointment.doctor}`, 'info');
    return newAppointment;
  }

  async updateAppointmentStatus(id, newStatus) {
    if (this.supabaseClient) {
      const { data, error } = await this.supabaseClient
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', id)
        .select()
        .maybeSingle();

      if (error) {
        throw new Error(error.message || 'Failed to update appointment status in Supabase.');
      }
      if (!data) {
        throw new Error('Appointment was not found or the current Supabase policy does not allow this update.');
      }
      return data;
    }

    const db = this.getLocalDB();
    const target = db.appointments.find(a => a.id === id);
    if (!target) {
      throw new Error('Appointment was not found.');
    }

    const previousStatus = target.status;
    target.status = newStatus;
    if (newStatus === 'Completed' && previousStatus !== 'Completed') {
      db.stats.completedAppointments = (db.stats.completedAppointments || 0) + 1;
    }
    this.saveLocalDB(db);
    return target;
  }

  /* ==========================================================================
     DOCTORS REPOSITORY (Supabase Cloud + Local Persistence)
     ========================================================================== */
  async getDoctors(searchQuery = '') {
    if (this.supabaseClient) {
      try {
        let query = this.supabaseClient.from('doctors').select('*');
        
        try {
          query = query.order('created_at', { ascending: false });
        } catch (e) {
          query = query.order('id', { ascending: false });
        }

        const { data, error } = await query;
        if (error) {
          console.error('Supabase getDoctors error:', error);
          if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('row-level security'))) {
            throw new Error('Supabase RLS Policy Error: Row Level Security is enabled on "doctors" table without a SELECT policy. Please run the RLS policies in your Supabase SQL editor.');
          }
          throw new Error(error.message || 'Failed to fetch doctors from Supabase.');
        }

        let doctors = (data || []).map(d => this.normalizeDoctor(d));
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          doctors = doctors.filter(d =>
            d.name.toLowerCase().includes(q) ||
            d.specialization.toLowerCase().includes(q) ||
            d.phone.toLowerCase().includes(q) ||
            d.id.toLowerCase().includes(q)
          );
        }
        return doctors;
      } catch (err) {
        console.error('Failed to retrieve doctors from Supabase:', err);
        throw err;
      }
    }

    // Local Persistence Mode
    const db = this.getLocalDB();
    let doctors = (db.doctors || []).map(d => this.normalizeDoctor(d));
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      doctors = doctors.filter(d =>
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q)
      );
    }
    return doctors;
  }

  async getDoctorById(id) {
    if (!id) return null;
    if (this.supabaseClient) {
      try {
        const { data, error } = await this.supabaseClient.from('doctors').select('*').eq('id', id).maybeSingle();
        if (!error && data) return this.normalizeDoctor(data);
      } catch (err) {
        console.warn('Supabase getDoctorById error:', err);
      }
    }
    const doctors = await this.getDoctors();
    return doctors.find(d => d.id === id) || null;
  }

  async addDoctor(doctorData) {
    const name = (doctorData.name || '').trim();
    const specialization = (doctorData.specialization || doctorData.specialty || '').trim();
    const phone = (doctorData.phone || doctorData.contact || '').trim();

    if (!name) throw new Error('Doctor Name is required.');
    if (!specialization) throw new Error('Specialization is required.');
    if (!phone) throw new Error('Phone Number is required.');

    const newId = `DOC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;

    if (this.supabaseClient) {
      // Adaptive insertion to support different Supabase table column names
      let payload = {
        id: newId,
        name: name,
        specialization: specialization,
        specialty: specialization,
        phone: phone,
        contact: phone,
        department: specialization,
        status: doctorData.status || 'On Duty',
        room: doctorData.room || `OPD-${Math.floor(100 + Math.random() * 800)}`,
        appointmentsCount: 0
      };

      let insertedRecord = null;
      let attempts = 0;
      let lastError = null;

      while (attempts < 6) {
        attempts++;
        const { data, error } = await this.supabaseClient.from('doctors').insert([payload]).select();
        if (!error && data && data.length > 0) {
          insertedRecord = data[0];
          break;
        }

        if (error) {
          lastError = error;
          console.warn(`Supabase doctor insert attempt ${attempts} failed:`, error.message);

          // RLS error check
          if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('row-level security'))) {
            throw new Error('Supabase RLS Policy Error: Row Level Security is blocking INSERT on the "doctors" table. Please configure an INSERT policy for anon/authenticated in your Supabase SQL Editor.');
          }

          // Column does not exist error
          const colMatch = error.message.match(/column "([^"]+)" of relation "doctors" does not exist/i);
          if (colMatch && colMatch[1]) {
            const badCol = colMatch[1];
            delete payload[badCol];
            if (badCol === 'specialization' && !payload.specialty) payload.specialty = specialization;
            if (badCol === 'specialty' && !payload.specialization) payload.specialization = specialization;
            if (badCol === 'phone' && !payload.contact) payload.contact = phone;
            if (badCol === 'contact' && !payload.phone) payload.phone = phone;
            continue;
          }

          // UUID format requirement check
          if (error.message.includes('type uuid') || error.message.includes('uuid')) {
            payload.id = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : '00000000-0000-0000-0000-' + Date.now().toString().slice(-12).padStart(12, '0');
            continue;
          }

          // Generated identity column check
          if (error.message.includes('cannot insert into column "id"') || error.message.includes('identity')) {
            delete payload.id;
            continue;
          }

          throw new Error(error.message || 'Failed to insert doctor into Supabase.');
        }
      }

      if (!insertedRecord) {
        throw new Error(lastError ? lastError.message : 'Failed to register doctor in Supabase.');
      }

      await this.addActivityLog('New Doctor Registered', `${name} (${specialization}) added to Supabase doctors`, 'success');
      return this.normalizeDoctor(insertedRecord);
    }

    // Local Storage Mode
    const newDoctor = {
      id: newId,
      name,
      specialization,
      specialty: specialization,
      phone,
      contact: phone,
      department: specialization,
      status: doctorData.status || 'On Duty',
      room: `OPD-${Math.floor(100 + Math.random() * 800)}`,
      appointmentsCount: 0,
      created_at: new Date().toISOString()
    };

    const db = this.getLocalDB();
    db.doctors = db.doctors || [];
    db.doctors.unshift(newDoctor);
    db.stats.doctorsOnDuty = db.doctors.length;
    this.saveLocalDB(db);

    await this.addActivityLog('New Doctor Registered', `${name} (${specialization}) added to medical staff`, 'info');
    return this.normalizeDoctor(newDoctor);
  }

  async updateDoctor(id, updatedData) {
    if (!id) throw new Error('Doctor ID is required for update.');

    const name = (updatedData.name || '').trim();
    const specialization = (updatedData.specialization || updatedData.specialty || '').trim();
    const phone = (updatedData.phone || updatedData.contact || '').trim();

    if (!name) throw new Error('Doctor Name is required.');
    if (!specialization) throw new Error('Specialization is required.');
    if (!phone) throw new Error('Phone Number is required.');

    if (this.supabaseClient) {
      let payload = {
        name: name,
        specialization: specialization,
        specialty: specialization,
        phone: phone,
        contact: phone,
        department: specialization
      };

      let updatedRecord = null;
      let attempts = 0;
      let lastError = null;

      while (attempts < 6) {
        attempts++;
        const { data, error } = await this.supabaseClient.from('doctors').update(payload).eq('id', id).select();
        if (!error) {
          updatedRecord = data && data[0] ? data[0] : { id, ...payload };
          break;
        }

        if (error) {
          lastError = error;
          console.warn(`Supabase doctor update attempt ${attempts} failed:`, error.message);

          if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('row-level security'))) {
            throw new Error('Supabase RLS Policy Error: Row Level Security is blocking UPDATE on the "doctors" table. Please configure an UPDATE policy for anon/authenticated in Supabase SQL Editor.');
          }

          const colMatch = error.message.match(/column "([^"]+)" of relation "doctors" does not exist/i);
          if (colMatch && colMatch[1]) {
            const badCol = colMatch[1];
            delete payload[badCol];
            if (badCol === 'specialization' && !payload.specialty) payload.specialty = specialization;
            if (badCol === 'specialty' && !payload.specialization) payload.specialization = specialization;
            if (badCol === 'phone' && !payload.contact) payload.contact = phone;
            if (badCol === 'contact' && !payload.phone) payload.phone = phone;
            continue;
          }

          throw new Error(error.message || 'Failed to update doctor in Supabase.');
        }
      }

      if (!updatedRecord) {
        throw new Error(lastError ? lastError.message : 'Failed to update doctor in Supabase.');
      }

      await this.addActivityLog('Doctor Record Updated', `Updated details for ${name} (${id})`, 'info');
      return this.normalizeDoctor(updatedRecord);
    }

    // Local Storage Mode
    const db = this.getLocalDB();
    const index = (db.doctors || []).findIndex(d => d.id === id);
    if (index === -1) throw new Error('Doctor record not found.');

    db.doctors[index] = {
      ...db.doctors[index],
      name,
      specialization,
      specialty: specialization,
      phone,
      contact: phone,
      department: specialization
    };
    this.saveLocalDB(db);

    await this.addActivityLog('Doctor Record Updated', `Updated details for ${name} (${id})`, 'info');
    return this.normalizeDoctor(db.doctors[index]);
  }

  async deleteDoctor(id) {
    if (!id) throw new Error('Doctor ID is required for deletion.');

    if (this.supabaseClient) {
      const { error } = await this.supabaseClient.from('doctors').delete().eq('id', id);
      if (error) {
        if (error.code === '42501' || (error.message && error.message.toLowerCase().includes('row-level security'))) {
          throw new Error('Supabase RLS Policy Error: Row Level Security is blocking DELETE on the "doctors" table. Please configure a DELETE policy for anon/authenticated in Supabase SQL Editor.');
        }
        throw new Error(error.message || 'Failed to delete doctor from Supabase.');
      }

      await this.addActivityLog('Doctor Removed', `Deleted doctor record ID: ${id}`, 'emergency');
      return true;
    }

    // Local Storage Mode
    const db = this.getLocalDB();
    const target = (db.doctors || []).find(d => d.id === id);
    db.doctors = (db.doctors || []).filter(d => d.id !== id);
    db.stats.doctorsOnDuty = db.doctors.length;
    this.saveLocalDB(db);

    await this.addActivityLog('Doctor Removed', `Deleted doctor record for ${target ? target.name : id}`, 'emergency');
    return true;
  }

  async getWards() {
    const db = this.getLocalDB();
    return db.wards || [];
  }

  async getCriticalTelemetry() {
    const db = this.getLocalDB();
    return db.criticalTelemetry || [];
  }

  /* ==========================================================================
     ACTIVITY AUDIT LOG
     ========================================================================== */
  async getActivityLogs() {
    const db = this.getLocalDB();
    return db.activityLogs || [];
  }

  async addActivityLog(title, desc, type = 'info') {
    const db = this.getLocalDB();
    const newLog = {
      id: `LOG-${Date.now()}`,
      title,
      desc,
      time: 'Just now',
      type
    };
    db.activityLogs.unshift(newLog);
    if (db.activityLogs.length > 20) {
      db.activityLogs.pop();
    }
    this.saveLocalDB(db);
    return newLog;
  }
}

// Attach singleton instance to window
window.HospitalDB = new HospitalDatabaseService();
