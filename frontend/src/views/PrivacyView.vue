<template>
  <div class="page">
    <div class="container">
      <header class="page-header">
        <router-link to="/settings" style="color:var(--color-text-muted);font-size:1.25rem;text-decoration:none;margin-right:8px;">←</router-link>
        <h1 style="display:inline;">Privacy policy</h1>
      </header>

      <div class="card" style="display:flex;flex-direction:column;gap:20px;">

        <div class="policy-highlight">
          <span class="policy-highlight-icon">🔒</span>
          <div>
            <strong>We collect no data about you.</strong>
            Everything you enter — your name, your baby's birthday, your check-ins, your notes — stays entirely on your device. It is never sent to any server, never stored in any database, and never shared with anyone.
          </div>
        </div>

        <div class="policy-section">
          <h2>Where your data lives</h2>
          <p>
            Moms Helper stores all your information in your browser's local storage (IndexedDB) on this device only. If you clear your browser data or uninstall the app, your data is deleted. There is no account, no cloud backup, and no way for us to access or recover it.
          </p>
        </div>

        <div class="policy-section">
          <h2>What we do not do</h2>
          <ul class="policy-list">
            <li>We do not collect, transmit, or store your personal information.</li>
            <li>We do not use analytics, tracking pixels, or third-party scripts.</li>
            <li>We do not share any information with third parties.</li>
            <li>We do not use cookies for tracking.</li>
            <li>We do not create user accounts or assign identifiers.</li>
          </ul>
        </div>

        <div class="policy-section">
          <h2>Notifications</h2>
          <p>
            If you enable notifications, your browser schedules reminders locally on your device using the browser Notifications API. No notification data is sent to or processed by any server.
          </p>
        </div>

        <div class="policy-section">
          <h2>External links</h2>
          <p>
            The Help screen links to third-party websites (Beyond Blue, PANDA, Lifeline, etc.). Once you follow a link, you are subject to that website's own privacy policy. We have no control over and no visibility into how those sites handle your data.
          </p>
        </div>

        <div class="policy-section">
          <h2>Deleting your data</h2>
          <p>
            You can permanently delete all data at any time from
            <router-link to="/settings">Settings → Reset all data</router-link>.
            This removes everything from your device instantly and irreversibly.
          </p>
        </div>

        <div class="policy-section">
          <h2>Future cloud backup (optional)</h2>
          <p>
            A future version of Moms Helper may offer an optional, consent-based cloud backup. If and when this is introduced, it will require explicit opt-in, will be covered by an updated privacy policy, and will never be a condition of using the app's core features.
          </p>
        </div>

        <div class="policy-section">
          <h2>Contact</h2>
          <p>Questions about this policy? Reach us at <a href="mailto:privacy@momshelper.app">privacy@momshelper.app</a>.</p>
        </div>

        <p class="policy-date">Last updated: March 2026</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.policy-highlight {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  background: var(--color-primary-light);
  border-radius: var(--radius);
  padding: 16px;
  font-size: 0.95rem;
  line-height: 1.6;
  color: var(--color-primary-dark);
}
.policy-highlight-icon { font-size: 1.5rem; flex-shrink: 0; margin-top: 2px; }

.policy-section h2 { font-size: 1rem; margin-bottom: 6px; color: var(--color-text); }
.policy-section p, .policy-section li { font-size: 0.875rem; color: var(--color-text-muted); line-height: 1.7; }
.policy-section a { color: var(--color-primary); }

.policy-list { padding-left: 18px; display: flex; flex-direction: column; gap: 4px; }

.policy-date { font-size: 0.75rem; color: var(--color-text-muted); text-align: right; margin-top: 4px; }
</style>
