// MODIFICA QUI. Lascia vuoti i dati che non sono ancora disponibili.
const CONFIG = {
  eventName: 'XXXXXX Fest',
  collected: 1250,
  price: 10,
  recipientEmail: '', // Email che riceverà i dati.
  paypalUrl: '', // Link completo https://… (l'importo è indicato nella pagina).
  bankHolder: '',
  iban: '',
  whatsappNumber: '', // Prefisso internazionale incluso, es. 393331234567.
  privacyPdf: '', // Es. privacy.pdf, da aggiungere accanto a index.html.
};

const selectElement = (selector) => document.querySelector(selector);
const currencyFormatter = new Intl.NumberFormat('it-IT', {
  style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: true,
});
const formatCurrency = (amount) => currencyFormatter.format(amount);
const supportForm = selectElement('#support-form');
const supporterCountSelect = selectElement('#count');
const paymentMethodSelect = selectElement('#method');
const addSupporterButton = selectElement('#add-supporter');
const removeSupporterButton = selectElement('#remove-supporter');
const privacyCheckbox = selectElement('#privacy');
const submitButton = selectElement('#submit');
const confirmationSection = selectElement('#confirmation');
const summaryTextarea = selectElement('#summary');
const statusMessage = selectElement('#status');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let statusTimeoutId;

function showStatus(message) {
  clearTimeout(statusTimeoutId);
  statusMessage.textContent = message;
  statusMessage.hidden = false;
  statusTimeoutId = setTimeout(() => { statusMessage.hidden = true; }, 7000);
}

function setTextContent(selector, text) {
  document.querySelectorAll(selector).forEach((element) => { element.textContent = text; });
}

function hideConfirmation() {
  confirmationSection.hidden = true;
}

function updateSubmitAvailability() {
  submitButton.disabled = !privacyCheckbox.checked;
}

function setLinkDestination(selector, url) {
  const link = selectElement(selector);
  link.setAttribute('aria-disabled', String(!url));
  link.tabIndex = 0;
  if (url) link.href = url;
  else link.removeAttribute('href');
}

// Non aprire destinazioni ancora da configurare.
for (const selector of ['#paypal-link', '#whatsapp-link', '#privacy-link']) {
  const link = selectElement(selector);
  link.addEventListener('click', (event) => {
    if (!link.hasAttribute('href')) {
      event.preventDefault();
      showStatus('Questo collegamento non è ancora disponibile. Riprova quando gli organizzatori lo avranno aggiunto.');
    }
  });
  link.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !link.hasAttribute('href')) link.click();
  });
}

document.title = `Sostieni ${CONFIG.eventName}`;
setTextContent('[data-event]', CONFIG.eventName);
setTextContent('[data-price]', formatCurrency(CONFIG.price));
selectElement('#bank-holder').textContent = CONFIG.bankHolder || '[Nome Cognome — da inserire]';
selectElement('#bank-iban').textContent = CONFIG.iban || '[IBAN — da inserire]';
setLinkDestination('#paypal-link', CONFIG.paypalUrl);
setLinkDestination('#privacy-link', CONFIG.privacyPdf);

// I campi restano in memoria quando si riduce il numero: nessun dato viene salvato.
const supportersContainer = selectElement('#supporters');
for (let supporterNumber = 1; supporterNumber <= 20; supporterNumber++) {
  if (supporterNumber > 1) supporterCountSelect.add(new Option(`${supporterNumber} sostenitori`, supporterNumber));
  const supporterRow = document.createElement('div');
  supporterRow.className = 'supporter';
  supporterRow.innerHTML = `<p>Sostenitore ${supporterNumber}</p><div class="name-fields">
    <div><label for="first-${supporterNumber}">Nome <span class="sr-only">sostenitore ${supporterNumber}</span></label><input id="first-${supporterNumber}" name="first-${supporterNumber}" autocomplete="section-person${supporterNumber} given-name" required></div>
    <div><label for="last-${supporterNumber}">Cognome <span class="sr-only">sostenitore ${supporterNumber}</span></label><input id="last-${supporterNumber}" name="last-${supporterNumber}" autocomplete="section-person${supporterNumber} family-name" required></div>
  </div>`;
  supportersContainer.append(supporterRow);
}

function updateSupporterCount() {
  const supporterCount = Number(supporterCountSelect.value);
  addSupporterButton.disabled = supporterCount >= supporterCountSelect.options.length;
  removeSupporterButton.disabled = supporterCount <= 1;
  hideConfirmation();
  setTextContent('[data-total]', formatCurrency(supporterCount * CONFIG.price));
  document.querySelectorAll('.supporter').forEach((supporterRow, supporterIndex) => {
    supporterRow.hidden = supporterIndex >= supporterCount;
    supporterRow.querySelectorAll('input').forEach((input) => { input.disabled = supporterRow.hidden; });
  });
  const whatsappMessage = `Ciao! Vorrei contribuire di persona al ${CONFIG.eventName} per ${supporterCountSelect.value} persone`;
  const whatsappPhone = CONFIG.whatsappNumber.replace(/\D/g, '');
  setLinkDestination('#whatsapp-link', whatsappPhone ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappMessage)}` : '');
}

function updatePaymentMethod() {
  for (const paymentMethod of ['paypal', 'bank', 'cash']) {
    const paymentPanel = selectElement(`#${paymentMethod}`);
    const isInactive = paymentMethod !== paymentMethodSelect.value;
    paymentPanel.hidden = isInactive;
    paymentPanel.disabled = isInactive;
  }
}

