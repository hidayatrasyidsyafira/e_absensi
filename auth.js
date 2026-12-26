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

//   // Khusus akun guru
//   if (user && String(user.role || '').toLowerCase() === 'guru') {

//     let pending = 0;

//     try {
//       // Ambil jumlah pending dari iframe home.html
//       const iframe = window.top.document.getElementById('mainFrame');

//       if (iframe && iframe.contentWindow) {
//         const frameWindow = iframe.contentWindow;

//         pending = Number(
//           frameWindow.totalPendingKelasDiajar || 0
//         );
//       }

//     } catch (err) {
//       console.error('Gagal membaca data pending:', err);
//     }

//     console.log('Jumlah siswa pending:', pending);

//     // Jika masih ada siswa pending
//     if (pending > 0) {

//       const iframe = window.top.document.getElementById('mainFrame');

//       const swal = window.Swal ||
//         (iframe && iframe.contentWindow.Swal);

//       if (swal) {
//         const konfirmasi = await swal.fire({
//           icon: 'warning',
//           title: 'Masih Ada Siswa Pending!',
//           html: `
//             <div style="font-size:14px;line-height:1.7;">
//               Masih ada
//               <b style="color:#ea580c;">
//                 ${pending} siswa
//               </b>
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

//         if (!konfirmasi.isConfirmed) {
//           return;
//         }

//       } else {
//         const yakin = confirm(
//           `Masih ada ${pending} siswa berstatus PENDING.\n\nApakah Anda yakin ingin keluar?`
//         );

//         if (!yakin) {
//           return;
//         }
//       }
//     }
//   }

//   // Logout seperti fungsi asli
//   this.clearSession();

//   if (window.top !== window.self) {
//     window.top.location.href = 'index.html';
//   } else {
//     window.location.href = 'index.html';
//   }
// }
  
  


