/* SEO landing pages: /cours/:exam/:subject/:wilaya
   Rendered server-side through api/bootstrap.js (no extra serverless
   function, Hobby plan limit is 12). Arabic-first, unique subject tips,
   internal links, and a CTA into the filtered teacher search. */

export const SEO_BASE = "https://madrasati-dz.vercel.app";

export const SEO_EXAMS = {
  bac: { label: "الباكالوريا BAC", short: "BAC", level: "bac", subjects: null,
    intro: "تحضير الباكالوريا يحتاج خطة ثابتة: فهم الدرس، حل مواضيع سابقة بالتصحيح النموذجي، ومراجعة مركزة قبل الامتحان." },
  bem: { label: "شهادة التعليم المتوسط BEM", short: "BEM", level: "middle",
    subjects: ["math","physics","svt","arabic","french","english","islamic","history","civic","tamazight"],
    intro: "تحضير شهادة التعليم المتوسط يبدأ بتثبيت الأساسيات، ثم التدرب على وضعيات إدماجية ومواضيع BEM السابقة بمنهجية الإجابة الصحيحة." }
};

export const SEO_SUBJECTS = [
  ["math","الرياضيات","الدوال والمتتاليات والاحتمالات والهندسة في الفضاء، مع التدرب على منهجية الحل خطوة بخطوة وعدم إضاعة النقاط في الحساب."],
  ["physics","العلوم الفيزيائية","الميكانيك والكهرباء والكيمياء العضوية، بربط كل قانون بتطبيق عددي وتدريب مكثف على التمارين التجريبية وقراءة المنحنيات."],
  ["svt","علوم الطبيعة والحياة","المناعة والوراثة والاتصال العصبي، مع إتقان تحليل الوثائق والرسم التخطيطي ومنهجية الاستدلال العلمي."],
  ["arabic","اللغة العربية وآدابها","النصوص الأدبية والبلاغة والقواعد، والتدرب على كتابة مقال متماسك بمقدمة وعرض وخاتمة وفق منهجية الامتحان."],
  ["french","اللغة الفرنسية","فهم النص والأسئلة المرافقة والإنتاج الكتابي، مع إثراء الرصيد اللغوي والتدرب على أنواع النصوص المقررة."],
  ["english","اللغة الإنجليزية","Reading comprehension والقواعد والكتابة الموجهة، بتدريب منتظم على مواضيع سابقة وتوسيع المفردات الأكاديمية."],
  ["islamic","العلوم الإسلامية","العقيدة والفقه والسيرة مع حفظ الأدلة الشرعية وفهمها، والتدرب على منهجية الإجابة الدقيقة والمختصرة."],
  ["history","التاريخ والجغرافيا","المحطات التاريخية الكبرى والخرائط والتعليق على الجداول والإحصائيات، بربط الحفظ بالفهم والتحليل."],
  ["civic","التربية المدنية","المؤسسات والحقوق والواجبات، مع فهم المصطلحات والتدرب على أسئلة الوضعيات الإدماجية."],
  ["philosophy","الفلسفة","المقالة الفلسفية بمنهجياتها: الجدل والاستقصاء والمقارنة، مع بناء حجج مرتبة وأمثلة داعمة لكل موقف."],
  ["tamazight","اللغة الأمازيغية","النصوص والقواعد والتعبير، مع تدريب على القراءة والكتابة السليمة بالحرف المعتمد في المنهاج."],
  ["spanish","اللغة الإسبانية","فهم النص والقواعد وتصريف الأفعال والإنتاج الكتابي، بتدريب تدريجي على مواضيع الامتحان."],
  ["german","اللغة الألمانية","فهم النص والقواعد الأساسية والمفردات، مع التدرب على الكتابة الموجهة وأسئلة الاختيار."],
  ["italian","اللغة الإيطالية","فهم النص والقواعد وتصريف الأفعال، مع إثراء المفردات والتدرب على الإنتاج الكتابي القصير."],
  ["accounting","التسيير المحاسبي والمالي","القيود المحاسبية والميزانية وحساب النتائج، بتدريب عملي على حالات مؤسسات حقيقية ومنهجية الحل."],
  ["economics","الاقتصاد والمناجمنت","المفاهيم الاقتصادية ووظائف المؤسسة والتسويق، مع ربط النظرية بأمثلة جزائرية واقعية."],
  ["law","القانون","القانون المدني والتجاري وقانون العمل، بفهم النصوص القانونية وتطبيقها على وضعيات عملية."],
  ["tech","التكنولوجيا والهندسة","الأنظمة التقنية والرسم الصناعي والبرمجة، مع تدريب على تحليل الأنظمة وحل المشكلات التقنية."],
  ["cs","المعلوماتية","الخوارزميات والبرمجة وقواعد البيانات، بتدريب عملي على كتابة برامج قصيرة وتتبع تنفيذها."]
].map(([id, ar, tip]) => ({ id, ar, tip }));

