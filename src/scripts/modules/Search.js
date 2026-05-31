/**
 * Search — reads ?q= from the URL and renders matching products into the
 * #search-results-grid on search.html.
 *
 * Products are a static catalogue defined here; swap for a real API call if needed.
 */

const CATALOGUE = [
	{ id: 1, name: 'Green Dress with details', price: '$22.90', img: '/assets/images/products/img-1.jpg', status: 'new', href: './product.html' },
	{ id: 2, name: 'Yellow Maxi Dress', price: '$25.90', img: '/assets/images/products/img-2.jpg', status: 'sale', href: './product.html' },
	{ id: 3, name: 'One piece bodysuit', price: '$19.90', img: '/assets/images/products/img-3.jpg', status: 'new', href: './product.html' },
	{ id: 4, name: 'Blue Dress with details', price: '$35.50', img: '/assets/images/products/img-4.jpg', status: 'popular', href: './product.html' },
	{ id: 5, name: 'Green Dress with details', price: '$22.90', img: '/assets/images/products/img-5.jpg', status: 'new', href: './product.html' },
	{ id: 6, name: 'Yellow Maxi Dress', price: '$25.90', img: '/assets/images/products/img-6.jpg', status: 'sale', href: './product.html' },
	{ id: 7, name: 'One piece bodysuit', price: '$19.90', img: '/assets/images/products/img-7.jpg', status: '', href: './product.html' },
	{ id: 8, name: 'Blue Dress with details', price: '$35.50', img: '/assets/images/products/img-8.jpg', status: 'popular', href: './product.html' },
	{ id: 9, name: 'Night Dress', price: '$22.90', img: '/assets/images/products/img-9.jpg', status: 'new', href: './product.html' },
	{ id: 10, name: 'Casual Dress', price: '$25.90', img: '/assets/images/products/img-10.jpg', status: 'sale', href: './product.html' },
	{ id: 11, name: 'Dotted Blue Shirt', price: '$19.90', img: '/assets/images/products/img-11.jpg', status: 'new', href: './product.html' },
	{ id: 12, name: 'Summer Collection Dress', price: '$35.50', img: '/assets/images/products/img-12.jpg', status: 'popular', href: './product.html' },
	{ id: 13, name: 'Floral Summer Dress', price: '$31.00', img: '/assets/images/products/img-13.jpg', status: '', href: './product.html' },
	{ id: 14, name: 'Red Evening Dress', price: '$45.00', img: '/assets/images/products/img-14.jpg', status: 'new', href: './product.html' },
	{ id: 15, name: 'White Casual Dress', price: '$28.00', img: '/assets/images/products/img-15.jpg', status: '', href: './product.html' },
]

export default class Search {
	constructor() {
		this.grid = document.getElementById('search-results-grid')
		this.metaEl = document.querySelector('[data-results-meta]')
		this.emptyState = document.querySelector('[data-empty-state]')
		this.emptyQuery = document.querySelector('[data-empty-query]')
		this.input = document.getElementById('search-results-input')

		if (!this.grid) return // not on the search page

		const q = new URLSearchParams(window.location.search).get('q') ?? ''

		// Pre-fill the inline search input
		if (this.input) this.input.value = q

		this.#render(q)
	}

	#render(q) {
		const term = q.trim().toLowerCase()
		const results = term ? CATALOGUE.filter((p) => p.name.toLowerCase().includes(term)) : CATALOGUE

		if (this.metaEl) {
			this.metaEl.innerHTML = term
				? `Showing <span>${results.length}</span> result${results.length !== 1 ? 's' : ''} for &ldquo;<span>${this.#escape(q)}</span>&rdquo;`
				: `Showing all <span>${results.length}</span> products`
		}

		if (results.length === 0) {
			this.grid.innerHTML = ''
			if (this.emptyState) this.emptyState.classList.add('is-visible')
			if (this.emptyQuery) this.emptyQuery.textContent = q
			return
		}

		if (this.emptyState) this.emptyState.classList.remove('is-visible')

		this.grid.innerHTML = results
			.map(
				(p) => `
			<div class="single-product-item">
				<figure>
					<a href="${p.href}">
						<img src="${p.img}" alt="${this.#escape(p.name)}" loading="lazy">
					</a>
					${p.status ? `<div class="p-status ${p.status === 'sale' ? 'sale' : p.status === 'popular' ? 'popular' : ''}">${p.status}</div>` : ''}
				</figure>
				<div class="product-text">
					<h6>${this.#escape(p.name)}</h6>
					<p>${p.price}</p>
				</div>
				<div class="product-card-actions">
					<button class="add-to-cart-btn" data-add-to-cart
					        data-product-id="q${p.id}"
					        data-product-price="${p.price.replace('$', '')}"
					        data-product-name="${this.#escape(p.name)}"
					        data-product-img="${p.img}">Add to Cart</button>
				</div>
			</div>
		`,
			)
			.join('')
	}

	/** Minimal HTML escaping — prevents XSS from the ?q= param */
	#escape(str) {
		return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
	}
}
