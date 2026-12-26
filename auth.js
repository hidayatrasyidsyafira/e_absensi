// ============================================
// AUTH LOGIC
// ============================================
const Auth = {
  saveSession(token, user) {
    localStorage.setItem(APP_CONFIG.TOKEN_KEY, token);
    localStorage.setItem(APP_CONFIG.USER_KEY, JSON.stringify(user));
  },

  getToken() {
    return localStorage.getItem(APP_CONFIG.TOKEN_KEY);
  },

  getUser() {
    try {
      return JSON.parse(localStorage.getItem(APP_CONFIG.USER_KEY) || 'null');
    } catch (e) {
      return null;
    }
  },

  isLoggedIn() {
    return !!this.getToken();
  },

  clearSession() {
    localStorage.removeItem(APP_CONFIG.TOKEN_KEY);
    localStorage.removeItem(APP_CONFIG.USER_KEY);
  },

  async login(nisn, password) {
    const res = await API.post('login', { nis_nip: nisn, password });
    if (res.success) {
      this.saveSession(res.data.token, res.data.user);
    }
    return res;
  },

  async validateToken() {
    const token = this.getToken();
    if (!token) return false;
    const res = await API.post('verify', { token });
    if (!res.success) {
      this.clearSession();
      return false;
    }
    return true;
  },

logout() {
    this.clearSession();
    // Jika di dalam iframe, arahkan jendela utama (top) ke index.html
    if (window.top !== window.self) {
      window.top.location.href = 'index.html';
    } else {
      window.location.href = 'index.html';
    }
  }
}; 
  
// async logout() {
//   const user = this.getUser();

//   // ============================================
//   // PEMERIKSAAN KHUSUS AKUN GURU
//   // ============================================
//   if (user && String(user.role || '').toLowerCase() === 'guru') {
//     let pending = 0;

//     try {
//       const token = this.getToken();

//       if (!token) {
//         throw new Error('Token login tidak ditemukan.');
//       }

//       // Ambil rekap kelas yang diajar
//       const res = await API.post('getRekapKelasDiajar', {
//         token: token
//       });

//       console.log('RESPONS API REKAP:', res);

//       if (!res || !res.success || !res.data) {
//         throw new Error(
//           res?.message || 'Data rekap kelas gagal diperoleh.'
//         );
//       }

//       const jadwal = Array.isArray(res.data.jadwal)
//         ? res.data.jadwal
//         : [];

//       // ============================================
//       // HITUNG SISWA PENDING DARI DETAIL
//       // ============================================
//       const pendingDetail = jadwal.reduce((total, item) => {
//         const detail = Array.isArray(item.detail)
//           ? item.detail
//           : [];

//         const jumlah = detail.filter(s => {
//           const status = String(
//             s.status ||
//             s.status_absensi ||
//             s.statusAbsen ||
//             ''
//           ).trim().toLowerCase();

//           return status === 'pending';
//         }).length;

//         return total + jumlah;
//       }, 0);

//       // ============================================
//       // HITUNG PENDING DARI DATA JADWAL
//       // ============================================
//       const pendingJadwal = jadwal.reduce((total, item) => {
//         return total + (Number(item.pendingCount) || 0);
//       }, 0);

//       // Ambil nilai pending terbesar dari server
//       const pendingServer = Number(res.data.totalPending) || 0;

//       pending = Math.max(
//         pendingDetail,
//         pendingJadwal,
//         pendingServer
//       );

//       console.log('PENDING DETAIL:', pendingDetail);
//       console.log('PENDING JADWAL:', pendingJadwal);
//       console.log('PENDING SERVER:', pendingServer);
//       console.log('TOTAL PENDING:', pending);

//     } catch (err) {
//       console.error('Gagal memeriksa siswa pending:', err);

//       if (typeof Swal !== 'undefined') {
//         await Swal.fire({
//           icon: 'error',
//           title: 'Pemeriksaan Gagal',
//           text: 'Status absensi siswa belum dapat diperiksa. Silakan coba kembali.',
//           confirmButtonText: 'Mengerti'
//         });
//       } else {
//         alert(
//           'Gagal memeriksa status absensi siswa. Silakan coba kembali.'
//         );
//       }

//       // Jangan logout jika pemeriksaan gagal
//       return;
//     }

//     // ============================================
//     // TAMPILKAN PERINGATAN JIKA ADA PENDING
//     // ============================================
//     if (pending > 0) {

//       if (typeof Swal === 'undefined') {
//         const yakin = confirm(
//           `Masih ada ${pending} siswa berstatus PENDING.\n\nApakah Anda yakin ingin keluar?`
//         );

//         if (!yakin) {
//           return;
//         }

//       } else {
//         const konfirmasi = await Swal.fire({
//           icon: 'warning',
//           title: 'Masih Ada Siswa Pending!',
//           html: `
//             <div style="font-size:14px;line-height:1.7;">
//               Masih ada
//               <b style="color:#ea580c;">${pending} siswa</b>
//               yang belum diproses status absensinya.

//               <p style="margin-top:10px;">
//                 Apakah Anda yakin ingin keluar dari aplikasi?
//               </p>
//             </div>
//           `,
//           showCancelButton: true,
//           confirmButtonText: 'Tetap Keluar',
//           cancelButtonText: 'Batal',
//           confirmButtonColor: '#dc2626',
//           cancelButtonColor: '#6b7280',
//           reverseButtons: true,
//           allowOutsideClick: false
//         });

//         // Jika memilih Batal
//         if (!konfirmasi.isConfirmed) {
//           return;
//         }
//       }
//     }
//   }

//   // ============================================
//   // PROSES LOGOUT
//   // ============================================
//   this.clearSession();

//   if (window.top !== window.self) {
//     window.top.location.href = 'index.html';
//   } else {
//     window.location.href = 'index.html';
//   }
// }

