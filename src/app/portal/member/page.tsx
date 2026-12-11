"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageSquarePlus,
  Phone,
  Printer,
  QrCode,
  Receipt,
  Save,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Vote,
  X,
} from "lucide-react";
import { usePlatform } from "@/components/PlatformContext";
import { QrCodeMatrix } from "@/components/QrCodeMatrix";
import { EcaLogo } from "@/components/EcaLogo";
import { isFirebaseConfigured } from "@/lib/firebase-client";
import {
  ApprovalStatus,
  ComplaintRecord,
  MemberProfessionGroup,
  MembershipCategory,
  ScholarshipApplication,
  WelfareRequest,
} from "@/lib/types";

type PanelMode = "alumni" | "student";
type MemberTab = "overview" | "applications" | "mentorship" | "notifications";
type AuthCardTab = "signin" | "signup";

const SCHOLARSHIP_PIPELINE: ScholarshipApplication["status"][] = [
  "Submitted",
  "Under Review",
  "Committee Verified",
  "Approved",
  "Disbursed",
];

const WELFARE_PIPELINE: WelfareRequest["status"][] = [
  "Submitted",
  "Assigned",
  "Verification",
  "Approved",
  "Resolved",
];

const DEPARTMENTS = ["CSE", "ECE", "Mechanical", "Civil", "Electrical", "IT", "Other"] as const;
const DEGREES = ["B.Tech", "M.Tech", "Ph.D.", "Diploma"] as const;
const COMPLAINT_CATEGORIES: ComplaintRecord["category"][] = [
  "Membership",
  "Scholarship",
  "Portal Issue",
  "Governance",
];

const MEMBERSHIP_CATEGORIES: MembershipCategory[] = [
  "Alumni Member",
  "Life Member",
  "Student Member",
  "Patron Member",
  "Honorary Fellow",
];

function getStatusNoticeCopy(status: ApprovalStatus): {
  headline: string;
  explanation: string;
  nextStep: string;
} {
  switch (status) {
    case "Pending":
      return {
        headline: "Verification Pending — Digital ID Inactive",
        explanation:
          "Your registration has been logged in the centralized Association CRM and is awaiting Membership Coordinator review.",
        nextStep:
          "Once approved by the committee, your QR Digital Member ID Card and printable Membership Certificate will activate here automatically.",
      };
    case "Rejected":
      return {
        headline: "Application Not Approved — Digital ID Inactive",
        explanation:
          "This membership profile is currently marked Rejected by the verification desk, so the active QR ID Card is withheld.",
        nextStep:
          "Review the recorded reason below, update your profile details if needed, or raise a Membership ticket in the Support Desk tab.",
      };
    case "Suspended":
      return {
        headline: "Membership Temporarily Suspended",
        explanation:
          "Your Digital Member ID Card and verification seal are temporarily paused pending committee review.",
        nextStep:
          "Please contact the Association Governance desk or submit a support ticket in Notifications & Support Desk.",
      };
    case "Blocked":
      return {
        headline: "Account Blocked — Access Restricted",
        explanation:
          "This membership ID has been blocked by an administrator. Public QR verification and certificate printing are disabled.",
        nextStep: "Reach out to the General Secretary or Membership Coordinator for formal clarification.",
      };
    case "Deactivated":
      return {
        headline: "Membership Deactivated",
        explanation:
          "This profile is currently deactivated and excluded from active Digital ID issuance.",
        nextStep: "Submit a reactivation request through the Notifications & Support Desk tab.",
      };
    default:
      return {
        headline: "Digital ID Inactive",
        explanation: "Digital ID credentials require Approved membership status.",
        nextStep: "Contact the Membership Coordinator for assistance.",
      };
  }
}

