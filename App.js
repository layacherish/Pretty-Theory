import React, { useEffect, useMemo, useRef, useState } from "react";
import * as Speech from "expo-speech";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { createClient } from "@supabase/supabase-js";
import {
  SafeAreaView, View, Text, ScrollView, Pressable, TextInput, Image, Modal,
  StyleSheet, StatusBar, Platform, useWindowDimensions
} from "react-native";

const C = {
  wine: "#641D32", deep: "#451321", burgundy: "#7D2944",
  cream: "#FAF6F1", blush: "#EAD9D7", pale: "#F3E8E4",
  rose: "#B97882", ink: "#321B21", muted: "#806D70",
  white: "#FFFFFF", line: "#E8D9D5", gold: "#C6A16B"
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
}) : null;

const categories = ["Skin care", "Makeup", "Lashes", "Brows", "Body", "Nails"];
const guides = [
  { title: "Build a simple skincare routine", category: "Skin care", detail: "A beginner-friendly AM and PM routine." },
  { title: "Understanding your skin barrier", category: "Skin care", detail: "What it does and how to care for it." },
  { title: "Foundation undertones 101", category: "Makeup", detail: "Learn warm, cool, and neutral undertones." },
  { title: "Everyday mascara guide", category: "Makeup", detail: "Find a finish that suits your lash goals." },
  { title: "Lash care basics", category: "Lashes", detail: "Gentle habits for healthy-looking lashes." },
  { title: "Brow mapping basics", category: "Brows", detail: "A guide to shaping and balancing brows." },
  { title: "Body care layering", category: "Body", detail: "Make the most of your shower routine." },
  { title: "Nail care at home", category: "Nails", detail: "Easy ways to care for natural nails." }
];
let mimiAudioPlayer = null;

const products = [
  { name: "Gentle cleanser", type: "Cleanser", price: "$", note: "A gentle starting point for most routines." },
  { name: "Basic moisturizer", type: "Moisturizer", price: "$", note: "Look for a texture your skin enjoys." },
  { name: "Broad-spectrum SPF 30+", type: "Sunscreen", price: "$", note: "Daily sun protection is a routine essential." },
  { name: "Niacinamide serum", type: "Serum", price: "$$", note: "An optional ingredient for uneven-looking tone." }
];

function Pill({ label, active, onPress }) {
  return <Pressable onPress={onPress} style={[s.pill, active && s.pillActive]}><Text style={[s.pillText, active && s.pillTextActive]}>{label}</Text></Pressable>;
}
function SectionTitle({ children, right }) {
  return <View style={s.sectionHead}><Text style={s.sectionTitle}>{children}</Text>{right || null}</View>;
}
function ActionCard({ icon, title, detail, onPress, light }) {
  return <Pressable onPress={onPress} style={[s.actionCard, light && s.actionCardLight]}>
    <View style={s.actionIcon}><Text style={{fontSize:22}}>{icon}</Text></View>
    <View style={{flex:1}}><Text style={s.actionTitle}>{title}</Text><Text style={s.actionDetail}>{detail}</Text></View>
    <Text style={s.chevron}>›</Text>
  </Pressable>;
}

