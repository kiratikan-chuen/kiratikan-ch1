import React, { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Database,
  FileSpreadsheet,
  HeartPulse,
  Lock,
  PlayCircle,
  ShieldAlert,
} from 'lucide-react';
import { getSavedGoogleClientId } from '../services/googleDriveSheets';
import { GoogleSetupGuide } from './GoogleSetupGuide';

interface AuthLandingProps {
  onGoogleSignIn: (clientId: string) => void;
  onStartDemo: () => void;
  isSigningIn: boolean;
  authError: string | null;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({
  onGoogleSignIn,
  onStartDemo,
  isSigningIn,
  authError,
}) => {
  const [clientId, setClientId] = useState<string>(() => getSavedGoogleClientId());
  const [showGuide, setShowGuide] = useState<boolean>(!getSavedGoogleClientId());

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/80 via-white to-teal-50/50 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between border-b border-sky-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
              <HeartPulse className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              บันทึกสุขภาพประจำตัว
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <span>คู่มือตั้งค่า Google Cloud</span>
            {showGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </header>

        <main className="my-8 space-y-8">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-center space-y-6 lg:col-span-7">
              <div className="space-y-3">
                <p className="text-xs font-semibold tracking-wide text-teal-700">
                  Client-side 100% · ไม่มีเซิร์ฟเวอร์กลาง · ซิงก์เข้า Google Drive ของคุณเอง
                </p>
                <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
                  สมุดบันทึกสุขภาพประจำตัวและครอบครัว
                </h1>
                <p className="text-base leading-relaxed text-slate-600">
                  จัดการข้อมูลสุขภาพบุคคล ความดัน ชีพจร น้ำตาล ออกซิเจนในเลือด ตารางนัดหมายแพทย์
                  สายด่วนฉุกเฉินตามพื้นที่ที่อยู่ และส่งออกรายงานขนาด A4 พร้อมพิมพ์หรือบันทึกเป็นไฟล์ภาพ
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-sky-100 bg-white p-3.5">
                  <FileSpreadsheet className="h-5 w-5 text-sky-600" />
                  <p className="mt-2 text-sm font-semibold text-slate-900">Google Sheets ส่วนตัว</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    สร้างไฟล์อัตโนมัติใน Drive ของผู้ใช้เอง
                  </p>
                </div>
                <div className="rounded-xl border border-teal-100 bg-white p-3.5">
                  <Activity className="h-5 w-5 text-teal-600" />
                  <p className="mt-2 text-sm font-semibold text-slate-900">วิเคราะห์ค่าสุขภาพ</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    ประมวลผลในเครื่องทันทีพร้อมกราฟแนวโน้ม
                  </p>
                </div>
                <div className="rounded-xl border border-red-100 bg-white p-3.5">
                  <ShieldAlert className="h-5 w-5 text-red-600" />
                  <p className="mt-2 text-sm font-semibold text-slate-900">สายด่วนฉุกเฉิน</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    เบอร์ 1669, 191, 1666 และ รพ. ตามจังหวัด/เขต
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-sky-100 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">เริ่มต้นใช้งาน</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    เข้าสู่ระบบด้วย Google เพื่อสร้างและเชื่อมต่อฐานข้อมูลใน Google Drive ของคุณ
                    หรือเลือกโหมดทดลองใช้งานในเครื่องก่อนได้ทันที
                  </p>
                </div>

                {authError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700">
                    {authError}
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => onGoogleSignIn(clientId)}
                    className="gsi-material-button w-full"
                  >
                    <div className="gsi-material-button-content-wrapper">
                      <div className="gsi-material-button-icon">
                        <svg
                          version="1.1"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 48 48"
                          style={{ display: 'block' }}
                        >
                          <path
                            fill="#EA4335"
                            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                          />
                          <path
                            fill="#4285F4"
                            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                          />
                          <path
                            fill="#34A853"
                            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                          />
                          <path fill="none" d="M0 0h48v48H0z" />
                        </svg>
                      </div>
                      <span>
                        {isSigningIn ? 'กำลังเชื่อมต่อบัญชี Google...' : 'เข้าสู่ระบบด้วย Google'}
                      </span>
                    </div>
                  </button>

                  {!clientId && (
                    <p className="text-xs text-amber-700">
                      ยังไม่ได้ระบุ Google OAuth Client ID — กรุณากรอกในคู่มือด้านล่าง หรือใช้งานโหมดทดลองก่อน
                    </p>
                  )}

                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-white px-2 text-slate-400">หรือ</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onStartDemo}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-100"
                  >
                    <PlayCircle className="h-4 w-4 text-teal-700" />
                    <span>ทดลองใช้งาน (Local Demo)</span>
                  </button>
                </div>

                <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2 font-medium text-slate-800">
                    <Lock className="h-3.5 w-3.5 text-sky-600" />
                    <span>ความเป็นส่วนตัวของข้อมูล</span>
                  </div>
                  <p>
                    แอปขอสิทธิ์เฉพาะ <code className="font-mono">drive.file</code> เพื่อสร้างและแก้ไขเฉพาะไฟล์{' '}
                    <strong>ฐานข้อมูล_บันทึกสุขภาพประจำตัว</strong> ใน Drive ของคุณเท่านั้น
                  </p>
                </div>
              </div>
            </div>
          </div>

          {showGuide && (
            <section className="pt-2">
              <GoogleSetupGuide onClientIdSaved={(newId) => setClientId(newId)} />
            </section>
          )}
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-sky-600" />
            <span>บันทึกสุขภาพประจำตัว · 100% Client-Side Web App</span>
          </div>
          <span>Developed by Kiratikan Chuencham</span>
        </footer>
      </div>
    </div>
  );
};