export const seoSubjectsFor = (exam) =>
  SEO_EXAMS[exam]?.subjects ? SEO_SUBJECTS.filter((s) => SEO_EXAMS[exam].subjects.includes(s.id)) : SEO_SUBJECTS;

export const SEO_WILAYAS = [
  [1,"أدرار","adrar"],[2,"الشلف","chlef"],[3,"الأغواط","laghouat"],[4,"أم البواقي","oum-el-bouaghi"],
  [5,"باتنة","batna"],[6,"بجاية","bejaia"],[7,"بسكرة","biskra"],[8,"بشار","bechar"],[9,"البليدة","blida"],
  [10,"البويرة","bouira"],[11,"تمنراست","tamanrasset"],[12,"تبسة","tebessa"],[13,"تلمسان","tlemcen"],
  [14,"تيارت","tiaret"],[15,"تيزي وزو","tizi-ouzou"],[16,"الجزائر العاصمة","alger"],[17,"الجلفة","djelfa"],
  [18,"جيجل","jijel"],[19,"سطيف","setif"],[20,"سعيدة","saida"],[21,"سكيكدة","skikda"],
  [22,"سيدي بلعباس","sidi-bel-abbes"],[23,"عنابة","annaba"],[24,"قالمة","guelma"],[25,"قسنطينة","constantine"],
  [26,"المدية","medea"],[27,"مستغانم","mostaganem"],[28,"المسيلة","msila"],[29,"معسكر","mascara"],
  [30,"ورقلة","ouargla"],[31,"وهران","oran"],[32,"البيض","el-bayadh"],[33,"إليزي","illizi"],
  [34,"برج بوعريريج","bordj-bou-arreridj"],[35,"بومرداس","boumerdes"],[36,"الطارف","el-tarf"],
  [37,"تندوف","tindouf"],[38,"تيسمسيلت","tissemsilt"],[39,"الوادي","el-oued"],[40,"خنشلة","khenchela"],
  [41,"سوق أهراس","souk-ahras"],[42,"تيبازة","tipaza"],[43,"ميلة","mila"],[44,"عين الدفلى","ain-defla"],
  [45,"النعامة","naama"],[46,"عين تموشنت","ain-temouchent"],[47,"غرداية","ghardaia"],[48,"غليزان","relizane"],
  [49,"تيميمون","timimoun"],[50,"برج باجي مختار","bordj-badji-mokhtar"],[51,"أولاد جلال","ouled-djellal"],
  [52,"بني عباس","beni-abbes"],[53,"عين صالح","in-salah"],[54,"عين قزام","in-guezzam"],
  [55,"تقرت","touggourt"],[56,"جانت","djanet"],[57,"المغير","el-mghair"],[58,"المنيعة","el-meniaa"]
].map(([code, ar, slug]) => ({ code, ar, slug: `${slug}-${code}` }));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

