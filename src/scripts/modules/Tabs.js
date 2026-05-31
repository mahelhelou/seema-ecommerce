/**
 * Tabs — drives any element with [data-tabs].
 * Expects [data-tab-trigger="id"] buttons and [data-tab-panel="id"] panels.
 */
export default class Tabs {
	constructor(el) {
		this.el = el
		this.triggers = [...el.querySelectorAll('[data-tab-trigger]')]
		this.panels = [...el.querySelectorAll('[data-tab-panel]')]

		const firstActive = this.triggers.find((t) => t.classList.contains('is-active')) ?? this.triggers[0]
		if (firstActive) this.#activate(firstActive.dataset.tabTrigger, false)

		this.#bindEvents()
	}

	#bindEvents() {
		this.triggers.forEach((trigger) => {
			trigger.addEventListener('click', () => this.#activate(trigger.dataset.tabTrigger))
		})
	}

	#activate(id, animate = true) {
		this.triggers.forEach((t) => {
			const active = t.dataset.tabTrigger === id
			t.classList.toggle('is-active', active)
			t.setAttribute('aria-selected', String(active))
		})

		this.panels.forEach((p) => {
			const active = p.dataset.tabPanel === id
			if (active) {
				p.removeAttribute('hidden')
				if (animate) p.classList.add('is-entering')
				requestAnimationFrame(() => p.classList.remove('is-entering'))
			} else {
				p.setAttribute('hidden', '')
			}
		})
	}
}
