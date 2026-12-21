/* MoveWell Physio — physiotherapy & rehabilitation centre, Uttara, Dhaka.
   All state (accounts, bookings, saved services, exercise progress, cart) lives
   in the visitor's browser via localStorage. Passwords are only ever kept as
   a salted SHA-256 hash in that same browser storage. */
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const money=n=>"৳"+Math.round(n).toLocaleString("en-IN");
const store={
  get(k,d){try{const v=localStorage.getItem("mw_"+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){localStorage.setItem("mw_"+k,JSON.stringify(v))}
};
function toast(msg){const t=$("#toast");if(!t)return;t.textContent=msg;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),3600)}
async function hashPw(pw,salt){
  const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+"::"+pw));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
const uid=p=>p+"-"+Math.random().toString(36).slice(2,8).toUpperCase();
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const qs=new URLSearchParams(location.search);
const CLINIC={name:"MoveWell Physio",address:"House 7, Road 13, Sector 6, Uttara, Dhaka 1230",
  phone:"09612-345690",phoneIntl:"+8809612345690",mobile:"01712-345690",email:"care@movewellphysio.com.bd",
  hours:"Sat–Thu 8:00 AM – 9:00 PM · Fri 3:00 – 9:00 PM"};

/* ---------------- data ---------------- */
const CATS=["All","Spine & Back","Sports Rehab","Post-Surgical","Neuro Rehab","Women's Health","Kids & Elderly","Pain & Manual Therapy"];
const SERVICES=[
{id:"initial-assessment",name:"Initial Physiotherapy Assessment",cat:"Pain & Manual Therapy",price:1500,mins:60,sessions:"1 visit, then a plan",rating:4.9,reviews:2140,img:"images/assess.jpg",tag:"Start here",
 desc:"A full hour with a senior physiotherapist: your history, movement and strength testing, hands-on examination and a written recovery plan with honest session estimates — before you commit to anything.",
 includes:["60 minutes one-to-one with a senior physiotherapist","Movement, strength and nerve screening","Clear explanation of what is causing your pain","Written treatment plan with session estimate","First home exercises taught and filmed for you"],
 steps:["Tell us your story and goals","Movement and strength testing","Hands-on examination","Your plan, explained in plain words"],
 who:"Anyone with pain, stiffness or an injury who wants a proper diagnosis of the movement problem before starting treatment. No doctor's referral needed."},
{id:"back-pain",name:"Back Pain & Sciatica Treatment",cat:"Spine & Back",price:1800,mins:45,sessions:"Typically 6–10 sessions",rating:4.9,reviews:1876,img:"images/back.jpg",tag:"Most booked",
 desc:"Evidence-based care for lower back pain, disc problems and sciatica: graded movement, manual therapy and a progressive core programme that gets you lifting, sitting and sleeping comfortably again.",
 includes:["Spine and nerve examination each visit","Manual therapy and mobilisation","Progressive core and hip strengthening","Desk, lifting and sleep-position coaching","Flare-up plan so setbacks don't scare you"],
 steps:["Assessment and red-flag screening","Pain-relief phase: movement + manual therapy","Strength phase: core, glutes, hips","Return to work, gym and daily life"],
 who:"Desk workers, drivers, new parents and anyone whose back pain keeps returning or shoots down the leg."},
{id:"neck-shoulder",name:"Neck, Shoulder & Frozen Shoulder Care",cat:"Spine & Back",price:1700,mins:45,sessions:"Typically 6–12 sessions",rating:4.8,reviews:1320,img:"images/neck.jpg",tag:"",
 desc:"From stiff necks after long screen hours to frozen shoulder that won't let you dress, we combine joint mobilisation, soft-tissue work and staged loading to restore pain-free reach.",
 includes:["Neck and shoulder joint assessment","Mobilisation and soft-tissue release","Rotator-cuff and scapular strengthening","Posture and workstation setup advice","Home mobility routine with video"],
 steps:["Range-of-motion measurement","Pain and stiffness phase","Strength and control phase","Full overhead function restored"],
 who:"Office workers, tailors, drivers and anyone who cannot lift the arm overhead or turn the head fully."},
{id:"knee-osteoarthritis",name:"Knee Pain & Osteoarthritis Programme",cat:"Pain & Manual Therapy",price:1600,mins:45,sessions:"Typically 8–12 sessions",rating:4.9,reviews:1105,img:"images/leg-therapy.jpg",tag:"",
 desc:"Stronger legs protect arthritic knees better than rest does. Our 12-week programme builds quadriceps and hip strength, balance and walking tolerance — many patients delay or avoid surgery.",
 includes:["Knee examination and gait analysis","Progressive leg strengthening","Balance and stair training","Weight and activity pacing advice","Monthly strength re-testing"],
 steps:["Baseline strength and walking test","Foundation strength phase","Stairs, squats and daily tasks","Maintenance plan for home"],
 who:"Adults over 45 with knee stiffness, pain on stairs, or early osteoarthritis who want to stay active."},
{id:"sports-injury",name:"Sports Injury Rehabilitation",cat:"Sports Rehab",price:2200,mins:60,sessions:"Typically 6–16 sessions",rating:5.0,reviews:864,img:"images/tape-athletes.jpg",tag:"Athletes",
 desc:"Ankle sprains, hamstring tears, ACL rehab and shoulder injuries treated like a professional club would: criteria-based progression, strength testing and a graded return-to-play plan.",
 includes:["Injury assessment and load testing","Criteria-based rehab stages","Strength and hop testing before return","Taping and bracing advice","Return-to-play plan shared with your coach"],
 steps:["Protect and settle the injury","Rebuild strength and control","Running, jumping and agility drills","Tested return to full training"],
 who:"Footballers, cricketers, runners, gym-goers and school athletes who want to return safely, not just quickly."},
{id:"acl-rehab",name:"ACL & Ligament Reconstruction Rehab",cat:"Sports Rehab",price:2400,mins:60,sessions:"Typically 24–40 sessions over 9 months",rating:4.9,reviews:392,img:"images/leg-stretch.jpg",tag:"Post-op pathway",
 desc:"The long road back after ACL surgery, structured month by month: swelling and extension first, then strength symmetry, running, plyometrics and sport-specific testing before clearance.",
 includes:["Surgeon-protocol aligned milestones","Isometric strength testing both legs","Running and plyometric progression","Psychological readiness screening","Return-to-sport test battery"],
 steps:["Weeks 0–6: swelling, extension, walking","Months 2–4: strength building","Months 4–7: running and jumping","Months 7–9+: sport testing and clearance"],
 who:"Anyone recovering from ACL, PCL or multi-ligament knee surgery, from week one after the operation."},
{id:"post-surgery",name:"Post-Surgical Rehabilitation",cat:"Post-Surgical",price:2000,mins:50,sessions:"Typically 8–20 sessions",rating:4.9,reviews:731,img:"images/prosthetic.jpg",tag:"",
 desc:"After joint replacement, fracture fixation, spinal or abdominal surgery, guided rehab restores movement, strength and confidence — coordinated with your surgeon's protocol at every stage.",
 includes:["Surgeon protocol followed exactly","Scar, swelling and stiffness management","Walking aids and stairs retraining","Progress reports sent to your surgeon","Home programme reviewed weekly"],
 steps:["Early movement and swelling control","Range of motion restoration","Strength and balance rebuilding","Independent daily living"],
 who:"Patients after hip/knee replacement, fracture surgery, spine surgery or major abdominal operations."},
{id:"stroke-neuro",name:"Stroke & Neurological Rehabilitation",cat:"Neuro Rehab",price:2300,mins:60,sessions:"Typically 20+ sessions",rating:4.9,reviews:458,img:"images/balance.jpg",tag:"Specialist team",
 desc:"Patient, structured neuro-rehabilitation after stroke, Parkinson's or nerve injury: task-specific practice for walking, arm use, balance and speech-supporting posture, with family training included.",
 includes:["Neuro assessment and goal setting with family","Task-specific walking and arm practice","Balance and falls-prevention training","Home setup and caregiver training","Monthly progress review with measures"],
 steps:["Assessment and family goal meeting","Foundation movement practice","Daily-task training","Community walking and independence"],
 who:"Stroke survivors at any stage, people with Parkinson's, MS or peripheral nerve injuries, and their families."},
{id:"womens-health",name:"Women's Health & Pelvic Floor Physio",cat:"Women's Health",price:2100,mins:50,sessions:"Typically 6–10 sessions",rating:5.0,reviews:689,img:"images/stretch-guide.jpg",tag:"Private rooms",
 desc:"Confidential, female-physiotherapist-led care for pelvic floor weakness, leakage, prolapse symptoms, diastasis recti and pelvic pain — in private treatment rooms, at your pace.",
 includes:["Private one-to-one consultation","Pelvic floor assessment (only with consent)","Bladder and bowel habit coaching","Core and breathing retraining","Discreet home programme"],
 steps:["Private history and goal setting","Gentle assessment","Strength and coordination training","Return to exercise with confidence"],
 who:"Women of any age with leakage when coughing or exercising, heaviness, or core weakness after childbirth."},
{id:"pregnancy-postpartum",name:"Pregnancy & Postpartum Physio",cat:"Women's Health",price:1900,mins:50,sessions:"Typically 4–8 sessions",rating:4.9,reviews:542,img:"images/arm-stretch.jpg",tag:"",
 desc:"Safe, trimester-aware care for back and pelvic girdle pain in pregnancy, birth preparation, and a structured postpartum return to lifting, walking and exercise after normal or caesarean delivery.",
 includes:["Pregnancy-safe assessment and treatment","Pelvic girdle and back pain relief","Birth-preparation movement coaching","Postpartum core and pelvic floor check","Graded return-to-exercise plan"],
 steps:["Trimester-aware assessment","Pain relief and movement confidence","Birth preparation","Postpartum recovery pathway"],
 who:"Expecting mothers with pain or stiffness, and new mothers from 2 weeks after delivery onwards."},
{id:"paediatric",name:"Children's Physiotherapy (Paediatric)",cat:"Kids & Elderly",price:1600,mins:45,sessions:"Typically 8–16 sessions",rating:4.9,reviews:377,img:"images/mat-exercise.jpg",tag:"Play-based",
 desc:"Play-based therapy for delayed milestones, toe-walking, flat feet, posture problems and sports injuries in children — parents are part of every session and every home game-plan.",
 includes:["Developmental movement assessment","Play-based therapy sessions","Parent coaching for home practice","School posture and bag advice","Progress photos and milestone chart"],
 steps:["Assessment through play","Fun, goal-based sessions","Home games for parents","Milestone review every month"],
 who:"Children aged 1–16 with movement delays, walking concerns, posture issues or sports injuries."},
{id:"elderly-balance",name:"Elderly Strength, Balance & Falls Prevention",cat:"Kids & Elderly",price:1500,mins:45,sessions:"Typically 10–16 sessions",rating:4.9,reviews:623,img:"images/senior-coach.jpg",tag:"",
 desc:"A gentle but genuinely progressive programme for older adults: leg strength, balance reactions, walking confidence and home-safety advice that measurably reduces fall risk.",
 includes:["Balance and falls-risk assessment","Chair-based to standing strength work","Walking and turning practice","Home safety checklist","Family update after every 4 sessions"],
 steps:["Falls-risk and strength testing","Foundation strength and balance","Real-life tasks: stairs, rickshaw, bazaar","Confident independent routine"],
 who:"Adults over 60 who feel unsteady, have fallen, or want to keep walking to the mosque, market and family events."},
{id:"manual-therapy",name:"Manual Therapy & Joint Mobilisation",cat:"Pain & Manual Therapy",price:1800,mins:45,sessions:"Typically 4–8 sessions",rating:4.8,reviews:954,img:"images/hands-on.jpg",tag:"",
 desc:"Skilled hands-on treatment — joint mobilisation, soft-tissue release and gentle manipulation where appropriate — always paired with exercise so the relief actually lasts.",
 includes:["Joint and soft-tissue examination","Mobilisation / manipulation as indicated","Trigger-point and myofascial release","Exercise to hold the gains","Honest advice if hands-on isn't right for you"],
 steps:["Find the stiff, painful segment","Hands-on treatment","Move and load the joint","Home mobility routine"],
 who:"Stiff backs, necks, shoulders, hips and ankles that feel 'stuck' and need skilled hands plus movement."},
{id:"dry-needling",name:"Dry Needling & Trigger Point Therapy",cat:"Pain & Manual Therapy",price:2000,mins:40,sessions:"Typically 3–6 sessions",rating:4.7,reviews:411,img:"images/shoulder.jpg",tag:"",
 desc:"Fine-needle release of stubborn muscle trigger points in the neck, shoulder, back and calf — for the knots that massage and stretching alone cannot shift. Single-use sterile needles only.",
 includes:["Trigger-point mapping","Sterile single-use needles","Post-needling movement retraining","Soreness guidance for 24–48 hours","Combined with strengthening plan"],
 steps:["Identify the culprit muscles","Needling with consent","Stretch and activate","Strengthen to prevent return"],
 who:"Chronic muscle tightness, tension headaches from neck knots, and athletes with stubborn calf or glute tightness."},
{id:"running-clinic",name:"Running Clinic & Gait Analysis",cat:"Sports Rehab",price:2500,mins:75,sessions:"1–2 visits + plan",rating:4.9,reviews:298,img:"images/athlete-stretch.jpg",tag:"Video analysis",
 desc:"Slow-motion treadmill gait analysis, strength screening and training-load review for runners with knee, shin, Achilles or hip pain — leave with a clear plan, not just 'rest more'.",
 includes:["Slow-motion video gait analysis","Strength and flexibility screening","Footwear and cadence advice","Graded return-to-running plan","Written report with video stills"],
 steps:["History and training review","Treadmill video capture","Strength testing","Plan: drills, strength, mileage"],
 who:"Runners from first 5K to marathon who keep getting the same injury every training cycle."},
{id:"ergonomics",name:"Desk Worker Posture & Ergonomics Programme",cat:"Spine & Back",price:1400,mins:45,sessions:"Typically 4–6 sessions",rating:4.8,reviews:517,img:"images/exam-arm.jpg",tag:"Corporate favourite",
 desc:"For the laptop generation: neck, shoulder and wrist pain assessed alongside your actual desk setup, with a 6-week posture-strength programme and micro-break routine that fits real workdays.",
 includes:["Posture and movement assessment","Photo review of your desk setup","Neck, shoulder and wrist programme","Micro-break routine for office hours","Employer letter for chair/monitor if needed"],
 steps:["Assess pain and workstation","Fix the setup","Build postural strength","Habits that survive busy weeks"],
 who:"Software engineers, bankers, teachers and anyone spending 6+ hours a day at a screen."},
{id:"home-visit",name:"Home Visit Physiotherapy (Uttara & Nearby)",cat:"Neuro Rehab",price:2800,mins:60,sessions:"As planned with family",rating:4.9,reviews:264,img:"images/senior-trainer.jpg",tag:"At your home",
 desc:"The same senior physiotherapists, at your home in Uttara, Mirpur DOHS and nearby areas — ideal after surgery, stroke, or when travelling to the clinic is difficult.",
 includes:["Senior physiotherapist at your door","All portable equipment brought along","Family training included","Written plan left at home","Clinic review when you're ready"],
 steps:["Book and share your address","Home assessment","Treatment in your own space","Family learns the routine"],
 who:"Post-surgical, stroke and elderly patients in Uttara and surrounding areas who cannot travel yet."},
{id:"group-classes",name:"Therapeutic Group Classes (Back, Balance, Core)",cat:"Kids & Elderly",price:800,mins:50,sessions:"Ongoing weekly classes",rating:4.8,reviews:733,img:"images/seated-class.jpg",tag:"Small groups",
 desc:"Physiotherapist-led small-group classes — Back Care, Senior Balance, and Core & Pelvic Floor — maximum 8 people, every exercise adapted to your level. See the Classes page for the weekly timetable.",
 includes:["Maximum 8 participants per class","Every exercise adapted to you","Physiotherapist-led, not a gym class","Progress checked monthly","First class free with any assessment"],
 steps:["Assessment to place you safely","Weekly guided classes","Home practice between classes","Monthly progress check"],
 who:"Anyone who has finished one-to-one rehab — or prefers the motivation and lower cost of a small group."}
];
const THERAPISTS=[
{id:"farhana",name:"Farhana Rahman",role:"Chief Physiotherapist — Spine & Sports",spec:"Spine & Back",exp:14,rating:5.0,reviews:1240,img:"images/therapist-1.jpg",langs:"Bengali, English",days:"Sat–Thu",
 quals:"BPT (DU), MPT in Musculoskeletal Physiotherapy, Certified Manual Therapist (COMT)",
 bio:"Farhana founded MoveWell after a decade in hospital and sports settings. She leads the spine and sports services, treats Bangladesh Premier League cricketers in the off-season, and still insists every patient leaves understanding their own back."},
{id:"tanvir",name:"Tanvir Ahmed",role:"Senior Physiotherapist — Sports & ACL Rehab",spec:"Sports Rehab",exp:11,rating:4.9,reviews:862,img:"images/therapist-2.jpg",langs:"Bengali, English",days:"Sun–Fri",
 quals:"BPT, MSc Sports Physiotherapy, FIFA Diploma in Football Medicine",
 bio:"Tanvir has guided more than 300 ACL patients back to sport. His criteria-based testing means nobody returns to the pitch on a guess — strength numbers decide, not the calendar."},
{id:"nusrat",name:"Nusrat Jahan",role:"Senior Physiotherapist — Women's Health",spec:"Women's Health",exp:10,rating:5.0,reviews:745,img:"images/therapist-3.jpg",langs:"Bengali, English",days:"Sat–Wed",
 quals:"BPT, MPT, Certified Pelvic Health Physiotherapist",
 bio:"Nusrat runs our private women's health rooms, helping mothers return to exercise without leakage or fear. Her calm, unhurried style is why most of her patients arrive by word of mouth."},
{id:"arif",name:"Arif Chowdhury",role:"Physiotherapist — Post-Surgical Rehab",spec:"Post-Surgical",exp:9,rating:4.9,reviews:598,img:"images/therapist-4.jpg",langs:"Bengali, English",days:"Mon–Sat",
 quals:"BPT, MPT in Orthopaedic Physiotherapy",
 bio:"Arif coordinates directly with orthopaedic surgeons across Dhaka, so your rehab follows your operation's protocol to the letter. He specialises in joint replacements and fracture recovery."},
{id:"sharmin",name:"Sharmin Akter",role:"Senior Physiotherapist — Neuro Rehab",spec:"Neuro Rehab",exp:12,rating:4.9,reviews:511,img:"images/therapist-5.jpg",langs:"Bengali, English, Hindi",days:"Sat–Thu",
 quals:"BPT, MPT in Neurological Physiotherapy, Bobath-trained",
 bio:"Sharmin leads stroke and Parkinson's rehabilitation with patience families describe as 'like our own daughter'. She trains caregivers alongside patients so progress continues at home."},
{id:"rakib",name:"Rakibul Hasan",role:"Physiotherapist — Manual Therapy & Dry Needling",spec:"Pain & Manual Therapy",exp:8,rating:4.8,reviews:489,img:"images/therapist-6.jpg",langs:"Bengali, English",days:"Sun–Thu",
 quals:"BPT, Certified Dry Needling Practitioner, Mulligan Concept trained",
 bio:"Rakibul is the therapist colleagues send their own stiff necks to. Skilled hands, honest explanations, and an exercise for every hands-on gain so relief lasts."},
{id:"priya",name:"Priya Das",role:"Physiotherapist — Paediatric & Elderly Care",spec:"Kids & Elderly",exp:7,rating:4.9,reviews:433,img:"images/therapist-7.jpg",langs:"Bengali, English",days:"Sat–Thu",
 quals:"BPT, Diploma in Paediatric Physiotherapy",
 bio:"Priya splits her week between play-based children's sessions and our senior balance classes. Grandparents and grandchildren have been known to book back-to-back appointments with her."},
{id:"imran",name:"Imran Hossain",role:"Physiotherapist — Running & Strength Rehab",spec:"Sports Rehab",exp:6,rating:4.8,reviews:356,img:"images/therapist-8.jpg",langs:"Bengali, English",days:"Tue–Sun",
 quals:"BPT, Certified Strength & Conditioning Specialist (CSCS)",
 bio:"A marathoner himself, Imran runs the Running Clinic and strength-based rehab for knee and Achilles pain. Expect video analysis, honest mileage advice and progressive loading."}
];
const EXERCISES=[
{id:"cat-cow",name:"Cat–Cow Spinal Mobility",area:"Back",sets:"2 sets",reps:"10 slow reps",level:"Gentle",img:"images/mat-exercise.jpg",
 how:"On hands and knees, slowly round your back toward the ceiling, then let it sag gently. Move with your breath, pain-free range only.",forWhat:"Morning back stiffness and desk-worker backs."},
{id:"bird-dog",name:"Bird Dog Core Stability",area:"Back",sets:"3 sets",reps:"8 reps each side",level:"Moderate",img:"images/hero.jpg",
 how:"On hands and knees, slide one arm forward and the opposite leg back until level with your body. Hold 5 seconds, keep hips still.",forWhat:"Core control for back pain recovery."},
{id:"glute-bridge",name:"Glute Bridge",area:"Hip & Knee",sets:"3 sets",reps:"12 reps, 2-sec hold",level:"Gentle",img:"images/leg-therapy.jpg",
 how:"Lying on your back, knees bent, push through your heels to lift hips until knees-hips-shoulders form a line. Squeeze glutes at the top.",forWhat:"Hip strength for back and knee pain."},
{id:"wall-squat",name:"Wall Squat (Isometric)",area:"Hip & Knee",sets:"4 sets",reps:"30–45 sec hold",level:"Moderate",img:"images/senior-mats.jpg",
 how:"Back against a wall, slide down until knees are at about 60 degrees. Hold still, breathing normally. Slide up to rest.",forWhat:"Knee osteoarthritis and patellar tendon pain."},
{id:"calf-raise",name:"Slow Calf Raise",area:"Ankle & Foot",sets:"3 sets",reps:"12 slow reps",level:"Moderate",img:"images/balance.jpg",
 how:"Standing holding a chair, rise onto your toes over 3 seconds, lower over 3 seconds. Full range, no bouncing.",forWhat:"Achilles tendinopathy and ankle strength."},
{id:"band-ankle",name:"Resistance Band Ankle Eversion",area:"Ankle & Foot",sets:"3 sets",reps:"15 reps each side",level:"Gentle",img:"images/band-foot.jpg",
 how:"Loop a band around the forefoot, anchor it inward, and turn the sole outward against resistance. Slow return.",forWhat:"After ankle sprains — prevents re-spraining."},
{id:"chin-tuck",name:"Chin Tucks (Deep Neck Flexors)",area:"Neck & Shoulder",sets:"3 sets",reps:"10 reps, 5-sec hold",level:"Gentle",img:"images/neck.jpg",
 how:"Sitting tall, gently draw your chin straight back as if making a double chin. Hold, release. No tilting up or down.",forWhat:"Desk neck pain and headaches from posture."},
{id:"wall-slide",name:"Wall Slides for Shoulders",area:"Neck & Shoulder",sets:"3 sets",reps:"10 slow reps",level:"Gentle",img:"images/raise-arm.jpg",
 how:"Back and arms against a wall in a 'W', slide arms up toward a 'Y' as far as comfortable, keeping contact with the wall.",forWhat:"Frozen shoulder and shoulder stiffness."},
{id:"band-row",name:"Resistance Band Row",area:"Neck & Shoulder",sets:"3 sets",reps:"12 reps",level:"Moderate",img:"images/elastic-band.jpg",
 how:"Anchor a band at chest height, pull elbows back squeezing shoulder blades together. Control the return.",forWhat:"Posture, upper-back and rotator-cuff strength."},
{id:"sit-stand",name:"Sit-to-Stand Practice",area:"Balance & Elderly",sets:"3 sets",reps:"10 reps",level:"Gentle",img:"images/seated-class.jpg",
 how:"From a firm chair, stand up without using hands if you can, then sit down slowly. Use a cushion to raise the seat if needed.",forWhat:"Leg strength and independence for older adults."},
{id:"tandem-stand",name:"Tandem Balance Stand",area:"Balance & Elderly",sets:"3 sets",reps:"30 sec each side",level:"Gentle",img:"images/senior-women.jpg",
 how:"Stand heel-to-toe in a straight line beside a wall or chair for safety. Hold, breathing calmly. Progress to less hand support.",forWhat:"Balance reactions and falls prevention."},
{id:"pelvic-floor",name:"Pelvic Floor Breathing & Lift",area:"Core & Pelvic",sets:"3 sets",reps:"10 reps, 5-sec hold",level:"Gentle",img:"images/stretch-guide.jpg",
 how:"Breathe in to relax, then as you breathe out gently lift the pelvic floor as if stopping wind. Hold while breathing, then fully relax.",forWhat:"Postpartum recovery and bladder control."},
{id:"dead-bug",name:"Dead Bug Core Exercise",area:"Core & Pelvic",sets:"3 sets",reps:"8 reps each side",level:"Moderate",img:"images/hands-on.jpg",
 how:"Lying on your back, arms up, knees bent at 90 degrees. Lower opposite arm and leg slowly while keeping your lower back gently pressed down.",forWhat:"Deep core strength after back pain or childbirth."},
{id:"heel-slide",name:"Heel Slides (Knee Bending)",area:"Hip & Knee",sets:"3 sets",reps:"15 reps",level:"Gentle",img:"images/leg.jpg",
 how:"Lying down, slowly slide your heel toward you to bend the knee as far as comfortable, then straighten. Use a towel under the heel.",forWhat:"Early knee stiffness after surgery or injury."}
];
const REVIEWS=[
{name:"Mahmudul Hasan",area:"Uttara",service:"Back Pain & Sciatica Treatment",stars:5,img:"images/patient-2.jpg",when:"2 weeks ago",
 text:"Two years of back pain and three doctors told me to just rest. Farhana ma'am found the real problem in the first session — weak hips, not my disc. Eight sessions later I lifted my daughter without thinking twice."},
{name:"Shirin Akter",area:"Mirpur",service:"Women's Health & Pelvic Floor Physio",stars:5,img:"images/patient-1.jpg",when:"1 month ago",
 text:"After my second baby I leaked every time I coughed and felt too shy to tell anyone. Nusrat ma'am made it so normal and private. Three months on I am back to morning walks and laughing without worry."},
{name:"Ariful Islam",area:"Banani",service:"ACL & Ligament Reconstruction Rehab",stars:5,img:"",when:"3 weeks ago",
 text:"Tanvir sir tested my leg strength every month and would not let me play until both legs matched. Frustrating at the time — but I returned to football at 9 months and have not had a single scare since."},
{name:"Rokeya Begum",area:"Uttara",service:"Elderly Strength, Balance & Falls Prevention",stars:5,img:"images/patient-4.jpg",when:"5 days ago",
 text:"I am 68 and had fallen twice at home. Priya's balance class and home exercises changed everything. Now I walk to the bazaar myself and my children have stopped worrying."},
{name:"Tanisha Rahman",area:"Dhanmondi",service:"Neck, Shoulder & Frozen Shoulder Care",stars:5,img:"images/patient-3.jpg",when:"2 months ago",
 text:"Frozen shoulder meant I could not tie my hair or reach the top shelf. The team measured my movement every visit so I could see progress. Full reach back in ten weeks."},
{name:"Saiful Karim",area:"Gazipur",service:"Post-Surgical Rehabilitation",stars:5,img:"",when:"1 month ago",
 text:"After my father's hip replacement, Arif sir coordinated with the surgeon and came to our home in the first weeks. Abbu walked to the mosque again within two months. Worth every taka."},
{name:"Nabila Chowdhury",area:"Uttara",service:"Pregnancy & Postpartum Physio",stars:5,img:"",when:"3 weeks ago",
 text:"Pelvic pain in my third trimester made even turning in bed painful. Gentle treatment and a belt-fitting session helped within days. Postpartum check gave me confidence to exercise again."},
{name:"Rezaul Haque",area:"Mohammadpur",service:"Running Clinic & Gait Analysis",stars:4,img:"",when:"2 months ago",
 text:"Knee pain stopped every marathon build at 25 km. The gait video showed exactly why. Cadence drills plus hip strength, and I finished Dhaka Marathon pain-free this year."},
{name:"Farida Yasmin",area:"Uttara",service:"Knee Pain & Osteoarthritis Programme",stars:5,img:"",when:"1 week ago",
 text:"I was told knee replacement was my only option. The strength programme proved otherwise — stairs are manageable again and I have postponed surgery with my doctor's blessing."},
{name:"Hasan Mahmud",area:"Airport area",service:"Stroke & Neurological Rehabilitation",stars:5,img:"",when:"1 month ago",
 text:"Sharmin ma'am treated my mother after her stroke and trained our whole family. From wheelchair to walking inside the house with a stick in four months. They celebrate every small win with you."},
{name:"Sharmin Sultana",area:"Mirpur DOHS",service:"Desk Worker Posture & Ergonomics Programme",stars:5,img:"",when:"4 days ago",
 text:"As a software engineer my neck pain was constant. They reviewed photos of my desk, fixed my monitor height, and the 6-week programme ended my evening headaches."},
{name:"Kamrul Hasan",area:"Uttara",service:"Sports Injury Rehabilitation",stars:5,img:"",when:"2 weeks ago",
 text:"Sprained my ankle in a corporate cricket match. Criteria-based rehab, taping advice, hop tests before clearance. Back bowling in five weeks and the ankle feels stronger than before."}
];
const PACKS=[
{id:"pack-5",name:"Recovery Pack — 5 Sessions",sessions:5,price:7650,per:1530,save:"Save 10%",valid:"Valid 3 months",
 features:["Any 45-minute treatment sessions","Shareable with one family member","Free home-exercise programme updates","Priority evening slots"]},
{id:"pack-10",name:"Recovery Pack — 10 Sessions",sessions:10,price:14450,per:1445,save:"Save 15%",valid:"Valid 6 months",pop:true,
 features:["Any 45-minute treatment sessions","Shareable with two family members","Free reassessment at session 5","Priority booking, same-day changes","One free group class weekly"]},
{id:"pack-20",name:"Full Recovery Pack — 20 Sessions",sessions:20,price:27200,per:1360,save:"Save 20%",valid:"Valid 12 months",
 features:["Any 45–60 minute treatment sessions","Shareable with whole family","Free reassessments every 5 sessions","Dedicated therapist continuity","Unlimited group classes included"]}
];
const MEMBERSHIPS=[
{id:"member-monthly",name:"MoveWell Monthly Membership",price:4990,period:"per month",
 features:["4 treatment sessions every month","Unlimited therapeutic group classes","10% off additional sessions","Free quarterly movement screening","Pause anytime with 7 days' notice"]},
{id:"member-annual",name:"MoveWell Annual Membership",price:44900,period:"per year (2 months free)",
 features:["48 treatment sessions across the year","Unlimited therapeutic group classes","15% off additional sessions & home visits","Free quarterly movement screening","One free family assessment yearly"]}
];
const CLASSES=[
{name:"Back Care Class",when:"Sat & Tue · 7:00–7:50 AM",withWhom:"Farhana Rahman",level:"All levels",img:"images/mat-exercise.jpg",
 desc:"Gentle spinal mobility, core stability and hip strength for people recovering from back pain — the bridge between treatment and a resilient back."},
{name:"Senior Balance & Strength",when:"Sun & Wed · 10:00–10:50 AM",withWhom:"Priya Das",level:"Age 60+",img:"images/seated-class.jpg",
 desc:"Chair-supported strength, balance reactions and walking confidence in a friendly small group. Tea afterwards is unofficial but beloved."},
{name:"Core & Pelvic Floor",when:"Mon & Thu · 5:30–6:20 PM",withWhom:"Nusrat Jahan",level:"Women only",img:"images/arm-stretch.jpg",
 desc:"Breathing-led core and pelvic floor training for postpartum recovery and beyond, in a private women-only studio room."},
{name:"Knee & Hip Strength",when:"Sat & Wed · 6:30–7:20 PM",withWhom:"Imran Hossain",level:"Moderate",img:"images/senior-mats.jpg",
 desc:"Progressive leg strengthening for knee osteoarthritis and post-rehab maintenance, with loads adapted to each person."},
{name:"Desk Worker Reset",when:"Tue & Thu · 8:00–8:40 AM",withWhom:"Rakibul Hasan",level:"All levels",img:"images/stretch-guide.jpg",
 desc:"Forty minutes before work: neck and shoulder mobility, postural strength and breathing to undo the laptop posture."},
{name:"Return-to-Run Conditioning",when:"Fri · 7:00–8:00 AM",withWhom:"Tanvir Ahmed",level:"Runners",img:"images/athlete-stretch.jpg",
 desc:"Plyometrics, single-leg strength and running drills for athletes in the final stage of rehab or injury-prevention training."}
];
const FAQS=[
{q:"Do I need a doctor's referral to see a physiotherapist?",a:"No. In Bangladesh you can book directly with us — our senior physiotherapists assess, screen for anything that needs a doctor, and refer you onward if we find it. If you already have X-ray or MRI reports, bring them along; they help but are never required to start."},
{q:"What happens at my first visit?",a:"Your first visit is a 60-minute assessment: we listen to your story, test movement, strength and nerves, examine you hands-on, then explain what is causing the problem and agree a plan with an honest estimate of sessions. You will usually receive your first treatment and home exercises the same day."},
{q:"How many sessions will I need?",a:"It depends on the condition — a fresh ankle sprain may need 4–6 sessions, back pain typically 6–10, and ACL rehab runs over months. At your assessment we give a realistic range, and we re-measure progress every few sessions so you always know where you stand. We discharge you when you meet your goals, not when a package runs out."},
{q:"Will treatment hurt?",a:"Physiotherapy should not be painful. Some techniques and exercises create mild, short-lived soreness — like after a new workout — and we always work within your tolerance. If anything hurts sharply, tell your therapist and we adjust immediately."},
{q:"What should I wear and bring?",a:"Comfortable clothing you can move in — shorts for knee or hip problems, a sleeveless top for shoulder work. Bring any reports, scans, prescriptions and a list of medicines you take. Changing rooms and lockers are available."},
{q:"Do you accept insurance or corporate health cards?",a:"We provide itemised invoices and treatment summaries accepted by most Bangladeshi corporate insurers and health-card providers for reimbursement. Many employers also reimburse our Desk Worker programme — ask us for the supporting letter."},
{q:"Can I choose my physiotherapist?",a:"Yes. Every therapist profile lists specialties and working days, and you can book with a specific person online or by phone. For women's health sessions, you will always be treated by a female physiotherapist in a private room."},
{q:"What is your cancellation policy?",a:"Life happens — reschedule or cancel free of charge up to 4 hours before your appointment, online from your dashboard or by phone. Later cancellations may be charged 50% of the session fee, and pack sessions are deducted only for no-shows."},
{q:"Do you offer home visits?",a:"Yes, across Uttara, Mirpur DOHS, Airport and nearby areas, for post-surgical, stroke and elderly patients. Home visits are 60 minutes with a senior physiotherapist and all portable equipment included."},
{q:"Is physiotherapy safe during pregnancy?",a:"Yes — with a therapist trained in pregnancy care. We use trimester-appropriate positions and techniques, avoid certain modalities, and coordinate with your obstetrician whenever needed. Many pregnancy aches respond beautifully to movement and manual therapy."}
];

