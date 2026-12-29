import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  ExternalLink,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { buildGoogleMapsHospitalSearchUrl } from '../data/hospitalSuggestions';
import {
  BUILTIN_LOCAL_EMERGENCY_UNITS,
  NATIONAL_EMERGENCY_HOTLINES,
  THAI_PROVINCES,
} from '../data/thailandEmergency';
import { LocalEmergencyUnit, Profile } from '../types/health';
import { ConfirmDialog } from './ConfirmDialog';

interface EmergencyPanelProps {
  activeProfile: Profile | undefined;
  customUnits: LocalEmergencyUnit[];
  onSaveCustomUnits: (units: LocalEmergencyUnit[]) => void;
}

export const EmergencyPanel: React.FC<EmergencyPanelProps> = ({
  activeProfile,
  customUnits,
  onSaveCustomUnits,
}) => {
  const [selectedProvince, setSelectedProvince] = useState<string>(
    activeProfile?.address.province || 'กรุงเทพมหานคร'
  );
  const [districtFilter, setDistrictFilter] = useState<string>(
    activeProfile?.address.district || ''
  );

  // Sync filter when activeProfile changes via explicit button or initial mount
  const handleSyncToProfileAddress = () => {
    if (!activeProfile) return;
    setSelectedProvince(activeProfile.address.province || 'กรุงเทพมหานคร');
    setDistrictFilter(activeProfile.address.district || '');
  };

  const [editingUnit, setEditingUnit] = useState<LocalEmergencyUnit | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [unitForm, setUnitForm] = useState<{
    name: string;
    category: LocalEmergencyUnit['category'];
    province: string;
    district: string;
    phone: string;
    note: string;
  }>({
    name: '',
    category: 'โรงพยาบาล',
    province: selectedProvince,
    district: districtFilter,
    phone: '',
    note: '',
  });

  const [deleteTarget, setDeleteTarget] = useState<LocalEmergencyUnit | null>(null);

  const combinedUnits = useMemo(() => {
    // Allow customUnits to override built-in units if same id, plus newly added custom units
    const customMap = new Map(customUnits.map((u) => [u.id, u]));
    const mergedBuiltins = BUILTIN_LOCAL_EMERGENCY_UNITS.map((b) => customMap.get(b.id) || b);
    const builtinIds = new Set(BUILTIN_LOCAL_EMERGENCY_UNITS.map((b) => b.id));
    const extraCustom = customUnits.filter((u) => !builtinIds.has(u.id));
    return [...extraCustom, ...mergedBuiltins];
  }, [customUnits]);

  const filteredLocalUnits = useMemo(() => {
    const provMatches = combinedUnits.filter((u) => u.province === selectedProvince);
    if (!districtFilter.trim()) return provMatches;
    const kw = districtFilter.trim().toLowerCase();
    // Prioritize district matches first, then show remaining province units
    const exactDistrict = provMatches.filter(
      (u) => u.district.toLowerCase().includes(kw) || u.name.toLowerCase().includes(kw)
    );
    const others = provMatches.filter(
      (u) => !u.district.toLowerCase().includes(kw) && !u.name.toLowerCase().includes(kw)
    );
    return [...exactDistrict, ...others];
  }, [combinedUnits, selectedProvince, districtFilter]);

  const openAddForm = () => {
    setEditingUnit(null);
    setUnitForm({
      name: '',
      category: 'โรงพยาบาล',
      province: selectedProvince,
      district: districtFilter,
      phone: '',
      note: '',
    });
    setShowForm(true);
  };

  const openEditForm = (unit: LocalEmergencyUnit) => {
    setEditingUnit(unit);
    setUnitForm({
      name: unit.name,
      category: unit.category,
      province: unit.province,
      district: unit.district,
      phone: unit.phone,
      note: unit.note || '',
    });
    setShowForm(true);
  };

  const handleSubmitUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitForm.name.trim() || !unitForm.phone.trim()) return;

    const newUnit: LocalEmergencyUnit = {
      id: editingUnit ? editingUnit.id : `custom-emg-${Date.now()}`,
      name: unitForm.name.trim(),
      category: unitForm.category,
      province: unitForm.province,
      district: unitForm.district.trim(),
      phone: unitForm.phone.trim(),
      note: unitForm.note.trim(),
      isCustom: true,
    };

    const next = customUnits.some((u) => u.id === newUnit.id)
      ? customUnits.map((u) => (u.id === newUnit.id ? newUnit : u))
      : [newUnit, ...customUnits];

    onSaveCustomUnits(next);
    setShowForm(false);
    setEditingUnit(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    onSaveCustomUnits(customUnits.filter((u) => u.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Critical National Hotlines */}
      <section className="rounded-2xl border border-red-200 bg-red-50/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-600 text-white">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-red-950">สายด่วนฉุกเฉินแห่งชาติ</h2>
              <p className="text-xs text-red-800">
                กดปุ่มเบอร์โทรเพื่อโทรออกได้ทันทีบนมือถือ (ตลอด 24 ชั่วโมง)
              </p>
            </div>
          </div>
          {activeProfile && (
            <button
              type="button"
              onClick={handleSyncToProfileAddress}
              className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap"
            >
              ใช้ที่อยู่ของ {activeProfile.fullName}
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {NATIONAL_EMERGENCY_HOTLINES.filter((h) => h.priority === 'critical').map((hotline) => (
            <a
              key={hotline.number}
              href={`tel:${hotline.number}`}
              className="group flex items-center justify-between rounded-xl border border-red-300 bg-red-600 p-4 text-white shadow-xs transition-transform hover:bg-red-700 active:scale-[0.99]"
            >
              <div className="min-w-0 pr-3">
                <div className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                  {hotline.number}
                </div>
                <div className="mt-0.5 text-sm font-semibold">{hotline.title}</div>
                <div className="mt-1 line-clamp-2 text-xs text-red-100">{hotline.description}</div>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <Phone className="h-5 w-5" />
              </div>
            </a>
          ))}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {NATIONAL_EMERGENCY_HOTLINES.filter((h) => h.priority === 'secondary').map((hotline) => (
            <a
              key={hotline.number}
              href={`tel:${hotline.number}`}
              className="flex items-center justify-between rounded-xl border border-red-200 bg-white px-4 py-3 text-slate-900 transition-colors hover:border-red-300 hover:bg-red-50/40"
            >
              <div className="min-w-0 pr-2">
                <div className="font-mono text-lg font-bold text-red-700 tabular-nums">
                  {hotline.number}
                </div>
                <div className="truncate text-xs font-semibold text-slate-800">{hotline.title}</div>
              </div>
              <Phone className="h-4 w-4 shrink-0 text-red-600" />
            </a>
          ))}
        </div>
      </section>

      {/* Personal Emergency Contact */}
      {activeProfile && (
        <section className="rounded-2xl border border-sky-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  ผู้ติดต่อฉุกเฉินประจำตัว · {activeProfile.fullName} (รหัส {activeProfile.runNumber})
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                  {activeProfile.emergencyContactName || 'ยังไม่ได้ระบุชื่อผู้ติดต่อฉุกเฉิน'}
                  {activeProfile.emergencyContactRelation && (
                    <span className="ml-2 text-sm font-normal text-slate-500">
                      ({activeProfile.emergencyContactRelation})
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  ที่อยู่ลงทะเบียน: {activeProfile.address.houseNo || '-'}{' '}
                  {activeProfile.address.moo ? `หมู่ ${activeProfile.address.moo}` : ''}{' '}
                  {activeProfile.address.subdistrict} {activeProfile.address.district}{' '}
                  {activeProfile.address.province} {activeProfile.address.postalCode}
                </p>
              </div>
            </div>

            {activeProfile.emergencyContactPhone ? (
              <a
                href={`tel:${activeProfile.emergencyContactPhone}`}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap"
              >
                <Phone className="h-4 w-4" />
                <span className="font-mono tabular-nums">{activeProfile.emergencyContactPhone}</span>
              </a>
            ) : (
              <span className="text-xs text-slate-400">ยังไม่มีเบอร์ผู้ติดต่อฉุกเฉิน</span>
            )}
          </div>
        </section>
      )}

      {/* Local Hospitals & Rescue Units by Province/District */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              โรงพยาบาลและหน่วยกู้ภัยในพื้นที่
            </h3>
            <p className="text-xs text-slate-500">
              ค้นหาตามจังหวัดและเขต/อำเภอ หรือเพิ่ม/แก้ไขเบอร์ฉุกเฉินในพื้นที่ของคุณเองได้
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildGoogleMapsHospitalSearchUrl({
                subdistrict: activeProfile?.address.subdistrict,
                district: districtFilter || activeProfile?.address.district,
                province: selectedProvince,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 whitespace-nowrap"
            >
              <MapPin className="h-4 w-4 text-teal-700" />
              <span>ค้นหาบน Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>เพิ่ม/แก้ไขเบอร์ในพื้นที่</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">เลือกจังหวัด</label>
            <select
              value={selectedProvince}
              onChange={(e) => setSelectedProvince(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              {THAI_PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              กรองตามเขต / อำเภอ หรือชื่อหน่วยงาน
            </label>
            <input
              type="text"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              placeholder="เช่น บางกอกน้อย, เมืองเชียงใหม่, หาดใหญ่"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmitUnit}
            className="mt-5 rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-3"
          >
            <h4 className="text-sm font-semibold text-slate-900">
              {editingUnit ? 'แก้ไขข้อมูลหน่วยงานในพื้นที่' : 'เพิ่มเบอร์หน่วยงานฉุกเฉินในพื้นที่'}
            </h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  ชื่อโรงพยาบาล / มูลนิธิ / กู้ภัย *
                </label>
                <input
                  type="text"
                  required
                  value={unitForm.name}
                  onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                  placeholder="เช่น โรงพยาบาลประจำอำเภอ..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">ประเภท</label>
                <select
                  value={unitForm.category}
                  onChange={(e) =>
                    setUnitForm({
                      ...unitForm,
                      category: e.target.value as LocalEmergencyUnit['category'],
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="โรงพยาบาล">โรงพยาบาล</option>
                  <option value="กู้ภัย/มูลนิธิ">กู้ภัย/มูลนิธิ</option>
                  <option value="สาธารณสุข/อื่นๆ">สาธารณสุข/อื่นๆ</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">จังหวัด *</label>
                <select
                  value={unitForm.province}
                  onChange={(e) => setUnitForm({ ...unitForm, province: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {THAI_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">เขต / อำเภอ</label>
                <input
                  type="text"
                  value={unitForm.district}
                  onChange={(e) => setUnitForm({ ...unitForm, district: e.target.value })}
                  placeholder="ระบุเขต/อำเภอ"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  เบอร์โทรศัพท์ *
                </label>
                <input
                  type="tel"
                  required
                  value={unitForm.phone}
                  onChange={(e) => setUnitForm({ ...unitForm, phone: e.target.value })}
                  placeholder="เช่น 024197000 หรือ 1669"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">หมายเหตุ</label>
                <input
                  type="text"
                  value={unitForm.note}
                  onChange={(e) => setUnitForm({ ...unitForm, note: e.target.value })}
                  placeholder="เช่น ห้องฉุกเฉิน 24 ชม."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
              >
                บันทึกข้อมูล
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 space-y-3">
          {filteredLocalUnits.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
              <p>
                ยังไม่มีรายชื่อโรงพยาบาล/กู้ภัยเฉพาะในฐานข้อมูลสำหรับจังหวัด{' '}
                <strong>{selectedProvince}</strong>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                ในกรณีฉุกเฉินสามารถโทรสายด่วนแห่งชาติ <strong>1669</strong> ได้ทั่วประเทศ
                หรือกดปุ่ม &ldquo;เพิ่ม/แก้ไขเบอร์ในพื้นที่&rdquo; เพื่อบันทึกเบอร์โรงพยาบาลใกล้บ้านของคุณ
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredLocalUnits.map((unit) => {
                const isCustomEntry = customUnits.some((c) => c.id === unit.id);
                return (
                  <div
                    key={unit.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-sky-200"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Building2 className="h-3.5 w-3.5 text-sky-600" />
                        <span>{unit.category}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {unit.district ? `${unit.district}, ` : ''}
                          {unit.province}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900">{unit.name}</h4>
                      {unit.note && <p className="text-xs text-slate-500">{unit.note}</p>}
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <a
                        href={`tel:${unit.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span className="font-mono tabular-nums">{unit.phone}</span>
                      </a>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(unit)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-sky-600"
                          title="แก้ไขเบอร์ในพื้นที่"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {isCustomEntry && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(unit)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="ลบรายการที่เพิ่มเอง"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={!!deleteTarget}
        title="ลบเบอร์ฉุกเฉินในพื้นที่?"
        description={`คุณต้องการลบ "${deleteTarget?.name || ''}" ออกจากรายการสายด่วนในพื้นที่ใช่หรือไม่`}
        confirmLabel="ลบรายการ"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
