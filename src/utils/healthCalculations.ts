import { GoogleGenAI } from '@google/genai';
import { HealthLog, Profile } from '../types/health';

export function generateNextRunNumber(profiles: Profile[]): string {
  if (profiles.length === 0) return '000001';
  let maxNum = 0;
  for (const p of profiles) {
    const parsed = parseInt(p.runNumber, 10);
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return String(maxNum + 1).padStart(6, '0');
}

export function calculateAge(birthDateStr: string): {
  years: number;
  months: number;
  label: string;
} | null {
  if (!birthDateStr) return null;
  const dob = new Date(birthDateStr);
  if (Number.isNaN(dob.getTime())) return null;

  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  if (now.getDate() < dob.getDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return { years: 0, months: 0, label: '0 ปี' };

  return {
    years,
    months,
    label: months > 0 ? `${years} ปี ${months} เดือน` : `${years} ปี`,
  };
}

export interface BmiResult {
  bmi: number;
  category: string;
  advice: string;
  tone: 'emerald' | 'sky' | 'amber' | 'rose';
}

export function calculateBmi(heightCm: number, weightKg: number): BmiResult | null {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));

  // เกณฑ์ BMI สำหรับคนไทย / เอเชีย (กรมอนามัย กระทรวงสาธารณสุข)
  if (bmi < 18.5) {
    return {
      bmi,
      category: 'น้ำหนักต่ำกว่าเกณฑ์ (ผอม)',
      advice: 'ควรรับประทานอาหารให้ครบ 5 หมู่ เพิ่มโปรตีนและพลังงานอย่างเหมาะสม',
      tone: 'amber',
    };
  }
  if (bmi < 23.0) {
    return {
      bmi,
      category: 'สมส่วน (น้ำหนักปกติ)',
      advice: 'อยู่ในเกณฑ์สุขภาพดี ควรรักษาสมดุลอาหารและการออกกำลังกายสม่ำเสมอ',
      tone: 'emerald',
    };
  }
  if (bmi < 25.0) {
    return {
      bmi,
      category: 'ท้วม / น้ำหนักเกิน',
      advice: 'เริ่มมีความเสี่ยงต่อภาวะน้ำหนักเกิน แนะนำคุมหวาน-มัน และออกกำลังกาย',
      tone: 'sky',
    };
  }
  if (bmi < 30.0) {
    return {
      bmi,
      category: 'โรคอ้วนระดับ 1',
      advice: 'ควรควบคุมอาหาร ลดแป้ง/น้ำตาล และตรวจสุขภาพประจำปีสม่ำเสมอ',
      tone: 'amber',
    };
  }
  return {
    bmi,
    category: 'โรคอ้วนระดับ 2 (เสี่ยงสูง)',
    advice: 'มีความเสี่ยงต่อความดัน เบาหวาน และหัวใจ ควรปรึกษาแพทย์เพื่อวางแผนดูแล',
    tone: 'rose',
  };
}

export interface RuleBasedAnalysis {
  count: number;
  avgSystolic: number;
  avgDiastolic: number;
  avgHeartRate: number;
  avgBloodSugar: number | null;
  avgSpo2: number | null;
  bpCategory: { label: string; tone: 'emerald' | 'sky' | 'amber' | 'rose'; detail: string };
  hrCategory: { label: string; tone: 'emerald' | 'amber' | 'rose'; detail: string };
  sugarCategory: { label: string; tone: 'emerald' | 'amber' | 'rose' | 'slate'; detail: string };
  spo2Category: { label: string; tone: 'emerald' | 'amber' | 'rose' | 'slate'; detail: string };
  alerts: string[];
  recommendations: string[];
}

