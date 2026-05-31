/**
 * Header — mobile nav toggle, search overlay, sticky behaviour.
 */
export default class Header {
	constructor() {
		this.header = document.querySelector('.site-header')
		this.menuToggle = document.querySelector('[data-menu-toggle]')
		this.mobileNav = document.querySelector('[data-mobile-nav]')
		this.searchToggle = document.querySelector('[data-search-toggle]')
		this.searchOverlay = document.querySelector('[data-search-overlay]')
		this.searchClose = document.querySelector('[data-search-close]')
		this.announcementBar = document.querySelector('[data-announcement-bar]')
		this.announcementClose = document.querySelector('[data-announcement-close]')

		this.#bindEvents()
		this.#initSticky()
		this.#initAnnouncement()
	}

	#bindEvents() {
		this.menuToggle?.addEventListener('click', () => this.#toggleMobileNav())
		this.searchToggle?.addEventListener('click', () => this.#openSearch())
		this.searchClose?.addEventListener('click', () => this.#closeSearch())
		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') this.#closeSearch()
		})
		this.announcementClose?.addEventListener('click', () => this.#dismissAnnouncement())

		// Navigate to search results on Enter
		const searchInput = this.searchOverlay?.querySelector('input')
		searchInput?.closest('form')?.addEventListener('submit', (e) => {
			e.preventDefault()
			const q = searchInput.value.trim()
			if (q) window.location.href = `./search.html?q=${encodeURIComponent(q)}`
		})
	}

	#toggleMobileNav() {
		const open = this.mobileNav?.classList.toggle('is-open')
		this.menuToggle?.setAttribute('aria-expanded', String(open))
	}

	#openSearch() {
		this.searchOverlay?.classList.add('is-open')
		this.searchOverlay?.querySelector('input')?.focus()
	}

	#closeSearch() {
		this.searchOverlay?.classList.remove('is-open')
	}

	#initSticky() {
		const threshold = 80
		window.addEventListener(
			'scroll',
			() => {
				this.header?.classList.toggle('is-sticky', window.scrollY > threshold)
			},
			{ passive: true },
		)
	}

	#initAnnouncement() {
		if (sessionStorage.getItem('announcement-dismissed')) {
			this.announcementBar?.classList.add('is-dismissed')
		}
	}

	#dismissAnnouncement() {
		this.announcementBar?.classList.add('is-dismissed')
		sessionStorage.setItem('announcement-dismissed', '1')
	}
}