/* ---------------- accounts ---------------- */
const users=()=>store.get("users",[]);
const session=()=>store.get("session",null);
const currentUser=()=>{const s=session();return s?users().find(u=>u.email===s.email)||null:null};
function saveUser(u){const all=users();const i=all.findIndex(x=>x.email===u.email);if(i>=0)all[i]=u;else all.push(u);store.set("users",all)}
/* ---------------- cart & saved ---------------- */
const cart=()=>store.get("cart",[]);
function setCart(c){store.set("cart",c);updateBadges()}
function addToCart(id){const c=cart();const line=c.find(x=>x.id===id);if(line)line.qty++;else c.push({id,qty:1});
  setCart(c);const item=[...PACKS,...MEMBERSHIPS].find(p=>p.id===id);toast((item?item.name:"Item")+" added to your cart 🛒")}
const savedList=()=>store.get("saved",[]);
function toggleSaved(id,btn){let s=savedList();const on=s.includes(id);
  s=on?s.filter(x=>x!==id):[...s,id];store.set("saved",s);
  if(btn){btn.classList.toggle("saved",!on);btn.textContent=!on?"♥":"♡"}
  toast(on?"Removed from saved services":"Saved — find it anytime in your dashboard ♥");return !on}
const svcById=id=>SERVICES.find(s=>s.id===id);
const therById=id=>THERAPISTS.find(t=>t.id===id);
const stars=n=>"★★★★★".slice(0,n)+"☆☆☆☆☆".slice(0,5-n);