function page({ title, desc, canonical, h1, body }) {
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:url" content="${esc(canonical)}">
<link rel="icon" type="image/png" href="/assets/logo.png">
<style>body{font-family:system-ui,'Segoe UI',Tahoma,sans-serif;margin:0;background:#f6f8fc;color:#14213d;line-height:1.9}
header,main,footer{max-width:920px;margin:auto;padding:16px 20px}header{display:flex;justify-content:space-between;align-items:center}
a{color:#0b5cad;text-decoration:none}a:hover{text-decoration:underline}.brand{font-weight:800;font-size:1.3rem;color:#14213d}
.card{background:#fff;border:1px solid #e2e8f5;border-radius:14px;padding:20px;margin:16px 0}
.cta{display:inline-block;background:#f5b301;color:#14213d;font-weight:700;padding:12px 22px;border-radius:10px;margin:8px 0}
.links{display:flex;flex-wrap:wrap;gap:8px}.links a{background:#eef3fb;padding:4px 12px;border-radius:999px;font-size:.92rem}
footer{color:#5a6b8c;font-size:.9rem}</style></head><body>
<header><a class="brand" href="/">مدرستي</a><nav><a href="/cours">كل الدروس</a> · <a href="/#/search">ابحث عن أستاذ</a> · <a href="/#/pricing">الأسعار</a></nav></header>
<main><h1>${esc(h1)}</h1>${body}</main>
<footer>مدرستي — دروس دعم عن بعد في كل ولايات الجزائر. اشتراك التلميذ 200 دج/شهر مع شهر أول مجاني، وثمن الحصة يُدفع مباشرة للأستاذ.</footer>
</body></html>`;
}

const searchUrl = (exam, subject, wilaya) =>
  `/#/search?level=${SEO_EXAMS[exam].level}${subject ? `&subject=${subject}` : ""}${wilaya ? `&wilaya=${wilaya}` : ""}`;

export function renderSeoPage(query) {
  const kind = query.seo;
  if (kind === "index") {
    const body = `<div class="card"><p>اختر الامتحان ثم المادة ثم ولايتك، لتصل إلى أساتذة دعم عن بعد متخصصين في تحضيرك، أينما كنت في الجزائر.</p>
    <div class="links"><a href="/cours/bac">دروس الباكالوريا BAC</a><a href="/cours/bem">دروس شهادة التعليم المتوسط BEM</a></div></div>`;
    return { status: 200, html: page({ title: "دروس دعم BAC وBEM في الجزائر | مدرستي",
      desc: "دروس دعم عن بعد لتحضير الباكالوريا وشهادة التعليم المتوسط في كل المواد و58 ولاية جزائرية، مع أساتذة موثّقين وحصة تجريبية.",
      canonical: `${SEO_BASE}/cours`, h1: "دروس الدعم عن بعد في الجزائر — BAC وBEM", body }) };
  }
  const exam = SEO_EXAMS[query.exam];
  if (!exam) return null;
  if (kind === "exam") {
    const links = seoSubjectsFor(query.exam).map((s) => `<a href="/cours/${query.exam}/${s.id}">${esc(s.ar)} ${exam.short}</a>`).join("");
    const body = `<div class="card"><p>${esc(exam.intro)}</p><p>اختر المادة لعرض خطة التحضير وأساتذة ${esc(exam.label)} في ولايتك:</p>
    <div class="links">${links}</div><p><a class="cta" href="${searchUrl(query.exam)}">تصفح كل أساتذة ${exam.short}</a></p></div>`;
    return { status: 200, html: page({ title: `دروس دعم ${exam.label} في كل المواد | مدرستي`,
      desc: `أساتذة دعم عن بعد لتحضير ${exam.label} في الجزائر: كل المواد، 58 ولاية، حصة تجريبية وشهر أول مجاني.`,
      canonical: `${SEO_BASE}/cours/${query.exam}`, h1: `دروس دعم ${exam.label}`, body }) };
  }
  const subject = seoSubjectsFor(query.exam).find((s) => s.id === query.subject);
  if (!subject) return null;
  if (kind === "subject") {
    const links = SEO_WILAYAS.map((w) => `<a href="/cours/${query.exam}/${subject.id}/${w.slug}">${esc(subject.ar)} في ${esc(w.ar)}</a>`).join("");
    const body = `<div class="card"><p>${esc(exam.intro)}</p><p><strong>في ${esc(subject.ar)} نركز على:</strong> ${esc(subject.tip)}</p>
    <p>الدروس عن بعد عبر مكالمة فيديو، فردية أو في قسم صغير حسب رغبتك، وبسعر يحدده الأستاذ. اختر ولايتك:</p>
    <div class="links">${links}</div>
    <p><a class="cta" href="${searchUrl(query.exam, subject.id)}">أساتذة ${esc(subject.ar)} ${exam.short}</a></p></div>`;
    return { status: 200, html: page({ title: `دروس ${subject.ar} ${exam.short} عن بعد | مدرستي`,
      desc: `دروس دعم ${subject.ar} لتحضير ${exam.label} عن بعد في 58 ولاية جزائرية، مع أساتذة موثّقين وحصة تجريبية.`,
      canonical: `${SEO_BASE}/cours/${query.exam}/${subject.id}`,
      h1: `دروس ${subject.ar} — ${exam.label}`, body }) };
  }
  if (kind === "wilaya") {
    const wilaya = SEO_WILAYAS.find((w) => w.slug === query.wilaya);
    if (!wilaya) return null;
    const others = seoSubjectsFor(query.exam).filter((s) => s.id !== subject.id)
      .map((s) => `<a href="/cours/${query.exam}/${s.id}/${wilaya.slug}">${esc(s.ar)} في ${esc(wilaya.ar)}</a>`).join("");
    const body = `<div class="card">
    <p>هل تبحث عن أستاذ ${esc(subject.ar)} في ${esc(wilaya.ar)} لتحضير ${esc(exam.label)}؟ في مدرستي تحضر دروسك عن بعد من بيتك في ${esc(wilaya.ar)}، دون تنقل، مع أستاذ متخصص يتابع تقدمك حصة بعد حصة.</p>
    <p>${esc(exam.intro)}</p>
    <p><strong>محاور ${esc(subject.ar)} الأساسية:</strong> ${esc(subject.tip)}</p>
    <p><strong>كيف تبدأ؟</strong> اختر الأستاذ المناسب، احجز حصة تجريبية إن توفرت، ثم واصل فردياً أو في قسم صغير بسعر يحدده الأستاذ وتدفعه له مباشرة. اشتراك المنصة 200 دج/شهر مع شهر أول مجاني.</p>
    <p><a class="cta" href="${searchUrl(query.exam, subject.id, wilaya.code)}">ابحث عن أستاذ ${esc(subject.ar)} في ${esc(wilaya.ar)}</a></p>
    <p>لم تجد أستاذاً من ${esc(wilaya.ar)} بعد؟ الدروس عن بعد، فأستاذ من أي ولاية يمكنه تدريسك بنفس الجودة: <a href="${searchUrl(query.exam, subject.id)}">عرض كل أساتذة ${esc(subject.ar)} ${exam.short}</a>.</p></div>
    <div class="card"><h2>مواد أخرى في ${esc(wilaya.ar)}</h2><div class="links">${others}</div></div>`;
    return { status: 200, html: page({
      title: `دروس ${subject.ar} ${exam.short} في ${wilaya.ar} | مدرستي`,
      desc: `أستاذ ${subject.ar} لتحضير ${exam.label} في ${wilaya.ar}: دروس دعم عن بعد من بيتك، حصة تجريبية، وشهر أول مجاني في مدرستي.`,
      canonical: `${SEO_BASE}/cours/${query.exam}/${subject.id}/${wilaya.slug}`,
      h1: `دروس ${subject.ar} ${exam.short} في ${wilaya.ar}`, body }) };
  }
  return null;
}

export function seoSitemapUrls() {
  const urls = [`${SEO_BASE}/`, `${SEO_BASE}/cours`];
  for (const exam of Object.keys(SEO_EXAMS)) {
    urls.push(`${SEO_BASE}/cours/${exam}`);
    for (const s of seoSubjectsFor(exam)) {
      urls.push(`${SEO_BASE}/cours/${exam}/${s.id}`);
      for (const w of SEO_WILAYAS) urls.push(`${SEO_BASE}/cours/${exam}/${s.id}/${w.slug}`);
    }
  }
  return urls;
}
