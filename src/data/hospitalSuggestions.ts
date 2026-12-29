export interface HospitalSuggestion {
  id: string;
  province: string;
  district: string;
  name: string;
  type: 'โรงพยาบาลรัฐ' | 'ศูนย์บริการสาธารณสุข' | 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง' | 'หน่วยบริการใกล้เคียง';
  phone: string;
  note?: string;
}

export const HOSPITAL_SUGGESTIONS: HospitalSuggestion[] = [
  // กรุงเทพมหานคร - ครอบคลุมหลายเขตและศูนย์บริการสาธารณสุข
  {
    id: 'hosp-bkk-1',
    province: 'กรุงเทพมหานคร',
    district: 'บางกอกน้อย',
    name: 'โรงพยาบาลศิริราช',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '024197000',
    note: 'ถ.วังหลัง แขวงศิริราช เขตบางกอกน้อย',
  },
  {
    id: 'hosp-bkk-2',
    province: 'กรุงเทพมหานคร',
    district: 'บางกอกน้อย',
    name: 'ศูนย์บริการสาธารณสุข 30 วัดเจ้าอาม',
    type: 'ศูนย์บริการสาธารณสุข',
    phone: '024349265',
    note: 'สำนักอนามัย กรุงเทพมหานคร เขตบางกอกน้อย',
  },
  {
    id: 'hosp-bkk-3',
    province: 'กรุงเทพมหานคร',
    district: 'ปทุมวัน',
    name: 'โรงพยาบาลจุฬาลงกรณ์ สภากาชาดไทย',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '022564000',
    note: 'ถ.พระรามที่ 4 เขตปทุมวัน',
  },
  {
    id: 'hosp-bkk-4',
    province: 'กรุงเทพมหานคร',
    district: 'ปทุมวัน',
    name: 'โรงพยาบาลตำรวจ',
    type: 'โรงพยาบาลรัฐ',
    phone: '022076000',
    note: 'สี่แยกราชประสงค์ เขตปทุมวัน',
  },
  {
    id: 'hosp-bkk-5',
    province: 'กรุงเทพมหานคร',
    district: 'ราชเทวี',
    name: 'โรงพยาบาลรามาธิบดี',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '022011000',
    note: 'ถ.พระรามที่ 6 เขตราชเทวี',
  },
  {
    id: 'hosp-bkk-6',
    province: 'กรุงเทพมหานคร',
    district: 'ราชเทวี',
    name: 'โรงพยาบาลราชวิถี',
    type: 'โรงพยาบาลรัฐ',
    phone: '022062900',
    note: 'กรมการแพทย์ อนุสาวรีย์ชัยสมรภูมิ',
  },
  {
    id: 'hosp-bkk-7',
    province: 'กรุงเทพมหานคร',
    district: 'ดุสิต',
    name: 'โรงพยาบาลวชิรพยาบาล',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '022443000',
    note: 'คณะแพทยศาสตร์วชิรพยาบาล เขตดุสิต',
  },
  {
    id: 'hosp-bkk-8',
    province: 'กรุงเทพมหานคร',
    district: 'ดุสิต',
    name: 'ศูนย์บริการสาธารณสุข 38 จี๊ด-ทองคำ บำเพ็ญ',
    type: 'ศูนย์บริการสาธารณสุข',
    phone: '022414393',
    note: 'เขตดุสิต',
  },
  {
    id: 'hosp-bkk-9',
    province: 'กรุงเทพมหานคร',
    district: 'ป้อมปราบศัตรูพ่าย',
    name: 'โรงพยาบาลกลาง (สำนักการแพทย์ กทม.)',
    type: 'โรงพยาบาลรัฐ',
    phone: '022208000',
    note: 'ถ.หลวง เขตป้อมปราบศัตรูพ่าย',
  },
  {
    id: 'hosp-bkk-10',
    province: 'กรุงเทพมหานคร',
    district: 'บางรัก',
    name: 'โรงพยาบาลเลิดสิน',
    type: 'โรงพยาบาลรัฐ',
    phone: '023539800',
    note: 'ถ.สีลม เขตบางรัก',
  },
  {
    id: 'hosp-bkk-11',
    province: 'กรุงเทพมหานคร',
    district: 'บางรัก',
    name: 'ศูนย์บริการสาธารณสุข 23 สี่พระยา',
    type: 'ศูนย์บริการสาธารณสุข',
    phone: '022364055',
    note: 'เขตบางรัก',
  },
  {
    id: 'hosp-bkk-12',
    province: 'กรุงเทพมหานคร',
    district: 'พญาไท',
    name: 'โรงพยาบาลพระมงกุฎเกล้า',
    type: 'โรงพยาบาลรัฐ',
    phone: '027639300',
    note: 'ถ.ราชวิถี เขตราชเทวี/พญาไท',
  },
  {
    id: 'hosp-bkk-13',
    province: 'กรุงเทพมหานคร',
    district: 'จตุจักร',
    name: 'ศูนย์บริการสาธารณสุข 51 วัดไผ่ตัน',
    type: 'ศูนย์บริการสาธารณสุข',
    phone: '022726273',
    note: 'เขตพญาไท-จตุจักร',
  },
  {
    id: 'hosp-bkk-14',
    province: 'กรุงเทพมหานคร',
    district: 'บางเขน',
    name: 'โรงพยาบาลภูมิพลอดุลยเดช',
    type: 'โรงพยาบาลรัฐ',
    phone: '025347000',
    note: 'ถ.พหลโยธิน เขตสายไหม/บางเขน',
  },
  {
    id: 'hosp-bkk-15',
    province: 'กรุงเทพมหานคร',
    district: 'ลาดกระบัง',
    name: 'โรงพยาบาลลาดกระบังกรุงเทพมหานคร',
    type: 'โรงพยาบาลรัฐ',
    phone: '023269995',
    note: 'สำนักการแพทย์ กทม. เขตลาดกระบัง',
  },
  {
    id: 'hosp-bkk-16',
    province: 'กรุงเทพมหานคร',
    district: 'หนองจอก',
    name: 'โรงพยาบาลเวชการุณย์รัศมิ์',
    type: 'โรงพยาบาลรัฐ',
    phone: '025431307',
    note: 'สำนักการแพทย์ กทม. เขตหนองจอก',
  },
  {
    id: 'hosp-bkk-17',
    province: 'กรุงเทพมหานคร',
    district: 'มีนบุรี',
    name: 'โรงพยาบาลนพรัตนราชธานี',
    type: 'โรงพยาบาลรัฐ',
    phone: '025481000',
    note: 'กรมการแพทย์ เขตคันนายาว/มีนบุรี',
  },
  {
    id: 'hosp-bkk-18',
    province: 'กรุงเทพมหานคร',
    district: 'บางขุนเทียน',
    name: 'โรงพยาบาลผู้สูงอายุบางขุนเทียน',
    type: 'โรงพยาบาลรัฐ',
    phone: '024527999',
    note: 'สำนักการแพทย์ กทม. เขตบางขุนเทียน',
  },
  {
    id: 'hosp-bkk-19',
    province: 'กรุงเทพมหานคร',
    district: 'ตลิ่งชัน',
    name: 'โรงพยาบาลราชพิพัฒน์',
    type: 'โรงพยาบาลรัฐ',
    phone: '024212222',
    note: 'เขตบางแค/ตลิ่งชัน',
  },
  {
    id: 'hosp-bkk-20',
    province: 'กรุงเทพมหานคร',
    district: 'คลองสาน',
    name: 'โรงพยาบาลตากสิน',
    type: 'โรงพยาบาลรัฐ',
    phone: '024370123',
    note: 'สำนักการแพทย์ กทม. เขตคลองสาน',
  },
  {
    id: 'hosp-bkk-21',
    province: 'กรุงเทพมหานคร',
    district: 'ห้วยขวาง',
    name: 'ศูนย์บริการสาธารณสุข 25 ห้วยขวาง',
    type: 'ศูนย์บริการสาธารณสุข',
    phone: '022772420',
    note: 'เขตห้วยขวาง',
  },

  // ปริมณฑล
  {
    id: 'hosp-nbi-1',
    province: 'นนทบุรี',
    district: 'เมืองนนทบุรี',
    name: 'โรงพยาบาลพระนั่งเกล้า',
    type: 'โรงพยาบาลรัฐ',
    phone: '025284567',
    note: 'โรงพยาบาลประจำจังหวัดนนทบุรี',
  },
  {
    id: 'hosp-nbi-2',
    province: 'นนทบุรี',
    district: 'เมืองนนทบุรี',
    name: 'สถาบันโรคทรวงอก',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '025470999',
    note: 'ถ.ติวานนท์ อ.เมืองนนทบุรี',
  },
  {
    id: 'hosp-nbi-3',
    province: 'นนทบุรี',
    district: 'ปากเกร็ด',
    name: 'โรงพยาบาลชลประทาน (ศูนย์การแพทย์ปัญญานันทภิกขุ)',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '025022345',
    note: 'อ.ปากเกร็ด จ.นนทบุรี',
  },
  {
    id: 'hosp-nbi-4',
    province: 'นนทบุรี',
    district: 'บางบัวทอง',
    name: 'โรงพยาบาลบางบัวทอง',
    type: 'โรงพยาบาลรัฐ',
    phone: '025717600',
    note: 'โรงพยาบาลชุมชน อ.บางบัวทอง',
  },
  {
    id: 'hosp-pte-1',
    province: 'ปทุมธานี',
    district: 'คลองหลวง',
    name: 'โรงพยาบาลธรรมศาสตร์เฉลิมพระเกียรติ',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '029269999',
    note: 'ม.ธรรมศาสตร์ ศูนย์รังสิต อ.คลองหลวง',
  },
  {
    id: 'hosp-pte-2',
    province: 'ปทุมธานี',
    district: 'เมืองปทุมธานี',
    name: 'โรงพยาบาลปทุมธานี',
    type: 'โรงพยาบาลรัฐ',
    phone: '025988888',
    note: 'โรงพยาบาลประจำจังหวัดปทุมธานี',
  },
  {
    id: 'hosp-spk-1',
    province: 'สมุทรปราการ',
    district: 'เมืองสมุทรปราการ',
    name: 'โรงพยาบาลสมุทรปราการ',
    type: 'โรงพยาบาลรัฐ',
    phone: '021738000',
    note: 'โรงพยาบาลประจำจังหวัดสมุทรปราการ',
  },
  {
    id: 'hosp-spk-2',
    province: 'สมุทรปราการ',
    district: 'บางพลี',
    name: 'โรงพยาบาลรามาธิบดีจักรีนฤบดินทร์',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '028395500',
    note: 'อ.บางพลี จ.สมุทรปราการ',
  },
  {
    id: 'hosp-npt-1',
    province: 'นครปฐม',
    district: 'เมืองนครปฐม',
    name: 'โรงพยาบาลนครปฐม',
    type: 'โรงพยาบาลรัฐ',
    phone: '034240000',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดนครปฐม',
  },
  {
    id: 'hosp-npt-2',
    province: 'นครปฐม',
    district: 'พุทธมณฑล',
    name: 'ศูนย์การแพทย์กาญจนาภิเษก ม.มหิดล',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '028496600',
    note: 'ศาลายา อ.พุทธมณฑล',
  },

  // ภาคเหนือ
  {
    id: 'hosp-cnx-1',
    province: 'เชียงใหม่',
    district: 'เมืองเชียงใหม่',
    name: 'โรงพยาบาลมหาราชนครเชียงใหม่ (สวนดอก)',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '053936150',
    note: 'คณะแพทยศาสตร์ ม.เชียงใหม่',
  },
  {
    id: 'hosp-cnx-2',
    province: 'เชียงใหม่',
    district: 'แม่ริม',
    name: 'โรงพยาบาลนครพิงค์',
    type: 'โรงพยาบาลรัฐ',
    phone: '053999200',
    note: 'อ.แม่ริม จ.เชียงใหม่',
  },
  {
    id: 'hosp-cnx-3',
    province: 'เชียงใหม่',
    district: 'สันทราย',
    name: 'โรงพยาบาลสันทราย',
    type: 'โรงพยาบาลรัฐ',
    phone: '053921199',
    note: 'อ.สันทราย จ.เชียงใหม่',
  },
  {
    id: 'hosp-cei-1',
    province: 'เชียงราย',
    district: 'เมืองเชียงราย',
    name: 'โรงพยาบาลเชียงรายประชานุเคราะห์',
    type: 'โรงพยาบาลรัฐ',
    phone: '053910600',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดเชียงราย',
  },
  {
    id: 'hosp-lpg-1',
    province: 'ลำปาง',
    district: 'เมืองลำปาง',
    name: 'โรงพยาบาลลำปาง',
    type: 'โรงพยาบาลรัฐ',
    phone: '054237400',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดลำปาง',
  },
  {
    id: 'hosp-plk-1',
    province: 'พิษณุโลก',
    district: 'เมืองพิษณุโลก',
    name: 'โรงพยาบาลพุทธชินราช พิษณุโลก',
    type: 'โรงพยาบาลรัฐ',
    phone: '055270300',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดพิษณุโลก',
  },
  {
    id: 'hosp-plk-2',
    province: 'พิษณุโลก',
    district: 'เมืองพิษณุโลก',
    name: 'โรงพยาบาลมหาวิทยาลัยนเรศวร',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '055965000',
    note: 'อ.เมือง จ.พิษณุโลก',
  },

  // ภาคตะวันออกเฉียงเหนือ
  {
    id: 'hosp-kkc-1',
    province: 'ขอนแก่น',
    district: 'เมืองขอนแก่น',
    name: 'โรงพยาบาลศรีนครินทร์ มหาวิทยาลัยขอนแก่น',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '043363000',
    note: 'คณะแพทยศาสตร์ ม.ขอนแก่น',
  },
  {
    id: 'hosp-kkc-2',
    province: 'ขอนแก่น',
    district: 'เมืองขอนแก่น',
    name: 'โรงพยาบาลขอนแก่น',
    type: 'โรงพยาบาลรัฐ',
    phone: '043009900',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดขอนแก่น',
  },
  {
    id: 'hosp-kor-1',
    province: 'นครราชสีมา',
    district: 'เมืองนครราชสีมา',
    name: 'โรงพยาบาลมหาราชนครราชสีมา',
    type: 'โรงพยาบาลรัฐ',
    phone: '044235000',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดนครราชสีมา',
  },
  {
    id: 'hosp-kor-2',
    province: 'นครราชสีมา',
    district: 'เมืองนครราชสีมา',
    name: 'โรงพยาบาลมหาวิทยาลัยเทคโนโลยีสุรนารี',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '044376555',
    note: 'อ.เมืองนครราชสีมา',
  },
  {
    id: 'hosp-udn-1',
    province: 'อุดรธานี',
    district: 'เมืองอุดรธานี',
    name: 'โรงพยาบาลอุดรธานี',
    type: 'โรงพยาบาลรัฐ',
    phone: '042245555',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดอุดรธานี',
  },
  {
    id: 'hosp-ubp-1',
    province: 'อุบลราชธานี',
    district: 'เมืองอุบลราชธานี',
    name: 'โรงพยาบาลสรรพสิทธิประสงค์',
    type: 'โรงพยาบาลรัฐ',
    phone: '045319200',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดอุบลราชธานี',
  },

  // ภาคตะวันออก & ภาคกลาง
  {
    id: 'hosp-cbi-1',
    province: 'ชลบุรี',
    district: 'เมืองชลบุรี',
    name: 'โรงพยาบาลชลบุรี',
    type: 'โรงพยาบาลรัฐ',
    phone: '038931000',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดชลบุรี',
  },
  {
    id: 'hosp-cbi-2',
    province: 'ชลบุรี',
    district: 'เมืองชลบุรี',
    name: 'โรงพยาบาลมหาวิทยาลัยบูรพา',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '038394850',
    note: 'บางแสน อ.เมืองชลบุรี',
  },
  {
    id: 'hosp-cbi-3',
    province: 'ชลบุรี',
    district: 'บางละมุง',
    name: 'โรงพยาบาลบางละมุง',
    type: 'โรงพยาบาลรัฐ',
    phone: '038429244',
    note: 'อ.บางละมุง จ.ชลบุรี',
  },
  {
    id: 'hosp-ryg-1',
    province: 'ระยอง',
    district: 'เมืองระยอง',
    name: 'โรงพยาบาลระยอง',
    type: 'โรงพยาบาลรัฐ',
    phone: '038611104',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดระยอง',
  },
  {
    id: 'hosp-aya-1',
    province: 'พระนครศรีอยุธยา',
    district: 'พระนครศรีอยุธยา',
    name: 'โรงพยาบาลพระนครศรีอยุธยา',
    type: 'โรงพยาบาลรัฐ',
    phone: '035211888',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดพระนครศรีอยุธยา',
  },
  {
    id: 'hosp-nsn-1',
    province: 'นครสวรรค์',
    district: 'เมืองนครสวรรค์',
    name: 'โรงพยาบาลสวรรค์ประชารักษ์',
    type: 'โรงพยาบาลรัฐ',
    phone: '056219888',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดนครสวรรค์',
  },
  {
    id: 'hosp-rbr-1',
    province: 'ราชบุรี',
    district: 'เมืองราชบุรี',
    name: 'โรงพยาบาลราชบุรี',
    type: 'โรงพยาบาลรัฐ',
    phone: '032719600',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดราชบุรี',
  },

  // ภาคใต้
  {
    id: 'hosp-sgz-1',
    province: 'สงขลา',
    district: 'หาดใหญ่',
    name: 'โรงพยาบาลสงขลานครินทร์ (ม.อ.)',
    type: 'โรงพยาบาลมหาวิทยาลัย/เฉพาะทาง',
    phone: '074455000',
    note: 'คณะแพทยศาสตร์ ม.สงขลานครินทร์ อ.หาดใหญ่',
  },
  {
    id: 'hosp-sgz-2',
    province: 'สงขลา',
    district: 'หาดใหญ่',
    name: 'โรงพยาบาลหาดใหญ่',
    type: 'โรงพยาบาลรัฐ',
    phone: '074273100',
    note: 'อ.หาดใหญ่ จ.สงขลา',
  },
  {
    id: 'hosp-sgz-3',
    province: 'สงขลา',
    district: 'เมืองสงขลา',
    name: 'โรงพยาบาลสงขลา',
    type: 'โรงพยาบาลรัฐ',
    phone: '074338100',
    note: 'อ.เมืองสงขลา',
  },
  {
    id: 'hosp-hkt-1',
    province: 'ภูเก็ต',
    district: 'เมืองภูเก็ต',
    name: 'โรงพยาบาลวชิระภูเก็ต',
    type: 'โรงพยาบาลรัฐ',
    phone: '076361234',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดภูเก็ต',
  },
  {
    id: 'hosp-urt-1',
    province: 'สุราษฎร์ธานี',
    district: 'เมืองสุราษฎร์ธานี',
    name: 'โรงพยาบาลสุราษฎร์ธานี',
    type: 'โรงพยาบาลรัฐ',
    phone: '077915600',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดสุราษฎร์ธานี',
  },
  {
    id: 'hosp-nrt-1',
    province: 'นครศรีธรรมราช',
    district: 'เมืองนครศรีธรรมราช',
    name: 'โรงพยาบาลมหาราชนครศรีธรรมราช',
    type: 'โรงพยาบาลรัฐ',
    phone: '075801020',
    note: 'โรงพยาบาลศูนย์ประจำจังหวัดนครศรีธรรมราช',
  },
];