/* ---------------- site chrome ---------------- */
function renderChrome(){
  const page=document.body.dataset.page||"";
  const nav=[["services.html","Treatments"],["therapists.html","Therapists"],["conditions.html","Symptom Checker"],
    ["exercises.html","Home Exercises"],["classes.html","Classes"],["pricing.html","Pricing"],["about.html","About"],["contact.html","Contact"]];
  const head=$("#siteHeader"),foot=$("#siteFooter");
  if(head)head.innerHTML=`
  <div class="topbar"><div class="wrap">
    <span class="hide-s">📍 ${CLINIC.address} · ${CLINIC.hours}</span>
    <span>✓ No referral needed · Appointments <a href="tel:${CLINIC.phoneIntl}">${CLINIC.phone}</a></span>
  </div></div>
  <header class="site"><div class="wrap">
    <a class="logo" href="index.html"><span class="logo-mark">↗</span><span>MoveWell <em>Physio</em></span></a>
    <nav class="main" id="mainNav">${nav.map(([h,l])=>`<a href="${h}" class="${page===h.replace(".html","")?"active":""}">${l}</a>`).join("")}</nav>
    <div class="head-actions">
      <button class="icon-btn" id="themeBtn" aria-label="Toggle dark theme">🌙</button>
      <button class="icon-btn" id="cartBtn" aria-label="Open cart">🛒<span class="badge" id="cartBadge" style="display:none">0</span></button>
      <button class="btn ghost sm" id="accountBtn">Log in</button>
      <a class="btn lime sm head-book" href="book.html">Book a session</a>
      <button class="icon-btn burger" id="burger" aria-label="Menu">☰</button>
    </div>
  </div></header>`;
  if(foot)foot.innerHTML=`
  <footer class="site"><div class="wrap">
    <div class="foot-grid">
      <div><a class="logo" href="index.html" style="color:#fff"><span class="logo-mark">↗</span><span>MoveWell <em>Physio</em></span></a>
        <p style="margin-top:14px">Physiotherapy and rehabilitation in Uttara, Dhaka — helping you move well, live well, since 2013.</p>
        <p><span class="stars">★★★★★</span> <b style="color:#fff">4.9</b> from 6,300+ patient reviews</p></div>
      <div><h4>Treatments</h4>
        <a href="services.html?cat=Spine%20%26%20Back">Back &amp; neck pain</a>
        <a href="services.html?cat=Sports%20Rehab">Sports rehabilitation</a>
        <a href="services.html?cat=Women's%20Health">Women's health</a>
        <a href="services.html?cat=Neuro%20Rehab">Stroke &amp; neuro rehab</a>
        <a href="services.html">All 18 treatments</a></div>
      <div><h4>Quick links</h4>
        <a href="book.html">Book a session</a><a href="therapists.html">Our therapists</a>
        <a href="pricing.html">Pricing &amp; packs</a><a href="conditions.html">Symptom checker</a>
        <a href="exercises.html">Home exercise library</a><a href="reviews.html">Patient reviews</a></div>
      <div><h4>Visit us</h4>
        <p>📍 ${CLINIC.address}<br>🕗 ${CLINIC.hours}<br>
        📞 <a href="tel:${CLINIC.phoneIntl}" style="display:inline">${CLINIC.phone}</a> · ${CLINIC.mobile}<br>
        ✉️ <a href="mailto:${CLINIC.email}" style="display:inline">${CLINIC.email}</a></p>
        <a href="faq.html">Frequently asked questions</a><a href="policies.html">Policies &amp; privacy</a></div>
    </div>
    <div class="foot-bottom"><span>© ${new Date().getFullYear()} MoveWell Physio, Uttara, Dhaka. All rights reserved.</span>
    <span>Move well. Live well. ↗</span></div>
  </div></footer>
  <div class="mobile-bar">
    <a class="btn ghost" href="tel:${CLINIC.phoneIntl}">📞 Call now</a>
    <a class="btn lime" href="book.html">Book a session →</a>
  </div>`;
  /* theme */
  const theme=store.get("theme","light");
  document.documentElement.dataset.theme=theme;
  const tb=$("#themeBtn");if(tb){tb.textContent=theme==="dark"?"☀️":"🌙";
    tb.onclick=()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";
      document.documentElement.dataset.theme=next;store.set("theme",next);tb.textContent=next==="dark"?"☀️":"🌙"}}
  const burger=$("#burger");if(burger)burger.onclick=()=>$("#mainNav").classList.toggle("open");
  const cartBtn=$("#cartBtn");if(cartBtn)cartBtn.onclick=()=>location.href="checkout.html";
  const acc=$("#accountBtn");const user=currentUser();
  if(acc){if(user){acc.textContent="👤 "+user.name.split(" ")[0];acc.onclick=()=>location.href="dashboard.html"}
    else acc.onclick=()=>location.href="login.html"}
  updateBadges();
}
function updateBadges(){const b=$("#cartBadge");if(!b)return;const n=cart().reduce((a,x)=>a+x.qty,0);
  b.style.display=n?"":"none";b.textContent=n}

