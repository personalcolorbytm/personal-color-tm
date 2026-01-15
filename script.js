const el = (id) => document.getElementById(id);

// FORM
const analyzeBtn = el("analyzeBtn");
const resetBtn = el("resetBtn");
const resultBox = el("result");

// CAMERA
const startCamBtn = el("startCamBtn");
const captureBtn = el("captureBtn");
const stopCamBtn = el("stopCamBtn");
const clearShotBtn= el("clearShotBtn");

const videoEl = el("video");
const canvasEl = el("canvas");
const shotWrap = el("shotWrap");
const shotImg = el("shotImg");

let camStream = null;

async function startCamera(){
try{
camStream = await navigator.mediaDevices.getUserMedia({
video: { facingMode: "user" },
audio: false
});
videoEl.srcObject = camStream;
captureBtn.disabled = false;
stopCamBtn.disabled = false;
}catch(err){
showInlineMessage(`เปิดกล้องไม่สำเร็จ: ${err?.message || err}`);
}
}

function stopCamera(){
if(camStream){
camStream.getTracks().forEach(t => t.stop());
camStream = null;
}
videoEl.srcObject = null;
captureBtn.disabled = true;
stopCamBtn.disabled = true;
}

function capturePhoto(){
if(!camStream) return;

const w = videoEl.videoWidth;
const h = videoEl.videoHeight;

if(!w || !h){
showInlineMessage("กล้องยังไม่พร้อม ลองรอสักนิดแล้วกดถ่ายใหม่");
return;
}

canvasEl.width = w;
canvasEl.height = h;

const ctx = canvasEl.getContext("2d");
ctx.drawImage(videoEl, 0, 0, w, h);

const dataUrl = canvasEl.toDataURL("image/jpeg", 0.92);
shotImg.src = dataUrl;
shotWrap.classList.remove("hide");
}

function clearShot(){
shotImg.src = "";
shotWrap.classList.add("hide");
}

startCamBtn.addEventListener("click", startCamera);
stopCamBtn.addEventListener("click", stopCamera);
captureBtn.addEventListener("click", capturePhoto);
clearShotBtn.addEventListener("click", clearShot);

// ---- ANALYSIS LOGIC ----
function showInlineMessage(msg){
resultBox.innerHTML = `
<div class="empty">
<div class="spark">!</div>
<p class="muted">${escapeHtml(msg)}</p>
</div>
`;
}

function escapeHtml(s){
return String(s)
.replaceAll("&","&amp;")
.replaceAll("<","&lt;")
.replaceAll(">","&gt;")
.replaceAll('"',"&quot;");
}

function depthLabel(depth){
const map = {
fair:"Fair (ขาวมาก)",
light:"Light (ขาว)",
lightMedium:"Light-Medium (กลางอ่อน)",
medium:"Medium (ผิวกลาง)",
tan:"Tan (แทน)",
deep:"Deep (ผิวเข้ม)"
};
return map[depth] || "ยังไม่เลือก";
}

// Vein: strong signal
function toneFromVein(vein){
if (vein === "cool") return { undertone: "Cool", confidence: "สูง", note: "เส้นเลือดฟ้า/ม่วง → มักเป็นโทนเย็น" };
if (vein === "warm") return { undertone: "Warm", confidence: "สูง", note: "เส้นเลือดเขียว → มักเป็นโทนอุ่น" };
if (vein === "neutral") return { undertone: "Neutral/Olive", confidence: "กลาง", note: "เส้นเลือดผสม/ไม่ชัด → มักเป็น Neutral หรือ Olive" };
return { undertone: "ไม่ทราบ", confidence: "—", note: "เลือกสีเส้นเลือดก่อน" };
}

// Jewelry: medium signal
function jewelryClue(j){
if(!j) return null;
if(j === "gold") return "Warm/Olive";
if(j === "silver") return "Cool";
if(j === "both") return "Neutral";
return null;
}

// Lip preference: weak/medium signal
function lipClue(lip){
if(!lip) return null;
const coolLikes = ["coolPink", "redBlue"];
const warmLikes = ["warmPeach", "brick", "redOrange"];
if (coolLikes.includes(lip)) return "Cool";
if (warmLikes.includes(lip)) return "Warm";
if (lip === "nudeBeige") return "Neutral/Olive";
return null;
}

