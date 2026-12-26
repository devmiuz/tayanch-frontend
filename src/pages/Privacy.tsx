import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";

/**
 * The privacy policy of the mobile app and of this portal. Google Play wants it at a
 * public address, linked in the app as well. It describes what the code really does:
 * change it together with the code (a new field, permission, service or KEEP_DAYS).
 */
const UPDATED = { uz: "2026-yil 27-dekabr", en: "27 December 2026" };
const DEVELOPER = import.meta.env.VITE_DEVELOPER_NAME as string | undefined;
const EMAIL = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;

type Item = string | [title: string, text: string];
interface Section {
  title: string;
  text?: string;
  items?: Item[];
  after?: string;
}

const uz: Section[] = [
  {
    title: "Qanday ma'lumot yig'iladi",
    items: [
      ["Ro'yxatdan o'tishda", "telefon raqami, ism-familiya, yosh va parol."],
      ["Yo'nalish tanlashda", "mutaxassislik, qiziqishlar va kutilayotgan maosh."],
      ["Ish qidirishda", "siz yuklagan PDF rezyume, vakansiyalarga arizalar va ularning holati."],
      ["O'qish davomida", "tugatilgan mavzular, test javoblarining natijasi va vaqti, XP, Arena g'alabalari, maqola o'qilgan vaqt va chalg'ishlar soni, sinov qoidasi buzilgan bo'lsa uning sababi, siz yuborgan GitHub loyihasi havolasi va savollar ustidan shikoyatlaringiz."],
      ["Sinov intervyusida", "suhbatdosh qo'ygan baho va izoh. Video va ovoz jonli uzatiladi, Tayanch ularni yozib olmaydi."],
      ["Xavfsizlik uchun", "har bir kirish vaqti, IP manzil, telefon modeli, Android versiyasi va shu ilova uchun hosil qilingan qurilma identifikatori."],
    ],
    after: "Joylashuv, kontaktlar, SMS, qo'ng'iroqlar ro'yxati va galereya o'qilmaydi. Ilovada reklama va reklama kuzatuvchilari yo'q.",
  },
  {
    title: "Telefondagi ruxsatlar",
    items: [
      ["Kamera va mikrofon", "faqat video intervyu uchun, intervyu boshlanganda so'raladi."],
      ["Biometriya", "ilovani tez ochish uchun. Barmoq izi va yuz ma'lumoti telefondan chiqmaydi, ilova faqat tekshiruv natijasini oladi."],
      ["Sinov vaqtidagi tekshiruv", "ilova qo'ng'iroqqa javob berilganini yoki boshqa oyna ochilganini aniqlaydi. Kim qo'ng'iroq qilgani va boshqa ilovalardagi ma'lumotlar o'qilmaydi."],
    ],
  },
  {
    title: "Ma'lumotlar nima uchun kerak",
    items: [
      "hisobni ochish va telefon raqamini tasdiqlash;",
      "o'quv xaritasini tuzish, testlarni baholash va reytingni yuritish;",
      "arizani ish beruvchiga yetkazish va sinov intervyusini o'tkazish;",
      "begona kirish, firibgarlik va sinovdagi qoidabuzarlikni aniqlash.",
    ],
    after: "Ma'lumotlar sotilmaydi va reklama uchun ishlatilmaydi. Ular ro'yxatdan o'tishda bergan roziligingiz asosida qayta ishlanadi.",
  },
  {
    title: "Tayanch ichida kim nimani ko'radi",
    items: [
      ["Boshqa nomzodlar", "reyting va Arenada qisqa ismingiz (masalan, \"Jasur A.\"), darajangiz va XP balingizni ko'radi."],
      ["Ish beruvchi", "faqat o'z vakansiyasiga ariza yuborsangiz, ismingiz, mutaxassisligingiz, darajangiz, balingiz va rezyumengizni ko'radi."],
      ["Intervyu oluvchi", "intervyu so'rasangiz, ismingiz, mutaxassisligingiz, natijalaringiz va javob berish tezligingizni ko'radi, so'rovni qabul qilgach rezyumengizni ham ocha oladi."],
      ["Administrator", "xavfsizlik hodisalarini ko'radi: ism, IP manzil, qurilma va hodisa sababi."],
    ],
    after: "Telefon raqamingiz va kutilayotgan maoshingiz boshqa foydalanuvchilarga ko'rsatilmaydi.",
  },
  {
    title: "Tashqi xizmatlar",
    text: "Ayrim ishlar boshqa kompaniyalar xizmati orqali bajariladi. Ularning serverlari boshqa davlatlarda bo'lishi mumkin. Har biriga faqat quyidagilar yuboriladi:",
    items: [
      ["Ahost", "ma'lumotlar bazasi shu kompaniyaning O'zbekistondagi serverida saqlanadi."],
      ["Amazon Web Services", "ilovaning bekend serveri shu yerda ishlaydi. Ma'lumotlar u orqali o'tadi, lekin hisob ma'lumotlari u yerda saqlanmaydi."],
      ["Telegram Gateway", "telefon raqami va bir martalik kod."],
      ["Agora", "video intervyu paytidagi tasvir, ovoz va ulanish ma'lumotlari."],
      ["Anthropic (Claude)", "o'quv xaritasini tuzish uchun mutaxassislik va qiziqish nomi. Ism, telefon va maosh yuborilmaydi."],
      ["GitHub", "siz topshirgan ochiq loyihaning nomi."],
      ["Have I Been Pwned", "parol xeshining dastlabki 5 belgisi. Undan parolni bilib bo'lmaydi."],
      ["Google", "telefonning xavfsizlik sertifikati haqiqiyligini tekshirish ro'yxati olinadi, sizga oid ma'lumot yuborilmaydi."],
    ],
    after: "Darslardagi tashqi sayt va videolar o'z qoidalari bo'yicha ishlaydi va IP manzilingizni ko'radi. Ma'lumot davlat organiga faqat qonun talab qilganda beriladi.",
  },
  {
    title: "Himoya",
    text: "Ilova va server orasidagi aloqa shifrlanadi. Telefon raqami, kutilayotgan maosh va rezyume bazada shifrlangan holda, parol esa faqat Argon2id xeshi ko'rinishida saqlanadi. Telefondagi kirish kalitlari Android Keystore bilan himoyalangan. Hech bir himoya to'liq kafolat bermaydi, shuning uchun kuchli parol tanlang va kodni hech kimga aytmang.",
  },
  {
    title: "Qancha vaqt saqlanadi",
    items: [
      ["Hisob ochiq bo'lsa", "ma'lumotlar hisob o'chirilguncha saqlanadi."],
      ["Hisob o'chirilsa", "u darhol yopiladi. Ism, telefon raqami, yosh, maosh, rezyume, arizalar, baholar, natijalar va kirishlar tarixi 30 kun ichida yo'q qilinadi."],
      ["Shundan keyin", "xavfsizlik jurnalida ismsiz ichki raqam va amallar vaqti qoladi. Bu firibgarlikning oldini olish uchun kerak. Bazaning zaxira nusxalarida ma'lumot ular yangilanguncha turishi mumkin."],
      ["Hisobi yo'q raqamlar", "kod so'ralgan yoki kirishga uringan raqamning o'zi emas, undan hisoblangan maxfiy qiymat saqlanadi. Bu cheklovlar ishlashi uchun kerak."],
    ],
  },
  {
    title: "Sizning huquqlaringiz",
    items: [
      "ma'lumotlaringiz va oxirgi kirishlarni ilovaning Profil bo'limida ko'rish;",
      "rezyumeni almashtirish yoki o'chirish;",
      "xato ma'lumotni tuzatishni yoki nusxasini olishni so'rash, buning uchun bizga yozing;",
      "hisobni o'chirib, rozilikni istalgan vaqtda qaytarib olish.",
    ],
  },
  {
    title: "Yosh chegarasi",
    text: "Tayanch 14 yoshdan boshlab foydalanish uchun mo'ljallangan. Kichikroq bola ro'yxatdan o'tganini bilsangiz, bizga yozing, hisobni o'chiramiz.",
  },
  {
    title: "Tayanch Evaluator veb-sayti",
    text: "Ish beruvchi, intervyu oluvchi va administratorlarning ismi, telefon raqami, parol xeshi, kirishlari va qabul qilgan qarorlari saqlanadi. Sayt cookie ishlatmaydi, kirish kaliti brauzerning o'zida saqlanadi. Bu hisoblarni o'chirish uchun bizga yozing.",
  },
  {
    title: "O'zgarishlar",
    text: "Siyosat o'zgarsa, yangi matn va sana shu sahifada chiqadi.",
  },
];

