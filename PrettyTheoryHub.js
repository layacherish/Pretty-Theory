import React, { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, TextInput, ScrollView, Image, Platform } from "react-native";

const palette = { wine:"#641D32", deep:"#451321", burgundy:"#7D2944", cream:"#FAF6F1", blush:"#EAD9D7", pale:"#F3E8E4", rose:"#B97882", ink:"#321B21", muted:"#806D70", white:"#FFFFFF", line:"#E8D9D5", gold:"#C6A16B" };
const card = { backgroundColor:palette.white, borderWidth:1, borderColor:palette.line, borderRadius:18, padding:16, marginBottom:14 };
const heading = { fontSize:27, lineHeight:34, color:palette.wine, fontFamily:"Georgia", marginBottom:8 };
const copy = { fontSize:13, lineHeight:20, color:palette.muted, marginBottom:14 };
const button = { backgroundColor:palette.wine, borderRadius:13, paddingVertical:12, paddingHorizontal:15, alignItems:"center", justifyContent:"center" };
const buttonText = { color:palette.white, fontSize:12, fontWeight:"800" };
const input = { backgroundColor:palette.white, borderWidth:1, borderColor:palette.line, borderRadius:12, padding:12, color:palette.ink, fontSize:14, marginBottom:10, minHeight:44 };
const tag = { borderWidth:1, borderColor:palette.line, backgroundColor:palette.white, borderRadius:20, paddingVertical:8, paddingHorizontal:12, marginRight:7, marginBottom:8 };
const tagOn = { backgroundColor:palette.wine, borderColor:palette.wine };
const tagText = { fontSize:11, color:palette.wine, fontWeight:"700" };
const titleSmall = { color:palette.wine, fontSize:15, fontWeight:"800", marginBottom:7 };
const row = { flexDirection:"row", alignItems:"center", flexWrap:"wrap" };

function Choice({label, active, onPress}) {
  return <Pressable onPress={onPress} style={[tag, active && tagOn]}><Text style={[tagText, active && {color:palette.white}]}>{label}</Text></Pressable>;
}
function Field({value,onChangeText,placeholder,multiline}) {
  return <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={palette.muted} multiline={multiline} style={[input,multiline&&{minHeight:84,textAlignVertical:"top"}]} />;
}

