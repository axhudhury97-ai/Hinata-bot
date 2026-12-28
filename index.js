function normalizeAppState(rawState) {
  const list = Array.isArray(rawState) ? rawState : [];
  const normalized = [];

  for (const cookie of list) {
    if (!cookie || !cookie.name) continue;

    // Cookie-Editor বা FCA-এর সাধারণ key নাম ঠিক রাখা
    const base = {
      key: cookie.key || cookie.name,
      value: cookie.value,
      path: cookie.path || "/",
      hostOnly: false,
    };

    // মূল কুকি: .facebook.com ডোমেইনে
    normalized.push({
      ...base,
      domain: ".facebook.com",
    });

    // messenger.com রিকোয়েস্টের জন্য আলাদা কপি
    normalized.push({
      ...base,
      domain: ".messenger.com",
    });
  }

  return normalized;
}
