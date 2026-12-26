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

//   // Khusus akun guru, periksa status siswa pending
//   if (user && String(user.role || '').toLowerCase() === 'guru') {
//     let pending = 0;

//     try {
//       const token = this.getToken();

//       if (token) {
//         const res = await API.post('getRekapKelasDiajar', { token });

//         if (res && res.success && res.data) {
//           const jadwal = res.data.jadwal || [];

//           // Hitung langsung dari detail status siswa
//           pending = jadwal.reduce((total, item) => {
//             const detail = item.detail || [];

//             const jumlahDetail = detail.filter(s =>
//               String(s.status || '').trim().toLowerCase() === 'pending'
//             ).length;

//             return total + Math.max(
//               jumlahDetail,
//               Number(item.pendingCount) || 0
//             );
//           }, 0);

//           // Gunakan total dari server jika lebih besar
//           pending = Math.max(
//             pending,
//             Number(res.data.totalPending) || 0
//           );
//         }
//       }
//     } catch (err) {
//       console.error('Gagal memeriksa siswa pending:', err);

//       alert('Gagal memeriksa status absensi. Silakan coba keluar kembali.');
//       return;
//     }

//     // Tampilkan SweetAlert jika masih ada siswa pending
//     if (pending > 0) {
//       if (typeof Swal === 'undefined') {
//         alert(`Masih ada ${pending} siswa berstatus PENDING.`);
//         return;
//       }

//       const konfirmasi = await Swal.fire({
//         icon: 'warning',
//         title: 'Masih Ada Siswa Pending!',
//         html: `
//           <div style="font-size:14px; line-height:1.7;">
//             Masih ada
//             <b style="color:#ea580c;">${pending} siswa</b>
//             yang belum diproses status absensinya.

//             <p style="margin-top:10px;">
//               Apakah Anda yakin ingin keluar dari aplikasi?
//             </p>
//           </div>
//         `,
//         showCancelButton: true,
//         confirmButtonText: 'Tetap Keluar',
//         cancelButtonText: 'Batal',
//         confirmButtonColor: '#dc2626',
//         cancelButtonColor: '#6b7280',
//         reverseButtons: true
//       });

//       if (!konfirmasi.isConfirmed) {
//         return;
//       }
//     }
//   }

//   // Hapus sesi setelah pemeriksaan selesai
//   this.clearSession();

//   if (window.top !== window.self) {
//     window.top.location.href = 'index.html';
//   } else {
//     window.location.href = 'index.html';
//   }
// }