export default function PrettyTheoryHub({ user, supabase, initialSection="Skin Rituals", onSectionChange }) {
  const [section,setSection] = useState(initialSection);
  const [memory,setMemory] = useState({version:1,products:[],skinProfile:{},rituals:{completed:[],points:0,unlocked:[]},looks:[],calendar:[],journal:[],moodboard:[]});
  const [loaded,setLoaded] = useState(false);
  const [notice,setNotice] = useState("");
  const [kind,setKind] = useState("Skincare");
  const [brand,setBrand] = useState("");
  const [productName,setProductName] = useState("");
  const [productNotes,setProductNotes] = useState("");
  const [productImage,setProductImage] = useState("");
  const [game,setGame] = useState("Skincare World");
  const [activity,setActivity] = useState("Build a Routine");
  const [selectedProducts,setSelectedProducts] = useState([]);
  const [gameDone,setGameDone] = useState(false);
  const [lookName,setLookName] = useState("");
  const [lookStyle,setLookStyle] = useState("Soft glam");
  const [calendarTitle,setCalendarTitle] = useState("");
  const [calendarDate,setCalendarDate] = useState("");
  const [calendarType,setCalendarType] = useState("Skincare reminder");
  const [calendarNotes,setCalendarNotes] = useState("");
  const [journalText,setJournalText] = useState("");
  const [moodText,setMoodText] = useState("");
  const [moodCategory,setMoodCategory] = useState("Makeup");

  useEffect(()=>{
    let active=true;
    const load=async()=>{
      try {
        const {data:{user:current}}=await supabase.auth.getUser();
        const saved=current?.user_metadata?.pretty_theory_memory || user?.user_metadata?.pretty_theory_memory;
        if(active && saved && typeof saved==="object") setMemory(m=>({...m,...saved,products:Array.isArray(saved.products)?saved.products:[],looks:Array.isArray(saved.looks)?saved.looks:[],calendar:Array.isArray(saved.calendar)?saved.calendar:[],journal:Array.isArray(saved.journal)?saved.journal:[],moodboard:Array.isArray(saved.moodboard)?saved.moodboard:[],rituals:{completed:[],points:0,unlocked:[],...(saved.rituals||{})}}));
      } catch {}
      if(active) setLoaded(true);
    };
    load();
    return ()=>{active=false;};
  },[supabase,user?.id]);

  const saveMemory=async(next)=>{
    setMemory(next);
    setNotice("Saving your beauty space…");
    try {
      const {error}=await supabase.auth.updateUser({data:{pretty_theory_memory:next}});
      if(error) throw error;
      setNotice("Saved to your Pretty Theory account ♡");
    } catch(error) {
      setNotice("This couldn't sync to your account yet. Please try again. "+(error?.message||""));
    }
  };
  const navigate=(name)=>{setSection(name);onSectionChange?.(name);setNotice("");};
  const products=memory.products||[];
  const owned=products.filter(p=>p.kind===kind);
  const activities=game==="Skincare World"
    ? ["Build a Routine","Ingredient Match","Skin Barrier Rescue","Product Match","Routine Rescue","What's My Skin Asking For?"]
    : ["Create a Look","Blend It Out","Foundation Match","Makeup Order","Finish Finder","Under-eye Coverage Studio"];
  const addProduct=async()=>{
    if(!productName.trim()){setNotice("Add the exact product name first.");return;}
    const item={id:Date.now().toString(),kind,brand:brand.trim(),name:productName.trim(),notes:productNotes.trim(),image:productImage||"",createdAt:new Date().toISOString()};
    await saveMemory({...memory,products:[item,...products]});
    setBrand("");setProductName("");setProductNotes("");setProductImage("");
  };
  const removeProduct=async(id)=>saveMemory({...memory,products:products.filter(p=>p.id!==id)});
  const completeActivity=async()=>{
    if(gameDone)return;
    const key=game+" · "+activity;
    const completed=[...(memory.rituals?.completed||[])];
    const alreadyCompleted=completed.includes(key);
    if(!alreadyCompleted) completed.push(key);
    await saveMemory({...memory,rituals:{...(memory.rituals||{}),completed,points:(memory.rituals?.points||0)+(alreadyCompleted?0:10),unlocked:[...new Set([...(memory.rituals?.unlocked||[]),"First Glow"]) ]}});
    setGameDone(true);
    setNotice(alreadyCompleted?"You've already earned points for this activity. Replay it anytime!":"You did it! +10 Glow Points ✦");
  };
  const saveLook=async()=>{
    if(!lookName.trim()){setNotice("Give your look a name first.");return;}
    await saveMemory({...memory,looks:[{id:Date.now().toString(),name:lookName.trim(),style:lookStyle,createdAt:new Date().toISOString()},...(memory.looks||[])]});
    setLookName("");
    setNotice("Your look is saved in your Beauty Gallery ♡");
  };
  const addCalendar=async()=>{
    if(!calendarTitle.trim()||!calendarDate.trim()){setNotice("Add a title and date for your beauty plan.");return;}
    await saveMemory({...memory,calendar:[{id:Date.now().toString(),title:calendarTitle.trim(),date:calendarDate.trim(),type:calendarType,notes:calendarNotes.trim()},...(memory.calendar||[])]});
    setCalendarTitle("");setCalendarDate("");setCalendarNotes("");
  };
  const addJournal=async()=>{
    if(!journalText.trim()){setNotice("Write a little note first.");return;}
    await saveMemory({...memory,journal:[{id:Date.now().toString(),text:journalText.trim(),createdAt:new Date().toISOString()},...(memory.journal||[])]});
    setJournalText("");
  };
  const addMood=async()=>{
    if(!moodText.trim()){setNotice("Add an inspiration idea first.");return;}
    await saveMemory({...memory,moodboard:[{id:Date.now().toString(),text:moodText.trim(),category:moodCategory,createdAt:new Date().toISOString()},...(memory.moodboard||[])]});
    setMoodText("");
  };
  const uploadProduct=()=>{
    if(Platform.OS!=="web"||typeof document==="undefined")return;
    const picker=document.getElementById("pretty-theory-product-photo");
    picker?.click();
  };
  const filePicker=Platform.OS==="web"&&typeof document!=="undefined" ? React.createElement("input",{id:"pretty-theory-product-photo",type:"file",accept:"image/png,image/jpeg,image/webp",style:{display:"none"},onChange:e=>{
    const file=e.target.files?.[0];if(!file)return;
    if(file.size>150000){setNotice("Choose a product photo under 150 KB so your saved beauty shelf stays lightweight.");return;}
    const reader=new FileReader();reader.onload=()=>setProductImage(String(reader.result||""));reader.readAsDataURL(file);
  }}) : null;

  if(!loaded) return <View style={{padding:24}}><Text style={copy}>Opening your saved beauty space…</Text></View>;

  const nav=["Skin Rituals","My Beauty Shelf","Beauty Calendar","Beauty Journal","Moodboard","Beauty Cam"];
  return <ScrollView style={{flex:1}} contentContainerStyle={{padding:24,maxWidth:980,width:"100%",alignSelf:"center"}} keyboardShouldPersistTaps="always">
    <View style={{marginBottom:20}}>
      <Text style={{fontSize:10,letterSpacing:2,color:palette.rose,fontWeight:"800",marginBottom:7}}>PRETTY THEORY · YOUR PERSONAL BEAUTY SPACE</Text>
      <Text style={heading}>{section==="Skin Rituals"?"Skin Rituals":section}</Text>
      <Text style={copy}>Mimi remembers your saved products, creations, and plans so you can pick up right where you left off.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingBottom:10}}>
        {nav.map(n=><Choice key={n} label={n} active={section===n} onPress={()=>navigate(n)}/>)}
      </ScrollView>
      {!!notice&&<View style={{backgroundColor:palette.pale,borderRadius:12,padding:11,marginTop:5}}><Text style={{fontSize:11,color:palette.wine}}>{notice}</Text></View>}
    </View>

    {section==="Skin Rituals" && <>
      <View style={[card,{backgroundColor:palette.deep,borderColor:palette.gold}]}>
        <Text style={{fontSize:10,letterSpacing:2,color:"#EAD9D7",fontWeight:"800"}}>MIMI'S BEAUTY GAME</Text>
        <Text style={{fontSize:25,color:palette.cream,fontFamily:"Georgia",marginTop:8}}>Play your way, pretty.</Text>
        <Text style={{fontSize:12,color:"#F1DDDF",lineHeight:19,marginTop:7}}>No homework, no pressure, no losing points for taking a break. Choose a world and use the products you really own.</Text>
        <View style={{flexDirection:"row",gap:10,marginTop:16}}>
          <View style={{backgroundColor:"#FFFFFF18",padding:12,borderRadius:12,flex:1}}><Text style={{fontSize:9,color:"#EAD9D7",fontWeight:"800"}}>GLOW POINTS</Text><Text style={{fontSize:23,color:palette.white}}>{memory.rituals?.points||0} ✦</Text></View>
          <View style={{backgroundColor:"#FFFFFF18",padding:12,borderRadius:12,flex:1}}><Text style={{fontSize:9,color:"#EAD9D7",fontWeight:"800"}}>ACTIVITIES TRIED</Text><Text style={{fontSize:23,color:palette.white}}>{memory.rituals?.completed?.length||0}</Text></View>
        </View>
      </View>
      <View style={card}>
        <Text style={titleSmall}>Choose your world</Text>
        <View style={row}><Choice label="Skincare World" active={game==="Skincare World"} onPress={()=>{setGame("Skincare World");setKind("Skincare");setActivity("Build a Routine");setGameDone(false);setSelectedProducts([]);}}/><Choice label="Makeup World" active={game==="Makeup World"} onPress={()=>{setGame("Makeup World");setKind("Makeup");setActivity("Create a Look");setGameDone(false);setSelectedProducts([]);}}/></View>
        <Text style={titleSmall}>Pick an activity</Text>
        <View style={row}>{activities.map(a=><Choice key={a} label={a} active={activity===a} onPress={()=>{setActivity(a);setGameDone(false);}}/>)}</View>
        <Text style={titleSmall}>Mimi's product tray · {game==="Skincare World"?"your skincare":"your makeup"}</Text>
        <Text style={copy}>Choose only from products you've added to My Beauty Shelf. Mimi won't silently swap in a different product.</Text>
        {owned.length===0?<Text style={copy}>Your {kind.toLowerCase()} shelf is empty. Add your exact products in My Beauty Shelf; you can still explore the game without them.</Text>:<View style={row}>{owned.map(p=><Choice key={p.id} label={(p.brand?p.brand+" ":"")+p.name} active={selectedProducts.includes(p.id)} onPress={()=>setSelectedProducts(old=>old.includes(p.id)?old.filter(x=>x!==p.id):[...old,p.id])}/>)}</View>}
        <Pressable onPress={()=>navigate("My Beauty Shelf")} style={[button,{marginTop:5,backgroundColor:palette.pale}]}><Text style={[buttonText,{color:palette.wine}]}>＋ Add or update my products</Text></Pressable>
        {game==="Skincare World" ? <View style={{marginTop:18,backgroundColor:palette.pale,borderRadius:14,padding:14}}>
          <Text style={titleSmall}>Mimi says ♡</Text>
          <Text style={{fontSize:13,lineHeight:20,color:palette.ink}}>Let's build a routine with the products you selected. Put cleanser first, then any treatment that belongs in your routine, moisturizer, and sunscreen in the morning. Always follow each product's own directions. If you haven't added products yet, Mimi can teach with general examples without pretending you own them.</Text>
          <Text style={{fontSize:10,color:palette.muted,marginTop:8}}>Selected products: {selectedProducts.length?selectedProducts.map(id=>products.find(p=>p.id===id)?.name).filter(Boolean).join(", "):"None selected yet"}</Text>
        </View> : <View style={{marginTop:18,backgroundColor:palette.pale,borderRadius:14,padding:14}}>
          <Text style={titleSmall}>Mimi says ♡</Text>
          <Text style={{fontSize:13,lineHeight:20,color:palette.ink}}>{activity==="Under-eye Coverage Studio"?"Let's work with your actual concealer and corrector. Learn placement for dark circles, puffiness, hollowness, and folds; try peach or orange corrector only when it suits the depth and undertone of the discoloration. Use thin layers, blend gently, and set only where needed.": "Let's create a look with your own makeup. Choose the products you selected, then practice application order, blending, finish, and coverage. If a shade or product isn't clear, Mimi asks instead of guessing."}</Text>
          <Text style={{fontSize:10,color:palette.muted,marginTop:8}}>Selected products: {selectedProducts.length?selectedProducts.map(id=>products.find(p=>p.id===id)?.name).filter(Boolean).join(", "):"None selected yet"}</Text>
        </View>}
        <Pressable onPress={completeActivity} style={[button,{marginTop:14,opacity:gameDone?.55:1}]}><Text style={buttonText}>{gameDone?"Activity completed ✓":"+10 Glow Points · Complete activity"}</Text></Pressable>
      </View>
      <View style={card}>
        <Text style={titleSmall}>Mimi's Beauty Cam</Text>
        <Text style={copy}>Save your own makeup creations. You can choose to share them to Velvet Lounge separately.</Text>
        <Field value={lookName} onChangeText={setLookName} placeholder="Name your look"/>
        <View style={row}>{["Natural","Soft glam","Full glam","Bold","Everyday"].map(v=><Choice key={v} label={v} active={lookStyle===v} onPress={()=>setLookStyle(v)}/>)}</View>
        <Pressable onPress={saveLook} style={button}><Text style={buttonText}>Save to my Beauty Gallery ♡</Text></Pressable>
        {(memory.looks||[]).slice(0,8).map(l=><View key={l.id} style={{paddingVertical:10,borderBottomWidth:1,borderColor:palette.line}}><Text style={{color:palette.wine,fontWeight:"800",fontSize:12}}>{l.name}</Text><Text style={{color:palette.muted,fontSize:10}}>{l.style}</Text></View>)}
      </View>
      <View style={card}><Text style={titleSmall}>Under-eye coverage for everybody</Text><Text style={copy}>Learn makeup techniques for dark circles, puffiness, hollowness, folds, and discoloration across skin tones and experience levels. Eye bags are normal; makeup is optional and there is no one correct under-eye shape.</Text><Text style={{fontSize:12,color:palette.ink,lineHeight:20}}>• Use thin layers instead of piling on concealer.{"\n"}• Match corrector color to the discoloration and skin depth; peach/orange tones may help some blue or purple shadows, while not everyone needs a corrector.{"\n"}• Place product where coverage is needed rather than automatically covering the entire under-eye.{"\n"}• Try flexible, hydrating formulas for dry or creased areas; use powder sparingly.{"\n"}• For puffiness, makeup can soften shadows but cannot remove a physical bag. Be gentle and avoid applying products into the eye.</Text></View>
    </>}

    {section==="My Beauty Shelf" && <>
      <View style={card}><Text style={titleSmall}>Add products you actually own</Text><Text style={copy}>Add the exact brand and product name. Mimi will use these saved items in Skin Rituals and your personalized beauty plans. A clear product photo helps confirm the version.</Text>
        <View style={row}><Choice label="Skincare" active={kind==="Skincare"} onPress={()=>setKind("Skincare")}/><Choice label="Makeup" active={kind==="Makeup"} onPress={()=>setKind("Makeup")}/></View>
        <Field value={brand} onChangeText={setBrand} placeholder="Brand (e.g. CeraVe)"/>
        <Field value={productName} onChangeText={setProductName} placeholder="Exact product name and version"/>
        <Field value={productNotes} onChangeText={setProductNotes} placeholder="Optional notes, shade, size, or how you use it"/>
        <Pressable onPress={uploadProduct} style={[button,{backgroundColor:palette.pale,marginBottom:10}]}><Text style={[buttonText,{color:palette.wine}]}>＋ Add a product photo</Text></Pressable>
        {filePicker}
        {productImage?<View style={{marginBottom:12}}><Image source={{uri:productImage}} style={{width:104,height:104,borderRadius:12}}/><Text style={{fontSize:10,color:palette.muted,marginTop:4}}>Photo ready to save with this product</Text></View>:null}
        <Pressable onPress={addProduct} style={button}><Text style={buttonText}>Save to My Beauty Shelf</Text></Pressable>
      </View>
      {["Skincare","Makeup"].map(k=><View key={k} style={card}><Text style={titleSmall}>{k} · {products.filter(p=>p.kind===k).length}</Text>{products.filter(p=>p.kind===k).length===0?<Text style={copy}>No products added yet.</Text>:products.filter(p=>p.kind===k).map(p=><View key={p.id} style={{flexDirection:"row",gap:10,paddingVertical:10,borderBottomWidth:1,borderColor:palette.line,alignItems:"center"}}>{p.image?<Image source={{uri:p.image}} style={{width:48,height:48,borderRadius:9}}/>:null}<View style={{flex:1}}><Text style={{fontSize:12,color:palette.wine,fontWeight:"800"}}>{p.brand} {p.name}</Text>{!!p.notes&&<Text style={{fontSize:10,color:palette.muted}}>{p.notes}</Text>}</View><Pressable onPress={()=>removeProduct(p.id)}><Text style={{fontSize:10,color:palette.rose,fontWeight:"800"}}>Remove</Text></Pressable></View>)}</View>)}
    </>}

    {section==="Beauty Calendar" && <>
      <View style={card}><Text style={titleSmall}>Your beauty planner — no appointment booking</Text><Text style={copy}>Organize skincare reminders, makeup plans, product restocks, personal goals, and special-event looks. Reminders are optional; missing a day never costs points.</Text>
        <View style={row}>{["Skincare reminder","Makeup plan","Restock reminder","Beauty goal","Special event"].map(v=><Choice key={v} label={v} active={calendarType===v} onPress={()=>setCalendarType(v)}/>)}</View>
        <Field value={calendarTitle} onChangeText={setCalendarTitle} placeholder="What do you want to remember?"/>
        <Field value={calendarDate} onChangeText={setCalendarDate} placeholder="Date (YYYY-MM-DD)"/>
        <Field value={calendarNotes} onChangeText={setCalendarNotes} placeholder="Optional details or reminder notes" multiline/>
        <Pressable onPress={addCalendar} style={button}><Text style={buttonText}>Add to my Beauty Calendar</Text></Pressable>
      </View>
      <View style={card}><Text style={titleSmall}>Upcoming beauty plans</Text>{(memory.calendar||[]).length===0?<Text style={copy}>Your calendar is clear. Add a reminder or beauty plan whenever you like.</Text>:(memory.calendar||[]).map(e=><View key={e.id} style={{paddingVertical:11,borderBottomWidth:1,borderColor:palette.line}}><Text style={{fontSize:10,color:palette.rose,fontWeight:"800"}}>{e.date} · {e.type}</Text><Text style={{fontSize:14,color:palette.wine,fontWeight:"800",marginTop:3}}>{e.title}</Text>{!!e.notes&&<Text style={{fontSize:11,color:palette.muted,marginTop:3}}>{e.notes}</Text>}<Pressable onPress={()=>saveMemory({...memory,calendar:memory.calendar.filter(x=>x.id!==e.id)})}><Text style={{fontSize:10,color:palette.rose,marginTop:7}}>Remove</Text></Pressable></View>)}</View>
    </>}

    {section==="Beauty Journal" && <>
      <View style={card}><Text style={titleSmall}>A private place for your beauty notes</Text><Field value={journalText} onChangeText={setJournalText} placeholder="How did a product feel? What routine change did you try? What do you want to remember?" multiline/><Pressable onPress={addJournal} style={button}><Text style={buttonText}>Save journal note ♡</Text></Pressable></View>
      <View style={card}><Text style={titleSmall}>Your saved notes</Text>{(memory.journal||[]).length===0?<Text style={copy}>Your journal is waiting for your first note.</Text>:(memory.journal||[]).map(n=><View key={n.id} style={{paddingVertical:10,borderBottomWidth:1,borderColor:palette.line}}><Text style={{fontSize:12,color:palette.ink,lineHeight:19}}>{n.text}</Text><Pressable onPress={()=>saveMemory({...memory,journal:memory.journal.filter(x=>x.id!==n.id)})}><Text style={{fontSize:10,color:palette.rose,marginTop:6}}>Delete note</Text></Pressable></View>)}</View>
    </>}

    {section==="Moodboard" && <>
      <View style={card}><Text style={titleSmall}>Save your beauty inspiration</Text><View style={row}>{["Makeup","Hair","Nails","Outfits","Skincare","Products"].map(v=><Choice key={v} label={v} active={moodCategory===v} onPress={()=>setMoodCategory(v)}/>)}</View><Field value={moodText} onChangeText={setMoodText} placeholder="Add a look, product, link, or inspiration note…"/><Pressable onPress={addMood} style={button}><Text style={buttonText}>Save to my Moodboard ✦</Text></Pressable></View>
      <View style={card}><Text style={titleSmall}>Your collections</Text>{(memory.moodboard||[]).map(m=><View key={m.id} style={{paddingVertical:10,borderBottomWidth:1,borderColor:palette.line}}><Text style={{fontSize:9,color:palette.rose,fontWeight:"800"}}>{m.category}</Text><Text style={{fontSize:12,color:palette.wine,marginTop:3}}>{m.text}</Text><Pressable onPress={()=>saveMemory({...memory,moodboard:memory.moodboard.filter(x=>x.id!==m.id)})}><Text style={{fontSize:10,color:palette.rose,marginTop:5}}>Remove</Text></Pressable></View>)}</View>
    </>}

    {section==="Beauty Cam" && <View style={card}><Text style={titleSmall}>Mimi's Beauty Cam</Text><Text style={copy}>Create and save makeup looks using your saved products. Your creations stay private until you choose to share them.</Text><Field value={lookName} onChangeText={setLookName} placeholder="Name your makeup look"/><View style={row}>{["Natural","Soft glam","Full glam","Bold","Everyday"].map(v=><Choice key={v} label={v} active={lookStyle===v} onPress={()=>setLookStyle(v)}/>)}</View><Pressable onPress={saveLook} style={button}><Text style={buttonText}>Save my look ♡</Text></Pressable>{(memory.looks||[]).map(l=><Text key={l.id} style={{color:palette.wine,fontSize:12,paddingVertical:8}}>{l.name} · {l.style}</Text>)}</View>}
    <Text style={{fontSize:10,color:palette.muted,textAlign:"center",lineHeight:16,marginTop:6}}>Your saved beauty space syncs through your Pretty Theory account. You can edit or remove saved items. Product identification and recommendations should be confirmed when details are unclear.</Text>
  </ScrollView>;
}
