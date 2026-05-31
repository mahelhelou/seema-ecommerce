import Header from './modules/Header.js'
import Theme from './modules/Theme.js'
import Cart from './modules/Cart.js'
import Accordion from './modules/Accordion.js'
import Tabs from './modules/Tabs.js'
import Slider from './modules/Slider.js'
import Search from './modules/Search.js'

document.addEventListener('DOMContentLoaded', () => {
	new Header()
	new Theme()
	new Cart()
	new Search()
	document.querySelectorAll('[data-accordion]').forEach((el) => new Accordion(el))
	document.querySelectorAll('[data-tabs]').forEach((el) => new Tabs(el))
	document.querySelectorAll('[data-slider]').forEach((el) => new Slider(el))
})