function changeSupporterCount(change) {
  const nextCount = Number(supporterCountSelect.value) + change;
  if (nextCount < 1 || nextCount > supporterCountSelect.options.length) return;
  supporterCountSelect.value = String(nextCount);
  updateSupporterCount();
  if (change > 0) selectElement(`#first-${nextCount}`).focus();
  else if (removeSupporterButton.disabled) addSupporterButton.focus();
}

supporterCountSelect.addEventListener('change', updateSupporterCount);
addSupporterButton.addEventListener('click', () => changeSupporterCount(1));
removeSupporterButton.addEventListener('click', () => changeSupporterCount(-1));
paymentMethodSelect.addEventListener('change', updatePaymentMethod);
privacyCheckbox.addEventListener('change', updateSubmitAvailability);
updateSupporterCount();
updatePaymentMethod();
updateSubmitAvailability();

const collectedAmountCounter = selectElement('#counter');
const formatCounterAmount = (amount) => `€ ${amount.toLocaleString('it-IT', { useGrouping: true })}`;
collectedAmountCounter.setAttribute('aria-label', `${formatCurrency(CONFIG.collected)} raccolti`);
if (prefersReducedMotion) collectedAmountCounter.textContent = formatCounterAmount(CONFIG.collected);
else {
  collectedAmountCounter.textContent = formatCounterAmount(0);
  const animationStartTime = performance.now();
  function animateCollectedAmount(currentTime) {
    const animationProgress = Math.min((currentTime - animationStartTime) / 1200, 1);
    const displayedAmount = Math.round(CONFIG.collected * (1 - (1 - animationProgress) ** 3));
    collectedAmountCounter.textContent = formatCounterAmount(displayedAmount);
    if (animationProgress < 1) requestAnimationFrame(animateCollectedAmount);
  }
  requestAnimationFrame(animateCollectedAmount);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showStatus('Copiato!');
  } catch {
    showStatus('Copia automatica non disponibile: seleziona il testo e copialo manualmente.');
  }
}

document.querySelectorAll('[data-copy]').forEach((button) => {
  button.addEventListener('click', () => {
    const bankDetail = button.dataset.copy === 'bank-holder' ? CONFIG.bankHolder : CONFIG.iban;
    if (bankDetail) copyToClipboard(bankDetail);
    else showStatus('I dati per il bonifico non sono ancora disponibili.');
  });
});
selectElement('#copy-summary').addEventListener('click', () => {
  summaryTextarea.select();
  copyToClipboard(summaryTextarea.value);
});

// Un riepilogo precedente non deve sembrare aggiornato dopo una modifica.
supportForm.addEventListener('input', hideConfirmation);
supportForm.addEventListener('submit', (event) => {
  event.preventDefault();
  for (const input of supportForm.querySelectorAll('input:not([type="checkbox"])')) input.value = input.value.trim();
  if (!supportForm.reportValidity()) return;
  if (!CONFIG.recipientEmail) {
    showStatus("L'indirizzo email degli organizzatori non è ancora disponibile. I dati non sono stati inviati.");
    return;
  }
  const supporterNames = Array.from({ length: Number(supporterCountSelect.value) }, (_, supporterIndex) => {
    const supporterNumber = supporterIndex + 1;
    return `${supporterNumber}. ${selectElement(`#first-${supporterNumber}`).value} ${selectElement(`#last-${supporterNumber}`).value}`;
  });
  const emailSubject = `Contributo ${CONFIG.eventName}`;
  const summaryLines = [
    emailSubject, '',
    `Email di contatto: ${selectElement('#email').value}`, `Telefono: ${selectElement('#phone').value}`,
    `Numero sostenitori: ${supporterCountSelect.value}`, `Contributo totale: ${formatCurrency(supporterCountSelect.value * CONFIG.price)}`,
    `Modalità: ${paymentMethodSelect.selectedOptions[0].textContent}`,
  ];
  if (paymentMethodSelect.value === 'paypal') summaryLines.push(`Email account PayPal: ${selectElement('#paypal-email').value}`);
  summaryLines.push('', 'Sostenitori:', ...supporterNames, '', 'Ho letto e accetto l’informativa privacy per la gestione dei dati relativi a questo evento privato.');
  const contributionSummary = summaryLines.join('\r\n');
  summaryTextarea.value = contributionSummary;
  selectElement('#recipient').textContent = CONFIG.recipientEmail;
  confirmationSection.hidden = false;
  confirmationSection.focus();
  window.location.href = `mailto:${encodeURIComponent(CONFIG.recipientEmail)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(contributionSummary)}`;
});