export function analyzeHealthLogsRuleBased(logs: HealthLog[]): RuleBasedAnalysis | null {
  if (logs.length === 0) return null;

  const sumSys = logs.reduce((acc, l) => acc + l.systolic, 0);
  const sumDia = logs.reduce((acc, l) => acc + l.diastolic, 0);
  const sumHr = logs.reduce((acc, l) => acc + l.heartRate, 0);

  const sugarLogs = logs.filter((l) => l.bloodSugar !== null && l.bloodSugar > 0);
  const spo2Logs = logs.filter((l) => l.spo2 !== null && l.spo2 > 0);

  const avgSystolic = Math.round(sumSys / logs.length);
  const avgDiastolic = Math.round(sumDia / logs.length);
  const avgHeartRate = Math.round(sumHr / logs.length);
  const avgBloodSugar =
    sugarLogs.length > 0
      ? Math.round(sugarLogs.reduce((acc, l) => acc + (l.bloodSugar ?? 0), 0) / sugarLogs.length)
      : null;
  const avgSpo2 =
    spo2Logs.length > 0
      ? Number(
          (spo2Logs.reduce((acc, l) => acc + (l.spo2 ?? 0), 0) / spo2Logs.length).toFixed(1)
        )
      : null;

  const alerts: string[] = [];
  const recommendations: string[] = [];

  // Blood Pressure classification
  let bpCategory: RuleBasedAnalysis['bpCategory'];
  if (avgSystolic < 90 || avgDiastolic < 60) {
    bpCategory = {
      label: 'ความดันโลหิตค่อนข้างต่ำ',
      tone: 'amber',
      detail: 'ค่าเฉลี่ยต่ำกว่า 90/60 mmHg อาจมีอาการหน้ามืดหรือเวียนศีรษะได้',
    };
    recommendations.push('ดื่มน้ำให้เพียงพอ หลีกเลี่ยงการลุกเปลี่ยนท่าอย่างรวดเร็ว');
  } else if (avgSystolic < 120 && avgDiastolic < 80) {
    bpCategory = {
      label: 'ความดันโลหิตปกติ',
      tone: 'emerald',
      detail: 'ค่าเฉลี่ยอยู่ในเกณฑ์เหมาะสม (< 120/80 mmHg)',
    };
  } else if (avgSystolic < 130 && avgDiastolic < 85) {
    bpCategory = {
      label: 'ความดันค่อนข้างสูง (เฝ้าระวัง)',
      tone: 'sky',
      detail: 'อยู่ในช่วง 120-129 / 80-84 mmHg แนะนำลดอาหารเค็มและวัดซ้ำสม่ำเสมอ',
    };
    recommendations.push('ลดโซเดียมในอาหาร และออกกำลังกายแบบแอโรบิกอย่างน้อย 150 นาที/สัปดาห์');
  } else if (avgSystolic < 140 && avgDiastolic < 90) {
    bpCategory = {
      label: 'ความดันโลหิตสูงเล็กน้อย',
      tone: 'amber',
      detail: 'ค่าเฉลี่ย 130-139 / 85-89 mmHg ควรติดตามค่าต่อเนื่องและปรึกษาแพทย์',
    };
    alerts.push('ความดันโลหิตเฉลี่ยเริ่มสูงกว่าเกณฑ์ปกติ');
  } else {
    bpCategory = {
      label: 'ความดันโลหิตสูง',
      tone: 'rose',
      detail: 'ค่าเฉลี่ย >= 140/90 mmHg ควรพบแพทย์เพื่อประเมินและปรับการดูแล',
    };
    alerts.push('ความดันโลหิตเฉลี่ยอยู่ในเกณฑ์สูง (>= 140/90 mmHg)');
  }

  // Check any crisis single reading
  const crisisReadings = logs.filter((l) => l.systolic >= 180 || l.diastolic >= 120);
  if (crisisReadings.length > 0) {
    alerts.push(
      `พบการบันทึกความดันโลหิตสูงวิกฤต (>= 180/120 mmHg) จำนวน ${crisisReadings.length} ครั้ง หากมีอาการเจ็บหน้าอก เหนื่อยหอบ หรือปวดศีรษะรุนแรง ให้ติดต่อ 1669 ทันที`
    );
  }

  // Heart rate classification
  let hrCategory: RuleBasedAnalysis['hrCategory'];
  if (avgHeartRate < 60) {
    hrCategory = {
      label: 'ชีพจรช้ากว่าปกติ (< 60 bpm)',
      tone: 'amber',
      detail: 'หากไม่ได้ออกกำลังกายเป็นประจำหรือมีอาการหน้ามืด ควรปรึกษาแพทย์',
    };
  } else if (avgHeartRate <= 100) {
    hrCategory = {
      label: 'ชีพจรปกติ (60-100 bpm)',
      tone: 'emerald',
      detail: 'อัตราการเต้นของหัวใจขณะพักอยู่ในเกณฑ์ปกติ',
    };
  } else {
    hrCategory = {
      label: 'ชีพจรเร็วกว่าปกติ (> 100 bpm)',
      tone: 'rose',
      detail: 'อาจเกิดจากความเครียด คาเฟอีน พักผ่อนน้อย หรือภาวะหัวใจเต้นเร็ว',
    };
    alerts.push('อัตราการเต้นของหัวใจเฉลี่ยสูงกว่า 100 ครั้ง/นาที');
  }

  // Blood Sugar classification (general guidance)
  let sugarCategory: RuleBasedAnalysis['sugarCategory'];
  if (avgBloodSugar === null) {
    sugarCategory = {
      label: 'ยังไม่มีข้อมูลน้ำตาลในเลือด',
      tone: 'slate',
      detail: 'สามารถกรอกค่าน้ำตาลในเลือด (mg/dL) เพิ่มเติมเมื่อตรวจวัดได้',
    };
  } else if (avgBloodSugar < 70) {
    sugarCategory = {
      label: 'น้ำตาลในเลือดต่ำ (< 70 mg/dL)',
      tone: 'rose',
      detail: 'เสี่ยงภาวะน้ำตาลต่ำ อาจใจสั่น มือสั่น หน้ามืด ควรรีบดูแลและปรึกษาแพทย์',
    };
    alerts.push('พบระดับน้ำตาลในเลือดเฉลี่ยต่ำกว่า 70 mg/dL');
  } else if (avgBloodSugar <= 99) {
    sugarCategory = {
      label: 'น้ำตาลในเลือดปกติ (เกณฑ์อดอาหาร)',
      tone: 'emerald',
      detail: 'อยู่ในช่วง 70-99 mg/dL (หากวัดหลังอาหารควรต่ำกว่า 140 mg/dL)',
    };
  } else if (avgBloodSugar <= 125) {
    sugarCategory = {
      label: 'น้ำตาลเริ่มสูง / เสี่ยงเบาหวาน',
      tone: 'amber',
      detail: 'ค่าเฉลี่ย 100-125 mg/dL (กรณีอดอาหาร) แนะนำคุมอาหารหวานและแป้งขัดขาว',
    };
    recommendations.push('ลดเครื่องดื่มรสหวาน ขนมหวาน และเพิ่มผักกากใยในมื้ออาหาร');
  } else {
    sugarCategory = {
      label: 'น้ำตาลในเลือดสูง (>= 126 mg/dL)',
      tone: 'rose',
      detail: 'หากเป็นค่าอดอาหารควรปรึกษาแพทย์เพื่อตรวจ HbA1c และวางแผนการรักษา',
    };
    alerts.push('ระดับน้ำตาลในเลือดเฉลี่ยอยู่ในเกณฑ์สูง');
  }

  // SpO2 classification
  let spo2Category: RuleBasedAnalysis['spo2Category'];
  if (avgSpo2 === null) {
    spo2Category = {
      label: 'ยังไม่มีข้อมูลออกซิเจน (SpO2)',
      tone: 'slate',
      detail: 'สามารถกรอกค่าออกซิเจนปลายนิ้ว (%) เพิ่มเติมได้',
    };
  } else if (avgSpo2 >= 95) {
    spo2Category = {
      label: 'ออกซิเจนในเลือดปกติ (>= 95%)',
      tone: 'emerald',
      detail: 'ระดับความอิ่มตัวของออกซิเจนอยู่ในเกณฑ์ดี',
    };
  } else if (avgSpo2 >= 90) {
    spo2Category = {
      label: 'ออกซิเจนค่อนข้างต่ำ (90-94%)',
      tone: 'amber',
      detail: 'ควรนั่งพัก สูดหายใจลึกๆ และตรวจซ้ำ หากไม่ดีขึ้นควรพบแพทย์',
    };
    alerts.push('ค่าออกซิเจนในเลือดเฉลี่ยอยู่ระหว่าง 90-94% ควรติดตามใกล้ชิด');
  } else {
    spo2Category = {
      label: 'ออกซิเจนต่ำผิดปกติ (< 90%)',
      tone: 'rose',
      detail: 'เป็นภาวะขาดออกซิเจน ควรรีบพบแพทย์หรือโทร 1669 ทันทีหากหายใจลำบาก',
    };
    alerts.push('พบค่าออกซิเจนในเลือดเฉลี่ยต่ำกว่า 90%');
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'บันทึกค่าสุขภาพอย่างสม่ำเสมอในเวลาใกล้เคียงกันทุกวัน เพื่อให้เห็นแนวโน้มที่แม่นยำ'
    );
    recommendations.push('นำรายงานสรุป A4 จากแอปนี้ไปพบแพทย์ตามนัดเพื่อช่วยในการวินิจฉัย');
  }

  return {
    count: logs.length,
    avgSystolic,
    avgDiastolic,
    avgHeartRate,
    avgBloodSugar,
    avgSpo2,
    bpCategory,
    hrCategory,
    sugarCategory,
    spo2Category,
    alerts,
    recommendations,
  };
}

