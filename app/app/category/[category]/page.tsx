"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ArrowRight } from "lucide-react";

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string | null;
  active: boolean;
};

export default function CategoryPage() {
  const params = useParams();

  const categoryName = decodeURIComponent(
    String(params.category || "")
  )
    .replace(/[\r\n]+/g, "")
    .trim();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .eq("category", categoryName)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error("Помилка завантаження:", error);
        setError("Не вдалося завантажити товари.");
        setProducts([]);
      } else {
        setProducts((data || []) as Product[]);
      }

      setLoading(false);
    }

    if (categoryName) {
      loadProducts();
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [categoryName]);

  return (
    <main className="catalog wrap">
      <Link href="/" className="filter">
        ← На головну
      </Link>

      <div className="sectionhead">
        <div>
          <p className="eyebrow">RORK KIDS</p>
          <h2>{categoryName}</h2>
        </div>

        <span className="muted">
          {products.length} товарів
        </span>
      </div>

      {loading ? (
        <div className="empty">
          Завантажуємо товари...
        </div>
      ) : error ? (
        <div className="empty">
          {error}
        </div>
      ) : products.length === 0 ? (
        <div className="empty">
          У цій категорії поки немає товарів.
        </div>
      ) : (
        <div className="products">
          {products.map((p, i) => (
            <article className="product" key={p.id}>
              <Link
                href={`/product/${p.id}`}
                className="productimage"
              >
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={p.name}
                  />
                ) : (
                  <div className={`placeholder p${i % 4}`}>
                    <span>rork kids</span>
                    <b>{p.category}</b>
                  </div>
                )}
              </Link>

              <div className="productmeta">
                <div>
                  <small>{p.category}</small>

                  <h3>
                    <Link href={`/product/${p.id}`}>
                      {p.name}
                    </Link>
                  </h3>
                </div>

                <b>
                  {p.price.toLocaleString("uk-UA")} ₴
                </b>
              </div>

              <p className="description">
                {p.description}
              </p>

              <Link
                className="primary"
                href={`/product/${p.id}`}
              >
                Детальніше про товар
                <ArrowRight size={16} />
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
    </main>
  );
}
