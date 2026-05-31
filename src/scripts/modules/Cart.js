/**
 * Cart — add to cart, qty controls, slide-in drawer + full cart page support.
 * State is stored in localStorage as:
 *   [{ id, name, price, img, qty }, ...]
 */
export default class Cart {
	#storageKey = 'seema-cart'
	#versionKey = 'seema-cart-v'
	#version = '1'

	constructor() {
		// Clear stale data from old dev sessions when storage version doesn't match
		if (localStorage.getItem(this.#versionKey) !== this.#version) {
			localStorage.removeItem(this.#storageKey)
			localStorage.setItem(this.#versionKey, this.#version)
		}

		// Drawer elements
		this.cartToggle = document.querySelector('[data-cart-toggle]')
		this.cartDrawer = document.querySelector('[data-cart-drawer]')
		this.badge = document.querySelector('[data-cart-count]')
		this.itemsEl = document.querySelector('[data-cart-items]')
		this.totalEl = document.querySelector('[data-cart-total]')
		this.footerEl = document.querySelector('[data-cart-footer]')

		// Cart-page elements (only present on cart.html)
		this.pageItemsEl = document.querySelector('[data-cart-page-items]')
		this.pageSubtotalEl = document.querySelector('[data-cart-page-subtotal]')
		this.pageTotalEl = document.querySelector('[data-cart-page-total]')

		// Checkout page order summary (only present on checkout.html)
		this.checkoutOrderEl = document.querySelector('[data-checkout-order]')

		this.#render()
		this.#updateBadge()
		this.#bindEvents()
	}

	/* ── Persistence ─────────────────────────────────────────────────────── */
	get items() {
		try {
			return JSON.parse(localStorage.getItem(this.#storageKey)) ?? []
		} catch {
			return []
		}
	}

	#save(items) {
		localStorage.setItem(this.#storageKey, JSON.stringify(items))
	}

	/* ── Events ──────────────────────────────────────────────────────────── */
	#bindEvents() {
		this.cartToggle?.addEventListener('click', () => this.#open())

		document.addEventListener('click', (e) => {
			if (e.target.closest('[data-cart-close]')) this.#close()
		})

		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') this.#close()
		})

		// Add-to-cart (delegated so dynamically rendered cards also work)
		document.addEventListener('click', (e) => {
			const btn = e.target.closest('[data-add-to-cart]')
			if (!btn) return
			const { productId, productPrice, productName, productImg } = btn.dataset
			this.#addItem(productId, Number(productPrice), productName, productImg)
			this.#flashButton(btn)
		})

		// Qty increase
		document.addEventListener('click', (e) => {
			const btn = e.target.closest('[data-qty-inc]')
			if (!btn) return
			this.#changeQty(btn.dataset.qtyInc, 1)
		})

		// Qty decrease
		document.addEventListener('click', (e) => {
			const btn = e.target.closest('[data-qty-dec]')
			if (!btn) return
			this.#changeQty(btn.dataset.qtyDec, -1)
		})

		// Manual qty input (cart page)
		document.addEventListener('change', (e) => {
			const input = e.target.closest('[data-qty-input]')
			if (!input) return
			const val = Math.max(1, parseInt(input.value, 10) || 1)
			this.#setQty(input.dataset.qtyInput, val)
		})

		// Remove item
		document.addEventListener('click', (e) => {
			const btn = e.target.closest('[data-remove-item]')
			if (!btn) return
			this.#removeItem(btn.dataset.removeItem)
		})

		// Clear cart (cart page button)
		document.addEventListener('click', (e) => {
			if (e.target.closest('[data-cart-clear]')) {
				this.#save([])
				this.#render()
				this.#updateBadge()
			}
		})
	}

	/* ── Open / close ────────────────────────────────────────────────────── */
	#open() {
		this.cartDrawer?.classList.add('is-open')
		this.cartDrawer?.setAttribute('aria-hidden', 'false')
		this.cartToggle?.setAttribute('aria-expanded', 'true')
	}

	#close() {
		this.cartDrawer?.classList.remove('is-open')
		this.cartDrawer?.setAttribute('aria-hidden', 'true')
		this.cartToggle?.setAttribute('aria-expanded', 'false')
	}

	/* ── Mutate state ────────────────────────────────────────────────────── */
	#addItem(id, price, name, img) {
		const items = this.items
		const existing = items.find((i) => i.id === id)
		if (existing) {
			existing.qty += 1
		} else {
			items.push({ id, name: name ?? id, price, img: img ?? '', qty: 1 })
		}
		this.#save(items)
		this.#updateBadge(true)
		this.#render()
	}

