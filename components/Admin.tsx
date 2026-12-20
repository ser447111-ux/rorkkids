 "use client";
import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import {LockKeyhole,LogOut,Plus,Package,ShoppingCart,RefreshCw,Trash2} from "lucide-react";
type Order={id:string;customer_name:string;phone:string;city:string;delivery:string;comment:string;total:number;status:string;items:any[];created_at:string};
type Product={id:string;name:string;description:string;price:number;category:string;image_url:string|null;active:boolean};
type Category = {
  id: number;
  name: string;
};
const statuses=[["new","Нове"],["confirmed","Підтверджено"],["shipped","Відправлено"],["done","Виконано"],["cancelled","Скасовано"]];
export default function Admin(){
 const [session,setSession]=useState<any>(null),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[tab,setTab]=useState("orders"),[orders,setOrders]=useState<Order[]>([]),
[products,setProducts]=useState<Product[]>([]),
[categories,setCategories]=useState<Category[]>([]);[loading,setLoading]=useState(false),[error,setError]=useState("");
 const [p,setP]=useState({name:"",description:"",price:"",category:"Іграшки",image_url:""});
 const [selectedFile,setSelectedFile]=useState<File|null>(null);
const [fileInputKey,setFileInputKey]=useState(0);
 useEffect(()=>{supabase.auth.getSession().then(({data})=>setSession(data.session));const {data}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>data.subscription.unsubscribe();},[]);
 так, щоб категорії підвантажувалися з бази і замість ручного введення була випадаюча кнопка.

Давай зробимо це по черзі, не переписуючи весь код адмінки.
Крок 1. Заміни функцію load()
Знайди у своєму коді:
async function load(){


Заміни всю функцію load() на цю:
async function load() {
  setLoading(true);

  const [o, pr, cat] = await Promise.all([
    supabase.from("orders").select("*").order("created_at", { ascending: false }),
    supabase.from("products").select("*").order("created_at", { ascending: false }),
    supabase.from("categories").select("*").order("name", { ascending: true })
  ]);

  if (o.error || pr.error || cat.error) {
    setError(
      o.error?.message ||
      pr.error?.message ||
      cat.error?.message ||
      "Помилка завантаження"
    );
  }

  setOrders((o.data || []) as Order[]);
  setProducts((pr.data || []) as Product[]);
  setCategories((cat.data || []) as Category[]);

  setLoading(false);
}
 useEffect(()=>{if(session)load();},[session]);
 async function login(e:React.FormEvent){e.preventDefault();setError("");const {error}=await supabase.auth.signInWithPassword({email,password});if(error)setError(error.message);}
 async function status(id:string,value:string){const {error}=await supabase.from("orders").update({status:value}).eq("id",id);if(error)setError(error.message);else load();}
 async function addProduct(e:React.FormEvent){
  e.preventDefault();
  setError("");

  let imageUrl = p.image_url.trim();

  if(selectedFile){
 const filePath = `products/${Date.now()}-${selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    const {error:uploadError} = await supabase.storage
      .from("product-images")
      .upload(filePath, selectedFile, {
        contentType: selectedFile.type,
        upsert: false
      });

    if(uploadError){
      setError("Помилка завантаження фото: " + uploadError.message);
      return;
    }

    imageUrl = supabase.storage
      .from("product-images")
      .getPublicUrl(filePath).data.publicUrl;
  }

  const {error} = await supabase.from("products").insert({
    ...p,
    image_url: imageUrl,
    price: Number(p.price),
    active: true
  });

  if(error){
    setError(error.message);
  }else{
    setP({
      name:"",
      description:"",
      price:"",
      category:"Іграшки",
      image_url:""
    });

    setSelectedFile(null);
    setFileInputKey(prev=>prev+1);
    load();
  }
}
 async function removeProduct(id:string){if(!confirm("Видалити товар?"))return;const {error}=await supabase.from("products").delete().eq("id",id);if(error)setError(error.message);else load();}
 if(!session)return <main className="adminbg"><form className="loginbox" onSubmit={login}><div className="brand"><span className="brandmark">r</span><span>rork<span className="brandlight">kids</span><small>АДМІНІСТРУВАННЯ</small></span></div><LockKeyhole size={28}/><h1>Вхід до панелі</h1><p>Увійдіть, щоб керувати магазином і замовленнями.</p><input type="email" required placeholder="Email адміністратора" value={email} onChange={e=>setEmail(e.target.value)}/><input type="password" required placeholder="Пароль" value={password} onChange={e=>setPassword(e.target.value)}/>{error&&<p className="error">{error}</p>}<button className="primary full">Увійти</button><a href="/">← Повернутися до магазину</a></form></main>;
 return <main className="adminbg"><div className="adminwrap"><header className="adminheader"><div className="brand"><span className="brandmark">r</span><span>rork<span className="brandlight">kids</span><small>АДМІН-ПАНЕЛЬ</small></span></div><div><a href="/">Відкрити магазин</a><button className="iconbtn" onClick={()=>supabase.auth.signOut()}><LogOut size={18}/></button></div></header><div className="adminintro"><div><p className="eyebrow">КЕРУВАННЯ МАГАЗИНОМ</p><h1>Вітаємо у вашій <em>майстерні.</em></h1></div><button className="secondary" onClick={load}><RefreshCw size={16}/> Оновити</button></div><div className="tabs"><button className={tab==="orders"?"tab active":"tab"} onClick={()=>setTab("orders")}><ShoppingCart size={17}/> Замовлення ({orders.length})</button><button className={tab==="products"?"tab active":"tab"} onClick={()=>setTab("products")}><Package size={17}/> Товари ({products.length})</button></div>{error&&<p className="error">{error}</p>}{loading?<p>Завантаження…</p>:tab==="orders"?<section className="adminlist">{orders.length===0?<div className="empty">Поки що замовлень немає. Нові замовлення з’являтимуться тут автоматично.</div>:orders.map(o=><article className="ordercard" key={o.id}><div className="orderhead"><div><small>{new Date(o.created_at).toLocaleString("uk-UA")}</small><h3>{o.customer_name}</h3><a href={"tel:"+o.phone}>{o.phone}</a></div><b>{Number(o.total).toLocaleString("uk-UA")} ₴</b></div><p><b>Доставка:</b> {o.city}, {o.delivery}</p><p><b>Товари:</b> {(o.items||[]).map(i=>`${i.name} × ${i.quantity}`).join(", ")}</p>{o.comment&&<p><b>Коментар:</b> {o.comment}</p>}<div className="statusrow"><label>Статус</label><select value={o.status} onChange={e=>status(o.id,e.target.value)}>{statuses.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button className="secondary" onClick={()=>navigator.clipboard.writeText(`${o.customer_name}\n${o.phone}\n${o.city}, ${o.delivery}\n${(o.items||[]).map(i=>i.name+" × "+i.quantity).join(", ")}\nСума: ${o.total} грн`)}>Копіювати</button></div></article>)}</section>:<section className="productadmin"><form className="addproduct" onSubmit={addProduct}><h2><Plus size={18}/> Додати товар</h2><input required placeholder="Назва товару" value={p.name} onChange={e=>setP({...p,name:e.target.value})}/><textarea placeholder="Опис" value={p.description} onChange={e=>setP({...p,description:e.target.value})}/><div className="twoinputs"><input required type="number" min="0" placeholder="Ціна, грн" value={p.price} onChange={e=>setP({...p,price:e.target.value})}/><select
  required
  value={p.category}
  onChange={e => setP({...p, category: e.target.value})}
>
  <option value="">Виберіть категорію</option>

  {categories.map(category => (
    <option key={category.id} value={category.name}>
      {category.name}
    </option>
  ))}
</select></div><div className="photo-upload">
  <label htmlFor="product-photo">
    Фото товару з комп'ютера
  </label>

  <input
    key={fileInputKey}
    id="product-photo"
    type="file"
    accept="image/*"
    onChange={e=>setSelectedFile(e.target.files?.[0] || null)}
  />

  {selectedFile && (
    <p>Обрано фото: {selectedFile.name}</p>
  )}

  <input
    placeholder="Або посилання на фото (https://…)"
    value={p.image_url}
    onChange={e=>setP({...p,image_url:e.target.value})}
  />
</div><button className="primary"><Plus size={16}/> Зберегти товар</button></form><div className="productadminlist">{products.map(x=><div className="productrow" key={x.id}><div>{x.image_url&&<img src={x.image_url} alt=""/>}<span><b>{x.name}</b><small>{x.category} · {x.price} ₴</small></span></div><button className="iconbtn danger" onClick={()=>removeProduct(x.id)}><Trash2 size={17}/></button></div>)}</div></section>}</div></main>;
}
