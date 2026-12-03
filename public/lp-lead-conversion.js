(function (window) {
  const sendTo = 'AW-18371236623/Icu-CMS18_ccEI-mi7hE';
  const keyPrefix = 'yincorp:lp-lead:';
  const memory = new Map();

  function read(key) {
    try {
      return window.sessionStorage.getItem(key) ?? memory.get(key);
    } catch {
      return memory.get(key);
    }
  }

  function write(key, value) {
    memory.set(key, value);
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // The in-memory copy still protects retries on this page.
    }
  }

  function guard(handler) {
    const active = new WeakSet();
    return async function (event) {
      event.preventDefault();
      const form = this;
      if (active.has(form)) return;
      active.add(form);
      try {
        await handler.call(form, event);
      } finally {
        active.delete(form);
      }
    };
  }

  async function operationId(form, payload) {
    const crypto = window.crypto;
    if (!crypto?.subtle || typeof crypto.randomUUID !== 'function') return null;

    const saltKey = keyPrefix + 'salt';
    const salt = read(saltKey) || crypto.randomUUID();
    write(saltKey, salt);
    const fields = [
      salt, (payload.nome || '').trim(), (payload.telefone || '').replace(/\D/g, ''),
      (payload.email || '').trim().toLowerCase(), payload.perfil ?? '', payload.mensagem ?? '',
    ];
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(fields)));
    const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    const key = keyPrefix + window.location.pathname.replace(/\/$/, '') + ':' + form.id;
    const previous = read(key)?.split(':');
    if (previous?.[0] === fingerprint) return previous[1];

    const id = crypto.randomUUID();
    write(key, fingerprint + ':' + id);
    return id;
  }

  async function request(form, payload, url) {
    // This token identifies the operation to the lead API. The conversion uses the row ID it returns.
    const id = await operationId(form, payload).catch(() => null);
    return window.fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { ...payload, lead_event_id: id } : payload),
    });
  }

  function track(data, callback) {
    const id = data?.lead_id;
    if (data?.success !== true || data.supabase !== true || typeof id !== 'string' ||
        !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id) ||
        typeof window.gtag !== 'function') return false;

    const marker = keyPrefix + 'sent:' + id.toLowerCase();
    if (read(marker)) return false;

    try {
      window.gtag('event', 'conversion', {
        send_to: sendTo,
        transaction_id: id,
        ...(callback ? { event_callback: callback, event_timeout: 1500, transport_type: 'beacon' } : {}),
      });
    } catch {
      return false;
    }
    write(marker, '1');
    return true;
  }

  window.YincorpLeadConversion = { guard, request, track };
})(window);
