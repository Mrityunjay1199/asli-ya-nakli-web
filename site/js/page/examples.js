// @ts-check
// One-click examples for the check form (peer-ready R1). Pure data, no DOM.
// Every example is invented: no phone number, no run of 10 digits, links end in ".example",
// headers use the invented form of the sample queries, no real bank is named (K-073). Labels live in i18n.js as
// `example_<id>`; the message text stays in its own language. tests/page/examples.test.mjs
// pins each example's verdict and Signs against the Rule pack.
/** @typedef {{id: string, text: string, channel?: "call" | "sms" | "whatsapp", header?: string, numberKind?: "ten_digit"}} Example */
/** @type {readonly Example[]} */
export const EXAMPLES = Object.freeze([
  {
    id: "digital_arrest",
    text: "This is the CBI cyber cell. A parcel in your name has been seized by customs with drugs. You are under digital arrest. Do not tell anyone and stay on this video call.",
    channel: "call",
  },
  {
    id: "kyc_sms",
    text: "Dear customer, your KYC is pending and your bank account will be blocked today. Update now at http://bank-kyc.example",
    channel: "sms",
    header: "XY-BNKALR-P",
  },
  {
    id: "electricity",
    text: "Aapki bijli aaj raat 9:30 baje kat jayegi kyunki pichhle mahine ka bill update nahi hua. Turant electricity officer se baat karein.",
    channel: "whatsapp",
  },
  {
    id: "bank_call",
    text: "Bank called me.",
    channel: "call",
    numberKind: "ten_digit",
  },
  {
    id: "delivery_otp",
    text: "Your parcel is out for delivery today. Keep your delivery OTP ready and give it only to the agent at your door.",
    channel: "sms",
  },
]);
