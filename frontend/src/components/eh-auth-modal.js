/**
 * <eh-auth-modal> — Modal Login & Register terintegrasi Fetch API + penanganan error 422/401.
 */

import { authService } from '../services/authService.js';
import { escapeHtml } from '../utils/format.js';
import { showToast } from './eh-toast.js';

export function openAuthModal(mode = 'login', onSuccess = null) {
  window.dispatchEvent(
    new CustomEvent('eh:open-auth', {
      detail: { mode, onSuccess },
    })
  );
}

class EhAuthModal extends HTMLElement {
  constructor() {
    super();
    this.isOpen = false;
    this.mode = 'login';
    this.loading = false;
    this.generalError = '';
    this.fieldErrors = {};
    this.onSuccessCallback = null;
  }

  connectedCallback() {
    this.handleOpen = (e) => {
      this.mode = e.detail?.mode === 'register' ? 'register' : 'login';
      this.onSuccessCallback = e.detail?.onSuccess || null;
      this.generalError = '';
      this.fieldErrors = {};
      this.isOpen = true;
      this.render();
    };

    this.handleKeyDown = (e) => {
      if (this.isOpen && e.key === 'Escape' && !this.loading) {
        this.close();
      }
    };

    window.addEventListener('eh:open-auth', this.handleOpen);
    window.addEventListener('keydown', this.handleKeyDown);
  }

  disconnectedCallback() {
    window.removeEventListener('eh:open-auth', this.handleOpen);
    window.removeEventListener('keydown', this.handleKeyDown);
  }

  close() {
    this.isOpen = false;
    this.loading = false;
    this.innerHTML = '';
  }

  switchMode(newMode) {
    if (this.loading || this.mode === newMode) return;
    this.mode = newMode;
    this.generalError = '';
    this.fieldErrors = {};
    this.render();
  }

