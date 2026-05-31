/**
 * Theme — light / dark mode toggle persisted in localStorage.
 */
export default class Theme {
	#storageKey = 'seema-theme'

	constructor() {
		this.toggle = document.querySelector('[data-theme-toggle]')
		this.#applyStored()
		this.toggle?.addEventListener('click', () => this.#cycle())
	}

	#applyStored() {
		const stored = localStorage.getItem(this.#storageKey)
		if (stored === 'dark') {
			document.documentElement.classList.add('dark')
		}
	}

	#cycle() {
		const isDark = document.documentElement.classList.toggle('dark')
		localStorage.setItem(this.#storageKey, isDark ? 'dark' : 'light')
	}
}