	#removeItem(id) {
		this.#save(this.items.filter((i) => i.id !== id))
		this.#updateBadge()
		this.#render()
	}

	#changeQty(id, delta) {
		const items = this.items
		const item = items.find((i) => i.id === id)
		if (!item) return
		item.qty = Math.max(1, item.qty + delta)
		this.#save(items)
		this.#updateBadge()
		this.#render()
	}

	#setQty(id, qty) {
		const items = this.items
		const item = items.find((i) => i.id === id)
		if (!item) return
		item.qty = Math.max(1, qty)
		this.#save(items)
		this.#updateBadge()
		this.#render()
	}

	/* ── Badge ───────────────────────────────────────────────────────────── */
	#updateBadge(animate = false) {
		if (!this.badge) return
		const total = this.items.reduce((s, i) => s + i.qty, 0)
		this.badge.textContent = String(total)
		if (animate) {
			this.badge.classList.remove('pop')
			void this.badge.offsetWidth
			this.badge.classList.add('pop')
			this.badge.addEventListener('animationend', () => this.badge.classList.remove('pop'), { once: true })
		}
	}

	/* ── Button flash ────────────────────────────────────────────────────── */
	#flashButton(btn) {
		const orig = btn.textContent.trim()
		btn.textContent = '\u2713 Added'
		btn.classList.add('added')
		setTimeout(() => {
			btn.textContent = orig
			btn.classList.remove('added')
		}, 1200)
	}

	/* ── Master render (drawer + cart page + checkout) ──────────────────── */
	#render() {
		this.#renderDrawer()
		this.#renderCartPage()
		this.#renderCheckout()
	}

	/* ── Render drawer ───────────────────────────────────────────────────── */
	#renderDrawer() {
		if (!this.itemsEl) return
		const items = this.items

		if (items.length === 0) {
			this.itemsEl.innerHTML = '<div class="cart-drawer-empty">Your cart is empty.</div>'
			if (this.footerEl) this.footerEl.style.display = 'none'
			return
		}

		if (this.footerEl) this.footerEl.style.display = ''

		this.itemsEl.innerHTML = items
			.map(
				(item) => `
			<div class="cart-drawer-item" data-item-id="${this.#esc(item.id)}">
				<img src="${this.#esc(item.img)}" alt="${this.#esc(item.name)}" onerror="this.style.display='none'">
				<div class="cart-drawer-item-info">
					<span class="item-name">${this.#esc(item.name)}</span>
					<span class="item-unit-price">$${Number(item.price).toFixed(2)} <span class="item-unit-label">each</span></span>
					<div class="qty-control">
						<button class="qty-btn" data-qty-dec="${this.#esc(item.id)}" aria-label="Decrease quantity">\u2212</button>
						<span class="qty-val">${item.qty}</span>
						<button class="qty-btn" data-qty-inc="${this.#esc(item.id)}" aria-label="Increase quantity">+</button>
					</div>
					<span class="item-line-total">$${(item.price * item.qty).toFixed(2)}</span>
					<button class="item-remove" data-remove-item="${this.#esc(item.id)}">Remove</button>
				</div>
			</div>
		`,
			)
			.join('')

		if (this.totalEl) {
			const total = items.reduce((s, i) => s + i.price * i.qty, 0)
			this.totalEl.textContent = `$${total.toFixed(2)}`
		}
	}

	/* ── Render cart page ────────────────────────────────────────────────── */
	#renderCartPage() {
		if (!this.pageItemsEl) return
		const items = this.items

		if (items.length === 0) {
			this.pageItemsEl.innerHTML = `
				<tr><td colspan="5" class="text-center py-12 text-gray-400">Your cart is empty.</td></tr>
			`
			this.#updatePageTotals(0)
			return
		}

		this.pageItemsEl.innerHTML = items
			.map(
				(item) => `
			<tr>
				<td class="product-col">
					<img src="${this.#esc(item.img)}" alt="${this.#esc(item.name)}" onerror="this.style.display='none'">
					<div class="p-title"><h5>${this.#esc(item.name)}</h5></div>
				</td>
				<td class="price-col">$${Number(item.price).toFixed(2)}</td>
				<td class="quantity-col">
					<div class="pro-qty">
						<button class="pro-qty-btn" data-qty-dec="${this.#esc(item.id)}" aria-label="Decrease">\u2212</button>
						<input type="number" value="${item.qty}" min="1" aria-label="Quantity"
							data-qty-input="${this.#esc(item.id)}">
						<button class="pro-qty-btn" data-qty-inc="${this.#esc(item.id)}" aria-label="Increase">+</button>
					</div>
				</td>
				<td class="total">$${(item.price * item.qty).toFixed(2)}</td>
				<td class="product-close" data-remove-item="${this.#esc(item.id)}" role="button" aria-label="Remove">\u00d7</td>
			</tr>
		`,
			)
			.join('')

		const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
		this.#updatePageTotals(subtotal)
	}

	#updatePageTotals(subtotal) {
		if (this.pageSubtotalEl) this.pageSubtotalEl.textContent = `$${subtotal.toFixed(2)}`
		if (this.pageTotalEl) this.pageTotalEl.textContent = `$${subtotal.toFixed(2)}`
	}

	/* ── Render checkout order summary ──────────────────────────────────── */
	#renderCheckout() {
		if (!this.checkoutOrderEl) return
		const items = this.items
		const total = items.reduce((s, i) => s + i.price * i.qty, 0)

		const itemRows =
			items.length === 0
				? `<li class="flex justify-between px-4 py-3 border-b border-gray-100 text-gray-400 italic"><span>Your cart is empty</span><span>—</span></li>`
				: items
						.map(
							(item) => `
				<li class="flex justify-between px-4 py-3 border-b border-gray-100">
					<span>${this.#esc(item.name)} × ${item.qty}</span>
					<span>$${(item.price * item.qty).toFixed(2)}</span>
				</li>
			`,
						)
						.join('')

		this.checkoutOrderEl.innerHTML = `
			<li class="flex justify-between px-4 py-3 border-b border-gray-100 font-semibold text-[#1e1e1e]">
				<span>Product</span><span>Total</span>
			</li>
			${itemRows}
			<li class="flex justify-between px-4 py-3 border-b border-gray-100">
				<span>Shipping</span><span>Free</span>
			</li>
			<li class="flex justify-between px-4 py-3 font-bold text-[#1e1e1e]">
				<span>Total</span><span>$${total.toFixed(2)}</span>
			</li>
		`
	}

	/** Minimal attribute-safe escaping */
	#esc(str) {
		return String(str ?? '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
	}
}
