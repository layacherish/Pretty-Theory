import React, { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import * as Speech from "expo-speech";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import PrettyTheoryHub from "./PrettyTheoryHub";
import {
  SafeAreaView, View, Text, ScrollView, Pressable, TextInput, Image,
  StyleSheet, StatusBar, Platform, useWindowDimensions
} from "react-native";

const C = {
  wine: "#641D32", deep: "#451321", burgundy: "#7D2944",
  cream: "#FAF6F1", blush: "#EAD9D7", pale: "#F3E8E4",
  rose: "#B97882", ink: "#321B21", muted: "#806D70",
  white: "#FFFFFF", line: "#E8D9D5", gold: "#C6A16B"
};

const categories = ["Skin care", "Makeup", "Lashes", "Brows", "Body", "Nails"];
const guides = [
  { title: "Build a simple skincare routine", category: "Skin care", detail: "A beginner-friendly AM and PM routine." },
  { title: "Understanding your skin barrier", category: "Skin care", detail: "What it does and how to care for it." },
  { title: "Foundation undertones 101", category: "Makeup", detail: "Learn warm, cool, and neutral undertones." },
  { title: "Everyday mascara guide", category: "Makeup", detail: "Find a finish that suits your lash goals." },
  { title: "Under-eye bags, shadows & concealer for every skin tone", category: "Makeup", detail: "A free inclusive guide to puffiness, hollowness, dark circles, folds, corrector shades, and lighter application techniques." },
  { title: "Lash care basics", category: "Lashes", detail: "Gentle habits for healthy-looking lashes." },
  { title: "Brow mapping basics", category: "Brows", detail: "A guide to shaping and balancing brows." },
  { title: "Body care layering", category: "Body", detail: "Make the most of your shower routine." },
  { title: "Nail care at home", category: "Nails", detail: "Easy ways to care for natural nails." }
];
const learningVideos = [
  { id:"aad-sunscreen", youtubeId:"9pg-OybGGCc", category:"Skin care", level:"Beginner", title:"How to apply sunscreen: dermatologist tips", creator:"American Academy of Dermatology", credibility:"Dermatology organization", note:"Learn how much to apply, where to apply it, and when to reapply. Sunscreen is one part of sun protection." },
  { id:"skin-barrier", youtubeId:"QoyCh2mXKX0", category:"Skin concerns", level:"Beginner", title:"Skin barrier damage explained + how to care for it", creator:"Dr. Aleksandra Brown, DO, FAAD", credibility:"Board-certified dermatologist", note:"Understand what the skin barrier does and why over-exfoliating or layering too many actives can irritate skin.", disclosure:"Creator may use affiliate links." },
  { id:"acne-routine", youtubeId:"sRsgmeHc4rk", category:"Skin concerns", level:"Beginner", title:"An affordable routine for acne-prone skin", creator:"Dr. Aleksandra Brown, DO, FAAD", credibility:"Board-certified dermatologist", note:"A dermatologist walks through cleanser, moisturizer, sunscreen, and common acne-treatment options.", disclosure:"Creator may use affiliate links; product mentions are not endorsements by Pretty Theory." },
  { id:"makeup-beginner", youtubeId:"imgklZ01gKk", category:"Makeup", level:"Beginner", title:"Beginner makeup step by step", creator:"Christen Dominique", credibility:"Verified professional beauty educator", note:"Follow a full everyday makeup look, from skin prep and base to brows, eyes, cheeks, and lips." },
  { id:"foundation-technique", youtubeId:"5gT3x4cdbJY", category:"Makeup", level:"Beginner–intermediate", title:"How to apply foundation like a pro", creator:"Wayne Goss", credibility:"Professional makeup artist", note:"See a professional demonstrate foundation application and blending technique." }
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

function WebTextInput(props) {
  if (Platform.OS !== "web") return <TextInput {...props} />;
  const { value, onChangeText, placeholder, multiline, secureTextEntry, keyboardType, style, ...rest } = props;
  const isEmail = keyboardType === "email-address";
  const shared = {
    value: value == null ? "" : value,
    onChange: e => onChangeText && onChangeText(e.currentTarget.value),
    placeholder,
    autoCapitalize: rest.autoCapitalize || "sentences",
    autoCorrect: rest.autoCorrect,
    disabled: rest.editable === false,
    spellCheck: isEmail || secureTextEntry ? false : undefined,
    enterKeyHint: multiline ? "enter" : "done",
    style: { boxSizing:"border-box", display:"block", width:"100%", minWidth:0, minHeight:46, fontFamily:"Arial,sans-serif", fontSize:16, lineHeight:"20px", color:C.ink, backgroundColor:C.white, border:"1px solid "+C.line, borderRadius:13, padding:"13px 15px", marginBottom:15, outline:"none", pointerEvents:"auto", userSelect:"text", WebkitUserSelect:"text", WebkitAppearance:"none", WebkitTapHighlightColor:"transparent", touchAction:"manipulation", position:"relative", zIndex:1, ...style },
    ...Object.fromEntries(Object.entries(rest).filter(([k]) => !["editable","textContentType","onSubmitEditing"].includes(k)))
  };
  if (multiline) return React.createElement("textarea",{...shared,rows:4,style:{...shared.style,minHeight:112,resize:"vertical"}});
  return React.createElement("input",{...shared,type:secureTextEntry?"password":isEmail?"email":"text",inputMode:isEmail?"email":undefined,autoComplete:secureTextEntry?"current-password":isEmail?"email":"off"});
}

export default function App() {
  const { width: viewportWidth } = useWindowDimensions();
  const isNarrowScreen = viewportWidth < 760;
  const supabase = useMemo(() => createClient("https://qizsepqhxtymojevilyf.supabase.co","sb_publishable_RJsxeihkWxOkDmaxS7vHng_GGAf9Pil"), []);
  const authRedirectUrl = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "https://prettytheory.me";
  const [accountEmail,setAccountEmail] = useState("");
  const [accountPassword,setAccountPassword] = useState("");
  const [accountMode,setAccountMode] = useState("signup");
  const [accountBusy,setAccountBusy] = useState(false);
  const [accountNotice,setAccountNotice] = useState("");
  const [accountCanResend,setAccountCanResend] = useState(false);
  const [accountError,setAccountError] = useState("");
  const [signupBirthday,setSignupBirthday] = useState("");
  const [signupStep,setSignupStep] = useState("birthday");
  const [notificationPrefsLoaded,setNotificationPrefsLoaded] = useState(false);
  const [onboardingPrefs,setOnboardingPrefs] = useState({skinInterests:[],makeupExperience:"Beginner",favoriteStyle:"Natural everyday",budget:"Under $25",favoriteArtists:"",city:"",state:"",country:"United States"});
  const [onboardingStep,setOnboardingStep] = useState("preferences");
  const [onboardingNotice,setOnboardingNotice] = useState("");
  const [membershipNotice,setMembershipNotice] = useState("");
  const [welcomeNotice,setWelcomeNotice] = useState("");
  const [notificationPrefs,setNotificationPrefs] = useState({community:true,mimi:true,skinRituals:true,membership:true});
  const [authUser,setAuthUser] = useState(null);
  const [tab, setTab] = useState("Home");
  const isVelvetMemberPreview = Platform.OS === "web" && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("velvet-preview") === "member";
  const [webPage, setWebPage] = useState(() => isVelvetMemberPreview ? "Community" : "Home");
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
  const [makeupFinishPref,setMakeupFinishPref] = useState("Not sure");
  const [makeupCoveragePref,setMakeupCoveragePref] = useState("Not sure");
  useEffect(()=>{const p=authUser?.user_metadata?.pretty_theory_memory?.skinProfile;if(!p)return;setWebSkinMidday(p.midday||"Not sure");setWebSkinAfterWash(p.afterWash||"Not sure");setWebSkinPores(p.pores||"Not sure");setWebSkinType(p.selfDescribedType||"Not sure yet");setWebSkinConcerns(Array.isArray(p.concerns)?p.concerns:[]);setWebSkinBudget(p.budget||"Under $25");setMakeupFinishPref(p.makeupFinish||"Not sure");setMakeupCoveragePref(p.makeupCoverage||"Not sure");},[authUser?.id]);
  const [complexionDepth, setComplexionDepth] = useState("Medium");
  const [faceShape, setFaceShape] = useState("Not sure");
  const [eyeShape, setEyeShape] = useState("Not sure");
  const [makeupGoal, setMakeupGoal] = useState("Everyday natural");
  const [lipShape, setLipShape] = useState("Not sure");
  const [eventType, setEventType] = useState("EDC / festival");
  const [artistName, setArtistName] = useState("");
  const [eventLocation, setEventLocation] = useState({country:"United States",state:"",city:"",postalCode:"",timeZone:(typeof Intl!=="undefined"&&Intl.DateTimeFormat().resolvedOptions().timeZone)||"America/Los_Angeles",radius:"50 miles"});
  const [followedEventEditions, setFollowedEventEditions] = useState([]);
  const [eventNotificationEnabled, setEventNotificationEnabled] = useState(true);
  const [eventPreferencesLoaded, setEventPreferencesLoaded] = useState(false);
  const [eventPreferencesNotice, setEventPreferencesNotice] = useState("");
  const [glowDone, setGlowDone] = useState([]);
  const [reminderTime, setReminderTime] = useState("20:00");
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [reminderMessage, setReminderMessage] = useState("");
  const [skinBuddyStep, setSkinBuddyStep] = useState(0);
  const [makeupBuddyStep, setMakeupBuddyStep] = useState(0);
  const [mimiCategory, setMimiCategory] = useState("Skin care");
  const [mimiStep, setMimiStep] = useState(0);
  const [tutorialFilter, setTutorialFilter] = useState("All");
  const [savedTutorials, setSavedTutorials] = useState([]);
  const [watchedTutorials, setWatchedTutorials] = useState([]);
  const [tutorialsLoaded, setTutorialsLoaded] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem("prettyTheoryLearningProgress").then(raw => {
      if (raw) {
        const data = JSON.parse(raw);
        setSavedTutorials(Array.isArray(data.saved) ? data.saved : []);
        setWatchedTutorials(Array.isArray(data.watched) ? data.watched : []);
      }
    }).catch(() => {}).finally(() => setTutorialsLoaded(true));
  }, []);
  useEffect(() => {
    if (tutorialsLoaded) AsyncStorage.setItem("prettyTheoryLearningProgress", JSON.stringify({saved:savedTutorials,watched:watchedTutorials})).catch(() => {});
  }, [tutorialsLoaded, savedTutorials, watchedTutorials]);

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
  const [communityPosts, setCommunityPosts] = useState([]);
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
  const [communityBusy, setCommunityBusy] = useState(false);
  const [communityProfile, setCommunityProfile] = useState(null);
  const [communitySearch, setCommunitySearch] = useState("");
  const [communitySearchResults, setCommunitySearchResults] = useState([]);
  const [selectedCommunityProfile, setSelectedCommunityProfile] = useState(null);
  const [communityComments, setCommunityComments] = useState({});
  const [communityCommentDrafts, setCommunityCommentDrafts] = useState({});
  const [communityLikedIds, setCommunityLikedIds] = useState([]);
  const [communityFollowIds, setCommunityFollowIds] = useState([]);
  const [communityFollowerCount, setCommunityFollowerCount] = useState(0);
  const [communityFollowingCount, setCommunityFollowingCount] = useState(0);
  const [communityPendingCount, setCommunityPendingCount] = useState(0);
  const [communityEditMode,setCommunityEditMode] = useState(false);
  const [loungeBanner,setLoungeBanner] = useState("Bow ♡");
  const [loungeFrame,setLoungeFrame] = useState("Gold sparkle");
  const [loungeNameplate,setLoungeNameplate] = useState("Velvet Lounge");
  const [loungProfileTab,setLoungeProfileTab] = useState("Posts");


  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({data}) => { if(mounted) { const user=data.session?.user||null; setAuthUser(user); if(user?.user_metadata?.onboarding_complete===false) setWebPage("Onboarding"); } }).catch(() => {});
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,session) => { const user=session?.user||null; setAuthUser(user); if(user?.user_metadata?.onboarding_complete===false) setWebPage("Onboarding"); });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, [supabase]);


  useEffect(() => {
    let active = true;
    const loadLounge = async () => {
      if (!authUser) {
        setCommunityPosts([]); setCommunityProfile(null); setCommunityLikedIds([]);
        setCommunityFollowIds([]); setCommunityComments({}); setCommunityPendingCount(0);
        return;
      }
      setCommunityBusy(true);
      try {
        let {data:profile,error:profileError}=await supabase.from("profiles").select("*").eq("id",authUser.id).maybeSingle();
        if (profileError) throw profileError;
        if (!profile) {
          const base=(authUser.email||"beautybestie").split("@")[0].toLowerCase().replace(/[^a-z0-9._]/g,"").slice(0,18)||"beautybestie";
          const {data:created,error:createError}=await supabase.from("profiles").insert({id:authUser.id,username:base+"_"+authUser.id.slice(0,4),display_name:"Beauty Bestie",bio:"Beauty lover · sharing looks, routines & little discoveries ♡"}).select("*").single();
          if (createError) throw createError;
          profile=created;
        }
        if (!active) return;
        setCommunityProfile(profile);
        setCommunityHandle(profile.username||"beautybestie");
        setCommunityDisplayName(profile.display_name||"Beauty Bestie");
        setCommunityBio(profile.bio||"");
        const [{data:posts,error:postsError},{data:likes,error:likesError},{data:follows,error:followsError},{data:blocks,error:blocksError},{data:comments,error:commentsError}] = await Promise.all([
          supabase.from("posts").select("id,author_id,category,caption,media_path,media_type,display_anonymous,moderation_status,created_at,profiles!posts_author_id_fkey(id,username,display_name,avatar_path,role)").order("created_at",{ascending:false}).limit(80),
          supabase.from("likes").select("post_id,user_id"),
          supabase.from("follows").select("follower_id,following_id"),
          supabase.from("blocks").select("blocker_id,blocked_id"),
          supabase.from("comments").select("id,post_id,author_id,content,moderation_status,created_at,profiles!comments_author_id_fkey(id,username,display_name)").order("created_at",{ascending:true}).limit(250)
        ]);
        if (postsError) throw postsError;
        if (likesError) throw likesError;
        if (followsError) throw followsError;
        if (blocksError) throw blocksError;
        if (commentsError) throw commentsError;
        const hiddenIds=(blocks||[]).filter(b=>b.blocker_id===authUser.id).map(b=>b.blocked_id);
        const visiblePosts=(posts||[]).filter(p=>!hiddenIds.includes(p.author_id));
        const mapped=await Promise.all(visiblePosts.map(async p=>{
          let media=null;
          if (p.media_path) {
            const {data:signed}=await supabase.storage.from("community-media").createSignedUrl(p.media_path,3600);
            if (signed?.signedUrl) media={uri:signed.signedUrl,type:p.media_type||"image"};
          }
          return {...p,identity:p.display_anonymous?"Anonymous":"Public profile",author:p.profiles||null,media,likes:(likes||[]).filter(l=>l.post_id===p.id).length,liked:(likes||[]).some(l=>l.post_id===p.id&&l.user_id===authUser.id)};
        }));
        if (!active) return;
        setCommunityPosts(mapped);
        setCommunityLikedIds((likes||[]).filter(l=>l.user_id===authUser.id).map(l=>l.post_id));
        setCommunityFollowIds((follows||[]).filter(f=>f.follower_id===authUser.id).map(f=>f.following_id));
        setCommunityFollowerCount((follows||[]).filter(f=>f.following_id===authUser.id).length);
        setCommunityFollowingCount((follows||[]).filter(f=>f.follower_id===authUser.id).length);
        setCommunityPendingCount((posts||[]).filter(p=>p.author_id===authUser.id&&p.moderation_status==="pending").length);
        const commentMap={};
        (comments||[]).forEach(cm=>{
          if (cm.moderation_status==="approved"||cm.author_id===authUser.id) {
            if(!commentMap[cm.post_id]) commentMap[cm.post_id]=[];
            commentMap[cm.post_id].push(cm);
          }
        });
        setCommunityComments(commentMap);
        setBlockedCreators(hiddenIds);
      } catch (error) {
        if (active) setCommunityNotice(error?.message||"The Lounge couldn't load right now. Please try again.");
      } finally { if(active) setCommunityBusy(false); }
    };
    loadLounge();
    return () => { active=false; };
  }, [authUser,supabase]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem("pretty-theory-notification-preferences").then(raw=>{if(active&&raw){const saved=JSON.parse(raw);setNotificationPrefs(current=>({...current,...saved}));}}).catch(()=>{}).finally(()=>{if(active)setNotificationPrefsLoaded(true);});
    return () => { active=false; };
  }, []);
  useEffect(() => {
    if(notificationPrefsLoaded&&authUser?.id) AsyncStorage.setItem("pretty-theory-notification-preferences",JSON.stringify(notificationPrefs)).catch(()=>{});
  },[notificationPrefs,notificationPrefsLoaded,authUser?.id]);
  useEffect(() => {
    const saved=authUser?.user_metadata?.beauty_preferences;
    if(saved&&typeof saved==="object") setOnboardingPrefs(current=>({...current,...saved}));
  },[authUser?.id]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem("pretty-theory-event-preferences").then(raw => {
      if (!active || !raw) return;
      const saved = JSON.parse(raw);
      if (saved.location) setEventLocation(current => ({...current,...saved.location}));
      if (Array.isArray(saved.followed)) setFollowedEventEditions(saved.followed);
      if (typeof saved.notifications === "boolean") setEventNotificationEnabled(saved.notifications);
    }).catch(() => {}).finally(() => { if(active) setEventPreferencesLoaded(true); });
    return () => { active = false; };
  }, []);

  const saveEventPreferences = async () => {
    try {
      await AsyncStorage.setItem("pretty-theory-event-preferences", JSON.stringify({
        location:eventLocation, followed:followedEventEditions, notifications:eventNotificationEnabled
      }));
      setEventPreferencesNotice("Your event preferences are saved on this device. ♡");
    } catch (error) {
      setEventPreferencesNotice("We couldn't save those preferences right now. Please try again.");
    }
  };

  const toggleEventEdition = (name) => {
    setFollowedEventEditions(current => current.includes(name) ? current.filter(item => item !== name) : [...current,name]);
    setEventPreferencesNotice("");
  };

  const submitAccount = async () => {
    setAccountError(""); setAccountNotice(""); setAccountCanResend(false);
    const email = accountEmail.trim().toLowerCase();
    if (!email || !accountPassword) { setAccountError("Please enter your email and password."); return; }
    if (accountMode === "signup") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(signupBirthday)) { setAccountError("Please enter your birthday in YYYY-MM-DD format."); return; }
      const dob=new Date(signupBirthday+"T00:00:00");
      if (Number.isNaN(dob.getTime()) || dob.toISOString().slice(0,10)!==signupBirthday) { setAccountError("Please enter a valid birthday."); return; }
      const now=new Date(); let age=now.getFullYear()-dob.getFullYear(); const beforeBirthday=now.getMonth()<dob.getMonth()||(now.getMonth()===dob.getMonth()&&now.getDate()<dob.getDate()); if(beforeBirthday) age--;
      if(age<13) { setAccountError("Pretty Theory accounts are available for ages 13 and up."); return; }
      if(age>120 || dob>now) { setAccountError("Please check the birthday you entered."); return; }
      if (accountPassword.length < 6) { setAccountError("Please use a password with at least 6 characters."); return; }
    }
    setAccountBusy(true);
    try {
      if (accountMode === "signup") {
        const {data,error} = await supabase.auth.signUp({email,password:accountPassword,options:{emailRedirectTo:authRedirectUrl,data:{birthday:signupBirthday,onboarding_complete:false}}});
        if (error) throw error;
        setAccountCanResend(!data.session);
        if(data.session){setAccountNotice("");setOnboardingStep("preferences");setWebPage("Onboarding");}
        else setAccountNotice("Your account was created. Check your email to verify it, then log in to finish setting up your beauty space. ♡");
      } else {
        const {error} = await supabase.auth.signInWithPassword({email,password:accountPassword});
        if (error) throw error;
        setAccountNotice("You are logged in. Welcome back! ♡");
        setWebPage("Home");
      }
      setAccountPassword("");
    } catch (error) { setAccountError(error?.message || "We couldn't complete that. Please try again."); }
    finally { setAccountBusy(false); }
  };
  const continueFromBirthday = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(signupBirthday)) { setAccountError("Please enter your birthday in YYYY-MM-DD format."); return; }
    const dob=new Date(signupBirthday+"T00:00:00");
    if(Number.isNaN(dob.getTime())||dob.toISOString().slice(0,10)!==signupBirthday){setAccountError("Please enter a valid birthday.");return;}
    const now=new Date();let age=now.getFullYear()-dob.getFullYear();const beforeBirthday=now.getMonth()<dob.getMonth()||(now.getMonth()===dob.getMonth()&&now.getDate()<dob.getDate());if(beforeBirthday)age--;
    if(age<13){setAccountError("Pretty Theory accounts are available for ages 13 and up.");return;}
    if(age>120||dob>now){setAccountError("Please check the birthday you entered.");return;}
    setAccountError("");setSignupStep("account");
  };
  const saveOnboardingPreferences = async () => {
    setOnboardingNotice("");
    try {
      const {error}=await supabase.auth.updateUser({data:{beauty_preferences:onboardingPrefs}});
      if(error) throw error;
      setOnboardingStep("membership");
    } catch(error) { setOnboardingNotice(error?.message||"We could not save your preferences. Please try again."); }
  };
  const finishFreeOnboarding = async () => {
    setOnboardingNotice("");
    try {
      const {error}=await supabase.auth.updateUser({data:{onboarding_complete:true,membership_selection:"free"}});
      if(error) throw error;
      setWebPage("Home");
      setWelcomeNotice("Welcome to Pretty Theory! Mimi is so happy you are here. Your beauty space is ready. ♡");
    } catch(error) { setOnboardingNotice(error?.message||"We could not finish setting up your account. Please try again."); }
  };
  const startMembershipCheckout = async (plan) => {
    setMembershipNotice("");
    if(!authUser){setWebPage("Account");return;}
    if(typeof window==="undefined" || !["prettytheory.me","www.prettytheory.me"].includes(window.location.hostname)){
      setMembershipNotice("You can review the membership here, but secure checkout is only enabled on prettytheory.me. This preview will not charge you.");
      return;
    }
    try {
      const {error:profileError}=await supabase.auth.updateUser({data:{onboarding_complete:true,selected_membership_plan:plan}});
      if(profileError) throw profileError;
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token) throw new Error("Please sign in again before joining.");
      const response=await fetch("https://pretty-theory-web-production.up.railway.app/api/stripe/create-checkout",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({plan,promoCode:plan==="vip"?"PRETTYVIP":""})});
      const data=await response.json();
      if(!response.ok||!data.url) throw new Error(data.error||"Checkout could not start. Please try again.");
      window.location.assign(data.url);
    } catch(error) { setMembershipNotice(error?.message||"Checkout is temporarily unavailable. Please try again."); }
  };
  const updateNotificationPref = (key,value) => setNotificationPrefs(current=>({...current,[key]:value}));
  const dismissWelcomeNotice = async () => {
    setWelcomeNotice("");
    if(authUser?.id) try { await AsyncStorage.setItem("pretty-theory-welcome-dismissed-"+authUser.id,"true"); } catch {}
  };

  const resendConfirmation = async () => {
    const email = accountEmail.trim().toLowerCase();
    if (!email) { setAccountError("Enter your email address first."); return; }
    setAccountBusy(true); setAccountError(""); setAccountNotice("");
    try {
      const {error} = await supabase.auth.resend({type:"signup",email,options:{emailRedirectTo:authRedirectUrl}});
      if (error) throw error;
      setAccountNotice("A new confirmation email was requested. Check your inbox and spam folder. ♡");
    } catch (error) {
      setAccountError(error?.message || "We couldn't resend the email. Please try again shortly.");
    } finally { setAccountBusy(false); }
  };
  const signOutAccount = async () => {
    const {error} = await supabase.auth.signOut();
    if (error) setAccountError(error.message); else { setAccountNotice("You are signed out."); setAuthUser(null); }
  };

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


  useEffect(() => {
    let active = true;
    if (!authUser) {
      setEmailPreferences({product_updates:false,skin_ritual_reminders:false,welcome_back_emails:false,reminder_time:"20:00"});
      setRitualQuizDone(false);
      return () => { active = false; };
    }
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
    } catch (_) {
      Speech.speak(message, {language:"en-US",rate:0.92,pitch:1.03,volume:0.95});
    }
  };
  const mimiLessons = {
    "Skin care":[["Wash your hands","Clean hands help keep dirt and germs away from your face."],["Cleanse gently","Wet your face, use a gentle cleanser with your fingertips, then rinse. No hard scrubbing."],["Moisturize","Smooth on a moisturizer that feels comfortable. You do not need a lot."],["Sunscreen in the morning","Use broad-spectrum SPF 30+ as the last skincare step. Reapply as the label says."]],
    "Makeup":[["Prep your skin","Start with comfortable, moisturized skin. In daytime, sunscreen goes before makeup."],["Add your base","Use a little foundation or skin tint. Blend outward; add more only where you want it."],["Concealer is optional","Tap a small amount where you want extra coverage. Blend the edges."],["Add color","Try blush, bronzer, mascara, and a lip product. Skip anything you don't want."]],
    "Lashes":[["Start clean","Remove old eye makeup gently. Keep tools clean and never share mascara."],["Curl before mascara","If you use a lash curler, use it on clean, dry lashes. Never tug."],["Apply mascara","Wipe off extra product and sweep from root to tip."]],
    "Brows":[["Brush them up","Use a clean spoolie to see your natural brow shape."],["Fill only where needed","Use light, short strokes that look like tiny hairs."],["Set if you like","A clear or tinted brow gel is optional."]],
    "Body":[["Keep your shower gentle","Use lukewarm water and a cleanser that doesn't leave skin feeling tight."],["Moisturize after","Apply body lotion after bathing while skin is slightly damp."],["Protect exposed skin","Use broad-spectrum SPF 30+ on exposed skin during the day."]],
    "Nails":[["Clean and dry","Remove old polish and wash your hands. Dry nails before polish."],["Shape gently","File in one direction and avoid cutting living cuticle tissue."],["Finish with care","Use hand cream or cuticle oil. Wear gloves for cleaning chores."]],
    "Fragrance":[["Start with a little","Try one spray first. You can always add more."],["Choose a spot","Apply to clean skin; avoid irritated or freshly shaved areas."],["Let it settle","Give the scent a moment to develop before layering another fragrance."]]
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
    <WebTextInput value={search} onChangeText={setSearch} placeholder="Search beauty guides..." placeholderTextColor={C.muted} style={s.search}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:18}}>{categories.map(c=><Pill key={c} label={c} active={category===c} onPress={()=>setCategory(c)}/>)}</ScrollView>
    {filteredGuides.length ? filteredGuides.map(g=><View key={g.title} style={s.guideCard}><Text style={s.guideCategory}>{g.category.toUpperCase()}</Text><Text style={s.guideTitle}>{g.title}</Text><Text style={s.actionDetail}>{g.detail}</Text><Pressable onPress={()=>toggleSaved(g.title)}><Text style={s.smallLink}>{saved.includes(g.title)?"♥ Saved":"♡ Save guide"}</Text></Pressable></View>) : <Text style={s.body}>No guides match that search yet. Try another topic.</Text>}
  </ScrollView>;

  const Products = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>THOUGHTFUL BEAUTY FINDS</Text><Text style={s.pageTitle}>Shop smarter.</Text><Text style={s.body}>A starter checklist of product types and what to look for. These are not paid placements or verified product endorsements.</Text>
    {products.map(p=><View key={p.name} style={s.productRow}><View style={s.productIcon}><Text style={{fontSize:24}}>✧</Text></View><View style={{flex:1}}><Text style={s.actionTitle}>{p.name}</Text><Text style={s.guideCategory}>{p.type.toUpperCase()} · {p.price}</Text><Text style={s.actionDetail}>{p.note}</Text></View><Pressable onPress={()=>toggleSaved(p.name)}><Text style={s.heart}>{saved.includes(p.name)?"♥":"♡"}</Text></Pressable></View>)}
    <View style={s.affiliateNote}><Text style={s.affiliateTitle}>A note about product links</Text><Text style={s.infoText}>Pretty Theory may earn a commission when you shop through qualifying affiliate links. We will label those links clearly. These starter listings are educational examples only; no affiliate links or paid endorsements are active yet.</Text></View>
    <View style={s.adSlot}><Text style={s.adLabel}>SPONSORED</Text><Text style={s.adTitle}>Beauty partner spotlight</Text><Text style={s.adCopy}>A clearly labeled space for a future brand or retailer partnership.</Text></View>
    <View style={s.infoBox}><Text style={s.infoText}>Check ingredient lists, prices, and availability with the retailer. Product suitability varies from person to person.</Text></View>
  </ScrollView>;

  const Makeup = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>MAKEUP STUDIO</Text><Text style={s.pageTitle}>Find your{"\n"}finish.</Text><Text style={s.body}>Learn your undertone before comparing foundation and concealer shades. Shade matching works best in natural daylight.</Text><Text style={s.question}>Which undertone sounds closest?</Text>{["Warm","Cool","Neutral","Not sure"].map(v=><Pill key={v} label={v} active={undertone===v} onPress={()=>setUndertone(v)}/>)}<View style={s.resultCard}><Text style={s.resultTitle}>Your selection</Text><Text style={s.resultValue}>{undertone}</Text><Text style={s.actionDetail}>{undertone==="Not sure"?"Compare how gold and silver jewelry look in daylight, and check the color of your skin at your jawline.":"Use this as a starting point when comparing shade descriptions; always test the shade on your jawline if possible."}</Text></View><View style={s.profileCard}><Text style={s.eyebrow}>FREE FOR EVERYONE · UNDER-EYE TUTORIAL</Text><Text style={s.resultTitle}>Under-eye bags, shadows & concealer</Text><Text style={s.actionDetail}>Puffiness, hollowness, folds, and dark circles need different approaches. Use a thin layer, match corrector to the color of the shadow and your complexion depth, and avoid heavy bright concealer directly on raised puffiness. Peach/salmon often suits lighter-to-medium complexions; deeper peach, orange, or terracotta may suit deeper complexions. Test in daylight and use only what feels comfortable.</Text></View><SectionTitle>Explore makeup</SectionTitle>{["Foundation shade matching","Concealer basics","Everyday makeup routine","Brush and tool guide"].map(v=><ActionCard key={v} icon="💄" title={v} detail="A simple guide in the beauty library." onPress={()=>{setCategory("Makeup");go("Library");}}/>)}</ScrollView>;

  const Premium = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>PRETTY THEORY MEMBERSHIP</Text><Text style={s.pageTitle}>A little more pretty.</Text><Text style={s.body}>A free beauty space with optional paid extras. You can browse the website without paying; paid plans are not activated until secure checkout and member accounts are connected.</Text><View style={s.premiumPaywall}><Text style={s.premiumBadge}>FREE · ALWAYS</Text><Text style={s.paywallPrice}>$0</Text><Text style={s.paywallSub}>Start exploring with no payment details.</Text>{["Starter skin questionnaire and basic routines","Selected makeup and skincare tutorials","A few event-inspired looks","Basic affordable product guides"].map(v=><View key={v} style={s.benefitRow}><Text style={s.benefitCheck}>✦</Text><Text style={s.benefitText}>{v}</Text></View>)}</View><View style={s.premiumPaywall}><Text style={s.premiumBadge}>PRETTY THEORY PLUS · PROPOSED</Text><Text style={s.paywallPrice}>$4.99<Text style={s.paywallMonth}> / month</Text></Text><Text style={s.paywallSub}>Proposed price only · checkout is not connected yet.</Text>{["Full step-by-step makeup look library","Complete skin ritual and mask guides","The Daily Glow Club: daily missions, glow points, badges, and streaks","Personalized event and artist-inspired beauty plans","Save unlimited looks, routines, and product lists","New seasonal tutorials and expanded beauty edits"].map(v=><View key={v} style={s.benefitRow}><Text style={s.benefitCheck}>✦</Text><Text style={s.benefitText}>{v}</Text></View>)}</View><View style={s.premiumPaywall}><Text style={s.premiumBadge}>PRETTY THEORY VIP · FUTURE IDEA</Text><Text style={s.paywallPrice}>$9.99<Text style={s.paywallMonth}> / month</Text></Text><Text style={s.paywallSub}>Possible higher tier after the core membership is working.</Text>{["Everything in Plus","Monthly event-ready lookbooks","Early access to new tutorials","Exclusive seasonal beauty edits"].map(v=><View key={v} style={s.benefitRow}><Text style={s.benefitCheck}>✦</Text><Text style={s.benefitText}>{v}</Text></View>)}</View><View style={s.notePanel}><Text style={s.noteTitle}>No surprise charges</Text><Text style={s.noteCopy}>These are membership ideas, not active subscriptions. Nobody can be charged from this page right now. Before launch, we need secure sign-in, checkout, subscription management, and a real owner/admin role so you can use every feature for free.</Text></View></ScrollView>;

  const Profile = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>YOUR SPACE</Text><Text style={s.pageTitle}>Your beauty{"\n"}profile.</Text><View style={s.profileCard}><Text style={{fontSize:38,color:C.rose}}>♡</Text><Text style={s.resultTitle}>Pretty Theory member</Text><Text style={s.actionDetail}>Your routines and saved guides stay here on this device during this preview.</Text></View><Pressable onPress={()=>go("Premium")} style={s.premiumBanner}><Text style={s.premiumBadge}>PRETTY THEORY PLUS</Text><Text style={s.premiumTitle}>Explore membership</Text><Text style={s.premiumDesc}>See the planned benefits and launch price.</Text></Pressable><SectionTitle>Saved by you</SectionTitle>{saved.length?saved.map(v=><View key={v} style={s.guideCard}><Text style={s.guideTitle}>{v}</Text><Pressable onPress={()=>toggleSaved(v)}><Text style={s.smallLink}>Remove saved item</Text></Pressable></View>):<Text style={s.body}>You haven't saved anything yet. Tap the heart on a guide or product to keep it here.</Text>}<ActionCard icon="✧" title="Your skin profile" detail="Review your skin questionnaire." onPress={()=>{setScanStep(0);go("Scan");}}/><ActionCard icon="☼" title="Your routine" detail="Check off your daily essentials." onPress={()=>go("Routine")}/><View style={s.infoBox}><Text style={s.infoText}>Preview version: account sign-in, cloud sync, photo-based analysis, and subscriptions are not connected yet.</Text></View></ScrollView>;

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
      const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
      if(!permission.granted){setCommunityNotice("Allow photo-library access to choose a look or tutorial.");return;}
      const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:["images","videos"],allowsEditing:false,quality:0.85,videoMaxDuration:90});
      if(!result.canceled&&result.assets&&result.assets[0]){
        const asset=result.assets[0];
        setCommunityMedia({uri:asset.uri,type:asset.type==="video"?"video":"image",name:asset.fileName||"beauty-post"});
        setCommunityNotice("Media selected. It will upload when you share your post.");
      }
    } catch(_){setCommunityNotice("The media picker isn't available on this device yet.");}
  };

  const refreshLounge = async () => {
    if(!authUser)return;
    const {data:posts,error}=await supabase.from("posts").select("id,author_id,category,caption,media_path,media_type,display_anonymous,moderation_status,created_at,profiles!posts_author_id_fkey(id,username,display_name,avatar_path,role)").order("created_at",{ascending:false}).limit(80);
    if(error)throw error;
    const {data:likes}=await supabase.from("likes").select("post_id,user_id");
    const {data:comments}=await supabase.from("comments").select("id,post_id,author_id,content,moderation_status,created_at,profiles!comments_author_id_fkey(id,username,display_name)").order("created_at",{ascending:true}).limit(250);
    const {data:blocks}=await supabase.from("blocks").select("blocker_id,blocked_id");
    const hidden=(blocks||[]).filter(b=>b.blocker_id===authUser.id).map(b=>b.blocked_id);
    const mapped=await Promise.all((posts||[]).filter(p=>!hidden.includes(p.author_id)).map(async p=>{
      let media=null;
      if(p.media_path){const {data:signed}=await supabase.storage.from("community-media").createSignedUrl(p.media_path,3600);if(signed?.signedUrl)media={uri:signed.signedUrl,type:p.media_type||"image"};}
      return {...p,identity:p.display_anonymous?"Anonymous":"Public profile",author:p.profiles||null,media,likes:(likes||[]).filter(l=>l.post_id===p.id).length,liked:(likes||[]).some(l=>l.post_id===p.id&&l.user_id===authUser.id)};
    }));
    setCommunityPosts(mapped);
    setCommunityLikedIds((likes||[]).filter(l=>l.user_id===authUser.id).map(l=>l.post_id));
    const map={};(comments||[]).filter(x=>x.moderation_status==="approved"||x.author_id===authUser.id).forEach(x=>{if(!map[x.post_id])map[x.post_id]=[];map[x.post_id].push(x);});setCommunityComments(map);
    setCommunityPendingCount((posts||[]).filter(p=>p.author_id===authUser.id&&p.moderation_status==="pending").length);
  };

  const publishCommunityPost = async () => {
    const caption=communityCaption.trim();
    if(!authUser){setCommunityNotice("Log in to share with the Lounge.");setWebPage("Account");return;}
    if(!caption&&!communityMedia){setCommunityNotice("Add a photo, video, or a little caption first.");return;}
    setCommunityBusy(true);setCommunityNotice("");
    try{
      let mediaPath=null,mediaType=null;
      if(communityMedia){
        const response=await fetch(communityMedia.uri);
        const blob=await response.blob();
        const ext=(communityMedia.name||"").split(".").pop().toLowerCase();
        const safeExt=["jpg","jpeg","png","webp","mp4","mov"].includes(ext)?ext:(communityMedia.type==="video"?"mp4":"jpg");
        mediaPath=authUser.id+"/"+Date.now()+"."+safeExt;
        mediaType=communityMedia.type;
        const {error:uploadError}=await supabase.storage.from("community-media").upload(mediaPath,blob,{contentType:blob.type|| (mediaType==="video"?"video/mp4":"image/jpeg"),upsert:false});
        if(uploadError)throw uploadError;
      }
      const {error}=await supabase.from("posts").insert({author_id:authUser.id,category:communityCategory,caption,media_path:mediaPath,media_type:mediaType,display_anonymous:communityIdentity==="Anonymous",moderation_status:"pending"});
      if(error)throw error;
      setCommunityCaption("");setCommunityMedia(null);
      setCommunityNotice("Your post was sent for a quick safety review. It will appear to everyone in the Lounge once approved. ♡");
      await refreshLounge();
    }catch(error){setCommunityNotice(error?.message||"We couldn't share that post. Please try again.");}
    finally{setCommunityBusy(false);}
  };

  const toggleCommunityLike = async (post) => {
    if(!authUser){setCommunityNotice("Log in to like posts.");setWebPage("Account");return;}
    try{
      if(communityLikedIds.includes(post.id)){
        const {error}=await supabase.from("likes").delete().eq("post_id",post.id).eq("user_id",authUser.id);if(error)throw error;
        setCommunityLikedIds(old=>old.filter(id=>id!==post.id));setCommunityPosts(old=>old.map(p=>p.id===post.id?{...p,likes:Math.max(0,p.likes-1),liked:false}:p));
      }else{
        const {error}=await supabase.from("likes").insert({post_id:post.id,user_id:authUser.id});if(error)throw error;
        setCommunityLikedIds(old=>[...old,post.id]);setCommunityPosts(old=>old.map(p=>p.id===post.id?{...p,likes:p.likes+1,liked:true}:p));
      }
    }catch(error){setCommunityNotice(error?.message||"Couldn't update that like.");}
  };

  const submitCommunityComment = async (postId) => {
    const content=(communityCommentDrafts[postId]||"").trim();
    if(!authUser){setCommunityNotice("Log in to comment.");setWebPage("Account");return;}
    if(!content)return;
    try{
      const {error}=await supabase.from("comments").insert({post_id:postId,author_id:authUser.id,content,moderation_status:"pending"});
      if(error)throw error;
      setCommunityCommentDrafts(old=>({...old,[postId]:""}));
      setCommunityNotice("Comment submitted for review. Thanks for keeping the Lounge kind. ♡");
    }catch(error){setCommunityNotice(error?.message||"Couldn't add your comment.");}
  };

  const followCommunityMember = async (memberId) => {
    if(!authUser||memberId===authUser.id)return;
    try{
      if(communityFollowIds.includes(memberId)){
        const {error}=await supabase.from("follows").delete().eq("follower_id",authUser.id).eq("following_id",memberId);if(error)throw error;
        setCommunityFollowIds(old=>old.filter(id=>id!==memberId));
      }else{
        const {error}=await supabase.from("follows").insert({follower_id:authUser.id,following_id:memberId});if(error)throw error;
        setCommunityFollowIds(old=>[...old,memberId]);
      }
    }catch(error){setCommunityNotice(error?.message||"Couldn't update your follow.");}
  };

  const searchCommunityMembers = async () => {
    const term=communitySearch.trim();
    if(!term){setCommunitySearchResults([]);return;}
    if(!authUser){setCommunityNotice("Log in to explore member profiles.");setWebPage("Account");return;}
    const {data,error}=await supabase.from("profiles").select("id,username,display_name,bio,avatar_path,role").or("username.ilike.%"+term+"%,display_name.ilike.%"+term+"%").neq("id",authUser.id).limit(20);
    if(error){setCommunityNotice(error.message);return;}
    setCommunitySearchResults(data||[]);
  };

  const openCommunityProfile = async (member) => {
    if(!member)return;
    const [{data:profile},{data:posts},{data:follows}] = await Promise.all([
      supabase.from("profiles").select("id,username,display_name,bio,avatar_path,role").eq("id",member.id).maybeSingle(),
      supabase.from("posts").select("id,author_id,category,caption,media_path,media_type,display_anonymous,moderation_status,created_at").eq("author_id",member.id).eq("moderation_status","approved").order("created_at",{ascending:false}).limit(30),
      supabase.from("follows").select("follower_id,following_id")
    ]);
    const visible=(posts||[]).filter(p=>!p.display_anonymous);
    const mapped=await Promise.all(visible.map(async p=>{let media=null;if(p.media_path){const {data:signed}=await supabase.storage.from("community-media").createSignedUrl(p.media_path,3600);if(signed?.signedUrl)media={uri:signed.signedUrl,type:p.media_type||"image"};}return {...p,media};}));
    setSelectedCommunityProfile({...profile,posts:mapped,followers:(follows||[]).filter(f=>f.following_id===member.id).length,following:(follows||[]).filter(f=>f.follower_id===member.id).length});
    setCommunityView("Member profile");
  };

  const blockCommunityMember = async (memberId) => {
    if(!authUser||memberId===authUser.id)return;
    try{const {error}=await supabase.from("blocks").insert({blocker_id:authUser.id,blocked_id:memberId});if(error&&error.code!=="23505")throw error;setBlockedCreators(old=>[...old,memberId]);setCommunityNotice("Member blocked. Their posts are hidden from your Lounge.");setCommunityView("Feed");await refreshLounge();}
    catch(error){setCommunityNotice(error?.message||"Couldn't block this member.");}
  };

  const reportCommunityPost = async (post) => {
    if(!authUser){setCommunityNotice("Log in to report a post.");setWebPage("Account");return;}
    try{const {error}=await supabase.from("reports").insert({reporter_id:authUser.id,target_type:"post",target_id:post.id,reason:"other",details:"Reported from The Velvet Lounge."});if(error)throw error;setCommunityNotice("Thank you. Your report has been sent to the moderation team.");}
    catch(error){setCommunityNotice(error?.message||"Couldn't send your report.");}
  };

  const moderateCommunityPost = async (post,status) => {
    try{const {error}=await supabase.from("posts").update({moderation_status:status}).eq("id",post.id);if(error)throw error;setCommunityNotice(status==="approved"?"Post approved and now visible to members.":"Post removed from the Lounge.");await refreshLounge();}
    catch(error){setCommunityNotice("Only Lounge moderators can review posts.");}
  };

  const Community = ({web=false}) => {
    const mainCategories=["Makeup look","Tutorial","Skincare"],extraCategories=["Product review","Lashes & brows","Nails"];
    const initials=(name)=>((name||"Beauty Bestie").trim().split(/\s+/).map(x=>x[0]).join("").slice(0,2)||"B").toUpperCase();
    const cardStyle=web?w.topicCard:s.guideCard,textStyle=web?w.topicCopy:s.actionDetail;
    const isStaff=communityProfile&&["admin","moderator"].includes(communityProfile.role);
    const filtered=communityPosts.filter(p=>!blockedCreators.includes(p.author_id)&&(
      communityFilter==="For you"||(communityFilter==="Following"&&communityFollowIds.includes(p.author_id))||
      (communityFilter==="Makeup looks"&&p.category==="Makeup look")||
      (communityFilter==="Tutorials"&&p.category==="Tutorial")||
      (communityFilter==="Skincare"&&p.category==="Skincare")
    ));
    const authorLabel=(post)=>post.display_anonymous?"Anonymous beauty bestie":((post.author?.display_name||"Beauty member")+" · @"+(post.author?.username||"member"));
    const renderPost=(post)=> <View key={post.id} style={cardStyle}>
      <View style={{flexDirection:"row",alignItems:"center",gap:10,marginBottom:12}}>
        <View style={{width:40,height:40,borderRadius:22,backgroundColor:C.wine,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:C.gold}}><Text style={{color:C.cream,fontWeight:"800"}}>{post.display_anonymous?"♡":initials(post.author?.display_name)}</Text></View>
        <View style={{flex:1}}>{post.display_anonymous?<Text style={web?w.topicNumber:s.guideCategory}>Anonymous beauty bestie</Text>:<Pressable onPress={()=>openCommunityProfile(post.author)}><Text style={web?w.topicNumber:s.guideCategory}>{authorLabel(post)}</Text></Pressable>}<Text style={web?w.priceHint:s.actionDetail}>{post.category} · {post.moderation_status==="pending"?"Pending review":new Date(post.created_at).toLocaleDateString()}</Text></View>
        <Pressable onPress={()=>reportCommunityPost(post)}><Text style={web?w.textLink:s.smallLink}>Report</Text></Pressable>
      </View>
      {post.media?.type==="image"?<Image source={{uri:post.media.uri}} style={{width:"100%",height:260,borderRadius:14,marginBottom:12}} resizeMode="cover"/>:null}
      {post.media?.type==="video"?<View style={[web?w.videoFrame:s.infoBox,{alignItems:"center",justifyContent:"center"}]}><Text style={{fontSize:28,color:C.cream}}>▶ VIDEO POST</Text><Text style={{color:C.cream,fontSize:11}}>Video shared by a member</Text></View>:null}
      {post.caption?<Text style={textStyle}>{post.caption}</Text>:null}
      <View style={{flexDirection:"row",gap:18,alignItems:"center",marginTop:13,flexWrap:"wrap"}}>
        <Pressable onPress={()=>toggleCommunityLike(post)}><Text style={web?w.textLink:s.smallLink}>{communityLikedIds.includes(post.id)?"♥":"♡"} {post.likes} likes</Text></Pressable>
        <Text style={web?w.priceHint:s.guideCategory}>{(communityComments[post.id]||[]).filter(x=>x.moderation_status==="approved").length} comments</Text>
        {!post.display_anonymous&&post.author?.id!==authUser?.id?<Pressable onPress={()=>blockCommunityMember(post.author.id)}><Text style={web?w.textLink:s.smallLink}>Block member</Text></Pressable>:null}
        {isStaff&&post.moderation_status==="pending"?<><Pressable onPress={()=>moderateCommunityPost(post,"approved")}><Text style={web?w.textLink:s.smallLink}>Approve</Text></Pressable><Pressable onPress={()=>moderateCommunityPost(post,"removed")}><Text style={web?w.textLink:s.smallLink}>Remove</Text></Pressable></>:null}
      </View>
      {(communityComments[post.id]||[]).filter(x=>x.moderation_status==="approved").slice(0,3).map(cm=><View key={cm.id} style={{marginTop:9,backgroundColor:C.pale,borderRadius:11,padding:10}}><Text style={web?w.priceHint:s.guideCategory}>{cm.profiles?.display_name||"Beauty member"}</Text><Text style={textStyle}>{cm.content}</Text></View>)}
      {post.moderation_status==="approved"?<View style={{marginTop:12}}>
        <WebTextInput value={communityCommentDrafts[post.id]||""} onChangeText={v=>setCommunityCommentDrafts(old=>({...old,[post.id]:v}))} placeholder="Leave a kind comment…" placeholderTextColor={C.muted} style={web?w.search:s.search}/>
        <Pressable onPress={()=>submitCommunityComment(post.id)} style={web?w.secondaryButton:s.outlineButton}><Text style={web?w.secondaryButtonText:s.outlineText}>Comment</Text></Pressable>
      </View>:null}
    </View>;

    return <ScrollView contentContainerStyle={web?{paddingBottom:40}:{...s.page,paddingBottom:40}} style={web?{flex:1}:undefined} keyboardShouldPersistTaps="always">
      <View style={{backgroundColor:"#F8DDE2",borderRadius:24,padding:18,marginBottom:14,overflow:"hidden",borderWidth:1,borderColor:"#E9B9C5"}}>
        <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
          <Text style={{fontFamily:"Georgia",fontSize:25,fontStyle:"italic",color:"#65152F"}}>Pretty Theory ✦</Text>
          <Text style={{fontSize:22,color:"#65152F"}}>⌕  ♧</Text>
        </View>
        <View style={{flexDirection:"row",alignItems:"center",gap:15,marginBottom:16}}>
          <View style={{width:104,height:104,borderRadius:56,borderWidth:3,borderColor:"#C78A9A",backgroundColor:"#FCEBF0",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>
            <MimiMascot size={96}/>
          </View>
          <View style={{flex:1}}>
            <Text style={{fontFamily:"Georgia",fontSize:27,color:"#64152F",fontWeight:"700"}}>Mimi ♡</Text>
            <Text style={{fontSize:12,color:"#7D4054",marginTop:2}}>@mimisglowclub</Text>
            <View style={{alignSelf:"flex-start",backgroundColor:"#76213D",borderRadius:18,paddingHorizontal:11,paddingVertical:5,marginTop:7}}>
              <Text style={{fontSize:10,color:"#FBE9ED"}}>♛ Official Pretty Theory</Text>
            </View>
            <Text style={{fontSize:12,lineHeight:18,color:"#5F273A",marginTop:7}}>Your beauty bestie 💋</Text>
            <Text style={{fontSize:12,color:"#5F273A"}}>Skincare, makeup & all things pretty ♡</Text>
          </View>
        </View>
        <View style={{flexDirection:"row",backgroundColor:"#F7E5E9",borderRadius:18,paddingVertical:10,borderWidth:1,borderColor:"#E9B9C5"}}>
          {[[communityPosts.length,"Posts"],[communityPosts.reduce((n,p)=>n+(communityComments[p.id]||[]).length,0),"Comments"],[communityFollowerCount,"Followers"],[communityFollowingCount,"Following"]].map(([n,label],i)=><View key={label} style={{flex:1,alignItems:"center",borderRightWidth:i===3?0:1,borderRightColor:"#D7A6B3"}}>
            <Text style={{fontSize:17,color:"#681A35",fontFamily:"Georgia",fontWeight:"700"}}>{n}</Text><Text style={{fontSize:10,color:"#71374B"}}>{label}</Text>
          </View>)}
        </View>
      </View>
      <View style={{backgroundColor:"#F5D4DC",borderRadius:25,padding:5,flexDirection:"row",justifyContent:"space-between",marginBottom:14,borderWidth:1,borderColor:"#E8B8C5"}}>
        {[["✦ Posts","Feed"],["About","Following"],["Favorites","My profile"],["Glow Bank","Glow Bank"]].map(([label,target])=><Pressable key={label} onPress={()=>{if(target==="Glow Bank"){setCommunityNotice("Glow Bank is being connected to this screen next. ♡");return;}setCommunityView(target);setSelectedCommunityProfile(null);if(target==="Following")setCommunityFilter("Following");else if(target==="Feed")setCommunityFilter("For you");}} style={{flex:1,alignItems:"center",paddingVertical:11,borderRadius:22,backgroundColor:communityView===target?"#76213D":"transparent"}}>
          <Text style={{fontFamily:"Georgia",fontSize:12,color:communityView===target?"#FFF0F3":"#681A35"}}>{label}</Text>
        </Pressable>)}
      </View>
      <View style={{backgroundColor:"#65152F",borderRadius:17,paddingVertical:21,paddingHorizontal:18,marginBottom:14,overflow:"hidden",borderWidth:1,borderColor:"#B97C8E",alignItems:"center"}}>
        <Text style={{fontSize:14,color:"#EBC3CD",letterSpacing:3,position:"absolute",left:14,top:10}}>✧  ♡  ✧</Text>
        <Text style={{fontFamily:"Georgia",fontSize:31,fontStyle:"italic",color:"#F9E5EA",textAlign:"center"}}>Velvet Lounge ♡</Text>
        <Text style={{fontSize:11,color:"#EBC3CD",marginTop:5,letterSpacing:1}}>A LITTLE SPACE FOR ALL THINGS PRETTY</Text>
      </View>
      <View style={{backgroundColor:"#FFF9F7",borderRadius:20,padding:16,marginBottom:16,borderWidth:1,borderColor:"#E7C9C8",shadowColor:"#641D32",shadowOpacity:0.05,shadowRadius:8,shadowOffset:{width:0,height:3}}}>
        <View style={{flexDirection:"row",alignItems:"center",gap:10,marginBottom:13}}>
          <View style={{width:42,height:42,borderRadius:24,backgroundColor:"#F8E1E5",borderWidth:2,borderColor:"#C6A16B",alignItems:"center",justifyContent:"center",overflow:"hidden"}}><MimiMascot size={38}/></View>
          <View style={{flex:1}}>
            <View style={{flexDirection:"row",alignItems:"center",flexWrap:"wrap",gap:6}}><Text style={{fontSize:14,color:"#641D32",fontFamily:"Georgia",fontWeight:"700"}}>Mimi ♡</Text><Text style={{fontSize:9,color:"#FFF8F2",backgroundColor:"#76213D",paddingHorizontal:8,paddingVertical:4,borderRadius:10}}>OFFICIAL</Text></View>
            <Text style={{fontSize:10,color:"#9B6870",marginTop:3}}>@mimisglowclub · Welcome post</Text>
          </View>
          <Text style={{fontSize:21,color:"#B97882"}}>♡</Text>
        </View>
        <Text style={{fontSize:23,lineHeight:29,color:"#641D32",fontFamily:"Georgia",marginBottom:8}}>Your first time in the Velvet Lounge? 🎀</Text>
        <Text style={{fontSize:12,lineHeight:19,color:"#806D70",marginBottom:14}}>Hiii pretty! I'm so happy you're here. Think of this as your little beauty corner to meet other girls, share what you're loving, and learn from each other. Here's how to get comfy:</Text>
        {[["01","Make your profile yours","Tap My profile to add your name, username, bio, and a little personality."],["02","Find your beauty people","Search members and tap Follow to keep up with their posts."],["03","Share a post","Choose a category, write a caption, and add a photo or video. You can post with your profile or anonymously."],["04","Show some love","Like posts and leave kind comments. Your Following feed helps you catch up with the members you follow."],["05","Keep it safe & sweet","Only message members when you both follow each other and both follow me. Never share private details, and report anything that doesn't feel right."]].map(([n,title,copy])=><View key={n} style={{flexDirection:"row",gap:11,marginBottom:12,alignItems:"flex-start"}}>
          <View style={{width:29,height:29,borderRadius:16,backgroundColor:"#F2E1E0",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:10,color:"#76213D",fontWeight:"800"}}>{n}</Text></View>
          <View style={{flex:1}}><Text style={{fontSize:12,color:"#641D32",fontWeight:"800",marginBottom:3}}>{title}</Text><Text style={{fontSize:11,lineHeight:17,color:"#806D70"}}>{copy}</Text></View>
        </View>)}
        <View style={{backgroundColor:"#F6E9E7",borderRadius:13,padding:12,marginTop:2}}>
          <Text style={{fontSize:12,lineHeight:18,color:"#641D32",fontStyle:"italic"}}>A little reminder: be kind, give credit when sharing someone else's work, and remember that real skin and real life don't have to be perfect. This space is better with you in it. 💋</Text>
        </View>
        <Text style={{fontSize:10,color:"#A0787C",marginTop:12}}>With love, Mimi ♡</Text>
      </View>
      {!authUser?<View style={web?w.guidePanel:s.profileCard}><Text style={web?w.topicTitle:s.resultTitle}>Join the Lounge ♡</Text><Text style={textStyle}>Log in with your existing Pretty Theory account to view member posts, create your profile, and join the conversation.</Text><Pressable style={web?w.primaryButton:s.darkButton} onPress={()=>setWebPage("Account")}><Text style={web?w.primaryButtonText:s.darkButtonText}>Log in / Create account →</Text></Pressable></View>:<>
        <View style={{flexDirection:"row",gap:8,marginBottom:16,flexWrap:"wrap"}}>{["Feed","Following","My profile"].map(v=><Pressable key={v} onPress={()=>{setCommunityView(v);setSelectedCommunityProfile(null);if(v==="Following")setCommunityFilter("Following");else if(v==="Feed")setCommunityFilter("For you");}} style={[web?w.tag:s.pill,communityView===v&&(web?w.selectedTag:s.pillActive)]}><Text style={[web?w.tagText:s.pillText,communityView===v&&(web?w.selectedTagText:s.pillTextActive)]}>{v}</Text></Pressable>)}</View>
        {communityView==="My profile"?<View style={{backgroundColor:"#FBF5F1",borderRadius:24,padding:web?22:16,borderWidth:1,borderColor:"#EAD8D2",overflow:"hidden"}}>
          {communityEditMode ? <>
            <View style={{backgroundColor:"#641D32",borderTopLeftRadius:20,borderTopRightRadius:20,padding:18,marginHorizontal:-(web?22:16),marginTop:-(web?22:16),marginBottom:18}}>
              <Text style={{color:"#E8C9C8",fontSize:10,letterSpacing:2}}>PRETTY THEORY</Text>
              <Text style={{color:"#FFF8F2",fontSize:28,fontFamily:"Georgia",fontStyle:"italic",marginTop:7}}>Edit Profile</Text>
              <Text style={{color:"#E8C9C8",fontSize:12,marginTop:3}}>THE VELVET LOUNGE</Text>
            </View>
            <View style={{alignItems:"center",marginBottom:18}}>
              <View style={{width:92,height:92,borderRadius:48,backgroundColor:"#EAD9D7",borderWidth:3,borderColor:"#C6A16B",alignItems:"center",justifyContent:"center"}}>
                <Text style={{fontSize:30,color:"#641D32",fontWeight:"700"}}>{initials(communityDisplayName)}</Text>
              </View>
              <Text style={{color:"#7D2944",fontSize:12,fontWeight:"700",marginTop:8}}>＋ Change profile photo</Text>
              <View style={{backgroundColor:"#F1E3DE",padding:12,borderRadius:14,marginTop:12,maxWidth:380}}>
                <Text style={{color:"#641D32",fontSize:12,textAlign:"center"}}>Customize your profile and make it so you! ♡</Text>
              </View>
            </View>
            <Text style={{color:"#9B6870",fontSize:10,letterSpacing:2,fontWeight:"700",marginBottom:8}}>YOUR DETAILS</Text>
            <Text style={{color:"#641D32",fontSize:12,fontWeight:"700",marginBottom:6}}>Name</Text>
            <WebTextInput value={communityDisplayName} onChangeText={setCommunityDisplayName} placeholder="Display name" placeholderTextColor={C.muted} style={web?w.search:s.search}/>
            <Text style={{color:"#641D32",fontSize:12,fontWeight:"700",marginBottom:6}}>Username</Text>
            <WebTextInput value={communityHandle} onChangeText={v=>setCommunityHandle(v.toLowerCase().replace(/[^a-z0-9._]/g,"").slice(0,24))} placeholder="Username" placeholderTextColor={C.muted} style={web?w.search:s.search}/>
            <Text style={{color:"#641D32",fontSize:12,fontWeight:"700",marginBottom:6}}>Bio</Text>
            <WebTextInput value={communityBio} onChangeText={setCommunityBio} placeholder="A little about you…" placeholderTextColor={C.muted} multiline style={web?w.search:s.search}/>
            <Text style={{color:"#806D70",fontSize:10,marginTop:-8,marginBottom:16}}>Name and username changes may be limited to once every 30 days.</Text>
            <Text style={{color:"#9B6870",fontSize:10,letterSpacing:2,fontWeight:"700",marginBottom:10}}>PROFILE STYLE</Text>
            <Text style={{color:"#641D32",fontSize:12,fontWeight:"700",marginBottom:8}}>Banner</Text>
            <View style={{flexDirection:"row",flexWrap:"wrap",gap:8,marginBottom:16}}>{["Bow ♡","Soft wave","Floral"].map(v=><Pressable key={v} onPress={()=>setLoungeBanner(v)} style={{paddingVertical:10,paddingHorizontal:14,borderRadius:18,backgroundColor:loungeBanner===v?"#641D32":"#FFFFFF",borderWidth:1,borderColor:loungeBanner===v?"#641D32":"#E8D9D5"}}><Text style={{fontSize:12,color:loungeBanner===v?"#FFFFFF":"#641D32"}}>{v}</Text></Pressable>)}</View>
            <Text style={{color:"#641D32",fontSize:12,fontWeight:"700",marginBottom:8}}>Profile frame</Text>
            <View style={{flexDirection:"row",flexWrap:"wrap",gap:8,marginBottom:16}}>{["None","Gold sparkle","Bow","Pearls","Wreath","Scalloped"].map(v=><Pressable key={v} onPress={()=>setLoungeFrame(v)} style={{paddingVertical:10,paddingHorizontal:12,borderRadius:18,backgroundColor:loungeFrame===v?"#641D32":"#FFFFFF",borderWidth:1,borderColor:loungeFrame===v?"#641D32":"#E8D9D5"}}><Text style={{fontSize:12,color:loungeFrame===v?"#FFFFFF":"#641D32"}}>{v}</Text></Pressable>)}</View>
            <Text style={{color:"#641D32",fontSize:12,fontWeight:"700",marginBottom:8}}>Nameplate</Text>
            <View style={{flexDirection:"row",flexWrap:"wrap",gap:8,marginBottom:20}}>{["None","Velvet Lounge","Bow","Crown","Heart"].map(v=><Pressable key={v} onPress={()=>setLoungeNameplate(v)} style={{paddingVertical:10,paddingHorizontal:12,borderRadius:18,backgroundColor:loungeNameplate===v?"#641D32":"#FFFFFF",borderWidth:1,borderColor:loungeNameplate===v?"#641D32":"#E8D9D5"}}><Text style={{fontSize:12,color:loungeNameplate===v?"#FFFFFF":"#641D32"}}>{v}</Text></Pressable>)}</View>
            <Pressable onPress={async()=>{try{const {error}=await supabase.from("profiles").update({display_name:communityDisplayName.trim(),username:communityHandle.trim(),bio:communityBio.trim(),updated_at:new Date().toISOString()}).eq("id",authUser.id);if(error)throw error;setCommunityNotice("Your profile was saved. ♡");setCommunityEditMode(false);}catch(e){setCommunityNotice(e.message||"Couldn't save your profile.");}}} style={{backgroundColor:"#641D32",borderRadius:24,paddingVertical:15,alignItems:"center",marginBottom:10}}><Text style={{color:"#FFFFFF",fontSize:13,fontWeight:"700"}}>Save Changes ♡</Text></Pressable>
            <Pressable onPress={()=>setCommunityEditMode(false)} style={{padding:10,alignItems:"center"}}><Text style={{color:"#7D2944",fontSize:12,fontWeight:"700"}}>Cancel</Text></Pressable>
          </> : <>
            <View style={{backgroundColor:"#451321",borderRadius:19,padding:18,marginBottom:18,overflow:"hidden"}}>
              <Text style={{color:"#E7C4C7",fontSize:10,letterSpacing:2}}>PRETTY THEORY</Text>
              <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:9}}>
                <View style={{flex:1}}><Text style={{color:"#FFF8F2",fontSize:27,fontFamily:"Georgia",fontStyle:"italic"}}>Velvet Lounge ♡</Text><Text style={{color:"#EBC3CD",fontSize:10,letterSpacing:1,marginTop:5}}>A LITTLE SPACE FOR ALL THINGS PRETTY</Text></View>
                <Text style={{fontSize:35,color:"#D8AEB5"}}>🎀</Text>
              </View>
            </View>
            <View style={{alignItems:"center",paddingVertical:8}}>
              <View style={{width:92,height:92,borderRadius:48,backgroundColor:"#641D32",borderWidth:3,borderColor:"#C6A16B",alignItems:"center",justifyContent:"center",marginBottom:10}}><Text style={{fontSize:30,color:"#FFF8F2",fontWeight:"700"}}>{initials(communityDisplayName)}</Text></View>
              <Text style={{fontSize:25,color:"#641D32",fontFamily:"Georgia",fontWeight:"600"}}>{communityDisplayName} ♡</Text>
              <Text style={{fontSize:12,color:"#806D70",marginTop:3}}>@{communityHandle}</Text>
              <View style={{backgroundColor:"#F0E0DC",paddingHorizontal:12,paddingVertical:6,borderRadius:16,marginTop:9}}><Text style={{fontSize:10,color:"#641D32",fontWeight:"700"}}>✦ VELVET LOUNGE MEMBER</Text></View>
              <Text style={{fontSize:12,color:"#806D70",textAlign:"center",maxWidth:380,lineHeight:19,marginTop:10}}>{communityBio}</Text>
              <Pressable onPress={()=>setCommunityEditMode(true)} style={{backgroundColor:"#641D32",borderRadius:20,paddingVertical:10,paddingHorizontal:25,marginTop:13}}><Text style={{color:"#FFFFFF",fontSize:12,fontWeight:"700"}}>Edit Profile</Text></Pressable>
              <View style={{flexDirection:"row",justifyContent:"center",gap:26,marginTop:18,marginBottom:16}}>{[[communityPosts.filter(p=>p.author_id===authUser.id).length,"POSTS"],[communityFollowerCount,"FOLLOWERS"],[communityFollowingCount,"FOLLOWING"]].map(([n,l])=><View key={l} style={{alignItems:"center"}}><Text style={{fontSize:19,color:"#641D32",fontWeight:"700"}}>{n}</Text><Text style={{fontSize:9,color:"#9B6870",letterSpacing:1.2,marginTop:3}}>{l}</Text></View>)}</View>
            </View>
            <View style={{flexDirection:"row",justifyContent:"space-around",borderTopWidth:1,borderBottomWidth:1,borderColor:"#E8D9D5",paddingVertical:12,marginBottom:15,flexWrap:"wrap",gap:8}}>{["Posts","About","Favorites","Glow Bank"].map(v=><Pressable key={v} onPress={()=>setLoungeProfileTab(v)}><Text style={{fontSize:12,color:loungProfileTab===v?"#641D32":"#9B8585",fontWeight:loungProfileTab===v?"800":"500"}}>{v}</Text></Pressable>)}</View>
            {loungProfileTab==="Posts"?<>
              <View style={{backgroundColor:"#641D32",borderRadius:15,padding:15,marginBottom:14,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><View><Text style={{color:"#FFF8F2",fontSize:18,fontFamily:"Georgia",fontStyle:"italic"}}>Velvet Lounge ♡</Text><Text style={{color:"#EBC3CD",fontSize:9,letterSpacing:1,marginTop:4}}>YOUR PRETTY LITTLE CORNER</Text></View><Text style={{fontSize:26}}>🎀</Text></View>
              <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{communityPosts.filter(p=>p.author_id===authUser.id).map(p=><View key={p.id} style={{width:web?"31.5%":"47.5%",minWidth:0,backgroundColor:"#FFFFFF",borderRadius:13,overflow:"hidden",borderWidth:1,borderColor:"#EAD8D2",marginBottom:5}}>{p.media?.type==="image"?<Image source={{uri:p.media.uri}} style={{width:"100%",height:130}} resizeMode="cover"/>:<View style={{height:95,backgroundColor:"#F0E0DC",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:24}}>♡</Text></View>}<View style={{padding:8}}><Text numberOfLines={2} style={{fontSize:10,color:"#641D32"}}>{p.caption||p.category}</Text><Text style={{fontSize:9,color:"#9B6870",marginTop:4}}>♡ {p.likes||0}</Text></View></View>)}</View>
              {communityPosts.filter(p=>p.author_id===authUser.id).length===0?<Text style={{fontSize:12,color:"#806D70",textAlign:"center",padding:22}}>Your pretty little posts will live here ♡</Text>:null}
            </>:loungProfileTab==="About"?<View style={{backgroundColor:"#FFFFFF",borderRadius:15,padding:16}}><Text style={{color:"#641D32",fontSize:16,fontFamily:"Georgia",marginBottom:7}}>A little about me ♡</Text><Text style={{fontSize:12,color:"#806D70",lineHeight:20}}>{communityBio||"This member hasn't added a bio yet."}</Text></View>:loungProfileTab==="Favorites"?<View style={{backgroundColor:"#FFFFFF",borderRadius:15,padding:16}}><Text style={{color:"#641D32",fontSize:14}}>Your saved beauty favorites will appear here ♡</Text></View>:<View style={{backgroundColor:"#FFFFFF",borderRadius:15,padding:16}}><Text style={{color:"#641D32",fontSize:14}}>Your Glow Bank balance and rewards live in the Glow Bank tab ♡</Text></View>}
            {communityNotice?<Text style={{fontSize:12,color:"#641D32",marginTop:12}}>{communityNotice}</Text>:null}
          </>}
        </View>:communityView==="Member profile"&&selectedCommunityProfile?<View style={cardStyle}>
          <Pressable onPress={()=>setCommunityView("Feed")}><Text style={web?w.textLink:s.smallLink}>← Back to feed</Text></Pressable>
          <View style={{alignItems:"center",paddingVertical:18}}><View style={{width:78,height:78,borderRadius:40,backgroundColor:C.wine,alignItems:"center",justifyContent:"center",marginBottom:10}}><Text style={{color:C.cream,fontSize:25}}>{initials(selectedCommunityProfile.display_name)}</Text></View><Text style={web?w.topicTitle:s.resultTitle}>{selectedCommunityProfile.display_name||"Beauty member"}</Text><Text style={textStyle}>@{selectedCommunityProfile.username}</Text><Text style={textStyle}>{selectedCommunityProfile.bio}</Text><Text style={textStyle}>{selectedCommunityProfile.followers} followers · {selectedCommunityProfile.following} following</Text>
            <Pressable onPress={()=>followCommunityMember(selectedCommunityProfile.id)} style={web?w.primaryButton:s.darkButton}><Text style={web?w.primaryButtonText:s.darkButtonText}>{communityFollowIds.includes(selectedCommunityProfile.id)?"Following · Unfollow":"Follow"}</Text></Pressable>
          </View><Text style={web?w.guideHeading:s.eyebrow}>PUBLIC POSTS</Text>{(selectedCommunityProfile.posts||[]).map(p=><View key={p.id} style={{marginBottom:16}}>{p.media?.type==="image"?<Image source={{uri:p.media.uri}} style={{width:"100%",height:240,borderRadius:12}} resizeMode="cover"/>:null}<Text style={textStyle}>{p.caption}</Text><Text style={web?w.priceHint:s.guideCategory}>{p.category}</Text></View>)}
        </View>:<>
          <View style={web?w.guidePanel:s.profileCard}>
            <View style={{flexDirection:"row",alignItems:"center",gap:10,marginBottom:12}}><View style={{width:40,height:40,borderRadius:22,backgroundColor:C.wine,alignItems:"center",justifyContent:"center"}}><Text style={{color:C.cream,fontWeight:"800"}}>{initials(communityDisplayName)}</Text></View><View style={{flex:1}}><Text style={web?w.topicTitle:s.actionTitle}>{communityDisplayName}</Text><Text style={web?w.guideCopy:s.actionDetail}>@{communityHandle}</Text></View><Pressable onPress={()=>setCommunityView("My profile")}><Text style={web?w.textLink:s.smallLink}>My profile ↗</Text></Pressable></View>
            <Text style={web?w.guideHeading:s.eyebrow}>SHARE A POST</Text>
            <View style={{flexDirection:"row",gap:8,marginBottom:12}}>{["Public profile","Anonymous"].map(v=><Pressable key={v} onPress={()=>setCommunityIdentity(v)} style={[web?w.tag:s.pill,communityIdentity===v&&(web?w.selectedTag:s.pillActive)]}><Text style={[web?w.tagText:s.pillText,communityIdentity===v&&(web?w.selectedTagText:s.pillTextActive)]}>{v}</Text></Pressable>)}</View>
            <Text style={web?w.guideHeading:s.eyebrow}>CATEGORY</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:7,marginBottom:10}}>{[...mainCategories,...(communityMoreCategories?extraCategories:[])].map(v=><Pressable key={v} onPress={()=>setCommunityCategory(v)} style={[web?w.tag:s.pill,communityCategory===v&&(web?w.selectedTag:s.pillActive)]}><Text style={[web?w.tagText:s.pillText,communityCategory===v&&(web?w.selectedTagText:s.pillTextActive)]}>{v}</Text></Pressable>)}<Pressable onPress={()=>setCommunityMoreCategories(v=>!v)} style={web?w.tag:s.pill}><Text style={web?w.tagText:s.pillText}>{communityMoreCategories?"Less −":"More +"}</Text></Pressable></View>
            <WebTextInput value={communityCaption} onChangeText={setCommunityCaption} placeholder="What's the look, routine, or tip?…" placeholderTextColor={C.muted} multiline style={web?w.search:s.search}/>
            <Pressable onPress={pickCommunityMedia} style={web?w.uploadBox:s.actionCard}><Text style={web?w.uploadTitle:s.actionTitle}>{communityMedia?"✓ "+(communityMedia.type==="video"?"Video":"Photo")+" selected":"＋ Add photo or video"}</Text><Text style={web?w.guideCopy:s.actionDetail}>Share a beauty look, tutorial, or product moment.</Text></Pressable>
            {communityMedia?.type==="image"?<Image source={{uri:communityMedia.uri}} style={web?w.photoPreview:{width:"100%",height:220,borderRadius:14,marginBottom:12}} resizeMode="cover"/>:null}
            {communityNotice?<View style={{flexDirection:"row",alignItems:"center",gap:8,marginBottom:10}}><Text style={[textStyle,{flex:1}]}>{communityNotice}</Text><Pressable onPress={()=>setCommunityNotice("")}><Text style={{fontSize:20,color:C.wine}}>×</Text></Pressable></View>:null}
            <Pressable disabled={communityBusy} onPress={publishCommunityPost} style={[web?w.primaryButton:s.darkButton,{opacity:communityBusy?0.6:1}]}><Text style={web?w.primaryButtonText:s.darkButtonText}>{communityBusy?"Sharing…":"Share post →"}</Text></Pressable>
          </View>
          <Text style={web?w.sectionTitle:s.sectionTitle}>The Lounge feed</Text>
          <View style={{flexDirection:"row",gap:8,marginVertical:12,flexWrap:"wrap"}}>{["For you","Following","Makeup looks","Tutorials","Skincare"].map(v=><Pressable key={v} onPress={()=>setCommunityFilter(v)} style={[web?w.tag:s.pill,communityFilter===v&&(web?w.selectedTag:s.pillActive)]}><Text style={[web?w.tagText:s.pillText,communityFilter===v&&(web?w.selectedTagText:s.pillTextActive)]}>{v}</Text></Pressable>)}</View>
          <View style={{flexDirection:"row",gap:8,marginBottom:14}}><View style={{flex:1}}><WebTextInput value={communitySearch} onChangeText={setCommunitySearch} placeholder="Find members by name or username…" placeholderTextColor={C.muted} style={web?w.search:s.search}/></View><Pressable onPress={searchCommunityMembers} style={web?w.secondaryButton:s.outlineButton}><Text style={web?w.secondaryButtonText:s.outlineText}>Search</Text></Pressable></View>
          {communitySearchResults.map(member=><Pressable key={member.id} onPress={()=>openCommunityProfile(member)} style={[cardStyle,{padding:12,marginBottom:8}]}><Text style={web?w.topicTitle:s.actionTitle}>{member.display_name||"Beauty member"}</Text><Text style={textStyle}>@{member.username}</Text></Pressable>)}
          {communityBusy?<Text style={textStyle}>Loading your beauty community…</Text>:filtered.length?filtered.map(renderPost):<View style={web?w.notePanel:s.infoBox}><Text style={web?w.noteTitle:s.actionTitle}>Your feed is ready for its next look.</Text><Text style={web?w.noteCopy:s.infoText}>Approved member posts will appear here. Share the first look or follow another member to fill your feed.</Text></View>}
        </>}
      </>}
      <View style={web?w.notePanel:s.infoBox}><Text style={web?w.noteTitle:s.actionTitle}>A safer beauty space</Text><Text style={web?w.noteCopy:s.infoText}>Posts and comments are reviewed before appearing publicly. Anonymous posts hide your profile name on the post. You can report posts or block members. DMs are not available.</Text></View>
    </ScrollView>;
  };
  const VelvetMemberPreview = () => {
    const [screen,setScreen] = useState("Profile");
    const [profileTab,setProfileTab] = useState("Posts");
    const [name,setName] = useState("Beauty Bestie");
    const [username,setUsername] = useState("beautybestie_demo");
    const [bio,setBio] = useState("Beauty lover · sharing looks, routines & little discoveries ♡");
    const [banner,setBanner] = useState("Bow");
    const [frame,setFrame] = useState("Gold sparkle");
    const [nameplate,setNameplate] = useState("Velvet Lounge");
    const [saved,setSaved] = useState(false);
    const [following,setFollowing] = useState(false);
    const choices = (title,items,value,setter) => <View style={{marginTop:18}}>
      <Text style={{fontSize:11,letterSpacing:1.7,color:"#7D3448",fontWeight:"800",marginBottom:10}}>{title}</Text>
      <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{items.map(item=><Pressable key={item} onPress={()=>setter(item)} style={{paddingVertical:10,paddingHorizontal:13,borderRadius:18,borderWidth:1,borderColor:value===item?"#6B1F35":"#E8D8D2",backgroundColor:value===item?"#6B1F35":"#FFFDFC"}}><Text style={{fontSize:11,fontWeight:"700",color:value===item?"#FFF8F2":"#633044"}}>{item}</Text></Pressable>)}</View>
    </View>;
    const top = <View style={{alignItems:"center",paddingTop:8,paddingBottom:17}}>
      <Text style={{fontFamily:"Georgia",fontStyle:"italic",fontSize:28,color:"#642039"}}>Pretty Theory <Text style={{color:"#A66B72"}}>✦</Text></Text>
      <Text style={{fontSize:8,letterSpacing:2.5,color:"#94616A",marginTop:2}}>BEAUTY, MADE PERSONAL</Text>
    </View>;
    const nav = <View style={{flexDirection:"row",justifyContent:"space-around",borderTopWidth:1,borderColor:"#E9DCD5",paddingTop:12,marginTop:18}}>
      {["Home","Learn","Glowy","Velvet Lounge","Profile"].map((item,i)=><Pressable key={item} onPress={()=>setScreen(item==="Profile"?"Profile":"Profile")} style={{alignItems:"center",flex:1}}><Text style={{fontSize:17,color:item==="Velvet Lounge"?"#6B1F35":"#9B7B7B"}}>{["⌂","✧","♡","🎀","◉"][i]}</Text><Text style={{fontSize:8,color:item==="Velvet Lounge"?"#6B1F35":"#8E7776",fontWeight:item==="Velvet Lounge"?"800":"500",marginTop:4}}>{item}</Text></Pressable>)}
    </View>;
    return <View style={[w.section,isNarrowScreen&&w.sectionMobile,{backgroundColor:"#FBF5F0",paddingTop:12,paddingBottom:28}]}>
      <View style={{alignSelf:"center",backgroundColor:"#F3E4E0",borderWidth:1,borderColor:"#E5CBC6",borderRadius:20,paddingHorizontal:13,paddingVertical:7,marginBottom:12}}><Text style={{fontSize:9,letterSpacing:1.5,color:"#713247",fontWeight:"800"}}>PRIVATE MEMBER PREVIEW · SAMPLE DATA</Text></View>
      {top}
      <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:15}}>
        <Text style={{fontSize:18,color:"#78364B"}}>⌕</Text><Text style={{fontSize:18,color:"#78364B"}}>♧</Text>
      </View>
      <View style={{backgroundColor:"#FFFDFC",borderRadius:23,borderWidth:1,borderColor:"#EADBD4",padding:16,overflow:"hidden"}}>
        <View style={{position:"absolute",top:3,left:12}}><Text style={{fontSize:24,color:"#9A5367"}}>🎀</Text></View>
        <View style={{position:"absolute",top:3,right:12}}><Text style={{fontSize:24,color:"#9A5367"}}>🎀</Text></View>
        <View style={{alignItems:"center",paddingTop:14}}>
          <View style={{width:88,height:88,borderRadius:48,backgroundColor:"#F2DDE0",borderWidth:3,borderColor:"#C6A16B",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:30,color:"#6B1F35",fontFamily:"Georgia"}}>{screen==="Mimi"?"M":"BB"}</Text></View>
          <Text style={{fontFamily:"Georgia",fontSize:26,color:"#642039",marginTop:9}}>{screen==="Mimi"?"Mimi ♡":name+" ♡"}</Text>
          <Text style={{fontSize:11,color:"#956A70",marginTop:2}}>@{screen==="Mimi"?"mimisglowclub":username}</Text>
          <View style={{backgroundColor:"#F2E3DF",borderRadius:15,paddingHorizontal:10,paddingVertical:5,marginTop:8}}><Text style={{fontSize:9,color:"#713247",fontWeight:"800"}}>{screen==="Mimi"?"✦ OFFICIAL PRETTY THEORY":nameplate.toUpperCase()}</Text></View>
          <Text style={{fontSize:12,lineHeight:19,color:"#775F61",textAlign:"center",marginTop:11,maxWidth:290}}>{screen==="Mimi"?"Your beauty bestie 💋\nSkincare, makeup & all things pretty ♡":bio}</Text>
          {screen==="Mimi"?<Pressable onPress={()=>setFollowing(v=>!v)} style={{marginTop:12,backgroundColor:following?"#F4E6E3":"#6B1F35",borderRadius:20,paddingHorizontal:25,paddingVertical:10}}><Text style={{fontSize:11,color:following?"#6B1F35":"#FFF8F2",fontWeight:"800"}}>{following?"Following ✓":"Follow Mimi ♡"}</Text></Pressable>:<Pressable onPress={()=>setScreen("Edit Profile")} style={{marginTop:12,backgroundColor:"#6B1F35",borderRadius:20,paddingHorizontal:24,paddingVertical:10}}><Text style={{fontSize:11,color:"#FFF8F2",fontWeight:"800"}}>Edit Profile ✧</Text></Pressable>}
        </View>
        <View style={{flexDirection:"row",justifyContent:"space-around",borderTopWidth:1,borderBottomWidth:1,borderColor:"#EADBD4",paddingVertical:14,marginTop:17}}>
          {(screen==="Mimi"?[["842","LIKES"],["214","COMMENTS"],["12.5K","FOLLOWERS"],["98","FOLLOWING"]]:[["2","POSTS"],["18","FOLLOWERS"],["24","FOLLOWING"]]).map(([n,l])=><View key={l} style={{alignItems:"center",flex:1}}><Text style={{fontSize:17,color:"#642039",fontWeight:"800"}}>{n}</Text><Text style={{fontSize:8,letterSpacing:1,color:"#9A7777",marginTop:3}}>{l}</Text></View>)}
        </View>
        <View style={{flexDirection:"row",justifyContent:"space-around",paddingVertical:14}}>
          {["Posts","About","Favorites","Glow Bank"].map(item=><Pressable key={item} onPress={()=>setProfileTab(item)}><Text style={{fontSize:10,color:profileTab===item?"#6B1F35":"#997E7B",fontWeight:profileTab===item?"800":"500"}}>{item}</Text>{profileTab===item?<View style={{height:2,backgroundColor:"#6B1F35",marginTop:5}}/>:null}</Pressable>)}
        </View>
        {screen==="Edit Profile"?<View style={{paddingTop:4}}>
          <View style={{alignItems:"center",marginBottom:15}}><View style={{width:76,height:76,borderRadius:40,backgroundColor:"#F1DDE0",borderWidth:2,borderColor:"#C6A16B",alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:26,color:"#6B1F35"}}>BB</Text></View><Text style={{fontSize:10,color:"#7B3A4E",fontWeight:"700",marginTop:7}}>Change profile photo · ♡</Text></View>
          <View style={{backgroundColor:"#F7EAE7",borderRadius:15,padding:13,marginBottom:15,flexDirection:"row",gap:10,alignItems:"center"}}><Text style={{fontSize:25}}>🎀</Text><View style={{flex:1}}><Text style={{fontFamily:"Georgia",fontSize:16,color:"#642039"}}>Make it so you! ♡</Text><Text style={{fontSize:10,lineHeight:15,color:"#876B6B"}}>Customize your profile and make it feel like yours.</Text></View></View>
          {[["Name",name,setName],["Username",username,setUsername],["Bio",bio,setBio]].map(([label,value,setter])=><View key={label} style={{marginBottom:12}}><Text style={{fontSize:10,letterSpacing:1.3,color:"#7D3448",fontWeight:"800",marginBottom:6}}>{label.toUpperCase()}</Text><TextInput value={value} onChangeText={setter} multiline={label==="Bio"} style={{backgroundColor:"#FFFDFC",borderWidth:1,borderColor:"#E7D7D0",borderRadius:12,padding:12,fontSize:12,color:"#56313D",minHeight:label==="Bio"?75:42,textAlignVertical:"top"}}/></View>)}
          <Text style={{fontSize:9,color:"#9A7777",lineHeight:14}}>Name and username changes may be limited to once every 30 days.</Text>
          {choices("PROFILE BANNER",["Bow","Wave","Floral"],banner,setBanner)}
          {choices("PROFILE FRAME",["None","Gold sparkle","Bow","Pearls","Wreath","Scalloped"],frame,setFrame)}
          {choices("BADGE / NAMEPLATE",["None","Velvet Lounge","Bow","Crown","Heart"],nameplate,setNameplate)}
          <Pressable onPress={()=>{setSaved(true);setScreen("Profile");}} style={{backgroundColor:"#6B1F35",borderRadius:22,paddingVertical:14,alignItems:"center",marginTop:22}}><Text style={{fontSize:12,color:"#FFF8F2",fontWeight:"800"}}>Save Changes ♡</Text></Pressable>
          {saved?<Text style={{fontSize:10,color:"#6B1F35",textAlign:"center",marginTop:9}}>Preview changes saved for this session only ♡</Text>:null}
          <Pressable onPress={()=>setScreen("Profile")} style={{alignItems:"center",padding:12}}><Text style={{fontSize:11,color:"#7D3448"}}>Cancel</Text></Pressable>
        </View>:<View style={{paddingBottom:6}}>
          {screen==="Mimi"?<View style={{backgroundColor:"#6B1F35",borderRadius:18,padding:18,marginBottom:13,alignItems:"center"}}><Text style={{fontFamily:"Georgia",fontSize:25,color:"#FFF8F2",fontStyle:"italic"}}>Velvet Lounge ♡</Text><Text style={{fontSize:10,color:"#F1DADD",marginTop:5,letterSpacing:1}}>A LITTLE SPACE FOR ALL THINGS PRETTY</Text><Text style={{fontSize:24,marginTop:7}}>🎀</Text></View>:<View style={{backgroundColor:"#6B1F35",borderRadius:18,padding:17,marginBottom:13,alignItems:"center"}}><Text style={{fontFamily:"Georgia",fontSize:23,color:"#FFF8F2",fontStyle:"italic"}}>Velvet Lounge ♡</Text><Text style={{fontSize:20,marginTop:4}}>🎀</Text></View>}
          {profileTab==="Posts"?<View style={{flexDirection:"row",flexWrap:"wrap",gap:7}}>
            {["🌹","🧴","💄","👁️"].map((art,i)=><View key={i} style={{width:"48.5%",aspectRatio:1,backgroundColor:["#EBD5D5","#E8DCD1","#E7C9C9","#E8D9D4"][i],borderRadius:12,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"#E4CFCB"}}><Text style={{fontSize:37}}>{art}</Text><Text style={{fontSize:9,color:"#6B1F35",marginTop:7}}>{["little blooms ♡","skin favorites","soft glam","details matter"][i]}</Text></View>)}
          </View>:<View style={{backgroundColor:"#FAF0EC",borderRadius:13,padding:14}}><Text style={{fontSize:11,color:"#6B1F35",lineHeight:18}}>{profileTab==="About"?"A little about this beauty bestie ♡":profileTab==="Favorites"?"Favorite looks, products, and little discoveries ♡":"Your Glow Bank points and rewards will appear here ♡"}</Text></View>}
        </View>}
      </View>
      <View style={{flexDirection:"row",justifyContent:"center",gap:8,marginTop:15,flexWrap:"wrap"}}>
        {["Mimi","Profile","Edit Profile"].map(item=><Pressable key={item} onPress={()=>setScreen(item)} style={{paddingHorizontal:15,paddingVertical:9,borderRadius:18,backgroundColor:screen===item?"#6B1F35":"#F1E2DE",borderWidth:1,borderColor:"#E2C9C5"}}><Text style={{fontSize:10,color:screen===item?"#FFF8F2":"#6B1F35",fontWeight:"800"}}>{item==="Mimi"?"Mimi's Profile":item}</Text></Pressable>)}
      </View>
      {nav}
      <Text style={{fontSize:9,color:"#9B7D7A",textAlign:"center",lineHeight:14,marginTop:12}}>Sample member preview only · no real member data is changed. ♡</Text>
    </View>;
  };

  const MimiStudio = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>YOUR BEAUTY COMPANION</Text><View style={{alignItems:"center",marginBottom:18}}><MimiMascot size={94}/></View><Text style={s.pageTitle}>Mimi's Studio.</Text><Text style={s.body}>Pick a beauty topic. Mimi keeps each lesson short, clear, and easy to follow — and you can tap to hear her talk you through it.</Text><Pressable onPress={()=>go("Map")} style={s.actionCard}><Text style={{fontSize:24,marginRight:12}}>◉</Text><View style={{flex:1}}><Text style={s.actionTitle}>Interactive makeup map</Text><Text style={s.actionDetail}>Tap the face to learn where products go.</Text></View><Text style={s.chevron}>›</Text></Pressable><View style={{flexDirection:"row",flexWrap:"wrap",marginBottom:18}}>{["Skin care","Makeup","Lashes","Brows","Body","Nails","Fragrance"].map(item=><Pill key={item} label={item} active={mimiCategory===item} onPress={()=>{setMimiCategory(item);setMimiStep(0);}}/>)}</View><View style={s.profileCard}><Text style={s.eyebrow}>{mimiCategory.toUpperCase()} · STEP {mimiStep+1} OF {mimiLessons[mimiCategory].length}</Text><Text style={s.actionTitle}>{mimiLessons[mimiCategory][mimiStep][0]}</Text><Text style={s.actionDetail}>{mimiLessons[mimiCategory][mimiStep][1]}</Text><Pressable onPress={()=>speakMimi(mimiLessons[mimiCategory][mimiStep].join(". "))}><Text style={s.smallLink}>▶ Hear Mimi explain this step</Text></Pressable><View style={{flexDirection:"row",justifyContent:"space-between",marginTop:18}}><Pressable onPress={()=>setMimiStep(v=>Math.max(0,v-1))}><Text style={s.smallLink}>Back</Text></Pressable><Pressable onPress={()=>setMimiStep(v=>v>=mimiLessons[mimiCategory].length-1?0:v+1)}><Text style={s.smallLink}>{mimiStep>=mimiLessons[mimiCategory].length-1?"Start again":"Next step →"}</Text></Pressable></View></View><Text style={s.actionDetail}>Video demonstrations are available in Mimi's Studio on the website. Videos are from their original creators.</Text></ScrollView>;
  const screens = {Home,Scan,Routine,Library,Products,Makeup,Profile,Premium,Mimi:MimiStudio,Map:MakeupMap,Community};
  const Current = screens[tab] || Home;
  const nav = [["Home","⌂"],["Community","♡"],["Mimi","✦"],["Scan","◎"],["Library","▤"],["Profile","◉"]];

  const webNav = ["Home","Explore","Event Edit","Community","Mimi's Studio","Pretty Scan","Skin Rituals","My Beauty Shelf","Beauty Calendar","Membership","Notifications","Account"];
  const visibleWebNav = (authUser || isVelvetMemberPreview) ? webNav : ["Home","Account"];
  const webCards = [
    {eyebrow:"SKINCARE",title:"Build a routine that makes sense",copy:"Start with the basics, understand ingredients, and create a routine you can actually stick with."},
    {eyebrow:"MAKEUP",title:"Find your everyday finish",copy:"Learn about undertones, complexion products, tools, and techniques without the overwhelm."},
    {eyebrow:"LASHES & BROWS",title:"The little details matter",copy:"Explore gentle care basics, brow shaping concepts, and lash-friendly beauty habits."}
  ];
  const WebSite = <View style={w.site}>
    <View style={w.topNotice}><Text style={w.topNoticeText}>A MORE THOUGHTFUL WAY TO DO BEAUTY ✦</Text></View>
    <View style={[w.header,isNarrowScreen&&w.headerMobile]}>
      {isNarrowScreen ? <>
        <View style={w.headerMobileTop}>
          <Pressable onPress={()=>setWebPage("Home")}><Text style={w.logo}>Pretty Theory <Text style={{color:C.rose}}>✦</Text></Text><Text style={w.logoTag}>BEAUTY, MADE PERSONAL</Text></Pressable>
          <Pressable style={w.headerCta} onPress={()=>setWebPage("Account")}><Text style={w.headerCtaText}>Join / Log in ♡</Text></Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={w.mobileNavScroll} contentContainerStyle={w.mobileNavContent}>
          <View style={w.nav}>{visibleWebNav.map(item=><Pressable key={item} onPress={()=>{if(item==="Profile"){setCommunityView("My profile");setWebPage("Community");}else{if(item==="Community")setCommunityView("Feed");setWebPage(item);}}} style={w.navButton}><Text style={[w.navText,webPage===item&&w.navTextActive]}>{item==="Community"?"The Velvet Lounge":item}</Text></Pressable>)}</View>
        </ScrollView>
      </> : <>
        <Pressable onPress={()=>setWebPage("Home")}><Text style={w.logo}>Pretty Theory <Text style={{color:C.rose}}>✦</Text></Text><Text style={w.logoTag}>BEAUTY, MADE PERSONAL</Text></Pressable>
        <View style={w.nav}>{visibleWebNav.map(item=><Pressable key={item} onPress={()=>setWebPage(item)} style={w.navButton}><Text style={[w.navText,webPage===item&&w.navTextActive]}>{item==="Community"?"The Velvet Lounge":item}</Text></Pressable>)}</View>
        <Pressable style={w.headerCta} onPress={()=>setWebPage("Account")}><Text style={w.headerCtaText}>Join / Log in ♡</Text></Pressable>
      </>}
    </View>
    <ScrollView style={w.webScroll} contentContainerStyle={w.webContent} keyboardShouldPersistTaps="always" keyboardDismissMode="on-drag">
      {!authUser && !isVelvetMemberPreview && !["Home","Account"].includes(webPage) ? <View style={[w.section,isNarrowScreen&&w.sectionMobile]}><Text style={w.sectionKicker}>PRETTY THEORY MEMBERS</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Your beauty space is waiting.</Text><Text style={w.sectionLead}>Create your free account or log in to explore Pretty Theory, save your looks, and join the community.</Text><Pressable style={w.primaryButton} onPress={()=>setWebPage("Account")}><Text style={w.primaryButtonText}>Join / Log in ♡</Text></Pressable></View> : <>
      {webPage==="Account" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>PRETTY THEORY MEMBERS</Text>
        <Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>{authUser ? "Welcome back, pretty." : accountMode==="signup" ? "Come on in, beauty." : "Good to see you again."}</Text>
        {authUser ? <View style={w.guidePanel}>
          <Text style={w.guideTitle}>You're signed in ♡</Text><Text style={w.guideCopy}>{authUser.email}</Text>
          <Pressable style={[w.primaryButton,{marginTop:18}]} onPress={()=>setWebPage("Explore")}><Text style={w.primaryButtonText}>Explore everything →</Text></Pressable>
          <Pressable style={[w.secondaryButton,{marginTop:12}]} onPress={signOutAccount}><Text style={w.secondaryButtonText}>Log out</Text></Pressable>
        </View> : <View style={[w.guidePanel,isNarrowScreen&&w.guidePanelMobile]}>
          <Text style={w.sectionLead}>{accountMode==="signup"?"Create your account in a couple of quick steps.":"Log in to your Pretty Theory account."}</Text>
          {accountMode==="signup" && signupStep==="birthday" ? <View><Text style={w.guideHeading}>FIRST, YOUR BIRTHDAY</Text><WebTextInput value={signupBirthday} onChangeText={setSignupBirthday} placeholder="YYYY-MM-DD" autoCapitalize="none" style={{marginBottom:15}}/><Text style={w.guideCopy}>Pretty Theory is for members ages 13 and up. Your birthday is private and won't appear on your public profile.</Text>{accountError?<Text style={w.errorText}>{accountError}</Text>:null}<Pressable style={[w.primaryButton,{marginTop:16}]} onPress={continueFromBirthday}><Text style={w.primaryButtonText}>Continue to sign up →</Text></Pressable><Pressable style={{marginTop:18}} onPress={()=>{setAccountMode("login");setSignupStep("account");setAccountError("");}}><Text style={w.textLink}>Already a member? Log in</Text></Pressable></View> : <View>
          {accountMode==="signup" ? <View style={{backgroundColor:C.pale,borderRadius:12,padding:12,marginBottom:14}}><Text style={w.guideCopy}>Birthday saved: {signupBirthday} · Next, create your login.</Text></View> : null}
          <Text style={w.guideHeading}>EMAIL</Text>
          <WebTextInput value={accountEmail} onChangeText={setAccountEmail} placeholder="Enter your email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={{marginBottom:15}}/>
          <Text style={w.guideHeading}>PASSWORD</Text>
          <WebTextInput value={accountPassword} onChangeText={setAccountPassword} placeholder="At least 6 characters" secureTextEntry autoCapitalize="none" autoCorrect={false} style={{marginBottom:8}}/>
          {accountError ? <Text style={w.errorText}>{accountError}</Text> : null}
          {accountNotice ? <View style={[w.notePanel,{flexDirection:"row",alignItems:"center",gap:10}]}><Text style={[w.noteCopy,{flex:1}]}>{accountNotice}</Text><Pressable onPress={()=>setAccountNotice("")}><Text style={{fontSize:20,color:C.wine}}>×</Text></Pressable></View> : null}
          {accountCanResend && accountMode==="signup" ? <Pressable disabled={accountBusy} style={{marginTop:10,alignSelf:"flex-start"}} onPress={resendConfirmation}><Text style={w.textLink}>{accountBusy?"Sending…":"Resend verification email"}</Text></Pressable> : null}
          <Pressable disabled={accountBusy} style={[w.primaryButton,{marginTop:16,opacity:accountBusy?0.6:1}]} onPress={submitAccount}><Text style={w.primaryButtonText}>{accountBusy?"Please wait…":accountMode==="signup"?"Create my free account ♡":"Log in →"}</Text></Pressable>
          <Pressable style={{marginTop:18}} onPress={()=>{setAccountMode(v=>v==="signup"?"login":"signup");setSignupStep("birthday");setAccountError("");setAccountNotice("");}}><Text style={w.textLink}>{accountMode==="signup"?"Already have an account? Log in":"New here? Create a free account"}</Text></Pressable>
          {accountMode==="signup" ? <Pressable style={{marginTop:12}} onPress={()=>setSignupStep("birthday")}><Text style={w.textLink}>← Change birthday</Text></Pressable> : null}
          </View>}
        </View>}
        {authUser ? <View style={w.notePanel}><Text style={w.noteTitle}>Your account settings</Text><Text style={w.noteCopy}>Update your beauty preferences, manage notifications, or review your membership anytime.</Text><View style={{flexDirection:"row",gap:8,flexWrap:"wrap",marginTop:12}}><Pressable onPress={()=>setWebPage("My Preferences")}><Text style={w.textLink}>Edit preferences →</Text></Pressable><Pressable onPress={()=>setWebPage("Notifications")}><Text style={w.textLink}>Notifications →</Text></Pressable><Pressable onPress={()=>setWebPage("Membership")}><Text style={w.textLink}>Membership →</Text></Pressable></View></View> : null}
      </View>}
      {webPage==="Onboarding" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>WELCOME TO PRETTY THEORY</Text>
        <Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>{onboardingStep==="preferences"?"Let's make this yours.":"Choose your membership."}</Text>
        {onboardingStep==="preferences" ? <>
          <Text style={w.sectionLead}>A few optional details help Mimi make your beauty space feel personal. You can change these anytime.</Text>
          <View style={w.guidePanel}>
            <Text style={w.guideHeading}>WHAT ARE YOU INTERESTED IN?</Text>
            <View style={w.tagWrap}>{["Skincare","Makeup","Lashes","Brows","Body care","Nails"].map(v=><Pressable key={v} onPress={()=>setOnboardingPrefs(p=>({...p,skinInterests:p.skinInterests.includes(v)?p.skinInterests.filter(x=>x!==v):[...p.skinInterests,v]}))} style={[w.tag,onboardingPrefs.skinInterests.includes(v)&&w.selectedTag]}><Text style={[w.tagText,onboardingPrefs.skinInterests.includes(v)&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
            <Text style={[w.guideHeading,{marginTop:20}]}>YOUR MAKEUP EXPERIENCE</Text>
            <View style={w.tagWrap}>{["Beginner","Some experience","Experienced"].map(v=><Pressable key={v} onPress={()=>setOnboardingPrefs(p=>({...p,makeupExperience:v}))} style={[w.tag,onboardingPrefs.makeupExperience===v&&w.selectedTag]}><Text style={[w.tagText,onboardingPrefs.makeupExperience===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
            <Text style={[w.guideHeading,{marginTop:20}]}>YOUR FAVORITE BEAUTY STYLE</Text>
            <View style={w.tagWrap}>{["Natural everyday","Soft glam","Full glam","Clean girl","Bold & creative","Still figuring it out"].map(v=><Pressable key={v} onPress={()=>setOnboardingPrefs(p=>({...p,favoriteStyle:v}))} style={[w.tag,onboardingPrefs.favoriteStyle===v&&w.selectedTag]}><Text style={[w.tagText,onboardingPrefs.favoriteStyle===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
            <Text style={[w.guideHeading,{marginTop:20}]}>YOUR BUDGET</Text>
            <View style={w.tagWrap}>{["Under $25","$25–$50","$50–$100","Flexible"].map(v=><Pressable key={v} onPress={()=>setOnboardingPrefs(p=>({...p,budget:v}))} style={[w.tag,onboardingPrefs.budget===v&&w.selectedTag]}><Text style={[w.tagText,onboardingPrefs.budget===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
            <Text style={[w.guideHeading,{marginTop:20}]}>FAVORITE ARTISTS (OPTIONAL)</Text>
            <WebTextInput value={onboardingPrefs.favoriteArtists} onChangeText={v=>setOnboardingPrefs(p=>({...p,favoriteArtists:v}))} placeholder="Artists, albums, or tours you love" style={w.search}/>
            <Text style={[w.guideHeading,{marginTop:8}]}>LOCATION (OPTIONAL)</Text>
            <WebTextInput value={onboardingPrefs.city} onChangeText={v=>setOnboardingPrefs(p=>({...p,city:v}))} placeholder="City" style={w.search}/>
            <WebTextInput value={onboardingPrefs.state} onChangeText={v=>setOnboardingPrefs(p=>({...p,state:v}))} placeholder="State / province" style={w.search}/>
            <Text style={w.guideCopy}>Your location stays private and is never added to your public profile. You can skip these fields.</Text>
            {onboardingNotice?<Text style={w.errorText}>{onboardingNotice}</Text>:null}
            <View style={{flexDirection:"row",gap:10,marginTop:16,flexWrap:"wrap"}}><Pressable style={w.primaryButton} onPress={saveOnboardingPreferences}><Text style={w.primaryButtonText}>Continue to memberships →</Text></Pressable><Pressable style={w.secondaryButton} onPress={()=>{setOnboardingPrefs({skinInterests:[],makeupExperience:"Beginner",favoriteStyle:"Natural everyday",budget:"Under $25",favoriteArtists:"",city:"",state:"",country:"United States"});setOnboardingStep("membership");}}><Text style={w.secondaryButtonText}>Skip for now</Text></Pressable></View>
          </View>
        </> : <>
          <Text style={w.sectionLead}>Your free account is ready. Choose how you'd like to enjoy Pretty Theory. You can start free and upgrade later.</Text>
          <View style={w.cardGrid}>
            <View style={w.topicCard}><Text style={w.topicNumber}>FREE · $0</Text><Text style={w.topicTitle}>The Beauty Starter</Text><Text style={w.topicCopy}>Core beauty guides, starter routines, selected tutorials, and the community.</Text><Pressable style={w.primaryButton} onPress={finishFreeOnboarding}><Text style={w.primaryButtonText}>Continue free →</Text></Pressable></View>
            <View style={w.topicCard}><Text style={w.topicNumber}>PLUS · $10.99 / MONTH</Text><Text style={w.topicTitle}>The Full Edit</Text><Text style={w.topicCopy}>Expanded beauty lessons, full lookbooks, Skin Rituals content, and personalized beauty plans.</Text><Pressable style={w.primaryButton} onPress={()=>startMembershipCheckout("plus")}><Text style={w.primaryButtonText}>Join Plus →</Text></Pressable></View>
            <View style={[w.topicCard,{borderColor:C.gold,borderWidth:2}]}><Text style={w.topicNumber}>VIP · $15.99 / MONTH</Text><Text style={w.topicTitle}>The Inner Circle</Text><Text style={w.topicCopy}>Everything in Plus, plus exclusive collections, Pretty Check access, and VIP event edits.</Text><View style={w.notePanel}><Text style={w.noteTitle}>VIP welcome offer · PRETTYVIP</Text><Text style={w.noteCopy}>First 3 months free, then 50% off the VIP monthly price for as long as the subscription remains eligible and active. First-time VIP subscribers only.</Text></View><Pressable style={[w.primaryButton,{marginTop:14}]} onPress={()=>startMembershipCheckout("vip")}><Text style={w.primaryButtonText}>Join VIP →</Text></Pressable></View>
          </View>
          {onboardingNotice?<Text style={w.errorText}>{onboardingNotice}</Text>:null}
          {membershipNotice?<View style={w.notePanel}><Text style={w.noteCopy}>{membershipNotice}</Text><Pressable onPress={()=>setMembershipNotice("")}><Text style={w.textLink}>Got it</Text></Pressable></View>:null}
          <Pressable style={{marginTop:18}} onPress={()=>setOnboardingStep("preferences")}><Text style={w.textLink}>← Back to my preferences</Text></Pressable>
        </>}
      </View>}
      {webPage==="Notifications" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>YOUR PRETTY THEORY INBOX</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Notifications.</Text><Text style={w.sectionLead}>Choose which updates you want to hear about. Important account and billing messages may still be sent when needed.</Text>
        <View style={w.guidePanel}>
          {[[ "community","Velvet Lounge","Messages, follows, likes, and comments"],["mimi","Mimi's updates","Beauty tips, announcements, and new features"],["skinRituals","Skin Rituals","New lessons and routine reminders"],["membership","Membership","Subscription and account updates"]].map(([key,title,detail])=><View key={key} style={{flexDirection:"row",alignItems:"center",paddingVertical:14,borderBottomWidth:1,borderBottomColor:C.line,gap:12}}><View style={{flex:1}}><Text style={w.guideTitle}>{title}</Text><Text style={w.guideCopy}>{detail}</Text></View><Pressable onPress={()=>updateNotificationPref(key,!notificationPrefs[key])} style={{backgroundColor:notificationPrefs[key]?C.wine:C.pale,borderRadius:18,paddingVertical:8,paddingHorizontal:13}}><Text style={{fontSize:10,fontWeight:"800",color:notificationPrefs[key]?C.white:C.wine}}>{notificationPrefs[key]?"ON":"OFF"}</Text></Pressable></View>)}
        </View>
        <View style={w.notePanel}><Text style={w.noteTitle}>You're in control</Text><Text style={w.noteCopy}>This preview stores notification choices in the current session. Email and push delivery preferences will need to be connected to the notification service before launch.</Text></View>
      </View>}
      {webPage==="Community" && (isVelvetMemberPreview ? <VelvetMemberPreview/> : Community({web:true}))}
      {webPage==="Home" && (authUser ? <>
        <View style={[w.section,isNarrowScreen&&w.sectionMobile,{paddingTop:24}]}>
          {welcomeNotice ? <View style={[w.notePanel,{flexDirection:"row",alignItems:"center",gap:10,marginBottom:18}]}><Text style={[w.noteCopy,{flex:1}]}>{welcomeNotice}</Text><Pressable onPress={dismissWelcomeNotice}><Text style={{fontSize:20,color:C.wine}}>×</Text></Pressable></View> : null}
          <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
            <View><Text style={w.sectionKicker}>YOUR BEAUTY SPACE</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>The daily edit.</Text><Text style={w.guideCopy}>Welcome back{communityDisplayName ? ", "+communityDisplayName : ""} ♡</Text></View>
            <Pressable onPress={()=>{setCommunityView("My profile");setWebPage("Community");}} style={{width:42,height:42,borderRadius:22,backgroundColor:C.blush,alignItems:"center",justifyContent:"center"}}><Text style={{fontSize:19,color:C.wine}}>♡</Text></Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:15,paddingBottom:20}}>
            {[["✦","Pretty Scan","Pretty Scan"],["M","Mimi's Studio","Mimi's Studio"],["♡","Velvet Lounge","Community"],["☼","Skin Rituals","Skin Rituals"],["💄","Makeup Map","Makeup Map"],["♛","Membership","Membership"]].map(([symbol,label,target])=><Pressable key={label} onPress={()=>setWebPage(target)} style={{alignItems:"center",width:76}}>
              <View style={{width:62,height:62,borderRadius:34,borderWidth:2,borderColor:C.gold,backgroundColor:C.deep,alignItems:"center",justifyContent:"center",marginBottom:7}}><Text style={{fontSize:24,color:C.cream}}>{symbol}</Text></View>
              <Text style={{fontSize:10,color:C.ink,fontWeight:"700",textAlign:"center"}}>{label}</Text>
            </Pressable>)}
          </ScrollView>
          <View style={[w.guidePanel,{marginTop:2,marginBottom:18}]}>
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
        </View>
      </> : <View style={[w.section,isNarrowScreen&&w.sectionMobile,{paddingVertical:70}]}><Text style={w.sectionKicker}>WELCOME TO PRETTY THEORY</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Beauty, made personal.</Text><Text style={w.sectionLead}>A thoughtful beauty space for skincare, makeup, learning, and finding your own style. Create an account to unlock your personalized experience.</Text><Pressable style={w.primaryButton} onPress={()=>{setAccountMode("signup");setWebPage("Account");}}><Text style={w.primaryButtonText}>Create my account ♡</Text></Pressable><Pressable style={{marginTop:18}} onPress={()=>{setAccountMode("login");setWebPage("Account");}}><Text style={w.textLink}>Already a member? Log in →</Text></Pressable></View>)}
      {webPage==="Explore" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>THE PRETTY THEORY EDIT</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Explore your beauty space.</Text><Text style={w.sectionLead}>A clean little directory for every feature — choose what you want to learn or do next.</Text>
        {[
          ["YOUR SKIN","Skin Guide","Skin Rituals","Pretty Scan","My Beauty Shelf","Beauty Calendar"],
          ["MAKEUP STUDIO","Makeup","Makeup Map","Feature Match"],
          ["EVENTS & INSPIRATION","Event Edit"],
          ["BEAUTY DETAILS","Lashes & Brows","Body Care","Nails","Beauty Playground","Beauty Journal","Moodboard","Beauty Cam"],
          ["COMMUNITY & MORE","Community","Mimi's Studio","Product Guide","Membership","About"]
        ].map(([heading,...items])=><View key={heading} style={{marginBottom:22}}><Text style={w.sectionKicker}>{heading}</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:9}}>{items.map(item=><Pressable key={item} onPress={()=>setWebPage(item)} style={{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:16,padding:14,minWidth:isNarrowScreen?"46%":180,flexGrow:1}}><Text style={{fontSize:13,color:C.wine,fontWeight:"800"}}>{item}</Text><Text style={{fontSize:10,color:C.muted,marginTop:4}}>Explore feature  ↗</Text></Pressable>)}</View></View>)}
      </View>}
      {webPage==="Pretty Scan" && <View style={w.section}>
        <Text style={w.sectionKicker}>PRETTY SCAN · GUIDED SKIN PROFILE</Text><Text style={w.sectionTitle}>Let's get to know your skin.</Text><Text style={w.sectionLead}>Answer the questions about how your skin behaves. The result is a practical skin-type estimate, not a medical diagnosis. You do not need to upload a photo to get your skin profile.</Text>
        <View style={[w.guidePanel,isNarrowScreen&&w.guidePanelMobile]}>
          <Text style={w.guideHeading}>OPTIONAL · PHOTO FOR SHADE MATCHING</Text>
          <Pressable style={w.uploadBox} onPress={()=>{const el=document.getElementById("pretty-skin-photo");if(el)el.click();}}><Text style={w.uploadTitle}>{skinPhoto?"Change your photo":"＋ Upload a complexion photo"}</Text><Text style={w.guideCopy}>Only needed if you want a photo-based foundation shade estimate. Use even natural light, no filters, and no makeup.</Text></Pressable>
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
          <View style={{backgroundColor:"#F7ECEA",borderWidth:1,borderColor:C.line,borderRadius:16,padding:15,marginTop:16}}>
            <Text style={w.guideHeading}>MIMI'S LITTLE BEAUTY DICTIONARY ♡</Text>
            <Text style={w.guideTitle}>Not sure about a beauty term?</Text>
            <Text style={w.guideCopy}>You're in the right place. Mimi explains it here, without sending you to another feature.</Text>
            <Text style={w.guideHeading}>MAKEUP FINISH · HOW YOUR MAKEUP LOOKS</Text>
            <Text style={w.guideCopy}>Dewy = glowy; matte = less shine; natural = looks like your skin. It's okay to choose Not sure.</Text>
            <View style={w.tagWrap}>{["Dewy","Matte","Natural","Not sure"].map(v=><Pressable key={v} onPress={()=>setMakeupFinishPref(v)} style={[w.tag,makeupFinishPref===v&&w.selectedTag]}><Text style={[w.tagText,makeupFinishPref===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
            <Text style={w.guideHeading}>COVERAGE · HOW MUCH YOUR BASE COVERS</Text>
            <Text style={w.guideCopy}>Light lets more natural skin show; medium covers a little more; full gives more coverage. None is better than another.</Text>
            <View style={w.tagWrap}>{["Light","Medium","Full","Not sure"].map(v=><Pressable key={v} onPress={()=>setMakeupCoveragePref(v)} style={[w.tag,makeupCoveragePref===v&&w.selectedTag]}><Text style={[w.tagText,makeupCoveragePref===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
            <Text style={w.guideHeading}>UNDER-EYE COVERAGE · FOR EVERYONE</Text>
            <Text style={w.guideCopy}>Dark circles, puffiness, hollowness, folds, and discoloration are all normal. Mimi can show gentle concealer placement, thin layering, and color-corrector options for different skin depths and undertones. Makeup can soften shadows, but it cannot remove physical puffiness.</Text>
            <Text style={w.guideHeading}>MIMI CAN HELP RIGHT HERE</Text>
            <Text style={w.guideCopy}>If you choose Not sure, read the explanation here. If you're still unsure, leave it unknown. Your profile will never guess for you.</Text>
          </View>
          <Pressable style={w.primaryButton} onPress={async()=>{try{const {data:{user}}=await supabase.auth.getUser();const prior=user?.user_metadata?.pretty_theory_memory||{};const {error}=await supabase.auth.updateUser({data:{pretty_theory_memory:{version:1,products:[],rituals:{completed:[],points:0,unlocked:[]},looks:[],calendar:[],journal:[],moodboard:[],...prior,skinProfile:{skinType:skinTypeAssessment,selfDescribedType:webSkinType,midday:webSkinMidday,afterWash:webSkinAfterWash,pores:webSkinPores,concerns:webSkinConcerns,budget:webSkinBudget,makeupFinish:makeupFinishPref,makeupCoverage:makeupCoveragePref,updatedAt:new Date().toISOString()}}}});if(error)throw error;setSkinAnalysisError("Your Pretty Scanner profile is saved to your account ♡");}catch(e){setSkinAnalysisError("We couldn't save your profile yet. Please try again.");}}}><Text style={w.primaryButtonText}>Save my beauty profile ♡</Text></Pressable>
          {skinAnalysisError?<Text style={w.guideCopy}>{skinAnalysisError}</Text>:null}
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
          <WebTextInput value={productDetails} onChangeText={setProductDetails} placeholder={productKind==="Skincare"?"Product name, ingredient list, or what you want to know…":"Brand, shade name/number, or product details…"} placeholderTextColor={C.muted} multiline style={w.search}/>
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
        <View style={w.mimiCoach}><View style={w.mimiTop}><MimiMascot size={76}/><View style={{flex:1}}><Text style={w.mimiName}>Mimi</Text><Text style={w.mimiRole}>YOUR LITTLE BEAUTY BESTIE</Text></View><Text style={w.mimiSparkle}>♡</Text></View><Text style={w.mimiBubble}>“Okaaay gorgeous, makeup time! I'll walk you through it, and you can still follow any full tutorial you love.”</Text><Text style={w.mimiStepCount}>MAKEUP ROUTINE · STEP {makeupBuddyStep+1} OF {makeupBuddySteps.length}</Text><Text style={w.mimiStepTitle}>{makeupBuddySteps[makeupBuddyStep][0]}</Text><Text style={w.mimiStepCopy}>{makeupBuddySteps[makeupBuddyStep][1]}</Text><View style={w.mimiActions}><Pressable style={w.mimiBack} onPress={()=>setMakeupBuddyStep(v=>Math.max(0,v-1))}><Text style={w.mimiBackText}>Back</Text></Pressable><Pressable style={w.mimiNext} onPress={()=>setMakeupBuddyStep(v=>v>=makeupBuddySteps.length-1?0:v+1)}><Text style={w.mimiNextText}>{makeupBuddyStep===makeupBuddySteps.length-1?"Do it again ♡":"Next step →"}</Text></Pressable></View><Text style={w.mimiFoot}>Mimi's tip: every step is optional. Makeup is play, not a rulebook, babe.</Text></View><View style={w.guidePanel}><Text style={w.guideHeading}>MAKEUP WORDS, EXPLAINED</Text>{[["01","Skin prep","Start with comfortable skincare and let moisturizer settle before applying makeup."],["02","Foundation (base makeup)","Foundation evens out the look of your skin tone. Coverage means how much it hides; finish means how it looks on skin — for example, dewy (glowy), natural, or matte (less shiny). Test shades along your jaw in daylight."],["03","Concealer","A cream or liquid product used to cover a spot or add brightness. Choose a close match for blemishes; a slightly lighter shade can brighten under the eyes if you like."],["04","Set your makeup","Setting powder can reduce shine and help makeup stay in place. Setting spray is a finishing mist; both are optional."]].map(([n,t,d])=><View key={n} style={w.guideRow}><Text style={w.guideNumber}>{n}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>COLOR CORRECTING UNDER-EYE DARKNESS</Text><Text style={w.guideCopy}>Color corrector is a tinted makeup product worn under concealer. It helps balance the look of discoloration so you may need less concealer. Choose a shade based on the color you want to soften and your skin tone:</Text>{[["Peach or salmon","Often helps soften blue or purple-looking under-eye darkness on light to medium skin tones."],["Orange or deeper peach","Often suits medium-deep to deep skin tones when under-eye darkness looks blue or purple."],["Yellow","Can help soften purple-looking discoloration."],["Green","Usually used to neutralize redness, not typical under-eye darkness."]].map(([t,d])=><View key={t} style={w.guideRow}><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}<Text style={w.guideHeading}>HOW TO APPLY IT</Text><Text style={w.guideCopy}>1. Apply skincare and let it settle. 2. Tap a tiny amount of corrector only onto the darker area. 3. Gently blend the edges with a fingertip or small brush. 4. Tap a thin layer of concealer close to your skin tone on top. 5. Add a light dusting of powder only if you need it. Start with less — too much corrector can show through your concealer.</Text><Text style={w.guideCopy}>Under-eye darkness can be natural and is not a flaw. Makeup can soften its appearance, but it does not treat the cause. If discoloration is sudden or comes with swelling, pain, or other symptoms, ask a healthcare professional.</Text></View><View style={w.guidePanel}>
          <Text style={w.guideHeading}>UNDER-EYE BAGS & CONCEALER · FREE TUTORIAL</Text>
          <Text style={w.topicTitle}>Cover what you want — without using one technique on everybody.</Text>
          <Text style={w.guideCopy}>Under-eye puffiness, hollowness, folds, and natural shadows are different. Makeup can soften their appearance, but it cannot remove a bag or change the shape of your under-eye area. You can also skip coverage completely.</Text>
          {[
            ["01 · First, identify what you are seeing","Puffiness: a raised or swollen-looking area. Hollowness: a dip or shadow under the eye. Fine lines or creases: natural folds where product can gather. Dark circles: brown, blue, purple, or grey-looking discoloration. More than one can happen at once."],
            ["02 · For puffiness or a raised bag","Keep the raised area lighter on product. If you like contour, use a tiny amount of a skin-like concealer that matches your complexion on the shadow just beneath the puffiness, then blend the lower edge softly. Avoid painting a bright, thick stripe directly over the raised area because it can emphasize texture."],
            ["03 · For hollowness or a tear-trough shadow","Use a thin layer of corrector only where the shadow is darkest, then tap a small amount of concealer close to your skin tone over it. Blend the edges upward gently. A very light concealer can make the hollow look more noticeable, so start close to your natural shade."],
            ["04 · For dark circles across different skin tones","Light peach or salmon can soften blue-purple tones on lighter complexions; peach, orange, or terracotta may work better on medium-deep to deep complexions. For brown or grey-looking darkness, test a peachy or orange corrector that is close to your depth rather than assuming every dark circle needs orange. Undertone and the actual color matter more than a rigid shade chart."],
            ["05 · For fine lines or creasing","Use skincare that feels comfortable and let it settle. Apply a very small amount of flexible concealer, tap rather than drag, and set only where makeup creases with a light touch of finely milled powder. Heavy layers and lots of powder can make texture stand out."],
            ["06 · Choose shades in your own light","Test concealer on the under-eye area in daylight. For coverage, a shade close to your skin tone usually blends most naturally. For a brighter effect, try only a half-shade lighter first. Deep complexions need deeper corrector options too — avoid using a pale concealer as a universal brightener."],
            ["07 · A simple application order","Moisturize lightly if needed; let it settle. Add a tiny amount of corrector only to discoloration. Tap concealer where you want coverage. Blend the edges with a fingertip, sponge, or small brush. Look straight ahead, check for creasing, and use the least amount of powder needed."],
            ["08 · Remember your eye shape and comfort","Some people have naturally prominent under-eyes, deep-set eyes, monolids, hooded eyes, or folds that change how light falls. There is no one correct placement. Keep products out of the eye itself, stop if a product irritates you, and do not apply makeup to broken or inflamed skin."]
          ].map(([title,copy])=><View key={title} style={w.guideRow}><View style={{flex:1}}><Text style={w.guideTitle}>{title}</Text><Text style={w.guideCopy}>{copy}</Text></View></View>)}
          <Text style={w.guideCopy}>If swelling is new, one-sided, painful, red, or affects your vision, skip makeup and seek medical advice. This is a cosmetic tutorial, not a treatment for swelling or an eye condition.</Text>
        </View><View style={w.guidePanel}><Text style={w.guideHeading}>AFFORDABLE MAKEUP PICKS BY STEP</Text><Text style={w.guideCopy}>These are starter options, not a must-buy list. Choose only what you need, and check shades in person whenever possible.</Text>{[["Primer · e.l.f. Power Grip Primer","about $11","A grippy primer that helps makeup sit smoothly and last; apply a thin layer and let it set.","https://www.elfcosmetics.com/power-grip-primer/"],["Foundation · e.l.f. Soft Glam Satin Foundation","about $8","A skin-like satin finish with a broad shade range; a strong everyday option for natural-to-medium coverage.","https://www.elfcosmetics.com/soft-glam-satin-foundation/"],["Foundation · Catrice HD Liquid Coverage Foundation","about $10","A lightweight, higher-coverage matte option with long wear; better for people who prefer a more perfected finish than a dewy look.","https://www.catricecosmetics.com/products/catr-hd-liquid-coverage-foundation"],["Concealer · e.l.f. Soft Glam Satin Concealer","about $5","Medium, buildable coverage with a smooth satin finish; useful for under-eyes and spot concealing.","https://www.ulta.com/p/soft-glam-satin-concealer-pimprod2056588?sku=2649237"],["Concealer · e.l.f. Hydrating Camo Concealer","about $8","A higher-coverage option; use a small amount and blend in thin layers, especially under the eyes.","https://www.elfcosmetics.com/hydrating-camo-concealer/"],["Under-eye corrector · e.l.f. Camo Color Corrector","about $5","Peach can help soften blue-purple shadows on lighter to medium skin; orange is often a better starting point for deeper skin tones.","https://www.elfcosmetics.com/camo-color-corrector/"],["Blush · CoverGirl TruBlend Skin Enhancer Baked Luminous Blush","about $10–13","A buildable baked blush with a luminous finish; start lightly and add more as needed.","https://www.target.com/p/covergirl-trublend-skin-enhancer-baked-luminous-blush-410-rose-latte-8g/-/A-94749803"],["Blush · Milani Baked Blush","about $9–13","A silky, blendable powder blush with a radiant finish and buildable color.","https://www.ulta.com/p/baked-blush-pimprod2056506?sku=2649939"],["Bronzer · Milani Silky Matte Bronzing Powder","about $12","A finely milled, buildable matte bronzer for adding warmth without a glittery finish.","https://www.ulta.com/p/silky-matte-bronzing-powder-pimprod2003044?sku=2539468"],["Contour · e.l.f. Camo Liquid Bronzer & Contour","about $8","A blendable liquid option for adding soft-looking dimension; choose a shade that is cooler than your bronzer for contour.","https://www.elfcosmetics.com/camo-liquid-bronzer-contour/"],["Highlighter · Wet n Wild MegaGlo Highlighting Powder","about $6","A finely milled powder highlight for a noticeable glow; use a light hand on textured areas.","https://www.ulta.com/p/megaglo-highlighting-powder-xlsImpprod16411015?sku=2539285"],["Setting powder · Maybelline Fit Me Matte + Poreless Powder","about $9–12","Helps reduce shine and soften the look of pores; especially useful for normal-to-oily skin or the T-zone.","https://www.walmart.com/ip/Maybelline-New-York-Fit-Me-Matte-Poreless-Powder/41136325"],["Setting powder · e.l.f. Halo Glow Setting Powder","about $8","A softer, more luminous setting option when you do not want a very matte finish.","https://www.elfcosmetics.com/halo-glow-setting-powder/"],["Mascara · essence Lash Princess False Lash Effect","about $5","A popular low-cost option for bold lash definition; remove gently and replace mascara regularly.","https://essencemakeup.com/collections/eyes/products/lash-princess-false-lash-effect-mascara"],["Eyeliner · NYX Epic Ink Waterproof Liquid Eyeliner","about $10","A precise, waterproof liquid liner for defined wings and lines.","https://www.nyxcosmetics.com/eye/eyeliner/epic-ink-waterproof-liquid-eyeliner/800897269074.html"],["Brows · NYX Micro Brow Pencil","about $12","A fine-tip pencil for filling sparse areas with small, hair-like strokes.","https://www.ulta.com/p/micro-brow-pencil-eyebrow-pencil-xlsImpprod12011193?sku=2284056"],["Brows · e.l.f. Wow Brow Gel","about $5","A tinted brow gel for adding soft color and keeping brow hairs in place.","https://www.elfcosmetics.com/wow-brow-gel/"],["Lip liner · NYX Slim Lip Pencil","about $6","A creamy pencil for defining the lip line or creating a soft blended edge.","https://www.nyxcosmetics.com/lip/lip-liner/slim-lip-pencil/800897108106.html"],["Lip gloss · NYX Butter Gloss","about $6","A comfortable, non-sticky gloss for an easy shine finish.","https://www.nyxcosmetics.com/lip/lip-gloss/butter-gloss-non-sticky-lip-gloss/800897255497.html"],["Setting spray · Milani Make It Last Original","about $11–15","A natural-finish setting spray to help lock makeup in place for longer wear.","https://www.target.com/p/milani-make-it-last-original-natural-finish-setting-spray-2-03oz/-/A-51180299"]].map(([n,p,d,u])=><View key={n} style={w.productPick}><View style={{flex:1}}><Text style={w.guideTitle}>{n}</Text><Text style={w.priceHint}>{p}</Text><Text style={w.guideCopy}>{d}</Text><Text style={w.textLink} onPress={()=>window.open(u,"_blank","noopener,noreferrer")}>Find product ↗</Text></View></View>)}</View><View style={w.guidePanel}><Text style={w.guideHeading}>THE LOOKBOOK · STEP-BY-STEP MAKEUP LOOKS</Text><Text style={w.guideCopy}>Choose a look and follow the order. Adapt shades and intensity to your own style.</Text>{[["PROM NIGHT · SOFT GLAM","Prep and moisturize; apply a long-wear base in thin layers; conceal only where needed; add soft rose or neutral blush; blend a warm brown transition shade; deepen the outer corner; add shimmer to the lid; apply liner, mascara or lashes; finish with lip liner and gloss. Set the T-zone lightly and use setting spray."],["WEDDING GUEST · TIMELESS GLOW","Use skincare and SPF earlier in the day, allowing sunscreen to set before makeup. Apply a natural-finish base; spot conceal; softly define brows; use champagne or taupe shadow; choose thin lash-line liner; add peachy or rosy blush; finish with comfortable lipstick. Pack blotting papers and lipstick for touch-ups."],["CLUB NIGHT · LONG-WEAR GLAM","Start with lightweight skincare and let it settle. Use gripping primer if it suits your skin; build foundation in thin layers; choose waterproof liner and mascara; add deeper outer-corner shadow; set areas that crease; finish with setting spray."],["90s SMOKEY EYE · CLASSIC GRUNGE","Sweep soft taupe or cool brown through the crease; press charcoal or deep brown close to the upper lash line; smudge gently outward; add a little shadow along the outer lower lash line; blend edges until hazy; finish with mascara and a nude-brown lip."],["EDC / FESTIVAL · CREATIVE COLOR","Apply eye-safe primer; choose colorful shadow; place the brightest shade on the lid or inner corner; blend a deeper shade at the outer corner; add graphic liner or cosmetic-grade face gems made for skin. Use only products labeled for the eye area near eyes."],["DATE NIGHT · SOFT DEFINITION","Even the complexion lightly; add softly blended bronzer and blush; use neutral shadow with a little shimmer; define lashes; line lips close to their natural shape; add satin lipstick or gloss."]].map(([t,d],i)=><View key={t} style={w.guideRow}><Text style={w.guideNumber}>0{i+1}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}</View><Text style={w.smallHeading}>MAKEUP TOPICS TO EXPLORE</Text><View style={w.tagWrap}>{["Foundation matching","Concealer","Blush & bronzer","Contour & highlight","Brows","Mascara","Eyeshadow","Lip combos","Brushes & sponges","Everyday makeup","Soft glam","Full glam"].map(t=><Text key={t} style={w.tag}>{t}</Text>)}</View><View style={w.notePanel}><Text style={w.noteTitle}>Build your makeup bag on a budget</Text><Text style={w.noteCopy}>Start with products you'll use often: a base you like, concealer if you want it, blush, mascara, and a lip product. You don't need every viral product or a huge collection.</Text></View></View>}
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
      {webPage==="Skin Rituals" && <PrettyTheoryHub user={authUser} supabase={supabase} initialSection="Skin Rituals" onSectionChange={setWebPage}/>}
      {["My Beauty Shelf","Beauty Calendar","Beauty Journal","Moodboard","Beauty Cam"].includes(webPage) && <PrettyTheoryHub user={authUser} supabase={supabase} initialSection={webPage} onSectionChange={setWebPage}/>}
      {webPage==="Mimi's Studio" && <View style={w.section}>
        <Text style={w.sectionKicker}>MEET MIMI · YOUR BEAUTY GUIDE</Text>
        <View style={w.mimiCoach}><View style={w.mimiTop}><MimiMascot size={88}/><View style={{flex:1}}><Text style={w.mimiName}>Mimi</Text><Text style={w.mimiRole}>YOUR CALM BEAUTY COMPANION</Text></View></View><Text style={w.mimiBubble}>“Hey! Tell me what we're working on. I'll show you one little step at a time. No pressure, no complicated beauty words.”</Text></View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Meet your beauty companion ♡</Text><Text style={w.noteCopy}>Choose a topic below and tap “Hear Mimi explain this step” whenever you'd like her to read it aloud. No recordings needed. Mimi’s voice is AI-generated.</Text></View>
        <Text style={w.sectionTitle}>What are we learning today?</Text>
        <View style={w.tagWrap}>{["Skin care","Makeup","Lashes","Brows","Body","Nails","Fragrance"].map(item=><Pressable key={item} onPress={()=>{setMimiCategory(item);setMimiStep(0);}} style={[w.tag,mimiCategory===item&&w.selectedTag]}><Text style={[w.tagText,mimiCategory===item&&w.selectedTagText]}>{item}</Text></Pressable>)}</View>
        <View style={w.guidePanel}><Text style={w.guideHeading}>{mimiCategory.toUpperCase()} · MINI LESSON</Text><Text style={w.topicTitle}>{(mimiLessons[mimiCategory])[mimiStep][0]}</Text><Text style={w.topicCopy}>{(mimiLessons[mimiCategory])[mimiStep][1]}</Text><Pressable style={w.mimiBack} onPress={()=>speakMimi((mimiLessons[mimiCategory])[mimiStep][0]+". "+(mimiLessons[mimiCategory])[mimiStep][1])}><Text style={w.mimiBackText}>▶ Hear Mimi explain this step</Text></Pressable><View style={w.mimiActions}><Pressable style={w.mimiBack} onPress={()=>setMimiStep(v=>Math.max(0,v-1))}><Text style={w.mimiBackText}>Back</Text></Pressable><Pressable style={w.mimiNext} onPress={()=>setMimiStep(v=>v>=(mimiLessons[mimiCategory]).length-1?0:v+1)}><Text style={w.mimiNextText}>{mimiStep>=(mimiLessons[mimiCategory]).length-1?"Start again":"Next step →"}</Text></Pressable></View><Text style={w.guideCopy}>STEP {mimiStep+1} OF {mimiLessons[mimiCategory].length}</Text></View>
        <Text style={w.sectionTitle}>Watch, learn & practise</Text>
        <Text style={w.sectionLead}>A growing library of real demonstrations, selected for clear teaching and credible sources. Start with the basics, pause whenever you need, and learn at your own pace.</Text>
        <View style={w.tagWrap}>{["All","Skin care","Skin concerns","Makeup"].map(item=><Pressable key={item} onPress={()=>setTutorialFilter(item)} style={[w.tag,tutorialFilter===item&&w.selectedTag]}><Text style={[w.tagText,tutorialFilter===item&&w.selectedTagText]}>{item}</Text></Pressable>)}</View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Your learning progress ♡</Text><Text style={w.noteCopy}>{watchedTutorials.length} of {learningVideos.length} lessons marked watched · {savedTutorials.length} saved for later. Your progress is saved on this device.</Text></View>
        {learningVideos.filter(video=>tutorialFilter==="All"||video.category===tutorialFilter).map(video=><View key={video.id} style={w.videoCard}>
          <View style={w.videoFrame}>{React.createElement("iframe",{title:video.title,src:"https://www.youtube-nocookie.com/embed/"+video.youtubeId,loading:"lazy",allow:"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",allowFullScreen:true,style:{width:"100%",height:"100%",border:0}})}</View>
          <Text style={w.guideHeading}>{video.category.toUpperCase()} · {video.level.toUpperCase()}</Text>
          <Text style={w.guideTitle}>{video.title}</Text>
          <Text style={w.guideCopy}>By {video.creator} · {video.credibility}</Text>
          <Text style={w.guideCopy}>{video.note}</Text>
          {!!video.disclosure&&<Text style={w.reminderFine}>{video.disclosure}</Text>}
          <View style={{flexDirection:"row",gap:8,flexWrap:"wrap",marginTop:12}}>
            <Pressable onPress={()=>setSavedTutorials(current=>current.includes(video.id)?current.filter(id=>id!==video.id):[...current,video.id])} style={w.mimiBack}><Text style={w.mimiBackText}>{savedTutorials.includes(video.id)?"✓ Saved":"♡ Save for later"}</Text></Pressable>
            <Pressable onPress={()=>setWatchedTutorials(current=>current.includes(video.id)?current.filter(id=>id!==video.id):[...current,video.id])} style={w.mimiNext}><Text style={w.mimiNextText}>{watchedTutorials.includes(video.id)?"✓ Watched":"Mark as watched"}</Text></Pressable>
          </View>
        </View>)}
        <View style={w.notePanel}><Text style={w.noteTitle}>Mimi keeps it honest</Text><Text style={w.noteCopy}>Videos remain the property of their original creators and play through YouTube's embed player. Pretty Theory does not claim to have made or medically approved these videos. Skincare videos are educational, not personal medical advice. Check product labels, and speak with a qualified clinician about persistent or severe skin concerns.</Text></View>
      </View>}
      {webPage==="Beauty Playground" && <View style={w.section}><Text style={w.sectionKicker}>THE PRETTY PLAYGROUND</Text><Text style={w.sectionTitle}>Your whole beauty era, in one place.</Text><Text style={w.sectionLead}>A fun little corner to experiment, learn new skills, and build your own signature style. No rules, no pressure, and no need to buy everything.</Text><View style={w.cardGrid}>{[["♡","Fragrance wardrobe","Learn fragrance families, layering basics, and how to find a scent that feels like you."],["✧","Beauty tools 101","Brushes, sponges, lash curlers, and how to clean your tools."],["☼","Body-care rituals","Shower routines, exfoliation basics, body lotion layering, and everyday care."],["✿","Nail inspiration","French tips, chrome, press-ons, nail shapes, and simple at-home care."],["〰","Lash & brow studio","Lash maps, brow styles, gentle maintenance, and everyday definition."],["💋","Lip wardrobe","Lip liner shapes, gloss combinations, lip prep, and day-to-night lip looks."]].map(([icon,title,copy])=><View key={title} style={w.topicCard}><Text style={w.topicNumber}>{icon} · THE BEAUTY EDIT</Text><Text style={w.topicTitle}>{title}</Text><Text style={w.topicCopy}>{copy}</Text><Text style={w.textLink}>Explore the beauty edit ✦</Text></View>)}</View><View style={w.notePanel}><Text style={w.noteTitle}>Your style, your rules</Text><Text style={w.noteCopy}>Try what sounds fun, skip what doesn't, and remember that beauty routines should feel good in your real life and fit your budget.</Text></View></View>}
      {webPage==="Makeup Map" && <MakeupMap/>}
      {webPage==="Event Edit" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>MIMI'S EVENT EDITIONS</Text>
        <Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Beauty for every kind of moment.</Text>
        <Text style={w.sectionLead}>Choose the events you love and Mimi will tailor your inspiration around them. Event editions are optional, available nationwide, and stay in your saved collection after the event.</Text>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>CHOOSE YOUR EVENT EDITIONS</Text>
          <Text style={w.guideCopy}>Follow an edition to add it to your personal event interests. You can follow more than one or change your choices anytime.</Text>
          <View style={w.tagWrap}>{["EDC","Coachella","Lollapalooza","Rolling Loud","Governors Ball","Stagecoach","Concert tours","Favorite artists","Halloween","Valentine's Day","Christmas & New Year's","Prom & graduation","Birthdays","Weddings","Summer festivals"].map(v=><Pressable key={v} onPress={()=>toggleEventEdition(v)} style={[w.tag,followedEventEditions.includes(v)&&w.selectedTag]}><Text style={[w.tagText,followedEventEditions.includes(v)&&w.selectedTagText]}>{followedEventEditions.includes(v)?"✓ ":"＋ "}{v}</Text></Pressable>)}</View>
          <View style={{backgroundColor:C.pale,borderRadius:14,padding:15,marginTop:18}}>
            <Text style={w.guideTitle}>Your followed editions · {followedEventEditions.length}</Text>
            <Text style={w.guideCopy}>{followedEventEditions.length ? followedEventEditions.join(" · ") : "You haven't followed an event edition yet. Pick any that you'd like Mimi to include."}</Text>
          </View>
          <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12,marginTop:18}}>
            <View style={{flex:1}}><Text style={w.guideTitle}>Event reminders</Text><Text style={w.guideCopy}>Get reminders for the editions you follow.</Text></View>
            <Pressable onPress={()=>setEventNotificationEnabled(v=>!v)} style={{backgroundColor:eventNotificationEnabled?C.wine:C.pale,borderRadius:20,paddingVertical:9,paddingHorizontal:14}}><Text style={{fontSize:10,fontWeight:"800",color:eventNotificationEnabled?C.white:C.wine}}>{eventNotificationEnabled?"ON":"OFF"}</Text></Pressable>
          </View>
          <Pressable style={[w.primaryButton,{marginTop:18}]} onPress={saveEventPreferences}><Text style={w.primaryButtonText}>Save my event choices ♡</Text></Pressable>
          {!!eventPreferencesNotice && <Text style={[w.guideCopy,{marginTop:12,color:C.wine}]}>{eventPreferencesNotice}</Text>}
        </View>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>YOUR EVENT BEAUTY EDIT</Text>
          <View style={w.tagWrap}>{["EDC / festival","Coachella","Concert night","Club night","Prom","Wedding","Artist-inspired"].map(v=><Pressable key={v} onPress={()=>setEventType(v)} style={[w.tag,eventType===v&&w.selectedTag]}><Text style={[w.tagText,eventType===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={w.guideTitle}>Your {eventType} beauty direction</Text>
          <Text style={w.guideCopy}>{eventType==="EDC / festival"?"Try vivid color, graphic liner, cosmetic-grade face gems, and a comfortable long-wear base. Plan for heat, sweat, and reapplication.":eventType==="Coachella"?"Try sun-washed bronze, warm shimmer, soft blush, and a light base. Keep sunscreen in your daytime plan and reapply as directed.":eventType==="Concert night"?"Build a look around the artist's visual era: choose one signature color, a matching eye look, and a lip that lasts through the show.":eventType==="Club night"?"Choose a defined eye, waterproof liner if desired, comfortable long-wear base, and a small touch-up lip product.":eventType==="Prom"?"Try polished soft glam, a balanced eye and lip, and a wear test before the big night.":eventType==="Wedding"?"Choose timeless tones, softly defined features, and products that feel comfortable through a long event.":"Use an artist's signature colors or era as inspiration. Pick one focal feature and build around it."}</Text>
          <Text style={w.guideHeading}>FAVORITE ARTIST INSPO</Text>
          <WebTextInput value={artistName} onChangeText={setArtistName} placeholder="Type an artist, album, tour or music era" placeholderTextColor={C.muted} style={w.search}/>
          <Text style={w.guideCopy}>{artistName.trim().length?("For "+artistName.trim()+", start with a color palette or era you associate with their music, then pair it with one eye or lip feature. Artist-inspired concepts are fan inspiration, not official collaborations."): "Search by artist, album, tour, music video or aesthetic to shape a look."}</Text>
        </View>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>WHAT EACH EVENT EDITION CAN INCLUDE</Text>
          {[["Makeup & tutorials","Beginner-friendly looks, step-by-step recreations and artist-inspired palettes."],["Moodboard collections","Save festival, concert, seasonal and occasion inspiration to your own boards."],["Beauty checklist","Makeup, hair, nails, skincare, accessories and touch-up essentials."],["Affordable product picks","Budget-aware recommendations with product-specific shopping links when available."],["Countdown & seasonal takeover","The special edition can become featured about 30 days before its verified event date, then return to your saved collections after the event."]].map(([t,d],i)=><View key={t} style={w.guideRow}><Text style={w.guideNumber}>0{i+1}</Text><View style={{flex:1}}><Text style={w.guideTitle}>{t}</Text><Text style={w.guideCopy}>{d}</Text></View></View>)}
        </View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Nationwide, not city-limited</Text><Text style={w.noteCopy}>Members can browse events across the United States, follow editions that interest them, and use My Preferences to set a city and time zone. Verified event dates and live tour listings require an events data connection; this preview does not invent dates or claim a live event feed.</Text></View>
      </View>}
      {webPage==="My Preferences" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}>
        <Text style={w.sectionKicker}>ACCOUNT SETTINGS · PERSONALIZATION</Text>
        <Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Your preferences.</Text>
        <Text style={w.sectionLead}>Update your beauty interests, style, budget, and optional location anytime. You can leave anything blank.</Text>
        <View style={w.guidePanel}>
          <Text style={w.guideHeading}>BEAUTY INTERESTS</Text>
          <View style={w.tagWrap}>{["Skincare","Makeup","Lashes","Brows","Body care","Nails"].map(v=><Pressable key={v} onPress={()=>setOnboardingPrefs(p=>({...p,skinInterests:p.skinInterests.includes(v)?p.skinInterests.filter(x=>x!==v):[...p.skinInterests,v]}))} style={[w.tag,onboardingPrefs.skinInterests.includes(v)&&w.selectedTag]}><Text style={[w.tagText,onboardingPrefs.skinInterests.includes(v)&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={[w.guideHeading,{marginTop:18}]}>MAKEUP EXPERIENCE</Text>
          <View style={w.tagWrap}>{["Beginner","Some experience","Experienced"].map(v=><Pressable key={v} onPress={()=>setOnboardingPrefs(p=>({...p,makeupExperience:v}))} style={[w.tag,onboardingPrefs.makeupExperience===v&&w.selectedTag]}><Text style={[w.tagText,onboardingPrefs.makeupExperience===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={[w.guideHeading,{marginTop:18}]}>FAVORITE STYLE</Text>
          <View style={w.tagWrap}>{["Natural everyday","Soft glam","Full glam","Clean girl","Bold & creative","Still figuring it out"].map(v=><Pressable key={v} onPress={()=>setOnboardingPrefs(p=>({...p,favoriteStyle:v}))} style={[w.tag,onboardingPrefs.favoriteStyle===v&&w.selectedTag]}><Text style={[w.tagText,onboardingPrefs.favoriteStyle===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={[w.guideHeading,{marginTop:18}]}>BUDGET</Text>
          <View style={w.tagWrap}>{["Under $25","$25–$50","$50–$100","Flexible"].map(v=><Pressable key={v} onPress={()=>setOnboardingPrefs(p=>({...p,budget:v}))} style={[w.tag,onboardingPrefs.budget===v&&w.selectedTag]}><Text style={[w.tagText,onboardingPrefs.budget===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={[w.guideHeading,{marginTop:18}]}>FAVORITE ARTISTS</Text>
          <WebTextInput value={onboardingPrefs.favoriteArtists} onChangeText={v=>setOnboardingPrefs(p=>({...p,favoriteArtists:v}))} placeholder="Artists, albums, or tours you love" style={w.search}/>
          <Text style={w.guideHeading}>MY LOCATION</Text>
          {[["City","city","e.g. Las Vegas"],["State / province","state","e.g. Nevada"],["ZIP / postal code","postalCode","Optional"]].map(([label,key,placeholder])=><View key={key} style={{marginBottom:14}}><Text style={w.guideHeading}>{label.toUpperCase()}</Text><WebTextInput value={eventLocation[key]} onChangeText={v=>setEventLocation(current=>({...current,[key]:v}))} placeholder={placeholder} placeholderTextColor={C.muted} style={w.search}/></View>)}
          <Text style={w.guideHeading}>COUNTRY</Text>
          <View style={w.tagWrap}>{["United States","Canada","United Kingdom","Other"].map(v=><Pressable key={v} onPress={()=>setEventLocation(current=>({...current,country:v}))} style={[w.tag,eventLocation.country===v&&w.selectedTag]}><Text style={[w.tagText,eventLocation.country===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Text style={[w.guideHeading,{marginTop:18}]}>TIME ZONE</Text>
          <WebTextInput value={eventLocation.timeZone} onChangeText={v=>setEventLocation(current=>({...current,timeZone:v}))} placeholder="e.g. America/Los_Angeles" placeholderTextColor={C.muted} style={w.search}/>
          <Text style={w.guideCopy}>Detected from this device when available. You can change it if you travel or prefer another time zone. Event times will be displayed in your selected time zone.</Text>
          <Text style={[w.guideHeading,{marginTop:18}]}>EVENT DISTANCE</Text>
          <View style={w.tagWrap}>{["25 miles","50 miles","100 miles","Anywhere in the country"].map(v=><Pressable key={v} onPress={()=>setEventLocation(current=>({...current,radius:v}))} style={[w.tag,eventLocation.radius===v&&w.selectedTag]}><Text style={[w.tagText,eventLocation.radius===v&&w.selectedTagText]}>{v}</Text></Pressable>)}</View>
          <Pressable style={[w.primaryButton,{marginTop:20}]} onPress={async()=>{try{const {error}=await supabase.auth.updateUser({data:{beauty_preferences:onboardingPrefs}});if(error)throw error;await saveEventPreferences();setOnboardingNotice("Your beauty preferences are saved. ♡");}catch(e){setOnboardingNotice(e?.message||"We couldn't save your preferences.");}}}><Text style={w.primaryButtonText}>Save my preferences ♡</Text></Pressable>
          {!!onboardingNotice && <Text style={[w.guideCopy,{marginTop:12,color:C.wine}]}>{onboardingNotice}</Text>}
          {!!eventPreferencesNotice && <Text style={[w.guideCopy,{marginTop:12,color:C.wine}]}>{eventPreferencesNotice}</Text>}
        </View>
        <View style={w.notePanel}><Text style={w.noteTitle}>Your privacy comes first</Text><Text style={w.noteCopy}>Location is optional. You do not need to provide an exact address. Your city and time zone are private preferences and are not automatically shown on your public Velvet Lounge profile. These preview settings are saved on this device only.</Text></View>
      </View>}
      {webPage==="Membership" && <View style={[w.section,isNarrowScreen&&w.sectionMobile]}><Text style={w.sectionKicker}>PRETTY THEORY MEMBERSHIP</Text><Text style={[w.sectionTitle,isNarrowScreen&&w.sectionTitleMobile]}>Choose your beauty experience.</Text><Text style={w.sectionLead}>Start free or unlock more with Plus and VIP. Your plan and billing details will be visible in your account.</Text><View style={w.cardGrid}><View style={w.topicCard}><Text style={w.topicNumber}>FREE · $0</Text><Text style={w.topicTitle}>The Beauty Starter</Text><Text style={w.topicCopy}>Core beauty guides, starter routines, selected tutorials, and community access.</Text><Pressable style={w.primaryButton} onPress={finishFreeOnboarding}><Text style={w.primaryButtonText}>Continue free →</Text></Pressable></View><View style={w.topicCard}><Text style={w.topicNumber}>PLUS · $10.99 / MONTH</Text><Text style={w.topicTitle}>The Full Edit</Text><Text style={w.topicCopy}>Expanded beauty lessons, full lookbooks, Skin Rituals content, and personalized beauty plans.</Text><Pressable style={w.primaryButton} onPress={()=>startMembershipCheckout("plus")}><Text style={w.primaryButtonText}>Join Plus →</Text></Pressable></View><View style={[w.topicCard,{borderColor:C.gold,borderWidth:2}]}><Text style={w.topicNumber}>VIP · $15.99 / MONTH</Text><Text style={w.topicTitle}>The Inner Circle</Text><Text style={w.topicCopy}>Everything in Plus, plus exclusive collections, Pretty Check access, and VIP event edits.</Text><View style={w.notePanel}><Text style={w.noteTitle}>VIP welcome offer · PRETTYVIP</Text><Text style={w.noteCopy}>First 3 months free, then 50% off the VIP monthly price for as long as the subscription remains eligible and active. First-time VIP subscribers only.</Text></View><Pressable style={[w.primaryButton,{marginTop:14}]} onPress={()=>startMembershipCheckout("vip")}><Text style={w.primaryButtonText}>Join VIP →</Text></Pressable></View></View>{membershipNotice?<View style={w.notePanel}><Text style={w.noteCopy}>{membershipNotice}</Text><Pressable onPress={()=>setMembershipNotice("")}><Text style={w.textLink}>Got it</Text></Pressable></View>:null}<View style={w.notePanel}><Text style={w.noteTitle}>Manage anytime</Text><Text style={w.noteCopy}>You can review your membership and billing details from your account. Paid access is granted only after the payment provider confirms your subscription.</Text></View></View>}
      {webPage==="About" && <View style={w.section}><Text style={w.sectionKicker}>THE IDEA BEHIND THE EDIT</Text><Text style={w.sectionTitle}>Beauty should feel helpful, not complicated.</Text><Text style={w.sectionLead}>Pretty Theory is a beauty companion concept built around approachable education, thoughtful routines, and affordable discovery.</Text><View style={w.aboutCard}><Text style={w.aboutQuote}>“Your beauty routine should work for your real life — and your real budget.”</Text><Text style={w.aboutCopy}>We're starting with skincare, makeup, lashes, brows, body care, and nails. The goal is to make it easier to understand what you're using, why you're using it, and what to consider before you buy.</Text><Text style={w.comingSoon}>IPHONE + ANDROID APP · IN DEVELOPMENT</Text></View></View>}
      <View style={w.footer}><View><Text style={w.footerLogo}>Pretty Theory ✦</Text><Text style={w.footerLine}>BEAUTY, MADE PERSONAL.</Text></View><Text style={w.footerCopy}>Thoughtful beauty education. Affordable discovery. More confidence in every routine.</Text><Text style={w.footerFine}>Prices are approximate, can change by retailer, and links are ordinary shopping links — affiliate relationships are not active unless clearly disclosed.</Text><Text style={w.footerFine}>Educational content only. Not medical advice. Product availability, prices, and suitability vary. Affiliate and sponsored relationships will be disclosed when active.</Text><Text style={w.footerFine}>© 2026 Pretty Theory</Text></View>
      </>}
    </ScrollView>
    <View pointerEvents="none" style={w.mimiGlobal}><MimiMascot size={58}/></View>
  </View>;

  if (Platform.OS === "web") return WebSite;
  return <SafeAreaView style={s.safe}>
    <StatusBar barStyle="light-content" backgroundColor={C.deep}/>
    <Header/>
    <View style={{flex:1}}><Current/></View>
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