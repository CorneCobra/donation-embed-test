//
// [C] Test host for the Lightning Out donation form (sandbox only). Adds the Lightning Out markup
// [C] for the page's settings, sizes the flow to its height and follows FinDock payment redirects.
//
const ORG_URL = 'https://mafinternational--devch.sandbox.my.site.com';
const SCRIPT_URL = 'https://mafinternational--devch.sandbox.my.salesforce.com/lightning/lightning.out.latest/index.iife.prod.js';
const APP_ID = '1UsUC00000001nJ0AQ';
const BASE = new URL('.', window.location.href).href;

function log(text) {
    const line = `${new Date().toLocaleTimeString()}  ${text}`;
    console.log(line);
    document.getElementById('log').textContent += `${line}\n`;
}

function embed({ language, campaign, amount, countryCode = 'CHE', sitePrefix = 'donate', privacyUrl = `${BASE}privacy.html`, flowApiName = 'SC_Gift_Transaction_Online_Donation' }) {
    //
    // [C] Only inputs the flow has (THF-250 phase 2 contract): an unknown name stops the flow from starting.
    // [C] countryCode, language and privacyUrl always; campaign (Id or Mailing Code) and amount only when given.
    //
    const inputs = { countryCode, language, privacyUrl };
    if (campaign) {
        inputs.campaign = campaign;
    }
    if (amount) {
        inputs.amount = String(amount);
    }

    const app = document.createElement('lightning-out-application');
    app.setAttribute('app-id', APP_ID);
    app.setAttribute('org-url', ORG_URL);
    app.setAttribute('site-prefix', sitePrefix);
    app.setAttribute('components', 'c-lightning-out-flow-container');
    ['lo.application.ready', 'lo.application.error', 'lo.component.ready', 'lo.component.error'].forEach((name) =>
        app.addEventListener(name, (event) => log(`${name} ${event.detail ? JSON.stringify(event.detail) : ''}`))
    );

    const flow = document.createElement('c-lightning-out-flow-container');
    flow.setAttribute('flow-api-name', flowApiName);
    flow.setAttribute('success-url', `${BASE}thank-you.html`);
    flow.setAttribute('failure-url', `${BASE}payment-failed.html`);
    flow.setAttribute('input-variables', JSON.stringify(inputs));

    const slot = document.getElementById('form');
    slot.append(app, flow);
    log(`inputs ${JSON.stringify(inputs)}`);

    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onerror = () => log('Lightning Out script failed to load');
    document.head.append(script);

    //
    // [C] FinDock's handler: apply the flow height, follow a blocked payment redirect.
    //
    const flowOrigin = new URL(ORG_URL).origin;
    window.addEventListener('message', (event) => {
        if (event.origin !== flowOrigin) {
            return;
        }
        if (event.data?.type === 'flow:height') {
            flow.style.height = `${event.data.height}px`;
        }
        if (event.data?.type === 'findock-redirect' && event.data.url?.startsWith('https://')) {
            log(`redirect ${event.data.url}`);
            window.location.href = event.data.url;
        }
    });
}