export interface HospitalMatchResult {
  exactDistrictMatches: HospitalSuggestion[];
  provinceMatches: HospitalSuggestion[];
  allMatches: HospitalSuggestion[];
}

export function getHospitalSuggestionsByAddress(
  province: string,
  district: string
): HospitalMatchResult {
  const cleanProv = (province || '').trim();
  const cleanDist = (district || '').trim().toLowerCase();

  const provincePool = HOSPITAL_SUGGESTIONS.filter((h) => h.province === cleanProv);

  if (!cleanDist) {
    return {
      exactDistrictMatches: [],
      provinceMatches: provincePool,
      allMatches: provincePool,
    };
  }

  const exactDistrictMatches = provincePool.filter(
    (h) =>
      h.district.toLowerCase().includes(cleanDist) ||
      cleanDist.includes(h.district.toLowerCase())
  );

  const exactIds = new Set(exactDistrictMatches.map((h) => h.id));
  const provinceMatches = provincePool.filter((h) => !exactIds.has(h.id));

  return {
    exactDistrictMatches,
    provinceMatches,
    allMatches: [...exactDistrictMatches, ...provinceMatches],
  };
}

export function formatHospitalSearchQuery(address: {
  subdistrict?: string;
  district?: string;
  province?: string;
}, keyword = 'โรงพยาบาล'): string {
  const parts = [
    keyword.trim() || 'โรงพยาบาล',
    address.subdistrict?.trim(),
    address.district?.trim(),
    address.province?.trim(),
  ].filter(Boolean);
  return parts.join(' ');
}

export function buildGoogleMapsHospitalSearchUrl(
  address: {
    subdistrict?: string;
    district?: string;
    province?: string;
  },
  keyword = 'โรงพยาบาล'
): string {
  const query = formatHospitalSearchQuery(address, keyword);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