/* ---------------- shared cards ---------------- */
function serviceCard(s){
  const saved=savedList().includes(s.id);
  return `<article class="svc">
    <div class="thumb"><a href="service.html?id=${s.id}"><img src="${s.img}" alt="${esc(s.name)} at MoveWell Physio" loading="lazy"></a>
    ${s.tag?`<span class="chip lime tag">${esc(s.tag)}</span>`:""}
    <button class="save-btn ${saved?"saved":""}" data-save="${s.id}" aria-label="Save ${esc(s.name)}">${saved?"♥":"♡"}</button></div>
    <div class="body"><span class="chip" style="align-self:flex-start">${esc(s.cat)}</span>
    <h3 style="margin:2px 0"><a href="service.html?id=${s.id}" style="color:inherit">${esc(s.name)}</a></h3>
    <p class="muted small" style="margin:0">${esc(s.desc.split(". ")[0])}.</p>
    <div class="meta"><span>⏱ ${s.mins} min</span><span><span class="stars">${stars(Math.round(s.rating))}</span> ${s.rating} (${s.reviews.toLocaleString()})</span></div>
    <div class="foot"><span class="price">${money(s.price)}<span class="muted small" style="font-weight:400"> / session</span></span>
    <a class="btn lime sm" href="book.html?service=${s.id}">Book</a></div></div></article>`;
}
function therapistCard(t){
  return `<article class="svc therapist">
    <div class="thumb"><img src="${t.img}" alt="${esc(t.name)}, physiotherapist at MoveWell Physio" loading="lazy">
    <span class="chip lime tag">${esc(t.spec)}</span></div>
    <div class="body"><h3 style="margin:2px 0">${esc(t.name)}</h3>
    <p class="muted small" style="margin:0">${esc(t.role)}</p>
    <div class="meta"><span>🎓 ${t.exp} yrs experience</span><span><span class="stars">${stars(Math.round(t.rating))}</span> ${t.rating} (${t.reviews.toLocaleString()})</span>
    <span>🗓 ${esc(t.days)}</span></div>
    <p class="small muted" style="margin:0">${esc(t.quals)}</p>
    <div class="foot"><a class="btn ghost sm" href="therapists.html#${t.id}">Profile</a>
    <a class="btn lime sm" href="book.html?therapist=${t.id}">Book with ${esc(t.name.split(" ")[0])}</a></div></div></article>`;
}
function reviewCard(r){
  const initials=r.name.split(" ").map(w=>w[0]).slice(0,2).join("");
  return `<article class="card review-card">
    <div class="who">${r.img?`<img src="${r.img}" alt="${esc(r.name)}">`:`<span class="avatar-fallback">${initials}</span>`}
    <div><b>${esc(r.name)}</b><br><span class="muted small">${esc(r.area)} · ${esc(r.when)}</span></div></div>
    <span class="stars">${stars(r.stars)}</span>
    <p style="margin:8px 0">“${esc(r.text)}”</p>
    <span class="chip">${esc(r.service)}</span></article>`;
}
function bindSaveButtons(root=document){$$("[data-save]",root).forEach(b=>b.onclick=e=>{e.preventDefault();toggleSaved(b.dataset.save,b)})}
function bindCounters(){$$("[data-count]").forEach(el=>{const target=+el.dataset.count,suffix=el.dataset.suffix||"";
  let cur=0;const step=Math.max(1,Math.round(target/60));
  const iv=setInterval(()=>{cur+=step;if(cur>=target){cur=target;clearInterval(iv)}
    el.textContent=cur.toLocaleString("en-IN")+suffix},28)})}
function fieldError(input,msg){input.classList.add("err");
  let e=input.parentElement.querySelector(".err-msg");
  if(!e){e=document.createElement("div");e.className="err-msg";input.parentElement.appendChild(e)}
  e.textContent=msg;e.style.display="block";input.focus();return false}
function clearErrors(form){$$(".input",form).forEach(i=>i.classList.remove("err"));
  $$(".err-msg",form).forEach(e=>e.style.display="none")}
const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
const validPhone=v=>/^(\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s-]/g,""));

