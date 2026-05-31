/**
 * Accordion — drives any element with [data-accordion].
 * Each child [data-accordion-item] contains a [data-accordion-trigger]
 * and a [data-accordion-panel].
 */
export default class Accordion {
	constructor(el) {
		this.el = el
		this.multi = el.hasAttribute('data-accordion-multi')
		this.#bindEvents()
	}

	#bindEvents() {
		this.el.querySelectorAll('[data-accordion-trigger]').forEach((trigger) => {
			trigger.addEventListener('click', () => this.#toggle(trigger))
		})
	}

	#toggle(trigger) {
		const item = trigger.closest('[data-accordion-item]')
		const panel = item?.querySelector('[data-accordion-panel]')
		const isOpen = item?.classList.contains('is-open')

		if (!this.multi) {
			this.el.querySelectorAll('[data-accordion-item].is-open').forEach((openItem) => {
				openItem.classList.remove('is-open')
				openItem.querySelector('[data-accordion-panel]')?.setAttribute('hidden', '')
				openItem.querySelector('[data-accordion-trigger]')?.setAttribute('aria-expanded', 'false')
			})
		}

		if (!isOpen) {
			item?.classList.add('is-open')
			panel?.removeAttribute('hidden')
			trigger.setAttribute('aria-expanded', 'true')
		}
	}
}