function suggestMakeup(undertone){
const rec = {
Cool: {
vibe: "โทนเย็น (Cool) — ละมุน คม ดูแพงแบบชมพูหม่น",
base: "รองพื้นโทนชมพู/neutral-cool, แป้งไม่เหลืองเกิน",
blush: "ชมพูโรส, เบอร์รี่, ม่วงอมชมพู",
eyes: "taupe โทนเย็น, น้ำตาลอมเทา, พลัม, เงิน, ชมพูหม่น",
lip: "ชมพูเย็น, rose, berry, แดงติดชมพู (blue-red)",
highlight: "ไข่มุก/ชมพูอ่อน",
avoid: "ส้มจัด/ทองเหลืองจัด (บางคนจะทำให้หมอง)"
},
Warm: {
vibe: "โทนอุ่น (Warm) — โกลว์ สุขภาพดี สดใสแบบพีช/ทอง",
base: "รองพื้นโทนเหลือง/neutral-warm",
blush: "พีช, คอรัล, ส้มอมน้ำตาล",
eyes: "น้ำตาลทอง, bronze, copper, ส้มอิฐ, olive",
lip: "คอรัล, แดงส้ม, brick, nude โทนอุ่น",
highlight: "แชมเปญ/ทองอ่อน",
avoid: "ชมพูม่วงจัด (อาจดูตัด/ลอย)"
},
Neutral: {
vibe: "โทนกลาง (Neutral) — เล่นได้หลายโทน เน้นบาลานซ์",
base: "รองพื้น neutral (ไม่ชมพูไม่เหลือง)",
blush: "พีชหม่น, โรสหม่น, ชมพูตุ่น",
eyes: "น้ำตาลกลาง, taupe, rose gold, olive อ่อน",
lip: "นู้ดชมพู, โรส, แดงกลาง",
highlight: "แชมเปญกลาง",
avoid: "โทนสุดโต่งมาก ๆ ถ้าไม่ลองก่อน"
},
Olive: {
vibe: "โทนโอลีฟ (Olive) — เท่ ๆ หม่นนิด ๆ แต่งแล้วแพงมาก",
base: "รองพื้นโทน olive/neutral-olive (หลีกเลี่ยงชมพูจัด)",
blush: "พีชหม่น, ดัสตี้โรส, terracotta อ่อน",
eyes: "olive, bronze หม่น, น้ำตาลหม่น, khaki",
lip: "brick, terracotta, nude โทนหม่น, แดงอิฐ",
highlight: "ทองหม่น/แชมเปญหม่น",
avoid: "รองพื้นชมพูจัด (มักทำให้หน้าดูเทา)"
}
};
return rec[undertone] || null;
}

function suggestHarmony(hair, eye, undertone){
const tips = [];

if (undertone === "Cool"){
tips.push("ผม: น้ำตาลเข้มหม่น/ดำ หรือโทน ash จะเข้ากับผิวเย็น");
} else if (undertone === "Warm"){
tips.push("ผม: น้ำตาลทอง/คาราเมล/ออเบิร์น ช่วยให้หน้าดูสว่าง");
} else if (undertone === "Olive"){
tips.push("ผม: dark chocolate / น้ำตาลหม่น / คาราเมลหม่น รอดง่ายสุด");
} else if (undertone === "Neutral"){
tips.push("ผม: โทนกลาง ๆ รอดง่าย ทั้งดำ น้ำตาล คาราเมลแบบไม่ส้มจัด");
}

if (eye === "darkBrown") tips.push("ตาเข้ม: อายไลเนอร์น้ำตาลเข้ม/ดำ + shimmer เบา ๆ จะสวยมาก");
if (eye === "hazel") tips.push("ตาเฮเซล: โทน olive/ทองหม่น ดึงสีตาขึ้นสุด");
if (eye === "greenBlue" || eye === "gray") tips.push("ตาสีอ่อน: taupe/rose gold ทำให้คมแต่ไม่แข็ง");

if (hair === "blonde") tips.push("ผมสว่าง: คิ้วอย่าเข้มเกิน ใช้น้ำตาลกลางจะบาลานซ์");
if (hair === "red") tips.push("ผมแดง/ออเบิร์น: บลัชพีช/เทอร์ราคอตต้าอ่อนเข้ามาก");

return tips;
}