/* ---------------- home ---------------- */
function initHome(){
  const feat=["back-pain","sports-injury","womens-health","initial-assessment","knee-osteoarthritis","elderly-balance"];
  const box=$("#featuredServices");
  if(box){box.innerHTML=feat.map(id=>serviceCard(svcById(id))).join("");bindSaveButtons(box)}
  const tb=$("#featuredTherapists");
  if(tb)tb.innerHTML=THERAPISTS.slice(0,4).map(therapistCard).join("");
  const rb=$("#homeReviews");
  if(rb)rb.innerHTML=REVIEWS.slice(0,3).map(reviewCard).join("");
  bindCounters();
}
/* ---------------- services ---------------- */
function initServices(){
  const grid=$("#servicesGrid"),search=$("#svcSearch"),sort=$("#svcSort"),row=$("#catRow");
  let cat=qs.get("cat")||"All";if(!CATS.includes(cat))cat="All";
  row.innerHTML=CATS.map(c=>`<button class="filter-btn ${c===cat?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  function draw(){
    const q=search.value.trim().toLowerCase();
    let list=SERVICES.filter(s=>(cat==="All"||s.cat===cat)&&
      (s.name+" "+s.cat+" "+s.desc+" "+s.who).toLowerCase().includes(q));
    const mode=sort.value;
    if(mode==="price-low")list.sort((a,b)=>a.price-b.price);
    else if(mode==="price-high")list.sort((a,b)=>b.price-a.price);
    else if(mode==="name")list.sort((a,b)=>a.name.localeCompare(b.name));
    else if(mode==="rating")list.sort((a,b)=>b.rating-a.rating||b.reviews-a.reviews);
    $("#svcCount").textContent=list.length+" treatment"+(list.length===1?"":"s")+(cat!=="All"?" in "+cat:"");
    grid.innerHTML=list.length?list.map(serviceCard).join(""):
      `<div class="empty" style="grid-column:1/-1"><span class="ei">🔍</span>No treatment matches that search yet.<br>
       <button class="btn ghost sm" id="clearSvc" style="margin-top:14px">Show all treatments</button></div>`;
    bindSaveButtons(grid);
    const clear=$("#clearSvc");if(clear)clear.onclick=()=>{search.value="";cat="All";
      $$(".filter-btn",row).forEach(b=>b.classList.toggle("active",b.dataset.cat==="All"));draw()};
  }
  row.onclick=e=>{const b=e.target.closest("[data-cat]");if(!b)return;cat=b.dataset.cat;
    $$(".filter-btn",row).forEach(x=>x.classList.toggle("active",x===b));draw()};
  search.oninput=draw;sort.onchange=draw;draw();
}
/* ---------------- service detail ---------------- */
function initService(){
  const s=svcById(qs.get("id"))||SERVICES[0];
  document.title=s.name+" — MoveWell Physio, Uttara, Dhaka";
  const saved=savedList().includes(s.id);
  const rel=SERVICES.filter(x=>x.cat===s.cat&&x.id!==s.id).slice(0,3);
  const relFill=rel.length?rel:SERVICES.filter(x=>x.id!==s.id).slice(0,3);
  const svcReviews=REVIEWS.filter(r=>r.service===s.name);
  const showReviews=(svcReviews.length?svcReviews:REVIEWS.slice(0,3));
  $("#serviceDetail").innerHTML=`
  <div class="split" style="align-items:start">
    <div><img class="arch" src="${s.img}" alt="${esc(s.name)} at MoveWell Physio" style="width:100%;height:480px">
      <div class="grid c3" style="gap:13px;margin-top:16px">
        <div class="card center" style="padding:16px 8px"><b class="price" style="font-size:1.25rem">${money(s.price)}</b><br><span class="muted small">per session</span></div>
        <div class="card center" style="padding:16px 8px"><b style="font-size:1.25rem">⏱ ${s.mins} min</b><br><span class="muted small">session length</span></div>
        <div class="card center" style="padding:16px 8px"><b style="font-size:1.25rem"><span class="stars">★</span> ${s.rating}</b><br><span class="muted small">${s.reviews.toLocaleString()} reviews</span></div>
      </div></div>
    <div><span class="chip">${esc(s.cat)}</span>${s.tag?` <span class="chip lime">${esc(s.tag)}</span>`:""}
      <h1 style="font-size:clamp(1.8rem,3.6vw,2.6rem)">${esc(s.name)}</h1>
      <p class="muted" style="font-size:1.06rem">${esc(s.desc)}</p>
      <p><b>Typical course:</b> ${esc(s.sessions)} · <b>No referral needed</b> · Itemised invoice for insurance reimbursement</p>
      <div style="display:flex;gap:11px;flex-wrap:wrap;margin:20px 0">
        <a class="btn lime" href="book.html?service=${s.id}">Book this treatment →</a>
        <button class="btn ghost" id="saveThis">${saved?"♥ Saved":"♡ Save for later"}</button>
        <a class="btn ghost" href="pricing.html">See session packs</a></div>
      <h3>What's included</h3>
      <ul class="tick-list">${s.includes.map(i=>`<li>${esc(i)}</li>`).join("")}</ul>
      <h3>Who it's for</h3><p class="muted">${esc(s.who)}</p>
    </div></div>
  <h2 style="margin-top:56px">How your recovery unfolds</h2>
  <div class="steps" style="grid-template-columns:repeat(4,1fr)">${s.steps.map((st,i)=>`
    <div class="step"><div class="num">${i+1}</div><p style="margin:0"><b>${esc(st)}</b></p></div>`).join("")}</div>
  <h2 style="margin-top:56px">Patients who had this treatment</h2>
  <div class="grid c3">${showReviews.map(reviewCard).join("")}</div>
  <h2 style="margin-top:56px">You may also need</h2>
  <div class="grid c3" id="relGrid">${relFill.map(serviceCard).join("")}</div>`;
  bindSaveButtons($("#relGrid"));
  $("#saveThis").onclick=e=>{const on=toggleSaved(s.id,null);
    e.target.textContent=on?"♥ Saved":"♡ Save for later"};
}
/* ---------------- therapists ---------------- */
function initTherapists(){
  const grid=$("#therGrid"),row=$("#specRow");
  const specs=["All",...new Set(THERAPISTS.map(t=>t.spec))];
  row.innerHTML=specs.map(c=>`<button class="filter-btn ${c==="All"?"active":""}" data-spec="${esc(c)}">${esc(c)}</button>`).join("");
  function draw(spec){
    const list=spec==="All"?THERAPISTS:THERAPISTS.filter(t=>t.spec===spec);
    grid.innerHTML=list.map(t=>`<div id="${t.id}">${therapistCard(t)}
      <div class="card" style="margin-top:14px"><p style="margin:0">${esc(t.bio)}</p>
      <p class="muted small" style="margin:10px 0 0">🗣 ${esc(t.langs)} · 🗓 Works ${esc(t.days)}</p></div></div>`).join("");
  }
  row.onclick=e=>{const b=e.target.closest("[data-spec]");if(!b)return;
    $$(".filter-btn",row).forEach(x=>x.classList.toggle("active",x===b));draw(b.dataset.spec)};
  draw("All");
  if(location.hash){const el=$(location.hash);if(el)setTimeout(()=>el.scrollIntoView({behavior:"smooth",block:"center"}),150)}
}
/* ---------------- classes & reviews ---------------- */
function initClasses(){
  $("#classGrid").innerHTML=CLASSES.map(c=>`<article class="svc">
    <div class="thumb"><img src="${c.img}" alt="${esc(c.name)} at MoveWell Physio" loading="lazy">
    <span class="chip lime tag">${esc(c.level)}</span></div>
    <div class="body"><h3 style="margin:2px 0">${esc(c.name)}</h3>
    <p class="muted small" style="margin:0">${esc(c.desc)}</p>
    <div class="meta"><span>🗓 ${esc(c.when)}</span><span>👩‍⚕️ ${esc(c.withWhom)}</span></div>
    <div class="foot"><span class="price">${money(800)}<span class="muted small" style="font-weight:400"> / class</span></span>
    <a class="btn lime sm" href="book.html?service=group-classes">Reserve a spot</a></div></div></article>`).join("");
}
function initReviews(){
  const grid=$("#reviewGrid"),row=$("#revRow");
  const filters=["All reviews","5 stars","Back & spine","Sports","Women's health","Seniors"];
  row.innerHTML=filters.map((f,i)=>`<button class="filter-btn ${i===0?"active":""}" data-f="${f}">${f}</button>`).join("");
  function draw(f){
    let list=REVIEWS;
    if(f==="5 stars")list=list.filter(r=>r.stars===5);
    else if(f==="Back & spine")list=list.filter(r=>/back|neck|desk/i.test(r.service));
    else if(f==="Sports")list=list.filter(r=>/sport|acl|running/i.test(r.service));
    else if(f==="Women's health")list=list.filter(r=>/women|pregnancy/i.test(r.service));
    else if(f==="Seniors")list=list.filter(r=>/elderly|stroke|knee/i.test(r.service));
    grid.innerHTML=list.length?list.map(reviewCard).join(""):
      `<div class="empty" style="grid-column:1/-1"><span class="ei">⭐</span>No reviews in this group yet.</div>`;
    $("#revCount").textContent="Showing "+list.length+" of "+REVIEWS.length+" featured reviews · 4.9 average across 6,300+ verified patient reviews";
  }
  row.onclick=e=>{const b=e.target.closest("[data-f]");if(!b)return;
    $$(".filter-btn",row).forEach(x=>x.classList.toggle("active",x===b));draw(b.dataset.f)};
  draw("All reviews");
  const form=$("#reviewForm");
  if(form)form.onsubmit=e=>{e.preventDefault();clearErrors(form);
    const name=$("#rvName"),svc=$("#rvService"),text=$("#rvText");
    if(name.value.trim().length<2)return fieldError(name,"Please tell us your name.");
    if(text.value.trim().length<15)return fieldError(text,"Please write a little more about your experience (15+ characters).");
    const mine=store.get("myReviews",[]);
    mine.unshift({name:name.value.trim(),area:"Dhaka",service:svc.value,stars:+$("#rvStars").value,
      img:"",when:"Just now",text:text.value.trim()});
    store.set("myReviews",mine);
    REVIEWS.unshift(mine[0]);draw("All reviews");
    $$(".filter-btn",row).forEach(x=>x.classList.toggle("active",x.dataset.f==="All reviews"));
    form.reset();toast("Thank you! Your review is now shown above ⭐");
    grid.scrollIntoView({behavior:"smooth"})};
  const svcSel=$("#rvService");
  if(svcSel)svcSel.innerHTML=SERVICES.map(s=>`<option>${esc(s.name)}</option>`).join("");
  const mine=store.get("myReviews",[]);
  mine.slice().reverse().forEach(r=>REVIEWS.unshift(r));
  draw("All reviews");
}

/* ---------------- booking ---------------- */
const SLOT_TIMES=["8:00 AM","9:00 AM","10:00 AM","11:00 AM","12:00 PM","2:00 PM","3:00 PM","4:00 PM","5:00 PM","6:00 PM","7:00 PM","8:00 PM"];
function slotTaken(therapistId,dateStr,time){
  const bookings=store.get("bookings",[]);
  if(bookings.some(b=>b.status==="upcoming"&&b.date===dateStr&&b.time===time&&
    (therapistId==="any"||b.therapistId===therapistId)))return true;
  /* deterministic clinic occupancy so the diary feels real and stable */
  let h=0;const key=therapistId+dateStr+time;
  for(let i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;
  return h%10<3;
}
function nextDays(n){
  const out=[];const d=new Date();
  while(out.length<n){d.setDate(d.getDate()+1);
    out.push({iso:d.toISOString().slice(0,10),
      dow:d.toLocaleDateString("en-GB",{weekday:"short"}),
      day:d.getDate(),mon:d.toLocaleDateString("en-GB",{month:"short"}),
      label:d.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})});}
  return out;
}
function initBook(){
  const state={step:1,service:qs.get("service")||"",therapist:qs.get("therapist")||"any",
    date:"",dateLabel:"",time:"",forWhom:"Myself"};
  if(state.service&&!svcById(state.service))state.service="";
  if(state.therapist!=="any"&&!therById(state.therapist))state.therapist="any";
  if(qs.get("reschedule")){const old=store.get("bookings",[]).find(b=>b.ref===qs.get("reschedule"));
    if(old){state.service=old.serviceId;state.therapist=old.therapistId;state.rescheduleRef=old.ref}}
  const user=currentUser();
  const stepsEl=$("#bookSteps"),body=$("#bookBody");
  const stepNames=["Treatment","Therapist","Date & time","Your details","Confirmed"];
  function drawSteps(){stepsEl.innerHTML=stepNames.map((n,i)=>
    `<span class="${state.step===i+1?"on":state.step>i+1?"done":""}">${i+1}. ${n}</span>`).join("")}
  function summary(){
    const s=svcById(state.service),t=state.therapist==="any"?null:therById(state.therapist);
    return `<div class="summary-box"><h3 style="margin-top:0">Your appointment</h3>
      <div class="row"><span class="muted">Treatment</span><b>${s?esc(s.name):"Not chosen yet"}</b></div>
      <div class="row"><span class="muted">Therapist</span><b>${t?esc(t.name):"First available"}</b></div>
      <div class="row"><span class="muted">When</span><b>${state.dateLabel?esc(state.dateLabel)+(state.time?" · "+state.time:""):"Not chosen yet"}</b></div>
      <div class="row"><span class="muted">Duration</span><b>${s?s.mins+" minutes":"—"}</b></div>
      <div class="row total"><span>Pay at clinic</span><span class="price">${s?money(s.price):"—"}</span></div>
      <p class="muted small" style="margin:8px 0 0">No advance payment. Free reschedule up to 4 hours before. Session packs and memberships are applied at reception.</p></div>`;
  }
  function shell(inner){drawSteps();
    body.innerHTML=`<div class="split" style="grid-template-columns:1.6fr 1fr;align-items:start">
      <div>${inner}</div><div>${summary()}</div></div>`}
  function step1(){
    shell(`<h2>What brings you in?</h2>
      <p class="muted">Choose a treatment — or start with an assessment and we will work out the rest together.</p>
      <div class="field"><input class="input" id="bookSearch" type="search" placeholder="Search treatments… e.g. back, knee, sports"></div>
      <div class="pick-grid" id="bookSvcGrid"></div>
      <div style="display:flex;gap:11px;margin-top:24px">
        <button class="btn lime" id="toStep2" ${state.service?"":"disabled"}>Continue →</button></div>`);
    const grid=$("#bookSvcGrid");
    function drawGrid(q=""){
      const list=SERVICES.filter(s=>(s.name+" "+s.cat).toLowerCase().includes(q.toLowerCase()));
      grid.innerHTML=list.length?list.map(s=>`<button class="pick ${state.service===s.id?"sel":""}" data-svc="${s.id}">
        <b>${esc(s.name)}</b><br><span class="muted small">${esc(s.cat)} · ${s.mins} min</span><br>
        <span class="price">${money(s.price)}</span></button>`).join(""):
        `<div class="empty" style="grid-column:1/-1"><span class="ei">🔍</span>No treatment matches “${esc(q)}”.</div>`;
      $$("[data-svc]",grid).forEach(b=>b.onclick=()=>{state.service=b.dataset.svc;step1()});
    }
    drawGrid();$("#bookSearch").oninput=e=>drawGrid(e.target.value);
    $("#toStep2").onclick=()=>{state.step=2;step2()};
  }
  function step2(){
    const s=svcById(state.service);
    const matched=THERAPISTS.filter(t=>t.spec===s.cat);
    const others=THERAPISTS.filter(t=>t.spec!==s.cat);
    const card=t=>`<button class="pick ${state.therapist===t.id?"sel":""}" data-ther="${t.id}" style="display:flex;gap:13px;align-items:center">
      <img src="${t.img}" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover;object-position:top">
      <span><b>${esc(t.name)}</b><br><span class="muted small">${esc(t.spec)} · ${t.exp} yrs · ★ ${t.rating}</span><br>
      <span class="muted small">Works ${esc(t.days)}</span></span></button>`;
    shell(`<h2>Choose your physiotherapist</h2>
      <p class="muted">${matched.length?"Specialists in "+esc(s.cat)+" are shown first. ":""}Or let us match you with the first available senior therapist.</p>
      <div class="pick-grid" style="grid-template-columns:1fr 1fr">
        <button class="pick ${state.therapist==="any"?"sel":""}" data-ther="any" style="display:flex;gap:13px;align-items:center">
          <span class="avatar-fallback" style="width:56px;height:56px">↗</span>
          <span><b>First available</b><br><span class="muted small">Fastest appointment, senior therapist</span></span></button>
        ${matched.map(card).join("")}${others.map(card).join("")}
      </div>
      <div style="display:flex;gap:11px;margin-top:24px">
        <button class="btn ghost" id="back1">← Back</button>
        <button class="btn lime" id="toStep3">Continue →</button></div>`);
    $$("[data-ther]").forEach(b=>b.onclick=()=>{state.therapist=b.dataset.ther;step2()});
    $("#back1").onclick=()=>{state.step=1;step1()};
    $("#toStep3").onclick=()=>{state.step=3;step3()};
  }
  function step3(){
    const days=nextDays(14);
    if(!state.date){state.date=days[0].iso;state.dateLabel=days[0].label}
    shell(`<h2>Pick a date &amp; time</h2>
      <p class="muted">Clinic hours ${CLINIC.hours}. Greyed-out times are already booked.</p>
      <div class="date-row">${days.map(d=>`<button class="date-btn ${state.date===d.iso?"sel":""}" data-date="${d.iso}" data-label="${esc(d.label)}">
        ${d.dow}<b>${d.day}</b>${d.mon}</button>`).join("")}</div>
      <h3 style="margin-top:22px">Available times</h3>
      <div class="slot-grid">${SLOT_TIMES.map(t=>{
        const taken=slotTaken(state.therapist,state.date,t);
        return `<button class="slot ${state.time===t?"sel":""} ${taken?"taken":""}" data-time="${t}" ${taken?"disabled":""}>${t}</button>`}).join("")}
      </div>
      <div style="display:flex;gap:11px;margin-top:26px">
        <button class="btn ghost" id="back2">← Back</button>
        <button class="btn lime" id="toStep4" ${state.time?"":"disabled"}>Continue →</button></div>`);
    $$("[data-date]").forEach(b=>b.onclick=()=>{state.date=b.dataset.date;state.dateLabel=b.dataset.label;state.time="";step3()});
    $$("[data-time]").forEach(b=>b.onclick=()=>{state.time=b.dataset.time;step3()});
    $("#back2").onclick=()=>{state.step=2;step2()};
    $("#toStep4").onclick=()=>{state.step=4;step4()};
  }
  function step4(){
    const family=user?store.get("family_"+user.email,[]):[];
    shell(`<h2>Your details</h2>
      <p class="muted">We will confirm by SMS and phone call. Pay at the clinic — nothing to pay now.</p>
      <form id="bookForm" novalidate>
        <div class="field"><label for="bkFor">This appointment is for</label>
          <select class="input" id="bkFor"><option>Myself</option>
          ${family.map(f=>`<option>${esc(f.name)} (${esc(f.relation)})</option>`).join("")}
          <option>Someone else</option></select></div>
        <div class="grid c2" style="gap:14px">
          <div class="field"><label for="bkName">Patient name *</label>
            <input class="input" id="bkName" value="${user?esc(user.name):""}" placeholder="Full name"></div>
          <div class="field"><label for="bkPhone">Mobile number *</label>
            <input class="input" id="bkPhone" value="${user?esc(user.phone||""):""}" placeholder="01XXXXXXXXX"></div>
        </div>
        <div class="field"><label for="bkEmail">Email (for confirmation)</label>
          <input class="input" id="bkEmail" type="email" value="${user?esc(user.email):""}" placeholder="you@example.com"></div>
        <div class="field"><label for="bkNote">Anything we should know? (symptoms, surgery, reports)</label>
          <textarea class="input" id="bkNote" rows="3" placeholder="e.g. Lower back pain for 3 months, MRI report available"></textarea></div>
        <div style="display:flex;gap:11px;flex-wrap:wrap">
          <button type="button" class="btn ghost" id="back3">← Back</button>
          <button type="submit" class="btn lime">Confirm booking ✓</button></div>
      </form>`);
    $("#back3").onclick=()=>{state.step=3;step3()};
    $("#bookForm").onsubmit=e=>{e.preventDefault();clearErrors(e.target);
      const name=$("#bkName"),phone=$("#bkPhone"),email=$("#bkEmail");
      if(name.value.trim().length<3)return fieldError(name,"Please enter the patient's full name.");
      if(!validPhone(phone.value))return fieldError(phone,"Enter a valid Bangladeshi mobile number, e.g. 01712345678.");
      if(email.value.trim()&&!validEmail(email.value))return fieldError(email,"That email address doesn't look right.");
      if(slotTaken(state.therapist,state.date,state.time)&&
         store.get("bookings",[]).some(b=>b.status==="upcoming"&&b.date===state.date&&b.time===state.time)){
        toast("That time was just taken — please pick another slot.");state.step=3;state.time="";step3();return}
      const s=svcById(state.service);
      const booking={ref:uid("MW"),serviceId:s.id,service:s.name,therapistId:state.therapist,
        therapist:state.therapist==="any"?"First available":therById(state.therapist).name,
        date:state.date,dateLabel:state.dateLabel,time:state.time,price:s.price,mins:s.mins,
        patient:name.value.trim(),phone:phone.value.trim(),email:email.value.trim(),
        note:$("#bkNote").value.trim(),forWhom:$("#bkFor").value,status:"upcoming",
        account:user?user.email:"",created:new Date().toISOString()};
      let all=store.get("bookings",[]);
      if(state.rescheduleRef)all=all.map(b=>b.ref===state.rescheduleRef?{...b,status:"cancelled"}:b);
      all.unshift(booking);store.set("bookings",all);
      state.booking=booking;state.step=5;step5();
    };
  }
  function step5(){
    const b=state.booking;
    drawSteps();
    body.innerHTML=`<div class="card center" style="max-width:680px;margin:0 auto;padding:42px 34px">
      <span style="font-size:3.2rem">🎉</span>
      <h2>You're booked, ${esc(b.patient.split(" ")[0])}!</h2>
      <p class="muted">Booking reference</p>
      <p style="font:800 1.7rem Sora,sans-serif;letter-spacing:.06em;margin:0">${b.ref}</p>
      <div class="summary-box" style="text-align:left;margin:24px 0">
        <div class="row"><span class="muted">Treatment</span><b>${esc(b.service)}</b></div>
        <div class="row"><span class="muted">Therapist</span><b>${esc(b.therapist)}</b></div>
        <div class="row"><span class="muted">When</span><b>${esc(b.dateLabel)} · ${b.time}</b></div>
        <div class="row"><span class="muted">Where</span><b>${CLINIC.address}</b></div>
        <div class="row total"><span>Pay at clinic</span><span class="price">${money(b.price)}</span></div>
      </div>
      <p class="muted">We will SMS <b>${esc(b.phone)}</b> to confirm. Please arrive 10 minutes early and bring any reports or scans you have.
      ${currentUser()?"Manage or reschedule anytime from your dashboard.":"Create a free account to manage this booking online."}</p>
      <div style="display:flex;gap:11px;justify-content:center;flex-wrap:wrap;margin-top:18px">
        ${currentUser()?`<a class="btn lime" href="dashboard.html">Go to my dashboard</a>`
          :`<a class="btn lime" href="signup.html">Create free account</a>`}
        <a class="btn ghost" href="exercises.html">Start home exercises</a>
        <a class="btn ghost" href="index.html">Back to home</a></div></div>`;
    toast("Booking confirmed — see you soon! 🎉");
  }
  if(state.service&&qs.get("therapist")){state.step=3;step3()}
  else if(state.rescheduleRef){state.step=3;step3()}
  else step1();
}
/* ---------------- pricing ---------------- */
function initPricing(){
  $("#packGrid").innerHTML=PACKS.map(p=>`<article class="card pack ${p.pop?"pop":""}">
    ${p.pop?`<span class="chip lime">Most popular</span>`:`<span class="chip">${p.save}</span>`}
    <h3 style="margin-top:12px">${esc(p.name)}</h3>
    <div class="big">${money(p.price)}</div>
    <p class="muted" style="margin:2px 0">${money(p.per)} per session · ${p.save.toLowerCase()} · ${p.valid}</p>
    <ul>${p.features.map(f=>`<li>${esc(f)}</li>`).join("")}</ul>
    <button class="btn ${p.pop?"lime":"ghost"} block" data-add="${p.id}">Add to cart</button></article>`).join("");
  $("#memberGrid").innerHTML=MEMBERSHIPS.map(m=>`<article class="card pack">
    <span class="chip">Membership</span><h3 style="margin-top:12px">${esc(m.name)}</h3>
    <div class="big">${money(m.price)}</div><p class="muted" style="margin:2px 0">${esc(m.period)}</p>
    <ul>${m.features.map(f=>`<li>${esc(f)}</li>`).join("")}</ul>
    <button class="btn ghost block" data-add="${m.id}">Add to cart</button></article>`).join("");
  $$("[data-add]").forEach(b=>b.onclick=()=>addToCart(b.dataset.add));
  const sel=$("#estService"),range=$("#estSessions"),out=$("#estOut");
  sel.innerHTML=SERVICES.map(s=>`<option value="${s.id}">${esc(s.name)} — ${money(s.price)}/session</option>`).join("");
  function estimate(){
    const s=svcById(sel.value),n=+range.value;
    $("#estCount").textContent=n+" session"+(n===1?"":"s");
    const payg=s.price*n;
    const pack=n>=20?{label:"20-session pack rate (−20%)",total:Math.round(s.price*n*.8)}
      :n>=10?{label:"10-session pack rate (−15%)",total:Math.round(s.price*n*.85)}
      :n>=5?{label:"5-session pack rate (−10%)",total:Math.round(s.price*n*.9)}
      :null;
    out.innerHTML=`<div class="row"><span class="muted">${esc(s.name)} × ${n}</span><b>${money(payg)}</b></div>
      ${pack?`<div class="row"><span class="muted">With ${pack.label}</span><b class="price">${money(pack.total)}</b></div>
      <div class="row total"><span>You save</span><span class="price">${money(payg-pack.total)}</span></div>`
      :`<p class="muted small" style="margin:8px 0 0">Tip: packs start saving you money from 5 sessions — slide to see.</p>`}
      <p class="muted small" style="margin:10px 0 0">Typical course for this treatment: ${esc(s.sessions.toLowerCase())}. Your therapist confirms the real number at assessment — you never pay for sessions you don't need, and unused pack sessions are refundable.</p>`;
  }
  sel.onchange=estimate;range.oninput=estimate;estimate();
}
/* ---------------- symptom checker ---------------- */
function initConditions(){
  const AREAS=[
    {id:"back",label:"Back",icon:"🦴",service:"back-pain",symptoms:["Pain bending or lifting","Pain shooting down the leg","Stiffness in the morning","Pain after long sitting","Numbness in foot"]},
    {id:"neck",label:"Neck & shoulder",icon:"🙆",service:"neck-shoulder",symptoms:["Can't lift arm overhead","Stiff neck turning head","Headaches from neck","Shoulder pain at night","Tingling into the arm"]},
    {id:"knee",label:"Knee",icon:"🦵",service:"knee-osteoarthritis",symptoms:["Pain on stairs","Swelling after walking","Knee gives way","Stiffness after rest","Clicking with pain"]},
    {id:"sports",label:"Sports injury",icon:"⚽",service:"sports-injury",symptoms:["Twisted ankle","Pulled muscle","Pain when running","Recent ACL surgery","Shoulder dislocation"]},
    {id:"postop",label:"After surgery",icon:"🏥",service:"post-surgery",symptoms:["Joint replacement","Fracture fixation","Spine surgery","Can't bend the joint","Walking with difficulty"]},
    {id:"neuro",label:"Stroke / neuro",icon:"🧠",service:"stroke-neuro",symptoms:["Weak arm or leg","Balance problems","Shuffling walk","Stiff, tight muscles","Frequent falls"]},
    {id:"womens",label:"Women's health",icon:"🌸",service:"womens-health",symptoms:["Leakage when coughing","Heaviness / prolapse feeling","Core weakness after baby","Pelvic pain","Pain in pregnancy"]},
    {id:"elderly",label:"Balance & ageing",icon:"🧓",service:"elderly-balance",symptoms:["Unsteady walking","Fear of falling","Weak legs rising from chair","Slow, careful steps","Recent fall"]}
  ];
  let area=null;const picked=new Set();
  const areaGrid=$("#areaGrid"),symBox=$("#symBox"),result=$("#checkResult");
  areaGrid.innerHTML=AREAS.map(a=>`<button class="area-btn" data-area="${a.id}"><span class="ai">${a.icon}</span>${a.label}</button>`).join("");
  function drawResult(){
    if(!area){result.innerHTML="";return}
    const s=svcById(area.service);
    const urgent=[...picked].some(x=>/numbness|gives way|falls|weak/i.test(x));
    result.innerHTML=`<div class="card" style="margin-top:26px">
      <span class="chip lime">Suggested starting point</span>
      <h3 style="font-size:1.4rem;margin-top:10px">${esc(s.name)}</h3>
      <p class="muted">${esc(s.desc)}</p>
      <p><b>${money(s.price)}</b> per session · ${s.mins} minutes · ${esc(s.sessions)}</p>
      ${urgent?`<div class="alert warn">⚠️ Some symptoms you selected (such as numbness, weakness or falls) deserve prompt in-person assessment. Please book within the next few days — and seek urgent medical care immediately if you develop sudden weakness, loss of bladder/bowel control, or pain after a serious fall.</div>`
        :`<div class="alert good">✓ Nothing you selected sounds like an emergency. A physiotherapy assessment is a sensible first step — no referral needed, and we will refer you to a doctor if we find anything that needs one.</div>`}
      <p class="muted small">This checker suggests where to start; it does not diagnose. Your physiotherapist confirms the real cause at your assessment.</p>
      <div style="display:flex;gap:11px;flex-wrap:wrap">
        <a class="btn lime" href="book.html?service=${s.id}">Book ${esc(s.name.split("—")[0])} →</a>
        <a class="btn ghost" href="service.html?id=${s.id}">Read about this treatment</a></div></div>`;
  }
  areaGrid.onclick=e=>{const b=e.target.closest("[data-area]");if(!b)return;
    area=AREAS.find(a=>a.id===b.dataset.area);picked.clear();
    $$(".area-btn",areaGrid).forEach(x=>x.classList.toggle("sel",x===b));
    symBox.innerHTML=`<h3 style="margin-top:28px">What are you noticing? <span class="muted small">(tap all that apply)</span></h3>
      <div class="sym-row">${area.symptoms.map(s=>`<button class="sym-btn" data-sym="${esc(s)}">${esc(s)}</button>`).join("")}</div>`;
    $$("[data-sym]",symBox).forEach(btn=>btn.onclick=()=>{
      const v=btn.dataset.sym;
      if(picked.has(v)){picked.delete(v);btn.classList.remove("sel")}
      else{picked.add(v);btn.classList.add("sel")}
      drawResult()});
    drawResult();
    symBox.scrollIntoView({behavior:"smooth",block:"nearest"})};
}
/* ---------------- exercises ---------------- */
function exerciseState(){return store.get("exercise",{done:{},streak:0,lastDay:""})}
function initExercises(){
  const grid=$("#exGrid"),row=$("#exRow");
  const areas=["All",...new Set(EXERCISES.map(e=>e.area))];
  row.innerHTML=areas.map((a,i)=>`<button class="filter-btn ${i===0?"active":""}" data-area="${esc(a)}">${esc(a)}</button>`).join("");
  const today=new Date().toISOString().slice(0,10);
  function drawStreak(){
    const st=exerciseState();
    const doneToday=Object.keys(st.done).filter(k=>k.startsWith(today)).length;
    $("#streakBox").innerHTML=`<div class="card" style="display:flex;gap:22px;align-items:center;flex-wrap:wrap">
      <div style="font-size:2.4rem">🔥</div>
      <div style="flex:1;min-width:220px"><b>${st.streak}-day streak</b> · ${doneToday} exercise${doneToday===1?"":"s"} done today
      <div class="progress" style="margin-top:9px"><i style="width:${Math.min(100,doneToday*25)}%"></i></div>
      <span class="muted small">Complete at least one exercise a day to keep your streak. Four a day fills the bar.</span></div>
      <a class="btn ghost sm" href="dashboard.html">View my progress</a></div>`;
  }
  function draw(area){
    const st=exerciseState();
    const list=area==="All"?EXERCISES:EXERCISES.filter(e=>e.area===area);
    grid.innerHTML=list.map(e=>{const done=!!st.done[today+"_"+e.id];
      return `<article class="svc"><div class="thumb"><img src="${e.img}" alt="${esc(e.name)}" loading="lazy">
      <span class="chip lime tag">${esc(e.area)}</span></div>
      <div class="body"><h3 style="margin:2px 0">${esc(e.name)}</h3>
      <div class="meta"><span>🔁 ${esc(e.sets)}</span><span>🎯 ${esc(e.reps)}</span><span>📈 ${esc(e.level)}</span></div>
      <p class="small" style="margin:0">${esc(e.how)}</p>
      <p class="muted small" style="margin:0"><b>Good for:</b> ${esc(e.forWhat)}</p>
      <div class="foot"><span class="muted small">${done?"Done today ✓":"Not done yet today"}</span>
      <button class="btn ${done?"ghost":"lime"} sm" data-done="${e.id}">${done?"Undo":"Mark done ✓"}</button></div>
      </div></article>`}).join("");
    $$("[data-done]",grid).forEach(b=>b.onclick=()=>{
      const st2=exerciseState();const key=today+"_"+b.dataset.done;
      if(st2.done[key])delete st2.done[key];
      else{st2.done[key]=true;
        if(st2.lastDay!==today){
          const yesterday=new Date(Date.now()-864e5).toISOString().slice(0,10);
          st2.streak=st2.lastDay===yesterday?st2.streak+1:1;
          st2.lastDay=today;}
        toast("Well done — exercise logged for today 💪")}
      store.set("exercise",st2);draw(area);drawStreak()});
  }
  row.onclick=e=>{const b=e.target.closest("[data-area]");if(!b)return;
    $$(".filter-btn",row).forEach(x=>x.classList.toggle("active",x===b));draw(b.dataset.area)};
  drawStreak();draw("All");
}

