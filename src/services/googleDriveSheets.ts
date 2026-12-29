import {
  Appointment,
  Doctor,
  GoogleUserInfo,
  HealthDatabase,
  HealthLog,
  Profile,
} from '../types/health';

export const SPREADSHEET_TITLE = 'ฐานข้อมูล_บันทึกสุขภาพประจำตัว';

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'openid',
  'email',
  'profile',
].join(' ');

export const SHEET_TABS = ['Profiles', 'HealthLogs', 'Doctors', 'Appointments'] as const;

const CLIENT_ID_STORAGE_KEY = 'phr_google_client_id';

export function getSavedGoogleClientId(): string {
  const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  const localClientId = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
  return (localClientId || envClientId || '').trim();
}

export function saveGoogleClientId(clientId: string): void {
  const trimmed = clientId.trim();
  if (trimmed) {
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, trimmed);
  } else {
    localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
  }
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

// Keep access token strictly in memory (never in localStorage/sessionStorage)
let inMemoryAccessToken: string | null = null;

export function getInMemoryAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function clearInMemoryAccessToken(): void {
  if (inMemoryAccessToken && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(inMemoryAccessToken);
    } catch {
      // ignore revoke errors
    }
  }
  inMemoryAccessToken = null;
}

export async function signInWithGoogleGIS(clientId: string): Promise<{
  accessToken: string;
  user: GoogleUserInfo;
}> {
  const trimmedClientId = clientId.trim();
  if (!trimmedClientId) {
    throw new Error('ยังไม่ได้ตั้งค่า Google OAuth Client ID กรุณาตั้งค่าในคู่มือด้านล่างก่อนเข้าสู่ระบบ');
  }

  if (!window.google?.accounts?.oauth2) {
    throw new Error(
      'ไม่สามารถโหลด Google Identity Services ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่อีกครั้ง'
    );
  }

  const token = await new Promise<string>((resolve, reject) => {
    const tokenClient = window.google!.accounts!.oauth2!.initTokenClient({
      client_id: trimmedClientId,
      scope: GOOGLE_SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(resp.error_description || resp.error || 'การเข้าสู่ระบบด้วย Google ถูกยกเลิก')
          );
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'ไม่สามารถเปิดหน้าต่างเข้าสู่ระบบ Google ได้'));
      },
    });
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });

  inMemoryAccessToken = token;

  const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok) {
    throw new Error('ไม่สามารถดึงข้อมูลโปรไฟล์บัญชี Google ได้');
  }
  const userJson = await userRes.json();
  return {
    accessToken: token,
    user: {
      email: userJson.email || '',
      name: userJson.name || userJson.email || 'ผู้ใช้งาน Google',
      picture: userJson.picture,
    },
  };
}