const en: Section[] = [
  {
    title: "What we collect",
    items: [
      ["When you register", "phone number, full name, age and password."],
      ["When you choose a direction", "your major, interests and expected salary."],
      ["When you look for work", "the PDF resume you upload, your applications and their status."],
      ["While you learn", "finished topics, results and timing of test answers, XP, Arena wins, reading time and number of distractions, the reason if a test rule was broken, the GitHub project link you submit and your reports about questions."],
      ["In a mock interview", "the score and notes of the interviewer. Video and sound are transmitted live; Tayanch does not record them."],
      ["For security", "the time of every sign-in, IP address, phone model, Android version and a device identifier made for this app."],
    ],
    after: "We do not read your location, contacts, SMS, call list or gallery. The app has no advertising and no advertising trackers.",
  },
  {
    title: "Permissions on your phone",
    items: [
      ["Camera and microphone", "only for the video interview, asked for when it starts."],
      ["Biometrics", "to open the app quickly. Fingerprint and face data never leave the phone; the app only learns whether the check passed."],
      ["Checks during a test", "the app notices that a call was answered or another window was opened. It does not read who called or anything inside other apps."],
    ],
  },
  {
    title: "What we use it for",
    items: [
      "opening your account and confirming your phone number;",
      "building your roadmap, grading tests and keeping the ranking;",
      "passing your application to the employer and holding the mock interview;",
      "detecting strangers in your account, fraud and broken test rules.",
    ],
    after: "We do not sell your data or use it for advertising. We process it on the basis of the consent you give when you register.",
  },
  {
    title: "Who sees what inside Tayanch",
    items: [
      ["Other candidates", "see your short name (for example \"Jasur A.\"), level and XP in the ranking and the Arena."],
      ["An employer", "sees your name, major, level, score and resume only if you apply to their vacancy."],
      ["An interviewer", "sees your name, major, results and answering speed when you ask for an interview, and can open your resume after accepting the request."],
      ["The administrator", "sees security events: name, IP address, device and the reason."],
    ],
    after: "Your phone number and expected salary are not shown to other users.",
  },
  {
    title: "Outside services",
    text: "Some work is done by services of other companies. Their servers may be in other countries. Each receives only the following:",
    items: [
      ["Ahost", "the database is stored on a server of this company in Uzbekistan."],
      ["Amazon Web Services", "runs the backend server of the app. Data passes through it, but account data is not stored there."],
      ["Telegram Gateway", "your phone number and the one-time code."],
      ["Agora", "picture, sound and connection data during a video interview."],
      ["Anthropic (Claude)", "the names of your major and interest, to build a roadmap. Name, phone and salary are not sent."],
      ["GitHub", "the name of the public project you submit."],
      ["Have I Been Pwned", "the first 5 characters of the password hash. The password cannot be learned from them."],
      ["Google", "we download the list used to check that a phone's security certificate is genuine; nothing about you is sent."],
    ],
    after: "Outside websites and videos in the lessons follow their own rules and see your IP address. We give data to a public authority only when the law requires it.",
  },
  {
    title: "Protection",
    text: "The connection between the app and the server is encrypted. Phone number, expected salary and resume are stored encrypted, and the password only as an Argon2id hash. Sign-in keys on the phone are protected by Android Keystore. No protection is complete, so choose a strong password and never tell anyone your code.",
  },
  {
    title: "How long we keep it",
    items: [
      ["While the account is open", "data is kept until you delete the account."],
      ["When you delete the account", "it is closed at once. Name, phone number, age, salary, resume, applications, scores, results and sign-in history are erased within 30 days."],
      ["After that", "the security log keeps an internal number without a name and the time of actions, which is needed to prevent fraud. Database backups may hold the data until they are replaced."],
      ["Numbers without an account", "if a code was requested or a sign-in was tried, we keep a secret value computed from the number, not the number itself. The limits on attempts need it."],
    ],
  },
  {
    title: "Your rights",
    items: [
      "see your data and latest sign-ins in the Profile section of the app;",
      "replace or delete your resume;",
      "ask us to correct wrong data or send you a copy, by writing to us;",
      "delete the account and so withdraw your consent at any time.",
    ],
  },
  {
    title: "Age limit",
    text: "Tayanch is meant for people aged 14 and over. If you learn that a younger child has registered, write to us and we will delete the account.",
  },
  {
    title: "The Tayanch Evaluator website",
    text: "For employers, interviewers and administrators we store the name, phone number, password hash, sign-ins and decisions made. The site uses no cookies; the sign-in key is kept in the browser itself. To delete such an account, write to us.",
  },
  {
    title: "Changes",
    text: "If the policy changes, the new text and date appear on this page.",
  },
];

