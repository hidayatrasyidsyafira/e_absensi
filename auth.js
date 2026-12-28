
// ============================================
// AUTH LOGIC + AUTO LOGOUT 15 MENIT
// ============================================

const Auth = {
  IDLE_TIMEOUT: 15 * 60 * 1000,
  CHECK_INTERVAL: 1000,
  ACTIVITY_KEY: 'ABSENSI_LAST_ACTIVITY',

  idleTimer: null,
  activityHandler: null,
  storageHandler: null,
  visibilityHandler: null,
  lastSavedActivity: 0,
  idleMonitorStarted: false,
  idleLogoutInProgress: false,

  // ==========================================
  // SIMPAN SESSION
  // ==========================================
  saveSession(token, user) {
    localStorage.setItem(APP_CONFIG.TOKEN_KEY, token);
    localStorage.setItem(APP_CONFIG.USER_KEY, JSON.stringify(user));

    localStorage.setItem(
      this.ACTIVITY_KEY,
      Date.now().toString()
    );

    this.lastSavedActivity = Date.now();
    this.idleLogoutInProgress = false;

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
      this.stopIdleMonitor();
      this.clearSession();
      return false;
    }

    return true;
  },

  // ==========================================
  // CATAT AKTIVITAS
  // ==========================================
  updateActivity() {
    if (!this.isLoggedIn() || this.idleLogoutInProgress) {
      return;
    }

    const now = Date.now();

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
  // AMBIL SWEETALERT2
  // ==========================================
  getSweetAlert() {
  try {
    if (window.Swal && typeof window.Swal.fire === 'function') {
      return window.Swal;
    }

    if (window.parent &&
        window.parent.Swal &&
        typeof window.parent.Swal.fire === 'function') {
      return window.parent.Swal;
    }

    if (window.top &&
        window.top.Swal &&
        typeof window.top.Swal.fire === 'function') {
      return window.top.Swal;
    }
  } catch (e) {
    console.error('Gagal mengakses SweetAlert2:', e);
  }

  console.error('SweetAlert2 tidak ditemukan pada halaman ini.');
  return null;
},

  // ==========================================
  // PERIKSA WAKTU TIDAK AKTIF
  // ==========================================
  checkIdleTimeout() {
    if (!this.isLoggedIn()) {
      this.stopIdleMonitor();
      return;
    }
  
    if (this.idleLogoutInProgress) return;
  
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
  
    // Tampilkan informasi pemeriksaan di Console
    console.log(
      'Idle:',
      Math.floor(idleTime / 1000),
      'detik dari batas',
      Math.floor(this.IDLE_TIMEOUT / 1000),
      'detik'
    );
  
    if (idleTime >= this.IDLE_TIMEOUT) {
      this.idleLogoutInProgress = true;
      this.stopIdleMonitor();
  
      const SwalInstance = this.getSweetAlert();
  
      if (SwalInstance) {
        SwalInstance.fire({
          icon: 'warning',
          title: 'Sesi Berakhir',
          html: `
            <p>Anda tidak melakukan aktivitas selama
            <b>${Math.floor(this.IDLE_TIMEOUT / 60000)} menit.</b></p>
            <p style="margin-top:10px;color:#6b7280;font-size:14px;">
              Demi keamanan, Anda harus login kembali.
            </p>
          `,
          confirmButtonText: 'Login Kembali',
          confirmButtonColor: '#2563eb',
          allowOutsideClick: false,
          allowEscapeKey: false
        }).then(() => {
          this.logout();
        }).catch((error) => {
          console.error('SweetAlert gagal:', error);
          this.logout();
        });
  
      } else {
        alert('Sesi berakhir. Silakan login kembali.');
        this.logout();
      }
    }
  },
  // ==========================================
  // MULAI PEMANTAUAN AKTIVITAS
  // ==========================================
  startIdleMonitor() {
    if (!this.isLoggedIn()) return;

    if (this.idleMonitorStarted) return;

    this.idleMonitorStarted = true;

    if (!localStorage.getItem(this.ACTIVITY_KEY)) {
      localStorage.setItem(
        this.ACTIVITY_KEY,
        Date.now().toString()
      );
    }

    this.lastSavedActivity = Number(
      localStorage.getItem(this.ACTIVITY_KEY)
    );

    this.idleLogoutInProgress = false;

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

    // Sinkronisasi antar-tab
    this.storageHandler = (event) => {
      if (
        event.key === this.ACTIVITY_KEY &&
        event.newValue
      ) {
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

    // Periksa saat halaman kembali aktif
    this.visibilityHandler = () => {
      if (!document.hidden) {
        this.checkIdleTimeout();
      }
    };

    document.addEventListener(
      'visibilitychange',
      this.visibilityHandler
    );

    // Pemeriksaan otomatis setiap detik
    this.idleTimer = setInterval(() => {
      this.checkIdleTimeout();
    }, this.CHECK_INTERVAL);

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
  if (!Auth.isLoggedIn()) return;

  const beradaDiIframe = window.top !== window.self;
  const memilikiIframeDashboard = !!document.getElementById('mainFrame');

  // Dashboard utama tidak menjalankan monitor.
  // Monitor dijalankan oleh halaman di dalam iframe.
  if (beradaDiIframe || !memilikiIframeDashboard) {
    Auth.startIdleMonitor();
  }
});
