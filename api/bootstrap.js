/**
 * Vercel Serverless Function: Cloud Postgres Bootstrap & Signed Session Reader
 */
import { readSessionFromReq, verifyCsrf } from "./_auth.js";
import { getSql, ensureBookingsTable } from "./_db.js";
import { renderSeoPage } from "./_seo.js";

export default async function handler(req, res) {
  if (req.method === "GET" && req.query?.seo) { // SEO landing pages, multiplexed (12-function limit)
    const out = renderSeoPage(req.query);
    if (!out) return res.status(404).setHeader("Content-Type","text/html; charset=utf-8").send("<!DOCTYPE html><html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"UTF-8\"><meta name=\"robots\" content=\"noindex\"><title>غير موجود | مدرستي</title></head><body><h1>الصفحة غير موجودة</h1><p><a href=\"/cours\">كل الدروس</a></p></body></html>");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(out.status).send(out.html);
  }
  const session = readSessionFromReq(req);
  const sql = getSql();
  if (req.method === "POST" && req.body?.action === "teacher_request") { // empty-search lead, same function
    if (!sql) return res.status(503).json({ error: "db_not_configured" });
    const b = req.body || {};
    if (b.website) return res.json({ ok: true }); // honeypot: silently drop bots
    const email = String(b.email || "").trim().toLowerCase().slice(0, 160);
    const SUBJECTS = ["math","physics","svt","arabic","french","english","islamic","history","civic","tamazight","philosophy","law","accounting","economics","spanish","german","italian","tech","cs"];
    const LEVELS = ["primary","middle","high","bac"];
    const subject = SUBJECTS.includes(b.subject) ? b.subject : "";
    const level = LEVELS.includes(b.level) ? b.level : "";
    const wilaya = Number.isInteger(Number(b.wilaya)) && Number(b.wilaya) >= 1 && Number(b.wilaya) <= 58 ? Number(b.wilaya) : null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || b.consent !== true) return res.status(400).json({ error: "invalid_request" });
    await ensureBookingsTable(sql);
    const id = "tr_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    await sql`INSERT INTO teacher_requests(id,contact_email,subject_id,level_id,wilaya_code,note) VALUES(${id},${email},${subject},${level},${wilaya},${String(b.note || "").trim().slice(0, 500)})`;
    return res.status(201).json({ ok: true, id });
  }
  if (req.method === "POST") { // profile update multiplexed here (12-function limit)
    if (!session?.user) return res.status(401).json({ error: "unauthorized" });
    if (!verifyCsrf(req, session)) return res.status(403).json({ error: "invalid_csrf" });
    if (!sql) return res.status(503).json({ error: "db_not_configured" });
    await ensureBookingsTable(sql);
    const b = req.body || {};
    if (String(b.action||"").startsWith("banner_")) { // admin banner CRUD, multiplexed (12-function limit)
      if (!(session.user.role==="admin" && session.user.id==="u_admin")) return res.status(403).json({error:"admin_only"});
      const PAGES=["all","home","search","exams","teacher","pricing","about"];
      const https=u=>{try{return new URL(u).protocol==="https:"?String(u).slice(0,500):""}catch{return ""}};
      if(b.action==="banner_delete"){await sql`DELETE FROM ad_banners WHERE id=${String(b.id||"")}`;return res.json({ok:true});}
      if(b.action==="banner_toggle"){await sql`UPDATE ad_banners SET active=${Boolean(b.active)},updated_at=NOW() WHERE id=${String(b.id||"")}`;return res.json({ok:true});}
      const title=String(b.title||"").trim().slice(0,120);
      const pages=[...new Set((Array.isArray(b.pages)?b.pages:[]).filter(p=>PAGES.includes(p)))];
      const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"")?v:null;
      const starts=date(b.startsAt),ends=date(b.endsAt);
      if(!title||!pages.length||b.minorSafe!==true||(starts&&ends&&ends<starts))return res.status(400).json({error:"invalid_banner"});
      const id=String(b.id||("ad_"+Date.now())).slice(0,40),link=https(b.linkUrl),img=https(b.imageUrl);
      if((b.linkUrl&&!link)||(b.imageUrl&&!img))return res.status(400).json({error:"https_only"});
      await sql`INSERT INTO ad_banners(id,title,body,link_url,image_url,pages,price_dzd,starts_at,ends_at,active,minor_safe)
        VALUES(${id},${title},${String(b.body||"").slice(0,240)},${link},${img},${pages.join(",")},${Math.max(0,Math.min(1000000,Number(b.priceDzd)||0))},${starts},${ends},${b.active!==false},TRUE)
        ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,body=EXCLUDED.body,link_url=EXCLUDED.link_url,image_url=EXCLUDED.image_url,pages=EXCLUDED.pages,price_dzd=EXCLUDED.price_dzd,starts_at=EXCLUDED.starts_at,ends_at=EXCLUDED.ends_at,active=EXCLUDED.active,minor_safe=TRUE,updated_at=NOW()`;
      return res.json({ok:true,id});
    }
    if (session.user.role === "teacher" && (b.priceIndividual !== undefined || b.groupEnabled !== undefined)) {
      // Teacher sets own individual/group prices and class cap.
      const pi = Math.max(200, Math.min(10000, Number(b.priceIndividual) || 1200));
      const pg = Math.max(100, Math.min(10000, Number(b.priceGroup) || Math.round(pi * 0.6)));
      const cap = Math.max(2, Math.min(30, Number(b.groupMax) || 8));
      await sql`UPDATE users SET whatsapp=${String(b.whatsapp || "").slice(0,24)}, teacher_profile_id=${String(b.teacherProfileId || session.user.id).slice(0,32)}, price_individual=${pi}, price_group=${pg}, group_enabled=${Boolean(b.groupEnabled)}, group_max=${cap} WHERE id=${session.user.id}`;
    } else {
      await sql`UPDATE users SET whatsapp=${String(b.whatsapp || "").slice(0,24)} WHERE id=${session.user.id}`;
    }
    return res.status(200).json({ ok: true });
  }

  if (!sql) {
    return res.status(200).json({
      cloudDb: false,
      user: session ? session.user : null,
      csrfToken: session ? session.csrfToken : null,
      customTeachers: [],
      bookings: [],
      messages: [],
      commissionBalanceDzd: 0,
      disputes: [],
      reviews: [],
      receipts: [], banners: [], adminBanners: [], adminTeacherRequests: [],
      verificationOverrides: {}
    });
  }

  try {
    await ensureBookingsTable(sql);
    const isAdmin = session?.user?.role === "admin" && session.user.id === "u_admin";
    // Bookings have no verified owner column yet, so do not expose other
    // users' bookings to ordinary accounts. Admin receives only fields
    // needed for operations (no meet links or contact details).
    const cols = `id, teacher_id, student_label, subject_id, slot_id, slot_date, session_type, status, price_dzd, booking_fee_dzd, commission_dzd, commission_status, class_mode, group_max, review_rating, complaint_reason, complaint_status, created_at`;
    // Meet link + teacher WhatsApp are revealed ONLY after confirmation (paid/completed).
    const rows = isAdmin
      ? await sql.query(`SELECT ${cols} FROM bookings ORDER BY created_at DESC LIMIT 100`)
      : session?.user?.role === "teacher"
        ? await sql.query(`SELECT ${cols}, CASE WHEN status IN ('paid','completed') THEN meet_link ELSE '' END AS meet_link FROM bookings WHERE teacher_id=$1 OR teacher_id=$2 ORDER BY created_at DESC LIMIT 100`, [session.user.id, session.user.teacherId || ""])
        : session?.user
          ? await sql.query(`SELECT ${cols.split(",").map(c=>"b."+c.trim()).join(", ")}, CASE WHEN b.status IN ('paid','completed') THEN b.meet_link ELSE '' END AS meet_link, CASE WHEN b.status IN ('paid','completed') THEN COALESCE(u.whatsapp,'') ELSE '' END AS teacher_whatsapp FROM bookings b LEFT JOIN users u ON u.role='teacher' AND (u.id=b.teacher_id OR u.teacher_profile_id=b.teacher_id) WHERE b.student_user_id=$1 ORDER BY b.created_at DESC LIMIT 50`, [session.user.id])
          : [];
    // Internal messages for confirmed bookings the user participates in.
    let messages = [];
    if (session?.user && !isAdmin) {
      messages = await sql`SELECT m.id, m.booking_id, m.sender_user_id, m.sender_role, m.body, m.created_at FROM booking_messages m JOIN bookings b ON b.id=m.booking_id WHERE b.status IN ('paid','completed') AND (b.student_user_id=${session.user.id} OR b.teacher_id=${session.user.id} OR b.teacher_id=${session.user.teacherId || ""}) ORDER BY m.created_at ASC LIMIT 300`;
    }
    // Commission balance due from teacher: confirmed commissions minus approved receipts.
    let commissionBalanceDzd = 0;
    if (session?.user?.role === "teacher") {
      const [bal] = await sql`SELECT (SELECT COALESCE(SUM(commission_dzd),0) FROM bookings WHERE (teacher_id=${session.user.id} OR teacher_id=${session.user.teacherId || ""}) AND commission_status='due' AND status IN ('paid','completed')) - (SELECT COALESCE(SUM(amount_dzd),0) FROM payment_receipts WHERE user_id=${session.user.id} AND purpose='teacher_invoice' AND status='approved') AS balance`;
      commissionBalanceDzd = Math.max(0, Number(bal?.balance || 0));
    }
    const reviews = await sql`SELECT id, teacher_id, 'Student' AS student_label, review_rating, review_comment, reviewed_at FROM bookings WHERE reviewed_at IS NOT NULL ORDER BY reviewed_at DESC LIMIT 50`;
    const disputes = isAdmin
      ? await sql`SELECT id AS booking_id, teacher_id, student_label, complaint_reason AS reason, complaint_status AS status FROM bookings WHERE complaint_status='open' ORDER BY created_at DESC LIMIT 50`
      : [];

    // Latest teacher verification status overrides from audit log
    const verLogs = await sql`
      SELECT teacher_id, action, decided_at
      FROM verification_audit_log
      ORDER BY decided_at DESC
    `;
    const verificationOverrides = {};
    for (const log of verLogs) {
      if (!verificationOverrides[log.teacher_id]) {
        verificationOverrides[log.teacher_id] =
          log.action === "approved" ? "verified" : log.action === "rejected" ? "rejected" : "unverified";
      }
    }

    let receipts = [];
    if (isAdmin) {
      receipts = await sql`SELECT id, user_name, purpose, booking_id, amount_dzd, tx_number, receipt_image, status, created_at FROM payment_receipts ORDER BY created_at DESC LIMIT 100`;
    } else if (session?.user) {
      receipts = await sql`SELECT id, purpose, amount_dzd, tx_number, status, created_at FROM payment_receipts WHERE user_id = ${session.user.id} ORDER BY created_at DESC LIMIT 20`;
    }

    const banners=await sql`SELECT id,title,body,link_url,image_url,pages,starts_at,ends_at FROM ad_banners WHERE active AND minor_safe AND (starts_at IS NULL OR starts_at<=CURRENT_DATE) AND (ends_at IS NULL OR ends_at>=CURRENT_DATE) ORDER BY created_at DESC LIMIT 20`;
    const adminBanners=isAdmin?await sql`SELECT * FROM ad_banners ORDER BY created_at DESC LIMIT 100`:[];
    const adminTeacherRequests=isAdmin?await sql`SELECT id,contact_email,subject_id,level_id,wilaya_code,note,status,created_at FROM teacher_requests ORDER BY created_at DESC LIMIT 100`:[];
    let ownerStats = null;
    if (isAdmin) {
      const [counts] = await sql`
        SELECT
          (SELECT COUNT(*)::int FROM users WHERE role = 'student') AS students,
          (SELECT COUNT(*)::int FROM users WHERE role = 'teacher') AS teachers,
          (SELECT COUNT(*)::int FROM bookings) AS bookings,
          (SELECT COALESCE(SUM(amount_dzd), 0)::int FROM payment_receipts WHERE status = 'approved') AS revenue,
          (SELECT COALESCE(SUM(commission_dzd), 0)::int FROM bookings WHERE status IN ('paid','completed')) AS commissions_due,
          (SELECT COUNT(*)::int FROM bookings WHERE complaint_status='open') AS open_complaints
      `;
      ownerStats = {
        totalStudents: counts?.students || 0,
        totalTeachers: counts?.teachers || 0,
        totalBookings: counts?.bookings || 0,
        totalRevenueDzd: counts?.revenue || 0,
        commissionsDueDzd: counts?.commissions_due || 0,
        openComplaints: counts?.open_complaints || 0,
        // Privacy: no user directory, emails, phone numbers or password data.
        recentUsers: []
      };
    }

    return res.status(200).json({
      cloudDb: true,
      user: session ? session.user : null,
      csrfToken: session ? session.csrfToken : null,
      customTeachers: [],
      bookings: rows,
      messages,
      commissionBalanceDzd,
      disputes,
      reviews,
      receipts, banners, adminBanners, adminTeacherRequests,
      verificationOverrides,
      ownerStats
    });
  } catch (err) {
    return res.status(500).json({ cloudDb: false, error: "db_connection_error" });
  }
}
