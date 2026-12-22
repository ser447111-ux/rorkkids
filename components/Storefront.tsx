"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  ShoppingBag,
  Search,
  Heart,
  ArrowRight,
  Plus,
  Minus,
  X,
  CheckCircle2,
} from "lucide-react";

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

type CartItem = {
  product: Product;
  qty: number;
};

export default function Storefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Усі товари");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkout, setCheckout] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    city: "",
    delivery: "",
    comment: "",
  });

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Помилка завантаження товарів:", error);
      }

      setProducts((data || []) as Product[]);
      setLoading(false);
    }

    loadProducts();
  }, []);

  const categories = [
    "Усі товари",
    ...Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
  ];

  const shown = useMemo(
    () =>
      products.filter(
        (p) =>
          (category === "Усі товари" || p.category === category) &&
          p.name.toLowerCase().includes(query.toLowerCase())
      ),
    [products, category, query]
  );

  const count = cart.reduce((s, x) => s + x.qty, 0);

  const total = cart.reduce(
    (s, x) => s + x.qty * x.product.price,
    0
  );

  function add(p: Product) {
    setCart((old) => {
      const found = old.find((x) => x.product.id === p.id);

      return found
        ? old.map((x) =>
            x.product.id === p.id
              ? { ...x, qty: x.qty + 1 }
              : x
          )
        : [...old, { product: p, qty: 1 }];
    });
  }

  function qty(id: string, n: number) {
    setCart((old) =>
      old
        .map((x) =>
          x.product.id === id
            ? { ...x, qty: x.qty + n }
            : x
        )
        .filter((x) => x.qty > 0)
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!cart.length || busy) return;

    setBusy(true);

    const payload = {
      customer_name: form.name,
      phone: form.phone,
      city: form.city,
      delivery: form.delivery,
      comment: form.comment,
      total,
      status: "new",
      items: cart.map((x) => ({
        product_id: x.product.id,
        name: x.product.name,
        price: x.product.price,
        quantity: x.qty,
      })),
    };

    const { error } = await supabase
      .from("orders")
      .insert(payload);

    setBusy(false);

    if (error) {
      console.error(error);
      alert(
        "Не вдалося зберегти замовлення. Перевірте підключення магазину або спробуйте пізніше."
      );
      return;
    }

    setSent(true);
    setCart([]);
    setCheckout(false);
    setShowForm(false);

    setForm({
      name: "",
      phone: "",
      city: "",
      delivery: "",
      comment: "",
    });
  }

  return (
    <main>
      <div className="topline">
        ДОСТАВКА ПО УКРАЇНІ · ДБАЙЛИВО ВІДІБРАНІ РЕЧІ ДЛЯ ДІТЕЙ
      </div>

      <header className="nav wrap">
        <a className="brand" href="#">
          <span className="brandmark">r</span>
          <span>
            rork<span className="brandlight">kids</span>
            <small>МАЛЕНЬКІ РЕЧІ, ВЕЛИКА РАДІСТЬ</small>
          </span>
        </a>

        <nav>
          <a href="#catalog">Каталог</a>
          <a href="#about">Про нас</a>
          <a href="#delivery">Доставка</a>
        </nav>

        <div className="navicons">
          <label className="searchbox">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук"
            />
          </label>

          <button className="iconbtn" aria-label="Обране">
            <Heart size={20} />
          </button>

          <button
            className="cartbtn"
            onClick={() => {
              setCheckout(true);
              setShowForm(false);
            }}
          >
            <ShoppingBag size={18} /> Кошик <b>{count}</b>
          </button>
        </div>
      </header>

      <section className="hero wrap">
        <div className="hero-copy">
          <p className="eyebrow">
            МАЛЕНЬКІ РЕЧІ — ВЕЛИКА РАДІСТЬ
          </p>

          <h1>
            Дитинство,
            <br />
            <em>сповнене відкриттів.</em>
          </h1>

          <p className="lead">
            Речі, які хочеться дарувати. З любов’ю добираємо
            красиві, корисні та особливі товари для маленьких
            дослідників.
          </p>

          <a className="primary" href="#catalog">
            Перейти до каталогу <ArrowRight size={17} />
          </a>
        </div>

        <div className="hero-art">
          <div className="sun"></div>
          <div className="hero-caption">
            little moments
            <br />
            <i>big memories</i>
          </div>
          <div className="toy toy-one">✿</div>
          <div className="toy toy-two">♡</div>
          <div className="toy toy-three">◡</div>
          <div className="hero-note">
            З любов’ю
            <br />
            до дитинства
          </div>
        </div>
      </section>

      <section className="benefits wrap">
        <div>
          <span>01</span>
          <b>Ретельний вибір</b>
          <small>Тільки те, що сподобається дітям</small>
        </div>

        <div>
          <span>02</span>
          <b>Зручне замовлення</b>
          <small>Кілька кроків — і готово</small>
        </div>

        <div>
          <span>03</span>
          <b>Доставка Україною</b>
          <small>До зручного відділення пошти</small>
        </div>
      </section>

      <section className="catalog wrap" id="catalog">
        <div className="sectionhead">
          <div>
            <p className="eyebrow">НАША ДОБІРКА</p>
            <h2>
              Знайдіть щось <em>особливе</em>
            </h2>
          </div>

          <span className="muted">
            {products.length} товарів
          </span>
        </div>

        <div className="filters">
          {categories.map((c) => (
            <Link
              key={c}
              href={
                c === "Усі товари"
                  ? "/#catalog"
                  : `/category/${encodeURIComponent(c)}`
              }
              className="filter"
            >
              {c}
            </Link>
          ))}
        </div>

        {loading ? (
          <div className="empty">Завантажуємо каталог…</div>
        ) : shown.length === 0 ? (
          <div className="empty">
            Поки що товарів немає. Додайте перші товари через
            адмінпанель.
          </div>
        ) : (
          <div className="products">
            {shown.map((p, i) => (
              <article className="product" key={p.id}>
                <div className="productimage">
                  <Link href={`/product/${p.id}`}>
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} />
                    ) : (
                      <div className={`placeholder p${i % 4}`}>
                        <span>rork kids</span>
                        <b>{p.category || "Дитинство"}</b>
                      </div>
                    )}
                  </Link>

                  <button className="quickadd" onClick={() => add(p)}>
                    <Plus size={16} /> До кошика
                  </button>
                </div>

                <div className="productmeta">
                  <div>
                    <small>{p.category}</small>
                    <h3>
                      <Link href={`/product/${p.id}`}>
                        {p.name}
                      </Link>
                    </h3>
                  </div>
                  <b>{p.price.toLocaleString("uk-UA")} ₴</b>
                </div>

                <p className="description">{p.description}</p>

                <Link
                  className="primary"
                  href={`/product/${p.id}`}
                >
                  Детальніше про товар <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="about wrap" id="about">
        <div>
          <p className="eyebrow">RORK KIDS</p>
          <h2>
            Радість — у <em>маленьких речах.</em>
          </h2>
        </div>

        <p>
          Ми віримо, що дитинство складається з відкриттів,
          теплих моментів і речей, які залишають спогади.
          Саме такі товари ми хочемо зібрати для вас.
        </p>
      </section>

      <footer id="delivery">
        <div className="brand footerbrand">
          <span className="brandmark">r</span>
          <span>
            rork<span className="brandlight">kids</span>
            <small>МАЛЕНЬКІ РЕЧІ, ВЕЛИКА РАДІСТЬ</small>
          </span>
        </div>

        <p>Доставка по Україні · Підтримка покупців</p>

        <small>
          © {new Date().getFullYear()} Rork Kids
        </small>

        <a href="/admin">Адміністрування</a>
      </footer>

      {checkout && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setCheckout(false);
              setShowForm(false);
            }
          }}
        >
          <div className="drawer">
            <div className="drawerhead">
              <h2>
                {showForm
                  ? "Дані доставки"
                  : "Ваше замовлення"}
              </h2>

              <button
                className="iconbtn"
                onClick={() => {
                  setCheckout(false);
                  setShowForm(false);
                }}
              >
                <X />
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="empty">Кошик поки порожній.</p>
            ) : showForm ? (
              <form className="checkoutform" onSubmit={submit}>
                <input
                  required
                  placeholder="Ваше ім’я"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />

                <input
                  required
                  placeholder="Номер телефону"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                />

                <input
                  required
                  placeholder="Місто"
                  value={form.city}
                  onChange={(e) =>
                    setForm({ ...form, city: e.target.value })
                  }
                />

                <input
                  required
                  placeholder="Відділення пошти"
                  value={form.delivery}
                  onChange={(e) =>
                    setForm({ ...form, delivery: e.target.value })
                  }
                />

                <textarea
                  placeholder="Коментар до замовлення (необов’язково)"
                  value={form.comment}
                  onChange={(e) =>
                    setForm({ ...form, comment: e.target.value })
                  }
                />

                <div className="total">
                  <span>До сплати за товари</span>
                  <b>{total.toLocaleString("uk-UA")} ₴</b>
                </div>

                <button
                  disabled={busy}
                  className="primary full"
                  type="submit"
                >
                  {busy
                    ? "Надсилаємо…"
                    : "Підтвердити замовлення"}
                </button>

                <small className="muted">
                  Доставка оплачується окремо при отриманні.
                </small>
              </form>
            ) : (
              <>
                <div className="cartitems">
                  {cart.map((x) => (
                    <div
                      className="cartitem"
                      key={x.product.id}
                    >
                      <div>
                        <b>{x.product.name}</b>
                        <small>{x.product.price} ₴</small>
                      </div>

                      <div className="stepper">
                        <button
                          onClick={() => qty(x.product.id, -1)}
                        >
                          <Minus size={14} />
                        </button>

                        {x.qty}

                        <button
                          onClick={() => qty(x.product.id, 1)}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="total">
                  <span>Разом до сплати</span>
                  <b>{total.toLocaleString("uk-UA")} ₴</b>
                </div>

                <button
                  className="primary full"
                  onClick={() => setShowForm(true)}
                >
                  Продовжити оформлення
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {cart.length > 0 && !checkout && (
        <button
          className="floatingcart"
          onClick={() => {
            setCheckout(true);
            setShowForm(false);
          }}
        >
          <ShoppingBag /> Кошик · {count} · {total} ₴
        </button>
      )}

      {cart.length > 0 && (
        <div className="checkoutbar">
          <button
            className="primary full"
            onClick={() => {
              setCheckout(true);
              setShowForm(false);
            }}
          >
            Оформити замовлення · {total} ₴
          </button>
        </div>
      )}

      {sent && (
        <div className="success">
          <div>
            <CheckCircle2 size={38} />
            <h2>Дякуємо за замовлення!</h2>
            <p>
              Ми отримали ваші дані та скоро зв’яжемося з вами.
            </p>
            <button
              className="primary"
              onClick={() => setSent(false)}
            >
              Продовжити покупки
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
