// Debug: navigate to XHS publish page with cookies and dump page structure
// Usage: node debug_xhs_cookie.js '{"web_session":"xxx","a1":"xxx"}'
const cookieInput = process.argv[2] || '{}';
const cookies = JSON.parse(cookieInput);

const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  });

  // Add cookies to both domains
  const cookieArray = Object.entries(cookies).flatMap(([name, value]) => [
    { name, value, domain: 'creator.xiaohongshu.com', path: '/' },
    { name, value, domain: '.xiaohongshu.com', path: '/' },
  ]);
  await context.addCookies(cookieArray);

  const page = await context.newPage();
  await page.goto('https://creator.xiaohongshu.com/publish/publish', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(5000);

  console.log('URL:', page.url());
  console.log('Title:', await page.title());

  // Check if redirected to login
  if (page.url().includes('login') || page.url().includes('redirectReason')) {
    console.log('\n>>> REDIRECTED TO LOGIN PAGE — Cookie invalid or expired');
    
    // Dump all cookies the browser actually has
    const browserCookies = await context.cookies();
    console.log('\nBrowser cookies:', JSON.stringify(browserCookies.map(c => ({ name: c.name, domain: c.domain })), null, 2));
    
    await page.screenshot({ path: '/tmp/xhs_login.png', fullPage: true });
    console.log('Screenshot: /tmp/xhs_login.png');
    await browser.close();
    return;
  }

  // We're on the publish page — dump structure
  await page.screenshot({ path: '/tmp/xhs_publish.png', fullPage: true });
  console.log('Screenshot: /tmp/xhs_publish.png');

  // Dump all visible elements
  const allInputs = await page.$$eval('input, textarea, [contenteditable="true"], .ql-editor, div[role="textbox"]', els => 
    els.map(el => ({
      tag: el.tagName,
      id: el.id,
      class: el.className?.toString?.() || '',
      name: el.name,
      placeholder: el.placeholder || '',
      type: el.type || '',
      role: el.getAttribute('role') || '',
      contentEditable: el.contentEditable,
      visible: el.offsetParent !== null,
      text: el.textContent?.trim().substring(0, 30) || '',
    }))
  );
  console.log('\n=== ALL INPUT/TEXTAREA/EDITABLE ELEMENTS ===');
  console.log(JSON.stringify(allInputs, null, 2));

  // Dump all buttons
  const buttons = await page.$$eval('button, [role="button"]', els => 
    els.map(el => ({
      tag: el.tagName,
      id: el.id,
      class: el.className?.toString?.() || '',
      text: el.textContent?.trim().substring(0, 50) || '',
      visible: el.offsetParent !== null,
    }))
  );
  console.log('\n=== ALL BUTTONS ===');
  console.log(JSON.stringify(buttons, null, 2));

  // Dump page HTML structure (first 3000 chars)
  const html = await page.content();
  console.log('\n=== PAGE HTML (first 3000 chars) ===');
  console.log(html.substring(0, 3000));

  await browser.close();
})();
