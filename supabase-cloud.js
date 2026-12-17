/* TIF Exam Tracker — optional Supabase cloud mode.
 *
 * The static trial keeps working in local demo mode (localStorage + IndexedDB).
 * When a staff/admin signs in, this script loads shared data from Supabase,
 * mirrors saves back to Postgres, and stores Result Slips in Supabase Storage.
 *
 * Requirements:
 *   - supabase/schema.sql has been run in the Supabase SQL editor
 *   - the signed-in auth user has a profiles.role of admin or staff
 *   - RLS is enabled (the schema does this)
 *
 * Student sign-in is intentionally not enabled in this phase.
 */
(function () {
  'use strict';

  const client = window.tifCreateSupabaseClient ? window.tifCreateSupabaseClient() : null;
  if (!client) return;

  const BUCKET = window.TIF_SUPABASE_BUCKET || 'result-slips';
  const LOCAL_KEY = 'tif-trial-v1';

  let cloudMode = false;
  let profile = null;
  let session = null;
  let last = null;
  let lastSyncError = null;
  let syncTimer = null;
  let syncChain = Promise.resolve();

  const $ = selector => document.querySelector(selector);
  const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const mainNotice = document.querySelector('main > .notice');
  const originalNotice = mainNotice ? mainNotice.textContent : '';
  const sidebarFooter = document.querySelector('aside footer');
  const originalFooter = sidebarFooter ? sidebarFooter.innerHTML : '';

  // ---------- small UI helpers ----------

  function setStatus(text, kind = '') {
    const el = $('#cloud-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'cloud-status' + (kind ? ' ' + kind : '');
    el.title = text;
  }

  function setSignedIn() {
    const signin = $('#cloud-signin');
    const refresh = $('#cloud-refresh');
    const signout = $('#cloud-signout');
    if (signin) signin.hidden = true;
    if (refresh) { refresh.hidden = false; refresh.textContent = 'Refresh cloud'; }
    if (signout) signout.hidden = false;
    if (mainNotice) mainNotice.textContent = 'Cloud workspace · Shared staff/admin data through Supabase. Student sign-in and email delivery are not connected.';
    if (sidebarFooter) sidebarFooter.innerHTML = 'PRIVATE TRIAL<br>CLOUD MODE';
    const email = session?.user?.email || 'signed in';
    const role = profile?.role === 'admin' ? 'Admin' : 'Staff';
    setStatus('Cloud: ' + email + ' · ' + role, 'ok');
  }

  function setSessionWarning(text) {
    const signin = $('#cloud-signin');
    const refresh = $('#cloud-refresh');
    const signout = $('#cloud-signout');
    if (signin) signin.hidden = true;
    if (refresh) { refresh.hidden = false; refresh.textContent = 'Retry'; }
    if (signout) signout.hidden = false;
    if (mainNotice) mainNotice.textContent = originalNotice;
    if (sidebarFooter) sidebarFooter.innerHTML = originalFooter;
    setStatus(text, 'error');
  }

  function setSignedOut() {
    const signin = $('#cloud-signin');
    const refresh = $('#cloud-refresh');
    const signout = $('#cloud-signout');
    if (signin) signin.hidden = false;
    if (refresh) refresh.hidden = true;
    if (signout) signout.hidden = true;
    if (mainNotice) mainNotice.textContent = originalNotice;
    if (sidebarFooter) sidebarFooter.innerHTML = originalFooter;
    setStatus('Local demo', '');
  }

  function injectControls() {
    const header = $('header');
    if (!header || $('#cloud-controls')) return;
    const wrap = document.createElement('div');
    wrap.id = 'cloud-controls';
    wrap.className = 'cloud-controls';
    wrap.innerHTML =
      '<span id="cloud-status" class="cloud-status">Local demo</span>' +
      '<button type="button" class="secondary" id="cloud-signin">Cloud sign in</button>' +
      '<button type="button" class="secondary" id="cloud-refresh" hidden>Refresh cloud</button>' +
      '<button type="button" class="secondary" id="cloud-signout" hidden>Sign out</button>';
    header.append(wrap);
  }

  function ensureAuthDialog() {
    let dialog = $('#cloud-auth');
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'cloud-auth';
    dialog.innerHTML =
      '<form id="cloud-auth-form">' +
        '<h2>Cloud sign in</h2>' +
        '<p class="hint">Use a TIF staff/admin account. Student sign-in is not enabled in this phase. First-time setup: see supabase/README.md.</p>' +
        '<label>Email<input name="email" type="email" autocomplete="email" required></label>' +
        '<label>Password<input name="password" type="password" autocomplete="current-password" required></label>' +
        '<p><button type="submit">Sign in</button> <button type="button" class="secondary" id="cloud-auth-cancel">Cancel</button></p>' +
        '<p id="cloud-auth-message" role="alert"></p>' +
      '</form>';
    document.body.append(dialog);
    dialog.querySelector('#cloud-auth-cancel').onclick = () => dialog.close();
    return dialog;
  }

  function openAuthDialog() {
    const dialog = ensureAuthDialog();
    const message = dialog.querySelector('#cloud-auth-message');
    if (message) message.textContent = '';
    if (!dialog.open) dialog.showModal();
    setTimeout(() => dialog.querySelector('input[name="email"]')?.focus(), 0);
  }

  // ---------- auth ----------

  function friendlyAuthError(err) {
    const text = String((err && err.message) || err || 'Unknown error');
    if (/Invalid login credentials/i.test(text)) return 'Email or password is incorrect.';
    if (/Email not confirmed/i.test(text)) return 'This email is not confirmed. Confirm it by email or ask the admin to auto-confirm the account.';
    if (/Failed to fetch|NetworkError|fetch failed/i.test(text)) return 'Cannot reach Supabase. Check the internet connection and project URL.';
    if (/Could not find the table|schema cache/i.test(text)) return 'Supabase tables are missing. Run supabase/schema.sql in the Supabase SQL editor first.';
    return text;
  }

  async function handleSignIn(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const dialog = $('#cloud-auth');
    const message = $('#cloud-auth-message');
    const submit = form.querySelector('[type="submit"]');
    const data = new FormData(form);
    submit.disabled = true;
    message.textContent = 'Signing in…';
    try {
      const { data: auth, error } = await client.auth.signInWithPassword({
        email: String(data.get('email') || '').trim(),
        password: String(data.get('password') || ''),
      });
      if (error) {
        message.textContent = friendlyAuthError(error);
        return;
      }
      session = auth.session;
      const ok = await enterCloud();
      if (!ok) {
        message.textContent = $('#cloud-status')?.textContent || 'Cloud access is not available for this account.';
        return;
      }
      dialog.close();
    } catch (err) {
      const text = 'Cloud: ' + friendlyAuthError(err);
      setSessionWarning(text);
      message.textContent = text;
    } finally {
      submit.disabled = false;
    }
  }

  async function signOutCloud() {
    const synced = await flush();
    if (!synced && !window.confirm('Cloud save failed. Sign out and discard unsynced changes?')) return;
    setStatus('Cloud: signing out…', 'busy');
    try {
      await client.auth.signOut();
    } catch (err) {
      setStatus('Cloud: sign out failed — ' + friendlyAuthError(err), 'error');
      return;
    }
    cloudMode = false;
    profile = null;
    session = null;
    window.location.reload();
  }

  // ---------- data mapping ----------

  function mapStudent(row) {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      course: row.course,
      examTypes: Array.isArray(row.exam_types) ? row.exam_types : [],
      path: row.path || '',
      aspeqUsername: row.aspeq_username || '',
    };
  }

  function mapRecord(row) {
    return {
      id: row.id,
      student: row.student_id,
      category: row.category,
      subject: row.subject,
      date: row.exam_date,
      attempt: row.attempt,
      result: row.result,
      score: row.score === null || row.score === undefined ? '' : String(row.score),
      status: row.status,
      evidence: row.evidence || '',
      note: row.note || '',
      reviewer: row.reviewer || '',
      documentVerified: !!row.document_verified,
      documentReviewer: row.document_reviewer || '',
      documentReviewedAt: row.document_reviewed_at || '',
      documentChecks: row.document_checks || null,
      studentNote: row.student_note || '',
      resubmittedAt: row.resubmitted_at || '',
      history: Array.isArray(row.history) ? row.history : [],
    };
  }

  function mapNotification(row) {
    return {
      id: row.id,
      student: row.student_id,
      resultId: row.result_id,
      to: row.to_email || '',
      subject: row.subject || '',
      message: row.message || '',
      createdAt: row.created_at,
      read: !!row.is_read,
      emailStatus: row.email_status || '',
    };
  }

  function studentRow(student) {
    return {
      id: student.id,
      name: student.name,
      email: student.email,
      course: student.course,
      exam_types: student.examTypes || [],
      path: student.path || null,
      aspeq_username: student.aspeqUsername || null,
    };
  }

  function recordRow(record) {
    const score = record.score === '' || record.score === null || record.score === undefined ? null : Number(record.score);
    return {
      id: record.id,
      student_id: record.student,
      category: record.category,
      subject: record.subject,
      exam_date: record.date,
      attempt: Number(record.attempt),
      result: record.result,
      score: Number.isFinite(score) ? score : null,
      status: record.status,
      evidence: record.evidence || null,
      note: record.note || null,
      reviewer: record.reviewer || null,
      document_verified: !!record.documentVerified,
      document_reviewer: record.documentReviewer || null,
      document_reviewed_at: record.documentReviewedAt || null,
      document_checks: record.documentChecks || null,
      student_note: record.studentNote || null,
      resubmitted_at: record.resubmittedAt || null,
      history: record.history || [],
    };
  }

  function notificationRow(notification) {
    return {
      id: notification.id,
      student_id: notification.student,
      result_id: notification.resultId === undefined ? null : notification.resultId,
      to_email: notification.to || null,
      subject: notification.subject || null,
      message: notification.message || null,
      email_status: notification.emailStatus || null,
      is_read: !!notification.read,
      created_at: notification.createdAt || new Date().toISOString(),
    };
  }

  // ---------- load / save ----------

  async function fetchAll() {
    const [studentsRes, recordsRes, auditRes, notificationsRes] = await Promise.all([
      client.from('students').select('*').order('name', { ascending: true }),
      client.from('exam_records').select('*').order('exam_date', { ascending: true }).order('id', { ascending: true }),
      client.from('audit_log').select('message').order('id', { ascending: true }),
      client.from('notifications').select('*').order('created_at', { ascending: true }),
    ]);
    const results = [studentsRes, recordsRes, auditRes, notificationsRes];
    for (const result of results) {
      if (result.error) throw new Error(result.error.message);
    }
    return {
      students: studentsRes.data || [],
      records: recordsRes.data || [],
      audit: auditRes.data || [],
      notifications: notificationsRes.data || [],
    };
  }

  function resetLast() {
    last = {
      students: new Map((state.students || []).map(s => [s.id, JSON.stringify(studentRow(s))])),
      records: new Map((state.records || []).map(r => [r.id, JSON.stringify(recordRow(r))])),
      notifications: new Map((state.notifications || []).map(n => [n.id, JSON.stringify(notificationRow(n))])),
      auditLength: (state.audit || []).length,
    };
  }

  function syncRoleOptions() {
    const select = $('#role');
    if (!select) return;
    const hasStudents = Array.isArray(students) && students.length > 0;
    let studentOption = Array.from(select.options).find(option => option.value === 'Student');
    if (!hasStudents && studentOption) {
      studentOption.remove();
      if (select.value === 'Student') {
        select.value = profile && profile.role === 'admin' ? 'Admin' : 'Staff';
      }
    } else if (hasStudents && !studentOption) {
      const option = document.createElement('option');
      option.textContent = 'Student';
      select.append(option);
    }
  }

  function applyRole() {
    const select = $('#role');
    if (!select || !profile) return;
    if (profile.role === 'staff') {
      Array.from(select.options).forEach(option => {
        if (option.value === 'Admin') option.remove();
      });
      select.value = 'Staff';
    } else {
      select.value = 'Admin';
    }
    syncRoleOptions();
    select.dispatchEvent(new Event('change'));
  }

  function applyRemote(data) {
    const remoteStudents = (data.students || []).map(mapStudent);
    const remoteRecords = (data.records || []).map(mapRecord);
    const remoteNotifications = (data.notifications || []).map(mapNotification);

    state = {
      students: remoteStudents,
      records: remoteRecords,
      audit: (data.audit || []).map(row => row.message).filter(Boolean),
      notifications: remoteNotifications,
    };
    students.splice(0, students.length, ...remoteStudents);
    state.students = students;
    if (!remoteStudents.some(student => student.id === previewStudentId)) {
      previewStudentId = remoteStudents[0] ? remoteStudents[0].id : '';
    }
    page = 'overview';
    resetLast();
    syncRoleOptions();
    if (typeof render === 'function') render();
  }

  async function enterCloud() {
    if (!session) {
      const { data, error } = await client.auth.getSession();
      if (error) throw new Error(error.message);
      session = data.session;
    }
    if (!session) {
      setSignedOut();
      return false;
    }

    setStatus('Cloud: checking account…', 'busy');
    const { data: account, error: profileError } = await client
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();

    if (profileError) {
      setSessionWarning('Cloud: cannot read profiles — ' + friendlyAuthError(profileError));
      return false;
    }
    if (!account) {
      setSessionWarning('Cloud: no profile for ' + (session.user.email || 'this account'));
      return false;
    }
    if (account.role !== 'admin' && account.role !== 'staff') {
      setSessionWarning('Cloud: ' + (account.role || 'no role') + ' access is not enabled in this phase');
      return false;
    }

    profile = account;
    setStatus('Cloud: loading data…', 'busy');
    const data = await fetchAll();
    applyRole();
    cloudMode = true;
    try {
      applyRemote(data);
    } catch (err) {
      cloudMode = false;
      throw err;
    }
    setSignedIn();
    if (!data.students.length) setStatus('Cloud: connected · database empty', 'busy');
    return true;
  }

  async function syncState() {
    if (!cloudMode || !last) return;
    const current = state;
    const audit = Array.isArray(current.audit) ? current.audit : [];
    const notifications = Array.isArray(current.notifications) ? current.notifications : [];

    const studentsToSave = (current.students || []).filter(student => {
      const row = studentRow(student);
      return last.students.get(student.id) !== JSON.stringify(row);
    });
    const recordsToSave = (current.records || []).filter(record => {
      const row = recordRow(record);
      return last.records.get(record.id) !== JSON.stringify(row);
    });
    const notificationsToSave = notifications.filter(notification => {
      const row = notificationRow(notification);
      return last.notifications.get(notification.id) !== JSON.stringify(row);
    });
    const auditToSave = audit.slice(last.auditLength).filter(message => typeof message === 'string' && message);

    if (!studentsToSave.length && !recordsToSave.length && !notificationsToSave.length && !auditToSave.length) {
      lastSyncError = null;
      return;
    }

    if (studentsToSave.length) {
      const { error } = await client.from('students').upsert(studentsToSave.map(studentRow), { onConflict: 'id' });
      if (error) throw new Error('students: ' + error.message);
    }
    if (recordsToSave.length) {
      const { error } = await client.from('exam_records').upsert(recordsToSave.map(recordRow), { onConflict: 'id' });
      if (error) throw new Error('exam record: ' + error.message);
    }
    if (auditToSave.length) {
      const { error } = await client.from('audit_log').insert(auditToSave.map(message => ({ message })));
      if (error) throw new Error('audit: ' + error.message);
    }
    if (notificationsToSave.length) {
      const { error } = await client.from('notifications').upsert(notificationsToSave.map(notificationRow), { onConflict: 'id' });
      if (error) throw new Error('notification: ' + error.message);
    }

    (current.students || []).forEach(student => {
      last.students.set(student.id, JSON.stringify(studentRow(student)));
    });
    (current.records || []).forEach(record => {
      last.records.set(record.id, JSON.stringify(recordRow(record)));
    });
    notifications.forEach(notification => {
      last.notifications.set(notification.id, JSON.stringify(notificationRow(notification)));
    });
    last.auditLength = audit.length;
    lastSyncError = null;
    setStatus('Cloud: saved ' + clock(), 'ok');
  }

  function queueSync() {
    syncChain = syncChain
      .then(() => syncState())
      .catch(err => {
        lastSyncError = err;
        setStatus('Cloud: save failed — ' + friendlyAuthError(err), 'error');
      });
    return syncChain;
  }

  async function flush() {
    if (syncTimer) {
      clearTimeout(syncTimer);
      syncTimer = null;
    }
    queueSync();
    await syncChain;
    return !lastSyncError;
  }

  function onLocalSave() {
    if (!cloudMode) return;
    syncRoleOptions();
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncTimer = null;
      queueSync();
    }, 350);
  }

  async function refreshCloud() {
    if (!cloudMode) {
      try {
        const ok = await enterCloud();
        if (ok) setSignedIn();
      } catch (err) {
        setSessionWarning('Cloud: ' + friendlyAuthError(err));
      }
      return;
    }

    const synced = await flush();
    if (!synced) {
      setStatus('Cloud: save failed — refresh cancelled', 'error');
      return;
    }
    setStatus('Cloud: refreshing…', 'busy');
    try {
      const data = await fetchAll();
      applyRemote(data);
      setStatus('Cloud: refreshed ' + clock(), 'ok');
    } catch (err) {
      setStatus('Cloud: refresh failed — ' + friendlyAuthError(err), 'error');
    }
  }

  // ---------- result slip storage ----------

  function slipPath(key) {
    const text = String(key);
    const revision = text.match(/^(.+):revision:(\d+)$/);
    return revision ? 'slips/' + revision[1] + '/revision-' + revision[2] : 'slips/' + text + '/current';
  }

  async function uploadSlip(id, file) {
    if (!cloudMode) return;
    const { error } = await client.storage.from(BUCKET).upload(slipPath(id), file, {
      upsert: true,
      contentType: file.type || 'application/octet-stream',
    });
    if (error) throw new Error('Cloud Result Slip upload failed: ' + error.message);
  }

  async function downloadSlip(id) {
    if (!cloudMode) return undefined;
    const { data, error } = await client.storage.from(BUCKET).download(slipPath(id));
    if (error) {
      const message = String(error.message || '');
      if (/not found|does not exist/i.test(message)) return undefined;
      throw new Error('Cloud Result Slip download failed: ' + message);
    }
    if (!data) return undefined;
    return new File([data], 'result-slip', { type: data.type || 'application/octet-stream' });
  }

  // ---------- wiring ----------

  window.tifCloud = {
    isCloudMode: () => cloudMode,
    currentUserEmail: () => (session && session.user && session.user.email) || '',
    onLocalSave,
    uploadSlip,
    downloadSlip,
    flush,
    refresh: refreshCloud,
    get client() { return client; },
    get profile() { return profile; },
  };

  function bindEvents() {
    const signin = $('#cloud-signin');
    const refresh = $('#cloud-refresh');
    const signout = $('#cloud-signout');
    if (signin) signin.onclick = openAuthDialog;
    if (refresh) refresh.onclick = refreshCloud;
    if (signout) signout.onclick = signOutCloud;
    const dialog = ensureAuthDialog();
    dialog.querySelector('#cloud-auth-form').onsubmit = handleSignIn;
  }

  injectControls();
  bindEvents();

  (async function init() {
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      session = data.session;
      if (session) {
        try {
          await enterCloud();
        } catch (err) {
          setSessionWarning('Cloud: ' + friendlyAuthError(err));
        }
      } else {
        setSignedOut();
      }
    } catch (err) {
      setStatus('Cloud: ' + friendlyAuthError(err), 'error');
      setSignedOut();
    }
  })();
})();
