import {defineConfig} from '@playwright/test';
const port=Number(process.env.PLAYWRIGHT_PORT??3000);
const baseURL=`http://127.0.0.1:${port}`;
export default defineConfig({testDir:'./tests/e2e',use:{baseURL,headless:true,browserName:'chromium',channel:'msedge'},webServer:{command:`npm run dev -- --port ${port}`,url:baseURL,reuseExistingServer:true,timeout:120000,env:{SMTP_HOST:process.env.SMTP_HOST||'127.0.0.1',SMTP_PORT:process.env.SMTP_PORT||'2599',SMTP_SECURE:process.env.SMTP_SECURE||'false',SMTP_USER:process.env.SMTP_USER||'e2e-smtp',SMTP_PASS:process.env.SMTP_PASS||'e2e-pass'}},reporter:[['list'],['json',{outputFile:'test-results/e2e-results.json'}]]});