/* ---------------- auth ---------------- */
function initSignup(){
  if(currentUser()){location.href="dashboard.html";return}
  const form=$("#signupForm");
  form.onsubmit=async e=>{e.preventDefault();clearErrors(form);
    const name=$("#suName"),email=$("#suEmail"),phone=$("#suPhone"),pw=$("#suPw"),pw2=$("#suPw2");
    if(name.value.trim().length<3)return fieldError(name,"Please enter your full name.");
    if(!validEmail(email.value))return fieldError(email,"Enter a valid email address.");
    if(users().some(u=>u.email===email.value.trim().toLowerCase()))
      return fieldError(email,"An account with this email already exists — try logging in.");
    if(phone.value.trim()&&!validPhone(phone.value))return fieldError(phone,"Enter a valid Bangladeshi mobile number.");
    if(pw.value.length<8)return fieldError(pw,"Password must be at least 8 characters.");
    if(pw.value!==pw2.value)return fieldError(pw2,"Passwords don't match.");
    if(!$("#suAgree").checked){toast("Please agree to the clinic policies to continue.");return}
    const salt=Math.random().toString(36).slice(2,14);
    const user={name:name.value.trim(),email:email.value.trim().toLowerCase(),
      phone:phone.value.trim(),salt,hash:await hashPw(pw.value,salt),
      joined:new Date().toISOString()};
    saveUser(user);store.set("session",{email:user.email});
    toast("Welcome to MoveWell, "+user.name.split(" ")[0]+"! 🎉");
    setTimeout(()=>location.href="dashboard.html",700)};
}
function initLogin(){
  if(currentUser()){location.href="dashboard.html";return}
  const form=$("#loginForm");
  form.onsubmit=async e=>{e.preventDefault();clearErrors(form);
    const email=$("#liEmail"),pw=$("#liPw");
    if(!validEmail(email.value))return fieldError(email,"Enter a valid email address.");
    const user=users().find(u=>u.email===email.value.trim().toLowerCase());
    if(!user)return fieldError(email,"No account found for this email — create one below.");
    if(await hashPw(pw.value,user.salt)!==user.hash)
      return fieldError(pw,"Incorrect password. Use “Forgot password” if you need to reset it.");
    store.set("session",{email:user.email});
    toast("Welcome back, "+user.name.split(" ")[0]+"! 👋");
    setTimeout(()=>location.href="dashboard.html",700)};
}
function initForgot(){
  const form=$("#forgotForm"),box=$("#forgotBox");
  let pendingEmail="",code="";
  form.onsubmit=e=>{e.preventDefault();clearErrors(form);
    const email=$("#fgEmail");
    if(!validEmail(email.value))return fieldError(email,"Enter a valid email address.");
    const user=users().find(u=>u.email===email.value.trim().toLowerCase());
    if(!user)return fieldError(email,"No account found for this email.");
    pendingEmail=user.email;
    code=String(Math.floor(100000+Math.random()*900000));
    box.innerHTML=`<div class="alert info">📩 We sent a 6-digit verification code to <b>${esc(pendingEmail)}</b>.
      For this on-device account, your code is shown here: <b style="font-size:1.2rem;letter-spacing:.2em">${code}</b></div>
      <form id="resetForm" novalidate>
        <div class="field"><label for="fgCode">Verification code</label>
          <input class="input" id="fgCode" inputmode="numeric" placeholder="6-digit code"></div>
        <div class="field"><label for="fgPw">New password</label>
          <input class="input" id="fgPw" type="password" placeholder="At least 8 characters"></div>
        <div class="field"><label for="fgPw2">Repeat new password</label>
          <input class="input" id="fgPw2" type="password" placeholder="Repeat it exactly"></div>
        <button class="btn lime block" type="submit">Reset password</button></form>`;
    $("#resetForm").onsubmit=async ev=>{ev.preventDefault();clearErrors(ev.target);
      const c=$("#fgCode"),pw=$("#fgPw"),pw2=$("#fgPw2");
      if(c.value.trim()!==code)return fieldError(c,"That code doesn't match — check and try again.");
      if(pw.value.length<8)return fieldError(pw,"Password must be at least 8 characters.");
      if(pw.value!==pw2.value)return fieldError(pw2,"Passwords don't match.");
      const user2=users().find(u=>u.email===pendingEmail);
      user2.salt=Math.random().toString(36).slice(2,14);
      user2.hash=await hashPw(pw.value,user2.salt);
      saveUser(user2);
      toast("Password reset — log in with your new password 🔐");
      setTimeout(()=>location.href="login.html",900)}};
}
/* ---------------- dashboard ---------------- */
function initDashboard(){
  const user=currentUser();
  if(!user){location.href="login.html";return}
  const main=$("#dashMain");
  $("#dashHello").textContent="Assalamu alaikum, "+user.name.split(" ")[0]+" 👋";
  const myBookings=()=>store.get("bookings",[]).filter(b=>b.account===user.email);
  function stats(){
    const all=myBookings(),up=all.filter(b=>b.status==="upcoming");
    const st=exerciseState();
    return `<div class="stat-cards">
      <div class="card"><b>${up.length}</b><span class="muted small">Upcoming appointments</span></div>
      <div class="card"><b>${all.filter(b=>b.status!=="cancelled").length}</b><span class="muted small">Total bookings</span></div>
      <div class="card"><b>🔥 ${st.streak}</b><span class="muted small">Exercise day streak</span></div>
      <div class="card"><b>${savedList().length}</b><span class="muted small">Saved treatments</span></div></div>`;
  }
  const views={
    appointments(){
      const all=myBookings();
      const todayIso=new Date().toISOString().slice(0,10);
      const rows=all.map(b=>{
        const status=b.status==="cancelled"?"cancelled":(b.date<todayIso?"completed":"upcoming");
        return `<tr><td><b>${esc(b.service)}</b><br><span class="muted small">${b.ref} · ${esc(b.therapist)}</span></td>
        <td>${esc(b.dateLabel)}<br><span class="muted small">${b.time} · ${b.mins} min</span></td>
        <td>${money(b.price)}</td>
        <td><span class="status ${status}">${status[0].toUpperCase()+status.slice(1)}</span></td>
        <td>${status==="upcoming"?`<button class="btn ghost sm" data-resched="${b.ref}">Reschedule</button>
          <button class="btn ghost sm" data-cancel="${b.ref}" style="color:var(--red)">Cancel</button>`:""}</td></tr>`}).join("");
      main.innerHTML=stats()+`<h2>My appointments</h2>`+(all.length?
        `<div style="overflow-x:auto"><table class="tbl"><tr><th>Treatment</th><th>When</th><th>Fee</th><th>Status</th><th></th></tr>${rows}</table></div>
         <p class="muted small" style="margin-top:12px">Free cancellation and rescheduling up to 4 hours before your appointment.</p>`
        :`<div class="empty card"><span class="ei">🗓</span>No appointments yet.<br>
          <a class="btn lime" href="book.html" style="margin-top:14px">Book your first session</a></div>`);
      $$("[data-cancel]",main).forEach(b=>b.onclick=()=>{
        if(!confirm("Cancel this appointment? You can rebook anytime."))return;
        store.set("bookings",store.get("bookings",[]).map(x=>x.ref===b.dataset.cancel?{...x,status:"cancelled"}:x));
        toast("Appointment cancelled. We hope to see you soon.");views.appointments()});
      $$("[data-resched]",main).forEach(b=>b.onclick=()=>location.href="book.html?reschedule="+b.dataset.resched);
    },
    exercises(){
      const st=exerciseState();
      const today=new Date().toISOString().slice(0,10);
      const doneToday=EXERCISES.filter(e=>st.done[today+"_"+e.id]);
      const totalDone=Object.keys(st.done).length;
      main.innerHTML=stats()+`<h2>Home exercise progress</h2>
        <div class="card"><p style="margin-top:0">🔥 <b>${st.streak}-day streak</b> · ${totalDone} exercises completed in total ·
        ${doneToday.length} done today</p>
        <div class="progress"><i style="width:${Math.min(100,doneToday.length*25)}%"></i></div>
        ${doneToday.length?`<ul class="tick-list">${doneToday.map(e=>`<li>${esc(e.name)} — ${esc(e.sets)}, ${esc(e.reps)}</li>`).join("")}</ul>`
          :`<p class="muted">Nothing logged yet today. Two minutes of movement keeps the streak alive.</p>`}
        <a class="btn lime" href="exercises.html">Open exercise library</a></div>`;
    },
    saved(){
      const list=savedList().map(svcById).filter(Boolean);
      main.innerHTML=stats()+`<h2>Saved treatments</h2>`+(list.length?
        `<div class="grid c2" id="savedGrid">${list.map(serviceCard).join("")}</div>`
        :`<div class="empty card"><span class="ei">♡</span>No saved treatments yet.<br>
          <a class="btn lime" href="services.html" style="margin-top:14px">Browse treatments</a></div>`);
      if(list.length){bindSaveButtons($("#savedGrid"));
        $$("[data-save]",main).forEach(b=>b.addEventListener("click",()=>setTimeout(views.saved,50)))}
    },
    orders(){
      const orders=store.get("orders",[]).filter(o=>o.account===user.email);
      main.innerHTML=stats()+`<h2>My packs &amp; orders</h2>`+(orders.length?
        orders.map(o=>`<div class="card" style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
            <b>Order ${o.ref}</b><span class="status upcoming">${esc(o.status)}</span></div>
          <p class="muted small" style="margin:4px 0">${esc(o.dateLabel)} · ${esc(o.method)}</p>
          ${o.items.map(i=>`<div class="summary-box" style="margin:8px 0;padding:12px 16px">
            <div class="row"><span>${esc(i.name)} × ${i.qty}</span><b>${money(i.price*i.qty)}</b></div></div>`).join("")}
          <p style="margin:8px 0 0">Total paid: <b class="price">${money(o.total)}</b>
          ${o.promo?`· Promo ${esc(o.promo)} applied`:""}</p>
          <p class="muted small">Show this order reference at reception — your sessions are added to your file.</p></div>`).join("")
        :`<div class="empty card"><span class="ei">🎟</span>No packs or memberships yet.<br>
          <a class="btn lime" href="pricing.html" style="margin-top:14px">See session packs &amp; save up to 20%</a></div>`);
    },
    family(){
      const key="family_"+user.email;
      const fam=store.get(key,[]);
      main.innerHTML=stats()+`<h2>Family members</h2>
        <p class="muted">Add family members so booking for them takes seconds — and session packs can be shared with them.</p>
        ${fam.length?fam.map((f,i)=>`<div class="card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding:16px 20px">
          <span><b>${esc(f.name)}</b> <span class="muted">· ${esc(f.relation)}${f.age?" · age "+esc(f.age):""}</span></span>
          <span><a class="btn lime sm" href="book.html">Book for ${esc(f.name.split(" ")[0])}</a>
          <button class="btn ghost sm" data-delfam="${i}" style="color:var(--red)">Remove</button></span></div>`).join("")
        :`<div class="empty card"><span class="ei">👨‍👩‍👧</span>No family members added yet.</div>`}
        <form id="famForm" class="card" style="margin-top:18px" novalidate>
          <h3 style="margin-top:0">Add a family member</h3>
          <div class="grid c3" style="gap:14px">
            <div class="field"><label for="famName">Name *</label><input class="input" id="famName" placeholder="Full name"></div>
            <div class="field"><label for="famRel">Relation *</label>
              <select class="input" id="famRel"><option>Mother</option><option>Father</option><option>Spouse</option>
              <option>Son</option><option>Daughter</option><option>Brother</option><option>Sister</option><option>Other</option></select></div>
            <div class="field"><label for="famAge">Age</label><input class="input" id="famAge" type="number" min="1" max="110" placeholder="e.g. 62"></div>
          </div>
          <button class="btn lime" type="submit">Add family member</button></form>`;
      $$("[data-delfam]",main).forEach(b=>b.onclick=()=>{
        const f2=store.get(key,[]);f2.splice(+b.dataset.delfam,1);store.set(key,f2);
        toast("Family member removed.");views.family()});
      $("#famForm").onsubmit=e=>{e.preventDefault();clearErrors(e.target);
        const name=$("#famName");
        if(name.value.trim().length<3)return fieldError(name,"Please enter their full name.");
        const f2=store.get(key,[]);
        f2.push({name:name.value.trim(),relation:$("#famRel").value,age:$("#famAge").value});
        store.set(key,f2);toast(name.value.trim().split(" ")[0]+" added to your family 👨‍👩‍👧");views.family()};
    },
    profile(){
      main.innerHTML=stats()+`<h2>My profile</h2>
        <form id="profileForm" class="card" novalidate>
          <div class="grid c2" style="gap:14px">
            <div class="field"><label for="pfName">Full name</label><input class="input" id="pfName" value="${esc(user.name)}"></div>
            <div class="field"><label for="pfPhone">Mobile number</label><input class="input" id="pfPhone" value="${esc(user.phone||"")}"></div>
          </div>
          <div class="field"><label>Email</label><input class="input" value="${esc(user.email)}" disabled>
            <p class="muted small">Email is your login ID and cannot be changed here — call ${CLINIC.phone} if you need help.</p></div>
          <div class="field"><label for="pfGoal">My recovery goal</label>
            <input class="input" id="pfGoal" value="${esc(user.goal||"")}" placeholder="e.g. Walk to the bazaar without knee pain"></div>
          <button class="btn lime" type="submit">Save profile</button>
        </form>
        <div class="card" style="margin-top:18px"><h3 style="margin-top:0">Account</h3>
          <p class="muted">Member since ${new Date(user.joined).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})}.</p>
          <button class="btn ghost" id="logoutBtn">Log out</button></div>`;
      $("#profileForm").onsubmit=e=>{e.preventDefault();clearErrors(e.target);
        const name=$("#pfName"),phone=$("#pfPhone");
        if(name.value.trim().length<3)return fieldError(name,"Please enter your full name.");
        if(phone.value.trim()&&!validPhone(phone.value))return fieldError(phone,"Enter a valid Bangladeshi mobile number.");
        user.name=name.value.trim();user.phone=phone.value.trim();user.goal=$("#pfGoal").value.trim();
        saveUser(user);toast("Profile saved ✓");renderChrome()};
      $("#logoutBtn").onclick=()=>{store.set("session",null);
        toast("Logged out — take care and keep moving! 👋");
        setTimeout(()=>location.href="index.html",700)};
    }
  };
  $$(".side-nav button").forEach(b=>b.onclick=()=>{
    $$(".side-nav button").forEach(x=>x.classList.toggle("active",x===b));
    views[b.dataset.view]()});
  views.appointments();
}
/* ---------------- checkout ---------------- */
function initCheckout(){
  const box=$("#checkoutBox");
  const PROMOS={"MOVEWELL10":{off:.10,label:"10% off"},"FIRSTSTEP":{off:.05,label:"5% off"},
    "FAMILY15":{off:.15,label:"15% off"}};
  let promo=null;
  function draw(){
    const c=cart();
    if(!c.length){box.innerHTML=`<div class="empty card"><span class="ei">🛒</span>
      Your cart is empty.<br><span class="muted">Session packs save you up to 20% on treatment.</span><br>
      <a class="btn lime" href="pricing.html" style="margin-top:16px">See packs &amp; memberships</a></div>`;return}
    const items=c.map(line=>{const p=[...PACKS,...MEMBERSHIPS].find(x=>x.id===line.id);
      return {...p,qty:line.qty}}).filter(i=>i.id);
    const subtotal=items.reduce((a,i)=>a+i.price*i.qty,0);
    const discount=promo?Math.round(subtotal*PROMOS[promo].off):0;
    const user=currentUser();
    box.innerHTML=`<div class="split" style="grid-template-columns:1.5fr 1fr;align-items:start">
      <div class="card"><h2 style="margin-top:0">Your cart</h2>
        ${items.map(i=>`<div class="cart-line">
          <div style="flex:1"><b>${esc(i.name)}</b><br><span class="muted small">${i.sessions?i.sessions+" sessions · "+i.valid:i.period}</span></div>
          <span class="qty"><button data-dec="${i.id}" aria-label="Decrease">−</button><b>${i.qty}</b>
          <button data-inc="${i.id}" aria-label="Increase">+</button></span>
          <b class="price" style="min-width:96px;text-align:right">${money(i.price*i.qty)}</b>
          <button class="btn ghost sm" data-del="${i.id}" style="color:var(--red)">✕</button></div>`).join("")}
        <form id="promoForm" style="display:flex;gap:10px;margin-top:20px">
          <input class="input" id="promoInput" placeholder="Promo code (try MOVEWELL10)" style="flex:1">
          <button class="btn ghost" type="submit">Apply</button></form>
        ${promo?`<div class="alert good">✓ Promo <b>${promo}</b> applied — ${PROMOS[promo].label}.</div>`:""}
      </div>
      <div class="card"><h2 style="margin-top:0">Checkout</h2>
        <div class="summary-box">
          <div class="row"><span class="muted">Subtotal</span><b>${money(subtotal)}</b></div>
          ${discount?`<div class="row"><span class="muted">Promo discount</span><b class="price">−${money(discount)}</b></div>`:""}
          <div class="row total"><span>Total</span><span class="price">${money(subtotal-discount)}</span></div>
        </div>
        <form id="checkoutForm" novalidate style="margin-top:18px">
          <div class="field"><label for="coName">Full name *</label>
            <input class="input" id="coName" value="${user?esc(user.name):""}" placeholder="Your name"></div>
          <div class="field"><label for="coPhone">Mobile number *</label>
            <input class="input" id="coPhone" value="${user?esc(user.phone||""):""}" placeholder="01XXXXXXXXX"></div>
          <div class="field"><label for="coMethod">Payment method</label>
            <select class="input" id="coMethod">
              <option>Pay at clinic (cash / card)</option><option>bKash</option>
              <option>Nagad</option><option>Bank card</option></select></div>
          <button class="btn lime block" type="submit">Place order · ${money(subtotal-discount)}</button>
          <p class="muted small center" style="margin:12px 0 0">Sessions are added to your file at reception.
          Unused pack sessions are refundable — see <a href="policies.html">policies</a>.</p>
        </form></div></div>`;
    $$("[data-inc]",box).forEach(b=>b.onclick=()=>{const c2=cart();
      c2.find(x=>x.id===b.dataset.inc).qty++;setCart(c2);draw()});
    $$("[data-dec]",box).forEach(b=>b.onclick=()=>{let c2=cart();
      const line=c2.find(x=>x.id===b.dataset.dec);line.qty--;
      if(line.qty<1)c2=c2.filter(x=>x.id!==line.id);setCart(c2);draw()});
    $$("[data-del]",box).forEach(b=>b.onclick=()=>{setCart(cart().filter(x=>x.id!==b.dataset.del));
      toast("Removed from cart.");draw()});
    $("#promoForm").onsubmit=e=>{e.preventDefault();
      const code=$("#promoInput").value.trim().toUpperCase();
      if(PROMOS[code]){promo=code;toast("Promo applied: "+PROMOS[code].label+" 🎉")}
      else{promo=null;toast("That promo code isn't valid — try MOVEWELL10.")}
      draw()};
    $("#checkoutForm").onsubmit=e=>{e.preventDefault();clearErrors(e.target);
      const name=$("#coName"),phone=$("#coPhone");
      if(name.value.trim().length<3)return fieldError(name,"Please enter your full name.");
      if(!validPhone(phone.value))return fieldError(phone,"Enter a valid Bangladeshi mobile number.");
      const order={ref:uid("MW-ORD"),items:items.map(i=>({id:i.id,name:i.name,price:i.price,qty:i.qty})),
        subtotal,discount,total:subtotal-discount,promo:promo||"",
        method:$("#coMethod").value,name:name.value.trim(),phone:phone.value.trim(),
        account:user?user.email:"",status:"Confirmed",
        dateLabel:new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})};
      const orders=store.get("orders",[]);orders.unshift(order);store.set("orders",orders);
      setCart([]);promo=null;
      box.innerHTML=`<div class="card center" style="max-width:640px;margin:0 auto;padding:42px 34px">
        <span style="font-size:3.2rem">🎟</span><h2>Order confirmed!</h2>
        <p class="muted">Order reference</p>
        <p style="font:800 1.6rem Sora,sans-serif;letter-spacing:.05em;margin:0">${order.ref}</p>
        <p class="muted" style="margin-top:16px">${order.items.map(i=>esc(i.name)).join(", ")} —
        total <b class="price">${money(order.total)}</b> via ${esc(order.method)}.
        Show this reference at reception and your sessions will be added to your file.
        We will SMS <b>${esc(order.phone)}</b> with the details.</p>
        <div style="display:flex;gap:11px;justify-content:center;flex-wrap:wrap">
          <a class="btn lime" href="book.html">Book your first session</a>
          ${user?`<a class="btn ghost" href="dashboard.html">View in dashboard</a>`
                :`<a class="btn ghost" href="signup.html">Create free account</a>`}</div></div>`;
      toast("Order confirmed 🎉")};
  }
  draw();
}
/* ---------------- contact & faq ---------------- */
function initContact(){
  const form=$("#contactForm");if(!form)return;
  form.onsubmit=e=>{e.preventDefault();clearErrors(form);
    const name=$("#ctName"),phone=$("#ctPhone"),email=$("#ctEmail"),msg=$("#ctMsg");
    if(name.value.trim().length<3)return fieldError(name,"Please tell us your name.");
    if(!validPhone(phone.value))return fieldError(phone,"Enter a valid Bangladeshi mobile number so we can call you back.");
    if(email.value.trim()&&!validEmail(email.value))return fieldError(email,"That email address doesn't look right.");
    if(msg.value.trim().length<10)return fieldError(msg,"Please write a little more so we can help (10+ characters).");
    const msgs=store.get("messages",[]);
    msgs.unshift({name:name.value.trim(),phone:phone.value.trim(),email:email.value.trim(),
      topic:$("#ctTopic").value,message:msg.value.trim(),at:new Date().toISOString()});
    store.set("messages",msgs);form.reset();
    toast("Message sent — we reply within one working day 📩")};
}
function initFaq(){
  const box=$("#faqList");if(!box)return;
  box.innerHTML=FAQS.map((f,i)=>`<details class="faq" ${i===0?"open":""}>
    <summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  const home=$("#homeFaq");
  if(home)home.innerHTML=FAQS.slice(0,4).map(f=>`<details class="faq">
    <summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
}
/* ---------------- router ---------------- */
document.addEventListener("DOMContentLoaded",()=>{
  renderChrome();
  const page=document.body.dataset.page;
  ({home:initHome,services:initServices,service:initService,therapists:initTherapists,
    book:initBook,pricing:initPricing,conditions:initConditions,exercises:initExercises,
    classes:initClasses,reviews:initReviews,login:initLogin,signup:initSignup,
    forgot:initForgot,dashboard:initDashboard,checkout:initCheckout,
    contact:initContact,faq:initFaq,about:bindCounters}[page]||(()=>{}))();
  if(page==="home")initFaq();
});
