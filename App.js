import React, { useMemo, useState } from "react";
import {
  SafeAreaView, View, Text, ScrollView, Pressable, TextInput,
  StyleSheet, StatusBar, Platform
} from "react-native";

const C = {
  wine: "#641D32", deep: "#451321", burgundy: "#7D2944",
  cream: "#FAF6F1", blush: "#EAD9D7", pale: "#F3E8E4",
  rose: "#B97882", ink: "#321B21", muted: "#806D70",
  white: "#FFFFFF", line: "#E8D9D5", gold: "#C6A16B"
};

const categories = ["Skin care", "Makeup", "Lashes", "Brows", "Hair", "Body", "Nails"];
const guides = [
  { title: "Build a simple skincare routine", category: "Skin care", detail: "A beginner-friendly AM and PM routine." },
  { title: "Understanding your skin barrier", category: "Skin care", detail: "What it does and how to care for it." },
  { title: "Foundation undertones 101", category: "Makeup", detail: "Learn warm, cool, and neutral undertones." },
  { title: "Everyday mascara guide", category: "Makeup", detail: "Find a finish that suits your lash goals." },
  { title: "Lash care basics", category: "Lashes", detail: "Gentle habits for healthy-looking lashes." },
  { title: "Brow mapping basics", category: "Brows", detail: "A guide to shaping and balancing brows." },
  { title: "Healthy hair habits", category: "Hair", detail: "Simple care tips for your hair routine." },
  { title: "Body care layering", category: "Body", detail: "Make the most of your shower routine." },
  { title: "Nail care at home", category: "Nails", detail: "Easy ways to care for natural nails." }
];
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
  const [tab, setTab] = useState("Home");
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

  const toggle = (value, list, setter) => setter(list.includes(value) ? list.filter(x => x !== value) : [...list, value]);
  const filteredGuides = useMemo(() => guides.filter(g => g.category === category && (g.title.toLowerCase().includes(search.toLowerCase()) || g.detail.toLowerCase().includes(search.toLowerCase()))), [category, search]);
  const toggleSaved = name => setSaved(old => old.includes(name) ? old.filter(x => x !== name) : [...old, name]);

  const go = name => { setTab(name); setSearch(""); };
  const Header = () => <View style={s.topbar}>
    <View><Text style={s.brand}>Pretty Theory <Text style={{color:C.rose}}>✦</Text></Text><Text style={s.tagline}>BEAUTY, MADE PERSONAL</Text></View>
    <Pressable onPress={() => go("Profile")} style={s.avatar}><Text style={{color:C.wine,fontWeight:"700"}}>♡</Text></Pressable>
  </View>;

  const Home = () => <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
    <Text style={s.eyebrow}>YOUR BEAUTY SPACE</Text>
    <Text style={s.heroTitle}>Your beauty,{"\n"}understood.</Text>
    <Text style={s.body}>Simple guidance, thoughtful routines, and beauty finds that fit your life.</Text>
    <Pressable style={s.scanHero} onPress={() => {setScanStep(0);go("Scan");}}>
      <View style={{flex:1}}>
        <Text style={s.heroKicker}>✧ PRETTY SCAN</Text>
        <Text style={s.scanTitle}>Get to know your skin</Text>
        <Text style={s.scanDesc}>Answer a few questions to build a routine that feels right for you.</Text>
        <View style={s.lightButton}><Text style={s.lightButtonText}>Start your skin profile  →</Text></View>
      </View>
      <View style={s.faceArt}><Text style={{fontSize:52}}>✧</Text><Text style={{fontSize:25}}>◡</Text><Text style={{fontSize:12,letterSpacing:2}}>SKIN</Text></View>
    </Pressable>
    <SectionTitle right={<Text style={s.smallLink} onPress={() => go("Library")}>Explore all →</Text>}>Explore beauty</SectionTitle>
    <View style={s.categoryGrid}>
      {[
        ["🫧","Skin care"],["💄","Makeup"],["〰️","Lashes"],["✧","Brows"],
        ["♡","Hair"],["☼","Body"],["✿","Nails"]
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

  const Premium = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>PRETTY THEORY PLUS</Text><Text style={s.pageTitle}>Your beauty,{"\\n"}with a little extra.</Text><Text style={s.body}>A future membership for deeper beauty guidance, saved routines, and a more personal beauty space.</Text><View style={s.premiumPaywall}><Text style={s.premiumBadge}>THE PLUS MEMBERSHIP</Text><Text style={s.paywallPrice}>$4.99<Text style={s.paywallMonth}> / month</Text></Text><Text style={s.paywallSub}>Planned membership price · checkout setup is still in progress</Text>{["Expanded beauty guides and routines","More personalized routine planning","Save and organize your beauty favorites","Future AI-assisted skin insights when available"].map(v=><View key={v} style={s.benefitRow}><Text style={s.benefitCheck}>✦</Text><Text style={s.benefitText}>{v}</Text></View>)}<Pressable style={s.darkButton} onPress={()=>setPremiumInfo(true)}><Text style={s.darkButtonText}>Notify me when Premium launches</Text></Pressable><Text style={s.paywallFoot}>No payment is taken in this preview. Subscription checkout is not connected yet.</Text></View>{premiumInfo&&<View style={s.infoBox}><Text style={s.infoText}>Thanks for your interest! A real waitlist needs a secure sign-up service. For now, this preview only records your interest on this screen.</Text></View>}<SectionTitle>Free, always useful</SectionTitle><Text style={s.body}>The core beauty library, basic skin questionnaire, and starter routine stay free. Free members may see clearly labeled ads and affiliate recommendations. Premium is optional and designed for an ad-light, expanded experience.</Text>
    <View style={s.adSlot}><Text style={s.adLabel}>HOW FREE MEMBERS SUPPORT THE APP</Text><Text style={s.adTitle}>Ads + affiliate shopping</Text><Text style={s.adCopy}>Pretty Theory can earn from ad impressions and qualifying purchases through approved partner links, even when someone does not subscribe. These revenue features still need their provider accounts and live integrations.</Text></View><SectionTitle>How Pretty Theory can earn</SectionTitle><ActionCard icon="♡" title="Premium memberships" detail="Recurring revenue after billing is connected." onPress={()=>setPremiumInfo(true)}/><ActionCard icon="🛍" title="Affiliate product links" detail="Earn commissions on qualifying purchases after joining partner programs." onPress={()=>go("Products")}/><ActionCard icon="✧" title="Future brand partnerships" detail="Sponsored placements must be clearly labeled." onPress={()=>setPremiumInfo(true)}/></ScrollView>;

  const Profile = () => <ScrollView contentContainerStyle={s.page}><Text style={s.eyebrow}>YOUR SPACE</Text><Text style={s.pageTitle}>Your beauty{"\n"}profile.</Text><View style={s.profileCard}><Text style={{fontSize:38,color:C.rose}}>♡</Text><Text style={s.resultTitle}>Pretty Theory member</Text><Text style={s.actionDetail}>Your routines and saved guides stay here on this device during this preview.</Text></View><Pressable onPress={()=>go("Premium")} style={s.premiumBanner}><Text style={s.premiumBadge}>PRETTY THEORY PLUS</Text><Text style={s.premiumTitle}>Explore membership</Text><Text style={s.premiumDesc}>See the planned benefits and launch price.</Text></Pressable><SectionTitle>Saved by you</SectionTitle>{saved.length?saved.map(v=><View key={v} style={s.guideCard}><Text style={s.guideTitle}>{v}</Text><Pressable onPress={()=>toggleSaved(v)}><Text style={s.smallLink}>Remove saved item</Text></Pressable></View>):<Text style={s.body}>You haven't saved anything yet. Tap the heart on a guide or product to keep it here.</Text>}<ActionCard icon="✧" title="Your skin profile" detail="Review your skin questionnaire." onPress={()=>{setScanStep(0);go("Scan");}}/><ActionCard icon="☼" title="Your routine" detail="Check off your daily essentials." onPress={()=>go("Routine")}/><View style={s.infoBox}><Text style={s.infoText}>Preview version: account sign-in, cloud sync, photo-based analysis, and subscriptions are not connected yet.</Text></View></ScrollView>;

  const screens = {Home,Scan,Routine,Library,Products,Makeup,Profile,Premium};
  const Current = screens[tab] || Home;
  const nav = [["Home","⌂"],["Scan","◎"],["Library","▤"],["Profile","♡"]];
  return <SafeAreaView style={s.safe}>
    <StatusBar barStyle="light-content" backgroundColor={C.deep}/>
    <Header/>
    <View style={{flex:1}}><Current/></View>
    <View style={s.tabbar}>{nav.map(([name,icon])=><Pressable key={name} onPress={()=>go(name)} style={s.tab}><Text style={[s.tabIcon,tab===name&&s.tabSelected]}>{icon}</Text><Text style={[s.tabText,tab===name&&s.tabTextSelected]}>{name}</Text></Pressable>)}</View>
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