import { Member, MemberProfessionGroup, MembershipCategory } from "./types";

/**
 * Compact tuple representing an entry from the SANGAM—2026 booklet PDF:
 * [batchYear, fullName, branch, address, phone, email, job]
 */
type SangamTuple = [number, string, string, string, string, string, string];

function normalizeDepartment(rawBranch: string): string {
  const b = rawBranch.trim().toLowerCase();
  if (!b) return "Engineering";
  if (b.includes("cyber")) return "Cyber Security";
  if (b.includes("computer") || b === "cs" || b === "cse" || b.includes("cs & it")) return "CSE";
  if (b.includes("information") || b === "it") return "IT";
  if (b.includes("inst") || b.includes("eic") || b.includes("ei & c") || b.includes("conrol")) return "EIC";
  if (b.includes("elec") && !b.includes("comm") && !b.includes("ec") && !b.includes("e&c") && !b.includes("e.c")) {
    return "Electrical";
  }
  if (b.includes("comm") || b === "ec" || b === "ece" || b === "e&c" || b === "e.c" || b.includes("elect")) {
    return "ECE";
  }
  if (b.includes("mech") || b.includes("mahanic") || b.includes("meclanic") || b === "me" || b === "m.e") {
    return "Mechanical";
  }
  if (b.includes("civil") || b === "ce" || b === "c.e" || b === "cvill") {
    return "Civil";
  }
  return rawBranch.trim();
}

const KNOWN_CITIES: Array<[RegExp, string, string]> = [
  [/jaipur/i, "Jaipur", "Rajasthan"],
  [/ajmer|madar|kekri|pushkar|beawar/i, "Ajmer", "Rajasthan"],
  [/kota|rawatbhata/i, "Kota", "Rajasthan"],
  [/dausa|bandikui|lalsot|mahwa|mahuwa|sikrai/i, "Dausa", "Rajasthan"],
  [/karauli|karouli|hindaun|sapotra|todabhim|nadoti|gangapur/i, "Karauli", "Rajasthan"],
  [/sawai\s*madhopur|swaimadhopur|bamanwas|malarna/i, "Sawai Madhopur", "Rajasthan"],
  [/alwar|rajgarh|laxmangarh|tijara|behror|kherli/i, "Alwar", "Rajasthan"],
  [/bharatpur|weir|bayana|nadbai|roopwas/i, "Bharatpur", "Rajasthan"],
  [/bundi|nainwan|indergarh|keshoraipatan|k\.?\s*patan/i, "Bundi", "Rajasthan"],
  [/tonk|deoli|uniyara|newai|niwai/i, "Tonk", "Rajasthan"],
  [/dholpur|bari|baseri|sirmathura/i, "Dholpur", "Rajasthan"],
  [/baran|chhabra|mangrol|atru/i, "Baran", "Rajasthan"],
  [/sikar|khandela|neem\s*ka\s*thana|shri\s*madhopur/i, "Sikar", "Rajasthan"],
  [/jhunjhunu|pilani|khetri|mandawa|jhunjhnu/i, "Jhunjhunu", "Rajasthan"],
  [/udaipur/i, "Udaipur", "Rajasthan"],
  [/banswara|baswara/i, "Banswara", "Rajasthan"],
  [/dungarpur|dungerpur|sagwara/i, "Dungarpur", "Rajasthan"],
  [/jhalawar|jhalawad|jhalarapatan/i, "Jhalawar", "Rajasthan"],
  [/bhilwara|jahazpur/i, "Bhilwara", "Rajasthan"],
  [/chittorgarh|chittorgar|chittuagrah/i, "Chittorgarh", "Rajasthan"],
  [/sirohi|aburoad/i, "Sirohi", "Rajasthan"],
  [/jodhpur|phalodi/i, "Jodhpur", "Rajasthan"],
  [/hanumangarh/i, "Hanumangarh", "Rajasthan"],
  [/ganganagar/i, "Sri Ganganagar", "Rajasthan"],
  [/pali/i, "Pali", "Rajasthan"],
  [/didwana|kuchaman/i, "Didwana-Kuchaman", "Rajasthan"],
  [/delhi|new\s*delhi/i, "New Delhi", "Delhi"],
  [/bhopal/i, "Bhopal", "Madhya Pradesh"],
  [/guna|guaa|jabalpur/i, "Guna", "Madhya Pradesh"],
  [/lucknow/i, "Lucknow", "Uttar Pradesh"],
  [/noida|pata/i, "Noida", "Uttar Pradesh"],
  [/ahmedabad|vapi|gujarat|gujrat/i, "Ahmedabad", "Gujarat"],
  [/bangalore|banglor|bengaluru/i, "Bengaluru", "Karnataka"],
  [/mumbai|maharashtra|maharastra/i, "Mumbai", "Maharashtra"],
  [/chennai/i, "Chennai", "Tamil Nadu"],
  [/kolkata/i, "Kolkata", "West Bengal"],
  [/jhajjar|haryana/i, "Jhajjar", "Haryana"],
  [/chandigarh|patiala|punjab|ropar/i, "Chandigarh", "Punjab"],
  [/guwahati/i, "Guwahati", "Assam"],
];

function inferCityState(address: string, job: string): { city: string; state: string } {
  const combined = `${address} ${job}`;
  for (const [pattern, city, state] of KNOWN_CITIES) {
    if (pattern.test(combined)) {
      return { city, state };
    }
  }
  return { city: "Ajmer", state: "Rajasthan" };
}

function inferProfession(
  batch: number,
  job: string
): {
  professionGroup: MemberProfessionGroup;
  occupation: string;
  organization: string;
  designation: string;
} {
  const j = job.trim();
  const jl = j.toLowerCase();
  if (!j) {
    if (batch >= 2022) {
      return {
        professionGroup: "Student",
        occupation: "Engineering Student",
        organization: "GT ECA Meena Welfare & Educational Association",
        designation: `B.Tech Student (Batch ${batch})`,
      };
    }
    return {
      professionGroup: "Engineer",
      occupation: "Engineering Alumni",
      organization: "GT ECA Meena Alumni Network",
      designation: `Alumni (Batch ${batch})`,
    };
  }

  if (jl.includes("founder") || jl.includes("co-founder")) {
    return {
      professionGroup: "Entrepreneur",
      occupation: j,
      organization: j,
      designation: j,
    };
  }
  if (jl.includes("lecturer") || jl.includes("teacher") || jl.includes("tgt") || jl.includes("instructor")) {
    return {
      professionGroup: "Teacher / Professor",
      occupation: j,
      organization: "Education Department",
      designation: j,
    };
  }
  if (
    jl.includes("rly") ||
    jl.includes("railway") ||
    jl.includes("dmrc") ||
    jl.includes("jmrc") ||
    jl.includes("metro") ||
    jl.includes("bsnl") ||
    jl.includes("drdo") ||
    jl.includes("ceeri") ||
    jl.includes("bel") ||
    jl.includes("bhel") ||
    jl.includes("ntpc") ||
    jl.includes("iocl") ||
    jl.includes("hpcl") ||
    jl.includes("bpcl") ||
    jl.includes("gail") ||
    jl.includes("ongc") ||
    jl.includes("eil") ||
    jl.includes("hal") ||
    jl.includes("nfl") ||
    jl.includes("nlc") ||
    jl.includes("sail") ||
    jl.includes("pwd") ||
    jl.includes("cpwd") ||
    jl.includes("phed") ||
    jl.includes("rvunl") ||
    jl.includes("rrvunl") ||
    jl.includes("ruvnl") ||
    jl.includes("avvnl") ||
    jl.includes("ssc") ||
    jl.includes("ies") ||
    jl.includes("irts") ||
    jl.includes("cgda") ||
    jl.includes("nhai") ||
    jl.includes("nic") ||
    jl.includes("imd") ||
    jl.includes("airport") ||
    jl.includes("prasar") ||
    jl.includes("prashar") ||
    jl.includes("akashwani") ||
    jl.includes("aakashvani") ||
    jl.includes("income tax") ||
    jl.includes("custom") ||
    jl.includes("ministry") ||
    jl.includes("defense") ||
    jl.includes("mcd") ||
    jl.includes("coal india") ||
    jl.includes("fci") ||
    jl.includes("dop") ||
    jl.includes("bank") ||
    jl.includes("pnb") ||
    jl.includes("sbi") ||
    jl.includes("lic") ||
    jl.includes("insurance") ||
    jl.includes("jen") ||
    jl.includes("aen") ||
    jl.includes("xen") ||
    jl.includes("jto") ||
    jl.includes("sse") ||
    jl.includes("village development") ||
    jl.includes("informatics assistant")
  ) {
    return {
      professionGroup: "Government Officer",
      occupation: j,
      organization: j,
      designation: j,
    };
  }
  return {
    professionGroup: "Engineer",
    occupation: j,
    organization: j,
    designation: j,
  };
}

