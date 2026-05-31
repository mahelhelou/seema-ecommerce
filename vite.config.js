import { defineConfig } from 'vite'
import nunjucksPlugin from 'vite-plugin-nunjucks'
import nunjucks from 'nunjucks'
import tailwindcss from '@tailwindcss/vite'
import { viteStaticCopy } from 'vite-plugin-static-copy'
import { resolve } from 'path'
import { glob } from 'glob'
import { readFileSync } from 'fs'

const siteData = JSON.parse(readFileSync(resolve(__dirname, 'src/data/data.json'), 'utf-8'))
// Always reflect the real current year at build time
siteData.site.year = new Date().getFullYear()

// Nunjucks environment with src/ as the template search root
const njkEnv = new nunjucks.Environment(new nunjucks.FileSystemLoader(resolve(__dirname, 'src')), { noCache: true })

const pad2 = (value) => String(value).padStart(2, '0')
const buildStamp = (() => {
	const now = new Date()
	const year = now.getFullYear()
	const month = pad2(now.getMonth() + 1)
	const day = pad2(now.getDate())
	const hour = pad2(now.getHours())
	const minute = pad2(now.getMinutes())
	return `${year}_${month}_${day}_${hour}_${minute}`
})()

export default defineConfig({
	server: {
		port: 3000,
		open: true,
	},
	root: 'src',
	base: './',

	plugins: [
		nunjucksPlugin({ nunjucksEnvironment: njkEnv, variables: { '*': siteData } }),
		tailwindcss(),
		viteStaticCopy({
			targets: [
				{
					src: 'assets/images/*',
					dest: 'assets/images',
				},
			],
		}),
	],

	resolve: {
		alias: {
			'@': resolve(__dirname, 'src'),
		},
	},

	build: {
		outDir: '../public',
		manifest: true,
		assetsDir: 'assets',
		emptyOutDir: true,
		rollupOptions: {
			output: {
				entryFileNames: `assets/app_${buildStamp}.js`,
				chunkFileNames: `assets/app_${buildStamp}.js`,
				assetFileNames: (assetInfo) => {
					if (assetInfo.name && assetInfo.name.endsWith('.css')) {
						return `assets/main_${buildStamp}.css`
					}
					return 'assets/[name][extname]'
				},
			},
			input: Object.fromEntries(glob.sync('src/*.html').map((file) => [file.slice(4, -5), resolve(__dirname, file)])),
		},
	},
})