function decideUndertone({ vein, depth, jewelry, lip }){
const base = toneFromVein(vein);
const jewelHint = jewelryClue(jewelry);
const lipHint = lipClue(lip);

let undertone = base.undertone;
let confidence = base.confidence;
let note = base.note;

// If mixed: decide Neutral vs Olive vs Cool/Warm using jewelry/lip + depth
if (undertone === "Neutral/Olive"){
if (jewelHint === "Cool" || lipHint === "Cool"){
undertone = "Cool";
confidence = "กลาง";
note = "เส้นเลือดไม่ชัด แต่เครื่องประดับ/ลิปชี้ไปทางโทนเย็น";
} else if (jewelHint === "Warm/Olive" || lipHint === "Warm"){
// Warm vs Olive: use depth to separate a bit
undertone = (depth === "medium" || depth === "tan" || depth === "deep") ? "Olive" : "Warm";
confidence = "กลาง";
note = "เส้นเลือดไม่ชัด แต่เครื่องประดับ/ลิปชี้ไปทางโทนอุ่น";
} else if (jewelHint === "Neutral"){
undertone = "Neutral";
confidence = "กลาง";
note = "เส้นเลือดไม่ชัด + ใส่ได้ทั้งทองเงิน → มักเป็น Neutral";
} else {
undertone = (depth === "medium" || depth === "tan" || depth === "deep") ? "Olive" : "Neutral";
confidence = "กลาง";
note = "เส้นเลือดไม่ชัด → เดาจากระดับผิวช่วยแยก Neutral/Olive";
}
} else {
// If base is cool/warm, jewelry can slightly adjust confidence
if ((undertone === "Cool" && jewelHint === "Warm/Olive") ||
(undertone === "Warm" && jewelHint === "Cool")){
confidence = "กลาง";
note = `${base.note} (แต่เครื่องประดับที่รอดให้สัญญาณอีกทาง ลองเช็คในแสงธรรมชาติอีกที)`;
}
}

return { undertone, confidence, note, jewelHint, lipHint };
}

function renderResult({ undertone, depthText, confidence, note, jewelHint, lipHint, makeup, tips }){
const badges = [
`Undertone: ${undertone}`,
`Skin depth: ${depthText}`,
`ความมั่นใจ: ${confidence}`
].map(x => `<span class="badge">${escapeHtml(x)}</span>`).join("");

const hints = [];
if (jewelHint) hints.push(`เครื่องประดับ: ${jewelHint}`);
if (lipHint) hints.push(`ลิปที่รอด: ${lipHint}`);
const hintHTML = hints.length
? `<div class="kv"><div><b>สัญญาณเสริม:</b> ${escapeHtml(hints.join(" • "))}</div></div>`
: "";

const makeupHTML = makeup ? `
<div class="kv">
<div><b>สรุปฟีลลุค:</b> ${escapeHtml(makeup.vibe)}</div>
<div><b>รองพื้น/เบส:</b> ${escapeHtml(makeup.base)}</div>
<div><b>บลัช:</b> ${escapeHtml(makeup.blush)}</div>
<div><b>อาย:</b> ${escapeHtml(makeup.eyes)}</div>
<div><b>ลิป:</b> ${escapeHtml(makeup.lip)}</div>
<div><b>ไฮไลต์:</b> ${escapeHtml(makeup.highlight)}</div>
<div><b>ควรเลี่ยง:</b> ${escapeHtml(makeup.avoid)}</div>
</div>
` : `<p class="muted">ยังสรุปโทนแต่งหน้าไม่ได้</p>`;

const tipsHTML = (tips && tips.length)
? `<ul class="list">${tips.map(t => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`
: `<p class="muted small">ถ้าเลือกสีผม/ตาเพิ่ม จะได้ทริคละเอียดขึ้น</p>`;

resultBox.innerHTML = `
<p class="muted">${escapeHtml(note)}</p>
<div class="badgeRow">${badges}</div>
${hintHTML}

<div class="sectionTitle">แนะนำโทนแต่งหน้า</div>
${makeupHTML}

<div class="sectionTitle">ทริคสีผม/ตา/ลุคโดยรวม</div>
${tipsHTML}
`;
}

// Analyze button
analyzeBtn.addEventListener("click", () => {
const vein = el("vein").value;
const depth = el("depth").value;
const jewelry = el("jewelry").value;
const hair = el("hair").value;
const eye = el("eye").value;
const lip = el("lip").value;

if(!vein || !depth){
showInlineMessage("เลือกอย่างน้อย: สีเส้นเลือด + ระดับสีผิว ก่อนน้า");
return;
}

const depthText = depthLabel(depth);
const decision = decideUndertone({ vein, depth, jewelry, lip });

const makeup = suggestMakeup(decision.undertone);
const tips = suggestHarmony(hair, eye, decision.undertone);

renderResult({
undertone: decision.undertone,
depthText,
confidence: decision.confidence,
note: decision.note,
jewelHint: decision.jewelHint,
lipHint: decision.lipHint,
makeup,
tips
});
});

// Reset
resetBtn.addEventListener("click", () => {
["vein","depth","jewelry","hair","eye","lip"].forEach(id => el(id).value = "");

// camera cleanup
stopCamera();
clearShot();

resultBox.innerHTML = `
<div class="empty">
<div class="spark">✦</div>
<p class="muted">เลือกข้อมูลด้านบน แล้วกด “วิเคราะห์”</p>
<p class="muted small">อย่างน้อยต้องเลือก: สีเส้นเลือด + ระดับสีผิว</p>
</div>
`;
});