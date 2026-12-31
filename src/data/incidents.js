import { incidentKey } from '../../functions/banks.mjs';

// Context | question | safe action | three distractors | explanation.
// Each translation keeps the same action order before the bank permutation.
const cases = {
  'zh-TW': [
    '帳單通知 · 今天扣款|信中要我致電取消訂閱？|查官方電話核對|回撥信內專線|回信附上卡號|開附件找客服|假帳單會引你打給假客服。從既有合約找電話查證。',
    '帳號警報 · 密碼外洩|外洩密碼也用在公務帳號？|逐帳號換獨立密碼|只改外洩網站|舊密碼加年份|等下次登入再改|重用的密碼會連累其他帳號。立即更換並通報。',
    '快遞包裹 · 安全升級|收到未申請的 USB 金鑰？|不插入，交資安查核|插入測試電腦|用私人電腦試|照包裹說明啟用|包裝與標誌可能造假。先由內部管道核對來源。',
    '視訊邀請 · 裝置配對|對方要我輸入他給的裝置碼？|拒絕並另行核實|在真官網輸入|開無痕模式輸入|輸入後再改密碼|真登入頁也能替別人的裝置授權。只用自己發起的配對碼。',
    '遠端維修 · 游標失控|假客服已在遠端操作電腦！|斷網並立即通報|只關螢幕|等維修結束|手動刪除紀錄|切斷網路可中止遠控。保留現場，另用電話通報。',
    '電子公文 · 手機簽收|掃碼後要求重新登入信箱？|關閉並從書籤查證|手機登入較安全|有鎖頭就登入|轉給同事試掃|掃碼會把你帶到手機上的假登入頁。用已知入口查證。',
    '影片暫停 · 需更新|網頁要我貼指令修復播放器？|關閉並查官方更新|照貼修復指令|停用防護再試|下載彈窗工具|假更新會誘騙你執行指令。只用核准的更新工具。',
    '會議助手 · 授權申請|記錄工具想讀寫所有郵件？|拒絕並請 IT 審查|先同意再取消|只用一天就好|同意後改密碼|超出用途的授權可能暴露整個信箱。先確認最小必要權限。',
    '技術支援 · 要求截圖|客服索取含客戶資料的畫面？|核實後遮蔽敏感欄位|直接分享全螢幕|上傳公開圖床|改傳私人帳號|先確認支援人員身分，只透過核准管道分享必要資料。',
    '主管語音 · 急件|熟悉的聲音要求改匯款帳號？|用通訊錄回撥覆核|聽聲音就照辦|回原訊息確認|先匯一小筆測試|語音可被仿冒。用既有聯絡方式和雙人覆核流程確認。',
  ],
  en: [
    'Invoice · billed today|Call to cancel a surprise bill?|Check a known number|Call the email hotline|Reply with card data|Open attached hotline|Fake invoices lure you into calling bogus support. Check your contract.',
    'Breach notice|Leaked password used at work?|Replace each reuse|Only fix one site|Add the year|Wait until next login|Use unique passwords everywhere and report the exposure.',
    'Courier · security upgrade|An unsolicited USB key arrives|Hand it to security|Try a test machine|Try it at home|Activate as directed|Packaging can be copied. Verify delivery through internal channels.',
    'Video meeting · device link|Asked to enter their code?|Decline and verify|Use the real portal|Use private browsing|Reset after linking|Even a real portal may authorize their device. Only start your own pairing.',
    'Remote support|Fake support controls your PC|Disconnect and report|Turn off the monitor|Wait for them|Delete logs|Disconnect the network and call security. Preserve evidence.',
    'Mobile signature|QR asks for email login|Use a saved bookmark|Trust mobile login|Trust the padlock|Ask a peer to scan|A QR can move phishing to your phone. Check via a known portal.',
    'Video error|Paste a command for an update?|Use approved updates|Paste the fix|Disable protection|Install pop-up tool|Fake updates can trick you into running commands. Close the page.',
    'Meeting notes|Note app wants all mail access|Decline and ask IT|Approve then revoke|Allow for a day|Approve then reset|Grant only necessary access. A note tool should not control your inbox.',
    'Support chat|Share a client screenshot?|Verify and redact|Share full screen|Post a public image|Use personal chat|Verify support first. Send only necessary details via approved channels.',
    'Urgent voice note|Boss changes payment details|Call a known number|Trust the voice|Reply in the chat|Send a test payment|Voices can be cloned. Verify separately and get a second approval.',
  ],
  id: [
    'Tagihan mendadak|Telepon untuk batalkan tagihan?|Cek nomor resmi|Telepon nomor surel|Kirim nomor kartu|Buka lampiran|Tagihan palsu mengarah ke layanan palsu. Cek nomor di kontrak.',
    'Kata sandi bocor|Sandi itu dipakai di kantor?|Ganti semua yang sama|Ganti di satu situs|Tambah tahun|Tunggu login nanti|Pakai sandi unik tiap akun dan laporkan kebocoran.',
    'Kiriman tak terduga|Terima kunci USB tanpa pesan?|Serahkan ke keamanan|Coba di PC uji|Coba di rumah|Aktifkan saja|Kemasan bisa dipalsukan. Cek asalnya lewat jalur internal.',
    'Undangan rapat|Diminta isi kode perangkatnya?|Tolak dan cek ulang|Isi di situs resmi|Pakai mode privat|Ubah sandi sesudahnya|Kode itu dapat memberi akses ke perangkat orang lain. Mulai sendiri prosesnya.',
    'Bantuan jarak jauh|Penipu mengendalikan PC!|Putus jaringan, lapor|Matikan monitor|Tunggu selesai|Hapus log|Putus koneksi dan hubungi tim keamanan. Simpan bukti.',
    'Tanda tangan digital|QR meminta login surel?|Buka dari markah|Login di ponsel|Percaya ikon gembok|Suruh teman pindai|QR bisa membuka situs palsu di ponsel. Pakai alamat tepercaya.',
    'Video macet|Tempel perintah untuk update?|Pakai pembaru resmi|Tempel perintah|Matikan proteksi|Instal dari pop-up|Tutup halaman. Pembaruan palsu bisa menipu Anda agar menjalankan perintah.',
    'Catatan rapat|Aplikasi minta akses semua surel?|Tolak dan tanya TI|Izinkan lalu cabut|Izinkan sehari|Izinkan, ubah sandi|Berikan akses seperlunya saja. Catatan rapat tidak perlu seluruh kotak masuk.',
    'Dukungan teknis|Kirim gambar data klien?|Cek dan sensor data|Bagikan layar penuh|Unggah ke publik|Pakai akun pribadi|Verifikasi petugas dan bagikan seperlunya melalui saluran resmi.',
    'Pesan suara atasan|Ubah rekening pembayaran?|Telepon nomor lama|Percaya suaranya|Balas pesan itu|Coba transfer kecil|Suara bisa ditiru. Verifikasi terpisah dan minta persetujuan kedua.',
  ],
  th: [
    'ใบแจ้งหนี้ด่วน|ให้โทรยกเลิกยอดที่ไม่รู้จัก?|เช็กเบอร์จากสัญญา|โทรตามอีเมล|ตอบเลขบัตร|เปิดไฟล์แนบ|ใบแจ้งหนี้ปลอมอาจพาไปหาคอลเซ็นเตอร์ปลอม ให้ใช้เบอร์ที่ตรวจสอบแล้ว',
    'รหัสผ่านรั่ว|ใช้รหัสที่รั่วกับบัญชีงานด้วย?|เปลี่ยนทุกบัญชีที่ซ้ำ|เปลี่ยนแค่เว็บเดียว|เติมปีต่อท้าย|รอเข้าครั้งหน้า|ใช้รหัสต่างกันทุกบัญชีและแจ้งเหตุทันที',
    'พัสดุไม่คาดคิด|ได้รับกุญแจ USB ที่ไม่ได้ขอ?|ส่งฝ่ายความปลอดภัย|ลองกับเครื่องทดสอบ|ลองที่บ้าน|เปิดใช้ตามคู่มือ|กล่องอาจเป็นของปลอม ตรวจสอบผู้ส่งผ่านช่องทางภายในก่อน',
    'คำเชิญประชุม|เขาขอให้กรอกรหัสอุปกรณ์ของเขา?|ปฏิเสธแล้วเช็กแยก|กรอกบนเว็บจริง|ใช้โหมดส่วนตัว|ค่อยเปลี่ยนรหัส|แม้เป็นเว็บจริงก็อาจให้สิทธิ์เครื่องอื่น จับคู่เมื่อเริ่มด้วยตนเองเท่านั้น',
    'ช่วยเหลือทางไกล|ช่างปลอมกำลังควบคุมเครื่อง!|ตัดเน็ตและแจ้งเหตุ|ปิดจอ|รอให้เสร็จ|ลบบันทึก|ตัดเครือข่าย โทรแจ้งทีมความปลอดภัยและเก็บหลักฐาน',
    'เอกสารดิจิทัล|สแกน QR แล้วให้ล็อกอินอีเมล?|เปิดจากบุ๊กมาร์ก|ใช้มือถือเข้าเลย|เชื่อรูปกุญแจ|ให้เพื่อนลอง|QR อาจพาไปหน้าเว็บปลอมบนมือถือ ให้ใช้ช่องทางที่เชื่อถือได้',
    'วิดีโอหยุด|ให้วางคำสั่งเพื่ออัปเดต?|ใช้ตัวอัปเดตทางการ|วางคำสั่ง|ปิดระบบป้องกัน|ติดตั้งจากป๊อปอัป|ปิดหน้าเว็บ การอัปเดตปลอมอาจหลอกให้คุณรันคำสั่ง',
    'ผู้ช่วยจดประชุม|แอปขออ่านเขียนอีเมลทั้งหมด?|ปฏิเสธแล้วถามไอที|กดยอมรับแล้วถอน|ให้สิทธิ์วันเดียว|ค่อยเปลี่ยนรหัส|ให้สิทธิ์เท่าที่จำเป็น แอปจดประชุมไม่ต้องใช้ทั้งกล่องจดหมาย',
    'ฝ่ายสนับสนุน|ขอภาพหน้าจอที่มีข้อมูลลูกค้า?|ตรวจสอบและปิดข้อมูล|แชร์ทั้งจอ|โพสต์ภาพสาธารณะ|ส่งทางบัญชีส่วนตัว|ยืนยันตัวตนเจ้าหน้าที่และส่งเท่าที่จำเป็นผ่านช่องทางที่อนุมัติ',
    'เสียงหัวหน้าสั่งด่วน|ให้เปลี่ยนบัญชีรับเงิน?|โทรกลับเบอร์ที่รู้จัก|เชื่อเสียง|ตอบแชตเดิม|ลองโอนเล็กน้อย|เสียงปลอมได้ ตรวจสอบแยกและขออนุมัติจากอีกคน',
  ],
};
export function incidentLevel(locale, level) {
  const i = level.id - 1;
  const [hint, question, safe, b, c, d, explanation] = (cases[locale] || cases['zh-TW'])[i].split('|');
  const answerIndex = incidentKey[i];
  const options = [b, c, d];
  options.splice(answerIndex, 0, safe);
  return {
    ...level,
    hint,
    title: hint,
    question,
    options,
    answerIndex,
    explanation,
    tip: safe,
    optionFeedback: options.map((_, j) => (j === answerIndex ? safe : level.card.concept || safe)),
  };
}