export default function Privacy() {
  const [params] = useSearchParams();
  const english = params.get("lang") === "en";
  const t = (a: string, b: string) => (english ? b : a);
  const title = t("Maxfiylik siyosati", "Privacy policy");

  useEffect(() => {
    document.title = `Tayanch – ${title}`;
    document.documentElement.lang = english ? "en" : "uz";
    return () => { document.documentElement.lang = "uz"; };
  }, [title, english]);

  const missing = <span className="text-amber-400">{t("hali ko'rsatilmagan", "not given yet")}</span>;
  const link = "text-brand underline underline-offset-2";

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 text-slate-300">
      <div className="flex items-baseline justify-between gap-4">
        <div className="text-3xl font-bold tracking-tight text-brand">Tayanch</div>
        <Link to={english ? "/privacy" : "/privacy?lang=en"} className={"text-sm " + link}>{t("English", "O'zbekcha")}</Link>
      </div>
      <h1 className="mt-2 text-xl font-semibold text-slate-100">{title}</h1>
      <p className="mt-1 text-sm text-slate-400">{t("Kuchga kirgan sana: ", "In force from ")}{english ? UPDATED.en : UPDATED.uz}</p>
      <p className="mt-4 leading-relaxed">
        {t(
          "Bu siyosat \"Tayanch: Karyera Akseleratori\" mobil ilovasi va Tayanch Evaluator veb-sayti qanday ma'lumot yig'ishi, uni nima uchun ishlatishi va qanday o'chirishingiz mumkinligini tushuntiradi.",
          "This policy explains what data the Tayanch: Karyera Akseleratori mobile app and the Tayanch Evaluator website collect, what it is used for and how you can delete it.",
        )}
      </p>

      {(english ? en : uz).map((s) => (
        <section key={s.title} className="mt-8 leading-relaxed">
          <h2 className="text-lg font-semibold text-slate-100">{s.title}</h2>
          {s.text && <p className="mt-2">{s.text}</p>}
          {s.items && (
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              {s.items.map((i) => typeof i === "string"
                ? <li key={i}>{i}</li>
                : <li key={i[0]}><span className="font-medium text-slate-100">{i[0]}:</span> {i[1]}</li>)}
            </ul>
          )}
          {s.after && <p className="mt-2">{s.after}</p>}
        </section>
      ))}

      <section className="mt-8 leading-relaxed">
        <h2 className="text-lg font-semibold text-slate-100">{t("Hisobni o'chirish va aloqa", "Deleting the account and contact")}</h2>
        <p className="mt-2">
          {t("Hisobni ilovaning Profil bo'limida yoki ", "Delete the account in the Profile section of the app or on ")}
          <Link to="/delete-account" className={link}>{t("shu sahifada", "this page")}</Link>
          {t(" o'chirasiz, u ilovasiz ham ishlaydi.", ", which works without the app.")}
        </p>
        <p className="mt-2">{t("Ma'lumotlar uchun javobgar: ", "Responsible for the data: ")}{DEVELOPER || missing}</p>
        <p>{t("Elektron pochta: ", "Email: ")}{EMAIL ? <a href={`mailto:${EMAIL}`} className={link}>{EMAIL}</a> : missing}</p>
      </section>
    </main>
  );
}
