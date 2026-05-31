/**
 * Slider — lightweight wrapper around Swiper for [data-slider] elements.
 * Config can be supplied via data attributes:
 *   data-slider-loop="true"
 *   data-slider-autoplay="4000"   (ms, omit to disable)
 *   data-slider-per-view="3"
 */
import Swiper from 'swiper'
import { Navigation, Pagination, Autoplay, A11y } from 'swiper/modules'

import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import 'swiper/css/autoplay'

export default class Slider {
	constructor(el) {
		const { sliderLoop, sliderAutoplay, sliderPerView, sliderSpace } = el.dataset

		this.swiper = new Swiper(el, {
			modules: [Navigation, Pagination, Autoplay, A11y],
			loop: sliderLoop === 'true',
			slidesPerView: sliderPerView ? Number(sliderPerView) : 1,
			spaceBetween: sliderSpace ? Number(sliderSpace) : 0,
			a11y: { enabled: true },
			navigation: {
				nextEl: el.querySelector('.swiper-button-next'),
				prevEl: el.querySelector('.swiper-button-prev'),
			},
			pagination: {
				el: el.querySelector('.swiper-pagination'),
				clickable: true,
			},
			...(sliderAutoplay ? { autoplay: { delay: Number(sliderAutoplay), disableOnInteraction: false } } : {}),
			breakpoints: sliderPerView
				? {
						0: { slidesPerView: 2 },
						768: { slidesPerView: 3 },
						992: { slidesPerView: 4 },
						1200: { slidesPerView: Number(sliderPerView) },
					}
				: {},
		})
	}
}
