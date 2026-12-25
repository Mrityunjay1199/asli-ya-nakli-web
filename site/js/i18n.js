// @ts-check
// Page strings in English and Hindi (Req 8.1). Rule pack text comes from rules/in.json.
// "{name}" slots are filled by t(). No string may call a message safe or genuine.

/** @typedef {"en" | "hi"} Lang */

/** @type {Record<string, {en: string, hi: string}>} */
export const STRINGS = {
  page_title: { en: "Asli ya Nakli? Check a suspicious call or message", hi: "असली या नकली? संदिग्ध कॉल या संदेश जाँचें" },
  site_name: { en: "Asli ya Nakli?", hi: "असली या नकली?" },
  tagline: { en: "Check a suspicious call or SMS: verdict, why, where to report, by when.", hi: "संदिग्ध कॉल या संदेश जाँचें: नतीजा, वजह, शिकायत कहाँ और कब तक।" },
  intro_new: { en: "New here?", hi: "पहली बार आए हैं?" },
  intro_link: { en: "Start with an example", hi: "किसी उदाहरण से शुरू करें" },
  lang_toggle: { en: "हिंदी", hi: "English" },
  privacy: {
    en: "Checks on this page run in your browser. If you chat with the assistant, your messages and the page data it reads (your case list, a case's details when you ask about it, your last check) go to the AI provider you chose, on your own key.",
    hi: "इस पेज की जाँच आपके ब्राउज़र में ही होती है। अगर आप असिस्टेंट से बात करते हैं, तो आपके संदेश और पेज का वह डेटा जो असिस्टेंट पढ़ता है (आपके केस की सूची, पूछने पर किसी केस का ब्योरा, आपकी पिछली जाँच) आपके चुने हुए AI प्रोवाइडर को, आपकी अपनी key से, जाते हैं।",
  },
  check_heading: { en: "Check a message", hi: "संदेश जाँचें" },
  text_label: { en: "Message text, or what the caller said", hi: "संदेश का टेक्स्ट, या कॉल करने वाले ने क्या कहा" },
  channel_label: { en: "How did it reach you?", hi: "यह आप तक कैसे पहुँचा?" },
  channel_none: { en: "Not sure", hi: "पता नहीं" },
  channel_call: { en: "Phone call", hi: "फ़ोन कॉल" },
  channel_sms: { en: "SMS", hi: "SMS" },
  channel_whatsapp: { en: "WhatsApp", hi: "WhatsApp" },
  number_label: { en: "Sender's phone number (optional)", hi: "भेजने वाले का फ़ोन नंबर (ज़रूरी नहीं)" },
  number_kind_label: { en: "No number to enter: it was an ordinary 10-digit number", hi: "नंबर नहीं लिख रहे: वह एक आम 10 अंकों का नंबर था" },
  header_label: { en: "SMS header, such as XY-ABCDEF-S (optional)", hi: "SMS हेडर, जैसे XY-ABCDEF-S (ज़रूरी नहीं)" },
  more_details: { en: "More details (optional)", hi: "और जानकारी (ज़रूरी नहीं)" },
  check_button: { en: "Check", hi: "जाँचें" },
  examples_heading: { en: "Try an example", hi: "कोई उदाहरण आज़माएँ" },
  example_digital_arrest: { en: "\u201CDigital arrest\u201D call", hi: "\u201Cडिजिटल अरेस्ट\u201D कॉल" },
  example_kyc_sms: { en: "KYC SMS", hi: "KYC वाला SMS" },
  example_electricity: { en: "Power cut tonight (Hinglish)", hi: "आज रात बिजली कटने का संदेश (हिंग्लिश)" },
  example_bank_call: { en: "\u201CBank\u201D call from a 10-digit number", hi: "10 अंकों वाले नंबर से \u201Cबैंक\u201D की कॉल" },
  example_delivery_otp: { en: "Delivery OTP message", hi: "डिलीवरी OTP का संदेश" },
  verdict_do_not_respond: { en: "Do not respond", hi: "जवाब न दें" },
  verdict_be_careful: { en: "Be careful", hi: "सावधान रहें" },
  verdict_no_signs_found: { en: "No signs found", hi: "कोई निशान नहीं मिला" },
  signs_heading: { en: "Scam signs found", hi: "ठगी के निशान मिले" },
  quote_label: { en: "Words that raised it:", hi: "किन शब्दों से पता चला:" },
  source_label: { en: "Official source:", hi: "आधिकारिक स्रोत:" },
  sender_heading: { en: "About the sender", hi: "भेजने वाले के बारे में" },
  sender_number: { en: "Number:", hi: "नंबर:" },
  sender_header: { en: "Header:", hi: "हेडर:" },
  header_lookup: { en: "Look up this header on TRAI's site", hi: "यह हेडर TRAI की साइट पर देखें" },
  steps_heading: { en: "Where to report, and by when", hi: "शिकायत कहाँ करें, और कब तक" },
  situation_label: { en: "What happened?", hi: "क्या हुआ?" },
  situation_money_lost: { en: "I lost money", hi: "मेरे पैसे गए" },
  situation_attempted_fraud: { en: "Someone tried to cheat me, but I lost no money", hi: "किसी ने ठगने की कोशिश की, पर पैसे नहीं गए" },
  situation_spam_commercial: { en: "Unwanted promotional call or SMS", hi: "बिना माँगी प्रचार वाली कॉल या SMS" },
  situation_intl_call_plus91: { en: "An international call showed a +91 number", hi: "विदेशी कॉल पर +91 वाला नंबर दिखा" },
  situation_unknown_connection: { en: "A mobile connection in my name that I do not know", hi: "मेरे नाम पर कोई मोबाइल कनेक्शन जिसे मैं नहीं जानता" },
  incident_label: { en: "Date it happened (for money lost: the transaction date)", hi: "यह कब हुआ (पैसे गए हों तो: लेन-देन की तारीख़)" },
  bank_date_label: { en: "Date you got the bank's message about it (money lost, optional)", hi: "बैंक का इसके बारे में संदेश किस तारीख़ को मिला (पैसे गए हों तो, ज़रूरी नहीं)" },
  steps_button: { en: "Show the steps", hi: "क़दम दिखाएँ" },
  report_by: { en: "Report by {date}", hi: "{date} तक शिकायत करें" },
  days_left: { en: "{n} days left", hi: "{n} दिन बाक़ी" },
  day_left: { en: "1 day left", hi: "1 दिन बाक़ी" },
  last_day: { en: "Today is the last day", hi: "आज आख़िरी दिन है" },
  days_ago: { en: "passed {n} days ago", hi: "{n} दिन पहले निकल गई" },
  day_ago: { en: "passed 1 day ago", hi: "1 दिन पहले निकल गई" },
  rbi_heading: { en: "Your liability under the RBI rule", hi: "RBI नियम के तहत आपकी ज़िम्मेदारी" },
  zero_by: { en: "Zero liability for a third-party breach if you tell your bank by {date}", hi: "तीसरे पक्ष की गड़बड़ी पर, {date} तक बैंक को बताने पर आपकी कोई ज़िम्मेदारी नहीं" },
  limited_by: { en: "Limited liability for a third-party breach if you tell your bank by {date}", hi: "तीसरे पक्ष की गड़बड़ी पर, {date} तक बैंक को बताने पर सीमित ज़िम्मेदारी" },
  relief_by: { en: "One-time relief: report by {date}", hi: "एक बार की राहत: {date} तक शिकायत करें" },
  caps_heading: { en: "Most you pay, by account type", hi: "खाते के प्रकार के हिसाब से आप ज़्यादा से ज़्यादा कितना भरेंगे" },
  applies_to: { en: "Applies to:", hi: "किन पर लागू:" },
  drafts_heading: { en: "Write the complaint text", hi: "शिकायत का टेक्स्ट लिखें" },
  kind_label: { en: "Complaint", hi: "शिकायत" },
  kind_ucc_1909: { en: "1909 SMS complaint (unwanted promotional call or SMS)", hi: "1909 पर SMS शिकायत (बिना माँगी प्रचार कॉल या SMS)" },
  kind_chakshu: { en: "Chakshu report (fraud attempt)", hi: "चक्षु शिकायत (ठगी की कोशिश)" },
  sender_label: { en: "Sender's number or header", hi: "भेजने वाले का नंबर या हेडर" },
  draft_date_label: { en: "Date you got it", hi: "यह किस तारीख़ को मिला" },
  summary_label: { en: "What happened, in a few words (for Chakshu)", hi: "क्या हुआ, कुछ शब्दों में (चक्षु के लिए)" },
  draft_button: { en: "Write the text", hi: "टेक्स्ट लिखें" },
  copy_button: { en: "Copy the text", hi: "टेक्स्ट कॉपी करें" },
  copied: { en: "Copied. Paste it where shown above.", hi: "कॉपी हो गया। ऊपर बताई जगह पर चिपकाएँ।" },
  copy_failed: { en: "Could not copy. Select the text and copy it yourself.", hi: "कॉपी नहीं हो सका। टेक्स्ट चुनकर ख़ुद कॉपी करें।" },
  send_to: { en: "Send to:", hi: "यहाँ भेजें:" },
  cases_heading: { en: "Your saved cases", hi: "आपके सेव किए केस" },
  cases_note: { en: "Saved only in this browser, on no server. Reference numbers stay out of what the assistant reads unless you ask it about a case.", hi: "सिर्फ़ इसी ब्राउज़र में सेव होते हैं, किसी सर्वर पर नहीं। जब तक आप असिस्टेंट से किसी केस के बारे में न पूछें, रेफ़रेंस नंबर उसे नहीं दिखते।" },
  case_title_label: { en: "What happened (short title)", hi: "क्या हुआ (छोटा शीर्षक)" },
  case_date_label: { en: "Date it happened", hi: "यह कब हुआ" },
  case_refs_label: { en: "Reference numbers, one per line (up to 5), such as your NCRP acknowledgement", hi: "रेफ़रेंस नंबर, हर लाइन में एक (ज़्यादा से ज़्यादा 5), जैसे NCRP की पावती" },
  save_button: { en: "Save the case", hi: "केस सेव करें" },
  no_cases: { en: "No saved cases.", hi: "कोई केस सेव नहीं है।" },
  summary_button: { en: "Copy summary", hi: "सारांश कॉपी करें" },
  summary_copied: { en: "Summary copied. Paste it where you need it.", hi: "सारांश कॉपी हो गया। जहाँ ज़रूरत हो, वहाँ पेस्ट करें।" },
  summary_copy_failed: { en: "Could not copy. Select the summary in the box below and copy it yourself.", hi: "कॉपी नहीं हो सका। नीचे दिए बॉक्स में सारांश चुनकर ख़ुद कॉपी करें।" },
  summary_box_label: { en: "Case summary", hi: "केस का सारांश" },
  summary_situation: { en: "What happened", hi: "क्या हुआ" },
  summary_deadlines: { en: "Deadlines (days left as of {date})", hi: "समय-सीमाएँ ({date} के हिसाब से बाक़ी दिन)" },
  summary_refs: { en: "Reference numbers", hi: "रेफ़रेंस नंबर" },
  deadline_ucc_1909: { en: "1909 complaint", hi: "1909 शिकायत" },
  deadline_chakshu: { en: "Chakshu report", hi: "चक्षु शिकायत" },
  deadline_rbi_zero_liability: { en: "Tell your bank (zero liability for a third-party breach)", hi: "बैंक को बताएँ (तीसरे पक्ष की गड़बड़ी पर कोई ज़िम्मेदारी नहीं)" },
  deadline_rbi_limited_liability: { en: "Tell your bank (limited liability for a third-party breach)", hi: "बैंक को बताएँ (तीसरे पक्ष की गड़बड़ी पर सीमित ज़िम्मेदारी)" },
  deadline_rbi_one_time_relief: { en: "One-time relief report", hi: "एक बार की राहत के लिए शिकायत" },
  delete_button: { en: "Delete", hi: "हटाएँ" },
  delete_all_button: { en: "Delete all cases", hi: "सभी केस हटाएँ" },
  confirm_delete_title: { en: "Delete this case?", hi: "यह केस हटाएँ?" },
  confirm_delete_all_title: { en: "Delete all saved cases?", hi: "सभी सेव किए केस हटाएँ?" },
  confirm_sentence: { en: "This cannot be undone.", hi: "इसे वापस नहीं लाया जा सकता।" },
  confirm_delete: { en: "Delete the case", hi: "केस हटाएँ" },
  confirm_delete_all: { en: "Delete all cases", hi: "सभी केस हटाएँ" },
  confirm_keep: { en: "Keep it", hi: "रहने दें" },
  how_heading: { en: "How we decide", hi: "हम कैसे तय करते हैं" },
  how_intro: {
    en: "The page decides every verdict from the official rules below; the assistant only explains them.",
    hi: "पेज हर नतीजा नीचे दिए गए आधिकारिक नियमों से तय करता है; असिस्टेंट सिर्फ़ उन्हें समझाता है।",
  },
  how_signs_heading: { en: "Signs we look for in the message", hi: "संदेश में हम ये निशान देखते हैं" },
  how_sender_heading: { en: "Rules about the sender", hi: "भेजने वाले से जुड़े नियम" },
  how_limits_heading: { en: "What this site cannot do", hi: "यह साइट क्या नहीं कर सकती" },
  cannot_1: { en: "Identify who owns a phone number or SMS header.", hi: "यह बताना कि कोई फ़ोन नंबर या SMS हेडर किसका है।" },
  cannot_2: { en: "File a complaint or a police report for the visitor.", hi: "आपकी ओर से शिकायत या पुलिस रिपोर्ट दर्ज करना।" },
  cannot_3: { en: "Recover lost money.", hi: "गँवाए हुए पैसे वापस दिलाना।" },
  cannot_4: { en: "Give legal advice.", hi: "क़ानूनी सलाह देना।" },
  footer_checked: { en: "Rules checked on {date} (Rule pack {version}). Each rule shown links to its official source.", hi: "नियम {date} को जाँचे गए (नियम पैक {version})। दिखाए गए हर नियम के साथ उसका आधिकारिक स्रोत दिया है।" },
  assistant_heading: { en: "Ask the assistant", hi: "असिस्टेंट से पूछें" },
  assistant_sentence: {
    en: "Tell it what happened in English, Hindi or Hinglish. It uses this page's own checks, steps and drafts, and can save or delete a case for you.",
    hi: "जो हुआ वह अंग्रेज़ी, हिंदी या हिंग्लिश में बताएँ। यह इसी पेज की जाँच, क़दम और शिकायत के टेक्स्ट का इस्तेमाल करता है, और आपके लिए केस सेव कर सकता है या हटा सकता है।",
  },
  assistant_note: {
    en: "Your messages and the page data it reads go to the AI provider you choose in the settings below, on your own key. You confirm before it saves or deletes a case. The chat's buttons, settings and status messages are in English.",
    hi: "आपके संदेश और पेज का जो डेटा यह पढ़ता है, वह नीचे की सेटिंग में चुने गए AI प्रोवाइडर को, आपकी अपनी key से, जाता है। केस सेव करने या हटाने से पहले यह आपसे पूछता है। चैट के बटन, सेटिंग और स्थिति संदेश अंग्रेज़ी में हैं।",
  },
  assistant_connecting: {
    en: "Connecting the assistant… If this message stays, the assistant could not load. You can still use the page directly.",
    hi: "असिस्टेंट जुड़ रहा है… अगर यह संदेश बना रहे, तो असिस्टेंट लोड नहीं हो सका। आप पेज का सीधे इस्तेमाल कर सकते हैं।",
  },
  assistant_needs_key: { en: "The assistant needs your AI provider key. Add it in AI model settings below.", hi: "असिस्टेंट को आपके AI प्रोवाइडर की key चाहिए। उसे नीचे AI model settings में जोड़ें।" },
  assistant_keyless: { en: "The checks above work without a key.", hi: "ऊपर की जाँच बिना key के भी काम करती है।" },
  assistant_connected: { en: "Assistant connected to this page.", hi: "असिस्टेंट इस पेज से जुड़ गया है।" },
  assistant_failed: { en: "The assistant could not load. You can still use the page directly.", hi: "असिस्टेंट लोड नहीं हो सका। आप पेज का सीधे इस्तेमाल कर सकते हैं।" },
  assistant_greeting: {
    en: "Tell me about the call, SMS or WhatsApp message, in English, Hindi or Hinglish. I can check it against official rules, give the reporting steps with deadlines, write the complaint text, and save or delete a case. For a job offer, I can also ask the Nijama job-offer checker about known job-scam patterns, if you agree.",
    hi: "कॉल, SMS या WhatsApp संदेश के बारे में बताइए, हिंदी, अंग्रेज़ी या हिंग्लिश में। मैं उसे आधिकारिक नियमों से जाँच सकता हूँ, शिकायत करने के कदम उनकी समय-सीमा के साथ बता सकता हूँ, शिकायत का टेक्स्ट लिख सकता हूँ, और केस सेव या डिलीट कर सकता हूँ। नौकरी के ऑफ़र के लिए, आप मानें तो मैं Nijama job-offer checker से नौकरी की ठगी के जाने-पहचाने तरीकों के बारे में भी पूछ सकता हूँ।",
  },
  assistant_setup: {
    en: "Check a suspicious call, SMS or WhatsApp message against official Indian rules, see where and by when to report it, and get the complaint text.\n\nTo start, connect an AI provider. In ⚙ AI model settings, select Connect with Otari (US or EU) or Connect with OpenRouter. Or choose a provider, create a key on its site, paste it into the API key field and select Save and start. Your key is saved in this browser.",
    hi: "संदिग्ध कॉल, SMS या WhatsApp संदेश को भारत के आधिकारिक नियमों से जाँचें, देखें कि शिकायत कहाँ और कब तक करनी है, और शिकायत का टेक्स्ट पाएँ।\n\nशुरू करने के लिए कोई AI प्रोवाइडर जोड़ें। ⚙ AI model settings में Connect with Otari (US or EU) या Connect with OpenRouter चुनें। या कोई प्रोवाइडर चुनें, उसकी साइट पर एक key बनाएँ, उसे API key वाले खाने में डालें और Save and start चुनें। आपकी key इसी ब्राउज़र में सेव रहती है।",
  },
  related_label: { en: "Related checker for job offers in Tamil Nadu:", hi: "तमिलनाडु की नौकरी के ऑफ़र के लिए दूसरी जाँच साइट:" },
  nijama_link: { en: "Nijama job-offer checker", hi: "Nijama नौकरी-ऑफ़र जाँच" },
  load_failed: { en: "The rules could not load. Reload the page.", hi: "नियम लोड नहीं हो सके। पेज फिर से खोलें।" },
  weekday_Sunday: { en: "Sunday", hi: "रविवार" },
  weekday_Monday: { en: "Monday", hi: "सोमवार" },
  weekday_Tuesday: { en: "Tuesday", hi: "मंगलवार" },
  weekday_Wednesday: { en: "Wednesday", hi: "बुधवार" },
  weekday_Thursday: { en: "Thursday", hi: "गुरुवार" },
  weekday_Friday: { en: "Friday", hi: "शुक्रवार" },
  weekday_Saturday: { en: "Saturday", hi: "शनिवार" },
};

/**
 * A page string in the given language, with {name} slots filled.
 * @param {string} key
 * @param {Lang} lang
 * @param {Record<string, string | number>} [values]
 * @returns {string}
 */
export function t(key, lang, values = {}) {
  const entry = STRINGS[key];
  if (!entry) throw new Error(`Unknown page string: ${key}`);
  return entry[lang].replace(/\{(\w+)\}/gu, (slot, name) => (Object.hasOwn(values, name) ? String(values[name]) : slot));
}

/**
 * A date as "Monday, 11/01/2027" in the given language (dd/mm/yyyy, the form Indian forms use).
 * @param {{date: string, weekday: string}} d
 * @param {Lang} lang
 * @returns {string}
 */
export function dateText(d, lang) {
  const [y, m, day] = d.date.split("-");
  return `${t(`weekday_${d.weekday}`, lang)}, ${day}/${m}/${y}`;
}
