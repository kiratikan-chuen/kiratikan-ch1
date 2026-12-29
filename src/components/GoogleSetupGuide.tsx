import React, { useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, ShieldCheck } from 'lucide-react';
import { getSavedGoogleClientId, saveGoogleClientId } from '../services/googleDriveSheets';

interface GoogleSetupGuideProps {
  onClientIdSaved?: (clientId: string) => void;
}

export const GoogleSetupGuide: React.FC<GoogleSetupGuideProps> = ({ onClientIdSaved }) => {
  const [clientIdInput, setClientIdInput] = useState<string>(() => getSavedGoogleClientId());
  const [copiedOrigin, setCopiedOrigin] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(currentOrigin);
      setCopiedOrigin(true);
      setTimeout(() => setCopiedOrigin(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveClientId = (e: React.FormEvent) => {
    e.preventDefault();
    saveGoogleClientId(clientIdInput);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
    onClientIdSaved?.(clientIdInput.trim());
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-sky-100 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              คู่มือตั้งค่า Google Cloud Console (ใช้งานฟรี 100% บนอุปกรณ์ของคุณ)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              แอปนี้ทำงานฝั่งเบราว์เซอร์ทั้งหมด (Static Web App) ไม่ส่งข้อมูลสุขภาพไปยังเซิร์ฟเวอร์ของผู้พัฒนา
              ข้อมูลทั้งหมดจะถูกจัดเก็บในไฟล์ Google Sheet ชื่อ{' '}
              <span className="font-semibold text-sky-700">ฐานข้อมูล_บันทึกสุขภาพประจำตัว</span>{' '}
              ภายใน Google Drive ของผู้ใช้เองเท่านั้น
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800">
            <ShieldCheck className="h-4 w-4 shrink-0 text-teal-600" />
            <span>สิทธิ์ที่ขอ: drive.file, openid, email, profile</span>
          </div>
        </div>

        <form onSubmit={handleSaveClientId} className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <label htmlFor="google-client-id-input" className="block text-sm font-semibold text-slate-800">
            Google OAuth 2.0 Client ID (ประเภท Web application)
          </label>
          <p className="mt-1 text-xs text-slate-500">
            ระบุ Client ID เพื่อใช้งานการล็อกอิน Google (เก็บไว้เฉพาะในเบราว์เซอร์เครื่องนี้ หรือตั้งค่าผ่าน Environment Variable{' '}
            <code className="font-mono text-slate-700">VITE_GOOGLE_CLIENT_ID</code> ตอน Deploy)
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="google-client-id-input"
                type="text"
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
                placeholder="เช่น 1234567890-abcxyz.apps.googleusercontent.com"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap"
            >
              {savedFeedback ? 'บันทึก Client ID แล้ว' : 'บันทึก Client ID'}
            </button>
          </div>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">1. เปิดใช้งาน API ใน Google Cloud Console</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
            <li>
              เข้าสู่{' '}
              <a
                href="https://console.cloud.google.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-sky-600 hover:underline"
              >
                Google Cloud Console <ExternalLink className="h-3.5 w-3.5" />
              </a>{' '}
              แล้วสร้างโปรเจกต์ใหม่ (ฟรี ไม่มีค่าใช้จ่าย)
            </li>
            <li>
              ไปที่เมนู <strong>APIs &amp; Services &rarr; Library</strong> และกด Enable 2 รายการ:
              <div className="mt-1 font-medium text-slate-800">
                1) Google Drive API &nbsp;·&nbsp; 2) Google Sheets API
              </div>
            </li>
            <li>
              ไปที่ <strong>OAuth consent screen</strong> เลือก <strong>External</strong> กรอกชื่อแอปและอีเมลผู้ดูแล
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-semibold text-slate-900">2. ตั้งค่า Test users &amp; Authorized origins</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
            <li>
              ในหน้า <strong>Audience / Test users</strong> กด <strong>+ Add users</strong> แล้วเพิ่มอีเมล Google ของคุณเองหรือสมาชิกที่จะใช้งาน (กรณีแอปยังอยู่ในสถานะ Testing)
            </li>
            <li>
              ไปที่ <strong>Credentials &rarr; Create Credentials &rarr; OAuth client ID</strong> เลือกประเภท <strong>Web application</strong>
            </li>
            <li>
              ในช่อง <strong>Authorized JavaScript origins</strong> ให้เพิ่ม URL ปัจจุบันนี้:
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <code className="flex-1 truncate font-mono text-xs text-slate-800">{currentOrigin}</code>
                <button
                  type="button"
                  onClick={handleCopyOrigin}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                >
                  {copiedOrigin ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedOrigin ? 'คัดลอกแล้ว' : 'คัดลอก URL'}
                </button>
              </div>
            </li>
          </ol>
        </div>
      </div>

      <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-5 text-sm text-slate-700">
        <p className="font-semibold text-teal-900">การนำขึ้น Hosting ฟรี (GitHub Pages / Cloudflare Pages / Vercel)</p>
        <p className="mt-1 leading-relaxed">
          เมื่อรันคำสั่ง <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">npm run build</code>{' '}
          จะได้โฟลเดอร์ <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">dist/</code> ที่พร้อมอัปโหลดขึ้น Static Hosting ฟรีทันที
          โดยนำโดเมนที่ได้ไปเพิ่มใน Authorized JavaScript origins ของ Google Cloud Console ก็สามารถใช้งานร่วมกันได้โดยไม่ต้องมีเซิร์ฟเวอร์กลาง
        </p>
      </div>
    </div>
  );
};