const SANGAM_TUPLES: SangamTuple[] = [
  // ALUMNI BATCH 1998
  [1998, "RAJENDRA SINGH MEENA", "ECE", "Aakashvani Bhopal", "9479849878, 7000086595", "Meenarajendra980@gmail.com", "Aakashvani Bhopal"],
  [1998, "DHARAM SINGH MEENA", "ECE", "Chittorgarh, Rajasthan", "9414007530", "", "SDE (BSNL Chittorgarh)"],
  [1998, "AKHELESH MEENA", "ECE", "Sawai Madhopur, Rajasthan", "09868052986", "", "Scientist (DRDO, Delhi)"],
  [1998, "BHARAT LAL MEENA", "ECE", "Sawai Madhopur, Rajasthan", "09413715627", "", "Sr. Technical Officer, CEERI, Pilani (Raj.)"],
  [1998, "AMRIT LAL MEENA", "Mechanical", "Karauli (Raj.)", "09636704994", "", "Regional Manager (National Insurance)"],

  // ALUMNI BATCH 1999
  [1999, "HEMENT MEENA", "ECE", "Anta, Baran, Rajasthan", "9413354884", "", "Engineer (NTPC Anta)"],
  [1999, "HANS RAJ MEENA", "ECE", "Plot No. 130, A.K. Gopalan Nagar, Jaipur", "08003494068, 09166299806", "", "Sr. Sec. Eng. (Guwahati Railway)"],
  [1999, "DIRENDRA MEENA", "ECE", "Rajasthan", "9413395267", "", ""],
  [1999, "Vishram Meena", "Engineering", "Jaipur, Rajasthan", "9967447818", "", ""],
  [1999, "SYODAS MEENA", "Mechanical", "Jhansi", "09794865072", "", "Sec. Eng. (Jhansi Rly.)"],
  [1999, "SATISH MEENA", "Mechanical", "Alwar (Raj.)", "97291531759", "", "Engineer (Mumbai Rly.)"],
  [1999, "RAMPHOL MEENA", "Mechanical", "Chandigarh", "9764808125", "", "Engineer (Chandigarh Rly.)"],
  [1999, "SARDAR SINGH MEENA", "ECE", "Karauli (Raj.)", "09742098859, 9001017822", "", ""],
  [1999, "JAGDISH MEENA", "ECE", "New Delhi", "09480692211", "", "Engineer (DMRC, Delhi)"],
  [1999, "SAMBU DAYAL MEENA", "Mechanical", "Patiala, Punjab", "8427681777", "", "Engg. (Patiala Rly.)"],
  [1999, "BABALU MEENA", "ECE", "New Delhi", "9868135072", "", "Engineer (DMRC)"],

  // ALUMNI BATCH 2000
  [2000, "SHUBASH CHAND MEENA", "Mechanical", "Dausa (Raj.)", "", "", "Engineer (Raipur Rly.)"],
  [2000, "DHARM SINGH MEENA", "ECE", "Karauli (Raj.)", "", "", "JTO (BSNL)"],
  [2000, "ANIL KUMAR", "Mechanical", "Rajasthan", "", "", ""],
  [2000, "RAJENDRA KUMAR MEENA", "Mechanical", "Kota, Rajasthan", "09868663192", "", ""],
  [2000, "DINESH CHAND MEENA", "CSE", "Karauli (Raj.)", "9971177462", "", "Dy. Engineer (BEL)"],
  [2000, "KALPESH MEENA", "IT", "Dausa, Rajasthan", "09971006429", "", "Senior Tech. Lead (Altron)"],
  [2000, "MUKESH KUMAR MEENA", "IT", "Bundi, Rajasthan", "9033911246", "", "IT Officer (PNB)"],
  [2000, "RAJVEER MEENA", "Mechanical", "Dholpur, Rajasthan", "9557229868", "", "CDMS Indian Railway"],
  [2000, "RAMESH MEENA", "CSE", "Jaipur (Raj.)", "", "", ""],
  [2000, "RAJVEER MEENA", "CSE", "Jaipur, Rajasthan", "09711795367", "", "Co-Founder OnlineTyari"],
  [2000, "SATYA NARAYAN MEENA", "Mechanical", "Bundi (Raj.) 323021", "7618855500", "", "Sr. Manager BHEL Noida"],

  // ALUMNI BATCH 2001
  [2001, "DHANNA LAL MEENA", "ECE", "280 Prem Nagar Jagatpura, Jaipur (Late, 2018)", "", "", "IES ADG (IR), MoC, New Delhi"],
  [2001, "JYOTI DABLA", "ECE", "New Delhi", "", "", "Engineer (T.C.S., Bangalore)"],
  [2001, "SITA RAM MEENA", "Mechanical", "Dausa (Raj.)", "08054023491, 9875915571", "", "BHEL"],
  [2001, "PREM RAJ MEENA", "Mechanical", "Vill. Udaipuria, Teh. Uniara, Dist. Tonk", "9413342291", "prem_raj_786@yahoo.co.in", "XEn. KTPS Kota, RRVUNL, Jaipur, Rajasthan"],
  [2001, "HARISH MEENA", "ECE", "Jaipur, Rajasthan", "09214579727", "", "Prasar Bharati"],
  [2001, "MUKESH MEENA", "Mechanical", "Karauli (Raj.)", "", "", "HAL"],
  [2001, "MAHENDRA MEENA", "Mechanical", "Alwar, Rajasthan", "9868045479, 09023846992", "mahendra_010883@rediffmail.com", "PWD"],
  [2001, "DASRATH MEENA", "CSE", "Bharatpur, Rajasthan", "", "Dasrath_er@yahoo.co.in", "JTO"],
  [2001, "MAMTA MEENA", "IT", "Tonk, Rajasthan", "", "", ""],
  [2001, "MAHENDRA KUMAR MEENA", "CSE", "Alwar, Rajasthan", "9414005961", "mahendra_eca@yahoo.co.in", "JTO BSNL"],

  // ALUMNI BATCH 2002
  [2002, "NAMO NARAYAN MEENA", "ECE", "Vill. Sahcoli, Th. Bamanwas, Dist. Sawai Madhopur", "9958597465", "", "BEL"],
  [2002, "VIJAY PRAKASH MEENA", "IT", "VPO Sarwar, Th. Kekri, Dist. Ajmer", "9462568030", "", "ACP (Dy. Director) Dept. of IT & C"],
  [2002, "VIKAS KUMAR MEENA", "Mechanical", "VPO Raghopura, Teh. Bamanwas, Dist. Sawai Madhopur 322211", "9782368790", "", "Junior Engg (Jodhpur)"],
  [2002, "TRIPAT RAM MEENA", "Mechanical", "Vill. Salouna, Tel. Gangapurcity, Dist. Sawai Madhopur", "9460211021", "", "Xen PHED, Rajasthan"],
  [2002, "KANTA GUNAWAT", "CSE", "Plot No. B-42, Mahesh Nagar, 80 Feet Road, Jaipur", "", "", ""],
  [2002, "MADAN PAL MEENA", "Mechanical", "VPO Tisaya, via Siswali, Th. Mangrot, Dist. Baran (Raj.)", "9928273042, 9413348274", "", "AEn (CA) RUVNL CTPP, Chhabra"],
  [2002, "LOKESH KUMAR MEENA", "CSE", "VPO Vill. Parli, Post Tehtarh, The. Rajgarh, Dist. Alwar", "9428214833", "", "J.T.O. Gujarat"],
  [2002, "AJAY KUMAR MEENA", "ECE", "VPO Danalpur, Via Shri Mahabir Ji, Th. Hindaun, Dist. Karauli 322220", "9462293705, 08447581501", "", "DRDO"],
  [2002, "SANT LAL MEENA", "ECE", "Plot No. E-289, Bank Colony, Murlipura Scheme, Jaipur 302013", "9953996864", "santy_eca@yahoo.co.in", "Assistant General Manager, Airports Authority of India, Jaipur Airport"],

  // ALUMNI BATCH 2003
  [2003, "CHETAN SINGH MEENA", "ECE", "Vill. Dhanara, Sirmathura, Dholpur (Raj.)", "08308122484", "Chetan_eca@yahoo.co.in", "Scientist E, DRDO, Delhi"],
  [2003, "MANOJ KUMAR MEENA", "Mechanical", "Vill. Arej, Post Nisura, Via Shri Mahavir Ji, Dist. Karauli", "08127899990", "manoj_kumar_mech@Yahoo.co.in", "Manager (Design), HAL, Lucknow"],
  [2003, "TRILOK CHAND MEENA", "ECE", "VPO Phulera, Distt. Jaipur", "", "Tillu_eca@yahoo.com", ""],
  [2003, "HEMANT BAMANIYA", "ECE", "Dungarpur (Raj.)", "", "hemu_ecaer@yahoo.co.in", "Asst. Manager IDBI Bank"],
  [2003, "SAROJ MEENA", "ECE", "VPO Barnala, Th. Bamanwas, Distt. Sawai Madhopur", "09414281700, 9414973781", "", ""],
  [2003, "MAHESH KUMAR MEENA", "Mechanical", "Q.no. 5/20 Bisalpur Colony, Deoli, Tonk", "9996484234", "Mahesh_030117@yahoo.com", "Manager in NTPC, Jhajjar, Haryana"],
  [2003, "SITA RAM MEENA", "Mechanical", "Vill. Vijay Pur, Post Kustala, Distt. Sawai Madhopur", "9413023636", "sittu_er2007@yahoo.co.in", "RVUNL"],
  [2003, "RAJESH KUMAR MEENA", "Mechanical", "Vill. Jhar, Th. Bassi, Dist. Jaipur", "9529275595, 9214016617", "", "IOCL"],
  [2003, "SURENDRA MEENA", "CSE", "H.no. 3-E-30, Mahaveer Nagar, Kota", "9252270534", "", "Manager (Union Bank of India)"],
  [2003, "KAMLESH KUMAR MEENA", "IT", "Ganesh Nagar, Agra Road, Dausa (Raj.)", "9651629948", "", "Manager (Union Bank)"],

  // ALUMNI BATCH 2004
  [2004, "PUKHRAJ MEENA", "Mechanical", "Village Devalda, Post Kalanpura, Teh. Lalsot, Distt. Dausa", "09555218793, 09785503468", "", ""],
  [2004, "DINESH KUMAR MEENA", "Mechanical", "Vill. Jahira", "09426614952", "", "Superintending Engineer ONGC"],
  [2004, "SHRIPHAL MEENA", "Mechanical", "Village Raneta, Post Narouli Dang, Tehsil Sapotra, Karauli", "8462046532, 7649883671", "", "JWM Jabalpur"],
  [2004, "VEERSINGH MEENA", "Mechanical", "Plot No. 369, Prem Nagar, Malviya Nagar, Jagatpura, Jaipur (Raj.)", "9461844359", "veeru_meena4u@yahoo.co.in", ""],
  [2004, "HARINARAYAN MEENA", "IT", "VPO Gothada, The. Dausa, Distt. Dausa", "09799498249", "hari_ecaer@yahoo.co.in", "NIC"],
  [2004, "MAHAVEER MEENA", "ECE", "H.No. 1070, Mahaveer Nagar 2, Kota", "9602574076", "mahaveer_eca@yahoo.co.in", "DCM"],
  [2004, "SUNITA MEENA", "Mechanical", "Near Rly. Station, Keshav Ganj, Th. Tilwada, Distt. Sirohi (Raj.)", "", "", ""],
  [2004, "SANTOSH KUMAR MEENA", "ECE", "Vill. Bhairubas, Post Kalwari, Th. Kathumar, Distt. Alwar (Raj.)", "9405033356, 9045033356", "", "DRDO"],
  [2004, "Dr. VIJAYLAXMI MEENA", "ECE", "VPO Luhasa, Tehsil Nadbai, Bharatpur", "7976325433", "Vijay_laxmi@yahoo.co.in", ""],

  // ALUMNI BATCH 2005
  [2005, "PARTH DAMOR", "ECE", "Vill. Kanela, Banswara (MBA IIT Bombay)", "9711678506", "", "Marketing Manager"],
  [2005, "CHANDRAPRAKASH MEENA", "Mechanical", "VPO Malbamori, Teh. Mangrol, Distt. Baran", "9413602112, 09015590656", "", "CPWD"],
  [2005, "DHEERAJ MEENA", "ECE", "VPO Gugal, Kota, Dist. Alwar (Raj.)", "9555559351", "", "DMRC"],
  [2005, "VIKRAM KUMAR MEENA", "ECE", "VPO Khirkhira, Post Baloti, Teh. Sapotara, Distt. Sawai Madhopur", "09424449404", "", "TTA (BSNL)"],
  [2005, "SUNIL MEENA", "IT", "D-43, Khetri Nagar, Jhunjhunu", "9929085855, 9980143310", "", "Accenture (Bangalore)"],
  [2005, "PRAHLAD NARAYAN MEENA", "ECE", "MDS University campus, Ajmer", "09033914541", "", "Airport Authority"],
  [2005, "AMIT MEENA", "EIC", "VPO Sankhra, Th. Malarna Dungar, Distt. Sawai Madhopur", "0145-3098880, 07503211769", "", "EIL Delhi"],
  [2005, "SHASHIKANT MEENA", "ECE", "Vill. Biram ka Bass, Post Hanuman Pura, Via Mandawa, Jhunjhunu", "9001017811, 09700150291", "", "Sr. Sec. Engg."],
  [2005, "AVADESH KUMAR MEENA", "Mechanical", "Vill. Abhaneri, Th. Baswa, Distt. Dausa", "08743000678", "", ""],
  [2005, "MAHENDRA SINGH MEENA", "Mechanical", "VPO Barauli, Tehsil Baseri, Distt. Dholpur", "05642-280316, 08882552666", "", "NFL"],
  [2005, "ARUN MEENA", "ECE", "Jagatpura, Jaipur", "008130822211", "arun_meena22@yahoo.co.in", "DMRC"],
  [2005, "YATI RAWAT", "ECE", "New Indian Sr. School, Saraswati Nagar, Sawai Gaitor, Near Malviya Nagar, Jaipur", "", "", ""],
  [2005, "SANGEETA MEENA", "EIC", "78, Mahaveer Nagar Over Bridge, Distt. Sawai Madhopur", "", "", ""],
  [2005, "PRATIK KUMAR BAMNIA", "Mechanical", "Near Rly. Primary School, Block No. 408-A, Rly. Colony, Abu Road, Distt. Sirohi (Raj.)", "", "", ""],
  [2005, "BHAGCHAND MEENA", "ECE", "Vill. Raghopura, Th. Bamanwas, Dist. Sawai Madhopur", "8003585806", "", "SSE/TRS Railway"],

  // ALUMNI BATCH 2006
  [2006, "KAPIL KUMAR SULANIYA", "Electrical", "P.N. 7, Puran Badi, Model Town-C, Malviya Nagar, Jaipur (Raj.)", "07891916791", "kapil.eca@gmail.com", "JEN AVVNL"],
  [2006, "NARENDRA SINGH PELAWAT", "ECE", "VPO Kanchanpura, Post Chandrawali, Distt. Dholpur", "8949330112", "", "Meteorologist, India Meteorological Department Jaipur"],
  [2006, "SANDEEP KUMAR MEENA", "ECE", "Court Road, Police Colony, Q.No. 4, Hanumangarh Jn. (Raj.)", "", "", "BHEL"],
  [2006, "DHARMRAJ MEENA", "Mechanical", "Vill. Lorwara, Bhagwatgarh, Sawai Madhopur (Raj.)", "", "", ""],
  [2006, "MAYANK MEENA", "ECE", "20, Meena Colony, Sawai Madhopur", "09460050692", "", ""],
  [2006, "ASHOK KUMAR MEENA", "CSE", "17, Aykar Nagar, New Sanganer Road, Near RIICO Ind. Area, Mansarovar, Jaipur", "", "Ashok317@gmail.com", ""],
  [2006, "VIJAY KUMAR MEENA", "Electrical", "I.G.N.P Colony, Phalodi, Jodhpur (Raj.)", "9983442442", "", ""],
  [2006, "SAMAY MEENA", "EIC", "Village Thuma, Teh. Sapotra, Distt. Karauli", "9460003985, 9413990186", "samay.eca@gmail.com", ""],
  [2006, "MUKESH KUMAR MEENA", "Mechanical", "Theenwad Chauraha, Karauli (Raj.)", "9460570982", "", "IOCL"],
  [2006, "DEEPAK KUMAR MEENA", "CSE", "10-C-11, Mahaveer Nagar-III, Kota (Raj.)", "8377925107", "", "Air India Ltd."],
  [2006, "SATYENDRA MEENA (Sattu)", "Mechanical", "156/157, Babaji Nagar, Baran (Raj.)", "7976636459, 6360879711", "", "Asst. Manager Canara Bank Kota"],
  [2006, "RAKESH MEENA", "ECE", "Mahua, Dausa (Raj.)", "08802366679", "", "DMRC"],
  [2006, "PAVAN KUMAR MEENA", "Mechanical", "Village Namner, Post Vaya-Sikria, Distt. Dausa", "01427-224248, 9462221900", "pawan.eca@gmail.com", ""],
  [2006, "NARENDRA MEENA", "ECE", "Village Aatarwada, Post Gaderwada, Tehsil Khanpur, Jhalawar", "08882104572", "narendra.meena@gmail.com", ""],
  [2006, "DINESH CHAND MEENA", "EIC", "Type-IV-54/B, Anupratap Colony, Post Bhabhauagar, Rawatbhata, Kota", "", "Dinesh_eic@yahoo.com", ""],
  [2006, "BRIJESH MEENA", "Mechanical", "Vill. Ound, Teh. Mahua, Dausa (Raj.)", "9414477461, 09868363672", "brijesh21shehra@yahoo.co.in", ""],
  [2006, "VIJAY SINGH CHANDAWAT", "ECE", "229/20 In front of Verma Property, Vigyan Nagar, Ajmer", "9983442721", "", "Supervisor Engg. (Rly)"],
  [2006, "SANJAY KUMAR MEENA", "IT", "Vill. Thali, Post Bharni, Tonk (Raj.)", "", "sr.tonk@gmail.com", ""],
  [2006, "BHAGWAN KUMAR MEENA", "ECE", "VPO Kharsai, Distt. Karauli (Raj.)", "", "", "Prasar Bharati"],
  [2006, "YOGESH KUMAR MEENA", "Mechanical", "IV-I, PWD Colony, Vijay Nagar, Ganganagar (Raj.)", "", "", "NLC, Chennai"],
  [2006, "RAHUL KANWAT", "CSE", "107, Shiv Gorex Nagar, Model Town, Malaviya Nagar, Jaipur (Raj.)", "9785761386", "", ""],
  [2006, "SURENDRA SINGH MEENA", "IT", "VPO Rasiyan, Gudhagorgi, Dist. Jhunjhunu (Raj.)", "01594-263012, 9252270534", "", ""],
  [2006, "PANKAJ MEENA", "IT", "Bhilwara, Kota (Raj.)", "", "", ""],
  [2006, "ANAND MEENA", "Mechanical", "Rajasthan", "", "", ""],
  [2006, "BEENA MEENA", "ECE", "36, Prem Nahar, Malviya Nagar, Jaipur", "", "", ""],
  [2006, "REEMA MEENA", "ECE", "Namak ka Katra, Near Surjeet School, Distt. Bharatpur", "", "", ""],
  [2006, "SEEMA KOTHARI", "IT", "H-79, Jhalana Pya, Kaligiri Road, Malviya Nagar, Jaipur (Raj.)", "", "", ""],
  [2006, "GUDDI MEENA", "Mechanical", "VPO Kaimala, Teh. Nadauti, Karauli (Raj.)", "", "", ""],
  [2006, "KHUSHBU MEENA", "ECE", "P-90, Chitrakoot Colony, Jhotwara, Jaipur", "", "", ""],
  [2006, "RAMMURTI MEENA", "EIC", "VPO Sighaniya, Teh. Todabhim, Karauli (Raj.)", "", "", ""],
  [2006, "SONAL MEENA", "CSE", "771/24 A, Near Hanuman Temple, Subash Nagar, Beawar Road, Ajmer", "", "", ""],

  // ALUMNI BATCH 2007
  [2007, "KAVITA MEENA", "ECE", "Duplex No. 33, Rachna Vihar, B.H.E.L. Bhopal", "", "kavitameena@yahoo.com", "Senior Section Engineer"],
  [2007, "NISHA GUNHAWAT", "Mechanical", "405-Takshila Co-op Society, Daman Road, Chala, Vapi, Gujarat", "", "nisha_1824@rediffmail.com", ""],
  [2007, "KHYATI MEENA", "EIC", "D-35, GAIL Vijaypur Phase, Distt. Guna (M.P.)", "", "", ""],
  [2007, "AMIT KUMAR MEENA", "Electrical", "Q.No. 35-C, H.M.T. Township, Beawar Road, Ajmer", "9602056784, 09454809619", "amitmeena.eca@gmail.com", "JEN"],
  [2007, "RAVISHANKAR MEENA", "EIC", "Madhuban Colony, Hindaun City, Karauli (Raj.)", "08502034359", "", ""],
  [2007, "MONIKA MEENA", "CSE", "Udaipur, Rajasthan", "", "", ""],
  [2007, "DHARM RAJ MEENA", "ECE", "30, Ashok Nagar-I, Opp. Rai Nursing Home, Dist. Dausa", "08562070536", "RAJ273328@gmail.com", "Senior Section Engineer, Indian Railways, NWR HQ, Jaipur"],
  [2007, "MAHESH CHAND MEENA", "Electrical", "Aadarsh Nagar, College Road, Gangapur City, Sawai Madhopur", "9414839109, 07463-236683", "maheshmeena29@gmail.com", ""],
  [2007, "AMIT KUMAR MEENA", "Electrical", "Village Nandkhurd, Post Gorda, Tehsil Todabhim, Distt. Karauli", "9462673525, 9887506465", "amit.eca@gmail.com", "JEN, Jaisalmer"],
  [2007, "DINESH KUMAR MEENA", "Electrical", "118, Bal Mandir Colony, Bajaria, Sawai Madhopur (Raj.)", "9460862065, 07462-224870", "", ""],
  [2007, "VINIT MEENA", "EIC", "Saraswati Colony, Dayanagar, Ajmer Road, Beawar", "", "Vinitmeena.eca@gmail.com", "IOCL"],
  [2007, "BRIJRAJ MEENA", "Mechanical", "2-Q-26, Talwandi, Kota (Raj.)", "9460568098", "", "DCM (Kota)"],
  [2007, "PANKAJ MEENA", "ECE", "C-152/2, R.D.S.O. Colony, Manak Nagar, Alambagh, Lucknow", "", "", "TCS"],
  [2007, "GANESH DUTT MEENA", "CSE", "H.No. 202, Rajat Colony, Distt. Bundi", "9929288718, 9785512464", "", ""],
  [2007, "SEETA MEENA", "ECE", "418/1 MS Colony, Pratap Line, Jaipur", "", "", ""],
  [2007, "PRAVEEN KUMAR SEHRA", "Mechanical", "Gram Post Singhia, Tehsil Todabhim, Distt. Karauli", "", "", ""],
  [2007, "MANOJ KUMAR", "ECE", "Q.No. E181 1st-C, Khetri Nagar, Jhunjhunu", "9413569962", "monu.eca@gmail.com", "Prasar Bharati"],
  [2007, "ARUN MEENA", "CSE", "H-16 Housing Board, Jhalawar", "9406717293", "", "Income Tax Officer"],
  [2007, "KAMAL KUMAR MAHUR", "EIC", "Pl.No. 20, Mohan Marg, Kasturba Nagar, Jaipur", "", "", ""],
  [2007, "HEMANT MEENA", "IT", "Village Tekhra, Tehsil Mahuwa, Dausa", "9413270572", "Hemantmen@gmail.com", "Life Insurance Corporation of India"],
  [2007, "HARSH KUMAR MEENA", "ECE", "Village Narsinghpura, Post Livali, Distt. Sawai Madhopur", "7597910083", "", ""],
  [2007, "VIJAY KUMAR MEENA", "ECE", "Village Liwali ki Dhani, Post Liwali, Tehsil Bamanwas, Distt. Sawai Madhopur", "9887509493", "vijay.eca@gmail.com", "RLY."],
  [2007, "HARIOM MEENA", "Mechanical", "Village Salampur, Teh. Mahwa, Dausa", "09911327909, 960274478", "hariom.eca4@gmail.com", ""],
  [2007, "NEERAJ KUMAR MEENA", "Mechanical", "Rly. Colony, Gangapur City, Distt. Karauli", "9887815971", "", ""],
  [2007, "PRAKASH CHAND MEENA", "IT", "Dhankya Railway Station, Jaipur", "8619449321", "", "IT Head Shakti Hormann"],
  [2007, "RAJESH MEENA", "CSE", "Katya Vaii, Bihar Colony, Karauli", "", "", ""],
  [2007, "LOKESH KUMAR MEENA", "IT", "Near of F.C.I Godam, Jaipur Road, Newai, Tonk", "8971924606", "", "IMD (SSC)"],
  [2007, "MANOJ KUMAR MEENA", "ECE", "H.No. 2-F-8, Talwandi, Kota", "09461915115", "Manojmeena_21B@Yahoo.Com", "SBI Junior Asso."],
  [2007, "BABLESH MEENA", "Mechanical", "V.P. Katkar, Tehsil Hindaun, Distt. Karauli (Raj.)", "8996921990, 8696921990", "", "IOCL"],
  [2007, "MUNESH MEENA", "ECE", "B-42, Bal Nagar, Kartarpura, Jaipur", "9887156271, 0141-2501098", "", ""],
  [2007, "MASTRAM MEENA", "ECE", "Village Hanumatpura, Post Datuli, Tehsil Bonli, Dist. Sawai Madhopur", "9887179619, 9001212712, 9779232752", "mastram.eca@gmail.com", "Indian Railways Punjab"],
  [2007, "GAURAV KUMAR MEENA", "Mechanical", "Quat No. 66/III, Sanchar Nagar Colony, Malaviya Nagar, Jaipur", "9460556671", "gkumar4uoil@gmail.com", "Oriental Insurance"],

  // ALUMNI BATCH 2008
  [2008, "ASHISH MEENA", "Electrical", "6-A-45 Mahaveer Nagar Extn., Kota", "0744-2400833, 94113471616", "", ""],
  [2008, "RAMRAJ MEENA", "Mechanical", "Vill. Khaimari, Post Padampura, Teh. Baseri, Dist. Dholpur", "9024288834", "", "Senior Section Engineer (SSE/SC), Railway"],
  [2008, "JINTENDRA MEENA", "EIC", "Vill. Badh, Post Bharko, Teh. Rajgarh, Dist. Alwar", "9799961982", "ecajitu@gmail.com", ""],
  [2008, "DEVENDRA MEENA", "IT", "V/P Bhesda, Teh. Atru, Distt. Baran", "7877987536", "devendra.eca@gmail.com", "Railway"],
  [2008, "RINKU MEENA", "Mechanical", "Vill. Kasoti Khera, Teh. Bari, Dist. Dholpur", "08468962968", "coolrinku.meena@gmail.com", ""],
  [2008, "SATISH CHAND MEENA", "ECE", "Vill. Ulupura, Post Kamalpura, Teh. Weir, Dist. Bharatpur", "8385990929", "satishmeena0001@gmail.com", ""],
  [2008, "DEEPAK MEENA", "ECE", "C-21 Treveni Awas, Bajrang Nagar, Kota", "9782121294", "", "Bank PO Indian Bank Gujarat"],
  [2008, "RAJKUMAR MEENA", "EIC", "B-2nd, 9 Doordarshan Colony, Jaipur", "9928343246", "", ""],
  [2008, "ANKUR MEENA", "CSE", "H.No. 31 Amrit Kalash Colony, Sogariya Road, Kota (M.Tech. IIT Guwahati)", "9772237979", "ankur.meena.ajm@gmail.com", "Dy Manager PNB Bank Kota"],
  [2008, "GAJENDRA SINGH MEENA", "EIC", "Vill. Khohara (Malawadi), Laxaman Nagar, Alwar", "8193085085", "", "Senior Manager in GAIL (India) Ltd., Pata (UP)"],
  [2008, "NEELAM MEENA", "CSE", "Tanji Nagar, Street No. 14, Bhajanganj, Ajmer", "", "", ""],
  [2008, "ASHOK KUMAR MEENA", "Mechanical", "V/P Laban, Th. Indergarh, Distt. Bundi (Raj.)", "9024701878, 07438-214424, 9982014861", "", ""],
  [2008, "RAJAN MEENA", "ECE", "Buchahera Mohalla, Near Bada Mandir, Kotputli", "01662-278383, 9694489424", "meenar41@gmail.com", ""],
  [2008, "ABHAY KUMAR MEENA", "CSE", "Vill. Mandawar, Th. Mahuwa, Dausa", "", "bagdi.abhay3@gmail.com", ""],
  [2008, "AJEET KUMAR MEENA", "Electrical", "Vill. Kathera, Th. Kathumar, Po. Khera Kalanpure, Alwar", "9782246454, 7568658711", "", ""],
  [2008, "DILIP MEENA", "Mechanical", "E-675 Lal Kothi Scheme, Near New Assembly Hall, Jaipur", "9929777959", "", "College Lecturer"],
  [2008, "DHARM VEER MEENA", "Mechanical", "C-23 1st A Khetri Nagar Copper, Jhunjhunu", "8764205687", "", "Bank (Union Bank)"],
  [2008, "SURESH CHAND MEENA", "Mechanical", "V/P Kheelpur Khra, Th. Rajgarh, Alwar", "", "", ""],
  [2008, "RAJKUMAR MEENA", "CSE", "T-23/B Madar Railway Station, Ajmer", "9784003511, 9460881918", "raaj1989@in.com", "LIC"],
  [2008, "VIVEK MEENA", "ECE", "Q.No. 258/M, Railway Colony, Gangapur City, Sawai Madhopur", "7014924139", "", "Akashwani Kota"],
  [2008, "SHAKUNTLA MEENA", "Mechanical", "In front of D-4 Malviya Nagar, Alwar", "", "", ""],
  [2008, "SURENDRA KUMAR MEENA", "IT", "P.No. 63 Nilay Kunj, Jagatpura, Th. Newai, Tonk", "9928034734", "Meenasurendra225@gmail.com", "Ass. Accounts Officer (CAG Gwalior)"],
  [2008, "BHAGCHAND MEENA", "EIC", "Vill. Post Dhigawra, The. Rajgarh, Alwar", "9461390023", "bhagchand15@gmail.com", "Engg. (BSNL, Ahmedabad)"],
  [2008, "AKHILESH MEENA", "ECE", "Vill. Barbadiya, Po. Bhungro, Banswara", "", "", ""],
  [2008, "DINESH MEENA", "EIC", "Vill. Bersuna, Po. Dholkhina, Th. Mahwa, Dausa", "09785979315", "", "IOCL"],
  [2008, "NAND LAL MEENA", "EIC", "Vill. Jaisinhpura, Po. Shayalawas, Dausa", "9462323216, 9782846867", "nandu.ecil@rediffmail.com", "PNB Bank"],
  [2008, "BHARAT MEENA", "IT", "Residential of Pilani, Jhunjhunu", "9462327228", "", ""],
  [2008, "NEELAM MEENA", "ECE", "Vill. Piloda, Teh. Gangapur City, Dist. Sawai Madhopur", "", "", ""],
  [2008, "RAJNI CEHLOT", "ECE", "House No. A-26, Sudamapuri, Agra Road, Jaipur", "", "", ""],
  [2008, "SUMAN MEENA", "IT", "Railway Colony, Q.No. 208, Station Road, Gangapur City, Sawai Madhopur", "", "", ""],

  // ALUMNI BATCH 2009
  [2009, "RAMAVTAR MEENA", "EIC", "V-Kherli, Post Notaj, Th. Kathumar, Dist. Alwar", "09501165538", "", "HPCL"],
  [2009, "BUDDHI PRAKASH MEENA", "Mechanical", "V/P Jhali Ji Ka Barana, Th. K. Patan, Dist. Bundi", "08285153969", "012buddhi@gmail.com", ""],
  [2009, "PANKAJ KUMAR MEENA", "CSE", "A-7 Vishvkarma Nagar-II, Maharani Durgapura, Jaipur", "9214835458", "", "TGT Computer Science, Delhi"],
  [2009, "JAMNA SHANKAR MEENA", "CSE", "Vill. Lakhari Khurdh, P-Songar, The. K. Patan, Dist. Bundi", "", "", "SSC"],
  [2009, "KAMAL KISHOR MEENA", "Mechanical", "46, Ramnagar, Goner Road, Jaipur", "09829566522", "kamal.me10@gmail.com", "FCI"],
  [2009, "NARENDER KUMAR MEENA", "EIC", "V/P Piplrdha ka Bas, Th. Shri Madhopur, Sikar", "9915980820, 9878570848", "", "BPCL"],
  [2009, "VIKASH MEENA", "Mechanical", "Vill. Jharoda, Teh. Bamanwas, Dist. Sawai Madhopur", "8094148141", "", ""],
  [2009, "ANIL KUMAR MEENA", "Mechanical", "V/P Hurala, T-Mahwa, Dist. Dausa", "", "akakmeena92@gmail.com", ""],
  [2009, "KAMLESH MEENA", "ECE", "V/P Chakri, Dist. Sawai Madhopur", "7597138276", "akakmeena92@gmail.com", "BSNL, Maharashtra"],
  [2009, "POORAN SINGH JAREDA", "Electrical", "V/P Mahaswa, Th. Todabhim, Dist. Karauli", "7821089096, 8058658168", "", ""],
  [2009, "BHAGWATI LAL MEENA", "Electrical", "Roadways Bus Stand Ke Pichhe, Satyawati Vihar Colony, Karauli", "8619441624", "", "SSE/SR/HQ/Chennai"],
  [2009, "RAVINDRA KUMAR MEENA", "Mechanical", "Vill. Theakdeen, Post Balupura, T-Rajgarh, Dist. Alwar", "08750581611", "", "SSC JE, CPWD"],
  [2009, "DURGESH MEENA", "ECE", "Nasirabad, T-Jhalarapatan, Dist. Jhalawar", "9660022850", "", "JMRC (JE)"],
  [2009, "SANJAY KUMAR MEENA", "Mechanical", "32, Bansi Pura Colony, Jagatpura, Jaipur (Raj.)", "08377989088", "", ""],
  [2009, "SUMAN MEENA", "CSE", "Jai Chali, Th. Roopwas, Bharatpur", "", "", ""],
  [2009, "JOYTI MEENA", "ECE", "A-75, Malviya Nagar, Alwar", "", "", ""],
  [2009, "SUDHA MEENA", "Mechanical", "B-39 Kaptan Chuttan Lal Meena Colony, Behind Pipe Factory, Alwar", "", "", ""],
  [2009, "SEEMA BHARTI", "EIC", "33, 34 Meena Colony, Imli Wala Phatak, Jaipur", "", "", ""],
  [2009, "NEERAJ MEENA", "CSE", "V-Umarthana, Post Gudhanthawatan, Teh. & Dist. Bundi", "7742294220", "", "Senior Section Engineer"],
  [2009, "MANISH MEENA", "ECE", "Udai Mode Meena Colony, Gangapur City", "08285672423", "", "Bank"],
  [2009, "NITESH KUMAR MEENA", "ECE", "2, Girdhar Enclave, Near UIT Colony, Balita Road, Kunhadi, Kota", "8058942019, 9667763711", "", "Senior Manager PNB"],
  [2009, "NEHA MEENA", "IT", "2050 A, Jonsganj Choraha, Ajmer", "", "", ""],
  [2009, "SUNEETA MEENA", "ECE", "V/P Naharkhohra, Post Denda, Baseri, Dausa", "", "", ""],
  [2009, "SURENDRA MEENA", "EIC", "Meena Colony, Ramganj, Ajmer", "7014982677, 8104622967", "", ""],
  [2009, "CHANDRA PRAKASH MEENA", "IT", "A 25-26 Gulab Vihar, Near Railway Station Dhankya, Jaipur 302041", "9782785202, 8058322142", "", "IT Head Shakti Hormann"],
  [2009, "SHANKAR LAL MEENA", "CSE", "VP Hemlyawala, Vaya-Toonga, Th. Lalsot, Dist. Dausa", "9785147438", "", ""],

  // ALUMNI BATCH 2010
  [2010, "MUKESH KUMAR MEENA", "EIC", "Khanipura, Post Sandersar, Via Kaladera, Jaipur", "9782120512, 9015619093", "mksmeena72@gmail.com", "SSE"],
  [2010, "RAHUL MEENA", "CSE", "Vill. Chainpura, Post Chawandia, Th. Bassi, Jaipur", "9799877763", "", ""],
  [2010, "MANISH KUMAR MEENA", "ECE", "Village Khedi, Post Sahan, Th. Nainwan, Bundi", "9001090121", "1992mkmeena@gmail.com", "SSC (External Affairs)"],
  [2010, "BHARAT KUMAR MEENA", "CSE", "1149/45, Karpal Nagar, Gulab Bari, Ajmer", "8290686604", "bharathot100@gmail.com", "DOP (IPO)"],
  [2010, "SUKHLAL MEENA", "CSE", "Village Sanwar, Post Dehit, Tehsil Talera, Dist. Bundi", "8107440920, 9782881933", "slm.geca25dec@gmail.com", ""],
  [2010, "MUKESH KUMAR MEENA", "Electrical", "V/P Bhagawanpura, Th. Neem Ka Thana, Sikar", "8003489837, 7891837519", "meenamukeshmeena98@gmail.com", "J.E. Railway"],
  [2010, "BIBLU MEENA", "ECE", "Vill. Itawa, The. Piplda, Kota", "7877414832", "", ""],
  [2010, "SANJAY KUMAR MEENA", "ECE", "In front of Meena Dharmshala, Nayabas, Alwar", "", "ss47725@gmail.com", ""],
  [2010, "ASHISH MEENA", "IT", "c/o Ramavatar Meena Advocate, Court Campus, Kekri, Ajmer", "9413689863, 8387801656", "ashishmeenaajmer@gmail.com", ""],
  [2010, "SOMRAJ MEENA", "IT", "V/P Gothra, Dhalpura, Th. Nadoti, Karauli", "8952912602, 9001588207", "meena_somraj@yahoo.co.in", "Senior Accountant"],
  [2010, "DIVYA MEENA", "CSE", "Gyanvihar Colony, Sahapura, Bhilwara", "", "", ""],
  [2010, "PRIYANKA MEENA", "EIC", "70, Bhagirath Nagar, Gopal Pura Bypass, Jaipur", "", "", ""],
  [2010, "RUCHI MEENA", "Mechanical", "D-11, Akashwani Colony, E-Block, Vaishali Nagar, Jaipur", "", "", "Lecturer"],
  [2010, "MOHIT MEENA", "EIC", "Village Kharakhera, Post Palwa, Th. Rajgarh, Alwar", "9461785292", "mohitmeenagecaalwar@gmail.com", "Office Superintendent (Income Tax)"],
  [2010, "LOKESH KUMAR MEENA", "EIC", "Vill. Brahmbad, Dausa", "9468862344", "meena2lokesh@gmail.com", "Dy. Manager, SAIL (Steel Authority of India Ltd.)"],
  [2010, "SWATI MEENA", "ECE", "3-MB-5 Indira Gandhi Nagar, Jagatpura, Jaipur", "", "", ""],
  [2010, "DINESH KUMAR MEENA", "ECE", "Mn. 283, Mahaveer Nagar Ext., Shivpura, Kota", "9785874221", "", ""],
  [2010, "DURGESH MEENA", "IT", "Vill. Duletan Ka Bass, Alwar", "09784542265", "dlsdulet64@gmail.com", "Air Traffic Control (ATC)"],
  [2010, "JITENDRA KUMAR MEENA", "Mechanical", "V/P Bharala, Th. Mahawa, Via Neem ka Thana, Sikar", "7737755724", "", ""],
  [2010, "RAJESH MEENA", "Mechanical", "Adarsh Nagar, Rangpur Road, Kota Junction, Kota", "9461607703", "meena400@gmail.com", ""],
  [2010, "SHARI RAM MEENA", "Mechanical", "Village Biharipur, Post Dabla, Sikar", "7597324253", "", ""],
  [2010, "UMASHANKAR MEENA", "ECE", "Quarter No. 592/t, Railway Colony, Gangapur City, Sawai Madhopur", "9549055314", "", ""],
  [2010, "LUV MEENA", "ECE", "V & P Rampura, T. Rajgarh, Distt. Alwar", "9602673530", "", "Section Engineer Delhi Metro"],
  [2010, "Madhubala Meena", "ECE", "B/H Panchayat Samiti, Ward No. 17, Nainwan, Bundi (Raj.)", "", "meenamadhu527@gmail.com", ""],
  [2010, "NISHA MEENA", "ECE", "Vill. Bijalba, Po. Suwaniya, Nainwan, Bundi (Raj.)", "", "nisha.meena16@gmail.com", ""],
  [2010, "KHUSHBOO BARIYA", "IT", "Community Health Centre Partappur, Banswara", "", "", ""],
  [2010, "REENA MEENA", "ECE", "Near Vaidhy Colony, Gangapur City", "", "", ""],

  // ALUMNI BATCH 2011
  [2011, "MANISHA MEENA", "ECE", "Choudary Colony, Agra Road, Dausa", "", "manishameena006@gmail.com", ""],
  [2011, "PRIYANKA KATARA", "CSE", "Hind Bihar Colony, Maldy Mata, Udaipur", "", "priyankakatara007@gmail.com", ""],
  [2011, "GURU SIMRAN MEENA", "EIC", "Maruti Nagar, Ramganj Mandi, Kota", "", "gurusimranmeena@gmail.com", ""],
  [2011, "ANITA MEENA", "ECE", "Soloda Mod, Gangapur City, Sawai Madhopur", "", "anitameena56@gmail.com", ""],
  [2011, "HARISINGH MEENA", "ECE", "Vill. Raysana, Th. Nadhoti, Dist. Karauli", "7891267217", "harisinghmeena738@gmail.com", ""],
  [2011, "PRASADI LAL MEENA", "Electrical", "Vill. Pipli Patlawas, Post Rahuwas, Th. Lalsot, Dist. Dausa", "08432552682", "prasadilalmeena23@gmail.com", ""],
  [2011, "VANDNA MEENA", "Mechanical", "Jhodabhim, Vill. Mannoj, Dist. Karauli", "", "vandnameena91@gmail.com", ""],
  [2011, "LOCHAN KUMAR MEENA", "ECE", "Near Tambi Bhavan, Vivekanand Colony, Mahwa, Dausa", "9024365116", "luckysingh3355@gmail.com", "Indian Rly."],
  [2011, "RAJKUMAR MEENA", "ECE", "Vill. Mijhoura, Post Bajana, Teh. Sapotra, Dist. Karauli", "9549937680", "rajkumar.meena50@gmail.com", "Auditor in CGDA"],
  [2011, "RAHUL KUMAR MEENA", "ECE", "Vill. Nithari, Post Jatwara, Teh. Laxmangarh, Alwar", "", "rahul.shirra@gmail.com", ""],
  [2011, "DEEPIKA MEENA", "IT", "Vill. Khedli, Teh. Bheduliya, Dist. Baran", "", "", ""],
  [2011, "GAYTRI MEENA", "Civil", "Shivaji Colony, Ward No. 18, Nainwan, Bundi", "", "", ""],
  [2011, "GAURAV MEENA", "EIC", "Udai Mode, Meena Colony, Gangapur City", "8947831610", "grvmeena3@gmail.com", ""],
  [2011, "AVINASH KUMAR MEENA", "IT", "VPO Ruparel, Teh. Asnawar, Dist. Jhalawar", "8290455459", "stupidboyav1994@gmail.com", ""],
  [2011, "RAMESHWAR PRASAD MEENA", "ECE", "Vill. Hariyana, Dhani Berka, Post Khanwas, Dausa", "08947063277", "rameshwarmeena66@gmail.com", ""],
  [2011, "RAKESH MEENA", "ECE", "H.No. 132 Gali No. 4, Sarswati Colony, Roteda Road, Kota Junction, Kota", "9462729745", "rakeshmeenaaa@gmail.com", ""],
  [2011, "AJAY VIKRAM SINGH KATARA", "IT", "Vill. Jhanjharva Kala, The. Bagidora, Dist. Banswara (Raj.)", "8239715480, 9660963388", "ajayvkatara@gmail.com", ""],
  [2011, "Ramdayal Meena", "CSE", "Jahazpur, Bhilwara", "", "", "Computer Instructor Rajasthan Government"],
  [2011, "SURENDRA KUMAR MEENA", "EIC", "V/P Sundalak, Old Civil Line, Baran", "9950539387, 9782800336", "surmeenaeca120293@gmail.com", ""],
  [2011, "SURENDRA MEENA", "EIC", "V/P Bhudaodeet, Th. Deijot, Dist. Kota", "9983077114, 9782478670", "loonumeena@gmail.com", ""],
  [2011, "RAJESH KUMAR MEENA", "Electrical", "Vill. Chainpura, Post Chawandya, Th. Bassi, Dist. Jaipur", "8058845148", "rkbyadwal@gmail.com", ""],
  [2011, "ASHOK MEENA", "IT", "V/P Chharoda, Dist. Sawai Madhopur", "9887471352", "eca.ashok94@gmail.com", "Asst. Section Officer (Ministry of Defense)"],
  [2011, "SANJAY KUMAR MEENA", "Mechanical", "Vill. Ashojai, Post Chatarpura, The. Amer, Dist. Jaipur", "9636624352", "sanjaymeena558@gmail.com", "DMRC"],
  [2011, "ASHISH MEENA", "CSE", "FD-423/4A Salt Lake City, Kolkata", "9636423737", "ashish9636@gmail.com", "BYJU'S (Think and Learn Pvt. Ltd.)"],
  [2011, "MANOJ KUMAR MEENA", "Mechanical", "Vill. Gopipura, Teh. Sapotra, Karauli", "08875184538", "manojkv2010@yahoo.in", "IES (Geological Survey of India)"],
  [2011, "OMPRASAD MEENA", "EIC", "Vill. Motipura, Post Bharton, Th. Sapotra, Dist. Karauli", "", "omprasadmeena08@gmail.com", ""],

  // ALUMNI BATCH 2012
  [2012, "RINKU KUMAR MEENA", "Civil", "Vill. Rajoli, Post Dhawan, Teh. Toda Bheem, Dist. Karauli (Raj.)", "7742908647", "meenarinku16@gmail.com", ""],
  [2012, "MEETHA LAL MEENA", "Civil", "Vill. Agawali, Post Gandrawa, The. Sikrai, Dist. Dausa (Raj.)", "8851092200", "meetha12ce24@gmail.com", "Coal India"],
  [2012, "ASHOK KUMAR MEENA", "Civil", "VPO Parvaini, The. Rajgarh, Dist. Alwar (Raj.)", "8890720194", "", "MCD (Municipal Corporation of Delhi)"],
  [2012, "Yogesh Meena", "ECE", "Bajrang Nagar, Kota", "8503006358", "", "Bank"],
  [2012, "SANDEEP MEENA", "CSE", "VPO Gotoli, The. Tijara, Dist. Alwar", "759786360", "sandeep2651995@Yahoo.com", ""],
  [2012, "KHILADI MEENA", "CSE", "4032 Mithi Kothi Ka Rasta, Surajpole Bazaar, Jaipur (Raj.)", "", "kkmeena84007@gmail.com", ""],
  [2012, "LOKESH MEENA", "ECE", "H.No. 33, Ganesh Nagar, Near Rest House, Karauli", "09413833989", "Dpkmeena1994@gmail.com", "Custom Inspector"],
  [2012, "AGARTA DAMOR", "ECE", "53 Batsal Colony J-Block, Section-14, Udaipur (Raj.)", "", "damoragarta@gmail.com", ""],
  [2012, "BHARTI MEENA", "ECE", "VPO Varana, Teh. Atru, Dist. Baran (Raj.)", "", "bhartimeena240@gmail.com", ""],
  [2012, "HEMANT KUMAR MEENA", "ECE", "Vill. Bagwada, Post Ummedhpura, Teh. Digodh, Kota (Raj.)", "9928749949", "meenahemant4444@gmail.com", ""],
  [2012, "PUSHPENDRA MEENA", "ECE", "Vill. Brahmbad, Post Chandera, Teh. Sikrai, Dist. Dausa (Raj.)", "8955217309, 8058224982", "pushpependra5665@gmail.com", "DRDO"],
  [2012, "BHIM SINGH MEENA", "ECE", "VPO Tiba-basai, Teh. Khetri, Dist. Jhunjhunu (Raj.)", "09460422968", "bhimsingh932@gmail.com", ""],
  [2012, "GAVRAV KUMAR MEENA", "Electrical", "VPO Zeerota, Teh. Sapotra, Dist. Karauli (Raj.)", "7568350454", "gauravkumarmeena6@gmail.com", ""],
  [2012, "TIRTH RAM MEENA", "Electrical", "Devi Gate, Moh. Kamma, Bharatpur (Raj.)", "9799541811, 9782185588", "", ""],
  [2012, "CHHUTTAN LAL MEENA", "EIC", "Vill. Ajabpura, Post Shivsingh, Teh. Sapotra, Dist. Karauli (Raj.)", "9887233045", "", ""],
  [2012, "SATISH CHANDRA MEENA", "EIC", "Vill. Beergaon, Post Dholkhera, Teh. Mahawa, Dist. Dausa (Raj.)", "", "akaleshmeena177601@gmail.com", ""],
  [2012, "SHIVJI RAM MEENA", "EIC", "Vill. Dalwasa, Teh. Deoli, Dist. Tonk (Raj.)", "", "meenashivji1255@gmail.com", ""],
  [2012, "ATUL KUMAR MEENA", "EIC", "VPO Pachel Kalan, Teh. Anta, Dist. Baran (Raj.)", "8952812488", "meenaatul543@gmail.com", ""],
  [2012, "RAVINDRA KUMAR MEENA", "Mechanical", "Vill. Nithari, Post Jatwara, Teh. Laxmangarh, Dist. Alwar (Raj.)", "8385835762", "ravindra1795@gmail.com", ""],
  [2012, "SANTOSH MEENA", "Mechanical", "VPO Meena Baroda, Gangapur City, Dist. Sawai Madhopur (Raj.)", "9667817033", "", ""],
  [2012, "PAWAN MEENA", "Mechanical", "VPO Balithal, Teh. Uniyara, Dist. Tonk (Raj.)", "9461148501", "", ""],
  [2012, "VIKAS KUMAR MEENA", "Mechanical", "Bypass Tiraha Jaipur Road, Gangapur City, Sawai Madhopur (Raj.)", "8504816673", "", ""],
  [2012, "RAKESH MEENA", "Civil", "VPO Basani, Teh. Hindoli, Dist. Bundi (Raj.)", "7768040672", "meenarakesh252@gmail.com", ""],
  [2012, "RAKESH MEENA", "CSE", "Bajrang Nagar, Police Line, Kota (Raj.)", "9784031795", "Rakeshmeena868@gmail.com", ""],
  [2012, "RIDHIMA MEENA", "Mechanical", "VPO Todabhim, Teh. Toda Bheem, Dist. Karauli (Raj.)", "", "", ""],
  [2012, "PRIYANKA MEENA", "Civil", "C-7, Patel Nagar, Deoli, Dist. Tonk", "", "cutepriya1311994@gmail.com", ""],

  // ALUMNI BATCH 2013
  [2013, "ABHISHEK LODHWAL", "Civil", "D-41, Saraswati Nagar, Opp. Sector 6, Malviya Nagar, Dist. Jaipur (Raj.)", "9530409589", "", "Dy. Manager NHAI"],
  [2013, "RISHIRAJ MEENA", "Mechanical", "Vill. Naya Gaon Meena Ka, Dist. Ajmer (Raj.)", "8107515680", "", ""],
  [2013, "MANISHA MEENA", "Civil", "Vill. Dayarampura, Post Jirota, Teh. Sapotra, Dist. Karauli (Raj.)", "", "manishameena210396@gmail.com", ""],
  [2013, "MOHIT KUMAR MEENA", "Mechanical", "Byadwal Bhawan, Sainthal Road, Dist. Dausa (Raj.)", "9694399443", "", ""],
  [2013, "VIJENDRA MEENA", "Civil", "Vill. Dayarampura, Post Jirota, Teh. Sapotra, Dist. Karauli (Raj.)", "8561999797", "", ""],
  [2013, "SHUBHAM MEENA", "ECE", "Chuli Gate, No-2 School Ke Pass, Gangapur City, Sawai Madhopur (Raj.)", "9694492419", "", ""],
  [2013, "VINITA MEENA", "ECE", "Shiv Colony, Near Collectary, Karauli (Raj.)", "", "vinita.meena1997@gmail.com", ""],
  [2013, "PRIYANKA MEENA", "ECE", "Old Railway Colony, Q.No. 910 A, Kota Jn", "", "mestac560@gmail.com", ""],
  [2013, "NITIN MEENA", "EIC", "Front of Bhind House, NFL Road, Bheukedi, Ruthiyai, Dist. Guna (M.P.)", "08852932770", "nitinmeena333@gmail.com", ""],
  [2013, "NEERAJ KUMAR MEENA", "Electrical", "Vill. Kherly Narayan Singh, Po. Pakhar, The. Mahawa, Dist. Dausa (Raj.)", "7733837940", "nkmeena410@gmail.com", ""],
  [2013, "SUMIT MEENA", "Mechanical", "Vill. Teeba Barai, Teh. Khetri, Dist. Jhunjhunu (Raj.)", "7740816498", "", ""],
  [2013, "TWINKAL VARHAT", "ECE", "Vill. Mewara-Manipur, Teh. Bichiwara, Dist. Dungarpur (Raj.)", "", "twinkalvarhat@gmail.com", ""],
  [2013, "ARVIND MEENA", "Electrical", "1-B-3 Jawahar Nagar Housing Board, Matunda Road, Bundi (Raj.)", "8875642240", "arvindmeena1894@gmail.com", ""],
  [2013, "KESHAV KUMAR MEENA", "Mechanical", "Vill. Naharkhahra, Po. Denda Vasedi, The. Sikrai, Dausa (Raj.)", "9414526427", "keshav.sihara.333@gmail.com", ""],
  [2013, "GAURI SHANKAR MEENA", "EIC", "Q.No. 279 Type 2, GC2, CRPF, Foysagar Road, Ajmer", "8504040607", "", ""],
  [2013, "ARVIND MEENA", "IT", "Kekri, Ajmer", "8559909819", "", ""],
  [2013, "SAURABH JEPH", "Civil", "Plot No. 65, Bhairav Nagar, Jhotwara, Dist. Jaipur (Raj.)", "9929703023", "jephhardyrocks111@gmail.com", ""],
  [2013, "RAHUL MEENA", "CSE", "B 35 Suman Vihar, Kunhari, Kota", "8696630846", "rahul.bakayala1@gmail.com", ""],
  [2013, "Bhagwan Sahay Meena", "ECE", "VP Muwana, Teh. Nawa, Dist. Didwana & Kuchaman City", "", "", "Railway Rajkot S&T"],

  // ALUMNI BATCH 2014
  [2014, "RAJENDRA MEENA", "Electrical", "Vill. Dei, Tehsil Nainwan, Dist. Bundi", "8890419921", "kr.raju00786@gmail.com", ""],
  [2014, "DEEPAK MEENA", "Mechanical", "Saraswati Colony, Street No. 6, Roteda Road, Kota", "09001899930", "deepakmeena2206@gmail.com", ""],
  [2014, "DEEPESH MEENA", "CSE", "1-c-9, Mahaveer Nagar 3rd, Kota (Raj.)", "7014404052", "swayum@gmail.com", "Station Master in Southern Railway"],
  [2014, "VISHARAM MEENA", "Electrical", "Vill. Shreeramgopal, Post Neemla, Tehsil Jamwaramgarh, Dist. Jaipur", "8890892945", "Vishrammeena2911@gmail.com", ""],
  [2014, "LOVE MEENA", "Mechanical", "Ghosrana, Alwar", "9784724969", "lovemeena06@gmail.com", "Junior Engineer (Military Engineering Services)"],
  [2014, "KHUSHIRAM MEENA", "Mechanical", "Vill. Racholi, Post Bhuleri, Tehsil Rajgarh, Alwar", "8769090203", "", "Junior Engineer (RVUNL)"],
  [2014, "NAHAR SINGH MEENA", "Civil", "Vill. Agawali, Tehsil Sikrai, Dist. Dausa", "9001258597", "naharmeena765@gmail.com", ""],
  [2014, "RAGANI MEENA", "Mechanical", "Ajmer, Rajasthan", "", "", ""],
  [2014, "ARCAHNA MEENA", "Mechanical", "Ajmer, Rajasthan", "", "", ""],
  [2014, "JASWANT MEENA", "Mechanical", "BM-132 Zinc Nagar, Kpen Road, Chittorgarh", "8740992497", "jaswantroat@gmail.com", ""],
  [2014, "BAHARAT MEENA", "Civil", "Vill. Bhureliya, Po. Ratawad, The. Baran (Raj.)", "7742121262", "Bharatmeena0106@gmail.com", ""],
  [2014, "LEELU RAM MEENA", "ECE", "Vill. Nayan, Dist. Jaipur", "8209498094", "leelumeena96@gmail.com", ""],
  [2014, "JITENDRA MEENA", "Mechanical", "Karauli, Rajasthan", "9667403341", "", ""],
  [2014, "RAHUL MEENA", "ECE", "Alwar, Rajasthan", "7615872729", "", ""],
  [2014, "DEEPAK GARASIYA", "ECE", "Banswara, Rajasthan", "8619676868", "", ""],
  [2014, "HIMANSHU MEENA", "ECE", "Vill. Ghanewa, Tehsil Ghari, Dist. Banswara", "9462941366", "tabiyarhimanshu78@gmail.com", ""],
  [2014, "GOVIND MEENA", "EIC", "Dholpur, Rajasthan", "8104227632", "", ""],
  [2014, "VIKRAM MEENA", "ECE", "Bhimganj, Pech ki Baawri, Dist. Bundi", "9549956178", "Meena6178@gmail.com", ""],
  [2014, "BUDDIPRAKASH MEENA", "Mechanical", "Meena Colony, Sawai Madhopur", "7877763326", "", ""],
  [2014, "BHUPENDRA MEENA", "Civil", "B-221, Shiv Officer Colony, Jagatpura, Jaipur", "8949352113", "", ""],

  // ALUMNI BATCH 2015
  [2015, "HEMENT MEENA", "EIC", "C-9 Meena Colony, Alwar", "9462855449, 0144-2338484", "Hemantbesar97@gmail.com", ""],
  [2015, "NAVAL MEENA", "Civil", "Street No. 7 Saraswati Colony, Rangpur Road, Kota", "7690996745, 8209431846", "naval3260@gmail.com", ""],
  [2015, "KARAN MEENA", "EIC", "Kekri, Ajmer", "9001008233", "karanmeena965@gmail.com", ""],
  [2015, "PALLAV MEENA", "CSE", "Gurunanak Colony, Sindhi Colony, Bagar Lanka Gate Road, Bundi", "9983341834, 7240064171", "P.Pratihar@yahoo.com", ""],
  [2015, "DEVENDRA MEENA", "Electrical", "Village Koondla, Alwar", "9462666980, 6378490254", "", ""],
  [2015, "MANOJ MEENA", "ECE", "12 Mile Tonk Road, Choki Dhani Ke Piche, Sanganer, Jaipur", "08952013189", "AXE.manoj1568@gmail.com", ""],
  [2015, "ASHISH MEENA", "Electrical", "Vill. Khirakhidi, Post Manderu, The. Todabhim, Dist. Karauli", "7891330251", "asheeshmeena15@gmail.com", ""],
  [2015, "DHARMENDRA MEENA", "CSE", "Jaipur, Rajasthan", "9784992829", "", ""],
  [2015, "KANWAR PAL MEENA", "Mechanical", "643 Eklavya Colony, Udaipur", "9521638709, 8947960435", "aarmnmeena@gmail.com", ""],
  [2015, "MOJEERAM MEENA", "Mechanical", "Vill. Kolukheda, Tehsil Piploda, Dist. Kota", "8504899596, 8619181628, 9799349140", "meenamojeeram@gmail.com", ""],
  [2015, "VIRENDRA MEENA", "EIC", "Machis Factory Road, Near New Kavita School, Dist. Kota", "7300108505", "Virendra@6m@gmail.com", "IRTS"],
  [2015, "MANEESH MEENA", "Mechanical", "Vill. Ghodasar, Tehsil Semari, Dist. Udaipur", "9587785660", "Aharimaneesh@gmail.com", ""],
  [2015, "BIHAREELAL MEENA", "Mechanical", "Vill. Kankari, Post Naksoda, Tehsil Bari, Dholpur", "8104777950", "Blmeena77@gmail.com", ""],
  [2015, "SOHAN MEENA", "Mechanical", "Vill. Nangal Pahari, The. Todabhim, Dist. Karauli", "9166930361", "10081998.Sonu@gmail.com", ""],
  [2015, "ANKIT MEENA", "ECE", "Jaipur, Rajasthan", "8386981477", "", ""],
  [2015, "YASH MEENA", "Electrical", "190/J-Block, Bajrang Nagar, Sector-14, Udaipur, Rajasthan", "8739858530", "damoryash4568@gmail.com", ""],
  [2015, "ARIYANTI MEENA", "ECE", "Gangapur City, Rajasthan", "", "", ""],
  [2015, "SHUBHAM MEENA", "ECE", "Vill. Hulra, Tehsil Mahuwa, Dist. Dausa", "7891757352", "shubhamkhoker3@gmail.com", ""],
  [2015, "MAYANK MEENA", "Mechanical", "Dausa, Rajasthan", "", "", ""],
  [2015, "SAPNA MEENA", "Civil", "Dausa, Rajasthan", "", "", ""],
  [2015, "MANISHA MEENA", "Civil", "Karauli, Rajasthan", "", "", ""],

  // ALUMNI BATCH 2016
  [2016, "ARVIND MEENA", "Electrical", "Village Mahuwa, Tehsil Mangrol, District Baran Pin-325215", "9672903942, 9660485033", "ArvindKumar.meena2@gmail.com", ""],
  [2016, "JITESH MEENA", "Civil", "Khandu Colony, Banswara", "9116754759", "", ""],
  [2016, "BHUVNESH MEENA", "EIC", "Karauli, Rajasthan", "8094394439", "", "Village Development Officer"],
  [2016, "DEEPESH MEENA", "Civil", "29, Shiv Vihar Meenawala, Jaipur", "7690807401", "", ""],
  [2016, "TANISHK MEENA", "Civil", "Dausa, Rajasthan", "7062221111", "Tjarwal99@gmail.com", ""],
  [2016, "GURUVACHAN MEENA", "ECE", "Vill. Kherli, Post Bilota, Th. Uniara, Dist. Tonk", "9982825744, 7014602212", "meenaguruvachan@gmail.com", "Informatics Assistant"],
  [2016, "YASHWANT MEENA", "Electrical", "Jhalawar Road, Baran", "8290327232", "Yashwantmeena18@gmail.com", ""],
  [2016, "AKASH MEENA", "Civil", "Jaipur, Rajasthan", "9530102770", "", ""],
  [2016, "SACHIN MEENA", "ECE", "Bharatpur, Rajasthan", "9001116941", "sachinjorval6941@gmail.com", ""],
  [2016, "TUSHAR MEENA", "Mechanical", "Malviya Nagar, Alwar", "9414358962", "tusharmeena4221@Gmail.Com", "Junior Engineer (Southern Railway)"],
  [2016, "VIKRAM MEENA", "Mechanical", "Jagatpura, Jaipur", "7728029102", "vikram03markiv@gmail.com", ""],
  [2016, "VIPUL MEENA", "Electrical", "Vill. Palthur, Dist. Dungarpur", "7425947048", "vipulnanoma@gmail.com", ""],
  [2016, "SANJAY MEENA", "Electrical", "Banswara, Rajasthan", "9587834425", "", ""],
  [2016, "MADHURI MEENA", "Mechanical", "Alwar, Rajasthan", "", "", ""],

  // ALUMNI BATCH 2017
  [2017, "GANESH MEENA", "Civil", "Vill. Dabra, Karauli", "9079253477", "ganeshmeeena77072@gmail.com", ""],
  [2017, "MANSINGH MEENA", "EIC", "Vill. Malakhera, Dist. Alwar", "9782932306", "maansinghmeena2001@gmail.com", "ONGC - Assistant Executive Engineer"],
  [2017, "DESHRAJ MEENA", "Mechanical", "Teh. Reni, Dist. Alwar", "7733862383", "meenadeshraj761@gmail.com", ""],
  [2017, "MUKUL MEENA", "Electrical", "Teh. Mandawar, Dist. Dausa", "8619928718", "Mukulmeena82@gmail.com", ""],
  [2017, "AKSHAY KUMAR MEENA", "Mechanical", "Vill. Shriram Gopalpura, Jaipur", "9413810817", "akshaymeena817@gmail.com", ""],
  [2017, "RAJESH MEENA", "Mechanical", "Vill. Deoli, Dist. Dausa", "7734876704", "meenarajesh9818@gmail.com", ""],
  [2017, "HARISH MEENA", "Mechanical", "Vill. Kandoli, Dist. Alwar", "9602695859", "harishkumarghusinga2@gmail.com", ""],
  [2017, "ASHOK MEENA", "Electrical", "VPO Raisena, Karauli", "8696990523", "ashok456161@gmail.com", ""],
  [2017, "ABHISHEK MEENA", "Electrical", "A-1, Shriganesh Vihar, Jaipur", "9983345362", "abhishekmothiya2017@gmail.com", ""],
  [2017, "YOGESH MEENA", "Civil", "Somnath Nagar, Dausa", "8561948326", "yogeshmeena050@gmail.com", ""],
  [2017, "HARIOM MEENA", "Civil", "524 A-Block, Panchsheel Nagar, Ajmer", "9413779598", "hariombirbal@gmail.com", ""],
  [2017, "HANSHRAJ MEENA", "CSE", "Rajasthan", "7690860162", "", ""],
  [2017, "NITESH MEENA", "ECE", "Rajasthan", "7340337016", "", ""],
  [2017, "Pushkar Raj Meeena", "ECE", "1/B 54, Senthi, Segwa Housing Board", "9982369798", "", ""],
  [2017, "Nandram Meena", "ECE", "Village Madawara, The. Uniaya, Distt. Tonk", "988753991", "", ""],
  [2017, "AVANTIKA MEENA", "EIC", "Jaipur, Rajasthan", "", "", ""],
  [2017, "KALPNA MEENA", "ECE", "Baran, Rajasthan", "", "", ""],
  [2017, "PRIYANKA MEENA", "Electrical", "Rajasthan", "", "", ""],
  [2017, "MEGHA MEENA", "Mechanical", "Dist. Dausa, Rajasthan", "", "", ""],
  [2017, "Somya Meena", "Civil", "Rajasthan", "", "", ""],

  // ALUMNI BATCH 2018
  [2018, "VIKASH MEENA", "Mechanical", "Jaipur, Rajasthan", "9982249359", "vikashmeena70081@gmail.com", ""],
  [2018, "PRTAP KUMAR MEENA", "Civil", "Sawai Madhopur, Rajasthan", "9636030370", "pratafkumarsattaver@gmail.com", ""],
  [2018, "DEVESH MEENA", "Civil", "Karauli, Rajasthan", "8094425098", "deveshmeena1991@gmail.com", ""],
  [2018, "RAKESH KUMAR MEENA", "Electrical", "Tonk, Rajasthan", "", "kgangli2002@gmail.com", ""],
  [2018, "NITISH MEENA", "Mechanical", "Khandela, Sikar", "9413393928", "nitishmeena1760@gmail.com", ""],
  [2018, "AVANTKESH MEENA", "Mechanical", "Sawai Madhopur, Rajasthan", "9358048645", "", ""],
  [2018, "ANUJ MEENA", "Civil", "Padla, Karauli", "6377450434", "anujmeena5213@gmail.com", ""],
  [2018, "PIYUSH MEENA", "Civil", "Maslapur, Karauli", "7908118060", "piyushkayta786@gmail.com", ""],
  [2018, "PRASHANT MEENA", "Electrical", "Laxminagar, Alwar", "", "", ""],
  [2018, "HEMANT MEENA", "Mechanical", "Jaipur, Rajasthan", "772683919", "hemantkumar1999meena@gmail.com", ""],
  [2018, "TARACHAND MEENA", "Electrical", "Dausa, Rajasthan", "7240180488", "tarachandmeena68803@gmail.com", "Operations Officer IOCL"],
  [2018, "PRADEEP KUMAR MEENA", "ECE", "Dausa, Rajasthan", "9481433645", "07kumarpradeep@gmail.com", ""],
  [2018, "AJAY KUMAR MEENA", "ECE", "Mangrol, Baran", "9587730401", "", ""],
  [2018, "ADITYA MEENA", "ECE", "Jaipur, Rajasthan", "6378721110", "adityaharwal120@gmail.com", ""],
  [2018, "LAVKESH MEENA", "Civil", "Sawai Madhopur, Rajasthan", "9558947848", "", ""],
  [2018, "ROHITASH MEENA", "Civil", "VPO Kamalpura, Todabhim", "8502936392", "", ""],
  [2018, "Gourav Meena", "Electrical", "Toda Bhim, Karauli", "9414330078", "", ""],
  [2018, "SATISH MEENA", "Mechanical", "Wagerpur, Sawai Madhopur", "9057096954", "satishmeena5522@gmail.com", ""],
  [2018, "ASHISH MEENA", "Mechanical", "Karauli, Rajasthan", "9660152918", "", ""],
  [2018, "DILKUSH MEENA", "Civil", "Sawai Madhopur, Rajasthan", "7690054108", "", ""],
  [2018, "NITIN MEENA", "Electrical", "Sawai Madhopur, Rajasthan", "7023710987", "", ""],
  [2018, "Sharawn Meena", "Civil", "Pali, Rajasthan", "9001495196", "", ""],

  // ALUMNI BATCH 2019
  [2019, "Himanshu Meena", "Electrical", "Housing Board, Dausa", "8955429187", "", ""],
  [2019, "Lokesh kumar Meena", "Electrical", "Dausa, Rajasthan", "8824543850", "", ""],
  [2019, "Rishab Meena", "Electrical", "Sant Nagar, Ashirwad Cross Road Flat No. 9, Delhi", "9602348832", "", ""],
  [2019, "Koushal Meena", "CSE", "Village Meeno ka Kanthriya, Chittorgarh", "7734026564", "", ""],
  [2019, "Bhavesh Meena", "Mechanical", "Village Dhanpur, Distt. Banswara", "9660630390", "", ""],
  [2019, "Munseh Meena", "Civil", "Village Mohammed Garh, Tehsil Uniyara, Tonk", "9672257902", "", ""],
  [2019, "Lalit Meena", "Civil", "Village Sewala, Teh. Bayana, Distt. Bharatpur", "9352518378", "", ""],
  [2019, "Gaurav Meena", "Civil", "Village Ringaspur, Distt. Karauli", "7734067125", "", ""],
  [2019, "Abhishek Meena", "Electrical", "Village Bhusawar, Distt. Bharatpur", "9887150593", "", ""],
  [2019, "Golu Meena", "Mechanical", "Village Khat Kalan, Distt. Sawai Madhopur", "8302027269", "", ""],
  [2019, "Ajay Meena", "Civil", "Village Ishrota, Distt. Alwar", "7665001722", "", ""],
  [2019, "Kishor Meena", "Mechanical", "1535/c Railway Colony, Ajmer", "7891110201", "", ""],

  // ALUMNI BATCH 2020
  [2020, "AKASH KUMAR MEENA", "Civil", "VPO Mandawara, Dist. Tonk", "9414690223", "akashmeena9694@gmail.com", ""],
  [2020, "LOVE MEENA", "Civil", "Patti Kalan, Bamanwas, Rajasthan", "7891662316", "lovemeena322211@gmail.com", ""],
  [2020, "ABHISHEK MEENA", "Mechanical", "H.No. 7/8 Vinayak Nagar, Madar, Ajmer", "8955753034", "sonuabhimeena264@gmail.com", ""],
  [2020, "Ashish Meena", "Mechanical", "Village Nonpura, Post Papad, Via Kanota, Tehsil Jamwaramgarh", "9521895643", "ashishmeena746@gmail.com", ""],
  [2020, "VIVEK MEENA", "Civil", "Village Post Rajaur, Karauli", "8696710858", "vivekmeena92karauli@gmail.com", ""],
  [2020, "PRAVEEN KUMAR MEENA", "Civil", "37 Shiv Colony, Tonk Road, Kherda, Sawai Madhopur", "9460221428", "praveenmeena9413@gmail.com", ""],
  [2020, "Vaibhav Meena", "Civil", "Bas Suila, Post Para, Tehsil Reni, Alwar, Rajasthan", "9414448144", "vaibhavmeena8144@gmail.com", ""],
  [2020, "Nagendra Meena", "Civil", "Karauli, Tehsil Todabhim", "9521385911", "nagendrameena80@gmail.com", ""],
  [2020, "SACHIN KUMAR MEENA", "Civil", "Village Post Samleti, Tehsil Mahwa, District Dausa 321608", "8949479134", "sachinmonika2002@gmail.com", ""],
  [2020, "Kuldeep Meena", "Electrical", "40, Onkarnath Nagar, Madar, Ajmer", "8824039704", "km607435@gmail.com", "Junior Engineer at Western Railway (HQ), Mumbai"],
  [2020, "Deepak Meena", "CSE", "Kali Pahari Charanwas, Jaipur", "+919414554439", "deepakkmeena7610@gmail.com", "Senior Software Engineer at Ministry of Education (Former Young Professional IIT Ropar)"],
  [2020, "Tarun Meena", "Electrical", "D-6/406 Chitrakoot, Jaipur", "8302424726", "meenatarun462@gmail.com", ""],
  [2020, "PANKAJ MEENA", "Civil", "Vinayak Nagar, Madar, Ajmer", "8955189648", "msinghpankaj02@gmail.com", ""],
  [2020, "Anjali Meena", "Civil", "Bamanwas, Gangapur City", "", "meenaanjali262@gmail.com", ""],
  [2020, "Rahul Kumar Meena", "Civil", "Bamanwas, Gangapur City", "7300445992", "", ""],
  [2020, "MANISHA MEENA", "Civil", "Alwar, Rajasthan", "", "manishajha@gmail.com", ""],
  [2020, "Rajkumar Balot", "CSE", "L-261, Railway Colony, Bandikui 303313", "9785840425", "rajkumarbalot228@gmail.com", ""],
  [2020, "AJAY MEENA", "ECE", "Bharatpur, Rajasthan", "7878037880", "", ""],
  [2020, "Anisha Meena", "Civil", "Dausa, Rajasthan", "", "", ""],
  [2020, "Poonam Meena", "Civil", "Vill. Surer, Dist. Dausa", "", "", ""],

  // BATCH 2021
  [2021, "Dilkhush Meena", "Civil", "Bamanvas, Sawai Madhopur", "9460889814", "medilkhush60@gmail.com", ""],
  [2021, "Lovekhush Meena", "Civil", "Bamanvas, Sawai Madhopur", "8058573876", "", ""],
  [2021, "Aman Tatu", "Civil", "J28 Archana Villa, Gandhi Nagar, Naka Madar", "8949218357", "amantatubittu@gmail.com", ""],
  [2021, "Dharam Raj Meena", "Civil", "Nayla, Jaipur", "9352481718", "dharmraj803324@gmail.com", ""],
  [2021, "AADITYA MEENA", "Civil", "H.No. 11 Prem Nagar-2nd, Near LIC Office, Dausa 303303, Rajasthan", "8209771717", "meenaaaditya123@gmail.com", ""],
  [2021, "Krishna Kumar Meena", "Civil", "Uniara, Tonk, Rajasthan", "9983905542", "meenakrishna9636@gmail.com", ""],
  [2021, "Neeraj Meena", "Civil", "Kota, Rajasthan", "9588277642", "", ""],
  [2021, "Kavita Meena", "Civil", "Dausa, Rajasthan", "", "", ""],
  [2021, "SHUBHAM MEENA", "Civil", "Sikrai, Dausa", "8955908738", "shubhambaddawat@gmail.com", ""],
  [2021, "BHAVNA MEENA", "Civil", "Alwar, Rajasthan", "", "", ""],
  [2021, "Jitendra Meena", "Civil", "127A, Ganesh Nagar 6A, Nadi Ka Phatak, Jaipur", "6378884889", "meenajitendra0002@gmail.com", ""],
  [2021, "Priyanshu Mehar", "Civil", "Toda Bheem, Karauli", "7742977964", "", ""],
  [2021, "Amit Meena", "Electrical", "Jaipur, Rajasthan", "9610774095", "", ""],
  [2021, "Rahul Meena", "Electrical", "Jaipur, Rajasthan", "8949276641", "", ""],

  // BATCH 2022
  [2022, "Ayush Meena", "Civil", "Dausa, Rajasthan", "9587404953", "ayushmeena0705@gmail.com", ""],
  [2022, "Lekhraj Meena", "Civil", "Vill. Bheemganj, Post Khatkar, Teh. & Distt. Bundi", "7413055363", "", ""],
  [2022, "Ram Lakhan Meena", "Cyber Security", "Jaipur Jamwaramgarh", "8000691471", "", ""],
  [2022, "Piyush Mehar", "Mechanical", "Malviya Nagar, Alwar, Rajasthan", "9024092271", "piyushmehar54321@gmail.com", ""],
  [2022, "Sonu Meena", "Mechanical", "Bamanwas, Gangapur City, Sawai Madhopur", "8955908738", "", ""],
  [2022, "Kunj Bihari Meena", "Civil", "Bharat Khera, Dist. Bhilwara", "9680023590", "kunjmeena66@gmail.com", ""],
  [2022, "Akshita Meena", "CSE", "D-144, Railway Colony, Jaipur", "", "akshitameena000134@gmail.com", ""],
  [2022, "Himanshu Jarwal", "Civil", "Dhigariya Kapoor, Dausa, Rajasthan", "9461008923", "himanshu2004jarwal@gmail.com", ""],
  [2022, "Priyanka Meena", "CSE", "Uniara, Tonk", "", "", ""],
  [2022, "Himanshu Meena", "Civil", "Suroth, Hindaun, Karauli", "8949842849", "himanshumeenakantya@gmail.com", ""],
  [2022, "Chetna Meena", "Civil", "Gram Raghunathpura, Post Kanota, Teh. Bassi, Kanota, Jaipur", "", "", ""],

  // BATCH 2023
  [2023, "Ghanshyam Meena", "Civil", "Dausa, Rajasthan", "9414670360", "gshyammeena02@gmail.com", ""],
  [2023, "Rachit Meena", "Civil", "Karauli, Rajasthan", "7374961054", "", ""],
  [2023, "Aryan Chanda", "CSE", "Lalsot, Dausa", "9414148634", "chandraaryan2004@gmail.com", ""],
  [2023, "Vikram Meena", "Civil", "Gandhinagar, Ajmer", "9461008923", "himanshu2004jarwal@gmail.com", ""],
  [2023, "Rajveer Meena", "Mechanical", "Jaipur, Rajasthan", "8824092297", "", ""],
  [2023, "Prateek Meena", "Electrical", "Dholpur, Rajasthan", "9116452200", "chintumeena5142@gmail.com", ""],
  [2023, "Nitish Meena", "Cyber Security", "Dudu, Rajasthan", "8306517294", "", ""],
  [2023, "Sahil Meena", "Civil", "Plot No. 60 Ramdev Nagar, Balu Pura Road, Ajmer", "8824389313", "sahilmeena634@gmail.com", ""],
  [2023, "Saniya Meena", "CSE", "Sikar, Rajasthan", "", "", ""],
  [2023, "Nikhil Meena", "ECE", "Jaipur, Rajasthan", "9602602052", "", ""],
  [2023, "Poorva Meena", "Civil", "Vill. Gunti, Behror, Alwar", "", "poorvantu1626@gmail.com", ""],
  [2023, "Govind Meena", "Civil", "Vill. Gothra, Dalpura, Karauli", "6367338843", "golumeena777141@gmail.com", ""],

  // BATCH 2024
  [2024, "Bhawana Kanwat", "Cyber Security", "Plot No. 34 Sneha Reside 302012, Jaipur", "", "Bhawnakanwat83@gmail.com", ""],
  [2024, "Honey Meena", "Mechanical", "Plot No. 118 Gali No. 4 Madav Colony, Madar, Ajmer", "9414732735", "honeymeena2006@gmail.com", ""],
  [2024, "Dhananjay Meena", "Civil", "23, 24 Ganeshpura, Near Sant Sundar Das Smarak, Dausa", "6375913968", "meenadhananjaymeena2@gmail.com", ""],
  [2024, "Kapil Meena", "ECE", "Pyara ka Nangla, Khouch Puri, Mahwa, Dausa, Rajasthan", "9772895768", "kapilmeena9772@gmail.com", ""],
  [2024, "Govind Meena", "CSE", "Aadka Bass, Near Bank of Baroda, Didwana, Rajasthan", "8949637565", "mgovind082@gmail.com", ""],
  [2024, "Lakshya Bohra", "Civil", "C-Block Panchsheel Nagar, Ajmer", "9079172767", "Lakshyabohra19@gmail.com", ""],
  [2024, "Priyanshu Chhapola", "EIC", "Rajasthan", "9983608642", "", ""],
  [2024, "Sahil Meena", "Civil", "33, Mayapuri Colony, Poladi Meena, Agra Road, Jaipur", "9875883576", "sahilghunawat@gmail.com", ""],
  [2024, "Saksham Meena", "Civil", "Ram Nagar, Colony Boogor, Bypass Rajgarh Road, Alwar", "9636428387", "Sakshammeena78@gmail.com", ""],
  [2024, "Siddharth Meena", "ECE", "Sikar, Rajasthan", "6350069265", "", ""],
  [2024, "Pushpendra Meena", "CSE", "25, Modi Vihar Colony, Near Railway Station, Newai, Tonk, Rajasthan", "9827138632", "claudiusuwal@gmail.com", ""],
  [2024, "Hitesh Kumar Jharwal", "CSE", "Hathroi, C-Scheme, Jaipur", "7014431109", "hk9389734@gmail.com", ""],
  [2024, "Mayank Meena", "ECE", "Hindaun, Karauli", "8955934776", "", ""],
  [2024, "Tilak Meena", "ECE", "Neem Ka Thana, Sikar", "9829343054", "", ""],
  [2024, "Divyanshu Meena", "Mechanical", "Alwar, Rajasthan", "9530024813", "", ""],
  [2024, "Gaurav Meena", "Civil", "Rajasthan", "7340015585", "", ""],
  [2024, "Saniya Meena", "CSE", "Jaipur, Rajasthan", "", "", ""],
  [2024, "Nitika Meena", "CSE", "Jaipur, Rajasthan", "", "", ""],
  [2024, "Priyanka Meena", "CSE", "Jaipur, Rajasthan", "", "", ""],
  [2024, "Priyanshi Meena", "Civil", "Gangapur City, Rajasthan", "", "", ""],
  [2024, "Neha Meena", "Mechanical", "Sikar, Rajasthan", "", "", ""],

  // BATCH 2025
  [2025, "Akansha Meena", "CSE", "Rajasthan", "8619204773", "", ""],
  [2025, "Akshat Meena", "Mechanical", "Jaipur, Rajasthan", "7073752499", "meenaakshat2007@gmail.com", ""],
  [2025, "Ansh Meena", "IT", "Kota, Rajasthan", "7014820457", "anshmeena784@gmail.com", ""],
  [2025, "Aryan Jorwal", "CSE", "Jaipur, Rajasthan", "7851986030", "aryanjorwal15@gmail.com", ""],
  [2025, "Ayush Meena", "CSE", "Sawai Madhopur, Rajasthan", "9082070672", "aayushmeena0809@gmail.com", ""],
  [2025, "Bhupesh Meena", "Civil", "Gulab Bari, Ajmer, Taxway College", "8949444846", "bhupeshmeena698@gmail.com", ""],
  [2025, "Bhupinder Meena", "Mechanical", "Mandawar, Dausa", "7341199112", "bhupindermeena97@gmail.com", ""],
  [2025, "Charvi Parmar", "Cyber Security", "Sagwara, Dungarpur", "8003602575", "charviparmar1206@gmail.com", ""],
  [2025, "Dheeraj Meena", "Electrical", "Khandela, Sikar", "9829403680", "dpabri123@gmail.com", ""],
  [2025, "Kavindre Meena", "Electrical", "Rajasthan", "9016959790", "", ""],
  [2025, "Komal Meena", "Civil", "Lalsot, Dausa", "6375846984", "", ""],
  [2025, "Love Meena", "Civil", "Mahwa, Dausa", "9057190152", "lovmeena56@gmail.com", ""],
  [2025, "Manish Meena", "CSE", "Jaipur, Rajasthan (Cyber)", "6375901315", "meenamanish1904@gmail.com", ""],
  [2025, "Mohit Jorwal", "Civil", "Mahwa, Dausa", "8955045802", "mjarwal278@gmail.com", ""],
  [2025, "Naveen Kumar Meena", "EIC", "Sikar, Rajasthan", "8000283909", "meenanaveen269@gmail.com", ""],
  [2025, "Pranjali Meena", "Civil", "Rajasthan", "8529479701", "", ""],
  [2025, "Priyanshu Meena", "Electrical", "Ajmer, Rajasthan", "8905333423", "priyanshughunawat40@gmail.com", ""],
  [2025, "Sahil Meena", "ECE", "Madar, Ajmer", "9351688322", "", ""],
  [2025, "Shivam Meena", "Cyber Security", "Sanjay Gandhi Nagar, Kota", "7976954551", "shivammeena79769@gmail.com", ""],
  [2025, "Tulsi Ram Meena", "Civil", "Vill. Nayala Nagar, Alwar, Rajasthan", "8905447523", "tulasimeena108@gmail.com", ""],
  [2025, "Vinita Meena", "Civil", "Alwar, Rajasthan", "7357285147", "bhablavinita@gmail.com", ""],
  [2025, "Virender Meena", "Civil", "Mahwa, Dausa", "9310073801", "", ""],
];