  render() {
    if (!this.isOpen) {
      this.innerHTML = '';
      return;
    }

    const isLogin = this.mode === 'login';

    this.innerHTML = `
      <div class="modal-backdrop" data-backdrop>
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
          <div class="modal-header">
            <div>
              <h2 class="modal-title" id="auth-modal-title">
                ${isLogin ? 'Masuk ke EventHub' : 'Buat Akun Participant'}
              </h2>
              <p class="modal-subtitle">
                ${
                  isLogin
                    ? 'Akses pendaftaran cepat dan kelola agenda kampusmu.'
                    : 'Daftar gratis untuk mengikuti seminar, workshop, dan webinar.'
                }
              </p>
            </div>
            <button type="button" class="modal-close" data-close aria-label="Tutup">&times;</button>
          </div>

          <div class="modal-body">
            <div class="auth-tabs">
              <button type="button" class="auth-tab ${isLogin ? 'active' : ''}" data-tab="login">
                Masuk
              </button>
              <button type="button" class="auth-tab ${!isLogin ? 'active' : ''}" data-tab="register">
                Daftar Baru
              </button>
            </div>

            ${
              this.generalError
                ? `<div class="alert-box alert-error">${escapeHtml(this.generalError)}</div>`
                : ''
            }

            <form class="form-grid" id="eh-auth-form" novalidate>
              ${
                !isLogin
                  ? `
                <div class="form-group">
                  <label class="form-label" for="auth-name">Nama Lengkap</label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    class="form-control ${this.fieldErrors.name ? 'is-invalid' : ''}"
                    placeholder="Contoh: Muhammad Abyan"
                    required
                  />
                  ${
                    this.fieldErrors.name
                      ? `<span class="field-error">${escapeHtml(this.fieldErrors.name)}</span>`
                      : ''
                  }
                </div>
              `
                  : ''
              }

              <div class="form-group">
                <label class="form-label" for="auth-email">Alamat Email</label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  class="form-control ${this.fieldErrors.email ? 'is-invalid' : ''}"
                  placeholder="nama@student.ac.id"
                  required
                />
                ${
                  this.fieldErrors.email
                    ? `<span class="field-error">${escapeHtml(this.fieldErrors.email)}</span>`
                    : ''
                }
              </div>

              <div class="form-group">
                <label class="form-label" for="auth-password">Password</label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  class="form-control ${this.fieldErrors.password ? 'is-invalid' : ''}"
                  placeholder="${isLogin ? 'Masukkan password' : 'Minimal 6 karakter'}"
                  required
                />
                ${
                  this.fieldErrors.password
                    ? `<span class="field-error">${escapeHtml(this.fieldErrors.password)}</span>`
                    : ''
                }
              </div>

              <button type="submit" class="btn btn-primary btn-lg btn-block" ${this.loading ? 'disabled' : ''}>
                ${
                  this.loading
                    ? `<span class="spinner"></span> Memproses...`
                    : isLogin
                      ? 'Masuk Sekarang'
                      : 'Daftar & Masuk'
                }
              </button>
            </form>

            ${
              isLogin
                ? `
              <div class="demo-accounts">
                <div>Akun uji cepat (data seeder lokal):</div>
                <div class="demo-chips">
                  <button type="button" class="demo-chip" data-fill="participant">
                    Mahasiswa (abyan@student.ac.id)
                  </button>
                  <button type="button" class="demo-chip" data-fill="admin">
                    Admin (admin@eventhub.ac.id)
                  </button>
                </div>
              </div>
            `
                : ''
            }
          </div>
        </div>
      </div>
    `;

    this.querySelector('[data-close]')?.addEventListener('click', () => !this.loading && this.close());
    this.querySelector('[data-backdrop]')?.addEventListener('click', (e) => {
      if (e.target.hasAttribute('data-backdrop') && !this.loading) {
        this.close();
      }
    });

    this.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.switchMode(btn.getAttribute('data-tab')));
    });

    this.querySelectorAll('[data-fill]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const role = chip.getAttribute('data-fill');
        const emailInput = this.querySelector('#auth-email');
        const passInput = this.querySelector('#auth-password');
        if (!emailInput || !passInput) return;
        if (role === 'admin') {
          emailInput.value = 'admin@eventhub.ac.id';
          passInput.value = 'admin123';
        } else {
          emailInput.value = 'abyan@student.ac.id';
          passInput.value = 'participant123';
        }
      });
    });

    const form = this.querySelector('#eh-auth-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (this.loading) return;

      const formData = new FormData(form);
      const name = String(formData.get('name') || '').trim();
      const email = String(formData.get('email') || '').trim();
      const password = String(formData.get('password') || '');

      this.loading = true;
      this.generalError = '';
      this.fieldErrors = {};
      this.updateSubmitState(true);

      try {
        const result = isLogin
          ? await authService.login({ email, password })
          : await authService.register({ name, email, password });

        const callback = this.onSuccessCallback;
        this.close();
        showToast(
          isLogin
            ? `Selamat datang kembali, ${result.user.name}!`
            : `Akun berhasil dibuat. Selamat datang, ${result.user.name}!`,
          'success'
        );

        if (typeof callback === 'function') {
          callback(result.user);
        }
      } catch (err) {
        this.loading = false;
        this.fieldErrors = err?.errors || {};
        this.generalError = err?.message || 'Autentikasi gagal.';
        this.render();
        const emailEl = this.querySelector('#auth-email');
        const nameEl = this.querySelector('#auth-name');
        if (nameEl) nameEl.value = name;
        if (emailEl) emailEl.value = email;
      }
    });
  }

  updateSubmitState(isLoading) {
    const btn = this.querySelector('button[type="submit"]');
    if (!btn) return;
    btn.disabled = isLoading;
    btn.innerHTML = isLoading
      ? `<span class="spinner"></span> Memproses...`
      : this.mode === 'login'
        ? 'Masuk Sekarang'
        : 'Daftar & Masuk';
  }
}

if (!customElements.get('eh-auth-modal')) {
  customElements.define('eh-auth-modal', EhAuthModal);
}