async function googleFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) {
    inMemoryAccessToken = null;
    throw new Error('UNAUTHORIZED_401');
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google API error (${res.status}): ${text}`);
  }
  return res.json();
}

const PROFILES_HEADER = [
  'id',
  'runNumber',
  'fullName',
  'birthDate',
  'phone',
  'bloodGroup',
  'heightCm',
  'weightKg',
  'chronicDiseases',
  'regularMedications',
  'drugAllergies',
  'foodAllergies',
  'emergencyContactName',
  'emergencyContactPhone',
  'emergencyContactRelation',
  'houseNo',
  'moo',
  'subdistrict',
  'district',
  'province',
  'postalCode',
  'updatedAt',
];

const HEALTH_LOGS_HEADER = [
  'id',
  'profileId',
  'recordedAt',
  'systolic',
  'diastolic',
  'heartRate',
  'bloodSugar',
  'spo2',
  'notes',
];

const DOCTORS_HEADER = ['id', 'profileId', 'name', 'specialty', 'hospital', 'phone'];

const APPOINTMENTS_HEADER = [
  'id',
  'profileId',
  'doctorId',
  'appointmentAt',
  'topic',
  'preparation',
  'status',
];

export async function findOrCreateHealthSpreadsheet(
  accessToken: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; created: boolean }> {
  const query = encodeURIComponent(
    `name='${SPREADSHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`
  );
  const searchData = await googleFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&spaces=drive`,
    accessToken
  );

  if (Array.isArray(searchData.files) && searchData.files.length > 0) {
    const existing = searchData.files[0];
    await ensureRequiredTabsExist(accessToken, existing.id);
    return {
      spreadsheetId: existing.id,
      spreadsheetUrl:
        existing.webViewLink || `https://docs.google.com/spreadsheets/d/${existing.id}`,
      created: false,
    };
  }

  // Create new spreadsheet with 4 required tabs
  const created = await googleFetch('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: SPREADSHEET_TITLE, locale: 'th_TH' },
      sheets: SHEET_TABS.map((title) => ({ properties: { title } })),
    }),
  });

  const spreadsheetId = created.spreadsheetId as string;

  // Initialize header rows for all 4 tabs
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          { range: 'Profiles!A1', values: [PROFILES_HEADER] },
          { range: 'HealthLogs!A1', values: [HEALTH_LOGS_HEADER] },
          { range: 'Doctors!A1', values: [DOCTORS_HEADER] },
          { range: 'Appointments!A1', values: [APPOINTMENTS_HEADER] },
        ],
      }),
    }
  );

  return {
    spreadsheetId,
    spreadsheetUrl:
      created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
    created: true,
  };
}

async function ensureRequiredTabsExist(accessToken: string, spreadsheetId: string): Promise<void> {
  const meta = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    accessToken
  );
  const existingTitles = new Set<string>(
    (meta.sheets || []).map((s: { properties?: { title?: string } }) => s.properties?.title || '')
  );

  const missing = SHEET_TABS.filter((tab) => !existingTitles.has(tab));
  if (missing.length > 0) {
    await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missing.map((title) => ({ addSheet: { properties: { title } } })),
        }),
      }
    );

    const headerMap: Record<(typeof SHEET_TABS)[number], string[]> = {
      Profiles: PROFILES_HEADER,
      HealthLogs: HEALTH_LOGS_HEADER,
      Doctors: DOCTORS_HEADER,
      Appointments: APPOINTMENTS_HEADER,
    };

    await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'RAW',
          data: missing.map((tab) => ({
            range: `${tab}!A1`,
            values: [headerMap[tab]],
          })),
        }),
      }
    );
  }
}

