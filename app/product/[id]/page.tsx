"use client";

import { useEffect, useState, FormEvent } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string | null;
  image_urls: string[] | null;
};

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();

  const [product, setProduct] = useState<Product | null>(null);
  const [photo, setPhoto] = useState("");
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    city: "",
    delivery: "",
    comment: ""
  });

  useEffect(() => {
    async function loadProduct() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .eq("active", true)
        .single();

      if (error || !data) {
        setError("Товар не знайдено.");
      } else {
        const p = data as Product;
        setProduct(p);
        setPhoto(p.image_urls?.[0] || p.image_url || "");
      }

      setLoading(false);
    }

    if (id) loadProduct();
  }, [id]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!product) return;

    setBusy(true);
    setError("");

    const total = Number(product.price) * quantity;

    const { error } = await supabase.from("orders").insert({
      customer_name: form.name,
      phone: form.phone,
      city: form.city,
      delivery: form.delivery,
      comment: form.comment,
      total,
      status: "new",
      items: [{
        product_id: product.id,
        name: product.name,
        price: product.price,
        quantity
      }]
    });

    setBusy(false);

    if (error) {
      setError("Не вдалося оформити замовлення. Спробуйте ще раз.");
      return;
    }

    setSent(true);
    setShowForm(false);
  }

  if (loading) {
    return <main style={{ padding: 50, textAlign: "center" }}>Завантаження товару...</main>;
  }

  if (!product) {
    return (
      <main style={{ padding: 50, textAlign: "center" }}>
        <h2>{error || "Товар не знайдено"}</h2>
        <Link href="/">Повернутися до магазину</Link>
      </main>
    );
  }

  const photos = Array.from(new Set([
    ...(product.image_urls || []),
    product.image_url || ""
  ].filter(Boolean)));

  return (
    <main style={{
      maxWidth: 1100,
      margin: "0 auto",
      padding: "30px 20px",
      color: "#39352f"
    }}>

      <Link href="/" style={{
        color: "#766c5e",
        textDecoration: "none"
      }}>
        ← Повернутися до магазину
      </Link>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
        gap: 40,
        marginTop: 30
      }}>

        <section>
          <div style={{
            background: "#f5f0e9",
            borderRadius: 18,
            overflow: "hidden",
            minHeight: 300
          }}>
            {photo ? (
              <img
                src={photo}
                alt={product.name}
                style={{
                  width: "100%",
                  height: 430,
                  objectFit: "contain"
                }}
              />
            ) : (
              <div style={{ padding: 100, textAlign: "center" }}>
                Фото поки немає
              </div>
            )}
          </div>

          <div style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginTop: 15
          }}>
            {photos.map((url, i) => (
              <button
                key={url}
                onClick={() => setPhoto(url)}
                style={{
                  padding: 3,
                  border: photo === url ? "2px solid #8d7960" : "1px solid #ddd",
                  borderRadius: 10,
                  background: "white",
                  cursor: "pointer"
                }}
              >
                <img
                  src={url}
                  alt={`Фото ${i + 1}`}
                  style={{
                    width: 75,
                    height: 75,
                    objectFit: "cover",
                    borderRadius: 7
                  }}
                />
              </button>
            ))}
          </div>
        </section>

        <section>
          <p style={{ color: "#a18b70" }}>
            {product.category}
          </p>

          <h1 style={{
            fontSize: 34,
            margin: "10px 0"
          }}>
            {product.name}
          </h1>

          <h2 style={{
            fontSize: 30,
            color: "#9a7856"
          }}>
            {Number(product.price).toLocaleString("uk-UA")} ₴
          </h2>

          <div style={{
            lineHeight: 1.8,
            whiteSpace: "pre-wrap",
            marginTop: 25
          }}>
            {product.description || "Опис товару незабаром з'явиться."}
          </div>

          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 15,
            marginTop: 30
          }}>
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              style={{ padding: "10px 16px", cursor: "pointer" }}
            >
              −
            </button>

            <b>{quantity}</b>

            <button
              onClick={() => setQuantity(quantity + 1)}
              style={{ padding: "10px 16px", cursor: "pointer" }}
            >
              +
            </button>
          </div>

          <h2 style={{ marginTop: 20 }}>
            Разом: {(Number(product.price) * quantity).toLocaleString("uk-UA")} ₴
          </h2>

          <button
            onClick={() => setShowForm(true)}
            style={{
              width: "100%",
              padding: 17,
              marginTop: 20,
              background: "#a58b6b",
              color: "white",
              border: 0,
              borderRadius: 10,
              fontSize: 17,
              cursor: "pointer"
            }}
          >
            Замовити товар
          </button>
        </section>
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {showForm && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "#0008",
          display: "grid",
          placeItems: "center",
          padding: 15,
          zIndex: 100
        }}>
          <form
            onSubmit={submit}
            style={{
              background: "white",
              borderRadius: 16,
              padding: 25,
              width: "100%",
              maxWidth: 430,
              display: "grid",
              gap: 13
            }}
          >
            <h2>Оформлення замовлення</h2>
            <p>{product.name} × {quantity}</p>

            {[
              ["name", "Ваше ім'я"],
              ["phone", "Номер телефону"],
              ["city", "Місто"],
              ["delivery", "Відділення пошти"]
            ].map(([key, placeholder]) => (
              <input
                key={key}
                required
                placeholder={placeholder}
                value={form[key as keyof typeof form]}
                onChange={e => setForm({
                  ...form,
                  [key]: e.target.value
                })}
                style={{ padding: 13, width: "100%" }}
              />
            ))}

            <textarea
              placeholder="Коментар до замовлення"
              value={form.comment}
              onChange={e => setForm({
                ...form,
                comment: e.target.value
              })}
              style={{ padding: 13 }}
            />

            <b>До сплати: {Number(product.price * quantity).toLocaleString("uk-UA")} ₴</b>

            {error && <p style={{ color: "red" }}>{error}</p>}

            <button
              disabled={busy}
              style={{
                padding: 15,
                background: "#a58b6b",
                color: "white",
                border: 0,
                borderRadius: 8,
                cursor: "pointer"
              }}
            >
              {busy ? "Надсилаємо..." : "Підтвердити замовлення"}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
            >
              Закрити
            </button>
          </form>
        </div>
      )}

      {sent && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "#0008",
          display: "grid",
          placeItems: "center",
          zIndex: 200,
          padding: 20
        }}>
          <div style={{
            background: "white",
            padding: 35,
            borderRadius: 16,
            textAlign: "center"
          }}>
            <h2>Дякуємо за замовлення! ❤️</h2>
            <p>Ми скоро зв'яжемося з вами.</p>
            <Link href="/">Повернутися до магазину</Link>
          </div>
        </div>
      )}

    </main>
  );
}
