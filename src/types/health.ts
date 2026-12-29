export type BloodGroup = 'A' | 'B' | 'AB' | 'O' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'ไม่ทราบ';

export interface ThaiAddress {
  houseNo: string;
  moo: string;
  subdistrict: string;
  district: string;
  province: string;
  postalCode: string;
}

export interface Profile {
  id: string;
  runNumber: string; // 6-digit e.g. "000001"
  fullName: string;
  birthDate: string; // YYYY-MM-DD
  phone: string;
  bloodGroup: BloodGroup;
  heightCm: number;
  weightKg: number;
  chronicDiseases: string;
  regularMedications: string;
  drugAllergies: string;
  foodAllergies: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  address: ThaiAddress;
  updatedAt: string;
}

export interface HealthLog {
  id: string;
  profileId: string;
  recordedAt: string; // YYYY-MM-DDTHH:mm
  systolic: number; // ความดันตัวบน mmHg
  diastolic: number; // ความดันตัวล่าง mmHg
  heartRate: number; // ชีพจร bpm
  bloodSugar: number | null; // น้ำตาลในเลือด mg/dL
  spo2: number | null; // ออกซิเจนในเลือด %
  notes: string;
}

export interface Doctor {
  id: string;
  profileId: string;
  name: string;
  specialty: string;
  hospital: string;
  phone: string;
}

export type AppointmentStatus = 'รอนัด' | 'เสร็จสิ้น';

export interface Appointment {
  id: string;
  profileId: string;
  doctorId: string;
  appointmentAt: string; // YYYY-MM-DDTHH:mm
  topic: string;
  preparation: string;
  status: AppointmentStatus;
}

export interface LocalEmergencyUnit {
  id: string;
  province: string;
  district: string;
  name: string;
  category: 'โรงพยาบาล' | 'กู้ภัย/มูลนิธิ' | 'สาธารณสุข/อื่นๆ';
  phone: string;
  note?: string;
  isCustom?: boolean;
}

export interface HealthDatabase {
  profiles: Profile[];
  healthLogs: HealthLog[];
  doctors: Doctor[];
  appointments: Appointment[];
}

export type AuthMode = 'signed_out' | 'google' | 'demo';

export type AppTab =
  | 'dashboard'
  | 'profiles'
  | 'health_logs'
  | 'doctors'
  | 'report'
  | 'emergency'
  | 'guide';

export interface GoogleUserInfo {
  email: string;
  name: string;
  picture?: string;
}

export interface SyncStatus {
  state: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncedAt?: string;
  message?: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
}