export async function loadHealthDatabaseFromSheets(
  accessToken: string,
  spreadsheetId: string
): Promise<HealthDatabase> {
  const ranges = SHEET_TABS.map((t) => `ranges=${encodeURIComponent(`${t}!A1:Z2000`)}`).join('&');
  const res = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${ranges}`,
    accessToken
  );

  const valueRanges: Array<{ values?: string[][] }> = res.valueRanges || [];
  const profileRows = (valueRanges[0]?.values || []).slice(1);
  const logRows = (valueRanges[1]?.values || []).slice(1);
  const doctorRows = (valueRanges[2]?.values || []).slice(1);
  const appointmentRows = (valueRanges[3]?.values || []).slice(1);

  const profiles: Profile[] = profileRows
    .filter((r) => r[0])
    .map((r) => ({
      id: r[0] || '',
      runNumber: String(r[1] || '000001').padStart(6, '0'),
      fullName: r[2] || '',
      birthDate: r[3] || '',
      phone: r[4] || '',
      bloodGroup: (r[5] as Profile['bloodGroup']) || 'ไม่ทราบ',
      heightCm: Number(r[6]) || 0,
      weightKg: Number(r[7]) || 0,
      chronicDiseases: r[8] || '',
      regularMedications: r[9] || '',
      drugAllergies: r[10] || '',
      foodAllergies: r[11] || '',
      emergencyContactName: r[12] || '',
      emergencyContactPhone: r[13] || '',
      emergencyContactRelation: r[14] || '',
      address: {
        houseNo: r[15] || '',
        moo: r[16] || '',
        subdistrict: r[17] || '',
        district: r[18] || '',
        province: r[19] || 'กรุงเทพมหานคร',
        postalCode: r[20] || '',
      },
      updatedAt: r[21] || new Date().toISOString(),
    }));

  const healthLogs: HealthLog[] = logRows
    .filter((r) => r[0])
    .map((r) => ({
      id: r[0] || '',
      profileId: r[1] || '',
      recordedAt: r[2] || '',
      systolic: Number(r[3]) || 0,
      diastolic: Number(r[4]) || 0,
      heartRate: Number(r[5]) || 0,
      bloodSugar: r[6] ? Number(r[6]) : null,
      spo2: r[7] ? Number(r[7]) : null,
      notes: r[8] || '',
    }));

  const doctors: Doctor[] = doctorRows
    .filter((r) => r[0])
    .map((r) => ({
      id: r[0] || '',
      profileId: r[1] || '',
      name: r[2] || '',
      specialty: r[3] || '',
      hospital: r[4] || '',
      phone: r[5] || '',
    }));

  const appointments: Appointment[] = appointmentRows
    .filter((r) => r[0])
    .map((r) => ({
      id: r[0] || '',
      profileId: r[1] || '',
      doctorId: r[2] || '',
      appointmentAt: r[3] || '',
      topic: r[4] || '',
      preparation: r[5] || '',
      status: r[6] === 'เสร็จสิ้น' ? 'เสร็จสิ้น' : 'รอนัด',
    }));

  return { profiles, healthLogs, doctors, appointments };
}

export async function saveHealthDatabaseToSheets(
  accessToken: string,
  spreadsheetId: string,
  db: HealthDatabase
): Promise<void> {
  const profileValues = [
    PROFILES_HEADER,
    ...db.profiles.map((p) => [
      p.id,
      p.runNumber,
      p.fullName,
      p.birthDate,
      p.phone,
      p.bloodGroup,
      String(p.heightCm || ''),
      String(p.weightKg || ''),
      p.chronicDiseases,
      p.regularMedications,
      p.drugAllergies,
      p.foodAllergies,
      p.emergencyContactName,
      p.emergencyContactPhone,
      p.emergencyContactRelation,
      p.address.houseNo,
      p.address.moo,
      p.address.subdistrict,
      p.address.district,
      p.address.province,
      p.address.postalCode,
      p.updatedAt,
    ]),
  ];

  const logValues = [
    HEALTH_LOGS_HEADER,
    ...db.healthLogs.map((l) => [
      l.id,
      l.profileId,
      l.recordedAt,
      String(l.systolic),
      String(l.diastolic),
      String(l.heartRate),
      l.bloodSugar !== null ? String(l.bloodSugar) : '',
      l.spo2 !== null ? String(l.spo2) : '',
      l.notes,
    ]),
  ];

  const doctorValues = [
    DOCTORS_HEADER,
    ...db.doctors.map((d) => [d.id, d.profileId, d.name, d.specialty, d.hospital, d.phone]),
  ];

  const appointmentValues = [
    APPOINTMENTS_HEADER,
    ...db.appointments.map((a) => [
      a.id,
      a.profileId,
      a.doctorId,
      a.appointmentAt,
      a.topic,
      a.preparation,
      a.status,
    ]),
  ];

  // Clear existing ranges first so deleted rows are removed cleanly
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: SHEET_TABS.map((t) => `${t}!A1:Z2000`),
      }),
    }
  );

  // Write updated tables using RAW so leading zeros (e.g. "000001", "081...") are preserved
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          { range: 'Profiles!A1', values: profileValues },
          { range: 'HealthLogs!A1', values: logValues },
          { range: 'Doctors!A1', values: doctorValues },
          { range: 'Appointments!A1', values: appointmentValues },
        ],
      }),
    }
  );
}
