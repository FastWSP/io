// The lab's and the notebook's audits in a real browser: the installed Chrome, headless, at a laptop's and a phone's
// size, one browser at a time, against the site as built in dist/ (served by vite preview on this machine only).
//   npm run build && npm run test:lab
import { defineConfig } from '@playwright/test';

const PORT = 4179;
const sizes = {
	laptop: { viewport: { width: 1366, height: 768 } },
	phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
};
export default defineConfig({
	testDir: '.',
	testMatch: /\.spec\.mjs$/,
	timeout: 60000,
	expect: { timeout: 15000 },
	fullyParallel: false,
	workers: 1,
	retries: 0,
	reporter: [['list']],
	outputDir: '../../.lab-check/playwright',
	use: { baseURL: `http://127.0.0.1:${PORT}`, channel: 'chrome', headless: true },
	webServer: { command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`, cwd: '../..', url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: false, timeout: 30000 },
	// FASTWSP_SIZES=laptop limits a run to those sizes
	projects: Object.entries(sizes).filter(([n]) => !process.env.FASTWSP_SIZES || process.env.FASTWSP_SIZES.split(',').includes(n)).map(([name, use]) => ({ name, use })),
});