export function buildSangamDirectoryMembers(
  computeCompletion: (m: Partial<Member>) => number
): Member[] {
  return SANGAM_TUPLES.map(([batch, fullName, rawBranch, address, phone, email, job], index) => {
    const seq = String(index + 1).padStart(4, "0");
    const id = `SGM-${batch}-${seq}`;
    const department = normalizeDepartment(rawBranch);
    const { city, state } = inferCityState(address, job);
    const prof = inferProfession(batch, job);
    const category: MembershipCategory = batch >= 2022 ? "Student Member" : "Alumni Member";
    const admissionYear = batch >= 2021 ? String(batch) : String(Math.max(1994, batch - 4));
    const passingYear = batch >= 2021 ? String(batch + 4) : String(batch);
    const batchYear = String(batch);

    const member: Member = {
      id,
      fullName,
      email,
      phone,
      mobileVerified: Boolean(phone.trim()),
      emailVerified: Boolean(email.trim()),
      college: "GT ECA Meena Educational & Welfare Association",
      admissionYear,
      passingYear,
      batchYear,
      department,
      degree: "B.Tech",
      qualification: `B.Tech (${department})`,
      occupation: prof.occupation,
      organization: prof.organization,
      designation: prof.designation,
      professionGroup: prof.professionGroup,
      category,
      address: address || `${city}, ${state}`,
      city,
      state,
      skills: [department, `Batch ${batch}`, job ? prof.professionGroup : "SANGAM 2026"].filter(Boolean),
      status: "Approved",
      joinedDate: "2026-01-15",
      isMentor: batch <= 2020 && Boolean(job),
      isBloodDonor: false,
      privacyPublicDirectory: true,
      bio: `SANGAM—2026 Directory · Batch ${batch} (${department})${address ? ` · ${address}` : ""}${job ? ` · ${job}` : ""}.`,
      profileCompletion: 0,
      history: [
        {
          timestamp: "2026-01-15 10:00 IST",
          actor: "SANGAM—2026 Directory Import",
          action: `Verified from SANGAM—2026 booklet (Batch ${batch})`,
        },
      ],
    };
    member.profileCompletion = computeCompletion(member);
    return member;
  });
}