function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable."));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, Math.floor((img.width - minSide) / 2));
        const sy = Math.max(0, Math.floor((img.height - minSide) / 2));
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const out = canvas.toDataURL("image/jpeg", 0.78);
        if (out.length > 210000) {
          reject(new Error("Compressed photo exceeds 150 KB. Please choose a smaller image."));
          return;
        }
        resolve(out);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function MemberPortalPage() {
  const {
    db,
    isLoaded,
    session,
    sessionLoaded,
    language,
    loginWithGoogle,
    loginMember,
    requestMemberOtp,
    loginMemberWithOtp,
    signupMember,
    setMemberPassword,
    sendPasswordReset,
    logout,
    mutatePlatform,
    notify,
  } = usePlatform();

  const firebaseReady = isFirebaseConfigured();

  const [panelMode, setPanelMode] = useState<PanelMode>("alumni");
  const [activeTab, setActiveTab] = useState<MemberTab>("overview");
  const [showCertificateModal, setShowCertificateModal] = useState(false);

  // Unauthenticated Auth Gateway State
  const [authTab, setAuthTab] = useState<AuthCardTab>("signin");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  // Sign In Form State
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);

  // Sign In Method Switcher (Password vs Mobile OTP)
  const [signinMethod, setSigninMethod] = useState<"password" | "otp">("password");
  const [otpIdentifier, setOtpIdentifier] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpSendBusy, setOtpSendBusy] = useState(false);
  const [otpVerifyBusy, setOtpVerifyBusy] = useState(false);

  // Forgot Password Inline Action State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  // Create Account / Sign Up Form State
  const [signupForm, setSignupForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    category: "Alumni Member" as MembershipCategory,
    department: "CSE",
    admissionYear: "2022",
    passingYear: "2026",
    degree: "B.Tech",
    occupation: "",
    organization: "",
    city: "",
    state: "Rajasthan",
  });
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [signupBusy, setSignupBusy] = useState(false);

  // Authenticated Inline Update / Save Password Card State
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSaveBusy, setPasswordSaveBusy] = useState(false);
  const [passwordSaveError, setPasswordSaveError] = useState<string | null>(null);
  const [passwordSaveSuccess, setPasswordSaveSuccess] = useState<string | null>(null);

  // Inline Edit Profile State (Authenticated Member Only)
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    department: "",
    admissionYear: "",
    passingYear: "",
    degree: "",
    academicPercentage: "",
    familyIncomeInr: "",
    occupation: "",
    organization: "",
    designation: "",
    professionGroup: "Engineer" as MemberProfessionGroup,
    address: "",
    city: "",
    state: "",
    linkedinUrl: "",
    avatarDataUrl: "",
    skillsText: "",
    bio: "",
    isMentor: false,
    isBloodDonor: false,
    bloodGroup: "",
    privacyPublicDirectory: true,
    phoneVisibility: "on_request" as "public" | "on_request",
    emailVisibility: "on_request" as "public" | "on_request",
  });
  const [voteBusyPollId, setVoteBusyPollId] = useState<string | null>(null);

  // Support / Complaint Desk State
  const [ticketForm, setTicketForm] = useState({
    subject: "",
    category: "Membership" as ComplaintRecord["category"],
    description: "",
  });
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);

  // Sync URL query parameters (panel, tab, edit)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const panelParam = params.get("panel");
    const tabParam = params.get("tab");
    const editParam = params.get("edit");

    if (panelParam === "student") {
      setPanelMode("student");
      setActiveTab("applications");
    } else if (panelParam === "alumni") {
      setPanelMode("alumni");
      setActiveTab("overview");
    }
    if (tabParam === "register" || tabParam === "signup") {
      setAuthTab("signup");
    }
    if (editParam === "1") {
      setActiveTab("overview");
      setIsEditingProfile(true);
    }
  }, []);

  // Resolve activeMember strictly from authenticated member session
  const activeMember = useMemo(() => {
    if (session?.kind !== "member") return undefined;
    return db.members.find((m) => m.id === session.memberId);
  }, [db.members, session]);

  // Keep inline edit form synchronized with activeMember
  useEffect(() => {
    if (!activeMember) return;
    setEditForm({
      fullName: activeMember.fullName || "",
      phone: activeMember.phone === "Verified" ? "" : activeMember.phone || "",
      email: activeMember.email === "masked@ecameena.org" ? "" : activeMember.email || "",
      department: activeMember.department || "CSE",
      admissionYear: activeMember.admissionYear || "2020",
      passingYear: activeMember.passingYear || activeMember.batchYear || "2024",
      degree: activeMember.degree || "B.Tech",
      academicPercentage:
        typeof activeMember.academicPercentage === "number" ? String(activeMember.academicPercentage) : "",
      familyIncomeInr:
        typeof activeMember.familyIncomeInr === "number" ? String(activeMember.familyIncomeInr) : "",
      occupation: activeMember.occupation || "",
      organization: activeMember.organization || "",
      designation: activeMember.designation || "",
      professionGroup: activeMember.professionGroup || "Engineer",
      address: activeMember.address || "",
      city: activeMember.city || "",
      state: activeMember.state || "",
      linkedinUrl: activeMember.linkedinUrl || "",
      avatarDataUrl: activeMember.avatarDataUrl || "",
      skillsText: (activeMember.skills || []).join(", "),
      bio: activeMember.bio || "",
      isMentor: Boolean(activeMember.isMentor),
      isBloodDonor: Boolean(activeMember.isBloodDonor),
      bloodGroup: activeMember.bloodGroup || "",
      privacyPublicDirectory: activeMember.privacyPublicDirectory,
      phoneVisibility: activeMember.phoneVisibility || "on_request",
      emailVisibility: activeMember.emailVisibility || "on_request",
    });
  }, [activeMember]);

  const memberScholarships = useMemo(() => {
    if (!activeMember) return [];
    return db.scholarshipApplications.filter(
      (app) => app.memberId === activeMember.id || app.studentName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.scholarshipApplications, activeMember]);

  const memberWelfareRequests = useMemo(() => {
    if (!activeMember) return [];
    return db.welfareRequests.filter(
      (req) => req.memberId === activeMember.id || req.studentName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.welfareRequests, activeMember]);

  const memberMentorships = useMemo(() => {
    if (!activeMember) return [];
    return db.mentorshipBookings.filter(
      (b) =>
        b.studentName.toLowerCase() === activeMember.fullName.toLowerCase() ||
        b.mentorName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.mentorshipBookings, activeMember]);

  const memberEventPasses = useMemo(() => {
    if (!activeMember) return [];
    return db.eventRegistrations.filter(
      (ev) => ev.memberId === activeMember.id || ev.attendeeName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.eventRegistrations, activeMember]);

  const memberDonations = useMemo(() => {
    if (!activeMember) return [];
    return db.donations.filter(
      (d) => !d.isAnonymous && d.donorName.toLowerCase() === activeMember.fullName.toLowerCase()
    );
  }, [db.donations, activeMember]);

  const memberNotifications = useMemo(() => {
    if (!activeMember) return [];
    return db.notifications.filter((n) => n.recipientTarget === activeMember.id);
  }, [db.notifications, activeMember]);

  const unreadNotificationsCount = useMemo(() => {
    return memberNotifications.filter((n) => !n.read).length;
  }, [memberNotifications]);

  const memberComplaints = useMemo(() => {
    if (!activeMember) return [];
    return db.complaints.filter((c) => c.memberId === activeMember.id);
  }, [db.complaints, activeMember]);

  const tabs: { id: MemberTab; label: string; icon: React.ReactNode; badge?: number }[] = useMemo(() => {
    const allTabs: Record<MemberTab, { id: MemberTab; label: string; icon: React.ReactNode; badge?: number }> = {
      overview: {
        id: "overview",
        label: panelMode === "student" ? "Student ID & Profile" : "Overview, Digital ID & Profile",
        icon: <QrCode className="w-4 h-4" />,
      },
      applications: {
        id: "applications",
        label: "Scholarships & Welfare Tracker",
        icon: <FileText className="w-4 h-4" />,
        badge: memberScholarships.length + memberWelfareRequests.length,
      },
      mentorship: {
        id: "mentorship",
        label: "Mentorship, Events & Receipts",
        icon: <CalendarCheck className="w-4 h-4" />,
        badge: memberMentorships.length + memberEventPasses.length + memberDonations.length,
      },
      notifications: {
        id: "notifications",
        label: "Notifications & Support Desk",
        icon: <Bell className="w-4 h-4" />,
        badge: unreadNotificationsCount + memberComplaints.length,
      },
    };

    if (panelMode === "student") {
      return [allTabs.applications, allTabs.mentorship, allTabs.overview, allTabs.notifications];
    }

    return [allTabs.overview, allTabs.applications, allTabs.mentorship, allTabs.notifications];
  }, [
    panelMode,
    memberScholarships.length,
    memberWelfareRequests.length,
    memberMentorships.length,
    memberEventPasses.length,
    memberDonations.length,
    unreadNotificationsCount,
    memberComplaints.length,
  ]);

  const handlePanelSwitch = (mode: PanelMode) => {
    setPanelMode(mode);
    if (mode === "student") {
      setActiveTab("applications");
    } else {
      setActiveTab("overview");
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setGoogleBusy(true);
    const res = await loginWithGoogle("member");
    setGoogleBusy(false);

    if (!res.ok) {
      setAuthError(res.error || "Google (Gmail) sign-in failed.");
      return;
    }

    if (res.member?.category === "Student Member") {
      setPanelMode("student");
    } else {
      setPanelMode("alumni");
    }
    setActiveTab("overview");

    if (res.isNewMember) {
      setIsEditingProfile(true);
      notify("Account created with Google! Please complete your basic details below.");
    } else {
      notify("Signed in securely with Google (Gmail).");
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const identifier = loginIdentifier.trim();
    const password = loginPassword;
    if (!identifier) {
      setAuthError("Please enter your Email address or Member ID.");
      return;
    }
    if (!password) {
      setAuthError("Please enter your account password.");
      return;
    }

    setLoginBusy(true);
    const res = await loginMember(identifier, { password });
    setLoginBusy(false);

    if (!res.ok) {
      setAuthError(res.error || "Invalid credentials. Please verify your email / Member ID and password.");
      return;
    }

    setLoginIdentifier("");
    setLoginPassword("");
    setShowForgotPassword(false);
    setActiveTab("overview");
    notify("Signed in to your Member & Student Portal.");
  };

  const handleRequestOtp = async () => {
    setAuthError(null);
    setAuthNotice(null);

    const identifier = otpIdentifier.trim();
    if (!identifier) {
      setAuthError("Please enter your registered Mobile Number or Member ID.");
      return;
    }

    setOtpSendBusy(true);
    const res = await requestMemberOtp(identifier);
    setOtpSendBusy(false);

    if (!res.ok) {
      setAuthError(res.error || "Unable to send OTP. Please verify your Mobile Number / Member ID.");
      return;
    }

    setOtpRequested(true);
    setAuthNotice(res.message || "OTP sent. Please enter the passcode to continue.");
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const identifier = otpIdentifier.trim();
    const otp = otpCode.trim();
    if (!identifier) {
      setAuthError("Please enter your registered Mobile Number or Member ID.");
      return;
    }
    if (!otp) {
      setAuthError("Please enter the OTP sent to you.");
      return;
    }

    setOtpVerifyBusy(true);
    const res = await loginMemberWithOtp(identifier, otp);
    setOtpVerifyBusy(false);

    if (!res.ok) {
      setAuthError(res.error || "Invalid or expired OTP. Please try again.");
      return;
    }

    setOtpIdentifier("");
    setOtpCode("");
    setOtpRequested(false);
    setActiveTab("overview");
    notify("Signed in via Mobile OTP.");
  };

  const handleForgotPasswordOpen = () => {
    setAuthError(null);
    setAuthNotice(null);
    if (!resetEmail && loginIdentifier.includes("@")) {
      setResetEmail(loginIdentifier.trim());
    }
    setShowForgotPassword((prev) => !prev);
  };

  const handlePasswordResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const email = resetEmail.trim();
    if (!email || !email.includes("@")) {
      setAuthError("Enter a valid registered email address to receive a password reset link.");
      return;
    }

    setResetBusy(true);
    const res = await sendPasswordReset(email);
    setResetBusy(false);

    if (!res.ok) {
      setAuthError(res.error || "Unable to send password reset email.");
      return;
    }

    setAuthNotice(`Password reset email sent to ${email}. Check your inbox and spam folder.`);
    setShowForgotPassword(false);
    notify("Password reset email dispatched.");
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const fullName = signupForm.fullName.trim();
    const email = signupForm.email.trim();
    const phone = signupForm.phone.trim();
    const password = signupForm.password;
    const confirmPassword = signupForm.confirmPassword;

    if (fullName.length < 2) {
      setAuthError("Full Name must be at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    if (phone.length < 8) {
      setAuthError("Please enter a valid Mobile Number (at least 8 digits).");
      return;
    }
    if (password.length < 6) {
      setAuthError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("Password and Confirm Password do not match.");
      return;
    }
    if (!signupForm.occupation.trim() || !signupForm.organization.trim()) {
      setAuthError("Please enter your Occupation and Organization / Institution.");
      return;
    }
    if (!signupForm.city.trim() || !signupForm.state.trim()) {
      setAuthError("Please enter your City and State.");
      return;
    }

    setSignupBusy(true);
    const res = await signupMember({
      fullName,
      email,
      phone,
      password,
      category: signupForm.category,
      department: signupForm.department,
      admissionYear: signupForm.admissionYear.trim() || "2022",
      passingYear: signupForm.passingYear.trim() || "2026",
      degree: signupForm.degree,
      occupation: signupForm.occupation.trim(),
      organization: signupForm.organization.trim(),
      designation:
        signupForm.category === "Student Member"
          ? "Student Member"
          : signupForm.occupation.trim() || signupForm.category,
      city: signupForm.city.trim(),
      state: signupForm.state.trim(),
    });
    setSignupBusy(false);

    if (!res.ok) {
      setAuthError(res.error || "Unable to create account. Please check your details.");
      return;
    }

    if (res.member?.category === "Student Member") {
      setPanelMode("student");
    } else {
      setPanelMode("alumni");
    }
    setActiveTab("overview");
    notify(`Account created (${res.member?.id ?? "ECAM"}). Signed in to Member Portal.`);
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSaveError(null);
    setPasswordSaveSuccess(null);

    if (newPasswordInput.length < 6) {
      setPasswordSaveError("Password must be at least 6 characters.");
      return;
    }
    if (newPasswordInput !== confirmNewPasswordInput) {
      setPasswordSaveError("New password and confirmation do not match.");
      return;
    }

    setPasswordSaveBusy(true);
    const res = await setMemberPassword(newPasswordInput);
    setPasswordSaveBusy(false);

    if (!res.ok) {
      setPasswordSaveError(res.error || "Could not update password.");
      return;
    }

    setNewPasswordInput("");
    setConfirmNewPasswordInput("");
    setPasswordSaveSuccess("Password updated and saved securely for Email / Member ID sign-in.");
    notify("Account password saved securely.");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) return;
    setIsSavingProfile(true);

    const skills = editForm.skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const updates: Record<string, unknown> = {
      fullName: editForm.fullName.trim(),
      department: editForm.department.trim() || activeMember.department,
      admissionYear: editForm.admissionYear.trim() || activeMember.admissionYear,
      passingYear: editForm.passingYear.trim() || activeMember.passingYear,
      batchYear: editForm.passingYear.trim() || activeMember.batchYear,
      degree: editForm.degree.trim() || activeMember.degree,
      qualification: `${editForm.degree.trim() || "B.Tech"} (${editForm.department.trim() || activeMember.department})`,
      academicPercentage: editForm.academicPercentage.trim() ? Number(editForm.academicPercentage) : undefined,
      familyIncomeInr: editForm.familyIncomeInr.trim() ? Number(editForm.familyIncomeInr) : undefined,
      occupation: editForm.occupation.trim(),
      organization: editForm.organization.trim(),
      designation: editForm.designation.trim(),
      professionGroup: editForm.professionGroup,
      address: editForm.address.trim() || undefined,
      city: editForm.city.trim(),
      state: editForm.state.trim(),
      linkedinUrl: editForm.linkedinUrl.trim() || undefined,
      avatarDataUrl: editForm.avatarDataUrl || undefined,
      skills,
      bio: editForm.bio.trim(),
      isMentor: editForm.isMentor,
      isBloodDonor: editForm.isBloodDonor,
      bloodGroup: editForm.bloodGroup.trim() || undefined,
      privacyPublicDirectory: editForm.privacyPublicDirectory,
      phoneVisibility: editForm.phoneVisibility,
      emailVisibility: editForm.emailVisibility,
    };
    if (editForm.phone.trim()) updates.phone = editForm.phone.trim();
    if (editForm.email.trim()) updates.email = editForm.email.trim();

    const res = await mutatePlatform("member_update_self", {
      id: activeMember.id,
      updates,
    });
    setIsSavingProfile(false);
    if (res.ok) {
      setIsEditingProfile(false);
      notify("Profile details updated & synced to directory.");
    }
  };

  const handleDownloadReceipt = (title: string, lines: string[], filename: string) => {
    const content = [
      "============================================================",
      "ECA MEENA EDUCATIONAL & WELFARE ASSOCIATION",
      `OFFICIAL DIGITAL RECEIPT — ${title}`,
      "============================================================",
      ...lines,
      "------------------------------------------------------------",
      "Verify authenticity online at /verify/<CODE>",
      `Generated: ${new Date().toISOString().slice(0, 10)}`,
      "============================================================",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${filename}`);
  };

  const handleMarkNotificationRead = async (id: string) => {
    const res = await mutatePlatform("mark_notification_read", { id });
    if (res.ok) {
      notify("Notification marked as read.");
    }
  };

  const handleVotePoll = async (pollId: string, optionId: string) => {
    setVoteBusyPollId(pollId);
    const res = await mutatePlatform("vote_poll", { pollId, optionId });
    setVoteBusyPollId(null);
    if (res.ok) {
      notify("Your verified ballot has been recorded.");
    } else {
      notify(res.error || "Could not record vote.");
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) return;
    setTicketError(null);
    if (ticketForm.subject.trim().length < 3 || ticketForm.description.trim().length < 8) {
      setTicketError("Please enter a subject (min 3 chars) and description (min 8 chars).");
      return;
    }
    setIsSubmittingTicket(true);
    const res = await mutatePlatform("submit_complaint", {
      memberId: activeMember.id,
      memberName: activeMember.fullName,
      subject: ticketForm.subject.trim(),
      category: ticketForm.category,
      description: ticketForm.description.trim(),
    });
    setIsSubmittingTicket(false);
    if (!res.ok) {
      setTicketError(res.error || "Could not submit support ticket.");
      return;
    }
    notify("Support ticket submitted to the Association Helpdesk.");
    setTicketForm({
      subject: "",
      category: "Membership",
      description: "",
    });
  };

  // 1. Loading Session State
  if (!sessionLoaded) {
    return (
      <div className="bg-ivory-soft text-navy min-h-screen flex items-center justify-center px-4 py-16">
        <div className="card-ivory-elevated rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div className="flex justify-center">
            <EcaLogo size={56} />
          </div>
          <h1 className="font-editorial text-2xl font-bold text-navy">Verifying Member Session</h1>
          <p className="text-sm text-navy/75">
            Connecting to the GT ECA Meena Association secure authentication gateway...
          </p>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Auth Gateway (sessionLoaded && session?.kind !== "member")
  if (session?.kind !== "member") {
    return (
      <div className="bg-ivory-soft text-navy min-h-screen">
        {/* Institutional Header Strip */}
        <section className="bg-navy text-ivory py-8 border-b-4 border-gold">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold">
                <Lock className="w-3.5 h-3.5" />
                Verified Institutional Access
              </span>
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold mt-1">
                Alumni, Member &amp; Student Portal
              </h1>
            </div>
            <Link
              href="/verify/SGM-1998-0001"
              className="btn-outline-ivory px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2 self-start sm:self-auto"
            >
              <ShieldCheck className="w-4 h-4 text-gold" />
              Public QR Verification
            </Link>
          </div>
        </section>

        {/* Centered 2-Column Institutional Auth Gateway */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: GECA Logo, Portal Purpose & Verified Security Highlights */}
            <div className="lg:col-span-5 card-navy rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-4 pb-5 border-b border-ivory/15">
                <EcaLogo size={56} />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">
                    GECA · ECA Meena Association
                  </p>
                  <h2 className="font-editorial text-xl font-bold text-ivory leading-snug mt-0.5">
                    Centralized Member &amp; Student Gateway
                  </h2>
                </div>
              </div>

              <p className="text-sm text-ivory/85 leading-relaxed">
                Sign in with your verified Google (Gmail) account or registered Association credentials to access your
                Smart Digital ID Card, Printable Certificate, Scholarship &amp; Welfare Tracker, Mentorship Bookings,
                Event QR Passes, and Helpdesk.
              </p>

              <div className="space-y-4 pt-1">
                <div className="flex items-start gap-3 bg-navy-deep/70 border border-gold/30 rounded-xl p-4">
                  <Mail className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gold">Google Gmail OAuth</h3>
                    <p className="text-xs text-ivory/80 mt-1 leading-relaxed">
                      Instant single sign-on with your Gmail identity. New Google accounts are provisioned cleanly for
                      committee review.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-navy-deep/70 border border-gold/30 rounded-xl p-4">
                  <KeyRound className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gold">
                      Encrypted Password Sign-Up
                    </h3>
                    <p className="text-xs text-ivory/80 mt-1 leading-relaxed">
                      Create an account with scrypt-encrypted password storage, Firebase Auth integration, and self-service
                      email password reset.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-navy-deep/70 border border-gold/30 rounded-xl p-4">
                  <QrCode className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gold">Status-Gated QR ID</h3>
                    <p className="text-xs text-ivory/80 mt-1 leading-relaxed">
                      Smart Digital Member ID Cards and verifiable Certificates unlock automatically once your profile is
                      marked Approved.
                    </p>
                  </div>
                </div>
              </div>

              {session?.kind === "admin" && (
                <div className="rounded-xl bg-navy-deep border border-gold/50 p-3.5 text-xs text-ivory/85">
                  <strong className="text-gold">Admin Session Active:</strong> Signed in to Admin CRM as{" "}
                  <span className="font-semibold text-ivory">{session.role}</span>. Sign in below with a personal
                  member account to view Member Portal records.
                </div>
              )}
            </div>

            {/* Right Column: Clean 2-Tab Auth Card */}
            <div className="lg:col-span-7 card-ivory-elevated rounded-2xl p-6 sm:p-8 space-y-6">
              {/* Continue with Google (Gmail) */}
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={googleBusy}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full py-3 px-4 rounded-xl bg-navy text-ivory border border-gold/70 hover:bg-navy-deep transition-colors font-semibold text-sm flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
                >
                  <span className="w-6 h-6 rounded-full bg-ivory text-navy font-bold text-xs flex items-center justify-center border border-gold shrink-0">
                    G
                  </span>
                  <span>{googleBusy ? "Connecting to Google (Gmail)..." : "Continue with Google (Gmail)"}</span>
                </button>

                {!firebaseReady && (
                  <div className="rounded-xl bg-ivory border border-gold/60 p-3.5 text-xs text-navy space-y-1">
                    <p className="font-bold text-gold-deep flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      Firebase Google OAuth Setup Note
                    </p>
                    <p className="text-navy/80 leading-relaxed">
                      Add <code className="font-mono bg-ivory-soft px-1 rounded">NEXT_PUBLIC_FIREBASE_API_KEY</code>,{" "}
                      <code className="font-mono bg-ivory-soft px-1 rounded">NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN</code>,{" "}
                      <code className="font-mono bg-ivory-soft px-1 rounded">NEXT_PUBLIC_FIREBASE_PROJECT_ID</code>, and{" "}
                      <code className="font-mono bg-ivory-soft px-1 rounded">NEXT_PUBLIC_FIREBASE_APP_ID</code> in{" "}
                      <code className="font-mono bg-ivory-soft px-1 rounded">.env.local</code> to enable Google Gmail
                      OAuth &amp; Firebase password resets. Email/Password Sign-In &amp; Sign-Up work immediately below.
                    </p>
                  </div>
                )}
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-navy/15" />
                <span className="shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-navy/55">
                  Or use Email / Member ID
                </span>
                <div className="flex-grow border-t border-navy/15" />
              </div>

              {/* 2-Tab Auth Switcher */}
              <div
                className="grid grid-cols-2 rounded-xl bg-ivory-soft p-1 border border-navy/15"
                role="tablist"
                aria-label="Member authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === "signin"}
                  onClick={() => {
                    setAuthTab("signin");
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`py-2.5 px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    authTab === "signin" ? "bg-navy text-gold shadow-sm" : "text-navy/75 hover:text-navy"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === "signup"}
                  onClick={() => {
                    setAuthTab("signup");
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`py-2.5 px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    authTab === "signup" ? "bg-navy text-gold shadow-sm" : "text-navy/75 hover:text-navy"
                  }`}
                >
                  Create Account / Sign Up
                </button>
              </div>

              {/* Inline Error & Notice Banners */}
              {authError && (
                <div
                  role="alert"
                  className="bg-navy text-ivory border-2 border-gold rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm"
                >
                  <AlertCircle className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-gold">Authentication Notice</p>
                    <p className="text-ivory/90 mt-0.5">{authError}</p>
                  </div>
                </div>
              )}

              {authNotice && (
                <div className="bg-ivory border-2 border-gold rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-navy">
                  <CheckCircle2 className="w-5 h-5 text-gold-deep shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-navy">Success</p>
                    <p className="text-navy/85 mt-0.5">{authNotice}</p>
                  </div>
                </div>
              )}

              {/* TAB A: SIGN IN */}
              {authTab === "signin" && (
                <div className="space-y-5">
                  {/* Sign In Method Switcher: Password vs Mobile OTP */}
                  <div
                    className="grid grid-cols-2 rounded-xl bg-ivory-soft p-1 border border-navy/15"
                    role="tablist"
                    aria-label="Sign-in method"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={signinMethod === "password"}
                      onClick={() => {
                        setSigninMethod("password");
                        setAuthError(null);
                        setAuthNotice(null);
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        signinMethod === "password" ? "bg-navy text-gold shadow-sm" : "text-navy/75 hover:text-navy"
                      }`}
                    >
                      Password
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={signinMethod === "otp"}
                      onClick={() => {
                        setSigninMethod("otp");
                        setAuthError(null);
                        setAuthNotice(null);
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        signinMethod === "otp" ? "bg-navy text-gold shadow-sm" : "text-navy/75 hover:text-navy"
                      }`}
                    >
                      Mobile OTP
                    </button>
                  </div>

                  {signinMethod === "otp" ? (
                    <div className="space-y-4">
                      <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                            Mobile Number or Member ID *
                          </label>
                          <input
                            type="text"
                            required
                            value={otpIdentifier}
                            onChange={(e) => setOtpIdentifier(e.target.value)}
                            placeholder="e.g., 98290 00000 or SGM-2022-0449"
                            className="w-full bg-ivory border border-navy/25 rounded-lg px-3.5 py-2.5 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={otpSendBusy}
                          onClick={() => void handleRequestOtp()}
                          className="w-full btn-navy py-2.5 px-5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          {otpSendBusy ? "Sending OTP..." : otpRequested ? "Resend OTP" : "Send OTP"}
                        </button>

                        {otpRequested && (
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                              Enter OTP *
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              required
                              maxLength={10}
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value)}
                              placeholder="Enter the passcode"
                              className="w-full bg-ivory border border-navy/25 rounded-lg px-3.5 py-2.5 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
                            />
                            <p className="text-[11px] text-navy/60 mt-1.5 leading-relaxed">
                              Demo mode — enter the passcode your Association office shared with you (default demo
                              code unless an administrator configured one).
                            </p>
                          </div>
                        )}

                        {otpRequested && (
                          <button
                            type="submit"
                            disabled={otpVerifyBusy}
                            className="w-full btn-gold py-3 px-5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                          >
                            <Lock className="w-4 h-4" />
                            {otpVerifyBusy ? "Verifying..." : "Verify & Sign In"}
                          </button>
                        )}
                      </form>
                    </div>
                  ) : (
                  <>
                  <form onSubmit={handleSignInSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1.5">
                        Email or Member ID *
                      </label>
                      <input
                        type="text"
                        required
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="e.g., name@gmail.com or SGM-2022-0449"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3.5 py-2.5 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label className="block text-xs font-bold uppercase tracking-wider text-navy/75">
                          Password *
                        </label>
                        <button
                          type="button"
                          onClick={handleForgotPasswordOpen}
                          className="text-xs font-semibold text-gold-deep hover:text-navy underline underline-offset-4 cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showLoginPassword ? "text" : "password"}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Enter your account password"
                          className="w-full bg-ivory border border-navy/25 rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-navy placeholder:text-navy/45 focus:outline-none focus:border-gold"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={showLoginPassword ? "Hide password" : "Show password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-navy/65 hover:text-navy cursor-pointer"
                        >
                          {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loginBusy}
                      className="w-full btn-gold py-3 px-5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Lock className="w-4 h-4" />
                      {loginBusy ? "Signing In..." : "Sign In to Member Portal"}
                    </button>
                  </form>

                  {/* Inline Forgot Password Reset Box */}
                  {showForgotPassword && (
                    <form
                      onSubmit={handlePasswordResetSubmit}
                      className="rounded-xl bg-ivory border border-gold p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-navy">
                          Reset Password via Email
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowForgotPassword(false)}
                          className="text-xs font-semibold text-navy/65 hover:text-navy cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                      <p className="text-xs text-navy/75">
                        Enter your registered email address to receive a Firebase password reset link.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="email"
                          required
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="registered.email@gmail.com"
                          className="flex-1 bg-ivory-soft border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                        <button
                          type="submit"
                          disabled={resetBusy}
                          className="btn-navy px-4 py-2 rounded-lg text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          {resetBusy ? "Sending..." : "Send Reset Link"}
                        </button>
                      </div>
                    </form>
                  )}
                  </>
                  )}
                </div>
              )}

              {/* TAB B: CREATE ACCOUNT / SIGN UP */}
              {authTab === "signup" && (
                <form onSubmit={handleSignUpSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={signupForm.fullName}
                        onChange={(e) => setSignupForm({ ...signupForm, fullName: e.target.value })}
                        placeholder="e.g., Er. Kavita Meena"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={signupForm.email}
                        onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                        placeholder="name@gmail.com"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        minLength={8}
                        value={signupForm.phone}
                        onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
                        placeholder="+91 98290 00000"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Membership Category *
                      </label>
                      <select
                        value={signupForm.category}
                        onChange={(e) =>
                          setSignupForm({ ...signupForm, category: e.target.value as MembershipCategory })
                        }
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      >
                        {MEMBERSHIP_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Password & Confirm Password */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Password (min 6 chars) *
                      </label>
                      <div className="relative">
                        <input
                          type={showSignupPassword ? "text" : "password"}
                          required
                          minLength={6}
                          value={signupForm.password}
                          onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                          placeholder="Create a strong password"
                          className="w-full bg-ivory border border-navy/25 rounded-lg pl-3 pr-10 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPassword((prev) => !prev)}
                          aria-label={showSignupPassword ? "Hide password" : "Show password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-navy/65 hover:text-navy cursor-pointer"
                        >
                          {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showSignupConfirmPassword ? "text" : "password"}
                          required
                          minLength={6}
                          value={signupForm.confirmPassword}
                          onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })}
                          placeholder="Re-enter password"
                          className="w-full bg-ivory border border-navy/25 rounded-lg pl-3 pr-10 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupConfirmPassword((prev) => !prev)}
                          aria-label={showSignupConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-navy/65 hover:text-navy cursor-pointer"
                        >
                          {showSignupConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Academic Credentials */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Department *
                      </label>
                      <select
                        value={signupForm.department}
                        onChange={(e) => setSignupForm({ ...signupForm, department: e.target.value })}
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-2.5 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Degree *
                      </label>
                      <select
                        value={signupForm.degree}
                        onChange={(e) => setSignupForm({ ...signupForm, degree: e.target.value })}
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-2.5 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      >
                        {DEGREES.map((deg) => (
                          <option key={deg} value={deg}>
                            {deg}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Admission Year *
                      </label>
                      <input
                        type="text"
                        required
                        value={signupForm.admissionYear}
                        onChange={(e) => setSignupForm({ ...signupForm, admissionYear: e.target.value })}
                        placeholder="2022"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-2.5 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Passing Year *
                      </label>
                      <input
                        type="text"
                        required
                        value={signupForm.passingYear}
                        onChange={(e) => setSignupForm({ ...signupForm, passingYear: e.target.value })}
                        placeholder="2026"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-2.5 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  {/* Occupation, Organization & Location */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Occupation *
                      </label>
                      <input
                        type="text"
                        required
                        value={signupForm.occupation}
                        onChange={(e) => setSignupForm({ ...signupForm, occupation: e.target.value })}
                        placeholder="e.g., Software Engineer / Student"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        Organization *
                      </label>
                      <input
                        type="text"
                        required
                        value={signupForm.organization}
                        onChange={(e) => setSignupForm({ ...signupForm, organization: e.target.value })}
                        placeholder="e.g., Engineering College Ajmer"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={signupForm.city}
                        onChange={(e) => setSignupForm({ ...signupForm, city: e.target.value })}
                        placeholder="e.g., Ajmer"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-navy/75 mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        required
                        value={signupForm.state}
                        onChange={(e) => setSignupForm({ ...signupForm, state: e.target.value })}
                        placeholder="e.g., Rajasthan"
                        className="w-full bg-ivory border border-navy/25 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={signupBusy}
                    className="w-full btn-gold py-3 px-5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <UserPlus className="w-4 h-4" />
                    {signupBusy ? "Creating Account..." : "Create Account & Sign Up"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // 3. Authenticated Member Missing Record Fallback
  if (!activeMember) {
    return (
      <div className="bg-ivory-soft text-navy min-h-screen flex items-center justify-center px-4 py-16">
        <div className="card-ivory-elevated rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div className="flex justify-center">
            <EcaLogo size={52} />
          </div>
          {!isLoaded ? (
            <>
              <h1 className="font-editorial text-2xl font-bold text-navy">Loading Member Profile</h1>
              <p className="text-sm text-navy/75">
                Syncing record <strong className="font-mono">{session.memberId}</strong> from the Association CRM...
              </p>
            </>
          ) : (
            <>
              <h1 className="font-editorial text-2xl font-bold text-navy">Member Record Unavailable</h1>
              <p className="text-sm text-navy/75">
                Your session (<span className="font-mono font-semibold">{session.memberId}</span>) could not be matched
                to an active CRM record. Sign out and sign in again to refresh your account.
              </p>
              <button
                type="button"
                onClick={() => void logout()}
                className="btn-navy px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-gold" />
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // 4. Authenticated Member & Student Dashboard
  return (
    <div className="bg-ivory text-navy min-h-screen">
      {/* Header Banner with Panel Mode Switcher & Sign Out */}
      <section className="no-print bg-navy text-ivory py-10 border-b-4 border-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-gold">
                {panelMode === "student" ? (
                  <>
                    <GraduationCap className="w-4 h-4" />
                    Panel 04 · Student Portal &amp; Welfare Hub
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    Panel 03 · Alumni &amp; Member CRM Portal
                  </>
                )}
              </span>
              <h1 className="font-editorial text-3xl sm:text-4xl font-bold mt-2">
                {panelMode === "student"
                  ? language === "hi"
                    ? "छात्र कल्याण, छात्रवृत्ति और मेंटरशिप पोर्टल"
                    : "Student Welfare, Scholarship & Mentorship Panel"
                  : language === "hi"
                  ? "पूर्व छात्र एवं सदस्य डिजिटल पोर्टल"
                  : "Alumni & Member Self-Service Portal"}
              </h1>
              <p className="text-ivory/80 max-w-2xl mt-2 text-sm sm:text-base leading-relaxed">
                {panelMode === "student"
                  ? language === "hi"
                    ? "छात्रवृत्ति सत्यापन, गोपनीय कल्याण सहायता, 1-ऑन-1 मेंटरशिप और ई-पास यहीं ट्रैक करें।"
                    : "Track live scholarship verification pipelines, confidential welfare aid requests, 1-on-1 alumni mentorship bookings, QR event passes, and your Student ID."
                  : language === "hi"
                  ? "अपना डिजिटल सदस्य आईडी कार्ड, प्रमाणपत्र, प्रोफ़ाइल प्रगति और सदस्य मतदान देखें।"
                  : "Access your status-gated Smart Digital ID Card, printable Association Certificate, self-service profile meter, security settings, and support desk."}
              </p>
            </div>

            {/* Panel Mode Switcher & Session Actions */}
            <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
              <div
                className="inline-flex rounded-xl bg-navy-deep p-1 border border-gold/40"
                role="group"
                aria-label="Switch between Alumni / Member Panel and Student Panel"
              >
                <button
                  type="button"
                  onClick={() => handlePanelSwitch("alumni")}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    panelMode === "alumni" ? "bg-gold text-navy" : "text-ivory/80 hover:text-ivory"
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  Alumni / Member Panel
                </button>
                <button
                  type="button"
                  onClick={() => handlePanelSwitch("student")}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    panelMode === "student" ? "bg-gold text-navy" : "text-ivory/80 hover:text-ivory"
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Student Panel
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-2 rounded-lg bg-navy-deep border border-gold/30 text-xs font-semibold text-ivory">
                  {activeMember.fullName} · <span className="font-mono text-gold">{activeMember.id}</span>
                </span>
                {activeMember.status === "Approved" && (
                  <Link
                    href={`/verify/${encodeURIComponent(activeMember.id)}`}
                    className="btn-outline-ivory px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                    Public QR Verification
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="px-3.5 py-2 rounded-lg border border-gold/60 bg-navy-deep text-xs font-bold text-gold hover:bg-gold hover:text-navy transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <section className="no-print border-b border-navy/12 bg-ivory sticky top-20 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex overflow-x-auto gap-2 py-3">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "bg-navy text-ivory border border-gold/60"
                      : "bg-ivory-soft text-navy/80 border border-navy/12 hover:border-gold hover:text-navy"
                  }`}
                >
                  <span className={isActive ? "text-gold" : "text-gold-deep"}>{tab.icon}</span>
                  <span>{tab.label}</span>
                  {typeof tab.badge === "number" && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        isActive ? "bg-gold text-navy" : "bg-navy/10 text-navy"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tab Content */}
      <section className="py-10 max-w-7xl mx-auto px-4 sm:px-6">
        {!isLoaded && (
          <div className="mb-6 card-ivory-elevated rounded-xl px-4 py-3 text-xs font-medium text-navy/75">
            Syncing latest association records from centralized CRM ledger...
          </div>
        )}

        {/* TAB 1: OVERVIEW, DIGITAL ID CARD & SELF-SERVICE PROFILE */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Status-Gated Smart Digital Membership ID Card */}
            <div className="lg:col-span-5 space-y-4">
              {activeMember.status === "Approved" ? (
                <>
                  <div className="card-navy rounded-2xl p-6 sm:p-7 shadow-xl relative overflow-hidden">
                    <div className="flex items-start justify-between gap-3 pb-5 border-b border-ivory/15">
                      <div className="flex items-center gap-3">
                        <EcaLogo size={46} />
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.18em] text-gold font-bold">
                            ECA Meena Association
                          </p>
                          <h2 className="font-editorial text-lg font-bold text-ivory">
                            Smart Digital Member ID
                          </h2>
                        </div>
                      </div>
                      <span className="badge-gold-on-navy px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider">
                        {activeMember.status}
                      </span>
                    </div>

                    <div className="py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                      <div className="flex items-start gap-3.5">
                        {activeMember.avatarDataUrl ? (
                          <img
                            src={activeMember.avatarDataUrl}
                            alt={activeMember.fullName}
                            className="w-16 h-16 rounded-xl object-cover border-2 border-gold shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-navy-deep border-2 border-gold/60 text-gold font-editorial font-bold text-xl flex items-center justify-center shrink-0">
                            {activeMember.fullName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <span className="inline-block px-2.5 py-0.5 rounded bg-gold text-navy text-[11px] font-bold uppercase tracking-wider">
                            {activeMember.category}
                          </span>
                          <h3 className="font-editorial text-2xl font-bold text-ivory leading-tight">
                            {activeMember.fullName}
                          </h3>
                          <p className="text-xs text-ivory/80 font-medium">
                            {activeMember.designation} · {activeMember.organization}
                          </p>
                          <p className="font-mono text-sm font-bold text-gold tracking-wider pt-0.5">
                            {activeMember.id}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-center gap-1.5 shrink-0">
                        <QrCodeMatrix value={activeMember.id} size={104} inverted />
                        <span className="text-[10px] text-ivory/65 uppercase tracking-widest">Scan to Verify</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-5 border-t border-ivory/15 text-xs">
                      <div>
                        <p className="text-ivory/55 uppercase tracking-wider text-[10px]">Batch &amp; Dept</p>
                        <p className="text-ivory font-semibold mt-0.5">
                          {activeMember.admissionYear || "—"}–{activeMember.passingYear || activeMember.batchYear} ·{" "}
                          {activeMember.department}
                        </p>
                      </div>
                      <div>
                        <p className="text-ivory/55 uppercase tracking-wider text-[10px]">City / State</p>
                        <p className="text-ivory font-semibold mt-0.5">
                          {activeMember.city}, {activeMember.state}
                        </p>
                      </div>
                      <div>
                        <p className="text-ivory/55 uppercase tracking-wider text-[10px]">Degree &amp; Group</p>
                        <p className="text-ivory font-semibold mt-0.5">
                          {activeMember.degree} · {activeMember.professionGroup}
                        </p>
                      </div>
                      <div>
                        <p className="text-ivory/55 uppercase tracking-wider text-[10px]">Member Since</p>
                        <p className="text-ivory font-semibold mt-0.5">{activeMember.joinedDate}</p>
                      </div>
                    </div>
                  </div>

                  {/* Card Action Buttons */}
                  <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Link
                      href={`/verify/${encodeURIComponent(activeMember.id)}`}
                      className="btn-gold px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Verify ID (/verify/{activeMember.id})
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShowCertificateModal(true)}
                      className="btn-navy px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-gold" />
                      View &amp; Print Certificate
                    </button>
                  </div>

                  {/* Share Verified Credential on LinkedIn & WhatsApp */}
                  <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-ivory-soft border border-navy/12 rounded-xl px-4 py-2.5 text-xs">
                    <span className="font-semibold text-navy/80 inline-flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-gold-deep" />
                      Share Verified Credential:
                    </span>
                    <div className="flex items-center gap-2">
                      <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                          `${typeof window !== "undefined" ? window.location.origin : "https://eca-meena-alumini.vercel.app"}/verify/${encodeURIComponent(activeMember.id)}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 rounded-lg bg-navy text-ivory font-semibold hover:bg-navy-deep transition-colors"
                      >
                        LinkedIn
                      </a>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Verified Member of GT ECA Meena Educational & Welfare Association (${activeMember.id}): ${typeof window !== "undefined" ? window.location.origin : "https://eca-meena-alumini.vercel.app"}/verify/${encodeURIComponent(activeMember.id)}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 rounded-lg border border-gold bg-gold/20 text-navy font-semibold hover:bg-gold/35 transition-colors"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </>
              ) : (
                /* Status Gate Notice when status !== "Approved" */
                (() => {
                  const notice = getStatusNoticeCopy(activeMember.status);
                  return (
                    <div className="card-ivory-elevated rounded-2xl p-6 sm:p-7 border-2 border-gold space-y-5 shadow-md">
                      <div className="flex items-start justify-between gap-3 pb-4 border-b border-navy/15">
                        <div className="flex items-center gap-3">
                          <EcaLogo size={46} />
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.18em] text-gold-deep font-bold">
                              Digital ID Status Gate
                            </p>
                            <h2 className="font-editorial text-lg font-bold text-navy">{notice.headline}</h2>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-navy text-gold text-[11px] font-bold uppercase tracking-wider">
                          {activeMember.status}
                        </span>
                      </div>

                      <div className="bg-ivory rounded-xl p-4 border border-navy/15 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-editorial text-xl font-bold text-navy">{activeMember.fullName}</h3>
                          <span className="font-mono text-xs font-bold text-gold-deep">{activeMember.id}</span>
                        </div>
                        <p className="text-xs text-navy/75">
                          {activeMember.category} · {activeMember.admissionYear || "—"}–
                          {activeMember.passingYear || activeMember.batchYear} · {activeMember.department}
                        </p>
                        <p className="text-xs text-navy/70">
                          {activeMember.city}, {activeMember.state}
                        </p>
                      </div>

                      <div className="bg-navy text-ivory rounded-xl p-4 border border-gold/50 space-y-2.5">
                        <div className="flex items-start gap-2.5">
                          <ShieldAlert className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                          <div className="space-y-1.5 text-xs leading-relaxed">
                            <p className="font-semibold text-ivory">{notice.explanation}</p>
                            <p className="text-ivory/80">{notice.nextStep}</p>
                          </div>
                        </div>
                        {activeMember.rejectionReason && (
                          <div className="mt-2 pt-2.5 border-t border-ivory/15 text-xs">
                            <span className="text-[10px] uppercase tracking-wider font-bold text-gold block">
                              Committee / Governance Reason
                            </span>
                            <p className="text-ivory font-medium mt-0.5">{activeMember.rejectionReason}</p>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveTab("notifications")}
                          className="btn-navy px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <HelpCircle className="w-4 h-4 text-gold" />
                          Contact Support Desk
                        </button>
                        <Link
                          href={`/verify/${encodeURIComponent(activeMember.id)}`}
                          className="btn-outline-navy px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2"
                        >
                          <ShieldCheck className="w-4 h-4 text-gold-deep" />
                          Check Registry Status
                        </Link>
                      </div>
                    </div>
                  );
                })()
              )}

              {/* Inline Update / Save Password Card */}
              <form onSubmit={handleSaveNewPassword} className="no-print card-ivory rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-3">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-gold-deep" />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gold-deep block">
                        Account Security
                      </span>
                      <h3 className="font-editorial text-lg font-bold text-navy">Update / Save Password</h3>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-navy/75 leading-relaxed">
                  Set or rotate your portal password for direct Email or Member ID sign-in alongside Google (Gmail) OAuth.
                </p>

                {passwordSaveError && (
                  <div className="bg-navy text-ivory border border-gold rounded-lg p-3 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-gold shrink-0" />
                    <span>{passwordSaveError}</span>
                  </div>
                )}

                {passwordSaveSuccess && (
                  <div className="bg-ivory-soft border border-gold rounded-lg p-3 text-xs text-navy flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-gold-deep shrink-0" />
                    <span>{passwordSaveSuccess}</span>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                      New Password (min 6 chars)
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        minLength={6}
                        required
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full bg-ivory-soft border border-navy/20 rounded-lg pl-3 pr-10 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-navy/65 hover:text-navy cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type={showNewPassword ? "text" : "password"}
                      minLength={6}
                      required
                      value={confirmNewPasswordInput}
                      onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={passwordSaveBusy}
                  className="w-full btn-navy py-2.5 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5 text-gold" />
                  {passwordSaveBusy ? "Saving Password..." : "Save Account Password"}
                </button>
              </form>
            </div>

            {/* Right Column: Quick KPIs + Self-Service Profile & Completion Meter */}
            <div className="lg:col-span-7 space-y-6">
              {/* Quick Summary KPI Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("applications")}
                  className="card-ivory-elevated rounded-xl p-4 text-left hover:border-gold transition-colors cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">Scholarships</p>
                  <p className="font-editorial text-2xl font-bold text-navy mt-1">{memberScholarships.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("applications")}
                  className="card-ivory-elevated rounded-xl p-4 text-left hover:border-gold transition-colors cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">Welfare Cases</p>
                  <p className="font-editorial text-2xl font-bold text-navy mt-1">{memberWelfareRequests.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("mentorship")}
                  className="card-ivory-elevated rounded-xl p-4 text-left hover:border-gold transition-colors cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">Event Passes</p>
                  <p className="font-editorial text-2xl font-bold text-navy mt-1">{memberEventPasses.length}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("notifications")}
                  className="card-ivory-elevated rounded-xl p-4 text-left hover:border-gold transition-colors cursor-pointer"
                >
                  <p className="text-[11px] uppercase tracking-wider font-bold text-navy/65">Unread Alerts</p>
                  <p className="font-editorial text-2xl font-bold text-navy mt-1">{unreadNotificationsCount}</p>
                </button>
              </div>

              {/* Self-Service Profile Completion Meter & Verification Badges */}
              <div className="card-ivory rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-gold-deep">
                      Self-Service CRM Profile
                    </span>
                    <h3 className="font-editorial text-xl font-bold text-navy">
                      Profile Completion &amp; Verification
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsEditingProfile((prev) => !prev)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      isEditingProfile ? "btn-outline-navy" : "btn-gold"
                    }`}
                  >
                    {isEditingProfile ? (
                      <>
                        <X className="w-3.5 h-3.5" />
                        Cancel Edit
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Profile
                      </>
                    )}
                  </button>
                </div>

                {/* Progress Bar + Verification Badges */}
                <div className="bg-ivory-soft rounded-xl p-4 border border-navy/12 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy">Profile Completion Meter</span>
                    <span className="font-mono text-sm font-bold text-gold-deep">
                      {activeMember.profileCompletion}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-navy/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gold transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, activeMember.profileCompletion))}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                        activeMember.mobileVerified
                          ? "bg-navy text-gold border border-gold/50"
                          : "bg-ivory text-navy/70 border border-navy/20"
                      }`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {activeMember.mobileVerified ? "Mobile Verified" : "Mobile Unverified"}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                        activeMember.emailVerified
                          ? "bg-navy text-gold border border-gold/50"
                          : "bg-ivory text-navy/70 border border-navy/20"
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {activeMember.emailVerified ? "Email Verified" : "Email Unverified"}
                    </span>
                    {activeMember.isMentor && (
                      <span className="badge-gold px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-gold-deep" />
                        Verified Mentor
                      </span>
                    )}
                    {activeMember.isBloodDonor && (
                      <span className="badge-gold px-3 py-1 rounded-full text-xs font-semibold">
                        Blood Donor ({activeMember.bloodGroup || "Registered"})
                      </span>
                    )}
                    <span className="px-3 py-1 rounded-full border border-navy/20 bg-ivory text-xs font-semibold text-navy/80 inline-flex items-center gap-1">
                      <Lock className="w-3 h-3 text-gold-deep" />
                      {activeMember.privacyPublicDirectory ? "Public Directory Listed" : "Private Profile"}
                    </span>
                  </div>
                </div>

                {/* Inline Edit Profile Form OR Read-only Profile View */}
                {isEditingProfile ? (
                  <form onSubmit={handleSaveProfile} className="space-y-4 pt-2 border-t border-navy/10">
                    <div className="flex flex-wrap items-center gap-4 p-3.5 rounded-xl bg-ivory-soft border border-navy/12">
                      {editForm.avatarDataUrl ? (
                        <img
                          src={editForm.avatarDataUrl}
                          alt="Member portrait preview"
                          className="w-16 h-16 rounded-xl object-cover border-2 border-gold shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-navy text-gold font-editorial font-bold text-xl flex items-center justify-center shrink-0">
                          {activeMember.fullName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="space-y-1.5 flex-1 min-w-[200px]">
                        <p className="text-xs font-bold text-navy">
                          {language === "hi" ? "सदस्य आईडी फ़ोटो (अधिकतम 150 KB)" : "Digital ID Portrait Photo (auto-resized <= 150 KB)"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="btn-navy px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                            <Camera className="w-3.5 h-3.5 text-gold" />
                            <span>{editForm.avatarDataUrl ? "Change Photo" : "Upload Photo"}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="sr-only"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const dataUrl = await compressAvatarFile(file);
                                  setEditForm((prev) => ({ ...prev, avatarDataUrl: dataUrl }));
                                  notify("Photo compressed and ready. Click Save Profile Changes.");
                                } catch (err) {
                                  notify(err instanceof Error ? err.message : "Could not process image.");
                                }
                              }}
                            />
                          </label>
                          {editForm.avatarDataUrl && (
                            <button
                              type="button"
                              onClick={() => setEditForm((prev) => ({ ...prev, avatarDataUrl: "" }))}
                              className="btn-outline-navy px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={editForm.fullName}
                          onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Contact Mobile
                        </label>
                        <input
                          type="text"
                          value={editForm.phone}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                          placeholder="+91 98XXXXXXXX"
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={editForm.email}
                          onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                          placeholder="name@example.com"
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Branch / Department *
                        </label>
                        <input
                          type="text"
                          required
                          value={editForm.department}
                          onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Batch / Passing Year *
                        </label>
                        <input
                          type="text"
                          required
                          value={editForm.passingYear}
                          onChange={(e) => setEditForm({ ...editForm, passingYear: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Academic Aggregate (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.1"
                          value={editForm.academicPercentage}
                          onChange={(e) => setEditForm({ ...editForm, academicPercentage: e.target.value })}
                          placeholder="e.g., 78.5"
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Annual Family Income (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editForm.familyIncomeInr}
                          onChange={(e) => setEditForm({ ...editForm, familyIncomeInr: e.target.value })}
                          placeholder="e.g., 250000"
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Profession Group
                        </label>
                        <select
                          value={editForm.professionGroup}
                          onChange={(e) =>
                            setEditForm({ ...editForm, professionGroup: e.target.value as MemberProfessionGroup })
                          }
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        >
                          <option value="Engineer">Engineer</option>
                          <option value="Government Officer">Government Officer</option>
                          <option value="Entrepreneur">Entrepreneur</option>
                          <option value="Teacher / Professor">Teacher / Professor</option>
                          <option value="Doctor">Doctor</option>
                          <option value="Corporate Professional">Corporate Professional</option>
                          <option value="Student">Student</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Occupation *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={editForm.occupation}
                          onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Organization *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={1}
                          value={editForm.organization}
                          onChange={(e) => setEditForm({ ...editForm, organization: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Designation *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={1}
                          value={editForm.designation}
                          onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          LinkedIn URL
                        </label>
                        <input
                          type="text"
                          value={editForm.linkedinUrl}
                          onChange={(e) => setEditForm({ ...editForm, linkedinUrl: e.target.value })}
                          placeholder="https://linkedin.com/in/..."
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Full Address
                        </label>
                        <input
                          type="text"
                          value={editForm.address}
                          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                          placeholder="Village / Colony, Tehsil, District..."
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={1}
                          value={editForm.city}
                          onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          State *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={1}
                          value={editForm.state}
                          onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                          className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="flex items-center gap-2 text-xs font-semibold text-navy bg-ivory-soft p-2.5 rounded-lg border border-navy/12 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.isMentor}
                          onChange={(e) => setEditForm({ ...editForm, isMentor: e.target.checked })}
                          className="accent-navy"
                        />
                        <span>Available as Mentor</span>
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-navy bg-ivory-soft p-2.5 rounded-lg border border-navy/12 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editForm.isBloodDonor}
                          onChange={(e) => setEditForm({ ...editForm, isBloodDonor: e.target.checked })}
                          className="accent-navy"
                        />
                        <span>Blood Donor Volunteer</span>
                      </label>
                      <input
                        type="text"
                        value={editForm.bloodGroup}
                        onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })}
                        placeholder="Blood Group (e.g. O+)"
                        className="bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-xs text-navy focus:outline-none focus:border-gold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                        Skills (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={editForm.skillsText}
                        onChange={(e) => setEditForm({ ...editForm, skillsText: e.target.value })}
                        placeholder="Distributed Systems, Mentorship, Cloud"
                        className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                        Bio
                      </label>
                      <textarea
                        rows={3}
                        value={editForm.bio}
                        onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                        className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 text-xs font-semibold text-navy cursor-pointer bg-ivory-soft p-3 rounded-lg border border-navy/12">
                      <input
                        type="checkbox"
                        checked={editForm.privacyPublicDirectory}
                        onChange={(e) =>
                          setEditForm({ ...editForm, privacyPublicDirectory: e.target.checked })
                        }
                        className="accent-navy"
                      />
                      <span>
                        Show my name, batch, and role in the Public Alumni Directory (phone/email remain private)
                      </span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-ivory-soft p-3 rounded-lg border border-navy/12">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Phone Number Visibility
                        </label>
                        <select
                          value={editForm.phoneVisibility}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              phoneVisibility: e.target.value as "public" | "on_request",
                            })
                          }
                          className="w-full bg-ivory border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        >
                          <option value="public">Public in Directory</option>
                          <option value="on_request">Share Only On Request</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                          Email Visibility
                        </label>
                        <select
                          value={editForm.emailVisibility}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              emailVisibility: e.target.value as "public" | "on_request",
                            })
                          }
                          className="w-full bg-ivory border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                        >
                          <option value="public">Public in Directory</option>
                          <option value="on_request">Share Only On Request</option>
                        </select>
                      </div>
                      <p className="sm:col-span-2 text-[11px] text-navy/60 leading-relaxed">
                        &quot;Public in Directory&quot; shows your real number/email to other signed-in members.
                        &quot;Share Only On Request&quot; keeps it masked — other members can send you a contact
                        request instead, and you can reply directly or switch this to Public later.
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="btn-outline-navy px-4 py-2 rounded-lg text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingProfile}
                        className="btn-gold px-5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {isSavingProfile ? "Saving..." : "Save Profile Changes"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="bg-ivory-soft rounded-xl p-3.5 border border-navy/10 space-y-1">
                        <p className="text-navy/55 uppercase font-bold text-[10px]">Academic Record</p>
                        <p className="font-semibold text-navy">{activeMember.college}</p>
                        <p className="text-navy/80">
                          {activeMember.degree} ({activeMember.department}) · {activeMember.admissionYear || "—"}–
                          {activeMember.passingYear || activeMember.batchYear}
                        </p>
                      </div>
                      <div className="bg-ivory-soft rounded-xl p-3.5 border border-navy/10 space-y-1">
                        <p className="text-navy/55 uppercase font-bold text-[10px]">Professional Role</p>
                        <p className="font-semibold text-navy">{activeMember.designation}</p>
                        <p className="text-navy/80">
                          {activeMember.occupation} · {activeMember.organization}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-navy/80 leading-relaxed">
                      {activeMember.bio || "Registered member of the ECA Meena Educational & Welfare Association."}
                    </p>

                    {activeMember.linkedinUrl && (
                      <div className="text-xs">
                        <a
                          href={activeMember.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-navy underline underline-offset-4 hover:text-gold-deep"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-gold-deep" />
                          {activeMember.linkedinUrl}
                        </a>
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-navy/60 mb-2">
                        Core Skills &amp; Contribution Areas
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {activeMember.skills.length > 0 ? (
                          activeMember.skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-3 py-1 rounded-lg bg-ivory-soft border border-navy/15 text-xs font-medium text-navy"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-navy/60">No skills listed yet. Click Edit Profile to add.</span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-navy/10 text-xs">
                      <div className="bg-ivory-soft rounded-xl p-3.5 border border-navy/10">
                        <p className="text-navy/55 uppercase font-bold text-[10px]">Private Contact (Member Only)</p>
                        <p className="font-semibold text-navy mt-1">{activeMember.email}</p>
                        <p className="text-navy/75 mt-0.5">{activeMember.phone || "No mobile added yet"}</p>
                      </div>
                      <div className="bg-ivory-soft rounded-xl p-3.5 border border-navy/10">
                        <p className="text-navy/55 uppercase font-bold text-[10px]">Quick Portal Actions</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <Link
                            href="/education"
                            className="text-navy font-semibold underline underline-offset-4 hover:text-gold-deep"
                          >
                            Apply Scholarship
                          </Link>
                          <span className="text-navy/30">·</span>
                          <Link
                            href="/welfare"
                            className="text-navy font-semibold underline underline-offset-4 hover:text-gold-deep"
                          >
                            Request Aid
                          </Link>
                          <span className="text-navy/30">·</span>
                          <Link
                            href="/donate"
                            className="text-navy font-semibold underline underline-offset-4 hover:text-gold-deep"
                          >
                            Donate
                          </Link>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Member Participation & AGM Governance Polls */}
              {db.polls && db.polls.length > 0 && (
                <div className="card-ivory rounded-2xl p-6 space-y-5 border border-navy/15">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3.5">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-gold-deep">
                        <Vote className="w-3.5 h-3.5" />
                        {language === "hi" ? "सदस्य मतदान एवं आम सभा प्रस्ताव" : "Member Participation & AGM Voting"}
                      </span>
                      <h3 className="font-editorial text-xl font-bold text-navy mt-0.5">
                        Active Association Resolutions ({db.polls.length})
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-navy/8 border border-navy/15 text-[11px] font-semibold text-navy">
                      1 Verified Member = 1 Ballot
                    </span>
                  </div>

                  <div className="space-y-5">
                    {db.polls.map((poll) => {
                      const totalVotes = Math.max(
                        1,
                        poll.options.reduce((sum, opt) => sum + opt.votes, 0)
                      );
                      const hasVoted = poll.votedMemberIds.includes(activeMember.id);
                      const isBusy = voteBusyPollId === poll.id;

                      return (
                        <div
                          key={poll.id}
                          className="rounded-xl bg-ivory-soft border border-navy/12 p-4 sm:p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="badge-gold px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                              {poll.category || "AGM Resolution"}
                            </span>
                            <span className="text-[11px] text-navy/65 font-mono">
                              Closes: {poll.closesAt} · {poll.options.reduce((s, o) => s + o.votes, 0)} votes
                            </span>
                          </div>
                          <h4 className="font-editorial text-base sm:text-lg font-bold text-navy">
                            {poll.question}
                          </h4>
                          <p className="text-xs text-navy/75 leading-relaxed">{poll.description}</p>

                          <div className="space-y-2 pt-1">
                            {poll.options.map((opt) => {
                              const pct = Math.round((opt.votes / totalVotes) * 100);
                              const isOpen = (poll.status ?? "Open") === "Open";
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  disabled={hasVoted || !isOpen || isBusy}
                                  onClick={() => handleVotePoll(poll.id, opt.id)}
                                  className={`w-full text-left rounded-lg border p-3 transition-colors ${
                                    hasVoted || !isOpen
                                      ? "bg-ivory border-navy/15 cursor-default"
                                      : "bg-ivory border-navy/20 hover:border-gold cursor-pointer"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-navy mb-1.5">
                                    <span>{opt.label}</span>
                                    <span className="font-mono text-navy/75 shrink-0">
                                      {pct}% ({opt.votes})
                                    </span>
                                  </div>
                                  <div className="w-full h-2 rounded-full bg-navy/10 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-gold transition-all duration-300"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-navy/70 pt-1">
                            <span>
                              {hasVoted
                                ? "Your ballot is verified and locked on the ledger."
                                : (poll.status ?? "Open") === "Open"
                                ? "Tap an option above to cast your verified vote."
                                : "This resolution is closed."}
                            </span>
                            {hasVoted && (
                              <span className="inline-flex items-center gap-1 text-gold-deep font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Voted
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: STUDENT PANEL — SCHOLARSHIPS & WELFARE REQUESTS TRACKER */}
        {activeTab === "applications" && (
          <div className="space-y-10">
            {/* Student Panel Quick Summary Bar */}
            <div className="card-navy rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">
                  Panel 04 · Student Tracker &amp; Quick Access
                </span>
                <h2 className="font-editorial text-2xl font-bold text-ivory mt-1">
                  {activeMember.fullName} — Academic Aid &amp; Engagement Hub
                </h2>
                <p className="text-xs text-ivory/75 mt-1">
                  Track committee review stages or jump directly to Mentorship Bookings ({memberMentorships.length}),
                  Event QR Passes ({memberEventPasses.length}), and Donation Receipts ({memberDonations.length}).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link href="/education" className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Education Hub
                </Link>
                <Link
                  href="/welfare"
                  className="btn-outline-ivory px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-gold" />
                  Welfare Desk
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab("mentorship")}
                  className="btn-outline-ivory px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarCheck className="w-3.5 h-3.5 text-gold" />
                  Mentorship, Passes &amp; Receipts
                </button>
              </div>
            </div>

            {/* Personalized Eligible Schemes Based on Student Profile */}
            <div className="card-ivory-elevated rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Personalized Scheme Eligibility
                  </span>
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-navy mt-0.5">
                    Scholarships &amp; Schemes You Are Eligible For
                  </h2>
                  <p className="text-xs text-navy/70 mt-0.5">
                    Matched against {activeMember.fullName}&rsquo;s profile
                    {typeof activeMember.academicPercentage === "number"
                      ? ` (${activeMember.academicPercentage}% score`
                      : " (add Academic % & Family Income in your profile for exact filtering"}
                    {typeof activeMember.familyIncomeInr === "number"
                      ? ` · ₹${activeMember.familyIncomeInr.toLocaleString("en-IN")} family income)`
                      : typeof activeMember.academicPercentage === "number"
                      ? ")"
                      : ")"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("overview");
                    setIsEditingProfile(true);
                  }}
                  className="btn-outline-navy px-3.5 py-2 rounded-lg text-xs cursor-pointer"
                >
                  Update Academic % &amp; Income
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {db.scholarships.map((sch) => {
                  const pct = activeMember.academicPercentage;
                  const inc = activeMember.familyIncomeInr;
                  const pctOk = typeof pct !== "number" || pct >= sch.minPercentage;
                  const incOk = typeof inc !== "number" || inc <= sch.maxFamilyIncomeInr;
                  const girlsMatch =
                    sch.category !== "Girls Empowerment" ||
                    (activeMember.gender || "").toLowerCase() !== "male";
                  const isEligible = pctOk && incOk && girlsMatch;
                  const alreadyApplied = memberScholarships.some((a) => a.scholarshipId === sch.id);

                  return (
                    <div key={sch.id} className="card-ivory rounded-xl p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="px-2 py-0.5 rounded-full badge-gold text-[10px] font-bold">
                            {sch.category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              alreadyApplied
                                ? "bg-navy text-gold"
                                : isEligible
                                ? "bg-gold text-navy"
                                : "bg-ivory-soft text-navy/60 border border-navy/15"
                            }`}
                          >
                            {alreadyApplied ? "Applied" : isEligible ? "Eligible" : "Criteria Mismatch"}
                          </span>
                        </div>
                        <h3 className="font-editorial text-base font-bold text-navy">{sch.title}</h3>
                        <p className="text-xs text-navy/70 mt-1">
                          Grant: <strong>₹{sch.amountInr.toLocaleString("en-IN")}</strong> · Min {sch.minPercentage}% ·
                          Max Income ₹{(sch.maxFamilyIncomeInr / 100000).toFixed(1)}L
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-navy/10 text-xs">
                        <span className="text-navy/60">Deadline: {sch.deadline}</span>
                        <Link
                          href="/education#scholarships-grid"
                          className="font-bold text-navy hover:text-gold-deep underline underline-offset-4"
                        >
                          {alreadyApplied ? "Track Above" : "Apply Now →"}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scholarship Applications */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Education Wing Tracking
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Scholarship Applications ({memberScholarships.length})
                  </h2>
                </div>
                <Link href="/education" className="btn-navy px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-gold" />
                  Apply for Scholarship
                </Link>
              </div>

              {memberScholarships.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-8 text-center">
                  <p className="font-editorial text-lg font-bold text-navy">
                    No scholarship applications found for {activeMember.fullName}
                  </p>
                  <p className="text-sm text-navy/70 mt-1">
                    Use the Smart Eligibility Finder in the{" "}
                    <Link href="/education" className="font-semibold underline text-navy">
                      Education Hub
                    </Link>{" "}
                    to submit a new application.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {memberScholarships.map((app) => {
                    const isRejected = app.status === "Rejected";
                    const currentIdx = SCHOLARSHIP_PIPELINE.indexOf(app.status);
                    return (
                      <div key={app.id} className="card-ivory rounded-2xl p-6 space-y-5">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-navy/10 pb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="font-mono text-xs font-bold text-navy/70">{app.id}</span>
                              <span className="badge-gold px-2.5 py-0.5 rounded-full text-xs font-bold">
                                {app.status}
                              </span>
                              {app.reviewedBy && (
                                <span className="text-xs text-navy/65">Reviewed by: {app.reviewedBy}</span>
                              )}
                            </div>
                            <h3 className="font-editorial text-xl font-bold text-navy">{app.scholarshipTitle}</h3>
                            <p className="text-xs text-navy/70 mt-1">
                              Batch: {app.batchOrYear} · Academic Score: {app.percentage}% · Submitted: {app.submittedAt}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Link
                              href={`/verify/${encodeURIComponent(app.receiptCode)}`}
                              className="btn-outline-navy px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 text-gold-deep" />
                              Verify {app.receiptCode}
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadReceipt(
                                  "SCHOLARSHIP APPLICATION RECEIPT",
                                  [
                                    `Application ID: ${app.id}`,
                                    `Receipt Code: ${app.receiptCode}`,
                                    `Applicant: ${app.studentName} (${app.memberId})`,
                                    `Program: ${app.scholarshipTitle}`,
                                    `Status: ${app.status}`,
                                    `Submitted Date: ${app.submittedAt}`,
                                  ],
                                  `${app.receiptCode}.txt`
                                )
                              }
                              className="btn-gold px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download Receipt
                            </button>
                          </div>
                        </div>

                        {isRejected ? (
                          <div className="bg-navy text-ivory rounded-xl p-4 border border-gold/40 text-xs flex items-center gap-3">
                            <Clock className="w-4 h-4 text-gold shrink-0" />
                            <span>
                              Application status is currently marked <strong>Rejected</strong>. Contact the Education
                              Committee desk for re-evaluation guidelines.
                            </span>
                          </div>
                        ) : (
                          <div>
                            <p className="text-[11px] uppercase tracking-wider font-bold text-navy/60 mb-3">
                              Verification &amp; Disbursement Pipeline
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                              {SCHOLARSHIP_PIPELINE.map((step, idx) => {
                                const completed = idx <= currentIdx;
                                const current = idx === currentIdx;
                                return (
                                  <div
                                    key={step}
                                    className={`rounded-xl p-3 border text-xs transition-colors ${
                                      current
                                        ? "bg-navy text-ivory border-gold"
                                        : completed
                                        ? "bg-gold/15 text-navy border-gold/50"
                                        : "bg-ivory-soft text-navy/45 border-navy/10"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="font-mono text-[10px] font-bold">0{idx + 1}</span>
                                      {completed && (
                                        <CheckCircle2
                                          className={`w-3.5 h-3.5 ${current ? "text-gold" : "text-gold-deep"}`}
                                        />
                                      )}
                                    </div>
                                    <p className="font-semibold leading-snug">{step}</p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-xs text-navy/70">
                          <span className="font-semibold text-navy">Uploaded Documents:</span>
                          {app.documentsUploaded.map((doc) => (
                            <span
                              key={doc}
                              className="px-2.5 py-0.5 rounded bg-ivory-soft border border-navy/15 font-mono text-[11px]"
                            >
                              {doc}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Welfare Requests */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Confidential Student Aid Desk
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Welfare &amp; Emergency Requests ({memberWelfareRequests.length})
                  </h2>
                </div>
                <Link href="/welfare" className="btn-outline-navy px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-gold-deep" />
                  Submit New Welfare Request
                </Link>
              </div>

              {memberWelfareRequests.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-8 text-center">
                  <p className="font-editorial text-lg font-bold text-navy">
                    No active welfare assistance requests for {activeMember.fullName}
                  </p>
                  <p className="text-sm text-navy/70 mt-1">
                    Exam fee, hostel, laptop, and confidential emergency educational aid requests submitted via{" "}
                    <Link href="/welfare" className="font-semibold underline text-navy">
                      Welfare Desk
                    </Link>{" "}
                    appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {memberWelfareRequests.map((req) => {
                    const currentIdx = WELFARE_PIPELINE.indexOf(req.status);
                    return (
                      <div key={req.id} className="card-ivory rounded-2xl p-6 space-y-5">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-navy/10 pb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="font-mono text-xs font-bold text-navy/70">{req.id}</span>
                              <span className="badge-gold px-2.5 py-0.5 rounded-full text-xs font-bold">
                                {req.status}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-navy text-gold text-[11px] font-semibold">
                                {req.urgency}
                              </span>
                              {req.privateConfidential && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-navy/70 font-medium">
                                  <Lock className="w-3 h-3 text-gold-deep" />
                                  Confidential Case
                                </span>
                              )}
                            </div>
                            <h3 className="font-editorial text-xl font-bold text-navy">
                              {req.category} — ₹{req.amountRequestedInr.toLocaleString("en-IN")}
                            </h3>
                            <p className="text-xs text-navy/70 mt-1">
                              Assigned Desk: {req.assignedMember} · Submitted: {req.submittedAt}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadReceipt(
                                "WELFARE ASSISTANCE CASE SLIP",
                                [
                                  `Case ID: ${req.id}`,
                                  `Applicant: ${req.studentName} (${req.memberId})`,
                                  `Category: ${req.category}`,
                                  `Requested Amount: INR ${req.amountRequestedInr.toLocaleString("en-IN")}`,
                                  `Urgency: ${req.urgency}`,
                                  `Assigned Officer: ${req.assignedMember}`,
                                  `Current Status: ${req.status}`,
                                ],
                                `${req.id}-acknowledgement.txt`
                              )
                            }
                            className="btn-outline-navy px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-gold-deep" />
                            Download Case Slip
                          </button>
                        </div>

                        <p className="text-sm text-navy/80">{req.summary}</p>

                        <div>
                          <p className="text-[11px] uppercase tracking-wider font-bold text-navy/60 mb-3">
                            Welfare Resolution Pipeline
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            {WELFARE_PIPELINE.map((step, idx) => {
                              const completed = idx <= currentIdx;
                              const current = idx === currentIdx;
                              return (
                                <div
                                  key={step}
                                  className={`rounded-xl p-3 border text-xs ${
                                    current
                                      ? "bg-navy text-ivory border-gold"
                                      : completed
                                      ? "bg-gold/15 text-navy border-gold/50"
                                      : "bg-ivory-soft text-navy/45 border-navy/10"
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-mono text-[10px] font-bold">0{idx + 1}</span>
                                    {completed && (
                                      <CheckCircle2
                                        className={`w-3.5 h-3.5 ${current ? "text-gold" : "text-gold-deep"}`}
                                      />
                                    )}
                                  </div>
                                  <p className="font-semibold leading-snug">{step}</p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MENTORSHIP BOOKINGS, EVENT QR PASSES & DONATION RECEIPTS */}
        {activeTab === "mentorship" && (
          <div className="space-y-10">
            {/* QR Event Passes */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    QR Check-in Passes
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Registered Event QR Passes ({memberEventPasses.length})
                  </h2>
                </div>
                <Link href="/opportunities" className="btn-navy px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-gold" />
                  Explore Upcoming Events
                </Link>
              </div>

              {memberEventPasses.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-6 text-sm text-navy/75">
                  No event passes registered yet for {activeMember.fullName}. Register for seminars and annual meets in{" "}
                  <Link href="/opportunities" className="font-semibold underline text-navy">
                    Careers &amp; Events
                  </Link>
                  .
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {memberEventPasses.map((pass) => (
                    <div
                      key={pass.id}
                      className="card-ivory rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 border-l-4 border-l-gold"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="badge-gold px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                            {pass.checkedIn ? "Checked In" : "Confirmed Pass"}
                          </span>
                          <span className="font-mono text-xs font-bold text-navy/75">{pass.passCode}</span>
                        </div>
                        <h3 className="font-editorial text-lg font-bold text-navy">{pass.eventTitle}</h3>
                        <p className="text-xs text-navy/70">
                          Attendee: {pass.attendeeName} · Registered: {pass.registeredAt}
                        </p>
                        <div className="pt-2">
                          <Link
                            href={`/verify/${encodeURIComponent(pass.passCode)}`}
                            className="text-xs font-semibold text-navy underline underline-offset-4 hover:text-gold-deep"
                          >
                            Verify Pass QR →
                          </Link>
                        </div>
                      </div>
                      <QrCodeMatrix value={pass.passCode} size={86} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mentorship Bookings */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    1-on-1 Alumni Guidance
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Mentorship Bookings ({memberMentorships.length})
                  </h2>
                </div>
                <Link href="/community#mentorship" className="btn-outline-navy px-4 py-2 rounded-lg text-xs">
                  Book a Mentor Session
                </Link>
              </div>

              {memberMentorships.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-6 text-sm text-navy/75">
                  No mentorship bookings scheduled under {activeMember.fullName}.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {memberMentorships.map((mb) => (
                    <div key={mb.id} className="card-ivory rounded-xl p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-navy/65">{mb.id}</span>
                        <span className="badge-gold px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                          {mb.status}
                        </span>
                      </div>
                      <h3 className="font-editorial text-lg font-bold text-navy">{mb.topic}</h3>
                      <p className="text-xs text-navy/75">
                        Mentor: <strong>{mb.mentorName}</strong> · Student: <strong>{mb.studentName}</strong>
                      </p>
                      <p className="text-xs text-gold-deep font-semibold">
                        Slot: {mb.preferredSlot} · Booked on {mb.createdAt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Personal Donation Receipts */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Contribution Ledger
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Donation Receipts ({memberDonations.length})
                  </h2>
                </div>
                <Link href="/donate" className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2">
                  <Receipt className="w-4 h-4" />
                  Contribute to Welfare Fund
                </Link>
              </div>

              {memberDonations.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-6 text-sm text-navy/75">
                  No named donations recorded for {activeMember.fullName}. Every contribution generates an instant
                  verifiable receipt.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {memberDonations.map((don) => (
                    <div key={don.id} className="card-ivory rounded-xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-navy">{don.receiptNo}</span>
                        <span className="badge-gold px-2.5 py-0.5 rounded-full text-xs font-bold">
                          ₹{don.amountInr.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-editorial text-lg font-bold text-navy">{don.fund}</h3>
                        <p className="text-xs text-navy/70 mt-0.5">
                          {don.purposeNote} · {don.paymentMode} · {don.date}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Link
                          href={`/verify/${encodeURIComponent(don.id)}`}
                          className="text-xs font-semibold text-navy underline underline-offset-4 hover:text-gold-deep"
                        >
                          Public Verification ({don.id})
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadReceipt(
                              "CONTRIBUTION RECEIPT",
                              [
                                `Receipt No: ${don.receiptNo}`,
                                `Record ID: ${don.id}`,
                                `Donor: ${don.donorName}`,
                                `Fund: ${don.fund}`,
                                `Amount: INR ${don.amountInr.toLocaleString("en-IN")}`,
                                `Mode: ${don.paymentMode}`,
                                `Date: ${don.date}`,
                                `Purpose: ${don.purposeNote}`,
                              ],
                              `${don.id}-receipt.txt`
                            )
                          }
                          className="text-xs font-semibold text-gold-deep hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Receipt
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: NOTIFICATIONS & SUPPORT DESK */}
        {activeTab === "notifications" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Member Notifications */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                    Automated Member Inbox
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                    Notifications ({memberNotifications.length})
                  </h2>
                </div>
                {unreadNotificationsCount > 0 && (
                  <span className="badge-gold px-3 py-1 rounded-full text-xs font-bold">
                    {unreadNotificationsCount} Unread
                  </span>
                )}
              </div>

              {memberNotifications.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-8 text-center">
                  <Bell className="w-8 h-8 text-gold-deep mx-auto mb-2" />
                  <p className="font-editorial text-lg font-bold text-navy">
                    No notifications yet for {activeMember.fullName}
                  </p>
                  <p className="text-xs text-navy/70 mt-1">
                    Registration confirmations, approval updates, and committee alerts appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {memberNotifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`rounded-xl p-5 border transition-colors ${
                        notif.read ? "bg-ivory border-navy/12" : "bg-ivory-soft border-gold shadow-sm"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-navy text-gold text-[10px] font-bold uppercase tracking-wider">
                            {notif.channel}
                          </span>
                          <span className="text-[11px] font-mono text-navy/60">{notif.createdAt}</span>
                        </div>
                        {notif.read ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy/60">
                            <Check className="w-3.5 h-3.5 text-gold-deep" />
                            Read
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMarkNotificationRead(notif.id)}
                            className="btn-gold px-3 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Mark Read
                          </button>
                        )}
                      </div>
                      <h3 className="font-editorial text-base font-bold text-navy">{notif.title}</h3>
                      <p className="text-xs sm:text-sm text-navy/80 mt-1 leading-relaxed">{notif.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Support / Complaint Desk */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-gold-deep">
                  Member Helpdesk &amp; Grievances
                </span>
                <h2 className="font-editorial text-2xl font-bold text-navy mt-1">
                  Support &amp; Complaint Desk ({memberComplaints.length})
                </h2>
              </div>

              {/* Submit Ticket Form */}
              <form onSubmit={handleSubmitTicket} className="card-ivory rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
                  <MessageSquarePlus className="w-4 h-4 text-gold-deep" />
                  <h3 className="font-editorial text-lg font-bold text-navy">Submit a New Support Ticket</h3>
                </div>

                {ticketError && (
                  <div className="bg-navy text-ivory border border-gold rounded-lg p-3 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-gold shrink-0" />
                    <span>{ticketError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                      Subject *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={ticketForm.subject}
                      onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                      placeholder="e.g., Update marksheet or ID verification query"
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                      Category *
                    </label>
                    <select
                      value={ticketForm.category}
                      onChange={(e) =>
                        setTicketForm({ ...ticketForm, category: e.target.value as ComplaintRecord["category"] })
                      }
                      className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                    >
                      {COMPLAINT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy/70 mb-1">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={8}
                    value={ticketForm.description}
                    onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                    placeholder="Describe your issue or request clearly for the committee helpdesk..."
                    className="w-full bg-ivory-soft border border-navy/20 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:border-gold"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-navy/65">
                    Submitted under <strong>{activeMember.id}</strong>
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmittingTicket}
                    className="btn-navy px-4 py-2.5 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5 text-gold" />
                    {isSubmittingTicket ? "Submitting..." : "Submit Support Ticket"}
                  </button>
                </div>
              </form>

              {/* Member's Existing Tickets */}
              {memberComplaints.length === 0 ? (
                <div className="card-ivory-elevated rounded-2xl p-6 text-xs sm:text-sm text-navy/75">
                  No support or complaint tickets submitted yet for {activeMember.fullName}.
                </div>
              ) : (
                <div className="space-y-3">
                  {memberComplaints.map((comp) => (
                    <div key={comp.id} className="card-ivory rounded-xl p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-navy/70">{comp.id}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-ivory-soft border border-navy/15 text-[11px] font-semibold text-navy">
                            {comp.category}
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            comp.status === "Resolved"
                              ? "bg-navy text-gold border border-gold/50"
                              : "badge-gold"
                          }`}
                        >
                          {comp.status}
                        </span>
                      </div>
                      <h4 className="font-editorial text-base font-bold text-navy">{comp.subject}</h4>
                      <p className="text-xs text-navy/80 leading-relaxed">{comp.description}</p>
                      {comp.resolutionNote && (
                        <div className="bg-ivory-soft border border-gold/50 rounded-lg p-3 text-xs text-navy">
                          <strong className="text-gold-deep">Committee Resolution:</strong> {comp.resolutionNote}
                        </div>
                      )}
                      <p className="text-[11px] text-navy/55">Created: {comp.createdAt}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Printable Membership Certificate Modal (Approved Members Only) */}
      {showCertificateModal && activeMember.status === "Approved" && (
        <div className="fixed inset-0 z-50 bg-navy/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-ivory text-navy rounded-2xl max-w-3xl w-full p-6 sm:p-10 border-4 border-gold shadow-2xl relative">
            <div className="no-print flex items-center justify-between gap-3 pb-4 mb-6 border-b border-navy/15">
              <span className="text-xs font-bold uppercase tracking-wider text-gold-deep">
                Official Membership Certificate Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-gold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowCertificateModal(false)}
                  className="btn-outline-navy p-2 rounded-lg cursor-pointer"
                  aria-label="Close certificate preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="border-2 border-navy p-6 sm:p-8 rounded-xl bg-ivory-soft relative">
              <div className="border border-gold p-6 sm:p-8 rounded-lg bg-ivory text-center space-y-5">
                <div className="flex justify-center">
                  <EcaLogo size={64} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-gold-deep font-bold">
                    ECA Meena Educational &amp; Welfare Association
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-navy mt-1">
                    Certificate of Verified Membership
                  </h2>
                </div>

                <p className="text-sm text-navy/75 max-w-xl mx-auto leading-relaxed">
                  This certifies that the below-named scholar / alumnus is officially enrolled in the institutional
                  registry of the ECA Meena Educational &amp; Welfare Association under the{" "}
                  <strong>{activeMember.category}</strong> charter.
                </p>

                <div className="py-3 border-y border-gold/50">
                  <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-navy">{activeMember.fullName}</h3>
                  <p className="text-xs sm:text-sm text-navy/75 mt-1">
                    {activeMember.designation} · {activeMember.organization}
                  </p>
                  <p className="text-xs text-navy/70 mt-1">
                    {activeMember.degree} ({activeMember.department}) · {activeMember.admissionYear || "—"}–
                    {activeMember.passingYear || activeMember.batchYear} · {activeMember.city}, {activeMember.state}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-3 text-left">
                  <div className="space-y-1 text-xs">
                    <p>
                      <span className="text-navy/60">Membership ID:</span>{" "}
                      <strong className="font-mono text-navy">{activeMember.id}</strong>
                    </p>
                    <p>
                      <span className="text-navy/60">Registry Status:</span>{" "}
                      <strong className="text-navy">{activeMember.status}</strong>
                    </p>
                    <p>
                      <span className="text-navy/60">Enrolled Date:</span>{" "}
                      <strong className="text-navy">{activeMember.joinedDate}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <QrCodeMatrix value={activeMember.id} size={76} />
                    <div className="text-[11px] text-navy/70 leading-snug">
                      <p className="font-bold text-navy">QR Verified Seal</p>
                      <p className="font-mono">/verify/{activeMember.id}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