export async function analyzeWithUserGeminiKey(
  apiKey: string,
  profile: Profile | undefined,
  logs: HealthLog[]
): Promise<string> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('กรุณากรอก Gemini API Key ของคุณก่อน');
  }
  const ai = new GoogleGenAI({ apiKey: trimmedKey });
  const recentLogs = logs
    .slice()
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
    .slice(0, 20);

  const summaryPayload = {
    profile: profile
      ? {
          age: calculateAge(profile.birthDate)?.label ?? 'ไม่ระบุ',
          bmi: calculateBmi(profile.heightCm, profile.weightKg),
          chronicDiseases: profile.chronicDiseases || 'ไม่มี',
          regularMedications: profile.regularMedications || 'ไม่มี',
        }
      : null,
    logs: recentLogs.map((l) => ({
      date: l.recordedAt,
      bp: `${l.systolic}/${l.diastolic}`,
      hr: l.heartRate,
      sugar: l.bloodSugar,
      spo2: l.spo2,
      notes: l.notes,
    })),
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `คุณเป็นผู้ช่วยสรุปข้อมูลสุขภาพภาษาไทย ช่วยสรุปแนวโน้มค่าสุขภาพจากข้อมูลต่อไปนี้อย่างกระชับ อ่านง่าย เป็นข้อๆ (3-5 ข้อ) พร้อมคำถามแนะนำสำหรับนำไปปรึกษาแพทย์ และระบุหมายเหตุว่าไม่ใช่การวินิจฉัยทางการแพทย์:\n\n${JSON.stringify(summaryPayload, null, 2)}`,
  });

  return response.text || 'ไม่สามารถสร้างคำสรุปได้ในขณะนี้';
}

export function formatThaiDate(dateStr: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatThaiDateTime(dateTimeStr: string): string {
  if (!dateTimeStr) return '-';
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return dateTimeStr;
  return d.toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function sanitizeFilename(text: string): string {
  return text.replace(/[\\/:*?"<>|]/g, '_').trim();
}
