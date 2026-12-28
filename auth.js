
// ============================================
// AUTH LOGIC + AUTO LOGOUT 15 MENIT
// ============================================

const Auth = {
  // Batas waktu tidak aktif: 15 menit
  IDLE_TIMEOUT: 15 * 60 * 1000,

  // Pemeriksaan setiap 1 detik
  CHECK_INTERVAL: 1000,

  // Penyimpanan waktu aktivitas terakhir
  ACTIVITY_KEY: 'ABSENSI_LAST_ACTIVITY',

  idleTimer: null,
  activityHandler: null,
  storageHandler: null,
  visibilityHandler: null,
  lastSavedActivity: 0,
  idleMonitorStarted: false,

  // ==========================================
  // SIMPAN SESSION
  // ==========================================
  saveSession(token, user) {
    localStorage.setItem(APP_CONFIG.TOKEN_KEY, token);
    localStorage.setItem(APP_CONFIG.USER_KEY, JSON.stringify(user));

    // Catat aktivitas awal setelah login
    localStorage.setItem(this.ACTIVITY_KEY, Date.now().toString());

    // Mulai pemantauan aktivitas
    this.startIdleMonitor();
  },

  // ==========================================
  // AMBIL TOKEN
  // ==========================================
  getToken() {
    return localStorage.getItem(APP_CONFIG.TOKEN_KEY);
  },

  // ==========================================
  // AMBIL USER
  // ==========================================
  getUser() {
    try {
      return JSON.parse(
        localStorage.getItem(APP_CONFIG.USER_KEY) || 'null'
      );
    } catch (e) {
      return null;
    }
  },

  // ==========================================
  // CEK LOGIN
  // ==========================================
  isLoggedIn() {
    return !!this.getToken();
  },

  // ==========================================
  // HAPUS SESSION
  // ==========================================
  clearSession() {
    localStorage.removeItem(APP_CONFIG.TOKEN_KEY);
    localStorage.removeItem(APP_CONFIG.USER_KEY);
    localStorage.removeItem(this.ACTIVITY_KEY);
  },

  // ==========================================
  // LOGIN
  // ==========================================
  async login(nisn, password) {
    const res = await API.post('login', {
      nis_nip: nisn,
      password
    });

    if (res.success) {
      this.saveSession(res.data.token, res.data.user);
    }

    return res;
  },

  // ==========================================
  // VALIDASI TOKEN
  // ==========================================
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

  // ==========================================
  // CATAT AKTIVITAS PENGGUNA
  // ==========================================
  updateActivity() {
    if (!this.isLoggedIn()) return;

    const now = Date.now();

    // Hindari terlalu sering menulis ke localStorage
    if (now - this.lastSavedActivity < 3000) {
      return;
    }

    this.lastSavedActivity = now;

    localStorage.setItem(
      this.ACTIVITY_KEY,
      now.toString()
    );
  },

  // ==========================================
  // PERIKSA WAKTU TIDAK AKTIF
  // ==========================================
  
  checkIdleTimeout() {
    if (!this.isLoggedIn()) {
      this.stopIdleMonitor();
      return;
    }
  
    const lastActivity = Number(
      localStorage.getItem(this.ACTIVITY_KEY) || 0
    );
  
    if (!lastActivity) {
      localStorage.setItem(
        this.ACTIVITY_KEY,
        Date.now().toString()
      );
      return;
    }
  
    const idleTime = Date.now() - lastActivity;
  
    if (idleTime >= this.IDLE_TIMEOUT) {
      this.stopIdleMonitor();
  
      // Tampilkan SweetAlert sebelum logout
      if (window.Swal) {
        Swal.fire({
          icon: 'warning',
          title: 'Sesi Berakhir',
          html: `
            <p>Anda tidak melakukan aktivitas selama <b>15 menit</b>.</p>
            <p class="mt-2 text-gray-500 text-sm">
              Demi keamanan, Anda harus login kembali.
            </p>
          `,
          confirmButtonText: 'Login Kembali',
          confirmButtonColor: '#2563eb',
          allowOutsideClick: false,
          allowEscapeKey: false
        }).then(() => {
          this.logout();
        });
      } else {
        alert(
          'Sesi berakhir karena tidak ada aktivitas selama 15 menit.'
        );
        this.logout();
      }
    }
  },


  // ==========================================
  // MULAI PEMANTAUAN AKTIVITAS
  // ==========================================
  startIdleMonitor() {
    if (!this.isLoggedIn()) return;

    // Jangan memasang listener berulang kali
    if (this.idleMonitorStarted) return;

    this.idleMonitorStarted = true;

    // Jika belum ada catatan aktivitas
    if (!localStorage.getItem(this.ACTIVITY_KEY)) {
      localStorage.setItem(
        this.ACTIVITY_KEY,
        Date.now().toString()
      );
    }

    this.lastSavedActivity = Number(
      localStorage.getItem(this.ACTIVITY_KEY)
    );

    // Aktivitas pengguna
    const events = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
      'input'
    ];

    this.activityHandler = () => {
      this.updateActivity();
    };

    events.forEach(event => {
      document.addEventListener(
        event,
        this.activityHandler,
        { passive: true }
      );
    });

    // Sinkronisasi aktivitas antar-tab
    this.storageHandler = (event) => {
      if (event.key === this.ACTIVITY_KEY && event.newValue) {
        this.lastSavedActivity = Number(event.newValue);
      }

      // Jika logout dari tab lain
      if (
        event.key === APP_CONFIG.TOKEN_KEY &&
        !event.newValue
      ) {
        this.stopIdleMonitor();

        if (window.top !== window.self) {
          window.top.location.href = 'index.html';
        } else {
          window.location.href = 'index.html';
        }
      }
    };

    window.addEventListener(
      'storage',
      this.storageHandler
    );

    // Periksa kembali ketika halaman dibuka dari background
    this.visibilityHandler = () => {
      if (!document.hidden) {
        this.checkIdleTimeout();
      }
    };

    document.addEventListener(
      'visibilitychange',
      this.visibilityHandler
    );

    // Pemeriksaan waktu otomatis
    this.idleTimer = setInterval(() => {
      this.checkIdleTimeout();
    }, this.CHECK_INTERVAL);

    // Periksa langsung saat monitor dimulai
    this.checkIdleTimeout();
  },

  // ==========================================
  // HENTIKAN PEMANTAUAN
  // ==========================================
  stopIdleMonitor() {
    if (this.idleTimer) {
      clearInterval(this.idleTimer);
      this.idleTimer = null;
    }

    if (this.activityHandler) {
      const events = [
        'mousemove',
        'mousedown',
        'keydown',
        'scroll',
        'touchstart',
        'click',
        'input'
      ];

      events.forEach(event => {
        document.removeEventListener(
          event,
          this.activityHandler
        );
      });

      this.activityHandler = null;
    }

    if (this.storageHandler) {
      window.removeEventListener(
        'storage',
        this.storageHandler
      );

      this.storageHandler = null;
    }

    if (this.visibilityHandler) {
      document.removeEventListener(
        'visibilitychange',
        this.visibilityHandler
      );

      this.visibilityHandler = null;
    }

    this.idleMonitorStarted = false;
  },

  // ==========================================
  // LOGOUT
  // ==========================================
  logout() {
    this.stopIdleMonitor();
    this.clearSession();

    // Jika di dalam iframe, arahkan jendela utama
    // ke halaman login
    if (window.top !== window.self) {
      window.top.location.href = 'index.html';
    } else {
      window.location.href = 'index.html';
    }
  }
};

// ============================================
// AKTIFKAN PEMANTAUAN SAAT HALAMAN DIBUKA
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  if (Auth.isLoggedIn()) {
    Auth.startIdleMonitor();
  }
});
