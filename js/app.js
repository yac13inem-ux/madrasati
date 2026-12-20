/* ==========================================================================
   مدرستي (Madrasati) - Application State, Routing, Trilingual & Animated Visuals
   ========================================================================== */

(function () {
  window.MADRASATI_GOOGLE_CLIENT_ID = "362645767342-bdqjt6qm6b5ckqk18s3iqrl991p79f26.apps.googleusercontent.com";
  window.MADRASATI_PAYMENT_PHASE = 1;
  const STORAGE_KEY = "madrasati_state_v5";

  const defaultState = {
    lang: "ar",
    role: "student", // student | teacher | admin (demo fallback when guest)
    currentUser: null, // { id, name, email, role, whatsapp, photoUrl }
    csrfToken: null,
    users: [],
    authMode: "register", // register | login
    authMethod: "gmail", // gmail | phone
    gmailOtpSent: false,
    pendingBookingRedirect: null,
    pendingBooking: null, // { teacherId, slotIds, bookingType, savedAt } kept across login
    plan: "free", // free | paid
    monthlyBookingsUsed: 0,
    monthlyBookingLimit: 1,
    receipts: [],
    messages: [],
    commissionBalanceDzd: 0,
    children: JSON.parse(JSON.stringify(window.MADRASATI_DATA.initialChildren)),
    teachers: JSON.parse(JSON.stringify(window.MADRASATI_DATA.teachers)),
    reviews: JSON.parse(JSON.stringify(window.MADRASATI_DATA.reviews)),
    bookings: JSON.parse(JSON.stringify(window.MADRASATI_DATA.initialBookings)),
    disputes: JSON.parse(JSON.stringify(window.MADRASATI_DATA.initialDisputes)),
    verificationAuditLog: [],
    banners: [], adminBanners: [], adminTeacherRequests: [], bannersLoaded: false,
    topSort: "rating",
    dashboardTab: "upcoming",
    filters: {
      query: "",
      subject: "",
      level: "",
      language: "",
      mode: "",
      wilaya: "",
      maxPrice: 2500,
      verifiedOnly: false,
      sort: "rating"
    },
    selectedSlotId: null,
    selectedSlotIds: [],
    selectedBookingType: "individual" // individual | group | trial
  };

  let state = loadState();

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return Object.assign({}, defaultState, JSON.parse(saved));
      }
    } catch (e) {
      console.warn("Could not load saved state", e);
    }
    return JSON.parse(JSON.stringify(defaultState));
  }

  function saveState() {
    try {
      // Persist only non-sensitive UI preferences in localStorage
      const safePrefs = {
        lang: state.lang,
        topSort: state.topSort,
        dashboardTab: state.dashboardTab,
        filters: state.filters
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safePrefs));
    } catch (e) {
      console.warn("Could not save state", e);
    }
  }

  // A booking intent (teacher + chosen slots) survives the login detour,
  // including a page reload on the auth screen, via sessionStorage.
  const PENDING_BOOKING_KEY = "madrasati_pending_booking";
  function savePendingBooking(pending) {
    state.pendingBooking = pending;
    try {
      if (pending) sessionStorage.setItem(PENDING_BOOKING_KEY, JSON.stringify(pending));
      else sessionStorage.removeItem(PENDING_BOOKING_KEY);
    } catch (e) {}
  }
  function loadPendingBooking() {
    if (state.pendingBooking) return state.pendingBooking;
    try {
      const raw = sessionStorage.getItem(PENDING_BOOKING_KEY);
      if (!raw) return null;
      const pending = JSON.parse(raw);
      // Stale intents (over 2 hours) are dropped instead of surprising the user.
      if (!pending || !pending.teacherId || !Array.isArray(pending.slotIds) || Date.now() - (pending.savedAt || 0) > 2 * 60 * 60 * 1000) {
        sessionStorage.removeItem(PENDING_BOOKING_KEY);
        return null;
      }
      state.pendingBooking = pending;
      return pending;
    } catch (e) { return null; }
  }

  function t(key) {
    const dict = window.MADRASATI_I18N[state.lang] || window.MADRASATI_I18N.ar;
    return dict[key] || key;
  }

  const CONTACT_DETAILS = {
    phone: "+213663190391",
    email: "yac1m3ine@gmail.com"
  };

  function contactDetailsHtml() {
    return `
      <address class="contact-details">
        <span><strong>${t("contactPhoneLabel")}:</strong> <a href="tel:${CONTACT_DETAILS.phone}" dir="ltr">${CONTACT_DETAILS.phone}</a></span>
        <span><strong>${t("contactEmailTitle")}:</strong> <a href="mailto:${CONTACT_DETAILS.email}" dir="ltr">${CONTACT_DETAILS.email}</a></span>
        <span><strong>${t("contactAddressLabel")}:</strong> ${t("contactAddressValue")}</span>
      </address>`;
  }

  // Teacher payment/commission terms are private to teachers and admin.
  // Students and guests only ever see student pricing; the public teach
  // recruitment page is the one deliberate exception.
  function canSeeTeacherPaymentDetails() {
    return Boolean(state.currentUser && (state.currentUser.role === "teacher" || state.currentUser.role === "admin"));
  }
  function paymentNoteText() {
    return t(canSeeTeacherPaymentDetails() ? "teacherPaymentPhaseNote" : "paymentPhaseNote");
  }
  // Strip teacher commission / paid-featuring clauses from legal & FAQ text
  // for students and guests; teachers and admin see the full terms.
  function studentSafeTermsText(text) {
    if (canSeeTeacherPaymentDetails()) return text;
    return String(text)
      .replace("، والمنصة تأخذ عمولة 10% من الأستاذ بعد شهره الأول المجاني، وفقط إذا حصل على تلاميذ؛ إن لم يحصل على تلاميذ فلا عمولة", "")
      .replace("، والإبراز المدفوع يُفعَّل لاحقًا ويُعلَّم بوضوح", "")
      .replace("لا تُحتسب الحصة ولا عمولة عليها،", "لا تُحتسب الحصة،")
      .replace("، حمايةً للطرفين وللعمولة", "، حمايةً للطرفين")
      .replace(" ; la plateforme prend une commission de 10 % à l’enseignant après son premier mois gratuit, uniquement s’il obtient des élèves — sans élèves, aucune commission", "")
      .replace(", mise en avant payante activée plus tard et clairement signalée", "")
      .replace("aucune commission n'est due ; ", "")
      .replace(", pour protéger les deux parties et la commission", ", pour protéger les deux parties")
      .replace("; the platform takes a 10% commission from the teacher after the teacher’s free first month, only if the teacher gets students — no students, no commission", "")
      .replace(", and paid featuring will be enabled later and clearly labelled", "")
      .replace("and no commission is due; ", "")
      .replace(", protecting both parties and the commission", ", protecting both parties");
  }
  function isTeacherPaymentFaqItem([q]) {
    return /كم تأخذ المنصة|combien prend la plateforme|how much does the platform take/i.test(q);
  }

  // Strict XSS escaping for any user-provided text rendered into HTML
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeImgSrc(url) {
    if (!url || typeof url !== "string") return "";
    if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) return url;
    // Google account pictures are the only remote profile photos we render.
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      if (parsed.protocol === "https:" && !parsed.username && !parsed.password &&
          (host === "googleusercontent.com" || host.endsWith(".googleusercontent.com"))) {
        return escapeHtml(parsed.href);
      }
    } catch (e) {}
    return "";
  }

  function safeMeetHref(url) {
    if (!url || typeof url !== "string") return "";
    return /^https:\/\/(meet\.jit\.si|meet\.google\.com)\/[A-Za-z0-9_-]+$/.test(url) ? url : "";
  }

  async function apiFetch(url, options = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (state.csrfToken) {
      headers["X-CSRF-Token"] = state.csrfToken;
    }
    const res = await fetch(url, Object.assign({}, options, { headers, credentials: "same-origin" }));
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  async function syncFromServer() {
    try {
      const { ok, data } = await apiFetch("/api/bootstrap");
      if (!ok) { state.bannersLoaded = true; renderAdBanner(); return; }
      state.csrfToken = data.csrfToken || null;
      if (data.user) {
        state.currentUser = data.user;
        state.role = data.user.role;
        state.plan = data.user.plan;
        state.monthlyBookingsUsed = data.user.monthlyBookingsUsed;
        state.monthlyBookingLimit = data.user.monthlyBookingLimit;
        if (Array.isArray(data.user.children) && data.user.children.length) {
          state.children = data.user.children;
        }
      } else {
        // No server session = signed out; never keep a locally invented role.
        state.currentUser = null;
        state.plan = "free";
      }
      if (Array.isArray(data.customTeachers)) {
        const baseTeachers = JSON.parse(JSON.stringify(window.MADRASATI_DATA.teachers));
        const registered = data.customTeachers.map((teacher) => {
          const wilaya = (window.MADRASATI_DATA.wilayas || []).find((w) => w.code === Number(teacher.wilayaCode));
          return wilaya ? { ...teacher, wilaya: { ar: wilaya.ar, fr: wilaya.fr, en: wilaya.en } } : teacher;
        });
        state.teachers = [...registered, ...baseTeachers.filter((teacher) => !registered.some((x) => x.id === teacher.id))];
      }
      if (Array.isArray(data.bookings) && data.user) {
        state.bookings = data.bookings.map((b) => ({
          id: b.id,
          teacherId: b.teacher_id,
          studentName: b.student_label,
          subjectId: b.subject_id,
          slotId: b.slot_id,
          status: b.status,
          sessionType: b.session_type,
          slotDate: b.slot_date,
          commissionDzd: b.commission_dzd,
          reviewRating: b.review_rating,
          complaintStatus: b.complaint_status,
          priceDzd: b.price_dzd,
          bookingFeeDzd: b.booking_fee_dzd,
          meetLink: b.meet_link,
          classMode: b.class_mode || "individual",
          teacherWhatsapp: b.teacher_whatsapp || ""
        }));
      }
      if (data.user && data.user.role === "admin") {
        state.disputes = Array.isArray(data.disputes) ? data.disputes : [];
        state.ownerStats = data.ownerStats || null;
      }
      if (Array.isArray(data.reviews) && data.reviews.length) {
        const live = data.reviews.map((r) => ({ id: r.id, teacherId: r.teacher_id, authorName: r.student_label, authorType: "student", rating: r.review_rating, comment: r.review_comment }));
        state.reviews = [...live, ...state.reviews.filter((r) => !live.some((x) => x.id === r.id))];
      }
      state.receipts = Array.isArray(data.receipts) ? data.receipts : [];
      state.banners=Array.isArray(data.banners)?data.banners:[]; state.adminBanners=Array.isArray(data.adminBanners)?data.adminBanners:[]; state.adminTeacherRequests=Array.isArray(data.adminTeacherRequests)?data.adminTeacherRequests:[]; state.bannersLoaded=true;
      state.messages = Array.isArray(data.messages) ? data.messages : [];
      state.commissionBalanceDzd = Number(data.commissionBalanceDzd || 0);
      if (data.verificationOverrides && typeof data.verificationOverrides === "object") {
        Object.entries(data.verificationOverrides).forEach(([tid, status]) => {
          const tr = state.teachers.find((x) => x.id === tid);
          if (tr) tr.verified = status;
        });
      }
      render();
    } catch (e) {
      state.bannersLoaded = true;
      renderAdBanner();
      console.warn("Offline/static mode", e);
    }
  }

  // Localize any string or { ar, fr, en } object
  function l(val) {
    if (val == null) return "";
    if (typeof val === "string") return val;
    return val[state.lang] || val.ar || "";
  }

  function getSubject(id) {
    return window.MADRASATI_DATA.subjects.find((s) => s.id === id) || { symbol: "•", ar: id, fr: id, en: id };
  }

  function getLevel(id) {
    return window.MADRASATI_DATA.levels.find((lItem) => lItem.id === id) || { ar: id, fr: id, en: id };
  }

  function findTeacher(id) {
    return id ? state.teachers.find((tr) => tr.id === id) || null : null;
  }
  function getTeacher(id) {
    return findTeacher(id) || state.teachers[0];
  }
  // Honest stats: only written reviews actually present are counted/shown.
  // Seed ratingAvg/reviewCount/bookingsCount are never presented as facts.
  function teacherReviewStats(teacher) {
    const written = (state.reviews || []).filter((r) => r.teacherId === teacher.id);
    const count = written.length;
    const avg = count ? written.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / count : null;
    return { count, avg };
  }
  const ICON_PATHS = {
    check: '<path d="M4 12.5 9.5 18 20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    receipt: '<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 12h6"/>',
    bolt: '<path d="M13 2 5 13h5l-1 9 8-11h-5z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/>'
  };
  function icon(name, cls = "ui-icon") {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;
  }
  function starsHtml(n) {
    return `<span class="stars" role="img" aria-label="${n}/5">${icon("star", "ui-icon star-icon").repeat(Math.max(0, Math.min(5, Number(n) || 0)))}</span>`;
  }
  function teacherRatingText(teacher) {
    const { count, avg } = teacherReviewStats(teacher);
    return count ? `${icon("star", "ui-icon star-icon")} ${avg.toFixed(1)} (${count})` : `${icon("star", "ui-icon star-icon")} ${t("noReviewsYet")}`;
  }

  function teacherWilayaCode(teacher) {
    if (teacher.wilayaCode) return Number(teacher.wilayaCode);
    const names = typeof teacher.wilaya === "string" ? [teacher.wilaya] : [teacher.wilaya?.ar, teacher.wilaya?.fr, teacher.wilaya?.en];
    const found = (window.MADRASATI_DATA.wilayas || []).find((w) => names.includes(w.ar) || names.includes(w.fr) || names.includes(w.en));
    return found ? found.code : null;
  }

  function getSlotLabel(teacher, slotId) {
    const found = (teacher.slots || []).find((s) => s.id === slotId);
    return found ? l(found) : slotId;
  }

  // Slots are weekly ("Saturday 17:00"); resolve the next concrete date so
  // the user sees an exact date before login, not just a weekday.
  function nextSlotDate(teacher, slotId) {
    const slot = (teacher.slots || []).find((s) => s.id === slotId);
    const label = slot ? String(slot.en || slot.ar || "") : "";
    const days = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
    const m = label.toLowerCase().match(/(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\s+(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(m[2]), Number(m[3]));
    let add = (days[m[1]] - now.getDay() + 7) % 7;
    if (add === 0 && date <= now) add = 7;
    date.setDate(date.getDate() + add);
    return date;
  }
  function isoLocalDate(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }
  function formatSlotDate(date) {
    if (!date) return "";
    const locale = state.lang === "ar" ? "ar-DZ" : state.lang === "fr" ? "fr-FR" : "en-GB";
    try {
      return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date)
        + " — " + String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
    } catch (e) { return date.toISOString().slice(0, 10); }
  }

  function getStudentLabel(booking) {
    if (booking.studentName) return l(booking.studentName);
    const child = state.children[booking.studentIndex ?? 0] || state.children[0];
    return l(child);
  }

  function formatWaLink(rawPhone, text) {
    if (!rawPhone) return "";
    let digits = String(rawPhone).replace(/\D/g, "");
    if (digits.startsWith("0")) digits = "213" + digits.slice(1);
    else if (!digits.startsWith("213")) digits = "213" + digits;
    return `https://wa.me/${digits}` + (text ? `?text=${encodeURIComponent(text)}` : "");
  }
  // Free wa.me share/notification links (no paid WhatsApp API): the user
  // picks the recipient in WhatsApp and sends the prefilled message.
  function waShareLink(text) {
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }
  function bookingWaText(b, teacher) {
    return t("waReminderText")
      .replace("{subject}", getSubject(b.subjectId)[state.lang])
      .replace("{teacher}", l(teacher.name))
      .replace("{slot}", b.slotDate || getSlotLabel(teacher, b.slotId));
  }

  function teacherPricing(teacher) {
    const individual = Number(teacher.priceDzd) || 1200;
    return {
      individual,
      group: Number(teacher.groupPriceDzd) || Math.round(individual * 0.6 / 50) * 50,
      groupEnabled: teacher.groupEnabled !== false,
      groupMax: Math.max(2, Math.min(30, Number(teacher.groupMax) || 8))
    };
  }
  // One booking-type choice everywhere (teacher page summary, login detour
  // and confirmation modal): individual, group, or a single trial lesson.
  function normalizeBookingType(teacher, type) {
    const pricing = teacherPricing(teacher);
    if (type === "group" && pricing.groupEnabled) return "group";
    if (type === "trial" && teacher.trialAvailable) return "trial";
    return "individual";
  }
  function bookingTypeUnitPrice(teacher, type) {
    const pricing = teacherPricing(teacher);
    return type === "trial" ? 0 : type === "group" ? pricing.group : pricing.individual;
  }
  function bookingTypeLabel(type) {
    return type === "trial" ? t("trialSession") : type === "group" ? t("groupClass") : t("individualClass");
  }
  function bookingTypeMinutes(teacher, type) {
    if (type !== "trial") return 60;
    const m = String(teacher.trialLabel?.en || "").match(/(\d+)\s*min/);
    return m ? Number(m[1]) : 20;
  }
  // Weekly slots are shown by their next concrete date/time, earliest first,
  // never in raw catalogue order.
  function sortedTeacherSlots(teacher) {
    return [...(teacher.slots || [])].sort((a, b) => {
      const da = nextSlotDate(teacher, a.id);
      const db = nextSlotDate(teacher, b.id);
      if (da && db) return da - db;
      if (da) return -1;
      if (db) return 1;
      return String(a.en || a.ar || "").localeCompare(String(b.en || b.ar || ""));
    });
  }
  function sortSlotIds(teacher, slotIds) {
    const order = new Map(sortedTeacherSlots(teacher).map((slot, i) => [slot.id, i]));
    return [...slotIds].sort((a, b) => (order.get(a) ?? 999) - (order.get(b) ?? 999));
  }
  function messagesHtml(b) {
    if (!["paid", "completed"].includes(b.status)) return `<p class="section-desc" style="font-size:0.84rem;">${icon("lock")} ${t("messagingLockedNote")}</p>`;
    const msgs = (state.messages || []).filter((m) => m.booking_id === b.id);
    return `<div style="margin-top:10px; border-top:1px solid var(--border); padding-top:10px;">
      <strong>${t("messagesTitle")}</strong>
      <div style="display:grid; gap:6px; margin:8px 0;">${msgs.map((m) => `<div class="surface-card" style="padding:8px 10px; ${m.sender_user_id === state.currentUser?.id ? "margin-inline-start:24px;" : "margin-inline-end:24px;"}">${escapeHtml(m.body)}</div>`).join("")}</div>
      <div style="display:flex; gap:8px;"><input class="form-control" id="msg-${escapeHtml(b.id)}" placeholder="${t("messagePlaceholder")}" maxlength="1000" /><button type="button" class="btn btn-primary btn-sm" data-send-msg="${escapeHtml(b.id)}">${t("sendMessageBtn")}</button></div>
    </div>`;
  }

  const ID_CARD_SVG = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16a3 3 0 0 1 5 0"/><line x1="14" y1="10" x2="18" y2="10"/><line x1="14" y1="14" x2="18" y2="14"/></svg>`;

  // Decode an image file in the browser, honouring EXIF orientation so
  // phone photos are not uploaded sideways. Falls back gracefully on
  // browsers without createImageBitmap options support.
  async function decodeImageFile(file) {
    if (window.createImageBitmap) {
      try {
        return await window.createImageBitmap(file, { imageOrientation: "from-image" });
      } catch (e) {
        try {
          return await window.createImageBitmap(file);
        } catch (e2) { /* fall through to <img> decoding */ }
      }
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = url;
      });
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function drawCoverToCanvas(source, outW, outH) {
    const srcW = source.width || source.naturalWidth;
    const srcH = source.height || source.naturalHeight;
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    // JPEG has no transparency: paint white first so PNG/WebP logos or
    // cut-outs do not turn black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const scale = Math.max(outW / srcW, outH / srcH);
    const w = srcW * scale;
    const h = srcH * scale;
    ctx.drawImage(source, (outW - w) / 2, (outH - h) / 2, w, h);
    return canvas;
  }

  function compressImageFile(file, cb, maxW = 160, maxH = 160) {
    if (!file) return;
    decodeImageFile(file)
      .then((source) => {
        const canvas = drawCoverToCanvas(source, maxW, maxH);
        if (source.close) source.close();
        cb(canvas.toDataURL("image/jpeg", 0.78));
      })
      .catch(() => { /* unreadable image: keep previous behaviour, no callback */ });
  }

  // Profile photos are displayed at 68px at most, so 256x256 is already
  // retina-sharp. Compressing in the browser before upload turns a multi-MB
  // phone photo into a few dozen KB, which makes saving fast even on a
  // weak connection. Never upscales a small picture.
  const PROFILE_PHOTO_SIZE = 256;
  const PROFILE_PHOTO_MAX_INPUT_BYTES = 20 * 1024 * 1024;
  const PROFILE_PHOTO_MAX_OUTPUT_CHARS = 90 * 1024; // data-URL length budget

  function formatFileSize(bytes) {
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
  }

  function compressProfilePhoto(file, cb, onError) {
    const fail = (reason) => { if (onError) onError(reason); };
    if (!file) return;
    const looksLikeImage = /^image\//.test(file.type || "") ||
      /\.(jpe?g|png|webp|heic|heif|gif|bmp|avif)$/i.test(file.name || "");
    if (!looksLikeImage) return fail("invalid");
    if (file.size > PROFILE_PHOTO_MAX_INPUT_BYTES) return fail("tooLarge");

    decodeImageFile(file)
      .then((source) => {
        const srcW = source.width || source.naturalWidth;
        const srcH = source.height || source.naturalHeight;
        if (!srcW || !srcH) throw new Error("empty image");
        let size = Math.min(PROFILE_PHOTO_SIZE, srcW, srcH);
        let dataUrl = "";
        // Lower quality first, then dimensions, until the result fits the
        // budget; a 256px avatar normally fits on the first pass.
        while (size >= 96) {
          const canvas = drawCoverToCanvas(source, size, size);
          for (const quality of [0.82, 0.72, 0.62, 0.52]) {
            dataUrl = canvas.toDataURL("image/jpeg", quality);
            if (dataUrl.length <= PROFILE_PHOTO_MAX_OUTPUT_CHARS) break;
          }
          if (dataUrl.length <= PROFILE_PHOTO_MAX_OUTPUT_CHARS) break;
          size = Math.round(size * 0.75);
        }
        if (source.close) source.close();
        cb(dataUrl, {
          originalBytes: file.size,
          compressedBytes: Math.round((dataUrl.length * 3) / 4),
          width: size,
          height: size
        });
      })
      .catch(() => fail("invalid"));
  }

  function profilePhotoErrorToast(reason) {
    showToast(t(reason === "tooLarge" ? "photoTooLargeMsg" : "photoInvalidMsg"));
  }

  function profilePhotoCompressedNote(meta) {
    return meta && meta.originalBytes > meta.compressedBytes
      ? ` (${formatFileSize(meta.originalBytes)} → ${formatFileSize(meta.compressedBytes)})`
      : "";
  }

  // On-device automated National ID check (privacy-first: stores only SHA-256 fingerprint, never raw ID image)
  function verifyIdCardLocally(file, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = async () => {
        const ratio = img.width / (img.height || 1);
        const isGoodSize = img.width >= 260 && img.height >= 160;
        const isCardRatio = ratio >= 1.15 && ratio <= 2.15;

        const canvas = document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 40;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, 64, 40);
        const pixels = ctx.getImageData(0, 0, 64, 40).data;
        let sum = 0;
        let sumSq = 0;
        const count = pixels.length / 4;
        for (let i = 0; i < pixels.length; i += 4) {
          const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
          sum += lum;
          sumSq += lum * lum;
        }
        const mean = sum / count;
        const variance = sumSq / count - mean * mean;
        const isClear = variance > 120 && mean > 25 && mean < 240;

        if (!isGoodSize || !isCardRatio || !isClear) {
          cb({ passed: false });
          return;
        }

        let shortHash = "sha256-" + Date.now().toString(16);
        try {
          if (window.crypto && window.crypto.subtle) {
            const buf = new TextEncoder().encode(ev.target.result.slice(0, 8192));
            const digest = await window.crypto.subtle.digest("SHA-256", buf);
            const hex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
            shortHash = "SHA256:" + hex.slice(0, 14).toUpperCase();
          }
        } catch (e) {}

        cb({ passed: true, hash: shortHash });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Animated SVG scene tailored to each Algerian curriculum subject
  function getSubjectAnimSvg(subjectId) {
    const svgs = {
      math: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="anim-float" d="M26 9H11l7 9-7 9h15"/><circle class="anim-pulse" cx="27" cy="24" r="2.5"/></svg>`,
      physics: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8"><g class="anim-spin"><ellipse cx="18" cy="18" rx="12" ry="5" transform="rotate(30 18 18)"/><ellipse cx="18" cy="18" rx="12" ry="5" transform="rotate(-30 18 18)"/><ellipse cx="18" cy="18" rx="12" ry="5" transform="rotate(90 18 18)"/></g><circle class="anim-pulse" cx="18" cy="18" r="2.6" fill="currentColor"/></svg>`,
      svt: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-float"><path d="M12 7c0 6 12 6 12 11s-12 5-12 11"/><path d="M24 7c0 6-12 6-12 11s12 5 12 11"/><line x1="13" y1="12" x2="23" y2="12"/><line x1="13" y1="24" x2="23" y2="24"/></g></svg>`,
      arabic: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="anim-float" d="M26 8c-7 2-12 8-13 16l-4 4 4-1c8-1 14-6 16-13l-3-6z"/><path d="M9 28h18"/></svg>`,
      french: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-float"><path d="M8 10h9a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H8V10z"/><path d="M28 10h-9a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h10V10z"/></g></svg>`,
      english: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle class="anim-pulse" cx="18" cy="18" r="10"/><ellipse cx="18" cy="18" rx="4.5" ry="10"/><line x1="8" y1="18" x2="28" y2="18"/></svg>`,
      islamic: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="anim-float" d="M22 9a9 9 0 1 0 5 15.5A7.5 7.5 0 0 1 22 9z"/><circle class="anim-pulse" cx="25" cy="12" r="1.8" fill="currentColor"/></svg>`,
      history: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="18" r="10"/><polygon class="anim-spin" points="18,11 21,18 18,25 15,18" fill="currentColor" opacity="0.7"/></svg>`,
      civic: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-float"><line x1="18" y1="8" x2="18" y2="27"/><line x1="10" y1="13" x2="26" y2="13"/><path d="M8 20l2-7 2 7a2 2 0 0 1-4 0z"/><path d="M24 20l2-7 2 7a2 2 0 0 1-4 0z"/></g></svg>`,
      philosophy: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="anim-pulse" d="M18 8a7 7 0 0 0-4 12.8V24h8v-3.2A7 7 0 0 0 18 8z"/><line x1="15" y1="27" x2="21" y2="27"/></svg>`,
      tamazight: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-float"><line x1="18" y1="8" x2="18" y2="28"/><path d="M11 11c4 3 4 11 0 14"/><path d="M25 11c-4 3-4 11 0 14"/><line x1="13" y1="18" x2="23" y2="18"/></g></svg>`,
      spanish: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="anim-float" d="M8 10h20v12H15l-5 4v-4H8z"/><circle class="anim-pulse" cx="14" cy="16" r="1.2" fill="currentColor"/><circle class="anim-pulse" cx="18" cy="16" r="1.2" fill="currentColor"/><circle class="anim-pulse" cx="22" cy="16" r="1.2" fill="currentColor"/></svg>`,
      german: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-float"><rect x="9" y="9" width="18" height="18" rx="4"/><path d="M14 15h8M14 20h6"/></g></svg>`,
      italian: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-float"><path d="M10 25V12l8-3 8 3v13l-8 3-8-3z"/><line x1="18" y1="9" x2="18" y2="28"/></g></svg>`,
      accounting: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-float"><rect x="10" y="7" width="16" height="22" rx="3"/><line x1="14" y1="12" x2="22" y2="12"/><circle cx="14" cy="18" r="1" fill="currentColor"/><circle cx="18" cy="18" r="1" fill="currentColor"/><circle cx="22" cy="18" r="1" fill="currentColor"/><circle cx="14" cy="23" r="1" fill="currentColor"/><circle cx="18" cy="23" r="1" fill="currentColor"/><circle cx="22" cy="23" r="1" fill="currentColor"/></g></svg>`,
      economics: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline class="anim-float" points="8,24 14,18 19,21 28,11"/><polyline class="anim-pulse" points="23,11 28,11 28,16"/></svg>`,
      law: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-float"><path d="M12 10h12v16H12z"/><line x1="15" y1="15" x2="21" y2="15"/><line x1="15" y1="19" x2="21" y2="19"/></g></svg>`,
      tech: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2"><g class="anim-spin"><circle cx="18" cy="18" r="5"/><path d="M18 7v3M18 26v3M7 18h3M26 18h3M10.2 10.2l2.1 2.1M23.7 23.7l2.1 2.1M25.8 10.2l-2.1 2.1M12.3 23.7l-2.1 2.1"/></g></svg>`,
      cs: `<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><g class="anim-pulse"><polyline points="14,13 9,18 14,23"/><polyline points="22,13 27,18 22,23"/><line x1="20" y1="11" x2="16" y2="25"/></g></svg>`
    };
    return svgs[subjectId] || svgs.math;
  }

  // Stylized pupils/students learning remotely (inline SVG illustration,
  // no real photos of children, no external assets). Faceless figures with
  // floating science/subject symbols; CSS animates them gently.
  function getStudentsSceneSvg() {
    return `<svg class="students-scene" viewBox="0 0 320 170" role="img" aria-label="${t("studentsSceneCaption")}" fill="none">
      <circle class="scene-orbit" cx="160" cy="86" r="74" stroke="var(--border)" stroke-width="1.5" stroke-dasharray="4 7"/>
      <g class="scene-float scene-float-a" stroke="var(--blue-primary)" stroke-width="2" stroke-linecap="round">
        <ellipse cx="52" cy="38" rx="17" ry="7" transform="rotate(28 52 38)"/>
        <ellipse cx="52" cy="38" rx="17" ry="7" transform="rotate(-28 52 38)"/>
        <circle cx="52" cy="38" r="3.2" fill="var(--blue-primary)" stroke="none"/>
      </g>
      <g class="scene-float scene-float-b" stroke="var(--primary)" stroke-width="2.2" stroke-linecap="round">
        <path d="M262 30h-14l7 9-7 9h14"/><circle cx="266" cy="52" r="3"/>
      </g>
      <g class="scene-float scene-float-c" stroke="#B9770E" stroke-width="2" stroke-linecap="round">
        <path d="M286 84h-11a3 3 0 0 0-3 3v15a2 2 0 0 1 2-2h12V84z"/>
        <path d="M250 84h11a3 3 0 0 1 3 3v15a2 2 0 0 0-2-2h-12V84z"/>
      </g>
      <text class="scene-symbol scene-float-b" x="30" y="104" font-size="17" fill="var(--primary)">π</text>
      <text class="scene-symbol scene-float-a" x="282" y="140" font-size="15" fill="var(--blue-primary)">√x</text>
      <text class="scene-symbol scene-float-c" x="140" y="26" font-size="14" fill="#B9770E">E=mc²</text>
      <!-- pupil with book -->
      <g class="scene-bob">
        <circle cx="96" cy="86" r="15" fill="#F2C49B"/>
        <path d="M81 84a15 15 0 0 1 30 0l-2-9a15 11 0 0 0-26 0z" fill="#3B2F2F"/>
        <path d="M74 132c2-18 10-27 22-27s20 9 22 27z" fill="var(--primary)"/>
        <path d="M78 122h16a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H78z" fill="#FFFFFF" stroke="var(--border)"/>
        <path d="M114 122H98a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h17z" fill="#FFFFFF" stroke="var(--border)"/>
      </g>
      <!-- student with laptop -->
      <g class="scene-bob scene-bob-delay">
        <circle cx="224" cy="80" r="16" fill="#C68642"/>
        <path d="M208 78a16 16 0 0 1 32 0l-1-8a16 12 0 0 0-30 0z" fill="#1F2937"/>
        <path d="M200 132c2-20 11-30 24-30s22 10 24 30z" fill="var(--blue-primary)"/>
        <rect x="202" y="116" width="44" height="28" rx="3" fill="#E8EEF4" stroke="var(--blue-primary)" stroke-width="2"/>
        <path class="scene-pulse-line" d="M210 130h8l3-6 4 10 3-4h10" stroke="var(--primary)" stroke-width="2" stroke-linecap="round"/>
        <rect x="196" y="144" width="56" height="5" rx="2.5" fill="var(--blue-primary)"/>
      </g>
      <!-- small pupil raising hand -->
      <g class="scene-bob">
        <circle cx="160" cy="104" r="12" fill="#FFDBAC"/>
        <path d="M148 102a12 12 0 0 1 24 0l-2-7a12 9 0 0 0-20 0z" fill="#5B3A29"/>
        <path d="M142 140c2-15 8-22 18-22s16 7 18 22z" fill="#B9770E"/>
        <path class="scene-wave" d="M176 122l12-16" stroke="#B9770E" stroke-width="6" stroke-linecap="round"/>
      </g>
      <line x1="40" y1="152" x2="280" y2="152" stroke="var(--border)" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }

  function getWeightedScore(teacher) {
    const m = 10;
    const C = 4.3;
    const stats = teacherReviewStats(teacher);
    const v = stats.count;
    const R = stats.avg || 0;
    return (v / (v + m)) * R + (m / (v + m)) * C;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3400);
  }

  function applyLanguage() {
    const dict = window.MADRASATI_I18N[state.lang] || window.MADRASATI_I18N.ar;
    document.documentElement.lang = state.lang;
    document.documentElement.dir = dict.dir;
    document.title = dict.pageTitle;
    document.getElementById("brand-title").textContent = dict.brandName;
    const brandLink = document.querySelector(".site-header .brand-logo");
    if (brandLink) brandLink.setAttribute("aria-label", dict.brandName);

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === state.lang);
    });

    renderNav();
    renderFooter();
  }

  function getRoute() {
    const hash = window.location.hash || "#/";
    const [path, queryStr] = hash.slice(1).split("?");
    const params = new URLSearchParams(queryStr || "");
    return { path: path || "/", params };
  }

  function navigate(hash) {
    window.location.hash = hash;
  }

  // Localized file picker: the native <input type="file"> button text
  // ("Choose File / No file chosen") follows the browser language, not the
  // site language, so render our own translated button + file name.
  function fileInputHtml(id, extraAttrs = "") {
    return `<label class="file-input-custom">
      <input type="file" class="file-input-native" id="${id}" accept="image/*" ${extraAttrs} />
      <span class="btn btn-soft btn-sm file-input-btn">${t("chooseFileBtn")}</span>
      <span class="file-input-name">${t("noFileChosen")}</span>
    </label>`;
  }

  function renderNav() {
    const { path } = getRoute();
    const nav = document.getElementById("main-nav");
    const links = [
      { href: "#/", key: "navHome", match: "/" },
      { href: "#/search", key: "navSearch", match: "/search" },
      { href: "#/exams", key: "navExams", match: "/exams" },
      { href: "#/pricing", key: "navPricing", match: "/pricing" },
      { href: "#/resources", key: "navResources", match: "/resources" },
      { href: "#/teach", key: "navTeach", match: "/teach" },
      { href: "#/dashboard", key: "navDashboard", match: "/dashboard" },
      { href: "#/about", key: "navAbout", match: "/about" }
    ];
    const navHtml = links
      .map(
        (lItem) =>
          `<a href="${lItem.href}" class="nav-link ${path === lItem.match ? "active" : ""}">${t(lItem.key)}</a>`
      )
      .join("");

    const authHtml = state.currentUser
      ? `<span class="badge badge-verified" style="margin-inline:4px; gap:6px;">
           ${safeImgSrc(state.currentUser.photoUrl) ? `<img src="${safeImgSrc(state.currentUser.photoUrl)}" alt="" style="width:22px; height:22px; border-radius:50%; object-fit:cover;" />` : ""}
           <span>${escapeHtml(state.currentUser.name)} — ${t(state.currentUser.role === "teacher" ? "roleTeacher" : state.currentUser.role === "admin" ? "roleAdmin" : "roleStudentParent")}</span>
         </span>
         <button type="button" class="btn btn-ghost btn-sm" id="nav-logout-btn">${t("logoutBtn")}</button>`
      : `<a href="#/auth" class="btn btn-primary btn-sm ${path === "/auth" ? "active" : ""}">${t("navAuth")}</a>`;

    nav.innerHTML = navHtml + authHtml;

    const logoutBtn = document.getElementById("nav-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await apiFetch("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
        state.currentUser = null;
        state.csrfToken = null;
        saveState();
        render();
        navigate("#/");
      });
    }
  }

  function renderFooter() {
    const footer = document.getElementById("site-footer");
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="brand-logo" style="margin-bottom:10px;">
              <img src="assets/logo.png" alt="${t("brandName")}" class="brand-logo-img" style="width:36px; height:36px;" />
              <span>${t("brandName")}</span>
            </div>
            <p class="section-desc">${t("footerAbout")}</p>
            ${contactDetailsHtml()}
          </div>
          <div>
            <h4>${t("footerLinksTitle")}</h4>
            <ul class="footer-links">
              <li><a href="#/">${t("navHome")}</a></li>
              <li><a href="#/search">${t("navSearch")}</a></li>
              <li><a href="/cours">BAC / BEM</a></li>
              <li><a href="#/pricing">${t("navPricing")}</a></li>
              <li><a href="#/resources">${t("navResources")}</a></li>
              <li><a href="#/teach">${t("navTeach")}</a></li>
              <li><a href="#/dashboard">${t("navDashboard")}</a></li>
            </ul>
          </div>
          <div>
            <h4>${t("footerLegalTitle")}</h4>
            <ul class="footer-links">
              <li><a href="#/privacy">${t("footerPrivacy")}</a></li>
              <li><a href="#/terms">${t("footerTerms")}</a></li>
              <li><a href="#/refund-policy">${t("footerRefund")}</a></li>
              <li><a href="#/faq">${t("footerFaq")}</a></li>
              <li><a href="#/about">${t("footerContact")}</a></li>
            </ul>
          </div>
          <div>
            <h4>${t("navPricing")}</h4>
            <p class="section-desc">${paymentNoteText()}</p>
          </div>
        </div>
        <div class="footer-bottom">
          <span>${t("copyright")}</span>
          <span>Edahabia • CIB • Jitsi Meet</span>
        </div>
      </div>
    `;
  }

  function renderVerifiedBadge(status) {
    if (status === "verified") {
      return `<span class="badge badge-verified" title="${escapeHtml(t("verifiedTooltip"))}">${t("verifiedBadge")}</span>`;
    }
    if (status === "pending") return `<span class="badge badge-warning">${t("pendingBadge")}</span>`;
    if (status === "rejected") return `<span class="badge badge-danger">${t("rejectedBadge")}</span>`;
    return "";
  }

  function renderTeacherCard(teacher) {
    const primarySubj = teacher.subjects[0] || "math";
    const subjTags = teacher.subjects
      .map((sid) => {
        const s = getSubject(sid);
        return `<span class="badge badge-neutral"><strong>${s.symbol}</strong> ${s[state.lang]}</span>`;
      })
      .join("");
    const levelTags = teacher.levels
      .map((lid) => `<span class="badge badge-neutral">${getLevel(lid)[state.lang]}</span>`)
      .join("");

    return `
      <article class="notebook-card teacher-card">
        <div>
          <div class="teacher-head">
            <div class="subject-anim-box" aria-hidden="true">
              ${safeImgSrc(teacher.photoUrl) ? `<img src="${safeImgSrc(teacher.photoUrl)}" alt="${escapeHtml(l(teacher.name))}" class="user-avatar-img" />` : getSubjectAnimSvg(primarySubj)}
            </div>
            <div style="flex:1; min-width:0;">
              <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:center;">
                <h3 class="teacher-name">${escapeHtml(l(teacher.name))}</h3>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${teacher.sponsored ? `<span class="badge badge-gold">${t("sponsoredBadgeLabel")}</span>` : ""}
                  ${renderVerifiedBadge(teacher.verified)}
                </div>
              </div>
              <div class="teacher-meta">
                <span>${teacherRatingText(teacher)}</span>
                <span>•</span>
                <span>${escapeHtml(l(teacher.wilaya))}</span>
              </div>
            </div>
          </div>

          <p class="teacher-bio" style="margin-top:12px;">${escapeHtml(l(teacher.bio))}</p>

          <div class="teacher-tags" style="margin-top:12px;">
            ${subjTags}
            ${levelTags}
            ${teacher.trialAvailable ? `<span class="badge badge-gold">${t("trialBadge")}</span>` : ""}
          </div>
        </div>

        <div class="teacher-footer">
          <div>
            <span class="price-tag">${teacher.priceDzd.toLocaleString()}</span>
            <span class="price-unit">${t("perHour")}</span>
          </div>
          <a href="#/teacher?id=${teacher.id}" class="btn btn-soft btn-sm">${t("viewAndBook")}</a>
        </div>
      </article>
    `;
  }

  /* ========================================================================
     PAGE: HOME
     ======================================================================== */
  function renderHome() {
    const subjectsOpts = window.MADRASATI_DATA.subjects
      .map((s) => `<option value="${s.id}">${s.symbol} — ${s[state.lang]}</option>`)
      .join("");
    const levelsOpts = window.MADRASATI_DATA.levels
      .map((lv) => `<option value="${lv.id}">${lv[state.lang]}</option>`)
      .join("");

    const sortedTeachers = [...state.teachers].sort((a, b) => {
      if (state.topSort === "reviews") return teacherReviewStats(b).count - teacherReviewStats(a).count || getWeightedScore(b) - getWeightedScore(a);
      if (state.topSort === "newest") return b.createdAt.localeCompare(a.createdAt);
      return getWeightedScore(b) - getWeightedScore(a);
    });


    const app = document.getElementById("app");
    app.innerHTML = `
      <!-- Hero -->
      <section class="hero">
        <div class="container hero-grid">
          <div>
            <h1 class="hero-title">${t("heroTitle")}</h1>
            <p class="hero-subtitle">${t("heroSubtitle")}</p>

            <form class="hero-search-box" id="hero-search-form">
              <select class="form-control" id="hero-subject" aria-label="${t("searchSubjectPlaceholder")}">
                <option value="">${t("searchSubjectPlaceholder")}</option>
                ${subjectsOpts}
              </select>
              <select class="form-control" id="hero-level" aria-label="${t("searchLevelPlaceholder")}">
                <option value="">${t("searchLevelPlaceholder")}</option>
                ${levelsOpts}
              </select>
              <button type="submit" class="btn btn-primary">${t("searchBtn")}</button>
            </form>

            <p class="hero-teacher-link"><a href="#/teach">${t("ctaJoinTeacher")}</a></p>
          </div>

          <div class="hero-visual-card">
            <figure class="students-scene-wrap">
              ${getStudentsSceneSvg()}
              <figcaption>${t("studentsSceneCaption")}</figcaption>
            </figure>
            <div class="commute-compare">
              <div class="compare-item">
                <span class="subject-symbol compare-icon compare-icon-old">${icon("x")}</span>
                <div>
                  <strong>${t("commuteOldTitle")}</strong>
                  <p class="section-desc compare-desc">${t("commuteOldDesc")}</p>
                </div>
              </div>
              <div class="compare-item highlight">
                <span class="subject-symbol compare-icon compare-icon-new">${icon("check")}</span>
                <div>
                  <strong>${t("commuteNewTitle")}</strong>
                  <p class="section-desc compare-desc">${t("commuteNewDesc")}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Levels -->
      <section class="section section-paper">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-title">${t("levelsTitle")}</h2>
              <p class="section-desc">${t("levelsDesc")}</p>
            </div>
          </div>
          <div class="levels-editorial">
            ${window.MADRASATI_DATA.levels
              .map(
                (lvl) => `
              <div class="level-card" data-level="${lvl.id}" tabindex="0" role="button">
                <h3 class="level-name">${lvl[state.lang]}</h3>
                <p class="section-desc level-grades">${lvl.grades[state.lang]}</p>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </section>

      <!-- Subjects -->
      <section class="section section-subjects">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-title">${t("subjectsTitle")}</h2>
              <p class="section-desc">${t("subjectsDesc")}</p>
            </div>
          </div>
          <div class="subjects-grid">
            ${window.MADRASATI_DATA.subjects
              .map(
                (sub) => `
              <div class="subject-card" data-subject="${sub.id}" tabindex="0" role="button">
                <span class="subject-anim-box">${getSubjectAnimSvg(sub.id)}</span>
                <strong>${sub[state.lang]}</strong>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </section>

      <!-- Top Rated Teachers -->
      <section class="section section-teachers">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-title">${t("topRatedTitle")}</h2>
              <p class="section-desc">${t("topRatedDesc")}</p>
            </div>
            <div class="sort-actions">
              <button class="btn btn-sm ${state.topSort === "rating" ? "btn-primary" : "btn-secondary"}" data-sort="rating">${t("sortTopRated")}</button>
              <button class="btn btn-sm ${state.topSort === "reviews" ? "btn-primary" : "btn-secondary"}" data-sort="reviews">${t("sortReviews")}</button>
              <button class="btn btn-sm ${state.topSort === "newest" ? "btn-primary" : "btn-secondary"}" data-sort="newest">${t("sortNewest")}</button>
            </div>
          </div>
          <div class="teachers-editorial">
            ${sortedTeachers.slice(0, 3).map(renderTeacherCard).join("")}
          </div>
        </div>
      </section>

      <section class="section section-dark"><div class="container"><div class="grid-2">
        <div class="surface-card"><h2 class="section-title">${t("examsTitle")}</h2><p class="section-desc">${t("examsDesc")}</p><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-primary btn-sm" href="#/exams?exam=bac">${t("examBac")}</a><a class="btn btn-soft btn-sm" href="#/exams?exam=bem">${t("examBem")}</a></div></div>
        <div class="surface-card"><h2 class="section-title">${t("guardianTitle")}</h2><p class="section-desc">${t("guardianDesc")}</p></div>
      </div></div></section>
      <!-- Reviews -->
      <section class="section section-paper">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-title">${t("reviewsTitle")}</h2>
              <p class="section-desc">${t("reviewsDesc")}</p>
            </div>
          </div>
          <div class="reviews-editorial">
            ${state.reviews
              .map(
                (rev) => `
              <div class="review-card">
                <div class="review-head">
                  <strong>${escapeHtml(l(rev.authorName))}</strong>
                  <span class="badge ${rev.authorType === "parent" ? "badge-gold" : "badge-verified"}">
                    ${rev.authorType === "parent" ? t("roleParent") : t("roleStudent")}
                  </span>
                </div>
                <div class="review-stars">${starsHtml(rev.rating)}</div>
                <p class="review-comment">"${escapeHtml(l(rev.comment))}"</p>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      </section>

      <!-- How It Works -->
      <section class="section">
        <div class="container">
          <div class="ruled-callout">
            <h2 class="section-title how-title">${t("howItWorksTitle")}</h2>
            <div class="steps-timeline">
              <div>
                <h3>${t("step1Title")}</h3>
                <p class="section-desc">${t("step1Desc")}</p>
              </div>
              <div>
                <h3>${t("step2Title")}</h3>
                <p class="section-desc">${t("step2Desc")}</p>
              </div>
              <div>
                <h3>${t("step3Title")}</h3>
                <p class="section-desc">${t("step3Desc")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    document.getElementById("hero-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      state.filters = Object.assign(defaultFilters(), { subject: document.getElementById("hero-subject").value, level: document.getElementById("hero-level").value });
      saveState();
      navigate(searchHash(state.filters));
    });

    app.querySelectorAll("[data-level]").forEach((el) => {
      el.addEventListener("click", () => {
        state.filters = Object.assign(defaultFilters(), { level: el.dataset.level });
        saveState();
        navigate(searchHash(state.filters));
      });
    });

    app.querySelectorAll("[data-subject]").forEach((el) => {
      el.addEventListener("click", () => {
        state.filters = Object.assign(defaultFilters(), { subject: el.dataset.subject });
        saveState();
        navigate(searchHash(state.filters));
      });
    });

    app.querySelectorAll("[data-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.topSort = btn.dataset.sort;
        saveState();
        renderHome();
      });
    });
  }

  /* ========================================================================
     PAGE: SEARCH
     ======================================================================== */
  function renderExams() {
    const { params } = getRoute();
    const exam = params.get("exam") === "bem" ? "middle" : "bac";
    const bemSubjects = ["math","physics","svt","arabic","french","english","islamic","history","civic","tamazight"];
    const examSubjects = exam === "middle" ? window.MADRASATI_DATA.subjects.filter((sub) => bemSubjects.includes(sub.id)) : window.MADRASATI_DATA.subjects;
    const app = document.getElementById("app");
    app.innerHTML = `<section class="section"><div class="container">
      <div class="section-header"><h1 class="section-title">${t("examsTitle")}</h1><p class="section-desc">${t("examsDesc")}</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px"><a class="btn ${exam === "bac" ? "btn-primary" : "btn-soft"} btn-sm" href="#/exams?exam=bac">${t("examBac")}</a><a class="btn ${exam === "middle" ? "btn-primary" : "btn-soft"} btn-sm" href="#/exams?exam=bem">${t("examBem")}</a></div>
      <div class="surface-card" style="margin-bottom:18px"><label class="form-label" for="exam-wilaya">${t("filterWilaya")}</label>
      <select class="form-control" id="exam-wilaya"><option value="">${t("allOption")}</option>${window.MADRASATI_DATA.wilayas.map((w) => `<option value="${w.code}">${w.code} — ${escapeHtml(w[state.lang] || w.ar)}</option>`).join("")}</select></div>
      <p style="margin-bottom:18px"><a class="btn btn-soft btn-sm" href="#/resources">${t("navResources")} — BAC / BEM</a></p>
      <div class="subjects-grid">${examSubjects.map((sub) => `<a class="surface-card exam-subject-link" data-subject="${sub.id}" href="#/search?level=${exam}&subject=${sub.id}" style="text-decoration:none"><strong>${escapeHtml(sub.symbol)} ${escapeHtml(sub[state.lang])}</strong><div class="section-desc">${t("browseTeachers")} — ${exam === "bac" ? "BAC" : "BEM"}</div><div class="section-desc"><span class="badge badge-neutral" data-teacher-count="${sub.id}"></span></div></a>`).join("")}</div>
    </div></section>`;
    const updateExamCounts = (wilaya) => {
      app.querySelectorAll("[data-teacher-count]").forEach((el) => {
        const count = state.teachers.filter((teacher) =>
          teacher.subjects.includes(el.dataset.teacherCount)
          && teacher.levels.includes(exam)
          && (!wilaya || teacherWilayaCode(teacher) === Number(wilaya))).length;
        el.textContent = `${count} ${t("resultsCount")}`;
      });
    };
    updateExamCounts("");
    document.getElementById("exam-wilaya").addEventListener("change", (e) => {
      const wilaya = e.target.value;
      app.querySelectorAll(".exam-subject-link").forEach((a) => { a.href = `#/search?level=${exam}&subject=${a.dataset.subject}${wilaya ? `&wilaya=${wilaya}` : ""}`; });
      updateExamCounts(wilaya);
    });
  }

  const SEARCH_SORTS = ["rating", "reviews", "priceAsc", "priceDesc"];
  function defaultFilters() {
    return { query: "", subject: "", level: "", language: "", mode: "", wilaya: "", maxPrice: 2500, verifiedOnly: false, sort: "rating" };
  }
  function normalizeFilters(raw) {
    const f = Object.assign(defaultFilters(), raw || {});
    const subjectIds = window.MADRASATI_DATA.subjects.map((x) => x.id);
    const levelIds = window.MADRASATI_DATA.levels.map((x) => x.id);
    f.query = String(f.query || "").trim().slice(0, 80);
    f.subject = subjectIds.includes(f.subject) ? f.subject : "";
    f.level = levelIds.includes(f.level) ? f.level : "";
    f.language = ["ar", "fr", "en"].includes(f.language) ? f.language : "";
    f.mode = ["remote", "in_person"].includes(f.mode) ? f.mode : "";
    f.wilaya = Number.isInteger(Number(f.wilaya)) && Number(f.wilaya) >= 1 && Number(f.wilaya) <= 58 ? String(Number(f.wilaya)) : "";
    f.maxPrice = Math.max(600, Math.min(2500, Number(f.maxPrice) || 2500));
    f.verifiedOnly = f.verifiedOnly === true || f.verifiedOnly === "1";
    f.sort = SEARCH_SORTS.includes(f.sort) ? f.sort : "rating";
    return f;
  }
  function searchHash(raw) {
    const f = normalizeFilters(raw);
    const q = new URLSearchParams();
    if (f.query) q.set("q", f.query);
    if (f.subject) q.set("subject", f.subject);
    if (f.level) q.set("level", f.level);
    if (f.language) q.set("lang", f.language);
    if (f.mode) q.set("mode", f.mode);
    if (f.wilaya) q.set("wilaya", f.wilaya);
    if (f.maxPrice !== 2500) q.set("maxPrice", String(f.maxPrice));
    if (f.verifiedOnly) q.set("verified", "1");
    if (f.sort !== "rating") q.set("sort", f.sort);
    const qs = q.toString();
    return "#/search" + (qs ? "?" + qs : "");
  }
  function filtersFromParams(params) {
    // URL is the source of truth on /search: a plain #/search resets stale
    // filters instead of resurrecting them from state/localStorage.
    return normalizeFilters({
      query: params.get("q") || "", subject: params.get("subject") || "",
      level: params.get("level") || "", language: params.get("lang") || "",
      mode: params.get("mode") || "", wilaya: params.get("wilaya") || "",
      maxPrice: params.get("maxPrice") || 2500,
      verifiedOnly: params.get("verified") === "1", sort: params.get("sort") || "rating"
    });
  }
  function normalizeName(str) {
    return String(str || "").toLowerCase().normalize("NFD")
      .replace(/[\u064B-\u065F\u0670]/g, "").replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/[\u0300-\u036f]/g, "").trim();
  }
  function teacherMatchesName(teacher, query) {
    if (!query) return true;
    const names = typeof teacher.name === "string" ? [teacher.name] : [teacher.name?.ar, teacher.name?.fr, teacher.name?.en];
    const hay = normalizeName(names.filter(Boolean).join(" "));
    return normalizeName(query).split(/\s+/).every((word) => hay.includes(word));
  }
  function sortTeachers(list, sort) {
    const byRating = (a, b) => getWeightedScore(b) - getWeightedScore(a) || teacherReviewStats(b).count - teacherReviewStats(a).count;
    return [...list].sort((a, b) =>
      sort === "priceAsc" ? (a.priceDzd || 0) - (b.priceDzd || 0) || byRating(a, b)
      : sort === "priceDesc" ? (b.priceDzd || 0) - (a.priceDzd || 0) || byRating(a, b)
      : sort === "reviews" ? teacherReviewStats(b).count - teacherReviewStats(a).count || byRating(a, b)
      : byRating(a, b));
  }

  function renderSearch() {
    const { params } = getRoute();
    state.filters = filtersFromParams(params);
    const f = state.filters;
    const filtered = sortTeachers(state.teachers.filter((teacher) => {
      if (!teacherMatchesName(teacher, f.query)) return false;
      if (f.subject && !teacher.subjects.includes(f.subject)) return false;
      if (f.level && !teacher.levels.includes(f.level)) return false;
      if (f.language && !teacher.languages.includes(f.language)) return false;
      if (f.mode && !teacher.mode.includes(f.mode)) return false;
      if (f.wilaya && teacherWilayaCode(teacher) !== Number(f.wilaya)) return false;
      if (f.maxPrice && teacher.priceDzd > Number(f.maxPrice)) return false;
      if (f.verifiedOnly && teacher.verified !== "verified") return false;
      return true;
    }), f.sort);
    // Empty state still helps: nearest alternatives (same subject or level),
    // otherwise top-rated teachers.
    const suggested = filtered.length ? [] : sortTeachers(
      state.teachers.filter((teacher) =>
        (f.subject && teacher.subjects.includes(f.subject)) || (f.level && teacher.levels.includes(f.level))),
      "rating").slice(0, 3);
    const suggestions = suggested.length ? suggested : sortTeachers(state.teachers, "rating").slice(0, 3);

    const app = document.getElementById("app");
    app.innerHTML = `
      <section class="section">
        <div class="container search-layout">
          <aside class="surface-card filter-panel">
            <h2 style="margin-top:0; font-size:1.2rem;">${t("filterTitle")}</h2>
            <form id="search-filters-form">
            <div class="form-group">
              <label class="form-label" for="f-query">${t("filterName")}</label>
              <input type="search" class="form-control" id="f-query" value="${escapeHtml(f.query)}" placeholder="${t("filterNamePlaceholder")}" autocomplete="off" maxlength="80" />
              <button type="submit" class="btn btn-primary btn-sm" style="width:100%; margin-top:8px;">${t("navSearch")}</button>
            </div>
            <div class="form-group">
              <label class="form-label" for="f-subject">${t("filterSubject")}</label>
              <select class="form-control" id="f-subject">
                <option value="">${t("allOption")}</option>
                ${window.MADRASATI_DATA.subjects.map((s) => `<option value="${s.id}" ${f.subject === s.id ? "selected" : ""}>${s.symbol} ${s[state.lang]}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="f-level">${t("filterLevel")}</label>
              <select class="form-control" id="f-level">
                <option value="">${t("allOption")}</option>
                ${window.MADRASATI_DATA.levels.map((lv) => `<option value="${lv.id}" ${f.level === lv.id ? "selected" : ""}>${lv[state.lang]}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="f-lang">${t("filterLang")}</label>
              <select class="form-control" id="f-lang">
                <option value="">${t("allOption")}</option>
                <option value="ar" ${f.language === "ar" ? "selected" : ""}>${t("langAr")}</option>
                <option value="fr" ${f.language === "fr" ? "selected" : ""}>${t("langFr")}</option>
                <option value="en" ${f.language === "en" ? "selected" : ""}>${t("langEn")}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="f-mode">${t("filterMode")}</label>
              <select class="form-control" id="f-mode">
                <option value="">${t("allOption")}</option>
                <option value="remote" ${f.mode === "remote" ? "selected" : ""}>${t("modeRemote")}</option>
                <option value="in_person" ${f.mode === "in_person" ? "selected" : ""}>${t("modeInPerson")}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="f-wilaya">${t("filterWilaya")}</label>
              <select class="form-control" id="f-wilaya">
                <option value="">${t("allOption")}</option>
                ${(window.MADRASATI_DATA.wilayas || []).map((w) => `<option value="${w.code}" ${Number(f.wilaya) === w.code ? "selected" : ""}>${w.code} — ${escapeHtml(w[state.lang] || w.ar)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="f-price">${t("filterMaxPrice")}: <strong>${f.maxPrice}</strong></label>
              <input type="range" id="f-price" min="600" max="2500" step="100" value="${f.maxPrice}" aria-valuetext="${f.maxPrice} ${t("currency")}" />
            </div>
            <div class="form-group" style="flex-direction:row; align-items:center; gap:8px;">
              <input type="checkbox" id="f-verified" ${f.verifiedOnly ? "checked" : ""} style="width:20px; height:20px;" />
              <label for="f-verified" class="form-label" style="margin:0;">${t("filterVerifiedOnly")}</label>
            </div>
            <button type="button" class="btn btn-secondary" id="f-reset" style="width:100%;">${t("filterReset")}</button>
            </form>
          </aside>

          <div>
            <div class="search-results-head">
              <h1 class="section-title" style="margin:0;" aria-live="polite">${filtered.length} ${t("resultsCount")}</h1>
              <div class="form-group search-sort">
                <label class="form-label" for="f-sort">${t("sortLabel")}</label>
                <select class="form-control" id="f-sort">
                  <option value="rating" ${f.sort === "rating" ? "selected" : ""}>${t("sortRating")}</option>
                  <option value="reviews" ${f.sort === "reviews" ? "selected" : ""}>${t("sortReviews")}</option>
                  <option value="priceAsc" ${f.sort === "priceAsc" ? "selected" : ""}>${t("sortPriceAsc")}</option>
                  <option value="priceDesc" ${f.sort === "priceDesc" ? "selected" : ""}>${t("sortPriceDesc")}</option>
                </select>
              </div>
            </div>
            ${filtered.length === 0 ? `
              <div class="surface-card empty-search">
                <h2 style="margin-top:0;">${t("noResults")}</h2>
                <p class="section-desc">${t("emptyHint")}</p>
                <button type="button" class="btn btn-soft btn-sm" id="empty-reset">${t("filterReset")}</button>
                <form id="teacher-request-form" class="teacher-request-form" novalidate>
                  <h3>${t("requestTeacherTitle")}</h3>
                  <p class="section-desc">${t("requestTeacherDesc")}</p>
                  <div class="grid-2" style="gap:10px;">
                    <div class="form-group"><label class="form-label" for="req-email">${t("requestEmailLabel")}</label>
                      <input type="email" dir="ltr" autocomplete="email" class="form-control" id="req-email" required /></div>
                    <div class="form-group"><label class="form-label" for="req-subject">${t("filterSubject")}</label>
                      <select class="form-control" id="req-subject"><option value="">${t("allOption")}</option>
                      ${window.MADRASATI_DATA.subjects.map((s) => `<option value="${s.id}" ${f.subject === s.id ? "selected" : ""}>${s.symbol} ${s[state.lang]}</option>`).join("")}</select></div>
                    <div class="form-group"><label class="form-label" for="req-level">${t("filterLevel")}</label>
                      <select class="form-control" id="req-level"><option value="">${t("allOption")}</option>
                      ${window.MADRASATI_DATA.levels.map((lv) => `<option value="${lv.id}" ${f.level === lv.id ? "selected" : ""}>${lv[state.lang]}</option>`).join("")}</select></div>
                    <div class="form-group"><label class="form-label" for="req-wilaya">${t("filterWilaya")}</label>
                      <select class="form-control" id="req-wilaya"><option value="">${t("allOption")}</option>
                      ${(window.MADRASATI_DATA.wilayas || []).map((w) => `<option value="${w.code}" ${Number(f.wilaya) === w.code ? "selected" : ""}>${w.code} — ${escapeHtml(w[state.lang] || w.ar)}</option>`).join("")}</select></div>
                  </div>
                  <div class="form-group"><label class="form-label" for="req-note">${t("requestNoteLabel")}</label>
                    <textarea class="form-control" id="req-note" rows="2" maxlength="500"></textarea></div>
                  <div class="sr-only" aria-hidden="true"><label>Website<input type="text" id="req-website" tabindex="-1" autocomplete="off" /></label></div>
                  <label style="display:flex;gap:8px;align-items:flex-start;"><input type="checkbox" id="req-consent" required style="width:20px;height:20px;" /> ${t("requestConsentLabel")}</label>
                  <button type="submit" class="btn btn-primary btn-sm" style="width:fit-content;">${t("requestSubmitBtn")}</button>
                  <p class="section-desc" id="req-status" role="status" aria-live="polite"></p>
                </form>
              </div>
              <h2 class="section-title" style="font-size:1.25rem;">${t("suggestedTeachers")}</h2>
              <div class="grid-2">${suggestions.map(renderTeacherCard).join("")}</div>`
              : `<div class="grid-2">${filtered.map(renderTeacherCard).join("")}</div>`}
          </div>
        </div>
      </section>
    `;

    const readFilters = () => normalizeFilters({
      query: document.getElementById("f-query").value,
      subject: document.getElementById("f-subject").value,
      level: document.getElementById("f-level").value,
      language: document.getElementById("f-lang").value,
      mode: document.getElementById("f-mode").value,
      wilaya: document.getElementById("f-wilaya").value,
      maxPrice: Number(document.getElementById("f-price").value),
      verifiedOnly: document.getElementById("f-verified").checked,
      sort: document.getElementById("f-sort").value
    });
    const applyFilters = (push = true, keepFocus = false) => {
      state.filters = readFilters();
      saveState();
      const hash = searchHash(state.filters);
      // pushState updates the shareable URL without firing hashchange (which
      // would scroll to top); Back then restores previous filters via hashchange.
      if (window.location.hash !== hash) {
        if (push) history.pushState(null, "", hash); else history.replaceState(null, "", hash);
      }
      const pos = keepFocus ? document.getElementById("f-query").selectionStart : null;
      renderSearch();
      renderAdBanner();
      if (keepFocus) {
        const input = document.getElementById("f-query");
        input.focus();
        try { input.setSelectionRange(pos, pos); } catch (e) {}
      }
    };
    document.getElementById("search-filters-form").addEventListener("submit", (e) => { e.preventDefault(); applyFilters(); });
    ["f-subject", "f-level", "f-lang", "f-mode", "f-wilaya", "f-price", "f-verified", "f-sort"].forEach((id) => {
      document.getElementById(id).addEventListener("change", () => applyFilters());
    });
    let queryTimer = null;
    const onQueryInput = () => {
      clearTimeout(queryTimer);
      queryTimer = setTimeout(() => applyFilters(false, true), 150);
    };
    document.getElementById("f-query").addEventListener("input", onQueryInput);
    document.getElementById("f-query").addEventListener("search", onQueryInput);
    const resetFilters = () => {
      state.filters = defaultFilters();
      saveState();
      if (window.location.hash !== "#/search") history.pushState(null, "", "#/search");
      renderSearch();
      renderAdBanner();
    };
    document.getElementById("f-reset").addEventListener("click", resetFilters);
    const emptyReset = document.getElementById("empty-reset");
    if (emptyReset) emptyReset.addEventListener("click", resetFilters);
    const requestForm = document.getElementById("teacher-request-form");
    if (requestForm) requestForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = document.getElementById("req-status");
      const email = document.getElementById("req-email").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !document.getElementById("req-consent").checked) {
        status.textContent = t("requestFailedMsg"); return;
      }
      const btn = requestForm.querySelector("button[type=submit]");
      btn.disabled = true;
      try {
        const { ok } = await apiFetch("/api/bootstrap", { method: "POST", body: JSON.stringify({
          action: "teacher_request", email,
          subject: document.getElementById("req-subject").value,
          level: document.getElementById("req-level").value,
          wilaya: document.getElementById("req-wilaya").value,
          note: document.getElementById("req-note").value,
          consent: true, website: document.getElementById("req-website").value
        })});
        status.textContent = ok ? t("requestSentMsg") : t("requestFailedMsg");
        if (ok) requestForm.reset();
      } catch (err) { status.textContent = t("requestFailedMsg"); }
      btn.disabled = false;
    });
  }

  /* ========================================================================
     PAGE: TEACHER PROFILE & BOOKING
     ======================================================================== */
  function renderTeacherProfile(id) {
    const teacher = findTeacher(id);
    if (!teacher) { renderNotFound(); return; }
    const primarySubj = teacher.subjects[0] || "math";
    const teacherReviews = state.reviews.filter((r) => r.teacherId === teacher.id);
    // One count everywhere: the headline total and the reviews heading agree,
    // even when only some reviews are written out below.
    const displayReviewCount = teacherReviews.length;
    const certs = l(teacher.certificates) || [];
    state.selectedSlotId = null;
    state.selectedSlotIds = [];
    state.selectedBookingType = "individual";
    // Restore a booking intent saved before the login detour.
    const pending = loadPendingBooking();
    let restoredPending = false;
    if (pending && pending.teacherId === teacher.id) {
      state.selectedBookingType = normalizeBookingType(teacher, pending.bookingType);
      state.selectedSlotIds = sortSlotIds(teacher, pending.slotIds.filter((sid) =>
        (teacher.slots || []).some((s) => s.id === sid)
        && !state.bookings.some((b) => b.teacherId === teacher.id && b.slotId === sid && b.status !== "cancelled")));
      if (state.selectedBookingType === "trial") state.selectedSlotIds = state.selectedSlotIds.slice(0, 1);
      state.selectedSlotId = state.selectedSlotIds[0] || null;
      restoredPending = state.selectedSlotIds.length > 0;
      if (!restoredPending) savePendingBooking(null);
    }

    const app = document.getElementById("app");
    app.innerHTML = `
      <section class="section">
        <div class="container">
          <a href="#/search" class="btn btn-ghost btn-sm" style="margin-bottom:16px;">← ${t("backToSearch")}</a>

          <div class="teacher-profile-grid">
            <div class="notebook-card">
              <div class="teacher-head">
                <div class="subject-anim-box" style="width:68px; height:68px;" aria-hidden="true">
                  ${safeImgSrc(teacher.photoUrl) ? `<img src="${safeImgSrc(teacher.photoUrl)}" alt="${escapeHtml(l(teacher.name))}" class="user-avatar-img" />` : getSubjectAnimSvg(primarySubj)}
                </div>
                <div>
                  <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                    <h1 style="margin:0; font-size:1.5rem;">${l(teacher.name)}</h1>
                    ${renderVerifiedBadge(teacher.verified)}
                  </div>
                  <div class="teacher-meta" style="margin-top:6px;">
                    <span>${teacherRatingText(teacher)}</span>
                    <span>•</span>
                    <span>${l(teacher.wilaya)}</span>
                    <span>•</span>
                    <span>${teacher.languages.map((lng) => t("lang" + lng.charAt(0).toUpperCase() + lng.slice(1))).join(" / ")}</span>
                  </div>
                </div>
              </div>

              <p style="margin:18px 0; font-size:1.02rem;">${escapeHtml(l(teacher.bio))}</p>

              <div class="teacher-tags" style="margin-bottom:20px;">
                ${teacher.subjects.map((sid) => { const s = getSubject(sid); return `<span class="badge badge-neutral"><strong>${escapeHtml(s.symbol)}</strong> ${escapeHtml(s[state.lang])}</span>`; }).join("")}
                ${teacher.levels.map((lid) => `<span class="badge badge-neutral">${escapeHtml(getLevel(lid)[state.lang])}</span>`).join("")}
              </div>

              <h3 style="margin-bottom:8px;">${t("certificatesTitle")}</h3>
              <ul style="margin:0 0 22px; padding-inline-start:20px; color:var(--text-secondary);">
                ${certs.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
              </ul>

              <h3 style="margin-bottom:10px;">${t("reviewsTitle")} (${displayReviewCount})</h3>

              ${
                teacherReviews.length === 0
                  ? `<p class="section-desc">—</p>`
                  : teacherReviews
                      .map(
                        (r) => `
                  <div class="surface-card" style="margin-bottom:12px; padding:16px;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <strong>${escapeHtml(l(r.authorName))}</strong>
                      <span class="badge ${r.authorType === "parent" ? "badge-gold" : "badge-verified"}">
                        ${r.authorType === "parent" ? t("roleParent") : t("roleStudent")}
                      </span>
                    </div>
                    <div class="review-stars review-stars-tight">${starsHtml(r.rating)}</div>
                    <p style="margin:0;">${escapeHtml(l(r.comment))}</p>
                    ${r.teacherReply ? `<p style="margin:8px 0 0; font-size:0.9rem; color:var(--primary-hover);"><strong>${escapeHtml(l(teacher.name))}:</strong> ${escapeHtml(l(r.teacherReply))}</p>` : ""}
                  </div>
                `
                      )
                      .join("")
              }
            </div>

            <div class="surface-card">
              <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
                <span class="price-tag" style="font-size:1.4rem;">${teacher.priceDzd.toLocaleString()} <span class="price-unit">${t("perHour")} • ${t("individualClass")}</span></span>
                ${teacherPricing(teacher).groupEnabled ? `<span class="badge badge-gold">${t("groupClass")}: ${teacherPricing(teacher).group.toLocaleString()} ${t("currency")} ${t("perStudent")} (≤${teacherPricing(teacher).groupMax})</span>` : ""}
                ${teacher.trialAvailable ? `<span class="badge badge-gold">${l(teacher.trialLabel)}</span>` : ""}
              </div>

              <div class="form-group">
                <label class="form-label" for="booking-type-select">${t("bookingTypeLabel")}</label>
                <select class="form-control" id="booking-type-select">
                  <option value="individual" ${state.selectedBookingType === "individual" ? "selected" : ""}>${t("individualClass")} — ${teacherPricing(teacher).individual.toLocaleString()} ${t("currency")} / 60 ${t("minutesLabel")}</option>
                  ${teacherPricing(teacher).groupEnabled ? `<option value="group" ${state.selectedBookingType === "group" ? "selected" : ""}>${t("groupClass")} — ${teacherPricing(teacher).group.toLocaleString()} ${t("currency")} ${t("perStudent")} (≤${teacherPricing(teacher).groupMax}) / 60 ${t("minutesLabel")}</option>` : ""}
                  ${teacher.trialAvailable ? `<option value="trial" ${state.selectedBookingType === "trial" ? "selected" : ""}>${t("trialSession")} — ${escapeHtml(l(teacher.trialLabel))} (0 ${t("currency")})</option>` : ""}
                </select>
                <p class="section-desc" id="booking-type-hint" style="font-size:0.84rem; margin:6px 0 0;">${state.selectedBookingType === "trial" ? t("trialOnceNote") : t("multiSlotHint")}</p>
              </div>

              <h3 style="margin:0 0 8px; font-size:1.05rem;">${t("availabilityTitle")}</h3>
              <button type="button" class="btn btn-soft btn-sm" id="auto-pick-slot-btn" style="width:100%; margin-bottom:12px;">${icon("bolt")} ${t("autoPickSlotBtn")}</button>
              <div class="slot-grid" id="slot-grid" style="margin-bottom:18px;">
                ${sortedTeacherSlots(teacher)
                  .map((slot) => {
                    const isTaken = state.bookings.some(
                      (b) => b.teacherId === teacher.id && b.slotId === slot.id && b.status !== "cancelled"
                    );
                    const isSelected = state.selectedSlotIds.includes(slot.id);
                    const slotDate = nextSlotDate(teacher, slot.id);
                    const dateLabel = slotDate ? formatSlotDate(slotDate) : l(slot);
                    return `<button type="button" class="slot-btn${isSelected ? " selected" : ""}" aria-pressed="${isSelected ? "true" : "false"}" data-slot-id="${slot.id}" ${isTaken ? "disabled style='opacity:0.55; cursor:not-allowed;'" : ""}><span>${escapeHtml(l(slot))}</span><small class="slot-date">${escapeHtml(dateLabel)}</small>${isTaken ? ` (${t("slotBookedLabel")})` : ""}</button>`;
                  })
                  .join("")}
              </div>

              <div class="surface-card" id="booking-summary" style="padding:14px; margin-bottom:14px;" aria-live="polite"></div>
              <button type="button" class="btn btn-primary" id="open-booking-btn" style="width:100%;">${t("bookNow")}</button>
              <p class="section-desc" style="font-size:0.84rem; margin-top:12px;">${paymentNoteText()}</p>
            </div>
          </div>
        </div>
      </section>
    `;

    const updateBookBtnLabel = () => {
      const bookBtn = document.getElementById("open-booking-btn");
      if (!bookBtn) return;
      bookBtn.textContent = state.selectedSlotIds.length > 1
        ? `${t("selectedSlotsCount")} (${state.selectedSlotIds.length})`
        : t("bookNow");
      // Date, duration and total are visible before any login wall.
      const summary = document.getElementById("booking-summary");
      if (!summary) return;
      if (!state.selectedSlotIds.length) {
        summary.innerHTML = `<strong>${t("bookingSummaryTitle")}</strong><p class="section-desc" style="margin:6px 0 0;">${t("bookingSummaryHint")}</p>`;
        return;
      }
      const type = normalizeBookingType(teacher, state.selectedBookingType);
      state.selectedBookingType = type;
      const lines = sortSlotIds(teacher, state.selectedSlotIds).map((sid) => {
        const date = nextSlotDate(teacher, sid);
        return `<div style="display:flex; justify-content:space-between; gap:12px; margin-bottom:6px;"><span>${escapeHtml(l(teacher.name))}</span><strong style="text-align:end;">${escapeHtml(date ? formatSlotDate(date) : getSlotLabel(teacher, sid))}</strong></div>`;
      }).join("");
      summary.innerHTML = `<strong>${t("bookingSummaryTitle")}</strong>
        <div style="margin-top:10px;">${lines}
        <div style="display:flex; justify-content:space-between; gap:12px; margin-bottom:6px;"><span>${t("bookingTypeLabel")}</span><strong>${bookingTypeLabel(type)}</strong></div>
        <div style="display:flex; justify-content:space-between; gap:12px; margin-bottom:6px;"><span>${t("bookingDurationLabel")}</span><strong>${state.selectedSlotIds.length} × ${bookingTypeMinutes(teacher, type)} ${t("minutesLabel")}</strong></div>
        <div style="display:flex; justify-content:space-between; gap:12px;"><span>${t("bookingTotalLabel")}</span><strong>${(bookingTypeUnitPrice(teacher, type) * state.selectedSlotIds.length).toLocaleString()} ${t("currency")}</strong></div></div>`;
    };
    updateBookBtnLabel();
    if (restoredPending) showToast(t("bookingRestoredMsg"));

    app.querySelectorAll(".slot-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.slotId;
        if (state.selectedSlotIds.includes(sid)) {
          state.selectedSlotIds = state.selectedSlotIds.filter((x) => x !== sid);
          btn.classList.remove("selected");
          btn.setAttribute("aria-pressed", "false");
        } else if (state.selectedBookingType === "trial") {
          // A trial is one short lesson: choosing another slot replaces it.
          state.selectedSlotIds = [sid];
          app.querySelectorAll(".slot-btn").forEach((other) => {
            const on = other.dataset.slotId === sid;
            other.classList.toggle("selected", on);
            other.setAttribute("aria-pressed", on ? "true" : "false");
          });
        } else {
          state.selectedSlotIds = sortSlotIds(teacher, [...state.selectedSlotIds, sid]);
          btn.classList.add("selected");
          btn.setAttribute("aria-pressed", "true");
        }
        state.selectedSlotId = state.selectedSlotIds[0] || null;
        updateBookBtnLabel();
      });
    });

    const bookingTypeSelect = document.getElementById("booking-type-select");
    if (bookingTypeSelect) {
      bookingTypeSelect.addEventListener("change", () => {
        state.selectedBookingType = normalizeBookingType(teacher, bookingTypeSelect.value);
        if (state.selectedBookingType === "trial" && state.selectedSlotIds.length > 1) {
          state.selectedSlotIds = sortSlotIds(teacher, state.selectedSlotIds).slice(0, 1);
          app.querySelectorAll(".slot-btn").forEach((btn) => {
            const on = state.selectedSlotIds.includes(btn.dataset.slotId);
            btn.classList.toggle("selected", on);
            btn.setAttribute("aria-pressed", on ? "true" : "false");
          });
          state.selectedSlotId = state.selectedSlotIds[0] || null;
        }
        const hint = document.getElementById("booking-type-hint");
        if (hint) hint.textContent = state.selectedBookingType === "trial" ? t("trialOnceNote") : t("multiSlotHint");
        updateBookBtnLabel();
      });
    }

    const autoPickBtn = document.getElementById("auto-pick-slot-btn");
    if (autoPickBtn) {
      autoPickBtn.addEventListener("click", () => {
        const firstFree = app.querySelector(".slot-btn:not([disabled]):not(.selected)") || app.querySelector(".slot-btn:not([disabled])");
        if (firstFree) {
          const sid = firstFree.dataset.slotId;
          if (state.selectedBookingType === "trial") {
            state.selectedSlotIds = [sid];
            app.querySelectorAll(".slot-btn").forEach((other) => {
              const on = other.dataset.slotId === sid;
              other.classList.toggle("selected", on);
              other.setAttribute("aria-pressed", on ? "true" : "false");
            });
          } else {
            if (!state.selectedSlotIds.includes(sid)) {
              state.selectedSlotIds = sortSlotIds(teacher, [...state.selectedSlotIds, sid]);
            }
            firstFree.classList.add("selected");
            firstFree.setAttribute("aria-pressed", "true");
          }
          state.selectedSlotId = state.selectedSlotIds[0];
          updateBookBtnLabel();
          showToast(firstFree.textContent);
        }
      });
    }

    document.getElementById("open-booking-btn").addEventListener("click", () => {
      if (state.selectedSlotIds.length === 0) {
        showToast(t("selectSlotPrompt"));
        return;
      }
      if (!state.currentUser) {
        // Keep teacher + exact slots so login returns to the same selection.
        savePendingBooking({ teacherId: teacher.id, slotIds: sortSlotIds(teacher, state.selectedSlotIds), bookingType: state.selectedBookingType, savedAt: Date.now() });
        state.pendingBookingRedirect = `#/teacher?id=${teacher.id}`;
        saveState();
        showToast(t("loginRequiredBooking"));
        navigate("#/auth");
        return;
      }
      savePendingBooking(null);
      openBookingModal(teacher, sortSlotIds(teacher, state.selectedSlotIds), state.selectedBookingType);
    });
  }

  async function sha256Hex(str) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch (_) {}
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "fallback_" + (h >>> 0).toString(16) + "_" + str.length;
  }

  function openBookingModal(teacher, slotIdsInput, bookingTypeInput) {
    let bookingType = normalizeBookingType(teacher, bookingTypeInput || state.selectedBookingType);
    const slotIds = sortSlotIds(teacher, Array.isArray(slotIdsInput) ? slotIdsInput : [slotIdsInput]);
    const modal = document.getElementById("booking-modal");
    const content = document.getElementById("booking-modal-content");
    const count = slotIds.length;
    const bookingFee = 0; // No per-booking platform fee: student subscription + 10% teacher commission
    const pricing = teacherPricing(teacher);
    const totalTeacherFee = bookingTypeUnitPrice(teacher, bookingType) * count;
    const cur = t("currency");
    const slotText = slotIds.map((id) => getSlotLabel(teacher, id)).join(" ، ");
    const needsReceipt = false;
    let receiptDataUrl = "";

    content.innerHTML = `
      <h2 id="booking-modal-title" style="margin-top:0;">${t("confirmBookingTitle")}</h2>
      <p class="section-desc" style="margin-bottom:16px;">${escapeHtml(l(teacher.name))} — <strong>${escapeHtml(slotText)}</strong></p>

      <div class="surface-card" style="padding:12px 14px; margin-bottom:14px; border-color:var(--accent-gold-border); background:var(--accent-gold-bg); color:var(--accent-gold-text); font-size:0.86rem; font-weight:600;">
        ${t(canSeeTeacherPaymentDetails() ? "teacherFirstBookingFreeNote" : "firstBookingFreeNote")}
      </div>

      <div class="form-group">
        <label class="form-label" for="b-student">${t("selectStudentLabel")}</label>
        <select class="form-control" id="b-student">
          ${state.children.map((c, idx) => `<option value="${idx}">${escapeHtml(l(c))}</option>`).join("")}
        </select>
      </div>

      <div class="form-group"><label class="form-label" for="b-date">${t("bookingDateLabel")} — ${t("calendarTitle")}</label>
      <input type="date" class="form-control" id="b-date" min="${isoLocalDate(new Date())}" value="${isoLocalDate(nextSlotDate(teacher, slotIds[0]) || new Date(Date.now()+86400000))}" required /></div>
      <div class="surface-card" style="padding:12px;margin-bottom:14px"><strong>${t("guardianTitle")}</strong><p class="section-desc">${t("guardianDesc")}</p>
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="b-is-minor" /> ${t("isMinorLabel")}</label>
      <div id="b-guardian-fields" style="display:none;gap:8px;margin-top:10px">
        <div class="form-group"><label class="form-label" for="b-guardian-name">${t("guardianNameLabel")}</label><input class="form-control" id="b-guardian-name" autocomplete="name" /></div>
        <div class="form-group"><label class="form-label" for="b-guardian-wa">${t("guardianWhatsappLabel")}</label><input class="form-control" id="b-guardian-wa" dir="ltr" type="tel" autocomplete="tel" /></div>
        <label style="display:flex;gap:8px"><input type="checkbox" id="b-guardian-consent" /> ${t("guardianConsentLabel")}</label>
      </div></div>
      <div class="form-group">
        <label class="form-label" for="b-booking-type">${t("bookingTypeLabel")}</label>
        <select class="form-control" id="b-booking-type">
          <option value="individual" ${bookingType === "individual" ? "selected" : ""}>${t("individualClass")} (${pricing.individual} ${cur} / 60 ${t("minutesLabel")})</option>
          ${pricing.groupEnabled ? `<option value="group" ${bookingType === "group" ? "selected" : ""}>${t("groupClass")} (${pricing.group} ${cur} ${t("perStudent")}, ≤${pricing.groupMax} / 60 ${t("minutesLabel")})</option>` : ""}
          ${teacher.trialAvailable && count === 1 ? `<option value="trial" ${bookingType === "trial" ? "selected" : ""}>${t("trialSession")} — ${escapeHtml(l(teacher.trialLabel))} (0 ${cur})</option>` : ""}
        </select>
        <p class="section-desc" style="font-size:0.84rem;">${t("trialOnceNote")} • ${icon("lock")} ${t("contactHiddenNote")}</p>
      </div>

      <div class="form-group">
        <label class="form-label" for="b-payment-method">${t("paymentMethodLabel")}</label>
        <select class="form-control" id="b-payment-method">
          <option value="edahabia">${t("edahabiaOption")}</option>
          <option value="cib">${t("cibOption")}</option>
        </select>
      </div>

      ${needsReceipt ? `
        <div class="surface-card" style="padding:14px; margin-bottom:16px; border-color:var(--primary);">
          <strong style="display:block; margin-bottom:10px;">${icon("receipt")} ${t("receiptUploadTitle")}</strong>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label" for="r-tx-number">${t("receiptTxLabel")}</label>
            <input type="text" class="form-control" id="r-tx-number" placeholder="${t("receiptTxPlaceholder")}" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="r-receipt-input">${t("receiptFileLabel")}</label>
            ${fileInputHtml("r-receipt-input", "required")}
          </div>
        </div>
      ` : ""}

      <div class="surface-card" style="padding:16px; margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; gap:12px; margin-bottom:8px;">
          <span>${t("bookingFeeLabel")} (${count})</span>
          <strong style="white-space:nowrap;">${needsReceipt ? `${bookingFee} ${cur}` : `0 ${cur}`}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; gap:12px;">
          <span>${t("teacherFeeLabel")}</span>
          <strong id="b-teacher-fee" style="white-space:nowrap;">${totalTeacherFee} ${cur}</strong>
        </div>
      </div>

      <p class="section-desc" style="font-size:0.84rem; margin-bottom:18px;">${paymentNoteText()}</p>

      <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary" id="close-modal-btn">${t("cancelBtn")}</button>
        <button type="button" class="btn btn-primary" id="confirm-pay-btn">${t("payAndConfirm")}</button>
      </div>
    `;

    modal.classList.add("open");

    if (needsReceipt) {
      document.getElementById("r-receipt-input").addEventListener("change", (e) => {
        compressImageFile(e.target.files[0], (dataUrl) => {
          receiptDataUrl = dataUrl;
        });
      });
    }

    const updateFee = () => {
      bookingType = normalizeBookingType(teacher, document.getElementById("b-booking-type").value);
      document.getElementById("b-teacher-fee").textContent = `${bookingTypeUnitPrice(teacher, bookingType) * count} ${cur}`;
    };
    document.getElementById("b-booking-type").addEventListener("change", updateFee);
    updateFee();

    document.getElementById("b-is-minor").addEventListener("change", (e) => {
      document.getElementById("b-guardian-fields").style.display = e.target.checked ? "grid" : "none";
    });
    document.getElementById("close-modal-btn").addEventListener("click", () => {
      modal.classList.remove("open");
    });

    document.getElementById("confirm-pay-btn").addEventListener("click", async () => {
      bookingType = normalizeBookingType(teacher, document.getElementById("b-booking-type").value);
      const sessionType = bookingType === "trial" ? "trial" : "full";
      const studentIndex = Number(document.getElementById("b-student").value);
      const paymentMethod = document.getElementById("b-payment-method").value;
      const studentLabel = l(state.children[studentIndex] || state.children[0]);
      const txNumber = needsReceipt ? (document.getElementById("r-tx-number").value || "").trim() : "";

      if (needsReceipt && (!txNumber || !receiptDataUrl)) {
        showToast(t("receiptMissingErr"));
        return;
      }

      const createdBookingIds = [];
      for (const sid of slotIds) {
        const res = await apiFetch("/api/bookings", {
          method: "POST",
          body: JSON.stringify({
            teacherId: teacher.id,
            slotId: sid,
            subjectId: teacher.subjects[0],
            studentLabel,
            sessionType,
            paymentMethod,
            slotDate: document.getElementById("b-date").value,
            isMinor: document.getElementById("b-is-minor").checked,
            guardianName: document.getElementById("b-guardian-name").value.trim(),
            guardianWhatsapp: document.getElementById("b-guardian-wa").value.trim(),
            guardianConsent: document.getElementById("b-guardian-consent").checked,
            priceDzd: pricing.individual,
            groupPriceDzd: pricing.group,
            classMode: bookingType === "group" ? "group" : "individual",
            groupMax: pricing.groupMax
          })
        });
        if (!res.ok) {
          showToast(res.data.error === "slot_taken" ? t("slotTakenMsg") : res.data.error === "guardian_consent_required" ? t("guardianRequiredMsg") : res.data.error === "trial_already_used" ? t("trialOnceNote") : (res.data.error || "Booking error"));
          return;
        }
        createdBookingIds.push({ bookingId: res.data.bookingId, sid });
      }

      if (needsReceipt) {
        const receiptHash = await sha256Hex(receiptDataUrl);
        const recRes = await apiFetch("/api/payments/receipt", {
          method: "POST",
          body: JSON.stringify({
            purpose: "booking_fee",
            bookingId: createdBookingIds[0]?.bookingId || null,
            amountDzd: bookingFee,
            txNumber,
            receiptHash,
            receiptImage: receiptDataUrl
          })
        });
        if (!recRes.ok) {
          showToast(recRes.status === 409 ? t("receiptDuplicateErr") : (recRes.data.error || "Receipt error"));
          return;
        }
        modal.classList.remove("open");
        showToast(t("receiptSubmittedOk"));
      } else {
        modal.classList.remove("open");
        showToast(t("bookingSuccessMsg"));
      }

      await syncFromServer();
      navigate("#/dashboard");
    });
  }

  /* ========================================================================
     PAGE: PRICING
     ======================================================================== */
  function renderPricing() {
    const activePlan = state.currentUser ? state.plan : "free";
    const app = document.getElementById("app");
    app.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <h1 class="section-title">${t("pricingTitle")}</h1>
              <p class="section-desc">${t(canSeeTeacherPaymentDetails() ? "teacherPricingDesc" : "pricingDesc")}</p>
            </div>
          </div>

          ${canSeeTeacherPaymentDetails() ? `<div class="ruled-callout pricing-callout">
            <h2 class="flush-title">${t("launchCommissionTitle")}</h2>
            <p class="section-desc flush-copy">${t("launchCommissionDesc")}</p>
          </div>` : ""}

          <h2 class="section-title pricing-subtitle">${t("revenueModelTitle")}</h2>
          <div class="grid-3 revenue-model-grid pricing-block">
            <div class="surface-card revenue-card">
              <div class="subject-anim-box" aria-hidden="true">${getSubjectAnimSvg("accounting")}</div>
              <h3>${t("bookingFeeCardTitle")}</h3>
              <p class="section-desc">${t("bookingFeeCardDesc")}</p>
            </div>
            <div class="surface-card revenue-card">
              <div class="subject-anim-box" aria-hidden="true">${getSubjectAnimSvg("physics")}</div>
              <h3>${t("trialCardTitle")}</h3>
              <p class="section-desc">${t("trialCardDesc")}</p>
            </div>
            ${canSeeTeacherPaymentDetails() ? `<div class="surface-card revenue-card">
              <div class="subject-anim-box" aria-hidden="true">${getSubjectAnimSvg("economics")}</div>
              <h3>${t("featuredCardTitle")}</h3>
              <p class="section-desc">${t("featuredCardDesc")}</p>
            </div>` : ""}
          </div>

          <div class="grid-2 pricing-block">
            <div class="surface-card">
              <div class="plan-head">
                <h2 class="flush-title">${t("freePlanTitle")}</h2>
                ${state.currentUser && activePlan === "free" ? `<span class="badge badge-verified">${t("currentPlanBadge")}</span>` : ""}
              </div>
              <p class="price-tag plan-price">${t("freePlanPrice")}</p>
              <ul class="plan-list">
                <li>${t("freeBullet1")}</li>
                <li>${t("freeBullet2")}</li>
                ${canSeeTeacherPaymentDetails() ? `<li>${t("freeBullet3")}</li>` : ""}
              </ul>
            </div>

            <div class="notebook-card plan-featured">
              <div class="plan-head">
                <h2 class="flush-title">${t(canSeeTeacherPaymentDetails() ? "teacherPaidPlanTitle" : "paidPlanTitle")}</h2>
                ${activePlan === "paid" ? `<span class="badge badge-gold">${t("currentPlanBadge")}</span>` : ""}
              </div>
              <p class="price-tag plan-price-sm">${t("paidPlanPriceStudent")}</p>
              ${canSeeTeacherPaymentDetails() ? `<p class="price-tag plan-price-teacher">${t("paidPlanPriceTeacher")}</p>` : ""}
              <ul class="plan-list plan-list-spaced">
                <li>${t("paidBullet1")}</li>
                ${canSeeTeacherPaymentDetails() ? `<li>${t("paidBullet2")}</li>
                <li>${t("paidBullet3")}</li>
                <li>${t("teacherAnalyticsBullet")}</li>` : ""}
                <li>${t("studentSaveTeachersBullet")}</li>
              </ul>
              ${state.currentUser && activePlan === "free" ? `
                <div class="surface-card receipt-box">
                  <strong class="receipt-title">${icon("receipt")} ${t("receiptUploadTitle")}</strong>
                  <input type="text" class="form-control receipt-input" id="p-tx-number" placeholder="${t("receiptTxLabel")}" />
                  ${fileInputHtml("p-receipt-input")}
                </div>
              ` : ""}
              <button type="button" class="btn btn-primary" id="upgrade-plan-btn" ${activePlan === "paid" ? "disabled" : ""}>
                ${activePlan === "paid" ? t("currentPlanBadge") : t("upgradeBtn")}
              </button>
            </div>
          </div>

          <div class="grid-2">
            <div class="surface-card">
              <h3 class="flush-title">${t("examPacksTitle")}</h3>
              <p class="section-desc flush-copy">${t("examPacksDesc")}</p>
            </div>
          </div>
        </div>
      </section>
    `;

    let planReceiptDataUrl = "";
    const pReceiptInput = document.getElementById("p-receipt-input");
    if (pReceiptInput) {
      pReceiptInput.addEventListener("change", (e) => {
        compressImageFile(e.target.files[0], (dataUrl) => {
          planReceiptDataUrl = dataUrl;
        });
      });
    }

    document.getElementById("upgrade-plan-btn").addEventListener("click", async () => {
      if (activePlan === "paid") return;
      if (!state.currentUser) {
        navigate("#/auth");
        return;
      }
      const txNumber = (document.getElementById("p-tx-number")?.value || "").trim();
      if (!txNumber || !planReceiptDataUrl) {
        showToast(t("receiptMissingErr"));
        return;
      }
      const receiptHash = await sha256Hex(planReceiptDataUrl);
      const recRes = await apiFetch("/api/payments/receipt", {
        method: "POST",
        body: JSON.stringify({
          purpose: "student_plan",
          amountDzd: 200,
          txNumber,
          receiptHash,
          receiptImage: planReceiptDataUrl
        })
      });
      if (!recRes.ok) {
        showToast(recRes.status === 409 ? t("receiptDuplicateErr") : (recRes.data.error || "Receipt error"));
        return;
      }
      showToast(t("receiptSubmittedOk"));
      await syncFromServer();
      renderPricing();
    });
  }

  /* ========================================================================
     PAGE: DASHBOARD (Student/Parent, Teacher, Admin)
     ======================================================================== */
  function renderDashboard() {
    const app = document.getElementById("app");
    const quotaPct = Math.min(100, Math.round((state.monthlyBookingsUsed / state.monthlyBookingLimit) * 100));

    const activeRole = state.currentUser ? state.currentUser.role : state.role;
    let roleBody = "";

    if (activeRole === "student") {
      const filteredBookings = state.bookings.filter((b) => {
        if (state.dashboardTab === "upcoming") return b.status === "paid" || b.status === "requested";
        if (state.dashboardTab === "completed") return b.status === "completed";
        return b.status === "cancelled" || b.status === "dispute";
      });

      roleBody = `
        <div class="grid-3" style="margin-bottom:24px;">
          <div class="surface-card">
            <h3 style="margin-top:0;">${t("myProfileCardTitle")}</h3>
            <div class="photo-upload-row" style="margin-bottom:12px;">
              <div class="photo-preview-box" id="s-photo-preview">
                ${state.currentUser && safeImgSrc(state.currentUser.photoUrl) ? `<img src="${safeImgSrc(state.currentUser.photoUrl)}" alt="" class="user-avatar-img" />` : "👤"}
              </div>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                ${t("choosePhotoBtn")}
                <input type="file" id="s-photo-input" accept="image/*" style="display:none;" />
              </label>
            </div>
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" for="s-wa-input">${t("whatsappLabel")}</label>
              <input type="tel" dir="ltr" class="form-control" id="s-wa-input" value="${escapeHtml((state.currentUser && state.currentUser.whatsapp) || "")}" placeholder="0550123456" />
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="s-save-profile-btn">${t("saveProfileBtn")}</button>
          </div>

          <div class="surface-card">
            <h3 style="margin-top:0;">${t("quotaTitle")}</h3>
            <p class="section-desc">${state.plan === "paid" ? t("paidPlanTitle") + " (∞)" : `${state.monthlyBookingsUsed} / ${state.monthlyBookingLimit}`}</p>
            <div class="quota-bar-wrap"><div class="quota-bar-fill" style="width:${state.plan === "paid" ? 100 : quotaPct}%;"></div></div>
            ${state.plan === "free" ? `<a href="#/pricing" class="btn btn-soft btn-sm">${t("upgradeBtn")}</a>` : ""}
          </div>

          <div class="surface-card">
            <h3 style="margin-top:0;">${t("childrenTitle")}</h3>
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
              ${state.children.map((c) => `<span class="badge badge-neutral">${escapeHtml(l(c))}</span>`).join("")}
            </div>
            <form id="add-child-form" style="display:flex; gap:8px;">
              <input type="text" class="form-control" id="new-child-input" placeholder="${t("childPlaceholder")}" />
              <button type="submit" class="btn btn-secondary btn-sm">${t("addChildBtn")}</button>
            </form>
          </div>
        </div>

        ${parentProgressHtml()}
        <div class="surface-card">
          <h2 style="margin-top:0;">${t("mySessions")}</h2>
          <div class="tabs">
            <button class="tab-btn ${state.dashboardTab === "upcoming" ? "active" : ""}" data-tab="upcoming">${t("upcoming")}</button>
            <button class="tab-btn ${state.dashboardTab === "completed" ? "active" : ""}" data-tab="completed">${t("completed")}</button>
            <button class="tab-btn ${state.dashboardTab === "cancelled" ? "active" : ""}" data-tab="cancelled">${t("cancelled")}</button>
          </div>

          <div style="display:grid; gap:12px;">
            ${
              filteredBookings.length === 0
                ? `<p class="section-desc">${t("noSessionsInTab")}</p>`
                : filteredBookings
                    .map((b) => {
                      const tr = getTeacher(b.teacherId);
                      const slotTxt = getSlotLabel(tr, b.slotId);
                      const safeMeet = safeMeetHref(b.meetLink);
                      const rec = (state.receipts || []).find((r) => r.booking_id === b.id);
                      const recBadge = rec
                        ? rec.status === "pending_review"
                          ? ` • <span class="badge badge-gold">${escapeHtml(t("receiptPendingBadge"))}</span>`
                          : rec.status === "rejected"
                          ? ` • <span class="badge badge-danger">${escapeHtml(t("receiptRejectedBadge"))}</span>`
                          : ""
                        : "";
                      return `
              <div class="notebook-card" style="padding:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                <div>
                  <strong>${escapeHtml(l(tr.name))}</strong> — <span class="badge badge-neutral">${escapeHtml(getSubject(b.subjectId)[state.lang])}</span>
                  <div class="section-desc" style="font-size:0.9rem; margin-top:4px;">${escapeHtml(getStudentLabel(b))} • ${escapeHtml(slotTxt)} • <span class="badge badge-neutral">${escapeHtml(t("status_" + b.status))}</span>${recBadge}</div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  ${safeMeet && b.status === "paid" ? `<a href="${safeMeet}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">${t("joinMeeting")}</a>` : ""}
                  ${["paid","completed"].includes(b.status) && b.teacherWhatsapp ? `<a href="${formatWaLink(b.teacherWhatsapp, bookingWaText(b, tr))}" target="_blank" rel="noopener" class="btn whatsapp-btn btn-sm">${t("whatsappContactBtn")}</a>` : ""}
                  ${b.status === "paid" && b.teacherWhatsapp ? `<a href="${formatWaLink(b.teacherWhatsapp, bookingWaText(b, tr))}" target="_blank" rel="noopener" class="btn btn-soft btn-sm">${t("whatsappReminderBtn")}</a>` : ""}
                  ${b.status !== "completed" && b.status !== "cancelled" ? `<button class="btn btn-secondary btn-sm" data-cancel-booking="${escapeHtml(b.id)}">${t("cancelBookingBtn")}</button>` : ""}
                  ${b.status === "completed" && !b.reviewRating ? `<span style="display:flex;gap:6px;flex-wrap:wrap"><select class="form-control" id="rate-${escapeHtml(b.id)}" style="width:auto"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select><input class="form-control" id="review-${escapeHtml(b.id)}" placeholder="${t("reviewCommentLabel")}" style="width:180px" /><button class="btn btn-soft btn-sm" data-rate="${escapeHtml(b.id)}">${t("reviewSubmitBtn")}</button></span>` : ""}
                  ${b.complaintStatus !== "open" && b.status !== "cancelled" ? `<span style="display:flex;gap:6px;flex-wrap:wrap"><input class="form-control" id="complaint-${escapeHtml(b.id)}" placeholder="${t("complaintReasonLabel")}" style="width:180px" /><button class="btn btn-danger btn-sm" data-dispute="${escapeHtml(b.id)}">${t("complaintSubmitBtn")}</button></span>` : ""}
                </div>
                <div style="flex-basis:100%;">${messagesHtml(b)}</div>
              </div>
            `;
                    })
                    .join("")
            }
          </div>
        </div>
      `;
    } else if (activeRole === "teacher") {
      const myTeacherId = (state.currentUser && state.currentUser.teacherId) || "t1";
      const myTeacher = getTeacher(myTeacherId);
      const requests = state.bookings.filter((b) => b.status === "requested");
      roleBody = `
        <div class="grid-2" style="margin-bottom:24px;">
          <div class="surface-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
              <h2 style="margin:0;">${t("teacherProfileEditTitle")}</h2>
              ${renderVerifiedBadge(myTeacher.verified)}
            </div>
            ${myTeacher.verified !== "verified" ? `<div class="surface-card" style="padding:12px; margin-bottom:14px; border-color:var(--accent-gold-border); background:var(--accent-gold-bg); color:var(--accent-gold-text); font-size:0.88rem; font-weight:600;">${t("teacherPendingNotice")}</div>` : ""}
            <p style="margin:0 0 14px;"><a class="btn btn-soft btn-sm" href="#/teacher?id=${escapeHtml(myTeacher.id)}">${escapeHtml(l(myTeacher.name))}</a> <a class="btn btn-ghost btn-sm" href="#/search?q=${encodeURIComponent(l(myTeacher.name))}">${t("navSearch")}</a></p>
            <div class="photo-upload-row" style="margin-bottom:14px;">
              <div class="photo-preview-box" id="t-photo-preview">
                ${safeImgSrc(myTeacher.photoUrl) ? `<img src="${safeImgSrc(myTeacher.photoUrl)}" alt="" class="user-avatar-img" />` : escapeHtml(l(myTeacher.initials))}
              </div>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                ${t("choosePhotoBtn")}
                <input type="file" id="t-photo-input" accept="image/*" style="display:none;" />
              </label>
            </div>
            <div class="form-group">
              <label class="form-label">${t("teacherSubjectsEditLabel")}</label>
              <div style="display:flex; flex-wrap:wrap; gap:8px; max-height:140px; overflow-y:auto; padding:8px; border:1px solid var(--border); border-radius:var(--radius-sm); background:var(--surface-white);">
                ${window.MADRASATI_DATA.subjects.map((s) => `
                  <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.86rem; cursor:pointer;">
                    <input type="checkbox" class="t-subj-chk" value="${s.id}" ${myTeacher.subjects.includes(s.id) ? "checked" : ""} />
                    <span>${escapeHtml(s.symbol)} ${escapeHtml(s[state.lang])}</span>
                  </label>
                `).join("")}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="t-edit-iddoc">${t("teacherIdDocLabel")}</label>
              <input type="text" class="form-control" id="t-edit-iddoc" value="${escapeHtml(myTeacher.idDoc || "")}" placeholder="${t("teacherIdDocPlaceholder")}" />
            </div>
            <div class="form-group">
              <label class="form-label">${t("idPhotoUploadLabel")}</label>
              <div class="photo-upload-row">
                <div class="photo-preview-box" id="t-idphoto-preview" style="width:96px; height:60px;">
                  ${myTeacher.idHash ? "✓" : ID_CARD_SVG}
                </div>
                <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                  📷 ${t("captureIdBtn")}
                  <input type="file" id="t-idphoto-input" accept="image/*" capture="environment" style="display:none;" />
                </label>
              </div>
              ${myTeacher.idHash ? `<div style="font-size:0.82rem; color:var(--green-accent); margin-top:6px;">${t("idAutoVerifiedBadge")} (${escapeHtml(myTeacher.idHash)})</div>` : ""}
            </div>
            <div class="surface-card" style="padding:12px;margin-bottom:14px"><strong>${t("teacherDocsTitle")}</strong><p class="section-desc">${t("verificationPendingNote")}</p>
            <label class="form-label">${t("diplomaUploadLabel")}</label>${fileInputHtml("t-diploma-input")}</div>
            <div class="form-group">
              <label class="form-label" for="t-edit-wa">${t("whatsappLabel")}</label>
              <input type="tel" dir="ltr" class="form-control" id="t-edit-wa" value="${escapeHtml(myTeacher.whatsapp || "")}" placeholder="0550123456" />
            </div>
            <div class="form-group">
              <label class="form-label" for="t-edit-price">${t("hourlyPriceLabel")} — ${t("individualClass")}</label>
              <input type="number" class="form-control" id="t-edit-price" value="${teacherPricing(myTeacher).individual}" min="200" max="10000" step="50" />
            </div>
            <div class="surface-card" style="padding:12px; margin-bottom:14px;">
              <label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="t-group-enabled" ${teacherPricing(myTeacher).groupEnabled ? "checked" : ""} /> ${t("groupEnabledLabel")}</label>
              <div class="form-group" style="margin-top:10px;"><label class="form-label" for="t-group-price">${t("groupPriceLabel")}</label>
              <input type="number" class="form-control" id="t-group-price" value="${teacherPricing(myTeacher).group}" min="100" max="10000" step="50" /></div>
              <div class="form-group"><label class="form-label" for="t-group-max">${t("groupMaxLabel")}</label>
              <input type="number" class="form-control" id="t-group-max" value="${teacherPricing(myTeacher).groupMax}" min="2" max="30" /></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="t-add-cert">${t("certUploadLabel")}</label>
              <div style="display:flex; gap:8px;">
                <input type="text" class="form-control" id="t-add-cert" placeholder="${t("certPlaceholder")}" />
                <button type="button" class="btn btn-secondary btn-sm" id="t-add-cert-btn">${t("addBtn")}</button>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">${t("addSlotLabel")}</label>
              <div class="grid-3" style="gap:8px; margin-bottom:8px;">
                <div>
                  <label class="form-label" for="t-slot-day" style="font-size:0.8rem;">${t("dayLabel")}</label>
                  <select class="form-control" id="t-slot-day">
                    <option value="السبت|Samedi|Saturday">${state.lang === "ar" ? "السبت" : state.lang === "fr" ? "Samedi" : "Saturday"}</option>
                    <option value="الأحد|Dimanche|Sunday">${state.lang === "ar" ? "الأحد" : state.lang === "fr" ? "Dimanche" : "Sunday"}</option>
                    <option value="الإثنين|Lundi|Monday">${state.lang === "ar" ? "الإثنين" : state.lang === "fr" ? "Lundi" : "Monday"}</option>
                    <option value="الثلاثاء|Mardi|Tuesday">${state.lang === "ar" ? "الثلاثاء" : state.lang === "fr" ? "Mardi" : "Tuesday"}</option>
                    <option value="الأربعاء|Mercredi|Wednesday">${state.lang === "ar" ? "الأربعاء" : state.lang === "fr" ? "Mercredi" : "Wednesday"}</option>
                    <option value="الخميس|Jeudi|Thursday">${state.lang === "ar" ? "الخميس" : state.lang === "fr" ? "Jeudi" : "Thursday"}</option>
                    <option value="الجمعة|Vendredi|Friday">${state.lang === "ar" ? "الجمعة" : state.lang === "fr" ? "Vendredi" : "Friday"}</option>
                  </select>
                </div>
                <div>
                  <label class="form-label" for="t-slot-from" style="font-size:0.8rem;">${t("fromTimeLabel")}</label>
                  <input type="time" class="form-control" id="t-slot-from" value="18:00" />
                </div>
                <div>
                  <label class="form-label" for="t-slot-to" style="font-size:0.8rem;">${t("toTimeLabel")}</label>
                  <input type="time" class="form-control" id="t-slot-to" value="19:30" />
                </div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" id="t-add-slot-btn">+ ${t("addBtn")}</button>
              <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px;">
                ${myTeacher.slots.map((sl) => `<span class="badge badge-neutral">${escapeHtml(l(sl))} <button type="button" data-del-slot="${escapeHtml(sl.id)}" style="border:none; background:none; cursor:pointer; color:var(--danger-text); font-weight:700; min-height:20px; padding:0 4px;">×</button></span>`).join("")}
              </div>
            </div>
            <div class="surface-card" style="padding:12px; margin-bottom:14px;">
              <div style="font-size:0.88rem; font-weight:600; margin-bottom:8px;">🕐 ${t("schedule24hTitle")}</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
                <button type="button" class="btn btn-soft btn-sm" id="t-auto-evening-btn">${t("autoSelectEveningBtn")}</button>
                <button type="button" class="btn btn-secondary btn-sm" id="t-auto-24h-btn">${t("autoSelectAll24hBtn")}</button>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:6px; max-height:110px; overflow-y:auto;">
                ${Array.from({ length: 24 }, (_, h) => {
                  const hh = String(h).padStart(2, "0") + ":00";
                  return `<button type="button" class="btn btn-ghost btn-sm t-24h-chip" data-hour="${hh}" style="min-height:34px; padding:4px 8px; border:1px solid var(--border); font-size:0.8rem;">${hh}</button>`;
                }).join("")}
              </div>
            </div>
            <button type="button" class="btn btn-primary" id="t-save-profile-btn">${t("saveProfileBtn")}</button>
          </div>

          <div class="surface-card">
            <h2 style="margin-top:0;">${t("teacherRequestsTitle")}</h2>
            <div class="surface-card" style="padding:14px; margin-bottom:16px; border-color:var(--green-light); background:var(--green-light);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                <strong>${icon("receipt")} ${t("monthlyInvoiceTitle")}</strong>
                <span class="badge badge-verified">${t("firstMonthFreeBadge")}</span>
              </div>
              <p class="section-desc" style="margin:0 0 10px; font-size:0.86rem;">${t("launchCommissionDesc")}</p>
              <div style="display:grid; gap:8px;">
                <label class="form-label" for="t-inv-amount">${t("commissionAmountLabel")}</label>
                <label class="form-label">${t("commissionBalanceLabel")}: <strong>${Number(state.commissionBalanceDzd || 0).toLocaleString()} ${t("currency")}</strong></label><p class="section-desc" style="font-size:0.84rem;">${t("commissionDueNote")}</p><input type="number" class="form-control" id="t-inv-amount" min="1" step="1" value="${Number(state.commissionBalanceDzd || 0)}" />
                <input type="text" class="form-control" id="t-inv-tx" placeholder="${t("receiptTxLabel")}" />
                ${fileInputHtml("t-inv-receipt-input")}
                <button type="button" class="btn btn-primary btn-sm" id="t-inv-submit-btn" style="width:fit-content;">${t("teacherInvoiceUploadBtn")}</button>
              </div>
            </div>
            ${
              requests.length === 0
                ? `<p class="section-desc">${t("noPendingRequests")}</p>`
                : requests
                    .map((b) => {
                      const tr = getTeacher(b.teacherId);
                      return `
                <div class="notebook-card" style="padding:18px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                  <div>
                    <strong>${getStudentLabel(b)}</strong> — ${getSubject(b.subjectId)[state.lang]}
                    <div class="section-desc">${getSlotLabel(tr, b.slotId)}</div>
                  </div>
                  <div style="display:flex; gap:8px;">
                    <button class="btn btn-primary btn-sm" data-accept="${b.id}">${t("acceptBtn")}</button>
                    <button class="btn btn-soft btn-sm" data-complete="${b.id}">${t("completeSessionBtn")}</button>
                    <button class="btn btn-danger btn-sm" data-reject="${b.id}">${t("rejectBtn")}</button>
                  </div>
                </div>
              `;
                    })
                    .join("")
            }
            <h3 style="margin-top:20px;">${t("messagesTitle")}</h3>
            ${state.bookings.filter((b) => ["paid","completed"].includes(b.status)).map((b) => `<div class="notebook-card" style="padding:14px; margin-bottom:10px;"><strong>${escapeHtml(getStudentLabel(b))}</strong> — ${escapeHtml(getSubject(b.subjectId)[state.lang])} <span class="badge badge-neutral">${b.classMode === "group" ? t("groupClass") : t("individualClass")}</span>${messagesHtml(b)}</div>`).join("") || `<p class="section-desc">${t("messagingLockedNote")}</p>`}
          </div>
        </div>
      `;
    } else {
      const pendingTeachers = state.teachers.filter((tr) => tr.verified === "pending" || tr.verified === "unverified");
      const verifiedTeachers = state.teachers.filter((tr) => tr.verified === "verified");
      const stats = state.ownerStats || { totalStudents: 0, totalTeachers: 0, totalBookings: 0, totalRevenueDzd: 0, recentUsers: [] };
      roleBody = `
        <div class="grid-4" style="margin-bottom:24px;">
          <div class="surface-card">
            <div class="section-desc">${t("roleStudent")}</div>
            <div class="price-tag" style="font-size:1.6rem;">${stats.totalStudents}</div>
          </div>
          <div class="surface-card">
            <div class="section-desc">${t("roleTeacher")}</div>
            <div class="price-tag" style="font-size:1.6rem;">${stats.totalTeachers}</div>
          </div>
          <div class="surface-card">
            <div class="section-desc">${t("mySessions")}</div>
            <div class="price-tag" style="font-size:1.6rem;">${stats.totalBookings}</div>
          </div>
          <div class="surface-card">
            <div class="section-desc">${t("bookingFeeLabel")}</div>
            <div class="price-tag" style="font-size:1.6rem;">${stats.totalRevenueDzd} ${t("currency")}</div>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:24px;">
          <div class="surface-card">
            <h2 style="margin-top:0;">${t("adminVerifyTitle")}</h2>
            ${
              pendingTeachers.length === 0
                ? `<p class="section-desc">${t("allTeachersVerified")}</p>`
                : pendingTeachers
                    .map(
                      (tr) => `
                <div class="notebook-card" style="padding:16px; margin-bottom:12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div>
                      <strong>${escapeHtml(l(tr.name))}</strong>
                      <div class="section-desc">${escapeHtml(l(tr.wilaya))} • ${escapeHtml((l(tr.certificates) || []).join(" / ") || "—")}${tr.idDoc ? ` • ID: ${escapeHtml(tr.idDoc)}` : ""}</div>
                    </div>
                    ${renderVerifiedBadge(tr.verified)}
                  </div>
                  ${tr.idHash ? `<div style="margin-top:8px;"><span class="badge badge-verified">${t("idAutoVerifiedBadge")} (${escapeHtml(tr.idHash)})</span></div>` : ""}
                  <div style="margin:12px 0; display:grid; gap:6px; font-size:0.9rem;">
                    <label style="display:flex; align-items:center; gap:8px; cursor:pointer;"><input type="checkbox" class="audit-chk-${tr.id}" /> ${t("idCheckLabel")}</label>
                    <label style="display:flex; align-items:center; gap:8px; cursor:pointer;"><input type="checkbox" class="audit-chk-${tr.id}" /> ${t("diplomaCheckLabel")}</label>
                    <label style="display:flex; align-items:center; gap:8px; cursor:pointer;"><input type="checkbox" class="audit-chk-${tr.id}" /> ${t("eligibilityCheckLabel")}</label>
                  </div>
                  <div class="form-group" style="margin-bottom:10px;">
                    <label class="form-label" for="audit-reason-${tr.id}" style="font-size:0.84rem;">${t("auditReasonLabel")}</label>
                    <input type="text" class="form-control" id="audit-reason-${tr.id}" placeholder="${t("auditReasonPlaceholder")}" />
                  </div>
                  <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button class="btn btn-primary btn-sm" data-verify="${tr.id}">${t("approveVerify")}</button>
                    <button class="btn btn-danger btn-sm" data-reject-verify="${tr.id}">${t("rejectVerify")}</button>
                  </div>
                </div>
              `
                    )
                    .join("")
            }
            ${
              verifiedTeachers.length > 0
                ? `<div style="margin-top:16px; border-top:1px dashed var(--border); padding-top:12px;">
                    <h3 style="font-size:1rem; margin:0 0 8px;">${t("verifiedBadge")} (${verifiedTeachers.length})</h3>
                    ${verifiedTeachers.map((tr) => `
                      <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; gap:8px;">
                        <span style="font-size:0.9rem;">${escapeHtml(l(tr.name))}</span>
                        <button type="button" class="btn btn-danger btn-sm" data-revoke-verify="${tr.id}" style="min-height:34px; padding:4px 10px;">${t("revokeVerifyBtn")}</button>
                      </div>
                    `).join("")}
                  </div>`
                : ""
            }
          </div>

          <div class="surface-card">
            <h2 style="margin-top:0;">${t("adminCommissionsTitle")}: ${stats.commissionsDueDzd || 0} ${t("currency")}</h2>
            <p class="section-desc">${t("adminComplaintsTitle")}: ${stats.openComplaints || 0}</p>
            <h2 style="margin-top:0;">${t("adminDisputesTitle")}</h2>
            ${state.disputes.length === 0 ? `<p class="section-desc">${t("noComplaints")}</p>` : ""}
            ${state.disputes
              .map((d) => {
                const tr = getTeacher(d.teacherId || d.teacher_id);
                return `
              <div class="notebook-card" style="padding:16px; margin-bottom:10px;">
                <strong>${escapeHtml(d.bookingId || d.booking_id)}</strong> — ${escapeHtml(l(d.studentName || d.student_name))} / ${escapeHtml(l(tr.name))}
                <p class="section-desc" style="margin:6px 0;">${escapeHtml(l(d.reason))}</p>
                <span class="badge ${d.status === "open" || d.status === "frozen" ? "badge-danger" : "badge-verified"}">${d.status === "open" ? t("adminComplaintsTitle") : t("status_" + d.status)}</span>
                ${d.status === "frozen" ? `<button class="btn btn-soft btn-sm" data-resolve="${escapeHtml(d.booking_id || d.id)}" style="margin-inline-start:8px;">${t("resolveDispute")}</button>` : ""}
              </div>
            `;
              })
              .join("")}
          </div>
        </div>

        <div class="surface-card" style="margin-bottom:24px;">
          <h2 class="flush-title">${icon("receipt")} ${t("adminReceiptQueueTitle")}</h2>
          ${
            (state.receipts || []).length === 0
              ? `<p class="section-desc">${t("adminReceiptEmpty")}</p>`
              : (state.receipts || [])
                  .map((r) => {
                    const safeImg = typeof r.receipt_image === "string" && r.receipt_image.startsWith("data:image/") ? r.receipt_image : "";
                    const badgeCls = r.status === "approved" ? "badge-verified" : r.status === "rejected" ? "badge-danger" : "badge-gold";
                    const badgeTxt = r.status === "approved" ? t("receiptApprovedBadge") : r.status === "rejected" ? t("receiptRejectedBadge") : t("receiptPendingBadge");
                    return `
              <div class="notebook-card" style="padding:16px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                <div>
                  <strong>${escapeHtml(r.user_name || "User")}</strong> — <span class="badge badge-neutral">${escapeHtml(r.purpose)}</span> • <strong>${Number(r.amount_dzd || 0)} ${t("currency")}</strong>
                  <div class="section-desc" style="margin-top:4px; font-size:0.86rem;">${t("receiptTxLabel")}: <code>${escapeHtml(r.tx_number)}</code> • <span class="badge ${badgeCls}">${escapeHtml(badgeTxt)}</span></div>
                </div>
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                  ${safeImg ? `<img src="${safeImg}" alt="Receipt" style="width:56px; height:56px; object-fit:cover; border-radius:6px; border:1px solid var(--border);" />` : ""}
                  ${r.status === "pending_review" ? `
                    <button type="button" class="btn btn-primary btn-sm" data-approve-receipt="${escapeHtml(r.id)}">${t("approveReceiptBtn")}</button>
                    <button type="button" class="btn btn-danger btn-sm" data-reject-receipt="${escapeHtml(r.id)}">${t("rejectReceiptBtn")}</button>
                  ` : ""}
                </div>
              </div>
            `;
                  })
                  .join("")
          }
        </div>

        <div class="surface-card" style="margin-bottom:24px;">
          <h2 style="margin-top:0;">${t("adminTeacherRequestsTitle")} (${(state.adminTeacherRequests || []).length})</h2>
          ${(state.adminTeacherRequests || []).length === 0 ? `<p class="section-desc">${t("noTeacherRequests")}</p>` :
            state.adminTeacherRequests.map((r) => `<div class="notebook-card" style="padding:12px 16px;margin-bottom:8px;">
              <strong dir="ltr">${escapeHtml(r.contact_email)}</strong>
              <span class="section-desc"> • ${escapeHtml(r.subject_id ? getSubject(r.subject_id)[state.lang] : "—")} • ${escapeHtml(r.level_id ? getLevel(r.level_id)[state.lang] : "—")}${r.wilaya_code ? " • " + Number(r.wilaya_code) : ""} • ${escapeHtml(String(r.created_at || "").slice(0, 10))}</span>
              ${r.note ? `<p class="section-desc" style="margin:6px 0 0;">${escapeHtml(r.note)}</p>` : ""}
            </div>`).join("")}
        </div>

        <div class="surface-card" style="margin-bottom:24px;">
          <h2 style="margin-top:0;">📢 ${t("adminAdsTitle")}</h2>
          <p class="section-desc" style="margin-bottom:14px;">${t("noAdsInPrivateNote")}</p>
          <form id="admin-add-ad-form" style="display:grid; gap:10px; margin-bottom:16px;">
            <input type="hidden" id="ad-id-input" />
            <div class="grid-2" style="gap:10px;">
              <input class="form-control" id="ad-title-input" placeholder="${t("adTitleLabel")}" maxlength="120" required />
              <input class="form-control" id="ad-body-input" placeholder="${t("adBodyLabel")}" maxlength="240" />
              <input class="form-control" id="ad-link-input" type="url" pattern="https://.*" placeholder="${t("adLinkLabel")}" dir="ltr" />
              <input class="form-control" id="ad-image-input" type="url" pattern="https://.*" placeholder="${t("adImageLabel")}" dir="ltr" />
              <label>${t("adStartLabel")}<input class="form-control" id="ad-start-input" type="date" /></label>
              <label>${t("adEndLabel")}<input class="form-control" id="ad-end-input" type="date" /></label>
              <input class="form-control" id="ad-price-input" type="number" value="8000" min="0" step="500" placeholder="${t("adPriceLabel")}" />
            </div>
            <fieldset style="border:1px solid var(--border);border-radius:10px;"><legend>${t("adPagesLabel")}</legend>
              ${[["all",t("adAllPages")],["home","Home"],["search",t("navSearch")],["exams",t("examsTitle")],["teacher","Teacher"],["pricing",t("navPricing")],["about",t("navAbout")]].map(([v,l])=>`<label style="margin-inline-end:12px;"><input type="checkbox" class="ad-page" value="${v}" ${v==="all"?"checked":""} /> ${l}</label>`).join("")}
            </fieldset>
            <label><input type="checkbox" id="ad-active-input" checked /> ${t("adActiveLabel")}</label>
            <label><input type="checkbox" id="ad-minor-safe" required /> ${t("adMinorSafeCheck")}</label>
            <button type="submit" class="btn btn-primary btn-sm" style="width:fit-content;">${t("publishAdBtn")}</button>
          </form>
          <div style="display:grid; gap:8px;">
            ${(state.adminBanners||[]).map((ad)=>`
              <div class="notebook-card" style="padding:12px 16px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <div><span class="badge ${ad.active?"badge-verified":"badge-neutral"}">${ad.active?t("adActiveLabel"):t("adOffBtn")}</span>
                <strong style="margin-inline-start:8px;">${escapeHtml(ad.title)}</strong>
                <span class="section-desc"> ${escapeHtml(ad.pages)} • ${Number(ad.price_dzd||0)} ${t("currency")} • ${String(ad.starts_at||"").slice(0,10)} → ${String(ad.ends_at||"").slice(0,10)}</span></div>
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-soft btn-sm" data-edit-ad="${escapeHtml(ad.id)}">${t("adEditBtn")}</button>
                  <button class="btn btn-soft btn-sm" data-toggle-ad="${escapeHtml(ad.id)}" data-active="${ad.active?0:1}">${ad.active?t("adOffBtn"):t("adOnBtn")}</button>
                  <button class="btn btn-danger btn-sm" data-del-ad="${escapeHtml(ad.id)}">${t("adDeleteBtn")}</button>
                </div></div>`).join("")}
          </div>
        </div>

        <div class="surface-card">
          <h2 class="flush-title">${icon("lock")} ${t("footerPrivacy")}</h2>
          <div style="display:grid; gap:10px;">
            ${stats.recentUsers
              .map(
                (u) => `
              <div class="notebook-card" style="padding:14px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <div>
                  <strong>${escapeHtml(u.name)}</strong>
                  <span class="badge badge-neutral" style="margin-inline-start:8px;" dir="ltr">${escapeHtml(u.maskedEmail)}</span>
                </div>
                <div style="display:flex; gap:8px; align-items:center;">
                  <span class="badge badge-gold">${escapeHtml(u.role)}</span>
                  <span class="badge badge-neutral">${escapeHtml(u.createdAt)}</span>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    }

    app.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-header">
            <h1 class="section-title">${t("navDashboard")}</h1>
            ${
              state.currentUser
                ? `<span class="badge badge-gold">${escapeHtml(state.currentUser.name)} — ${t("role" + activeRole.charAt(0).toUpperCase() + activeRole.slice(1))}</span>`
                : `<a href="#/auth" class="btn btn-primary btn-sm">${t("navAuth")}</a>`
            }
          </div>
          ${state.currentUser ? roleBody : `<div class="surface-card"><p class="section-desc">${t("loginRequiredBooking")}</p></div>`}
          ${
            state.currentUser
              ? `<div class="surface-card" style="margin-top:24px; max-width:520px;">
                  <h3 class="flush-title">${icon("lock")} ${t("changePasswordTitle")}</h3>
                  <form id="change-pw-form">
                    <div class="form-group">
                      <label class="form-label" for="p-old-pw">${t("currentPasswordLabel")}</label>
                      <input type="password" class="form-control" id="p-old-pw" required />
                    </div>
                    <div class="grid-2" style="gap:10px;">
                      <div class="form-group">
                        <label class="form-label" for="p-new-pw">${t("newPasswordLabel")}</label>
                        <input type="password" class="form-control" id="p-new-pw" minlength="6" required />
                      </div>
                      <div class="form-group">
                        <label class="form-label" for="p-confirm-pw">${t("confirmPasswordLabel")}</label>
                        <input type="password" class="form-control" id="p-confirm-pw" minlength="6" required />
                      </div>
                    </div>
                    <button type="submit" class="btn btn-primary btn-sm">${t("updatePasswordBtn")}</button>
                  </form>
                </div>`
              : ""
          }
        </div>
      </section>
    `;

    // Account role is fixed server-side at registration; no local switching.

    const sPhotoInput = document.getElementById("s-photo-input");
    if (sPhotoInput) {
      sPhotoInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        compressProfilePhoto(file, async (dataUrl, meta) => {
          const wa = document.getElementById("s-wa-input").value.trim();
          const res = await apiFetch("/api/bootstrap", { method: "POST", body: JSON.stringify({ whatsapp: wa, photoUrl: dataUrl }) });
          if (!res.ok) { showToast(t("photoSaveFailedMsg")); return; }
          await syncFromServer();
          showToast(t("profileSavedMsg") + profilePhotoCompressedNote(meta));
        }, profilePhotoErrorToast);
      });
      document.getElementById("s-save-profile-btn").addEventListener("click", async () => {
        const wa = document.getElementById("s-wa-input").value.trim();
        const res = await apiFetch("/api/bootstrap", { method: "POST", body: JSON.stringify({ whatsapp: wa }) });
        if (!res.ok) { showToast(t("photoSaveFailedMsg")); return; }
        await syncFromServer();
        showToast(t("profileSavedMsg"));
      });
    }

    const saveProfileBtn = document.getElementById("t-save-profile-btn");
    if (saveProfileBtn) {
      const myTeacherId = (state.currentUser && state.currentUser.teacherId) || "t1";
      const myTeacher = getTeacher(myTeacherId);
      const tInvSubmit = document.getElementById("t-inv-submit-btn");
      if (tInvSubmit) {
        let tInvDataUrl = "";
        const tInvInput = document.getElementById("t-inv-receipt-input");
        if (tInvInput) {
          tInvInput.addEventListener("change", (e) => {
            compressImageFile(e.target.files[0], (dataUrl) => {
              tInvDataUrl = dataUrl;
            });
          });
        }
        tInvSubmit.addEventListener("click", async () => {
          const txNumber = (document.getElementById("t-inv-tx")?.value || "").trim();
          const commissionAmount = Number(document.getElementById("t-inv-amount")?.value || 0);
          if (!txNumber || !tInvDataUrl || !(commissionAmount > 0)) {
            showToast(t("receiptMissingErr"));
            return;
          }
          const receiptHash = await sha256Hex(tInvDataUrl);
          const recRes = await apiFetch("/api/payments/receipt", {
            method: "POST",
            body: JSON.stringify({
              purpose: "teacher_invoice",
              amountDzd: commissionAmount,
              txNumber,
              receiptHash,
              receiptImage: tInvDataUrl
            })
          });
          if (!recRes.ok) {
            showToast(recRes.status === 409 ? t("receiptDuplicateErr") : (recRes.data.error || "Receipt error"));
            return;
          }
          showToast(t("receiptSubmittedOk"));
          await syncFromServer();
        });
      }

      const tPhotoInput = document.getElementById("t-photo-input");
      if (tPhotoInput) {
        tPhotoInput.addEventListener("change", (e) => {
          const file = e.target.files[0];
          e.target.value = "";
          compressProfilePhoto(file, async (dataUrl, meta) => {
            const res = await apiFetch("/api/bootstrap", { method: "POST", body: JSON.stringify({ photoUrl: dataUrl }) });
            if (!res.ok) { showToast(t("photoSaveFailedMsg")); return; }
            await syncFromServer();
            showToast(t("profileSavedMsg") + profilePhotoCompressedNote(meta));
          }, profilePhotoErrorToast);
        });
      }
      const tIdPhotoInput = document.getElementById("t-idphoto-input");
      if (tIdPhotoInput) {
        tIdPhotoInput.addEventListener("change", (e) => {
          showToast(t("idAutoCheckingMsg"));
          verifyIdCardLocally(e.target.files[0], (result) => {
            if (!result.passed) {
              showToast(t("idAutoFailedMsg"));
              return;
            }
            myTeacher.idHash = result.hash;
            delete myTeacher.idPhotoUrl;
            saveState();
            renderDashboard();
            showToast(t("idAutoPassedMsg"));
          });
        });
      }
      const diplomaInput = document.getElementById("t-diploma-input");
      if (diplomaInput) diplomaInput.addEventListener("change", () => {
        const file = diplomaInput.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          const res = await apiFetch("/api/teacher/documents", { method: "POST", body: JSON.stringify({ docType: "diploma", mimeType: file.type, byteSize: file.size, dataBase64: String(reader.result).split(",")[1] || "" }) });
          showToast(res.ok ? t("docUploadedMsg") : (res.data.error || t("diplomaUploadLabel")));
        };
        reader.readAsDataURL(file);
      });
      document.querySelectorAll(".t-24h-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          const hr = chip.dataset.hour;
          myTeacher.slots.push({ id: "s" + Date.now(), ar: hr, fr: hr, en: hr });
          saveState();
          showToast(hr);
        });
      });
      const autoEvBtn = document.getElementById("t-auto-evening-btn");
      if (autoEvBtn) {
        autoEvBtn.addEventListener("click", () => {
          ["17:00", "18:00", "19:00", "20:00", "21:00", "22:00"].forEach((hr, idx) => {
            myTeacher.slots.push({ id: "s_ev_" + idx + "_" + Date.now(), ar: hr, fr: hr, en: hr });
          });
          saveState();
          showToast(t("profileSavedMsg"));
        });
      }
      const auto24Btn = document.getElementById("t-auto-24h-btn");
      if (auto24Btn) {
        auto24Btn.addEventListener("click", () => {
          Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0") + ":00").forEach((hr, idx) => {
            myTeacher.slots.push({ id: "s_24_" + idx + "_" + Date.now(), ar: hr, fr: hr, en: hr });
          });
          saveState();
          showToast(t("profileSavedMsg"));
        });
      }
      saveProfileBtn.addEventListener("click", async () => {
        const newPrice = Number(document.getElementById("t-edit-price").value);
        const newWa = document.getElementById("t-edit-wa").value.trim();
        const newIdDoc = (document.getElementById("t-edit-iddoc")?.value || "").trim();
        const checkedSubjs = Array.from(document.querySelectorAll(".t-subj-chk:checked")).map((el) => el.value);
        if (checkedSubjs.length > 0) myTeacher.subjects = checkedSubjs;
        if (newPrice >= 200) myTeacher.priceDzd = newPrice;
        myTeacher.groupEnabled = document.getElementById("t-group-enabled")?.checked;
        myTeacher.groupPriceDzd = Number(document.getElementById("t-group-price")?.value || 0);
        myTeacher.groupMax = Number(document.getElementById("t-group-max")?.value || 8);
        myTeacher.whatsapp = newWa;
        const res = await apiFetch("/api/bootstrap", { method: "POST", body: JSON.stringify({ whatsapp: newWa, subjects: myTeacher.subjects, priceIndividual: myTeacher.priceDzd, priceGroup: myTeacher.groupPriceDzd, groupEnabled: myTeacher.groupEnabled, groupMax: myTeacher.groupMax }) });
        if (!res.ok) { showToast(t("photoSaveFailedMsg")); return; }
        await syncFromServer();
        myTeacher.idDoc = newIdDoc;
        if (state.currentUser) state.currentUser.whatsapp = newWa;
        saveState();
        showToast(t("profileSavedMsg"));
      });
      document.getElementById("t-add-cert-btn").addEventListener("click", () => {
        const val = document.getElementById("t-add-cert").value.trim();
        if (val) {
          ["ar", "fr", "en"].forEach((lng) => {
            if (!myTeacher.certificates[lng]) myTeacher.certificates[lng] = [];
            myTeacher.certificates[lng].push(val);
          });
          document.getElementById("t-add-cert").value = "";
          saveState();
          showToast(t("profileSavedMsg"));
        }
      });
      document.getElementById("t-add-slot-btn").addEventListener("click", () => {
        const dayParts = (document.getElementById("t-slot-day")?.value || "السبت|Samedi|Saturday").split("|");
        const fromT = document.getElementById("t-slot-from")?.value || "";
        const toT = document.getElementById("t-slot-to")?.value || "";
        if (!fromT || !toT || toT <= fromT) {
          showToast(t("invalidTimeRangeMsg"));
          return;
        }
        const range = `${fromT} — ${toT}`;
        myTeacher.slots.push({
          id: "s" + Date.now(),
          ar: `${dayParts[0]} ${range}`,
          fr: `${dayParts[1]} ${range}`,
          en: `${dayParts[2]} ${range}`
        });
        saveState();
        renderDashboard();
        showToast(t("profileSavedMsg"));
      });
      document.querySelectorAll("[data-del-slot]").forEach((delBtn) => {
        delBtn.addEventListener("click", () => {
          myTeacher.slots = myTeacher.slots.filter((sl) => sl.id !== delBtn.dataset.delSlot);
          saveState();
          renderDashboard();
        });
      });
    }

    const adminAdForm = document.getElementById("admin-add-ad-form");
    if (adminAdForm) {
      const post=async(body)=>{const r=await apiFetch("/api/bootstrap",{method:"POST",body:JSON.stringify(body)});if(r.ok){showToast(t("adSavedMsg"));await syncFromServer();}else showToast(r.data.error||"Error");};
      adminAdForm.addEventListener("submit",async(e)=>{e.preventDefault();
        await post({action:"banner_save",id:document.getElementById("ad-id-input").value||undefined,
        title:document.getElementById("ad-title-input").value,body:document.getElementById("ad-body-input").value,
        linkUrl:document.getElementById("ad-link-input").value,imageUrl:document.getElementById("ad-image-input").value,
        startsAt:document.getElementById("ad-start-input").value,endsAt:document.getElementById("ad-end-input").value,
        priceDzd:Number(document.getElementById("ad-price-input").value)||0,
        pages:[...document.querySelectorAll(".ad-page:checked")].map(x=>x.value),
        active:document.getElementById("ad-active-input").checked,minorSafe:document.getElementById("ad-minor-safe").checked});});
      document.querySelectorAll("[data-del-ad]").forEach(b=>b.onclick=()=>post({action:"banner_delete",id:b.dataset.delAd}));
      document.querySelectorAll("[data-toggle-ad]").forEach(b=>b.onclick=()=>post({action:"banner_toggle",id:b.dataset.toggleAd,active:b.dataset.active==="1"}));
      document.querySelectorAll("[data-edit-ad]").forEach(b=>b.onclick=()=>{const ad=state.adminBanners.find(x=>x.id===b.dataset.editAd);if(!ad)return;
        const set=(id,v)=>document.getElementById(id).value=v||"";
        set("ad-id-input",ad.id);set("ad-title-input",ad.title);set("ad-body-input",ad.body);set("ad-link-input",ad.link_url);set("ad-image-input",ad.image_url);
        set("ad-start-input",String(ad.starts_at||"").slice(0,10));set("ad-end-input",String(ad.ends_at||"").slice(0,10));set("ad-price-input",ad.price_dzd);
        document.getElementById("ad-active-input").checked=!!ad.active;document.getElementById("ad-minor-safe").checked=!!ad.minor_safe;
        document.querySelectorAll(".ad-page").forEach(x=>x.checked=String(ad.pages).split(",").includes(x.value));
        adminAdForm.scrollIntoView({behavior:"smooth"});});
    }

    const changePwForm = document.getElementById("change-pw-form");
    if (changePwForm) {
      changePwForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const oldPassword = document.getElementById("p-old-pw").value;
        const newPassword = document.getElementById("p-new-pw").value;
        const confirmPw = document.getElementById("p-confirm-pw").value;
        if (newPassword.length < 6) {
          showToast(t("invalidPasswordMsg"));
          return;
        }
        if (newPassword !== confirmPw) {
          showToast(t("passwordMismatchMsg"));
          return;
        }
        const res = await apiFetch("/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify({ oldPassword, newPassword })
        });
        if (!res.ok) {
          showToast(res.data.error === "wrong_current_password" ? t("wrongCredentialsMsg") : (res.data.error || t("wrongCredentialsMsg")));
          return;
        }
        changePwForm.reset();
        showToast(t("passwordUpdatedMsg"));
      });
    }

    app.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.dashboardTab = btn.dataset.tab;
        saveState();
        renderDashboard();
      });
    });

    const addChildForm = document.getElementById("add-child-form");
    if (addChildForm) {
      addChildForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = document.getElementById("new-child-input").value.trim();
        if (val) {
          state.children.push({ ar: val, fr: val, en: val });
          saveState();
          renderDashboard();
        }
      });
    }

    app.querySelectorAll("[data-dispute]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const reason = document.getElementById(`complaint-${btn.dataset.dispute}`)?.value.trim();
        if (!reason) { showToast(t("complaintReasonLabel")); return; }
        const res = await apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ action: "complaint", bookingId: btn.dataset.dispute, reason }) });
        showToast(res.ok ? t("complaintDoneMsg") : (res.data.error || t("reportIssue")));
        if (res.ok) await syncFromServer();
      });
    });
    app.querySelectorAll("[data-cancel-booking]").forEach((btn) => btn.addEventListener("click", async () => {
      const res = await apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ action: "cancel", bookingId: btn.dataset.cancelBooking }) });
      if (res.ok) await syncFromServer();
    }));
    app.querySelectorAll("[data-complete]").forEach((btn) => btn.addEventListener("click", async () => {
      const res = await apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ action: "complete", bookingId: btn.dataset.complete }) });
      if (res.ok) await syncFromServer(); else showToast(res.data.error || t("completeSessionBtn"));
    }));

    app.querySelectorAll("[data-rate]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.rate;
        const res = await apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ action: "review", bookingId: id, rating: Number(document.getElementById(`rate-${id}`)?.value || 5), comment: document.getElementById(`review-${id}`)?.value || "" }) });
        showToast(res.ok ? t("reviewDoneMsg") : (res.data.error || t("rateSession")));
        if (res.ok) await syncFromServer();
      });
    });

    app.querySelectorAll("[data-accept]").forEach((btn) => btn.addEventListener("click", async () => {
      const res = await apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ action: "accept", bookingId: btn.dataset.accept }) });
      if (res.ok) await syncFromServer(); else showToast(res.data.error || t("acceptBtn"));
    }));
    app.querySelectorAll("[data-reject]").forEach((btn) => btn.addEventListener("click", async () => {
      const res = await apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ action: "reject", bookingId: btn.dataset.reject }) });
      if (res.ok) await syncFromServer();
    }));

    app.querySelectorAll("[data-send-msg]").forEach((btn) => btn.addEventListener("click", async () => {
      const id = btn.dataset.sendMsg;
      const text = document.getElementById(`msg-${id}`)?.value.trim();
      if (!text) return;
      const res = await apiFetch("/api/bookings", { method: "POST", body: JSON.stringify({ action: "message", bookingId: id, text }) });
      if (!res.ok) { showToast(res.data.error === "phone_not_allowed_yet" ? t("phoneNotAllowedMsg") : res.data.error === "messaging_locked_until_confirmed" ? t("messagingLockedNote") : (res.data.error || t("sendMessageBtn"))); return; }
      await syncFromServer();
    }));
    app.querySelectorAll("[data-verify]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tid = btn.dataset.verify;
        const checks = Array.from(app.querySelectorAll(`.audit-chk-${tid}`));
        const reason = (document.getElementById(`audit-reason-${tid}`)?.value || "").trim();
        if ((checks.length > 0 && !checks.every((c) => c.checked)) || !reason) {
          showToast(t("verifyCompleteChecklistMsg"));
          return;
        }
        const res = await apiFetch("/api/admin/verify-teacher", { method: "POST", body: JSON.stringify({ teacherId: tid, action: "approved", reason }) });
        if (!res.ok) {
          showToast(res.data.error || "Verification error");
          return;
        }
        const tr = state.teachers.find((x) => x.id === tid);
        if (tr) tr.verified = "verified";
        state.verificationAuditLog.unshift({
          teacherId: tid,
          adminEmail: state.currentUser?.email || "admin",
          action: "approved",
          reason,
          decidedAt: new Date().toISOString()
        });
        await syncFromServer();
        showToast(t("verifiedBadge"));
      });
    });

    app.querySelectorAll("[data-reject-verify]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tid = btn.dataset.rejectVerify;
        const reason = (document.getElementById(`audit-reason-${tid}`)?.value || "").trim();
        if (!reason) {
          showToast(t("auditReasonLabel"));
          return;
        }
        const res = await apiFetch("/api/admin/verify-teacher", { method: "POST", body: JSON.stringify({ teacherId: tid, action: "rejected", reason }) });
        if (!res.ok) {
          showToast(res.data.error || "Verification error");
          return;
        }
        const tr = state.teachers.find((x) => x.id === tid);
        if (tr) {
          tr.verified = "rejected";
          state.verificationAuditLog.unshift({
            teacherId: tid,
            adminEmail: state.currentUser?.email || "admin",
            action: "rejected",
            reason,
            decidedAt: new Date().toISOString()
          });
          saveState();
          showToast(t("rejectedBadge"));
          renderDashboard();
        }
      });
    });

    app.querySelectorAll("[data-revoke-verify]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tid = btn.dataset.revokeVerify;
        const res = await apiFetch("/api/admin/verify-teacher", { method: "POST", body: JSON.stringify({ teacherId: tid, action: "revoked", reason: "Revoked by admin" }) });
        if (!res.ok) {
          showToast(res.data.error || "Revoke error");
          return;
        }
        const tr = state.teachers.find((x) => x.id === tid);
        if (tr) {
          tr.verified = "unverified";
          state.verificationAuditLog.unshift({
            teacherId: tid,
            adminEmail: state.currentUser?.email || "admin",
            action: "revoked",
            reason: "Revoked by admin",
            decidedAt: new Date().toISOString()
          });
          saveState();
          showToast(t("unverifiedBadge"));
          renderDashboard();
        }
      });
    });

    app.querySelectorAll("[data-resolve]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const res = await apiFetch("/api/admin/review-receipt", { method: "POST", body: JSON.stringify({ action: "resolve_complaint", bookingId: btn.dataset.resolve }) });
        if (res.ok) {
          await syncFromServer();
        }
      });
    });

    app.querySelectorAll("[data-approve-receipt]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const res = await apiFetch("/api/admin/review-receipt", {
          method: "POST",
          body: JSON.stringify({ receiptId: btn.dataset.approveReceipt, action: "approved" })
        });
        if (!res.ok) {
          showToast(res.data.error || "Review error");
          return;
        }
        showToast(t("receiptApprovedBadge"));
        await syncFromServer();
      });
    });

    app.querySelectorAll("[data-reject-receipt]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const res = await apiFetch("/api/admin/review-receipt", {
          method: "POST",
          body: JSON.stringify({ receiptId: btn.dataset.rejectReceipt, action: "rejected" })
        });
        if (!res.ok) {
          showToast(res.data.error || "Review error");
          return;
        }
        showToast(t("receiptRejectedBadge"));
        await syncFromServer();
      });
    });
  }

  /* ========================================================================
     PAGE: AUTHENTICATION (Phone & Gmail Registration / Login)
     ======================================================================== */
  function renderAuth() {
    const app = document.getElementById("app");
    if (getRoute().params.get("role") === "teacher") state.authSelectedRole = "teacher";
    const isReg = state.authMode === "register";
    const selectedRole = state.authSelectedRole || "student";
    const existingAccount = state.authExistingAccount || null;
    const authDraft = state.authDraft || {};

    const googleSvg = `
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
      </svg>
    `;

    app.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="auth-layout">
            <!-- Left Academic Showcase Panel -->
            <div class="auth-showcase">
              <div>
                <div style="display:flex; align-items:center; gap:12px; margin-bottom:20px;">
                  <img src="assets/logo.png" alt="${t("brandName")}" style="width:48px; height:48px; border-radius:12px; background:#FFFFFF; padding:4px;" />
                  <strong style="font-size:1.35rem;">${t("brandName")}</strong>
                </div>
                <div class="auth-showcase-badge" dir="ltr">${icon("lock")} @gmail.com</div>
                <h1 style="margin:16px 0 10px; font-size:1.65rem; line-height:1.35;">${t("authTitle")}</h1>
                <p style="margin:0; opacity:0.9; font-size:0.95rem;">${t("gmailSecurityNote")}</p>
              </div>

              <ul class="auth-perks">
                <li><span class="auth-perk-dot">${icon("check")}</span><span>${t("commuteNewDesc")}</span></li>
                <li><span class="auth-perk-dot">${icon("check")}</span><span>${t("step2Desc")}</span></li>
                <li><span class="auth-perk-dot">${icon("check")}</span><span>${t("step3Desc")}</span></li>
              </ul>
            </div>

            <!-- Right Gmail Registration & Login Card -->
            <div class="auth-card">
              <div class="auth-card-heading">
                <span class="auth-eyebrow">${t("authEyebrow")}</span>
                <h2>${isReg ? t("authRegisterTitle") : t("authLoginTitle")}</h2>
                <p>${isReg ? t("authRegisterSubtitle") : t("authLoginSubtitle")}</p>
              </div>
              ${isReg ? `<ol class="auth-steps" aria-label="${t("authRegisterTitle")}">
                <li class="is-active"><span>1</span>${t("authStepAccount")}</li>
                <li><span>2</span>${t("authStepDetails")}</li>
                <li class="${state.gmailOtpSent ? "is-active" : ""}"><span>3</span>${t("authStepVerify")}</li>
              </ol>` : ""}
              ${existingAccount ? `<div class="auth-existing-panel" role="alert">
                <div class="auth-existing-icon" aria-hidden="true">${icon("check")}</div>
                <div class="auth-existing-copy">
                  <strong tabindex="-1" id="auth-existing-title">${t("authEmailExistsTitle")}</strong>
                  <p>${t("authEmailExistsDesc")} <b>${t(existingAccount.role === "teacher" ? "roleTeacher" : "roleStudentParent")}</b></p>
                  <span class="auth-existing-email" dir="ltr">${escapeHtml(existingAccount.email)}</span>
                </div>
                <div class="auth-existing-actions">
                  <button type="button" class="btn btn-primary btn-sm" id="auth-existing-login-btn">${t("authGoLoginBtn")}</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="auth-existing-another-btn">${t("authUseAnotherEmailBtn")}</button>
                </div>
              </div>` : ""}
              <div class="tabs auth-tabs">
                <button type="button" class="tab-btn ${isReg ? "active" : ""}" id="auth-tab-register">${t("tabRegister")}</button>
                <button type="button" class="tab-btn ${!isReg ? "active" : ""}" id="auth-tab-login">${t("tabLogin")}</button>
              </div>

              <div id="google-btn-wrap" style="min-height:48px; display:flex; justify-content:center;">
                <button type="button" class="google-btn" id="quick-gmail-btn">
                  ${googleSvg}
                  <span>${t("continueGmailBtn")}</span>
                </button>
              </div>

              <div class="auth-divider"><span>${t("authOrDivider")}</span></div>

              <form id="auth-form" class="auth-form">
                ${
                  isReg
                    ? `<div class="form-group">
                        <label class="form-label" id="auth-role-label">${t("accountRoleLabel")}</label>
                        <div class="role-picker" role="group" aria-labelledby="auth-role-label" aria-describedby="auth-fixed-role-note">
                          <button type="button" class="role-option ${selectedRole === "student" ? "selected" : ""}" data-pick-role="student" aria-pressed="${selectedRole === "student"}"><span class="role-option-icon" aria-hidden="true">🎓</span><span class="role-option-copy"><span class="role-option-label">${t("roleStudentParent")}</span><small>${t("authRoleStudentDesc")}</small></span></button>
                          <button type="button" class="role-option ${selectedRole === "teacher" ? "selected" : ""}" data-pick-role="teacher" aria-pressed="${selectedRole === "teacher"}"><span class="role-option-icon" aria-hidden="true">📘</span><span class="role-option-copy"><span class="role-option-label">${t("roleTeacher")}</span><small>${t("authRoleTeacherDesc")}</small></span></button>
                        </div>
                        <div class="auth-fixed-role-note" id="auth-fixed-role-note"><span aria-hidden="true">${icon("lock")}</span><p><strong>${t("authFixedRoleTitle")}.</strong> ${t("authFixedRoleDesc")}</p></div>
                      </div>
                      <div class="auth-name-grid">
                        <div class="form-group">
                          <label class="form-label" for="a-first-name">${t("firstNameLabel")}</label>
                          <input type="text" autocomplete="given-name" class="form-control" id="a-first-name" value="${escapeHtml(authDraft.firstName || "")}" placeholder="${t("firstNamePlaceholder")}" required />
                        </div>
                        <div class="form-group">
                          <label class="form-label" for="a-last-name">${t("lastNameLabel")}</label>
                          <input type="text" autocomplete="family-name" class="form-control" id="a-last-name" value="${escapeHtml(authDraft.lastName || "")}" placeholder="${t("lastNamePlaceholder")}" required />
                        </div>
                      </div>`
                    : ""
                }

                <div class="form-group">
                  <label class="form-label" for="a-contact">${t("gmailLabel")}</label>
                  <input type="email" dir="ltr" autocomplete="email" inputmode="email" class="form-control auth-email-input" id="a-contact" value="${escapeHtml(existingAccount?.email || authDraft.email || "")}" placeholder="${t("gmailPlaceholder")}" required />
                  ${isReg ? `<button type="button" class="btn btn-soft auth-send-otp-btn" id="send-otp-btn"><span aria-hidden="true">✉️</span><span>${t("sendOtpBtn")}</span></button>` : ""}
                </div>

                ${
                  isReg
                    ? `<div class="form-group">
                        <label class="form-label" for="a-otp">${t("otpLabel")}</label>
                        <input type="text" dir="ltr" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}" class="form-control auth-otp-input" id="a-otp" placeholder="${t("otpPlaceholder")}" maxlength="6" required />
                        ${state.gmailOtpSent ? `<small class="auth-field-hint is-success">${icon("check")} ${t("authOtpReadyHint")}</small>` : ""}
                      </div>`
                    : ""
                }

                <div class="form-group">
                  <label class="form-label" for="a-password">${t("passwordLabel")}</label>
                  <input type="password" autocomplete="${isReg ? "new-password" : "current-password"}" class="form-control" id="a-password" placeholder="${t("passwordPlaceholder")}" required />
                </div>

                ${
                  isReg
                    ? `<div class="form-group">
                        <label class="form-label" for="a-whatsapp">${t("whatsappLabel")}</label>
                        <input type="tel" dir="ltr" autocomplete="tel" class="form-control" id="a-whatsapp" value="${escapeHtml(authDraft.whatsapp || "")}" placeholder="0550123456" />
                      </div>
                      <div class="form-group">
                        <label class="form-label">${t("profilePhotoLabel")}</label>
                        <div class="photo-upload-row">
                          <div class="photo-preview-box" id="a-photo-preview">
                            ${safeImgSrc(state.pendingAuthPhoto) ? `<img src="${safeImgSrc(state.pendingAuthPhoto)}" alt="" class="user-avatar-img" />` : "👤"}
                          </div>
                          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                            ${t("choosePhotoBtn")}
                            <input type="file" id="a-photo-input" accept="image/*" style="display:none;" />
                          </label>
                        </div>
                      </div>`
                    : ""
                }

                ${
                  isReg && selectedRole === "student"
                    ? `<div class="surface-card" style="padding:12px;margin-bottom:14px"><strong>${t("guardianTitle")}</strong><p class="section-desc">${t("guardianDesc")}</p>
                      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="a-is-minor" /> ${t("isMinorLabel")}</label>
                      <div id="a-guardian-fields" style="display:none;gap:8px;margin-top:10px">
                        <div class="form-group"><label class="form-label" for="a-guardian-name">${t("guardianNameLabel")}</label><input class="form-control" id="a-guardian-name" autocomplete="name" /></div>
                        <div class="form-group"><label class="form-label" for="a-guardian-wa">${t("guardianWhatsappLabel")}</label><input class="form-control" id="a-guardian-wa" dir="ltr" type="tel" autocomplete="tel" /></div>
                        <label style="display:flex;gap:8px"><input type="checkbox" id="a-guardian-consent" /> ${t("guardianConsentLabel")}</label>
                      </div></div>`
                    : ""
                }
                ${
                  isReg && selectedRole === "teacher"
                    ? `<div id="teacher-extra-fields">
                        <div class="grid-2" style="gap:12px;">
                          <div class="form-group">
                            <label class="form-label" for="a-wilaya">${t("wilayaLabel")}</label>
                            <select class="form-control" id="a-wilaya">
                              ${(window.MADRASATI_DATA.wilayas || []).map((w) => `<option value="${w.code}">${w.code} — ${escapeHtml(w[state.lang] || w.ar)}</option>`).join("")}
                            </select>
                          </div>
                          <div class="form-group">
                            <label class="form-label" for="a-price">${t("hourlyPriceLabel")}</label>
                            <input type="number" class="form-control" id="a-price" value="1200" min="500" max="5000" step="50" />
                          </div>
                        </div>
                        <div class="form-group">
                          <label class="form-label" for="a-subject">${t("subjectLabel")}</label>
                          <select class="form-control" id="a-subject">
                            ${window.MADRASATI_DATA.subjects.map((s) => `<option value="${s.id}">${s.symbol} — ${s[state.lang]}</option>`).join("")}
                          </select>
                        </div>
                        <div class="form-group">
                          <label class="form-label">${t("filterLevel")}</label>
                          <div style="display:flex; flex-wrap:wrap; gap:8px;">
                            ${window.MADRASATI_DATA.levels.map((lv) => `<label style="display:inline-flex; align-items:center; gap:5px; font-size:0.86rem;"><input type="checkbox" class="a-level-chk" value="${lv.id}" ${lv.id === "bac" || lv.id === "high" ? "checked" : ""} /> ${escapeHtml(lv[state.lang])}</label>`).join("")}
                          </div>
                        </div>
                        <div class="form-group">
                          <label class="form-label" for="a-diploma">${t("certificatesTitle")}</label>
                          <input type="text" class="form-control" id="a-diploma" placeholder="${t("certPlaceholder")}" />
                        </div>
                        <div class="form-group">
                          <label class="form-label">${t("idPhotoUploadLabel")}</label>
                          <div class="photo-upload-row">
                            <div class="photo-preview-box" id="a-idphoto-preview" style="width:96px; height:60px;">
                              ${state.pendingAuthIdHash ? "✓" : ID_CARD_SVG}
                            </div>
                            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                              📷 ${t("captureIdBtn")}
                              <input type="file" id="a-idphoto-input" accept="image/*" capture="environment" style="display:none;" />
                            </label>
                          </div>
                          <div id="a-idphoto-status" style="font-size:0.82rem; color:var(--green-accent); margin-top:6px;">${state.pendingAuthIdHash ? escapeHtml(t("idAutoPassedMsg")) : ""}</div>
                        </div>
                      </div>`
                    : !isReg
                      ? `<div style="margin-bottom:14px;">
                          <button type="button" class="btn btn-ghost btn-sm" id="forgot-pw-btn">${t("forgotPasswordLink")}</button>
                        </div>`
                      : ""
                }

                ${
                  isReg
                    ? `<div class="form-group auth-accept-row">
                        <input type="checkbox" id="a-accept-policies" required />
                        <span class="auth-accept-copy">
                          <label for="a-accept-policies">${t("acceptPoliciesLabel")}</label>
                          <span class="auth-accept-links">
                            <a href="#/terms">${t("footerTerms")}</a>،
                            <a href="#/refund-policy">${t("footerRefund")}</a>،
                            <a href="#/privacy">${t("footerPrivacy")}</a>
                          </span>
                        </span>
                      </div>`
                    : ""
                }

                <button type="submit" class="btn btn-primary auth-submit-btn">${isReg ? t(selectedRole === "teacher" ? "authRegisterTeacherBtn" : "authRegisterStudentBtn") : t("loginSubmitBtn")}</button>
              </form>
            </div>
          </div>
        </div>
      </section>
    `;

    const captureAuthDraft = () => {
      state.authDraft = {
        firstName: document.getElementById("a-first-name")?.value || state.authDraft?.firstName || "",
        lastName: document.getElementById("a-last-name")?.value || state.authDraft?.lastName || "",
        email: document.getElementById("a-contact")?.value.trim() || state.authDraft?.email || "",
        whatsapp: document.getElementById("a-whatsapp")?.value || state.authDraft?.whatsapp || ""
      };
    };
    document.getElementById("auth-tab-register").addEventListener("click", () => {
      captureAuthDraft();
      state.authMode = "register";
      renderAuth();
    });
    document.getElementById("auth-tab-login").addEventListener("click", () => {
      captureAuthDraft();
      state.authMode = "login";
      renderAuth();
    });
    document.getElementById("auth-existing-login-btn")?.addEventListener("click", () => {
      const email = state.authExistingAccount?.email || "";
      state.authDraft = { ...(state.authDraft || {}), email };
      state.authExistingAccount = null;
      state.authMode = "login";
      renderAuth();
      document.getElementById("a-password")?.focus();
    });
    document.getElementById("auth-existing-another-btn")?.addEventListener("click", () => {
      state.authExistingAccount = null;
      state.authDraft = { ...(state.authDraft || {}), email: "" };
      state.gmailOtpSent = false;
      renderAuth();
      document.getElementById("a-contact")?.focus();
    });
    document.getElementById("a-contact")?.addEventListener("input", (e) => {
      if (state.authExistingAccount && e.target.value.trim().toLowerCase() !== state.authExistingAccount.email) {
        state.authExistingAccount = null;
        document.querySelector(".auth-existing-panel")?.remove();
      }
      state.gmailOtpSent = false;
    });

    app.querySelectorAll("[data-pick-role]").forEach((btn) => {
      btn.addEventListener("click", () => {
        captureAuthDraft();
        state.authSelectedRole = btn.dataset.pickRole;
        renderAuth();
      });
    });

    const forgotBtn = document.getElementById("forgot-pw-btn");
    if (forgotBtn) {
      forgotBtn.addEventListener("click", () => showToast(t("resetSentMsg")));
    }

    const handleGoogleCredential = async (response) => {
      // Server verifies Google and returns the account's fixed role; the
      // role selected here only applies when the account is first created.
      const res = await apiFetch("/api/bootstrap", { method: "POST", body: JSON.stringify({
        action: "google_auth", credential: response.credential, role: selectedRole,
        wilayaCode: Number(document.getElementById("a-wilaya")?.value || 16),
        subjectId: document.getElementById("a-subject")?.value || "math",
        levels: Array.from(document.querySelectorAll(".a-level-chk:checked")).map((el) => el.value),
        priceDzd: Number(document.getElementById("a-price")?.value || 1200),
        diploma: document.getElementById("a-diploma")?.value.trim() || "",
        photoUrl: state.pendingAuthPhoto || ""
      }) });
      if (!res.ok) { showToast(t(res.data.error === "invalid_photo" ? "photoInvalidMsg" : "wrongCredentialsMsg")); return; }
      state.pendingAuthPhoto = null;
      state.pendingAuthIdHash = null;
      state.authExistingAccount = null;
      state.authDraft = {};
      state.gmailOtpSent = false;
      await syncFromServer();
      showToast(t("welcomeUserMsg"));
      const target = state.pendingBookingRedirect || "#/dashboard";
      state.pendingBookingRedirect = null;
      navigate(target);
    };

    const clientId = window.MADRASATI_GOOGLE_CLIENT_ID || "";
    if (clientId && window.google && window.google.accounts && window.google.accounts.id) {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleCredential
      });
      const wrap = document.getElementById("google-btn-wrap");
      if (wrap) {
        wrap.innerHTML = "";
        const btnWidth = Math.min(340, Math.max(240, (wrap.clientWidth || 300) - 4));
        window.google.accounts.id.renderButton(wrap, {
          locale: state.lang,
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          width: btnWidth
        });
      }
    }

    const quickGmailBtn = document.getElementById("quick-gmail-btn");
    if (quickGmailBtn) {
      quickGmailBtn.addEventListener("click", () => {
        if (clientId && window.google && window.google.accounts && window.google.accounts.id) {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: handleGoogleCredential
          });
          window.google.accounts.id.prompt();
          return;
        }
        showToast(t("googleClientMissingMsg"));
        const emailInput = document.getElementById("a-contact");
        if (emailInput) emailInput.focus();
      });
    }

    const minorChk = document.getElementById("a-is-minor");
    if (minorChk) minorChk.addEventListener("change", () => { document.getElementById("a-guardian-fields").style.display = minorChk.checked ? "grid" : "none"; });
    const aPhotoInput = document.getElementById("a-photo-input");
    if (aPhotoInput) {
      aPhotoInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        compressProfilePhoto(file, (dataUrl, meta) => {
          state.pendingAuthPhoto = dataUrl;
          const prev = document.getElementById("a-photo-preview");
          if (prev) prev.innerHTML = `<img src="${dataUrl}" alt="" class="user-avatar-img" />`;
          if (meta.originalBytes > meta.compressedBytes) {
            showToast(t("photoCompressedMsg") + profilePhotoCompressedNote(meta));
          }
        }, profilePhotoErrorToast);
      });
    }

    const aIdPhotoInput = document.getElementById("a-idphoto-input");
    if (aIdPhotoInput) {
      aIdPhotoInput.addEventListener("change", (e) => {
        showToast(t("idAutoCheckingMsg"));
        verifyIdCardLocally(e.target.files[0], (result) => {
          const prev = document.getElementById("a-idphoto-preview");
          const statusEl = document.getElementById("a-idphoto-status");
            if (!result.passed) {
            state.pendingAuthIdHash = null;
            if (prev) prev.innerHTML = ID_CARD_SVG;
            if (statusEl) {
              statusEl.style.color = "var(--danger-text)";
              statusEl.textContent = t("idAutoFailedMsg");
            }
            showToast(t("idAutoFailedMsg"));
            return;
          }
          state.pendingAuthIdHash = result.hash;
          if (prev) prev.textContent = "✓";
          if (statusEl) {
            statusEl.style.color = "var(--green-accent)";
            statusEl.textContent = t("idAutoPassedMsg");
          }
          showToast(t("idAutoPassedMsg"));
        });
      });
    }

    const sendOtpBtn = document.getElementById("send-otp-btn");
    if (sendOtpBtn) {
      sendOtpBtn.addEventListener("click", async () => {
        const contact = document.getElementById("a-contact").value.trim();
        if (!/^[^\s@]+@gmail\.com$/i.test(contact)) {
          showToast(t("gmailOnlyMsg"));
          return;
        }
        const res = await apiFetch("/api/auth/otp", { method: "POST", body: JSON.stringify({ email: contact }) });
        if (!res.ok) {
          showToast(res.data.error === "email_sender_not_configured" ? t("otpUnavailableMsg") : (res.data.error || t("gmailOnlyMsg")));
          return;
        }
        state.gmailOtpSent = true;
        showToast(`${t("otpSentMsg")}${res.data.demoOtp ? ` (${res.data.demoOtp})` : ""}`);
      });
    }

    document.getElementById("auth-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const contact = document.getElementById("a-contact").value.trim();
      const password = document.getElementById("a-password").value;

      if (!/^[^\s@]+@gmail\.com$/i.test(contact)) {
        showToast(t("gmailOnlyMsg"));
        return;
      }
      if (password.length < 6) {
        showToast(t("invalidPasswordMsg"));
        return;
      }

      if (isReg) {
        const accepted = document.getElementById("a-accept-policies")?.checked;
        if (!accepted) {
          showToast(t("acceptPoliciesRequiredMsg"));
          return;
        }
        const firstName = (document.getElementById("a-first-name")?.value || "").trim();
        const lastName = (document.getElementById("a-last-name")?.value || "").trim();
        const name = `${firstName} ${lastName}`.trim();
        const otpVal = (document.getElementById("a-otp")?.value || "").trim();
        const whatsapp = (document.getElementById("a-whatsapp")?.value || "").trim();
        const photoUrl = state.pendingAuthPhoto || "";
        const idHash = state.pendingAuthIdHash || "";
        const res = await apiFetch("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name,
            firstName,
            lastName,
            email: contact,
            password,
            otp: otpVal,
            role: selectedRole,
            whatsapp,
            isMinor: document.getElementById("a-is-minor")?.checked || false,
            guardianName: document.getElementById("a-guardian-name")?.value.trim() || "",
            guardianWhatsapp: document.getElementById("a-guardian-wa")?.value.trim() || "",
            guardianConsent: document.getElementById("a-guardian-consent")?.checked || false,
            photoUrl,
            idHash,
            wilayaCode: Number(document.getElementById("a-wilaya")?.value || 16),
            subjectId: document.getElementById("a-subject")?.value || "math",
            levels: Array.from(document.querySelectorAll(".a-level-chk:checked")).map((el) => el.value),
            diploma: document.getElementById("a-diploma")?.value.trim() || "",
            priceDzd: Number(document.getElementById("a-price")?.value || 1200)
          })
        });
        if (!res.ok) {
          if (res.data.error === "email_exists") {
            state.authExistingAccount = {
              email: contact.toLowerCase(),
              role: res.data.existingRole === "teacher" ? "teacher" : "student"
            };
            state.authDraft = { ...(state.authDraft || {}), email: contact };
            renderAuth();
            document.getElementById("auth-existing-title")?.focus();
            document.querySelector(".auth-existing-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
          } else {
            showToast(res.data.error === "invalid_otp" ? t("invalidOtpMsg") : res.data.error === "invalid_photo" ? t("photoInvalidMsg") : (res.data.error || t("wrongCredentialsMsg")));
          }
          return;
        }
        state.pendingAuthPhoto = null;
        state.pendingAuthIdHash = null;
        state.authExistingAccount = null;
        state.authDraft = {};
        state.gmailOtpSent = false;
        await syncFromServer();
        showToast(t("welcomeUserMsg"));
        const target = state.pendingBookingRedirect || "#/dashboard";
        state.pendingBookingRedirect = null;
        navigate(target);
      } else {
        const res = await apiFetch("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: contact, password })
        });
        if (!res.ok) {
          showToast(t("wrongCredentialsMsg"));
          return;
        }
        state.authExistingAccount = null;
        state.authDraft = {};
        state.gmailOtpSent = false;
        await syncFromServer();
        showToast(t("welcomeUserMsg"));
        const target = state.pendingBookingRedirect || "#/dashboard";
        state.pendingBookingRedirect = null;
        navigate(target);
      }
    });
  }

  /* ========================================================================
     PAGES: LEGAL & POLICIES (Shared Renderer — Zero Duplication)
     ======================================================================== */
  function renderLegalPage(contentByLang) {
    const content = contentByLang[state.lang] || contentByLang.ar;
    document.getElementById("app").innerHTML = `
      <section class="section">
        <div class="container">
          <div class="ruled-callout">
            <h1 class="section-title">${escapeHtml(content.title)}</h1>
            <div style="display:grid; gap:14px; margin-top:20px;">
              ${content.items.map(([h, p]) => `<div class="surface-card"><h3 style="margin-top:0;">${escapeHtml(h)}</h3><p class="section-desc" style="margin:0;">${escapeHtml(studentSafeTermsText(p))}</p></div>`).join("")}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderTerms() {
    renderLegalPage({
      ar: {
        title: "شروط الاستخدام ونظام الوساطة",
        items: [
          ["1. صفة المنصة (وسيط رقمي)", "تعمل منصة «مدرستي» كوسيط تقني يربط التلاميذ وأولياء الأمور بأساتذة الدعم عن بُعد في الجزائر، ولا تُعد مدرسة نظامية ولا طرفًا في العقد التعليمي المباشر."],
          ["2. آلية الدفع", "اشتراك التلميذ 200 دج/شهر مع شهر أول مجاني. ثمن الحصة يُتفق عليه ويُدفع مباشرة للأستاذ، والمنصة تأخذ عمولة 10% من الأستاذ بعد شهره الأول المجاني، وفقط إذا حصل على تلاميذ؛ إن لم يحصل على تلاميذ فلا عمولة. الحصة التجريبية مجانية أو بسعر رمزي عند الأساتذة المشاركين، وباقات BAC/BEM شهرية بسعر معلن، والإبراز المدفوع يُفعَّل لاحقًا ويُعلَّم بوضوح."],
          ["3. السلوك والالتزام", "يُمنع تبادل عبارات مسيئة أو استغلال المنصة خارج الغرض التعليمي، ويُحظر التحايل على نظام الحجز."],
          ["4. التقييمات والنزاعات", "لا يُنشر أي تقييم إلا بعد حصة مؤكدة، وللمشرف حق مراجعة التقييمات أو تجميد الحصص المتنازع عليها."]
        ]
      },
      fr: {
        title: "Conditions d'utilisation et statut d'intermédiaire",
        items: [
          ["1. Rôle d'intermédiaire", "Madrasati agit comme plateforme numérique d'intermédiation reliant élèves/parents et enseignants indépendants."],
          ["2. Modalités de paiement", "Abonnement élève : 200 DA/mois avec premier mois gratuit. Le prix du cours est convenu et payé directement au professeur ; la plateforme prend une commission de 10 % à l’enseignant après son premier mois gratuit, uniquement s’il obtient des élèves — sans élèves, aucune commission. Séance d’essai gratuite ou symbolique chez les enseignants participants, packs BAC/BEM mensuels à prix affiché, mise en avant payante activée plus tard et clairement signalée."],
          ["3. Conduite", "Tout comportement inapproprié ou contournement de la plateforme entraîne la suspension du compte."]
        ]
      },
      en: {
        title: "Terms of Service & Intermediary Role",
        items: [
          ["1. Digital Intermediary", "Madrasati acts as a technical intermediary connecting students/parents with independent tutors in Algeria."],
          ["2. Payment Terms", "Student subscription: 200 DZD/month with the first month free. The lesson price is agreed and paid directly to the teacher; the platform takes a 10% commission from the teacher after the teacher’s free first month, only if the teacher gets students — no students, no commission. Trial lessons are free or symbolic-price with participating teachers, BAC/BEM packs are monthly at a stated price, and paid featuring will be enabled later and clearly labelled."],
          ["3. Conduct & Reviews", "Only confirmed sessions can be reviewed. Abusive conduct results in account suspension."]
        ]
      }
    });
  }

  function renderRefundPolicy() {
    renderLegalPage({
      ar: {
        title: "سياسة الإلغاء والاسترجاع",
        items: [
          ["1. غياب الأستاذ أو إلغاؤه للحصة", "إذا تغيّب الأستاذ عن الحصة المؤكدة أو ألغاها، لا تُحتسب الحصة ولا عمولة عليها، ويُعاد جدولة الحصة أو يُسترجع ثمنها المدفوع للأستاذ مباشرة وفق الاتفاق بين الطرفين وبمراجعة المشرف عند النزاع. اشتراك التلميذ 200 دج/شهر بعد الشهر الأول المجاني ولا يُسترجع عن شهر بدأ استعماله إلا عند خطأ من المنصة."],
          ["2. مهلة الرد (24 ساعة)", "عند إرسال طلب حجز، يملك الأستاذ مهلة 24 ساعة للقبول أو الرفض؛ وإلا يُلغى الطلب تلقائيًا دون احتساب أي رسوم."],
          ["3. الإبلاغ عن مشكلة (النزاعات)", "يتيح زر «أبلغ عن مشكلة» في صفحة حصصي تجميد حالة الحصة والتحويل فورًا ليراجعها المشرف ويقرر التعويض أو الاسترجاع."]
        ]
      },
      fr: {
        title: "Politique d'annulation et de remboursement",
        items: [
          ["1. Absence de l'enseignant", "En cas d'absence ou d'annulation par l'enseignant, la séance n'est pas comptée et aucune commission n'est due ; la séance est reportée ou son prix, payé directement au professeur, est remboursé selon l'accord des parties, avec arbitrage en cas de litige. L'abonnement élève de 200 DA/mois après le premier mois gratuit n'est pas remboursé pour un mois commencé, sauf erreur de la plateforme."],
          ["2. Délai de réponse (24h)", "Toute demande sans réponse sous 24h est automatiquement annulée sans frais."],
          ["3. Litiges", "Le bouton « Signaler un problème » gèle immédiatement le dossier pour arbitrage par l'administrateur."]
        ]
      },
      en: {
        title: "Cancellation & Refund Policy",
        items: [
          ["1. Teacher Absence", "If a teacher misses or cancels a confirmed lesson, the lesson is not counted and no commission is due; it is rescheduled or its price, paid directly to the teacher, is refunded as agreed by the parties, with admin review in a dispute. The 200 DZD/month student subscription after the free first month is not refunded for a month already started, except for a platform error."],
          ["2. 24-Hour Response Window", "Booking requests unaccepted within 24 hours are automatically cancelled with no charge."],
          ["3. Disputes", "Using 'Report Issue' freezes the session for Admin review and resolution."]
        ]
      }
    });
  }

  function renderPrivacy() {
    renderLegalPage({
      ar: {
        title: "سياسة الخصوصية وحماية القاصرين",
        items: [
          ["1. حماية بيانات القاصرين", "تُدار حسابات التلاميذ دون سن 18 عبر حساب ولي الأمر، ولا تُنشر أسماؤهم الكاملة أو أرقامهم أو بريدهم الإلكتروني للعامة."],
          ["2. سرية معلومات الاتصال", "لا تُعرض أرقام الواتساب أو البريد الإلكتروني في صفحات البحث أو ملف الأستاذ للزوار، ولا يُشارك رقم التنسيق إلا بعد تأكيد الحجز بين طرفي الحصة فقط."],
          ["3. توثيق الأساتذة", "يخضع الأساتذة الجدد لفحص الهوية الوطنية والشهادات الجامعية من طرف المشرف قبل منحهم شارة «موثق ✓»."],
          ["4. أمن البيانات والحذف", "تُشفّر كلمات المرور بخوارزمية scrypt، ويحق لأي مستخدم أو ولي أمر طلب حذف حسابه وبياناته نهائيًا."]
        ]
      },
      fr: {
        title: "Confidentialité et protection des mineurs",
        items: [
          ["1. Protection des mineurs", "Les élèves de moins de 18 ans sont rattachés à un compte parent. Aucune donnée personnelle n'est publiée."],
          ["2. Contacts privés", "Les numéros WhatsApp et e-mails ne sont jamais affichés publiquement."],
          ["3. Vérification des enseignants", "Chaque enseignant passe par un contrôle d'identité et de diplôme avant d'obtenir le badge Vérifié ✓."],
          ["4. Sécurité & suppression", "Les mots de passe sont hachés (scrypt) et tout utilisateur peut demander la suppression de ses données."]
        ]
      },
      en: {
        title: "Privacy & Minor Protection Policy",
        items: [
          ["1. Minor Data Protection", "Accounts for students under 18 are managed via parent accounts. No personal details are publicly exposed."],
          ["2. Private Contact Info", "Emails and WhatsApp numbers are hidden from public profiles and shared only after booking confirmation."],
          ["3. Teacher Vetting", "Teachers undergo ID and degree verification by Admin before receiving the Verified ✓ badge."],
          ["4. Security & Deletion", "Passwords are scrypt-hashed, and users may request full account/data deletion at any time."]
        ]
      }
    });
  }


  function renderFaq() {
    const contentByLang = {
      ar: {
        title: "الأسئلة الشائعة",
        intro: "إجابات سريعة للولي والتلميذ والأستاذ قبل التسجيل أو الحجز.",
        items: [
          ["كم أدفع كتلميذ؟", "الشهر الأول مجاني، ثم اشتراك 200 دج/شهر. ثمن الحصة يحدده الأستاذ ويُدفع له مباشرة."],
          ["هل توجد حصة تجريبية؟", "عند الأساتذة المشاركين: مجانية أو بسعر رمزي، كما هو مكتوب في ملف الأستاذ."],
          ["متى أرى رقم الأستاذ ورابط الحصة؟", "بعد تأكيد الحجز فقط؛ لا يظهران للزوار، حمايةً للطرفين وللعمولة."],
          ["كيف أعرف أن الأستاذ موثّق؟", "شارة «موثّق ✓» تعني فحص الهوية والشهادة من المشرف قبل منحها."],
          ["ماذا لو لم يرد الأستاذ؟", "طلب الحجز يُلغى تلقائياً بعد 24 ساعة دون رسوم."],
          ["ماذا لو غاب الأستاذ أو ألغى؟", "لا تُحتسب الحصة ولا عمولة عليها؛ تُعاد جدولتها أو يُسترجع ثمنها وفق اتفاق الطرفين، وبمراجعة المشرف عند النزاع."],
          ["أنا أستاذ، كم تأخذ المنصة؟", "الشهر الأول مجاني، ثم عمولة 10% فقط عند وجود تلاميذ — لا تلاميذ، لا عمولة. أنت تحدد سعر الحصة الفردية والجماعية."],
          ["لم أجد أستاذاً في مادتي وولايتي؟", "استعمل «اطلب أستاذاً» في صفحة البحث وسنعلمك عند توفره."]
        ]
      },
      fr: {
        title: "Questions fréquentes",
        intro: "Des réponses rapides pour les parents, les élèves et les enseignants avant l'inscription ou la réservation.",
        items: [
          ["Combien paie un élève ?", "Le premier mois est gratuit, puis l'abonnement est de 200 DA/mois. Le prix du cours est fixé par l'enseignant et lui est payé directement."],
          ["Y a-t-il une séance d'essai ?", "Chez les enseignants participants : gratuite ou à prix symbolique, comme indiqué sur le profil de l'enseignant."],
          ["Quand puis-je voir le numéro de l'enseignant et le lien du cours ?", "Uniquement après la confirmation de la réservation ; ils ne sont pas visibles par les visiteurs, pour protéger les deux parties et la commission."],
          ["Comment savoir si un enseignant est vérifié ?", "Le badge « Vérifié ✓ » signifie que l'identité et le diplôme ont été contrôlés par l'administrateur avant son attribution."],
          ["Que se passe-t-il si l'enseignant ne répond pas ?", "La demande de réservation est automatiquement annulée après 24 heures, sans frais."],
          ["Que se passe-t-il si l'enseignant est absent ou annule ?", "La séance n'est pas comptée et aucune commission n'est due ; elle est reportée ou son prix est remboursé selon l'accord des parties, avec arbitrage de l'administrateur en cas de litige."],
          ["Je suis enseignant, combien prend la plateforme ?", "Le premier mois est gratuit, puis une commission de 10 % uniquement lorsque vous avez des élèves — sans élèves, aucune commission. Vous fixez le prix des cours individuels et en groupe."],
          ["Je n'ai pas trouvé d'enseignant dans ma matière et ma wilaya ?", "Utilisez « Demander un enseignant » sur la page de recherche et nous vous préviendrons dès qu'un enseignant sera disponible."]
        ]
      },
      en: {
        title: "Frequently Asked Questions",
        intro: "Quick answers for parents, students, and teachers before registering or booking.",
        items: [
          ["How much do I pay as a student?", "The first month is free, then the subscription is 200 DZD/month. The lesson price is set by the teacher and paid directly to the teacher."],
          ["Is there a trial lesson?", "With participating teachers: free or at a symbolic price, as stated on the teacher's profile."],
          ["When can I see the teacher's number and lesson link?", "Only after the booking is confirmed; they are not shown to visitors, protecting both parties and the commission."],
          ["How do I know a teacher is verified?", "The “Verified ✓” badge means the teacher's identity and degree were checked by the admin before the badge was granted."],
          ["What if the teacher does not reply?", "The booking request is automatically cancelled after 24 hours with no charge."],
          ["What if the teacher is absent or cancels?", "The lesson is not counted and no commission is due; it is rescheduled or its price is refunded as agreed by the parties, with admin review in a dispute."],
          ["I am a teacher — how much does the platform take?", "The first month is free, then a 10% commission only when you have students — no students, no commission. You set the price for individual and group lessons."],
          ["I could not find a teacher for my subject and wilaya?", "Use “Request a teacher” on the search page and we will let you know when one becomes available."]
        ]
      }
    };
    const content = contentByLang[state.lang] || contentByLang.ar;
    document.getElementById("app").innerHTML = `
      <section class="section">
        <div class="container">
          <div class="ruled-callout">
            <h1 class="section-title">${escapeHtml(content.title)}</h1>
            <p class="section-desc">${escapeHtml(content.intro)}</p>
            <div class="faq-list">
              ${content.items.filter((item) => canSeeTeacherPaymentDetails() || !isTeacherPaymentFaqItem(item)).map(([q, a], i) => `
                <details class="surface-card faq-item"${i === 0 ? " open" : ""}>
                  <summary>${escapeHtml(q)}</summary>
                  <p class="section-desc">${escapeHtml(studentSafeTermsText(a))}</p>
                </details>`).join("")}
            </div>
          </div>
        </div>
      </section>
    `;
  }


  /* ========================================================================
     PAGE: TEACH WITH US (teacher recruitment)
     ======================================================================== */
  function renderTeach() {
    const contentByLang = {
      ar: {
        title: "درّس مع مدرستي",
        intro: "انضم إلى أساتذة مدرستي ودرّس عن بُعد تلاميذ من كل الولايات الـ58، دون تنقّل ودون كراء قاعة.",
        benefits: [
          ["شهر أول مجاني", "لا عمولة في شهرك الأول، ثم 10% فقط عند وجود تلاميذ — لا تلاميذ، لا عمولة."],
          ["أنت تحدد سعرك", "سعر الحصة الفردية وسعر القسم الجماعي (2–30 تلميذاً) بيدك، والتلميذ يدفعك مباشرة."],
          ["تواصل محمي", "رقمك ورابط الحصة لا يظهران إلا بعد تأكيد الحجز، والمراسلة الداخلية تفتح بعد التأكيد."],
          ["شارة موثّق ✓", "فحص الهوية والشهادة من المشرف يمنحك ثقة الأولياء ويبرز ملفك في البحث."]
        ],
        stepsTitle: "كيف تبدأ؟",
        steps: ["أنشئ حساب أستاذ ببريد Gmail.", "أكمل ملفك: المادة، المستوى، الولاية، السعر والمواعيد.", "ارفع الهوية والشهادة للتحقق (لا تُنشر).", "استقبل طلبات الحجز وأكّدها من لوحتك."],
        calcTitle: "حاسبة دخل تقديرية",
        calcPrice: "سعر الحصة (دج)", calcLessons: "حصص في الأسبوع",
        calcGross: "الدخل الشهري قبل العمولة", calcNet: "صافيك بعد عمولة 10%",
        calcNote: "تقدير تقريبي (4 أسابيع)؛ الشهر الأول دون عمولة، والدخل الفعلي حسب حجوزاتك.",
        cta: "أنشئ حساب أستاذ", share: "شارك مع أستاذ عبر واتساب",
        shareText: "أستاذ؟ درّس عن بُعد مع مدرستي: شهر أول مجاني، عمولة 10% فقط عند وجود تلاميذ، وأنت تحدد سعرك. سجّل من هنا: https://madrasati-dz.vercel.app/#/teach"
      },
      fr: {
        title: "Enseignez avec Madrasati",
        intro: "Rejoignez les enseignants de Madrasati et enseignez à distance à des élèves des 58 wilayas, sans déplacement ni location de salle.",
        benefits: [
          ["Premier mois gratuit", "Aucune commission le premier mois, puis 10 % seulement si vous avez des élèves — sans élèves, aucune commission."],
          ["Vous fixez votre prix", "Prix du cours individuel et du cours en groupe (2–30 élèves) entre vos mains ; l'élève vous paie directement."],
          ["Contact protégé", "Votre numéro et le lien du cours n'apparaissent qu'après confirmation ; la messagerie interne s'ouvre après confirmation."],
          ["Badge Vérifié ✓", "Le contrôle de l'identité et du diplôme par l'administrateur vous donne la confiance des parents et met votre profil en avant."]
        ],
        stepsTitle: "Comment commencer ?",
        steps: ["Créez un compte enseignant avec un Gmail.", "Complétez votre profil : matière, niveau, wilaya, prix et horaires.", "Envoyez identité et diplôme pour vérification (jamais publiés).", "Recevez les demandes et confirmez-les depuis votre tableau de bord."],
        calcTitle: "Estimateur de revenu",
        calcPrice: "Prix du cours (DA)", calcLessons: "Cours par semaine",
        calcGross: "Revenu mensuel avant commission", calcNet: "Votre net après 10 % de commission",
        calcNote: "Estimation approximative (4 semaines) ; premier mois sans commission, revenu réel selon vos réservations.",
        cta: "Créer un compte enseignant", share: "Partager à un enseignant sur WhatsApp",
        shareText: "Enseignant ? Enseignez à distance avec Madrasati : premier mois gratuit, 10 % de commission seulement si vous avez des élèves, et vous fixez votre prix. Inscription : https://madrasati-dz.vercel.app/#/teach"
      },
      en: {
        title: "Teach with Madrasati",
        intro: "Join Madrasati's teachers and teach students from all 58 wilayas remotely, with no travel and no classroom rent.",
        benefits: [
          ["First month free", "No commission in your first month, then 10% only when you have students — no students, no commission."],
          ["You set your price", "Individual and group (2–30 students) lesson prices are yours; the student pays you directly."],
          ["Protected contact", "Your number and lesson link appear only after booking confirmation, and internal messaging opens after confirmation."],
          ["Verified ✓ badge", "Admin ID and diploma checks earn parents' trust and highlight your profile in search."]
        ],
        stepsTitle: "How to start",
        steps: ["Create a teacher account with Gmail.", "Complete your profile: subject, level, wilaya, price and availability.", "Upload ID and diploma for verification (never published).", "Receive booking requests and confirm them from your dashboard."],
        calcTitle: "Earnings estimator",
        calcPrice: "Lesson price (DZD)", calcLessons: "Lessons per week",
        calcGross: "Monthly income before commission", calcNet: "Your net after 10% commission",
        calcNote: "Rough estimate (4 weeks); first month commission-free, actual income depends on your bookings.",
        cta: "Create a teacher account", share: "Share with a teacher on WhatsApp",
        shareText: "Teacher? Teach remotely with Madrasati: first month free, 10% commission only when you have students, and you set your price. Register here: https://madrasati-dz.vercel.app/#/teach"
      }
    };
    const c = contentByLang[state.lang] || contentByLang.ar;
    document.getElementById("app").innerHTML = `
      <section class="section"><div class="container">
        <div class="section-header"><h1 class="section-title">${escapeHtml(c.title)}</h1><p class="section-desc">${escapeHtml(c.intro)}</p></div>
        <div class="grid-2" style="margin-bottom:24px;">
          ${c.benefits.map(([h, b]) => `<div class="surface-card"><h3 style="margin-top:0;">${escapeHtml(h)}</h3><p class="section-desc">${escapeHtml(b)}</p></div>`).join("")}
        </div>
        <div class="grid-2" style="margin-bottom:24px;">
          <div class="surface-card"><h3 style="margin-top:0;">${escapeHtml(c.stepsTitle)}</h3>
            <ol style="display:grid;gap:8px;padding-inline-start:20px;">${c.steps.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ol></div>
          <div class="surface-card"><h3 style="margin-top:0;">${escapeHtml(c.calcTitle)}</h3>
            <div class="form-group"><label class="form-label" for="teach-calc-price">${escapeHtml(c.calcPrice)}</label>
            <input type="number" class="form-control" id="teach-calc-price" value="1200" min="100" max="10000" step="50" /></div>
            <div class="form-group"><label class="form-label" for="teach-calc-lessons">${escapeHtml(c.calcLessons)}</label>
            <input type="number" class="form-control" id="teach-calc-lessons" value="6" min="1" max="60" /></div>
            <p class="section-desc">${escapeHtml(c.calcGross)}: <strong id="teach-calc-gross"></strong></p>
            <p class="section-desc">${escapeHtml(c.calcNet)}: <strong id="teach-calc-net"></strong></p>
            <p class="section-desc" style="font-size:0.84rem;">${escapeHtml(c.calcNote)}</p></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="#/auth?role=teacher" class="btn btn-primary">${escapeHtml(c.cta)}</a>
          <a href="${waShareLink(c.shareText)}" target="_blank" rel="noopener noreferrer" class="btn whatsapp-btn">${escapeHtml(c.share)} ↗</a>
        </div>
      </div></section>`;
    const clampCalc = (el, min, max) => {
      const raw = Number(el.value);
      const value = Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : min;
      if (String(value) !== el.value) el.value = value;
      return value;
    };
    const updateCalc = () => {
      const price = clampCalc(document.getElementById("teach-calc-price"), 100, 10000);
      const lessons = clampCalc(document.getElementById("teach-calc-lessons"), 1, 60);
      const gross = price * lessons * 4;
      document.getElementById("teach-calc-gross").textContent = gross.toLocaleString() + " " + t("currency");
      document.getElementById("teach-calc-net").textContent = Math.round(gross * 0.9).toLocaleString() + " " + t("currency");
    };
    document.getElementById("teach-calc-price").addEventListener("input", updateCalc);
    document.getElementById("teach-calc-lessons").addEventListener("input", updateCalc);
    updateCalc();
  }

  /* ========================================================================
     PAGE: BAC/BEM PAST PAPERS & RESOURCES (external archives, no hosting)
     ======================================================================== */
  function renderResources() {
    const contentByLang = {
      ar: {
        title: "مواضيع BAC وBEM السابقة وموارد المراجعة",
        intro: "تدرّب على مواضيع الدورات السابقة بمدة الامتحان الرسمية، ثم صحّح بسلم التنقيط. الروابط أرشيفات خارجية مجانية تفتح في نافذة جديدة.",
        bacTitle: "البكالوريا BAC", bacDesc: "مواضيع وحلول دورات البكالوريا السابقة لجميع الشعب مع سلالم التنقيط.",
        bemTitle: "شهادة التعليم المتوسط BEM", bemDesc: "مواضيع وحلول دورات BEM السابقة في المواد العشر.",
        openArchive: "افتح الأرشيف", findTeacher: "ابحث عن أستاذ للمادة",
        methodTitle: "طريقة مراجعة بالمواضيع السابقة",
        method: ["حلّ الموضوع كاملاً بمؤقّت مدة الامتحان الرسمية دون النظر للحل.", "صحّح ورقتك بسلم التنقيط ودوّن أخطاءك حسب الدرس.", "راجع الدروس التي أخطأت فيها، ثم أعد موضوعاً آخر بعد أيام.", "اطلب من أستاذك في مدرستي تصحيح موضوعك وشرح نقاط ضعفك."],
        externalLink: "رابط خارجي يفتح موقعاً آخر",
        disclaimer: "مدرستي لا تستضيف هذه الملفات؛ تأكد دائماً أن الموضوع كامل ومعه سلم التنقيط، والمواضيع المقترحة ليست مواضيع رسمية."
      },
      fr: {
        title: "Sujets BAC et BEM des sessions précédentes et ressources de révision",
        intro: "Entraînez-vous sur les sujets des sessions précédentes dans la durée officielle de l'examen, puis corrigez avec le barème. Les liens sont des archives externes gratuites, ouvertes dans une nouvelle fenêtre.",
        bacTitle: "Baccalauréat BAC", bacDesc: "Sujets et corrigés des sessions précédentes du BAC, toutes filières, avec barèmes.",
        bemTitle: "Brevet BEM", bemDesc: "Sujets et corrigés des sessions précédentes du BEM dans les dix matières.",
        openArchive: "Ouvrir l'archive", findTeacher: "Trouver un enseignant de la matière",
        methodTitle: "Méthode de révision par les sujets précédents",
        method: ["Traitez le sujet entier avec un chronomètre de la durée officielle, sans regarder le corrigé.", "Corrigez votre copie avec le barème et notez vos erreurs par chapitre.", "Revoyez les chapitres où vous avez fauté, puis refaites un autre sujet quelques jours plus tard.", "Demandez à votre enseignant Madrasati de corriger votre sujet et d'expliquer vos points faibles."],
        externalLink: "lien externe vers un autre site",
        disclaimer: "Madrasati n'héberge pas ces fichiers ; vérifiez toujours que le sujet est complet avec son barème, et les sujets proposés ne sont pas des sujets officiels."
      },
      en: {
        title: "BAC and BEM past papers and revision resources",
        intro: "Practise past-session papers under official exam timing, then mark yourself with the marking scheme. Links are free external archives opening in a new window.",
        bacTitle: "BAC (Baccalaureate)", bacDesc: "Past BAC papers and solutions for all streams, with marking schemes.",
        bemTitle: "BEM (Middle-school certificate)", bemDesc: "Past BEM papers and solutions across the ten subjects.",
        openArchive: "Open the archive", findTeacher: "Find a subject teacher",
        methodTitle: "How to revise with past papers",
        method: ["Solve the whole paper timed to the official exam duration, without looking at the solution.", "Mark your paper with the marking scheme and log your mistakes by chapter.", "Revise the chapters you got wrong, then redo another paper a few days later.", "Ask your Madrasati teacher to mark your paper and explain your weak points."],
        externalLink: "external link to another site",
        disclaimer: "Madrasati does not host these files; always check the paper is complete with its marking scheme, and proposed/mock papers are not official papers."
      }
    };
    const c = contentByLang[state.lang] || contentByLang.ar;
    const bemSubjects = ["math","physics","svt","arabic","french","english","islamic","history","civic","tamazight"];
    const subjectLinks = (level, ids) => window.MADRASATI_DATA.subjects
      .filter((sub) => !ids || ids.includes(sub.id))
      .map((sub) => `<a class="badge badge-neutral" href="#/search?level=${level}&subject=${sub.id}">${escapeHtml(sub.symbol)} ${escapeHtml(sub[state.lang])}</a>`).join(" ");
    document.getElementById("app").innerHTML = `
      <section class="section"><div class="container">
        <div class="section-header"><h1 class="section-title">${escapeHtml(c.title)}</h1><p class="section-desc">${escapeHtml(c.intro)}</p></div>
        <div class="grid-2" style="margin-bottom:24px;">
          <div class="surface-card"><h3 style="margin-top:0;">${escapeHtml(c.bacTitle)}</h3><p class="section-desc">${escapeHtml(c.bacDesc)}</p>
            <p><a class="btn btn-primary btn-sm" href="https://ostadna.com/sujets-bac-pdf/" target="_blank" rel="noopener noreferrer">${escapeHtml(c.openArchive)} ↗ <small>(${escapeHtml(c.externalLink)})</small> — BAC</a></p>
            <p class="section-desc">${escapeHtml(c.findTeacher)}:</p><div style="display:flex;flex-wrap:wrap;gap:6px;">${subjectLinks("bac")}</div></div>
          <div class="surface-card"><h3 style="margin-top:0;">${escapeHtml(c.bemTitle)}</h3><p class="section-desc">${escapeHtml(c.bemDesc)}</p>
            <p><a class="btn btn-primary btn-sm" href="https://ostadna.com/sujets-bem-pdf/" target="_blank" rel="noopener noreferrer">${escapeHtml(c.openArchive)} ↗ <small>(${escapeHtml(c.externalLink)})</small> — BEM</a></p>
            <p class="section-desc">${escapeHtml(c.findTeacher)}:</p><div style="display:flex;flex-wrap:wrap;gap:6px;">${subjectLinks("middle", bemSubjects)}</div></div>
        </div>
        <div class="surface-card" style="margin-bottom:24px;"><h3 style="margin-top:0;">${escapeHtml(c.methodTitle)}</h3>
          <ol style="display:grid;gap:8px;padding-inline-start:20px;">${c.method.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ol>
          <p class="section-desc" style="font-size:0.84rem;">${escapeHtml(c.disclaimer)}</p></div>
      </div></section>`;
  }

  /* ========================================================================
     PARENT PROGRESS (computed from the family's real bookings) +
     WhatsApp notification links (free wa.me, no paid API)
     ======================================================================== */
  function parentProgressHtml() {
    const bookings = state.bookings || [];
    const completed = bookings.filter((b) => b.status === "completed");
    const upcoming = bookings.filter((b) => b.status === "paid" || b.status === "requested");
    const cancelled = bookings.filter((b) => b.status === "cancelled");
    const decided = completed.length + cancelled.length;
    const attendance = decided ? Math.round((completed.length / decided) * 100) : null;
    const bySubject = {};
    completed.forEach((b) => { bySubject[b.subjectId] = (bySubject[b.subjectId] || 0) + 1; });
    const maxSubject = Math.max(1, ...Object.values(bySubject));
    const recent = [...completed].slice(-5).reverse();
    const next = upcoming.find((b) => b.status === "paid") || upcoming[0];
    const ownWa = state.currentUser && state.currentUser.whatsapp;
    const selfReminder = next && ownWa
      ? `<a class="btn whatsapp-btn btn-sm" target="_blank" rel="noopener" href="${formatWaLink(ownWa, bookingWaText(next, getTeacher(next.teacherId)))}">${t("waSelfReminderBtn")}</a>`
      : `<p class="section-desc" style="font-size:0.84rem;">${t("waAddNumberNote")}</p>`;
    return `
      <div class="surface-card" style="margin-bottom:24px;">
        <h2 style="margin-top:0;">${t("progressTitle")}</h2>
        ${bookings.length === 0 ? `<p class="section-desc">${t("progressEmpty")}</p>` : `
        <div class="grid-3" style="margin-bottom:16px;">
          <div><strong style="font-size:1.4rem;">${completed.length}</strong><div class="section-desc">${t("progressCompleted")}</div></div>
          <div><strong style="font-size:1.4rem;">${upcoming.length}</strong><div class="section-desc">${t("progressUpcoming")}</div></div>
          <div><strong style="font-size:1.4rem;">${attendance === null ? "—" : attendance + "%"}</strong><div class="section-desc">${t("progressAttendance")}</div></div>
        </div>
        ${Object.keys(bySubject).length ? `<h3>${t("progressBySubject")}</h3>
        <div style="display:grid;gap:8px;margin-bottom:16px;">${Object.entries(bySubject).map(([sid, n]) => `
          <div class="progress-row"><span>${escapeHtml(getSubject(sid)[state.lang])} (${n})</span>
          <div class="quota-bar-wrap" style="flex:1;"><div class="quota-bar-fill" style="width:${Math.round((n / maxSubject) * 100)}%;"></div></div></div>`).join("")}</div>` : ""}
        ${recent.length ? `<h3>${t("progressRecent")}</h3>
        <ul style="display:grid;gap:6px;padding-inline-start:20px;">${recent.map((b) => `<li>${escapeHtml(getSubject(b.subjectId)[state.lang])} — ${escapeHtml(l(getTeacher(b.teacherId).name))} • ${escapeHtml(b.slotDate || getSlotLabel(getTeacher(b.teacherId), b.slotId))}</li>`).join("")}</ul>` : ""}`}
        <h3>${t("waNotifyTitle")}</h3>
        <p class="section-desc">${t("waNotifyDesc")}</p>
        ${selfReminder}
      </div>`;
  }

  /* ========================================================================
     PAGE: ABOUT & TRUST
     ======================================================================== */
  function renderAbout() {
    const app = document.getElementById("app");
    app.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="ruled-callout">
            <h1 class="section-title">${t("navAbout")} — ${t("brandName")}</h1>
            <p class="hero-subtitle">${t("heroSubtitle")}</p>
            <div class="grid-2" style="margin-top:24px;">
              <div class="surface-card">
                <h3>${t("footerContact")}</h3>
                ${contactDetailsHtml()}
                <form id="contact-support-form" style="display:grid; gap:10px;">
                  <div class="form-group"><label class="form-label" for="c-email">${t("contactEmailLabel")}</label>
                  <input type="email" dir="ltr" autocomplete="email" class="form-control" id="c-email" placeholder="${t("gmailPlaceholder")}" required /></div>
                  <div class="form-group"><label class="form-label" for="c-msg">${t("contactMessageLabel")}</label>
                  <textarea class="form-control" id="c-msg" rows="3" required style="min-height:80px;"></textarea></div>
                  <button type="submit" class="btn btn-primary btn-sm" style="width:fit-content;">${t("footerContact")}</button>
                </form>
              </div>
              <div class="surface-card">
                <h3>${t("footerTerms")}</h3>
                <p class="section-desc">${paymentNoteText()}</p>
                <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:12px;">
                  <a href="#/terms" class="btn btn-soft btn-sm">${t("footerTerms")}</a>
                  <a href="#/refund-policy" class="btn btn-soft btn-sm">${t("footerRefund")}</a>
                  <a href="#/privacy" class="btn btn-soft btn-sm">${t("footerPrivacy")}</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
    const cForm = document.getElementById("contact-support-form");
    if (cForm) {
      cForm.addEventListener("submit", (e) => {
        e.preventDefault();
        cForm.reset();
        showToast("✓");
      });
    }
  }

  function renderNotFound() {
    const app = document.getElementById("app");
    app.innerHTML = `
      <section class="section">
        <div class="container" style="text-align:center; padding:48px 0;">
          <p style="font-size:3rem; margin:0 0 8px;" aria-hidden="true">404</p>
          <h1 class="section-title">${t("notFoundTitle")}</h1>
          <p class="section-desc" style="margin-bottom:24px;">${t("notFoundDesc")}</p>
          <a href="#/" class="btn btn-primary">${t("notFoundHomeBtn")}</a>
          <a href="#/search" class="btn btn-soft">${t("navSearch")}</a>
        </div>
      </section>
    `;
  }


  function renderAdBanner(){
    const slot=document.getElementById("ad-banner-slot"); if(!slot)return;
    const {path}=getRoute(); const page=path==="/"||path===""?"home":path.slice(1);
    const publicPages=["home","search","exams","teacher","pricing","about","faq","teach","resources"];
    if(!state.bannersLoaded||!publicPages.includes(page)){slot.innerHTML="";return;}
    let dismissed={}; try{dismissed=JSON.parse(localStorage.getItem("madrasati_ad_dismissed")||"{}")}catch(e){}
    const activeAd=(state.banners||[]).find(a=>{const pg=String(a.pages||"all").split(",");return pg.includes("all")||pg.includes(page)});
    // A dismissed paid banner stays dismissed; the house banner is only a
    // fallback when no active admin banner targets this public page.
    const ad=activeAd||{id:"__madrasati_house__",house:true,pages:"all"};
    if(dismissed[ad.id]>Date.now()){slot.innerHTML="";return;}
    const inner=ad.house
      ? `<a href="#/search"><strong><em class="badge badge-gold">${t("houseBannerBadge")}</em> ${t("houseBannerTitle")}</strong><span>${t("houseBannerBody")}</span></a><a class="ad-cta" href="#/auth">${t("houseBannerCta")}</a>`
      : `${ad.image_url?`<img src="${escapeHtml(ad.image_url)}" alt="" loading="lazy">`:""}<a ${ad.link_url?`href="${escapeHtml(ad.link_url)}" target="_blank" rel="noopener sponsored"`:""}><strong><em class="badge badge-gold">${t("adBadgeLabel")}</em> ${escapeHtml(ad.title)}</strong>${ad.body?`<span>${escapeHtml(ad.body)}</span>`:""}</a>`;
    const label=ad.house?t("houseBannerBadge"):t("adBadgeLabel");
    slot.innerHTML=`<div class="ad-banner${ad.house?" ad-banner-house":""}" role="complementary" aria-label="${label}">${inner}<button type="button" class="ad-close" data-close-ad="${escapeHtml(ad.id)}" aria-label="${t("adCloseLabel")}">×</button></div>`;
    slot.querySelector("[data-close-ad]").onclick=()=>{dismissed[ad.id]=Date.now()+86400000;try{localStorage.setItem("madrasati_ad_dismissed",JSON.stringify(dismissed))}catch(e){} renderAdBanner();};
  }
  function render() {
    document.getElementById("main-nav").classList.remove("open");
    document.getElementById("booking-modal").classList.remove("open");
    applyLanguage();
    const { path, params } = getRoute();
    if (path === "/search") renderSearch();
    else if (path === "/exams") renderExams();
    else if (path === "/teacher") renderTeacherProfile(params.get("id"));
    else if (path === "/pricing") renderPricing();
    else if (path === "/dashboard") renderDashboard();
    else if (path === "/auth") renderAuth();
    else if (path === "/terms") renderTerms();
    else if (path === "/refund-policy") renderRefundPolicy();
    else if (path === "/privacy") renderPrivacy();
    else if (path === "/faq") renderFaq();
    else if (path === "/teach") renderTeach();
    else if (path === "/resources") renderResources();
    else if (path === "/about") renderAbout();
    else if (path === "/" || path === "") renderHome();
    else renderNotFound();
    updatePageTitle(path, params);
    renderAdBanner();
  }

  // Unique document title (and meta description where a text exists) per
  // hash route, so tabs, history and shares name the actual page.
  function updatePageTitle(path, params) {
    const titles = {
      "/search": "navSearch", "/exams": "examsTitle", "/pricing": "navPricing",
      "/dashboard": "navDashboard", "/auth": "navAuth", "/terms": "footerTerms",
      "/refund-policy": "footerRefund", "/privacy": "footerPrivacy",
      "/faq": "footerFaq", "/about": "navAbout",
      "/teach": "navTeach", "/resources": "navResources"
    };
    const descriptions = { "/exams": "examsDesc", "/pricing": canSeeTeacherPaymentDetails() ? "teacherPricingDesc" : "pricingDesc" };
    let label = titles[path] ? t(titles[path]) : "";
    if (path === "/teacher") { const tr = findTeacher(params.get("id")); label = tr ? l(tr.name) : t("notFoundTitle"); }
    else if (!label && path !== "/" && path !== "") label = t("notFoundTitle");
    document.title = label ? `${label} | ${t("brandName")}` : t("pageTitle");
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      if (!meta.dataset.defaultContent) meta.dataset.defaultContent = meta.getAttribute("content") || "";
      meta.setAttribute("content", descriptions[path] ? t(descriptions[path]) : meta.dataset.defaultContent);
    }
  }

  // Every route change starts at the top of the new page. Plain render()
  // calls (language switch, in-page updates) keep the scroll position.
  window.addEventListener("hashchange", () => {
    render();
    window.scrollTo(0, 0);
  });

  // Show the chosen file name next to our localized file-picker button.
  document.addEventListener("change", (e) => {
    const input = e.target;
    if (!input.classList || !input.classList.contains("file-input-native")) return;
    const nameEl = input.closest(".file-input-custom")?.querySelector(".file-input-name");
    if (nameEl) nameEl.textContent = input.files?.[0]?.name || t("noFileChosen");
  });

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lang = btn.dataset.lang;
      saveState();
      render();
    });
  });

  document.getElementById("mobile-menu-btn").addEventListener("click", () => {
    document.getElementById("main-nav").classList.toggle("open");
  });

  document.getElementById("booking-modal").addEventListener("click", (e) => {
    if (e.target.id === "booking-modal") {
      e.target.classList.remove("open");
    }
  });

  render();
  syncFromServer();
})();