export default function App() {
  const { width: viewportWidth } = useWindowDimensions();
  const isNarrowScreen = viewportWidth < 900;
  const currentPath = Platform.OS === "web" && typeof window !== "undefined" ? window.location.pathname.toLowerCase() : "";
  const isVipInviteRoute = currentPath === "/vip-invite" || currentPath === "/vip-invite/";
  const isMimiOwnerRoute = currentPath === "/mimi-owner" || currentPath === "/mimi-owner/";
  const [tab, setTab] = useState("Home");
  const [webPage, setWebPage] = useState(isVipInviteRoute ? "VIP Invite" : isMimiOwnerRoute ? "Mimi Owner Access" : "Home");
  const [mimiOwnerAccess, setMimiOwnerAccess] = useState(false);
  const [mimiOwnerCode, setMimiOwnerCode] = useState("");
  const [mimiOwnerBusy, setMimiOwnerBusy] = useState(false);
  const [mimiOwnerNotice, setMimiOwnerNotice] = useState("");
  const [authMode, setAuthMode] = useState("signup");
  const [authUser, setAuthUser] = useState(null);
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [membershipBusy, setMembershipBusy] = useState("");
  const [membershipNotice, setMembershipNotice] = useState("");
  const [vipPromoCode, setVipPromoCode] = useState("");
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [updatesName, setUpdatesName] = useState("");
  const [updatesEmail, setUpdatesEmail] = useState("");
  const [updatesConsent, setUpdatesConsent] = useState(false);
  const [updatesBusy, setUpdatesBusy] = useState(false);
  const [updatesNotice, setUpdatesNotice] = useState("");
  const [demoView, setDemoView] = useState("overview");
  const [ageGateStatus, setAgeGateStatus] = useState(() => {
    if (typeof window === "undefined") return "checking";
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("reset-age-check") === "1") {
        window.localStorage.removeItem("pretty-theory-age-gate-v2");
        window.localStorage.removeItem("pretty-theory-welcome-seen-v2");
        return "pending";
      }
      const saved = window.localStorage.getItem("pretty-theory-age-gate-v2");
      return saved === "allowed" || saved === "blocked" ? saved : "pending";
    } catch (_) { return "pending"; }
  });
  const [welcomeIntroSeen, setWelcomeIntroSeen] = useState(() => {
    if (typeof window === "undefined") return false;
    try { return window.localStorage.getItem("pretty-theory-welcome-seen-v2") === "yes"; }
    catch (_) { return false; }
  });
  const [birthDateEntry, setBirthDateEntry] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [agePickerOpen, setAgePickerOpen] = useState("");
  const [ageGateMessage, setAgeGateMessage] = useState("");
  const [scanStep, setScanStep] = useState(0);
  const [skinType, setSkinType] = useState("Not sure yet");
  const [concerns, setConcerns] = useState([]);
  const [budget, setBudget] = useState("Under $25");
  const [category, setCategory] = useState("Skin care");
  const [search, setSearch] = useState("");
  const [saved, setSaved] = useState([]);
  const [undertone, setUndertone] = useState("Not sure");
  const [routineDone, setRoutineDone] = useState([]);
  const [premiumInfo, setPremiumInfo] = useState(false);
  const [webSkinType, setWebSkinType] = useState("Not sure yet");
  const [webSkinMidday, setWebSkinMidday] = useState("Not sure");
  const [webSkinAfterWash, setWebSkinAfterWash] = useState("Not sure");
  const [webSkinPores, setWebSkinPores] = useState("Not sure");
  const [skinPhoto, setSkinPhoto] = useState(null);
  const [skinPhotoData, setSkinPhotoData] = useState("");
  const [skinAnalysis, setSkinAnalysis] = useState("");
  const [skinAnalyzing, setSkinAnalyzing] = useState(false);
  const [skinAnalysisError, setSkinAnalysisError] = useState("");
  const [productImage, setProductImage] = useState(null);
  const [productImageData, setProductImageData] = useState("");
  const [productKind, setProductKind] = useState("Skincare");
  const [productDetails, setProductDetails] = useState("");
  const [productAnalysis, setProductAnalysis] = useState("");
  const [productChecking, setProductChecking] = useState(false);
  const [productError, setProductError] = useState("");
  const [webSkinConcerns, setWebSkinConcerns] = useState([]);
  const [webSkinBudget, setWebSkinBudget] = useState("Under $25");
  const [complexionDepth, setComplexionDepth] = useState("Medium");
  const [faceShape, setFaceShape] = useState("Not sure");
  const [eyeShape, setEyeShape] = useState("Not sure");
  const [makeupGoal, setMakeupGoal] = useState("Everyday natural");
  const [lipShape, setLipShape] = useState("Not sure");
  const [eventType, setEventType] = useState("EDC / festival");
  const [artistName, setArtistName] = useState("");
  const [favoriteArtists, setFavoriteArtists] = useState([]);
  const [favoriteArtistDraft, setFavoriteArtistDraft] = useState("");
  const [favoriteArtistsLoaded, setFavoriteArtistsLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    const key = "pretty-theory-favorite-artists-" + (authUser?.id || "guest");
    AsyncStorage.getItem(key).then(raw => {
      if (!active) return;
      try { setFavoriteArtists(Array.isArray(JSON.parse(raw || "[]")) ? JSON.parse(raw || "[]") : []); }
      catch (_) { setFavoriteArtists([]); }
      setFavoriteArtistsLoaded(true);
    }).catch(() => { if (active) setFavoriteArtistsLoaded(true); });
    return () => { active = false; };
  }, [authUser?.id]);
  useEffect(() => {
    if (!favoriteArtistsLoaded) return;
    const key = "pretty-theory-favorite-artists-" + (authUser?.id || "guest");
    AsyncStorage.setItem(key, JSON.stringify(favoriteArtists)).catch(() => {});
  }, [favoriteArtists, favoriteArtistsLoaded, authUser?.id]);
  const addFavoriteArtist = () => {
    const name = favoriteArtistDraft.trim().replace(/\s+/g, " ");
    if (!name || favoriteArtists.some(a => a.toLowerCase() === name.toLowerCase())) return;
    setFavoriteArtists(current => [...current, name]);
    setFavoriteArtistDraft("");
  };
  const [glowDone, setGlowDone] = useState([]);
  const [reminderTime, setReminderTime] = useState("20:00");
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [reminderMessage, setReminderMessage] = useState("");
  const [skinBuddyStep, setSkinBuddyStep] = useState(0);
  const [makeupBuddyStep, setMakeupBuddyStep] = useState(0);
  const [mimiCategory, setMimiCategory] = useState("Skin care");
  const [mimiStep, setMimiStep] = useState(0);
  const [makeupZone, setMakeupZone] = useState("Blush");
  const [glowLoaded, setGlowLoaded] = useState(false);
  const [ritualPoints, setRitualPoints] = useState(0);
  const [ritualStreak, setRitualStreak] = useState(0);
  const [ritualLastCompletedDate, setRitualLastCompletedDate] = useState(null);
  const [ritualQuizChoice, setRitualQuizChoice] = useState("");
  const [ritualQuizDone, setRitualQuizDone] = useState(false);
  const [ritualQuizMessage, setRitualQuizMessage] = useState("");
  const [emailPreferences, setEmailPreferences] = useState({product_updates:false,skin_ritual_reminders:false,welcome_back_emails:false,reminder_time:"20:00"});
  const [emailPreferenceMessage, setEmailPreferenceMessage] = useState("");
  const [communityPosts, setCommunityPosts] = useState([
    {id:"mimi-welcome",identity:"Mimi",category:"Welcome",caption:"Welcome to The Velvet Lounge, beauty besties! 🎀 This is your space to share your looks, swap tips, ask questions, and celebrate each other. Keep it kind, keep it fun, and let’s glow together. ♡",likes:128,media:null},
    {id:"mimi-skincare",identity:"Mimi",category:"Skincare",caption:"A little skincare reminder: keep your routine simple. Cleanse gently, moisturize, and wear SPF during the day. You don’t need a 10-step routine to care for your skin. ✨",likes:96,media:null},
    {id:"mimi-makeup",identity:"Mimi",category:"Makeup look",caption:"Beginner makeup tip 💋 Start with a light layer and build slowly. Blend a little at a time, and remember makeup is for having fun—not hiding who you are!",likes:84,media:null},
    {id:"mimi-community",identity:"Mimi",category:"Community",caption:"What are you loving lately? Share a favorite lip gloss, your everyday beauty essential, or a tip that made getting ready easier. Let’s inspire each other! 💗",likes:112,media:null}
  ]);
  const [communityCaption, setCommunityCaption] = useState("");
  const [communityMedia, setCommunityMedia] = useState(null);
  const [communityIdentity, setCommunityIdentity] = useState("Anonymous");
  const [communityCategory, setCommunityCategory] = useState("Makeup look");
  const [communityNotice, setCommunityNotice] = useState("");
  const [communityFilter, setCommunityFilter] = useState("For you");
  const [blockedCreators, setBlockedCreators] = useState([]);
  const [communityView, setCommunityView] = useState("Feed");
  const [communityMoreCategories, setCommunityMoreCategories] = useState(false);
  const [communityHandle, setCommunityHandle] = useState("beautybestie");
  const [communityBio, setCommunityBio] = useState("Beauty lover · sharing looks, routines & little discoveries ♡");
  const [communityDisplayName, setCommunityDisplayName] = useState("Beauty Bestie");
  const [communityAvatarUrl, setCommunityAvatarUrl] = useState("");
  const [communityAvatarPath, setCommunityAvatarPath] = useState("");
  const [communityUsernameChangedAt, setCommunityUsernameChangedAt] = useState(null);
  const [communityDisplayNameChangedAt, setCommunityDisplayNameChangedAt] = useState(null);
  const [communityProfileLoading, setCommunityProfileLoading] = useState(false);
  const [communityProfileSaving, setCommunityProfileSaving] = useState(false);
  const [communityProfileMessage, setCommunityProfileMessage] = useState("");
  const [loungeStyle, setLoungeStyle] = useState({banner:"satin",frame:"bow",nameplate:"velvet"});
  const [loungeStyleMessage, setLoungeStyleMessage] = useState("");
  const [glowBankSection, setGlowBankSection] = useState("Rewards");
  const [glowRewardHistory, setGlowRewardHistory] = useState([]);
  const [unlockedRewardIds, setUnlockedRewardIds] = useState([]);
  const [glowRedeemBusy, setGlowRedeemBusy] = useState(false);
  const [glowRedeemNotice, setGlowRedeemNotice] = useState("");

  useEffect(() => {
    const savedStyle = authUser?.user_metadata?.velvet_lounge_style;
    if (savedStyle && typeof savedStyle === "object") {
      setLoungeStyle({banner:savedStyle.banner || "satin",frame:savedStyle.frame || "bow",nameplate:savedStyle.nameplate || "velvet"});
    } else setLoungeStyle({banner:"satin",frame:"bow",nameplate:"velvet"});
  }, [authUser?.id]);

  useEffect(() => {
    if (!authUser || !supabase) { setGlowRewardHistory([]); setUnlockedRewardIds([]); return; }
    let active = true;
    (async () => {
      const {data,error} = await supabase.from("glow_redemptions").select("reward_id,points_spent,created_at").eq("user_id",authUser.id).order("created_at",{ascending:false});
      if (!active || error) return;
      setGlowRewardHistory(data || []);
      setUnlockedRewardIds([...new Set((data || []).map(row => row.reward_id))]);
    })();
    return () => { active = false; };
  }, [authUser?.id]);

  const redeemGlowReward = async (rewardId, label) => {
    if (!authUser || !supabase) { setGlowRedeemNotice("Please sign in to redeem Glow Bank rewards."); return; }
    if (glowRedeemBusy) return;
    setGlowRedeemBusy(true);
    setGlowRedeemNotice("");
    const {error} = await supabase.rpc("redeem_glow_reward",{p_reward_id:rewardId});
    if (error) {
      setGlowRedeemNotice(error.message?.includes("not have enough") ? "You don't have enough Glow Points yet. Keep earning and try again! ♡" : error.message || "We couldn't redeem that reward. Please try again.");
      setGlowRedeemBusy(false);
      return;
    }
    const [progressResult,historyResult] = await Promise.all([
      supabase.from("skin_ritual_progress").select("points").eq("user_id",authUser.id).maybeSingle(),
      supabase.from("glow_redemptions").select("reward_id,points_spent,created_at").eq("user_id",authUser.id).order("created_at",{ascending:false})
    ]);
    if (progressResult.data) setRitualPoints(progressResult.data.points || 0);
    if (!historyResult.error) {
      setGlowRewardHistory(historyResult.data || []);
      setUnlockedRewardIds([...new Set((historyResult.data || []).map(row => row.reward_id))]);
    } else setUnlockedRewardIds(previous => [...new Set([...previous,rewardId])]);
    setGlowRedeemNotice(`${label} is unlocked! Your Glow Points have been updated. ♡`);
    setGlowRedeemBusy(false);
  };

  const saveLoungeStyle = async (kind, value) => {
    const requiredReward = kind === "banner" && value !== "satin" ? "velvet_bow_banner"
      : kind === "frame" && value !== "bow" ? "golden_sparkle_frame"
      : kind === "nameplate" && value !== "velvet" ? "pretty_theory_nameplate" : null;
    if (requiredReward && !mimiOwnerAccess && !unlockedRewardIds.includes(requiredReward)) {
      setLoungeStyleMessage("Unlock this profile extra in Mimi's Closet with Glow Points first. ♡");
      setCommunityView("Glow Bank");
      setGlowBankSection("Mimi’s Closet");
      return;
    }
    const next = {...loungeStyle,[kind]:value};
    setLoungeStyle(next);
    setLoungeStyleMessage("Saving your new look…");
    if (!authUser || !supabase) { setLoungeStyleMessage("Sign in to save your Velvet Lounge style to your account."); return; }
    const {data,error} = await supabase.auth.updateUser({data:{...(authUser.user_metadata || {}),velvet_lounge_style:next}});
    if (error) setLoungeStyleMessage("Your preview changed, but we couldn't sync it. Please try again.");
    else { setAuthUser(data.user); setLoungeStyleMessage("Your new Velvet Lounge look is saved, beauty! ♡"); }
  };

  useEffect(() => {
    if (Platform.OS !== "web" || !isMimiOwnerRoute) return;
    fetch("/api/mimi-owner", { credentials: "include" }).then(response => response.json()).then(data => {
      if (data && data.owner === true) {
        setMimiOwnerAccess(true);
        setCommunityDisplayName("Mimi");
        setCommunityHandle("prettytheory");
        setCommunityBio("The official Pretty Theory beauty bestie. Sharing beauty tips, little reminders, and a whole lot of love. ♡");
        setCommunityIdentity("Public profile");
        setWebPage("Community");
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const today = new Date().toISOString().slice(0,10);
    AsyncStorage.getItem("pretty-theory-glow-progress").then(raw => {
      if (!active) return;
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.date === today && Array.isArray(saved.done)) setGlowDone(saved.done);
      }
      setGlowLoaded(true);
    }).catch(() => { if (active) setGlowLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!glowLoaded) return;
    AsyncStorage.setItem("pretty-theory-glow-progress", JSON.stringify({date:new Date().toISOString().slice(0,10),done:glowDone})).catch(() => {});
  }, [glowDone, glowLoaded]);

  useEffect(() => {
    if (!remindersEnabled || Platform.OS !== "web" || typeof window === "undefined") return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    let lastReminderDate = "";
    const checkReminder = () => {
      const now = new Date();
      const today = now.toDateString();
      const [hour, minute] = reminderTime.split(":").map(Number);
      if (now.getHours() === hour && now.getMinutes() === minute && lastReminderDate !== today) {
        lastReminderDate = today;
        new Notification("Your little glow moment ✨", {body:"Your Pretty Theory ritual is waiting. A few minutes just for you — no pressure."});
      }
    };
    const timer = window.setInterval(checkReminder, 30000);
    checkReminder();
    return () => window.clearInterval(timer);
  }, [remindersEnabled, reminderTime]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setAuthUser(data.session?.user || null);
    }).catch(() => {});
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user || null);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const resetFirstVisit = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get("reset-age-check") !== "1") return;
        window.localStorage.removeItem("pretty-theory-age-gate-v2");
        window.localStorage.removeItem("pretty-theory-welcome-seen-v2");
        setAgeGateStatus("pending");
        setWelcomeIntroSeen(false);
        setBirthDateEntry("");
        setBirthMonth("");
        setBirthDay("");
        setBirthYear("");
        setAgeGateMessage("");
        window.history.replaceState({}, "", window.location.pathname);
      } catch (_) {}
    };
    resetFirstVisit();
    window.addEventListener("pageshow", resetFirstVisit);
    return () => window.removeEventListener("pageshow", resetFirstVisit);
  }, []);


  useEffect(() => {
    let active = true;
    if (!authUser || !supabase) {
      setCommunityProfileLoading(false);
      setCommunityAvatarUrl("");
      setCommunityAvatarPath("");
      return () => { active = false; };
    }
    setCommunityProfileLoading(true);
    setCommunityProfileMessage("");
    (async () => {
      let {data,error} = await supabase.from("profiles").select("*").eq("id",authUser.id).maybeSingle();
      if (error) throw error;
      if (!data) {
        const raw = (authUser.email || "beautylover").split("@")[0].toLowerCase().replace(/[^a-z0-9._]/g,"");
        const prefix = raw.length >= 3 ? raw.slice(0,16) : "beauty";
        const created = await supabase.from("profiles").upsert({
          id:authUser.id, username:prefix + authUser.id.slice(0,6).toLowerCase(),
          display_name:authUser.user_metadata?.display_name || "Beauty lover", bio:"", is_anonymous_default:false
        },{onConflict:"id"}).select("*").single();
        if (created.error) throw created.error;
        data = created.data;
      }
      if (!active) return;
      setCommunityHandle(data.username || "beautybestie");
      setCommunityDisplayName(data.display_name || "Beauty lover");
      setCommunityBio(data.bio || "");
      setCommunityAvatarPath(data.avatar_path || "");
      setCommunityAvatarUrl(data.avatar_path ? supabase.storage.from("avatars").getPublicUrl(data.avatar_path).data.publicUrl : "");
      setCommunityUsernameChangedAt(data.username_changed_at || null);
      setCommunityDisplayNameChangedAt(data.display_name_changed_at || null);
    })().catch(error => {
      if (active) setCommunityProfileMessage(error?.message || "We couldn't load your profile. Please try again.");
    }).finally(() => { if (active) setCommunityProfileLoading(false); });
    return () => { active = false; };
  }, [authUser]);

  const enableGlowReminder = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setReminderMessage("This browser doesn't support notifications. You can still visit your Glow Club anytime.");
      return;
    }
    const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permission === "granted") {
      setRemindersEnabled(true);
      setReminderMessage("Your gentle reminder is set while Pretty Theory stays open in this browser. ♡");
    } else {
      setReminderMessage("Notifications are off in your browser settings. Your Glow Club will still be here when you visit.");
    }
  };

  const authRedirectUrl = () => Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "https://prettytheory.me";

  const handleAuthSubmit = async () => {
    if (!supabase) { setAuthNotice("Account sign-up is not connected yet. Please try again soon."); return; }
    const email = authEmail.trim().toLowerCase();
    if (!email.includes("@") || !email.includes(".")) { setAuthNotice("Please enter a valid email address."); return; }
    if (authPassword.length < 10) { setAuthNotice("Please use a password with at least 10 characters."); return; }
    const phone = authPhone.trim();
    const phoneAllowed = phone.split("").every(ch => "0123456789+(). -".includes(ch));
    if (phone && (!phoneAllowed || phone.replace(/[^0-9]/g, "").length < 7)) { setAuthNotice("Please check the phone number, or leave it blank."); return; }
    setAuthBusy(true); setAuthNotice("");
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email, password: authPassword,
          options: {
            emailRedirectTo: authRedirectUrl(),
            data: { display_name: authName.trim() || "Beauty lover", phone_contact: phone || null }
          }
        });
        if (error) throw error;
        if (data.session) {
          setAuthUser(data.user);
          setAuthNotice("You're in! Your Pretty Theory account is ready. ♡");
        } else {
          setAuthNotice("Check your inbox for a confirmation link. Once you confirm your email, come back here to sign in. ♡");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: authPassword });
        if (error) throw error;
        setAuthUser(data.user);
        setAuthNotice("Welcome back, beauty! ♡");
      }
    } catch (error) {
      setAuthNotice(error?.message || "We couldn't complete that request. Please try again.");
    } finally { setAuthBusy(false); }
  };

  const handleMembershipCheckout = async (plan) => {
    if (!supabase) { setMembershipNotice("Membership checkout is not connected yet. Please try again soon."); return; }
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.access_token) {
      setMembershipNotice("Please sign in or create your free account before subscribing. ♡");
      setWebPage("Account");
      return;
    }
    setMembershipBusy(plan);
    setMembershipNotice("");
    try {
      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token },
        body: JSON.stringify({ plan, promoCode: plan === "vip" ? vipPromoCode.trim() : "" })
      });
      const result = await response.json();
      if (!response.ok || !result.url) throw new Error(result.error || "We couldn't open secure checkout.");
      window.location.assign(result.url);
    } catch (error) {
      setMembershipNotice(error?.message || "We couldn't start checkout. Please try again.");
      setMembershipBusy("");
    }
  };

  const handlePasswordReset = async () => {
    if (!supabase || !authEmail.trim().includes("@")) { setAuthNotice("Enter your account email first, then tap forgot password."); return; }
    setAuthBusy(true); setAuthNotice("");
    const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim().toLowerCase(), { redirectTo: authRedirectUrl() });
    setAuthNotice(error ? error.message : "If that email has an account, a password-reset link will arrive shortly.");
    setAuthBusy(false);
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    setAuthNotice(error ? error.message : "You've signed out. See you soon! ♡");
  };

  const handleUpdatesSubmit = async () => {
    if (!supabase) { setUpdatesNotice("The updates list is not connected yet. Please try again soon."); return; }
    const email = updatesEmail.trim().toLowerCase();
    if (!email.includes("@") || !email.includes(".")) { setUpdatesNotice("Please enter a valid email address."); return; }
    if (!updatesConsent) { setUpdatesNotice("Please check the box to agree to receive email updates."); return; }
    setUpdatesBusy(true); setUpdatesNotice("");
    const { error } = await supabase.from("founding_members").insert({
      email, first_name: updatesName.trim() || null, source: "website",
      email_updates_opt_in: true, consent_at: new Date().toISOString()
    });
    if (error?.code === "23505") setUpdatesNotice("You're already on the list. We'll keep you posted! ♡");
    else if (error) setUpdatesNotice("We couldn't add you just yet. Please try again in a little while.");
    else { setUpdatesNotice("You're on the list! Watch your inbox for Pretty Theory updates. ♡"); setUpdatesName(""); setUpdatesEmail(""); setUpdatesConsent(false); }
    setUpdatesBusy(false);
  };

  useEffect(() => {
    if (typeof window !== "undefined") return;
    let active = true;
    const loadAgeGate = async () => {
      try {
        const [saved, introSeen] = await Promise.all([
          AsyncStorage.getItem("pretty-theory-age-gate-v2"),
          AsyncStorage.getItem("pretty-theory-welcome-seen-v2")
        ]);
        if (!active) return;
        setAgeGateStatus(saved === "allowed" || saved === "blocked" ? saved : "pending");
        setWelcomeIntroSeen(introSeen === "yes");
      } catch (_) {
        if (active) {
          setAgeGateStatus("pending");
          setWelcomeIntroSeen(false);
        }
      }
    };
    loadAgeGate();
    return () => { active = false; };
  }, []);

  const submitAgeGate = async () => {
    const parts = birthDateEntry.trim().split("/");
    if (typeof window !== "undefined" ? (!birthMonth || !birthDay || !birthYear) : (parts.length !== 3 || parts.some(part => !part.trim() || !Number.isInteger(Number(part))))) {
      setAgeGateMessage(typeof window !== "undefined" ? "Please choose your month, day, and year." : "Enter your birth date as MM/DD/YYYY.");
      return;
    }
    const month = Number(typeof window !== "undefined" ? birthMonth : parts[0]);
    const day = Number(typeof window !== "undefined" ? birthDay : parts[1]);
    const year = Number(typeof window !== "undefined" ? birthYear : parts[2]);
    const birthDate = new Date(year, month - 1, day);
    const today = new Date();
    if (birthDate.getFullYear() !== year || birthDate.getMonth() !== month - 1 || birthDate.getDate() !== day || birthDate > today || year < 1900) {
      setAgeGateMessage("Please enter a valid birth date.");
      return;
    }
    let age = today.getFullYear() - year;
    if (today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day)) age--;
    const result = age >= 13 ? "allowed" : "blocked";
    try {
      if (typeof window !== "undefined") window.localStorage.setItem("pretty-theory-age-gate-v2", result);
      else await AsyncStorage.setItem("pretty-theory-age-gate-v2", result);
    } catch (_) {}
    setBirthDateEntry("");
    setBirthMonth(""); setBirthDay(""); setBirthYear("");
    if (result === "allowed") {
      setWelcomeIntroSeen(false);
      try {
        if (typeof window !== "undefined") window.localStorage.removeItem("pretty-theory-welcome-seen-v2");
        else await AsyncStorage.removeItem("pretty-theory-welcome-seen-v2");
      } catch (_) {}
    }
    setAgeGateStatus(result);
  };


  useEffect(() => {
    let active = true;
    if (!authUser) {
      setEmailPreferences({product_updates:false,skin_ritual_reminders:false,welcome_back_emails:false,reminder_time:"20:00"});
      setRitualQuizDone(false);
      return () => { active = false; };
    }
    setEmailPreferences({product_updates:false,skin_ritual_reminders:false,welcome_back_emails:false,reminder_time:"20:00"});
    (async () => {
      const [progressResult, preferencesResult] = await Promise.all([
        supabase.from("skin_ritual_progress").select("*").eq("user_id",authUser.id).maybeSingle(),
        supabase.from("email_preferences").select("*").eq("user_id",authUser.id).maybeSingle()
      ]);
      if (!active) return;
      if (!progressResult.error && progressResult.data) {
        const p = progressResult.data;
        const today = new Date().toISOString().slice(0,10);
        setRitualPoints(p.points || 0);
        setRitualStreak(p.streak || 0);
        setRitualLastCompletedDate(p.last_completed_date || null);
        setRitualQuizDone(p.quiz_completed_date === today);
        setGlowDone(p.last_completed_date === today && Array.isArray(p.completed_tasks) ? p.completed_tasks : []);
      } else if (!progressResult.error) {
        setRitualPoints(0); setRitualStreak(0); setRitualLastCompletedDate(null); setRitualQuizDone(false); setGlowDone([]);
      }
      if (!preferencesResult.error && preferencesResult.data) {
        const p = preferencesResult.data;
        setEmailPreferences({
          product_updates:!!p.product_updates,
          skin_ritual_reminders:!!p.skin_ritual_reminders,
          welcome_back_emails:!!p.welcome_back_emails,
          reminder_time:String(p.reminder_time || "20:00").slice(0,5)
        });
      }
    })().catch(() => {});
    return () => { active = false; };
  }, [authUser,supabase]);

  const toggleGlowTask = async title => {
    const today = new Date().toISOString().slice(0,10);
    const wasDone = glowDone.includes(title);
    const nextDone = wasDone ? glowDone.filter(x=>x!==title) : [...glowDone,title];
    setGlowDone(nextDone);
    let nextPoints = ritualPoints;
    let nextStreak = ritualStreak;
    let nextLastDate = ritualLastCompletedDate;
    if (nextDone.length === 3 && nextLastDate !== today) {
      nextPoints += 15;
      const yesterday = new Date(Date.now()-86400000).toISOString().slice(0,10);
      nextStreak = nextLastDate === yesterday ? ritualStreak + 1 : 1;
      nextLastDate = today;
      setRitualPoints(nextPoints);
    }
    setRitualStreak(nextStreak);
    setRitualLastCompletedDate(nextLastDate);
    if (authUser) {
      const {error} = await supabase.from("skin_ritual_progress").upsert({
        user_id:authUser.id,points:nextPoints,streak:nextStreak,last_completed_date:nextLastDate,
        completed_tasks:nextDone,quiz_completed_date:ritualQuizDone?today:null,updated_at:new Date().toISOString()
      });
      if (error) setRitualQuizMessage("Your progress couldn't sync just now. Please try again.");
    }
  };

  const answerRitualQuiz = async answer => {
    setRitualQuizChoice(answer);
    if (answer !== "gentle" || ritualQuizDone) {
      setRitualQuizMessage(answer === "gentle" ? "You already earned today's points, pretty. Come back tomorrow for a new one. ♡" : "Not quite — Mimi says keep it gentle. Try again! ♡");
      return;
    }
    const today = new Date().toISOString().slice(0,10);
    const nextPoints = ritualPoints + 10;
    setRitualPoints(nextPoints);
    setRitualQuizDone(true);
    setRitualQuizMessage("That's it! Mimi is proud of you. +10 glow points ✨");
    if (authUser) {
      const {error} = await supabase.from("skin_ritual_progress").upsert({
        user_id:authUser.id,points:nextPoints,streak:ritualStreak,last_completed_date:ritualLastCompletedDate,
        completed_tasks:glowDone,quiz_completed_date:today,updated_at:new Date().toISOString()
      });
      if (error) setRitualQuizMessage("You got it! We'll sync your points when your connection is back. ♡");
    }
  };

  const saveEmailPreferences = async next => {
    setEmailPreferences(next);
    setEmailPreferenceMessage("");
    if (!authUser) {
      setEmailPreferenceMessage("Sign in to save your email preferences. ♡");
      return;
    }
    const {error} = await supabase.from("email_preferences").upsert({
      user_id:authUser.id,
      product_updates:!!next.product_updates,
      skin_ritual_reminders:!!next.skin_ritual_reminders,
      welcome_back_emails:!!next.welcome_back_emails,
      reminder_time:next.reminder_time || "20:00",
      marketing_consent_at:next.product_updates?new Date().toISOString():null,
      updated_at:new Date().toISOString()
    });
    setEmailPreferenceMessage(error ? "We couldn't save that just yet. Please try again." : "Your email preferences are saved. ♡");
  };

  const toggle = (value, list, setter) => setter(list.includes(value) ? list.filter(x => x !== value) : [...list, value]);

  const profileChangeLocked = timestamp => {
    if (!timestamp) return false;
    const unlock = new Date(timestamp);
    unlock.setMonth(unlock.getMonth()+1);
    return unlock > new Date();
  };
  const profileUnlockDate = timestamp => {
    if (!timestamp) return "";
    const unlock = new Date(timestamp);
    unlock.setMonth(unlock.getMonth()+1);
    return unlock.toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"});
  };
  const saveCommunityProfile = async () => {
    if (!authUser || !supabase) { setCommunityProfileMessage("Sign in to save your Velvet Lounge profile. ♡"); return; }
    const username = communityHandle.trim().toLowerCase();
    const displayName = communityDisplayName.trim();
    const bio = communityBio.trim();
    if (!/^[a-z0-9._]{3,24}$/.test(username)) { setCommunityProfileMessage("Username must be 3–24 characters and use only letters, numbers, dots, or underscores."); return; }
    if (!displayName || displayName.length > 40) { setCommunityProfileMessage("Please enter a name (up to 40 characters)."); return; }
    if (bio.length > 160) { setCommunityProfileMessage("Your bio needs to be 160 characters or fewer."); return; }
    setCommunityProfileSaving(true); setCommunityProfileMessage("");
    const {data,error} = await supabase.from("profiles").update({username,display_name:displayName,bio,avatar_path:communityAvatarPath}).eq("id",authUser.id).select("*").single();
    if (error) setCommunityProfileMessage(error.code==="23505" ? "That username is already taken. Try another one." : error.message || "We couldn't save your profile. Please try again.");
    else {
      setCommunityHandle(data.username || username);
      setCommunityDisplayName(data.display_name || displayName);
      setCommunityBio(data.bio || "");
      setCommunityUsernameChangedAt(data.username_changed_at || null);
      setCommunityDisplayNameChangedAt(data.display_name_changed_at || null);
      setCommunityProfileMessage("Your profile is saved, beauty. ♡");
    }
    setCommunityProfileSaving(false);
  };
  const uploadCommunityAvatar = async () => {
    if (!authUser || !supabase) { setCommunityProfileMessage("Sign in before adding a profile picture. ♡"); return; }
    try {
      if (Platform.OS!=="web") {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) { setCommunityProfileMessage("Allow photo-library access so you can choose a profile picture."); return; }
      }
      const result = await ImagePicker.launchImageLibraryAsync({mediaTypes:["images"],allowsEditing:true,aspect:[1,1],quality:0.85});
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const blob = await (await fetch(asset.uri)).blob();
      const mime = asset.mimeType || blob.type || "image/jpeg";
      if (!["image/jpeg","image/png","image/webp"].includes(mime)) { setCommunityProfileMessage("Please choose a JPG, PNG, or WebP image."); return; }
      if (blob.size > 5*1024*1024) { setCommunityProfileMessage("Choose a profile picture under 5 MB."); return; }
      const ext = mime==="image/png"?"png":mime==="image/webp"?"webp":"jpg";
      const path = authUser.id + "/avatar." + ext;
      const {error:uploadError} = await supabase.storage.from("avatars").upload(path,blob,{contentType:mime,upsert:true});
      if (uploadError) throw uploadError;
      const {error:profileError} = await supabase.from("profiles").update({avatar_path:path}).eq("id",authUser.id);
      if (profileError) throw profileError;
      setCommunityAvatarPath(path);
      setCommunityAvatarUrl(supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?v=" + Date.now());
      setCommunityProfileMessage("Your new profile picture is saved. ♡");
    } catch(error) { setCommunityProfileMessage(error?.message || "We couldn't upload that picture. Please try again."); }
  };
  const filteredGuides = useMemo(() => guides.filter(g => g.category === category && (g.title.toLowerCase().includes(search.toLowerCase()) || g.detail.toLowerCase().includes(search.toLowerCase()))), [category, search]);
  const toggleSaved = name => setSaved(old => old.includes(name) ? old.filter(x => x !== name) : [...old, name]);
  const skinTypeAssessment = (() => {
    const scores = { oily: 0, dry: 0, combination: 0, balanced: 0 };
    if (webSkinMidday === "Shiny all over") scores.oily += 2;
    if (webSkinMidday === "Shiny mainly in my T-zone") scores.combination += 2;
    if (webSkinMidday === "Comfortable, not shiny or tight") scores.balanced += 2;
    if (webSkinMidday === "Tight, rough, or flaky") scores.dry += 2;
    if (webSkinAfterWash === "Feels tight soon after washing") scores.dry += 2;
    if (webSkinAfterWash === "Gets oily again quickly") scores.oily += 2;
    if (webSkinAfterWash === "Feels comfortable") scores.balanced += 2;
    if (webSkinAfterWash === "Some areas feel tight, others oily") scores.combination += 2;
    if (webSkinPores === "Noticeable across most of my face") scores.oily += 1;
    if (webSkinPores === "Mostly noticeable around nose and forehead") scores.combination += 1;
    if (webSkinPores === "Hardly noticeable") scores.dry += 1;
    const ranked = Object.entries(scores).sort((a,b)=>b[1]-a[1]);
    if (ranked[0][1] < 2 || ranked[0][1] === ranked[1][1]) return "Not enough information yet";
    return ({oily:"Oily-leaning",dry:"Dry-leaning",combination:"Combination-leaning",balanced:"Balanced-leaning"})[ranked[0][0]];
  })();

  const go = name => { setTab(name); setSearch(""); };
  const MimiMascot = ({size=64}) => Platform.OS === "web" ? <View style={{width:size,height:size*1.2,overflow:"hidden",borderRadius:Math.max(12,size*.22),backgroundColor:C.cream,alignItems:"center",justifyContent:"center"}}><Image source={require("./IMG_3428.jpeg")} style={{width:size*1.28,height:size*1.28,resizeMode:"cover"}} /></View> :  <View style={[w.mimiOrb,{width:size,height:size*1.02,borderRadius:size*.43}]}><View style={[w.mimiOrbShine,{width:size*.25,height:size*.11,borderRadius:size*.1,top:size*.14,left:size*.19}]}/><View style={[w.mimiOrbFace,{width:size*.57,height:size*.43,borderRadius:size*.3,top:size*.3}]}><View style={w.mimiOrbEyes}><View style={w.mimiOrbEye}/><View style={w.mimiOrbEye}/></View><View style={w.mimiOrbSmile}/></View><View style={[w.mimiOrbBadge,{width:size*.23,height:size*.23,borderRadius:size*.12}]}><Text style={{color:C.cream,fontSize:size*.13}}>✦</Text></View><View style={[w.mimiOrbFoot,{left:size*.17}]}/><View style={[w.mimiOrbFoot,{right:size*.17}]}/></View>;

  const Header = () => <View style={s.topbar}>
    <View><Text style={s.brand}>Pretty Theory <Text style={{color:C.rose}}>✦</Text></Text><Text style={s.tagline}>BEAUTY, MADE PERSONAL</Text></View>
    <Pressable onPress={() => go("Profile")} style={s.avatar}><Text style={{color:C.wine,fontWeight:"700"}}>♡</Text></Pressable>
  </View>;

  const skinBuddySteps = [
    ["Let's start fresh, babe ♡","Wet your face with lukewarm water. No hot water needed, pretty."],
    ["Cleanser time, cutie!","Use a gentle cleanser. Massage with clean fingertips, then rinse well. Follow the cleanser label."],
    ["Pat, don't rub ✨","Use a clean, soft towel and gently pat your face until it is no longer dripping."],
    ["Moisture moment 💗","Apply a moisturizer that feels comfortable for your skin. A little is enough to start."],
    ["SPF is the final girl ☀","In the morning, finish with broad-spectrum SPF 30 or higher. Reapply as directed, especially outdoors."]
  ];
  const makeupBuddySteps = [
    ["Prep that pretty canvas ♡","Start with clean, moisturized skin. Let your moisturizer settle before makeup."],
    ["Primer, if you want it","Smooth on a thin layer where you want makeup to grip. Primer is optional, babe."],
    ["Base time!","Apply a small amount of foundation from the center outward. Build coverage slowly."],
    ["Concealer details ✨","Tap concealer where you want extra coverage or brightness. Blend the edges gently."],
    ["Bring the color, lovely","Add blush, bronzer, or contour if you enjoy them. Start lightly and blend."],
    ["Eyes & brows, doll","Do your brows, mascara, and any eyeshadow or liner look from your tutorial."],
    ["Lips then lock it in 💋","Finish with lip color. Powder or setting spray is optional; use what suits your finish."]
  ];
  const speakMimi = async (message) => {
    try {
      await Speech.stop();
      if (Platform.OS === "web" && typeof window !== "undefined") {
        if (mimiAudioPlayer) { mimiAudioPlayer.pause(); mimiAudioPlayer = null; }
        const response = await fetch("/api/mimi-voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: String(message || "").slice(0, 3000) })
        });
        if (!response.ok) throw new Error("Mimi's AI voice is not connected yet.");
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        mimiAudioPlayer = new Audio(audioUrl);
        mimiAudioPlayer.onended = () => { URL.revokeObjectURL(audioUrl); mimiAudioPlayer = null; };
        await mimiAudioPlayer.play();
        return;
      }
      const voices = await Speech.getAvailableVoicesAsync();
      const englishVoices = voices.filter(v => /^en(-|$)/i.test(v.language || ""));
      const preferredNames = ["samantha","ava","jenny","aria","zoe","allison","susan","karen","google us english","microsoft aria","microsoft jenny"];
      const preferred = englishVoices.find(v => preferredNames.some(name => (v.name || "").toLowerCase().includes(name)))
        || englishVoices.find(v => String(v.quality).toLowerCase().includes("enhanced"))
        || englishVoices.find(v => (v.name || "").toLowerCase().includes("female"))
        || englishVoices.find(v => v.language === "en-US")
        || englishVoices[0];
      Speech.speak(message, { language:"en-US", voice:preferred?.identifier, rate:0.91, pitch:1.04, volume:0.95, useApplicationAudioSession:false });
    } catch (error) {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert("Mimi's studio voice couldn't load. Please try again in a moment.");
        return;
      }
      Speech.speak(message, {language:"en-US",rate:0.92,pitch:1.03,volume:0.95});
    }
  };
  const mimiLessons = {
    "Skin care": [
      [
        "01 · Cleanse like a pro",
        "Wash your hands first. Wet your face with lukewarm water, then use a gentle face cleanser with clean fingertips for about 30–60 seconds. Rinse well and pat dry with a clean towel. Keep the pressure light; your skin should not feel squeaky or tight.",
        "Mimi's studio tip: If you wear makeup or water-resistant sunscreen, remove it gently first with a suitable makeup remover, then cleanse. No rough washcloth scrubbing.",
        "Lukewarm",
        "Water that feels comfortably warm, never hot. Hot water can leave skin feeling dry or irritated."
      ],
      [
        "02 · Soften with a warm cloth",
        "Wet a clean, soft face cloth with comfortably warm water, squeeze it out, and rest it over your face for 30–60 seconds. This can make your at-home facial feel relaxing. Do not use boiling water, hot steam, or a hot towel.",
        "Mimi's studio tip: This is for comfort, not for opening pores. Pores do not open and close like doors. Skip the cloth if warmth makes your skin red or uncomfortable.",
        "Pores",
        "Tiny openings in the skin where oil and sweat reach the surface."
      ],
      [
        "03 · Choose gentle exfoliation — or skip it",
        "Exfoliation removes some dead skin cells from the surface. It is optional, not a required facial step. If you already use a face exfoliant, follow its label exactly and do not add a scrub on top. Skip it if your skin is sore, peeling, sunburned, or irritated.",
        "Mimi's studio tip: More exfoliation does not mean better results. Avoid rough scrubs, lemon juice, baking soda, and mixing several strong products. If you are new to skincare, it is completely fine to skip this step.",
        "Exfoliate",
        "To gently remove some dead skin cells from the skin's surface. It should never hurt or burn."
      ],
      [
        "04 · Apply a mask that suits your skin",
        "Choose one face mask made for your skin. A hydrating mask can feel comfortable when skin feels dry. A clay mask may suit an oily-feeling T-zone. Apply a thin, even layer away from your eyes and lips, then rinse or remove it exactly when the package says.",
        "Mimi's studio tip: Do not wait for a clay mask to crack or feel painfully tight. A mask is an extra treat, not a replacement for your regular moisturizer.",
        "T-zone",
        "The forehead, nose, and chin — areas that may get oilier than the cheeks."
      ],
      [
        "05 · Learn Mimi's relaxing face massage",
        "Start with freshly washed hands, short clean nails, and a generous layer of a simple, face-safe moisturizer that lets your fingers glide. Never massage dry skin. Sit comfortably and use the soft pads of your fingers, not your nails. Keep pressure feather-light to gentle — the skin should move only a little and it should never hurt.\n\nCHEEKS: Place your fingertips beside the nose. Glide outward across the cheeks toward the ears, following the cheekbone area. Repeat slowly 3 times. This spreads product evenly and feels relaxing.\n\nJAW: Start at the center of the chin and glide along the jawline toward each ear. Repeat 3 times on each side. Do not dig your knuckles into the jaw.\n\nFOREHEAD: Place fingertips between the brows and gently sweep upward toward the hairline, then outward toward the temples. Repeat 3 times. Keep your eyebrows and forehead relaxed.\n\nTEMPLES: Rest two or three fingertips at the temples and make tiny, slow circles for about 10 seconds. Use almost no pressure.\n\nFinish with a few soft outward strokes over the cheeks. Keep the whole massage to about 2–3 minutes. Avoid the eyelids, eyeballs, lips, active pimples, cuts, and any sore or irritated area.",
        "WHY WE DO IT: A gentle massage can make a home facial feel calming, help spread moisturizer, and give you a relaxing moment. It is not proven to permanently lift, slim, reshape, or detox the face, and you do not need to push hard to get a benefit. Mimi's studio tip: Your hands are enough — no jade roller, gua sha, or expensive oil is required. If your moisturizer starts to drag, add a little more rather than pulling. Skip massage over painful acne, sunburn, a rash, infection, or irritated skin. Stop if you feel pain, burning, or lasting redness.",
        "Glide",
        "A smooth movement over the skin. Enough moisturizer helps your fingers move without pulling or stretching."
      ],
      [
        "06 · Seal in comfort and protect",
        "Apply a moisturizer that feels comfortable for your skin. In the morning, finish with broad-spectrum SPF 30 or higher on exposed skin. Use enough to cover the face and neck, and reapply as the sunscreen label directs, especially outdoors.",
        "Mimi's studio tip: If your facial is at night, moisturizer is your final step. If it is daytime, sunscreen goes last. Keep the rest of the day simple if your skin feels sensitive.",
        "Broad-spectrum",
        "Sunscreen protection that covers both UVA and UVB rays. SPF 30+ is a good daily starting point."
      ]
    ],
    "Makeup": [
      [
        "01 · Prep your skin first",
        "Start with clean hands and comfortable skin. Apply a light layer of moisturizer and let it settle. In the daytime, apply sunscreen before makeup and give it a moment to set. Use a primer only if you want one.",
        "Mimi's studio tip: If your base keeps separating, try fewer layers and let each layer settle before adding the next. More product is not always better.",
        "Primer",
        "A makeup base that can help foundation apply more evenly. It is optional."
      ],
      [
        "02 · Place your base where you want it",
        "Apply a small amount of foundation or skin tint to the center of the face or areas where you want more even color. Blend outward with clean fingers, a clean sponge, or a clean brush. Add thin layers only where you want extra coverage.",
        "Mimi's studio tip: Check your shade along the jaw in natural daylight. Blend down the jaw and check that your face and neck look balanced.",
        "Skin tint",
        "A lighter-feeling complexion product that gives less coverage than many foundations."
      ],
      [
        "03 · Use concealer with a light hand",
        "Place a small dot of concealer only where you want extra coverage, such as around the nose or under the eyes. Let it sit briefly if the formula allows, then tap the edges until they blend into your base.",
        "Mimi's studio tip: Use less under the eyes than you think you need. Too much product can settle into fine lines or look heavy.",
        "Coverage",
        "How much of the natural skin is hidden by a makeup product. Light, medium, and full are common levels."
      ],
      [
        "04 · Add cheek color and warmth",
        "Apply cream blush or bronzer in a small amount and blend the edges. If you prefer powder products, use a soft brush and tap off extra product first. Build color slowly so you stay in control.",
        "Mimi's studio tip: Smile softly to find the fuller part of your cheeks, then blend blush slightly upward. There is no one correct placement for every face.",
        "Buildable",
        "A product that can be applied in thin layers to make the color stronger little by little."
      ],
      [
        "05 · Set only where you need it",
        "If you get shiny, press a little setting powder onto areas such as the sides of the nose or forehead. Use a light mist of setting spray if you enjoy it. Let products dry before touching your face.",
        "Mimi's studio tip: Powder is optional. Too much can make skin look dry, so keep the cheeks more natural if that is the finish you like.",
        "Set",
        "To help makeup stay in place. Powder or setting spray can help, but neither is required."
      ],
      [
        "06 · Remove makeup gently",
        "At the end of the day, use a makeup remover that suits your products, then wash with a gentle cleanser. Pay attention around the lash line and do not pull at your skin. Follow with moisturizer.",
        "Mimi's studio tip: Do not sleep in makeup when you can avoid it. Clean brushes and sponges often, and never share eye makeup.",
        "Double cleanse",
        "Using a makeup remover first and a face cleanser after, when needed. It is not necessary for everyone."
      ]
    ],
    "Lashes": [
      [
        "01 · Start with clean lashes and tools",
        "Remove eye makeup gently and wash your hands. Check that your lash curler and mascara are clean and in good condition. Never share mascara, lash glue, or eye tools.",
        "Mimi's studio tip: If your eye is red, itchy, swollen, or irritated, skip eye makeup until it feels normal. Do not apply products over an eye problem.",
        "Lash line",
        "The area where your eyelashes grow from the eyelid. Keep products out of the eye itself."
      ],
      [
        "02 · Curl before mascara",
        "If you use a lash curler, place it on clean, dry lashes. Look straight ahead, position it near the base without pinching skin, and gently press for a few seconds. Release before moving the tool.",
        "Mimi's studio tip: Never pull or tug with a curler, and do not curl lashes after mascara has dried because lashes can stick and break.",
        "Lash curler",
        "A tool that gently bends natural lashes upward. It should never pinch or pull."
      ],
      [
        "03 · Apply mascara in light coats",
        "Wipe extra mascara from the wand at the tube opening. Look slightly down, place the brush near the lash roots without touching the eye, and sweep toward the tips. Let the first coat settle before adding another.",
        "Mimi's studio tip: One or two thin coats usually look cleaner than several wet layers. Replace mascara based on the product label and sooner if it changes smell or texture.",
        "Thin coat",
        "A light layer of product. Thin layers are easier to control and less likely to clump."
      ],
      [
        "04 · Try strip lashes safely",
        "Choose a strip that fits your eye. Trim only from the outer end if needed. Apply a small amount of lash adhesive to the band, wait until it feels tacky as the label directs, then place the band along the skin just above your natural lash line.",
        "Mimi's studio tip: Use only adhesive made for strip lashes. Never use hair glue, nail glue, or professional extension adhesive at home. Stop if you feel stinging or swelling.",
        "Tacky",
        "Slightly sticky, but not wet. Some strip-lash glues need this short wait before placement."
      ],
      [
        "05 · Remove without pulling",
        "Soften eye makeup or strip-lash adhesive with a remover made for that use. Follow the label, gently loosen the band, and lift it away without tugging natural lashes. Clean reusable strips only as their maker directs.",
        "Mimi's studio tip: Never pull a strip lash off dry. Do not sleep in strip lashes, and do not try to remove professional lash extensions yourself.",
        "Reusable",
        "Made to be cleaned and worn again when the product instructions allow."
      ]
    ],
    "Brows": [
      [
        "01 · Find your natural shape",
        "Brush brow hairs upward and outward with a clean spoolie. Look at your natural brow line before removing or filling anything. Your brows do not need to match perfectly.",
        "Mimi's studio tip: Take a photo straight-on in good light before shaping. It can help you keep both sides balanced without overworking them.",
        "Spoolie",
        "A small brush that looks like a clean mascara wand. It combs brow hairs into place."
      ],
      [
        "02 · Map before you fill",
        "Hold a brow pencil upright beside the outer edge of your nose to find a starting guide. Angle it past the outer edge of your iris for a soft arch guide, then toward the outer corner of your eye for an end guide. Use these as guides, not strict rules.",
        "Mimi's studio tip: Face shapes and brow growth are different. Keep your natural shape in mind rather than forcing a trend onto your brows.",
        "Brow mapping",
        "Using simple face points as guides to plan where brows may start, arch, and end."
      ],
      [
        "03 · Fill sparse areas lightly",
        "Use a pencil or powder close to your brow color. Make short, light strokes in the direction the hairs grow, focusing only on gaps. Keep the front of the brow softer than the tail.",
        "Mimi's studio tip: Step back from the mirror every few strokes. It is easier to add more than to remove a dark block of color.",
        "Sparse",
        "An area where fewer brow hairs grow, leaving a small gap."
      ],
      [
        "04 · Blend and clean the edges",
        "Brush through the brows again to soften any heavy marks. If you like a sharper edge, use a tiny amount of concealer on a small brush below the brow and blend it fully into the skin.",
        "Mimi's studio tip: Keep the concealer close to the brow line and use very little. A clean blend looks softer than a thick stripe.",
        "Blend",
        "To soften the edge between products so there are no obvious lines."
      ],
      [
        "05 · Set without stiffness",
        "Use a small amount of clear or tinted brow gel and brush hairs into the shape you like. Let it dry before touching the area. Remove brow makeup gently at night.",
        "Mimi's studio tip: If gel flakes or feels tight, use less next time or try a different formula. Brow gel is optional.",
        "Brow gel",
        "A light styling product that helps brow hairs stay in place."
      ]
    ],
    "Body": [
      [
        "01 · Set up a gentle shower",
        "Use lukewarm water and a body cleanser that leaves your skin comfortable. Wash with clean hands or a clean, soft cloth. Avoid rough scrubbing, especially on dry or sensitive areas.",
        "Mimi's studio tip: Long, very hot showers can leave skin feeling dry. Keep the water comfortable and the routine simple.",
        "Barrier",
        "The skin's outer protective layer. Gentle care helps it stay comfortable and hold moisture."
      ],
      [
        "02 · Exfoliate only when skin is calm",
        "If you choose to exfoliate, use a gentle body product made for that area and follow the label. Do not scrub over cuts, sunburn, bumps, or freshly shaved skin. You can skip exfoliation completely.",
        "Mimi's studio tip: Avoid rough scrubs and strong acids on the same day. Scrubbing harder will not make skin smoother faster.",
        "Exfoliation",
        "Removing some dead skin cells from the surface. It is optional and should feel gentle."
      ],
      [
        "03 · Shave with care, if you choose",
        "Soften hair with warm water, use a shaving gel or cream, and move a clean razor gently in the direction hair grows. Rinse the blade often and do not share razors. Stop if your skin becomes sore.",
        "Mimi's studio tip: A fresh, clean razor and light pressure are more helpful than repeated passes. Shaving is optional; body hair is normal.",
        "Ingrown hair",
        "A hair that curls back into the skin and may cause a small bump. Avoid picking at it."
      ],
      [
        "04 · Moisturize while skin is damp",
        "After bathing, gently pat your skin so it is not dripping. Smooth on body lotion or cream while the skin is still slightly damp. Use a thicker cream on areas that feel extra dry if it suits you.",
        "Mimi's studio tip: Apply lotion in sections so you do not miss elbows, knees, hands, and feet. Choose fragrance-free if scented products bother your skin.",
        "Humectant",
        "An ingredient that helps draw water into the outer layer of skin. Glycerin is one example."
      ],
      [
        "05 · Protect exposed skin",
        "Use broad-spectrum SPF 30 or higher on exposed skin during the day. Reapply as the sunscreen label says, especially after swimming, sweating, or towel drying. Clothing and shade help too.",
        "Mimi's studio tip: Do not forget the backs of hands, ears, neck, and feet in sandals. Use a sunscreen made for the area and that you will wear comfortably.",
        "Reapply",
        "Put sunscreen on again at the times listed on its label so protection can continue."
      ]
    ],
    "Nails": [
      [
        "01 · Clean and prepare",
        "Remove old polish, wash your hands, and dry nails fully. Check for redness, swelling, pain, or a nail that is lifting; skip polish over a sore or possibly infected area.",
        "Mimi's studio tip: Do not share nail tools unless they have been properly cleaned. Never use tools to dig under the nail or cut living skin.",
        "Cuticle",
        "The thin skin seal at the base of the nail. It helps protect the area where the nail grows."
      ],
      [
        "02 · Shape with a light touch",
        "Use a clean file and move in one direction with gentle strokes. Choose a shape that follows your natural nail length. Avoid filing deeply into the sides or sawing back and forth.",
        "Mimi's studio tip: If nails are thin or peeling, keep them a little shorter and avoid aggressive buffing.",
        "Buff",
        "Lightly smoothing the nail surface. Too much buffing can make nails thin, so it is not needed every time."
      ],
      [
        "03 · Care for the cuticle area",
        "Apply cuticle oil or hand cream around the nail base and gently massage it in. Do not cut, tear, or push hard on the cuticle. Snip only a loose hangnail with clean clippers if you know how to do so safely.",
        "Mimi's studio tip: The cuticle helps keep germs out. Leave attached skin alone; painful trimming is not part of a healthy manicure.",
        "Hangnail",
        "A small piece of loose skin beside the nail. Do not pull it off."
      ],
      [
        "04 · Apply polish in thin layers",
        "If you use polish, start with a base coat, then apply one or two thin color coats. Leave a little space between polish and the skin. Let each layer dry as the product says before adding the next.",
        "Mimi's studio tip: Thin coats dry more evenly and are less likely to smudge. Work in a ventilated room and keep polish away from eyes and mouth.",
        "Base coat",
        "A clear first layer that helps color polish apply more evenly and may reduce staining."
      ],
      [
        "05 · Finish and protect your manicure",
        "Add a top coat if you want extra shine or help with wear. Let nails dry fully, use hand cream, and wear gloves when using cleaning products. Follow the label for polish remover and avoid peeling polish off.",
        "Mimi's studio tip: At-home gel kits can irritate skin and some need special lamps. Do not let gel touch your skin; if you are unsure, choose regular polish or a trained nail professional.",
        "Top coat",
        "The final clear layer that adds shine and can help protect the color underneath."
      ]
    ],
    "Fragrance": [
      [
        "01 · Choose a scent family",
        "Try to notice whether a fragrance smells more floral, fresh, woody, warm, or sweet. Test one scent at a time so your nose can tell the difference. You do not need to follow fragrance trends.",
        "Mimi's studio tip: Spray a test strip first. If you like it after a few minutes, try a small amount on skin only if the product label allows.",
        "Fragrance family",
        "A group of scents with a similar feel, such as floral, fresh, woody, or warm."
      ],
      [
        "02 · Apply a small amount",
        "Follow the bottle directions and start with one light spray from the distance the label recommends. Avoid your eyes, face, broken skin, and intimate areas. Never spray near flames or heat.",
        "Mimi's studio tip: More sprays do not always smell better. Give the scent time and ask before applying fragrance around people who may be sensitive to it.",
        "Sillage",
        "How much a fragrance can be noticed in the air around the person wearing it."
      ],
      [
        "03 · Pick a comfortable spot",
        "If you choose to wear fragrance on skin, use a small amount on a comfortable area such as the wrist, only if the label says it is suitable for skin. Do not apply to freshly shaved, irritated, or broken skin.",
        "Mimi's studio tip: Fragrance can bother sensitive skin. If you have reacted before, skip skin application and consider not using that product.",
        "Sensitive skin",
        "Skin that can become uncomfortable, itchy, or red more easily with certain products or conditions."
      ],
      [
        "04 · Layer scents slowly",
        "If you want to layer, start with products that have a similar scent or use an unscented moisturizer first. Add only one scented product at a time so you can tell what you enjoy and what may bother your skin.",
        "Mimi's studio tip: You do not need matching body wash, lotion, and perfume. One product can be enough for a clean, personal scent.",
        "Layering",
        "Using more than one scented product together to create a combined scent."
      ],
      [
        "05 · Store and use it safely",
        "Close the cap after use and keep fragrance in a cool, dry place away from direct sunlight, heaters, and flames. Keep bottles away from children and pets. Stop using it if you notice irritation or breathing discomfort.",
        "Mimi's studio tip: Check the label for storage and safety notes. Do not spray fragrance onto pets, and do not use it to cover up a skin or body odor concern that needs care.",
        "Patch test",
        "Trying a small amount on a small area first and watching for a reaction before wider use."
      ]
    ]
  };

  const Home = () => <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
    <Text style={s.eyebrow}>YOUR BEAUTY SPACE</Text>
    <Text style={s.heroTitle}>Your beauty,{"\n"}understood.</Text>
    <Text style={s.body}>Simple guidance, thoughtful routines, and beauty finds that fit your life.</Text>
    <Pressable style={s.scanHero} onPress={() => {setScanStep(0);go("Scan");}}>
      <View style={{flex:1}}>
        <Text style={s.heroKicker}>✧ PRETTY SCAN</Text>
        <Text style={s.scanTitle}>Get to know your skin</Text>
        <Text style={s.scanDesc}>Answer a few questions to build a routine that feels right for you.</Text>
        <View style={s.lightButton}><Text style={s.lightButtonText}>Start Pretty Scan  →</Text></View>
      </View>
      <View style={s.faceArt}><Text style={{fontSize:52}}>✧</Text><Text style={{fontSize:25}}>◡</Text><Text style={{fontSize:12,letterSpacing:2}}>SKIN</Text></View>
    </Pressable>
    <SectionTitle right={<Text style={s.smallLink} onPress={() => go("Library")}>Explore all →</Text>}>Explore beauty</SectionTitle>
    <View style={s.categoryGrid}>
      {[
        ["🫧","Skin care"],["💄","Makeup"],["〰️","Lashes"],["✧","Brows"],
        ["☼","Body"],["✿","Nails"]
      ].map(([icon,name]) => <Pressable key={name} onPress={() => {setCategory(name);go("Library");}} style={s.categoryTile}><Text style={s.categoryIcon}>{icon}</Text><Text style={s.categoryName}>{name}</Text></Pressable>)}
    </View>
    <SectionTitle right={<Text style={s.smallLink} onPress={() => go("Routine")}>View routine →</Text>}>Your daily routine</SectionTitle>
    <ActionCard icon="☀" title="Morning essentials" detail="Cleanse · Moisturize · SPF" onPress={() => go("Routine")} />
    <ActionCard icon="☾" title="Evening reset" detail="Cleanse · Treat · Moisturize" onPress={() => go("Routine")} light />
    <Pressable onPress={() => go("Premium")} style={s.premiumBanner}><Text style={s.premiumBadge}>PRETTY THEORY PLUS</Text><Text style={s.premiumTitle}>A little more pretty.</Text><Text style={s.premiumDesc}>Explore what comes with Premium membership.</Text><Text style={s.premiumLink}>Discover Premium  →</Text></Pressable>
    <View style={s.adSlot}><Text style={s.adLabel}>ADVERTISEMENT</Text><Text style={s.adTitle}>A space for beauty brands</Text><Text style={s.adCopy}>Free members can enjoy Pretty Theory with clearly labeled sponsored placements. Ads will appear here once an ad network is connected.</Text></View>
    <SectionTitle>Beauty picks on a budget</SectionTitle>
    <View style={s.productFeature}><Text style={s.featureEyebrow}>SMART BEAUTY STARTS HERE</Text><Text style={s.featureTitle}>Good care doesn't have to cost a lot.</Text><Text style={s.featureBody}>Explore ingredient basics and affordable routine staples before you shop.</Text><Pressable style={s.darkButton} onPress={() => go("Products")}><Text style={s.darkButtonText}>Browse product guide  →</Text></Pressable></View>
  </ScrollView>;

  const Scan = () => <ScrollView contentContainerStyle={s.page}>
    <Text style={s.eyebrow}>PRETTY SCAN · PERSONALIZED PROFILE</Text>
    <Text style={s.pageTitle}>Let's understand{"\n"}your skin.</Text>
    <Text style={s.body}>A quick questionnaire can help you make a more informed routine. This is educational guidance, not a medical skin diagnosis or an AI photo scan.</Text>
    <View style={s.progressTrack}><View style={[s.progressFill,{width:((scanStep+1)/3*100)+"%"}]}/></View>
    {scanStep===0 ? <>
      <Text style={s.question}>1. How does your skin usually feel by midday?</Text>
      {["Oily or shiny","Dry or tight","Oily in some areas, dry in others","Comfortable / balanced","Not sure yet"].map(v => <Pill key={v} label={v} active={skinType===v} onPress={()=>setSkinType(v)}/>)}
      <Text style={s.question}>2. What would you like help with?</Text>
      <Text style={s.helper}>Choose all that apply.</Text>
      <View style={s.wrap}>{["Breakouts","Dryness","Oiliness","Uneven tone","Texture","Sensitivity","Dullness"].map(v=><Pill key={v} label={v} active={concerns.includes(v)} onPress={()=>toggle(v,concerns,setConcerns)}/>)}</View>
    </> : scanStep===1 ? <>
      <Text style={s.question}>3. What is your skincare budget?</Text>
      {["Under $25","$25–$50","$50–$100","Flexible"].map(v=><Pill key={v} label={v} active={budget===v} onPress={()=>setBudget(v)}/>)}
      <Text style={s.question}>4. Any sensitivities or ingredients you avoid?</Text>
      <Text style={s.helper}>You can leave this blank and check product labels before use.</Text>
      <View style={s.infoBox}><Text style={s.infoText}>Patch-test new products and introduce active ingredients gradually. If you have persistent irritation or a skin condition, a qualified clinician can give personal medical advice.</Text></View>
    </> : <>
      <View style={s.resultCard}><Text style={s.resultIcon}>✧</Text><Text style={s.resultTitle}>Your starting profile</Text><Text style={s.resultLabel}>SKIN FEEL</Text><Text style={s.resultValue}>{skinType}</Text><Text style={s.resultLabel}>YOUR CONCERNS</Text><Text style={s.resultValue}>{concerns.length ? concerns.join(", ") : "Still discovering"}</Text><Text style={s.resultLabel}>BUDGET</Text><Text style={s.resultValue}>{budget}</Text></View>
      <Text style={s.body}>Based on your answers, start simple: a gentle cleanser, a moisturizer that suits your skin, and broad-spectrum SPF 30 or higher during the day. Add targeted products one at a time.</Text>
      <Pressable style={s.darkButton} onPress={()=>go("Routine")}><Text style={s.darkButtonText}>See your starter routine →</Text></Pressable>
    </>}
    <View style={s.rowButtons}>
      {scanStep>0 && <Pressable style={s.outlineButton} onPress={()=>setScanStep(scanStep-1)}><Text style={s.outlineText}>Back</Text></Pressable>}
      {scanStep<2 && <Pressable style={[s.darkButton,{flex:1}]} onPress={()=>setScanStep(scanStep+1)}><Text style={s.darkButtonText}>Continue →</Text></Pressable>}
      {scanStep===2 && <Pressable style={s.outlineButton} onPress={()=>{setScanStep(0);go("Home");}}><Text style={s.outlineText}>Finish</Text></Pressable>}
    </View>
  </ScrollView>;

  const Routine = () => {
    const tasks=[["Cleanse","Use a gentle cleanser suited to your skin."],["Moisturize","Apply a comfortable moisturizer."],["Protect","Finish your morning routine with broad-spectrum SPF 30+."],["Optional treatment","Only add a targeted product if you know what you need."]];
    return <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>KEEP IT SIMPLE</Text><Text style={s.pageTitle}>Your daily{"\n"}routine.</Text><Text style={s.body}>A flexible starter routine. Adjust it to your skin and stop anything that causes irritation.</Text>
      <SectionTitle>☀ Morning</SectionTitle>{tasks.slice(0,3).map(([a,b])=><Pressable key={a} onPress={()=>toggle(a,routineDone,setRoutineDone)} style={s.checkRow}><View style={[s.check,{backgroundColor:routineDone.includes(a)?C.wine:C.white}]}>{routineDone.includes(a)&&<Text style={{color:"white"}}>✓</Text>}</View><View style={{flex:1}}><Text style={s.actionTitle}>{a}</Text><Text style={s.actionDetail}>{b}</Text></View></Pressable>)}
      <SectionTitle>☾ Evening</SectionTitle>{[tasks[0],tasks[3],tasks[1]].map(([a,b],i)=><View key={a+i} style={s.checkRow}><View style={s.check}/><View style={{flex:1}}><Text style={s.actionTitle}>{a}</Text><Text style={s.actionDetail}>{b}</Text></View></View>)}
      <View style={s.infoBox}><Text style={s.infoText}>You don't need a long routine to get started. Consistency and sun protection matter more than collecting lots of products.</Text></View>
    </ScrollView>;
  };

  const Library = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>THE BEAUTY EDIT</Text><Text style={s.pageTitle}>The library.</Text><Text style={s.body}>Helpful guides for every part of your beauty routine.</Text>
    <TextInput value={search} onChangeText={setSearch} placeholder="Search beauty guides..." placeholderTextColor={C.muted} style={s.search}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:18}}>{categories.map(c=><Pill key={c} label={c} active={category===c} onPress={()=>setCategory(c)}/>)}</ScrollView>
    {filteredGuides.length ? filteredGuides.map(g=><View key={g.title} style={s.guideCard}><Text style={s.guideCategory}>{g.category.toUpperCase()}</Text><Text style={s.guideTitle}>{g.title}</Text><Text style={s.actionDetail}>{g.detail}</Text><Pressable onPress={()=>toggleSaved(g.title)}><Text style={s.smallLink}>{saved.includes(g.title)?"♥ Saved":"♡ Save guide"}</Text></Pressable></View>) : <Text style={s.body}>No guides match that search yet. Try another topic.</Text>}
  </ScrollView>;

  const Products = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>THOUGHTFUL BEAUTY FINDS</Text><Text style={s.pageTitle}>Shop smarter.</Text><Text style={s.body}>A starter checklist of product types and what to look for. These are not paid placements or verified product endorsements.</Text>
    {products.map(p=><View key={p.name} style={s.productRow}><View style={s.productIcon}><Text style={{fontSize:24}}>✧</Text></View><View style={{flex:1}}><Text style={s.actionTitle}>{p.name}</Text><Text style={s.guideCategory}>{p.type.toUpperCase()} · {p.price}</Text><Text style={s.actionDetail}>{p.note}</Text></View><Pressable onPress={()=>toggleSaved(p.name)}><Text style={s.heart}>{saved.includes(p.name)?"♥":"♡"}</Text></Pressable></View>)}
    <View style={s.affiliateNote}><Text style={s.affiliateTitle}>A note about product links</Text><Text style={s.infoText}>Pretty Theory may earn a commission when you shop through qualifying affiliate links. We will label those links clearly. These starter listings are educational examples only; no affiliate links or paid endorsements are active yet.</Text></View>
    <View style={s.adSlot}><Text style={s.adLabel}>SPONSORED</Text><Text style={s.adTitle}>Beauty partner spotlight</Text><Text style={s.adCopy}>A clearly labeled space for a future brand or retailer partnership.</Text></View>
    <View style={s.infoBox}><Text style={s.infoText}>Check ingredient lists, prices, and availability with the retailer. Product suitability varies from person to person.</Text></View>
  </ScrollView>;

  const Makeup = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>MAKEUP STUDIO</Text><Text style={s.pageTitle}>Find your{"\n"}finish.</Text><Text style={s.body}>Learn your undertone before comparing foundation and concealer shades. Shade matching works best in natural daylight.</Text><Text style={s.question}>Which undertone sounds closest?</Text>{["Warm","Cool","Neutral","Not sure"].map(v=><Pill key={v} label={v} active={undertone===v} onPress={()=>setUndertone(v)}/>)}<View style={s.resultCard}><Text style={s.resultTitle}>Your selection</Text><Text style={s.resultValue}>{undertone}</Text><Text style={s.actionDetail}>{undertone==="Not sure"?"Compare how gold and silver jewelry look in daylight, and check the color of your skin at your jawline.":"Use this as a starting point when comparing shade descriptions; always test the shade on your jawline if possible."}</Text></View><SectionTitle>Explore makeup</SectionTitle>{["Foundation shade matching","Concealer basics","Everyday makeup routine","Brush and tool guide"].map(v=><ActionCard key={v} icon="💄" title={v} detail="A simple guide in the beauty library." onPress={()=>{setCategory("Makeup");go("Library");}}/>)}</ScrollView>;

  const Premium = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>PRETTY THEORY MEMBERSHIP</Text><Text style={s.pageTitle}>A little more pretty.</Text><Text style={s.body}>A free beauty space with optional paid extras. You can browse the website without paying; paid plans are not activated until secure checkout and member accounts are connected.</Text><View style={s.premiumPaywall}><Text style={s.premiumBadge}>FREE · ALWAYS</Text><Text style={s.paywallPrice}>$0</Text><Text style={s.paywallSub}>Start exploring with no payment details.</Text>{["Starter skin questionnaire and basic routines","Selected makeup and skincare tutorials","A few event-inspired looks","Basic affordable product guides"].map(v=><View key={v} style={s.benefitRow}><Text style={s.benefitCheck}>✦</Text><Text style={s.benefitText}>{v}</Text></View>)}</View><View style={s.premiumPaywall}><Text style={s.premiumBadge}>PRETTY THEORY PLUS · PROPOSED</Text><Text style={s.paywallPrice}>$4.99<Text style={s.paywallMonth}> / month</Text></Text><Text style={s.paywallSub}>Proposed price only · checkout is not connected yet.</Text>{["Full step-by-step makeup look library","Complete skin ritual and mask guides","The Daily Glow Club: daily missions, glow points, badges, and streaks","Personalized event and artist-inspired beauty plans","Save unlimited looks, routines, and product lists","New seasonal tutorials and expanded beauty edits"].map(v=><View key={v} style={s.benefitRow}><Text style={s.benefitCheck}>✦</Text><Text style={s.benefitText}>{v}</Text></View>)}</View><View style={s.premiumPaywall}><Text style={s.premiumBadge}>PRETTY THEORY VIP</Text><Text style={s.paywallPrice}>$15.99<Text style={s.paywallMonth}> / month</Text></Text><Text style={s.paywallSub}>The Inner Circle: everything in Plus, with exclusive VIP beauty extras.</Text>{["Everything in Plus","Monthly event-ready lookbooks","Early access to new tutorials","Exclusive seasonal beauty edits"].map(v=><View key={v} style={s.benefitRow}><Text style={s.benefitCheck}>✦</Text><Text style={s.benefitText}>{v}</Text></View>)}</View><View style={s.notePanel}><Text style={s.noteTitle}>No surprise charges</Text><Text style={s.noteCopy}>Membership prices are shown before checkout. Secure checkout requires a signed-in account, and you can review the subscription details before confirming payment. Your owner access remains separate from paid memberships.</Text></View></ScrollView>;

  const Profile = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>YOUR SPACE</Text><Text style={s.pageTitle}>Your beauty{"\n"}profile.</Text><View style={s.profileCard}><Text style={{fontSize:38,color:C.rose}}>♡</Text><Text style={s.resultTitle}>Pretty Theory member</Text><Text style={s.actionDetail}>Your routines and saved guides stay here on this device during this preview.</Text></View><Pressable onPress={()=>go("Premium")} style={s.premiumBanner}><Text style={s.premiumBadge}>PRETTY THEORY PLUS</Text><Text style={s.premiumTitle}>Explore membership</Text><Text style={s.premiumDesc}>See the planned benefits and launch price.</Text></Pressable><SectionTitle>Saved by you</SectionTitle>{saved.length?saved.map(v=><View key={v} style={s.guideCard}><Text style={s.guideTitle}>{v}</Text><Pressable onPress={()=>toggleSaved(v)}><Text style={s.smallLink}>Remove saved item</Text></Pressable></View>):<Text style={s.body}>You haven't saved anything yet. Tap the heart on a guide or product to keep it here.</Text>}<ActionCard icon="✧" title="Your skin profile" detail="Review your skin questionnaire." onPress={()=>{setScanStep(0);go("Scan");}}/><ActionCard icon="☼" title="Your routine" detail="Check off your daily essentials." onPress={()=>go("Routine")}/>{Platform.OS==="web"?<><ActionCard icon="⌂" title="Add Pretty Theory to your home screen" detail="Open your beauty space with one tap." onPress={()=>setInstallHelpOpen(v=>!v)}/>{installHelpOpen?<View style={s.infoBox}><Text style={s.infoText}>iPhone or iPad: Open Pretty Theory in Safari, tap Share, then choose Add to Home Screen.</Text><Text style={[s.infoText,{marginTop:8}]}>Android: Open Pretty Theory in Chrome, tap the three-dot menu, then choose Install app or Add to Home screen.</Text><Pressable onPress={()=>setInstallHelpOpen(false)}><Text style={s.smallLink}>Close instructions</Text></Pressable></View>:null}</>:null}<View style={s.infoBox}><Text style={s.infoText}>Preview version: account sign-in, cloud sync, photo-based analysis, and subscriptions are not connected yet.</Text></View></ScrollView>;

  const MakeupMap = () => {
    const tips = {
      "Base":"Dot foundation where you want coverage, usually around the center of the face. Blend outward in thin layers. You do not need a full-coverage base everywhere.",
      "Blush":"Place blush on the upper cheek area and blend toward the temples for a lifted look. Placement is personal, so experiment.",
      "Bronzer":"Sweep a little bronzer around the perimeter of the forehead and lightly under the cheekbone if you like warmth. Build slowly; bronzer adds warmth, while contour is usually cooler and more shadow-like.",
      "Eyes":"Keep your eyes open while mapping shadow. Place transition color where it remains visible with your natural crease, then deepen only where you want dimension.",
      "Brows":"Brush hairs into place first. Fill sparse areas with short, light strokes that mimic hair, then soften with a spoolie.",
      "Lips":"Trace your natural lip line first. If you want a fuller effect, slightly soften the liner just outside the edge in small sections rather than drawing a whole new shape."
    };
    return <ScrollView contentContainerStyle={s.page}>
      <Text style={s.eyebrow}>INTERACTIVE MAKEUP MAP</Text>
      <Text style={s.pageTitle}>Where does it go?</Text>
      <Text style={s.body}>Tap a part of the face to see where to place each product. This is a learning guide, not a rulebook.</Text>
      <View style={{alignItems:"center",marginVertical:18}}>
        <View style={{width:230,height:286,borderRadius:115,backgroundColor:"#EBCDBF",borderWidth:2,borderColor:"#D3A99E",alignItems:"center",justifyContent:"center",position:"relative"}}>
          <View style={{position:"absolute",top:76,left:38,width:52,height:18,borderRadius:20,backgroundColor:"#6C3B43",opacity:.78}}/>
          <View style={{position:"absolute",top:76,right:38,width:52,height:18,borderRadius:20,backgroundColor:"#6C3B43",opacity:.78}}/>
          <View style={{position:"absolute",top:98,left:53,width:23,height:9,borderBottomWidth:2,borderColor:"#4C2C32",borderRadius:12}}/>
          <View style={{position:"absolute",top:98,right:53,width:23,height:9,borderBottomWidth:2,borderColor:"#4C2C32",borderRadius:12}}/>
          <View style={{position:"absolute",top:111,width:15,height:45,borderRightWidth:2,borderColor:"#C08D82",borderRadius:10}}/>
          <View style={{position:"absolute",top:177,width:55,height:17,borderBottomWidth:3,borderColor:"#A65E69",borderRadius:30}}/>
          {[
            ["Brows",{left:12,top:25}],["Eyes",{left:82,top:84}],["Blush",{left:8,top:150}],
            ["Bronzer",{right:8,top:150}],["Base",{left:82,top:210}],["Lips",{left:82,top:250}]
          ].map(([name,position])=><Pressable key={name} onPress={()=>setMakeupZone(name)} style={[{position:"absolute",backgroundColor:makeupZone===name?C.wine:"rgba(255,255,255,.9)",paddingHorizontal:9,paddingVertical:6,borderRadius:15,borderWidth:1,borderColor:makeupZone===name?C.gold:C.line},position]}><Text style={{fontSize:10,color:makeupZone===name?C.white:C.wine,fontWeight:"700"}}>{name}</Text></Pressable>)}
        </View>
      </View>
      <View style={s.profileCard}><Text style={s.eyebrow}>MIMI’S PLACEMENT TIP</Text><Text style={s.resultTitle}>{makeupZone}</Text><Text style={[s.actionDetail,{color:C.cream,fontSize:14,lineHeight:23}]}>{tips[makeupZone]}</Text></View>
      <Text style={s.sectionTitle}>Choose another step</Text>
      <View style={{flexDirection:"row",flexWrap:"wrap",marginTop:12}}>{Object.keys(tips).map(name=><Pill key={name} label={name} active={makeupZone===name} onPress={()=>setMakeupZone(name)}/>)}</View>
      <Pressable style={s.darkButton} onPress={()=>Platform.OS==="web"?setWebPage("Mimi's Studio"):go("Mimi")}><Text style={s.darkButtonText}>Learn with Mimi →</Text></Pressable>
    </ScrollView>;
  };

  const pickCommunityMedia = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) { setCommunityNotice("Allow photo-library access to choose a look or tutorial."); return; }
      const result = await ImagePicker.launchImageLibraryAsync({mediaTypes:["images","videos"],allowsEditing:false,quality:0.85,videoMaxDuration:90});
      if (!result.canceled && result.assets && result.assets[0]) {
        const asset=result.assets[0];
        setCommunityMedia({uri:asset.uri,type:asset.type==="video"?"video":"image",name:asset.fileName||"Your beauty post"});
        setCommunityNotice("Media added to your local preview. It has not been uploaded.");
      }
    } catch (_) { setCommunityNotice("The media picker isn't available on this device yet."); }
  };
  const enterMimiOwner = async () => {
    if (!mimiOwnerCode.trim()) { setMimiOwnerNotice("Enter your private owner access code."); return; }
    setMimiOwnerBusy(true); setMimiOwnerNotice("");
    try {
      const response = await fetch("/api/mimi-owner", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ code: mimiOwnerCode.trim() }) });
      const data = await response.json();
      if (!response.ok || !data.owner) throw new Error(data.error || "That access code did not work.");
      setMimiOwnerAccess(true); setMimiOwnerCode("");
      setCommunityDisplayName("Mimi"); setCommunityHandle("prettytheory");
      setCommunityBio("The official Pretty Theory beauty bestie. Sharing beauty tips, little reminders, and a whole lot of love. ♡");
      setCommunityView("Feed"); setCommunityIdentity("Public profile"); setWebPage("Community");
    } catch (error) { setMimiOwnerNotice(error.message || "Owner access is unavailable right now."); }
    finally { setMimiOwnerBusy(false); }
  };
  const leaveMimiOwner = async () => {
    try { await fetch("/api/mimi-owner", { method: "DELETE", credentials: "include" }); } catch (_) {}
    setMimiOwnerAccess(false); setWebPage("Home"); setCommunityView("Feed");
  };

  const publishCommunityPost = () => {
    const caption=communityCaption.trim();
    if (!caption && !communityMedia) { setCommunityNotice("Add a photo, video, or a little caption first."); return; }
    // Preview-only composer: live moderation is intentionally deferred to a server-side review system.
    const post={id:String(Date.now()),caption,media:communityMedia,identity:communityIdentity,category:communityCategory,likes:0};
    setCommunityPosts(old=>[post,...old]); setCommunityCaption(""); setCommunityMedia(null);
    setCommunityNotice("Saved in this preview on this device only. Public posting needs secure accounts, storage, and moderation first.");
  };
  const Community = ({web=false}) => {
    const mainCategories=["Makeup look","Tutorial","Skincare"], extraCategories=["Product review","Lashes & brows","Nails"];
    const initials=(communityDisplayName.trim().split(/\s+/).map(x=>x[0]).join("").slice(0,2)||"B").toUpperCase();
    const cardStyle=web?w.topicCard:s.guideCard, textStyle=web?w.topicCopy:s.actionDetail;
    const bannerBg = loungeStyle.banner==="satin" ? "#681A36" : loungeStyle.banner==="wave" ? "#E9C7CF" : "#F4DDE0";
    const bannerFg = loungeStyle.banner==="satin" ? "#FFF4F1" : "#641D32";
    const frameBorder = loungeStyle.frame==="none" ? "transparent" : loungeStyle.frame==="pearl" ? "#E9D8D0" : "#C6A16B";
    const nameplateLabel = ({velvet:"The Velvet Lounge ✨",bow:"🎀",crown:"♛",heart:"♡",none:""})[loungeStyle.nameplate];
    return <ScrollView contentContainerStyle={web?{paddingBottom:40}:{...s.page,paddingBottom:40}} style={web?{flex:1}:undefined}>
      <View style={{backgroundColor:"#F8E5E7",borderRadius:24,borderWidth:1,borderColor:"#E5BFC6",padding:14,marginBottom:18}}>
        <View style={{backgroundColor:bannerBg,borderRadius:18,paddingVertical:22,paddingHorizontal:12,alignItems:"center",borderWidth:1.5,borderColor:C.gold,shadowColor:C.wine,shadowOpacity:.12,shadowRadius:8,shadowOffset:{width:0,height:3}}}><Text style={{fontSize:13,color:bannerFg,letterSpacing:2}}>✦ PRETTY THEORY ✦</Text><Text style={{fontFamily:"Georgia",fontStyle:"italic",fontSize:29,color:bannerFg,textAlign:"center",marginTop:5}}>{loungeStyle.banner==="satin"?"🎀  Velvet Lounge ♡":loungeStyle.banner==="wave"?"✧  Pretty in Pink  ✧":"❀  Bloom & Glow  ❀"}</Text><Text style={{fontSize:9,color:bannerFg,letterSpacing:1.5,marginTop:4}}>YOUR BEAUTY · YOUR SPACE · YOUR COMMUNITY</Text></View>
        <View style={{flexDirection:"row",alignItems:"center",gap:12,marginTop:14}}>
          <View style={{width:78,height:78,borderRadius:42,backgroundColor:"#F4D9DE",borderWidth:3,borderColor:frameBorder,alignItems:"center",justifyContent:"center",overflow:"hidden"}}>{mimiOwnerAccess?<MimiMascot size={68}/>:communityAvatarUrl?<Image source={{uri:communityAvatarUrl}} style={{width:72,height:72,borderRadius:38}} resizeMode="cover"/>:<Text style={{fontSize:24,color:C.wine,fontWeight:"700"}}>{initials}</Text>}</View>
          <View style={{flex:1}}><Text style={{fontFamily:"Georgia",fontSize:22,color:C.wine}}>{mimiOwnerAccess?"Mimi ♡":communityDisplayName}</Text><Text style={{fontSize:11,color:C.burgundy,marginTop:2}}>@{mimiOwnerAccess?"mimisglowclub":communityHandle}</Text>{mimiOwnerAccess?<Text style={{fontSize:9,color:C.wine,marginTop:5}}>♛ Official Pretty Theory</Text>:null}<Text style={{fontSize:11,color:C.muted,marginTop:5}}>{mimiOwnerAccess?"Your beauty bestie 💋":communityBio}</Text>{nameplateLabel?<View style={{alignSelf:"flex-start",backgroundColor:C.wine,borderRadius:16,paddingVertical:4,paddingHorizontal:9,marginTop:6}}><Text style={{fontSize:9,color:C.cream}}>{nameplateLabel}</Text></View>:null}</View>
          <Pressable onPress={()=>setCommunityView("My profile")} style={{backgroundColor:C.wine,borderRadius:22,paddingVertical:9,paddingHorizontal:12}}><Text style={{color:C.white,fontSize:10,fontWeight:"700"}}>Edit</Text></Pressable>
        </View>
        <View style={{flexDirection:"row",justifyContent:"space-around",backgroundColor:"#F1D5DA",borderRadius:15,paddingVertical:12,marginTop:14}}>{[["♡","Likes"],["☏","Comments"],["♧","Followers"],["＋","Following"]].map(([v,l])=><View key={l} style={{alignItems:"center",flex:1}}><Text style={{fontSize:18,color:C.wine}}>{v}</Text><Text style={{fontSize:10,color:C.wine,marginTop:3}}>{l}</Text></View>)}</View>
        <View style={{flexDirection:"row",flexWrap:"wrap",gap:6,marginTop:12}}>{["Posts","About","Favorites","Glow Bank"].map(v=><Pressable key={v} onPress={()=>setCommunityView(v==="Posts"?"Feed":v)} style={{flexGrow:1,backgroundColor:(v==="Posts"&&communityView==="Feed")||(v===communityView)?"#76213F":"#F5E3E5",borderRadius:18,paddingVertical:9,paddingHorizontal:10,alignItems:"center",borderWidth:1,borderColor:"#D9A8B2"}}><Text style={{fontSize:11,color:(v==="Posts"&&communityView==="Feed")||(v===communityView)?C.white:C.wine,fontWeight:"700"}}>{v}</Text></Pressable>)}</View>
      </View>
      <Text style={web?w.sectionKicker:s.eyebrow}>THE VELVET LOUNGE · PRETTY THEORY</Text><Text style={web?w.sectionTitle:s.pageTitle}>The Velvet Lounge</Text><Text style={web?w.sectionLead:s.body}>Your beauty community. Share your looks, find inspiration, and meet your beauty people.</Text>
      <View style={{backgroundColor:"#F8E6E8",borderRadius:18,borderWidth:1,borderColor:"#E6C5CA",padding:13,marginBottom:16}}>
        <Text style={{fontFamily:"Georgia",fontSize:17,color:C.wine}}>How the Velvet Lounge works ♡</Text>
        <Text style={{fontSize:11,color:C.muted,lineHeight:17,marginTop:6}}>Create your profile, choose your look, and share beauty posts with the community. Follow members whose posts you love. When two members follow each other, they can message privately. Be kind, keep personal details private, and use report or block if something feels wrong.</Text>
        <Text style={{fontSize:11,color:C.wine,lineHeight:17,marginTop:7}}>Mimi shares tips and announcements to help everyone feel welcome. Browse the feed, visit profiles, and use Glow Bank to unlock profile extras.</Text>
      </View>
      <View style={{flexDirection:"row",gap:10,marginBottom:18}}>{["Feed","My profile"].map(v=><Pressable key={v} onPress={()=>setCommunityView(v)} style={[web?w.tag:s.pill,communityView===v&&(web?w.selectedTag:s.pillActive)]}><Text style={[web?w.tagText:s.pillText,communityView===v&&(web?w.selectedTagText:s.pillTextActive)]}>{v}</Text></Pressable>)}</View>
      {!authUser && !mimiOwnerAccess ? <View style={cardStyle}><View style={{alignItems:"center",padding:22}}><Text style={web?w.topicTitle:s.resultTitle}>The Velvet Lounge is for members ♡</Text><Text style={[textStyle,{textAlign:"center",marginVertical:12}]}>Create a free Pretty Theory account or sign in to explore profiles and take part in the community.</Text><Pressable onPress={()=>setWebPage("Account")} style={web?w.primaryButton:s.darkButton}><Text style={web?w.primaryButtonText:s.darkButtonText}>Sign in / join free →</Text></Pressable></View></View> : communityView==="Glow Bank"?<View style={{backgroundColor:"#FBE9E9",borderRadius:24,padding:14,borderWidth:1,borderColor:"#E7C1C8",marginBottom:18}}>
  <View style={{backgroundColor:"#F5D9DD",borderRadius:22,padding:14,borderWidth:1,borderColor:"#E8C3C9"}}>
    <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><Text style={{fontFamily:"Georgia",fontSize:24,color:C.wine,fontStyle:"italic"}}>Pretty Theory</Text><Text style={{fontSize:24}}>🎀</Text></View>
    <View style={{flexDirection:"row",alignItems:"center",marginTop:8}}>
      <View style={{width:112,height:138,alignItems:"center",justifyContent:"flex-end",overflow:"hidden"}}><MimiMascot size={132}/></View>
      <View style={{flex:1,paddingLeft:8}}><Text style={{fontFamily:"Georgia",fontSize:31,lineHeight:35,color:C.wine,fontStyle:"italic"}}>The{"\n"}Glow Bank</Text><Text style={{fontFamily:"Georgia",fontSize:13,color:C.ink,marginTop:10}}>Earn. Redeem. Glow.</Text><Text style={{fontSize:11,color:C.wine,marginTop:6}}>♡ A little reward for every glow moment</Text></View>
    </View>
    <View style={{backgroundColor:"#FCEDEF",borderRadius:18,borderWidth:1,borderColor:"#E8C5CA",padding:13,flexDirection:"row",alignItems:"center",marginTop:10}}>
      <Text style={{fontSize:28,marginRight:12}}>⭐</Text><View style={{flex:1}}><Text style={{fontFamily:"Georgia",fontSize:13,color:C.wine}}>Your Glow Points</Text><Text style={{fontFamily:"Georgia",fontSize:26,color:C.wine,fontWeight:"700"}}>{ritualPoints.toLocaleString()} GP</Text><Text style={{fontSize:10,color:C.muted}}>Keep learning to earn more! ♡</Text></View><Text style={{fontSize:24,color:C.wine}}>›</Text>
    </View>
  </View>
  <View style={{flexDirection:"row",backgroundColor:"#F3D7DC",borderRadius:20,marginTop:12,padding:3,borderWidth:1,borderColor:"#E6BDC5"}}>
    {["Rewards","Mimi’s Closet","More"].map(tab=><Pressable key={tab} onPress={()=>setGlowBankSection(tab)} style={{flex:1,alignItems:"center",justifyContent:"center",paddingVertical:10,paddingHorizontal:2,borderRadius:18,backgroundColor:glowBankSection===tab?C.wine:"transparent"}}><Text style={{fontFamily:"Georgia",fontSize:tab==="Mimi’s Closet"?9:10,color:glowBankSection===tab?C.cream:C.wine,fontWeight:"700",textAlign:"center"}}>{tab}</Text></Pressable>)}
  </View>
  {glowBankSection==="Rewards"?<>
    <View style={{marginTop:20,backgroundColor:"#F8E6E8",borderRadius:18,padding:15,borderWidth:1,borderColor:"#E6C5CA"}}>
      <Text style={{fontFamily:"Georgia",fontSize:21,color:C.wine}}>✧ Rewards made for your profile ✧</Text>
      <Text style={{fontSize:11,color:C.muted,lineHeight:17,marginTop:6}}>Use your Glow Points to unlock banners, frames and nameplates. Rewards are not free — points are taken from your balance only when a redemption succeeds.</Text>
      <Pressable onPress={()=>setGlowBankSection("Mimi’s Closet")} style={{backgroundColor:C.wine,borderRadius:22,padding:12,alignItems:"center",marginTop:12}}><Text style={{color:C.cream,fontWeight:"700",fontSize:12}}>Explore Mimi's Closet →</Text></Pressable>
    </View>
    <Text style={{fontSize:10,color:C.muted,textAlign:"center",marginTop:12}}>Your Glow Points balance is shared with Skin Rituals. ♡</Text>
  </>:glowBankSection==="Mimi’s Closet"?<>
    <Text style={{fontFamily:"Georgia",fontSize:22,color:C.wine,marginTop:20}}>Mimi’s Closet ♡</Text><Text style={{fontSize:11,color:C.muted,marginTop:5,marginBottom:12}}>Little profile extras to make your space feel like you.</Text>
    {[{id:"velvet_bow_banner",icon:"🎀",label:"Velvet Bow Banner",points:500},{id:"golden_sparkle_frame",icon:"✧",label:"Golden Sparkle Frame",points:800},{id:"pretty_theory_nameplate",icon:"♛",label:"Pretty Theory Nameplate",points:1000}].map(item=><View key={item.id} style={{flexDirection:"row",alignItems:"center",padding:12,backgroundColor:"#F8E6E8",borderRadius:14,marginBottom:8,borderWidth:1,borderColor:"#E6C5CA"}}><Text style={{fontSize:25,marginRight:12}}>{item.icon}</Text><View style={{flex:1}}><Text style={{fontFamily:"Georgia",fontSize:13,color:C.wine}}>{item.label}</Text><Text style={{fontSize:10,color:C.muted}}>{unlockedRewardIds.includes(item.id)?"Already unlocked ♡":`Unlock for ${item.points.toLocaleString()} Glow Points`}</Text></View><Pressable disabled={unlockedRewardIds.includes(item.id)||glowRedeemBusy} onPress={()=>redeemGlowReward(item.id,item.label)} style={{backgroundColor:unlockedRewardIds.includes(item.id)?"#D9C7C8":C.wine,borderRadius:18,paddingVertical:8,paddingHorizontal:11}}><Text style={{fontSize:10,color:C.cream,fontWeight:"700"}}>{unlockedRewardIds.includes(item.id)?"Unlocked":glowRedeemBusy?"Please wait":"Redeem"}</Text></Pressable></View>)}
    {glowRedeemNotice?<Text style={{fontSize:11,color:C.wine,marginTop:8}}>{glowRedeemNotice}</Text>:null}
    <Pressable onPress={()=>setCommunityView("My profile")} style={{backgroundColor:C.wine,borderRadius:22,padding:12,alignItems:"center",marginTop:8}}><Text style={{color:C.cream,fontWeight:"700",fontSize:12}}>Customize my profile →</Text></Pressable>
  </>:<>
    <Text style={{fontFamily:"Georgia",fontSize:22,color:C.wine,marginTop:20}}>Your Rewards ♡</Text><Text style={{fontSize:11,color:C.muted,marginTop:5,marginBottom:12}}>Your redeemed rewards and delivery updates will appear here.</Text>
    {glowRewardHistory.length?glowRewardHistory.map((item,index)=><View key={index} style={{backgroundColor:"#F8E6E8",borderRadius:13,padding:12,marginBottom:8}}><Text style={{fontFamily:"Georgia",fontSize:14,color:C.wine}}>{{velvet_bow_banner:"Velvet Bow Banner",golden_sparkle_frame:"Golden Sparkle Frame",pretty_theory_nameplate:"Pretty Theory Nameplate"}[item.reward_id] || item.reward_id}</Text><Text style={{fontSize:10,color:C.muted}}>{item.points_spent} Glow Points · Unlocked</Text></View>):<View style={{backgroundColor:"#F8E6E8",borderRadius:16,padding:18,alignItems:"center"}}><Text style={{fontSize:32}}>🎁</Text><Text style={{fontFamily:"Georgia",fontSize:15,color:C.wine,marginTop:5}}>Your rewards will appear here ♡</Text><Text style={{fontSize:10,color:C.muted,textAlign:"center",marginTop:4}}>No rewards redeemed yet.</Text></View>}
    
  </>}
  <View style={{backgroundColor:"#F4DDE1",borderRadius:18,padding:13,marginTop:18,flexDirection:"row",alignItems:"center",borderWidth:1,borderColor:"#E5BFC6"}}><Text style={{fontSize:34,marginRight:12}}>🎁</Text><View style={{flex:1}}><Text style={{fontFamily:"Georgia",fontSize:16,color:C.wine}}>Your Rewards ♡</Text><Text style={{fontSize:10,color:C.muted}}>Your redeemed rewards and delivery updates appear here.</Text></View><Pressable onPress={()=>setGlowBankSection("More")}><Text style={{fontSize:11,color:C.wine}}>History ›</Text></Pressable></View>
  <Text style={{fontSize:9,color:C.muted,textAlign:"center",marginTop:12}}>Profile rewards use Glow Points. Redeem to unlock your extras.</Text>

  <Pressable onPress={()=>{if(web)setWebPage("Mimi's Studio");else setTab("Mimi");}} style={[web?w.primaryButton:s.darkButton,{marginTop:18}]}><Text style={web?w.primaryButtonText:s.darkButtonText}>Earn more Glow Points →</Text></Pressable><Pressable onPress={()=>setCommunityView("Feed")} style={{marginTop:14,alignSelf:"center"}}><Text style={web?w.textLink:s.smallLink}>← Back to the Lounge</Text></Pressable>
</View> : communityView==="My profile"?<View style={cardStyle}>
        {mimiOwnerAccess ? <View style={{alignItems:"center",padding:22}}><View style={{width:96,height:96,borderRadius:50,backgroundColor:C.wine,alignItems:"center",justifyContent:"center",borderWidth:3,borderColor:C.gold,marginBottom:12}}><MimiMascot size={74}/></View><Text style={web?w.topicTitle:s.resultTitle}>Mimi</Text><Text style={[textStyle,{marginTop:4}]}>@prettytheory · OFFICIAL</Text><View style={{backgroundColor:C.pale,borderRadius:12,padding:13,marginTop:12}}><Text style={[textStyle,{textAlign:"center"}]}>The official Pretty Theory beauty bestie. This is your private owner preview; member accounts and public profile access stay separate.</Text></View>
          <View style={{alignSelf:"stretch",marginTop:18,backgroundColor:"#FFF7F3",borderRadius:18,borderWidth:1,borderColor:C.gold,padding:13}}>
            <Text style={{fontFamily:"Georgia",fontSize:20,color:C.wine,textAlign:"center"}}>Mimi’s Posts ♡</Text>
            <Text style={{fontSize:10,color:C.muted,textAlign:"center",marginTop:4,marginBottom:12}}>A few notes from your beauty bestie</Text>
            {[
              ["Welcome to the Lounge 🎀","Welcome to The Velvet Lounge, beauty besties! This is your space to share your looks, swap tips, ask questions, and celebrate each other. Keep it kind, keep it fun, and let’s glow together. ♡"],
              ["A simple skincare reminder ✨","Keep your routine simple: cleanse gently, moisturize, and wear SPF during the day. You don’t need a 10-step routine to care for your skin."],
              ["Makeup is for having fun 💋","Beginner tip: start with a light layer and build slowly. Blend a little at a time, and remember makeup is for having fun—not hiding who you are!"],
              ["Let’s inspire each other 💗","What are you loving lately? Share a favorite lip gloss, your everyday beauty essential, or a tip that made getting ready easier."]
            ].map(([title,body])=><View key={title} style={{backgroundColor:"#F8E6E8",borderRadius:14,padding:12,marginBottom:9,borderWidth:1,borderColor:"#E6C5CA"}}>
              <Text style={{fontFamily:"Georgia",fontSize:14,color:C.wine}}>{title}</Text><Text style={{fontSize:11,color:C.ink,lineHeight:17,marginTop:5}}>{body}</Text><Text style={{fontSize:9,color:C.muted,marginTop:7}}>Mimi · @prettytheory · Official</Text>
            </View>)}
          </View>
          <View style={{alignSelf:"stretch",backgroundColor:"#F4E2E5",borderRadius:16,padding:13,marginTop:12}}>
            <Text style={{fontFamily:"Georgia",fontSize:17,color:C.wine}}>How the Velvet Lounge works ♡</Text>
            <Text style={{fontSize:11,color:C.ink,lineHeight:18,marginTop:7}}>♡ Create a profile, add a bio, and choose your own look.{"\n"}♡ Share makeup looks, skincare routines, tutorials, questions, and beauty finds.{"\n"}♡ Follow other members to keep up with their posts.{"\n"}♡ Messages are intended for mutual followers only.{"\n"}♡ Be kind, respect privacy, and use report or block if something feels wrong.</Text>
            <Text style={{fontSize:9,color:C.muted,lineHeight:14,marginTop:8}}>Community posting, messaging, reporting, and blocking are still preview features until their live services are connected.</Text>
          </View>
          <Pressable onPress={leaveMimiOwner} style={{marginTop:16}}><Text style={web?w.textLink:s.smallLink}>Leave owner preview ↗</Text></Pressable></View> : !authUser ? <View style={{alignItems:"center",padding:22}}>
          <Text style={web?w.topicTitle:s.resultTitle}>Your Velvet Lounge profile ♡</Text>
          <Text style={[textStyle,{textAlign:"center",marginVertical:12}]}>Create a free Pretty Theory account or sign in to set up your profile, add a picture, and keep your details saved.</Text>
          <Pressable onPress={()=>setWebPage("Account")} style={web?w.primaryButton:s.darkButton}><Text style={web?w.primaryButtonText:s.darkButtonText}>Sign in / join free →</Text></Pressable>
        </View> : communityProfileLoading ? <Text style={textStyle}>Loading your profile…</Text> : <>
          <View style={{alignItems:"center",paddingVertical:18}}>
            <Pressable onPress={uploadCommunityAvatar} style={{width:96,height:96,borderRadius:50,backgroundColor:C.wine,alignItems:"center",justifyContent:"center",borderWidth:3,borderColor:C.gold,marginBottom:12,overflow:"hidden"}}>
              {communityAvatarUrl?<Image source={{uri:communityAvatarUrl}} style={{width:90,height:90,borderRadius:46}} resizeMode="cover"/>:<Text style={{fontSize:28,color:C.cream,fontWeight:"700"}}>{initials}</Text>}
            </Pressable>
            <Pressable onPress={uploadCommunityAvatar}><Text style={web?w.textLink:s.smallLink}>Change profile picture</Text></Pressable>
            <Text style={[web?w.topicTitle:s.resultTitle,{marginTop:10}]}>{communityDisplayName}</Text>
            <Text style={textStyle}>@{communityHandle}</Text>
            <Text style={[textStyle,{textAlign:"center",maxWidth:420,marginTop:6}]}>{communityBio || "Add a little bio so the girlies can get to know you ♡"}</Text>
          </View>
          <Text style={web?w.guideHeading:s.eyebrow}>EDIT YOUR PROFILE</Text>
          <Text style={web?w.guideCopy:s.infoText}>NAME · {profileChangeLocked(communityDisplayNameChangedAt)?"Next change "+profileUnlockDate(communityDisplayNameChangedAt):"Change once a month"}</Text>
          <TextInput value={communityDisplayName} onChangeText={setCommunityDisplayName} editable={!profileChangeLocked(communityDisplayNameChangedAt)} maxLength={40} placeholder="Your name" placeholderTextColor={C.muted} style={[web?w.search:s.search,profileChangeLocked(communityDisplayNameChangedAt)&&{opacity:0.55}]}/>
          <Text style={web?w.guideCopy:s.infoText}>USERNAME · {profileChangeLocked(communityUsernameChangedAt)?"Next change "+profileUnlockDate(communityUsernameChangedAt):"Change once a month"}</Text>
          <TextInput value={communityHandle} onChangeText={v=>setCommunityHandle(v.toLowerCase().replace(/[^a-z0-9._]/g,"").slice(0,24))} editable={!profileChangeLocked(communityUsernameChangedAt)} maxLength={24} autoCapitalize="none" placeholder="Username" placeholderTextColor={C.muted} style={[web?w.search:s.search,profileChangeLocked(communityUsernameChangedAt)&&{opacity:0.55}]}/>
          <Text style={web?w.guideCopy:s.infoText}>BIO · UP TO 160 CHARACTERS</Text>
          <TextInput value={communityBio} onChangeText={setCommunityBio} maxLength={160} placeholder="A little about your beauty style…" placeholderTextColor={C.muted} multiline style={[web?w.search:s.search,{minHeight:88,textAlignVertical:"top"}]}/>
          <Text style={web?w.guideCopy:s.infoText}>{communityBio.length}/160 · Your bio and profile picture can be updated anytime.</Text>
          <Pressable onPress={saveCommunityProfile} disabled={communityProfileSaving} style={web?w.primaryButton:s.darkButton}><Text style={web?w.primaryButtonText:s.darkButtonText}>{communityProfileSaving?"Saving…":"Save profile changes →"}</Text></Pressable>          <View style={{backgroundColor:"#FFF8F3",borderWidth:1,borderColor:"#D8B98D",borderRadius:20,padding:14,marginTop:20,marginBottom:16}}>
            <View style={{alignSelf:"center",backgroundColor:C.wine,borderRadius:24,paddingVertical:9,paddingHorizontal:24,marginTop:-28,borderWidth:2,borderColor:C.gold}}><Text style={{fontFamily:"Georgia",fontSize:19,color:C.cream,fontWeight:"700"}}>Profile Style</Text></View>
            <Text style={{fontSize:11,color:C.muted,textAlign:"center",fontStyle:"italic",marginVertical:12}}>Give your profile a signature look inside Pretty Theory! ✨</Text>
            <Text style={{fontFamily:"Georgia",fontSize:17,color:C.wine,marginBottom:9}}>🎀 Banners</Text>
            <View style={{flexDirection:"row",gap:7,marginBottom:16}}>{[["satin","🎀","Satin bow","#681A36"],["wave","✧","Blush sparkle","#E9C7CF"],["floral","❀","Pink floral","#F4DDE0"]].map(([id,mark,label,bg])=><Pressable key={id} onPress={()=>saveLoungeStyle("banner",id)} style={{flex:1,height:66,borderRadius:12,backgroundColor:bg,borderWidth:loungeStyle.banner===id?3:1,borderColor:loungeStyle.banner===id?C.wine:"#D8B98D",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:23,color:id==="satin"?C.cream:C.wine}}>{mark}</Text><Text style={{fontSize:8,color:id==="satin"?C.cream:C.wine,marginTop:3}}>{label}</Text>{loungeStyle.banner===id?<Text style={{position:"absolute",right:5,top:2,color:id==="satin"?C.cream:C.wine,fontWeight:"800"}}>✓</Text>:null}</Pressable>)}</View>
            <View style={{height:1,backgroundColor:"#E9D9C9",marginBottom:14}}/><Text style={{fontFamily:"Georgia",fontSize:17,color:C.wine,marginBottom:9}}>♡ Profile Frames</Text>
            <View style={{flexDirection:"row",justifyContent:"space-between",gap:5,marginBottom:16}}>{[["none","⊘"],["gold","✧"],["bow","🎀"],["pearl","◌"],["leaf","❧"],["scallop","❀"]].map(([id,mark])=><Pressable key={id} onPress={()=>saveLoungeStyle("frame",id)} style={{width:44,height:48,borderRadius:25,borderWidth:loungeStyle.frame===id?3:1,borderColor:loungeStyle.frame===id?C.wine:C.gold,backgroundColor:"#F9E8E6",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:21,color:C.wine}}>{mark}</Text>{loungeStyle.frame===id?<Text style={{position:"absolute",right:-3,top:-5,color:C.wine,fontWeight:"900"}}>✓</Text>:null}</Pressable>)}</View>
            <View style={{height:1,backgroundColor:"#E9D9C9",marginBottom:14}}/><Text style={{fontFamily:"Georgia",fontSize:17,color:C.wine,marginBottom:9}}>♛ Badges / Nameplates</Text>
            <View style={{flexDirection:"row",flexWrap:"wrap",gap:7,marginBottom:12}}>{[["none","None"],["velvet","The Velvet Lounge ✨"],["bow","🎀"],["crown","♛"],["heart","♡"]].map(([id,label])=><Pressable key={id} onPress={()=>saveLoungeStyle("nameplate",id)} style={{borderRadius:22,paddingVertical:8,paddingHorizontal:12,backgroundColor:loungeStyle.nameplate===id?C.wine:"#F8E7E7",borderWidth:1,borderColor:loungeStyle.nameplate===id?C.gold:"#D9B8B8"}}><Text style={{fontSize:10,color:loungeStyle.nameplate===id?C.cream:C.wine,fontWeight:"700"}}>{label}</Text></Pressable>)}</View>
            <View style={{backgroundColor:"#F4E2E5",borderRadius:14,padding:12,marginTop:5}}><Text style={{fontFamily:"Georgia",fontSize:15,color:C.wine}}>✦ Glow Bank connection</Text><Text style={{fontSize:11,color:C.muted,marginTop:4}}>Your current balance: {ritualPoints} Glow Points. Earn points through Skin Rituals and use your Glow Bank for available rewards. Profile looks are free to customize.</Text><Pressable onPress={()=>setCommunityView("Glow Bank")} style={{marginTop:9,alignSelf:"flex-start",backgroundColor:C.wine,borderRadius:18,paddingVertical:8,paddingHorizontal:13}}><Text style={{fontSize:10,color:C.cream,fontWeight:"700"}}>View my Glow Bank →</Text></Pressable></View>
            {loungeStyleMessage?<Text style={{fontSize:10,color:C.wine,marginTop:10}}>{loungeStyleMessage}</Text>:null}
          </View>
          {communityProfileMessage?<Text style={[textStyle,{marginTop:10}]}>{communityProfileMessage}</Text>:null}
        </>}
        <Text style={web?w.guideHeading:s.eyebrow}>YOUR PUBLIC POSTS</Text>{communityPosts.filter(p=>p.identity!=="Anonymous").length===0?<Text style={textStyle}>Your public posts will appear here.</Text>:communityPosts.filter(p=>p.identity!=="Anonymous").map(p=><Text key={p.id} style={textStyle}>{p.caption||p.category}</Text>)}
      </View>:<>
        <View style={web?w.guidePanel:s.profileCard}>
          {mimiOwnerAccess ? <View style={{backgroundColor:C.pale,borderRadius:12,padding:12,marginBottom:14}}><Text style={{fontSize:9,letterSpacing:1.5,color:C.wine,fontWeight:"800"}}>PRIVATE OWNER PREVIEW · MIMI OFFICIAL ACCOUNT</Text><Text style={[web?w.guideCopy:s.actionDetail,{marginTop:5}]}>You are viewing the Lounge as Mimi. Regular members still need their own account.</Text><Pressable onPress={leaveMimiOwner} style={{marginTop:8}}><Text style={web?w.textLink:s.smallLink}>Exit owner preview</Text></Pressable></View> : null}
          <View style={{flexDirection:"row",alignItems:"center",gap:10,marginBottom:14}}>{communityAvatarUrl?<Image source={{uri:communityAvatarUrl}} style={{width:42,height:42,borderRadius:22}}/>:<View style={{width:42,height:42,borderRadius:22,backgroundColor:C.wine,alignItems:"center",justifyContent:"center"}}><Text style={{color:C.cream,fontWeight:"800"}}>{initials}</Text></View>}<View style={{flex:1}}><Text style={web?w.topicTitle:s.actionTitle}>{communityDisplayName}</Text><Text style={web?w.guideCopy:s.actionDetail}>@{communityHandle}</Text></View><Pressable onPress={()=>setCommunityView("My profile")}><Text style={web?w.textLink:s.smallLink}>My profile ↗</Text></Pressable></View>
          <Text style={web?w.guideHeading:s.eyebrow}>SHARE A POST</Text><View style={{flexDirection:"row",gap:8,marginBottom:12}}>{["Anonymous","Public profile"].map(v=><Pressable key={v} onPress={()=>setCommunityIdentity(v)} style={[web?w.tag:s.pill,communityIdentity===v&&(web?w.selectedTag:s.pillActive)]}><Text style={[web?w.tagText:s.pillText,communityIdentity===v&&(web?w.selectedTagText:s.pillTextActive)]}>{v}</Text></Pressable>)}</View>
          <Text style={web?w.guideHeading:s.eyebrow}>CATEGORY</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:7,marginBottom:8}}>{[...mainCategories,...(communityMoreCategories?extraCategories:[])].map(v=><Pressable key={v} onPress={()=>setCommunityCategory(v)} style={[web?w.tag:s.pill,communityCategory===v&&(web?w.selectedTag:s.pillActive)]}><Text style={[web?w.tagText:s.pillText,communityCategory===v&&(web?w.selectedTagText:s.pillTextActive)]}>{v}</Text></Pressable>)}<Pressable onPress={()=>setCommunityMoreCategories(v=>!v)} style={web?w.tag:s.pill}><Text style={web?w.tagText:s.pillText}>{communityMoreCategories?"Less −":"More +"}</Text></Pressable></View>
          <TextInput value={communityCaption} onChangeText={setCommunityCaption} placeholder="What's the look, routine, or tip?…" placeholderTextColor={C.muted} multiline style={web?w.search:s.search}/>
          <Pressable onPress={pickCommunityMedia} style={web?w.uploadBox:s.actionCard}><Text style={web?w.uploadTitle:s.actionTitle}>{communityMedia?"✓ "+(communityMedia.type==="video"?"Video":"Photo")+" selected":"＋ Add photo or video"}</Text><Text style={web?w.guideCopy:s.actionDetail}>Share a beauty look, tutorial, or product moment.</Text></Pressable>
          {communityMedia&&communityMedia.type==="image"?<Image source={{uri:communityMedia.uri}} style={web?w.photoPreview:{width:"100%",height:220,borderRadius:14,marginBottom:12}} resizeMode="cover"/>:null}
          {communityMedia&&communityMedia.type==="video"?<View style={[web?w.videoFrame:s.infoBox,{alignItems:"center",justifyContent:"center"}]}><Text style={{fontSize:30,color:C.cream}}>▶ VIDEO SELECTED</Text><Text style={{color:C.cream,fontSize:11}}>Preview only</Text></View>:null}
          <Pressable onPress={publishCommunityPost} style={web?w.primaryButton:s.darkButton}><Text style={web?w.primaryButtonText:s.darkButtonText}>Share post preview →</Text></Pressable>{communityNotice?<Text style={[web?w.guideCopy:s.actionDetail,{marginTop:10}]}>{communityNotice}</Text>:null}<Text style={web?w.guideCopy:s.infoText}>Preview only: posts stay on this device and are not shared with other members yet.</Text>
        </View>
        <Text style={web?w.sectionTitle:s.sectionTitle}>The Lounge feed</Text><View style={{flexDirection:"row",gap:8,marginVertical:12}}>{["For you","Makeup","Tutorials","Skincare"].map(v=><Pressable key={v} onPress={()=>setCommunityFilter(v==="Makeup"?"Makeup looks":v)} style={[web?w.tag:s.pill,communityFilter===(v==="Makeup"?"Makeup looks":v)&&(web?w.selectedTag:s.pillActive)]}><Text style={[web?w.tagText:s.pillText,communityFilter===(v==="Makeup"?"Makeup looks":v)&&(web?w.selectedTagText:s.pillTextActive)]}>{v}</Text></Pressable>)}</View>
        {communityPosts.filter(p=>!blockedCreators.includes(p.identity)).filter(p=>communityFilter==="For you"||(communityFilter==="Makeup looks"?p.category==="Makeup look":communityFilter==="Tutorials"?p.category==="Tutorial":p.category==="Skincare")).map(post=><View key={post.id} style={cardStyle}>
          <View style={{flexDirection:"row",alignItems:"center",gap:9,marginBottom:10}}><View style={{width:36,height:36,borderRadius:20,backgroundColor:C.wine,alignItems:"center",justifyContent:"center"}}><Text style={{color:C.cream,fontWeight:"700"}}>{post.identity==="Anonymous"?"♡":initials}</Text></View><View style={{flex:1}}><Text style={web?w.topicNumber:s.guideCategory}>{post.identity==="Anonymous"?"Anonymous beauty bestie":communityDisplayName+" · @"+communityHandle}</Text><Text style={web?w.priceHint:s.actionDetail}>{post.category}</Text></View><Pressable onPress={()=>setCommunityNotice("Use Report to flag a post. Live reporting will be connected before public launch.")}><Text style={web?w.textLink:s.smallLink}>•••</Text></Pressable></View>
          {post.media&&post.media.type==="image"?<Image source={{uri:post.media.uri}} style={{width:"100%",height:250,borderRadius:12,marginBottom:12}} resizeMode="cover"/>:null}{post.media&&post.media.type==="video"?<View style={[web?w.videoFrame:s.infoBox,{alignItems:"center",justifyContent:"center"}]}><Text style={{fontSize:32,color:C.cream}}>▶ VIDEO POST</Text><Text style={{color:C.cream}}>Preview mode</Text></View>:null}<Text style={textStyle}>{post.caption||"A beauty moment ✨"}</Text><View style={{flexDirection:"row",gap:16,marginTop:12}}><Text style={web?w.textLink:s.smallLink}>♡ {post.likes} likes</Text><Pressable onPress={()=>setCommunityNotice("Report saved in this local preview only. Live moderation is not connected.")}><Text style={web?w.textLink:s.smallLink}>Report</Text></Pressable><Pressable onPress={()=>{setBlockedCreators(old=>old.includes(post.identity)?old:[...old,post.identity]);setCommunityNotice("Creator hidden in this local preview.");}}><Text style={web?w.textLink:s.smallLink}>Block</Text></Pressable></View>
        </View>)}
        {communityPosts.length===0?<View style={web?w.notePanel:s.infoBox}><Text style={web?w.noteTitle:s.actionTitle}>Your feed is ready for its first look.</Text><Text style={web?w.noteCopy:s.infoText}>Share a makeup look, tutorial, product review, or beauty question to see your preview here.</Text></View>:null}
      </>}
      <View style={web?w.notePanel:s.infoBox}><Text style={web?w.noteTitle:s.actionTitle}>A safer beauty space</Text><Text style={web?w.noteCopy:s.infoText}>No sexual solicitation, grooming, threats, coercion, harassment, or sharing private images. DMs are off in this preview. Reporting and blocking are not connected to live moderation yet. If someone is in immediate danger, contact emergency services. In the U.S., the National Domestic Violence Hotline is 800-799-SAFE (7233), or text START to 88788.</Text></View>
    </ScrollView>;
  };
  const MimiStudio = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>YOUR BEAUTY COMPANION</Text><View style={{alignItems:"center",marginBottom:18}}><MimiMascot size={94}/></View><Text style={s.pageTitle}>Mimi's Studio.</Text><Text style={s.body}>Pick a beauty topic. Mimi keeps each lesson short, clear, and easy to follow, with simple step-by-step instructions.</Text><Pressable onPress={()=>go("Map")} style={s.actionCard}><Text style={{fontSize:24,marginRight:12}}>◉</Text><View style={{flex:1}}><Text style={s.actionTitle}>Interactive makeup map</Text><Text style={s.actionDetail}>Tap the face to learn where products go.</Text></View><Text style={s.chevron}>›</Text></Pressable><View style={{flexDirection:"row",flexWrap:"wrap",marginBottom:18}}>{["Skin care","Makeup","Lashes","Brows","Body","Nails","Fragrance"].map(item=><Pill key={item} label={item} active={mimiCategory===item} onPress={()=>{setMimiCategory(item);setMimiStep(0);}}/>)}</View><View style={s.profileCard}><Text style={s.eyebrow}>{mimiCategory.toUpperCase()} · STEP {mimiStep+1} OF {mimiLessons[mimiCategory].length}</Text><Text style={s.actionTitle}>{mimiLessons[mimiCategory][mimiStep][0]}</Text><Text style={s.actionDetail}>{mimiLessons[mimiCategory][mimiStep][1]}</Text><Text style={[s.eyebrow,{marginTop:14}]}>MIMI’S STUDIO TIP</Text><Text style={s.actionDetail}>{mimiLessons[mimiCategory][mimiStep][2]}</Text><Text style={[s.eyebrow,{marginTop:14}]}>BEAUTY WORD, MADE SIMPLE</Text><Text style={s.actionDetail}>{mimiLessons[mimiCategory][mimiStep][3]}: {mimiLessons[mimiCategory][mimiStep][4]}</Text><View style={{flexDirection:"row",justifyContent:"space-between",marginTop:18}}><Pressable onPress={()=>setMimiStep(v=>Math.max(0,v-1))}><Text style={s.smallLink}>Back</Text></Pressable><Pressable onPress={()=>setMimiStep(v=>v>=mimiLessons[mimiCategory].length-1?0:v+1)}><Text style={s.smallLink}>{mimiStep>=mimiLessons[mimiCategory].length-1?"Start again":"Next step →"}</Text></Pressable></View></View><Text style={s.actionDetail}>Video demonstrations are available in Mimi's Studio on the website. Videos are from their original creators.</Text></ScrollView>;
  const screens = {Home,Scan,Routine,Library,Products,Makeup,Profile,Premium,Mimi:MimiStudio,Map:MakeupMap,Community};
  const Current = screens[tab] || Home;
  const nav = [["Home","⌂"],["Community","♡"],["Mimi","✦"],["Scan","◎"],["Library","▤"],["Profile","◉"]];

  const webNav = ["Home", "Explore", "Community", "Mimi's Studio", "Pretty Scan", "Membership", "Account"];
  const webCards = [
    {eyebrow:"SKINCARE",title:"Build a routine that makes sense",copy:"Start with the basics, understand ingredients, and create a routine you can actually stick with."},
    {eyebrow:"MAKEUP",title:"Find your everyday finish",copy:"Learn about undertones, complexion products, tools, and techniques without the overwhelm."},
    {eyebrow:"LASHES & BROWS",title:"The little details matter",copy:"Explore gentle care basics, brow shaping concepts, and lash-friendly beauty habits."}
  ];
  const WelcomeIntroScreen = () => <SafeAreaView style={[s.safe,{backgroundColor:C.cream}]}>
    <StatusBar barStyle="light-content" backgroundColor={C.deep}/>
    <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:"center",padding:22}}>
      <View style={{backgroundColor:C.deep,borderRadius:26,padding:26,maxWidth:620,width:"100%",alignSelf:"center"}}>
        <Text style={{fontSize:11,letterSpacing:2.5,color:"#D9B9B8",fontWeight:"800",marginBottom:16}}>WELCOME TO YOUR BEAUTY SPACE</Text>
        <View style={{alignItems:"center",marginBottom:18}}>
          <MimiMascot size={104}/>
          <Text style={{fontSize:31,color:C.cream,fontFamily:"Georgia",fontStyle:"italic",marginTop:12}}>Pretty Theory</Text>
          <Text style={{fontSize:10,letterSpacing:2,color:"#D9B9B8",marginTop:5}}>LEARN BEAUTY. BUILD CONFIDENCE.</Text>
        </View>
        <Text style={{fontSize:23,lineHeight:30,color:C.cream,fontFamily:"Georgia",textAlign:"center",marginBottom:14}}>Beauty is more than a look. It's something you learn, explore, and make your own.</Text>
        <Text style={{fontSize:14,lineHeight:23,color:"#F3E8E4",marginBottom:12}}>Welcome to Pretty Theory — a space where beauty, education, creativity, and community come together. Whether you're just starting your skincare journey, learning makeup techniques, or looking for fresh inspiration, we're here to help you explore with confidence and at your own pace.</Text>
        <Text style={{fontSize:14,lineHeight:23,color:"#F3E8E4",marginBottom:12}}>Meet Mimi, your beauty companion. Explore her Studio for beginner-friendly lessons, discover practical tips for skincare, makeup, lashes, brows, body care, and nails, and find helpful tools designed to make learning feel simple, welcoming, and fun.</Text>
        <Text style={{fontSize:14,lineHeight:23,color:"#F3E8E4",marginBottom:12}}>And this is only the beginning. Pretty Theory is starting here as a website, with a bigger vision to grow into a full mobile app. Our goal is to bring your favorite beauty lessons, tools, and experiences right to your fingertips, wherever your day takes you.</Text>
        <Text style={{fontSize:14,lineHeight:23,color:"#F3E8E4",marginBottom:20}}>We're building thoughtfully, adding new features, and looking ahead to what's next. For now, take a look around, try the demo, and make yourself at home. We're so glad you're here.</Text>
        <Text style={{fontSize:19,lineHeight:26,color:"#E9C8C9",fontFamily:"Georgia",fontStyle:"italic",textAlign:"center",marginBottom:20}}>This is Pretty Theory. Your beauty journey, your way. ♡</Text>
        <Pressable onPress={async()=>{setWelcomeIntroSeen(true);try{if(Platform.OS==="web")window.localStorage.setItem("pretty-theory-welcome-seen-v2","yes");else await AsyncStorage.setItem("pretty-theory-welcome-seen-v2","yes");}catch(_){}}} style={{backgroundColor:C.gold,borderRadius:14,padding:15,alignItems:"center"}}>
          <Text style={{color:C.deep,fontWeight:"800",fontSize:14}}>Explore Pretty Theory →</Text>
        </Pressable>
      </View>
    </ScrollView>
  </SafeAreaView>;

  const monthOptions = ["January","February","March","April","May","June","July","August","September","October","November","December"].map((label,index)=>({label,value:String(index+1)}));
  const dayOptions = Array.from({length:31},(_,index)=>({label:String(index+1),value:String(index+1)}));
  const yearOptions = Array.from({length:new Date().getFullYear()-1899},(_,index)=>{const year=new Date().getFullYear()-index;return {label:String(year),value:String(year)};});
  const AgeGateScreen = () => <SafeAreaView style={[s.safe,{flex:1,backgroundColor:C.cream}]}>
    <StatusBar barStyle="dark-content" backgroundColor={C.cream}/>
    <ScrollView
      style={{flex:1,width:"100%"}}
      contentContainerStyle={{flexGrow:1,justifyContent:"center",alignItems:"center",paddingHorizontal:20,paddingVertical:28}}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
    <View style={{backgroundColor:C.deep,borderRadius:26,padding:24,maxWidth:480,width:"100%",alignSelf:"center"}}>
      <Text style={{fontSize:28,color:C.cream,fontFamily:"Georgia",marginBottom:8}}>Pretty Theory ✦</Text>
      <Text style={{fontSize:11,letterSpacing:2,color:"#D9B9B8",marginBottom:20}}>A BEAUTY SPACE FOR AGES 13+</Text>
      {ageGateStatus === "checking" ? <Text style={{fontSize:15,lineHeight:23,color:C.cream}}>Loading your age check…</Text> : ageGateStatus === "blocked" ? <>
        <Text style={{fontSize:23,color:C.cream,fontFamily:"Georgia",marginBottom:10}}>Thanks for stopping by.</Text>
        <Text style={{fontSize:14,lineHeight:22,color:"#F3E8E4"}}>Pretty Theory is currently intended for people age 13 and older, so this service isn't available based on the date entered.</Text>
      </> : <>
        <Text style={{fontSize:23,color:C.cream,fontFamily:"Georgia",marginBottom:10}}>Before you come in…</Text>
        <Text style={{fontSize:14,lineHeight:22,color:"#F3E8E4",marginBottom:16}}>Please enter your date of birth so we can check that you meet our minimum age of 13.</Text>
        <View style={{width:"100%",marginBottom:10}}>
          <View style={{flexDirection:"row",alignItems:"center",gap:8,width:"100%"}}>
            {[
              {id:"month",label:"Month",value:birthMonth,display:birthMonth ? monthOptions.find(option=>option.value===birthMonth)?.label : "Month",flex:1},
              {id:"day",label:"Day",value:birthDay,display:birthDay || "Day",flex:0.72},
              {id:"year",label:"Year",value:birthYear,display:birthYear || "Year",flex:0.95}
            ].map(field=><View key={field.id} style={{flex:field.flex,minWidth:0}}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Birth ${field.label}`} onPress={()=>setAgePickerOpen(agePickerOpen===field.id?"":field.id)} style={{height:54,paddingHorizontal:10,borderWidth:1,borderColor:"#D8C8C4",borderRadius:12,backgroundColor:C.cream,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}>
                <Text numberOfLines={1} style={{fontSize:14,color:field.value?C.ink:"#8F7D7D"}}>{field.display}</Text>
                <Text style={{fontSize:12,color:C.muted,marginLeft:4}}>⌄</Text>
              </Pressable>
            </View>)}
          </View>
          {agePickerOpen ? <View style={{marginTop:8,maxHeight:210,borderWidth:1,borderColor:"#D8C8C4",borderRadius:12,backgroundColor:C.cream,overflow:"hidden"}}>
            <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {(agePickerOpen==="month"?monthOptions:agePickerOpen==="day"?dayOptions:yearOptions).map(option=><Pressable key={option.value} onPress={()=>{
                if(agePickerOpen==="month") setBirthMonth(option.value);
                else if(agePickerOpen==="day") setBirthDay(option.value);
                else setBirthYear(option.value);
                setAgePickerOpen("");
                setAgeGateMessage("");
              }} style={{minHeight:42,paddingHorizontal:14,paddingVertical:10,justifyContent:"center",backgroundColor:((agePickerOpen==="month"&&birthMonth===option.value)||(agePickerOpen==="day"&&birthDay===option.value)||(agePickerOpen==="year"&&birthYear===option.value))?"#EAD9D7":C.cream}}>
                <Text style={{fontSize:14,color:C.ink}}>{option.label}</Text>
              </Pressable>)}
            </ScrollView>
          </View> : null}
        </View>        {ageGateMessage ? <Text style={{color:"#FFD8D8",fontSize:12,marginBottom:10}}>{ageGateMessage}</Text> : null}
        <Pressable onPress={submitAgeGate} style={{backgroundColor:C.gold,borderRadius:12,padding:14,alignItems:"center"}}>
          <Text style={{color:C.deep,fontWeight:"800",fontSize:14}}>Continue</Text>
        </Pressable>
        <Text style={{fontSize:11,lineHeight:17,color:"#D9B9B8",marginTop:14}}>Your date is checked on this device only. We do not send or store your birth date; only the age-check result is saved locally. This is an age screen, not identity verification.</Text>
      </>}
    </View>
    </ScrollView>

  </SafeAreaView>;

  const WebSite = () => <View style={w.site}>
    <View style={w.topNotice}><Text style={w.topNoticeText}>A MORE THOUGHTFUL WAY TO DO BEAUTY ✦</Text></View>
    <View style={[w.header,isNarrowScreen&&w.headerMobile]}>
      {isNarrowScreen ? <>
        <View style={w.headerMobileTop}>
          <Pressable onPress={()=>setWebPage("Home")}><Text style={w.logo}>Pretty Theory <Text style={{color:C.rose}}>✦</Text></Text><Text style={w.logoTag}>BEAUTY, MADE PERSONAL</Text></Pressable>
          <Pressable style={w.headerCta} onPress={()=>setWebPage("Account")}><Text style={w.headerCtaText}>Join free ♡</Text></Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={w.mobileNavScroll} contentContainerStyle={w.mobileNavContent}>
          <View style={w.nav}>{webNav.map(item=><Pressable key={item} onPress={()=>{if(item==="Community")setCommunityView("Feed");setWebPage(item);}} style={w.navButton}><Text style={[w.navText,webPage===item&&w.navTextActive]}>{item==="Community"?"The Velvet Lounge":item}</Text></Pressable>)}</View>
        </ScrollView>
      </> : <>
        <Pressable onPress={()=>setWebPage("Home")}><Text style={w.logo}>Pretty Theory <Text style={{color:C.rose}}>✦</Text></Text><Text style={w.logoTag}>BEAUTY, MADE PERSONAL</Text></Pressable>
        <View style={w.nav}>{webNav.map(item=><Pressable key={item} onPress={()=>setWebPage(item)} style={w.navButton}><Text style={[w.navText,webPage===item&&w.navTextActive]}>{item==="Community"?"The Velvet Lounge":item}</Text></Pressable>)}</View>
        <Pressable style={w.headerCta} onPress={()=>setWebPage("Account")}><Text style={w.headerCtaText}>Join free ♡</Text></Pressable>
      </>}
    </View>
    <ScrollView style={w.webScroll} contentContainerStyle={w.webContent}>
      {webPage==="Mimi Owner Access" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>PRIVATE · PRETTY THEORY OWNER</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Mimi’s owner entrance.</Text><Text style={w.sectionLead}>This private entrance is only for the Pretty Theory owner. Regular members must still create their own account to use the Velvet Lounge.</Text>
        <View style={w.notePanel}><Text style={w.noteTitle}>Your official Mimi profile</Text><Text style={w.noteCopy}>Enter your private owner access code to preview the Velvet Lounge as Mimi. This does not create a member account or open a public guest mode.</Text></View>
        <Text style={w.guideHeading}>PRIVATE OWNER ACCESS CODE</Text><TextInput value={mimiOwnerCode} onChangeText={setMimiOwnerCode} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="Enter your private code" placeholderTextColor={C.muted} style={w.search} onSubmitEditing={enterMimiOwner}/>
        {mimiOwnerNotice ? <Text style={[w.guideCopy,{marginBottom:12}]}>{mimiOwnerNotice}</Text> : null}
        <Pressable disabled={mimiOwnerBusy} onPress={enterMimiOwner} style={w.primaryButton}><Text style={w.primaryButtonText}>{mimiOwnerBusy?"Checking access…":"Enter Mimi’s account →"}</Text></Pressable>
        <Pressable onPress={()=>setWebPage("Home")} style={{marginTop:16}}><Text style={w.textLink}>Back to Pretty Theory</Text></Pressable>
      </View>}
      {webPage==="VIP Invite" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>A PRIVATE PRETTY THEORY INVITATION</Text>
        <Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>A little something, just for you. ♡</Text>
        <Text style={w.sectionLead}>You've been personally invited to the Pretty Theory VIP circle. This private page is not listed in the public navigation.</Text>
        <View style={[w.guidePanel,{backgroundColor:C.deep,borderColor:C.deep}]}>
          <Text style={[w.guideHeading,{color:"#E9C8C9"}]}>YOUR FRIENDS & FAMILY PERK</Text>
          <Text style={[w.topicTitle,{color:C.cream,fontSize:28}]}>VIP INVITATION</Text>
          <Text style={{fontSize:14,lineHeight:23,color:"#F0DFDE",marginBottom:14}}>3 months of VIP access free, followed by 50% off recurring VIP membership pricing while the subscription remains eligible.</Text>
          <View style={{backgroundColor:C.cream,borderRadius:13,padding:14,marginTop:4}}>
            <Text style={{fontSize:9,letterSpacing:1.5,color:C.rose,fontWeight:"800",marginBottom:6}}>PRIVATE INVITATION</Text>
            <Text style={{fontSize:14,lineHeight:21,color:C.wine,fontWeight:"700"}}>Use PRETTYVIP when joining VIP: enjoy 3 months free, then 50% off monthly while eligible.</Text>
          </View>
        </View>
        <View style={w.notePanel}>
          <Text style={w.noteTitle}>A quick note before you join</Text>
          <Text style={w.noteCopy}>This invitation page is live as an information page, but VIP checkout and promo-code redemption are not connected yet. The code is not active for billing, and no payment will be taken here. We'll update this page when secure membership checkout is ready.</Text>
        </View>
        <Pressable style={w.primaryButton} onPress={()=>setWebPage("Account")}><Text style={w.primaryButtonText}>Create your Pretty Theory account →</Text></Pressable>
        <Pressable style={{marginTop:16}} onPress={()=>setWebPage("Home")}><Text style={w.textLink}>Explore Pretty Theory</Text></Pressable>
      </View>}
      {webPage==="Demo" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>PRETTY THEORY · DEMO MODE</Text>
        <Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Take a peek inside.</Text>
        <Text style={w.sectionLead}>Everything marked SAMPLE is fictional example content, not a real member or personal scan.</Text>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>SAMPLE MEMBER</Text><Text style={w.topicTitle}>Meet Avery ♡</Text><Text style={w.topicCopy}>Combination-leaning skin · beginner routine · budget under $25. This sample profile is made up.</Text>
        </View>
        <View style={w.cardGrid}>
          <Pressable style={w.topicCard} onPress={()=>setDemoView("scan")}><Text style={w.topicNumber}>01 · SAMPLE</Text><Text style={w.topicTitle}>Pretty Scan</Text><Text style={w.topicCopy}>See an example profile result.</Text><Text style={w.textLink}>View sample ↗</Text></Pressable>
          <Pressable style={w.topicCard} onPress={()=>setWebPage("Mimi's Studio")}><Text style={w.topicNumber}>02 · REAL LESSONS</Text><Text style={w.topicTitle}>Mimi's Studio</Text><Text style={w.topicCopy}>Open the actual beginner-friendly lessons.</Text><Text style={w.textLink}>Meet Mimi ↗</Text></Pressable>
          <Pressable style={w.topicCard} onPress={()=>setDemoView("community")}><Text style={w.topicNumber}>03 · SAMPLE</Text><Text style={w.topicTitle}>Velvet Lounge</Text><Text style={w.topicCopy}>Preview a fictional community post.</Text><Text style={w.textLink}>View sample ↗</Text></Pressable>
          <Pressable style={w.topicCard} onPress={()=>setDemoView("routine")}><Text style={w.topicNumber}>04 · SAMPLE</Text><Text style={w.topicTitle}>Beauty Routine</Text><Text style={w.topicCopy}>See how a simple plan is organized.</Text><Text style={w.textLink}>View sample ↗</Text></Pressable>
        </View>
        {demoView==="scan" && <View style={w.notePanel}><Text style={w.guideHeading}>SAMPLE RESULT · NOT A REAL SCAN</Text><Text style={w.noteTitle}>Combination-leaning</Text><Text style={w.noteCopy}>This is a made-up example. The real questionnaire uses the answers a visitor chooses and does not diagnose skin conditions.</Text><Pressable onPress={()=>setWebPage("Pretty Scan")}><Text style={w.textLink}>Try the questionnaire yourself →</Text></Pressable></View>}
        {demoView==="community" && <View style={w.guidePanel}><Text style={w.guideHeading}>FICTIONAL SAMPLE POST</Text><Text style={w.guideTitle}>beautyday ♡</Text><Text style={w.guideCopy}>“Trying a softer everyday makeup look this week. What is one product you always keep in your bag?”</Text><Text style={w.cardStatus}>DEMO CONTENT · NOT A REAL MEMBER</Text></View>}
        {demoView==="routine" && <View style={w.guidePanel}><Text style={w.guideHeading}>SAMPLE DAILY ROUTINE</Text>{[["Morning","Gentle cleanse · moisturizer · SPF 30+"],["Evening","Remove makeup · cleanse · moisturizer"],["Weekly","Optional gentle mask if suitable"]].map(([label,copy])=><View key={label} style={w.guideRow}><Text style={w.guideNumber}>♡</Text><View style={{flex:1}}><Text style={w.guideTitle}>{label}</Text><Text style={w.guideCopy}>{copy}</Text></View></View>)}</View>}
        <Pressable style={w.primaryButton} onPress={()=>{setDemoView("overview");setWebPage("Account");}}><Text style={w.primaryButtonText}>Create your free account →</Text></Pressable>
      </View>}
      {webPage==="Account" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>YOUR PRETTY THEORY SPACE</Text>
        <Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>{authUser ? "Welcome back, beauty." : authMode==="signup" ? "Create your free account." : "Welcome back."}</Text>
        <Text style={w.sectionLead}>{authUser ? "Your account is connected. More member tools are on the way." : "Create an account with your email and password. A phone number is optional."}</Text>
        {authUser ? <View style={w.guidePanel}><Text style={w.guideHeading}>SIGNED IN</Text><Text style={w.topicTitle}>{authUser.user_metadata?.display_name || "Beauty lover"}</Text><Text style={w.topicCopy}>{authUser.email}</Text><Pressable style={w.primaryButton} onPress={handleSignOut}><Text style={w.primaryButtonText}>Sign out</Text></Pressable></View> : <View style={w.guidePanel}>
          <Text style={w.guideHeading}>{authMode==="signup"?"LET'S GET YOU STARTED":"SIGN IN"}</Text>
          {authMode==="signup" && <><TextInput value={authName} onChangeText={setAuthName} placeholder="Display name (optional)" placeholderTextColor={C.muted} style={{borderWidth:1,borderColor:C.line,borderRadius:12,padding:13,marginBottom:10,backgroundColor:C.white,color:C.ink}}/><TextInput value={authPhone} onChangeText={setAuthPhone} placeholder="Phone number (optional)" placeholderTextColor={C.muted} keyboardType="phone-pad" style={{borderWidth:1,borderColor:C.line,borderRadius:12,padding:13,marginBottom:6,backgroundColor:C.white,color:C.ink}}/><Text style={w.guideCopy}>Your number is kept as a private contact detail. It is not verified and is not used for sign-in or text messages.</Text></>}
          <TextInput value={authEmail} onChangeText={setAuthEmail} placeholder="Email address" placeholderTextColor={C.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" style={{borderWidth:1,borderColor:C.line,borderRadius:12,padding:13,marginTop:12,marginBottom:10,backgroundColor:C.white,color:C.ink}}/>
          <TextInput value={authPassword} onChangeText={setAuthPassword} placeholder="Password (10+ characters)" placeholderTextColor={C.muted} secureTextEntry autoComplete={authMode==="signup"?"new-password":"current-password"} style={{borderWidth:1,borderColor:C.line,borderRadius:12,padding:13,marginBottom:12,backgroundColor:C.white,color:C.ink}}/>
          <Pressable disabled={authBusy||!supabase} onPress={handleAuthSubmit} style={[w.primaryButton,{opacity:authBusy||!supabase?0.55:1}]}><Text style={w.primaryButtonText}>{authBusy?"Please wait…":authMode==="signup"?"Create account →":"Sign in →"}</Text></Pressable>
          {authMode==="signin" && <Pressable onPress={handlePasswordReset} style={{marginTop:14}}><Text style={w.textLink}>Forgot your password?</Text></Pressable>}
          <Pressable onPress={()=>{setAuthMode(authMode==="signup"?"signin":"signup");setAuthNotice("");}} style={{marginTop:16}}><Text style={w.textLink}>{authMode==="signup"?"Already have an account? Sign in":"New here? Create an account"}</Text></Pressable>
          <Text style={[w.guideCopy,{marginTop:16}]}>By creating an account, you agree to the <Text onPress={()=>setWebPage("Terms")} style={w.textLink}>Terms</Text> and acknowledge the <Text onPress={()=>setWebPage("Privacy")} style={w.textLink}>Privacy Notice</Text>.</Text>
        </View>}
        {!!authNotice && <View style={w.notePanel}><Text style={w.noteCopy}>{authNotice}</Text></View>}
      </View>}
      {webPage==="Community" && Community({web:true})}
      {webPage==="Privacy" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>PRIVACY · DRAFT FOR REVIEW</Text><Text style={w.sectionTitle}>Your privacy matters.</Text>
        <Text style={w.sectionLead}>This draft describes the features currently present in the Pretty Theory code reviewed on December 5, 2026. It is not ready to publish until the business details and vendor settings below are confirmed and the policy is reviewed by a qualified privacy attorney.</Text>
        <View style={w.notePanel}><Text style={w.noteTitle}>Important details to complete</Text><Text style={w.noteCopy}>Business operator: [INSERT LEGAL BUSINESS NAME]. Privacy contact: [INSERT A MONITORED PRIVACY EMAIL]. Effective date: [INSERT DATE]. Do not publish this page with these placeholders.</Text></View>
        <Text style={w.topicTitle}>What the current app does</Text><Text style={w.topicCopy}>Pretty Theory currently saves daily Glow progress on your device. The Velvet Lounge is still a local preview: profile edits, draft posts, and selected media are not shared with other members. Account sign-up uses Supabase Auth. Email and password are handled by Supabase; Pretty Theory does not store passwords. A phone number is optional and stored in private authentication metadata as a contact detail only; it is not verified and is not used for sign-in or text messages.</Text>
        <Text style={w.topicTitle}>Photos and AI features</Text><Text style={w.topicCopy}>The optional photo selected in Pretty Scan is not currently sent to Pretty Theory or an AI provider; photo-based skin and shade analysis are not connected in the app. If you use Pretty Check, the product photo, product type, details, and the skin or complexion profile you provide are sent from Pretty Theory's server to OpenAI to generate the product guidance. Do not upload photos containing other people or private information. A separate shade-matching API route exists in the codebase but is not connected to the current app interface and should remain disabled until it has consent, authentication, and abuse protections.</Text>
        <Text style={w.topicTitle}>Mimi's voice</Text><Text style={w.topicCopy}>Mimi's voice feature is temporarily unavailable and is not active in this version. Her written lessons and beauty tips remain available.</Text>
        <Text style={w.topicTitle}>Service providers</Text><Text style={w.topicCopy}>The website and server functions are hosted by Vercel. OpenAI processes the photos and text described above when you use AI features. Supabase provides account authentication and stores email addresses and optional contact details for accounts. If you separately join the updates list, Supabase stores your email, optional first name, and the date of your email-marketing consent. No text messages are sent by the current website. Provider privacy, retention, and processing terms should be reviewed before launch.</Text>
        <Text style={w.topicTitle}>Age check</Text><Text style={w.topicCopy}>Pretty Theory is intended for people age 13 and older. The age screen checks the date you enter on your device. The date itself is not sent to Pretty Theory or saved; the device stores only whether the check passed or was blocked. This is a self-entered age screen, not identity verification.</Text>
        <Text style={w.topicTitle}>Skin and beauty information</Text><Text style={w.topicCopy}>Skin type, concerns, sensitivity notes, and related profile details may be sensitive. They should only be submitted when you choose to use the relevant feature. Before public launch, Pretty Theory must provide a separate, clear consent choice for any collection or sharing of information that qualifies as consumer health data under applicable law, and must explain how to withdraw consent and request deletion.</Text>
        <Text style={w.topicTitle}>Advertising and analytics</Text><Text style={w.topicCopy}>The mobile build configuration includes a Google Mobile Ads SDK, but active ad delivery and any tracking behavior have not been verified in this review. Advertising, analytics, and tracking must be reviewed and accurately disclosed before they are enabled, especially for teen users.</Text>
        <Text style={w.topicTitle}>Your choices and requests</Text><Text style={w.topicCopy}>You can choose not to use photo-based AI features. You can clear the age-check result and locally saved Glow progress by clearing this app's/browser's local storage. There are no live member accounts in the current app code reviewed, so account deletion is not yet available. A monitored privacy contact and secure process for privacy requests must be added before launch.</Text>
        <Text style={w.topicTitle}>Changes and contact</Text><Text style={w.topicCopy}>We will update this notice when features or service providers change. Contact: [INSERT A MONITORED PRIVACY EMAIL]. This draft is informational and does not replace legal review.</Text>
      </View>}
      {webPage==="Terms" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>TERMS · DRAFT FOR REVIEW</Text><Text style={w.sectionTitle}>A few ground rules.</Text>
        <Text style={w.sectionLead}>Draft terms for review only. Business operator, contact details, governing-law choices, dispute terms, and any paid-service terms must be completed and reviewed by counsel before publication.</Text>
        <View style={w.notePanel}><Text style={w.noteTitle}>Complete before publishing</Text><Text style={w.noteCopy}>Operator: [INSERT LEGAL BUSINESS NAME]. Contact: [INSERT MONITORED EMAIL]. Effective date: [INSERT DATE]. No subscription checkout is currently connected; proposed membership prices are not a current offer.</Text></View>
        <Text style={w.topicTitle}>Age requirement</Text><Text style={w.topicCopy}>You must be at least 13 years old to use Pretty Theory. Do not use the service if you are under 13. The age screen is a self-entered age check and is not identity verification.</Text>
        <Text style={w.topicTitle}>Respectful use</Text><Text style={w.topicCopy}>Do not post or send threats, bullying, harassment, hate, sexual solicitation, grooming, coercion, scams, private contact details, school information, location details, or intimate images. Do not impersonate another person, invade privacy, or upload content you do not have permission to share.</Text>
        <Text style={w.topicTitle}>Beauty education, not medical care</Text><Text style={w.topicCopy}>Pretty Theory provides general beauty education and cosmetic suggestions, not medical advice, diagnosis, or treatment. AI results can be incomplete or wrong. Check ingredient labels, patch test when appropriate, and speak with a qualified clinician about persistent or painful skin concerns.</Text>
        <Text style={w.topicTitle}>AI and user content</Text><Text style={w.topicCopy}>If you choose to use an AI feature, the relevant photo and information described in the Privacy Notice may be sent to the named service provider to generate a response. Do not upload another person's image or personal information without permission. The current Velvet Lounge is a local preview and does not publish posts to a shared feed.</Text>
        <Text style={w.topicTitle}>Availability and future paid features</Text><Text style={w.topicCopy}>Features may change or be unavailable. Membership tiers and prices shown as proposed or future are not active subscriptions. No payment should be made through Pretty Theory unless a secure checkout is later added and the terms are updated.</Text>
        <Text style={w.topicTitle}>Contact</Text><Text style={w.topicCopy}>Questions or concerns: [INSERT A MONITORED EMAIL]. These draft terms are not final legal terms and should not be relied on until reviewed and completed.</Text>
      </View>}
      {webPage==="Community Guidelines" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>THE VELVET LOUNGE</Text><Text style={w.sectionTitle}>Community guidelines.</Text><Text style={w.sectionLead}>A kind, age-appropriate beauty space starts with respecting each other.</Text>
        {[
          ["Be kind","No bullying, harassment, humiliation, threats, hate, or pressure about anyone's appearance."],
          ["Keep it appropriate","No sexual content, sexual solicitation, grooming, coercion, or requests for intimate images."],
          ["Protect personal information","Do not share phone numbers, private email addresses, home or live locations, school names, schedules, or account credentials."],
          ["Respect photos and creativity","Only share content you created or have permission to use. Never post another person's image or private information without permission."],
          ["No unsafe advice or scams","Do not promote dangerous skin treatments, counterfeit products, scams, or misleading medical claims."],
          ["Ask for help","If a future live community feature is opened, use the in-product report and block controls. Contact emergency services if someone is in immediate danger."]
        ].map(([title,copy])=><View key={title} style={w.topicCard}><Text style={w.topicTitle}>{title}</Text><Text style={w.topicCopy}>{copy}</Text></View>)}
        <View style={w.notePanel}><Text style={w.noteTitle}>Current community status</Text><Text style={w.noteCopy}>The Velvet Lounge is a local preview only. Public posting, live reporting, blocking, and moderator review are not yet connected. Do not treat the preview controls as live safety tools.</Text></View>
      </View>}
      {webPage==="Home" && <>
        <View style={[w.section,isNarrowScreen&&w.sectionMobile,{paddingTop:24}]}>
          <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
            <View><Text style={w.sectionKicker}>YOUR BEAUTY SPACE</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>The daily edit.</Text></View>
            <Pressable onPress={()=>{setCommunityView("My profile");setWebPage("Community");}} style={{width:42,height:42,borderRadius:22,backgroundColor:C.blush,alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:19,color:C.wine}}>♡</Text></Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:15,paddingBottom:20}}>
            {[["✦","Pretty Scan","Pretty Scan"],["M","Mimi's Studio","Mimi's Studio"],["♡","Velvet Lounge","Community"],["☼","Skin Rituals","Skin Rituals"],["💄","Makeup Map","Makeup Map"],["♛","Membership","Membership"]].map(([symbol,label,target])=><Pressable key={label} onPress={()=>setWebPage(target)} style={{alignItems:"center",width:76}}>
              <View style={{width:62,height:62,borderRadius:34,borderWidth:2,borderColor:C.gold,backgroundColor:C.deep,alignItems:"center",justifyContent:"center",marginBottom:7}}><Text style={{fontSize:24,color:C.cream}}>{symbol}</Text></View>
              <Text style={{fontSize:10,color:C.ink,fontWeight:"700",textAlign:"center"}}>{label}</Text>
            </Pressable>)}
          </ScrollView>
          <View style={{backgroundColor:C.deep,borderRadius:20,padding:20,marginBottom:18}}><Text style={{fontSize:9,letterSpacing:2,color:"#EAD9D7",fontWeight:"800",marginBottom:8}}>NEW HERE?</Text><Text style={{fontSize:25,lineHeight:31,color:C.cream,fontFamily:"Georgia",marginBottom:8}}>See how Pretty Theory works.</Text><Text style={{fontSize:13,lineHeight:21,color:"#EAD9D7",marginBottom:15}}>Take a peek at sample profiles, a sample scan, beauty routines, and Mimi's lessons before you join.</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:9}}><Pressable onPress={()=>{setDemoView("overview");setWebPage("Demo");}} style={{backgroundColor:C.blush,borderRadius:22,paddingVertical:12,paddingHorizontal:16}}><Text style={{fontSize:12,color:C.deep,fontWeight:"800"}}>Try the demo →</Text></Pressable><Pressable onPress={()=>setWebPage("Account")} style={{borderWidth:1,borderColor:C.blush,borderRadius:22,paddingVertical:12,paddingHorizontal:16}}><Text style={{fontSize:12,color:C.cream,fontWeight:"800"}}>Create account ♡</Text></Pressable></View></View><View style={[w.guidePanel,{marginTop:2,marginBottom:18}]}>
            <Text style={w.guideHeading}>VIP TOOL SPOTLIGHT</Text>
            <Text style={w.topicTitle}>Meet Pretty Check</Text>
            <Text style={w.topicCopy}>Already own skincare or makeup? VIP members can upload a product photo and get simple feedback based on their skin profile or complexion.</Text>
            <Pressable style={w.mimiNext} onPress={()=>setWebPage("Membership")}><Text style={w.mimiNextText}>See VIP access →</Text></Pressable>
          </View>
          <View style={{backgroundColor:C.white,borderRadius:22,borderWidth:1,borderColor:C.line,padding:18,marginBottom:18}}>
            <View style={{flexDirection:"row",alignItems:"center",gap:10,marginBottom:12}}><View style={{width:38,height:38,borderRadius:20,backgroundColor:C.deep,alignItems:"center",justifyContent:"center"}}><Text style={{color:C.cream,fontWeight:"800"}}>PT</Text></View><View style={{flex:1}}><Text style={{fontSize:13,color:C.ink,fontWeight:"800"}}>Pretty Theory</Text><Text style={{fontSize:10,color:C.muted}}>YOUR BEAUTY COMMUNITY & EDIT</Text></View><Text style={{color:C.rose,fontSize:19}}>✦</Text></View>
            <Text style={{fontSize:25,lineHeight:31,color:C.wine,fontFamily:"Georgia",marginBottom:8}}>Beauty that feels like you.</Text>
            <Text style={{fontSize:13,lineHeight:20,color:C.muted,marginBottom:15}}>Your skincare, makeup, tutorials, product finds, and beauty people — all in one place.</Text>
            <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
              <Pressable style={w.primaryButton} onPress={()=>setWebPage("Explore")}><Text style={w.primaryButtonText}>Explore the app →</Text></Pressable>
              <Pressable style={w.secondaryButton} onPress={()=>setWebPage("Community")}><Text style={w.secondaryButtonText}>Visit the Lounge</Text></Pressable>
            </View>
          </View>
          <Text style={w.sectionKicker}>PICK UP WHERE YOU LEFT OFF</Text>
          <View style={w.cardGrid}>
            {[
              ["PRETTY SCAN","Understand your skin","Get a guided skin profile and budget-aware routine.","Pretty Scan","✧"],
              ["MIMI'S STUDIO","Learn it step by step","Beauty lessons with your beauty buddy, Mimi.","Mimi's Studio","M"],
              ["MAKEUP","Find your signature look","Shade matching, face placement, and event-ready tutorials.","Makeup","💄"],
              ["SKIN RITUALS","Make time for your routine","Gentle daily and weekly skin-care rituals.","Skin Rituals","☼"]
            ].map(([eyebrow,title,copy,target,mark])=><Pressable key={title} style={w.topicCard} onPress={()=>setWebPage(target)}>
              <Text style={w.topicNumber}>{mark}  /  {eyebrow}</Text><Text style={w.topicTitle}>{title}</Text><Text style={w.topicCopy}>{copy}</Text><Text style={w.textLink}>Open feature ↗</Text>
            </Pressable>)}
          </View>
          <View style={{backgroundColor:C.deep,borderRadius:20,padding:20,marginTop:20}}>
            <Text style={{fontSize:9,letterSpacing:2,color:"#EAD9D7",fontWeight:"800",marginBottom:8}}>THE VELVET LOUNGE</Text>
            <Text style={{fontSize:25,lineHeight:30,color:C.cream,fontFamily:"Georgia",marginBottom:8}}>Your beauty people are here.</Text>
            <Text style={{fontSize:13,lineHeight:20,color:"#EAD9D7",marginBottom:15}}>Share makeup looks, tutorials, and product finds. Choose a public profile or post anonymously.</Text>
            <Pressable onPress={()=>setWebPage("Community")} style={{backgroundColor:C.blush,borderRadius:22,paddingVertical:12,paddingHorizontal:16,alignSelf:"flex-start"}}><Text style={{fontSize:12,color:C.deep,fontWeight:"800"}}>Enter The Velvet Lounge →</Text></Pressable>
          </View>
          <View style={{marginTop:24}}>
            <Text style={w.sectionKicker}>YOUR FULL BEAUTY TOOLKIT</Text><Text style={w.sectionTitle}>Everything, neatly in one place.</Text>
            <View style={{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:14}}>
              {["Skin Guide","Makeup","Makeup Map","Feature Match","Lashes & Brows","Body Care","Nails","Beauty Playground","Product Guide","Event Edit","Membership"].map(item=><Pressable key={item} onPress={()=>setWebPage(item)} style={{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:22,paddingVertical:10,paddingHorizontal:13}}><Text style={{fontSize:11,color:C.wine,fontWeight:"700"}}>{item}  ›</Text></Pressable>)}
            </View>
          </View>
        <View style={{backgroundColor:C.pale,borderRadius:20,borderWidth:1,borderColor:C.line,padding:20,marginTop:24}}>
          <Text style={w.sectionKicker}>THE PRETTY THEORY LIST</Text><Text style={w.topicTitle}>A little beauty mail, only when there is something lovely to share.</Text><Text style={w.topicCopy}>Get occasional launch news, new feature announcements, and beginner-friendly beauty updates. Email only — no spam.</Text>
          <TextInput value={updatesName} onChangeText={setUpdatesName} placeholder="First name (optional)" placeholderTextColor={C.muted} style={{borderWidth:1,borderColor:C.line,borderRadius:12,padding:13,color:C.ink,backgroundColor:C.white,marginBottom:10}}/>
          <TextInput value={updatesEmail} onChangeText={setUpdatesEmail} placeholder="Email address" placeholderTextColor={C.muted} autoCapitalize="none" keyboardType="email-address" style={{borderWidth:1,borderColor:C.line,borderRadius:12,padding:13,color:C.ink,backgroundColor:C.white,marginBottom:12}}/>
          <Pressable onPress={()=>setUpdatesConsent(!updatesConsent)} style={{flexDirection:"row",alignItems:"flex-start",gap:9,marginBottom:14}}><Text style={{fontSize:18,color:C.wine}}>{updatesConsent?"☑":"□"}</Text><Text style={[w.guideCopy,{flex:1}]}>Yes, I want occasional Pretty Theory emails about launch news, new features, and beauty updates. I can unsubscribe anytime.</Text></Pressable>
          <Pressable disabled={updatesBusy} onPress={handleUpdatesSubmit} style={[w.primaryButton,{opacity:updatesBusy?0.6:1}]}><Text style={w.primaryButtonText}>{updatesBusy?"Adding you…":"Sign me up →"}</Text></Pressable>
          {!!updatesNotice && <Text style={[w.guideCopy,{marginTop:12}]}>{updatesNotice}</Text>}
        </View>
        </View>
      </>}
      {webPage==="Explore" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>THE PRETTY THEORY EDIT</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Explore your beauty space.</Text><Text style={w.sectionLead}>A clean little directory for every feature — choose what you want to learn or do next.</Text>
        {[
          ["YOUR SKIN","Skin Guide","Skin Rituals","Pretty Scan"],
          ["MAKEUP STUDIO","Makeup","Makeup Map","Feature Match","Event Edit"],
          ["BEAUTY DETAILS","Lashes & Brows","Body Care","Nails","Beauty Playground"],
          ["COMMUNITY & MORE","Community","Mimi's Studio","Product Guide","Membership","About"]
        ].map(([heading,...items])=><View key={heading} style={{marginBottom:22}}><Text style={w.sectionKicker}>{heading}</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:9}}>{items.map(item=><Pressable key={item} onPress={()=>setWebPage(item)} style={{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:16,padding:14,minWidth:isNarrowScreen?"46%":180,flexGrow:1}}><Text style={{fontSize:13,color:C.wine,fontWeight:"800"}}>{item}</Text><Text style={{fontSize:10,color:C.muted,marginTop:4}}>Explore feature  ↗</Text></Pressable>)}</View></View>)}
      </View>}
      {webPage==="Pretty Scan" && <View style={w.section}>
        <Text style={w.sectionKicker}>PRETTY SCAN · GUIDED SKIN PROFILE</Text><Text style={w.sectionTitle}>Let's get to know your skin.</Text><Text style={w.sectionLead}>Answer the questions about how your skin behaves. The result is a practical skin-type estimate, not a medical diagnosis. You do not need to upload a photo to get your skin profile.</Text>
        <View style={[w.guidePanel,isNarrowScreen&&w.guidePanelMobile]}>
          <Text style={w.guideHeading}>OPTIONAL PHOTO PREVIEW · ANALYSIS NOT CONNECTED</Text>
          <Pressable style={w.uploadBox} onPress={()=>{const el=document.getElementById("pretty-skin-photo");if(el)el.click();}}><Text style={w.uploadTitle}>{skinPhoto?"Change your photo":"＋ Upload a complexion photo"}</Text><Text style={w.guideCopy}>This photo stays in this on-device preview. Photo-based skin or shade analysis is not connected yet; the questionnaire works without a photo.</Text></Pressable>
          {typeof document!=="undefined"&&React.createElement("input",{id:"pretty-skin-photo",type:"file",accept:"image/png,image/jpeg,image/webp",capture:"user",style:{display:"none"},onChange:e=>{const file=e.target.files&&e.target.files[0];if(!file)return;if(file.size>3*1024*1024){setSkinAnalysisError("Choose an image smaller than 3 MB.");return;}const reader=new FileReader();reader.onload=()=>{const data=String(reader.result||"");setSkinPhoto(data);setSkinPhotoData(data);setSkinAnalysis("");setSkinAnalysisError("");};reader.readAsDataURL(file);}})}
          {skinPhoto?<><Image source={{uri:skinPhoto}} style={w.photoPreview} resizeMode="contain"/><Text style={w.photoReady}>Photo selected ✓</Text></>:null}
          <Text style={w.guideHeading}>01 · HOW DOES YOUR SKIN FEEL BY MIDDAY?</Text>
          <View style={w.tagWrap}>{["Shiny all over","Shiny mainly in my T-zone","Comfortable, not shiny or tight","Tight, rough, or flaky","Not sure"].map(v=><Pressable key={v} onPress={()=>setWebSkinMidday(v)} style={[w.tag,webSkinMidday===v&&w.selectedTag]}><Text style={[w.tagText,webSkinMidday===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={w.guideHeading}>02 · HOW DOES YOUR SKIN FEEL AFTER GENTLE CLEANSING?</Text>
          <View style={w.tagWrap}>{["Feels tight soon after washing","Gets oily again quickly","Feels comfortable","Some areas feel tight, others oily","Not sure"].map(v=><Pressable key={v} onPress={()=>setWebSkinAfterWash(v)} style={[w.tag,webSkinAfterWash===v&&w.selectedTag]}><Text style={[w.tagText,webSkinAfterWash===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={w.guideHeading}>03 · HOW VISIBLE ARE YOUR PORES?</Text>
          <View style={w.tagWrap}>{["Noticeable across most of my face","Mostly noticeable around nose and forehead","Hardly noticeable","Not sure"].map(v=><Pressable key={v} onPress={()=>setWebSkinPores(v)} style={[w.tag,webSkinPores===v&&w.selectedTag]}><Text style={[w.tagText,webSkinPores===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={w.guideCopy}>Think about your skin on a typical day, without makeup and a few hours after cleansing. Skin behavior can change with weather, hormones, and products.</Text>
          <Text style={w.guideHeading}>04 · WHAT WOULD YOU LIKE HELP WITH?</Text><View style={w.tagWrap}>{["Oily or shiny","Dry or tight","Combination","Balanced","Not sure yet"].map(v=><Pressable key={v} onPress={()=>setWebSkinType(v)} style={[w.tag,webSkinType===v&&w.selectedTag]}><Text style={[w.tagText,webSkinType===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={w.guideHeading}>05 · WHAT WOULD YOU LIKE HELP WITH?</Text><View style={w.tagWrap}>{["Breakouts","Dryness","Oiliness","Uneven tone","Texture","Sensitivity","Redness","Dark spots"].map(v=><Pressable key={v} onPress={()=>setWebSkinConcerns(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v])} style={[w.tag,webSkinConcerns.includes(v)&&w.selectedTag]}><Text style={[w.tagText,webSkinConcerns.includes(v)&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={w.guideHeading}>06 · YOUR BUDGET</Text><View style={w.tagWrap}>{["Under $15","Under $25","$25–$50","Flexible"].map(v=><Pressable key={v} onPress={()=>setWebSkinBudget(v)} style={[w.tag,webSkinBudget===v&&w.selectedTag]}><Text style={[w.tagText,webSkinBudget===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>

        </View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Your skin profile estimate</Text><Text style={w.noteCopy}>Based on your answers: {skinTypeAssessment}. Your self-described skin feel: {webSkinType}. Focus: {webSkinConcerns.length?webSkinConcerns.join(", "):"still exploring"}. Budget: {webSkinBudget}. {skinTypeAssessment==="Not enough information yet"?"Answer all three questions above for a clearer estimate.": "Use this as a starting point, not a permanent label."} A gentle cleanser, moisturizer, and broad-spectrum SPF 30+ are a practical foundation; add targeted products one at a time.</Text><Text style={w.textLink} onPress={()=>setWebPage("Product Guide")}>See affordable skincare picks →</Text></View>
      </View>}


      {webPage==="Pretty Check" && <View style={w.section}>
        <Text style={w.sectionKicker}>VIP BEAUTY TOOL · PRETTY CHECK</Text>
        <Text style={w.sectionTitle}>Before you use it, check it.</Text>
        <Text style={w.sectionLead}>Upload a clear photo of your skincare or makeup product. Mimi will help explain what it does and whether it may suit your skin profile. For the best result, include the front label and a clear photo of the ingredient list or makeup shade name.</Text>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>01 · WHAT ARE YOU CHECKING?</Text>
          <View style={w.tagWrap}>{["Skincare","Makeup"].map(v=><Pressable key={v} onPress={()=>{setProductKind(v);setProductAnalysis("");setProductError("");}} style={[w.tag,productKind===v&&w.selectedTag]}><Text style={[w.tagText,productKind===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={w.guideHeading}>02 · ADD YOUR PRODUCT PHOTO</Text>
          <Pressable style={w.uploadBox} onPress={()=>{const el=document.getElementById("pretty-product-photo");if(el)el.click();}}>
            <Text style={w.uploadTitle}>{productImage?"Change product photo":"＋ Upload product photo"}</Text>
            <Text style={w.guideCopy}>Use a clear, bright photo. For skincare, show the ingredient list if possible. For makeup, show the shade name or number.</Text>
          </Pressable>
          {typeof document!=="undefined"&&React.createElement("input",{id:"pretty-product-photo",type:"file",accept:"image/png,image/jpeg,image/webp",capture:"environment",style:{display:"none"},onChange:e=>{const file=e.target.files&&e.target.files[0];if(!file)return;if(file.size>3*1024*1024){setProductError("Choose an image smaller than 3 MB.");return;}const reader=new FileReader();reader.onload=()=>{const data=String(reader.result||"");setProductImage(data);setProductImageData(data);setProductAnalysis("");setProductError("");};reader.readAsDataURL(file);}})}
          {productImage?<><Image source={{uri:productImage}} style={w.photoPreview} resizeMode="contain"/><Text style={w.photoReady}>Product photo selected ✓</Text></>:null}
          <Text style={w.guideHeading}>03 · ADD ANY DETAILS YOU CAN SEE (OPTIONAL)</Text>
          <TextInput value={productDetails} onChangeText={setProductDetails} placeholder={productKind==="Skincare"?"Product name, ingredient list, or what you want to know…":"Brand, shade name/number, or product details…"} placeholderTextColor={C.muted} multiline style={w.search}/>
          <Text style={w.guideHeading}>YOUR PRETTY SCAN PROFILE</Text>
          <Text style={w.guideCopy}>Skin type: {skinTypeAssessment}. Skin concerns: {webSkinConcerns.length?webSkinConcerns.join(", "):"Not added yet"}. Budget: {webSkinBudget}. Makeup depth: {complexionDepth}. Undertone: {undertone}. Complete Pretty Scan first for more useful skincare guidance.</Text>
          <View style={w.tagWrap}>{["Fair","Light","Light-medium","Medium","Tan","Deep","Rich deep"].map(v=><Pressable key={v} onPress={()=>setComplexionDepth(v)} style={[w.tag,complexionDepth===v&&w.selectedTag]}><Text style={[w.tagText,complexionDepth===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <View style={w.tagWrap}>{["Warm","Cool","Neutral","Olive","Not sure"].map(v=><Pressable key={v} onPress={()=>setUndertone(v)} style={[w.tag,undertone===v&&w.selectedTag]}><Text style={[w.tagText,undertone===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Pressable disabled={!productImageData||productChecking} style={[w.primaryButton,(!productImageData||productChecking)&&{opacity:.45}]} onPress={async()=>{setProductChecking(true);setProductError("");setProductAnalysis("");try{const response=await fetch("/api/product-check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({image:productImageData,kind:productKind,details:productDetails,profile:{skinType:skinTypeAssessment,skinFeel:webSkinType,concerns:webSkinConcerns,budget:webSkinBudget,complexionDepth,undertone}})});const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Pretty Check couldn't run right now.");setProductAnalysis(payload.analysis||"No product guidance was returned.");}catch(err){setProductError(err.message||"Pretty Check couldn't run right now.");}finally{setProductChecking(false);}}}><Text style={w.primaryButtonText}>{productChecking?"Mimi is checking your product…":"Check my product →"}</Text></Pressable>
          {productError?<Text style={w.errorText}>{productError}</Text>:null}
          {productAnalysis?<View style={w.notePanel}><Text style={w.noteTitle}>Mimi's Pretty Check</Text><Text style={w.noteCopy}>{productAnalysis}</Text></View>:null}
        </View>
        <View style={w.notePanel}><Text style={w.noteTitle}>A little reminder from Mimi</Text><Text style={w.noteCopy}>Pretty Check is a guide, not a doctor or a promise that a product will work for everyone. Photos can miss small print, so check the package yourself too. If you have a known allergy, avoid that ingredient. Try new skincare slowly and stop if it causes a bad reaction. Makeup shade results are only a starting point — check shades in natural light when you can.</Text></View>
      </View>}
      {webPage==="Feature Match" && <View style={w.section}><Text style={w.sectionKicker}>THE PERSONAL MAKEUP EDIT</Text><Text style={w.sectionTitle}>Makeup that works with your features.</Text><Text style={w.sectionLead}>Not sure what hooded eyes or face shape means? That is okay. These optional descriptions help you explore makeup placement. Features overlap, and you never have to fit one category.</Text>
        <View style={w.guidePanel}><Text style={w.guideHeading}>01 · FACE SHAPE</Text><View style={w.tagWrap}>{["Oval","Round","Square","Heart","Oblong","Diamond","Not sure"].map(v=><Pressable key={v} onPress={()=>setFaceShape(v)} style={[w.tag,faceShape===v&&w.selectedTag]}><Text style={[w.tagText,faceShape===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
        <Text style={w.guideHeading}>02 · EYE SHAPE</Text><View style={w.tagWrap}>{["Almond","Round","Hooded","Monolid","Downturned","Upturned","Deep-set","Not sure"].map(v=><Pressable key={v} onPress={()=>setEyeShape(v)} style={[w.tag,eyeShape===v&&w.selectedTag]}><Text style={[w.tagText,eyeShape===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
        <Text style={w.guideHeading}>03 · LIP SHAPE</Text><View style={w.tagWrap}>{["Full","Thin","Top-heavy","Bottom-heavy","Wide","Not sure"].map(v=><Pressable key={v} onPress={()=>setLipShape(v)} style={[w.tag,lipShape===v&&w.selectedTag]}><Text style={[w.tagText,lipShape===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
        <Text style={w.guideHeading}>04 · THE LOOK YOU WANT</Text><View style={w.tagWrap}>{["Everyday natural","Soft glam","Full glam","Lifted look","Soft definition"].map(v=><Pressable key={v} onPress={()=>setMakeupGoal(v)} style={[w.tag,makeupGoal===v&&w.selectedTag]}><Text style={[w.tagText,makeupGoal===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View></View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Your technique ideas</Text><Text style={w.noteCopy}>Face: {faceShape}. {faceShape==="Round"?"Try blush placed slightly higher and softly blended outward if you want a lifted effect.":faceShape==="Square"?"Try softly diffused blush and bronzer placement if you want a more rounded effect.":faceShape==="Heart"?"Try balancing emphasis between cheeks and lips; softly blended blush can be lovely.":faceShape==="Oblong"?"Try horizontally blended blush if you want a softer, wider-looking effect.":"Experiment with blush and contour placement to see what feels balanced to you."}{"\n"}Eyes: {eyeShape}. {eyeShape==="Hooded"?"Keep some transition shade visible with eyes open; a thin liner or tightline can define the lash line.":eyeShape==="Downturned"?"Angle outer-corner shadow or liner slightly upward if you want a lifted effect.":eyeShape==="Upturned"?"Follow your natural angle or balance it with softly blended shadow along the outer lower lash line.":eyeShape==="Monolid"?"Try gradient shadow, softly diffused liner, or shimmer placement where you enjoy it.":eyeShape==="Round"?"Try elongating shadow outward or varying liner thickness to experiment with shape.":"Place liner and shadow with your eyes open, then adjust to your natural crease and lash line."}{"\n"}Lips: {lipShape}. {lipShape==="Thin"?"A slightly overlined cupid's bow or gloss at the center can create a fuller-looking effect.":lipShape==="Top-heavy"?"Try balancing with a little extra definition or gloss on the lower lip if desired.":lipShape==="Bottom-heavy"?"Try softly defining the upper lip and keeping the lower lip's natural fullness.":"Trace your natural lip line and experiment with liner, lipstick, and gloss."}{"\n"}Your preferred look: {makeupGoal}. Use these as playful ideas, not instructions you have to follow.</Text></View>
      </View>}
      {webPage==="Skin Guide" && <View style={w.section}><Text style={w.sectionKicker}>SKINCARE, WITHOUT THE OVERWHELM</Text><Text style={w.sectionTitle}>Start simple. Learn as you go.</Text><Text style={w.sectionLead}>A gentle starting point for building a skincare routine around your skin's needs and your budget.</Text><View style={w.guidePanel}><Text style={w.guideHeading}>THE THREE EVERYDAY BASICS</Text>{[["01","Cleanse","Choose a gentle cleanser that leaves your skin comfortable, not tight."],["02","Moisturize","Look for a moisturizer with a texture you enjoy and will use consistently."],["03","Protect","Use broad-spectrum SPF 30 or higher during the day; reapply as directed on the label."]].map(([n,t,d])=><View key={n} style={w.guideRow}><Text style={w.guideNumber}>{n}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>BEGINNER-FRIENDLY, AFFORDABLE SKINCARE</Text><Text style={w.guideCopy}>You do not need all of these. Start with one cleanser, one moisturizer, and one sunscreen that feels comfortable on your skin. These sunscreen picks use mineral/physical filters — zinc oxide and/or titanium dioxide — rather than chemical-only filters.</Text>{[["Vanicream Gentle Facial Cleanser","about $10–16","A fragrance-free face wash for a simple cleanse.","https://www.walmart.com/ip/Vanicream-Gentle-Facial-Cleanser-8-oz/191176966"],["CeraVe Daily Moisturizing Lotion","about $12–16","A basic moisturizer with ceramides; can be used on face and body if it suits your skin.","https://www.walmart.com/ip/CeraVe-Daily-Moisturizing-Face-Body-Lotion-with-Hyaluronic-Acid-for-Normal-to-Dry-Skin-12-oz/841311629"],["CeraVe Invisible Mineral Sunscreen SPF 50 Face","about $14–17","100% mineral/physical broad-spectrum SPF 50 with zinc oxide and titanium dioxide. Fragrance-free and designed for the face.","https://www.ulta.com/p/invisible-mineral-sunscreen-spf-50-face-pimprod2056945?sku=2651563"],["Vanicream Mineral Facial Moisturizer SPF 30","about $14","A gentle 100% mineral option with zinc oxide for sensitive-feeling skin. Not water-resistant; choose a water-resistant sunscreen for swimming or heavy sweating.","https://www.target.com/p/vanicream-facial-moisturizer-spf-30-mineral-sunscreen-2-5-oz/-/A-85804834"]].map(([n,p,d,u])=><View key={n} style={w.productPick}><View style={{flex:1}}><Text style={w.guideTitle}>{n}</Text><Text style={w.priceHint}>{p}</Text><Text style={w.guideCopy}>{d}</Text><Text style={w.textLink} onPress={()=>window.open(u,"_blank","noopener,noreferrer")}>Find product ↗</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>SKIN RITUALS · MASKS & TREATMENTS</Text><Text style={w.guideCopy}>Masks are optional extras, not a replacement for cleanser, moisturizer, and sunscreen. Always follow the package directions, patch-test new products when appropriate, and stop if burning or irritation occurs.</Text>{[["Clay or mud mask","Often 5–10 minutes, or exactly as the label says. Best for some oily-feeling areas. Do not let it crack fully dry or leave it on overnight; rinse when directed and moisturize."],["Hydrating sheet mask","Often 10–20 minutes, depending on the package. Remove when the stated time is up; do not sleep in it unless specifically designed as an overnight mask. Pat in leftover essence and moisturize."],["Overnight sleeping mask","A thin final skincare layer, usually left on overnight and rinsed or cleansed in the morning if the label directs. Use it only as the product instructions recommend."],["Lip mask","Apply a comfortable layer to clean lips. Some are overnight treatments; others are short-wear. Follow the label, and avoid fragranced or tingling formulas if your lips are sensitive."],["Under-eye / eye mask patches","Often 10–20 minutes, but follow the package. Place on clean skin below the lash line, never inside the eye or on the waterline. Do not leave on overnight unless specifically designed for that."],["Exfoliating or acid mask","Use only for the time on the label; some are just a few minutes. Avoid stacking with other strong exfoliants or retinoids when starting out. Avoid irritated skin and use daily sunscreen."]].map(([t,d],i)=><View key={t} style={w.guideRow}><Text style={w.guideNumber}>0{i+1}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><View style={w.notePanel}><Text style={w.noteTitle}>A note on skin concerns</Text><Text style={w.noteCopy}>Skin type and concerns can change. Introduce new products gradually, patch-test when appropriate, and stop using anything that causes irritation. Persistent or painful symptoms deserve advice from a qualified clinician.</Text></View><Text style={w.smallHeading}>COMMON TOPICS TO LEARN ABOUT</Text><View style={w.tagWrap}>{["Dryness","Oiliness","Combination skin","Skin barrier","Uneven-looking tone","Sensitive-feeling skin"].map(t=><Text key={t} style={w.tag}>{t}</Text>)}</View></View>}
      {webPage==="Makeup" && <View style={w.section}><Text style={w.sectionKicker}>THE MAKEUP STUDIO</Text><Text style={w.sectionTitle}>Your makeup, your way.</Text><Text style={w.sectionLead}>Makeup is personal, and you do not need to know every product name to get started. Learn what each product does, how to apply it, and which basics are worth buying first.</Text>
        <View style={w.mimiCoach}><View style={w.mimiTop}><MimiMascot size={76}/><View style={{flex:1}}><Text style={w.mimiName}>Mimi</Text><Text style={w.mimiRole}>YOUR LITTLE BEAUTY BESTIE</Text></View><Text style={w.mimiSparkle}>♡</Text></View><Text style={w.mimiBubble}>“Okaaay gorgeous, makeup time! I'll walk you through it, and you can still follow any full tutorial you love.”</Text><Text style={w.mimiStepCount}>MAKEUP ROUTINE · STEP {makeupBuddyStep+1} OF {makeupBuddySteps.length}</Text><Text style={w.mimiStepTitle}>{makeupBuddySteps[makeupBuddyStep][0]}</Text><Text style={w.mimiStepCopy}>{makeupBuddySteps[makeupBuddyStep][1]}</Text><View style={w.mimiActions}><Pressable style={w.mimiBack} onPress={()=>setMakeupBuddyStep(v=>Math.max(0,v-1))}><Text style={w.mimiBackText}>Back</Text></Pressable><Pressable style={w.mimiNext} onPress={()=>setMakeupBuddyStep(v=>v>=makeupBuddySteps.length-1?0:v+1)}><Text style={w.mimiNextText}>{makeupBuddyStep===makeupBuddySteps.length-1?"Do it again ♡":"Next step →"}</Text></Pressable></View><Text style={w.mimiFoot}>Mimi's tip: every step is optional. Makeup is play, not a rulebook, babe.</Text></View><View style={w.guidePanel}><Text style={w.guideHeading}>MAKEUP WORDS, EXPLAINED</Text>{[["01","Skin prep","Start with comfortable skincare and let moisturizer settle before applying makeup."],["02","Foundation (base makeup)","Foundation evens out the look of your skin tone. Coverage means how much it hides; finish means how it looks on skin — for example, dewy (glowy), natural, or matte (less shiny). Test shades along your jaw in daylight."],["03","Concealer","A cream or liquid product used to cover a spot or add brightness. Choose a close match for blemishes; a slightly lighter shade can brighten under the eyes if you like."],["04","Set your makeup","Setting powder can reduce shine and help makeup stay in place. Setting spray is a finishing mist; both are optional."]].map(([n,t,d])=><View key={n} style={w.guideRow}><Text style={w.guideNumber}>{n}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>COLOR CORRECTING UNDER-EYE DARKNESS</Text><Text style={w.guideCopy}>Color corrector is a tinted makeup product worn under concealer. It helps balance the look of discoloration so you may need less concealer. Choose a shade based on the color you want to soften and your skin tone:</Text>{[["Peach or salmon","Often helps soften blue or purple-looking under-eye darkness on light to medium skin tones."],["Orange or deeper peach","Often suits medium-deep to deep skin tones when under-eye darkness looks blue or purple."],["Yellow","Can help soften purple-looking discoloration."],["Green","Usually used to neutralize redness, not typical under-eye darkness."]].map(([t,d])=><View key={t} style={w.guideRow}><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}<Text style={w.guideHeading}>HOW TO APPLY IT</Text><Text style={w.guideCopy}>1. Apply skincare and let it settle. 2. Tap a tiny amount of corrector only onto the darker area. 3. Gently blend the edges with a fingertip or small brush. 4. Tap a thin layer of concealer close to your skin tone on top. 5. Add a light dusting of powder only if you need it. Start with less — too much corrector can show through your concealer.</Text><Text style={w.guideCopy}>Under-eye darkness can be natural and is not a flaw. Makeup can soften its appearance, but it does not treat the cause. If discoloration is sudden or comes with swelling, pain, or other symptoms, ask a healthcare professional.</Text></View><View style={w.guidePanel}><Text style={w.guideHeading}>AFFORDABLE MAKEUP PICKS BY STEP</Text><Text style={w.guideCopy}>These are starter options, not a must-buy list. Choose only what you need, and check shades in person whenever possible.</Text>{[["Primer · e.l.f. Power Grip Primer","about $11","A grippy primer that helps makeup sit smoothly and last; apply a thin layer and let it set.","https://www.elfcosmetics.com/power-grip-primer/"],["Foundation · e.l.f. Soft Glam Satin Foundation","about $8","A skin-like satin finish with a broad shade range; a strong everyday option for natural-to-medium coverage.","https://www.elfcosmetics.com/soft-glam-satin-foundation/"],["Foundation · Catrice HD Liquid Coverage Foundation","about $10","A lightweight, higher-coverage matte option with long wear; better for people who prefer a more perfected finish than a dewy look.","https://www.catricecosmetics.com/products/catr-hd-liquid-coverage-foundation"],["Concealer · e.l.f. Soft Glam Satin Concealer","about $5","Medium, buildable coverage with a smooth satin finish; useful for under-eyes and spot concealing.","https://www.ulta.com/p/soft-glam-satin-concealer-pimprod2056588?sku=2649237"],["Concealer · e.l.f. Hydrating Camo Concealer","about $8","A higher-coverage option; use a small amount and blend in thin layers, especially under the eyes.","https://www.elfcosmetics.com/hydrating-camo-concealer/"],["Under-eye corrector · e.l.f. Camo Color Corrector","about $5","Peach can help soften blue-purple shadows on lighter to medium skin; orange is often a better starting point for deeper skin tones.","https://www.elfcosmetics.com/camo-color-corrector/"],["Blush · CoverGirl TruBlend Skin Enhancer Baked Luminous Blush","about $10–13","A buildable baked blush with a luminous finish; start lightly and add more as needed.","https://www.target.com/p/covergirl-trublend-skin-enhancer-baked-luminous-blush-410-rose-latte-8g/-/A-94749803"],["Blush · Milani Baked Blush","about $9–13","A silky, blendable powder blush with a radiant finish and buildable color.","https://www.ulta.com/p/baked-blush-pimprod2056506?sku=2649939"],["Bronzer · Milani Silky Matte Bronzing Powder","about $12","A finely milled, buildable matte bronzer for adding warmth without a glittery finish.","https://www.ulta.com/p/silky-matte-bronzing-powder-pimprod2003044?sku=2539468"],["Contour · e.l.f. Camo Liquid Bronzer & Contour","about $8","A blendable liquid option for adding soft-looking dimension; choose a shade that is cooler than your bronzer for contour.","https://www.elfcosmetics.com/camo-liquid-bronzer-contour/"],["Highlighter · Wet n Wild MegaGlo Highlighting Powder","about $6","A finely milled powder highlight for a noticeable glow; use a light hand on textured areas.","https://www.ulta.com/p/megaglo-highlighting-powder-xlsImpprod16411015?sku=2539285"],["Setting powder · Maybelline Fit Me Matte + Poreless Powder","about $9–12","Helps reduce shine and soften the look of pores; especially useful for normal-to-oily skin or the T-zone.","https://www.walmart.com/ip/Maybelline-New-York-Fit-Me-Matte-Poreless-Powder/41136325"],["Setting powder · e.l.f. Halo Glow Setting Powder","about $8","A softer, more luminous setting option when you do not want a very matte finish.","https://www.elfcosmetics.com/halo-glow-setting-powder/"],["Mascara · essence Lash Princess False Lash Effect","about $5","A popular low-cost option for bold lash definition; remove gently and replace mascara regularly.","https://essencemakeup.com/collections/eyes/products/lash-princess-false-lash-effect-mascara"],["Eyeliner · NYX Epic Ink Waterproof Liquid Eyeliner","about $10","A precise, waterproof liquid liner for defined wings and lines.","https://www.nyxcosmetics.com/eye/eyeliner/epic-ink-waterproof-liquid-eyeliner/800897269074.html"],["Brows · NYX Micro Brow Pencil","about $12","A fine-tip pencil for filling sparse areas with small, hair-like strokes.","https://www.ulta.com/p/micro-brow-pencil-eyebrow-pencil-xlsImpprod12011193?sku=2284056"],["Brows · e.l.f. Wow Brow Gel","about $5","A tinted brow gel for adding soft color and keeping brow hairs in place.","https://www.elfcosmetics.com/wow-brow-gel/"],["Lip liner · NYX Slim Lip Pencil","about $6","A creamy pencil for defining the lip line or creating a soft blended edge.","https://www.nyxcosmetics.com/lip/lip-liner/slim-lip-pencil/800897108106.html"],["Lip gloss · NYX Butter Gloss","about $6","A comfortable, non-sticky gloss for an easy shine finish.","https://www.nyxcosmetics.com/lip/lip-gloss/butter-gloss-non-sticky-lip-gloss/800897255497.html"],["Setting spray · Milani Make It Last Original","about $11–15","A natural-finish setting spray to help lock makeup in place for longer wear.","https://www.target.com/p/milani-make-it-last-original-natural-finish-setting-spray-2-03oz/-/A-51180299"]].map(([n,p,d,u])=><View key={n} style={w.productPick}><View style={{flex:1}}><Text style={w.guideTitle}>{n}</Text><Text style={w.priceHint}>{p}</Text><Text style={w.guideCopy}>{d}</Text><Text style={w.textLink} onPress={()=>window.open(u,"_blank","noopener,noreferrer")}>Find product ↗</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>THE LOOKBOOK · STEP-BY-STEP MAKEUP LOOKS</Text><Text style={w.guideCopy}>Choose a look and follow the order. Adapt shades and intensity to your own style.</Text>{[["PROM NIGHT · SOFT GLAM","Prep and moisturize; apply a long-wear base in thin layers; conceal only where needed; add soft rose or neutral blush; blend a warm brown transition shade; deepen the outer corner; add shimmer to the lid; apply liner, mascara or lashes; finish with lip liner and gloss. Set the T-zone lightly and use setting spray."],["WEDDING GUEST · TIMELESS GLOW","Use skincare and SPF earlier in the day, allowing sunscreen to set before makeup. Apply a natural-finish base; spot conceal; softly define brows; use champagne or taupe shadow; choose thin lash-line liner; add peachy or rosy blush; finish with comfortable lipstick. Pack blotting papers and lipstick for touch-ups."],["CLUB NIGHT · LONG-WEAR GLAM","Start with lightweight skincare and let it settle. Use gripping primer if it suits your skin; build foundation in thin layers; choose waterproof liner and mascara; add deeper outer-corner shadow; set areas that crease; finish with setting spray."],["90s SMOKEY EYE · CLASSIC GRUNGE","Sweep soft taupe or cool brown through the crease; press charcoal or deep brown close to the upper lash line; smudge gently outward; add a little shadow along the outer lower lash line; blend edges until hazy; finish with mascara and a nude-brown lip."],["EDC / FESTIVAL · CREATIVE COLOR","Apply eye-safe primer; choose colorful shadow; place the brightest shade on the lid or inner corner; blend a deeper shade at the outer corner; add graphic liner or cosmetic-grade face gems made for skin. Use only products labeled for the eye area near eyes."],["DATE NIGHT · SOFT DEFINITION","Even the complexion lightly; add softly blended bronzer and blush; use neutral shadow with a little shimmer; define lashes; line lips close to their natural shape; add satin lipstick or gloss."]].map(([t,d],i)=><View key={t} style={w.guideRow}><Text style={w.guideNumber}>0{i+1}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><Text style={w.smallHeading}>MAKEUP TOPICS TO EXPLORE</Text><View style={w.tagWrap}>{["Foundation matching","Concealer","Blush & bronzer","Contour & highlight","Brows","Mascara","Eyeshadow","Lip combos","Brushes & sponges","Everyday makeup","Soft glam","Full glam"].map(t=><Text key={t} style={w.tag}>{t}</Text>)}</View><View style={w.notePanel}><Text style={w.noteTitle}>Build your makeup bag on a budget</Text><Text style={w.noteCopy}>Start with products you'll use often: a base you like, concealer if you want it, blush, mascara, and a lip product. You don't need every viral product or a huge collection.</Text></View></View>}
      {webPage==="Lashes & Brows" && <View style={w.section}><Text style={w.sectionKicker}>LASHES & BROWS</Text><Text style={w.sectionTitle}>Frame your features.</Text><Text style={w.sectionLead}>Learn lash styles, brow basics, and simple ways to care for the delicate area around your eyes.</Text><View style={w.guidePanel}><Text style={w.guideHeading}>LASH & BROW BASICS</Text>{[["01","Mascara & lash styling","Curl gently before mascara if you like; replace mascara regularly and never share eye makeup."],["02","Strip lashes","Choose a band that fits your eye, trim from the outer edge if needed, and use adhesive made for lashes."],["03","Lash extensions","Follow your licensed lash artist's aftercare instructions and avoid pulling or picking at extensions."],["04","Brow shaping","Work with your natural brow shape. Remove a little at a time rather than over-tweezing."],["05","Brow products","Pencils add definition, gels hold hairs in place, and powders create a softer finish."]].map(([n,t,d])=><View key={n} style={w.guideRow}><Text style={w.guideNumber}>{n}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>AFFORDABLE LASH & BROW PICKS</Text>{[["essence Lash Princess Mascara","about $5","A budget mascara for everyday lash definition.","https://essencemakeup.com/collections/eyes/products/lash-princess-false-lash-effect-mascara"],["Ardell Natural Strip Lashes","about $4–7","A classic beginner-friendly strip lash style; trim to fit and use lash adhesive made for eyes.","https://www.ardellshop.com/"],["KISS Strip Lash Adhesive","about $4–6","Use a lash adhesive specifically made for strip lashes and follow its directions.","https://www.kissusa.com/collections/lashes"],["e.l.f. Wow Brow Gel","about $5","A tinted gel for adding soft color and keeping brow hairs in place.","https://www.elfcosmetics.com/wow-brow-gel/"],["NYX Lift & Snatch Brow Pen","about $12","A fine-tip pen for drawing hair-like strokes; use a light hand.","https://www.nyxcosmetics.com/eye/eyebrow/lift-snatch-brow-tint-pen/NYX_948.html"]].map(([n,p,d,u])=><View key={n} style={w.productPick}><View style={{flex:1}}><Text style={w.guideTitle}>{n}</Text><Text style={w.priceHint}>{p}</Text><Text style={w.guideCopy}>{d}</Text><Text style={w.textLink} onPress={()=>window.open(u,"_blank","noopener,noreferrer")}>Find product ↗</Text></View></View>)}</View><Text style={w.smallHeading}>POPULAR TOPICS</Text><View style={w.tagWrap}>{["Natural lashes","Strip lashes","Lash extensions","Mascara","Lash curlers","Brow mapping","Brow lamination","Brow tint","Brow gel","Brow pencils"].map(t=><Text key={t} style={w.tag}>{t}</Text>)}</View><View style={w.notePanel}><Text style={w.noteTitle}>Eye-area safety</Text><Text style={w.noteCopy}>Stop using a product if it causes irritation. Keep tools clean, don't share eye products, and seek professional advice for eye pain, swelling, or persistent irritation.</Text></View></View>}
      {webPage==="Body Care" && <View style={w.section}><Text style={w.sectionKicker}>BODY CARE</Text><Text style={w.sectionTitle}>Simple body care.</Text><Text style={w.sectionLead}>Simple, comfortable body-care habits for shower days and everything in between.</Text><View style={w.guidePanel}><Text style={w.guideHeading}>BODY CARE STARTERS</Text>{[["01","Cleanse","Use a body cleanser that leaves your skin comfortable."],["02","Moisturize","Apply lotion or cream after bathing if your skin feels dry."],["03","Exfoliate gently","Exfoliation is optional; avoid harsh scrubbing and don't exfoliate irritated skin."],["04","Sun protection","Protect exposed skin with broad-spectrum SPF 30+ during the day."]].map(([n,t,d])=><View key={n} style={w.guideRow}><Text style={w.guideNumber}>{n}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>AFFORDABLE BODY-CARE PICKS</Text>{[["Dove Sensitive Skin Body Wash","about $7–10","A gentle-feeling, fragrance-free body wash option.","https://www.dove.com/us/en/p/beauty-bar-sensitive-skin.html"],["Vaseline Intensive Care Advanced Repair Lotion","about $5–9","A simple body lotion option for dry-feeling skin.","https://www.vaseline.com/us/en/products/ Vaseline-intensive-care-advanced-repair-lotion.html"],["Blue Lizard Sensitive Mineral Sunscreen SPF 50+","about $10–16","A broad-spectrum mineral/physical sunscreen with zinc oxide and titanium dioxide; water-resistant for up to 80 minutes. Apply generously and reapply as directed.","https://www.target.com/p/blue-lizard-sensitive-mineral-sunscreen-lotion-spf-50-5-fl-oz/-/A-80139683"]].map(([n,p,d,u])=><View key={n} style={w.productPick}><View style={{flex:1}}><Text style={w.guideTitle}>{n}</Text><Text style={w.priceHint}>{p}</Text><Text style={w.guideCopy}>{d}</Text><Text style={w.textLink} onPress={()=>window.open(u.replace(" Vaseline","Vaseline"),"_blank","noopener,noreferrer")}>Find product ↗</Text></View></View>)}</View><Text style={w.smallHeading}>EXPLORE</Text><View style={w.tagWrap}>{["Body lotion","Body creams","Gentle exfoliation","Body acne basics","Shaving care","Fragrance layering","Sun protection"].map(t=><Text key={t} style={w.tag}>{t}</Text>)}</View></View>}
      {webPage==="Nails" && <View style={w.section}><Text style={w.sectionKicker}>THE NAIL EDIT</Text><Text style={w.sectionTitle}>A little detail, a lot of personality.</Text><Text style={w.sectionLead}>Explore natural nail care, polish, press-ons, and manicure basics — whether you love a clean look or detailed nail art.</Text><View style={w.guidePanel}><Text style={w.guideHeading}>AT-HOME NAIL CARE</Text>{[["01","Shape gently","File in one direction when possible and choose a shape that suits your lifestyle."],["02","Care for cuticles","Use cuticle oil or moisturizer; avoid cutting living cuticle tissue."],["03","Polish prep","Apply polish to clean, dry nails and use a base coat if desired."],["04","Press-ons & removal","Follow product directions and never force off artificial nails; stop if you notice pain or damage."]].map(([n,t,d])=><View key={n} style={w.guideRow}><Text style={w.guideNumber}>{n}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>AFFORDABLE NAIL-CARE PICKS</Text>{[["Sally Hansen Hard as Nails","about $4–7","A simple nail-strengthening polish option; follow the label and stop if irritation occurs.","https://www.sallyhansen.com/en-us/nail-care/nail-strengtheners/hard-as-nails"],["Sally Hansen Vitamin E Nail & Cuticle Oil","about $5–8","An oil to moisturize the skin around nails and cuticles.","https://www.sallyhansen.com/"],["KISS imPRESS Press-On Nails","about $7–10","An at-home press-on option; follow removal directions and never force nails off.","https://www.kissusa.com/collections/impress"]].map(([n,p,d,u])=><View key={n} style={w.productPick}><View style={{flex:1}}><Text style={w.guideTitle}>{n}</Text><Text style={w.priceHint}>{p}</Text><Text style={w.guideCopy}>{d}</Text><Text style={w.textLink} onPress={()=>window.open(u,"_blank","noopener,noreferrer")}>Find product ↗</Text></View></View>)}</View><Text style={w.smallHeading}>NAIL INSPIRATION & BASICS</Text><View style={w.tagWrap}>{["Short nails","Almond shape","Square shape","French tips","Chrome","Nail art","Press-ons","Gel polish","Natural nail care","Manicure tools"].map(t=><Text key={t} style={w.tag}>{t}</Text>)}</View><View style={w.notePanel}><Text style={w.noteTitle}>Keep nail care gentle</Text><Text style={w.noteCopy}>Give nails breaks if they feel weak or irritated. Don't peel off gel or enhancements, and seek qualified care for signs of infection.</Text></View></View>}
      {webPage==="Product Guide" && <View style={w.section}>
        <Text style={w.sectionKicker}>PERSONALIZED SKINCARE PICKS</Text><Text style={w.sectionTitle}>Affordable care that fits your skin.</Text><Text style={w.sectionLead}>Choose your skin feel in Pretty Scan and we'll surface a short list of gentle, budget-conscious options. Prices are approximate and can change by retailer.</Text>
        <View style={w.tagWrap}>{["Oily or shiny","Dry or tight","Combination","Balanced","Not sure yet"].map(v=><Pressable key={v} onPress={()=>setWebSkinType(v)} style={[w.tag,webSkinType===v&&w.selectedTag]}><Text style={[w.tagText,webSkinType===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
        <View style={w.guidePanel}><Text style={w.guideHeading}>YOUR STARTER PICKS · {webSkinBudget.toUpperCase()}</Text>
          {(webSkinType==="Oily or shiny"||webSkinType==="Combination"?[
            ["Vanicream Gentle Facial Cleanser","about $10–16","Fragrance-free gentle cleanser; a licensed esthetician includes it in her affordable skincare picks.","https://www.walmart.com/ip/Vanicream-Gentle-Facial-Cleanser-8-oz/191176966"],
            ["CeraVe Foaming Facial Cleanser","about $16","Foaming cleanser formulated for normal-to-oily skin; compare size and current price.","https://www.target.com/p/cerave-foaming-face-wash-with-hyaluronic-acid-and-niacinamide-for-oily-skin-16-fl-oz/-/A-51148110"],
            ["CeraVe Invisible Mineral Sunscreen SPF 50 Face","about $14–17","100% mineral/physical broad-spectrum SPF 50 with zinc oxide and titanium dioxide; fragrance-free.","https://www.ulta.com/p/invisible-mineral-sunscreen-spf-50-face-pimprod2056945?sku=2651563"]
          ]:webSkinType==="Dry or tight"?[
            ["CeraVe Daily Moisturizing Lotion","about $15","A simple face-and-body moisturizer with ceramides and hyaluronic acid.","https://www.walmart.com/ip/CeraVe-Daily-Moisturizing-Face-Body-Lotion-with-Hyaluronic-Acid-for-Normal-to-Dry-Skin-12-oz/841311629"],
            ["Vanicream Mineral Facial Moisturizer SPF 30","about $14","100% mineral/physical sunscreen moisturizer with zinc oxide; fragrance-free and suitable as a gentle daily option. Not water-resistant.","https://www.target.com/p/vanicream-facial-moisturizer-spf-30-mineral-sunscreen-2-5-oz/-/A-85804834"],
            ["CeraVe Invisible Mineral Sunscreen SPF 50 Face","about $14–17","A 100% mineral/physical SPF 50 alternative with zinc oxide and titanium dioxide.","https://www.ulta.com/p/invisible-mineral-sunscreen-spf-50-face-pimprod2056945?sku=2651563"]
          ]:[
            ["Vanicream Gentle Facial Cleanser","about $10–16","Fragrance-free cleanser; a licensed esthetician includes it in her affordable skincare picks.","https://www.walmart.com/ip/Vanicream-Gentle-Facial-Cleanser-8-oz/191176966"],
            ["CeraVe Daily Moisturizing Lotion","about $15","Lightweight everyday moisturizer with ceramides and hyaluronic acid.","https://www.walmart.com/ip/CeraVe-Daily-Moisturizing-Face-Body-Lotion-with-Hyaluronic-Acid-for-Normal-to-Dry-Skin-12-oz/841311629"],
            ["CeraVe Invisible Mineral Sunscreen SPF 50 Face","about $14–17","100% mineral/physical broad-spectrum SPF 50 with zinc oxide and titanium dioxide.","https://www.ulta.com/p/invisible-mineral-sunscreen-spf-50-face-pimprod2056945?sku=2651563"]
          ]).map(([name,price,why,url])=><View key={name} style={w.productPick}><View style={{flex:1}}><Text style={w.guideTitle}>{name}</Text><Text style={w.priceHint}>{price}</Text><Text style={w.guideCopy}>{why}</Text><Text style={w.textLink} onPress={()=>window.open(url,"_blank","noopener,noreferrer")}>View retailer ↗</Text></View></View>)}
        </View>
        <View style={w.notePanel}><Text style={w.noteTitle}>How we label professional recommendations</Text><Text style={w.noteCopy}>Vanicream Gentle Facial Cleanser is included in a published affordable-skincare list by a licensed esthetician. The mineral sunscreen choices are identified by their active ingredients (zinc oxide and/or titanium dioxide) and supported by professional dermatology guidance. We do not claim that every product has been individually tested or personally approved by an aesthetician. Pretty Theory does not diagnose skin conditions. Patch-test, check ingredients, and seek a qualified clinician for persistent or painful concerns.</Text></View>
        <Text style={w.smallHeading}>PROFESSIONAL REFERENCE LINKS</Text><Text style={w.textLink} onPress={()=>window.open("https://benable.com/hannaharris/affordable-skincare-i-recommend-as-a-licensed-esthetician-02","_blank","noopener,noreferrer")}>Licensed esthetician's affordable skincare picks ↗</Text><Text style={w.textLink} onPress={()=>window.open("https://www.nytimes.com/wirecutter/","_blank","noopener,noreferrer")}>Wirecutter skincare testing and recommendations ↗</Text>
      </View>}
      {webPage==="Skin Rituals" && <View style={w.section}><Text style={w.sectionKicker}>THE SKIN RITUAL ROOM</Text><Text style={w.sectionTitle}>A little extra care, the right way.</Text><Text style={w.sectionLead}>How-to guides for masks, lip care, eye patches, exfoliation, and weekly reset routines. Product labels always come first because timing varies by formula.</Text>
        <View style={w.mimiCoach}><View style={w.mimiTop}><MimiMascot size={76}/><View style={{flex:1}}><Text style={w.mimiName}>Mimi</Text><Text style={w.mimiRole}>YOUR LITTLE BEAUTY BESTIE</Text></View><Text style={w.mimiSparkle}>♡</Text></View><Text style={w.mimiBubble}>“Hey pretty! Let's wash that face together, one tiny step at a time. No rushing, okayyy? 💗”</Text><Text style={w.mimiStepCount}>FACE-WASH ROUTINE · STEP {skinBuddyStep+1} OF {skinBuddySteps.length}</Text><Text style={w.mimiStepTitle}>{skinBuddySteps[skinBuddyStep][0]}</Text><Text style={w.mimiStepCopy}>{skinBuddySteps[skinBuddyStep][1]}</Text><View style={w.mimiActions}><Pressable style={w.mimiBack} onPress={()=>setSkinBuddyStep(v=>Math.max(0,v-1))}><Text style={w.mimiBackText}>Back</Text></Pressable><Pressable style={w.mimiNext} onPress={()=>setSkinBuddyStep(v=>v>=skinBuddySteps.length-1?0:v+1)}><Text style={w.mimiNextText}>{skinBuddyStep===skinBuddySteps.length-1?"Start again ♡":"Next step →"}</Text></Pressable></View><Text style={w.mimiFoot}>Mimi's tip: use products made for your skin and follow each label. If something stings or burns, rinse it off and stop using it.</Text></View>
        <View style={w.dailyGame}>
          <View style={w.gameTop}><View><Text style={w.gameKicker}>✦ YOUR DAILY BEAUTY BREAK</Text><Text style={w.gameTitle}>Mimi's Glow Club</Text></View><Text style={w.gameCrown}>♡</Text></View>
          <Text style={w.gameCopy}>Little real-life missions, quick beauty games, and gentle progress. Mimi is here to play along — no pressure, no perfect-skin rules.</Text>
          <View style={{flexDirection:"row",gap:10,marginBottom:16}}>
            <View style={{flex:1,backgroundColor:"#F5E8E5",borderRadius:14,padding:13}}><Text style={w.gameKicker}>GLOW POINTS</Text><Text style={{fontSize:24,color:C.wine,fontFamily:"Georgia"}}>{ritualPoints} ✦</Text></View>
            <View style={{flex:1,backgroundColor:"#F5E8E5",borderRadius:14,padding:13}}><Text style={w.gameKicker}>GENTLE STREAK</Text><Text style={{fontSize:24,color:C.wine,fontFamily:"Georgia"}}>{ritualStreak} days ♡</Text></View>
          </View>
          <View style={w.gameProgress}><Text style={w.gameProgressText}>TODAY'S LITTLE WINS</Text><Text style={w.gameProgressText}>{glowDone.length} / 3 complete</Text></View>
          <View style={w.gameBar}><View style={[w.gameBarFill,{width:(glowDone.length/3*100)+"%"}]}/></View>
          {[[ "☀","AM glow","Cleanse gently, moisturize, and finish with broad-spectrum SPF 30+." ],[ "♡","Your skin's mood","Choose one optional, skin-comfortable ritual. Follow the product label." ],[ "☾","PM reset","Remove makeup if worn, cleanse gently, and moisturize." ]].map(([icon,title,copy])=><Pressable key={title} onPress={()=>toggleGlowTask(title)} style={[w.gameTask,glowDone.includes(title)&&w.gameTaskDone]}><Text style={w.gameTaskIcon}>{glowDone.includes(title)?"✓":icon}</Text><View style={{flex:1}}><Text style={w.gameTaskTitle}>{title}</Text><Text style={w.gameTaskCopy}>{copy}</Text></View><Text style={w.gameLock}>{glowDone.includes(title)?"✦":"＋"}</Text></Pressable>)}
          <View style={w.gameReward}><Text style={w.gameRewardTitle}>Mimi's Ingredient Detective ✧</Text><Text style={w.gameRewardCopy}>Quick question: your face feels tight after washing. What's the gentlest next move?</Text>
            {[[ "gentle","Use a gentle cleanser and a comfortable moisturizer" ],["scrub","Scrub until your skin feels squeaky-clean"],["strong","Layer several strong exfoliating products"]].map(([value,label])=><Pressable key={value} onPress={()=>answerRitualQuiz(value)} style={{backgroundColor:ritualQuizChoice===value?"#F4E1E1":C.white,borderWidth:1,borderColor:ritualQuizChoice===value?C.rose:C.line,borderRadius:12,padding:12,marginTop:8}}><Text style={{fontSize:11,color:C.wine,fontWeight:"700"}}>{label}</Text></Pressable>)}
            {!!ritualQuizMessage&&<Text style={w.reminderStatus}>{ritualQuizMessage}</Text>}
            {ritualQuizDone&&<Text style={{fontSize:10,color:C.rose,fontWeight:"800",marginTop:8}}>TODAY'S MINI GAME COMPLETE · +10 ✦</Text>}
          </View>
          <View style={w.gameReward}><Text style={w.gameRewardTitle}>Your little milestones ✧</Text><Text style={w.gameRewardCopy}>Earn points for showing up, build gentle streaks, and unlock mini-guides and badges as you go. Progress is encouragement, not a skin score.</Text></View>
          <View style={w.reminderPanel}><Text style={w.noteTitle}>A gentle nudge, at your time ♡</Text><Text style={w.noteCopy}>Choose a daily reminder for your little self-care moment.</Text><View style={w.reminderControls}><TextInput value={reminderTime} onChangeText={setReminderTime} placeholder="20:00" style={w.reminderInput}/><Pressable onPress={enableGlowReminder} style={w.reminderButton}><Text style={w.reminderButtonText}>{remindersEnabled?"Reminder on ✓":"Set browser reminder ♡"}</Text></Pressable></View>{!!reminderMessage&&<Text style={w.reminderStatus}>{reminderMessage}</Text>}<Text style={w.reminderFine}>Browser reminders only work while this page remains open and notifications are allowed.</Text></View>
        </View>
        <View style={w.reminderPanel}>
          <Text style={w.noteTitle}>Pretty Theory email notes ♡</Text><Text style={w.noteCopy}>Choose the updates you actually want. Account security emails stay on for everyone.</Text>
          {[[ "product_updates","Beauty updates, new tutorials & launches" ],["skin_ritual_reminders","Skin Ritual reminders by email" ],["welcome_back_emails","Occasional Mimi welcome-back notes" ]].map(([key,label])=><Pressable key={key} onPress={()=>saveEmailPreferences({...emailPreferences,[key]:!emailPreferences[key]})} style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingVertical:12,borderBottomWidth:1,borderBottomColor:C.line}}><Text style={{flex:1,fontSize:12,color:C.wine}}>{label}</Text><View style={{width:42,height:24,borderRadius:14,backgroundColor:emailPreferences[key]?C.wine:"#E7DAD7",justifyContent:"center",padding:3,alignItems:emailPreferences[key]?"flex-end":"flex-start"}}><View style={{width:18,height:18,borderRadius:10,backgroundColor:C.white}}/></View></Pressable>)}
          <Text style={{fontSize:10,color:C.muted,marginTop:12}}>Email reminder time</Text><TextInput value={emailPreferences.reminder_time} onChangeText={v=>setEmailPreferences(p=>({...p,reminder_time:v}))} placeholder="20:00" style={w.reminderInput}/>
          <Pressable onPress={()=>saveEmailPreferences(emailPreferences)} style={w.reminderButton}><Text style={w.reminderButtonText}>Save email preferences ♡</Text></Pressable>
          {!!emailPreferenceMessage&&<Text style={w.reminderStatus}>{emailPreferenceMessage}</Text>}
          <Text style={w.reminderFine}>You can change these choices any time. Email campaigns and scheduled reminders will activate once Pretty Theory's mail delivery is connected.</Text>
        </View>
        <View style={w.guidePanel}><Text style={w.guideHeading}>YOUR GENTLE WEEKLY RESET</Text>{[["Daily","Cleanse gently, moisturize, and use broad-spectrum SPF 30+ in the morning."],["Optional weekly treatment","Choose one mask based on how your skin feels. Avoid stacking multiple active treatments."],["As needed","Use a lip mask or eye patches according to their package directions; these are optional extras."],["After any mask","Rinse if directed, pat dry, moisturize, and skip other irritating products if skin feels sensitive."]].map(([t,d])=><View key={t} style={w.guideRow}><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><View style={w.notePanel}><Text style={w.noteTitle}>Remember</Text><Text style={w.noteCopy}>There is no universal mask timer. Follow the exact product label; leaving a rinse-off mask on longer can irritate skin. Keep products out of the eye itself and stop if you feel burning, swelling, or significant irritation.</Text></View></View>}
      {webPage==="Mimi's Studio" && <View style={w.section}>
        <Text style={w.sectionKicker}>MEET MIMI · YOUR BEAUTY GUIDE</Text>
        <View style={w.mimiCoach}><View style={w.mimiTop}><MimiMascot size={88}/><View style={{flex:1}}><Text style={w.mimiName}>Mimi</Text><Text style={w.mimiRole}>YOUR CALM BEAUTY COMPANION</Text></View></View><Text style={w.mimiBubble}>“Hey! Tell me what we're working on. I'll show you one little step at a time. No pressure, no complicated beauty words.”</Text></View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Meet your beauty companion ♡</Text><Text style={w.noteCopy}>Choose a topic below to explore beginner-friendly beauty lessons, practical tips, and easy explanations. Mimi's voice feature will return in a future update.</Text></View>
        <Text style={w.sectionTitle}>What are we learning today?</Text>
        <View style={w.tagWrap}>{["Skin care","Makeup","Lashes","Brows","Body","Nails","Fragrance"].map(item=><Pressable key={item} onPress={()=>{setMimiCategory(item);setMimiStep(0);}} style={[w.tag,mimiCategory===item&&w.selectedTag]}><Text style={[w.tagText,mimiCategory===item&&w.selectedTagText]}>{item}</Text></Pressable>)}</View>
        <View style={w.guidePanel}>{mimiCategory==="Skin care"&&<><Text style={w.guideHeading}>MIMI’S AT-HOME FACIAL FLOW · ABOUT 20–30 MINUTES</Text><Text style={w.guideCopy}>A beginner-friendly, professional-inspired facial you can do on yourself with affordable basics. The time includes a relaxed 2–3 minute face massage. You do not need a steamer or expensive tools. Follow product directions and skip anything that irritates your skin.</Text></>}<Text style={w.guideHeading}>{mimiCategory.toUpperCase()} · STEP-BY-STEP LESSON</Text><Text style={w.topicTitle}>{(mimiLessons[mimiCategory])[mimiStep][0]}</Text><Text style={w.topicCopy}>{(mimiLessons[mimiCategory])[mimiStep][1]}</Text><View style={{backgroundColor:C.cream,borderRadius:14,padding:14,marginTop:14}}><Text style={w.guideHeading}>MIMI’S STUDIO TIP</Text><Text style={w.guideCopy}>{(mimiLessons[mimiCategory])[mimiStep][2]}</Text><Text style={[w.guideHeading,{marginTop:12}]}>BEAUTY WORD, MADE SIMPLE</Text><Text style={w.guideCopy}><Text style={{fontWeight:"800",color:C.wine}}>{(mimiLessons[mimiCategory])[mimiStep][3]}:</Text> {(mimiLessons[mimiCategory])[mimiStep][4]}</Text></View><View style={w.mimiActions}><Pressable style={w.mimiBack} onPress={()=>setMimiStep(v=>Math.max(0,v-1))}><Text style={w.mimiBackText}>Back</Text></Pressable><Pressable style={w.mimiNext} onPress={()=>setMimiStep(v=>v>=(mimiLessons[mimiCategory]).length-1?0:v+1)}><Text style={w.mimiNextText}>{mimiStep>=(mimiLessons[mimiCategory]).length-1?"Start again":"Next step →"}</Text></Pressable></View><Text style={w.guideCopy}>STEP {mimiStep+1} OF {mimiLessons[mimiCategory].length}</Text></View>
        <Text style={w.sectionTitle}>Watch and learn</Text><Text style={w.sectionLead}>Real demonstrations from beauty educators. Mimi's notes tell you what to look for.</Text>
        <View style={w.videoCard}><View style={w.videoFrame}>{React.createElement("iframe",{title:"Simple skincare routine by dermatologist",src:"https://www.youtube-nocookie.com/embed/DUBrDEtmdmM",allow:"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",allowFullScreen:true,style:{width:"100%",height:"100%",border:0}})}</View><Text style={w.guideHeading}>SKIN CARE · DERMATOLOGIST</Text><Text style={w.guideTitle}>A simple, science-backed skincare routine</Text><Text style={w.guideCopy}>Mimi says: watch for the basic order — cleanse, optional treatment, moisturize, then sunscreen in the morning.</Text></View>
        <View style={w.videoCard}><View style={w.videoFrame}>{React.createElement("iframe",{title:"Beginner makeup step by step",src:"https://www.youtube-nocookie.com/embed/imgklZ01gKk",allow:"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",allowFullScreen:true,style:{width:"100%",height:"100%",border:0}})}</View><Text style={w.guideHeading}>MAKEUP · BEGINNER FRIENDLY</Text><Text style={w.guideTitle}>A full makeup routine, explained step by step</Text><Text style={w.guideCopy}>Mimi says: pause whenever you need. You do not need every product shown to create your own look.</Text></View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Mimi keeps it simple</Text><Text style={w.noteCopy}>Videos are made by their original creators and play from YouTube. Mimi's mini-lessons are Pretty Theory's own beginner-friendly guides; she is not edited into those creators' videos. Beauty routines are personal: stop any step that causes burning, pain, swelling, or strong irritation. This is beauty education, not medical care.</Text></View>
      </View>}
      {webPage==="Beauty Playground" && <View style={w.section}><Text style={w.sectionKicker}>THE PRETTY PLAYGROUND</Text><Text style={w.sectionTitle}>Your whole beauty era, in one place.</Text><Text style={w.sectionLead}>A fun little corner to experiment, learn new skills, and build your own signature style. No rules, no pressure, and no need to buy everything.</Text><View style={w.cardGrid}>{[["♡","Fragrance wardrobe","Learn fragrance families, layering basics, and how to find a scent that feels like you."],["✧","Beauty tools 101","Brushes, sponges, lash curlers, and how to clean your tools."],["☼","Body-care rituals","Shower routines, exfoliation basics, body lotion layering, and everyday care."],["✿","Nail inspiration","French tips, chrome, press-ons, nail shapes, and simple at-home care."],["〰","Lash & brow studio","Lash maps, brow styles, gentle maintenance, and everyday definition."],["💋","Lip wardrobe","Lip liner shapes, gloss combinations, lip prep, and day-to-night lip looks."]].map(([icon,title,copy])=><View key={title} style={w.topicCard}><Text style={w.topicNumber}>{icon} · THE BEAUTY EDIT</Text><Text style={w.topicTitle}>{title}</Text><Text style={w.topicCopy}>{copy}</Text><Text style={w.textLink}>Explore the beauty edit ✦</Text></View>)}</View><View style={w.notePanel}><Text style={w.noteTitle}>Your style, your rules</Text><Text style={w.noteCopy}>Try what sounds fun, skip what doesn't, and remember that beauty routines should feel good in your real life and fit your budget.</Text></View></View>}
      {webPage==="Makeup Map" && <MakeupMap/>}
      {webPage==="Event Edit" && <View style={w.section}>
        <Text style={w.sectionKicker}>THE EVENT BEAUTY RADAR</Text>
        <Text style={w.sectionTitle}>Your next main-character moment.</Text>
        <Text style={w.sectionLead}>Festival glam, concert looks, and artist-inspired makeup — picked by you, with quick visual guides instead of long lessons.</Text>
        <View style={{borderRadius:22,overflow:"hidden",marginBottom:18,background:C.deep}}>
          <Image source={{uri:"https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1200&q=85"}} style={{width:"100%",height:190}} resizeMode="cover"/>
          <View style={{padding:16}}><Text style={{color:"#F4DDE0",fontSize:11,fontWeight:"800",letterSpacing:2}}>THE 2027 FESTIVAL EDIT</Text><Text style={{color:"#FFFFFF",fontFamily:"Georgia",fontSize:25,marginTop:5}}>Big looks. Good music. Your rules.</Text><Text style={{color:"#F8EDEF",fontSize:13,marginTop:5,lineHeight:19}}>Find an event, save your artists, then build a look that feels like you.</Text></View>
        </View>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>UPCOMING FESTIVAL RADAR · 2027</Text>
          <View style={{flexDirection:"row",gap:12,marginBottom:14}}>
            <Image source={{uri:"https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&q=80"}} style={{width:104,height:112,borderRadius:14}}/>
            <View style={{flex:1,justifyContent:"center"}}><Text style={w.guideTitle}>Coachella Valley Music & Arts Festival</Text><Text style={w.guideCopy}>April 9–11 & April 16–18, 2027 · Indio, California</Text><Pressable onPress={()=>{if(typeof window!=="undefined")window.open("https://www.coachella.com/","_blank","noopener,noreferrer");}}><Text style={{color:C.burgundy,fontWeight:"800",marginTop:7}}>Official festival info ↗</Text></Pressable></View>
          </View>
          <View style={{height:1,background:C.line,marginBottom:14}}/>
          <View style={{flexDirection:"row",gap:12,marginBottom:14}}>
            <Image source={{uri:"https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=500&q=80"}} style={{width:104,height:112,borderRadius:14}}/>
            <View style={{flex:1,justifyContent:"center"}}><Text style={w.guideTitle}>EDC Las Vegas</Text><Text style={w.guideCopy}>May 14–16, 2027 · Las Vegas Motor Speedway</Text><Pressable onPress={()=>{if(typeof window!=="undefined")window.open("https://lasvegas.electricdaisycarnival.com/","_blank","noopener,noreferrer");}}><Text style={{color:C.burgundy,fontWeight:"800",marginTop:7}}>Official festival info ↗</Text></Pressable></View>
          </View>
          <View style={{height:1,background:C.line,marginBottom:12}}/>
          <Text style={w.guideCopy}>Dates and ticket details can change. Check the official event page before making plans. More nearby festivals and concerts can be added as verified announcements are released.</Text>
        </View>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>YOUR MUSIC, YOUR BEAUTY INSPO</Text>
          <Text style={w.guideCopy}>Add any artist you love. Your list is yours to edit — no preset artist list.</Text>
          <View style={{flexDirection:"row",gap:8,marginTop:12,alignItems:"center"}}>
            <TextInput value={favoriteArtistDraft} onChangeText={setFavoriteArtistDraft} placeholder="Search or type an artist name" placeholderTextColor={C.muted} style={[w.search,{flex:1,marginBottom:0}]}/>
            <Pressable onPress={addFavoriteArtist} style={{background:C.wine,borderRadius:14,paddingHorizontal:16,paddingVertical:14}}><Text style={{color:"#fff",fontWeight:"800"}}>Add +</Text></Pressable>
          </View>
          {favoriteArtists.length===0?<Text style={[w.guideCopy,{marginTop:13}]}>Your favorites will show here. Add your first artist to start building your concert beauty list ♡</Text>:<View style={{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:14}}>{favoriteArtists.map(name=><View key={name} style={{flexDirection:"row",alignItems:"center",background:C.pale,borderRadius:18,paddingVertical:8,paddingHorizontal:12}}><Text style={{color:C.deep,fontWeight:"700"}}>{name}</Text><Pressable onPress={()=>setFavoriteArtists(current=>current.filter(a=>a!==name))} style={{marginLeft:8}}><Text style={{color:C.burgundy,fontWeight:"900"}}>×</Text></Pressable></View>)}</View>}
          <Text style={[w.guideCopy,{marginTop:12}]}>Find tour dates and tickets:</Text>
          {favoriteArtists.map(name=><Pressable key={"tour-"+name} onPress={()=>{if(typeof window!=="undefined")window.open("https://www.ticketmaster.com/search?q="+encodeURIComponent(name)," _blank".trim(),"noopener,noreferrer");}} style={{paddingVertical:9,borderTopWidth:1,borderTopColor:C.line}}><Text style={{color:C.burgundy,fontWeight:"800"}}>{name} · Search concerts and tickets ↗</Text></Pressable>)}
          <Text style={[w.noteCopy,{marginTop:8}]}>Concert listings open a live ticket search. Dates are shown by the ticket provider, not guessed or promised by Pretty Theory.</Text>
        </View>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>PICK YOUR LOOK MOOD</Text>
          <View style={w.tagWrap}>{["EDC / festival","Coachella","Concert night","Club night","Prom","Wedding","Artist-inspired"].map(v=><Pressable key={v} onPress={()=>setEventType(v)} style={[w.tag,eventType===v&&w.selectedTag]}><Text style={[w.tagText,eventType===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={w.guideTitle}>{eventType} beauty direction</Text>
          <Text style={w.guideCopy}>{eventType==="EDC / festival"?"Bright liner, colorful shadow, face gems made for cosmetic use, and a lightweight base. Keep glitter away from the waterline and pack touch-ups.":eventType==="Coachella"?"Bronzed skin, peachy blush, soft shimmer, and a glossy lip. Wear sunscreen underneath and reapply as directed.":eventType==="Concert night"?"Choose one color from the artist's era or tour visuals, then make either the eyes or lips the star.":eventType==="Club night"?"A defined eye, comfortable long-wear base, and a lip product you can reapply easily.":eventType==="Prom"?"Soft glam with a balanced eye and lip. Test the full look before the big day.":eventType==="Wedding"?"Fresh skin, softly defined eyes, and a comfortable lip that works for photos and a long day.":"Take inspiration from your artist's colors, album artwork, or stage styling — then make the look your own."}</Text>
        </View>
        <Text style={w.guideHeading}>WATCH + TRY · QUICK LOOK TUTORIALS</Text>
        <View style={{gap:14}}>
          {[
            {title:"EDC neon liner",sub:"A bright graphic-eye look",img:"https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=900&q=85",steps:["Prep lids with a little eye primer.","Sketch a thin wing with cosmetic eyeliner.","Add one neon accent shade and blend the edge.","Finish with mascara; keep loose glitter away from your eyes."],q:"easy neon graphic eyeliner makeup tutorial"},
            {title:"Coachella bronze glow",sub:"Warm, sun-kissed festival makeup",img:"https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?w=900&q=85",steps:["Apply sunscreen and let it settle.","Use a light base and warm bronzer.","Tap peach blush and bronze shadow onto the lids.","Finish with mascara and a glossy lip."],q:"beginner bronze festival makeup tutorial"},
            {title:"Concert smoky eye",sub:"Soft smoke without the complicated steps",img:"https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=900&q=85",steps:["Sweep a medium shade through the crease.","Add a deeper shade to the outer corner.","Smudge pencil liner close to the lashes.","Blend the edges and add mascara."],q:"beginner soft smoky eye makeup tutorial"}
          ].map((look,i)=><View key={look.title} style={{background:"#fff",borderRadius:20,overflow:"hidden",borderWidth:1,borderColor:C.line}}>
            <Image source={{uri:look.img}} style={{width:"100%",height:190}} resizeMode="cover"/>
            <View style={{padding:15}}><Text style={w.guideHeading}>LOOK 0{i+1}</Text><Text style={w.guideTitle}>{look.title}</Text><Text style={w.guideCopy}>{look.sub}</Text>
              {look.steps.map((step,j)=><View key={step} style={{flexDirection:"row",gap:10,marginTop:10,alignItems:"flex-start"}}><View style={{width:23,height:23,borderRadius:12,background:C.pale,alignItems:"center",justifyContent:"center"}}><Text style={{color:C.wine,fontWeight:"800",fontSize:11}}>{j+1}</Text></View><Text style={[w.guideCopy,{flex:1,marginTop:2}]}>{step}</Text></View>)}
              <Pressable onPress={()=>{if(typeof window!=="undefined")window.open("https://www.youtube.com/results?search_query="+encodeURIComponent(look.q)," _blank".trim(),"noopener,noreferrer");}} style={{marginTop:14,background:C.wine,borderRadius:14,padding:12,alignItems:"center"}}><Text style={{color:"#fff",fontWeight:"800"}}>▶ Watch a video tutorial</Text></Pressable>
            </View>
          </View>)}
        </View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Made for real people, not makeup pros</Text><Text style={w.noteCopy}>Every look is broken into small steps. Try what you like, skip what you don't, and use products made for the face and eye area.</Text></View>
      </View>}
      {webPage==="Membership" && <View style={w.section}><Text style={w.sectionKicker}>PRETTY THEORY MEMBERSHIP</Text><Text style={w.sectionTitle}>Choose your beauty experience.</Text><Text style={w.sectionLead}>The free library stays open. Upgrade whenever you are ready; payments are handled securely through Stripe.</Text><View style={w.cardGrid}><View style={w.topicCard}><Text style={w.topicNumber}>FREE · $0</Text><Text style={w.topicTitle}>The Beauty Starter</Text><Text style={w.topicCopy}>Basic skin profile, selected tutorials, starter product guides, and a few event looks.</Text></View><View style={w.topicCard}><Text style={w.topicNumber}>PRETTY THEORY PLUS</Text><Text style={w.topicTitle}>The Full Edit</Text><Text style={w.topicTitle}>$10.99 / month</Text><Text style={w.topicCopy}>Full beauty learning library, complete Skin Rituals, makeup lookbooks, personalized event looks, saved beauty plans, and seasonal edits.</Text><Pressable disabled={!!membershipBusy} style={[w.mimiNext,{opacity:membershipBusy?0.6:1}]} onPress={()=>handleMembershipCheckout("plus")}><Text style={w.mimiNextText}>{membershipBusy==="plus"?"Opening secure checkout…":"Join Plus →"}</Text></Pressable></View><View style={w.topicCard}><Text style={w.topicNumber}>PRETTY THEORY VIP</Text><Text style={w.topicTitle}>The Inner Circle</Text><Text style={w.topicTitle}>$15.99 / month</Text><Text style={w.topicCopy}>Everything in Plus, Pretty Check product scanner, exclusive monthly lookbooks, seasonal event edits, and early access.</Text><TextInput value={vipPromoCode} onChangeText={setVipPromoCode} autoCapitalize="characters" placeholder="Promo code (optional)" placeholderTextColor={C.muted} style={{borderWidth:1,borderColor:C.line,borderRadius:12,paddingHorizontal:14,paddingVertical:12,color:C.ink,backgroundColor:C.cream,fontSize:14,marginTop:10,marginBottom:8}} />
<Pressable disabled={!!membershipBusy} style={[w.mimiNext,{opacity:membershipBusy?0.6:1}]} onPress={()=>handleMembershipCheckout("vip")}><Text style={w.mimiNextText}>{membershipBusy==="vip"?"Opening secure checkout…":"Join VIP →"}</Text></Pressable><Text style={w.guideCopy}>Enter PRETTYVIP above for 3 months free, then 50% off VIP monthly while eligible.</Text><Pressable style={w.mimiNext} onPress={()=>setWebPage("Pretty Check")}><Text style={w.mimiNextText}>Open Pretty Check →</Text></Pressable></View></View>}{!!membershipNotice && <View style={w.notePanel}><Text style={w.noteCopy}>{membershipNotice}</Text></View>}<View style={w.notePanel}><Text style={w.noteTitle}>Owner access</Text><Text style={w.noteCopy}>Your private owner access remains separate from paid memberships. No real payments are enabled until the live Stripe keys and live webhook are configured.</Text></View></View>}
      {webPage==="About" && <View style={w.section}><Text style={w.sectionKicker}>THE IDEA BEHIND THE EDIT</Text><Text style={w.sectionTitle}>Beauty should feel helpful, not complicated.</Text><Text style={w.sectionLead}>Pretty Theory is a beauty companion concept built around approachable education, thoughtful routines, and affordable discovery.</Text><View style={w.aboutCard}><Text style={w.aboutQuote}>“Your beauty routine should work for your real life — and your real budget.”</Text><Text style={w.aboutCopy}>We're starting with skincare, makeup, lashes, brows, body care, and nails. The goal is to make it easier to understand what you're using, why you're using it, and what to consider before you buy.</Text><Text style={w.comingSoon}>IPHONE + ANDROID APP · IN DEVELOPMENT</Text></View></View>}
      <View style={w.footer}><View><Text style={w.footerLogo}>Pretty Theory ✦</Text><Text style={w.footerLine}>BEAUTY, MADE PERSONAL.</Text></View><Text style={w.footerCopy}>Thoughtful beauty education. Affordable discovery. More confidence in every routine.</Text><Text style={w.footerFine}>Prices are approximate, can change by retailer, and links are ordinary shopping links — affiliate relationships are not active unless clearly disclosed.</Text><Text style={w.footerFine}>Educational content only. Not medical advice. Product availability, prices, and suitability vary. Affiliate and sponsored relationships will be disclosed when active.</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:14,marginTop:10,marginBottom:10}}>{[["Privacy","Privacy"],["Terms","Terms"],["Community Guidelines","Community Guidelines"]].map(([label,target])=><Pressable key={target} onPress={()=>setWebPage(target)}><Text style={w.textLink}>{label}</Text></Pressable>)}</View><Text style={w.footerFine}>Age 13+ · The Velvet Lounge is preview-only; live community posting and moderation are not enabled. Demo profiles and posts are fictional sample content.</Text><Text style={w.footerFine}>© 2026 Pretty Theory</Text></View>
    </ScrollView>
    <View pointerEvents="none" style={w.mimiGlobal}><MimiMascot size={58}/></View>
  </View>;

  // The unlisted VIP invitation is an informational landing page; keep the 13+ age gate on the full site, but do not make invite recipients enter a birthday just to view the offer.
  if (ageGateStatus !== "allowed") return <AgeGateScreen />;
  if (!isVipInviteRoute && !isMimiOwnerRoute && !welcomeIntroSeen) return <WelcomeIntroScreen />;
  if (Platform.OS === "web") return WebSite();
  return <SafeAreaView style={s.safe}>
    <StatusBar barStyle="light-content" backgroundColor={C.deep}/>
    <Header/>
    <View style={{flex:1}}>{Current()}</View>
    <View style={s.tabbar}>{nav.map(([name,icon])=><Pressable key={name} onPress={()=>go(name)} style={s.tab}><Text style={[s.tabIcon,tab===name&&s.tabSelected]}>{icon}</Text><Text style={[s.tabText,tab===name&&s.tabTextSelected]}>{name==="Community"?"Velvet Lounge":name}</Text></Pressable>)}</View>
    <View pointerEvents="none" style={w.mimiNativeGlobal}><MimiMascot size={48}/></View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.cream,paddingTop:Platform.OS==="android"?StatusBar.currentHeight:0},
  topbar:{backgroundColor:C.deep,paddingHorizontal:22,paddingVertical:15,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  brand:{fontSize:25,color:C.cream,fontFamily:Platform.OS==="ios"?"Georgia":"serif",fontStyle:"italic"},
  tagline:{fontSize:9,letterSpacing:2,color:"#D9B9B8",marginTop:3},
  avatar:{width:38,height:38,borderRadius:20,backgroundColor:C.blush,alignItems:"center",justifyContent:"center"},
  page:{padding:22,paddingBottom:36},
  eyebrow:{fontSize:10,letterSpacing:2.2,color:C.rose,fontWeight:"700",marginTop:10,marginBottom:9},
  heroTitle:{fontSize:43,lineHeight:48,color:C.wine,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:10},
  pageTitle:{fontSize:38,lineHeight:43,color:C.wine,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:10},
  body:{fontSize:14,lineHeight:22,color:C.muted,marginBottom:22},
  scanHero:{backgroundColor:C.wine,borderRadius:22,padding:20,flexDirection:"row",alignItems:"center",marginBottom:27,overflow:"hidden"},
  heroKicker:{fontSize:10,letterSpacing:2,color:"#EACBCC",fontWeight:"700",marginBottom:10},
  scanTitle:{fontSize:23,lineHeight:28,color:C.white,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:8},
  scanDesc:{fontSize:12,lineHeight:18,color:"#F4E6E3",marginBottom:16,flexShrink:1},
  lightButton:{backgroundColor:C.blush,paddingVertical:11,paddingHorizontal:13,borderRadius:20,alignSelf:"flex-start"},
  lightButtonText:{fontSize:11,color:C.deep,fontWeight:"700"},
  faceArt:{width:85,height:115,borderRadius:45,borderWidth:1,borderColor:"#DCAEB4",backgroundColor:"#8C465B",alignItems:"center",justifyContent:"center",marginLeft:8},
  sectionHead:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:8,marginBottom:13},
  sectionTitle:{fontSize:20,color:C.wine,fontFamily:Platform.OS==="ios"?"Georgia":"serif"},
  smallLink:{fontSize:12,color:C.burgundy,fontWeight:"700",marginTop:8},
  categoryGrid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",marginBottom:24},
  categoryTile:{width:"31.5%",backgroundColor:C.white,borderRadius:16,paddingVertical:17,alignItems:"center",marginBottom:10,borderWidth:1,borderColor:C.line},
  categoryIcon:{fontSize:25,marginBottom:8,color:C.wine},
  categoryName:{fontSize:12,color:C.ink,fontWeight:"600"},
  actionCard:{backgroundColor:C.white,borderRadius:15,padding:15,marginBottom:10,flexDirection:"row",alignItems:"center",borderWidth:1,borderColor:C.line},
  actionCardLight:{backgroundColor:C.pale},
  actionIcon:{width:43,height:43,borderRadius:14,backgroundColor:C.blush,alignItems:"center",justifyContent:"center",marginRight:13},
  actionTitle:{fontSize:14,color:C.ink,fontWeight:"700",marginBottom:4},
  actionDetail:{fontSize:12,lineHeight:18,color:C.muted},
  chevron:{fontSize:25,color:C.rose,marginLeft:10},
  productFeature:{backgroundColor:C.pale,borderRadius:20,padding:20,marginTop:2},
  featureEyebrow:{fontSize:9,letterSpacing:2,color:C.rose,fontWeight:"700",marginBottom:10},
  featureTitle:{fontSize:25,lineHeight:30,color:C.wine,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:8},
  featureBody:{fontSize:13,lineHeight:20,color:C.muted,marginBottom:15},
  darkButton:{backgroundColor:C.wine,borderRadius:22,paddingVertical:14,paddingHorizontal:18,alignItems:"center",justifyContent:"center"},
  darkButtonText:{color:C.white,fontSize:13,fontWeight:"700"},
  pill:{borderRadius:20,borderWidth:1,borderColor:C.line,backgroundColor:C.white,paddingVertical:10,paddingHorizontal:15,marginRight:8,marginBottom:9,alignSelf:"flex-start"},
  pillActive:{backgroundColor:C.wine,borderColor:C.wine},
  pillText:{fontSize:12,color:C.ink},
  pillTextActive:{color:C.white,fontWeight:"700"},
  question:{fontSize:18,lineHeight:25,color:C.wine,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginTop:18,marginBottom:13},
  helper:{fontSize:12,color:C.muted,marginTop:-7,marginBottom:12},
  wrap:{flexDirection:"row",flexWrap:"wrap"},
  progressTrack:{height:5,backgroundColor:C.blush,borderRadius:4,marginVertical:14,overflow:"hidden"},
  progressFill:{height:5,backgroundColor:C.wine,borderRadius:4},
  infoBox:{backgroundColor:C.pale,borderRadius:14,padding:15,marginVertical:14},
  infoText:{fontSize:12,lineHeight:19,color:C.muted},
  resultCard:{backgroundColor:C.wine,borderRadius:20,padding:20,marginVertical:12},
  resultIcon:{fontSize:26,color:"#E9BFC2",marginBottom:7},
  resultTitle:{fontSize:23,color:C.white,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:15},
  resultLabel:{fontSize:9,letterSpacing:2,color:"#E7BFC3",marginTop:10,marginBottom:4},
  resultValue:{fontSize:15,color:C.white,fontWeight:"700"},
  rowButtons:{flexDirection:"row",alignItems:"center",gap:10,marginTop:15},
  outlineButton:{borderWidth:1,borderColor:C.wine,borderRadius:22,paddingVertical:13,paddingHorizontal:20},
  outlineText:{color:C.wine,fontWeight:"700"},
  checkRow:{backgroundColor:C.white,borderRadius:14,padding:14,marginBottom:9,flexDirection:"row",alignItems:"center",borderWidth:1,borderColor:C.line},
  check:{width:23,height:23,borderRadius:7,borderWidth:1,borderColor:C.rose,marginRight:12,alignItems:"center",justifyContent:"center"},
  search:{backgroundColor:C.white,borderRadius:13,paddingHorizontal:15,paddingVertical:13,fontSize:14,color:C.ink,marginBottom:15,borderWidth:1,borderColor:C.line},
  guideCard:{backgroundColor:C.white,borderRadius:16,padding:17,marginBottom:11,borderWidth:1,borderColor:C.line},
  guideCategory:{fontSize:9,letterSpacing:1.7,color:C.rose,fontWeight:"700",marginBottom:7},
  guideTitle:{fontSize:18,color:C.wine,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:6},
  productRow:{backgroundColor:C.white,borderRadius:15,padding:14,marginBottom:10,flexDirection:"row",alignItems:"center",borderWidth:1,borderColor:C.line},
  productIcon:{width:49,height:49,borderRadius:15,backgroundColor:C.pale,alignItems:"center",justifyContent:"center",marginRight:12},
  heart:{fontSize:23,color:C.wine,paddingLeft:10},
  profileCard:{backgroundColor:C.pale,borderRadius:20,padding:20,marginBottom:20},
  premiumBanner:{backgroundColor:C.deep,borderRadius:19,padding:19,marginBottom:23},
  premiumBadge:{fontSize:9,letterSpacing:2,color:"#E9BFC2",fontWeight:"700",marginBottom:9},
  premiumTitle:{fontSize:25,color:C.cream,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:5},
  premiumDesc:{fontSize:12,color:"#EBDADD",lineHeight:18,marginBottom:12},
  premiumLink:{fontSize:12,color:C.white,fontWeight:"700"},
  adSlot:{backgroundColor:C.pale,borderRadius:16,borderWidth:1,borderColor:C.blush,borderStyle:"dashed",padding:16,marginBottom:20},
  adLabel:{fontSize:8,letterSpacing:2,color:C.rose,fontWeight:"800",marginBottom:7},
  adTitle:{fontSize:18,color:C.wine,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:5},
  adCopy:{fontSize:11,lineHeight:17,color:C.muted},
  affiliateNote:{backgroundColor:C.white,borderRadius:15,borderWidth:1,borderColor:C.blush,padding:15,marginTop:6,marginBottom:14},
  affiliateTitle:{fontSize:14,color:C.wine,fontWeight:"700",marginBottom:6},
  premiumPaywall:{backgroundColor:C.white,borderRadius:21,padding:20,borderWidth:1,borderColor:C.line,marginVertical:15},
  paywallPrice:{fontSize:38,color:C.wine,fontFamily:Platform.OS==="ios"?"Georgia":"serif",marginBottom:2},
  paywallMonth:{fontSize:13,color:C.muted},
  paywallSub:{fontSize:11,color:C.muted,marginBottom:18},
  benefitRow:{flexDirection:"row",alignItems:"center",marginBottom:14},
  benefitCheck:{fontSize:15,color:C.rose,marginRight:10},
  benefitText:{fontSize:13,color:C.ink,flex:1},
  paywallFoot:{fontSize:10,lineHeight:16,color:C.muted,textAlign:"center",marginTop:12},
  tabbar:{height:67,backgroundColor:C.white,borderTopWidth:1,borderTopColor:C.line,flexDirection:"row",justifyContent:"space-around",alignItems:"center",paddingBottom:Platform.OS==="ios"?3:0},
  tab:{flex:1,alignItems:"center",justifyContent:"center"},
  tabIcon:{fontSize:23,color:C.muted,marginBottom:2},
  tabSelected:{color:C.wine},
  tabText:{fontSize:10,color:C.muted},
  tabTextSelected:{color:C.wine,fontWeight:"700"}
});

const w = StyleSheet.create({
  site:{flex:1,minHeight:0,width:"100%",backgroundColor:C.cream,overflow:"hidden"},
  topNotice:{backgroundColor:C.deep,paddingVertical:8,alignItems:"center"},
  topNoticeText:{color:"#EAD9D7",fontSize:9,letterSpacing:2,fontWeight:"700"},
  musicToggle:{marginTop:7,paddingVertical:5,paddingHorizontal:12,borderRadius:16,borderWidth:1,borderColor:"#A96F7C"},
  musicToggleText:{color:"#F7E9E8",fontSize:8,letterSpacing:1.2,fontWeight:"800"},
  quoteStrip:{backgroundColor:C.pale,paddingVertical:34,paddingHorizontal:24,alignItems:"center",borderTopWidth:1,borderBottomWidth:1,borderColor:C.line},
  quoteMark:{fontSize:42,lineHeight:45,color:C.rose,fontFamily:"Georgia"},
  quoteText:{fontSize:25,lineHeight:34,color:C.wine,fontFamily:"Georgia",fontStyle:"italic",textAlign:"center",maxWidth:720},
  quoteCredit:{fontSize:8,letterSpacing:2,color:C.rose,fontWeight:"800",marginTop:14},
  quoteCard:{flexGrow:1,flexBasis:250,minWidth:210,backgroundColor:"#FFF9F7",borderWidth:1,borderColor:"#E6C9C9",borderRadius:18,padding:20},
  quoteCardMark:{fontSize:9,letterSpacing:1.5,color:C.rose,fontWeight:"800",marginBottom:16},
  quoteCardText:{fontSize:20,lineHeight:28,color:C.wine,fontFamily:"Georgia",fontStyle:"italic",marginBottom:18},
  quoteCardCredit:{fontSize:8,letterSpacing:1.6,color:C.rose,fontWeight:"800"},
  mimiCoach:{backgroundColor:"#FFF8F7",borderWidth:1,borderColor:"#E8C9CC",borderRadius:22,padding:18,marginBottom:22,shadowColor:"#641D32",shadowOpacity:0.06,shadowRadius:12,shadowOffset:{width:0,height:4}},
  mimiGlobal:{position:"absolute",right:18,bottom:22,zIndex:20,opacity:0.96},
  mimiNativeGlobal:{position:"absolute",right:10,bottom:76,zIndex:20,opacity:0.96},
  mimiOrb:{position:"relative",backgroundColor:C.wine,borderWidth:2,borderColor:C.gold,alignItems:"center",justifyContent:"center",shadowColor:"#241016",shadowOpacity:.25,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:5},
  mimiOrbShine:{position:"absolute",backgroundColor:"#B97882",opacity:.8},
  mimiOrbFace:{position:"absolute",backgroundColor:"#E7C5A8",alignItems:"center",justifyContent:"center"},
  mimiOrbEyes:{flexDirection:"row",gap:12,marginTop:5},
  mimiOrbEye:{width:5,height:8,borderRadius:5,backgroundColor:"#321B21"},
  mimiOrbSmile:{width:10,height:5,borderBottomWidth:1.5,borderColor:"#641D32",borderRadius:10,marginTop:5},
  mimiOrbBadge:{position:"absolute",right:2,bottom:10,backgroundColor:C.gold,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:C.cream},
  mimiOrbFoot:{position:"absolute",bottom:-3,width:12,height:7,borderRadius:6,backgroundColor:C.deep},
  videoCard:{backgroundColor:C.white,borderRadius:18,borderWidth:1,borderColor:C.line,padding:14,marginBottom:18},
  videoFrame:{width:"100%",aspectRatio:16/9,overflow:"hidden",borderRadius:12,backgroundColor:C.deep,marginBottom:14},
  mimiPet:{position:"relative",alignItems:"center",justifyContent:"center"},
  mimiEar:{position:"absolute",top:0,backgroundColor:"#F0D9D2",borderWidth:2,borderColor:C.wine,borderRadius:30,zIndex:0},
  mimiEarLeft:{left:"20%",transform:[{rotate:"-17deg"}]},mimiEarRight:{right:"20%",transform:[{rotate:"17deg"}]},
  mimiPetFace:{position:"absolute",top:"20%",backgroundColor:"#F8E9E2",borderWidth:2,borderColor:C.wine,alignItems:"center",justifyContent:"center",zIndex:2},
  mimiPetEyes:{flexDirection:"row",gap:15,marginTop:8},mimiPetEye:{width:6,height:9,borderRadius:5,backgroundColor:C.deep},
  mimiPetBlushes:{position:"absolute",top:"57%",width:"75%",flexDirection:"row",justifyContent:"space-between"},mimiPetBlush:{width:9,height:5,borderRadius:6,backgroundColor:"#C9878B",opacity:.65},
  mimiPetMouth:{width:9,height:5,borderBottomWidth:2,borderColor:C.deep,borderRadius:9,marginTop:5},
  mimiPetHeart:{position:"absolute",right:"10%",bottom:"17%"},
  mimiPetBow:{position:"absolute",top:"15%",right:"13%",backgroundColor:C.wine,borderWidth:1,borderColor:"#C6A16B",zIndex:4,transform:[{rotate:"-15deg"}]},mimiPetBowKnot:{position:"absolute",width:8,height:8,borderRadius:6,backgroundColor:"#C6A16B",alignSelf:"center",top:2},
  mimiPetBottle:{position:"absolute",right:0,bottom:"3%",width:13,height:19,borderRadius:4,backgroundColor:C.wine,borderWidth:1,borderColor:"#C6A16B",zIndex:5},mimiPetBottleCap:{position:"absolute",top:-5,left:3,width:6,height:6,backgroundColor:"#C6A16B",borderRadius:2},
  mimiTop:{flexDirection:"row",alignItems:"center",gap:12,marginBottom:12},
  mimiCharacter:{width:104,height:112,position:"relative",alignItems:"center",justifyContent:"flex-end",marginRight:4,backgroundColor:"#FBE9EB",borderRadius:28,borderWidth:1,borderColor:"#E7C5CD",overflow:"visible"},
  mimiHairBack:{position:"absolute",top:11,width:66,height:66,borderRadius:34,backgroundColor:"#4A2630",zIndex:1},
  mimiBunLeft:{position:"absolute",top:4,left:15,width:27,height:27,borderRadius:14,backgroundColor:"#4A2630",zIndex:1},
  mimiBunRight:{position:"absolute",top:5,right:7,width:23,height:23,borderRadius:12,backgroundColor:"#4A2630"},
  mimiHead:{position:"absolute",top:17,width:54,height:59,borderRadius:28,backgroundColor:"#F6D7C9",borderWidth:1.5,borderColor:"#D9A8A0",alignItems:"center",justifyContent:"center",overflow:"hidden",zIndex:2},
  mimiHairTop:{position:"absolute",top:-8,width:60,height:28,borderRadius:30,backgroundColor:"#4A2630"},
  mimiEyes:{position:"absolute",top:29,flexDirection:"row",gap:18},
  mimiEye:{width:5,height:8,borderRadius:4,backgroundColor:"#38202A"},
  mimiCheeks:{position:"absolute",top:39,width:42,flexDirection:"row",justifyContent:"space-between"},
  mimiCheek:{width:9,height:6,borderRadius:5,backgroundColor:"#E99DA5"},
  mimiSmile:{position:"absolute",top:43,width:10,height:5,borderBottomWidth:2,borderColor:"#9B5360",borderRadius:8},
  mimiBowLeft:{position:"absolute",top:3,left:14,width:13,height:9,backgroundColor:"#D99AA7",borderRadius:9,transform:[{rotate:"-25deg"}],zIndex:2},
  mimiBowRight:{position:"absolute",top:3,left:25,width:13,height:9,backgroundColor:"#D99AA7",borderRadius:9,transform:[{rotate:"25deg"}],zIndex:2},
  mimiBody:{position:"absolute",bottom:0,width:54,height:34,backgroundColor:"#8C4057",borderTopLeftRadius:18,borderTopRightRadius:18,borderBottomLeftRadius:8,borderBottomRightRadius:8,alignItems:"center",justifyContent:"flex-start"},
  mimiCollar:{width:16,height:8,backgroundColor:"#F4DDE0",borderBottomLeftRadius:8,borderBottomRightRadius:8},
  mimiArmLeft:{position:"absolute",bottom:10,left:13,width:12,height:24,borderRadius:7,backgroundColor:"#F3CDBF",transform:[{rotate:"25deg"}]},
  mimiArmRight:{position:"absolute",bottom:10,right:12,width:12,height:24,borderRadius:7,backgroundColor:"#F3CDBF",transform:[{rotate:"-28deg"}]},
  mimiSerum:{position:"absolute",bottom:22,right:7,width:12,height:18,backgroundColor:"#E9C7A4",borderRadius:3,borderWidth:1,borderColor:"#B97882",zIndex:3},
  mimiSerumCap:{position:"absolute",top:-4,left:2,width:5,height:4,backgroundColor:"#641D32",borderTopLeftRadius:2,borderTopRightRadius:2},
  mimiName:{fontSize:25,color:C.wine,fontFamily:"Georgia",fontStyle:"italic"},
  mimiRole:{fontSize:8,letterSpacing:1.6,color:C.rose,fontWeight:"800",marginTop:3},
  mimiSparkle:{fontSize:25,color:C.rose},
  mimiBubble:{fontSize:12,lineHeight:19,color:C.wine,backgroundColor:"#F4E6E6",padding:13,borderRadius:15,marginBottom:14,fontStyle:"italic"},
  mimiStepCount:{fontSize:8,letterSpacing:1.6,color:C.rose,fontWeight:"800",marginBottom:7},
  mimiStepTitle:{fontSize:19,color:C.wine,fontFamily:"Georgia",marginBottom:6},
  mimiStepCopy:{fontSize:12,lineHeight:19,color:C.muted,marginBottom:14},
  mimiActions:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:10},
  mimiBack:{paddingVertical:10,paddingHorizontal:15,borderRadius:20,borderWidth:1,borderColor:C.line},
  mimiBackText:{fontSize:10,color:C.wine,fontWeight:"700"},
  mimiNext:{backgroundColor:C.wine,paddingVertical:11,paddingHorizontal:18,borderRadius:20},
  mimiNextText:{fontSize:10,color:C.white,fontWeight:"800"},
  mimiFoot:{fontSize:9,lineHeight:15,color:C.muted,marginTop:12},
  dailyGame:{backgroundColor:"#FFF9F7",borderRadius:22,borderWidth:1,borderColor:"#E6C9C9",padding:22,marginBottom:20,shadowColor:"#641D32",shadowOpacity:0.06,shadowRadius:14,shadowOffset:{width:0,height:5}},
  gameTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  gameKicker:{fontSize:8,letterSpacing:2,color:C.rose,fontWeight:"800",marginBottom:8},
  gameTitle:{fontSize:28,color:C.wine,fontFamily:"Georgia",fontStyle:"italic"},
  gameCrown:{fontSize:30,color:C.rose},
  gameCopy:{fontSize:12,lineHeight:20,color:C.muted,marginTop:10,marginBottom:18},
  gameProgress:{flexDirection:"row",justifyContent:"space-between",marginBottom:8},
  gameProgressText:{fontSize:8,letterSpacing:1,color:C.wine,fontWeight:"800"},
  gameBar:{height:7,backgroundColor:"#F0DEDC",borderRadius:9,overflow:"hidden",marginBottom:14},
  gameBarFill:{height:7,width:"8%",backgroundColor:C.rose,borderRadius:9},
  gameTask:{flexDirection:"row",alignItems:"center",backgroundColor:C.white,borderRadius:14,padding:13,marginBottom:8,borderWidth:1,borderColor:C.line,gap:11},
  gameTaskIcon:{fontSize:20,color:C.rose,width:25,textAlign:"center"},
  gameTaskTitle:{fontSize:13,color:C.wine,fontWeight:"700",marginBottom:3},
  gameTaskCopy:{fontSize:10,lineHeight:16,color:C.muted},
  gameTaskDone:{borderColor:C.rose,backgroundColor:"#FFF4F2"},
  reminderPanel:{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:16,padding:16,marginBottom:14},
  reminderControls:{flexDirection:"row",alignItems:"center",flexWrap:"wrap",gap:9,marginTop:12},
  reminderInput:{minWidth:95,borderWidth:1,borderColor:C.line,borderRadius:12,paddingVertical:10,paddingHorizontal:12,color:C.wine,backgroundColor:C.cream,fontSize:13},
  reminderButton:{backgroundColor:C.wine,borderRadius:18,paddingVertical:11,paddingHorizontal:14},
  reminderButtonText:{color:C.white,fontSize:10,fontWeight:"800"},
  reminderStatus:{fontSize:10,lineHeight:16,color:C.wine,marginTop:10},
  reminderFine:{fontSize:9,lineHeight:15,color:C.muted,marginTop:10},
  gameLock:{fontSize:15},
  gameReward:{backgroundColor:"#F5E8E5",borderRadius:13,padding:13,marginTop:6,marginBottom:13},
  gameRewardTitle:{fontSize:13,color:C.wine,fontFamily:"Georgia",marginBottom:4},
  gameRewardCopy:{fontSize:10,lineHeight:16,color:C.muted},
  gameButton:{backgroundColor:C.wine,borderRadius:22,paddingVertical:13,paddingHorizontal:16,alignItems:"center"},
  gameButtonText:{fontSize:11,color:C.white,fontWeight:"800"},
  gameFine:{fontSize:9,lineHeight:14,color:C.muted,textAlign:"center",marginTop:10},
  header:{backgroundColor:C.cream,paddingHorizontal:24,paddingVertical:18,borderBottomWidth:1,borderBottomColor:C.line,flexDirection:"row",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:14},
  headerMobile:{paddingHorizontal:16,paddingVertical:13,alignItems:"stretch",gap:10},
  headerMobileTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10},
  mobileNavScroll:{width:"100%",flexGrow:0},
  mobileNavContent:{paddingRight:12},
  logo:{fontSize:27,color:C.wine,fontFamily:"Georgia",fontStyle:"italic"},
  logoTag:{fontSize:8,color:C.muted,letterSpacing:2,marginTop:3},
  nav:{flexDirection:"row",alignItems:"center",flexWrap:"wrap",gap:4},
  navButton:{paddingVertical:9,paddingHorizontal:10},
  navText:{fontSize:11,color:C.muted},
  navTextActive:{color:C.wine,fontWeight:"700"},
  headerCta:{backgroundColor:C.wine,borderRadius:22,paddingVertical:11,paddingHorizontal:15},
  headerCtaText:{fontSize:11,color:C.white,fontWeight:"700"},
  webScroll:{flex:1,minHeight:0,width:"100%"},
  webContent:{paddingBottom:0},
  hero:{maxWidth:1120,width:"100%",alignSelf:"center",paddingHorizontal:26,paddingVertical:54,flexDirection:"row",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:30},
  heroMobile:{paddingHorizontal:20,paddingVertical:32,flexDirection:"column",alignItems:"stretch",gap:26},
  heroCopy:{flex:1,minWidth:260,maxWidth:560},
  heroCopyMobile:{minWidth:0,width:"100%",maxWidth:"100%"},
  kicker:{fontSize:9,letterSpacing:2.4,color:C.rose,fontWeight:"700",marginBottom:17},
  heroTitle:{fontSize:48,lineHeight:56,color:C.wine,fontFamily:"Georgia",marginBottom:17},
  heroTitleMobile:{fontSize:38,lineHeight:44},
  heroBody:{fontSize:15,lineHeight:25,color:C.muted,maxWidth:480,marginBottom:22},
  heroActions:{flexDirection:"row",alignItems:"center",flexWrap:"wrap",gap:10},
  primaryButton:{backgroundColor:C.wine,borderRadius:24,paddingVertical:14,paddingHorizontal:19,alignSelf:"flex-start"},
  primaryButtonText:{fontSize:12,color:C.white,fontWeight:"700"},
  secondaryButton:{borderWidth:1,borderColor:C.wine,borderRadius:24,paddingVertical:13,paddingHorizontal:17},
  secondaryButtonText:{fontSize:12,color:C.wine,fontWeight:"700"},
  heroFoot:{fontSize:8,letterSpacing:2,color:C.rose,marginTop:24,fontWeight:"700"},
  heroArt:{width:300,height:300,maxWidth:"100%",backgroundColor:C.blush,borderRadius:150,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"#D8B9B8"},
  heroArtMobile:{width:240,height:240,alignSelf:"center"},
  artOrbMobile:{width:190,height:190,borderRadius:95},
  artOrb:{width:240,height:240,borderRadius:120,backgroundColor:C.wine,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"#D7AEB3"},
  artSpark:{fontSize:32,color:"#E9C8C9",marginBottom:9},
  artWord:{fontSize:9,letterSpacing:3,color:"#E9C8C9"},
  artScript:{fontSize:30,lineHeight:36,color:C.cream,fontFamily:"Georgia",fontStyle:"italic",textAlign:"center",marginTop:12},
  artCaption:{position:"absolute",bottom:17,backgroundColor:C.cream,paddingVertical:8,paddingHorizontal:13,borderRadius:20},
  artCaptionText:{fontSize:7,letterSpacing:1.5,color:C.wine,fontWeight:"700"},
  introBand:{backgroundColor:C.deep,paddingVertical:25,paddingHorizontal:20,alignItems:"center"},
  introBandText:{fontSize:10,letterSpacing:2.5,color:"#E9C8C9",fontWeight:"700",textAlign:"center"},
  introBandSub:{fontSize:12,color:C.cream,marginTop:7,textAlign:"center"},
  section:{maxWidth:1120,width:"100%",alignSelf:"center",paddingHorizontal:26,paddingVertical:52},
  sectionMobile:{paddingHorizontal:20,paddingVertical:34},
  sectionKicker:{fontSize:9,letterSpacing:2.5,color:C.rose,fontWeight:"700",marginBottom:12},
  sectionTitle:{fontSize:36,lineHeight:43,color:C.wine,fontFamily:"Georgia",marginBottom:12},
  sectionTitleMobile:{fontSize:30,lineHeight:36},
  sectionLead:{fontSize:14,lineHeight:23,color:C.muted,maxWidth:650,marginBottom:25},
  cardGrid:{flexDirection:"row",flexWrap:"wrap",gap:14},
  topicCard:{flexGrow:1,flexBasis:260,minWidth:220,backgroundColor:C.white,borderRadius:18,borderWidth:1,borderColor:C.line,padding:22,minHeight:190},
  topicNumber:{fontSize:9,letterSpacing:1.8,color:C.rose,fontWeight:"700",marginBottom:15},
  topicTitle:{fontSize:22,lineHeight:28,color:C.wine,fontFamily:"Georgia",marginBottom:9},
  topicCopy:{fontSize:12,lineHeight:20,color:C.muted,marginBottom:16},
  textLink:{fontSize:11,color:C.burgundy,fontWeight:"700"},
  featureBand:{backgroundColor:C.wine,paddingHorizontal:26,paddingVertical:40,flexDirection:"row",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:24},
  featureBandMobile:{paddingHorizontal:20,paddingVertical:32,flexDirection:"column",alignItems:"flex-start"},
  featureText:{flex:1,minWidth:240,maxWidth:700},
  featureTitle:{fontSize:32,lineHeight:39,color:C.cream,fontFamily:"Georgia",marginBottom:12},
  featureCopy:{fontSize:13,lineHeight:22,color:"#F0DFDE",maxWidth:620,marginBottom:20},
  lightButtonWeb:{backgroundColor:C.blush,borderRadius:22,paddingVertical:13,paddingHorizontal:17,alignSelf:"flex-start"},
  lightButtonWebText:{fontSize:11,color:C.deep,fontWeight:"700"},
  featureSeal:{width:150,height:150,borderRadius:75,borderWidth:1,borderColor:"#D8AEB3",alignItems:"center",justifyContent:"center",marginHorizontal:22},
  sealStar:{fontSize:28,color:"#E9C8C9"},
  sealText:{fontSize:12,lineHeight:17,letterSpacing:2,color:C.cream,textAlign:"center",fontWeight:"700"},
  appTease:{backgroundColor:C.pale,paddingVertical:45,paddingHorizontal:26,alignItems:"center"},
  appTeaseMobile:{paddingHorizontal:20,paddingVertical:34},
  appTitle:{fontSize:32,color:C.wine,fontFamily:"Georgia",textAlign:"center",marginBottom:10},
  appCopy:{fontSize:13,lineHeight:22,color:C.muted,maxWidth:600,textAlign:"center"},
  comingSoon:{fontSize:9,letterSpacing:2,color:C.rose,fontWeight:"800",marginTop:20},
  footer:{backgroundColor:C.deep,paddingHorizontal:26,paddingVertical:34,gap:12},
  footerLogo:{fontSize:25,color:C.cream,fontFamily:"Georgia",fontStyle:"italic"},
  footerLine:{fontSize:8,letterSpacing:2,color:"#D9B9B8",marginTop:4},
  footerCopy:{fontSize:12,lineHeight:19,color:"#EBDADD",maxWidth:600},
  footerFine:{fontSize:9,lineHeight:15,color:"#C8AEB2",maxWidth:720},
  guidePanel:{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:18,padding:22,marginBottom:18},
  guidePanelMobile:{padding:16},
  guideHeading:{fontSize:9,letterSpacing:2,color:C.rose,fontWeight:"800",marginBottom:12},
  guideRow:{flexDirection:"row",gap:15,paddingVertical:17,borderBottomWidth:1,borderBottomColor:C.line},
  guideNumber:{fontSize:17,color:C.rose,fontFamily:"Georgia",width:34},
  guideTitle:{fontSize:18,color:C.wine,fontFamily:"Georgia",marginBottom:5},
  guideCopy:{fontSize:12,lineHeight:20,color:C.muted,flex:1},
  notePanel:{backgroundColor:C.pale,borderRadius:16,padding:20,marginTop:12},
  noteTitle:{fontSize:17,color:C.wine,fontFamily:"Georgia",marginBottom:8},
  noteCopy:{fontSize:12,lineHeight:20,color:C.muted},
  smallHeading:{fontSize:9,letterSpacing:2,color:C.rose,fontWeight:"800",marginTop:28,marginBottom:13},
  tagWrap:{flexDirection:"row",flexWrap:"wrap",gap:8},
  tag:{fontSize:11,color:C.wine,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:18,paddingVertical:9,paddingHorizontal:13},
  uploadBox:{borderWidth:1,borderStyle:"dashed",borderColor:C.rose,borderRadius:14,padding:20,marginBottom:16,backgroundColor:C.pale},
  uploadTitle:{fontSize:16,color:C.wine,fontFamily:"Georgia",marginBottom:7},
  photoReady:{fontSize:11,color:"#276749",fontWeight:"700",marginBottom:14},
  photoPreview:{width:"100%",height:190,backgroundColor:C.pale,borderRadius:14,marginBottom:10},
  errorText:{fontSize:12,color:"#9B2C2C",marginTop:12},
  selectedTag:{backgroundColor:C.wine,borderColor:C.wine},
  tagText:{fontSize:11,color:C.wine},
  selectedTagText:{color:C.white,fontWeight:"700"},
  productGuideRow:{flexDirection:"row",alignItems:"center",gap:14,paddingVertical:18,borderBottomWidth:1,borderBottomColor:C.line},
  productPick:{paddingVertical:16,borderBottomWidth:1,borderBottomColor:C.line},
  priceHint:{fontSize:8,letterSpacing:1,color:C.rose,fontWeight:"800"},
  cardStatus:{fontSize:8,letterSpacing:1.3,color:C.rose,fontWeight:"800",marginTop:8},
  aboutCard:{backgroundColor:C.deep,borderRadius:20,padding:25,marginTop:10},
  aboutQuote:{fontSize:28,lineHeight:36,color:C.cream,fontFamily:"Georgia",fontStyle:"italic",marginBottom:18},
  aboutCopy:{fontSize:13,lineHeight:22,color:"#EBDADD"}
});