"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  LockKeyhole,
  LogOut,
  Plus,
  Package,
  ShoppingCart,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

type Order = {
  id: string;
  customer_name: string;
  phone: string;
  city: string;
  delivery: string;
  comment: string;
  total: number;
  status: string;
  items: any[];
  created_at: string;
};

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string | null;
  image_urls: string[] | null;
  active: boolean;
};

type Category = {
  id: number;
  name: string;
};

const statuses = [
  ["new", "Нове"],
  ["confirmed", "Підтверджено"],
  ["shipped", "Відправлено"],
  ["done", "Виконано"],
  ["cancelled", "Скасовано"],
];

export default function Admin() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState("orders");

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [p, setP] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    image_url: "",
  });

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileInputKey, setFileInputKey] = useState(0);

  // Створення прев'ю фотографій
  const previews = useMemo(() => {
    return selectedFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
  }, [selectedFiles]);

  // Очищення тимчасових URL фотографій
  useEffect(() => {
    return () => {
      previews.forEach((preview) => {
        URL.revokeObjectURL(preview.url);
      });
    };
  }, [previews]);

  // Авторизація
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  // Завантаження даних
  async function load() {
    setLoading(true);
    setError("");

    const [o, pr, cat] = await Promise.all([
      supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("categories")
        .select("*")
        .order("name", { ascending: true }),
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

  useEffect(() => {
    if (session) load();
  }, [session]);

  // Вхід
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) setError(error.message);
  }

  // Зміна статусу замовлення
  async function status(id: string, value: string) {
    const { error } = await supabase
      .from("orders")
      .update({ status: value })
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      load();
    }
  }

  // Видалення фото до збереження товару
  function removeSelectedFile(index: number) {
    setSelectedFiles((old) => old.filter((_, i) => i !== index));
  }

  // Додавання товару з декількома фотографіями
  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!p.name.trim()) {
      setError("Введіть назву товару");
      return;
    }

    if (!p.price || Number(p.price) < 0) {
      setError("Введіть правильну ціну");
      return;
    }

    if (!p.category) {
      setError("Виберіть категорію");
      return;
    }

    const imageUrls: string[] = [];

    // Завантажуємо всі вибрані фотографії
    for (const file of selectedFiles) {
      const filePath =
        "products/" +
        Date.now() +
        "-" +
        Math.random().toString(36).slice(2) +
        "-" +
        file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        setError(
          "Помилка завантаження фото: " + uploadError.message
        );
        return;
      }

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      imageUrls.push(data.publicUrl);
    }

    // Додаємо фото за посиланням, якщо воно введене
    if (p.image_url.trim()) {
      imageUrls.push(p.image_url.trim());
    }

    // Перше фото використовується в каталозі
    const imageUrl = imageUrls[0] || null;

    // Збереження товару в базі
    const { error } = await supabase.from("products").insert({
      name: p.name.trim(),
      description: p.description,
      price: Number(p.price),
      category: p.category,
      image_url: imageUrl,
      image_urls: imageUrls,
      active: true,
    });

    if (error) {
      setError(error.message);
      return;
    }

    // Очищення форми
    setP({
      name: "",
      description: "",
      price: "",
      category: "",
      image_url: "",
    });

    setSelectedFiles([]);
    setFileInputKey((prev) => prev + 1);

    await load();
  }

  // Видалення товару
  async function removeProduct(id: string) {
    if (!confirm("Видалити товар?")) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      load();
    }
  }

  // Сторінка входу
  if (!session) {
    return (
      <main className="adminbg">
        <form className="loginbox" onSubmit={login}>
          <div className="brand">
            <span className="brandmark">r</span>
            <span>
              rork<span className="brandlight">kids</span>
              <small>АДМІНІСТРУВАННЯ</small>
            </span>
          </div>

          <LockKeyhole size={28} />

          <h1>Вхід до панелі</h1>

          <p>
            Увійдіть, щоб керувати магазином і замовленнями.
          </p>

          <input
            type="email"
            required
            placeholder="Email адміністратора"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            required
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <p className="error">{error}</p>}

          <button className="primary full">Увійти</button>

          <a href="/">← Повернутися до магазину</a>
        </form>
      </main>
    );
  }

  // Основна адмінпанель
  return (
    <main className="adminbg">
      <div className="adminwrap">
        <header className="adminheader">
          <div className="brand">
            <span className="brandmark">r</span>
            <span>
              rork<span className="brandlight">kids</span>
              <small>АДМІН-ПАНЕЛЬ</small>
            </span>
          </div>

          <div>
            <a href="/">Відкрити магазин</a>

            <button
              className="iconbtn"
              onClick={() => supabase.auth.signOut()}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div className="adminintro">
          <div>
            <p className="eyebrow">КЕРУВАННЯ МАГАЗИНОМ</p>
            <h1>
              Вітаємо у вашій <em>майстерні.</em>
            </h1>
          </div>

          <button className="secondary" onClick={load}>
            <RefreshCw size={16} />
            Оновити
          </button>
        </div>

        <div className="tabs">
          <button
            className={tab === "orders" ? "tab active" : "tab"}
            onClick={() => setTab("orders")}
          >
            <ShoppingCart size={17} />
            Замовлення ({orders.length})
          </button>

          <button
            className={tab === "products" ? "tab active" : "tab"}
            onClick={() => setTab("products")}
          >
            <Package size={17} />
            Товари ({products.length})
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        {loading ? (
          <p>Завантаження…</p>
        ) : tab === "orders" ? (
          <section className="adminlist">
            {orders.length === 0 ? (
              <div className="empty">
                Поки що замовлень немає. Нові замовлення
                з’являтимуться тут автоматично.
              </div>
            ) : (
              orders.map((o) => (
                <article className="ordercard" key={o.id}>
                  <div className="orderhead">
                    <div>
                      <small>
                        {new Date(o.created_at).toLocaleString("uk-UA")}
                      </small>

                      <h3>{o.customer_name}</h3>

                      <a href={"tel:" + o.phone}>{o.phone}</a>
                    </div>

                    <b>
                      {Number(o.total).toLocaleString("uk-UA")} ₴
                    </b>
                  </div>

                  <p>
                    <b>Доставка:</b> {o.city}, {o.delivery}
                  </p>

                  <p>
                    <b>Товари:</b>{" "}
                    {(o.items || [])
                      .map((i) => `${i.name} × ${i.quantity}`)
                      .join(", ")}
                  </p>

                  {o.comment && (
                    <p>
                      <b>Коментар:</b> {o.comment}
                    </p>
                  )}

                  <div className="statusrow">
                    <label>Статус</label>

                    <select
                      value={o.status}
                      onChange={(e) => status(o.id, e.target.value)}
                    >
                      {statuses.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>

                    <button
                      className="secondary"
                      onClick={() =>
                        navigator.clipboard.writeText(
                          `${o.customer_name}\n${o.phone}\n${o.city}, ${o.delivery}\n${(o.items || [])
                            .map((i) => i.name + " × " + i.quantity)
                            .join(", ")}\nСума: ${o.total} грн`
                        )
                      }
                    >
                      Копіювати
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
        ) : (
          <section className="productadmin">
            <form className="addproduct" onSubmit={addProduct}>
              <h2>
                <Plus size={18} />
                Додати товар
              </h2>

              <input
                required
                placeholder="Назва товару"
                value={p.name}
                onChange={(e) =>
                  setP({ ...p, name: e.target.value })
                }
              />

              <textarea
                placeholder="Опис"
                value={p.description}
                onChange={(e) =>
                  setP({ ...p, description: e.target.value })
                }
              />

              <div className="twoinputs">
                <input
                  required
                  type="number"
                  min="0"
                  placeholder="Ціна, грн"
                  value={p.price}
                  onChange={(e) =>
                    setP({ ...p, price: e.target.value })
                  }
                />

                <select
                  required
                  value={p.category}
                  onChange={(e) =>
                    setP({ ...p, category: e.target.value })
                  }
                >
                  <option value="">Виберіть категорію</option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.name}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Завантаження фотографій */}
              <div className="photo-upload">
                <label htmlFor="product-photo">
                  Фото товару з комп'ютера
                </label>

                <input
                  key={fileInputKey}
                  id="product-photo"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(
                      e.target.files || []
                    );

                    setSelectedFiles((old) => [
                      ...old,
                      ...files,
                    ]);
                  }}
                />

                {/* Прев'ю фотографій */}
                {selectedFiles.length > 0 && (
                  <div className="photo-preview">
                    <p>
                      Обрано фотографій: {selectedFiles.length}
                    </p>

                    <div className="photo-preview-grid">
                      {previews.map((preview, index) => (
                        <div
                          className="photo-preview-item"
                          key={index}
                        >
                          <img
                            src={preview.url}
                            alt={preview.file.name}
                          />

                          <span>{preview.file.name}</span>

                          <button
                            type="button"
                            className="iconbtn danger"
                            onClick={() =>
                              removeSelectedFile(index)
                            }
                            aria-label="Видалити фото"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <input
                  placeholder="Або посилання на фото (https://…)"
                  value={p.image_url}
                  onChange={(e) =>
                    setP({ ...p, image_url: e.target.value })
                  }
                />
              </div>

              <button className="primary">
                <Plus size={16} />
                Зберегти товар
              </button>
            </form>

            {/* Список товарів */}
            <div className="productadminlist">
              {products.map((x) => (
                <div className="productrow" key={x.id}>
                  <div>
                    {x.image_url && (
                      <img src={x.image_url} alt={x.name} />
                    )}

                    <span>
                      <b>{x.name}</b>

                      <small>
                        {x.category} · {x.price} ₴
                      </small>

                      {x.image_urls && x.image_urls.length > 1 && (
                        <small>
                          Фотографій: {x.image_urls.length}
                        </small>
                      )}
                    </span>
                  </div>

                  <button
                    className="iconbtn danger"
                    onClick={() => removeProduct(x.id)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
