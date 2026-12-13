import {defineConfig} from '@playwright/test';
const port=Number(process.env.PLAYWRIGHT_PORT??3000);
const baseURL=`http://127.0.0.1:${port}`;
export default defineConfig({testDir:'./tests/e2e',use:{baseURL,headless:true,browserName:'chromium',channel:'msedge'},webServer:{command:`npm run dev -- --port ${port}`,url:baseURL,reuseExistingServer:true,timeout:120000},reporter:[['list'],['json',{outputFile:'test-results/e2e-results.json'}]]});
