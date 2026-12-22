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
