import React, { useEffect, useMemo, useState } from "react";
import { Image, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";

const palette = { wine:"#641D32", deep:"#451321", cream:"#FAF6F1", blush:"#EAD9D7", pale:"#F3E8E4", rose:"#B97882", ink:"#321B21", muted:"#806D70", white:"#FFFFFF", line:"#E8D9D5", gold:"#C6A16B" };
const rewards = [
  { id:"mimi-stickers", title:"Mimi's sticker set", detail:"A digital set of Mimi reactions for your beauty moments.", cost:120 },
  { id:"mini-lesson", title:"A bonus beauty lesson", detail:"Unlock an extra beginner-friendly mini lesson.", cost:220 },
  { id:"journal-cover", title:"A digital journal cover", detail:"A new cover for your private Beauty Journal.", cost:300 },
  { id:"routine-card", title:"A printable routine card", detail:"A pretty digital routine card to save to your device.", cost:180 }
];
const ingredients = [
  {name:"Glycerin",what:"A water-attracting humectant.",does:"Helps draw water into the outer layer of skin.",helps:"Can support skin hydration and reduce a dry or tight feeling.",who:"Common in products for most skin types, including dry and sensitive skin.",where:"Cleansers, moisturizers, serums and body care.",use:"Usually used as part of a leave-on or rinse-off formula.",care:"The whole formula matters; a product can still irritate for other reasons."},
  {name:"Niacinamide",what:"A form of vitamin B3.",does:"Supports the skin barrier and helps regulate visible oiliness.",helps:"May help with uneven-looking tone, redness and the look of pores.",who:"Often used by people with oily, combination or uneven-looking skin.",where:"Serums, moisturizers, toners and some sunscreens.",use:"Commonly used in leave-on products; follow the product directions.",care:"Some people experience flushing or irritation, especially with stronger formulas."},
  {name:"Hyaluronic acid",what:"A humectant naturally found in skin.",does:"Attracts and holds water near the skin surface.",helps:"Can make skin feel more hydrated and temporarily look plumper.",who:"Commonly used by most skin types, especially skin that feels dehydrated.",where:"Serums, moisturizers, masks and some makeup.",use:"Often applied to slightly damp skin and followed with moisturizer.",care:"It is not an exfoliating acid. The full formula and climate can affect how it feels."},
  {name:"Ceramides",what:"Lipids that are part of the skin barrier.",does:"Help support the barrier that keeps moisture in.",helps:"Can help dry-feeling skin feel more comfortable.",who:"Often used for dry, sensitive or barrier-stressed skin.",where:"Moisturizers, creams, cleansers and lotions.",use:"Usually included in daily leave-on moisturizers.",care:"Check the full ingredient list if you have a known sensitivity."},
  {name:"Salicylic acid",what:"A beta hydroxy acid (BHA) that exfoliates inside oilier pores.",does:"Helps loosen dead skin cells and clear buildup.",helps:"May help with clogged pores and some breakouts.",who:"Often used by people with oily or blemish-prone skin.",where:"Cleansers, toners, serums and spot treatments.",use:"Start slowly and follow the product label; avoid stacking many exfoliants.",care:"Can cause dryness or irritation. Ask a clinician before use during pregnancy or if unsure."},
  {name:"Retinol",what:"A vitamin A derivative.",does:"Encourages skin cell turnover.",helps:"May improve the look of uneven texture and fine lines over time.",who:"Usually introduced by adults with specific skin goals.",where:"Serums and night creams.",use:"Start slowly at night and use sunscreen during the day.",care:"Can irritate skin. Avoid during pregnancy; ask a clinician if pregnant, trying to conceive or breastfeeding."},
  {name:"Fragrance",what:"A blend of scent ingredients.",does:"Adds scent to a formula.",helps:"Does not provide a necessary skincare benefit; it is mainly for sensory experience.",who:"Some people enjoy it; fragrance-sensitive people may prefer fragrance-free options.",where:"Skincare, makeup, body care and hair products.",use:"Check the ingredient list and choose based on your preferences.",care:"Can trigger irritation or allergy in some people. Fragrance-free is not the same as unscented."}
];
const pageTitles = ["My Pretty Theory","My Beauty Journey","Glow Bank","My Beauty Journal","My Beauty Shelf","My Beauty Moodboard","Beauty Calendar","Pretty Check","Ingredient Checker","Velvet Messages","Mimi's Inbox","Add to Home Screen","Pretty Theory Edit","Beauty of the Week","Mimi's Corner"];

export default function MemberFeatures({ page, supabase, user, onNavigate, points = 0 }) {
  const [loading,setLoading] = useState(false);
  const [notice,setNotice] = useState("");
  const [items,setItems] = useState([]);
  const [title,setTitle] = useState("");
  const [body,setBody] = useState("");
  const [extra,setExtra] = useState("");
  const [search,setSearch] = useState("");
  const [balance,setBalance] = useState(points);
  const [selectedMember,setSelectedMember] = useState(null);
  const [members,setMembers] = useState([]);
  const [messages,setMessages] = useState([]);
  const [photoFile,setPhotoFile] = useState(null);
  const [photoUrl,setPhotoUrl] = useState("");
  const [selectedIngredient,setSelectedIngredient] = useState(null);
  const [checkMood,setCheckMood] = useState("Comfortable");
  const [checkOil,setCheckOil] = useState("Balanced");
  const [checkDry,setCheckDry] = useState("No");
  const [checkBreakouts,setCheckBreakouts] = useState("A little");
  const [eventDate,setEventDate] = useState(new Date().toISOString().slice(0,10));

  const styles = useMemo(() => ({
    wrap:{maxWidth:1120,width:"100%",alignSelf:"center",paddingHorizontal:22,paddingVertical:34},
    eyebrow:{fontSize:9,letterSpacing:2.3,color:palette.rose,fontWeight:"800",marginBottom:10},
    heading:{fontSize:34,lineHeight:40,color:palette.wine,fontFamily:"Georgia",marginBottom:10},
    lead:{fontSize:14,lineHeight:22,color:palette.muted,marginBottom:22},
    card:{backgroundColor:palette.white,borderWidth:1,borderColor:palette.line,borderRadius:18,padding:17,marginBottom:12},
    cardTitle:{fontSize:18,color:palette.wine,fontFamily:"Georgia",marginBottom:6},
    copy:{fontSize:12,lineHeight:19,color:palette.muted},
    label:{fontSize:9,letterSpacing:1.5,color:palette.rose,fontWeight:"800",marginTop:9,marginBottom:7},
    input:{backgroundColor:palette.white,borderWidth:1,borderColor:palette.line,borderRadius:12,padding:13,fontSize:15,color:palette.ink,marginBottom:10,minHeight:45},
    button:{backgroundColor:palette.wine,borderRadius:22,paddingVertical:12,paddingHorizontal:17,alignSelf:"flex-start",marginTop:5},
    buttonText:{color:palette.white,fontSize:11,fontWeight:"800"},
    softButton:{borderWidth:1,borderColor:palette.wine,borderRadius:20,paddingVertical:10,paddingHorizontal:14,alignSelf:"flex-start",marginTop:5},
    softText:{color:palette.wine,fontSize:11,fontWeight:"700"},
    notice:{fontSize:12,lineHeight:18,color:palette.wine,backgroundColor:palette.pale,padding:12,borderRadius:12,marginBottom:12},
    row:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12},
    chip:{fontSize:9,color:palette.rose,fontWeight:"800",letterSpacing:1.3,marginBottom:7},
    divider:{height:1,backgroundColor:palette.line,marginVertical:12}
  }),[]);

  const requireUser = () => {
    if (!user) { setNotice("Please sign in to use your private Pretty Theory space."); return false; }
    return true;
  };
  const load = async () => {
    if (!user || !supabase) { setItems([]); return; }
    setLoading(true); setNotice("");
    try {
      if (page === "Glow Bank") {
        const [{data:p},{data:r}] = await Promise.all([
          supabase.from("skin_ritual_progress").select("points").eq("user_id",user.id).maybeSingle(),
          supabase.from("glow_redemptions").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(12)
        ]);
        setBalance(p?.points || 0); setItems(r || []);
      } else if (page === "My Beauty Journal") {
        const {data,error}=await supabase.from("beauty_journal_entries").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(50);
        if(error) throw error;
        const mapped=await Promise.all((data||[]).map(async item=>{
          if(!item.photo_path)return item;
          const {data:signed}=await supabase.storage.from("private-beauty-journal").createSignedUrl(item.photo_path,900);
          return {...item,photo_url:signed?.signedUrl||""};
        }));
        setItems(mapped);
      } else if (page === "My Beauty Shelf") {
        const {data,error}=await supabase.from("beauty_shelf_items").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
        if(error) throw error; setItems(data || []);
      } else if (page === "My Beauty Moodboard") {
        const {data,error}=await supabase.from("beauty_moodboard_items").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
        if(error) throw error; setItems(data || []);
      } else if (page === "Beauty Calendar") {
        const {data,error}=await supabase.from("beauty_calendar_events").select("*").eq("user_id",user.id).order("event_date",{ascending:true}).limit(100);
        if(error) throw error; setItems(data || []);
      } else if (page === "Pretty Check") {
        const {data,error}=await supabase.from("beauty_checkins").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(30);
        if(error) throw error; setItems(data || []);
      } else if (page === "Mimi's Inbox") {
        const {data,error}=await supabase.from("mimi_inbox_messages").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(50);
        if(error) throw error; setItems(data || []);
      } else if (page === "My Beauty Journey") {
        const [{data:p},{data:c},{data:r}] = await Promise.all([
          supabase.from("skin_ritual_progress").select("points,streak,last_completed_date").eq("user_id",user.id).maybeSingle(),
          supabase.from("beauty_checkins").select("id,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1),
          supabase.from("glow_redemptions").select("id").eq("user_id",user.id)
        ]);
        setBalance(p?.points || 0); setItems([{kind:"ritual",...p},{kind:"checkin",latest:c?.[0]||null},{kind:"rewards",count:r?.length||0}]);
      } else if (page === "Velvet Messages") {
        const [{data:following,error:e1},{data:followers,error:e2}] = await Promise.all([
          supabase.from("follows").select("following_id").eq("follower_id",user.id),
          supabase.from("follows").select("follower_id").eq("following_id",user.id)
        ]);
        if(e1||e2) throw e1||e2;
        const followerSet=new Set((followers||[]).map(x=>x.follower_id));
        const {data:mimiProfileId}=await supabase.rpc("get_mimi_profile_id");
        const mutual=(following||[]).map(x=>x.following_id).filter(id=>followerSet.has(id)&&id!==user.id&&id!==mimiProfileId);
        if(mutual.length){
          const {data,error}=await supabase.from("profiles").select("id,username,display_name,bio,avatar_path").in("id",mutual).order("display_name");
          if(error) throw error; setMembers(data||[]);
        } else setMembers([]);
        if(selectedMember){
          const {data,error}=await supabase.from("direct_messages").select("*").or("and(sender_id.eq."+user.id+",recipient_id.eq."+selectedMember.id+"),and(sender_id.eq."+selectedMember.id+",recipient_id.eq."+user.id+")").order("created_at",{ascending:true}).limit(100);
          if(error) throw error;
          const mapped=await Promise.all((data||[]).map(async m=>{
            if(!m.media_path) return m;
            const {data:signed}=await supabase.storage.from("direct-message-media").createSignedUrl(m.media_path,900);
            return {...m,media_url:signed?.signedUrl||""};
          }));
          setMessages(mapped);
        } else setMessages([]);
      }
    } catch (e) { setNotice(e?.message || "We couldn't load this section. Please try again."); }
    finally { setLoading(false); }
  };

  useEffect(()=>{setItems([]);setMessages([]);setSelectedMember(null);setNotice("");load();},[page,user?.id]);

  useEffect(()=>{
    if(page!=="Velvet Messages"||!user||!selectedMember)return;
    let active=true;
    (async()=>{
      const {data,error}=await supabase.from("direct_messages").select("*").or("and(sender_id.eq."+user.id+",recipient_id.eq."+selectedMember.id+"),and(sender_id.eq."+selectedMember.id+",recipient_id.eq."+user.id+")").order("created_at",{ascending:true}).limit(100);
      if(error)throw error;
      const mapped=await Promise.all((data||[]).map(async m=>{
        if(!m.media_path)return m;
        const {data:signed}=await supabase.storage.from("direct-message-media").createSignedUrl(m.media_path,900);
        return {...m,media_url:signed?.signedUrl||""};
      }));
      if(active)setMessages(mapped);
    })().catch(e=>{if(active)setNotice(e?.message||"We couldn't load this conversation.");});
    return ()=>{active=false;};
  },[page,user?.id,selectedMember?.id]);

  const addItem = async () => {
    if(!requireUser()) return;
    const cleanTitle=title.trim(), cleanBody=body.trim();
    if(!cleanTitle){setNotice("Add a title first.");return;}
    setLoading(true);setNotice("");
    try {
      let table,record;
      if(page==="My Beauty Journal"){
        table="beauty_journal_entries";
        let photoPath=null;
        if(photoFile){
          const ext=(photoFile.name||"photo.jpg").split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
          photoPath=user.id+"/"+Date.now()+"."+ext;
          const {error:uploadError}=await supabase.storage.from("private-beauty-journal").upload(photoPath,photoFile,{contentType:photoFile.type||"image/jpeg",upsert:false});
          if(uploadError)throw uploadError;
        }
        record={user_id:user.id,title:cleanTitle,content:cleanBody,photo_path:photoPath};
      }
      else if(page==="My Beauty Shelf"){table="beauty_shelf_items";record={user_id:user.id,product_name:cleanTitle,category:extra.trim()||"Other",notes:cleanBody};}
      else if(page==="My Beauty Moodboard"){table="beauty_moodboard_items";record={user_id:user.id,title:cleanTitle,notes:cleanBody,image_url:extra.trim()||null};}
      else if(page==="Beauty Calendar"){table="beauty_calendar_events";record={user_id:user.id,title:cleanTitle,notes:cleanBody,event_date:eventDate};}
      else return;
      const {error}=await supabase.from(table).insert(record);
      if(error) throw error;
      setTitle("");setBody("");setExtra("");setPhotoFile(null);setPhotoUrl("");setNotice("Saved to your private space.");await load();
    } catch(e){setNotice(e?.message||"We couldn't save that. Please try again.");}
    finally{setLoading(false);}
  };

  const removeItem = async (table,id) => {
    if(!requireUser()) return;
    const item=items.find(x=>x.id===id);
    if(table==="beauty_journal_entries"&&item?.photo_path) await supabase.storage.from("private-beauty-journal").remove([item.photo_path]);
    const {error}=await supabase.from(table).delete().eq("id",id);
    if(error) setNotice(error.message); else {setItems(old=>old.filter(x=>x.id!==id));setNotice("Removed.");}
  };

  const redeem = async reward => {
    if(!requireUser()) return;
    if(balance<reward.cost){setNotice("You're a little short on points. Keep going with Skin Rituals and come back when you've earned enough.");return;}
    setLoading(true);setNotice("");
    try {
      const {data:{session}}=await supabase.auth.getSession();
      const response=await fetch("/api/redeem-glow-reward",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({rewardId:reward.id})});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error||"We couldn't redeem that reward.");
      setNotice("Your reward is in My Rewards. Enjoy your little treat!");await load();
    } catch(e){setNotice(e?.message||"We couldn't redeem that reward.");}
    finally{setLoading(false);}
  };

  const searchMembers = async () => {
    if(!requireUser()) return;
    if(!search.trim()){await load();return;}
    setLoading(true);setNotice("");
    try {
      const [{data:following},{data:followers}]=await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id",user.id),
        supabase.from("follows").select("follower_id").eq("following_id",user.id)
      ]);
      const fset=new Set((followers||[]).map(x=>x.follower_id));
      const {data:mimiProfileId}=await supabase.rpc("get_mimi_profile_id");
      const mutual=(following||[]).map(x=>x.following_id).filter(id=>fset.has(id)&&id!==user.id&&id!==mimiProfileId);
      if(!mutual.length){setMembers([]);return;}
      const {data,error}=await supabase.from("profiles").select("id,username,display_name,bio").in("id",mutual).or("username.ilike.%"+search.replace(/[%_,]/g,"")+"%,display_name.ilike.%"+search.replace(/[%_,]/g,"")+"%");
      if(error) throw error;setMembers(data||[]);
    }catch(e){setNotice(e?.message||"Member search is unavailable.");}
    finally{setLoading(false);}
  };

  const sendMessage = async () => {
    if(!requireUser()||!selectedMember)return;
    const clean=body.trim();
    if(!clean&&!photoFile){setNotice("Write a message or attach a picture first.");return;}
    setLoading(true);setNotice("");
    try{
      let mediaPath=null;
      if(photoFile){
        const ext=(photoFile.name||"photo.jpg").split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
        mediaPath=user.id+"/"+selectedMember.id+"/"+Date.now()+"."+ext;
        const {error:uploadError}=await supabase.storage.from("direct-message-media").upload(mediaPath,photoFile,{contentType:photoFile.type||"image/jpeg",upsert:false});
        if(uploadError)throw uploadError;
      }
      const {error}=await supabase.from("direct_messages").insert({sender_id:user.id,recipient_id:selectedMember.id,body:clean,media_path:mediaPath});
      if(error)throw error;
      setBody("");setPhotoFile(null);setPhotoUrl("");await load();
    }catch(e){setNotice(e?.message||"We couldn't send that message.");}
    finally{setLoading(false);}
  };

  const markMimiRead = async id => {
    const {error}=await supabase.from("mimi_inbox_messages").update({read_at:new Date().toISOString()}).eq("id",id);
    if(!error)setItems(old=>old.map(x=>x.id===id?{...x,read_at:new Date().toISOString()}:x));
  };

  const titleMap = {
    "My Pretty Theory":["YOUR PRIVATE BEAUTY SPACE","Everything you save, learn, and track — together."],
    "My Beauty Journey":["YOUR BEAUTY JOURNEY","A gentle view of your learning, routines, and little milestones."],
    "Glow Bank":["GLOW BANK","Your points, your rewards, and little beauty treats."],
    "My Beauty Journal":["PRIVATE JOURNAL","A space only you can see. Your entries never appear in the Velvet Lounge."],
    "My Beauty Shelf":["MY BEAUTY SHELF","Keep track of products you own, love, or want to try."],
    "My Beauty Moodboard":["MY BEAUTY MOODBOARD","Save looks, colors, and ideas that inspire you."],
    "Beauty Calendar":["BEAUTY CALENDAR","Keep your reminders, appointments, and beauty plans together."],
    "Pretty Check":["PRETTY CHECK-INS","Track how your skin feels over time. This is not a diagnosis."],
    "Ingredient Checker":["INGREDIENT CHECKER","Look up an ingredient and understand what it does in everyday language."],
    "Velvet Messages":["THE VELVET LOUNGE · MESSAGES","Private messages are available only between members who follow each other."],
    "Mimi's Inbox":["A NOTE FROM MIMI","Mimi sends messages and updates. Members cannot reply to this inbox."],
    "Add to Home Screen":["PRETTY THEORY ON YOUR HOME SCREEN","Keep the same icon and address as Pretty Theory receives updates."],
    "Pretty Theory Edit":["THE PRETTY THEORY EDIT","Beauty education, trends, and thoughtful product knowledge."],
    "Beauty of the Week":["BEAUTY OF THE WEEK","A fresh beauty tip, tutorial, or ingredient spotlight."],
    "Mimi's Corner":["MIMI'S CORNER","A little beauty advice, encouragement, and simple explanations from Mimi."]
  };
  const [eyebrow,heading] = titleMap[page] || ["PRETTY THEORY","Your beauty space."];
  const privatePages=["My Beauty Journal","My Beauty Shelf","My Beauty Moodboard","Beauty Calendar","Pretty Check","Velvet Messages","Mimi's Inbox","Glow Bank","My Beauty Journey"];
  const canUse = !!user || !privatePages.includes(page);

  const form = (thirdLabel) => <View style={styles.card}>
    <Text style={styles.label}>{page==="Beauty Calendar"?"EVENT NAME":page==="My Beauty Shelf"?"PRODUCT NAME":page==="My Beauty Moodboard"?"LOOK OR COLLECTION":"ENTRY TITLE"}</Text>
    <TextInput value={title} onChangeText={setTitle} placeholder="Give it a name…" placeholderTextColor={palette.muted} style={styles.input}/>
    {page==="Beauty Shelf" ? null : null}
    {(page==="My Beauty Shelf"||page==="My Beauty Moodboard")&&<><Text style={styles.label}>{page==="My Beauty Shelf"?"CATEGORY":"IMAGE LINK (OPTIONAL)"}</Text><TextInput value={extra} onChangeText={setExtra} placeholder={page==="My Beauty Shelf"?"Skincare, makeup, hair…":"Paste an inspiration image link"} placeholderTextColor={palette.muted} style={styles.input}/></>}
    {page==="Beauty Calendar"&&<><Text style={styles.label}>DATE (YYYY-MM-DD)</Text><TextInput value={eventDate} onChangeText={setEventDate} placeholder="2026-12-31" style={styles.input}/></>}
    {page==="My Beauty Journal"&&Platform.OS==="web"&&React.createElement("input",{type:"file",accept:"image/png,image/jpeg,image/webp",onChange:e=>{const f=e.target.files&&e.target.files[0];if(!f)return;if(f.size>5*1024*1024){setNotice("Choose a journal photo under 5 MB.");return;}setPhotoFile(f);setPhotoUrl(URL.createObjectURL(f));},style:{display:"block",marginBottom:10,fontSize:12}})}
    {page==="My Beauty Journal"&&photoUrl?<Image source={{uri:photoUrl}} style={{width:150,height:130,borderRadius:12,marginBottom:10}}/>:null}
    <Text style={styles.label}>{page==="My Beauty Shelf"?"NOTES":page==="Beauty Calendar"?"DETAILS":"YOUR NOTES"}</Text>
    <TextInput value={body} onChangeText={setBody} placeholder="Write a few details…" placeholderTextColor={palette.muted} multiline style={[styles.input,{minHeight:94,textAlignVertical:"top"}]}/>
    <Pressable onPress={addItem} disabled={loading} style={styles.button}><Text style={styles.buttonText}>{loading?"Saving…":"Save"}</Text></Pressable>
  </View>;

  const renderList = (table) => items.map(item=><View key={item.id} style={styles.card}>
    <View style={styles.row}><Text style={styles.cardTitle}>{item.title||item.product_name||"Saved item"}</Text><Pressable onPress={()=>removeItem(table,item.id)}><Text style={{color:palette.rose,fontSize:11,fontWeight:"700"}}>Remove</Text></Pressable></View>
    {item.category?<Text style={styles.chip}>{item.category.toUpperCase()}</Text>:null}
    {item.event_date?<Text style={styles.chip}>{item.event_date}</Text>:null}
    {item.image_url||item.photo_url?<Image source={{uri:item.image_url||item.photo_url}} style={{width:"100%",height:180,borderRadius:12,marginBottom:10}} resizeMode="cover"/>:null}
    <Text style={styles.copy}>{item.content||item.notes||""}</Text>
    {item.created_at?<Text style={[styles.copy,{marginTop:8,fontSize:10}]}>{new Date(item.created_at).toLocaleDateString()}</Text>:null}
  </View>);

  const renderContent = () => {
    if(page==="My Pretty Theory") return <View style={styles.card}>
      {pageTitles.filter(x=>x!=="My Pretty Theory").map((p)=><Pressable key={p} onPress={()=>onNavigate(p)} style={{paddingVertical:13,borderBottomWidth:1,borderBottomColor:palette.line}}><View style={styles.row}><Text style={{fontSize:14,color:palette.wine,fontWeight:"700"}}>{p}</Text><Text style={{color:palette.rose}}>›</Text></View></Pressable>)}
    </View>;
    if(page==="Glow Bank") return <>
      <View style={[styles.card,{backgroundColor:palette.deep,borderColor:palette.deep}]}>
        <Text style={[styles.chip,{color:"#E9C8C9"}]}>YOUR GLOW POINTS</Text>
        <Text style={{fontSize:38,color:palette.cream,fontFamily:"Georgia"}}>{balance} ✦</Text>
        <Text style={{fontSize:12,lineHeight:19,color:"#F0DFDE"}}>Earn points through Skin Rituals and eligible learning activities. Rewards are digital and designed to be attainable.</Text>
      </View>
      <Text style={styles.label}>THE GLOW BANK BOUTIQUE</Text>
      {rewards.map(r=><View key={r.id} style={styles.card}><Text style={styles.cardTitle}>{r.title}</Text><Text style={styles.copy}>{r.detail}</Text><View style={[styles.row,{marginTop:10}]}><Text style={styles.chip}>{r.cost} GP</Text><Pressable onPress={()=>redeem(r)} disabled={loading||balance<r.cost} style={[styles.button,{opacity:balance<r.cost?0.45:1}]}><Text style={styles.buttonText}>Redeem</Text></Pressable></View></View>)}
      <View style={styles.card}><Text style={styles.cardTitle}>Gift cards</Text><Text style={styles.copy}>Target, Sally Beauty, and other gift cards will appear when Pretty Theory has a verified rewards delivery partner and funded rewards balance. No gift card is being promised or charged for yet.</Text></View>
      <Text style={styles.label}>MY REWARDS</Text>
      {items.length?items.map(x=><View key={x.id} style={styles.card}><Text style={styles.cardTitle}>{rewards.find(r=>r.id===x.reward_id)?.title||x.reward_id}</Text><Text style={styles.copy}>{x.points_spent} GP · {new Date(x.created_at).toLocaleDateString()}</Text></View>):<Text style={styles.copy}>Your claimed rewards will show here.</Text>}
    </>;
    if(page==="My Beauty Journal") return <>
      <View style={styles.notice}><Text style={styles.copy}>PRIVATE BY DEFAULT. Only your account can read these entries. They are never shared to the Velvet Lounge.</Text></View>
      {form()}
      {renderList("beauty_journal_entries")}
    </>;
    if(page==="My Beauty Shelf") return <>{form()}{renderList("beauty_shelf_items")}</>;
    if(page==="My Beauty Moodboard") return <>{form()}{renderList("beauty_moodboard_items")}</>;
    if(page==="Beauty Calendar") return <>{form()}{renderList("beauty_calendar_events")}</>;
    if(page==="Pretty Check") return <>
      <View style={styles.card}>
        {[[ "How does your skin feel today?",checkMood,setCheckMood,["Comfortable","Tight","Itchy","Sensitive","Not sure"]],[ "How does your skin look by midday?",checkOil,setCheckOil,["Balanced","Oily","Dry","Combination","Not sure"]],[ "Any dry or flaky areas?",checkDry,setCheckDry,["No","A little","Yes"]],[ "Any breakouts?",checkBreakouts,setCheckBreakouts,["None","A little","Some","A lot"]]].map(([label,value,setter,options])=><View key={label}><Text style={styles.label}>{label.toUpperCase()}</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:7}}>{options.map(o=><Pressable key={o} onPress={()=>setter(o)} style={{padding:9,borderRadius:18,borderWidth:1,borderColor:value===o?palette.wine:palette.line,backgroundColor:value===o?palette.blush:palette.white}}><Text style={{fontSize:11,color:palette.wine}}>{o}</Text></Pressable>)}</View></View>)}
        <Text style={styles.label}>OPTIONAL NOTES</Text><TextInput value={body} onChangeText={setBody} multiline placeholder="Anything you noticed today…" style={[styles.input,{minHeight:80,textAlignVertical:"top"}]}/>
        <Pressable onPress={async()=>{if(!requireUser())return;const {error}=await supabase.from("beauty_checkins").insert({user_id:user.id,skin_feel:checkMood,oiliness:checkOil,dryness:checkDry,breakouts:checkBreakouts,notes:body.trim()});if(error)setNotice(error.message);else{setBody("");setNotice("Your check-in is saved to your private Beauty Journey.");await load();}}} style={styles.button}><Text style={styles.buttonText}>Save check-in</Text></Pressable>
      </View>
      {items.map(x=><View key={x.id} style={styles.card}><Text style={styles.chip}>{new Date(x.created_at).toLocaleDateString()}</Text><Text style={styles.cardTitle}>{x.skin_feel} · {x.oiliness}</Text><Text style={styles.copy}>Dryness: {x.dryness} · Breakouts: {x.breakouts}</Text>{x.notes?<Text style={styles.copy}>{x.notes}</Text>:null}</View>)}
    </>;
    if(page==="Ingredient Checker") return <>
      <TextInput value={search} onChangeText={setSearch} placeholder="Search an ingredient…" placeholderTextColor={palette.muted} style={styles.input}/>
      {ingredients.filter(x=>x.name.toLowerCase().includes(search.toLowerCase())).map(x=><Pressable key={x.name} onPress={()=>setSelectedIngredient(x)} style={styles.card}><Text style={styles.cardTitle}>{x.name}</Text><Text style={styles.copy}>{x.what}</Text></Pressable>)}
      {selectedIngredient?<View style={[styles.card,{borderColor:palette.gold,borderWidth:1.5}]}>
        <View style={styles.row}><Text style={styles.cardTitle}>{selectedIngredient.name}</Text><Pressable onPress={()=>setSelectedIngredient(null)}><Text style={{color:palette.rose}}>Close</Text></Pressable></View>
        {[[ "What it is",selectedIngredient.what ],[ "What it does",selectedIngredient.does ],[ "How it may help",selectedIngredient.helps ],[ "Who commonly uses it",selectedIngredient.who ],[ "Where it appears",selectedIngredient.where ],[ "How it is commonly used",selectedIngredient.use ],[ "Things to know",selectedIngredient.care ]].map(([h,v])=><View key={h}><Text style={styles.label}>{h.toUpperCase()}</Text><Text style={styles.copy}>{v}</Text></View>)}
        <View style={{backgroundColor:palette.pale,borderRadius:12,padding:12,marginTop:12}}><Text style={styles.chip}>MIMI'S TIP</Text><Text style={styles.copy}>An ingredient name is only one part of the story. The product formula and how your skin responds matter too.</Text></View>
      </View>:null}
    </>;
    if(page==="Velvet Messages") return <>
      {!selectedMember?<><TextInput value={search} onChangeText={setSearch} placeholder="Search mutual followers…" placeholderTextColor={palette.muted} style={styles.input}/><Pressable onPress={searchMembers} style={styles.button}><Text style={styles.buttonText}>Find mutual followers</Text></Pressable>{members.map(m=><Pressable key={m.id} onPress={()=>{setSelectedMember(m);setBody("");}} style={styles.card}><Text style={styles.cardTitle}>{m.display_name||"Beauty member"}</Text><Text style={styles.copy}>@{m.username}</Text></Pressable>)}<Text style={styles.copy}>You can only message someone when you follow each other. Unfollowing or blocking ends access to the conversation.</Text></>:<>
        <Pressable onPress={()=>{setSelectedMember(null);setMessages([]);}}><Text style={{color:palette.rose,fontWeight:"700",marginBottom:12}}>← Back to mutual followers</Text></Pressable>
        <View style={styles.card}><Text style={styles.cardTitle}>{selectedMember.display_name||"Beauty member"}</Text><Text style={styles.copy}>@{selectedMember.username}</Text></View>
        {messages.map(m=><View key={m.id} style={[styles.card,{alignSelf:m.sender_id===user.id?"flex-end":"stretch",maxWidth:"92%",backgroundColor:m.sender_id===user.id?palette.pale:palette.white}]}>{m.body?<Text style={styles.copy}>{m.body}</Text>:null}{m.media_url?<Image source={{uri:m.media_url}} style={{width:210,height:190,borderRadius:12}} resizeMode="cover"/>:null}<Text style={[styles.copy,{fontSize:9,marginTop:7}]}>{new Date(m.created_at).toLocaleString()}</Text></View>)}
        <TextInput value={body} onChangeText={setBody} multiline placeholder="Write a kind message…" placeholderTextColor={palette.muted} style={[styles.input,{minHeight:75,textAlignVertical:"top"}]}/>
        {Platform.OS==="web"?React.createElement("input",{type:"file",accept:"image/png,image/jpeg,image/webp",onChange:e=>{const f=e.target.files&&e.target.files[0];if(f){if(f.size>4*1024*1024){setNotice("Choose an image under 4 MB.");return;}setPhotoFile(f);setPhotoUrl(URL.createObjectURL(f));}},style:{display:"block",marginBottom:10,fontSize:12}}):null}
        {photoUrl?<Image source={{uri:photoUrl}} style={{width:150,height:130,borderRadius:12,marginBottom:10}}/>:null}
        <Pressable onPress={sendMessage} disabled={loading} style={styles.button}><Text style={styles.buttonText}>Send message</Text></Pressable>
      </>}
    </>;
    if(page==="Mimi's Inbox") return items.length?items.map(m=><Pressable key={m.id} onPress={()=>markMimiRead(m.id)} style={[styles.card,{borderColor:m.read_at?palette.line:palette.gold}]}><Text style={styles.chip}>MIMI · {m.message_type||"A LITTLE NOTE"}</Text><Text style={styles.cardTitle}>{m.title}</Text><Text style={styles.copy}>{m.body}</Text><Text style={[styles.copy,{fontSize:9,marginTop:8}]}>{new Date(m.created_at).toLocaleDateString()} {m.read_at?"· Read":"· Tap to mark read"}</Text></Pressable>):<View style={styles.card}><Text style={styles.cardTitle}>Mimi's notes will show here.</Text><Text style={styles.copy}>Mimi can send one-way welcome notes, beauty tips, and Pretty Theory announcements. Members cannot reply to this inbox.</Text></View>;
    if(page==="My Beauty Journey") return <>
      <View style={[styles.card,{backgroundColor:palette.deep,borderColor:palette.deep}]}><Text style={[styles.chip,{color:"#E9C8C9"}]}>YOUR GLOW POINTS</Text><Text style={{fontSize:34,color:palette.cream}}>{balance} ✦</Text><Text style={{fontSize:12,color:"#F0DFDE"}}>Your learning and routine milestones, without a skin score.</Text></View>
      {items.map((x,i)=>x.kind==="ritual"?<View key={i} style={styles.card}><Text style={styles.cardTitle}>Skin Rituals</Text><Text style={styles.copy}>{x.streak||0} day streak · Last completed {x.last_completed_date||"not yet"}</Text></View>:x.kind==="checkin"?<View key={i} style={styles.card}><Text style={styles.cardTitle}>Pretty Check</Text><Text style={styles.copy}>{x.latest?"Latest check-in: "+new Date(x.latest.created_at).toLocaleDateString():"No check-ins yet"}</Text></View>:<View key={i} style={styles.card}><Text style={styles.cardTitle}>Glow Bank</Text><Text style={styles.copy}>{x.count} rewards claimed</Text></View>)}
    </>;
    if(page==="Add to Home Screen") return <View style={styles.card}><Text style={styles.cardTitle}>On iPhone</Text><Text style={styles.copy}>Open prettytheory.me in Safari, tap Share, choose Add to Home Screen, then tap Add. Your icon stays the same as Pretty Theory updates.</Text><View style={styles.divider}/><Text style={styles.cardTitle}>On Android</Text><Text style={styles.copy}>Open prettytheory.me in Chrome, open the browser menu, then choose Install app or Add to Home screen.</Text><View style={styles.divider}/><Text style={styles.copy}>For a fresh update, reopen the home-screen app or tap Update when Pretty Theory lets you know a new version is ready.</Text></View>;
    if(page==="Mimi's Corner") return <View style={styles.card}><Text style={styles.chip}>A NOTE FROM MIMI</Text><Text style={styles.cardTitle}>Beauty should feel like you.</Text><Text style={styles.copy}>Start with what you already have. Learn one small thing at a time. You do not need a ten-step routine or a full makeup bag to feel good in your own style.</Text><View style={styles.divider}/><Text style={styles.cardTitle}>Mimi's gentle reminders</Text>{["Patch-test new skincare and introduce one new product at a time.","Makeup is personal. There is no one correct way to do it.","If a product stings or burns, rinse it off and stop using it.","Your skin does not need to look perfect to deserve care."].map(t=><Text key={t} style={[styles.copy,{marginBottom:9}]}>✦  {t}</Text>)}</View>;
    if(page==="Pretty Theory Edit"||page==="Beauty of the Week") return <View style={styles.card}><Text style={styles.chip}>{page==="Beauty of the Week"?"THIS WEEK'S FEATURE":"THE EDIT"}</Text><Text style={styles.cardTitle}>{page==="Beauty of the Week"?"The gentle reset: cleanse, moisturize, protect":"Beauty, made easier to understand."}</Text><Text style={styles.copy}>{page==="Beauty of the Week"?"A simple routine can be enough. Choose a gentle cleanser, a moisturizer that feels comfortable, and broad-spectrum SPF 30+ during the day. Keep changes gradual and pay attention to how your skin feels.":"A growing library of beginner-friendly skincare, makeup, ingredient and product education. New features and articles will be clearly labelled as they are published."}</Text></View>;
    return null;
  };

  return <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="always">
    <Text style={styles.eyebrow}>{eyebrow}</Text>
    <Text style={styles.heading}>{heading}</Text>
    {notice?<Text style={styles.notice}>{notice}</Text>:null}
    {!canUse?<View style={styles.card}><Text style={styles.cardTitle}>Sign in to continue</Text><Text style={styles.copy}>Your private space is only available after you sign in to your Pretty Theory account.</Text><Pressable onPress={()=>onNavigate("Account")} style={styles.button}><Text style={styles.buttonText}>Sign in / Create account</Text></Pressable></View>:renderContent()}
    {loading?<Text style={styles.copy}>Loading…</Text>:null}
  </ScrollView>;
}
