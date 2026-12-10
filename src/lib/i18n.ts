import { Language } from "./types";

export const UI_COPY: Record<
  Language,
  {
    associationName: string;
    associationSub: string;
    announcement: string;
    nav: {
      home: string;
      about: string;
      education: string;
      welfare: string;
      community: string;
      opportunities: string;
      donate: string;
      memberPortal: string;
      adminErp: string;
    };
    hero: {
      eyebrow: string;
      headline: string;
      subtext: string;
      ctaPrimary: string;
      ctaSecondary: string;
      ctaDonate: string;
    };
    impact: {
      title: string;
      disclaimer: string;
      studentsSupported: string;
      scholarshipsAwarded: string;
      mentorshipSessions: string;
      communityEvents: string;
    };
  }
> = {
  en: {
    associationName: "ECA Meena Educational & Welfare Association",
    associationSub: "One Association · One Digital Platform · Unlimited Opportunities",
    announcement:
      "2026–27 Merit & Need Scholarship Window Open · Annual Alumni & Student Welfare Conclave Registration Live",
    nav: {
      home: "Home",
      about: "About",
      education: "Education",
      welfare: "Welfare",
      community: "Community",
      opportunities: "Careers & Events",
      donate: "Transparency & Donate",
      memberPortal: "Member & Student Portal",
      adminErp: "Admin ERP",
    },
    hero: {
      eyebrow: "EDUCATION · EMPOWERMENT · WELFARE",
      headline: "Empowering Education. Building Futures. Strengthening Communities.",
      subtext:
        "A unified digital platform for Engineering College Ajmer Meena students, alumni, officers, teachers, and entrepreneurs — connecting scholarships, student welfare, mentorship, career referrals, and transparent community impact.",
      ctaPrimary: "Explore Initiatives",
      ctaSecondary: "Become a Member",
      ctaDonate: "Contribute to Welfare",
    },
    impact: {
      title: "Verified Community & Educational Impact",
      disclaimer:
        "Illustrative baseline figures shown for platform demonstration. Live verified figures sync directly from approved association records.",
      studentsSupported: "Students Supported",
      scholarshipsAwarded: "Scholarships Awarded",
      mentorshipSessions: "Mentorship Sessions",
      communityEvents: "Community Initiatives",
    },
  },
  hi: {
    associationName: "ईसीए मीणा शैक्षिक एवं कल्याण संघ",
    associationSub: "एक संघ · एक डिजिटल मंच · असीमित अवसर",
    announcement:
      "2026–27 मेधा एवं आवश्यकता छात्रवृत्ति आवेदन प्रारंभ · वार्षिक पूर्व छात्र एवं कल्याण सम्मेलन पंजीकरण खुला",
    nav: {
      home: "मुख्य पृष्ठ",
      about: "संघ परिचय",
      education: "शिक्षा व छात्रवृत्ति",
      welfare: "छात्र कल्याण",
      community: "समुदाय व मेंटरशिप",
      opportunities: "करियर व कार्यक्रम",
      donate: "पारदर्शिता व सहयोग",
      memberPortal: "सदस्य व छात्र पोर्टल",
      adminErp: "प्रशासन ERP",
    },
    hero: {
      eyebrow: "शिक्षा · सशक्तिकरण · जनकल्याण",
      headline: "शिक्षा का सशक्तिकरण। भविष्य का निर्माण। समुदाय की मजबूती।",
      subtext:
        "इंजीनियरिंग कॉलेज अजमेर के मीणा छात्रों, पूर्व छात्रों, अधिकारियों, शिक्षकों और उद्यमियों के लिए एक एकीकृत डिजिटल मंच — छात्रवृत्ति, छात्र सहायता, मार्गदर्शन, करियर अवसर और पारदर्शी सामाजिक विकास।",
      ctaPrimary: "पहल देखें",
      ctaSecondary: "सदस्य बनें",
      ctaDonate: "कल्याण कोष में सहयोग",
    },
    impact: {
      title: "सत्यापित शैक्षिक एवं सामाजिक प्रभाव",
      disclaimer:
        "प्लेटफ़ॉर्म प्रदर्शन हेतु सांकेतिक आंकड़े। सत्यापित वास्तविक आंकड़े अनुमोदित संघ अभिलेखों से स्वतः सिंक होते हैं।",
      studentsSupported: "सहायता प्राप्त छात्र",
      scholarshipsAwarded: "वितरित छात्रवृत्ति",
      mentorshipSessions: "मेंटरशिप सत्र",
      communityEvents: "सामुदायिक कार्यक्रम",
    },
  },
};
